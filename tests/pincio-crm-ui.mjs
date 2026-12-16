import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import vm from "node:vm";
import {chromium} from "playwright";
import {browserExecutablePath} from "../scripts/browser-path.mjs";
const {server}=await import("../scripts/serve.mjs");
const code=await readFile("apps-script/pincio-crm/Code.gs","utf8");
const ctx=vm.createContext({});vm.runInContext(code,ctx);
const actor="admin@example.invalid",now="2026-11-28T12:00:00.000Z";
const base="http://127.0.0.1:4175";
const s={LEADS:[],TAREFAS:[],ATENDIMENTOS:[],CLIENTES:[],VENDAS:[],PROCESSOS:[],HISTORICO_SERVICOS:[],AUDITORIA:[],OPERACOES:[],PARCELAS:[],RECEBIMENTOS:[],USUARIOS:[{email:actor,perfil:"admin",ativo:"sim"}],CONFIG:[],FLUXOS:[{servico:"AIRE",ordem:1,etapa:"Triagem",prazo_interno_dias:1},{servico:"AIRE",ordem:2,etapa:"Entrega",prazo_interno_dias:3}]};
let browser;
try{
 browser=await chromium.launch({executablePath:browserExecutablePath(),args:["--no-sandbox"]});
 const page=await browser.newPage({viewport:{width:390,height:900}});
 const errors=[],writes=new Map();let failDashboard=false,authorized=true,loseNextWrite=false;
 page.on("pageerror",e=>errors.push(e.message));
 await page.route("**/api/crm?op=*",async route=>{
  const op=new URL(route.request().url()).searchParams.get("op");
  const send=(data,status=200)=>route.fulfill({status,json:data});
  if(op==="logout"){authorized=false;return send({ok:true});}
  if(!authorized)return send({ok:false,error:"Faça login."},401);
  if(op==="dashboard"&&failDashboard)return send({ok:false,error:"Base indisponível."},503);
  try{
   const body=route.request().method()==="POST"?route.request().postDataJSON():{id:"dashboard",data:{}};
   let result;
   if(op!=="dashboard"&&op!=="details"&&writes.has(body.id))result=writes.get(body.id);
   else{result=ctx.apply_(s,op,body.data,actor,body.id,now);if(op!=="dashboard"&&op!=="details")writes.set(body.id,result);}
   if(op!=="dashboard"&&op!=="details"&&loseNextWrite){loseNextWrite=false;return route.abort();}
   return send({ok:true,data:result});
  }catch(e){return send({ok:false,error:e.message},e.status||503);}
 });
 const waitText=async(selector,pattern)=>{await page.waitForFunction(({selector,pattern})=>new RegExp(pattern).test(document.querySelector(selector)?.textContent||""),{selector,pattern});};
 const notice=pattern=>waitText("#notice",pattern);
 const tab=name=>page.locator('[data-tab="'+name+'"]').click();
 const fillLead=async()=>{await page.locator('#new-lead [name="nome"]').fill("Lead Fictício");await page.locator('#new-lead [name="whatsapp"]').fill("11900000000");await page.locator('#service').selectOption("AIRE");};
 await page.goto(base+"/crm.html");
 await page.locator("#app").waitFor({state:"visible"});
 await fillLead();await page.getByRole("button",{name:"Cadastrar lead"}).click();await notice("Registro salvo");
 assert.equal(s.LEADS.length,1);
 await fillLead();await page.getByRole("button",{name:"Cadastrar lead"}).click();await notice("Lead já existente");assert.equal(s.LEADS.length,1);
 await tab("tasks");await waitText("#task-list","Realizar primeiro contato");
 await tab("leads");await page.locator('#lead-list select[name="resultado"]').selectOption("sem_resposta");
 await page.getByRole("button",{name:"Registrar contato"}).click();await notice("Registro salvo");assert.equal(s.ATENDIMENTOS.length,1);
 await page.locator('#lead-list input[name="valor"]').fill("150");
 await page.getByRole("button",{name:"Registrar venda"}).click();await notice("Registro salvo");assert.equal(s.VENDAS.length,1);
 await tab("clients");await waitText("#client-list","Lead Fictício");
 await tab("finance");await page.locator("#payment-plans summary").click();
 await page.locator('#payment-plans input[name="vencimento"]').fill("2026-11-28");
 await page.locator('#payment-plans input[name="valor"]').fill("150");
 assert.equal(await page.getByRole("button",{name:"Remover última parcela"}).isDisabled(),true);
 await page.getByRole("button",{name:"Salvar plano"}).click();await notice("Registro salvo");assert.equal(s.PARCELAS.length,1);
 const receipt=page.locator("#installments form");
 await receipt.locator('[name="data"]').fill("2026-11-28");await receipt.locator('[name="valor"]').fill("50");
 loseNextWrite=true;
 await page.getByRole("button",{name:"Registrar recebimento"}).click();await notice("Envio não confirmado");assert.equal(s.RECEBIMENTOS.length,1);
 await page.getByRole("button",{name:"Registrar recebimento"}).click();await notice("Registro salvo");assert.equal(s.RECEBIMENTOS.length,1);
 await waitText("#installments","100,00");
 await tab("processes");
 await page.locator('#process-list form').first().locator("textarea").fill("Documento fictício pendente");
 await page.getByRole("button",{name:"Registrar pendência"}).click();await notice("Registro salvo");assert.equal(s.PROCESSOS[0].etapa,"Triagem");
 // Force a failure only on the refresh following a successful write.
 failDashboard=true;
 await page.getByRole("button",{name:"Concluir etapa"}).click();await notice("Registro salvo, mas o painel");assert.equal(s.PROCESSOS[0].etapa,"Entrega");
 await page.getByRole("button",{name:"Concluir etapa"}).click();await notice("Atualize o painel antes");assert.equal(s.PROCESSOS[0].etapa,"Entrega");
 failDashboard=false;
 await page.getByRole("button",{name:"Atualizar painel"}).click();await notice("Painel atualizado");
 await page.getByRole("button",{name:"Concluir etapa"}).click();await notice("Registro salvo");assert.equal(s.PROCESSOS[0].status,"concluido");
 await page.reload();await page.locator("#app").waitFor({state:"visible"});await tab("clients");await waitText("#client-list","Lead Fictício");
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await page.setViewportSize({width:1366,height:900});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 assert.equal(await page.locator("#search-coverage").isVisible(),false);
 // Older leads must remain reachable without loading the entire funnel.
 for(let i=1;i<=207;i++){
  s.LEADS.push({...s.LEADS[0],id:"site-"+i,nome:"Ficha "+i,origem:"site",status:"contratado"});
 }
 const firstLead=s.LEADS[0].id;
 for(let i=1;i<=52;i++)s.ATENDIMENTOS.push({id:"nota-"+i,lead_id:firstLead,data:now,canal:"Telefone",resultado:"Anotação "+i});
 await page.reload();await page.locator("#app").waitFor({state:"visible"});
 const pager=page.locator("#lead-list-pages");
 const pick=pager.locator("select");
 await waitText("#lead-list-pages","1–25 de 208");
 assert.ok(await pager.getByText("Anterior").isDisabled());
 await pager.getByText("Próxima").click();
 await waitText("#lead-list-pages","26–50 de 208");
 await pick.selectOption("9");
 await waitText("#lead-list-pages","201–208 de 208");
 assert.ok(await pager.getByText("Próxima").isDisabled());
 await waitText("#lead-list","Lead Fictício");
 const history=page.locator("#lead-list details").filter({hasText:"Histórico de contatos"});
 await history.locator("summary").click();
 await history.getByText("Carregar mais").click();
 await waitText("#lead-list .detail-count","50 de 53");
 await history.getByText("Carregar mais").click();
 await history.locator(".detail-controls").waitFor({state:"detached"});
 assert.equal(await history.locator("p").count(),53);
 await tab("clients");await tab("leads");
 assert.equal(await pick.inputValue(),"9");
 await page.locator("#filter-origin").selectOption("site");
 await waitText("#lead-list-pages","1–25 de 207");
 await pick.selectOption("8");await waitText("#lead-list-pages","176–200 de 207");
 await page.locator("#search").fill("Ficha 1");
 await waitText("#lead-list-pages","1–25 de 111");
 await page.locator("#search").fill("lead ficticio");
 await page.waitForFunction(()=>document.querySelectorAll("#lead-list article").length===0);
 await page.locator("#filter-origin").selectOption("manual");
 await waitText("#lead-list","Lead Fictício");
 assert.equal(await page.locator("#lead-list article").count(),1);
 assert.equal(await page.locator("#lead-list .lane:visible").count(),1);
 assert.equal(await page.locator("#lead-list .protocol").textContent(),"Protocolo "+firstLead);
 assert.ok(await pager.isHidden());
 await page.locator("#filter-origin").selectOption("");
 await page.locator("#search").fill("");
 await waitText("#lead-list-pages","1–25 de 208");
 await page.setViewportSize({width:320,height:730});
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 failDashboard=true;
 await pager.getByText("Próxima").click();
 await page.locator("#stale-panel").waitFor({state:"visible"});
 assert.equal(await pick.inputValue(),"1");
 failDashboard=false;
 await page.getByRole("button",{name:"Atualizar painel"}).click();
 await page.locator("#stale-panel").waitFor({state:"hidden"});
 s.LEADS.splice(1);
 const dashboard=ctx.apply_(s,"dashboard",{},actor,"dashboard",now);
 delete dashboard.pagination; // Legacy Apps Script with a truncated dashboard.
 dashboard.metrics.leads=201;
 await page.route("**/api/crm?op=dashboard",route=>route.fulfill({json:{ok:true,data:dashboard}}),{times:1});
 await page.reload();
 await waitText("#search-coverage","de 201");
 assert.equal(await page.locator("#search-coverage").isVisible(),true);
 authorized=false;await page.getByRole("button",{name:"Atualizar painel"}).click();await page.locator("#gate").waitFor({state:"visible"});
 assert.equal(await page.locator("#client-list").textContent(),"");
 assert.equal(await page.locator("#search-coverage").textContent(),"");
 assert.deepEqual(errors,[]);
 console.log("CRM UI: cadastro, duplicidade, tarefas, contato, venda, cliente, parcelas, recebimento idempotente, pendência, avanço, recarga, sessão e layout verificados em base simulada.");
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
