// Only this public adapter knows about the private service binding.
// The private service authenticates Hotmart and owns product, entitlement and delivery state.
const licensePath = "/api/passaporte/licenca";
const webhookPath = "/api/passaporte/hotmart";
const headers = {
  "Cache-Control":"private, no-store",
  "X-Content-Type-Options":"nosniff",
  "X-Robots-Tag":"noindex, nofollow"
};
const reply = (body,status=200,extra={}) => Response.json(body,{status,headers:{...headers,...extra}});
const reject = (status,extra) => reply({ok:false},status,extra);
const allowedErrors = new Set([400,401,403,409,413,415,422,429]);
const plans = new Set([7,30,90,365]);

// Count bytes on the stream as well as checking the optional Content-Length.
async function readPayload(request,max) {
  const length = request.headers.get("Content-Length");
  if (length!==null) {
    if (!/^\d+$/.test(length)) return {status:400};
    if (Number(length)>max) return {status:413};
  }
  const reader = request.body?.getReader();
  if (!reader) return {status:400};
  const bytes = new Uint8Array(max);
  let size=0;
  try {
    for (;;) {
      const {done,value} = await reader.read();
      if (done) break;
      if (size+value.byteLength>max) {
        reader.cancel().catch(()=>{});
        return {status:413};
      }
      bytes.set(value,size);
      size+=value.byteLength;
    }
    if (!size || (length!==null && size!==Number(length))) return {status:400};
    const payload = bytes.subarray(0,size);
    const data = JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(payload));
    if (!data || typeof data!=="object" || Array.isArray(data)) return {status:400};
    return {payload,data};
  } catch {
    return {status:400};
  } finally {
    reader.releaseLock();
  }
}

export async function passportBridge(request,env) {
  const {pathname,search} = new URL(request.url);
  const webhook = pathname===webhookPath;
  if (!webhook && pathname!==licensePath) return reject(404);
  if (request.method!=="POST") return reject(405,{Allow:"POST"});
  if (search) return reject(400);
  if (!/^application\/json(?:\s*;\s*charset\s*=\s*(?:utf-8|"utf-8"))?$/i.test(request.headers.get("Content-Type")||"") ||
      (request.headers.get("Content-Encoding")||"identity").toLowerCase()!=="identity") return reject(415);

  const limiter = webhook ? env.PASSPORT_HOTMART_LIMIT : env.PASSPORT_LICENSE_LIMIT;
  const address = request.headers.get("CF-Connecting-IP");
  if (typeof env.PASSPORT?.fetch!=="function" || typeof limiter?.limit!=="function" ||
      !address || !/^[0-9a-f:.]{2,45}$/i.test(address)) return reject(503);
  try {
    // Use only the edge-provided address. Never use credentials or customer data as a bucket.
    const limit = await limiter.limit({key:(webhook?"hotmart:":"license:")+address});
    if (limit?.success===false) return reject(429,{"Retry-After":"60"});
    if (limit?.success!==true) return reject(503);

    const forward = new Headers({"Content-Type":"application/json"});
    if (webhook) {
      const token = request.headers.get("X-Hotmart-Hottok");
      if (!token || token.length<16 || token.length>512 || token.includes(",")) return reject(401);
      forward.set("X-Hotmart-Hottok",token);
    }
    const {status,payload,data} = await readPayload(request,webhook?65536:2048);
    if (status) return reject(status);
    if (!webhook && (Object.keys(data).some(k=>!["key","install","activate"].includes(k)) ||
        typeof data.key!=="string" || !/^PIN(?:-[A-Z2-9]{5}){5}$/i.test(data.key.trim()) ||
        typeof data.install!=="string" || !/^[a-f0-9]{32}$/.test(data.install) ||
        (data.activate!==undefined && typeof data.activate!=="boolean"))) return reject(400);

    const result = await env.PASSPORT.fetch(new Request("https://passport.internal"+pathname,{
      method:"POST",headers:forward,body:payload,redirect:"error",
      signal:AbortSignal.timeout(webhook?15000:5000)
    }));
    if (!result.ok) return reject(allowedErrors.has(result.status)?result.status:503);
    if (result.status!==200 && !(webhook && result.status===201)) return reject(503);
    const receipt = await result.json();
    if (webhook) return receipt?.ok===true ? reply({ok:true},result.status) : reject(503);
    const {plan,expires,now,trialUntil} = receipt;
    if (!plans.has(plan) || trialUntil!==null || !Number.isSafeInteger(now) || now<=0 ||
        !Number.isSafeInteger(expires) || expires<=now || expires-now>plan*86400000) return reject(503);
    return reply({plan,trialUntil:null,expires,now});
  } catch {
    return reject(503);
  }
}
