import {createHash,randomUUID} from "node:crypto";
import {seal,unseal,nonce,cookie,makeCookie,permitted} from "./auth.mjs";
import {sheetsCall,sheetsConfigured} from "./sheets.mjs";
const headers={"Cache-Control":"no-store, private","X-Robots-Tag":"noindex, nofollow","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer"};
const reply=(b,status=200)=>Response.json(b,{status,headers});
const redir=(location,cookies=[])=>{const h=new Headers({...headers,Location:location});cookies.forEach(c=>h.append("Set-Cookie",c));return new Response(null,{status:303,headers:h});};
const SESSION="__Host-pincio-crm",STATE="__Host-pincio-oauth";
const ACTIONS=new Set(["dashboard","details","createLead","contact","sale","advance","paymentPlan","receivePayment","setFollowup","processNote","assignLead"]);
const PAGE_KEYS=new Set(["leads","tasks","clients","sales","processes","plans","installments"]);
function validRead(op,data){
 const page=value=>Number.isSafeInteger(value)&&value>0;
 if(op==="details"){
  return Object.keys(data).every(key=>["kind","parent","page"].includes(key))&&
   ["contacts","history","clientProcesses"].includes(data.kind)&&typeof data.parent==="string"&&
   /^[a-zA-Z0-9:_-]{1,100}$/.test(data.parent)&&page(data.page);
 }
 const {pages={},search="",origin="",service=""}=data;
 return Object.keys(data).every(key=>["pages","search","origin","service"].includes(key))&&
  typeof search==="string"&&search.length<=160&&typeof service==="string"&&service.length<=100&&
  ["","manual","site"].includes(origin)&&pages&&typeof pages==="object"&&!Array.isArray(pages)&&
  Object.entries(pages).every(([key,value])=>PAGE_KEYS.has(key)&&page(value));
}
export async function handleCrm(req,env){
 const url=new URL(req.url),op=url.searchParams.get("op")||"dashboard",origin=env.PINCIO_CRM_ORIGIN,key=env.PINCIO_CRM_SESSION_SECRET;
 if(env.PINCIO_CRM_ENABLED!=="1"||url.origin!==origin||!origin?.startsWith("https://")||!key||key.length<32||key===env.PINCIO_CRM_SHARED_SECRET||!env.PINCIO_CRM_ALLOWED_EMAILS?.split(",").some(email=>email.trim())||!env.PINCIO_GOOGLE_CLIENT_ID||!env.PINCIO_GOOGLE_CLIENT_SECRET||!sheetsConfigured(env))return reply({ok:false,error:"CRM aguardando configuração."},503);
 const redirectUri=origin+"/api/crm?op=callback";
 let stage="login";
 const callbackError=reason=>redir("/crm.html?erro="+reason,[makeCookie(STATE,"",0),makeCookie(SESSION,"",0)]);
 try{
  if(op==="login"&&req.method==="GET"){
   const state=nonce(),verifier=nonce(),challenge=createHash("sha256").update(verifier).digest("base64url");
   const query=new URLSearchParams({client_id:env.PINCIO_GOOGLE_CLIENT_ID,redirect_uri:redirectUri,response_type:"code",scope:"openid email",state,code_challenge:challenge,code_challenge_method:"S256",prompt:"select_account"});
   return redir("https://accounts.google.com/o/oauth2/v2/auth?"+query,[makeCookie(STATE,seal({type:"oauth",state,verifier,exp:Date.now()+600000},key),600)]);
  }
  if(op==="callback"&&req.method==="GET"){
   const s=unseal(cookie(req,STATE),key);if(s?.type!=="oauth"||s.state!==url.searchParams.get("state")||!url.searchParams.get("code"))return redir("/crm.html?erro=login",[makeCookie(STATE,"",0)]);
   stage="google_token";
   const token=await fetch("https://oauth2.googleapis.com/token",{method:"POST",body:new URLSearchParams({code:url.searchParams.get("code"),client_id:env.PINCIO_GOOGLE_CLIENT_ID,client_secret:env.PINCIO_GOOGLE_CLIENT_SECRET,redirect_uri:redirectUri,grant_type:"authorization_code",code_verifier:s.verifier}),signal:AbortSignal.timeout(8000)});
   if(!token.ok){const failure=await token.json().catch(()=>({}));return callbackError(failure.error==="invalid_client"?"google_credencial":"google_token");}
   const {access_token}=await token.json();if(!access_token)throw Error("OAuth failed");
   stage="google_perfil";
   const user=await fetch("https://openidconnect.googleapis.com/v1/userinfo",{headers:{Authorization:"Bearer "+access_token},signal:AbortSignal.timeout(8000)});
   if(!user.ok)throw Error("OAuth failed");
   const profile=await user.json();
   if(profile.email_verified!==true||!permitted(profile.email,env))return redir("/crm.html?erro=acesso",[makeCookie(STATE,"",0),makeCookie(SESSION,"",0)]);
   const email=profile.email.toLowerCase();
   // Sheet membership is checked before issuing a session and on every operation.
   stage="planilha";
   await sheetsCall({actor:email,action:"dashboard"},env);
   return redir("/crm.html",[makeCookie(STATE,"",0),makeCookie(SESSION,seal({type:"session",email,exp:Date.now()+28800000},key),28800)]);
  }
  const session=unseal(cookie(req,SESSION),key);
  if(session?.type!=="session"||!permitted(session.email,env))return reply({ok:false,error:"Faça login."},401);
  if(req.method==="POST"&&(req.headers.get("origin")!==origin||req.headers.get("sec-fetch-site")==="cross-site"))return reply({ok:false,error:"Origem inválida."},403);
  if(op==="logout"&&req.method==="POST")return redir("/crm.html",[makeCookie(SESSION,"",0)]);
  const read=op==="dashboard"||op==="details";
  if(!ACTIONS.has(op)||(req.method!=="POST"&&!(op==="dashboard"&&req.method==="GET")))return reply({ok:false,error:"Operação inválida."},405);
  let data={},id=randomUUID();
  if(req.method==="POST"){
   if(req.headers.get("content-type")?.split(";")[0]!=="application/json")return reply({ok:false,error:"Formato inválido."},415);
   const parts=[];let bytes=0;for await(const chunk of req.body||[]){bytes+=chunk.length;if(bytes>8192)return reply({ok:false,error:"Solicitação grande demais."},413);parts.push(Buffer.from(chunk));}
   let body;
   try{body=JSON.parse(Buffer.concat(parts).toString());}catch{return reply({ok:false,error:"JSON inválido."},400);}
   data=body?.data;
   if(!data||typeof data!=="object"||Array.isArray(data)||
      (read?!validRead(op,data):typeof body.id!=="string"||!/^[a-f0-9-]{36}$/i.test(body.id))){
    return reply({ok:false,error:"Dados inválidos."},422);
   }
   if(!read)id=body.id;
  }
  return reply({ok:true,data:await sheetsCall({actor:session.email,action:op,data,id},env)});
 }catch(e){
  if(op==="callback"&&req.method==="GET"){
   const permittedDiagnostics=new Set(["server_config","redirect_invalid","deployment_access","deployment_missing","upstream_http","response_format","timeout","network","script_config","script_mode","script_schema","script_lock","script_internal","script_rejected"]);
   const reason=stage==="planilha"?(e.status===403?"planilha_acesso":permittedDiagnostics.has(e.diagnostic)?"base_"+e.diagnostic:"planilha"):stage;
   console.warn("PINCIO CRM callback:",reason);
   return callbackError(reason);
  }
  return reply({ok:false,error:"Não foi possível concluir a operação."},[403,404,409,422,429,503].includes(e.status)?e.status:503);
 }
}
