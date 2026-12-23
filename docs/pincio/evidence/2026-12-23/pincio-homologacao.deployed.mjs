var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// server/crm/http.mjs
import { createHash, randomUUID as randomUUID2 } from "node:crypto";

// server/crm/auth.mjs
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
var encode = /* @__PURE__ */ __name((x) => Buffer.from(JSON.stringify(x)).toString("base64url"), "encode");
var mac = /* @__PURE__ */ __name((s, k) => createHmac("sha256", k).update(s).digest("base64url"), "mac");
function seal(value, key) {
  const p = encode(value);
  return p + "." + mac(p, key);
}
__name(seal, "seal");
function unseal(token, key, now = Date.now()) {
  if (typeof token !== "string" || token.length > 4096 || typeof key !== "string" || key.length < 32) return null;
  try {
    const [p, s, ...rest] = token.split(".");
    if (rest.length || !p || !s) return null;
    const a = Buffer.from(s), b = Buffer.from(mac(p, key));
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
    const v = JSON.parse(Buffer.from(p, "base64url"));
    return Number.isFinite(v.exp) && v.exp > now ? v : null;
  } catch {
    return null;
  }
}
__name(unseal, "unseal");
var nonce = /* @__PURE__ */ __name(() => randomBytes(32).toString("base64url"), "nonce");
function cookie(req, name) {
  return (req.headers.get("cookie") || "").split(";").map((s) => s.trim()).find((s) => s.startsWith(name + "="))?.slice(name.length + 1) || "";
}
__name(cookie, "cookie");
function makeCookie(name, value, age) {
  return name + "=" + value + "; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=" + age;
}
__name(makeCookie, "makeCookie");
function permitted(email, env) {
  return typeof email === "string" && (env.PINCIO_CRM_ALLOWED_EMAILS || "").split(",").map((x) => x.trim().toLowerCase()).filter(Boolean).includes(email.toLowerCase());
}
__name(permitted, "permitted");

// server/crm/sheets.mjs
import { createHmac as createHmac2, randomUUID } from "node:crypto";
function sheetsConfigured(env = process.env) {
  try {
    const u = new URL(env.PINCIO_CRM_SCRIPT_URL);
    return u.origin === "https://script.google.com" && !u.username && !u.password && /^\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(u.pathname) && !u.search && !u.hash && typeof env.PINCIO_CRM_SHARED_SECRET === "string" && env.PINCIO_CRM_SHARED_SECRET.length >= 32;
  } catch {
    return false;
  }
}
__name(sheetsConfigured, "sheetsConfigured");
var failure = /* @__PURE__ */ __name((diagnostic, status = 503) => Object.assign(Error("Integra\xE7\xE3o indispon\xEDvel."), { status, diagnostic }), "failure");
var scriptErrors = /* @__PURE__ */ new Map([
  ["Integra\xE7\xE3o indispon\xEDvel.", "script_config"],
  ["Base em homologa\xE7\xE3o.", "script_mode"],
  ["Estrutura financeira incompleta.", "script_schema"],
  ["Base incompleta.", "script_schema"],
  ["Estrutura da base alterada.", "script_schema"],
  ["Base cont\xE9m linhas vazias internas; manuten\xE7\xE3o necess\xE1ria.", "script_schema"],
  ["Capacidade da base; revisar arquivo.", "script_schema"],
  ["Tente novamente.", "script_lock"],
  ["Servi\xE7o temporariamente indispon\xEDvel.", "script_internal"]
]);
async function sheetsCall({ actor, action, data = {}, id = randomUUID() }, env = process.env, fetcher = fetch) {
  if (!sheetsConfigured(env)) throw failure("server_config");
  const payload = JSON.stringify({ actor, action, data, id }), ts = Date.now(), sig = createHmac2("sha256", env.PINCIO_CRM_SHARED_SECRET).update(ts + "." + payload).digest("base64url");
  const options = { redirect: "manual", signal: AbortSignal.timeout(11e3), cache: "no-store" };
  let result;
  try {
    let response = await fetcher(env.PINCIO_CRM_SCRIPT_URL, { ...options, method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ts, payload, sig }) });
    if (response.status === 302 || response.status === 303) {
      let output;
      try {
        output = new URL(response.headers.get("location"));
      } catch {
        throw failure("redirect_invalid");
      }
      if (output.origin === "https://accounts.google.com") throw failure("deployment_access");
      if (output.origin !== "https://script.googleusercontent.com" || output.username || output.password || output.pathname !== "/macros/echo") throw failure("redirect_invalid");
      response = await fetcher(output.href, options);
    }
    if (response.status === 401 || response.status === 403) throw failure("deployment_access");
    if (response.status === 404 || response.status === 410) throw failure("deployment_missing");
    if (!response.ok) throw failure("upstream_http");
    try {
      result = await response.json();
    } catch {
      throw failure("response_format");
    }
  } catch (err) {
    if (err.diagnostic) throw err;
    throw failure(err.name === "TimeoutError" || err.name === "AbortError" ? "timeout" : "network");
  }
  if (!result || typeof result !== "object" || Array.isArray(result)) throw failure("response_format");
  if (result.ok !== true) {
    const status = [400, 403, 404, 409, 422, 429, 503].includes(result.status) ? result.status : 503;
    throw failure(status === 403 ? "script_access" : scriptErrors.get(result.error) || "script_rejected", status);
  }
  if (!result.data || typeof result.data !== "object") throw failure("response_format");
  return result.data;
}
__name(sheetsCall, "sheetsCall");

// server/crm/http.mjs
var headers = { "Cache-Control": "no-store, private", "X-Robots-Tag": "noindex, nofollow", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer" };
var reply = /* @__PURE__ */ __name((b, status = 200) => Response.json(b, { status, headers }), "reply");
var redir = /* @__PURE__ */ __name((location, cookies = []) => {
  const h = new Headers({ ...headers, Location: location });
  cookies.forEach((c) => h.append("Set-Cookie", c));
  return new Response(null, { status: 303, headers: h });
}, "redir");
var SESSION = "__Host-pincio-crm";
var STATE = "__Host-pincio-oauth";
var ACTIONS = /* @__PURE__ */ new Set(["dashboard", "details", "createLead", "contact", "sale", "advance", "paymentPlan", "receivePayment", "setFollowup", "processNote", "assignLead"]);
var PAGE_KEYS = /* @__PURE__ */ new Set(["leads", "tasks", "clients", "sales", "processes", "plans", "installments"]);
function validRead(op, data) {
  const page = /* @__PURE__ */ __name((value) => Number.isSafeInteger(value) && value > 0, "page");
  if (op === "details") {
    return Object.keys(data).every((key) => ["kind", "parent", "page"].includes(key)) && ["contacts", "history", "clientProcesses"].includes(data.kind) && typeof data.parent === "string" && /^[a-zA-Z0-9:_-]{1,100}$/.test(data.parent) && page(data.page);
  }
  const { pages = {}, search = "", origin = "", service = "" } = data;
  return Object.keys(data).every((key) => ["pages", "search", "origin", "service"].includes(key)) && typeof search === "string" && search.length <= 160 && typeof service === "string" && service.length <= 100 && ["", "manual", "site"].includes(origin) && pages && typeof pages === "object" && !Array.isArray(pages) && Object.entries(pages).every(([key, value]) => PAGE_KEYS.has(key) && page(value));
}
__name(validRead, "validRead");
async function handleCrm(req, env) {
  const url = new URL(req.url), op = url.searchParams.get("op") || "dashboard", origin = env.PINCIO_CRM_ORIGIN, key = env.PINCIO_CRM_SESSION_SECRET;
  if (env.PINCIO_CRM_ENABLED !== "1" || url.origin !== origin || !origin?.startsWith("https://") || !key || key.length < 32 || key === env.PINCIO_CRM_SHARED_SECRET || !env.PINCIO_CRM_ALLOWED_EMAILS?.split(",").some((email) => email.trim()) || !env.PINCIO_GOOGLE_CLIENT_ID || !env.PINCIO_GOOGLE_CLIENT_SECRET || !sheetsConfigured(env)) return reply({ ok: false, error: "CRM aguardando configura\xE7\xE3o." }, 503);
  const redirectUri = origin + "/api/crm?op=callback";
  let stage = "login";
  const callbackError = /* @__PURE__ */ __name((reason) => redir("/crm.html?erro=" + reason, [makeCookie(STATE, "", 0), makeCookie(SESSION, "", 0)]), "callbackError");
  try {
    if (op === "login" && req.method === "GET") {
      const state = nonce(), verifier = nonce(), challenge = createHash("sha256").update(verifier).digest("base64url");
      const query = new URLSearchParams({ client_id: env.PINCIO_GOOGLE_CLIENT_ID, redirect_uri: redirectUri, response_type: "code", scope: "openid email", state, code_challenge: challenge, code_challenge_method: "S256", prompt: "select_account" });
      return redir("https://accounts.google.com/o/oauth2/v2/auth?" + query, [makeCookie(STATE, seal({ type: "oauth", state, verifier, exp: Date.now() + 6e5 }, key), 600)]);
    }
    if (op === "callback" && req.method === "GET") {
      const s = unseal(cookie(req, STATE), key);
      if (s?.type !== "oauth" || s.state !== url.searchParams.get("state") || !url.searchParams.get("code")) return redir("/crm.html?erro=login", [makeCookie(STATE, "", 0)]);
      stage = "google_token";
      const token = await fetch("https://oauth2.googleapis.com/token", { method: "POST", body: new URLSearchParams({ code: url.searchParams.get("code"), client_id: env.PINCIO_GOOGLE_CLIENT_ID, client_secret: env.PINCIO_GOOGLE_CLIENT_SECRET, redirect_uri: redirectUri, grant_type: "authorization_code", code_verifier: s.verifier }), signal: AbortSignal.timeout(8e3) });
      if (!token.ok) {
        const failure2 = await token.json().catch(() => ({}));
        return callbackError(failure2.error === "invalid_client" ? "google_credencial" : "google_token");
      }
      const { access_token } = await token.json();
      if (!access_token) throw Error("OAuth failed");
      stage = "google_perfil";
      const user = await fetch("https://openidconnect.googleapis.com/v1/userinfo", { headers: { Authorization: "Bearer " + access_token }, signal: AbortSignal.timeout(8e3) });
      if (!user.ok) throw Error("OAuth failed");
      const profile = await user.json();
      if (profile.email_verified !== true || !permitted(profile.email, env)) return redir("/crm.html?erro=acesso", [makeCookie(STATE, "", 0), makeCookie(SESSION, "", 0)]);
      const email = profile.email.toLowerCase();
      stage = "planilha";
      await sheetsCall({ actor: email, action: "dashboard" }, env);
      return redir("/crm.html", [makeCookie(STATE, "", 0), makeCookie(SESSION, seal({ type: "session", email, exp: Date.now() + 288e5 }, key), 28800)]);
    }
    const session = unseal(cookie(req, SESSION), key);
    if (session?.type !== "session" || !permitted(session.email, env)) return reply({ ok: false, error: "Fa\xE7a login." }, 401);
    if (req.method === "POST" && (req.headers.get("origin") !== origin || req.headers.get("sec-fetch-site") === "cross-site")) return reply({ ok: false, error: "Origem inv\xE1lida." }, 403);
    if (op === "logout" && req.method === "POST") return redir("/crm.html", [makeCookie(SESSION, "", 0)]);
    const read = op === "dashboard" || op === "details";
    if (!ACTIONS.has(op) || req.method !== "POST" && !(op === "dashboard" && req.method === "GET")) return reply({ ok: false, error: "Opera\xE7\xE3o inv\xE1lida." }, 405);
    let data = {}, id = randomUUID2();
    if (req.method === "POST") {
      if (req.headers.get("content-type")?.split(";")[0] !== "application/json") return reply({ ok: false, error: "Formato inv\xE1lido." }, 415);
      const parts = [];
      let bytes = 0;
      for await (const chunk of req.body || []) {
        bytes += chunk.length;
        if (bytes > 8192) return reply({ ok: false, error: "Solicita\xE7\xE3o grande demais." }, 413);
        parts.push(Buffer.from(chunk));
      }
      let body;
      try {
        body = JSON.parse(Buffer.concat(parts).toString());
      } catch {
        return reply({ ok: false, error: "JSON inv\xE1lido." }, 400);
      }
      data = body?.data;
      if (!data || typeof data !== "object" || Array.isArray(data) || (read ? !validRead(op, data) : typeof body.id !== "string" || !/^[a-f0-9-]{36}$/i.test(body.id))) {
        return reply({ ok: false, error: "Dados inv\xE1lidos." }, 422);
      }
      if (!read) id = body.id;
    }
    return reply({ ok: true, data: await sheetsCall({ actor: session.email, action: op, data, id }, env) });
  } catch (e) {
    if (op === "callback" && req.method === "GET") {
      const permittedDiagnostics = /* @__PURE__ */ new Set(["server_config", "redirect_invalid", "deployment_access", "deployment_missing", "upstream_http", "response_format", "timeout", "network", "script_config", "script_mode", "script_schema", "script_lock", "script_internal", "script_rejected"]);
      const reason = stage === "planilha" ? e.status === 403 ? "planilha_acesso" : permittedDiagnostics.has(e.diagnostic) ? "base_" + e.diagnostic : "planilha" : stage;
      console.warn("PINCIO CRM callback:", reason);
      return callbackError(reason);
    }
    return reply({ ok: false, error: "N\xE3o foi poss\xEDvel concluir a opera\xE7\xE3o." }, [403, 404, 409, 422, 429, 503].includes(e.status) ? e.status : 503);
  }
}
__name(handleCrm, "handleCrm");

// server/leads/intake.mjs
import { createHmac as createHmac4, randomUUID as randomUUID3 } from "node:crypto";

// server/platform/security.mjs
import {
  createCipheriv,
  createDecipheriv,
  createHash as createHash2,
  createHmac as createHmac3,
  randomBytes as randomBytes2,
  scrypt,
  timingSafeEqual as timingSafeEqual2
} from "node:crypto";
import { promisify } from "node:util";

// server/leads/intake.mjs
var services = /* @__PURE__ */ new Set(["Passaporte italiano", "AIRE", "Fast It", "Estado civil", "Montagem de pasta para processos", "Imposto de Renda", "Processo administrativo", "N\xE3o sei qual servi\xE7o preciso"]);
var area = "Assessoria Brasil e It\xE1lia";
var headers2 = { "Cache-Control": "no-store, private", "X-Robots-Tag": "noindex, nofollow", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer" };
var reply2 = /* @__PURE__ */ __name((body, status = 200, extra = {}) => Response.json(body, { status, headers: { ...headers2, ...extra } }), "reply");
var error = /* @__PURE__ */ __name((status, message, extra = {}) => reply2({ ok: false, error: message }, status, extra), "error");
async function readBody(request) {
  const length = request.headers.get("content-length");
  if (length !== null && (!/^\d+$/.test(length) || Number(length) > 12288)) throw Object.assign(Error("Tamanho inv\xE1lido"), { status: 413 });
  const reader = request.body?.getReader();
  if (!reader) throw Error("Corpo ausente");
  const parts = [];
  let size = 0;
  try {
    for (; ; ) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 12288) {
        await reader.cancel();
        throw Object.assign(Error("Tamanho inv\xE1lido"), { status: 413 });
      }
      parts.push(Buffer.from(value));
    }
    return JSON.parse(Buffer.concat(parts).toString("utf8"));
  } finally {
    reader.releaseLock();
  }
}
__name(readBody, "readBody");
function validateLead(body) {
  if (!body || typeof body !== "object" || Array.isArray(body) || Object.keys(body).some((k) => !["nome", "whatsapp", "area", "mensagem", "website"].includes(k)) || body.website !== void 0 && body.website !== "" || !["nome", "whatsapp", "area", "mensagem"].every((k) => typeof body[k] === "string")) return null;
  const nome = body.nome.trim(), raw = body.whatsapp.trim(), whatsapp = raw.replace(/\D/g, "");
  const match = body.mensagem.match(/^\[([^\]]+)\](?:\s|$)/);
  if (nome.length < 2 || nome.length > 120 || /[\x00-\x1f\x7f]/.test(nome) || raw.length > 25 || !/^[+\d\s().-]+$/.test(raw) || whatsapp.length < 10 || whatsapp.length > 15 || /^(\d)\1+$/.test(whatsapp) || body.area !== area || !match || !services.has(match[1])) return null;
  const mensagem = body.mensagem.slice(match[0].length).trim();
  if (mensagem.length > 2e3 || body.mensagem.length > 2120 || /\x00/.test(mensagem)) return null;
  return { nome, whatsapp, area, servico: match[1], mensagem };
}
__name(validateLead, "validateLead");
function createLeadHandler({ store, allowedOrigins, notify = null }) {
  return async (request) => {
    if (request.method !== "POST") return error(405, "M\xE9todo n\xE3o permitido.", { Allow: "POST" });
    const origin = request.headers.get("origin");
    if (!allowedOrigins.has(origin) || new URL(request.url).origin !== origin || request.headers.get("sec-fetch-site") === "cross-site") return error(403, "Origem n\xE3o autorizada.");
    if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") return error(415, "Formato inv\xE1lido.");
    let payload;
    try {
      payload = validateLead(await readBody(request));
    } catch (e) {
      return error(e.status === 413 ? 413 : 400, "Solicita\xE7\xE3o inv\xE1lida.");
    }
    if (!payload) return error(422, "Confira os campos do formul\xE1rio.");
    if (!store) return error(503, "Recebimento temporariamente indispon\xEDvel.");
    try {
      const result = await store.save(payload);
      if (result.limited) return error(429, "Limite tempor\xE1rio de envios. Tente mais tarde.", { "Retry-After": "3600" });
      if (typeof result.id !== "string" || !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(result.id)) return error(503, "N\xE3o foi poss\xEDvel confirmar a grava\xE7\xE3o.");
      if (notify && !result.duplicate) {
        try {
          await notify(payload, result);
        } catch {
          console.error("lead notification failed");
        }
      }
      return reply2({ ok: true, protocol: result.id }, result.duplicate ? 200 : 201);
    } catch {
      return error(503, "N\xE3o foi poss\xEDvel confirmar a grava\xE7\xE3o.");
    }
  };
}
__name(createLeadHandler, "createLeadHandler");

// server/leads/notify-email.mjs
var defaultFrom = "PINCIO <onboarding@resend.dev>";
var emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
function leadEmailConfig(env = {}) {
  const apiKey = typeof env.RESEND_API_KEY === "string" ? env.RESEND_API_KEY.trim() : "";
  if (!apiKey) return null;
  const to = typeof env.PINCIO_LEAD_NOTIFY_TO === "string" && env.PINCIO_LEAD_NOTIFY_TO.trim() ? env.PINCIO_LEAD_NOTIFY_TO.trim() : "";
  if (!emailPattern.test(to)) return null;
  const from = typeof env.PINCIO_LEAD_NOTIFY_FROM === "string" && env.PINCIO_LEAD_NOTIFY_FROM.trim() ? env.PINCIO_LEAD_NOTIFY_FROM.trim() : defaultFrom;
  return { apiKey, to, from };
}
__name(leadEmailConfig, "leadEmailConfig");
function buildLeadEmail(payload, protocol, now = /* @__PURE__ */ new Date()) {
  const when = new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    dateStyle: "short",
    timeStyle: "short"
  }).format(now);
  const whatsappLink = `https://wa.me/${payload.whatsapp}`;
  return {
    subject: `Novo lead PINCIO: ${payload.nome} (${payload.servico})`,
    text: [
      "Novo lead pelo formul\xE1rio do site da PINCIO.",
      "",
      `Nome: ${payload.nome}`,
      `WhatsApp: ${payload.whatsapp}`,
      `Conversar: ${whatsappLink}`,
      `Servi\xE7o: ${payload.servico}`,
      `Mensagem: ${payload.mensagem || "(sem mensagem)"}`,
      "",
      `Protocolo: ${protocol}`,
      `Recebido em: ${when} (America/Sao_Paulo)`
    ].join("\n")
  };
}
__name(buildLeadEmail, "buildLeadEmail");
async function sendLeadEmail(config, payload, protocol, fetcher = fetch) {
  const { subject, text } = buildLeadEmail(payload, protocol);
  const response = await fetcher("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ from: config.from, to: [config.to], subject, text }),
    signal: AbortSignal.timeout(8e3)
  });
  if (!response.ok) throw Error(`Resend respondeu ${response.status}`);
  return response.json().catch(() => ({}));
}
__name(sendLeadEmail, "sendLeadEmail");
function leadEmailNotifier(env = {}, fetcher = fetch) {
  const config = leadEmailConfig(env);
  if (!config) return null;
  return (payload, result) => sendLeadEmail(config, payload, result.id, fetcher);
}
__name(leadEmailNotifier, "leadEmailNotifier");

// server/crm/public-intake.mjs
function handlePublicIntake(request, env, allowedOrigins, fetcher = fetch) {
  const enabled = env.PINCIO_LEADS_ENABLED === "1" && sheetsConfigured(env);
  const store = enabled ? {
    async save(payload) {
      try {
        return await sheetsCall({ actor: "public", action: "intake", data: payload }, env, fetcher);
      } catch (error2) {
        if (error2.status === 429) return { limited: true };
        throw error2;
      }
    }
  } : null;
  const notify = enabled ? leadEmailNotifier(env, fetcher) : null;
  return createLeadHandler({ store, allowedOrigins, notify })(request);
}
__name(handlePublicIntake, "handlePublicIntake");

// server/crm/worker.mjs
function secureAsset(response, pathname) {
  const headers3 = new Headers(response.headers);
  headers3.set("X-Content-Type-Options", "nosniff");
  headers3.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers3.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  headers3.set("X-Frame-Options", "DENY");
  headers3.set("X-Robots-Tag", "noindex, nofollow");
  if (pathname === "/ir/formulario.html") headers3.set("Cache-Control", "no-store, private");
  if (pathname === "/crm.html") {
    headers3.set("Cache-Control", "no-store, private");
    headers3.set("Content-Security-Policy", "default-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; form-action 'self'");
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: headers3
  });
}
__name(secureAsset, "secureAsset");
var worker_default = {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === "/api/crm") return handleCrm(request, env);
    if (pathname === "/api/leads") return handlePublicIntake(request, env, /* @__PURE__ */ new Set([env.PINCIO_CRM_ORIGIN]));
    if (pathname.startsWith("/api/")) return new Response(null, { status: 404 });
    const asset = pathname === "/" ? new Request(new URL("/index.html", request.url), request) : request;
    return secureAsset(await env.ASSETS.fetch(asset), pathname);
  }
};
export {
  worker_default as default
};
//# sourceMappingURL=worker.js.map
