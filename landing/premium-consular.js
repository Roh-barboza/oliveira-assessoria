document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("consular-form");
  const status = document.getElementById("form-status");
  const scrollToTarget = (selector) =>
    document.querySelector(selector)?.scrollIntoView({
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
      block: "start",
    });

  document
    .querySelectorAll("[data-scroll]")
    .forEach((button) =>
      button.addEventListener("click", () =>
        scrollToTarget(button.dataset.scroll),
      ),
    );
  document.querySelectorAll("[data-service]").forEach((link) =>
    link.addEventListener("click", () => {
      const select = form?.querySelector('[name="servico"]');
      if (select) {
        select.value = link.dataset.service;
        select.dispatchEvent(new Event("change", {bubbles:true}));
      }
    }),
  );
  const button = form?.querySelector('button[type="submit"]');
  if (!button || !status) return;
  const idleLabel = [...button.childNodes];
  const showStatus = (message, state = "error") => {
    status.dataset.state = state;
    status.textContent = message;
  };
  const invalid = (name, message) => {
    const field = form.elements.namedItem(name);
    field.setAttribute("aria-invalid", "true");
    field.addEventListener("input", () => field.removeAttribute("aria-invalid"), {
      once: true,
    });
    field.focus();
    showStatus(message);
  };
  let sending = false;
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (window.__pincioQA) return showStatus("Modo QA: nenhum dado foi enviado. Use homologação para testar a integração.", "pending");
    if (sending) return;
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    const wantsCourse = form.dataset.interest === "curso-aire" && data.get("servico") === "AIRE";
    const fromAssistant = form.dataset.referral === "assistente-passaporte" && data.get("servico") === "Passaporte italiano";
    const prefix = form.dataset.offer === "bot-passaporte" ? "(Aviso bot de agendamento) " : form.dataset.offer === "consultoria-aire" ? "(Consultoria AIRE) " : wantsCourse ? "(Curso AIRE e FAST IT) " : fromAssistant ? "(Assistente de passaporte) " : "";
    const payload = {
      nome: String(data.get("nome") || "").trim(),
      whatsapp: String(data.get("whatsapp") || "").trim(),
      area: data.get("area"),
      website: String(data.get("website") || ""),
      mensagem: `[${data.get("servico")}] ${prefix}${data.get("mensagem") || ""}`.trim(),
    };
    if (payload.website) {
      return showStatus("Não foi possível validar o formulário. Recarregue a página e tente novamente.");
    }
    if (
      payload.nome.length < 2 ||
      payload.nome.length > 120 ||
      /[\x00-\x1f\x7f]/.test(payload.nome)
    ) {
      return invalid("nome", "Confira seu nome. Use de 2 a 120 caracteres.");
    }
    const digits = payload.whatsapp.replace(/\D/g, "");
    if (
      payload.whatsapp.length > 25 ||
      !/^[+\d\s().-]+$/.test(payload.whatsapp) ||
      digits.length < 10 ||
      digits.length > 15 ||
      /^(\d)\1+$/.test(digits)
    ) {
      return invalid("whatsapp", "Confira o WhatsApp. Inclua o DDD ou o código do país e use de 10 a 15 dígitos.");
    }
    if ((prefix + String(data.get("mensagem") || "")).length > 2000 || payload.mensagem.includes("\0")) {
      return invalid("mensagem", "Confira a mensagem e use até 2.000 caracteres.");
    }
    sending = true;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 29000);
    button.disabled = true;
    button.textContent = "Enviando…";
    showStatus("", "pending");
    const isAireAd = new URLSearchParams(window.location.search).get("utm_campaign") === "pincio_analise_gratuita_aire";
    const conversion = window.pincioMetaConversion?.(wantsCourse || form.dataset.offer || isAireAd ? "Lead" : "Contact");
    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        signal: controller.signal,
        mode: "same-origin",
        redirect: "error",
        credentials: conversion ? "same-origin" : "omit",
        cache: "no-store",
        // Omit the page URL while preserving the Origin required by the API.
        referrer: "",
        referrerPolicy: "same-origin",
        headers: { "Content-Type": "application/json", ...conversion?.headers },
        body: JSON.stringify(payload),
      });
      if (response.status === 429) {
        return showStatus("Limite de envios atingido. Aguarde uma hora antes de tentar novamente. Seus dados continuam no formulário.");
      }
      if (response.status === 422) {
        return showStatus("Confira os dados antes de enviar novamente. Seus dados continuam no formulário.");
      }
      if (response.status === 403) {
        return showStatus("O envio não está disponível neste endereço. Seus dados continuam no formulário.");
      }
      const receipt = await response.json();
      if (
        !response.ok ||
        receipt.ok !== true ||
        typeof receipt.protocol !== "string" ||
        !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(receipt.protocol)
      ) throw new Error("Falha no envio");
      if (response.status === 201) {
        conversion?.track();
        // Count only a new, server-confirmed lead; do not send customer data.
        window.dataLayer = window.dataLayer || [];
        window.dataLayer.push({event: "generate_lead", servico: "assessoria", ...(conversion?{event_id:conversion.id}:{})});
      }
      // Never discard edits made while a slow response was on its way.
      const current = new FormData(form);
      const edited = [...data].some(([name, value]) => current.get(name) !== value);
      if (!edited) form.reset();
      showStatus(
        (wantsCourse ? "Pedido de aviso de lançamento recebido. Protocolo: " : "Solicitação recebida. Protocolo: ") +
          receipt.protocol +
          (edited ? ". As alterações feitas durante o envio ficaram no formulário e ainda não foram enviadas." : ""),
        "success",
      );
      // Botão WhatsApp na tela de sucesso (aparece quando o número for
      // configurado em whatsapp-cta.js; sem número, não renderiza nada).
      window.pincioWhatsAppCTA?.({
        anchor: status,
        nome: payload.nome,
        servico: String(data.get("servico") || ""),
        protocolo: receipt.protocol,
      });
    } catch {
      showStatus(
        controller.signal.aborted
          ? "O envio demorou mais que o esperado. Seus dados continuam no formulário. Tente novamente sem alterar os dados para evitar duplicidade."
          : "Não foi possível confirmar o envio. Seus dados continuam no formulário. Tente novamente sem alterar os dados para evitar duplicidade.",
      );
    } finally {
      clearTimeout(timeout);
      sending = false;
      button.disabled = false;
      button.replaceChildren(...idleLabel);
      form.dispatchEvent(new Event("intake:idle"));
    }
  });
  button.disabled = false;
});
