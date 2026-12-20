// Build first with node scripts/build-public.mjs. The default run is entirely local.
// --verify=<origin> compares published HTML references and file bytes by GET only.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,readdir} from 'node:fs/promises';
import {chromium} from 'playwright';
import {browserExecutablePath} from '../scripts/browser-path.mjs';
import {once} from 'node:events';

const root='dist-pincio-public';
const pages=(await readdir(root,{recursive:true})).filter(file=>file.endsWith('.html')).sort();
assert(pages.includes('curso-aire.html') && pages.some(file=>file.startsWith('blog/')));
const target=process.argv.find(arg=>arg.startsWith('--verify='))?.slice(9);
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const versions=new Map();
function resources(html) {
  return [...html.matchAll(/<(?:script|link)\b[^>]*?\b(?:src|href)=["']([^"']+)["']/gi)]
    .map(match=>match[1]).filter(url=>!/^https?:|^\/\//.test(url) && /\.(js|css)(?:\?|$)/.test(url));
}
async function download(path,type) {
  const response=await fetch(new URL(path,target),{signal:AbortSignal.timeout(20000)});
  assert.equal(response.status,200,path);
  assert.match(response.headers.get('content-type')||'',type,path);
  return Buffer.from(await response.arrayBuffer());
}
for(const file of pages){
  const html=await readFile(root+'/'+file,'utf8');
  const urls=resources(html);
  for(const asset of ['ambient-motion.css','ambient-motion.js']){
    assert.equal(urls.filter(url=>url.startsWith('/'+asset+'?v=')).length,1,file);
  }
  assert.equal((html.match(/class="(?:motion|cinema)-control"/g)||[]).length,1,file);
  for(const url of urls){
    const [path,version]=url.split('?v=');
    assert(path.startsWith('/') && version,url);
    if(!versions.has(path))versions.set(path,hash(await readFile(root+path)));
    assert.equal(version,versions.get(path).slice(0,12),file+' '+url);
  }
  if(target){
    const path='/'+file.replace(/^index\.html$/,'').replace(/^(curso-aire|assistente-passaporte)\.html$/,'$1');
    const actual=await download(path,/^text\/html/i);
    assert.deepEqual(resources(actual.toString()),urls,path);
  }
}
if(target){
  for(const [path,expected] of versions){
    const data=await download(path+'?v='+expected.slice(0,12),path.endsWith('.css')?/^text\/css/:/javascript/);
    assert.equal(hash(data),expected,path);
    console.log(expected,path);
  }
}
console.log('Versões conferidas em',target??root,'·',pages.length,'páginas ·',versions.size,'arquivos CSS/JS');
if(!target) {
  process.env.SITE_ROOT=root;
  process.env.PORT='0';
  const {server}=await import('../scripts/serve.mjs');
  if(!server.listening)await once(server,'listening');
  const base='http://127.0.0.1:'+server.address().port;
  let browser;
  try {
    browser=await chromium.launch({executablePath:browserExecutablePath()});
    const page=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:844},reducedMotion:'reduce'});
    const errors=[];
    page.setDefaultTimeout(5000);
    page.on('pageerror',error=>errors.push(error.message));
    await page.route('**/*',route=>{
      const url=new URL(route.request().url());
      if(url.pathname.endsWith('.mp4'))errors.push('Vídeo sem toque');
      return url.origin===base&&!url.pathname.startsWith('/api/')?route.continue():route.abort();
    });
    for(const file of pages){
      await page.goto(base+'/'+file);
      await page.evaluate(()=>document.fonts.ready);
      const first=await page.evaluate(()=>{
        if(!matchMedia('(prefers-reduced-motion: reduce)').matches)throw Error('Preferência ausente');
        const el=document.querySelector('h1');
        const motion=document.getAnimations().filter(a=>a.animationName?.startsWith('pincio-') &&
          a.effect.getTiming().iterations===Infinity && a.playState==='running');
        if(!motion.some(a=>a.effect.target===el && a.animationName==='pincio-heading') ||
           !motion.some(a=>a.animationName.startsWith('pincio-ambient')||a.animationName==='pincio-rule')){
          throw Error(location.pathname+' sem movimento na abertura');
        }
        return getComputedStyle(el).transform;
      });
      await page.waitForFunction(t=>getComputedStyle(document.querySelector('h1')).transform!==t,first);
      assert(await page.evaluate(()=>scrollY===0 && document.documentElement.scrollWidth===innerWidth),file);
      await page.tap('.motion-control,.cinema-control');
      assert(await page.evaluate(()=>getComputedStyle(document.querySelector('h1')).animationPlayState==='paused'),file);
      await page.tap('.motion-control,.cinema-control');
      assert(await page.evaluate(()=>getComputedStyle(document.querySelector('h1')).animationPlayState==='running'),file);
    }
    assert.deepEqual(errors,[]);
    console.log('OK · movimento sem rolagem, pausa e retomada com movimento reduzido.');
  } finally {
    await browser?.close();
    server.close();
  }
}
