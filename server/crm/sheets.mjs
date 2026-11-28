import {createHmac,randomUUID} from "node:crypto";
export function sheetsConfigured(env=process.env){
 try{const u=new URL(env.PINCIO_CRM_SCRIPT_URL);return u.origin==="https://script.google.com"&&!u.username&&!u.password&&/^\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(u.pathname)&&!u.search&&!u.hash&&typeof env.PINCIO_CRM_SHARED_SECRET==="string"&&env.PINCIO_CRM_SHARED_SECRET.length>=32;}catch{return false;}
}
const failure=(diagnostic,status=503)=>Object.assign(Error("Integração indisponível."),{status,diagnostic});
const scriptErrors=new Map([
 ["Integração indisponível.","script_config"],
 ["Base em homologação.","script_mode"],
 ["Estrutura financeira incompleta.","script_schema"],
 ["Base incompleta.","script_schema"],
 ["Estrutura da base alterada.","script_schema"],
 ["Base contém linhas vazias internas; manutenção necessária.","script_schema"],
 ["Capacidade da base; revisar arquivo.","script_schema"],
 ["Tente novamente.","script_lock"],
 ["Serviço temporariamente indisponível.","script_internal"]
]);
export async function sheetsCall({actor,action,data={},id=randomUUID()},env=process.env,fetcher=fetch){
 if(!sheetsConfigured(env))throw failure("server_config");
 const payload=JSON.stringify({actor,action,data,id}),ts=Date.now(),sig=createHmac("sha256",env.PINCIO_CRM_SHARED_SECRET).update(ts+"."+payload).digest("base64url");
 const options={redirect:"manual",signal:AbortSignal.timeout(11000),cache:"no-store"};
 let result;
 try{
  let response=await fetcher(env.PINCIO_CRM_SCRIPT_URL,{...options,method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({ts,payload,sig})});
  if(response.status===302||response.status===303){
   let output;
   try{output=new URL(response.headers.get("location"));}catch{throw failure("redirect_invalid");}
   if(output.origin==="https://accounts.google.com")throw failure("deployment_access");
   if(output.origin!=="https://script.googleusercontent.com"||output.username||output.password||output.pathname!=="/macros/echo")throw failure("redirect_invalid");
   response=await fetcher(output.href,options);
  }
  if(response.status===401||response.status===403)throw failure("deployment_access");
  if(response.status===404||response.status===410)throw failure("deployment_missing");
  if(!response.ok)throw failure("upstream_http");
  try{result=await response.json();}catch{throw failure("response_format");}
 }catch(err){if(err.diagnostic)throw err;throw failure(err.name==="TimeoutError"||err.name==="AbortError"?"timeout":"network");}
 if(!result||typeof result!=="object"||Array.isArray(result))throw failure("response_format");
 if(result.ok!==true){const status=[400,403,404,409,422,429,503].includes(result.status)?result.status:503;throw failure(status===403?"script_access":scriptErrors.get(result.error)||"script_rejected",status);}
 if(!result.data||typeof result.data!=="object")throw failure("response_format");
 return result.data;
}
