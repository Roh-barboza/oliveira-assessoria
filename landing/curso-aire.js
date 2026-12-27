(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  if (!$('.aire-course')) return;

  // Only fixed stages go to analytics. Never include answers, fields, referrers or IDs.
  const seen = new Set();
  function stage(key) {
    if (window.__pincioQA || seen.has(key)) return;
    seen.add(key);
    try {
      fetch('/api/curso/etapas/' + key, {
        method:'POST', keepalive:true, mode:'same-origin', credentials:'omit',
        redirect:'error', referrer:'', referrerPolicy:'same-origin', cache:'no-store'
      }).then(r=>{if(!r.ok) console.warn('PINCIO · Medição da aula indisponível',r.status)}).catch(()=>{});
    } catch {}
  }
  window.dataLayer ||= [];
  function event(key) {
    if (window.__pincioQA || seen.has(key)) return;
    stage(key);
    window.dataLayer.push({event:'pincio_'+key});
  }
  if (!window.__pincioQA) window.dataLayer.push({event:'pincio_aire_view'});
  document.querySelectorAll('a[href="#analise"]').forEach(link=>link.addEventListener('click',()=>{
    // Let the browser paint the form before running nonessential analytics.
    let sent=false;
    const track=()=>{
      if (sent) return;
      sent=true;
      window.removeEventListener('pagehide',track);
      stage('aviso_clique');
      event('analise_clique');
      event('interesse_assessoria');
    };
    window.addEventListener('pagehide',track,{once:true});
    requestAnimationFrame(()=>setTimeout(track,0));
  }));
  document.querySelectorAll('a[href="#previa"]').forEach(link=>link.addEventListener('click',()=>event('interesse_curso')));
  const video=$('video');
  $('.play').addEventListener('click',()=>{
    $('.play').hidden=true;
    video.hidden=false;
    video.src=video.dataset.src;
    video.focus({preventScroll:true});
    video.play().catch(()=>{ /* Native controls remain available. */ });
  },{once:true});
  video.addEventListener('play',()=>event('interesse_curso'),{once:true});

  const cases=[
    ['Inscrita','Desatualizado','Associada',1,$('.advice p').textContent],
    ['Inscrita','Atualizado','Associada',-1,'Giulia conferiu o endereço e os dados pessoais. Neste exemplo, não há divergências. Se algo mudar, ela deve comunicar ao consulado.'],
    ['Já inscrita','A conferir','Sem associação',2,'A conta é nova, mas Giulia já está inscrita. Em São Paulo, ela deve abrir Anagrafe consolare e AIRE e escolher “Visualizzare la propria scheda anagrafica”.'],
    ['Não solicitada','A informar','Conta criada',0,'Giulia criou a conta e ainda não pediu a inscrição. O primeiro passo é conferir a sede que atende seu endereço e a lista de documentos.'],
    ['Inscrita','Atualizado','Nome divergente',2,'O sobrenome na conta de Giulia está diferente do registro italiano. Ela precisa conferir a grafia e consultar a sede sobre a correção.']
  ];
  const scenario=$('#scenario');
  function selectCase(index) {
    const n=(index+cases.length)%cases.length;
    scenario.selectedIndex=n;
    const item=cases[n];
    document.querySelectorAll('.sample .row b').forEach((el,i)=>{
      el.textContent=item[i];
      el.classList.toggle('warning',i===item[3]);
    });
    $('.advice p').textContent=item[4];
    $('.pager span').textContent='0'+(n+1)+' / 05';
    event('ficha_interacao');
  }
  scenario.addEventListener('change',()=>selectCase(scenario.selectedIndex));
  document.querySelectorAll('.pager button').forEach((button,i)=>button.addEventListener('click',()=>selectCase(scenario.selectedIndex+(i?1:-1))));

  const KEY='pincio-exit-curso';
  let shown=false;
  try {shown=sessionStorage.getItem(KEY)==='1'} catch {}
  function suppressExit(){
    shown=true;
    try {sessionStorage.setItem(KEY,'1')} catch {}
  }

  // Clique no checkout Hotmart: sem preço na página nem no evento.
  const products={'curso-aire':'Curso AIRE na Prática','ebook-aire':'Guia AIRE na Prática (PDF)'};
  let checkoutClicked=false;
  document.querySelectorAll('[data-checkout]').forEach(link=>link.addEventListener('click',e=>{
    if (window.__pincioQA) {e.preventDefault();return;}
    const id=link.dataset.checkout, name=products[id]||id;
    checkoutClicked=true;
    suppressExit();
    event('interesse_curso');
    if($('#ac-exit').open) $('#ac-exit').close();
    stage('checkout_'+(id==='curso-aire'?'curso':'ebook'));
    const conversion=window.pincioMetaConversion?.('InitiateCheckout',
      {content_ids:[id],content_name:name,content_type:'product',currency:'BRL'});
    window.dataLayer=window.dataLayer||[];
    window.dataLayer.push({event:'begin_checkout',...(conversion?{event_id:conversion.id}:{}),ecommerce:{currency:'BRL',items:[{item_id:id,item_name:name}]}});
    window.dataLayer.push({event:'pincio_checkout_click',...(conversion?{event_id:conversion.id}:{}),produto:id,destino:'hotmart'});
    if(conversion){
      fetch('/api/meta/checkout',{method:'POST',headers:{...conversion.headers,'X-Pincio-Meta-Product':id},mode:'same-origin',
        credentials:'same-origin',redirect:'error',keepalive:true}).catch(()=>{});
      conversion.track();
    }
  }));

  const course = [
    {
      title:$('#aula-titulo').textContent,
      text:$('#ac-case').textContent,
      answer:1,
      heading:'Confira a associação da conta.',
      explanation:'Se você já tem cadastro, confira a grafia do nome italiano. No FAST IT, entre em Anagrafe consolare e AIRE e escolha “Visualizzare la propria scheda anagrafica” para ver sua ficha e solicitar a associação quando necessário.'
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
  function openFromHash() {
    if(location.hash==='#exemplo') $('#exemplo').open=true;
  }
  window.addEventListener('hashchange',openFromHash);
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
  const country=$('#country'), service=$('#service');
  const fields=[name,phone,country,service];
  const query=new URLSearchParams(location.search);
  const attribution=['utm_source','utm_medium','utm_campaign','utm_id','utm_content','utm_term','campanha','campaign']
    .flatMap(key=>{
      const value=query.get(key)?.trim();
      return value && /^[\p{L}\p{N} ._~+-]{1,100}$/u.test(value) ? [key+'='+value] : [];
    });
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
    event('form_inicio');
    field.removeAttribute('aria-invalid');
    field.removeAttribute('aria-describedby');
    if(!busy && !confirmed)announce('');
  });
  form.addEventListener('submit',async e=>{
    e.preventDefault();
    if(window.__pincioQA)return announce("Modo QA: nenhum dado foi enviado. Use homologação para testar a integração.");
    if(busy||confirmed||!form.reportValidity())return;
    const nome=name.value.trim(), whatsapp=phone.value.trim(), digits=whatsapp.replace(/\D/g,'');
    if(nome.length<2 || nome.length>120 || /[\x00-\x1f\x7f]/.test(nome))return failField(name,'Informe seu nome com pelo menos duas letras.');
    if(whatsapp.length>25 || !/^[+\d\s().-]+$/.test(whatsapp) || digits.length<10 || digits.length>15 || /^(\d)\1+$/.test(digits))
      return failField(phone,'Confira o número com DDD ou código do país. Use de 10 a 15 dígitos.');
    if(form.elements.website.value)return announce('Recarregue a página e tente novamente.',true);
    const pais=country.value.trim();
    if(!/^[\p{L}][\p{L} .’'-]{1,63}$/u.test(pais))return failField(country,'Informe o país onde você mora.');
    const servico=service.value;
    const data={nome,whatsapp,area:'Assessoria Brasil e Itália',website:'',
      mensagem:['[AIRE] (Assessoria e curso AIRE) Solicito a análise gratuita do meu AIRE.',servico,'País: '+pais,'Origem: site','Página: /curso-aire',...attribution].join(' | ')};
    busy=true;
    fields.forEach(f=>f.disabled=true);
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
      if (response.status === 201) {
        window.dataLayer.push({event:'generate_lead',servico:'aire',...(conversion?{event_id:conversion.id}:{})});
        conversion?.track();
      }
      suppressExit();
      confirmed=true;
      form.reset();
      form.hidden=true;
      $('#ac-form-title').textContent='Recebido!';
      announce('Recebemos seu pedido de análise. A equipe da PINCIO entrará em contato. Seu protocolo é '+receipt.protocol+'.');
      // Botão WhatsApp na tela de sucesso (aparece quando o número for
      // configurado em whatsapp-cta.js; sem número, não renderiza nada).
      window.pincioWhatsAppCTA?.({anchor:status,nome,servico:'análise gratuita do AIRE — '+servico,protocolo:receipt.protocol});
      document.querySelectorAll('a[href="#analise"]').forEach(a=>a.textContent='Ver minha confirmação');
      status.focus();
    } catch {
      stage('form_falha');
      announce('Ainda não foi possível confirmar o cadastro. Seus dados continuam aqui. Tente de novo sem alterar os campos para evitar duplicidade.',true);
    } finally {
      clearTimeout(timeout);busy=false;
      if(!confirmed) {
        fields.forEach(f=>f.disabled=false);
        submit.disabled=false;
        submit.replaceChildren(...original);
      }
    }
  });
  submit.disabled=false;

  const sticky=$('.ac-sticky');
  if ('IntersectionObserver' in window) {
    const io=new IntersectionObserver(entries=>{
      for (const {target,isIntersecting} of entries) if(isIntersecting){
        target.classList.add('ac-in');
        io.unobserve(target);
      }
    },{rootMargin:'0px 0px 60px'});
    document.querySelectorAll('.space h2,.steps li,.photo,.deadline,.sample').forEach(node=>{
      node.classList.add('ac-reveal');
      io.observe(node);
    });

    const hero=$('.ac-hero'), formSection=$('#analise'), final=$('.final');
    const inView=new Map();
    const blockers=[hero,formSection,final,$('.site-footer'),$('#previa'),$('.sample'),$('.risk-action')];
    const observer=new IntersectionObserver(entries=>{
      for (const entry of entries) inView.set(entry.target,entry.isIntersecting);
      sticky.hidden=blockers.some(el=>inView.get(el));
    });
    blockers.forEach(node=>observer.observe(node));
  }

  // Captura de e-mail p/ remarketing (popup de saída): consentimento explícito,
  // sem preço, sem enviar o e-mail para analytics.
  const emailForm=$('#ac-email-form');
  if (emailForm) {
    const emailInput=$('#ac-email-input'), consent=$('#ac-email-consent'),
      emailStatus=$('#ac-email-status'), emailBtn=emailForm.querySelector('[type=submit]');
    let emailBusy=false, emailDone=false;
    emailForm.addEventListener('submit',async e=>{
      e.preventDefault();
      if(window.__pincioQA){emailStatus.textContent="Modo QA: nenhum e-mail foi cadastrado.";return;}
      if(emailBusy||emailDone)return;
      const email=emailInput.value.trim();
      if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)){
        emailStatus.textContent='Confira seu e-mail.';emailInput.focus();return;
      }
      if(!consent.checked){
        emailStatus.textContent='Marque a autorização para a gente poder te enviar.';consent.focus();return;
      }
      if(emailForm.elements.website.value)return;
      emailBusy=true;emailBtn.disabled=true;emailBtn.textContent='Enviando…';
      emailStatus.textContent='';
      try{
        const response=await fetch('/api/emails',{method:'POST',mode:'same-origin',cache:'no-store',
          redirect:'error',credentials:'omit',referrer:'',referrerPolicy:'same-origin',
          headers:{'Content-Type':'application/json'},
          body:JSON.stringify({email,origem:'popup_saida_curso',consentimento:true,website:''})});
        if(response.status===429){emailStatus.textContent='Limite de envios atingido. Tente de novo mais tarde.';return;}
        if(!response.ok)throw Error('falha');
        const receipt=await response.json();
        if(receipt.ok!==true)throw Error('falha');
        emailDone=true;
        if(response.status===201){
          stage('email_captura');
          window.dataLayer.push({event:'pincio_email_capture',origem:'popup_saida_curso'});
        }
        emailForm.reset();
        emailStatus.textContent='Pronto! Você entrou na lista. Pode descadastrar quando quiser.';
        emailBtn.textContent='Recebido ✓';
      }catch{
        emailStatus.textContent='Não foi possível cadastrar agora. Tente de novo em instantes.';
      }finally{
        emailBusy=false;
        if(!emailDone){emailBtn.disabled=false;emailBtn.textContent='Quero receber';}
      }
    });
  }

  // Retenção de saída: oferece o curso a quem vai sair sem contratar.
  const exitBox=$('#ac-exit');
  exitBox.querySelector('.ac-exit-alt a').addEventListener('click',()=>event('interesse_assessoria'));
  const armedAt=Date.now()+8000;
  function showExit() {
    if(shown || checkoutClicked || confirmed || busy || seen.has('form_inicio') ||
        Date.now()<armedAt || !video.paused || $('.main-nav.open') || $('form:focus-within')) return;
    suppressExit();
    exitBox.showModal();
    stage('retencao_saida');
  }
  exitBox.querySelectorAll('[data-exit-close]').forEach(node=>node.addEventListener('click',()=>exitBox.close()));
  exitBox.addEventListener('click',e=>{
    if(e.target!==exitBox)return;
    const rect=exitBox.getBoundingClientRect();
    if(e.clientX<rect.left || e.clientX>rect.right || e.clientY<rect.top || e.clientY>rect.bottom)exitBox.close();
  });
  if (matchMedia('(pointer:fine)').matches) {
    document.documentElement.addEventListener('mouseleave',e=>{if(e.clientY<=0) showExit()});
  } else {
    // Apenas gesto do visitante. Âncoras, teclado e rolagem programática não armam a saída.
    let startY=0, startTime=0;
    document.addEventListener('touchstart',e=>{
      startY=scrollY;
      startTime=performance.now();
    },{passive:true});
    document.addEventListener('touchend',()=>{
      const distance=startY-scrollY;
      if(startY>innerHeight*2 && distance>160 && distance/(performance.now()-startTime)>1.2)showExit();
    },{passive:true});
  }
})();
