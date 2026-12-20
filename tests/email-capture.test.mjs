import test from "node:test";
import assert from "node:assert/strict";
import { createEmailCaptureHandler, validateEmailCapture } from "../server/leads/email-capture.mjs";
const origin="https://pincioassessoria.com.br";
const valid={email:"Pessoa@Exemplo.com",origem:"popup_saida_curso",consentimento:true,website:""};
const req=(body=valid,headers={},method="POST")=>new Request(origin+"/api/emails",{method,headers:{origin,"content-type":"application/json",...headers},...(method==="POST"?{body:JSON.stringify(body)}:{})});

test("validateEmailCapture exige consentimento, origem conhecida e e-mail válido",()=>{
  assert.deepEqual(validateEmailCapture(valid),{email:"pessoa@exemplo.com",origem:"popup_saida_curso",consentimento:true});
  assert.equal(validateEmailCapture({...valid,consentimento:false}),null);
  assert.equal(validateEmailCapture({...valid,origem:"outra"}),null);
  assert.equal(validateEmailCapture({...valid,email:"sem-arroba"}),null);
  assert.equal(validateEmailCapture({...valid,website:"bot"}),null);
  assert.equal(validateEmailCapture({...valid,extra:1}),null);
});

test("handler grava, deduplica e rejeita abuso",async()=>{
  let calls=0;
  const store={save:async p=>{calls++;return {id:"123e4567-e89b-12d3-a456-426614174000",duplicate:calls>1};}};
  const run=createEmailCaptureHandler({store,allowedOrigins:new Set([origin])});
  assert.equal((await run(req())).status,201);
  assert.equal((await run(req())).status,200);
  assert.equal((await run(req(valid,{origin:"https://other.invalid"}))).status,403);
  assert.equal((await run(req(valid,{}, "GET"))).status,405);
  assert.equal((await run(req({...valid,consentimento:false}))).status,422);
  assert.equal(calls,2);
  assert.equal((await createEmailCaptureHandler({allowedOrigins:new Set([origin])})(req())).status,503);
  const limited=createEmailCaptureHandler({store:{save:async()=>({limited:true})},allowedOrigins:new Set([origin])});
  assert.equal((await limited(req())).status,429);
});
