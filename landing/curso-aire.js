(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  if (!$('.aire-course')) return;

  // Only fixed stages go to analytics. Never include answers, fields, referrers or IDs.
  const seen = new Set();
  function stage(key) {
    if (seen.has(key)) return;
    seen.add(key);
    try {
      fetch('/api/curso/etapas/' + key, {
        method:'POST', keepalive:true, mode:'same-origin', credentials:'omit',
        redirect:'error', referrer:'', referrerPolicy:'same-origin', cache:'no-store'
      }).then(r=>{if(!r.ok) console.warn('PINCIO · Medição da aula indisponível',r.status)}).catch(()=>{});
    } catch {}
  }
  document.querySelectorAll('[data-cta]').forEach(link => link.addEventListener('click',()=>stage('aviso_clique')));

  const course = [
    {
      title:$('#aula-titulo').textContent,
      text:$('#ac-case').textContent,
      answer:1,
      heading:'Confira a associação da conta.',
      explanation:'Se você já tem cadastro, confira a grafia do nome italiano. No FAST IT, procure “Visualizzare la propria scheda anagrafica” para ver sua ficha e solicitar a associação quando necessário.'
    },
    {
      title:'Minha primeira inscrição',
      text:'Sou italiano e passei a morar em São Paulo. Criei uma conta no FAST IT, mas nunca tive cadastro nessa sede. Qual orientação devo consultar?',
      answer:0,
      heading:'Consulte a primeira inscrição.',
      explanation:'Criar a conta dá acesso ao portal. Confira a sede responsável pelo endereço e a lista de documentos. Há orientações específicas para cidadania reconhecida por sentença ou em um comune italiano.'
    },
    {
      title:'Novo endereço em São Paulo',
      text:'Eu e meu marido somos italianos, adultos e já inscritos. Mudamos de casa, mas continuamos na mesma área consular. O que precisamos fazer?',
      answer:2,
      heading:'Comuniquem a mudança de endereço.',
      explanation:'Na sede de São Paulo, cada adulto apresenta um pedido individual, mesmo morando com o cônjuge. Confiram os requisitos do comprovante de residência de cada um.'
    }
  ];
  const title=$('#aula-titulo'), answers=$('.ac-choices'), reply=$('#ac-reply');
  const next=$('#ac-next'), restart=$('#ac-restart'), advance=$('.ac-advance');
  const sources=document.querySelectorAll('#fontes a');
  let current=0;
  // Keep the practice state separate from the fictional record. No login or remote data.
  const sheet=$('#ac-sheet'), lesson=$('#ac-lesson');
  const sheetTab=$('#ac-sheet-tab'), lessonTab=$('#ac-lesson-tab');
  const caption=$('.ac-example figcaption');
  const sheetCaption=caption.textContent;
  function screen(kind) {
    const practice=kind==='aula';
    sheet.hidden=practice;
    lesson.hidden=!practice;
    sheetTab.setAttribute('aria-pressed', String(!practice));
    lessonTab.setAttribute('aria-pressed', String(practice));
    caption.textContent=practice?'Simulação da PINCIO com exemplos de São Paulo.':sheetCaption;
  }
  document.querySelectorAll('[data-screen]').forEach(trigger=>trigger.addEventListener('click',()=>{
    screen(trigger.dataset.screen);
    if(trigger.classList.contains('ac-start')) {
      lessonTab.focus({preventScroll:true});
      if(window.matchMedia?.('(max-width: 970px)').matches) $('#exemplo').scrollIntoView({block:'start',behavior:'instant'});
    }
  }));
  function openFromHash() {
    if(window.location?.hash==='#exemplo')screen('aula');
    if(window.location?.hash==='#ficha')screen('ficha');
  }
  window.addEventListener?.('hashchange',openFromHash);
  openFromHash();
  function showQuestion(number) {
    current=number;
    const item=course[current];
    title.textContent=item.title;
    $('#ac-count').textContent='Caso '+(number+1)+' de '+course.length;
    document.querySelectorAll('.ac-dots i').forEach((dot,i)=>dot.classList.toggle('active',i<=number));
    $('#ac-case').textContent=item.text;
    answers.hidden=false;
    reply.hidden=advance.hidden=true;
    title.focus({preventScroll:true});
    if (window.matchMedia?.('(max-width: 970px)').matches) {
      $('#exemplo').scrollIntoView({behavior:'instant',block:'start'});
    }
  }
  answers.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{
    if(answers.hidden)return;
    stage('aula_inicio');
    const item=course[current],last=current===course.length-1;
    const correct=Number(b.dataset.option)===item.answer;
    const result=$('#ac-verdict');
    result.textContent=(correct?'Acertou! ':'Neste caso, a orientação é outra. ')+item.heading;
    $('#ac-explain').textContent=item.explanation;
    $('#ac-source').href=sources[item.answer].href;
    answers.hidden=true;
    reply.hidden=advance.hidden=false;
    next.hidden=last;
    restart.hidden=$('[data-cta="aula"]').hidden=!last;
    if(last){
      stage('aula_fim');
      $('#ac-count').textContent='Aula concluída';
    }
    result.focus({preventScroll:true});
    if (window.matchMedia?.('(max-width: 970px)').matches) {
      const bottom = advance.getBoundingClientRect().bottom;
      if (bottom > window.innerHeight - 16) advance.scrollIntoView({behavior:'instant',block:'end'});
    }
  }));
  next.addEventListener('click',()=>{if(current<course.length-1)showQuestion(current+1)});
  restart.addEventListener('click',()=>showQuestion(0));

  const form=$('#ac-form'), submit=form.querySelector('[type=submit]');
  const status=$('#ac-status'), name=$('#ac-name'), phone=$('#ac-tel');
  const fields=[name,phone];
  let busy=false, confirmed=false;
  const original=[...submit.childNodes];
  function announce(message, failed=false) {
    status.toggleAttribute('data-failed',failed);
    status.textContent=message;
  }
  function failField(field,msg) {
    announce(msg,true);
    field.setAttribute('aria-invalid','true');
    field.setAttribute('aria-describedby','ac-status');
    field.focus();
  }
  for (const field of fields) field.addEventListener('input',()=>{
    stage('form_inicio');
    field.removeAttribute('aria-invalid');
    field.removeAttribute('aria-describedby');
    if(!busy && !confirmed)announce('');
  });
  form.addEventListener('submit',async e=>{
    e.preventDefault();
    if(busy||confirmed||!form.reportValidity())return;
    const nome=name.value.trim(), whatsapp=phone.value.trim(), digits=whatsapp.replace(/\D/g,'');
    if(nome.length<2 || nome.length>120 || /[\x00-\x1f\x7f]/.test(nome))return failField(name,'Informe seu nome com pelo menos duas letras.');
    if(whatsapp.length>25 || !/^[+\d\s().-]+$/.test(whatsapp) || digits.length<10 || digits.length>15 || /^(\d)\1+$/.test(digits))
      return failField(phone,'Confira o número com DDD ou código do país. Use de 10 a 15 dígitos.');
    if(form.elements.website.value)return announce('Recarregue a página e tente novamente.',true);
    const data={nome,whatsapp,area:'Assessoria Brasil e Itália',website:'',
      mensagem:'[AIRE] (Curso AIRE e FAST IT) Quero receber pelo WhatsApp o aviso de lançamento do curso de AIRE e FAST IT da PINCIO.'};
    busy=true;
    fields.forEach(f=>f.readOnly=true);
    submit.disabled=true;
    submit.textContent='Enviando…';
    announce('Aguarde a confirmação do cadastro.');
    const controller=new AbortController(), timeout=setTimeout(()=>controller.abort(),29000);
    const conversion = window.pincioMetaConversion?.('Lead');
    try {
      const response=await fetch('/api/leads',{method:'POST',mode:'same-origin',signal:controller.signal,
        cache:'no-store',redirect:'error',credentials:conversion ? 'same-origin' : 'omit',referrer:'',referrerPolicy:'same-origin',
        headers:{'Content-Type':'application/json',...conversion?.headers},body:JSON.stringify(data)});
      if(response.status===429) {
        announce('Limite de envios atingido. Aguarde uma hora antes de tentar de novo.',true);
        stage('form_falha');return;
      }
      if(response.status===422) {
        announce('Confira seu nome e seu WhatsApp com DDD antes de enviar.',true);
        stage('form_falha');return;
      }
      const receipt=await response.json();
      if(!response.ok || receipt.ok!==true || typeof receipt.protocol!=='string' ||
          !/^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(receipt.protocol))throw Error('Protocolo inválido');
      if (response.status === 201) conversion?.track();
      confirmed=true;
      form.reset();
      form.hidden=true;
      $('#ac-form-title').textContent='Você está na lista!';
      announce('Avisaremos pelo WhatsApp quando as inscrições abrirem. Seu protocolo é '+receipt.protocol+'.');
      document.querySelectorAll('[data-cta]').forEach(a=>a.textContent='Ver minha confirmação');
      status.focus();
    } catch {
      stage('form_falha');
      announce('Ainda não foi possível confirmar o cadastro. Seus dados continuam aqui. Tente de novo sem alterar os campos para evitar duplicidade.',true);
    } finally {
      clearTimeout(timeout);busy=false;
      if(!confirmed) {
        fields.forEach(f=>f.readOnly=false);
        submit.disabled=false;
        submit.replaceChildren(...original);
      }
    }
  });
  submit.disabled=false;

  const sticky=$('.ac-sticky');
  if ('IntersectionObserver' in window) {
    const hero=$('.ac-hero'), offer=$('.ac-offer'), bottom=$('.ac-final');
    const visible=new Map();
    const observer=new IntersectionObserver(entries=>{
      for(const entry of entries)visible.set(entry.target,entry.target===hero?
        entry.boundingClientRect.bottom<=0:entry.target===offer?!entry.isIntersecting:
        entry.boundingClientRect.top>=(entry.rootBounds?.bottom??innerHeight));
      sticky.hidden=!(visible.get(hero)&&visible.get(offer)&&visible.get(bottom));
    });
    [hero,offer,bottom].forEach(node=>observer.observe(node));
  }
})();
