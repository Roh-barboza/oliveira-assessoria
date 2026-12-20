import assert from "node:assert/strict";
import { createHmac, randomBytes } from "node:crypto";
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import vm from "node:vm";
import { chromium } from "playwright";
import { browserExecutablePath } from "../scripts/browser-path.mjs";
import { seal } from "../server/crm/auth.mjs";
import { handleCrm } from "../server/crm/http.mjs";
import { handlePublicIntake } from "../server/crm/public-intake.mjs";

// Only the Google services, OAuth session and hosting are simulated. Every
// browser request stays local, even if a page includes third-party resources.
const origin = "https://pincio.example.invalid";
const actor = "operador@example.invalid";
const env = {
  PINCIO_LEADS_ENABLED: "1",
  RESEND_API_KEY: "simulated-only",
  PINCIO_LEAD_NOTIFY_TO: "notificacao@example.invalid",
  PINCIO_CRM_ENABLED: "1",
  PINCIO_CRM_ORIGIN: origin,
  PINCIO_CRM_ALLOWED_EMAILS: actor,
  PINCIO_CRM_SCRIPT_URL: "https://script.google.com/macros/s/synthetic/exec",
  PINCIO_CRM_SHARED_SECRET: randomBytes(32).toString("hex"),
  PINCIO_CRM_SESSION_SECRET: randomBytes(32).toString("hex"),
  PINCIO_GOOGLE_CLIENT_ID: "synthetic",
  PINCIO_GOOGLE_CLIENT_SECRET: "synthetic",
};

// Emulate the Sheets API at the cell level so doPost, load_, apply_ and
// commit_ must agree on the schema, data types and persistence between calls.
const properties = {
  PINCIO_CRM_SHARED_SECRET: env.PINCIO_CRM_SHARED_SECRET,
  PINCIO_CRM_SHEET_ID: "synthetic-sheet",
};
const tabs = new Map();
const spreadsheet = { getSheetByName: (name) => tabs.get(name) };
let writes = 0;
const script = vm.createContext({
  PropertiesService: { getScriptProperties: () => ({ getProperty: (key) => properties[key] }) },
  LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) },
  Utilities: {
    computeHmacSha256Signature: (value, key) => createHmac("sha256", key).update(value).digest(),
    base64EncodeWebSafe: (bytes) => bytes.toString("base64url"),
  },
  ContentService: {
    MimeType: { JSON: "application/json" },
    createTextOutput: (text) => ({ setMimeType: (type) => new Response(text, { headers: { "Content-Type": type } }) }),
  },
  SpreadsheetApp: { openById: (id) => id === properties.PINCIO_CRM_SHEET_ID && spreadsheet },
  Sheets: { Spreadsheets: {
    batchUpdate({ requests }, id) {
      writes++;
      assert.equal(id, properties.PINCIO_CRM_SHEET_ID);
      for (const { updateCells: { start, rows } } of requests) {
        const tab = [...tabs.values()][start.sheetId];
        tab.values[start.rowIndex] = rows[0].values.map(({ userEnteredValue: cell }) =>
          cell.numberValue ?? cell.stringValue);
      }
    },
  } },
});
const source = await readFile("apps-script/pincio-crm/Code.gs", "utf8");
const schema = vm.runInContext(source + "\n({...TABLES,...FINANCE_TABLES})", script);
for (const [name, header] of Object.entries(schema)) {
  const sheetId = tabs.size;
  const values = [header.split(" ")];
  tabs.set(name, {
    values,
    getSheetId: () => sheetId,
    getLastRow: () => values.length,
    getMaxRows: () => 1000,
    getRange: () => ({ getValues: () => structuredClone(values) }),
  });
}
tabs.get("USUARIOS").values.push([actor, "operador", "sim"]);
tabs.get("CONFIG").values.push(["modo", "ativo", ""]);
tabs.get("FLUXOS").values.push(["AIRE", 1, "Triagem", 1]);
const records = (name) => script.load_(spreadsheet).state[name];

const originalFetch = globalThis.fetch;
const echo = "https://script.googleusercontent.com/macros/echo";
const notifications = [];
const outputs = new Map();
globalThis.fetch = async (url, options) => {
  if (url === "https://api.resend.com/emails") {
    notifications.push(JSON.parse(options.body));
    return Response.json({id:"simulated-only"});
  }
  if (url === env.PINCIO_CRM_SCRIPT_URL && options.method === "POST") {
    const location = echo + "?id=" + randomBytes(8).toString("hex");
    outputs.set(location, script.doPost({ postData: { contents: options.body } }));
    return Response.redirect(location, 302);
  }
  if (outputs.has(url) && !options.body) {
    const response = outputs.get(url);
    outputs.delete(url);
    return response;
  }
  throw new Error("Unexpected outbound request");
};

// The optional list must never be required to receive ordinary leads.
const {default:intake}=await import("../server/crm/worker.mjs");
const capture=()=>intake.fetch(new Request(origin+"/api/emails",{
  method:"POST", headers:{origin,"content-type":"application/json"},
  body:JSON.stringify({email:"teste-ficticio@example.invalid",origem:"popup_saida_curso",consentimento:true,website:""})
}),env);
assert.equal((await capture()).status,503);
assert.equal(records("LEADS").length,0);
const emailRows=[];
const tabId=tabs.size;
script.SpreadsheetApp.flush=()=>{};
spreadsheet.insertSheet=(name)=>{
  assert.equal(name,"EMAILS");
  assert(!tabs.has(name));
  const tab={
    values:emailRows,getSheetId:()=>tabId,getLastRow:()=>emailRows.length,
    getLastColumn:()=>emailRows[0].length,getMaxRows:()=>1000,setFrozenRows:n=>assert.equal(n,1),
    getRange:(r,c,n)=>({
      getValues:()=>structuredClone(emailRows.slice(0,n)),
      setValues:rows=>emailRows.push(Array.from(rows[0])),
    }),
  };
  tabs.set(name,tab);
  return tab;
};
vm.runInContext(await readFile("apps-script/pincio-crm/Setup.gs","utf8"),script);
assert.equal(script.initializeCrmEmails().created,true);
assert.deepEqual(emailRows,[["id","criado_em","email","origem","consentimento","consentimento_em","status","descadastrado_em"]]);
assert.equal(script.initializeCrmEmails().created,false);
emailRows[0][4]="incorreto";
assert.throws(()=>script.initializeCrmEmails(),/cabeçalho da aba EMAILS/);
assert.equal(emailRows[0][4],"incorreto");
assert.equal((await capture()).status,503);
emailRows[0][4]="consentimento";
assert.equal((await capture()).status,201);
assert.equal((await capture()).status,200);
assert.equal(emailRows.length,2);
assert.deepEqual(Array.from(emailRows[1]).slice(2,5),["teste-ficticio@example.invalid","popup_saida_curso","sim"]);
assert.equal(records("LEADS").length,0);
assert.equal(emailRows[1][5],emailRows[1][1]);
assert.equal(emailRows[1][6],"ativo");
assert.equal(emailRows[1][7],"");
assert(records("AUDITORIA").some(row=>row.acao==="email.capturado"));
assert.equal(notifications.length,0);
tabs.delete("EMAILS");
writes=0;
process.env.PORT = "0";
process.env.SITE_ROOT = "landing";
const { server } = await import("../scripts/serve.mjs");
if (!server.listening) await once(server, "listening");
const local = "http://127.0.0.1:" + server.address().port;
let browser;
try {
  browser = await chromium.launch({ executablePath: browserExecutablePath(), args: ["--no-sandbox"] });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 }, reducedMotion: "reduce", serviceWorkers: "block",
  });
  // A cookie exists on this origin. The public intake request must omit it.
  await context.addCookies([{ name: "synthetic", value: "private", url: origin, secure: true }]);
  await context.route("**/*", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin !== origin) return route.abort();
    if (!url.pathname.startsWith("/api/")) {
      const response = await route.fetch({ url: local + url.pathname + url.search, maxRedirects: 0 });
      return route.fulfill({ response });
    }
    const request = new Request(url, {
      method: req.method(), headers: await req.allHeaders(), body: req.postDataBuffer(),
    });
    const response = url.pathname === "/api/leads"
      ? await handlePublicIntake(request, env, new Set([origin]))
      : await handleCrm(request, env);
    return route.fulfill({
      status: response.status, headers: Object.fromEntries(response.headers), body: await response.text(),
    });
  });
  const errors = [];
  const page = await context.newPage();
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(origin + "/?servico=AIRE#contato", { waitUntil: "domcontentloaded" });
  const form = page.locator("#consular-form");
  const field = (name) => form.locator('[name="' + name + '"]');
  const name = "Contato fictício";
  const phone = "(11) 90000-0000";
  const message = "Consulta sintética de integração";
  const fill = async () => {
    await field("nome").fill(name);
    await field("whatsapp").fill(phone);
    await field("servico").selectOption("AIRE");
    await field("mensagem").fill(message);
  };
  const submit = async (status) => {
    const pending = page.waitForResponse(origin + "/api/leads");
    await form.locator('button[type="submit"]').click();
    const response = await pending;
    assert.equal(response.status(), status);
    assert.equal(response.headers()["cache-control"], "no-store, private");
    const headers = await response.request().allHeaders();
    assert.equal(headers.origin, origin);
    assert.equal(headers.referer, undefined);
    assert.equal(headers.cookie, undefined);
    const receipt = await response.json();
    const result = page.locator('#form-status[data-state="' + (response.ok() ? "success" : "error") + '"]');
    await result.waitFor();
    if (response.ok()) {
      assert.match(receipt.protocol, /^[a-f0-9-]{36}$/i);
      assert.deepEqual(receipt, { ok: true, protocol: receipt.protocol });
      assert.ok((await result.innerText()).includes(receipt.protocol));
      assert.equal(await field("nome").inputValue(), "");
    } else {
      assert.deepEqual(receipt, { ok: false, error: "Não foi possível confirmar a gravação." });
      assert.match(await result.innerText(), /Não foi possível confirmar o envio/);
      assert.equal(await field("mensagem").inputValue(), message);
      assert.equal(await field("whatsapp").inputValue(), phone);
    }
    return receipt.protocol;
  };
  assert.equal(await field("servico").inputValue(), "AIRE");
  await fill();
  // A wrong signing key must fail closed, without disclosing the cause or
  // erasing the form. Retrying after recovery must create only one record.
  properties.PINCIO_CRM_SHARED_SECRET = randomBytes(32).toString("hex");
  await submit(503);
  assert.equal(records("LEADS").length, 0);
  assert.equal(records("TAREFAS").length, 0);
  properties.PINCIO_CRM_SHARED_SECRET = env.PINCIO_CRM_SHARED_SECRET;
  const protocol = await submit(201);
  await fill();
  assert.equal(await submit(200), protocol);
  assert.equal(notifications.length,1);
  assert.deepEqual(notifications[0].to,[env.PINCIO_LEAD_NOTIFY_TO]);
  assert(notifications[0].text.includes(protocol));
  assert.equal(records("LEADS").length, 1);
  const [lead] = records("LEADS");
  assert.equal(lead.id, protocol);
  assert.equal(lead.nome, name);
  assert.equal(lead.mensagem, message);
  assert.equal(lead.whatsapp, "11900000000");
  assert.equal(lead.servico, "AIRE");
  assert.equal(lead.origem, "site");
  assert.equal(lead.status, "novo");
  assert.equal(records("TAREFAS").length, 1);
  const [task] = records("TAREFAS");
  assert.equal(task.lead_id, protocol);
  assert.equal(task.tipo, "primeiro_contato");
  assert.equal(task.status, "pendente");
  assert.equal(records("AUDITORIA").length, 2);

  const writesBeforeDashboard = writes;
  const dashboard = () => page.waitForResponse((r) => r.url().startsWith(origin + "/api/crm?op=dashboard"));
  const anonymous = dashboard();
  await page.goto(origin + "/crm.html");
  assert.equal((await anonymous).status(), 401);
  await page.locator("#gate").waitFor();
  assert.equal(await page.locator("#lead-list").textContent(), "");
  await context.addCookies([{
    name: "__Host-pincio-crm", url: origin, secure: true, httpOnly: true, sameSite: "Lax",
    value: seal({ type: "session", email: actor, exp: Date.now() + 60000 }, env.PINCIO_CRM_SESSION_SECRET),
  }]);
  const authenticated = dashboard();
  await page.reload();
  const initial = await authenticated;
  assert.equal(initial.request().method(), "GET");
  assert.equal(initial.status(), 200);
  assert.equal((await initial.json()).data.pagination.leads.total, 1);
  await page.locator("#app").waitFor();
  const card = page.locator("#lead-list article");
  await card.waitFor();
  assert.equal(await card.count(), 1);
  const text = await card.innerText();
  for (const value of [name, protocol, "11900000000", "AIRE", "Origem: site", message]) assert.ok(text.includes(value));
  await page.locator('[data-tab="tasks"]').click();
  const followup = page.locator("#task-list article");
  await followup.waitFor();
  assert.equal(await followup.count(), 1);
  assert.match(await followup.innerText(), /Realizar primeiro contato/);
  assert.ok((await followup.innerText()).includes(name));

  // Search in the signed-in browser. A read has no operation ID, and the
  // protocol belongs in the request body, never in the URL or the write log.
  const searchDashboard = (search) => page.evaluate(async (search) => {
    const response = await fetch("/api/crm?op=dashboard", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ data: { search, pages: { leads: 1 } } }),
    });
    if (!response.ok) throw Error("Consulta do protocolo falhou: " + response.status);
    return (await response.json()).data;
  }, search);
  const found = await searchDashboard(protocol);
  assert.equal(found.pagination.leads.page, 1);
  assert.equal(found.pagination.leads.total, 1);
  assert.equal(found.pagination.tasks.total, 1);
  assert.deepEqual(found.leads.map((row) => row.id), [protocol]);
  assert.deepEqual(found.tasks.map((row) => [row.id, row.lead_id]), [[task.id, protocol]]);
  const absent = await searchDashboard("protocolo-inexistente");
  assert.deepEqual(absent.leads, []);
  assert.deepEqual(absent.tasks, []);
  assert.equal(writes, writesBeforeDashboard, "GET and POST dashboard reads must not write to Sheets");
  assert.deepEqual(errors, []);
  assert.equal(outputs.size, 0);
  console.log("Formulário → CRM local: assinatura, reenvio, deduplicação, acesso ao painel, tarefa e busca pelo protocolo sem escritas verificados.");
} finally {
  globalThis.fetch = originalFetch;
  await browser?.close();
  server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));
}
