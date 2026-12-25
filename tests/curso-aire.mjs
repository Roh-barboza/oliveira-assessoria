// Local-only browser → public Worker → synthetic intake. Never send a lead or a pixel.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {chromium} from 'playwright';
import {browserExecutablePath} from '../scripts/browser-path.mjs';
import worker from '../server/public-site.mjs';
import {validateLead} from '../server/leads/intake.mjs';
import {conversionFromRequest} from '../server/meta-conversions.mjs';

const origin='https://pincioassessoria.com.br';
const protocol='00000000-1234-4567-b000-000000000000';
const html=await readFile('dist-pincio-public/curso-aire.html','utf8');
const siteScript=await readFile('dist-pincio-public/site.js','utf8');
const siteHash=createHash('sha256').update(siteScript).digest('hex').slice(0,12);
assert.ok(siteScript.startsWith(await readFile('landing/site.js','utf8')));
for (const file of ['index','curso-aire','servicos/passaporte-italiano','blog/o-que-e-aire-e-por-que-atualizar']){
  const page=await readFile('dist-pincio-public/'+file+'.html','utf8');
  assert.ok(page.includes('/site.js?v='+siteHash),file);
}
assert.doesNotMatch(html,/R\$|priceCurrency|"price"|aggregateRating|GTM-TFBPDNPQ/);
assert.match(html,/gtm\.blocklist/);
assert.doesNotMatch(html,/ns\.html\?id=GTM/);
assert.equal((html.match(/details name="scheda"/g) ?? []).length,5);
assert.equal(JSON.parse(html.split('application/ld+json">')[1].split('</script>')[0])['@graph'][0].mainEntity['@type'],'Service');
assert.match(html,/Garantia de 7 dias/);
const videoFile='assets/curso/modulo1-previa.mp4';
const video=await readFile('dist-pincio-public/'+videoFile);
assert.equal(video.toString('ascii',4,8),'ftyp');
assert.equal(video.toString('ascii',video.readUInt32BE(0)+4,video.readUInt32BE(0)+8),'moov');
assert.ok(video.subarray(0,-8).equals(await readFile('landing/'+videoFile)));
assert.equal(video.subarray(-8).toString('hex'),'0000000866726565');
assert.ok(html.includes(videoFile+'?v='+createHash('sha256').update(video).digest('hex').slice(0,12)));
assert.match(html,/modulo1-poster.jpg/);
assert.equal((html.match(/<dialog /g)??[]).length,1);
assert.match(html,/id="ac-exit"/);
assert.match(html,/A assessoria pesou no bolso\? <em>Faça você mesmo\.<\/em>/);
assert.match(html,/Lei italiana nº 213\/2023/);
assert.match(html,/id="aire-em-dia"/);
assert.match(html,/o-que-e-aire-e-por-que-atualizar.html/);
assert.equal((html.match(/data-checkout=/g)??[]).length,3);
assert(html.includes('https://go.hotmart.com/P109053696E')&&html.includes('https://go.hotmart.com/L109060662L'));
assert(html.indexOf('id="especialistas"')<html.indexOf('id="previa"'));
const calls=[],metrics=[],events=[],errors=[];
let status=201;
const env={
  ASSETS:{async fetch(req){
    const bytes=await readFile('dist-pincio-public'+new URL(req.url).pathname);
    return new Response(req.method==='HEAD'?null:bytes);
  }},
  INTAKE:{async fetch(req){
    assert.equal(req.headers.get('cookie'),null);
    const body=await req.json();
    if(req.url.endsWith('/api/emails'))return Response.json({ok:true,protocol},{status});
    calls.push(validateLead(body));
    if(status===500)throw Error('offline');
    return Response.json({ok:true,protocol:status===202?'invalid':protocol},{status});
  }},
  EVENTS:{writeDataPoint:p=>metrics.push(p.indexes[0])}
};
for(const [path,mime] of Object.entries({'/':'text/html','/curso-aire':'text/html','/site.css':'text/css','/site.js':'text/javascript','/curso-aire.css':'text/css',
  '/assets/blog/aire-passaporte.webp':'image/webp','/assets/pincio-passaporte-aeroporto-960.webp':'image/webp',
  '/blog/o-que-e-aire-e-por-que-atualizar.html':'text/html','/servicos/passaporte-italiano.html':'text/html',
  '/assets/curso/modulo1-poster.jpg':'image/jpeg','/curso-aire.js':'text/javascript','/assets/curso/modulo1-previa.mp4':'video/mp4','/assets/curso/modulo1-previa.vtt':'text/vtt'})){
  const res=await worker.fetch(new Request(origin+path,{method:'HEAD'}),env);
  assert.equal(res.headers.get('content-type').split(';')[0],mime);
  assert.equal(res.headers.get('x-content-type-options'),'nosniff');
}
const post=(path,body,from=origin)=>worker.fetch(new Request(origin+path,{method:'POST',headers:{origin:from,'content-type':'application/json'},body}),env);
assert.equal((await post('/api/curso/etapas/aviso')).status,404);
assert.equal((await post('/api/curso/etapas/aula_fim',undefined,'https://example.org')).status,403);
assert.equal((await post('/api/curso/etapas/aula_inicio','extra')).status,400);
const signup={email:'teste@example.invalid',origem:'popup_saida_curso',website:'',consentimento:true};
assert.equal((await post('/api/emails',JSON.stringify({...signup,consentimento:false}))).status,422);
for(status of [201,200,429,503]){
  assert.equal((await post('/api/emails',JSON.stringify(signup))).status,status);
}
assert.equal(metrics.filter(k=>k==='email_capturado_popup_saida_curso').length,1);
status=201;
const browser=await chromium.launch({executablePath:browserExecutablePath(),args:['--no-sandbox']});
try {
  const ctx=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});
  await ctx.route('**/*',async route=>{
    const r=route.request(),url=new URL(r.url());
    if(url.origin!==origin)return route.abort();
    const request=new Request(url,{method:r.method(),headers:await r.allHeaders(),body:r.postDataBuffer()});
    const res=await worker.fetch(request,env);
    if(url.pathname.startsWith('/api/meta/') || (url.pathname==='/api/leads'&&res.status===201)){
      const event=conversionFromRequest(request,url.pathname==='/api/leads');
      if(event)events.push(event);
    }
    await route.fulfill({status:res.status,headers:Object.fromEntries(res.headers),body:Buffer.from(await res.arrayBuffer())});
  });
  const p=await ctx.newPage();
  p.setDefaultTimeout(5000);
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{
    window.tracked=[];
    window.fbq=(...args)=>window.tracked.push(args);
  });
  const visit=()=>p.goto(origin+'/curso-aire?utm_source=teste&utm_campaign=campanha');
  const fill=async()=>{
    await p.fill('#ac-name','Teste fictício');
    await p.fill('#ac-tel','11000000000');
    await p.fill('#country','Brasil');
    await p.selectOption('#service',{index:1});
  };
  const submit=async()=>{
    await p.evaluate(()=>{const form=document.querySelector('#ac-form');form.requestSubmit();form.requestSubmit()});
    await p.waitForFunction(()=>document.querySelector('#ac-form').hidden||!document.querySelector('#ac-form button').disabled);
  };
  await visit();
  const exitIntent=()=>p.evaluate(()=>{
    const now=Date.now();
    Date.now=()=>now+12000;
    document.documentElement.dispatchEvent(new MouseEvent('mouseleave',{clientY:0}));
  });
  const panorama=()=>p.locator('.panorama img').evaluate(img=>getComputedStyle(img).transform);
  for(const reducedMotion of ['no-preference','reduce']){
    await p.emulateMedia({reducedMotion});
    assert.equal(await p.locator('.panorama img').evaluate(img=>getComputedStyle(img).animationName),'pincio-ambient-pan');
    await p.waitForFunction(before=>getComputedStyle(document.querySelector('.panorama img')).transform!==before,await panorama());
  }
  await p.click('.motion-control');
  await p.waitForFunction(()=>getComputedStyle(document.querySelector('.panorama img')).animationPlayState==='paused');
  await p.evaluate(()=>Promise.all(document.querySelector('.panorama img').getAnimations().map(a=>a.ready)));
  const frozen=await panorama();
  await p.waitForTimeout(200);
  assert.equal(await panorama(),frozen);
  await p.click('.motion-control');
  await p.waitForFunction(before=>getComputedStyle(document.querySelector('.panorama img')).transform!==before,frozen);
  await exitIntent();
  assert(await p.isVisible('dialog[open]'));
  assert(!await p.isChecked('#ac-email-consent'));
  await p.fill('#ac-email-input','teste@example.invalid');
  await p.click('.ac-email-btn');
  assert.match(await p.innerText('#ac-email-status'),/autorização/);
  assert.equal(await p.evaluate(()=>dataLayer.filter(e=>e.event==='pincio_email_capture').length),0);
  await p.check('#ac-email-consent');
  await p.click('.ac-email-btn');
  await p.waitForFunction(()=>document.querySelector('.ac-email-btn').textContent.includes('Recebido'));
  const popupEvents=await p.evaluate(()=>dataLayer);
  assert.equal(popupEvents.filter(e=>e.event==='pincio_email_capture').length,1);
  assert(!popupEvents.some(e=>e.event==='generate_lead'));
  assert.doesNotMatch(JSON.stringify(popupEvents),/example.invalid/);
  await p.keyboard.press('Escape');
  await exitIntent();
  assert(!await p.isVisible('dialog'));
  await visit();
  assert.equal(await p.locator('#programa li').count(),5);
  await p.click('.practice summary');
  for(const [i,answer] of [1,0,2].entries()){
    await p.click('[data-option="'+answer+'"]');
    assert.match(await p.innerText('#ac-verdict'),/Acertou/);
    assert.equal(await p.getAttribute('#ac-source','href'),await p.locator('#fontes a').nth(answer).getAttribute('href'));
    if(i!==2)await p.click('#ac-next');
  }
  await p.click('#ac-restart');
  await p.click('[data-option="2"]');
  assert.doesNotMatch(await p.innerText('#ac-verdict'),/Acertou/);
  await p.click('.intro .ac-cta');
  await fill();
  await p.fill('#ac-tel','119');
  await submit();
  assert.equal(calls.length,0);
  await fill();
  await submit();
  assert.equal(calls.length,1);
  assert.equal(calls[0].servico,'AIRE');
  assert.match(calls[0].mensagem,/^\(Assessoria e curso AIRE\).*análise gratuita/);
  assert.match(calls[0].mensagem,/País: Brasil.*Página: \/curso-aire.*utm_source=teste.*utm_campaign=campanha/);
  assert.ok((await p.innerText('#ac-status')).includes(protocol));
  assert.equal(await p.locator('.pincio-wa-btn').count(),0);
  assert.equal(events.length,0);
  assert.deepEqual(await p.evaluate(()=>window.tracked),[]);
  for(const k of ['curso_aula_inicio','curso_aula_fim','curso_aviso_clique','curso_analise_clique','curso_interesse_assessoria','curso_form_inicio','curso_aviso'])assert(metrics.includes(k),k);
  for(status of [200,503,429,202,500]){
    await visit();await fill();await submit();
    assert.equal(await p.evaluate(()=>dataLayer.filter(x=>x.event==='generate_lead').length),0);
    if(status!==200){
      assert.equal(await p.inputValue('#ac-name'),'Teste fictício');
      assert(await p.isEnabled('#ac-form button'));
    }
  }
  assert.equal(metrics.filter(k=>k==='curso_aviso').length,1);
  assert(metrics.includes('curso_form_falha'));
  status=201;
  await ctx.addCookies([{name:'pincio_meta_consent',value:'1',url:origin}]);
  env.PINCIO_WHATSAPP_NUMBER = '+5500000000000';
  await visit();
  await fill();await submit();
  const wa=await p.getAttribute('.pincio-wa-btn','href');
  const message=new URL(wa).searchParams.get('text');
  assert.equal(new URL(wa).pathname,'/5500000000000');
  assert.match(message,/análise gratuita do AIRE/);
  assert.doesNotMatch(decodeURIComponent(wa),/11000000000|Teste fictício|1234-4567-b000|Não sei se estou no AIRE/);
  await p.click('.pincio-wa-btn');
  for(const link of await p.locator('#comprar a').all())await link.click();
  await p.waitForFunction(()=>window.tracked.length===4);
  const browserEvents=await p.evaluate(()=>window.tracked);
  for(const [,id,name,params,{eventID}] of browserEvents){
    assert.equal(id,'1887134662291337');
    assert(events.some(e=>e.event_name===name&&e.event_id===eventID),name);
    assert(!('value' in params));
  }
  assert.deepEqual(browserEvents.map(x=>x[2]),['ViewContent','Lead','InitiateCheckout','InitiateCheckout']);
  const layer=await p.evaluate(()=>dataLayer);
  for(const key of ['pincio_aire_view','generate_lead','pincio_whatsapp_click','pincio_interesse_curso','begin_checkout'])assert(layer.some(e=>e.event===key),key);
  assert.doesNotMatch(JSON.stringify([layer,browserEvents,events]),/11000000000|Teste fictício|1234-4567-b000|example.invalid/);
  assert.deepEqual(errors,[]);
  console.log('OK · ficha, exercícios, funil, consentimento, Lead, IDs, WhatsApp, Hotmart, MIME, falhas e duplicidade.');
} finally { await browser.close(); }
