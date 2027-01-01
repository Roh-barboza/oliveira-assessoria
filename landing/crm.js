"use strict";
const $=id=>document.getElementById(id);
const state={pages:{},filterTimer:null,resetAll:false,data:null,busy:false,pending:null,stale:false};
const money=c=>new Intl.NumberFormat("pt-BR",{style:"currency",currency:"BRL"}).format(Number(c||0)/100);
const percent=new Intl.NumberFormat("pt-BR",{style:"percent",maximumFractionDigits:1});
const date=x=>x?new Date(x).toLocaleString("pt-BR",{timeZone:"America/Sao_Paulo"}):"—";
const labels={novo:"Novo",em_atendimento:"Em atendimento",aguardando_retorno:"Aguardando retorno",proposta:"Proposta enviada",contratado:"Contratado",perdido:"Encerrado",ativo:"Ativo",concluido:"Concluído"};
function el(tag,text,cls){const e=document.createElement(tag);if(text!==undefined)e.textContent=String(text);if(cls)e.className=cls;return e;}
function field(label,name,type,values){const wrap=el("label",label);const input=el(type==="select"?"select":type==="textarea"?"textarea":"input");input.name=name;if(type==="select")for(const [v,t] of values){const o=el("option",t);o.value=v;input.append(o);}else if(type!=="textarea")input.type=type;wrap.append(input);return wrap;}
function submitForm(fields,label,handler){const form=el("form");fields.forEach(f=>form.append(f));const b=el("button",label);form.append(b);form.addEventListener("submit",e=>{e.preventDefault();handler(Object.fromEntries(new FormData(form)));});return form;}
function showGate(message){
 clearTimeout(state.filterTimer);state.filterTimer=null;state.resetAll=false;state.pages={};
 for(const [id] of Object.values(lists)){$(id+'-pages').replaceChildren();$(id+'-pages').hidden=true;}
 $('filter-origin').value='';
 state.data=null;state.pending=null;state.stale=false;
 for(const id of ["search-coverage","metrics","lead-list","task-list","client-list","sale-list","process-list","finance-metrics","payment-plans","installments","followup-settings","service","filter-service"])$(id).replaceChildren();
 $("new-lead").reset();$("search").value="";$("notice").textContent="";
 $("app").hidden=true;$("gate").hidden=false;$("logout").hidden=true;
 $("gate-text").textContent=message;
}
function setStale(value){
 state.stale=value;
 $("stale-panel").hidden=!value;
}
async function request(op,data){
 const opts={cache:"no-store",credentials:"same-origin"};
 const reading=op==="dashboard"||op==="details";
 if(reading&&data){
  Object.assign(opts,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({data})});
 }else if(data){
  const sig=JSON.stringify([op,data]);
  if(!state.pending||state.pending.sig!==sig)state.pending={sig,id:crypto.randomUUID()};
  Object.assign(opts,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:state.pending.id,data})});
 }
 const r=await fetch("/api/crm?op="+encodeURIComponent(op),opts);
 let j;try{j=await r.json();}catch{throw Error("Resposta indisponível.");}
 if(!r.ok||!j.ok){
  if(r.status===401||(reading&&r.status===403))showGate("A sessão expirou ou o acesso foi revogado. Entre novamente.");
  if(!reading&&data&&[400,403,404,409,413,415,422,429].includes(r.status))state.pending=null;
  throw Object.assign(Error(j.error||"Falha na operação."),{status:r.status});
 }
 if(!reading&&data)state.pending=null;
 return j.data;
}
async function refresh(pages=state.pages){
 const paged=state.data?.pagination;
 const query=paged?{...filters(),pages}:undefined;
 const data=await request("dashboard",query);
 if(paged&&!data.pagination)throw Error("A versão da base mudou. Reabra o painel.");
 state.data=data;
 state.pages=Object.fromEntries(Object.entries(data.pagination||{}).map(([key,meta])=>[key,meta.page]));
 $("gate").hidden=true;$("app").hidden=false;$("logout").hidden=false;
 render();setStale(false);
}
function lockButtons(){
 const previous=new Map([...document.querySelectorAll("#app button,.pager select")].map(b=>[b,b.disabled]));
 previous.forEach((_,b)=>b.disabled=true);
 return ()=>previous.forEach((disabled,b)=>b.disabled=disabled);
}
async function reloadDashboard(pages=state.pages){
 if(state.busy)return;
 state.busy=true;const unlock=lockButtons();
 $("notice").textContent="Atualizando painel…";
 try{await refresh(pages);$("notice").textContent=state.pending?"Painel atualizado. Há uma operação não confirmada; repita o mesmo envio para verificar sem duplicar.":"Painel atualizado.";return true;}
 catch(e){if(state.data)setStale(true);$("notice").textContent=e.message;}
 finally{state.busy=false;unlock();}
}
async function mutate(op,data){
 if(state.busy)return;
 if(state.stale){$("notice").textContent="Atualize o painel antes de realizar outro lançamento.";return;}
 const sig=JSON.stringify([op,data]);
 if(state.pending&&state.pending.sig!==sig){$("notice").textContent="Há uma operação não confirmada. Repita o mesmo envio para verificar sem duplicar.";return;}
 state.busy=true;const unlock=lockButtons();
 $("notice").textContent="Salvando…";
 let saved=false;
 try{
  const result=await request(op,data);saved=true;
  if(op==="createLead")$("new-lead").reset();
  try{await refresh(op==="createLead"?{...state.pages,leads:1}:state.pages);}catch(e){
   if(state.data){setStale(true);$("notice").textContent="Registro salvo, mas o painel não foi atualizado. Use Atualizar painel antes de lançar novamente.";}
   return;
  }
  $("notice").textContent=result.duplicate?"Lead já existente; nenhum registro duplicado.":"Registro salvo. Tarefas atualizadas.";
 }catch(e){
  if(!saved&&state.pending)$("notice").textContent="Envio não confirmado. Repita o mesmo envio sem alterar os dados; o identificador será reutilizado.";
  else $("notice").textContent=e.message;
 }finally{state.busy=false;unlock();}
}
$("refresh-dashboard").addEventListener("click",()=>reloadDashboard());
const lists={
 leads:["lead-list","Leads"],tasks:["task-list","Tarefas"],clients:["client-list","Clientes"],
 sales:["sale-list","Vendas"],processes:["process-list","Serviços"],
 plans:["payment-plans","Planos de pagamento"],installments:["installments","Parcelas"]
};
function filters(){
 return {search:$("search").value.trim(),origin:$("filter-origin").value,service:$("filter-service").value};
}
function renderPages(){
 for(const [key,[id,title]] of Object.entries(lists)){
  const bar=$(id+"-pages"),meta=state.data.pagination?.[key];
  bar.replaceChildren();
  bar.hidden=!meta||meta.pages<2;
  if(bar.hidden)continue;
  const {page,pages,size,total}=meta;
  const start=(page-1)*size+1;
  const info=el("span",start+"–"+Math.min(page*size,total)+" de "+total);
  info.setAttribute("role","status");
  const select=el("select");
  select.setAttribute("aria-label","Página de "+title.toLowerCase());
  for(let i=1;i<=pages;i++)select.add(new Option(i+" de "+pages,String(i)));
  select.value=String(page);
  select.addEventListener("change",()=>changePage(key,Number(select.value)));
  const button=(text,number)=>{
   const b=el("button",text);
   b.type="button";b.disabled=number<1||number>pages;
   b.setAttribute("aria-controls",id);
   b.addEventListener("click",()=>changePage(key,number));
   return b;
  };
  bar.append(info,button("Anterior",page-1),select,button("Próxima",page+1));
 }
}
async function changePage(key,page){
 const [id,title]=lists[key];
 if(state.busy||state.stale||state.pending||state.filterTimer){
  $(id+"-pages").querySelector("select").value=String(state.pages[key]);
  if(state.pending||state.stale)$("notice").textContent="Confirme o envio pendente ou atualize o painel antes de trocar de página.";
  return;
 }
 const ok=await reloadDashboard({...state.pages,[key]:page});
 if(!ok)return;
 const bar=$(id+"-pages");
 const meta=state.data.pagination?.[key];
 if(!meta)return;
 $("notice").textContent=title+" · Página "+meta.page+" de "+meta.pages;
 bar.querySelector("select")?.focus({preventScroll:true});
 bar.scrollIntoView({block:"start"});
}
function queueFilters(resetAll){
 if(!state.data)return;
 if(!state.data.pagination){renderRecords();return;}
 clearTimeout(state.filterTimer);
 state.resetAll=state.resetAll||resetAll;
 const run=()=>{
  if(state.busy){state.filterTimer=setTimeout(run,150);return;}
  state.filterTimer=null;
  const pages=state.resetAll?{}:{...state.pages,leads:1};
  state.resetAll=false;
  if(state.pending||state.stale){
   $("notice").textContent="Confirme o envio pendente ou atualize o painel para aplicar os filtros.";
   return;
  }
  reloadDashboard(pages);
 };
 state.filterTimer=setTimeout(run,resetAll?400:0);
}
function addDetails(container,kind,parent,rows,format){
 const total=state.data.detailTotals?.[kind]?.[parent]??rows.length;
 for(const row of rows)container.append(format(row));
 if(total<=rows.length)return;
 const more=el("button","Carregar mais");
 more.type="button";
 const status=el("span","", "detail-count");
 status.setAttribute("role","status");
 let page=1;
 const count=()=>{status.textContent=rows.length+" de "+total;};
 count();
 const controls=el(kind==="clientProcesses"?"li":"div",undefined,"detail-controls");
 controls.append(status,more);container.append(controls);
 more.addEventListener("click",async()=>{
  if(state.busy||more.disabled)return;
  more.disabled=true;
  try{
   const result=await request("details",{kind,parent,page:page+1});
   if(!container.isConnected)return;
   if(result.meta.page!==page+1)throw Error("Atualize o painel para ver o histórico.");
   const seen=new Set(rows.map(row=>row.id));
   for(const row of result.rows){
    if(row.id&&seen.has(row.id))continue;
    rows.push(row);container.insertBefore(format(row),controls);
   }
   page++;count();
   if(page>=result.meta.pages)controls.remove();
  }catch(error){status.textContent=error.message;}
  finally{more.disabled=false;}
 });
}
function timeline(item,kind,id,title,format){
 const field=kind==="contacts"?"lead_id":"processo_id";
 const rows=(state.data[kind]||[]).filter(row=>row[field]===id);
 if(!rows.length)return;
 const details=el("details"),total=state.data.detailTotals?.[kind]?.[id]??rows.length;
 details.append(el("summary",title+" ("+total+")"));
 addDetails(details,kind,id,rows,row=>el("p",date(row.data)+" · "+format(row)+(row.observacao?" | "+row.observacao:"")));
 item.append(details);
}
function searchMatches(...values){
 const normalize=value=>String(value??"").toLocaleLowerCase("pt-BR").normalize("NFD").replace(/\p{Diacritic}/gu,"");
 const query=normalize($("search").value.trim());
 return !query||values.some(value=>normalize(value).includes(query));
}
function renderLeads(){const node=$("lead-list");node.replaceChildren();
 const columns=new Map(Object.entries(labels).slice(0,6).map(([status,label])=>{
  const lane=el("div",undefined,"lane");
  lane.append(el("h3",label));
  node.append(lane);
  return [status,lane];
 }));
 const origin=$("filter-origin").value;
 const service=$("filter-service").value;
 const visible=state.data.pagination?state.data.leads:state.data.leads.filter(l=>(!origin||l.origem===origin)&&(!service||l.servico===service)&&searchMatches(l.nome,l.whatsapp,l.email,l.servico,l.id,l.responsavel,l.origem));
 for(const l of visible){const item=el("article",undefined,"record");item.append(el("h4",l.nome),el("p","Protocolo "+l.id,"protocol"),el("p",(l.canal_contato==="email"?l.email:l.whatsapp)+" | "+l.servico),el("p","Origem: "+l.origem+" · "+(l.responsavel||"Não atribuído")),el("p","Próximo retorno: "+date(l.proximo_followup)),el("p",l.mensagem||""));if(!["contratado","perdido"].includes(l.status)){
 const staff=state.data.settings?.staff;
 if(staff?.length){
  const owner=field("Responsável","responsavel","select",[["","Selecionar"],...staff.map(email=>[email,email])]);
  const select=owner.querySelector("select");
  select.value=staff.includes(l.responsavel)?l.responsavel:"";
  select.required=true;
  item.append(submitForm([owner],"Atribuir lead",values=>mutate("assignLead",{...values,lead_id:l.id})));
 }
 const contact=submitForm([field("Canal","canal","select",["WhatsApp","E-mail","Telefone","Reunião","Outro"].map(x=>[x,x])),field("Resultado","resultado","select",[["respondeu","Respondeu"],["sem_resposta","Sem resposta"],["proposta","Proposta enviada"],["perdido","Encerrar"]]),field("Observação / motivo","observacao","textarea")],"Registrar contato",p=>mutate("contact",{...p,lead_id:l.id}));
 const sale=submitForm([field("Serviço contratado","servico","select",state.data.services.filter(s=>s!=="Não sei qual serviço preciso").map(x=>[x,x])),field("Valor contratado em reais","valor","number")],"Registrar venda",p=>{const amount=Number(p.valor);if(!Number.isFinite(amount)||amount<=0||!Number.isSafeInteger(Math.round(amount*100)))return $("notice").textContent="Informe um valor válido.";mutate("sale",{lead_id:l.id,servico:p.servico,valor_centavos:Math.round(amount*100)});});const sel=sale.querySelector("select");if([...sel.options].some(o=>o.value===l.servico))sel.value=l.servico;const amount=sale.querySelector('input[name="valor"]');amount.min="0.01";amount.step="0.01";amount.required=true;item.append(contact,sale);}
 timeline(item,"contacts",l.id,"Histórico de contatos",h=>h.canal+" · "+h.resultado);
 (columns.get(l.status)||node).append(item);}
 const focused=Boolean(state.data.pagination&&($("search").value.trim()||origin||service||state.data.pagination.leads.pages>1));
 node.classList.toggle("focused",focused);
 for(const lane of columns.values())if(lane.children.length===1){
  if(focused)lane.hidden=true;
  else lane.append(el("p","Nenhum lead."));
 }
 if(focused){
  node.scrollLeft=0;
  if(!visible.length)node.append(el("p","Nenhum lead encontrado com esses filtros."));
 }
}
// Dashboard totals may cover more rows than the lists available for local search.
function showSearchCoverage(data){
 const details=[];
 if(data.pagination){$("search-coverage").hidden=true;$("search-coverage").textContent="";return;}
 if(data.metrics.leads>data.leads.length)details.push("Leads disponíveis na busca: "+data.leads.length+" de "+data.metrics.leads+".");
 const capped=[
  [data.tasks,200,"tarefas"],[data.sales,100,"vendas"],[data.processes,200,"processos"],
  [data.clients,300,"clientes"],[data.contacts,500,"atendimentos"],
  [data.history,500,"histórico"],[data.finance?.installments,500,"parcelas"]
 ].filter(([rows,limit])=>rows?.length>=limit).map(([, ,label])=>label);
 if(capped.length)details.push("Pode haver mais registros em "+capped.join(", ")+".");
 const message=$("search-coverage");
 message.hidden=!details.length;
 message.textContent=details.length?"A busca inclui apenas os registros carregados. "+details.join(" "):"";
}
function render(){const d=state.data,m=d.metrics;showSearchCoverage(d);$("metrics").replaceChildren();for(const [k,v] of [["Leads",m.leads],["Em atendimento",m.active],...(Number.isFinite(m.converted)?[["Taxa de conversão",percent.format(m.leads?m.converted/m.leads:0)]]:[]),["Tarefas vencidas",m.overdue],["Vendas no mês",m.sales],["Valor contratado no mês",money(m.salesCents)],["Serviços ativos",m.processes]]){const card=el("div",undefined,"metric");card.append(el("span",k),el("strong",v));$("metrics").append(card);}
 const service=$("service");const selected=service.value;service.replaceChildren();for(const s of d.services){const o=el("option",s);o.value=s;service.append(o);}if(d.services.includes(selected))service.value=selected;
 const filter=$("filter-service");
 const currentFilter=filter.value;
 filter.replaceChildren(new Option("Todos",""),...d.services.map(name=>new Option(name,name)));
 if(d.services.includes(currentFilter))filter.value=currentFilter;
 renderRecords();renderPages();
 $("finance-tab").hidden=!d.finance;
 renderSettings(d.settings);
}
function recordMatches(record){
 if(state.data.pagination)return true;
 const d=state.data;
 const lead=d.leads.find(item=>item.id===record.lead_id);
 const process=d.processes.find(item=>item.id===record.processo_id);
 const client=(d.clients||[]).find(item=>item.id===(record.cliente_id||process?.cliente_id));
 return searchMatches(record.nome,record.whatsapp,record.id,record.titulo,record.servico,record.responsavel,record.etapa,
  lead?.nome,lead?.whatsapp,process?.servico,client?.nome,client?.whatsapp);
}
function centField(name){
 const wrap=field("Valor em reais",name,"number");
 const input=wrap.querySelector("input");
 Object.assign(input,{required:true,min:"0.01",step:"0.01",max:"1000000.00"});
 return wrap;
}
function dueField(label,name){
 const wrap=field(label,name,"date");
 wrap.querySelector("input").required=true;
 return wrap;
}
function planForm(sale,methods){
 const form=el("form");
 form.className="payment-plan";
 const rows=el("div",undefined,"payment-rows");
 const add=el("button","Adicionar parcela");
 add.type="button";
 const remove=el("button","Remover última parcela");
 remove.type="button";
 const append=()=>{
  if(rows.children.length===24)return;
  const line=el("fieldset");
  line.append(el("legend","Parcela "+(rows.children.length+1)),dueField("Vencimento","vencimento"),centField("valor"));
  rows.append(line);
  remove.disabled=rows.children.length===1;
  add.disabled=rows.children.length===24;
 };
 add.addEventListener("click",append);
 remove.addEventListener("click",()=>{
  if(rows.children.length>1)rows.lastElementChild.remove();
  remove.disabled=rows.children.length===1;
  add.disabled=false;
 });
 append();
 const method=field("Forma de pagamento","forma_pagamento","select",methods.map(value=>[value,value]));
 form.append(method,rows,add,remove,el("button","Salvar plano"));
 form.addEventListener("submit",event=>{
  event.preventDefault();
  const values=new FormData(form);
  const amounts=values.getAll("valor");
  const parcelas=values.getAll("vencimento").map((date,index)=>({vencimento:date,valor_centavos:Math.round(Number(amounts[index])*100)}));
  mutate("paymentPlan",{venda_id:sale.id,forma_pagamento:values.get("forma_pagamento"),parcelas});
 });
 return form;
}
function renderFinance(finance,sales){
 if(!finance)return;
 const metrics=$("finance-metrics");
 metrics.replaceChildren();
 for(const [label,value] of [["Recebido no mês",finance.monthPaid],["A receber",finance.pending],["Saldo vencido",finance.overdue]]){
  const card=el("div",undefined,"metric");
  card.append(el("span",label),el("strong",money(value)));
  metrics.append(card);
 }
 const plans=$("payment-plans"), installments=$("installments");
 plans.replaceChildren();
 installments.replaceChildren();
 const planned=new Set(finance.plannedSales);
 const waiting=finance.plans||sales.filter(sale=>sale.status==="registrada"&&!planned.has(sale.id)&&recordMatches(sale));
 for(const sale of waiting){
  const item=el("details",undefined,"record");
  item.append(el("summary",sale.servico+" · "+money(sale.valor_centavos)+" · "+sale.id),planForm(sale,finance.methods));
  plans.append(item);
 }
 for(const row of finance.installments){
  const sale=sales.find(sale=>sale.id===row.venda_id);
  if(!recordMatches({...sale,...row}))continue;
  const item=el("article",undefined,"record");
  item.append(el("h4",(row.servico||sale?.servico||row.venda_id)+" · Parcela "+row.ordem),el("p",row.vencimento.split("-").reverse().join("/")+" · "+row.forma_pagamento),el("p","Saldo: "+money(row.balance)+" · Recebido: "+money(row.paid)));
  if(row.balance>0){
   item.append(submitForm([dueField("Data do recebimento","data"),centField("valor")],"Registrar recebimento",values=>{
    mutate("receivePayment",{parcela_id:row.id,data:values.data,valor_centavos:Math.round(Number(values.valor)*100)});
   }));
  }
  installments.append(item);
 }
 if(!plans.children.length)plans.append(el("p","Nenhuma venda aguardando plano."));
 if(!installments.children.length)installments.append(el("p","Nenhuma parcela."));
}
function renderSettings(settings){
 $("settings-tab").hidden=!settings;
 if(!settings)return;
 const fields=settings.followup.map((days,index)=>{
  const wrap=field(String(index+1)+"º retorno em dias","days"+index,"number");
  const input=wrap.querySelector("input");
  Object.assign(input,{required:true,min:"1",max:"90",step:"1",value:String(days)});
  return wrap;
 });
 const form=submitForm(fields,"Salvar cadência",values=>{
  const days=[0,1,2].map(index=>Number(values["days"+index]));
  mutate("setFollowup",{days});
 });
 $("followup-settings").replaceChildren(form);
}
function renderRecords(){
 const d=state.data;
 renderLeads();
 renderFinance(d.finance,d.sales);
 for(const [id,rows,fn] of [["task-list",d.tasks,t=>{const e=el("article",undefined,"record"+(t.vencimento<new Date().toISOString()?" late":""));const l=d.leads.find(l=>l.id===t.lead_id),p=d.processes.find(p=>p.id===t.processo_id);e.append(el("h3",t.titulo),el("p",(t.displayName||l?.nome||p?.servico||t.lead_id||t.processo_id)+" · "+date(t.vencimento)),el("p",(t.vencimento<new Date().toISOString()?"Vencida · ":"Programada · ")+"Responsável: "+(t.responsavel||"Não atribuído")));return e;}],["client-list",d.clients||[],client=>{
 const item=el("article",undefined,"record");
 item.append(el("h3",client.nome),el("p",client.canal_contato==="email"?client.email:client.whatsapp),el("p","Responsável: "+(client.responsavel||"Não atribuído")));
 const processes=(d.clientProcesses||d.processes).filter(process=>process.cliente_id===client.id);
 if(processes.length){
  const list=el("ul");
  addDetails(list,"clientProcesses",client.id,processes,process=>el("li",process.servico+" · "+process.etapa));
  item.append(list);
 }
 return item;
}],["sale-list",d.sales,s=>{const e=el("article",undefined,"record");e.append(el("h3",s.servico+" · "+money(s.valor_centavos)),el("p",date(s.data)+" · "+(s.displayName||d.leads.find(l=>l.id===s.lead_id)?.nome||s.lead_id)));return e;}],["process-list",d.processes,p=>{const e=el("article",undefined,"record");e.append(el("h3",p.servico+" · "+p.etapa),el("p",(p.displayName||(d.clients||[]).find(c=>c.id===p.cliente_id)?.nome||p.cliente_id)+" | "+(labels[p.status]||p.status)+" | Atualizado: "+date(p.atualizado_em)));
 timeline(e,"history",p.id,"Histórico de etapas",h=>h.etapa_nova);
 if(p.status==="ativo"){
 const note=field("Pendência documental ou observação","observacao","textarea");
 Object.assign(note.querySelector("textarea"),{required:true,maxLength:1000});
 const payload=values=>({processo_id:p.id,ordem_atual:p.ordem,observacao:values.observacao});
 e.append(
  submitForm([note],"Registrar pendência",values=>mutate("processNote",payload(values))),
  submitForm([field("Registro da etapa","observacao","textarea")],"Concluir etapa",values=>mutate("advance",payload(values))),
 );
}return e;}]]){const n=$(id);n.replaceChildren(...rows.filter(recordMatches).map(fn));if(!n.children.length)n.append(el("p","Nenhum registro."));}}
document.querySelectorAll("[data-tab]").forEach(b=>b.addEventListener("click",()=>{if(state.busy)return;document.querySelectorAll(".pane").forEach(p=>p.hidden=p.id!==b.dataset.tab);document.querySelectorAll("[data-tab]").forEach(tab=>tab.setAttribute("aria-pressed",String(tab===b)));}));
$("new-lead").addEventListener("submit",e=>{e.preventDefault();mutate("createLead",Object.fromEntries(new FormData(e.target)));});
$("search").addEventListener("input",()=>queueFilters(true));
for(const id of ["filter-origin","filter-service"])$(id).addEventListener("change",()=>queueFilters(false));
$("login").disabled=false;
$("login").addEventListener("click",()=>location.assign("/api/crm?op=login"));
$("logout").addEventListener("click",async()=>{try{const response=await fetch("/api/crm?op=logout",{method:"POST",credentials:"same-origin"});if(!response.ok)throw Error();location.assign("/crm.html");}catch{$("notice").textContent="Não foi possível sair. Tente novamente.";}});
refresh().catch(e=>{
 const error=new URLSearchParams(location.search).get("erro");
 const messages={acesso:"Use uma conta Google autorizada.",login:"O login expirou. Tente novamente.",google_credencial:"Google recusou a credencial OAuth (GOOGLE_CREDENCIAL). Revise a chave do cliente na Vercel.",google_token:"Falha na troca de autorização do Google (GOOGLE_TOKEN). Tente novamente.",google_perfil:"Não foi possível consultar o perfil Google (GOOGLE_PERFIL). Tente novamente.",planilha:"Google autenticado, mas a conexão com a base falhou (PLANILHA). Confira a implantação Apps Script e CONFIG.modo.",planilha_acesso:"Google autenticado, mas a base recusou o acesso (PLANILHA_ACESSO). Confira a chave compartilhada e o administrador."};
 Object.assign(messages,{base_server_config:"Integração da Vercel incompleta (SERVER_CONFIG).",base_redirect_invalid:"Redirecionamento inesperado do Apps Script (REDIRECT_INVALID).",base_deployment_access:"A implantação não aceita chamadas do servidor (DEPLOYMENT_ACCESS). Confira Executar como: Eu e acesso: Qualquer pessoa.",base_deployment_missing:"Implantação Apps Script não encontrada (DEPLOYMENT_MISSING).",base_upstream_http:"Google retornou um erro HTTP (UPSTREAM_HTTP).",base_response_format:"Apps Script não retornou JSON válido (RESPONSE_FORMAT). Confira a implantação e o código.",base_timeout:"Apps Script demorou demais (TIMEOUT).",base_network:"Falha de rede com o Google (NETWORK).",base_script_config:"Propriedades do script incompletas (SCRIPT_CONFIG).",base_script_mode:"A planilha vinculada não está em modo ativo (SCRIPT_MODE).",base_script_schema:"Estrutura da planilha incompatível (SCRIPT_SCHEMA).",base_script_lock:"Base ocupada (SCRIPT_LOCK). Tente novamente.",base_script_internal:"Erro interno no Apps Script (SCRIPT_INTERNAL).",base_script_rejected:"Apps Script recusou a operação (SCRIPT_REJECTED)."});
 $("gate-text").textContent=messages[error]||e.message;
});
