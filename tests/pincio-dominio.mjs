import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import worker from '../server/public-site.mjs';
const root='https://pincioassessoria.com.br',legacy='https://pincio.oliveira-assessoria-site.workers.dev',www='https://www.pincioassessoria.com.br';
const intake='https://pincio-homologacao.oliveira-assessoria-site.workers.dev';
const events=[],seen=[];
const env={
  ASSETS:{async fetch(req){
    const path=new URL(req.url).pathname;
    const body=await readFile(new URL('../dist-pincio-public'+path,import.meta.url));
    return new Response(req.method==='HEAD'?null:body,{headers:{"etag":"old","content-length":String(body.length)}});
  }},
  INTAKE:{async fetch(req){seen.push(req);return Response.json({ok:true,protocol:'abcd5678-0000-0000-0000-000000000000'},{status:201})}},
  EVENTS:{writeDataPoint:p=>events.push(p.indexes[0])}
};
const visit=(url,opts={})=>worker.fetch(new Request(url,opts),env);
const send=(dest,src,action,site='same-origin')=>visit(dest+action,{method:'POST',headers:{origin:src,'sec-fetch-site':site,'content-type':'application/json'},body:action==='/api/leads'?JSON.stringify({nome:'Teste local',whatsapp:'11000000000',mensagem:'[AIRE] (Curso AIRE e FAST IT) Aviso',area:'Assessoria Brasil e Itália',website:''}):undefined});
for(const base of [root,legacy]){
  const map=await (await visit(base+'/sitemap.xml')).text();
  const links=[...map.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]);
  assert.equal(links.length,16);
  for(const url of links){
    assert.equal(new URL(url).origin,base);
    const response=await visit(url);
    const html=await response.text();
    assert.equal(response.status,200);
    assert(html.includes('href="'+url+'"'),url);
    assert(!html.includes(base===root?legacy:root));
  }
  assert((await (await visit(base+'/robots.txt')).text()).includes('Sitemap: '+base+'/sitemap.xml'));
  for(const [from,to] of [['/aire','/servicos/aire.html'],['/bot-passaporte','/assistente-passaporte'],['/curso-aire.html','/curso-aire']]){
    assert.equal((await visit(base+from+'?utm_source=x')).headers.get('location'),base+to+'?utm_source=x');
  }
  for(const action of ['/api/leads','/api/curso/etapas/aula_inicio']){
    assert.equal((await send(base,base,action)).status,action==='/api/leads'?201:204);
    for(const src of [www,base===legacy?root:legacy,'https://example.net','null'])assert.equal((await send(base,src,action)).status,403);
    assert.equal((await send(base,base,action,'cross-site')).status,403);
    assert.equal((await send(www,www,action)).status,403);
  }
}
assert.equal(seen.length,2);
assert.equal(events.filter(key=>key==='curso_aula_inicio').length,2);
for(const req of seen){assert.equal(req.url,intake+'/api/leads');assert.equal(req.headers.get('origin'),intake)}
for(const host of [www,www.replace('https:','http:'),root.replace('https:','http:')]){
  for(const method of ['GET','HEAD']){
    const path='/curso-aire?utm_source=br&ref=abc';
    const r=await visit(host+path,{method});assert.equal(r.status,301);assert.equal(r.headers.get('location'),root+path);
  }
}
assert.equal((await visit(root+'.example.net/')).status,404);
assert.equal((await visit(root+'/api/crm')).status,404);
assert.equal((await visit(root+'/',{method:'HEAD'})).body,null);
assert.equal((await visit(root+'/')).headers.get('etag'),null);
console.log('OK · 16 páginas por origem, sitemap, robots, HTTPS, www, atalhos, formulário e eventos com CRM simulado');
