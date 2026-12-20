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
