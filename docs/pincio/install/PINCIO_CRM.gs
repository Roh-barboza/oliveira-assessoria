// PINCIO CRM — pacote de instalação. Gerado a partir de Code.gs e Setup.gs; copie este arquivo inteiro para o Code.gs de um único projeto vinculado à cópia pessoal.
// Deploy as owner; no direct browser access to data. Every request must be signed by the server.
const TABLES={
 LEADS:"id criado_em nome whatsapp servico origem status responsavel mensagem ultimo_contato proximo_followup tentativas atualizado_em",
 TAREFAS:"id lead_id processo_id tipo titulo vencimento responsavel status criado_em concluido_em",
 ATENDIMENTOS:"id lead_id processo_id data canal resultado observacao responsavel",
 CLIENTES:"id lead_id nome whatsapp criado_em responsavel",
 VENDAS:"id lead_id cliente_id servico valor_centavos data responsavel status",
 PROCESSOS:"id venda_id cliente_id servico etapa ordem status inicio atualizado_em responsavel",
 HISTORICO_SERVICOS:"id processo_id data etapa_anterior etapa_nova observacao responsavel",
 FLUXOS:"servico ordem etapa prazo_interno_dias",USUARIOS:"email perfil ativo",
 AUDITORIA:"id data usuario acao entidade_id",CONFIG:"chave valor descricao",OPERACOES:"id hash resultado criado_em"
};
// Opcional: só entra no schema quando a aba EMAILS existir na planilha
// (cabeçalho exato abaixo). Sem a aba, só a captura de e-mail fica indisponível.
const EMAIL_TABLES={
 EMAILS:"id criado_em email origem consentimento consentimento_em status descadastrado_em"
};
const FINANCE_TABLES={
 PARCELAS:"id venda_id ordem vencimento valor_centavos forma_pagamento",
 RECEBIMENTOS:"id parcela_id data valor_centavos responsavel"
};
const PAYMENT_METHODS=["Pix","Transferência","Boleto","Cartão","Dinheiro","Outro"];
const OPEN=["novo","em_atendimento","aguardando_retorno","proposta"];
const CHANNELS=["WhatsApp","E-mail","Telefone","Reunião","Outro"];
const RESULTS=["sem_resposta","respondeu","proposta","perdido"];
function fail_(status,message){throw Object.assign(new Error(message),{status});}
function text_(value,max,required){if(typeof value!=="string"||value.length>max||(required&&!value.trim())||/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(value))fail_(422,"Campo inválido.");return value.trim();}
function iso_(now,days){return new Date(Date.parse(now)+days*86400000).toISOString();}
function id_(value){if(typeof value!=="string"||!/^[a-zA-Z0-9:_-]{1,100}$/.test(value))fail_(422,"Identificador inválido.");return value;}
function config_(s,key,def){const v=Number(s.CONFIG.find(x=>x.chave===key)?.valor);return Number.isInteger(v)&&v>=1&&v<=90?v:def;}
function flow_(s,service){const f=s.FLUXOS.filter(x=>x.servico===service).sort((a,b)=>Number(a.ordem)-Number(b.ordem));if(!f.length||f.some((x,i)=>Number(x.ordem)!==i+1||!x.etapa||!Number.isInteger(Number(x.prazo_interno_dias))||Number(x.prazo_interno_dias)<1||Number(x.prazo_interno_dias)>90))fail_(422,"Fluxo de serviço inválido.");return f;}
function find_(rows,id){const x=rows.find(r=>r.id===id);if(!x)fail_(404,"Registro não encontrado.");return x;}
function task_(s,id,lead,process,tipo,titulo,due,owner,now){s.TAREFAS.push({id,lead_id:lead,processo_id:process,tipo,titulo,vencimento:due,responsavel:owner,status:"pendente",criado_em:now,concluido_em:""});}
function closeTasks_(s,lead,process,now){for(const t of s.TAREFAS)if(t.status==="pendente"&&((lead&&t.lead_id===lead&&!t.processo_id)||(process&&t.processo_id===process))){t.status="concluida";t.concluido_em=now;}}
function audit_(s,id,now,actor,action,entity){s.AUDITORIA.push({id:id+":audit",data:now,usuario:actor,acao:action,entidade_id:entity});}
function activeUser_(user){return ["admin","operador"].includes(user.perfil)&&["sim","true","1"].includes(String(user.ativo).toLowerCase());}
function member_(s,actor){const u=s.USUARIOS.find(x=>String(x.email).toLowerCase()===actor&&activeUser_(x));if(!u)fail_(403,"Acesso não autorizado.");return u;}
function intake_(s,p,actor,id,now){
 const nome=text_(p.nome,120,true),whatsapp=text_(p.whatsapp,25,true).replace(/\D/g,""),servico=text_(p.servico,100,true),mensagem=text_(p.mensagem||"",2000,false);
 if(nome.length<2||!/^\d{10,15}$/.test(whatsapp)||/^(\d)\1+$/.test(whatsapp))fail_(422,"Telefone ou nome inválido.");
 flow_(s,servico);
 if(actor==="public"){
  const hour=Date.parse(now)-3600000,day=Date.parse(now)-86400000;
  const same=s.LEADS.find(x=>x.origem==="site"&&x.whatsapp===whatsapp&&x.servico===servico&&x.nome===nome&&x.mensagem===mensagem&&Date.parse(x.criado_em)>=day);
  if(same)return {id:same.id,duplicate:true};
  const recent=s.LEADS.filter(x=>x.origem==="site"&&Date.parse(x.criado_em)>=hour);
  if(recent.length>=60||recent.filter(x=>x.whatsapp===whatsapp).length>=5)fail_(429,"Limite temporário de envios.");
 }
 if(actor!=="public"){const same=s.LEADS.find(x=>OPEN.includes(x.status)&&x.whatsapp===whatsapp&&x.servico===servico&&x.nome.toLowerCase()===nome.toLowerCase());if(same)return {id:same.id,duplicate:true};}
 const lead={id,criado_em:now,nome,whatsapp,servico,origem:actor==="public"?"site":"manual",status:"novo",responsavel:actor==="public"?"":actor,mensagem,ultimo_contato:"",proximo_followup:now,tentativas:0,atualizado_em:now};
 s.LEADS.push(lead);task_(s,id+":task",id,"","primeiro_contato","Realizar primeiro contato",now,lead.responsavel,now);audit_(s,id,now,actor,"lead.criado",id);
 return {id,duplicate:false};
}
function emailCapture_(s,p,actor,id,now){
 if(!s.EMAILS)fail_(503,"Captura de e-mail indisponível.");
 const email=text_(p.email,254,true).toLowerCase(),origem=text_(p.origem,60,true);
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)||p.consentimento!==true)fail_(422,"E-mail ou consentimento inválido.");
 if(!["popup_saida_curso","oferta_ebook_aire","pagina_curso_aire"].includes(origem))fail_(422,"Origem inválida.");
 const hour=Date.parse(now)-3600000;
 const recent=s.EMAILS.filter(x=>Date.parse(x.criado_em)>=hour);
 if(recent.length>=60||recent.filter(x=>x.email===email).length>=5)fail_(429,"Limite temporário de envios.");
 const same=s.EMAILS.find(x=>x.email===email&&x.origem===origem&&x.status==="ativo");
 if(same)return {id:same.id,duplicate:true};
 s.EMAILS.push({id,criado_em:now,email,origem,consentimento:"sim",consentimento_em:now,status:"ativo",descadastrado_em:""});
 audit_(s,id,now,actor,"email.capturado",id);
 return {id,duplicate:false};
}
const BUSINESS_DATE=new Intl.DateTimeFormat("en",{timeZone:"America/Sao_Paulo",year:"numeric",month:"2-digit",day:"2-digit"});
function businessDate_(value){
 const parts=BUSINESS_DATE.formatToParts(new Date(value));
 const calendar=Object.fromEntries(parts.map(part=>[part.type,part.value]));
 return calendar.year+"-"+calendar.month+"-"+calendar.day;
}
function financeDate_(value){
 if(typeof value!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(value))fail_(422,"Data inválida.");
 const date=new Date(value+"T00:00:00.000Z");
 if(!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==value)fail_(422,"Data inválida.");
 return value;
}
function planPayments_(s,p,actor,id,now){
 if(!s.PARCELAS||!s.RECEBIMENTOS)fail_(503,"Controle financeiro indisponível.");
 const sale=find_(s.VENDAS,id_(p.venda_id));
 if(sale.status!=="registrada"||s.PARCELAS.some(x=>x.venda_id===sale.id))fail_(409,"Venda já parcelada ou indisponível.");
 if(!PAYMENT_METHODS.includes(p.forma_pagamento)||!Array.isArray(p.parcelas)||p.parcelas.length<1||p.parcelas.length>24)fail_(422,"Plano de pagamento inválido.");
 const planned=p.parcelas.map((row,index)=>{
  if(!row||!Number.isSafeInteger(row.valor_centavos)||row.valor_centavos<1||row.valor_centavos>100000000)fail_(422,"Valor de parcela inválido.");
  return {id:id+":"+String(index+1),venda_id:sale.id,ordem:index+1,vencimento:financeDate_(row.vencimento),valor_centavos:row.valor_centavos,forma_pagamento:p.forma_pagamento};
 });
 if(planned.reduce((total,row)=>total+row.valor_centavos,0)!==Number(sale.valor_centavos))fail_(422,"As parcelas precisam somar o valor contratado.");
 s.PARCELAS.push(...planned);
 audit_(s,id,now,actor,"venda.parcelada",sale.id);
 return {id:sale.id};
}
function recordPayment_(s,p,actor,id,now){
 if(!s.PARCELAS||!s.RECEBIMENTOS)fail_(503,"Controle financeiro indisponível.");
 const installment=find_(s.PARCELAS,id_(p.parcela_id));
 const paid=s.RECEBIMENTOS.filter(x=>x.parcela_id===installment.id).reduce((total,x)=>total+Number(x.valor_centavos),0);
 const date=financeDate_(p.data);
 if(date>businessDate_(now)||!Number.isSafeInteger(p.valor_centavos)||p.valor_centavos<1||p.valor_centavos>Number(installment.valor_centavos)-paid)fail_(422,"Recebimento inválido ou superior ao saldo.");
 s.RECEBIMENTOS.push({id,parcela_id:installment.id,data:date,valor_centavos:p.valor_centavos,responsavel:actor});
 audit_(s,id,now,actor,"parcela.recebimento",installment.id);
 return {id};
}
function finances_(s,month,today){
 if(!s.PARCELAS||!s.RECEBIMENTOS)return null;
 const received=new Map();
 let monthPaid=0;
 for(const row of s.RECEBIMENTOS){
  const amount=Number(row.valor_centavos);
  received.set(row.parcela_id,(received.get(row.parcela_id)||0)+amount);
  if(String(row.data).slice(0,7)===month)monthPaid+=amount;
 }
 let pending=0,overdue=0;
 const installments=s.PARCELAS.map(row=>{
  const paid=received.get(row.id)||0;
  const balance=Number(row.valor_centavos)-paid;
  pending+=balance;
  if(row.vencimento<today)overdue+=balance;
  return {...row,paid,balance};
 });
 return {monthPaid,pending,overdue,installments:installments.reverse(),plannedSales:[...new Set(s.PARCELAS.map(row=>row.venda_id))],methods:PAYMENT_METHODS};
}
const PAGE_SIZE=25;
const PAGE_KEYS=["leads","tasks","clients","sales","processes","plans","installments"];
function pageNumber_(value){
 if(!Number.isSafeInteger(value)||value<1)fail_(422,"Página inválida.");
 return value;
}
function pageOf_(rows,requested){
 const total=rows.length,pages=Math.max(1,Math.ceil(total/PAGE_SIZE));
 const page=Math.min(requested||1,pages),start=(page-1)*PAGE_SIZE;
 return {rows:rows.slice(start,start+PAGE_SIZE),meta:{page,pages,total,size:PAGE_SIZE}};
}
function searchKey_(value){
 return String(value??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
}
function pageQuery_(input){
 const {pages={},search="",origin="",service=""}=input;
 if(Object.keys(input).some(k=>!["pages","search","origin","service"].includes(k))||
    !pages||Array.isArray(pages)||typeof pages!=="object"||!["","manual","site"].includes(origin))fail_(422,"Filtros inválidos.");
 for(const key of Object.keys(pages)){
  if(!PAGE_KEYS.includes(key))fail_(422,"Lista inválida.");
  pageNumber_(pages[key]);
 }
 return {pages,origin,service:text_(service,100,false),search:searchKey_(text_(search,160,false))};
}
// Histories belong to their visible parent, independently of its position in the sheet.
const DETAIL_KEYS={contacts:["ATENDIMENTOS","lead_id"],history:["HISTORICO_SERVICOS","processo_id"],clientProcesses:["PROCESSOS","cliente_id"]};
function detailRows_(kind,row){
 return kind==="clientProcesses"?{id:row.id,cliente_id:row.cliente_id,servico:row.servico,etapa:row.etapa}:row;
}
function detailPage_(s,p){
 if(!Object.keys(DETAIL_KEYS).includes(p.kind))fail_(422,"Histórico inválido.");
 const [table,field]=DETAIL_KEYS[p.kind],id=id_(p.parent);
 const result=pageOf_(s[table].filter(row=>row[field]===id).reverse(),pageNumber_(p.page));
 return {rows:result.rows.map(row=>detailRows_(p.kind,row)),meta:result.meta};
}
function attachDetails_(s,d,kind,parents){
 const [table,field]=DETAIL_KEYS[kind],counts=new Map(parents.map(row=>[row.id,0]));
 d[kind]=[];
 for(let i=s[table].length-1;i>=0;i--){
  const row=s[table][i],parent=row[field];
  if(!counts.has(parent))continue;
  const count=counts.get(parent);
  if(count<PAGE_SIZE)d[kind].push(detailRows_(kind,row));
  counts.set(parent,count+1);
 }
 d.detailTotals[kind]=Object.fromEntries(counts);
}
function dashboard_(s,input,user,now){
 const {pages,search,origin,service}=pageQuery_(input);
 const today=businessDate_(now),month=today.slice(0,7);
 const tasks=s.TAREFAS.filter(x=>x.status==="pendente").sort((a,b)=>String(a.vencimento).localeCompare(String(b.vencimento))||String(a.id).localeCompare(String(b.id)));
 const monthSales=s.VENDAS.filter(x=>x.status==="registrada"&&Number.isFinite(Date.parse(x.data))&&businessDate_(x.data).slice(0,7)===month);
 const index=rows=>new Map(rows.map(row=>[row.id,row]));
 const leads=index(s.LEADS),clients=index(s.CLIENTES),processes=index(s.PROCESSOS),sales=index(s.VENDAS);
 function relations(row){
  const process=processes.get(row.processo_id),sale=sales.get(row.venda_id||process?.venda_id);
  const client=clients.get(row.cliente_id||process?.cliente_id||sale?.cliente_id);
  const lead=leads.get(row.lead_id||sale?.lead_id||client?.lead_id);
  return {lead,client,process,sale};
 }
 const phone=/^[+()\d\s.-]+$/.test(search)?search.replace(/\D/g,""):"";
 function matches(row){
  if(!search)return true;
  const {lead,client,process,sale}=relations(row);
  if(phone&&[row,lead,client].some(person=>String(person?.whatsapp||"").replace(/\D/g,"").includes(phone)))return true;
  return [row.id,row.nome,row.whatsapp,row.responsavel,row.servico,row.titulo,row.etapa,row.origem,
   row.lead_id,row.processo_id,row.cliente_id,row.venda_id,lead?.id,lead?.nome,lead?.whatsapp,
   client?.nome,client?.whatsapp,process?.servico,sale?.servico].some(v=>v!=null&&searchKey_(v).includes(search));
 }
 const pagination={};
 function select(key,rows){
  const result=pageOf_(search?rows.filter(matches):rows,pages[key]);
  pagination[key]=result.meta;
  return result.rows;
 }
 const finance=finances_(s,month,today);
 const newestSales=s.VENDAS.slice().reverse();
 if(finance){
  const planned=new Set(finance.plannedSales);
  finance.plans=select("plans",newestSales.filter(row=>row.status==="registrada"&&!planned.has(row.id)));
  finance.installments=select("installments",finance.installments).map(row=>({...row,servico:sales.get(row.venda_id)?.servico||""}));

 }
 const d={
  pagination,detailTotals:{},finance,
  settings:user.perfil==="admin"?{
   staff:s.USUARIOS.filter(activeUser_).map(row=>String(row.email).toLowerCase()),
   followup:[config_(s,"followup_1_dias",1),config_(s,"followup_2_dias",3),config_(s,"followup_3_dias",7)]
  }:null,
  metrics:{
   leads:s.LEADS.length,converted:s.LEADS.filter(x=>x.status==="contratado").length,
   active:s.LEADS.filter(x=>OPEN.includes(x.status)).length,overdue:tasks.filter(x=>x.vencimento<now).length,
   sales:monthSales.length,salesCents:monthSales.reduce((n,x)=>n+Number(x.valor_centavos),0),
   processes:s.PROCESSOS.filter(x=>x.status==="ativo").length
  },
  services:[...new Set(s.FLUXOS.map(x=>x.servico))],
  leads:select("leads",s.LEADS.filter(row=>(!origin||row.origem===origin)&&(!service||row.servico===service)).reverse()),
  tasks:select("tasks",tasks).map(row=>{
   const {lead,client,process}=relations(row);
   return {...row,displayName:lead?.nome||client?.nome||process?.servico||""};
  }),
  sales:select("sales",newestSales).map(row=>({...row,displayName:leads.get(row.lead_id)?.nome||clients.get(row.cliente_id)?.nome||""})),
  clients:select("clients",s.CLIENTES.slice().reverse()),
  processes:select("processes",s.PROCESSOS.slice().reverse()).map(row=>({...row,displayName:clients.get(row.cliente_id)?.nome||""}))
 };
 if(finance){const planned=new Set(finance.plannedSales);finance.plannedSales=d.sales.filter(row=>planned.has(row.id)).map(row=>row.id);}
 attachDetails_(s,d,"contacts",d.leads);
 attachDetails_(s,d,"history",d.processes);
 attachDetails_(s,d,"clientProcesses",d.clients);
 return d;
}
function apply_(s,action,p,actor,id,now){
 if(actor==="public"){if(action==="intake")return intake_(s,p,actor,id,now);if(action==="emailCapture")return emailCapture_(s,p,actor,id,now);fail_(403,"Acesso não autorizado.");}
 const user=member_(s,actor);
 if(action==="dashboard")return dashboard_(s,p,user,now);
 if(action==="details")return detailPage_(s,p);
 if(action==="assignLead"){
  if(user.perfil!=="admin")fail_(403,"Apenas administradores podem atribuir leads.");
  const lead=find_(s.LEADS,id_(p.lead_id));
  if(!OPEN.includes(lead.status))fail_(409,"Lead encerrado.");
  const owner=text_(p.responsavel,254,true).toLowerCase();
  member_(s,owner);
  lead.responsavel=owner;
  lead.atualizado_em=now;
  for(const task of s.TAREFAS)if(task.lead_id===lead.id&&!task.processo_id&&task.status==="pendente")task.responsavel=owner;
  audit_(s,id,now,actor,"lead.responsavel",lead.id);
  return {id:lead.id};
 }
 if(action==="setFollowup"){
  if(user.perfil!=="admin")fail_(403,"Apenas administradores podem configurar retornos.");
  if(!Array.isArray(p.days)||p.days.length!==3||p.days.some(days=>!Number.isInteger(days)||days<1||days>90))fail_(422,"Defina três intervalos entre 1 e 90 dias.");
  p.days.forEach((days,index)=>{
   const key="followup_"+String(index+1)+"_dias";
   const setting=s.CONFIG.find(row=>row.chave===key);
   if(setting)setting.valor=days;
   else s.CONFIG.push({chave:key,valor:days,descricao:"Intervalo de retorno em dias"});
  });
  audit_(s,id,now,actor,"config.followup","followup");
  return {id:"followup"};
 }
 if(action==="processNote"){
  const proc=find_(s.PROCESSOS,id_(p.processo_id));
  if(proc.status!=="ativo")fail_(409,"Processo encerrado.");
  if(Number(p.ordem_atual)!==Number(proc.ordem))fail_(409,"Etapa mudou; atualize a tela.");
  const note=text_(p.observacao,1000,true);
  proc.atualizado_em=now;
  s.HISTORICO_SERVICOS.push({id:id+":history",processo_id:proc.id,data:now,etapa_anterior:proc.etapa,etapa_nova:proc.etapa,observacao:note,responsavel:actor});
  audit_(s,id,now,actor,"processo.pendencia",proc.id);
  return {id:proc.id};
 }
 if(action==="paymentPlan")return planPayments_(s,p,actor,id,now);
 if(action==="receivePayment")return recordPayment_(s,p,actor,id,now);
 if(action==="createLead")return intake_(s,p,actor,id,now);
 if(action==="contact"){
  const l=find_(s.LEADS,id_(p.lead_id));if(!OPEN.includes(l.status))fail_(409,"Lead encerrado.");
  if(!CHANNELS.includes(p.canal)||!RESULTS.includes(p.resultado))fail_(422,"Resultado ou canal inválido.");
  const note=text_(p.observacao||"",1000,false);if(p.resultado==="perdido"&&!note)fail_(422,"Informe o motivo do encerramento.");
  closeTasks_(s,l.id,"",now);
  s.ATENDIMENTOS.push({id,lead_id:l.id,processo_id:"",data:now,canal:p.canal,resultado:p.resultado,observacao:note,responsavel:actor});
  l.ultimo_contato=now;l.atualizado_em=now;l.responsavel=l.responsavel||actor;
  if(p.resultado==="perdido"){l.status="perdido";l.proximo_followup="";}
  else{
   const attempts=p.resultado==="sem_resposta"?Number(l.tentativas||0)+1:0;l.tentativas=attempts;
   l.status=p.resultado==="sem_resposta"?"aguardando_retorno":p.resultado==="proposta"?"proposta":"em_atendimento";
   const days=attempts>=3?config_(s,"followup_3_dias",7):attempts===2?config_(s,"followup_2_dias",3):config_(s,"followup_1_dias",1);
   l.proximo_followup=iso_(now,days);
   task_(s,id+":task",l.id,"",attempts>=3?"revisar_lead":"followup",attempts>=3?"Revisar continuidade do lead":"Realizar follow-up",l.proximo_followup,l.responsavel,now);
  }
  audit_(s,id,now,actor,"lead.contato",l.id);return {id:l.id};
 }
 if(action==="sale"){
  const l=find_(s.LEADS,id_(p.lead_id));if(!OPEN.includes(l.status))fail_(409,"Lead encerrado ou convertido.");
  const amount=Number(p.valor_centavos);if(!Number.isSafeInteger(amount)||amount<=0||amount>100000000)fail_(422,"Valor de venda inválido.");
  const service=text_(p.servico||l.servico,100,true);if(service==="Não sei qual serviço preciso")fail_(422,"Defina o serviço contratado.");const f=flow_(s,service);
  const customer=s.CLIENTES.find(x=>x.whatsapp===l.whatsapp&&x.nome===l.nome)||{id:id+":client",lead_id:l.id,nome:l.nome,whatsapp:l.whatsapp,criado_em:now,responsavel:actor};
  if(!s.CLIENTES.includes(customer))s.CLIENTES.push(customer);
  s.VENDAS.push({id,lead_id:l.id,cliente_id:customer.id,servico:service,valor_centavos:amount,data:now,responsavel:actor,status:"registrada"});
  const proc={id:id+":process",venda_id:id,cliente_id:customer.id,servico:service,etapa:f[0].etapa,ordem:1,status:"ativo",inicio:now,atualizado_em:now,responsavel:actor};s.PROCESSOS.push(proc);
  s.HISTORICO_SERVICOS.push({id:id+":history",processo_id:proc.id,data:now,etapa_anterior:"",etapa_nova:proc.etapa,observacao:"Venda registrada; processo iniciado.",responsavel:actor});
  closeTasks_(s,l.id,"",now);l.status="contratado";l.proximo_followup="";l.atualizado_em=now;l.responsavel=actor;
  task_(s,id+":task",l.id,proc.id,"servico",proc.etapa,iso_(now,Number(f[0].prazo_interno_dias)),actor,now);
  audit_(s,id,now,actor,"venda.registrada",id);return {id,processo_id:proc.id};
 }
 if(action==="advance"){
  const proc=find_(s.PROCESSOS,id_(p.processo_id));if(proc.status!=="ativo")fail_(409,"Processo encerrado.");
  if(Number(p.ordem_atual)!==Number(proc.ordem))fail_(409,"Etapa mudou; atualize a tela.");
  const f=flow_(s,proc.servico),n=Number(proc.ordem),next=f[n],note=text_(p.observacao||"",1000,false);
  const old=proc.etapa;closeTasks_(s,"",proc.id,now);
  proc.atualizado_em=now;proc.responsavel=actor;
  if(next){proc.etapa=next.etapa;proc.ordem=n+1;task_(s,id+":task","",proc.id,"servico",next.etapa,iso_(now,Number(next.prazo_interno_dias)),actor,now);}
  else{proc.status="concluido";proc.etapa="Concluído";}
  s.HISTORICO_SERVICOS.push({id:id+":history",processo_id:proc.id,data:now,etapa_anterior:old,etapa_nova:proc.etapa,observacao:note,responsavel:actor});
  audit_(s,id,now,actor,"processo.etapa",proc.id);return {id:proc.id,etapa:proc.etapa};
 }
 fail_(400,"Operação desconhecida.");
}
function json_(x){return ContentService.createTextOutput(JSON.stringify(x)).setMimeType(ContentService.MimeType.JSON);}
function eq_(a,b){if(typeof a!=="string"||typeof b!=="string"||a.length!==b.length)return false;let diff=0;for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i);return diff===0;}
function sign_(value,key){return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(value,key)).replace(/=+$/,"");}
function load_(spreadsheet,withEmails=false){
 const state={},meta={};
 const found=Object.keys(FINANCE_TABLES).filter(name=>spreadsheet.getSheetByName(name));
 if(found.length>0&&found.length!==Object.keys(FINANCE_TABLES).length)fail_(503,"Estrutura financeira incompleta.");
 const hasEmails=withEmails&&Boolean(spreadsheet.getSheetByName("EMAILS"));
 const schema={...TABLES,...(found.length?FINANCE_TABLES:{}),...(hasEmails?EMAIL_TABLES:{})};
 for(const [name,header] of Object.entries(schema)){
  const sh=spreadsheet.getSheetByName(name);if(!sh)fail_(503,"Base incompleta.");
  const cols=header.split(" "),last=sh.getLastRow();if(last>15000)fail_(503,"Capacidade da base; revisar arquivo.");
  const v=sh.getRange(1,1,Math.max(1,last),cols.length).getValues();
  if(cols.some((c,i)=>v[0][i]!==c))fail_(503,"Estrutura da base alterada.");
  state[name]=v.slice(1).filter(row=>row.some(x=>x!=="")).map(row=>Object.fromEntries(cols.map((c,i)=>[c,row[i] instanceof Date
    ? (name==="PARCELAS"&&c==="vencimento"||name==="RECEBIMENTOS"&&c==="data")
      ? Utilities.formatDate(row[i],spreadsheet.getSpreadsheetTimeZone(),"yyyy-MM-dd")
      : row[i].toISOString()
    : row[i]])));
  if(state[name].length!==last-1)fail_(503,"Base contém linhas vazias internas; manutenção necessária.");
  meta[name]={id:sh.getSheetId(),cols,maxRows:sh.getMaxRows()};
 }return {state,meta};
}
function cell_(v){return {userEnteredValue:typeof v==="number"?{numberValue:v}:{stringValue:String(v??"")}};}
function commit_(id,before,after,meta){
 const requests=[];for(const [name,m] of Object.entries(meta)){
  const a=before[name],b=after[name];if(b.length<a.length)fail_(500,"Operação inválida.");
  if(b.length+1>m.maxRows)requests.push({appendDimension:{sheetId:m.id,dimension:"ROWS",length:Math.max(1000,b.length+1-m.maxRows)}});
  for(let i=0;i<b.length;i++)if(JSON.stringify(a[i])!==JSON.stringify(b[i]))requests.push({updateCells:{start:{sheetId:m.id,rowIndex:i+1,columnIndex:0},rows:[{values:m.cols.map(c=>cell_(b[i][c]))}],fields:"userEnteredValue"}});
 }if(requests.length)Sheets.Spreadsheets.batchUpdate({requests},id);
}
function doPost(e){
 let lock;
 try{
  const props=PropertiesService.getScriptProperties(),key=props.getProperty("PINCIO_CRM_SHARED_SECRET"),sheetId=props.getProperty("PINCIO_CRM_SHEET_ID");
  if(!key||key.length<32||!sheetId||!e?.postData?.contents||e.postData.contents.length>30000)fail_(503,"Integração indisponível.");
  const env=JSON.parse(e.postData.contents);
  if(typeof env.payload!=="string"||typeof env.ts!=="number"||Math.abs(Date.now()-env.ts)>300000||!eq_(env.sig,sign_(String(env.ts)+"."+env.payload,key)))fail_(403,"Acesso não autorizado.");
  const body=JSON.parse(env.payload),actor=String(body.actor||"").toLowerCase(),action=String(body.action||""),op=id_(body.id),payload=body.data||{};
  if(!payload||Array.isArray(payload)||typeof payload!=="object")fail_(422,"Dados inválidos.");
  lock=LockService.getScriptLock();if(!lock.tryLock(8000))fail_(503,"Tente novamente.");
  const {state,meta}=load_(SpreadsheetApp.openById(sheetId),action==="emailCapture");
  if(state.CONFIG.find(x=>x.chave==="modo")?.valor!=="ativo")fail_(503,"Base em homologação.");
  if(actor!=="public")member_(state,actor);
  if(action==="dashboard"||action==="details")return json_({ok:true,data:apply_(state,action,payload,actor,op,new Date().toISOString())});
  const hash=sign_(JSON.stringify([actor,action,payload]),key),prev=state.OPERACOES.find(x=>x.id===op);
  if(prev){if(prev.hash!==hash)fail_(409,"Identificador já utilizado.");return json_({ok:true,data:JSON.parse(prev.resultado)});}
  const before=JSON.parse(JSON.stringify(state)),now=new Date().toISOString();
  const data=apply_(state,action,payload,actor,op,now);
  state.OPERACOES.push({id:op,hash,resultado:JSON.stringify(data),criado_em:now});commit_(sheetId,before,state,meta);
  return json_({ok:true,data});
 }catch(err){return json_({ok:false,status:err.status||503,error:err.status?err.message:"Serviço temporariamente indisponível."});}
 finally{if(lock)try{lock.releaseLock();}catch(_){}}
}

/** Run manually in the editor, under the owner of the new private test spreadsheet. */
function initializeCrmSandbox() {
 const properties=PropertiesService.getScriptProperties();
 const id=properties.getProperty("PINCIO_CRM_SHEET_ID");
 const email=String(properties.getProperty("PINCIO_CRM_ADMIN_EMAIL")||"").trim().toLowerCase();
 if(!id||!/^\S+@\S+\.\S+$/.test(email))fail_(422,"Configure o ID da base e o e-mail do administrador nas propriedades.");
 const lock=LockService.getScriptLock();
 if(!lock.tryLock(8000))fail_(503,"Tente novamente.");
 try{
  const spreadsheet=SpreadsheetApp.openById(id);
  const existing=spreadsheet.getSheets();
  if(existing.length!==1||existing[0].getLastRow()!==0)fail_(409,"Use uma planilha nova com uma única aba vazia.");

  const services=[
   "Passaporte italiano","AIRE","Fast It","Estado civil","Montagem de pasta para processos",
   "Imposto de Renda","Processo administrativo","Não sei qual serviço preciso"
  ];
  const seed={
   USUARIOS:[[email,"admin","sim"]],
   CONFIG:[["modo","homologacao","Base de testes"],["followup_1_dias",1,"Primeiro retorno"],["followup_2_dias",3,"Segundo retorno"],["followup_3_dias",7,"Revisão manual"]],
   FLUXOS:services.flatMap(service=>[[service,1,"Triagem",1],[service,2,"Revisão",3],[service,3,"Entrega",3]]),
  };
  const requests=[];
  const initialId=existing[0].getSheetId();
  for(const [index,[name,header]] of Object.entries(TABLES).entries()){
   // Reuse the blank tab and choose unique IDs for the tabs created in this batch.
   const sheetId=index===0?initialId:index+(initialId<=index?1:0);
   if(index===0)requests.push({updateSheetProperties:{properties:{sheetId,title:name,gridProperties:{frozenRowCount:1}},fields:"title,gridProperties.frozenRowCount"}});
   else requests.push({addSheet:{properties:{sheetId,title:name,gridProperties:{frozenRowCount:1}}}});
   const rows=[header.split(" "),...(seed[name]||[])];
   requests.push({updateCells:{start:{sheetId,rowIndex:0,columnIndex:0},rows:rows.map(row=>({values:row.map(cell_)})),fields:"userEnteredValue"}});
  }
  Sheets.Spreadsheets.batchUpdate({requests},id);
  return {tabs:Object.keys(TABLES).length,mode:"homologacao"};
 }finally{lock.releaseLock();}
}

/** Add the financial ledger to an initialized private base without changing existing tabs. */
function initializeCrmFinance() {
 const id=PropertiesService.getScriptProperties().getProperty("PINCIO_CRM_SHEET_ID");
 if(!id)fail_(422,"Configure o ID da base nas propriedades.");
 const lock=LockService.getScriptLock();
 if(!lock.tryLock(8000))fail_(503,"Tente novamente.");
 try{
  const spreadsheet=SpreadsheetApp.openById(id);
  const {state}=load_(spreadsheet);
  if(state.PARCELAS&&state.RECEBIMENTOS)return {created:false};
  const used=new Set(spreadsheet.getSheets().map(sheet=>sheet.getSheetId()));
  const requests=[];
  let sheetId=1;
  for(const [name,header] of Object.entries(FINANCE_TABLES)){
   while(used.has(sheetId))sheetId++;
   requests.push({addSheet:{properties:{sheetId,title:name,gridProperties:{frozenRowCount:1}}}});
   requests.push({updateCells:{
    start:{sheetId,rowIndex:0,columnIndex:0},
    rows:[{values:header.split(" ").map(cell_)}],
    fields:"userEnteredValue"
   }});
   sheetId++;
  }
  Sheets.Spreadsheets.batchUpdate({requests},id);
  return {created:true};
 }finally{lock.releaseLock();}
}


/** Run only from Apps Script opened through Extensions on a fresh, personally owned template copy. */
function configureCrmFromBoundSheet() {
 const spreadsheet=SpreadsheetApp.getActiveSpreadsheet();
 if(!spreadsheet)fail_(422,"Abra Extensões > Apps Script na sua cópia pessoal da planilha.");
 const lock=LockService.getScriptLock();
 if(!lock.tryLock(8000))fail_(503,"Tente novamente.");
 try{
  const {state}=load_(spreadsheet);
  if(!state.PARCELAS||!state.RECEBIMENTOS)fail_(422,"Use o modelo de 14 abas.");
  if(state.CONFIG.find(x=>x.chave==="modo")?.valor!=="homologacao")fail_(409,"A base precisa estar em homologação.");
  const transactions=Object.keys({...TABLES,...FINANCE_TABLES}).filter(n=>!["CONFIG","FLUXOS","USUARIOS"].includes(n));
  if(transactions.some(n=>state[n].length))fail_(409,"Use uma cópia vazia, sem dados de clientes.");
  const admins=state.USUARIOS.filter(u=>u.perfil==="admin"&&activeUser_(u));
  if(state.USUARIOS.length!==1||admins.length!==1||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(admins[0].email)))fail_(422,"A base deve conter somente o administrador pessoal ativo.");
  const properties=PropertiesService.getScriptProperties();
  const current=properties.getProperty("PINCIO_CRM_SHEET_ID");
  if(current&&current!==spreadsheet.getId())fail_(409,"Este script já está vinculado a outra base.");
  properties.setProperties({PINCIO_CRM_SHEET_ID:spreadsheet.getId(),PINCIO_CRM_ADMIN_EMAIL:String(admins[0].email).trim().toLowerCase()});
  return {baseConfigured:true,tabs:Object.keys(state).length,financeReady:true,mode:"homologacao",secretReady:(properties.getProperty("PINCIO_CRM_SHARED_SECRET")||"").length>=32};
 }finally{lock.releaseLock();}
}

/** Read-only setup diagnostics. No names, email addresses, keys, tokens or row contents in the output. */
function checkCrmSetup() {
 const props=PropertiesService.getScriptProperties(),id=props.getProperty("PINCIO_CRM_SHEET_ID");
 if(!id)fail_(422,"Configure a base primeiro.");
 const {state}=load_(SpreadsheetApp.openById(id));
 const admin=String(props.getProperty("PINCIO_CRM_ADMIN_EMAIL")||"").toLowerCase();
 return {baseConfigured:true,tabs:Object.keys(state).length,financeReady:!!state.PARCELAS&&!!state.RECEBIMENTOS,adminReady:state.USUARIOS.some(u=>String(u.email).toLowerCase()===admin&&u.perfil==="admin"&&activeUser_(u)),secretReady:(props.getProperty("PINCIO_CRM_SHARED_SECRET")||"").length>=32,mode:state.CONFIG.find(x=>x.chave==="modo")?.valor||"indefinido"};
}

/** Optional opt-in table. Never change an existing list or its permissions. */
function initializeCrmEmails() {
 const id=PropertiesService.getScriptProperties().getProperty("PINCIO_CRM_SHEET_ID");
 if(!id)fail_(503,"Integração indisponível.");
 const lock=LockService.getScriptLock();
 if(!lock.tryLock(8000))fail_(503,"Tente novamente.");
 try {
  const sheet=SpreadsheetApp.openById(id);
  load_(sheet);
  const columns=EMAIL_TABLES.EMAILS.split(" ");
  const existing=sheet.getSheetByName("EMAILS");
  const tab=existing||sheet.insertSheet("EMAILS");
  const header=tab.getRange(1,1,1,columns.length);
  if(!existing){
   header.setValues([columns]);
   tab.setFrozenRows(1);
   SpreadsheetApp.flush();
  }
  const row=header.getValues()[0];
  if(tab.getLastColumn()!==columns.length||columns.some((col,i)=>row[i]!==col))
   fail_(409,"Confira o cabeçalho da aba EMAILS. Nenhum dado existente foi alterado.");
  return {created:!existing,headerValid:true};
 } finally {lock.releaseLock();}
}
