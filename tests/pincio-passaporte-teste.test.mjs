import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../server/public-site.mjs';

const origin = 'https://pincioassessoria.com.br';
const post = (path,env,headers={}) => worker.fetch(new Request(origin+'/api/passaporte/'+path,{
  method:'POST',headers:{origin,'Content-Type':'application/json',...headers},
  body:JSON.stringify({email:'teste@example.invalid',aceite:true})
}),env);

test('O teste exige origem própria e um serviço configurado', async () => {
  assert.equal((await post('teste',{})).status,503);
  assert.equal((await post('teste',{},{origin:'https://example.org'})).status,403);
  assert.equal((await post('admin',{})).status,404);
  assert.equal((await post('teste',{}, {'Content-Type':'text/plain'})).status,415);
});

test('Não expõe credenciais ou a chave e contabiliza apenas novos envios', async () => {
  const calls=[],metrics=[];
  const env={EVENTS:{writeDataPoint:event=>metrics.push(event.indexes[0])},
    PASSPORT:{fetch:async request=>{
      calls.push(request);
      return Response.json({key:'nao-expor'},{status:calls.length===1?201:200});
    }}};
  for(let i=0;i<2;i++){
    const res=await post('teste',env,{cookie:'nao-repassar',authorization:'nao-repassar','x-hotmart-hottok':'teste'});
    assert.deepEqual(await res.json(),{ok:true});
    assert.match(res.headers.get('cache-control'),/no-store/);
    assert.equal(calls[i].url,'https://passport.internal/api/passaporte/teste');
    for(const h of ['cookie','authorization','x-hotmart-hottok'])assert.equal(calls[i].headers.has(h),false);
  }
  assert.deepEqual(metrics,['passaporte_teste_entregue']);
});

test('A notificação de compra tem um destino fixo e falhas não confirmam entrega', async () => {
  const calls=[];
  const env={PASSPORT:{fetch:async req=>{calls.push(req);return Response.json({key:'nao-expor'},{status:401})}}};
  const res=await post('hotmart',env,{origin:'https://example.org','x-hotmart-hottok':'ficticio'});
  assert.equal(res.status,401);
  assert.equal(calls[0].headers.get('x-hotmart-hottok'),'ficticio');
  assert.deepEqual(await res.json(),{ok:false});
});

test('Extensão recebe apenas dados de validade',async()=>{
  const license={plan:0,trialUntil:100,expires:100,now:1};
  const env={PASSPORT:{fetch:async()=>Response.json({...license,key:'nao-expor',device:'privado'})}};
  const response=await post('licenca',env,{origin:'chrome-extension://simulado'});
  assert.deepEqual(await response.json(),license);
});
