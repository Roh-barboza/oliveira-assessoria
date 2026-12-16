// Public assets only. Do not publish landing/ directly (it also contains the private application).
import {copyFile, mkdir, rm} from 'node:fs/promises';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
const root = fileURLToPath(new URL('../',import.meta.url));
const output = join(root, "dist-pincio-public");
const publicFiles = [
  "assets/fonts/DM-Sans-OFL.txt",
  "assets/fonts/Playfair-OFL.txt",
  "assets/fonts/dm-sans-latin.woff2",
  "assets/fonts/playfair-display-latin.woff2",
  "assets/logo-mark-pincio.svg",
  "assets/logo-pincio-white.svg",
  "assets/logo-pincio.svg",
  "assets/pincio-fotografia-licenca.json",
  "assets/pincio-mundo-1200.avif",
  "assets/pincio-mundo-1200.webp",
  "assets/pincio-mundo-1536.avif",
  "assets/pincio-mundo-720.avif",
  "assets/pincio-passaporte-160.webp",
  "assets/pincio-passaporte-256.webp",
  "assets/pincio-passaporte-390.webp",
  "assets/pincio-passaporte-italiano.webp",
  "assets/pincio-roma-1600.avif",
  "assets/pincio-roma-1600.webp",
  "assets/pincio-roma-640.avif",
  "assets/pincio-roma-640.webp",
  "assets/pincio-roma-672.avif",
  "assets/pincio-roma-960.avif",
  "assets/pincio-roma-960.webp",
  "aire-movimento.css",
  "assistente-passaporte.css",
  "assistente-passaporte.html",
  "assistente-passaporte.js",
  "catalogo.css",
  "catalogo.js",
  "cinema.css",
  "cinema.js",
  "consular.css",
  "conteudos.html",
  "creditos.html",
  "curso-aire.css",
  "curso-aire.html",
  "curso-aire.js",
  "imposto-de-renda.html",
  "index.html",
  "ir/formulario.css",
  "ir/formulario.html",
  "ir/formulario.js",
  "italia.html",
  "kinetic-type.js",
  "page-motion.css",
  "photo-motion.css",
  "premium-consular.css",
  "premium-consular.js",
  "privacidade.html",
  "robots.txt",
  "scroll-motion.js",
  "service-motion.css",
  "service-page.css",
  "servicos-consulares.html",
  "servicos.html",
  "servicos/aire.html",
  "servicos/estado-civil.html",
  "servicos/fast-it.html",
  "servicos/montagem-pasta-processual.html",
  "servicos/passaporte-italiano.html",
  "site.css",
  "site.js",
  "sitemap.xml",
  "termos.html"
];
await rm(output,{recursive:true,force:true});
for(const file of publicFiles){
  const to=join(output,file);
  await mkdir(dirname(to),{recursive:true});
  await copyFile(join(root,"landing",file),to);
}
console.log(publicFiles.length+" arquivos públicos preparados.");
