import assert from 'node:assert/strict';
import {rewritePreanalysisLinks} from './preanalysis.mjs';
const origin='https://pincioassessoria.com.br', article='/blog/o-que-e-aire-e-por-que-atualizar.html';
let href;
globalThis.HTMLRewriter=class {on(sel,h){this.handler=h;return this} transform(r){this.handler.element({getAttribute:()=>href,setAttribute:(k,v)=>{href=v}});return r}};
function run(path,from,inbound=''){href=from;rewritePreanalysisLinks(new Response(''),origin,path,inbound);return href}
const cases=[
 [article,'/curso-aire#analise','','/analise-gratuita?servico=aire'],
 [article,'/curso-aire#analise','?utm_source=blog','/analise-gratuita?servico=aire&utm_source=blog'],
 [article,'/servicos/aire.html','','/servicos/aire.html'],
 [article,'https://example.com/curso-aire#analise','','https://example.com/curso-aire#analise'],
 ['/blog/mudanca.html','/curso-aire#analise','','/curso-aire#analise'],
 ['/curso-aire','/curso-aire#analise','','/analise-gratuita?servico=aire'],
 [article,'/curso-aire?oferta=x#analise','','/curso-aire?oferta=x#analise']
];for(const [p,f,i,expected] of cases)assert.equal(run(p,f,i),expected);
console.log(cases.length+' verificações do CTA passaram');
