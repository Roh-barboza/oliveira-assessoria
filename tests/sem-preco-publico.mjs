// Preço não aparece no site público da PINCIO (decisão do Rodrigo, 2026-12-19):
// quem passa preço e condições é o atendimento, na conversa.
// Exceção: landing/ir/formulario.html — lá "R$" é campo de formulário, não preço.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const pages = [
  "index.html",
  "servicos.html",
  "servicos/aire.html",
  "servicos/passaporte-italiano.html",
  "assistente-passaporte.html",
  "curso-aire.html",
  "site.js",
  "premium-consular.js",
];

for (const page of pages) {
  const text = await readFile(new URL(`../landing/${page}`, import.meta.url), "utf8");
  assert.doesNotMatch(text, /R\$/, `${page} expõe preço (R$)`);
  assert.doesNotMatch(text, /\b899\b|\b997\b/, `${page} expõe preço antigo (899/997)`);
}

// As páginas que tinham preço agora chamam pro atendimento/formulário.
const aire = await readFile(new URL("../landing/servicos/aire.html", import.meta.url), "utf8");
assert.match(aire, /Preço e condições no atendimento/);
assert.match(aire, /Solicitar consultoria/);
const bot = await readFile(new URL("../landing/assistente-passaporte.html", import.meta.url), "utf8");
assert.match(bot, /Preço e condições no atendimento/);

console.log("OK · nenhum preço exposto nas páginas públicas (R$ só no formulário de IR)");
