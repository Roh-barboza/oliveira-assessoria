// Contrato exclusivo da lista de e-mails. Nunca abrir um lead comercial aqui.
const headers = { 'Cache-Control':'private, no-store', 'X-Content-Type-Options':'nosniff', 'X-Robots-Tag':'noindex' };
export async function captureEmail(request, allowedOrigin, save) {
  const fail = status => Response.json({ok:false}, {status,headers});
  if (request.method !== 'POST') return fail(405);
  if (!allowedOrigin || request.headers.get('origin') !== allowedOrigin ||
      new URL(request.url).origin !== allowedOrigin || request.headers.get('sec-fetch-site') === 'cross-site') return fail(403);
  if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') return fail(415);
  let body;
  try {
    const reader = request.body.getReader();
    const bytes = new Uint8Array(2048);
    let size=0;
    for (;;) {
      const {done,value}=await reader.read();
      if (done) break;
      if (size+value.length > bytes.length) {
        reader.cancel().catch(()=>{});
        return fail(413);
      }
      bytes.set(value,size);
      size+=value.length;
    }
    body=JSON.parse(new TextDecoder().decode(bytes.subarray(0,size)));
  } catch { return fail(400); }
  if (body?.consentimento !== true || body.origem !== 'popup_saida_curso' || body.website !== '' ||
      typeof body.email !== 'string' || body.email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(body.email)) return fail(422);
  try {
    const result=await save({email:body.email.trim().toLowerCase(),origem:body.origem,consentimento:true,website:''});
    if (result?.saved !== true) return fail(503);
    return Response.json({ok:true,saved:true},{headers});
  } catch(error) { return fail(error.status===429 ? 429 : 503); }
}
