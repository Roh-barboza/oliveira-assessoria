import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, readdir } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { buildVercel } from "../scripts/build-vercel.mjs";

test("Vercel uses the PINCIO address without changing Worker files or indexing", async (t) => {
  const output = await mkdtemp(join(tmpdir(), "pincio-vercel-"));
  t.after(() => rm(output, { recursive: true, force: true }));
  await buildVercel(output);
  const original = await readFile("landing/index.html", "utf8");
  assert.ok(original.includes("pincio-homologacao."));
  const files = await readdir(output, { recursive: true });
  for (const file of files.filter(f => f.endsWith(".html") || f === "sitemap.xml")) {
    const source = await readFile(join("landing", file), "utf8");
    const built = await readFile(join(output, file), "utf8");
    assert.ok(!built.includes("pincio-homologacao."), file);
    if (source.includes("pincio-homologacao.")) assert.ok(built.includes("https://pincio-assessoria.vercel.app/"), file);
    if (source.includes("noindex")) assert.ok(built.includes("noindex"), file);
  }
  assert.ok(files.includes("cinema.js"));
  assert.ok(files.includes("cinema.css"));
  assert.ok(files.includes("404.html"));
});
