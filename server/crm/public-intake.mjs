import { createLeadHandler } from "../leads/intake.mjs";
import { createEmailCaptureHandler } from "../leads/email-capture.mjs";
import { leadEmailNotifier } from "../leads/notify-email.mjs";
import { sheetsCall, sheetsConfigured } from "./sheets.mjs";

export function handlePublicIntake(request, env, allowedOrigins, fetcher = fetch) {
  const enabled = env.PINCIO_LEADS_ENABLED === "1" && sheetsConfigured(env);
  const store = enabled ? {
    async save(payload) {
      try {
        return await sheetsCall({ actor: "public", action: "intake", data: payload }, env, fetcher);
      } catch (error) {
        if (error.status === 429) return { limited: true };
        throw error;
      }
    },
  } : null;
  // Aviso por e-mail de lead novo (Resend). Sem RESEND_API_KEY fica desligado.
  const notify = enabled ? leadEmailNotifier(env, fetcher) : null;
  return createLeadHandler({ store, allowedOrigins, notify })(request);
}

// Captura de e-mail p/ remarketing: grava na aba EMAILS do CRM via Apps Script.
// Sem enviar e-mail algum. Requer a ação "emailCapture" publicada no Apps Script.
export function handlePublicEmailCapture(request, env, allowedOrigins, fetcher = fetch) {
  const enabled = env.PINCIO_LEADS_ENABLED === "1" && sheetsConfigured(env);
  const store = enabled ? {
    async save(payload) {
      try {
        return await sheetsCall({ actor: "public", action: "emailCapture", data: payload }, env, fetcher);
      } catch (error) {
        if (error.status === 429) return { limited: true };
        throw error;
      }
    },
  } : null;
  return createEmailCaptureHandler({ store, allowedOrigins })(request);
}
