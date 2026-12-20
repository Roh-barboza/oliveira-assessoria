import { captureEmail } from './email-capture.mjs';
import { sheetsCall } from './sheets.mjs';
import { handleCrm } from "./http.mjs";
import { handlePublicIntake } from "./public-intake.mjs";

function secureAsset(response, pathname) {
  const headers = new Headers(response.headers);
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  headers.set("X-Frame-Options", "DENY");
  headers.set("X-Robots-Tag", "noindex, nofollow");
  if (pathname === "/ir/formulario.html") headers.set("Cache-Control", "no-store, private");
  if (pathname === "/crm.html") {
    headers.set("Cache-Control", "no-store, private");
    headers.set("Content-Security-Policy", "default-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; form-action 'self'");
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === "/api/crm") return handleCrm(request, env);
    if (pathname === "/api/leads") return handlePublicIntake(request, env, new Set([env.PINCIO_CRM_ORIGIN]));
    if (pathname === '/api/emails') return captureEmail(request, env.PINCIO_CRM_ORIGIN, data=>{
      if (env.PINCIO_LEADS_ENABLED !== '1') throw Error('Indisponível');
      return sheetsCall({actor:'public',action:'captureEmail',data},env);
    });
    if (pathname.startsWith("/api/")) return new Response(null, { status: 404 });
    const asset = pathname === "/" ? new Request(new URL("/index.html", request.url), request) : request;
    return secureAsset(await env.ASSETS.fetch(asset), pathname);
  },
};
