const q=(label,options)=>({label,options});
const opt=(label,advice,priority=0)=>({label,advice,priority});
export const catalog={
passport:{name:'Passaporte italiano',path:'/servicos/passaporte-italiano.html',source:'https://conssanpaolo.esteri.it/pt/servizi-consolari-e-visti/servizi-per-il-cittadino-italiano/passaporti/',questions:[
q('Qual é seu objetivo?',[opt('Renovar passaporte','Separe o passaporte anterior e confira os dados que constam nele.'),opt('Primeira emissão','A PINCIO pode apoiar a organização documental da primeira emissão, não o agendamento.'),opt('Perda, roubo ou documento danificado','Consulte o procedimento específico da representação competente para perda, roubo ou dano.',2)]),
q('A cidadania italiana já foi reconhecida?',[opt('Sim','Tenha à mão a confirmação do reconhecimento.'),opt('Ainda não','Antes do passaporte, esclareça a situação do reconhecimento da cidadania com o órgão competente.',3),opt('Não tenho certeza','Confirme o reconhecimento formal antes de iniciar uma solicitação de passaporte.',2)]),
q('Como está seu cadastro consular?',[opt('Atualizado','Confira se endereço e estado civil continuam corretos.'),opt('Mudou endereço ou estado civil','Priorize verificar AIRE e registro civil; atualizações podem interferir no pedido.',3),opt('Não sei / está pendente','Consulte a ficha e as solicitações no FAST IT; confirme as condições do consulado.',2)]),
q('Existe uma viagem prevista?',[opt('Sim, nas próximas semanas','Confira as orientações oficiais antes de assumir compromissos de viagem; não há garantia de emissão ou vaga.',2),opt('Sim, mais adiante','Planeje a conferência documental antes de comprar passagens.'),opt('Não','Você pode organizar a documentação sem depender de uma data de viagem.')])]},
aire:{name:'AIRE',path:'/servicos/aire.html',source:'https://conssanpaolo.esteri.it/pt/servizi-consolari-e-visti/servizi-per-il-cittadino-italiano/anagrafe-degli-italiani-residenti-allestero-aire/',questions:[
q('O que precisa resolver?',[opt('Primeira inscrição','Verifique se já existe registro consular e como foi feito o reconhecimento da cidadania.'),opt('Mudança de endereço no mesmo consulado','Compare o endereço atual com a ficha consular e separe um comprovante recente.'),opt('Mudança de país ou circunscrição','Identifique o consulado competente pelo endereço atual antes de iniciar nova solicitação.',2),opt('Acompanhar ou corrigir pedido','Confira o status e as mensagens do pedido existente antes de abrir outro.',2)]),
q('Qual sua situação no FAST IT?',[opt('Acesso e ficha disponíveis','Revise a ficha e as solicitações existentes.'),opt('Acesso, mas não vejo a ficha','Confira se a conta foi associada à ficha já existente; não crie cadastros duplicados.',2),opt('Sem acesso / não tenho conta','Priorize orientação de acesso ao FAST IT; mantenha senha e códigos sob seu controle.',2)]),
q('Tem comprovante de residência compatível com seu endereço?',[opt('Sim, em meu nome','Separe o comprovante e confira aceitação pela representação competente.'),opt('Está em nome de outra pessoa','Confirme quais alternativas e declarações o consulado aceita antes de enviar.',2),opt('Ainda não','Providencie um comprovante aceito pelo consulado competente.',2)]),
q('O cadastro de estado civil está atualizado?',[opt('Sim','Confira se a ficha reflete os últimos eventos.'),opt('Há casamento ou divórcio não registrado','Verifique o procedimento de registro civil separadamente.',2),opt('Não sei','Confirme as informações da ficha antes de encaminhar documentos.',1)])]},
fastit:{name:'Fast It',path:'/servicos/fast-it.html',source:'https://consriodejaneiro.esteri.it/br/chi-siamo/la-rete-consolare/portale-fast-it/',questions:[
q('Qual dificuldade você enfrenta?',[opt('Criar conta ou acessar','Use apenas o portal oficial; não compartilhe senha nem códigos de autenticação.'),opt('Não consigo visualizar ou associar a ficha','Confirme se já existe ficha consular e confira a associação no portal.',2),opt('Pedido com erro ou devolvido','Leia a mensagem específica do pedido antes de criar outro.',3),opt('Quero aprender a usar','Comece pelo acesso e pela consulta da ficha, depois identifique o serviço desejado.')]),
q('Você consegue entrar na sua conta?',[opt('Sim','Confira o painel de solicitações e a ficha.'),opt('Esqueci senha ou e-mail','Use os meios oficiais de recuperação de acesso; não envie credenciais à PINCIO.',2),opt('Nunca criei conta','Confira instruções de registro e ativação do portal oficial.',1)]),
q('Já tem cidadania reconhecida?',[opt('Sim','Tenha a confirmação de reconhecimento disponível para localizar a ficha.'),opt('Não ou não sei','Confirme sua situação antes de tratar o portal como prova de cidadania.',2)]),
q('Há uma solicitação em andamento?',[opt('Sim','Anote o tipo e status do pedido e preserve a mensagem original do consulado.'),opt('Não','Identifique a finalidade antes de abrir uma solicitação.'),opt('Não sei','Consulte o histórico para evitar duplicidades.',1)])]},
pasta:{name:'Montagem de pasta para processos',path:'/servicos/montagem-pasta-processual.html',source:'https://www.esteri.it/it/servizi-consolari-e-visti/italiani-all-estero/cittadinanza/',questions:[
q('Em qual fase está?',[opt('Pesquisando a família','Comece por uma árvore genealógica simples, geração por geração, e identifique as certidões existentes.'),opt('Já reuni algumas certidões','Organize um índice por geração e marque certidões faltantes.'),opt('Pasta quase pronta','Faça conferência cruzada de nomes, datas, filiação e local dos registros.'),opt('Recebi uma exigência','Separe a exigência exata e identifique o documento afetado.',3)]),
q('Existem divergências entre os registros?',[opt('Sim','Liste as divergências sem alterar documentos; a equipe pode indicar o que precisa de avaliação especializada.',2),opt('Não percebi','Compare nomes, datas e filiação em certidões de cada geração.'),opt('Ainda não conferi','Faça uma conferência antes de contratar traduções ou apostilas.',2)]),
q('Já conhece a via do procedimento e a orientação atual do órgão?',[opt('Sim','Confirme se o índice e formatos correspondem à orientação vigente dessa via.'),opt('Não / tenho dúvidas','Verifique a via e as regras atuais com o órgão ou profissional habilitado. A pasta não confirma direito à cidadania.',3)]),
q('Os documentos já estão traduzidos ou apostilados?',[opt('Sim, alguns ou todos','Confira validade e aceitação dos documentos antes de reaproveitá-los.'),opt('Ainda não','Não contrate traduções ou apostilas antes de confirmar a lista e o formato necessários.'),opt('Não sei','Faça inventário do que já foi emitido e de cada etapa.',1)])]},
civil:{name:'Estado civil',path:'/servicos/estado-civil.html',source:'https://conssanpaolo.esteri.it/pt/servizi-consolari-e-visti/servizi-per-il-cittadino-italiano/stato-civile/informacoes-importantes-ler-atentamente-antes-de-enviar-documentos/',questions:[
q('Qual evento precisa atualizar?',[opt('Casamento','Separe a certidão de casamento e confira o formato aceito pelo órgão responsável.'),opt('Divórcio','Identifique como o divórcio foi formalizado e as peças disponíveis; o checklist depende do caso.',2),opt('Casamento e divórcio','Organize cada evento em ordem cronológica e confira registros anteriores.',2),opt('Outro evento ou tenho dúvidas','Identifique o evento; a equipe confirma se a PINCIO atende esse procedimento.',1)]),
q('A cidadania já foi reconhecida?',[opt('Sim','Confirme o cadastro consular e o local responsável.'),opt('Não ou não sei','Confirme a situação de reconhecimento antes de solicitar atualização italiana.',2)]),
q('O AIRE está atualizado?',[opt('Sim','Confira endereço e consulado atual.'),opt('Não ou não sei','Verifique a situação do cadastro com a representação competente antes de remeter certidões.',3)]),
q('Você já tem os documentos do evento?',[opt('Sim','Confira formato, emissão, tradução e apostila conforme instruções específicas do consulado.'),opt('Alguns / nenhum','Faça lista dos documentos existentes e pendentes antes de encomendar serviços.',2),opt('Há divergência ou pendência judicial','Separe a divergência ou decisão para avaliação individual; não é possível definir aceitação automaticamente.',3)])]},
ir:{name:'Imposto de Renda',path:'/imposto-de-renda.html',source:'https://www.gov.br/receitafederal/pt-br/assuntos/meu-imposto-de-renda/preenchimento/declaracao-pre-preenchida',questions:[
q('O que você quer organizar?',[opt('Documentos para a declaração','Reúna informes, comprovantes e a declaração anterior, se houver.'),opt('Declaração já entregue / pendência','Consulte a situação no Meu Imposto de Renda e separe o aviso oficial; não pague cobranças por links desconhecidos.',2),opt('Não sei se preciso declarar','Consulte as regras do ano-calendário vigente ou um contador. O questionário não determina obrigatoriedade.',2)]),
q('Você já reuniu os informes e comprovantes?',[opt('Sim','Confira se os documentos correspondem ao ano-calendário em questão.'),opt('Parcialmente','Liste os informes e comprovantes que faltam; compare com as fontes pagadoras.'),opt('Ainda não','Crie uma pasta por tipo de documento e reúna os comprovantes antes do preenchimento.',2)]),
q('Tem acesso aos canais oficiais?',[opt('Sim','Confira a situação e os dados diretamente na Receita Federal; revise mesmo a pré-preenchida.'),opt('Não ou não sei','Use os canais oficiais para recuperar acesso; nunca envie senha gov.br.',2)])]},
admin:{name:'Processo administrativo',path:'/servicos/processos-administrativos.html',source:'https://www.gov.br/pt-br',questions:[
q('Em qual etapa está?',[opt('Quero iniciar um pedido','Identifique o órgão, o procedimento oficial e o canal de protocolo.'),opt('Pedido já protocolado','Guarde o comprovante e consulte o andamento no órgão original.'),opt('Recebi uma exigência ou notificação','Separe a notificação integral, verifique o prazo informado pelo órgão e procure orientação individual.',3),opt('Não sei por onde começar','Identifique o assunto e o órgão responsável; a equipe verifica se o escopo é administrativo ou documental.',1)]),
q('Você sabe qual órgão é responsável?',[opt('Sim','Confira as instruções oficiais para esse serviço.'),opt('Não / tenho dúvidas','Identifique o órgão competente antes de preencher ou pagar qualquer solicitação.',2)]),
q('Existe prazo informado em documento oficial?',[opt('Sim, está próximo','Confirme o prazo diretamente com o órgão e procure orientação sem demora; não espere a resposta da pré-análise.',3),opt('Sim, ainda há tempo','Organize o documento e confirme como acompanhar o prazo.'),opt('Não sei / não existe','Verifique se há prazo antes de concluir que pode aguardar.',1)])]},
unsure:{name:'Não sei qual serviço preciso',path:'/servicos.html',source:'https://www.gov.br/pt-br',questions:[
q('Qual assunto mais se aproxima?',[opt('Documentos ou cadastro italiano','Comece pelo cadastro AIRE, acesso FAST IT ou organização de certidões; escolha o serviço específico para aprofundar.'),opt('Passaporte italiano','Verifique reconhecimento da cidadania, cadastro e se é primeira emissão ou renovação.'),opt('Imposto de Renda ou demanda brasileira','Identifique se precisa organizar declaração ou documentos para um órgão brasileiro.'),opt('Outro assunto','A equipe precisa identificar se a demanda está dentro do escopo da PINCIO.',2)]),
q('Em qual etapa está?',[opt('Ainda vou começar','Reúna somente uma lista dos documentos que já possui.'),opt('Já existe pedido','Preserve o comprovante e o andamento oficial.'),opt('Recebi uma pendência','Separe o teor da exigência e confira seu prazo diretamente com o órgão.',3)]),
q('O que precisa agora?',[opt('Entender o próximo passo','Use este resumo para uma conversa inicial com a equipe.'),opt('Organizar documentos','Faça um inventário dos registros que tem e do que falta.'),opt('Tenho prazo urgente','Confirme o prazo oficial e busque avaliação humana, sem depender do resultado automático.',3)])]}
};
export function evaluate(key,answers){
 const service=Object.hasOwn(catalog,key)?catalog[key]:null;
 if(!service||!Array.isArray(answers)||answers.length!==service.questions.length||answers.some((a,i)=>!Number.isInteger(a)||a<0||a>=service.questions[i].options.length))throw new Error('invalid answers');
 const picked=answers.map((a,i)=>service.questions[i].options[a]);
 const priority=Math.max(...picked.map(o=>o.priority));
 const status=priority>=3?'orientacao_prioritaria':priority>=2?'pendencias_a_conferir':'organizacao_inicial';
 return {status,title:priority>=3?'Há pontos que merecem atenção antes de avançar':priority>=2?'Seu caso tem pontos a conferir':'Você já tem um ponto de partida',steps:picked.slice().sort((a,b)=>b.priority-a.priority).map(o=>o.advice),answers:picked.map(o=>o.label)};
}
const css=`:root{color-scheme:light;--green:#103c32;--ink:#102a24;--gold:#eace8c;--gold-dark:#927032;--cream:#f5f2e9;--muted:#54625b;--border:#e1e1d7}
*{box-sizing:border-box}
[hidden]{display:none!important}
html{scroll-behavior:smooth}
body{margin:0;background:var(--cream);color:var(--ink);font:16px/1.48 system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
a{color:var(--green)}
header{background:#092a24;border-bottom:1px solid #eace8c30;color:#fff}
.header-inner{max-width:1440px;margin:0 auto;padding:18px clamp(18px,4.4vw,64px);display:flex;align-items:center;justify-content:space-between;gap:18px}
.brand{color:#fdf8ed;text-decoration:none;line-height:1;display:inline-flex;flex-direction:column;gap:6px}
.brand strong{font:700 28px/1 Georgia,serif;letter-spacing:.13em}
.brand small{font:650 8px/1.2 system-ui,sans-serif;letter-spacing:.17em;color:#e9ce91}
.header-link{color:#eace8c;text-decoration:none;font-size:13px;font-weight:700;border:1px solid #d0b16a66;border-radius:7px;padding:9px 14px;white-space:nowrap}
.header-link:hover{background:#eace8c;color:#092a24}
main{max-width:1440px;margin:0 auto;padding:clamp(22px,3.2vw,48px) clamp(16px,4.4vw,64px) 30px}
.layout{display:grid;grid-template-columns:minmax(0,.87fr) minmax(0,1.25fr);gap:clamp(16px,2.4vw,34px);align-items:start}
.hero{position:relative;overflow:hidden;isolation:isolate;min-height:620px;padding:clamp(26px,3.2vw,48px);background:#092a24 url('/assets/pincio-mundo-1200.avif') 57% center/cover no-repeat;color:#fff;border-radius:18px;display:flex;flex-direction:column;justify-content:space-between;box-shadow:0 12px 36px #052c2026}
.hero:before{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(180deg,#06241fdd 0%,#092c26e8 34%,#0a3026b3 60%,#05251f37 100%),linear-gradient(90deg,#061c18c9,#0c312a0d)}
.hero .eyebrow{display:inline-flex;align-items:center;gap:8px;color:#f2d998;letter-spacing:.11em;font-size:12px;font-weight:800;text-transform:uppercase;margin:0 0 18px}
.eyebrow:before{content:"";display:inline-block;width:20px;height:2px;background:#eace8c}
h1{font:600 clamp(38px,4vw,64px)/1.04 Georgia,"Times New Roman",serif;letter-spacing:-.035em;margin:0 0 21px;color:#fff}
h1 em{color:#f5d897;font-weight:500}
.intro{font-size:clamp(15px,1.25vw,18px);line-height:1.55;color:#f2eee5;max-width:420px;margin:0 0 24px}
.benefits{list-style:none;padding:0;margin:0;display:grid;gap:12px;color:#fbf7ef;font-size:15px}
.benefits li{display:flex;align-items:center;gap:10px;margin:0}
.tick{display:inline-flex;flex:none;align-items:center;justify-content:center;border-radius:50%;width:22px;height:22px;border:1px solid #eace8c;color:#eace8c;font-size:14px;font-weight:700}
.hero-bottom{margin:clamp(34px,5vw,80px) 0 0;padding-top:20px;border-top:1px solid #eace8c55;display:flex;gap:10px;align-items:center;font-size:13px;font-weight:600;color:#fff}
.hero-bottom span{display:block;width:20px;height:3px;background:#eace8c;flex:none}
.panel{min-width:0;background:#fff;border:1px solid #e1e1d5;border-radius:18px;padding:clamp(22px,3vw,39px);box-shadow:0 12px 42px #1d3c2410;scroll-margin:16px}
.panel h2{font:600 clamp(29px,2.8vw,39px)/1.14 Georgia,"Times New Roman",serif;letter-spacing:-.035em;color:#103c32;margin:0 0 10px}
.panel-lead{margin:0 0 18px;color:var(--muted);font-size:14px}
.service-field{border:none;padding:0;margin:0;min-width:0}
.sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
.service-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:9px}
.service-card{position:relative;display:flex;align-items:center;gap:10px;min-width:0;min-height:73px;padding:11px 12px;border:1px solid #d8ded7;background:#fafbf9;border-radius:10px;cursor:pointer;margin:0;transition:background .15s,border-color .15s,box-shadow .15s}
.service-card:hover{border-color:#829e8c;background:#f3f7f2}
.service-card:has(input:checked){border-color:var(--green);background:#eaf2eb;box-shadow:0 0 0 1.5px var(--green)}
.service-card:has(input:focus-visible),.choice:has(input:focus-visible){outline:3px solid #b68c41;outline-offset:3px}
.service-card input{position:absolute;width:1px;height:1px;opacity:0;inset:auto 8px auto auto}
.radio-dot{width:17px;height:17px;border:1.5px solid #9aa8a0;border-radius:50%;flex:none;display:grid;place-items:center;margin-left:auto}
.service-card:has(input:checked) .radio-dot{border-color:var(--green);border-width:5px;background:white}
.service-copy{display:flex;flex-direction:column;gap:3px;min-width:0}
.service-copy strong{font-size:14px;line-height:1.22;font-weight:750;color:#153a2b;overflow-wrap:anywhere}
.service-copy small{font-size:11.5px;line-height:1.3;color:#59655d;font-weight:450}
.error{color:#a22625;font-weight:600;font-size:14px;margin:9px 0 0}
.start-actions{margin:18px 0 8px}
button,.action{min-height:46px;border:0;border-radius:8px;padding:13px 19px;font:700 15px system-ui,sans-serif;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:10px;text-decoration:none;background:var(--green);color:#fff;margin:0;transition:background .15s,transform .15s}
button:hover,.action:hover{background:#1c5544}
button:active,.action:active{transform:translateY(1px)}
.primary{width:100%;min-height:53px;background:#eace8c;color:#102a24;display:flex;justify-content:center;box-shadow:0 3px 0 #b3914b;letter-spacing:.005em}
.primary:hover{background:#f0dba4}
.arrow{font-size:21px;line-height:1}
.sub{background:#fff;color:var(--green);border:1px solid #aab9ac;box-shadow:none}
.sub:hover{background:#eaf2eb}
.check{display:flex;align-items:flex-start;gap:9px;font-size:12px;font-weight:400;color:#4e5b54;line-height:1.45;margin:13px 0}
.check input{margin:3px 0 0;accent-color:var(--green);width:15px;height:15px;flex:none}
.muted,small{font-size:12px;color:var(--muted);line-height:1.5}
.privacy-note{margin:8px 0 0;max-width:560px}
.direct{font-size:13px;color:#41564d;display:inline-block;margin:18px 0 0;text-underline-offset:3px}
.quiz-head{font-size:13px;font-weight:700;color:#416253;margin:0 0 10px;display:flex;align-items:center;justify-content:space-between;gap:12px}
progress{display:block;width:100%;height:10px;appearance:none;border:0;border-radius:10px;overflow:hidden;background:#e7ede7;margin:0 0 22px;accent-color:#997132}
progress::-webkit-progress-bar{background:#e7ede7}
progress::-webkit-progress-value{background:linear-gradient(90deg,#dab86e,#aa803a);border-radius:10px}
progress::-moz-progress-bar{background:#b99246;border-radius:10px}
#choices{border:none;padding:0;margin:0 0 24px;min-width:0}
#choices legend{font:600 clamp(24px,2.2vw,31px)/1.18 Georgia,serif;margin-bottom:15px;color:#103c32}
.choice{display:flex;align-items:center;border:1px solid #d5ddd5;background:#f9fbf8;border-radius:10px;padding:16px;gap:12px;font-weight:600;cursor:pointer;margin:9px 0;transition:background .15s,border-color .15s}
.choice:hover{border-color:#829e8c}
.choice:has(input:checked){border-color:var(--green);background:#eaf2eb;box-shadow:0 0 0 1px var(--green)}
.choice input{accent-color:var(--green);width:20px;height:20px;flex:none;margin:0}
.nav-actions{display:grid;grid-template-columns:auto 1fr;gap:10px;align-items:center}
.result-summary{padding:22px 0 20px}
.step{font-size:13px;font-weight:750;color:#315747;margin:0 0 8px}
#result-status{display:inline-flex;background:#e9f1e8;color:#22523a;padding:6px 12px;border-radius:999px;font-size:12px;font-weight:750;margin:0 0 14px}
#result[data-status="pendencias_a_conferir"] #result-status,#result[data-status="orientacao_prioritaria"] #result-status{background:#f5e8ca;color:#72531d}
.result-summary>p{margin:8px 0 14px;color:var(--muted)}
#steps{list-style:none;counter-reset:step;padding:0;display:grid;gap:9px;margin:16px 0}
#steps li{counter-increment:step;display:flex;align-items:flex-start;gap:12px;background:#f5f8f4;border:1px solid #e0e8df;padding:14px;border-radius:10px;margin:0;font-size:14px}
#steps li:before{content:counter(step);width:27px;height:27px;display:grid;place-items:center;background:#e4eee2;color:#164031;border-radius:50%;font-size:12px;font-weight:750;flex:none}
.notice{font-size:12px;border-left:3px solid #b38b4c;padding:11px 13px;background:#fbf7ed;color:#554b37;margin:15px 0}
.result-links{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:14px 0}
.result-links .sub{font-size:13px}
#copy-status{font-size:13px;color:var(--green);margin:0}
#copy-status:empty,#contact-status:empty{display:none}
.contact-box{margin-top:18px;padding:clamp(16px,2vw,25px);background:#f0f4ec;border:1px solid #d5e1d1;border-radius:13px}
.contact-box h2{font-size:26px}
.contact-box p{margin:0 0 15px;font-size:14px;color:#4c5d52}
.contact-fields{display:grid;grid-template-columns:1fr 1fr;gap:11px}
.contact-fields label{display:block;font-size:13px;font-weight:700;color:#173d2e;margin:0 0 5px}
.contact-fields input{width:100%;min-width:0;padding:12px;border:1px solid #b3c1b5;border-radius:7px;background:#fff;color:#172b22;font:inherit;min-height:44px}
#contact .check{margin:14px 0}
#send{width:100%}
#direct-wa{width:100%;margin-bottom:13px}
.status{margin:12px 0 0!important;font-weight:650;color:var(--green)!important}
#secondary{margin:16px 0 0;font-size:13px}
button:disabled{opacity:.6;cursor:not-allowed}
:focus-visible{outline:3px solid #b68c41;outline-offset:3px}
footer{border-top:1px solid #dfdfd4;text-align:center;font-size:12px;color:#59655d;padding:20px 16px;margin-top:4px}
footer a{color:#3b5348}
@media(min-width:1000px){body[data-stage="quiz"] .panel,body[data-stage="result"] .panel{min-height:440px}}
@media(max-width:900px){.layout{grid-template-columns:1fr;gap:16px}.hero{min-height:0;padding:28px;max-width:none;background-position:center 53%}.hero:before{background:linear-gradient(90deg,#06241ff2,#092c26c9 60%,#092c2655),linear-gradient(0deg,#092c2677,transparent)}h1{font-size:clamp(36px,6.8vw,56px);max-width:600px;margin:0 0 14px}.hero .eyebrow{margin-bottom:12px}.intro{margin-bottom:17px;max-width:570px}.benefits{display:flex;gap:16px;flex-wrap:wrap;font-size:13px}.hero-bottom{margin:21px 0 0;padding-top:12px}.panel{padding:25px}body[data-stage="quiz"] .hero,body[data-stage="result"] .hero{display:none}}
@media(max-width:480px){main{padding:13px 12px 20px}.header-inner{padding:14px 14px}.brand strong{font-size:23px}.brand small{font-size:7px}.header-link{font-size:11px;padding:8px 10px}.hero{border-radius:13px;padding:22px 19px;background-position:58% center}h1{font-size:37px}.hero .eyebrow{font-size:10px}.intro{font-size:14px;margin-bottom:15px}.benefits{display:grid;gap:8px;font-size:12px}.tick{width:18px;height:18px;font-size:12px}.hero-bottom{margin:17px 0 0;padding-top:10px;font-size:11px}.panel{padding:18px 14px;border-radius:13px}.panel h2{font-size:28px}.panel-lead{font-size:13px;margin-bottom:14px}.service-grid{gap:7px}.service-card{padding:10px 8px;min-height:78px;gap:5px;align-items:flex-start}.service-copy strong{font-size:13px}.service-copy small{font-size:11px}.radio-dot{width:14px;height:14px;margin-top:2px}.service-card:has(input:checked) .radio-dot{border-width:4px}.start-actions{margin-top:14px}.contact-fields{grid-template-columns:1fr}.check{font-size:11.5px}.nav-actions{grid-template-columns:1fr 1.8fr}.result-links>button{flex:1}.contact-box{padding:14px}#steps li{padding:12px}.direct{font-size:12px}}
@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}*,*:before,*:after{transition:none!important}}

.brand-dot{color:#eace8c}
`;
const html=`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Análise gratuita personalizada | PINCIO Assessoria</title><meta name="description" content="Responda a 3 ou 4 perguntas e descubra os próximos passos para organizar suas demandas no Brasil e na Itália. Gratuito e sem compromisso."><link rel="canonical" href="https://pincioassessoria.com.br/analise-gratuita"><link rel="stylesheet" href="/analise-gratuita-v48.css"><script defer src="/analise-gratuita-v48.js"></script></head><body data-stage="start"><header><div class="header-inner"><a href="/" class="brand" aria-label="PINCIO — início"><strong>PINCIO<span class="brand-dot">.</span></strong><small>ASSESSORIA INTERNACIONAL</small></a><a href="/servicos.html" class="header-link">Ver todos os serviços ↗</a></div></header><main><div class="layout"><section class="hero" aria-labelledby="hero-title"><div><p class="eyebrow">Análise gratuita e personalizada</p><h1 id="hero-title">Saiba o que falta para <em>resolver seu caso.</em></h1><p class="intro">Tenha clareza sobre seus documentos, pendências e próximos passos no Brasil e na Itália.</p><ul class="benefits"><li><span class="tick" aria-hidden="true">✓</span> 3 ou 4 perguntas sobre sua situação</li><li><span class="tick" aria-hidden="true">✓</span> Checklist personalizado na hora</li><li><span class="tick" aria-hidden="true">✓</span> Sem precisar deixar seu contato</li></ul></div><p class="hero-bottom"><span aria-hidden="true"></span> Gratuito, sem cadastro e sem compromisso.</p></section><section class="panel" id="tool" aria-label="Questionário de pré-análise"><noscript>Ative JavaScript para usar a análise ou <a href="/#contato">solicite atendimento direto</a>.</noscript><div id="start" hidden><h2>O que você precisa resolver?</h2><p class="panel-lead">Escolha o serviço para começar sua análise.</p><fieldset id="service" class="service-field"><legend class="sr-only">Qual serviço você procura?</legend><div id="service-grid" class="service-grid"></div></fieldset><p class="error" id="service-error" role="status" hidden></p><div class="start-actions"><button class="primary" type="button" id="begin">Fazer minha análise gratuita <span aria-hidden="true" class="arrow">→</span></button></div><label class="check"><input type="checkbox" id="analytics"> <span>Autorizo a medição de uso para melhorar a análise, sem enviar minhas respostas ou contato (opcional).</span></label><p class="muted privacy-note">Suas respostas ficam no dispositivo até você solicitar contato. Não informe CPF, documentos, senhas ou dados financeiros.</p></div><div id="quiz" hidden><p id="progress-text" class="quiz-head" aria-live="polite"></p><progress id="progress" aria-label="Progresso da análise" max="100" value="0"></progress><form id="questions"><fieldset id="choices"></fieldset><div class="nav-actions"><button type="button" class="sub" id="back">← Voltar</button><button class="primary" id="next" type="submit">Continuar →</button></div></form></div><div id="result" hidden><div class="result-summary"><p class="step" id="service-result"></p><span id="result-status"></span><h2 id="result-title" tabindex="-1"></h2><p>Seu checklist personalizado, por ordem de atenção:</p><ol id="steps"></ol><p class="notice">Esta é uma orientação administrativa preliminar, não uma decisão do órgão, parecer jurídico ou fiscal, nem garantia de reconhecimento, deferimento, vaga ou prazo. Confirme exigências com o órgão competente.</p><a id="official" rel="noopener noreferrer" target="_blank">Consultar orientação oficial ↗</a><p class="muted">Nos serviços italianos, consulte as instruções do consulado responsável pelo seu endereço; a referência pode ser de outra circunscrição.</p><div class="result-links"><button id="copy" class="sub" type="button">Copiar meu checklist</button><button id="restart" class="sub" type="button">Fazer outra análise</button></div><p id="copy-status" role="status"></p></div><div class="contact-box"><h2>Quer que a PINCIO ajude você?</h2><p>Envie seu contato e o resumo da análise para a equipe orientar você. Isso não gera contratação ou cobrança.</p><a id="direct-wa" class="action" href="#" target="_blank" rel="noopener noreferrer" hidden>Falar diretamente no WhatsApp</a><form id="contact"><div hidden><label>Não preencher<input name="website" tabindex="-1" autocomplete="off"></label></div><div class="contact-fields"><div><label for="name">Nome completo</label><input id="name" name="nome" autocomplete="name" minlength="2" maxlength="120" required></div><div id="phone-field"><label for="phone">WhatsApp com DDD</label><input id="phone" name="whatsapp" type="tel" autocomplete="tel" maxlength="25" required></div><div id="email-field" hidden><label for="contact-email">E-mail para retorno</label><input id="contact-email" name="email" type="email" autocomplete="email" maxlength="254" disabled></div></div><label class="check"><input type="checkbox" name="permission" required> <span>Autorizo o envio de meu contato e destas respostas à PINCIO para atendimento, conforme a <a href="/privacidade.html" target="_blank" rel="noopener">Política de Privacidade</a>.</span></label><button class="primary" id="send" type="submit">Solicitar atendimento sem compromisso →</button><p class="status" id="contact-status" role="status" aria-live="polite"></p></form></div><p id="secondary" hidden><a href="/curso-aire">Prefere aprender por conta própria? Conheça o curso AIRE.</a></p></div><a class="direct" href="/#contato">Prefiro falar com a equipe sem responder ao questionário</a></section></div></main><footer>PINCIO Assessoria Internacional · <a href="/privacidade.html">Privacidade</a> · <a href="/termos.html">Termos</a></footer></body></html>
`;
function client(catalog,evaluate,waNumber){
 const $=id=>document.getElementById(id), path='/analise-gratuita', measurement='G-8DQWHNTSCZ';
 let key='',answers=[],index=0,result=null,analytics=false,sent=false,submitting=false;
 const start=$('start'), quiz=$('quiz'), output=$('result');
 const svc=$('service');
 const query=new URLSearchParams(location.search);
 const descriptions={passport:'Primeira emissão ou renovação',aire:'Inscrição ou mudança de endereço',fastit:'Acesso à plataforma consular',pasta:'Certidões para seu processo',civil:'Casamento, divórcio e registros',ir:'Organização da declaração',admin:'Solicitações a órgãos públicos',unsure:'Encontre o caminho certo'};
 const grid=$('service-grid');
 for(const [id,item] of Object.entries(catalog)){
   const card=document.createElement('label');card.className='service-card';
   const input=document.createElement('input');input.type='radio';input.name='service';input.value=id;input.checked=query.get('servico')===id;
   const copy=document.createElement('span');copy.className='service-copy';
   const title=document.createElement('strong');title.textContent=item.name;
   const detail=document.createElement('small');detail.textContent=descriptions[id];
   copy.append(title,detail);
   const dot=document.createElement('span');dot.className='radio-dot';dot.setAttribute('aria-hidden','true');
   card.append(input,copy,dot);grid.append(card);
 }
 const currentService=()=>svc.querySelector('input:checked')?.value||'';
 const focusService=()=>((svc.querySelector('input:checked')||svc.querySelector('input'))?.focus());
 start.hidden=false;
 function show(section){[start,quiz,output].forEach(el=>el.hidden=el!==section);document.body.dataset.stage=section===start?'start':section===quiz?'quiz':'result';if(window.matchMedia('(max-width:900px)').matches&&section!==start)$('tool').scrollIntoView({block:'start',behavior:'instant'});}
 function event(name,extra={}){
   if(!analytics)return;
   window.gtag('event',name,{send_to:measurement,service_type:key||'unspecified',...extra,page_location:location.origin+path,page_referrer:''});
 }
 function startMeasurement(){
   if(!$('analytics').checked){if(analytics){window.gtag('consent','update',{analytics_storage:'denied'});analytics=false;}return;}if(analytics)return;
   analytics=true;
   window.dataLayer=window.dataLayer||[];
   window.gtag=window.gtag||function(){window.dataLayer.push(arguments)};
   window.gtag('consent','default',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
   window.gtag('js',new Date());
   window.gtag('config',measurement,{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,page_location:location.origin+path,page_referrer:'',...Object.fromEntries([['utm_source','campaign_source'],['utm_medium','campaign_medium'],['utm_campaign','campaign_name'],['utm_content','campaign_content'],['utm_term','campaign_term']].flatMap(([from,to])=>{const v=query.get(from);return v&&/^[a-z0-9_.-]{1,80}$/i.test(v)?[[to,v]]:[]}))});
   const script=document.createElement('script');script.async=true;script.src='https://www.googletagmanager.com/gtag/js?id='+measurement;document.head.append(script);
   event('page_view');
 }
 function render(){
   const service=catalog[key], item=service.questions[index], field=$('choices');
   $('progress-text').textContent='Pergunta '+(index+1)+' de '+service.questions.length+' · '+service.name;
   $('progress').value=(index+1)/service.questions.length*100;
   field.replaceChildren();
   const legend=document.createElement('legend');legend.textContent=item.label;field.append(legend);
   item.options.forEach((o,i)=>{
     const label=document.createElement('label');label.className='choice';
     const radio=document.createElement('input');radio.type='radio';radio.name='answer';radio.value=String(i);radio.required=true;radio.checked=answers[index]===i;
     label.append(radio,document.createTextNode(o.label));field.append(label);
   });
   $('next').textContent=index===service.questions.length-1?'Ver meu resultado →':'Continuar →';
   show(quiz);field.querySelector('input')?.focus({preventScroll:true});
 }
 $('begin').addEventListener('click',()=>{const selected=currentService();if(!Object.hasOwn(catalog,selected)){$('service-error').textContent='Selecione um serviço para continuar.';$('service-error').hidden=false;focusService();return}key=selected;answers=[];index=0;sent=false;submitting=false;startMeasurement();event('preanalysis_start');render()});
 svc.addEventListener('change',()=>{$('service-error').hidden=true;});
 $('back').addEventListener('click',()=>{if(index>0){index--;render()}else{show(start);focusService()}});
 $('questions').addEventListener('submit',e=>{e.preventDefault();const checked=$('choices').querySelector('input:checked');if(!checked)return;answers[index]=Number(checked.value);if(++index<catalog[key].questions.length){render();return}finish()});
 function summary(){return catalog[key].name+' — '+result.title+'\n'+result.steps.map((s,i)=>(i+1)+'. '+s).join('\n');}
 function finish(){
   result=evaluate(key,answers);$('service-result').textContent=catalog[key].name;$('result-title').textContent=result.title;output.dataset.status=result.status;$('result-status').textContent=result.status==='orientacao_prioritaria'?'Atenção antes de avançar':result.status==='pendencias_a_conferir'?'Pendências para conferir':'Organização inicial';
   $('steps').replaceChildren();result.steps.forEach(s=>{const li=document.createElement('li');li.textContent=s;$('steps').append(li)});
   $('official').href=catalog[key].source;$('secondary').hidden=key!=='aire'&&key!=='fastit';
   $('contact').reset();const byEmail=key==='aire'||key==='fastit';$('phone-field').hidden=byEmail;$('phone').disabled=byEmail;$('phone').required=!byEmail;$('email-field').hidden=!byEmail;$('contact-email').disabled=!byEmail;$('contact-email').required=byEmail;$('direct-wa').hidden=true;$('send').disabled=false;$('contact-status').textContent='';$('copy-status').textContent='';
   if(!byEmail&&/^\d{10,15}$/.test(waNumber)){$('direct-wa').href='https://wa.me/'+waNumber+'?text='+encodeURIComponent('Olá! Fiz a análise gratuita no site da PINCIO e gostaria de atendimento sobre '+catalog[key].name+'.');$('direct-wa').hidden=false}
   contactTracked=false;show(output);$('result-title').focus();event('preanalysis_complete',{result_category:result.status});
 }
 $('copy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(summary());$('copy-status').textContent='Checklist copiado.'}catch{$('copy-status').textContent='Selecione e copie o resultado diretamente na tela.'}});
 $('restart').addEventListener('click',()=>{if(submitting)return;answers=[];result=null;show(start);focusService()});
 $('direct-wa').addEventListener('click',()=>event('preanalysis_contact_click',{contact_channel:'whatsapp'}));
 let contactTracked=false;
 $('contact').addEventListener('focusin',()=>{if(!contactTracked){contactTracked=true;event('preanalysis_contact_click',{contact_channel:'form'})}});
 $('contact').addEventListener('submit',async e=>{
   e.preventDefault();if(sent||submitting||!result)return;
   const form=e.currentTarget, data=new FormData(form);const nome=String(data.get('nome')).trim(), whatsapp=String(data.get('whatsapp')||'').trim(),email=String(data.get('email')||'').trim(),byEmail=key==='aire'||key==='fastit';
   if(nome.length<2||nome.length>120||/[\x00-\x1f\x7f]/.test(nome)||(byEmail?email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email):!/^[+\d\s().-]+$/.test(whatsapp)||whatsapp.replace(/\D/g,'').length<10||whatsapp.replace(/\D/g,'').length>15||/^(\d)\1+$/.test(whatsapp.replace(/\D/g,'')))){$('contact-status').textContent=byEmail?'Confira seu nome e e-mail.':'Confira seu nome e telefone com DDD.';return}
   if(data.get('website')||!data.get('permission'))return;
   const service=catalog[key];
   const safeUtm=['utm_source','utm_medium','utm_campaign','utm_content','utm_term'].map(k=>{const val=query.get(k);return val&&/^[a-z0-9_.-]{1,80}$/i.test(val)?k+'='+val:''}).filter(Boolean).join('; ');
   const messages=['[Pré-análise gratuita / '+result.status+']',...service.questions.map((q,i)=>q.label+' '+result.answers[i]),'Próximos passos: '+result.steps.join(' | '),safeUtm?'Origem: '+safeUtm:''].filter(Boolean).join('\n');
   const body={nome,...(byEmail?{email,canal_contato:'email',consentimento_contato:true}:{whatsapp}),mensagem:'['+service.name+'] '+messages.slice(0,1800),area:'Assessoria Brasil e Itália',website:''};
   submitting=true;$('send').disabled=true;$('contact-status').textContent='Enviando…';
   try {
     const res=await fetch('/api/leads',{method:'POST',mode:'same-origin',credentials:'omit',redirect:'error',cache:'no-store',referrer:'',referrerPolicy:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(28000)});
     const payload=await res.json();
     if(!res.ok||payload.ok!==true||!payload.protocol)throw Error('not accepted');
     sent=true;form.reset();$('contact-status').textContent='Recebemos sua solicitação. Protocolo: '+payload.protocol+(byEmail?'. A equipe poderá responder pelo e-mail informado.':'. A equipe poderá entrar em contato pelo WhatsApp informado.');
     if(res.status===201){event('preanalysis_submit',{result_category:result.status});event('generate_lead',{result_category:result.status,contact_channel:'form'})}
   }catch{$('contact-status').textContent='Ainda não conseguimos confirmar o envio. Tente novamente ou use o formulário geral.';$('send').disabled=false}finally{submitting=false;}
 });
}
export const pagePaths=new Set(['/analise-gratuita','/analise-gratuita.css','/analise-gratuita.js','/analise-gratuita-v48.css','/analise-gratuita-v48.js']);
export function handlePreanalysis(request,path,waNumber=''){
 if(!pagePaths.has(path))return null;
 const type=path.endsWith('.css')?'text/css; charset=utf-8':path.endsWith('.js')?'text/javascript; charset=utf-8':'text/html; charset=utf-8';
 const body=path.endsWith('.css')?css:path.endsWith('.js')?'const catalog='+JSON.stringify(catalog)+';('+client.toString()+')(catalog,'+evaluate.toString()+','+JSON.stringify(waNumber)+');':html;
 return new Response(request.method==='HEAD'?null:body,{headers:{'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin','X-Frame-Options':'DENY'}});
}
export function rewritePreanalysisLinks(response,origin,path,inbound=''){
 const aireEditorial=path==='/blog/o-que-e-aire-e-por-que-atualizar.html';
 const serviceForPath=(path==='/curso-aire'||aireEditorial)?'aire':Object.keys(catalog).find(k=>k!=='unsure'&&catalog[k].path===path);
 return new HTMLRewriter().on('a[href]',{element(el){
  const href=el.getAttribute('href');let target;try{target=new URL(href,origin+path)}catch{return}
  const courseCTA=(path==='/curso-aire'||aireEditorial)&&target.origin===origin&&target.pathname==='/curso-aire'&&target.hash==='#analise';
  if(!courseCTA&&(target.origin!==origin||target.pathname!=='/'||target.hash!=='#contato'))return;
  if(['oferta','interesse','origem'].some(k=>target.searchParams.has(k)))return;
  const raw=target.searchParams.get('servico');const key=Object.keys(catalog).find(k=>raw&&catalog[k].name.toLowerCase()===raw.toLowerCase())||serviceForPath;
  if(href==='#contato'&&path!=='/')return;
  const params=new URLSearchParams();if(key)params.set('servico',key);const incoming=new URLSearchParams(inbound);for(const k of ['utm_source','utm_medium','utm_campaign','utm_content','utm_term']){const val=target.searchParams.get(k)||incoming.get(k);if(val&&/^[a-z0-9_.-]{1,80}$/i.test(val))params.set(k,val)}const dest='/analise-gratuita'+(params.size?'?'+params.toString():'');
  el.setAttribute('href',dest);
 }}).transform(response);
}
