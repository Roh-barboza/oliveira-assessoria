var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// server/leads/email-capture.mjs
var origins = /* @__PURE__ */ new Set(["popup_saida_curso", "oferta_ebook_aire", "pagina_curso_aire"]);
var headers = { "Cache-Control": "no-store, private", "X-Robots-Tag": "noindex, nofollow", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer" };
var reply = /* @__PURE__ */ __name((body, status = 200, extra = {}) => Response.json(body, { status, headers: { ...headers, ...extra } }), "reply");
var error = /* @__PURE__ */ __name((status, message, extra = {}) => reply({ ok: false, error: message }, status, extra), "error");
var emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
function validateEmailCapture(body) {
  if (!body || typeof body !== "object" || Array.isArray(body) || Object.keys(body).some((k) => !["email", "origem", "consentimento", "website"].includes(k)) || body.website !== void 0 && body.website !== "" || body.consentimento !== true || typeof body.email !== "string" || typeof body.origem !== "string" || !origins.has(body.origem)) return null;
  const email = body.email.trim().toLowerCase();
  if (email.length < 5 || email.length > 254 || !emailPattern.test(email) || /[\x00-\x1f\x7f]/.test(email)) return null;
  return { email, origem: body.origem, consentimento: true };
}
__name(validateEmailCapture, "validateEmailCapture");
function createEmailCaptureHandler({ store, allowedOrigins }) {
  return async (request) => {
    if (request.method !== "POST") return error(405, "M\xE9todo n\xE3o permitido.", { Allow: "POST" });
    const origin = request.headers.get("origin");
    if (!allowedOrigins.has(origin) || new URL(request.url).origin !== origin || request.headers.get("sec-fetch-site") === "cross-site") return error(403, "Origem n\xE3o autorizada.");
    if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") return error(415, "Formato inv\xE1lido.");
    const length = Number(request.headers.get("content-length") || 0);
    if (!request.body || length > 2048) return error(413, "Solicita\xE7\xE3o inv\xE1lida.");
    let payload;
    try {
      const reader = request.body.getReader(), bytes = new Uint8Array(2048);
      let size = 0;
      for (; ; ) {
        const { done, value } = await reader.read();
        if (done) break;
        if (size + value.length > bytes.length) {
          reader.cancel().catch(() => {
          });
          return error(413, "Solicita\xE7\xE3o inv\xE1lida.");
        }
        bytes.set(value, size);
        size += value.length;
      }
      payload = validateEmailCapture(JSON.parse(new TextDecoder().decode(bytes.subarray(0, size))));
    } catch {
      return error(400, "Solicita\xE7\xE3o inv\xE1lida.");
    }
    if (!payload) return error(422, "Confira o e-mail e o consentimento.");
    if (!store) return error(503, "Recebimento temporariamente indispon\xEDvel.");
    try {
      const result = await store.save(payload);
      if (result.limited) return error(429, "Limite tempor\xE1rio de envios. Tente mais tarde.", { "Retry-After": "3600" });
      if (typeof result.id !== "string" || !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(result.id)) return error(503, "N\xE3o foi poss\xEDvel confirmar a grava\xE7\xE3o.");
      return reply({ ok: true, protocol: result.id }, result.duplicate ? 200 : 201);
    } catch {
      return error(503, "N\xE3o foi poss\xEDvel confirmar a grava\xE7\xE3o.");
    }
  };
}
__name(createEmailCaptureHandler, "createEmailCaptureHandler");

// server/meta-conversions.mjs
var endpoint = "https://graph.facebook.com/v25.0/1887134662291337/events";
var eventIdPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
var publicPath = /^(?:\/|\/(?:assistente-passaporte|curso-aire)|\/(?:blog\/|servicos\/)?[a-z0-9-]+\.html)$/;
var formPages = /* @__PURE__ */ new Set(["/", "/curso-aire"]);
var checkoutProducts = { "curso-aire": "Curso AIRE na Pr\xE1tica", "ebook-aire": "Guia AIRE na Pr\xE1tica (PDF)" };
var nonMarketingPages = /* @__PURE__ */ new Set(["/privacidade.html", "/termos.html", "/creditos.html"]);
function cookies(request) {
  return new Map((request.headers.get("Cookie") || "").split(/;\s*/).map((cookie) => {
    const index = cookie.indexOf("=");
    return [cookie.slice(0, index), cookie.slice(index + 1)];
  }));
}
__name(cookies, "cookies");
function normalizedPhone(value) {
  const input = value.trim();
  const digits = input.replace(/\D/g, "");
  if (input.startsWith("+")) return digits;
  if (input.startsWith("00")) return digits.slice(2);
  return /^\d{10,11}$/.test(digits) ? "55" + digits : digits;
}
__name(normalizedPhone, "normalizedPhone");
async function sha256(value) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}
__name(sha256, "sha256");
function conversionFromRequest(request, acceptedLead) {
  const browser = cookies(request);
  const eventId = request.headers.get("X-Pincio-Meta-Event-Id");
  const path = request.headers.get("X-Pincio-Meta-Source");
  const checkout = new URL(request.url).pathname === "/api/meta/checkout";
  const product = request.headers.get("X-Pincio-Meta-Product");
  if (checkout && (path !== "/curso-aire" || request.headers.get("X-Pincio-Meta-Event") !== "InitiateCheckout" || !Object.hasOwn(checkoutProducts, product))) return null;
  const name = checkout ? "InitiateCheckout" : acceptedLead ? request.headers.get("X-Pincio-Meta-Event") : "ViewContent";
  if (browser.get("pincio_meta_consent") !== "1" || !eventIdPattern.test(eventId) || !publicPath.test(path) || nonMarketingPages.has(path)) return null;
  if (acceptedLead && (!formPages.has(path) || !["Contact", "Lead"].includes(name))) return null;
  const userData = {};
  const ip = request.headers.get("CF-Connecting-IP");
  const agent = request.headers.get("User-Agent");
  const fbp = browser.get("_fbp");
  const fbc = browser.get("_fbc");
  if (ip) userData.client_ip_address = ip;
  if (agent) userData.client_user_agent = agent.slice(0, 512);
  if (fbp && /^fb\.\d+\.\d+\.\d+$/.test(fbp)) userData.fbp = fbp;
  if (fbc && /^fb\.\d+\.\d+\.[\w-]{1,250}$/.test(fbc)) userData.fbc = fbc;
  return {
    event_name: name,
    ...checkout ? { custom_data: { content_ids: [product], content_name: checkoutProducts[product], content_type: "product", currency: "BRL" } } : {},
    event_id: eventId,
    event_time: Math.floor(Date.now() / 1e3),
    event_source_url: new URL(path, request.url).href,
    action_source: "website",
    user_data: userData
  };
}
__name(conversionFromRequest, "conversionFromRequest");
async function sendMetaConversion(env, event, phone) {
  if (phone) {
    const digits = normalizedPhone(phone);
    if (/^[1-9]\d{9,14}$/.test(digits)) event.user_data.ph = [await sha256(digits)];
  }
  const payload = { data: [event] };
  if (env.PINCIO_META_TEST_EVENT_CODE) payload.test_event_code = env.PINCIO_META_TEST_EVENT_CODE;
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: "Bearer " + env.PINCIO_META_CAPI_TOKEN,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(5e3),
    redirect: "manual"
  });
  if (!response.ok) return false;
  return (await response.json()).events_received === 1;
}
__name(sendMetaConversion, "sendMetaConversion");

// server/public-site.mjs
var mediaTypes = {
  html: "text/html; charset=UTF-8",
  css: "text/css; charset=UTF-8",
  js: "text/javascript; charset=UTF-8",
  json: "application/json; charset=UTF-8",
  txt: "text/plain; charset=UTF-8",
  xml: "application/xml; charset=UTF-8",
  vtt: "text/vtt; charset=UTF-8",
  mp4: "video/mp4",
  woff2: "font/woff2",
  svg: "image/svg+xml",
  mjs: "text/javascript; charset=UTF-8",
  jpeg: "image/jpeg",
  gif: "image/gif",
  ico: "image/x-icon",
  webm: "video/webm",
  pdf: "application/pdf",
  woff: "font/woff",
  avif: "image/avif",
  webp: "image/webp",
  jpg: "image/jpeg",
  png: "image/png"
};
var fallbackOrigin = "https://pincio.oliveira-assessoria-site.workers.dev";
var primaryOrigin = "https://pincioassessoria.com.br";
var redirectsToPrimary = /* @__PURE__ */ new Set(["http://pincioassessoria.com.br", "http://www.pincioassessoria.com.br", "https://www.pincioassessoria.com.br"]);
function sameOrigin(request) {
  return request.headers.get("origin") === new URL(request.url).origin && request.headers.get("sec-fetch-site") !== "cross-site";
}
__name(sameOrigin, "sameOrigin");
var intake = "https://pincio-homologacao.oliveira-assessoria-site.workers.dev";
var short = ["/curso-aire", "/assistente-passaporte"];
var retired = /* @__PURE__ */ new Set(["/servicos/registro-filhos.html", "/servicos/certidoes-italianas.html", "/servicos/carta-identita.html", "/servicos/regularizacao-consular.html"]);
var privateHeaders = { "Cache-Control": "no-store, private", "X-Robots-Tag": "noindex, nofollow", "X-Content-Type-Options": "nosniff" };
var reject = /* @__PURE__ */ __name((status) => Response.json({ ok: false }, { status, headers: privateHeaders }), "reject");
async function previewVideo(request, asset, headers2) {
  headers2.set("Accept-Ranges", "bytes");
  const full = /* @__PURE__ */ __name(() => new Response(asset.body, { status: asset.status, headers: headers2 }), "full");
  if (request.method !== "GET" || asset.status !== 200) return full();
  const match = /^bytes=(\d*)-(\d*)$/i.exec(request.headers.get("Range")?.trim() || "");
  if (!match || !match[1] && !match[2]) return full();
  const validator = request.headers.get("If-Range");
  if (validator && (validator.startsWith("W/") || validator !== headers2.get("ETag") && validator !== headers2.get("Last-Modified"))) return full();
  const buffered = headers2.has("Content-Length") ? null : new Uint8Array(await asset.arrayBuffer());
  const size = buffered?.length ?? Number(headers2.get("Content-Length"));
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
  if (start > end) {
    headers2.set("Content-Range", "bytes */" + size);
    headers2.set("Content-Length", "0");
    headers2.set("Cache-Control", "no-store");
    return new Response(null, { status: 416, headers: headers2 });
  }
  headers2.set("Content-Range", `bytes ${start}-${end}/${size}`);
  headers2.set("Content-Length", String(end - start + 1));
  if (buffered) return new Response(buffered.subarray(start, end + 1), { status: 206, headers: headers2 });
  if (start === 0 && end === size - 1) return new Response(asset.body, { status: 206, headers: headers2 });
  const bytes = new Uint8Array(end - start + 1);
  const reader = asset.body.getReader();
  let offset = 0;
  try {
    while (offset <= end) {
      const { value, done } = await reader.read();
      if (done) throw Error("Incomplete preview video");
      if (offset + value.length > start) {
        bytes.set(value.subarray(Math.max(0, start - offset), end - offset + 1), Math.max(0, offset - start));
      }
      offset += value.length;
    }
  } finally {
    await reader.cancel();
  }
  return new Response(bytes, { status: 206, headers: headers2 });
}
__name(previewVideo, "previewVideo");
function metric(env, key) {
  try {
    env.EVENTS?.writeDataPoint({ indexes: [key], blobs: [key], doubles: [1] });
  } catch {
  }
}
__name(metric, "metric");
function trackConversion(request, env, ctx, lead) {
  if (!env.PINCIO_META_CAPI_TOKEN || !ctx) return;
  const event = conversionFromRequest(request, Boolean(lead));
  if (!event) return;
  ctx.waitUntil(sendMetaConversion(env, event, lead?.whatsapp).then(
    (accepted) => metric(env, accepted ? "meta_capi_aceito" : "meta_capi_falha"),
    () => metric(env, "meta_capi_falha")
  ));
}
__name(trackConversion, "trackConversion");
var courseStages = /* @__PURE__ */ new Set([
  "aula_inicio",
  "aula_fim",
  "aviso_clique",
  "form_inicio",
  "form_falha",
  "analise_clique",
  "interesse_assessoria",
  "interesse_curso",
  "ficha_interacao",
  "checkout_curso",
  "checkout_ebook",
  "retencao_saida",
  "email_captura",
  "whatsapp_clique"
]);
async function handleCourseStage(request, env, key) {
  if (request.method !== "POST") return new Response(null, { status: 405, headers: { ...privateHeaders, Allow: "POST" } });
  if (!sameOrigin(request)) return reject(403);
  if (!courseStages.has(key)) return reject(404);
  if (Number(request.headers.get("content-length") || 0) > 0) return reject(400);
  if (request.body) {
    const reader = request.body.getReader();
    try {
      if (!(await reader.read()).done) {
        reader.cancel().catch(() => {
        });
        return reject(400);
      }
    } catch {
      return reject(400);
    }
  }
  metric(env, "curso_" + key);
  return new Response(null, { status: 204, headers: privateHeaders });
}
__name(handleCourseStage, "handleCourseStage");
async function handleLead(request, env, ctx) {
  if (request.method !== "POST") return new Response(null, { status: 405, headers: { ...privateHeaders, Allow: "POST" } });
  if (!sameOrigin(request)) return reject(403);
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") return reject(415);
  if (!request.body || Number(request.headers.get("content-length") || 0) > 12288) return reject(413);
  const stream = request.body.getReader(), bytes = new Uint8Array(12288);
  let size = 0, data;
  try {
    while (true) {
      const part = await stream.read();
      if (part.done) break;
      if (size + part.value.length > bytes.length) {
        stream.cancel().catch(() => {
        });
        return reject(413);
      }
      bytes.set(part.value, size);
      size += part.value.length;
    }
    data = JSON.parse(new TextDecoder().decode(bytes.subarray(0, size)));
  } catch {
    return reject(400);
  }
  if (!data || typeof data !== "object" || Object.keys(data).some((k) => !["nome", "whatsapp", "mensagem", "area", "website"].includes(k)) || data.website || data.area !== "Assessoria Brasil e It\xE1lia" || ["nome", "whatsapp", "mensagem"].some((k) => typeof data[k] !== "string")) return reject(422);
  try {
    const reply2 = await env.INTAKE.fetch(new Request(intake + "/api/leads", {
      method: "POST",
      headers: { "Origin": intake, "Content-Type": "application/json" },
      redirect: "manual",
      body: JSON.stringify(data),
      signal: AbortSignal.timeout(25e3)
    }));
    if (!reply2.ok) return reject([400, 413, 415, 422, 429].includes(reply2.status) ? reply2.status : 503);
    const receipt = await reply2.json();
    if (receipt.ok !== true || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(receipt.protocol)) return reject(503);
    if (reply2.status === 201) {
      metric(env, data.mensagem.startsWith("[AIRE] (Assessoria e curso AIRE)") || data.mensagem.startsWith("[AIRE] (Curso AIRE e FAST IT)") ? "curso_aviso" : data.mensagem.startsWith("[Passaporte italiano] (Assistente de passaporte)") ? "passaporte_contato" : "assessoria_contato");
      trackConversion(request, env, ctx, data);
    }
    return Response.json({ ok: true, protocol: receipt.protocol }, { status: reply2.status, headers: privateHeaders });
  } catch {
    return reject(503);
  }
}
__name(handleLead, "handleLead");
async function handleEmailCapture(request, env, origin) {
  let source;
  const store = { async save(data) {
    source = data.origem;
    const response = await env.INTAKE.fetch(new Request(intake + "/api/emails", {
      method: "POST",
      headers: { Origin: intake, "Content-Type": "application/json" },
      body: JSON.stringify(data),
      redirect: "manual",
      signal: AbortSignal.timeout(25e3)
    }));
    if (response.status === 429) return { limited: true };
    if (![200, 201].includes(response.status)) throw Error("CRM indispon\xEDvel");
    const receipt = await response.json();
    if (receipt?.ok !== true) throw Error("Captura n\xE3o confirmada");
    return { id: receipt.protocol, duplicate: response.status === 200 };
  } };
  const result = await createEmailCaptureHandler({ store, allowedOrigins: /* @__PURE__ */ new Set([origin]) })(request);
  if (result.status === 201) metric(env, "email_capturado_" + source);
  return result;
}
__name(handleEmailCapture, "handleEmailCapture");
var public_site_default = {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname;
    if (redirectsToPrimary.has(url.origin)) {
      if (!["GET", "HEAD"].includes(request.method)) return reject(403);
      return Response.redirect(primaryOrigin + path + url.search, 301);
    }
    if (url.origin !== fallbackOrigin && url.origin !== primaryOrigin) return reject(404);
    if (path.startsWith("/api/curso/etapas/")) return handleCourseStage(request, env, path.slice("/api/curso/etapas/".length));
    if (path === "/api/leads") return handleLead(request, env, ctx);
    if (path === "/api/emails") return handleEmailCapture(request, env, url.origin);
    if (path === "/api/meta/view" || path === "/api/meta/checkout") {
      if (request.method !== "POST") return new Response(null, { status: 405, headers: { ...privateHeaders, Allow: "POST" } });
      if (!sameOrigin(request)) return reject(403);
      trackConversion(request, env, ctx);
      return new Response(null, { status: 204, headers: privateHeaders });
    }
    if (path.startsWith("/api/")) return reject(404);
    if (!["GET", "HEAD"].includes(request.method)) return reject(405);
    const redirect = /* @__PURE__ */ __name((to) => Response.redirect(url.origin + to + url.search, 301), "redirect");
    if (path === "/blog" || path === "/blog/") return redirect("/conteudos.html");
    if (path === "/aire" || path === "/aire/") return redirect("/servicos/aire.html");
    if (path === "/bot-passaporte" || path === "/bot-passaporte/") return redirect("/assistente-passaporte");
    if (path === "/index.html") return redirect("/");
    if (retired.has(path)) return redirect("/servicos.html");
    if (path === "/servicos/organizacao-documental.html") return redirect("/servicos/montagem-pasta-processual.html");
    for (const slug of short) if (path === slug + ".html" || path === slug + "/") return redirect(slug);
    if (short.includes(path)) url.pathname += ".html";
    if (path === "/") url.pathname = "/index.html";
    // PINCIO: transitional compatibility patch for legal assets before the next full static asset build.
    const legal = path === "/privacidade.html" || path === "/termos.html";
    const passport = path === "/assistente-passaporte";
    const assetRequest = new Request(url, request);
    if (legal || passport) {
      assetRequest.headers.delete("If-None-Match");
      assetRequest.headers.delete("If-Modified-Since");
    }
    const asset = await env.ASSETS.fetch(assetRequest);
    if (asset.status === 404) return new Response('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>PINCIO | P\xE1gina indispon\xEDvel</title><link rel="stylesheet" href="/site.css"><main class="shell"><h1>P\xE1gina n\xE3o encontrada</h1><a href="/">Voltar \xE0 PINCIO</a></main></html>', { status: 404, headers: { ...privateHeaders, "Content-Type": "text/html; charset=utf-8" } });
    const h = new Headers(asset.headers);
    const extension = url.pathname.split(".").pop().toLowerCase();
    if (mediaTypes[extension] && (asset.ok || asset.status === 304)) h.set("Content-Type", mediaTypes[extension]);
    h.set("X-Content-Type-Options", "nosniff");
    h.set("Referrer-Policy", "strict-origin-when-cross-origin");
    h.set("X-Frame-Options", "DENY");
    h.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
    if (path.startsWith("/ir/")) {
      for (const [name, value] of Object.entries(privateHeaders)) h.set(name, value);
      h.set("Content-Security-Policy", "default-src 'self'; base-uri 'self'; frame-ancestors 'none'; form-action 'none'; connect-src 'none'; style-src 'self' 'unsafe-inline'; img-src 'self' data:");
    } else if (extension !== "html" && /^[a-f0-9]{12}$/.test(url.searchParams.get("v")) && asset.ok)
      h.set("Cache-Control", "public, max-age=31536000, immutable");
    else if (path.startsWith("/assets/")) h.set("Cache-Control", "public, max-age=604800, stale-while-revalidate=86400");
    else h.set("Cache-Control", "public, max-age=0, must-revalidate");
    if (request.method === "GET" && asset.ok && short.includes(path)) metric(env, path === "/curso-aire" ? "curso_visita" : "passaporte_visita");
    if (path === "/assets/curso/modulo1-previa.mp4" && asset.ok) return previewVideo(request, asset, h);
    if (passport && asset.ok) {
      h.set("Cache-Control", "no-cache, must-revalidate");
      for (const key of ["Content-Length", "ETag", "Last-Modified", "Content-Encoding"]) h.delete(key);
      if (request.method === "HEAD") return new Response(null, { status: asset.status, headers: h });
      const html = (await asset.text()).replace("EM BREVE · LICENÇA ANUAL", "EM BREVE · PLANOS DE 7, 30, 90 E 365 DIAS");
      return new Response(html, { status: asset.status, headers: h });
    }
    if (legal && asset.ok) {
      h.set("Cache-Control", "no-cache, must-revalidate");
      for (const key of ["Content-Length", "ETag", "Last-Modified", "Content-Encoding"]) h.delete(key);
      if (request.method === "HEAD") return new Response(null, { status: asset.status, headers: h });
      let html = await asset.text();
      html = html.replace("Antes de encaminhar documentos, confirme com a equipe a identificação da prestadora e o canal para exercer seus direitos de privacidade.", "Antes de encaminhar documentos, solicite a identificação da prestadora pelo <a href=\"/#contato\">formulário de contato da PINCIO</a>. Para questões de privacidade, identifique sua mensagem como “Privacidade e dados pessoais”, sem incluir documentos, senhas ou números de identificação.");
      if (path === "/privacidade.html") html = html.replace("legislação aplicável pelo canal de atendimento divulgado no site.", "legislação aplicável pelo <a href=\"/#contato\">formulário de contato da PINCIO</a>. Indique “Privacidade e dados pessoais” na mensagem. Não envie documentos ou dados sensíveis nesse primeiro contato.");
      return new Response(html, { status: asset.status, headers: h });
    }
    return new Response(asset.body, { status: asset.status, headers: h });
  }
};
export {
  public_site_default as default
};
//# sourceMappingURL=public-site.js.map
