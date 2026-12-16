import { cp, readdir, readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

// Worker deployments use landing/ directly. Build a separate Vercel copy so
// canonical, Open Graph and JSON-LD metadata always refer to the same host.
const staging = "https://pincio-homologacao.oliveira-assessoria-site.workers.dev";
const publicSite = "https://pincio-assessoria.vercel.app";

export async function buildVercel(output) {
  await cp("landing", output, { recursive: true });
  for (const file of await readdir(output, { recursive: true })) {
    if (!file.endsWith(".html") && file !== "sitemap.xml") continue;
    const path = join(output, file);
    const source = await readFile(path, "utf8");
    const content = source.replaceAll(staging + "/", publicSite + "/");
    if (content !== source) await writeFile(path, content);
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  await buildVercel(resolve("dist-vercel"));
}
