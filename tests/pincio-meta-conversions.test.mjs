import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import worker from '../server/public-site.mjs';

const origin = 'https://pincioassessoria.com.br';
const browserEventId = '390052a1-4e66-4d88-8298-e5ace0d02834';
const intakePayload = {
  nome: 'Teste sintético',
  whatsapp: '(11) 90000-0000',
  mensagem: '[AIRE] Dado sintético para teste',
  area: 'Assessoria Brasil e Itália',
  website: ''
};

test('replica os eventos do navegador e respeita consentimento e confirmação do CRM', async t => {
  const events = [];
  const receipts = [];
  const pending = [];
  let intakeStatus = 201;
  const env = {
    PINCIO_META_CAPI_TOKEN: 'token-sintetico-apenas-para-testes',
    PINCIO_META_TEST_EVENT_CODE: 'TESTE_SINTETICO',
    INTAKE: { async fetch(request) {
      receipts.push(await request.json());
      return Response.json(
        { ok: true, protocol: 'abcd5678-0000-0000-0000-000000000000' },
        { status: intakeStatus }
      );
    } }
  };
  const ctx = { waitUntil: promise => pending.push(promise) };
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, 'https://graph.facebook.com/v25.0/1887134662291337/events');
    assert.equal(options.headers.Authorization, 'Bearer ' + env.PINCIO_META_CAPI_TOKEN);
    const payload = JSON.parse(options.body);
    assert.equal(payload.test_event_code, env.PINCIO_META_TEST_EVENT_CODE);
    events.push(payload.data[0]);
    return Response.json({ events_received: 1 });
  });

  async function visit(path, name, options = {}) {
    const lead = path === '/api/leads';
    const headers = {
      Origin: options.origin || origin,
      'User-Agent': 'Agente de teste',
      'CF-Connecting-IP': '192.0.2.1',
      'X-Pincio-Meta-Event': name,
      'X-Pincio-Meta-Event-Id': browserEventId,
      'X-Pincio-Meta-Source': options.source || '/',
      'Content-Type': 'application/json'
    };
    if (options.consent !== false) {
      headers.Cookie = 'pincio_meta_consent=1; _fbp=fb.1.1797590000.1234; _fbc=fb.1.1797590000.clique';
    }
    const response = await worker.fetch(new Request(origin + path, {
      method: 'POST', headers, body: lead ? JSON.stringify(intakePayload) : undefined
    }), env, ctx);
    await Promise.all(pending.splice(0));
    return response;
  }

  assert.equal((await visit('/api/meta/view', 'ViewContent', { consent: false })).status, 204);
  assert.equal((await visit('/api/meta/view', 'ViewContent', { origin: 'https://example.net' })).status, 403);
  assert.equal((await visit('/api/meta/view', 'ViewContent', { source: '/ir/formulario.html' })).status, 204);
  assert.equal(events.length, 0);
  assert.equal((await visit('/api/meta/view', 'ViewContent')).status, 204);
  assert.equal((await visit('/api/leads', 'Contact')).status, 201);
  assert.equal((await visit('/api/leads', 'Lead', { source: '/curso-aire' })).status, 201);
  intakeStatus = 200;
  assert.equal((await visit('/api/leads', 'Lead')).status, 200);
  intakeStatus = 429;
  assert.equal((await visit('/api/leads', 'Contact')).status, 429);
  assert.deepEqual(events.map(event => event.event_name), ['ViewContent', 'Contact', 'Lead']);
  assert.deepEqual(events.map(event => event.event_id), [browserEventId, browserEventId, browserEventId]);
  const visitor = {
    client_ip_address: '192.0.2.1',
    client_user_agent: 'Agente de teste',
    fbp: 'fb.1.1797590000.1234',
    fbc: 'fb.1.1797590000.clique'
  };
  const hashedPhone = createHash('sha256').update('5511900000000').digest('hex');
  assert.deepEqual(events[0].user_data, visitor);
  assert.deepEqual(events[1].user_data, { ...visitor, ph: [hashedPhone] });
  assert.deepEqual(events[2].user_data, { ...visitor, ph: [hashedPhone] });
  assert.equal(events[2].event_source_url, origin + '/curso-aire');
  assert(receipts.every(receipt => JSON.stringify(receipt) === JSON.stringify(intakePayload)));
});
