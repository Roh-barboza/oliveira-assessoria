const endpoint = 'https://graph.facebook.com/v25.0/1887134662291337/events';
const eventIdPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const publicPath = /^(?:\/|\/(?:assistente-passaporte|curso-aire)|\/(?:blog\/|servicos\/)?[a-z0-9-]+\.html)$/;
const formPages = new Set(['/', '/curso-aire']);
const checkoutProducts = {'curso-aire':'Curso AIRE na Prática','ebook-aire':'Guia AIRE na Prática (PDF)'};
const nonMarketingPages = new Set(['/privacidade.html', '/termos.html', '/creditos.html']);

function cookies(request) {
  return new Map((request.headers.get('Cookie') || '').split(/;\s*/).map(cookie => {
    const index = cookie.indexOf('=');
    return [cookie.slice(0, index), cookie.slice(index + 1)];
  }));
}

function normalizedPhone(value) {
  const input = value.trim();
  const digits = input.replace(/\D/g, '');
  if (input.startsWith('+')) return digits;
  if (input.startsWith('00')) return digits.slice(2);
  return /^\d{10,11}$/.test(digits) ? '55' + digits : digits;
}

async function sha256(value) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}

export function conversionFromRequest(request, acceptedLead) {
  const browser = cookies(request);
  const eventId = request.headers.get('X-Pincio-Meta-Event-Id');
  const path = request.headers.get('X-Pincio-Meta-Source');
  const checkout = new URL(request.url).pathname === '/api/meta/checkout';
  const product = request.headers.get('X-Pincio-Meta-Product');
  if (checkout && (path !== '/curso-aire' || request.headers.get('X-Pincio-Meta-Event') !== 'InitiateCheckout' ||
      !Object.hasOwn(checkoutProducts,product))) return null;
  const name = checkout ? 'InitiateCheckout' : acceptedLead ? request.headers.get('X-Pincio-Meta-Event') : 'ViewContent';
  if (browser.get('pincio_meta_consent') !== '1' || !eventIdPattern.test(eventId) ||
      !publicPath.test(path) || nonMarketingPages.has(path)) return null;
  if (acceptedLead && (!formPages.has(path) || !['Contact', 'Lead'].includes(name))) return null;

  const userData = {};
  const ip = request.headers.get('CF-Connecting-IP');
  const agent = request.headers.get('User-Agent');
  const fbp = browser.get('_fbp');
  const fbc = browser.get('_fbc');
  if (ip) userData.client_ip_address = ip;
  if (agent) userData.client_user_agent = agent.slice(0, 512);
  if (fbp && /^fb\.\d+\.\d+\.\d+$/.test(fbp)) userData.fbp = fbp;
  if (fbc && /^fb\.\d+\.\d+\.[\w-]{1,250}$/.test(fbc)) userData.fbc = fbc;

  return {
    event_name: name,
    ...(checkout ? {custom_data:{content_ids:[product],content_name:checkoutProducts[product],content_type:'product',currency:'BRL'}} : {}),
    event_id: eventId,
    event_time: Math.floor(Date.now() / 1000),
    event_source_url: new URL(path, request.url).href,
    action_source: 'website',
    user_data: userData
  };
}

export async function sendMetaConversion(env, event, phone) {
  if (phone) {
    const digits = normalizedPhone(phone);
    if (/^[1-9]\d{9,14}$/.test(digits)) event.user_data.ph = [await sha256(digits)];
  }
  const payload = { data: [event] };
  if (env.PINCIO_META_TEST_EVENT_CODE) payload.test_event_code = env.PINCIO_META_TEST_EVENT_CODE;
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + env.PINCIO_META_CAPI_TOKEN,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(5000),
    redirect: 'manual'
  });
  if (!response.ok) return false;
  return (await response.json()).events_received === 1;
}
