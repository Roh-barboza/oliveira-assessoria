// All requests are intercepted and fulfilled locally. Never submits to real CRM/Meta/Hotmart.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {chromium} from 'playwright';
import {browserExecutablePath} from '../scripts/browser-path.mjs';
import worker from '../server/public-site.mjs';
const site='https://pincioassessoria.com.br',dist=new URL('../dist-pincio-public/',import.meta.url);
const protocol='11111111-1111-4111-8111-111111111111';
const browser=await chromium.launch({executablePath:browserExecutablePath(),args:['--no-sandbox','--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND']});
const scenarios=[
 ['home-qa','/','?utm_source=qa',201,true,390],['course-qa','/curso-aire','?pincio_qa=1',201,true,390],
 ['home-normal','/','?utm_campaign=pincio_analise_gratuita_aire',201,true,1440],
 ['course-normal','/curso-aire','',201,true,1440],['course-duplicate','/curso-aire','',200,true,768],
 ['course-no-consent','/curso-aire','',201,false,375]
];
try{
 for(const [name,path,query,status,consent,width] of scenarios){
   const qa=name.endsWith('-qa');
   const ctx=await browser.newContext({offline:true,serviceWorkers:'block',viewport:{width,height:900}});
   await ctx.addInitScript(()=>{window.__pixelCalls=[];window.fbq=(...args)=>window.__pixelCalls.push(args);});
   if(consent)await ctx.addCookies([{name:'pincio_meta_consent',value:'1',url:site}]);
   let leads=0,api=[],external=[],events=[],errors=[];
   await ctx.route('**/*',async r=>{
     const u=new URL(r.request().url());
     if(u.origin!==site){external.push(u.hostname);return r.abort();}
     if(u.pathname.startsWith('/api/')){
       api.push(u.pathname);
       if(u.pathname==='/api/leads'){
         leads++;events.push(r.request().headers()['x-pincio-meta-event-id']||null);
         return r.fulfill({status,contentType:'application/json',body:JSON.stringify({ok:true,protocol})});
       }
       return r.fulfill({status:204});
     }
     const env={ASSETS:{async fetch(req){
       const file=new URL(new URL(req.url).pathname.slice(1),dist);
       if(!fs.existsSync(file)||!fs.statSync(file).isFile())return new Response(null,{status:404});
       return new Response(fs.readFileSync(file));
     }}};
     const result=await worker.fetch(new Request(u.href,{method:r.request().method()}),env);
     return r.fulfill({status:result.status,headers:Object.fromEntries(result.headers),body:Buffer.from(await result.arrayBuffer())});
   });
   const page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.message));
   await page.goto(site+path+query,{waitUntil:'load'});
   const form=page.locator(path==='/'?'#consular-form':'#ac-form');
   await form.locator('[name=nome]').fill('Pessoa Simulada');
   await form.locator('[name=whatsapp]').fill('11987654321');
   if(path==='/'){
     await form.locator('[name=servico]').selectOption('AIRE');
     const message=form.locator('[name=mensagem]');if(await message.count())await message.fill('Simulação local');
   }else{
     await page.locator('#country').fill('Brasil');
     await page.locator('#service').selectOption({index:1});
   }
   await form.evaluate(f=>{f.noValidate=true;f.dispatchEvent(new Event('submit',{cancelable:true,bubbles:true}));});
   await page.waitForTimeout(400);
   const result=await page.evaluate(()=>({
     qa:window.__pincioQA,
     ga:(window.dataLayer||[]).filter(e=>e.event==='generate_lead'),
     pixel:window.__pixelCalls.filter(e=>e[2]==='Lead'||e[2]==='Contact'),
     status:document.querySelector('#ac-status,#form-status')?.textContent
   }));
   assert.deepEqual(errors,[],name);
   if(qa){
     assert.equal(result.qa,true);assert.equal(leads,0);assert.equal(api.length,0);
     assert.equal(result.ga.length,0);assert.equal(result.pixel.length,0);
     assert(!external.includes('www.googletagmanager.com'));
     assert.match(result.status,/QA/);
   }else{
     assert.equal(leads,1);assert.equal(result.ga.length,status===201?1:0);
     assert.equal(result.pixel.length,consent&&status===201?1:0);
     if(consent&&status===201){
       assert.equal(result.pixel[0][2],'Lead');
       assert.equal(result.ga[0].event_id,events[0]);
       assert.equal(result.pixel[0][4].eventID,events[0]);
     }
   }
   console.log(name,'OK');
   await ctx.close();
 }
}finally{await browser.close();}
