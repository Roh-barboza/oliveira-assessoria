# PINCIO · Análise gratuita do AIRE

**Revisão de 20/12/2026 · Prévia privada · Sem publicação**

Branch `codex/pincio-aire-premium` · Integração com `feat/pincio-aviso-email-lead` em `378c08e`. A rota continua em [pincioassessoria.com.br/curso-aire](https://pincioassessoria.com.br/curso-aire). Esse endereço ainda serve a versão anterior.

## O que mudou

1. **Abertura.** A análise gratuita ocupa o título e a ação principal. A foto de Roma e uma pasta com a ficha da personagem fictícia Giulia Rossi apresentam a demonstração. O link do curso é secundário.
2. **Risco consular.** O cancelamento possível é do agendamento. O texto distingue os 180 dias para AIRE do prazo de transmissão dos documentos de estado civil. Um acordeão explica os casos de família, CIE e votação. A FAQ traz a exceção de São Paulo.
3. **Ficha.** Cinco situações com orientação, setas e seletor. Os campos originais em italiano continuam disponíveis. Os exemplos não acessam o FAST IT. O caminho em São Paulo passa por “Visualizzare la propria scheda anagrafica”.
4. **Assessoria.** Quatro passos explicam a análise, a orientação e a decisão de contratar. O escopo define o acompanhamento.
5. **Autoridade.** A empresa se identifica como assessoria independente. A fotografia de atendimento é ilustrativa. Nenhuma credencial, estatística ou avaliação criada.
6. **Serviços e formulário.** Inscrição, associação, endereço e estado civil levam a um único formulário. Nome, WhatsApp, país e dúvida. A equipe retorna pelo WhatsApp. O botão de conversa permanece oculto sem número.
7. **Curso e guia.** A prévia legendada, os cinco módulos, o simulador e o guia de 48 páginas aparecem depois da oferta principal. Mantidos os três exercícios gratuitos. Os links da vitrine da Hotmart levavam a uma segunda página. Usei os checkouts informados pela própria vitrine para os mesmos produtos.
8. **FAQ.** Oito perguntas em controles nativos, com as mesmas respostas nos dados estruturados.
9. **Encerramento.** O CTA retorna a `#analise`. A barra móvel respeita a área segura e sai da tela no formulário, na ficha, no curso e no encerramento.

## Origem e preservação

O sistema visual em `design-system-pincio.md` precedeu a implementação. A primeira prévia partiu de `fcc389f` e recuperou do domínio a mídia da aula, a legenda, a coleta, o WhatsApp e a matéria sobre estado civil. A integração com `378c08e` incorpora a versão da equipe, incluindo a nova matéria sobre atualização do AIRE, a home e o contrato original do CRM.

O Git antigo tinha valores na FAQ e no JSON-LD da página, na home, no catálogo, em páginas de serviço, no assistente e em scripts. Foram removidos. Os seis rótulos de moeda do formulário fiscal passaram a dizer “em reais”, sem mudar os campos. O build falha se detectar o símbolo monetário proibido, priceCurrency ou a tag vetada no HTML.

**Escopo.** Lighthouse e INP comparam a referência inicial com a primeira prévia. Depois da integração, repetimos build, testes do CRM, formulário, navegação, verificação de preços, larguras e acessibilidade. A branch da equipe, a main e o ambiente de produção continuam intactos.

---

# Medições e testes

## Desempenho móvel

| Mediana | Antes | Prévia |
|:--|--:|--:|
| Lighthouse Performance | 95 | 98 |
| LCP | 2,72 s | 1,96 s |
| TBT | 130 ms | 142 ms |
| CLS de navegação | 0 | 0 |
| Transferência inicial | 299.727 B | 160.759 B |
| INP de laboratório | 88 ms | 80 ms |

O peso caiu **46,4%**. O TBT subiu 12 ms. Lighthouse 13.6.0, Chromium 156, perfil móvel padrão, CPU 4× e 4G simulado, 150 ms e 1.638,4 kbps. Três execuções por versão. A cópia de referência usa o HTML, CSS, JS e mídia públicos recuperados, fontes e imagens locais, com MIME funcional. As duas versões usam servidor local, gzip e bloqueio de terceiros. A medição exclui o custo de GTM, GA4, Meta e Cloudflare em produção.

O INP foi medido separadamente com web-vitals, 4G e CPU 4× via CDP, em um percurso por largura com menu, interações, formulário e FAQ. Os percursos diferem porque a interface mudou. Não há amostra de campo ou percentil 75 de usuários reais.

| Emulação | INP antes → prévia | CLS na prévia | Chromium e WebKit |
|:--|:--|:--|:--|
| 360 × 740 | 88 → 120 ms | 0 | Passou |
| 390 × 844 | 136 → 72 ms | 0 | Passou |
| 430 × 932 | 88 → 80 ms | 0 | Passou |

Rolagem completa, menu, cinco casos sem variação de altura, campos da ficha, barra, formulário, envio inválido e válido, FAQ e popup. O teclado foi representado por foco e redução de 315 px na altura útil. O gesto móvel usou toque via CDP e eventos simulados no WebKit. Não foram usados aparelhos físicos. Nenhum excesso horizontal nas 23 larguras entre 320 e 1920 px. Axe sem violações na página em 360, 390, 430 e 1440 px e no diálogo aberto.

**Mídia.** O WebKit requisitou o MP4 mesmo com preload none. A URL agora só entra no player após o clique. Reprodução confirmada nos dois motores. MP4 original preservado em 6.491.167 B, 1280 × 720 e 159 s. O átomo moov precede mdat. Poster de 126.308 B em JPEG para 42.500 B em WebP, com fallback. A foto LCP usa AVIF de 640 px no celular, com WebP alternativo.

## Headers e outras páginas

`curl -I` no domínio retornou **200, nosniff e nenhum Content-Type** em /, /curso-aire, /site.css, /site.js, /curso-aire.css, /curso-aire.js e /assets/curso/modulo1-previa.mp4. Os JS e o CSS do curso foram consultados com as versões do HTML vivo. O Worker antigo repassava os cabeçalhos do binding ASSETS sem recompor o tipo. A causa da omissão anterior ao Worker não foi determinada.

Na prévia, HTML, CSS e JS têm text/html, text/css e text/javascript com UTF-8. O vídeo tem video/mp4 e aceita intervalos. HTML revalida e recursos com hash usam cache imutável de um ano. Gzip confirmado no servidor de prévia. Falta verificar compressão e MIME na borda após autorização.

Aos 390 px, a home passou de 258.122 para 258.121 B de corpo codificado e o blog de 856.396 para 856.400 B. A matéria recuperada ficou em 148.415 B. Após a integração, a home, o blog e as duas matérias abriram sem imagens quebradas, erros JS ou excesso horizontal.

---

# Conversão e aceite

## Integrações e evidências

- **CRM.** Nome e telefone continuam em nome e whatsapp. Área fixa e prefixo [AIRE] preservados. País, serviço, página, origem e parâmetros de campanha permitidos seguem em mensagem. O Sheets mantém origem site. Apenas HTTP 201 com protocolo válido gera Lead. O duplicado recebe a confirmação sem novo aviso ou conversão.
- **Popup.** Um diálogo por sessão, bloqueado após checkout ou envio. Consentimento inicialmente vazio. O caminho /api/emails usa o binding INTAKE e a ação assinada emailCapture. A aba opcional EMAILS tem oito colunas, com id, criado_em, email, origem, consentimento, consentimento_em, status e descadastrado_em. Testados erro sem aba, sucesso e duplicado na planilha simulada. O erro preserva os demais fluxos.
- **Consentimento.** O GTM-NRCF6MJ9 público v3 inicia uma tag HTML do pixel 1887134662291337 sem condição. O build bloqueia essa tag antes da inicialização sem o cookie e remove o iframe sem JavaScript. Reproduzi o contêiner interceptando as saídas. O GA4 G-8DQWHNTSCZ foi solicitado nos dois casos. O script Meta foi solicitado só com consentimento.
- **Eventos.** Visualização, clique na análise, início, Lead confirmado, interesse na assessoria e no curso, WhatsApp com número fictício isolado, checkout e captura foram exercitados. ViewContent, Lead e InitiateCheckout usam o mesmo identificador no navegador e no servidor. Nenhum valor no checkout ou campo pessoal no dataLayer. A CAPI preserva os dados de correspondência consentidos, incluindo hash do telefone. A entrega aos painéis não foi verificada.
- **Destinos.** Cliques nas âncoras, barra, menus, rodapé, exercício e popup. Os checkouts P109053696E e L109060662L retornaram HTTP 200 com os títulos da PINCIO. Sem compra, dados de pagamento ou acesso à área paga. A descrição pública confirma módulos, guia desde o início e simulador. As páginas oficiais de SP e Recife responderam via curl. O Chromium recebeu 403 nos links de SP testados.
- **Testes.** Build de 126 arquivos. Passaram 45 testes de PINCIO e captura, test:crm, curso-aire.mjs, sem-preco-publico.mjs e pincio-dominio.mjs. A primeira prévia passou também em test:cinema e pincio-public.mjs. O teste do curso agora usa navegador e Worker local, com destinos externos interceptados. O teste de marca foi atualizado para o domínio oficial e o de sitemap para 34 URLs. A suíte geral npm test parou em tests/public-site.mjs:204. A base fcc389f já espera “Solicitação enviada” onde a home retorna “Solicitação recebida”. Os testes posteriores dessa suíte não foram executados.

## Checklist de aceite

- [x] Identidade visual documentada e composição cinematográfica com movimento reduzido.
- [x] Ficha interativa, clareza da oferta e autoridade sem invenção.
- [x] Análise gratuita, formulário, CRM e notificações em ambiente simulado.
- [x] Hotmart clicada, zero preços, SEO, canonical, Open Graph, schema e sitemap.
- [x] Metas de laboratório e acessibilidade básica, com contraste, foco e textos alternativos.
- [ ] Aprovação visual de Rodrigo, validação integrada externa e suíte geral completa.

## Próximos responsáveis

**Rodrigo** revisa a branch integrada e decide sobre a publicação. **Muse ou responsável pelo CRM** confere a aba EMAILS, a versão instalada do Apps Script, os segredos de aviso e a entrega na área de membros. O inicializador initializeCrmEmails só cria uma aba ausente e não foi executado. **Codex**, após autorização, valida em homologação, publica apenas o aprovado e repete os cliques, headers, consentimento e medições no domínio. Sem deploy, alteração de DNS ou envio real de cadastro nesta revisão.
