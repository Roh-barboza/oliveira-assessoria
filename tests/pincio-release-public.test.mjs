import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import worker from '../server/public-site.mjs';

const site = 'https://pincioassessoria.com.br';
const load = path => readFile(new URL('../landing/' + path, import.meta.url),'utf8');
const template = await load('whatsapp-cta.js');
async function script(number, method='GET') {
  const url = site + '/whatsapp-cta.js?v=0123456789ab';
  const headers = {Range:'bytes=4-9', 'If-Range':'"old"', 'If-None-Match':'"old"', 'If-Modified-Since':new Date(0).toUTCString()};
  return worker.fetch(new Request(url,{method,headers}),{
    PINCIO_WHATSAPP_NUMBER:number,
    ASSETS:{async fetch(req) {
      for (const name of Object.keys(headers)) assert.equal(req.headers.get(name), null);
      return new Response(method === 'HEAD' ? null : template,{headers:{
        ETag:'"old"', 'Content-Length':String(Buffer.byteLength(template)),
        'Last-Modified':new Date(0).toUTCString(), 'Accept-Ranges':'bytes'
      }});
    }}
  });
}

test('A análise gratuita vem primeiro e aponta ao formulário', async () => {
  const html = await load('index.html');
  assert.match(html, /class="hero-actions">\s*<a [^>]*href="#contato">Análise gratuita/);
  assert.match(html, /id="contato"/);
  assert.match(html, /<form [^>]*action="\/api\/leads"/);
});

test('Destino ausente ou inválido deixa o script inativo', async () => {
  assert.match(template, /var WHATSAPP_NUMBER = "";/);
  for(const number of [undefined, '', '00', '5511999999999"', '5511999999999999', 'javascript:alert(1)']) {
    const response = await script(number);
    assert.equal(response.status,200);
    assert.equal(await response.text(),template);
  }
});

test('O conteúdo dinâmico não reutiliza validadores da versão estática', async () => {
  for(const method of ['GET','HEAD']) {
    const response = await script('+5500000000000',method);
    assert.equal(response.headers.get('cache-control'),'no-store');
    assert.match(response.headers.get('content-type'),/^text\/javascript/);
    for (const name of ['etag','content-length','last-modified','accept-ranges']) {
      assert.equal(response.headers.get(name),null);
    }
    if (method === 'HEAD') assert.equal(response.body,null);
    else assert.equal(await response.text(),template.replace('var WHATSAPP_NUMBER = "";','var WHATSAPP_NUMBER = "5500000000000";'));
  }
});

test('Outros scripts continuam cacheáveis com a versão do build', async () => {
  const url = site + '/curso-aire.js?v=0123456789ab';
  const response = await worker.fetch(new Request(url),{
    ASSETS: { fetch: async () => new Response('/* fixture */',{headers:{etag:'"fixed"'}}) }
  });
  assert.equal(response.headers.get('etag'),'"fixed"');
  assert.match(response.headers.get('cache-control'),/immutable/);
  assert.equal(await response.text(),'/* fixture */');
});

test('A rolagem ignora quadros sem mudanças e respeita a redução de movimento', async () => {
  const {runInNewContext} = await import('node:vm');
  const reduced = {matches:false};
  const values = new Map();
  let writes=0, reads=0, scroll, frame;
  const scene = {
    style:{
      getPropertyValue: key => values.get(key),
      setProperty(key,value) { writes++; values.set(key,value); }
    },
    getBoundingClientRect() { reads++; return {top:80, height:500, width:390}; }
  };
  const document = {
    querySelector: () => scene,
    querySelectorAll: () => [],
    documentElement:{hasAttribute:() => false},
    addEventListener() {}
  };
  runInNewContext(await load('scroll-motion.js'),{
    document, window:{innerHeight:844}, matchMedia:()=>reduced,
    MutationObserver:class { observe(){} },
    requestAnimationFrame: fn => {frame=fn; return 1;},
    addEventListener: (event,handler) => { if(event==='scroll') scroll=handler; }
  });
  frame();
  const first=writes;
  assert(first>0);
  scroll(); frame();
  assert.equal(writes,first);
  const before=reads;
  reduced.matches=true;
  scroll(); frame();
  assert.equal(reads,before);
  assert.equal(writes,first);
});
