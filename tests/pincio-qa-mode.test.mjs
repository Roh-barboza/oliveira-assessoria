import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import worker from '../server/public-site.mjs';
import {qaRequest} from '../server/analytics-overlay.mjs';

const site='https://pincioassessoria.com.br';
const dist=new URL('../dist-pincio-public/',import.meta.url);
const source=new URL('../landing/',import.meta.url);
const pages=['/','/curso-aire','/servicos/aire.html','/assistente-passaporte','/privacidade.html','/termos.html','/conteudos.html'];
const qaMarkers=['pincio_qa=1','utm_source=qa','utm_source=QA_PINCIO','utm_medium=teste','gtm_debug=1','gtm_preview=1'];
const paths=['/api/leads','/api/emails','/api/meta/view','/api/meta/checkout','/api/curso/etapas/aula_inicio'];

function fixture(){
  const calls={intake:0,metric:0};
  const env={
    INTAKE:{fetch(){calls.intake++;throw Error('No external writes in this suite');}},
    EVENTS:{writeDataPoint(){calls.metric++;}},
    ASSETS:{async fetch(request){
      const url=new URL(request.url);
      assert.equal(request.headers.get('If-None-Match'),null);
      const body=await readFile(new URL(url.pathname.slice(1),dist));
      return new Response(request.method==='HEAD'?null:body,{headers:{ETag:'"old"', 'Content-Length':String(body.length)}});
    }}
  };
  return {env,calls,run:(path,opts)=>worker.fetch(new Request(site+path,opts),env)};
}

test('QA explicit markers, Tag Assistant and same-origin QA referrer are isolated; ordinary attribution is not',()=>{
  for(const marker of qaMarkers)assert.equal(qaRequest(new Request(site+'/?'+marker)),true);
  assert.equal(qaRequest(new Request(site+'/',{headers:{Referer:'https://tagassistant.google.com/'}})),true);
  assert.equal(qaRequest(new Request(site+'/',{headers:{Referer:site+'/?pincio_qa=1'}})),true);
  assert.equal(qaRequest(new Request(site+'/?pincio_qa=0',{headers:{Referer:site+'/?pincio_qa=1'}})),false);
  assert.equal(qaRequest(new Request(site+'/?utm_source=instagram&utm_medium=cpc')),false);
});

test('all five QA POST surfaces stop before the CRM or conversion metrics',async()=>{
  const {run,calls}=fixture();
  for(const path of paths){
    for(const [suffix,headers] of [['?pincio_qa=1',{}], ['',{ 'X-Pincio-QA':'1'}],['',{Referer:site+'/?utm_source=qa'}]]){
      const response=await run(path+suffix,{method:'POST',headers:{Origin:site,...headers}});
      assert.equal(response.status,409,path);
    }
  }
  assert.deepEqual(calls,{intake:0,metric:0});
});

test('seven built public routes keep normal HTML and explicitly marked QA pages are no-store and noindex',async()=>{
  const {run,calls}=fixture();
  for(const path of pages){
    for(const marker of ['','?pincio_qa=1']){
      const response=await run(path+marker,{headers:{'If-None-Match':'"old"'}});
      assert.equal(response.status,200,path);
      assert.equal(response.headers.get('etag'),null);
      const html=await response.text();
      assert.match(html,/id="pincio-qa-mode"/);
      assert.match(html,/if\(w\.__pincioQA\)return;/);
      if(marker){
        assert.equal(response.headers.get('cache-control'),'no-store');
        assert.match(response.headers.get('x-robots-tag'),/noindex/);
        assert.match(html,/let qa=true\|\|/);
        assert(!html.includes('googletagmanager.com/ns.html'));
      }
    }
  }
  assert.equal(calls.metric,2); // only the two ordinary short routes
  assert.equal(calls.intake,0);
});

test('three JS routes serve byte-identical source/build/Worker assets and version hashes, even if the binding fails',async()=>{
  const {run}=fixture();
  for(const name of ['site.js','premium-consular.js','curso-aire.js']){
    const bytes=await readFile(new URL(name,source));
    const hash=createHash('sha256').update(bytes).digest('hex').slice(0,12);
    assert.deepEqual(await readFile(new URL(name,dist)),bytes);
    const r=await run('/'+name+'?v='+hash);
    assert.equal(r.status,200);
    assert.deepEqual(Buffer.from(await r.arrayBuffer()),bytes);
    assert.match(r.headers.get('cache-control'),/must-revalidate/);
    const head=await run('/'+name,{method:'HEAD'});
    assert.equal(head.status,200);
    assert.equal(head.body,null);
  }
});

test('deployed media recovery receives only Range and never overrides the JS overlay',async()=>{
  const forwarded=[];
  const env={
    AIRE_PUBLIC:{fetch(req){forwarded.push(req);return new Response('partial',{status:206,headers:{'Content-Range':'bytes 0-6/7'}});}},
    ASSETS:{fetch(){throw Error('Unexpected asset call');}}
  };
  const response=await worker.fetch(new Request(site+'/assets/curso/modulo1-previa.mp4',{headers:{Range:'bytes=0-6',Cookie:'synthetic=1'}}),env);
  assert.equal(response.status,206);
  assert.equal(forwarded.length,1);
  assert.equal(forwarded[0].headers.get('Range'),'bytes=0-6');
  assert.equal(forwarded[0].headers.get('Cookie'),null);
  const js=await worker.fetch(new Request(site+'/curso-aire.js'),env);
  assert.equal(js.status,200);assert.equal(forwarded.length,1);
});

test('only approved public HTML fallback paths replace the invalid asset response',async()=>{
  const env={ASSETS:{fetch:()=>Response.json({success:false})}};
  const r=await worker.fetch(new Request(site+'/blog/passaporte.html'),env);
  assert.equal(r.status,200);
  const h=await r.text();assert.match(h,/<title>/i);assert.match(h,/pincio-qa-mode/);
  const unknown=await worker.fetch(new Request(site+'/not-in-fallback.html'),env);
  assert.equal(await unknown.text(),'{"success":false}');
});
