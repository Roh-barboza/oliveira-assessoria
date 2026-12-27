import {createEmailCaptureHandler} from './leads/email-capture.mjs';
import {qaRequest, rewriteHtml, overlayAsset} from './analytics-overlay.mjs';
import restored from './backup-pages.mjs';
// Preserve the narrowly scoped media/static recovery routing already active in production.
const repaired=new Set(["/site-aire.css","/premium-consular.js","/curso-aire.css","/curso-aire.js","/ambient-motion.js","/assets/curso/modulo1-poster.webp","/assets/curso/modulo1-poster.jpg","/assets/curso/modulo1-previa.vtt","/assets/curso/modulo1-previa.mp4"]);
const mediaTypes = {
  html:'text/html; charset=UTF-8', css:'text/css; charset=UTF-8', js:'text/javascript; charset=UTF-8',
  json:'application/json; charset=UTF-8', txt:'text/plain; charset=UTF-8', xml:'application/xml; charset=UTF-8',
  vtt:'text/vtt; charset=UTF-8', mp4:'video/mp4', woff2:'font/woff2', svg:'image/svg+xml',
  mjs:'text/javascript; charset=UTF-8', jpeg:'image/jpeg', gif:'image/gif', ico:'image/x-icon',
  webm:'video/webm', pdf:'application/pdf', woff:'font/woff',
  avif:'image/avif', webp:'image/webp', jpg:'image/jpeg', png:'image/png'
};
// Production public surface. The CRM worker owns storage and its own credentials.
import { conversionFromRequest, sendMetaConversion } from './meta-conversions.mjs';

const fallbackOrigin = "https://pincio.oliveira-assessoria-site.workers.dev";
const primaryOrigin = "https://pincioassessoria.com.br";
const redirectsToPrimary = new Set(["http://pincioassessoria.com.br", "http://www.pincioassessoria.com.br", "https://www.pincioassessoria.com.br"]);
function sameOrigin(request) {
  return request.headers.get("origin")===new URL(request.url).origin && request.headers.get("sec-fetch-site")!=="cross-site";
}
const intake = "https://pincio-homologacao.oliveira-assessoria-site.workers.dev";
const short = ["/curso-aire", "/assistente-passaporte"];
const retired = new Set(["/servicos/registro-filhos.html", "/servicos/certidoes-italianas.html","/servicos/carta-identita.html","/servicos/regularizacao-consular.html"]);
const privateHeaders = {"Cache-Control":"no-store, private","X-Robots-Tag":"noindex, nofollow","X-Content-Type-Options":"nosniff"};
const reject = status => Response.json({ok:false},{status,headers:privateHeaders});

// Workers Static Assets can ignore Range and return the entire MP4. Safari
// probes bytes=0-1 before it plays. Limit this fallback to the approved preview.
async function previewVideo(request, asset, headers) {
  headers.set("Accept-Ranges","bytes");
  const full = () => new Response(asset.body,{status:asset.status,headers});
  if (request.method !== "GET" || asset.status !== 200) return full();
  const match = /^bytes=(\d*)-(\d*)$/i.exec(request.headers.get("Range")?.trim() || "");
  if (!match || (!match[1] && !match[2])) return full();
  const validator = request.headers.get("If-Range");
  if (validator && (validator.startsWith("W/") ||
      (validator !== headers.get("ETag") && validator !== headers.get("Last-Modified")))) return full();

  // Stream full playback. Only buffer a partial slice of this size-checked clip.
  const buffered = headers.has("Content-Length") ? null : new Uint8Array(await asset.arrayBuffer());
  const size = buffered?.length ?? Number(headers.get("Content-Length"));
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
  if (start > end) {
    headers.set("Content-Range","bytes */" + size);
    headers.set("Content-Length","0");
    headers.set("Cache-Control","no-store");
    return new Response(null,{status:416,headers});
  }
  headers.set("Content-Range",`bytes ${start}-${end}/${size}`);
  headers.set("Content-Length",String(end - start + 1));
  if (buffered) return new Response(buffered.subarray(start,end+1),{status:206,headers});
  if (start === 0 && end === size - 1) return new Response(asset.body,{status:206,headers});
  const bytes = new Uint8Array(end - start + 1);
  const reader = asset.body.getReader();
  let offset = 0;
  try {
    while (offset <= end) {
      const {value,done} = await reader.read();
      if (done) throw Error("Incomplete preview video");
      if (offset + value.length > start) {
        bytes.set(value.subarray(Math.max(0,start-offset),end-offset+1),Math.max(0,offset-start));
      }
      offset += value.length;
    }
  } finally {
    await reader.cancel();
  }
  return new Response(bytes,{status:206,headers});
}

function metric(env, key) {
  try { env.EVENTS?.writeDataPoint({indexes:[key],blobs:[key],doubles:[1]}); } catch {}
}
function trackConversion(request, env, ctx, lead) {
  if (!env.PINCIO_META_CAPI_TOKEN || !ctx) return;
  const event = conversionFromRequest(request, Boolean(lead));
  if (!event) return;
  ctx.waitUntil(sendMetaConversion(env, event, lead?.whatsapp).then(
    accepted => metric(env, accepted ? 'meta_capi_aceito' : 'meta_capi_falha'),
    () => metric(env, 'meta_capi_falha')
  ));
}
const courseStages=new Set(["aula_inicio","aula_fim","aviso_clique","form_inicio","form_falha",
  "analise_clique","interesse_assessoria","interesse_curso","ficha_interacao",
  "checkout_curso","checkout_ebook","retencao_saida","email_captura","whatsapp_clique"]);
async function handleCourseStage(request,env,key) {
  if(request.method!=="POST")return new Response(null,{status:405,headers:{...privateHeaders,Allow:"POST"}});
  if(!sameOrigin(request))return reject(403);
  if(!courseStages.has(key))return reject(404);
  if(Number(request.headers.get("content-length")||0)>0)return reject(400);
  if(request.body) {
    // Some HTTP clients expose a readable but empty stream on a zero-byte POST.
    const reader=request.body.getReader();
    try {
      if(!(await reader.read()).done){reader.cancel().catch(()=>{});return reject(400)}
    } catch {return reject(400)}
  }
  metric(env,"curso_"+key);
  return new Response(null,{status:204,headers:privateHeaders});
}
async function handleLead(request,env,ctx) {
  if(request.method!=="POST") return new Response(null,{status:405,headers:{...privateHeaders,Allow:"POST"}});
  if(!sameOrigin(request))return reject(403);
  if(request.headers.get("content-type")?.split(";")[0].trim().toLowerCase()!=="application/json") return reject(415);
  if(!request.body || Number(request.headers.get("content-length")||0)>12288) return reject(413);
  const stream=request.body.getReader(), bytes=new Uint8Array(12288);
  let size=0, data;
  try {
    while(true){
      const part=await stream.read();
      if(part.done)break;
      if(size+part.value.length>bytes.length){stream.cancel().catch(()=>{});return reject(413)}
      bytes.set(part.value,size);size+=part.value.length;
    }
    data=JSON.parse(new TextDecoder().decode(bytes.subarray(0,size)));
  } catch { return reject(400); }
  if(!data || typeof data!=="object" || Object.keys(data).some(k=>!["nome","whatsapp","mensagem","area","website"].includes(k)) ||
    data.website || data.area!=="Assessoria Brasil e Itália" || ["nome","whatsapp","mensagem"].some(k=>typeof data[k]!=="string"))return reject(422);
  // Only this fixed service endpoint can be reached. No client cookies or tokens.
  try{
    const reply=await env.INTAKE.fetch(new Request(intake+"/api/leads",{
      method:"POST",headers:{"Origin":intake,"Content-Type":"application/json"},
      redirect:"manual",body:JSON.stringify(data),signal:AbortSignal.timeout(25000)
    }));
    if(!reply.ok)return reject([400,413,415,422,429].includes(reply.status)?reply.status:503);
    const receipt=await reply.json();
    if(receipt.ok!==true || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(receipt.protocol))return reject(503);
    if(reply.status===201) {
      metric(env,(data.mensagem.startsWith("[AIRE] (Assessoria e curso AIRE)")||data.mensagem.startsWith("[AIRE] (Curso AIRE e FAST IT)"))?"curso_aviso":data.mensagem.startsWith("[Passaporte italiano] (Assistente de passaporte)")?"passaporte_contato":"assessoria_contato");
      trackConversion(request, env, ctx, data);
    }
    return Response.json({ok:true,protocol:receipt.protocol},{status:reply.status,headers:privateHeaders});
  }catch{return reject(503)}
}
async function handleEmailCapture(request,env,origin) {
  // Both Workers validate the same allowlist. Forward only the normalized payload.
  let source;
  const store={async save(data){
    source=data.origem;
    const response=await env.INTAKE.fetch(new Request(intake+'/api/emails',{
      method:'POST',headers:{Origin:intake,'Content-Type':'application/json'},
      body:JSON.stringify(data),redirect:'manual',signal:AbortSignal.timeout(25000)
    }));
    if(response.status===429)return {limited:true};
    if(![200,201].includes(response.status))throw Error('CRM indisponível');
    const receipt=await response.json();
    if(receipt?.ok!==true)throw Error('Captura não confirmada');
    return {id:receipt.protocol,duplicate:response.status===200};
  }};
  const result=await createEmailCaptureHandler({store,allowedOrigins:new Set([origin])})(request);
  if(result.status===201)metric(env,'email_capturado_'+source);
  return result;
}
export default {
  async fetch(request,env,ctx) {
    const url = new URL(request.url);
    const path=url.pathname;
    if(redirectsToPrimary.has(url.origin)){
      if(!["GET","HEAD"].includes(request.method))return reject(403);
      return Response.redirect(primaryOrigin+path+url.search,301);
    }
    if(url.origin!==fallbackOrigin && url.origin!==primaryOrigin)return reject(404);
    const qa=qaRequest(request);
    if(qa && request.method==="POST" && (path.startsWith("/api/curso/etapas/")||["/api/leads","/api/emails","/api/meta/checkout","/api/meta/view"].includes(path)))return reject(409);
    if(path.startsWith("/api/curso/etapas/"))return handleCourseStage(request,env,path.slice("/api/curso/etapas/".length));
    if(path==="/api/leads")return handleLead(request,env,ctx);
    if(path==="/api/emails")return handleEmailCapture(request,env,url.origin);
    if(path==="/api/meta/view" || path==="/api/meta/checkout") {
      if(request.method!=="POST")return new Response(null,{status:405,headers:{...privateHeaders,Allow:"POST"}});
      if(!sameOrigin(request))return reject(403);
      trackConversion(request, env, ctx);
      return new Response(null,{status:204,headers:privateHeaders});
    }
    if(path.startsWith("/api/"))return reject(404);
    if(!["GET","HEAD"].includes(request.method))return reject(405);
    const overlay=overlayAsset(path,request.method);
    if(overlay)return overlay;
    const redirect = to=>Response.redirect(url.origin+to+url.search,301);
    if(path==="/blog" || path==="/blog/")return redirect("/conteudos.html");
    if(path==="/aire" || path==="/aire/")return redirect("/servicos/aire.html");
    if(path==="/bot-passaporte" || path==="/bot-passaporte/")return redirect("/assistente-passaporte");
    if(path==="/index.html")return redirect("/");
    if(retired.has(path))return redirect("/servicos.html");
    if(path==="/servicos/organizacao-documental.html")return redirect("/servicos/montagem-pasta-processual.html");
    for(const slug of short)if(path===slug+".html"||path===slug+"/")return redirect(slug);
    if(short.includes(path))url.pathname+=".html";
    if(path==="/")url.pathname="/index.html";
    if(repaired.has(path) && env.AIRE_PUBLIC){
      const h=new Headers();
      if(request.headers.has("Range"))h.set("Range",request.headers.get("Range"));
      return env.AIRE_PUBLIC.fetch(new Request(url,{method:request.method,headers:h,redirect:"manual"}));
    }
    const assetRequest = new Request(url, request);
    const contactScript = path === "/whatsapp-cta.js";
    if(url.pathname.endsWith(".html")){assetRequest.headers.delete("If-None-Match");assetRequest.headers.delete("If-Modified-Since");}
    if (contactScript) {
      // The optional destination is set at runtime; a cached or partial template is invalid.
      for (const name of ["If-None-Match", "If-Modified-Since", "If-Range", "Range"]) {
        assetRequest.headers.delete(name);
      }
    }
    let asset=await env.ASSETS.fetch(assetRequest);
    if(Object.hasOwn(restored,path)&&asset.status===200&&request.method==="GET"){
      const txt=await asset.clone().text();
      if(txt.length<600 && txt.trimStart().startsWith("{") && txt.includes('"success":false'))
        asset=new Response(restored[path],{headers:{"Content-Type":"text/html; charset=utf-8"}});
    }
    if(asset.status===404)return new Response('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>PINCIO | Página indisponível</title><link rel="stylesheet" href="/site.css"><main class="shell"><h1>Página não encontrada</h1><a href="/">Voltar à PINCIO</a></main></html>',{status:404,headers:{...privateHeaders,"Content-Type":"text/html; charset=utf-8"}});
    const h=new Headers(asset.headers);
    // ASSETS may omit the MIME type, including on HEAD and byte ranges.
    const extension=url.pathname.split('.').pop().toLowerCase();
    if(mediaTypes[extension] && (asset.ok || asset.status===304))h.set('Content-Type',mediaTypes[extension]);
    h.set("X-Content-Type-Options","nosniff");h.set("Referrer-Policy","strict-origin-when-cross-origin");
    h.set("X-Frame-Options","DENY");h.set("Permissions-Policy","camera=(), microphone=(), geolocation=()");
    if(path.startsWith("/ir/")){
      for(const [name,value] of Object.entries(privateHeaders)) h.set(name,value);
      h.set("Content-Security-Policy","default-src 'self'; base-uri 'self'; frame-ancestors 'none'; form-action 'none'; connect-src 'none'; style-src 'self' 'unsafe-inline'; img-src 'self' data:");
    }else if(extension!=='html' && /^[a-f0-9]{12}$/.test(url.searchParams.get('v')) && asset.ok)
      h.set('Cache-Control','public, max-age=31536000, immutable');
    else if(path.startsWith("/assets/")) h.set("Cache-Control","public, max-age=604800, stale-while-revalidate=86400");
    else h.set("Cache-Control","public, max-age=0, must-revalidate");
    if(!qa && request.method==="GET" && asset.ok && short.includes(path))metric(env, path==="/curso-aire"?"curso_visita":"passaporte_visita");
    if (path === "/assets/curso/modulo1-previa.mp4" && asset.ok) return previewVideo(request,asset,h);
    if (contactScript && asset.status === 200) {
      h.set("Cache-Control", "no-store");
      for (const name of ["ETag", "Last-Modified", "Content-Length", "Content-Encoding",
        "Content-MD5", "Accept-Ranges", "Content-Range"]) h.delete(name);
      if (request.method === "HEAD") return new Response(null, {headers:h});
      const raw = String(env.PINCIO_WHATSAPP_NUMBER || "").trim();
      const number = /^\+?[1-9][0-9]{9,14}$/.test(raw) ? raw.replace(/^\+/, "") : "";
      const script = (await asset.text()).replace('var WHATSAPP_NUMBER = "";',
        'var WHATSAPP_NUMBER = "' + number + '";');
      return new Response(script, {headers:h});
    }
    if(extension==="html" && asset.status===200 && !path.startsWith("/ir/")){
      for(const name of ["Content-Length","Content-Encoding","ETag","Last-Modified"])h.delete(name);
      if(qa){h.set("Cache-Control","no-store");h.set("X-Robots-Tag","noindex, nofollow");}
      return new Response(request.method==="HEAD"?null:rewriteHtml(await asset.text(),qa),{status:asset.status,headers:h});
    }
    return new Response(asset.body,{status:asset.status,headers:h});
  }
};
