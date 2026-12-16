import assert from "node:assert/strict";
import { once } from "node:events";
import { chromium } from "playwright";
import { browserExecutablePath } from "../scripts/browser-path.mjs";
import { createLeadHandler } from "../server/leads/intake.mjs";

// Use the actual browser headers and the same intake checks as production.
// Only a synthetic store is available here. No credentials or outbound API calls.
process.env.PORT = "0";
const { server } = await import("../scripts/serve.mjs");
if (!server.listening) await once(server, "listening");
const origin = `http://127.0.0.1:${server.address().port}`;
const requests = [];
const protocol = "12345678-1234-4123-8123-123456789abc";
let mode = "success";
const handleLead = createLeadHandler({
  allowedOrigins: new Set([origin]),
  store: {
    async save() {
      if (mode === "failure") throw Error("offline");
      if (mode === "limited") return { limited: true };
      if (mode === "invalid") return { id: "-".repeat(36) };
      if (mode === "retry") return { id: protocol, duplicate: true };
      return { id: protocol };
    },
  },
});
const [serveAsset] = server.listeners("request");
server.off("request", serveAsset);
server.on("request", async (req, res) => {
  if (req.url !== "/api/leads") return serveAsset(req, res);
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const body = Buffer.concat(chunks).toString();
  requests.push({ method: req.method, body, headers: req.headers });
  const response = await handleLead(new Request(origin + req.url, {
    method: req.method,
    headers: req.headers,
    body: body || undefined,
  }));
  res.writeHead(response.status, Object.fromEntries(response.headers));
  res.end(await response.text());
});

let browser;
try {
  browser = await chromium.launch({
    executablePath: browserExecutablePath(),
    args: ["--no-sandbox"],
  });
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await context.route(url => url.origin !== origin, route => route.abort());
  const page = await context.newPage();
  await page.goto(origin + "/servicos.html", { waitUntil: "domcontentloaded" });
  await page.locator('.catalog-section a[href="/#contato"]').click();
  await page.waitForURL(origin + "/#contato");
  for (const service of [
    "Passaporte italiano", "AIRE", "Fast It", "Estado civil",
    "Montagem de pasta para processos", "Imposto de Renda",
    "Processo administrativo", "Não sei qual serviço preciso",
  ]) {
    const query = new URLSearchParams({ servico: service });
    await page.goto(origin + "/?" + query + "#contato", { waitUntil: "domcontentloaded" });
    assert.equal(await page.locator('#consular-form [name="servico"]').inputValue(), service);
  }
  const form = page.locator("#consular-form");
  const submit = form.locator('button[type="submit"]');
  const originalLabel = await submit.innerHTML();
  const status = form.locator("#form-status");
  await form.locator('[name="nome"]').fill("Contato sintético de teste");
  await form.locator('[name="whatsapp"]').fill("(11) 90000-0000");
  await form.locator('[name="servico"]').selectOption({ label: "AIRE" });
  await form
    .locator('[name="mensagem"]')
    .fill("Somente teste de contrato; não enviar");
  await submit.click();
  await status.filter({ hasText: /\S/ }).waitFor();
  assert.equal(requests.length, 1);
  assert.equal(requests[0].method, "POST");
  assert.equal(requests[0].headers.origin, origin, "Origin must pass same-origin validation");
  assert.equal(requests[0].headers.referer, undefined, "Page URL must stay private");
  await page
    .getByText(
      "Solicitação enviada. Aguarde a confirmação de recebimento pela equipe. Protocolo: " + protocol,
    )
    .waitFor();
  assert.deepEqual(JSON.parse(requests[0].body), {
    nome: "Contato sintético de teste",
    whatsapp: "(11) 90000-0000",
    area: "Assessoria Brasil e Itália",
    website: "",
    mensagem: "[AIRE] Somente teste de contrato; não enviar",
  });
  assert.equal(await form.locator('[name="nome"]').inputValue(), "");
  assert.equal(await submit.innerHTML(), originalLabel);

  await form.locator('[name="nome"]').fill("Teste de erro");
  await form.locator('[name="whatsapp"]').fill("(11) 90000-0000");
  await form.locator('[name="servico"]').selectOption({ label: "Fast It" });
  for (const [scenario, message] of [
    ["failure", /Não foi possível confirmar o envio/],
    ["limited", /Limite de envios atingido/],
    ["invalid", /Não foi possível confirmar o envio/],
  ]) {
    mode = scenario;
    const before = requests.length;
    await submit.click();
    await status.filter({ hasText: message }).waitFor();
    assert.equal(requests.length, before + 1);
    assert.equal(await form.locator('[name="nome"]').inputValue(), "Teste de erro");
    assert.equal(await submit.isEnabled(), true);
    assert.equal(await submit.innerHTML(), originalLabel);
  }

  const countBefore = requests.length;
  const phone = form.locator('[name="whatsapp"]');
  for (const number of ["123", "11900000000x", "11111111111"]) {
    await phone.fill(number);
    await submit.click();
    await status.filter({ hasText: /Confira o WhatsApp/ }).waitFor();
    assert.equal(await phone.getAttribute("aria-invalid"), "true");
    assert.equal(requests.length, countBefore);
  }
  await form.locator('[name="whatsapp"]').fill("(11) 90000-0000");
  await form
    .locator('[name="website"]')
    .evaluate((el) => (el.value = "https://bot.invalid"));
  await form.locator('button[type="submit"]').click();
  await page
    .getByText(
      "Não foi possível validar o formulário. Recarregue a página e tente novamente.",
    )
    .waitFor();
  assert.equal(requests.length, countBefore);
  await form.locator('[name="website"]').evaluate((el) => (el.value = ""));
  mode = "retry";
  await form.evaluate((el) => {
    el.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    el.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    el.elements.mensagem.value = "Rascunho novo";
  });
  await status.filter({ hasText: /alterações feitas durante o envio/ }).waitFor();
  assert.ok((await status.textContent()).includes(protocol));
  assert.equal(await form.locator('[name="mensagem"]').inputValue(), "Rascunho novo");
  assert.equal(
    requests.length,
    countBefore + 1,
    "parallel submissions must not duplicate a lead",
  );
  console.log(
    "LEADS: origem, privacidade, contrato JSON, validação, protocolo, falhas e duplicações verificados em servidor local.",
  );
} finally {
  if (browser) await browser.close();
  server.close();
}
