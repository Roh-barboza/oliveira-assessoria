// Use the Web Analytics site configured for this host, including during DNS propagation.
(() => {
  if (window.__pincioQA) return;
  const host = location.hostname;
  const token = host === "pincioassessoria.com.br" ? "49697b6d3e5b4985829b0171128e738c"
    : host === "pincio.oliveira-assessoria-site.workers.dev" ? "191d9e9ffcb84fdd95140a556ca0fdd3" : "";
  if (!token || document.querySelector("script[data-cf-beacon]")) return;
  const script = document.createElement("script");
  script.src = "https://static.cloudflareinsights.com/beacon.min.js";
  script.async = true;
  script.dataset.cfBeacon = JSON.stringify({ token });
  document.head.append(script);
})();

(() => {
  const pixelId = "1887134662291337";
  const preference = "pincio_meta_consent";
  const hasConsent = () => document.cookie.split("; ").includes(preference + "=1");
  const cookieValue = (name) => { const prefix=name+"="; const found=document.cookie.split("; ").find(p=>p.startsWith(prefix)); return found?found.slice(prefix.length):""; };
  const writeCookie = (name,value,seconds) => { const secure=location.protocol==="https:"?"; Secure":""; document.cookie=name+"="+value+"; Path=/; SameSite=Lax; Max-Age="+seconds+secure; };
  function ensureMetaCookies(){
    if(!/^fb\.\d+\.\d+\.\d+$/.test(cookieValue("_fbp"))) writeCookie("_fbp","fb.1."+Date.now()+"."+Math.floor(1e9+Math.random()*9e9),7776000);
    const fbclid=new URLSearchParams(location.search).get("fbclid");
    if(fbclid&&/^[\w-]{1,250}$/.test(fbclid)&&!cookieValue("_fbc").endsWith("."+fbclid)) writeCookie("_fbc","fb.1."+Date.now()+"."+fbclid,7776000);
  }

  const setting = document.getElementById("meta-conversion-consent");
  if (setting) {
    const status = document.getElementById("meta-conversion-status");
    setting.checked = hasConsent();
    setting.addEventListener("change", () => {
      const seconds = setting.checked ? 60 * 60 * 24 * 180 : 0;
      const secure = location.protocol === "https:" ? "; Secure" : "";
      writeCookie(preference,"1",seconds); if(!setting.checked){writeCookie("_fbp","",0);writeCookie("_fbc","",0);}
      setting.checked = hasConsent();
      status.textContent = setting.checked ? "Medição avançada ativada." : "Medição avançada desativada.";
    });
  }

  function prepare(event, params = {}) {
    if (window.__pincioQA || !hasConsent() || typeof window.crypto?.randomUUID !== "function") return null;
    ensureMetaCookies();
    const id = crypto.randomUUID();
    let tracked=false;
    return {
      id,
      headers: {
        "X-Pincio-Meta-Event": event,
        "X-Pincio-Meta-Event-Id": id,
        "X-Pincio-Meta-Source": location.pathname,
      },
      track() {
        if(tracked) return; tracked=true;
        const sendWhenReady = (attempt) => {
          if (!hasConsent()) return;
          if (typeof window.fbq === "function") {
            window.fbq("trackSingle", pixelId, event, params, { eventID: id });
          } else if (attempt < 19) {
            setTimeout(() => sendWhenReady(attempt + 1), 250);
          }
        };
        sendWhenReady(0);
      },
    };
  }

  window.pincioMetaConversion = prepare;
  if (["/privacidade.html", "/termos.html", "/creditos.html"].includes(location.pathname)) return;
  const view = prepare("ViewContent");
  if (view) {
    fetch("/api/meta/view", {
      method: "POST",
      headers: view.headers,
      mode: "same-origin",
      credentials: "same-origin",
      redirect: "error",
      keepalive: true,
    }).catch(() => {});
    view.track();
  }
})();

/* Navigation enhances an accessible, visible fallback when JavaScript is unavailable. */
document.documentElement.classList.add("js");
const toggle = document.getElementById("menu-toggle");
const nav = document.getElementById("main-nav");
if (toggle && nav) {
  const setOpen = (open) => {
    nav.classList.toggle("open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
    toggle.firstElementChild.textContent = open ? "×" : "☰";
  };
  toggle.addEventListener("click", () =>
    setOpen(toggle.getAttribute("aria-expanded") !== "true"),
  );
  nav.addEventListener("click", (event) => {
    if (event.target.closest("a")) setOpen(false);
  });
  document.addEventListener("keydown", (event) => {
    if (
      event.key === "Escape" &&
      toggle.getAttribute("aria-expanded") === "true"
    ) {
      setOpen(false);
      toggle.focus();
    }
  });
  document.addEventListener("click", (event) => {
    if (!event.target.closest(".site-header")) setOpen(false);
  });
  matchMedia("(max-width: 900px)").addEventListener("change", () =>
    setOpen(false),
  );
}
const service = new URLSearchParams(location.search).get("servico");
const select = document.querySelector('#consular-form [name="servico"]');
if (
  service &&
  select &&
  [...select.options].some((option) => option.value === service)
)
  select.value = service;

(() => {
  const qs = new URLSearchParams(location.search);
  const form = document.getElementById("consular-form");
  const course = qs.get("interesse") === "curso-aire" && qs.get("servico") === "AIRE";
  if (form && qs.get("origem") === "assistente-passaporte") {
    form.dataset.referral = "assistente-passaporte";
    form.elements.mensagem.maxLength = 1970;
  }
  if (form && course) {
    document.querySelectorAll('a[href="#contato"]:not([data-service])').forEach(a => a.href = "/?servico=AIRE#contato");
    const area = document.querySelector("#contato .contact-copy");
    const field = form.elements.mensagem;
    const service = form.elements.servico;
    const caption = area.querySelector("h2");
    const desc = area.querySelector("h2 + p");
    const submit = form.querySelector("button[type=submit]");
    const original = [caption.textContent, desc.textContent, submit.firstChild.textContent];
    const optin = "Quero receber pelo WhatsApp o aviso de lançamento do curso de AIRE e FAST IT da PINCIO.";
    const exit = document.createElement("a");
    exit.href = "/?servico=AIRE#contato";exit.className = "course-return";
    exit.textContent = "Prefiro solicitar assessoria";area.append(exit);
    const update = () => {
      const interested = service.value === "AIRE";
      form.dataset.interest = interested ? "curso-aire" : "";
      exit.hidden = !interested;
      caption.textContent = interested ? "Receba o aviso de lançamento." : original[0];
      desc.textContent = interested ? "Informe seu nome e WhatsApp para saber quando o curso de AIRE e FAST IT estiver disponível. O aviso é gratuito e não gera matrícula ou cobrança." : original[1];
      if (submit.textContent.trim() !== "Enviando…") submit.firstChild.textContent = interested ? "Quero receber o aviso " : original[2];
      if(interested && !field.value) field.value = optin;
      if(!interested && field.value === optin) field.value = "";
      field.maxLength=interested ? 1970 : 2000;
    };
    update();service.addEventListener("change",update);
    form.addEventListener("intake:idle",update);
    form.addEventListener("reset",()=>setTimeout(()=>{service.value="AIRE";update()},0));
  }
})();

(() => {
 const offer = new URLSearchParams(location.search).get("oferta");
 const bot = offer === "bot-passaporte";
 if (!select || (!bot && offer !== "consultoria-aire")) return;
 const expected = bot ? "Passaporte italiano" : "AIRE";
 if(select.value !== expected) return;
 const form = select.form, field = form.elements.mensagem;
 const title = document.querySelector("#contato .contact-copy h2");
 const desc = title.nextElementSibling, button = form.querySelector("button[type=submit]").firstChild;
 const initial = [title.textContent,desc.textContent,button.textContent];
 const message = bot ? "Quero receber pelo WhatsApp o aviso de lançamento do bot de agendamento, com preço e condições." : "Quero preço e condições da consultoria AIRE. Podem confirmar os próximos passos pelo WhatsApp?";
 function update(){
   const active = select.value === expected;
   form.dataset.offer = active ? offer : "";
   title.textContent = active ? (bot ? "Aviso de lançamento do bot" : "Consultoria AIRE") : initial[0];
   desc.textContent = active ? (bot ? "Receba o aviso pelo WhatsApp, com preço e condições no atendimento, sem compra ou cobrança." : "Informe seu nome e WhatsApp. Vamos confirmar o escopo e o pagamento com você. O envio não gera cobrança.") : initial[1];
   button.textContent = active ? (bot ? "Quero receber o aviso " : "Solicitar contratação ") : initial[2];
   if(active && !field.value) field.value = message;
   if(!active && field.value === message) field.value = "";
   field.maxLength = active ? 1940 : 2000;
 }
 update();
 select.addEventListener("change",update);
 form.addEventListener("intake:idle",update);
 form.addEventListener("reset",()=>setTimeout(()=>{select.value=expected;update()},0));
})();

/* pincio-site 2026-12-20: republicacao apos asset corrompido no deploy */
