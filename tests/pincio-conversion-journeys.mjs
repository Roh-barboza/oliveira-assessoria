// PINCIO. Run after node scripts/build-public.mjs. No network, credentials or browser required.
// Uses built application scripts in Node with a minimal DOM and the real public Worker handler.
// CRM, Pixel and Conversions API responses are simulated. This checks the hand-off contract,
// not the receipt of live external conversions.
import worker from '../server/public-site.mjs'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
const origin='https://pincioassessoria.com.br'
const protocol='7cc45d33-c387-45ce-ab1a-e88b817a14dd'
const src=f=>readFileSync(new URL('../dist-pincio-public/'+f,import.meta.url),'utf8')
const formData={nome:'QA fictício',whatsapp:'11999991111',area:'Assessoria Brasil e Itália',website:'',servico:'AIRE',mensagem:'Teste isolado'}

// Only the DOM APIs used in these journeys are provided.
class Element {
 constructor(){this.dataset={};this.elements={website:{value:''}};this.handlers={};this.childNodes=[];this.classList={add(){}};this.value='';}
 querySelectorAll(){return []}
 querySelector(){return new Element()}
 addEventListener(k,cb){(this.handlers[k]??=[]).push(cb)}
 dispatchEvent(){}
 emit(k){return Promise.all((this.handlers[k]||[]).map(f=>f({preventDefault(){}})))}
 focus(){} reportValidity(){return true} toggleAttribute(){} reset(){} replaceChildren(){}
}

async function test(route,consent,outcome){
 const sent=[], metrics=[], pending=[], fb=[], api=[],requests=[];
 const env={PINCIO_META_CAPI_TOKEN:'qa_offline_only',PINCIO_META_TEST_EVENT_CODE:'LOCAL_ONLY',
  EVENTS:{writeDataPoint(d){metrics.push(d.indexes[0])}},
  INTAKE:{async fetch(r){api.push('crm');return Response.json({ok:true,protocol:outcome==='invalid'?'bad':protocol},{status:outcome==='invalid'?201:+outcome})}}
 };
 globalThis.fetch=async (source,opts)=>{
  assert.equal(source,'https://graph.facebook.com/v25.0/1887134662291337/events');
  const payload=JSON.parse(opts.body)
  assert.equal(payload.test_event_code,'LOCAL_ONLY');
  assert(!opts.body.includes('11999991111')&&!opts.body.includes('QA fictício'));
  for(const event of payload.data){
    assert(!event.event_source_url.includes('?'));
    if(event.event_name==='Lead'||event.event_name==='Contact') assert(/^[a-f0-9]{64}$/.test(event.user_data.ph[0]));
    sent.push({id:event.event_id,event:event.event_name,product:event.custom_data?.content_ids[0]});
  }
  return Response.json({events_received:1})
 };
 // The conversion cookie is toggled through the site's own privacy control.
 const fields=new Map(),checkout=new Element(),analysis=new Element()
 const node=id=>{if(!fields.has(id))fields.set(id,new Element());return fields.get(id)}
 const doc=new Element()
 doc.documentElement=node('html')
 doc.querySelectorAll=q=>q==='[data-checkout]'?[checkout]:q==='a[href="#analise"]'?[analysis]:[]
 doc.querySelector=q=>q.startsWith('#consular-form [')?null:node(q)
 doc.getElementById=id=>['menu-toggle','main-nav'].includes(id)?null:node('#'+id)
 doc.createElement=()=>new Element()
 doc.getElementsByTagName=()=>[{parentNode:{insertBefore(){}}}]
 const cookieJar=new Map();
 Object.defineProperty(doc,'cookie',{get(){return [...cookieJar].map(([k,v])=>k+'='+v).join('; ')},set(v){const [pair]=v.split(';');const i=pair.indexOf('=');const k=pair.slice(0,i);if(v.includes('Max-Age=0'))cookieJar.delete(k);else cookieJar.set(k,pair.slice(i+1));}})
 const location=new URL('/privacidade.html',origin)
 // Browser fetch invokes the Worker in memory, and global fetch intercepts the Meta request.
 let frame, pagehide
 const state={crypto,document:doc,URLSearchParams,location,setTimeout,clearTimeout,console,AbortController,Event,
   FormData:class extends Map{constructor(){super(Object.entries(formData))}},matchMedia:()=>({matches:false}),
   requestAnimationFrame(fn){frame=fn},
   addEventListener(name,fn){if(name==='pagehide')pagehide=fn},
   removeEventListener(name,fn){if(name==='pagehide'&&pagehide===fn)pagehide=null},
   fbq:(...args)=>fb.push(args), fetch:(path,opts)=>{
     const req=new Request(origin+path,{...opts,headers:{...opts.headers,Origin:origin,...(opts.credentials==='same-origin'?{Cookie:doc.cookie}:{})}})
     const p=worker.fetch(req,env,{waitUntil:t=>pending.push(t)})
     requests.push(p)
     return p
   }
 }
 state.window=state
 if(consent!=='off'){
    vm.runInNewContext(src('site.js'),{...state,window:state})
    const chk=node('#meta-conversion-consent')
    chk.checked=true;await chk.emit('change')
    if(consent==='revoked'){chk.checked=false;await chk.emit('change')}
 }
 assert.equal(cookieJar.get('pincio_meta_consent')==='1',consent==='yes')
 location.pathname=route==='aire'?'/curso-aire':'/'
 location.search=route==='ads'?'?utm_source=ig&utm_campaign=pincio_analise_gratuita_aire':'?utm_source=organico'
 const html=src(route==='aire'?'curso-aire.html':'index.html')
 const head=html.match(/<script>([\s\S]+?)<\/script>/)[1]
 assert(head.includes('GTM-NRCF6MJ9'))
 vm.runInNewContext(head,state)
 assert.equal(state.dataLayer.some(e=>e['gtm.blocklist']?.includes('html')),consent!=='yes')
 vm.runInNewContext(src('site.js'),state)
 const form=node(route==='aire'?'#ac-form':'#consular-form')
 if(route==='offer')form.dataset.offer='consultoria-aire'
 node('#ac-name').value=formData.nome;node('#ac-tel').value=formData.whatsapp;node('#country').value='Brasil';node('#service').value='Primeira inscrição'
 vm.runInNewContext(src(route==='aire'?'curso-aire.js':'premium-consular.js'),state)
 await doc.emit('DOMContentLoaded')
 if(route==='aire'){
   await analysis.emit('click')
   assert(!metrics.includes('curso_analise_clique'))
   if(consent==='off')pagehide()
   frame()
   await new Promise(resolve=>setTimeout(resolve,0))
   assert.equal(pagehide,null)
   for (const stage of ['aviso_clique','analise_clique','interesse_assessoria']) {
     assert.equal(metrics.filter(key=>key==='curso_'+stage).length,1)
   }
   assert.equal(state.dataLayer.filter(item=>item.event==='pincio_analise_clique').length,1)
 }
 // A click is not a purchase. A replayed or invalid receipt is not a second lead.
 const expected=consent==='yes'?['ViewContent']:[]
 if(['curso-aire','ebook-aire'].includes(outcome)){
     checkout.dataset.checkout=outcome
     await checkout.emit('click')
     if(consent==='yes')expected.push('InitiateCheckout')
     assert.equal(state.dataLayer.filter(e=>e.event==='begin_checkout').length,1)
     assert.equal(state.dataLayer.find(e=>e.event==='begin_checkout').ecommerce.items[0].item_id,outcome)
 }else{
     await Promise.all([form.emit('submit'),form.emit('submit')])
     assert.equal(api.length,1)
     assert.equal(state.dataLayer.filter(e=>e.event==='generate_lead').length,+('201'===outcome))
     if(consent==='yes'&&outcome==='201')expected.push(route==='home'?'Contact':'Lead')
 }
 await Promise.all(requests);await Promise.all(pending)
 assert(!metrics.includes('meta_capi_falha'))
 assert(!state.dataLayer.some(e=>e.event==='purchase'))
 assert(!/11999991111|QA fictício|7cc45d33/.test(JSON.stringify([state.dataLayer,fb])))
 assert(fb.every(a=>a[0]==='trackSingle'&&a[1]==='1887134662291337'))
 assert.deepEqual(fb.map(a=>a[2]).sort(),expected.sort())
 assert.deepEqual(fb.map(a=>[a[2],a[4].eventID]).sort(),sent.map(a=>[a.event,a.id]).sort())
 if(expected.includes('InitiateCheckout'))assert(sent.some(e=>e.product===outcome))
 console.log('ok',route,consent,outcome,'meta:',expected.join(',')||'none')
}

const originalFetch = globalThis.fetch;
let passed = 0;
try {
  for (const route of ['home', 'offer', 'ads', 'aire']) {
    for (const consent of ['yes', 'off', 'revoked']) {
      const cases = ['201', '200', '422', '503', 'invalid'];
      if (route === 'aire') cases.push('curso-aire', 'ebook-aire');
      for (const result of cases) {
        await test(route, consent, result);
        passed++;
      }
    }
  }
  assert.equal(passed, 66);
  console.log('PINCIO ·', passed, 'cenários de conversão passaram com serviços externos simulados.');
} finally {
  globalThis.fetch = originalFetch;
}
