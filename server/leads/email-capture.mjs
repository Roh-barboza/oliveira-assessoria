// Captura de e-mail para remarketing (popup de saída / oferta do guia AIRE).
// Grava no CRM (planilha) com origem e consentimento LGPD explícito.
// Nunca envia e-mail para o titular a partir daqui.
const origins = new Set(["popup_saida_curso", "oferta_ebook_aire", "pagina_curso_aire"]);
const headers = {"Cache-Control":"no-store, private","X-Robots-Tag":"noindex, nofollow","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer"};
const reply = (body,status=200,extra={}) => Response.json(body,{status,headers:{...headers,...extra}});
const error = (status,message,extra={}) => reply({ok:false,error:message},status,extra);
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateEmailCapture(body) {
  if(!body || typeof body!=="object" || Array.isArray(body) ||
     Object.keys(body).some(k=>!["email","origem","consentimento","website"].includes(k)) ||
     (body.website!==undefined && body.website!=="") ||
     body.consentimento!==true ||
     typeof body.email!=="string" || typeof body.origem!=="string" ||
     !origins.has(body.origem)) return null;
  const email=body.email.trim().toLowerCase();
  if(email.length<5||email.length>254||!emailPattern.test(email)||/[\x00-\x1f\x7f]/.test(email)) return null;
  return {email,origem:body.origem,consentimento:true};
}

export function createEmailCaptureHandler({store,allowedOrigins}) {
  return async request=>{
    if(request.method!=="POST") return error(405,"Método não permitido.",{Allow:"POST"});
    const origin=request.headers.get("origin");
    if(!allowedOrigins.has(origin)||new URL(request.url).origin!==origin||request.headers.get("sec-fetch-site")==="cross-site") return error(403,"Origem não autorizada.");
    if(request.headers.get("content-type")?.split(";")[0].trim().toLowerCase()!=="application/json") return error(415,"Formato inválido.");
    const length=Number(request.headers.get("content-length")||0);
    if(!request.body||length>2048) return error(413,"Solicitação inválida.");
    let payload;
    try {
      // Enforce the limit even when Content-Length is absent.
      const reader=request.body.getReader(), bytes=new Uint8Array(2048);
      let size=0;
      for (;;) {
        const {done,value}=await reader.read();
        if (done) break;
        if (size+value.length>bytes.length) {
          reader.cancel().catch(()=>{});
          return error(413,"Solicitação inválida.");
        }
        bytes.set(value,size);
        size+=value.length;
      }
      payload=validateEmailCapture(JSON.parse(new TextDecoder().decode(bytes.subarray(0,size))));
    }
    catch { return error(400,"Solicitação inválida."); }
    if(!payload) return error(422,"Confira o e-mail e o consentimento.");
    if(!store) return error(503,"Recebimento temporariamente indisponível.");
    try {
      const result=await store.save(payload);
      if(result.limited) return error(429,"Limite temporário de envios. Tente mais tarde.",{"Retry-After":"3600"});
      if(typeof result.id!=="string"||!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(result.id)) return error(503,"Não foi possível confirmar a gravação.");
      return reply({ok:true,protocol:result.id},result.duplicate?200:201);
    } catch { return error(503,"Não foi possível confirmar a gravação."); }
  };
}
