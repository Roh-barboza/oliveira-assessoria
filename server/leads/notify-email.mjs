// Aviso por e-mail de lead novo do formulário público da PINCIO.
//
// Provedor: Resend (https://resend.com), via HTTP puro, sem dependência nova.
// Funciona igual no Worker de intake (Cloudflare) e na Vercel (api/leads.mjs),
// porque os dois passam por handlePublicIntake -> createLeadHandler.
//
// Configuração (variáveis de ambiente, nenhum segredo no código):
//   RESEND_API_KEY          (obrigatória) chave da conta Resend.
//   PINCIO_LEAD_NOTIFY_TO   (obrigatória) destinatário autorizado, configurado no ambiente.
//   PINCIO_LEAD_NOTIFY_FROM (opcional) remetente; padrão "PINCIO <onboarding@resend.dev>".
//                           Sem domínio verificado na Resend, o remetente padrão só
//                           entrega para o e-mail dono da conta Resend. Para enviar
//                           de um endereço @pincioassessoria.com.br, verificar o
//                           domínio na Resend (registros DNS no Cloudflare) e
//                           apontar esta variável para esse endereço.
//
// Sem RESEND_API_KEY ou destino explícito válido, o aviso fica desligado; a gravação do lead continua.

const defaultFrom = "PINCIO <onboarding@resend.dev>";
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function leadEmailConfig(env = {}) {
  const apiKey = typeof env.RESEND_API_KEY === "string" ? env.RESEND_API_KEY.trim() : "";
  if (!apiKey) return null;
  const to = typeof env.PINCIO_LEAD_NOTIFY_TO === "string" && env.PINCIO_LEAD_NOTIFY_TO.trim()
    ? env.PINCIO_LEAD_NOTIFY_TO.trim()
    : "";
  if (!emailPattern.test(to)) return null;
  const from = typeof env.PINCIO_LEAD_NOTIFY_FROM === "string" && env.PINCIO_LEAD_NOTIFY_FROM.trim()
    ? env.PINCIO_LEAD_NOTIFY_FROM.trim()
    : defaultFrom;
  return { apiKey, to, from };
}

export function buildLeadEmail(payload, protocol, now = new Date()) {
  const when = new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    dateStyle: "short",
    timeStyle: "short",
  }).format(now);
  const whatsappLink = payload.whatsapp?`https://wa.me/${payload.whatsapp}`:"";
  return {
    subject: `Novo lead PINCIO: ${payload.nome} (${payload.servico})`,
    text: [
      "Novo lead pelo formulário do site da PINCIO.",
      "",
      `Nome: ${payload.nome}`,
      ...(payload.canal_contato==="email"?[`Canal: e-mail`,`E-mail: ${payload.email}`]:[`WhatsApp: ${payload.whatsapp}`,`Conversar: ${whatsappLink}`]),
      `Serviço: ${payload.servico}`,
      `Mensagem: ${payload.mensagem || "(sem mensagem)"}`,
      "",
      `Protocolo: ${protocol}`,
      `Recebido em: ${when} (America/Sao_Paulo)`,
    ].join("\n"),
  };
}

export async function sendLeadEmail(config, payload, protocol, fetcher = fetch) {
  const { subject, text } = buildLeadEmail(payload, protocol);
  const response = await fetcher("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ from: config.from, to: [config.to], subject, text }),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw Error(`Resend respondeu ${response.status}`);
  return response.json().catch(() => ({}));
}

// Retorna a função de aviso para o createLeadHandler, ou null se não configurado.
// Quem chama (createLeadHandler) já isola falhas: e-mail quebrado nunca
// derruba a gravação do lead nem a resposta ao visitante.
export function leadEmailNotifier(env = {}, fetcher = fetch) {
  const config = leadEmailConfig(env);
  if (!config) return null;
  return (payload, result) => sendLeadEmail(config, payload, result.id, fetcher);
}
