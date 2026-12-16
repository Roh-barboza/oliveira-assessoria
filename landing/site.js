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
