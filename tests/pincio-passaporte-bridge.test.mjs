import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import worker from '../server/public-site.mjs';

const home='https://pincioassessoria.com.br';
const prefix=home+'/api/passaporte/';
const license={key:'PIN-ABCDE-ABCDE-ABCDE-ABCDE-ABCDE',install:'a'.repeat(32),activate:true};
const entitlement={plan:7,trialUntil:null,now:1000,expires:1000+7*86400000};
const demoToken='fixture-'.repeat(4);
const ip='192.0.2.10';
const defaults={'CF-Connecting-IP':ip,'Content-Type':'application/json; charset=utf-8'};
const hook={'X-Hotmart-Hottok':demoToken};

function context() {
  const calls=[],limits=[];
  const limiter=group=>({limit:async ({key})=>{limits.push([group,key]);return {success:true}}});
  const env={
    PASSPORT_LICENSE_LIMIT:limiter('license'),
    PASSPORT_HOTMART_LIMIT:limiter('hotmart'),
    PASSPORT:{async fetch(request){
      calls.push(request);
      return Response.json(request.url.endsWith('licenca') ? {...entitlement,key:license.key,install:license.install} :
        {ok:true,secret:'omitted'},{status:request.url.endsWith('licenca')?200:201,headers:{'Set-Cookie':'private=fixture'}});
    }}
  };
  return {env,calls,limits};
}
function post(env,route='licenca',body=license,headers={}) {
  return worker.fetch(new Request(prefix+route,{method:'POST',
    headers:{...defaults,...headers},body:typeof body==='string'||body instanceof ReadableStream?body:JSON.stringify(body),duplex:'half'
  }),env);
}

test('Somente duas rotas POST no domínio principal, sem teste ou administração',async()=>{
  const {calls,env}=context();
  for(const path of ['teste','admin','licenca/','foo','hotmart/'])assert.equal((await post(env,path)).status,404);
  for(const path of ['licenca','hotmart']){
    for(const method of ['GET','HEAD','PUT','OPTIONS']){
      const r=await worker.fetch(new Request(prefix+path,{method}),env);
      assert.equal(r.status,405);assert.equal(r.headers.get('allow'),'POST');
    }
    assert.equal((await post(env,path+'?key=ignored')).status,400);
  }
  const url='https://pincio.oliveira-assessoria-site.workers.dev/api/passaporte/hotmart';
  assert.equal((await worker.fetch(new Request(url,{method:'POST'}),env)).status,404);
  assert.equal(calls.length,0);
});

test('Sem serviço, sem controle de requisições ou sem IP da borda, nada é encaminhado',async()=>{
  const {calls,env}=context();
  assert.equal((await post({})).status,503);
  assert.equal((await post({...env,PASSPORT:null})).status,503);
  assert.equal((await post({...env,PASSPORT_LICENSE_LIMIT:null})).status,503);
  assert.equal((await post({...env,PASSPORT_HOTMART_LIMIT:null},'hotmart',{},hook)).status,503);
  assert.equal((await post(env,'licenca',license,{'CF-Connecting-IP':'','X-Forwarded-For':ip})).status,503);
  for(const limit of [async()=>{throw Error('private')},async()=>({})]){
    assert.equal((await post({...env,PASSPORT_LICENSE_LIMIT:{limit}})).status,503);
  }
  assert.equal(calls.length,0);
});

test('Limite excedido impede ambas as chamadas ao serviço',async()=>{
  const {calls,env}=context();
  const deny={limit:async()=>({success:false})};
  env.PASSPORT_LICENSE_LIMIT=env.PASSPORT_HOTMART_LIMIT=deny;
  for(const path of ['licenca','hotmart']){
    const r=await post(env,path,{},hook);
    assert.equal(r.status,429);assert.equal(r.headers.get('retry-after'),'60');
  }
  assert.equal(calls.length,0);
});

test('Tipo de conteúdo, UTF-8, corpo e tamanho declarados são verificados',async()=>{
  const {calls,env}=context();
  for(const headers of [{'content-type':'text/plain'},{'content-encoding':'gzip'}]){
    const opts={...defaults};
    Object.keys(headers).forEach(k=>{for(const h of Object.keys(opts))if(h.toLowerCase()===k)delete opts[h]});
    assert.equal((await worker.fetch(new Request(prefix+'licenca',{method:'POST',headers:{...opts,...headers},body:'{}'}),env)).status,415);
  }
  for(const body of ['','{','[]','null',{}, {...license,debug:true}, {...license,activate:1},{...license,install:''}]) {
    assert.equal((await post(env,'licenca',body)).status,400);
  }
  const invalid=new Uint8Array([123,34,107,34,58,34,255,34,125]);
  assert.equal((await worker.fetch(new Request(prefix+'hotmart',{method:'POST',headers:{...defaults,...hook},body:invalid}),env)).status,400);
  assert.equal((await post(env,'licenca',license,{'Content-Length':'2049'})).status,413);
  assert.equal((await post(env,'licenca',license,{'Content-Length':'0'})).status,400);
  assert.equal(calls.length,0);
});

test('Conta bytes mesmo sem Content-Length e com fluxo fragmentado',async()=>{
  const {calls,env}=context();
  for(const [route,max] of [['licenca',2048],['hotmart',65536]]) {
    const body=new ReadableStream({start(controller){
      controller.enqueue(new Uint8Array(max));controller.enqueue(new Uint8Array(1));controller.close();
    }});
    assert.equal((await post(env,route,body,hook)).status,413);
  }
  assert.equal(calls.length,0);
});

test('A extensão recebe apenas validade e a credencial da Hotmart não vai para a licença',async()=>{
  const {calls,limits,env}=context();
  const response=await post(env,'licenca',license,{origin:'chrome-extension://'+'a'.repeat(32),cookie:'fixture=123',authorization:'fixture',...hook});
  assert.equal(response.status,200);
  assert.deepEqual(await response.json(),entitlement);
  assert.match(response.headers.get('cache-control'),/no-store/);
  assert.equal(response.headers.get('set-cookie'),null);
  assert.deepEqual(limits,[['license','license:'+ip]]);
  assert.equal(calls[0].url,'https://passport.internal/api/passaporte/licenca');
  assert.equal(calls[0].redirect,'error');
  assert.deepEqual([...calls[0].headers.keys()],['content-type']);
  assert.deepEqual(await calls[0].json(),license);
});

test('A notificação mantém os bytes e o Hottok, sem cookies, URL externa ou campos do serviço',async()=>{
  const {calls,limits,env}=context();
  assert.equal((await post(env,'hotmart',{})).status,401);
  assert.equal(calls.length,0);
  const payload='{"id": "exemplo", "event": "TESTE", "descricao": "ação"}';
  const r=await post(env,'hotmart',payload,{...hook,authorization:'fixture',cookie:'local=testing'});
  assert.equal(r.status,201);
  assert.deepEqual(await r.json(),{ok:true});
  assert.deepEqual(limits.at(-1),['hotmart','hotmart:'+ip]);
  assert.equal(calls[0].url,'https://passport.internal/api/passaporte/hotmart');
  assert.deepEqual([...calls[0].headers.keys()],['content-type','x-hotmart-hottok']);
  assert.equal(calls[0].headers.get('x-hotmart-hottok'),demoToken);
  assert.equal(await calls[0].text(),payload);
});

test('Confirmação inválida ou indisponibilidade não libera chave, venda ou prazo de teste',async()=>{
  const {env}=context();
  for(const receipt of [{},null,{...entitlement,plan:0},{...entitlement,expires:5},{...entitlement,now:0},{...entitlement,expires:Number.MAX_SAFE_INTEGER}]) {
    env.PASSPORT.fetch=async()=>Response.json(receipt);
    assert.equal((await post(env)).status,503);
    assert.equal((await post(env,'hotmart',{},hook)).status,503);
  }
  env.PASSPORT.fetch=async()=>{throw Error('detalhe interno')};
  assert.equal((await post(env)).status,503);
  for(const status of [401,403,409,422,429,500]){
    env.PASSPORT.fetch=async()=>Response.json({error:'privado'},{status});
    const r=await post(env);
    assert.equal(r.status,status===500?503:status);
    assert.deepEqual(await r.json(),{ok:false});
  }
});

test('Homologação isolada da produção, do CRM e dos serviços públicos',async()=>{
  const conf=async file=>JSON.parse(await readFile(new URL('../'+file,import.meta.url),'utf8'));
  const stage=await conf('wrangler.passport-staging.jsonc');
  const prod=await conf('wrangler.public.jsonc');
  assert.notEqual(stage.name,prod.name);
  assert.equal(stage.compatibility_date,'2026-06-01');
  assert.deepEqual(stage.compatibility_flags,['fetch_redirect_error']);
  assert.equal(stage.workers_dev,false);assert.equal(stage.preview_urls,false);
  assert(!stage.routes && !stage.route);
  assert.deepEqual(stage.services,[{binding:'PASSPORT',service:'pincio-passaporte-qa-licencas'}]);
  assert.deepEqual(stage.ratelimits.map(s=>s.name),['PASSPORT_LICENSE_LIMIT','PASSPORT_HOTMART_LIMIT']);
  assert.equal(new Set(stage.ratelimits.map(s=>s.namespace_id)).size,2);
  assert(!prod.services.some(s=>s.binding==='PASSPORT'));
});
