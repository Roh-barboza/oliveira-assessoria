// Public assets only. Do not publish landing/ directly (it also contains the private application).
import {copyFile, mkdir, rm, readFile, writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {Script} from 'node:vm';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
const root = fileURLToPath(new URL('../',import.meta.url));
const output = join(root, "dist-pincio-public");
const publicFiles = [
  "blog.js",
  "blog/o-que-e-aire-e-por-que-atualizar.html",
  "blog.css",
  "blog/cidadania-italiana-tribunal-europeu.html",
  "blog/decreto-flussi-2027-calendario.html",
  "blog/veneza-taxa-acesso-2027.html",
  "blog/filhos-menores-prazo-cidadania.html",
  "blog/natal-bolzano-mercados.html",
  "blog/cidadania-italiana-regra-descendencia.html",
  "blog/carteira-identidade-italiana-papel-cie.html",
  "blog/cozinha-italiana-unesco.html",
  "blog/readquirir-cidadania-italiana-2027.html",
  "blog/ees-etias-dupla-cidadania.html",
  "blog/pordenone-capital-cultura-2027.html",
  "blog/turismo-italia-verao-2026.html",
  "blog/conta-fast-it.html",
  "blog/mudanca.html",
  "blog/estado-civil-aire-casamento-divorcio.html",
  "blog/passaporte.html",
  "assets/blog/aire-passaporte.webp",
  "assets/blog/corte.webp",
  "assets/blog/flussi.webp",
  "assets/blog/veneza.webp",
  "assets/blog/filhos.webp",
  "assets/blog/bolzano.webp",
  "assets/blog/familia.webp",
  "assets/blog/cie.webp",
  "assets/blog/cozinha.webp",
  "assets/blog/volta.webp",
  "assets/blog/aeroporto.webp",
  "assets/blog/pordenone.webp",
  "assets/blog/praia.webp",

  "ofertas.js",
  "ofertas.css",
  "servicos/processos-administrativos.html",
  "assets/atendimento/aire-768.webp",
  "assets/atendimento/aire-1536.webp",
  "assets/atendimento/fast-it-768.webp",
  "assets/atendimento/fast-it-1536.webp",
  "assets/atendimento/pasta-768.webp",
  "assets/atendimento/pasta-1536.webp",
  "assets/atendimento/estado-civil-768.webp",
  "assets/atendimento/estado-civil-1536.webp",
  "assets/atendimento/ir-768.webp",
  "assets/atendimento/ir-1536.webp",
  "assets/atendimento/passaporte-768.webp",
  "assets/atendimento/passaporte-1536.webp",
  "assets/atendimento/processos-768.webp",
  "assets/atendimento/processos-1536.webp",
  "assets/cenas/aire.webp",
  "assets/cenas/curso.webp",
  "assets/cenas/estado-civil.webp",
  "assets/cenas/fast-it.webp",
  "assets/cenas/ir.webp",
  "assets/cenas/passaporte.webp",
  "assets/cenas/pasta.webp",
  "assets/cenas/processos.webp",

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
  "assets/pincio-passaporte-aeroporto-960.webp",
  "assets/pincio-roma-1600.avif",
  "assets/pincio-roma-1600.webp",
  "assets/pincio-roma-640.avif",
  "assets/pincio-roma-640.webp",
  "assets/pincio-roma-672.avif",
  "assets/pincio-roma-960.avif",
  "assets/pincio-roma-960.webp",
  "aire-movimento.css",
  "ambient-motion.css",
  "ambient-motion.js",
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
  "whatsapp-cta.js",
  "assets/curso/modulo1-previa.vtt",
  "assets/curso/modulo1-previa.mp4",
  "assets/curso/modulo1-poster.jpg",
  "assets/curso/modulo1-poster.webp",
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
// The current GTM container starts a Custom HTML Meta tag at gtm.init.
// Block it before gtm.js without disabling Google tags. No consent is
// available in noscript mode, so its tracking iframe must not be embedded.
function consentAware(html) {
  return html.replace("w[l]=w[l]||[];w[l].push({'gtm.start':",
    `w[l]=w[l]||[];
    if(!/(?:^|;\\s*)pincio_meta_consent=1(?:;|$)/.test(d.cookie))w[l].push({'gtm.blocklist':['html','customScripts']});
    w[l].push({'gtm.start':`)
    .replace(/<!-- Google Tag Manager \(noscript\) -->[^]*?<!-- End Google Tag Manager \(noscript\) -->/g,'');
}
// Keep the team's source intact, but change the bytes once for Cloudflare's
// content-addressed upload. Query strings alone cannot invalidate a bad blob.
const siteSource=await readFile(join(root,'landing/site.js'),'utf8');
new Script(siteSource,{filename:'site.js'}); // Parse only. Never execute client code in the build.
if (!siteSource.includes('pincioMetaConversion') || !siteSource.includes('menu-toggle'))
  throw Error('site.js não contém as integrações da PINCIO.');
const siteBundle=siteSource+'\n/* PINCIO · AIRE premium · recuperação do asset 4f974fe */\n';
// Production returned 204 bytes of JSON with HTTP 200 video/mp4. Check the
// approved faststart file itself, then add an empty ISO BMFF free box after
// mdat to force a fresh upload without moving samples or changing codecs.
const previewFile='assets/curso/modulo1-previa.mp4';
const preview=await readFile(join(root,'landing',previewFile));
const approvedPreview='fbab02b8bf05a8dc74a4ce70b8cf7a8b85635e7ef07bbc74c801a3ea17c3c94f';
if (createHash('sha256').update(preview).digest('hex')!==approvedPreview)
  throw Error('Prévia do módulo 1 divergente. Confira o vídeo e o faststart antes de atualizar o hash aprovado.');
const bundles=new Map([
  ['site.js',siteBundle],
  [previewFile,Buffer.concat([preview,Buffer.from('0000000866726565','hex')])],
]);
const versions=new Map();
const fingerprint=bytes=>createHash('sha256').update(bytes).digest('hex').slice(0,12);
for (const file of publicFiles) {
  if (/\.(html|xml|txt|json)$/.test(file)) continue;
  const bytes=bundles.get(file)??await readFile(join(root,'landing',file));
  versions.set('/'+file,fingerprint(bytes));
}
function versionPage(html) {
  return html.replace(/(\/[-a-z0-9/]+\.(?:css|js|svg|avif|webp|jpg|vtt|mp4|woff2))(?:\?v=[a-f0-9]+)?(?=[" ])/gi,
    (original,path)=>versions.has(path) ? path+'?v='+versions.get(path) : original);
}
// Scope the font URLs to the new page so the shared stylesheet and existing preloads stay paired.
const courseBase=versionPage(await readFile(join(root,'landing/site.css'),'utf8'));
versions.set('/site-aire.css',fingerprint(courseBase));
// Combine the home styles in source order. Keep other pages and the motion control independent.
const homeSource = await readFile(join(root,'landing/index.html'),'utf8');
const homeSheets = [];
const homeHTML = homeSource.replace(/<link rel="stylesheet" href="\/?([a-z-]+\.css)"\s*\/?>/g, (_, name) => {
  if (!publicFiles.includes(name)) throw Error('CSS da home ausente: '+name);
  homeSheets.push(name);
  return homeSheets.length === 1 ? '<link rel="stylesheet" href="/home.css">' : '';
});
const homeCSS = (await Promise.all(homeSheets.map(name => readFile(join(root,'landing',name),'utf8')))).join('\n');
versions.set('/home.css',fingerprint(homeCSS));
// Only public pages receive the shared controls. Keep the CRM and its forms separate.
function publicMotion(html,file) {
  const control='<button type="button" class="motion-control" aria-label="Pausar animação"></button>';
  const head='  <link rel="stylesheet" href="/ambient-motion.css">\n  <script defer src="/ambient-motion.js"></script>\n';
  html=html.replace('</head>',head+'</head>');
  if (!html.includes('class="cinema-control"')) {
    const target=file==='ir/formulario.html'?/<div class="header-meta">/:/<button\s+id="menu-toggle"/;
    if (!target.test(html)) throw Error('Falta o controle de movimento em '+file);
    html=html.replace(target,control+'\n        $&');
  }
  // The image needs its own crop, independent of the caption.
  html=html.replace(/(<figure(?: class="pincio-photo")?>\s*)(<img\b[^>]*>)/g,
    '$1<span class="motion-frame">$2</span>');
  return html;
}

// Replace legacy queries and resolve relative paths ("../", "./" and bare files)
// against the page being built. Leave third-party scripts and links untouched.
function versionScriptsAndStyles(html,file) {
  const base=new URL(file,'https://pincioassessoria.com.br/');
  return html.replace(/(<(?:script|link)\b[^>]*?\b(?:src|href)=["'])([^"']+\.(?:js|css))(?:\?[^"']*)?(?=["'])/gi,
    (tag,prefix,path)=>{
      const url=new URL(path,base);
      if(url.origin!==base.origin)return tag;
      const hash=versions.get(url.pathname);
      if(!hash)throw Error('Recurso local ausente em '+file+' '+path);
      return prefix+url.pathname+'?v='+hash;
    });
}

await rm(output,{recursive:true,force:true});
await mkdir(output,{recursive:true});
await writeFile(join(output,'site-aire.css'),courseBase);
await writeFile(join(output,'home.css'),homeCSS);
for(const file of publicFiles){
  const to=join(output,file);
  await mkdir(dirname(to),{recursive:true});
  const source=join(root,"landing",file);
  if(file.endsWith('.html')) {
    const sourcePage=consentAware(file==='index.html'?homeHTML:await readFile(source,'utf8'));
    const html=versionScriptsAndStyles(publicMotion(sourcePage,file),file);
    if (html.includes('GTM-NRCF6MJ9') && (!html.includes('gtm.blocklist') || html.includes('ns.html?id=GTM')))
      throw Error('Verifique o consentimento em '+file);
    if (/R\$|priceCurrency|GTM-TFBPDNPQ/i.test(html))throw Error('Verifique oferta e tags em '+file);
    await writeFile(to,file==='curso-aire.html'?versionPage(html.replace('/site.css','/site-aire.css')):html);
  } else if(bundles.has(file)) await writeFile(to,bundles.get(file));
  else await copyFile(source,to);
}
console.log((publicFiles.length+2)+" arquivos públicos preparados.");
