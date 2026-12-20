// No HTTP requests and no live CRM. Model the form and quiz against the actual public Worker.
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {runInNewContext} from "node:vm";
import worker from "../server/public-site.mjs";
const origin='https://pincio.oliveira-assessoria-site.workers.dev';
const js=await readFile(new URL('../landing/curso-aire.js',import.meta.url),'utf8');
const html=await readFile(new URL('../landing/curso-aire.html',import.meta.url),'utf8');
const protocol="00000000-1234-4567-b000-000000000000";
const receipt=()=>Response.json({ok:true,protocol},{status:201});
function setup(respond=receipt) {
  const metrics=[],calls=[],network=[],transit=[],map=new Map();
  class Element {
    value='';textContent='';childNodes=[];hidden=false;listeners={};dataset={};
    classList={toggle(){},contains(){return false}};
    addEventListener(type,fn){this.listeners[type]=fn}
    emit(type='click'){return this.listeners[type]?.({preventDefault(){}})}
    setAttribute(key,value){this[key]=value}
    removeAttribute(key){delete this[key]}
    toggleAttribute(key,value){this[key]=value}
    focus(){}
    reportValidity(){return true}
    reset(){get('#ac-name').value=get('#ac-tel').value=''}
    replaceChildren(){}
    querySelector(s){return get(s)}
    querySelectorAll(s){return all[s]??[]}
  }
  function get(s){if(!map.has(s))map.set(s,new Element());return map.get(s)}
  const choices=[0,1,2].map(n=>Object.assign(new Element(),{dataset:{option:String(n)}}));
  const all={button:choices,'#fontes a':['inscricao','associacao','endereco'].map(href=>({href})), '[data-cta]':[get('topo'),get('barra')]};
  const screens=[get('#ac-sheet-tab'),get('#ac-lesson-tab'),get('.ac-start')];
  screens.forEach((button,i)=>button.dataset.screen=i?'aula':'ficha');
  all['[data-screen]']=screens;
  get('#ac-lesson').hidden=true;
  const form=get('#ac-form');
  form.elements={website:new Element()};
  const env={INTAKE:{fetch:async req=>{calls.push(await req.json());return respond()}},EVENTS:{writeDataPoint:p=>metrics.push(p.indexes[0])}};
  const fetch=async (url,init)=>{
    assert.ok(url==='/api/leads'||url.startsWith('/api/curso/etapas/'));
    assert.equal(init.credentials,'omit');
    if(url!=='/api/leads')assert.equal(init.body,undefined);
    network.push(url);
    const run=worker.fetch(new Request(origin+url,{...init,headers:{...init.headers,origin}}),env);
    transit.push(run);return run;
  };
  runInNewContext(js,{document:new Element(),window:{},fetch,AbortController,setTimeout,clearTimeout});
  return {metrics,calls,network,form,choices,get,env,settle:()=>Promise.all(transit),
    fill(){get('#ac-name').value="Exemplo local";get('#ac-tel').value='11000000000';get('#ac-name').emit('input');get('#ac-tel').emit('input')}};
}
const test=setup();
assert.equal(test.get('#ac-sheet').hidden,false);
assert.equal(test.get('#ac-lesson').hidden,true);
assert.match(html,/Simulação · Dados fictícios/);
assert.equal((html.match(/details name="scheda"/g) ?? []).length,5);
test.get('.ac-start').emit();
assert.equal(test.get('#ac-sheet').hidden,true);
assert.equal(test.get('#ac-lesson').hidden,false);
assert.equal(test.network.length,0);
for(const [i,answer] of [1,0,2].entries()){
  test.choices[answer].emit();
  assert.match(test.get('#ac-verdict').textContent,/Acertou/);
  assert.equal(test.get('#ac-source').href,['associacao','inscricao','endereco'][i]);
  test.get('#ac-sheet-tab').emit();
  assert.equal(test.get('#ac-lesson').hidden,true);
  test.get('#ac-lesson-tab').emit();
  assert.equal(test.get('#ac-lesson').hidden,false);
  assert.equal(test.get('#ac-reply').hidden,false);
  if(i!==2)test.get('#ac-next').emit();
}
test.get('#ac-restart').emit();test.choices[2].emit();
assert.doesNotMatch(test.get('#ac-verdict').textContent,/Acertou/);
test.get('topo').emit();test.get('barra').emit();
test.fill();test.get('#ac-tel').value='110';await test.form.emit('submit');
assert.equal(test.calls.length,0);
test.fill();await Promise.all([test.form.emit('submit'),test.form.emit('submit')]);await test.settle();
assert.equal(test.calls.length,1);
assert.match(test.calls[0].mensagem,/^\[AIRE\] \(Assessoria e curso AIRE\)/);
assert.equal(test.form.hidden,true);
assert.ok(test.get('#ac-status').textContent.includes(protocol));
assert.deepEqual(test.metrics,['curso_aula_inicio','curso_aula_fim','curso_aviso_clique','curso_form_inicio','curso_aviso']);
for(const respond of [()=>Response.json({ok:true,protocol},{status:200}),()=>new Response(null,{status:503}),()=>new Response(null,{status:429}),()=>Response.json({ok:true}),()=>{throw Error('offline')}]){
  const t=setup(respond);t.fill();await t.form.emit('submit');await t.settle();
  assert.equal(t.metrics.includes('curso_aviso'),false);
  if(!t.form.hidden){assert.equal(t.get('#ac-name').value,'Exemplo local');assert.equal(t.get('[type=submit]').disabled,false);assert.ok(t.metrics.includes('curso_form_falha'))}
}
const ping=(key,src=origin,body)=>worker.fetch(new Request(origin+'/api/curso/etapas/'+key,{method:'POST',headers:{origin:src},body}),test.env);
assert.equal((await ping('aviso')).status,404);
assert.equal((await ping('aula_fim','https://example.org')).status,403);
assert.equal((await ping('aula_inicio',origin,'extra')).status,400);
for(const [,id] of js.matchAll(/\$\('#([\w-]+)'\)/g))assert.ok(html.includes('id="'+id+'"'),id);
assert.ok(html.includes('https://go.hotmart.com/P109053696E')&&html.includes('https://go.hotmart.com/L109060662L'));
assert.ok(!/R\$/.test(html),'preço não aparece na página do curso');
assert.ok(js.includes("begin_checkout")&&js.includes("InitiateCheckout"));
assert.ok(html.includes('/assets/curso/modulo1-previa.mp4')&&html.includes('modulo1-poster.jpg'),'prévia do Módulo 1 na página');
assert.equal((html.match(/class="ac-card[ "]/g) ?? []).length,6,'grade com 5 módulos + extras');
assert.match(html,/Garantia de 7 dias/);
assert.equal((html.match(/data-checkout=/g) ?? []).length,3,'checkout curso+ebook+retenção');
assert.ok(html.indexOf('id="especialistas"')<html.indexOf('id="previa"'),'assessoria antes do curso');
assert.match(html,/id="ac-exit"/,'popup de retenção presente');
assert.ok(js.includes('mouseleave')&&js.includes('retencao_saida'),'gatilhos de saída no JS');
console.log("OK · 3 casos, 5 etapas, CRM simulado, validação, clique duplo, deduplicação, erros e privacidade.");
