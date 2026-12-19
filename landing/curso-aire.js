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

