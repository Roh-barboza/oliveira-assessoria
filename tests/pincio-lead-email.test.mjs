import test from "node:test";
import assert from "node:assert/strict";
import { createLeadHandler } from "../server/leads/intake.mjs";
import { buildLeadEmail, leadEmailConfig, leadEmailNotifier, sendLeadEmail } from "../server/leads/notify-email.mjs";
import { handlePublicIntake } from "../server/crm/public-intake.mjs";

const origin = "https://pincioassessoria.com.br";
const payload = { nome: "Contato sintético", whatsapp: "5511900000000", area: "Assessoria Brasil e Itália", servico: "AIRE", mensagem: "Quero ajuda com o AIRE." };
const protocol = "123e4567-e89b-12d3-a456-426614174000";
const body = { nome: payload.nome, whatsapp: payload.whatsapp, area: payload.area, mensagem: `[AIRE] ${payload.mensagem}` };
const req = () => new Request(origin + "/api/leads", { method: "POST", headers: { origin, "content-type": "application/json" }, body: JSON.stringify(body) });

test("config: sem chave ou destino explícito o aviso fica desligado; remetente padrão", () => {
  assert.equal(leadEmailConfig({}), null);
  assert.equal(leadEmailConfig({ RESEND_API_KEY: "  " }), null);
  assert.equal(leadEmailNotifier({}), null);
  assert.equal(leadEmailConfig({ RESEND_API_KEY: "re_teste" }), null);
  assert.equal(leadEmailConfig({ RESEND_API_KEY: "re_teste", PINCIO_LEAD_NOTIFY_TO: " " }), null);
  assert.deepEqual(leadEmailConfig({ RESEND_API_KEY: "re_teste", PINCIO_LEAD_NOTIFY_TO: "notificacoes@example.test" }), {
    apiKey: "re_teste",
    to: "notificacoes@example.test",
    from: "PINCIO <onboarding@resend.dev>",
  });
  assert.equal(leadEmailConfig({ RESEND_API_KEY: "re_teste", PINCIO_LEAD_NOTIFY_TO: "invalido" }), null);
  const custom = leadEmailConfig({ RESEND_API_KEY: "re_teste", PINCIO_LEAD_NOTIFY_TO: "equipe@exemplo.com", PINCIO_LEAD_NOTIFY_FROM: "PINCIO <contato@pincioassessoria.com.br>" });
  assert.equal(custom.to, "equipe@exemplo.com");
  assert.equal(custom.from, "PINCIO <contato@pincioassessoria.com.br>");
});

test("e-mail traz nome, WhatsApp com link, serviço, mensagem e protocolo", () => {
  const { subject, text } = buildLeadEmail(payload, protocol, new Date("2026-12-18T15:00:00Z"));
  assert.match(subject, /Contato sintético/);
  assert.match(subject, /AIRE/);
  assert.match(text, /Nome: Contato sintético/);
  assert.match(text, /WhatsApp: 5511900000000/);
  assert.match(text, /https:\/\/wa\.me\/5511900000000/);
  assert.match(text, /Serviço: AIRE/);
  assert.match(text, /Mensagem: Quero ajuda com o AIRE\./);
  assert.match(text, new RegExp(protocol));
});

test("sendLeadEmail chama a API da Resend com destino e autenticação certos", async () => {
  const calls = [];
  const fetcher = async (url, options) => { calls.push({ url, options }); return Response.json({ id: "email_1" }); };
  const config = leadEmailConfig({ RESEND_API_KEY: "re_teste", PINCIO_LEAD_NOTIFY_TO: "notificacoes@example.test" });
  const result = await sendLeadEmail(config, payload, protocol, fetcher);
  assert.equal(result.id, "email_1");
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://api.resend.com/emails");
  assert.equal(calls[0].options.method, "POST");
  assert.equal(calls[0].options.headers.Authorization, "Bearer re_teste");
  const sent = JSON.parse(calls[0].options.body);
  assert.deepEqual(sent.to, ["notificacoes@example.test"]);
  assert.equal(sent.from, "PINCIO <onboarding@resend.dev>");
  assert.match(sent.text, /Contato sintético/);
  await assert.rejects(
    () => sendLeadEmail(config, payload, protocol, async () => new Response("erro", { status: 422 })),
    /Resend respondeu 422/,
  );
});

test("handler avisa só lead novo e falha do aviso não quebra a gravação", async () => {
  const notices = [];
  let saves = 0;
  const store = { save: async () => ({ id: protocol, duplicate: saves++ > 0 }) };
  const run = createLeadHandler({ store, allowedOrigins: new Set([origin]), notify: async (p, r) => notices.push({ p, r }) });
  assert.equal((await run(req())).status, 201);
  assert.equal((await run(req())).status, 200); // duplicado: sem novo aviso
  assert.equal(notices.length, 1);
  assert.equal(notices[0].p.nome, payload.nome);
  assert.equal(notices[0].r.id, protocol);

  const broken = createLeadHandler({
    store: { save: async () => ({ id: protocol, duplicate: false }) },
    allowedOrigins: new Set([origin]),
    notify: async () => { throw Error("provedor fora do ar"); },
  });
  const res = await broken(req());
  assert.equal(res.status, 201);
  assert.equal((await res.json()).protocol, protocol);
});

test("handlePublicIntake grava no Sheets e avisa por e-mail na mesma requisição", async () => {
  const env = {
    PINCIO_LEADS_ENABLED: "1",
    PINCIO_CRM_SCRIPT_URL: "https://script.google.com/macros/s/TESTE123/exec",
    PINCIO_CRM_SHARED_SECRET: "segredo-de-teste-com-mais-de-32-caracteres",
    RESEND_API_KEY: "re_teste",
    PINCIO_LEAD_NOTIFY_TO: "notificacoes@example.test",
  };
  const urls = [];
  const fetcher = async (url) => {
    urls.push(String(url));
    if (String(url).startsWith("https://api.resend.com/")) return Response.json({ id: "email_1" });
    return Response.json({ ok: true, data: { id: protocol, duplicate: false } });
  };
  const res = await handlePublicIntake(req(), env, new Set([origin]), fetcher);
  assert.equal(res.status, 201);
  assert.deepEqual(urls, ["https://script.google.com/macros/s/TESTE123/exec", "https://api.resend.com/emails"]);

  // Sem a chave da Resend: grava igual, nenhum e-mail sai.
  const { RESEND_API_KEY, ...semChave } = env;
  urls.length = 0;
  const res2 = await handlePublicIntake(req(), semChave, new Set([origin]), fetcher);
  assert.equal(res2.status, 201);
  assert.deepEqual(urls, ["https://script.google.com/macros/s/TESTE123/exec"]);
});

test("sem destinatário explícito, a API registra lead sem tentar enviar e-mail", async () => {
  const urls = [];
  const env = {
    PINCIO_LEADS_ENABLED: "1",
    PINCIO_CRM_SCRIPT_URL: "https://script.google.com/macros/s/TESTE123/exec",
    PINCIO_CRM_SHARED_SECRET: "segredo-de-teste-com-mais-de-32-caracteres",
    RESEND_API_KEY: "re_teste",
  };
  const res = await handlePublicIntake(req(), env, new Set([origin]), async url => {
    urls.push(String(url));
    return Response.json({ ok: true, data: { id: protocol, duplicate: false } });
  });
  assert.equal(res.status, 201);
  assert.deepEqual(urls, ["https://script.google.com/macros/s/TESTE123/exec"]);
});
