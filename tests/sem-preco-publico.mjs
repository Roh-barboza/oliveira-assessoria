// Preço não aparece no site público da PINCIO (decisão do Rodrigo, 2026-12-19):
// quem passa preço e condições é o atendimento, na conversa.
// O formulário de IR mantém a indicação de moeda por extenso.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const pages = [
  "index.html",
  "servicos.html",
  "servicos/aire.html",
  "servicos/passaporte-italiano.html",
  "assistente-passaporte.html",
  "curso-aire.html",
  "blog/o-que-e-aire-e-por-que-atualizar.html",
  "conteudos.html",
  "ir/formulario.html",
  "curso-aire.js",
  "site.js",
  "premium-consular.js",
];

for (const page of pages) {
  const text = await readFile(new URL(`../landing/${page}`, import.meta.url), "utf8");
  assert.doesNotMatch(text, /lembrete (?:é )?gratuito/i, page);
  assert.doesNotMatch(text, /R\$/, `${page} expõe preço (R$)`);
  assert.doesNotMatch(text, /\b899\b|\b997\b/, `${page} expõe preço antigo (899/997)`);
}

// As páginas que tinham preço agora chamam pro atendimento/formulário.
const aire = await readFile(new URL("../landing/servicos/aire.html", import.meta.url), "utf8");
assert.match(aire, /Preço e condições no atendimento/);
assert.match(aire, /Solicitar consultoria/);
const bot = await readFile(new URL("../landing/assistente-passaporte.html", import.meta.url), "utf8");
assert.match(bot, /Preço e condições no atendimento/);

console.log("OK · nenhum preço exposto nas páginas públicas");
