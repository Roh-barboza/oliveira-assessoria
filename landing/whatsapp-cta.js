// PINCIO · atendimento pós-protocolo
(function () {
  "use strict";
  var WHATSAPP_NUMBER = "";
  document.addEventListener("submit", function(e) {
    if (e.target.getAttribute("action") === "/api/leads") document.getElementById("pincio-wa-success")?.remove();
  },true);
  function injectStyles() {
    if (document.getElementById("pincio-wa-cta-style")) return;
    var style = document.createElement("style");
    style.id = "pincio-wa-cta-style";
    style.textContent =
      ".pincio-wa-success{margin-top:1rem;padding:1rem;border:1px solid rgba(200,167,103,.55);" +
      "border-radius:14px;background:#f7f2e9;color:#10352e;grid-column:1/-1;text-align:left}" +
      ".pincio-wa-success p,.pincio-wa-success small,.pincio-wa-success strong{color:#10352e!important}.pincio-wa-success p{margin:0 0 .75rem;font-size:.98rem;line-height:1.45}" +
      ".pincio-wa-success strong{display:block;font-size:1.05rem;margin-bottom:.2rem}" +
      ".pincio-wa-btn{display:inline-flex;align-items:center;gap:.55rem;background:#0b633e;" +
      "color:#fff!important;font-weight:700;text-decoration:none;padding:.85rem 1.2rem;" +
      "border-radius:999px;min-height:48px;line-height:1.3}" +
      "@media(prefers-reduced-motion:no-preference){.pincio-wa-btn:hover{transform:translateY(-1px)}}" +
      ".pincio-wa-btn svg{width:1.25rem;height:1.25rem;flex:none;fill:currentColor}" +
      ".pincio-wa-success small{display:block;margin-top:.6rem;opacity:.75;font-size:.82rem}";
    document.head.appendChild(style);
  }

  var WA_ICON =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38a9.9 9.9 0 0 0 4.79 1.22h.01c5.46 0 9.9-4.45 9.9-9.91C21.95 6.45 17.5 2 12.04 2zm0 18.13h-.01a8.2 8.2 0 0 1-4.19-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.18 8.18 0 0 1-1.26-4.38c0-4.53 3.69-8.21 8.22-8.21 2.2 0 4.26.86 5.81 2.41a8.17 8.17 0 0 1 2.4 5.83c0 4.53-3.68 8.21-8.18 8.21zm4.52-6.14c-.25-.13-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.13-.16.24-.64.8-.78.97-.14.16-.29.18-.54.06-.25-.13-1.05-.39-2-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.01-.38.11-.5.11-.11.25-.29.37-.43.12-.15.16-.25.25-.41.08-.17.04-.31-.02-.43-.06-.13-.56-1.35-.77-1.85-.2-.48-.41-.42-.56-.43h-.48c-.17 0-.43.06-.66.31-.22.25-.86.85-.86 2.07 0 1.22.89 2.4 1.01 2.56.13.17 1.75 2.67 4.24 3.74.59.26 1.06.41 1.42.52.6.19 1.14.16 1.57.1.48-.07 1.47-.6 1.68-1.18.21-.58.21-1.07.14-1.18-.06-.1-.22-.16-.47-.28z"/></svg>';

  // anchor: elemento após o qual o bloco entra (ex.: o status de sucesso).
  // Retorna true se o botão foi exibido, false se ainda não há número.
  window.pincioWhatsAppCTA = function (opts) {
    opts = opts || {};
    var number = WHATSAPP_NUMBER;
    if (!number || !opts.anchor) return false;

    var protocolo = String(opts.protocolo || "");
    if (!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(protocolo)) return false;
    var texto = location.pathname === "/curso-aire"
      ? "Olá, PINCIO! Enviei o formulário de análise gratuita do AIRE. Posso informar meu protocolo?"
      : "Olá, PINCIO! Enviei o formulário de análise gratuita. Posso informar meu protocolo?";
    injectStyles();
    var old = document.getElementById("pincio-wa-success");
    if (old) old.remove();

    var box = document.createElement("div");
    box.className = "pincio-wa-success";
    box.id = "pincio-wa-success";

    var p = document.createElement("p");
    var strong = document.createElement("strong");
    strong.textContent = "Quer falar já no WhatsApp?";
    p.appendChild(strong);
    p.appendChild(document.createTextNode(
      "Copie o protocolo acima e envie na conversa para identificarmos seu pedido."
    ));

    var a = document.createElement("a");
    a.className = "pincio-wa-btn";
    a.href = "https://wa.me/" + number + "?text=" + encodeURIComponent(texto);
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.innerHTML = WA_ICON;
    a.appendChild(document.createTextNode("Falar no WhatsApp agora"));
    a.addEventListener("click", function () {
      if (location.pathname === '/curso-aire') {
        fetch('/api/curso/etapas/whatsapp_clique',{method:'POST',credentials:'omit',referrer:'',keepalive:true}).catch(()=>{});
      }
      if (Array.isArray(window.dataLayer)) {
        window.dataLayer.push({ event: "pincio_whatsapp_click", servico: location.pathname === "/curso-aire" ? "aire" : undefined });
      }
    });

    var small = document.createElement("small");
    small.textContent = "Se preferir, é só aguardar: a equipe também chama no número que você informou.";

    box.appendChild(p);
    if (navigator.clipboard?.writeText) {
      var copy = document.createElement("button");
      copy.type="button";
      copy.style.cssText="display:block;margin:0 0 12px;padding:12px;border-radius:10px;background:white;color:#10352e;border:1px solid currentColor;cursor:pointer";
      copy.textContent="Copiar protocolo";
      copy.addEventListener("click",async function(){
        try {await navigator.clipboard.writeText(protocolo);copy.textContent="Protocolo copiado";}
        catch {copy.textContent="Selecione e copie o protocolo acima";}
      });
      box.appendChild(copy);
    }
    box.appendChild(a);
    box.appendChild(small);
    opts.anchor.insertAdjacentElement("afterend", box);
    return true;
  };
})();
