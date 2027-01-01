import {renderPremium} from './premium.mjs';
import {handlePreanalysis,rewritePreanalysisLinks} from './preanalysis.mjs';
import {repairedAsset,rewriteAssetRevisions} from './pincio-repairs.mjs';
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
function metric(env, key) {
  try { env.EVENTS?.writeDataPoint({indexes:[key],blobs:[key],doubles:[1]}); } catch {}
}
function trackConversion(request, env, ctx, lead) {
  if (!env.PINCIO_META_CAPI_TOKEN || !ctx) return;
  const event = conversionFromRequest(request, lead === 'InitiateCheckout' ? lead : Boolean(lead));
  if (!event) return;
  ctx.waitUntil(sendMetaConversion(env, event, lead?.whatsapp).then(
    accepted => metric(env, accepted ? 'meta_capi_aceito' : 'meta_capi_falha'),
    () => metric(env, 'meta_capi_falha')
  ));
}
const courseStages=new Set(["aula_inicio","aula_fim","aviso_clique","form_inicio","form_falha","checkout_curso","checkout_ebook","retencao_saida","email_captura"]);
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
  if(!data || typeof data!=="object" || Object.keys(data).some(k=>!["nome","whatsapp","email","canal_contato","consentimento_contato","mensagem","area","website"].includes(k)) ||
    data.website || data.area!=="Assessoria Brasil e Itália" || ["nome","mensagem"].some(k=>typeof data[k]!=="string") || (data.canal_contato==="email" ? typeof data.email!=="string"||data.consentimento_contato!==true||data.whatsapp!==undefined||!/^\[(AIRE|Fast It)\](?:\s|$)/.test(data.mensagem) : typeof data.whatsapp!=="string"||data.email!==undefined||data.canal_contato!==undefined||data.consentimento_contato!==undefined))return reject(422);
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
async function handleEmailCapture(request,env){
  if(request.method!=="POST") return new Response(null,{status:405,headers:{...privateHeaders,Allow:"POST"}});
  if(!sameOrigin(request))return reject(403);
  if(request.headers.get("content-type")?.split(";")[0].trim().toLowerCase()!=="application/json") return reject(415);
  if(!request.body || Number(request.headers.get("content-length")||0)>2048) return reject(413);
  let data;
  try{ data=JSON.parse(await request.text()); }catch{ return reject(400); }
  if(!data || typeof data!=="object" || Object.keys(data).some(k=>!["email","origem","consentimento","website"].includes(k)) ||
    data.website || data.consentimento!==true || typeof data.email!=="string" || typeof data.origem!=="string")return reject(422);
  try{
    const reply=await env.INTAKE.fetch(new Request(intake+"/api/emails",{
      method:"POST",headers:{"Origin":intake,"Content-Type":"application/json"},
      redirect:"manual",body:JSON.stringify(data),signal:AbortSignal.timeout(25000)
    }));
    if(!reply.ok)return reject([400,413,415,422,429].includes(reply.status)?reply.status:503);
    const receipt=await reply.json();
    if(receipt.ok!==true || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(receipt.protocol))return reject(503);
    if(reply.status===201) metric(env,"email_capturado_"+data.origem);
    return Response.json({ok:true,protocol:receipt.protocol},{status:reply.status,headers:privateHeaders});
  }catch{return reject(503)}
}
function isInternalPreview(params){
 const value=k=>(params.get(k)||'').trim().toLowerCase();
 const source=value('utm_source'),medium=value('utm_medium');
 return value('qa')==='interno'||(source==='qa_pincio'&&medium==='teste')||
   (source==='qa'&&(!medium||medium==='(not set)'))||
   (['tagassistant.google.com','eventsmanager.facebook.com'].includes(source)&&medium==='referral');
}
function previewOnly(response,url,request){
 if(!isInternalPreview(url.searchParams)||request.method!=='GET'||response.status!==200||
    !response.headers.get('Content-Type')?.includes('text/html'))return response;
 const h=new Headers(response.headers);
 h.set('Cache-Control','private, no-store');
 h.set('X-Robots-Tag','noindex');
 h.delete('etag');h.delete('content-length');
 h.append('Content-Security-Policy',"connect-src 'none'; form-action 'none'; script-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; frame-src 'none'");
 const out=new HTMLRewriter().on('a[href]',{element(el){
   const href=el.getAttribute('href');if(!href||href.startsWith('#')||el.hasAttribute('download'))return;
   let target;try{target=new URL(href,url)}catch{return}
   if(target.origin!==url.origin||target.pathname.startsWith('/api/'))return;
   target.searchParams.set('qa','interno');el.setAttribute('href',target.pathname+target.search+target.hash);
 }});
 if(url.pathname!=='/analise-gratuita')out.on('body',{element(el){
   el.prepend('<p role="status">Teste interno · Medição e envio de formulários desativados.</p>',{html:true});
 }});
 return out.transform(new Response(response.body,{headers:h}));
}

const editorialPath = "/blog/o-que-e-aire-e-por-que-atualizar.html";
const editorialApproved = "<!-- PINCIO-PIN-001-REVISAO -->\n<h2>Já tenho cidadania: devo iniciar um pedido novo?</h2>\n<p>Depende da origem do reconhecimento. Se ele aconteceu no Consulado-Geral de São Paulo ou do Rio de Janeiro, essas sedes informam que encaminham o pedido cadastral ao município competente no próprio procedimento de cidadania. Nesses casos, verifique primeiro se a ficha consular existe e se é necessário associar a conta FAST IT. <small>Fontes: <a href=\"https://conssanpaolo.esteri.it/pt/servizi-consolari-e-visti/servizi-per-il-cittadino-italiano/anagrafe-degli-italiani-residenti-allestero-aire/\" target=\"_blank\" rel=\"noopener noreferrer\">Consulado-Geral da Itália em São Paulo</a> · <a href=\"https://consriodejaneiro.esteri.it/br/servizi-consolari-e-visti/servizi-per-il-cittadino-italiano/anagrafe-degli-italiani-residenti-allestero-aire/\" target=\"_blank\" rel=\"noopener noreferrer\">Consulado-Geral da Itália no Rio de Janeiro</a>.</small></p>\n<p>Se o reconhecimento foi por sentença, a situação pode ser diferente. São Paulo mantém uma instrução própria para a inscrição judicial: além do formulário, prevê documentos de identificação, comprovante recente em nome do requerente adulto, extratos italianos pertinentes e a sentença. Quem obteve a cidadania por residência em um comune também deve verificar a via específica publicada pela sede. <small>Fontes: <a href=\"https://conssanpaolo.esteri.it/pt/servizi-consolari-e-visti/servizi-per-il-cittadino-italiano/anagrafe-degli-italiani-residenti-allestero-aire/\" target=\"_blank\" rel=\"noopener noreferrer\">Consulado-Geral da Itália em São Paulo</a> · <a href=\"https://conssanpaolo.esteri.it/pt/servizi-consolari-e-visti/servizi-per-il-cittadino-italiano/anagrafe-degli-italiani-residenti-allestero-aire/iscrizione-aire-a-seguito-di-cittadinanza-riconosciuta-tramite-sentenza/\" target=\"_blank\" rel=\"noopener noreferrer\">Consulado-Geral da Itália em São Paulo</a>.</small></p>\n<h2>O endereço define quais orientações seguir</h2>\n<p>São Paulo atende SP, MT, MS, AC e RO. A Embaixada em Brasília atende, entre outros, DF, GO e TO. Não se escolhe livremente a representação pela facilidade de obter atendimento: a residência é o ponto de partida. A lista de documentos e o modo de incluir familiares podem variar. <small>Fontes: <a href=\"https://conssanpaolo.esteri.it/pt/servizi-consolari-e-visti/servizi-per-il-cittadino-italiano/anagrafe-degli-italiani-residenti-allestero-aire/\" target=\"_blank\" rel=\"noopener noreferrer\">Consulado-Geral da Itália em São Paulo</a> · <a href=\"https://ambbrasilia.esteri.it/pt/servizi-consolari-e-visti/servizi-per-il-cittadino-italiano/cadastro-consular/primeira-inscricao-no-cadastro-consular-da-embaixada/\" target=\"_blank\" rel=\"noopener noreferrer\">Embaixada da Itália em Brasília</a>.</small></p>\n<p>Exemplo: na via judicial de São Paulo, cada cidadão adulto deve apresentar seu pedido individual. Brasília, em sua página de primeira inscrição, indica uma solicitação conjunta para cônjuges que sejam ambos italianos e admite, sob condições, comprovante de endereço do outro cônjuge. Não replique automaticamente os anexos de uma sede em outra. <small>Fontes: <a href=\"https://conssanpaolo.esteri.it/pt/servizi-consolari-e-visti/servizi-per-il-cittadino-italiano/anagrafe-degli-italiani-residenti-allestero-aire/iscrizione-aire-a-seguito-di-cittadinanza-riconosciuta-tramite-sentenza/\" target=\"_blank\" rel=\"noopener noreferrer\">Consulado-Geral da Itália em São Paulo</a> · <a href=\"https://ambbrasilia.esteri.it/pt/servizi-consolari-e-visti/servizi-per-il-cittadino-italiano/cadastro-consular/primeira-inscricao-no-cadastro-consular-da-embaixada/\" target=\"_blank\" rel=\"noopener noreferrer\">Embaixada da Itália em Brasília</a>.</small></p>\n<h2>Como verificar e preparar o pedido no FAST IT</h2>\n<p>O FAST IT é o portal institucional de serviços consulares: criar uma conta não confirma a inscrição. Entre no endereço oficial https://serviziconsolari.esteri.it/ e confira sua ficha ou solicite a associação, quando cabível. Consulte os protocolos anteriores, compare seus dados com os documentos e siga a lista de anexos da sede correta. Preserve sua senha e códigos de acesso; não os entregue a terceiros. <small>Fontes: <a href=\"https://conssanpaolo.esteri.it/pt/servizi-consolari-e-visti/servizi-per-il-cittadino-italiano/anagrafe-degli-italiani-residenti-allestero-aire/\" target=\"_blank\" rel=\"noopener noreferrer\">Consulado-Geral da Itália em São Paulo</a> · <a href=\"https://conssanpaolo.esteri.it/pt/servizi-consolari-e-visti/servizi-per-il-cittadino-italiano/anagrafe-degli-italiani-residenti-allestero-aire/dubbi-ed-errori-frequenti/\" target=\"_blank\" rel=\"noopener noreferrer\">Consulado-Geral da Itália em São Paulo</a> · <a href=\"https://consriodejaneiro.esteri.it/br/servizi-consolari-e-visti/servizi-per-il-cittadino-italiano/anagrafe-degli-italiani-residenti-allestero-aire/\" target=\"_blank\" rel=\"noopener noreferrer\">Consulado-Geral da Itália no Rio de Janeiro</a> · <a href=\"https://consbelohorizonte.esteri.it/pt/servizi-consolari-e-visti/servizi-per-il-cittadino-italiano/anagrafe-degli-italiani-residenti-allestero-aire/\" target=\"_blank\" rel=\"noopener noreferrer\">Consulado-Geral da Itália em Belo Horizonte</a>.</small></p>\n<p>Se já existe cadastro e a mudança foi de residência, avalie a atualização de endereço ou a transferência de circunscrição antes de iniciar uma primeira inscrição. Casamento, divórcio e nascimento de filhos podem exigir procedimentos de registro civil distintos. Em São Paulo e no Rio, as páginas do AIRE orientam que essas alterações civis não sejam realizadas pelo FAST IT. <small>Fontes: <a href=\"https://conssanpaolo.esteri.it/pt/servizi-consolari-e-visti/servizi-per-il-cittadino-italiano/anagrafe-degli-italiani-residenti-allestero-aire/\" target=\"_blank\" rel=\"noopener noreferrer\">Consulado-Geral da Itália em São Paulo</a> · <a href=\"https://consriodejaneiro.esteri.it/br/servizi-consolari-e-visti/servizi-per-il-cittadino-italiano/anagrafe-degli-italiani-residenti-allestero-aire/\" target=\"_blank\" rel=\"noopener noreferrer\">Consulado-Geral da Itália no Rio de Janeiro</a>.</small></p>\n<h2>Três prazos que não devem ser confundidos</h2>\n<p>90 dias: prazo para declarar a transferência de residência para o exterior, quando aplicável. 180 dias: referência para a fase consular do requerimento completo, com encaminhamento ao município. A etapa municipal pode ter duração diferente. 30 dias: prazo indicado pelo Ministério para complementar a documentação de inscrição quando houver exigência. A ausência de resposta pode cancelar o protocolo. <small>Fontes: <a href=\"https://www.esteri.it/it/servizi-opportunita/italiani-all-estero/aire_0/\" target=\"_blank\" rel=\"noopener noreferrer\">MAECI</a> · <a href=\"https://conssanpaolo.esteri.it/pt/servizi-consolari-e-visti/servizi-per-il-cittadino-italiano/anagrafe-degli-italiani-residenti-allestero-aire/\" target=\"_blank\" rel=\"noopener noreferrer\">Consulado-Geral da Itália em São Paulo</a>.</small></p>\n<p>Guarde o comprovante do envio e consulte o andamento. Se precisar comprovar a inscrição, solicite ao comune competente o certificado aplicável ou confira os serviços digitais disponíveis. Em São Paulo, a FAQ esclarece que, em situações específicas, uma solicitação já transmitida ao município permite prosseguir com o agendamento do passaporte; isso não dispensa outros requisitos. <small>Fontes: <a href=\"https://conssanpaolo.esteri.it/pt/servizi-consolari-e-visti/servizi-per-il-cittadino-italiano/anagrafe-degli-italiani-residenti-allestero-aire/dubbi-ed-errori-frequenti/\" target=\"_blank\" rel=\"noopener noreferrer\">Consulado-Geral da Itália em São Paulo</a> · <a href=\"https://consbelohorizonte.esteri.it/pt/servizi-consolari-e-visti/servizi-per-il-cittadino-italiano/anagrafe-degli-italiani-residenti-allestero-aire/\" target=\"_blank\" rel=\"noopener noreferrer\">Consulado-Geral da Itália em Belo Horizonte</a>.</small></p>\n";
export function reviseAireArticle(html) {
 const anchor='<h2>Por que manter atualizado importa tanto</h2>';
 const old=/<p>A inscrição e a atualização do AIRE têm prazo máximo legal de <strong>180 dias<\/strong>[^<]*(?:<[^>]+>[^<]*)*?<\/p>/;
 if(html.includes('<!-- PINCIO-PIN-001-REVISAO -->') || html.split(anchor).length!==2 || !old.test(html)) return html;
 const replacement='<p>Os prazos dependem da etapa e do serviço. Consulte os três prazos explicados acima e as instruções oficiais do consulado competente.</p>';
 let out=html.replace(anchor,()=>editorialApproved+anchor).replace(old,replacement);
 out=out.replace(/"dateModified"\s*:\s*"2026-12-20"/,'"dateModified":"2026-12-30"');
 out=out.replace('<time datetime="2026-12-20">20 de dezembro de 2026</time>','<time datetime="2026-12-30">30 de dezembro de 2026</time>');
 return out;
}
async function editorialResponse(response,path) {
 if(path!==editorialPath) return response;
 const html=await response.text(), next=reviseAireArticle(html);
 const headers=new Headers(response.headers);
 headers.delete('content-length');headers.delete('etag');headers.delete('content-encoding');
 return new Response(next,{status:response.status,statusText:response.statusText,headers});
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
    if(path.startsWith("/api/curso/etapas/"))return handleCourseStage(request,env,path.slice("/api/curso/etapas/".length));
    if(path==="/api/leads")return handleLead(request,env,ctx);
    if(path==="/api/emails")return handleEmailCapture(request,env);
    if(path==="/api/meta/checkout") {
      if(request.method!=="POST")return new Response(null,{status:405,headers:{...privateHeaders,Allow:"POST"}});
      if(!sameOrigin(request))return reject(403);
      trackConversion(request, env, ctx, 'InitiateCheckout');
      return new Response(null,{status:204,headers:privateHeaders});
    }
    if(path==="/api/meta/view") {
      if(request.method!=="POST")return new Response(null,{status:405,headers:{...privateHeaders,Allow:"POST"}});
      if(!sameOrigin(request))return reject(403);
      trackConversion(request, env, ctx);
      return new Response(null,{status:204,headers:privateHeaders});
    }
    if(path.startsWith("/api/"))return reject(404);
    if(!["GET","HEAD"].includes(request.method))return reject(405);
    const redirect = to=>Response.redirect(url.origin+to+url.search,301);
    if(path==="/analise-gratuita/")return redirect("/analise-gratuita");
    const preanalysis=renderPremium(request,path)||handlePreanalysis(request,path); if(preanalysis)return previewOnly(preanalysis,url,request);
    if(path==="/blog" || path==="/blog/")return redirect("/conteudos.html");
    if(path==="/aire" || path==="/aire/")return redirect("/servicos/aire.html");
    if(path==="/bot-passaporte" || path==="/bot-passaporte/")return redirect("/assistente-passaporte");
    if(path==="/index.html")return redirect("/");
    if(retired.has(path))return redirect("/servicos.html");
    if(path==="/servicos/organizacao-documental.html")return redirect("/servicos/montagem-pasta-processual.html");
    for(const slug of short)if(path===slug+".html"||path===slug+"/")return redirect(slug);
    if(short.includes(path))url.pathname+=".html";
    if(path==="/")url.pathname="/index.html";
    let asset=await repairedAsset(request,url,env);
    // Preserve the original tax checklist asset. While it is unavailable, offer
    // the equivalent intake path rather than an error document.
    if(path==="/imposto-de-renda.html" && request.method==="GET"){
      if(asset.status===404||asset.status>=500)return Response.redirect(url.origin+"/analise-gratuita?servico=ir",302);
      if(asset.ok){const text=await asset.clone().text();if(text.trimStart().startsWith("{")&&text.includes("Not sent: code in execute reaches only the Cloudflare API"))return Response.redirect(url.origin+"/analise-gratuita?servico=ir",302);}
    }
    if(asset.status===404)return new Response('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>PINCIO | Página indisponível</title><link rel="stylesheet" href="/site.css"><main class="shell"><h1>Página não encontrada</h1><a href="/">Voltar à PINCIO</a></main></html>',{status:404,headers:{...privateHeaders,"Content-Type":"text/html; charset=utf-8"}});
    const h=new Headers(asset.headers);
    // Assets binding may return no Content-Type; with nosniff some browsers
    // then render raw HTML / refuse CSS+JS. Always type by extension.
    const types={html:"text/html; charset=utf-8",css:"text/css; charset=utf-8",js:"text/javascript; charset=utf-8",mjs:"text/javascript; charset=utf-8",json:"application/json; charset=utf-8",xml:"application/xml; charset=utf-8",txt:"text/plain; charset=utf-8",svg:"image/svg+xml",png:"image/png",jpg:"image/jpeg",jpeg:"image/jpeg",webp:"image/webp",gif:"image/gif",ico:"image/x-icon",mp4:"video/mp4",webm:"video/webm",pdf:"application/pdf",woff:"font/woff",woff2:"font/woff2"};
    const ext=url.pathname.split(".").pop()?.toLowerCase();
    if(types[ext])h.set("Content-Type",types[ext]);
    h.set("X-Content-Type-Options","nosniff");h.set("Referrer-Policy","strict-origin-when-cross-origin");
    h.set("X-Frame-Options","DENY");h.set("Permissions-Policy","camera=(), microphone=(), geolocation=()");
    if(path.startsWith("/ir/")){
      for(const [name,value] of Object.entries(privateHeaders)) h.set(name,value);
      h.set("Content-Security-Policy","default-src 'self'; base-uri 'self'; frame-ancestors 'none'; form-action 'none'; connect-src 'none'; style-src 'self' 'unsafe-inline'; img-src 'self' data:");
    }else if(path.startsWith("/assets/")) h.set("Cache-Control","public, max-age=604800, stale-while-revalidate=86400");
    else h.set("Cache-Control","public, max-age=0, must-revalidate");
    if(request.method==="GET" && asset.ok && short.includes(path) && !isInternalPreview(url.searchParams))metric(env, path==="/curso-aire"?"curso_visita":"passaporte_visita");
    const response=new Response(asset.body,{status:asset.status,headers:h});
    if (request.method==="GET" && asset.status===200 && (h.get("Content-Type")||"").includes("text/html") && !path.startsWith("/ir/")) return previewOnly(rewritePreanalysisLinks(rewriteAssetRevisions(await editorialResponse(response,path),url.origin),url.origin,path,url.search),new URL(request.url),request);
    return response;
  }
};
