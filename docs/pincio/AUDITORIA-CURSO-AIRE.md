# PINCIO · Análise gratuita do AIRE

**20/12/2026 · Revisão privada da integração · Sem deploy**

Registro da integração em `419f9e1`. Para o comportamento atual de Reduzir Movimento, versões e novas medições, consulte a [revisão de movimento no celular](MOTION-MOBILE.md).

A branch `codex/pincio-aire-premium` reúne o trabalho premium de `c379c5b` e o original da equipe em `4f974fe`. A branch `feat/pincio-aviso-email-lead`, a main e os ambientes publicados foram preservados.

## O que entrou

- **Abertura e ficha.** O título original e a chamada para análise gratuita levam ao formulário. A ficha fictícia da PINCIO permite alternar entre cinco situações. Há um único conflito de merge, em `curso-aire.css`. O movimento original de 16 segundos foi aplicado à imagem do hero premium, com suporte a Safari e movimento reduzido.
- **Riscos e serviços.** Cadastro divergente pode levar ao cancelamento do agendamento. A página distingue os prazos de até 180 dias e informa a exceção de São Paulo. A análise precede a assessoria. Curso e guia ficam como alternativas. Identidade e componentes em `design-system-pincio.md`.
- **Popup.** “A assessoria pesou no bolso? Faça você mesmo.” Um diálogo por sessão, com autorização desmarcada, link de privacidade, curso e retorno à assessoria. Não reaparece após envio ou clique na Hotmart.
- **Passaporte e blog.** A foto do aeroporto e a do artigo vieram do domínio da PINCIO. Mantidos os originais da home, do assistente e do serviço, sem divulgar gratuidade do lembrete. A matéria e a página delimitam a sanção anual da Lei 213/2023 à omissão da declaração de transferência de residência. [Fonte oficial da lei](https://ambtelaviv.esteri.it/it/news/dall_ambasciata/2024/01/iscrizione-aire-importanti-novita-introdotte-dalle-legge-di-bilancio-2024/).
- **Hotmart.** Restabelecidos os links originais go.hotmart.com do curso P109053696E e do guia L109060662L. Os três cliques abriram os produtos corretos. A Hotmart leva primeiro à vitrine e exige mais um clique para pagar. Sem compra.
- **Conversão.** O WhatsApp permanece oculto enquanto WHATSAPP_NUMBER estiver vazio. Sem preços, identificadores pessoais no dataLayer ou valor no evento InitiateCheckout. A etapa de captura de e-mail é separada do Lead.

## Atenção antes do tráfego

**O vídeo ao vivo devolveu JSON.** O cabeçalho indicou HTTP 200 e video/mp4. A leitura real retornou 204 bytes de erro, inclusive com intervalo solicitado. O MP4 da branch tem 6.491.167 bytes e início rápido. O build valida o arquivo pelo SHA-256 e acrescenta um bloco MP4 vazio de 8 bytes para renovar o hash de upload. Áudio e vídeo mantiveram os mesmos hashes de fluxo no FFmpeg, sem recompressão. O pôster JPEG coincide com o domínio e há versão WebP.

**O site.js ao vivo coincide com o original de 4f974fe.** O build testa a sintaxe e as integrações e acrescenta um comentário estável ao arquivo distribuído para renovar o hash. O domínio e seus caches ainda não receberam este build.

## Pendências e responsáveis

**Rodrigo ou Muse** precisam identificar a planilha, o projeto Apps Script, a base e o e-mail de teste autorizados. O Drive conectado não localizou o CRM. Nenhuma planilha real foi alterada, nenhum script foi publicado e nenhum lead ou aviso real foi enviado.

**Codex**, com acesso à base correta, deve validar a aba, a captura, o lead, o reenvio e a notificação em homologação. Após aprovação explícita de Rodrigo, fazer um único deploy de `pincio`, preservar INTAKE, segredos e DNS e repetir os cliques e a leitura dos arquivos públicos. Nenhum Worker ou KV temporário foi criado.

---

# Testes e medições

## Desempenho móvel

| Mediana de laboratório | Referência inicial | Primeira prévia | Integração |
|:--|--:|--:|--:|
| Lighthouse Performance | 95 | 98 | 97 |
| LCP | 2,72 s | 1,96 s | 1,96 s |
| TBT | 130 ms | 142 ms | 168 ms |
| CLS | 0 | 0 | 0 |
| Transferência inicial | 299.727 B | 160.759 B | 161.767 B |
| INP em interações | 88 ms | 80 ms | 96 ms |

Lighthouse 13.6, Chromium, perfil móvel 4G simulado e CPU 4×. Três execuções locais com gzip e terceiros bloqueados. Na integração, as notas foram 79, 99 e 97. O TBT variou de 81 a 897 ms. A primeira rodada incluiu uma tarefa de 752 ms sem origem atribuída. O LCP ficou entre 1,95 e 1,97 s. A alteração posterior no hash do MP4 não muda sua carga sob demanda. Os números não incluem a borda e os rastreadores reais.

| Tela emulada | Chromium e WebKit | INP no Chromium | CLS |
|:--|:--|--:|--:|
| 360 × 740 | Passou | 112 ms | 0 |
| 390 × 844 | Passou | 64 ms | 0 |
| 430 × 932 | Passou | 96 ms | 0 |

O INP foi medido separadamente com web-vitals em interações sob 4G e CPU 4×. São medidas de laboratório, sem percentis de campo. Testes em emuladores, com teclado representado pela redução da altura útil em 315 px. Ficha sem salto, barra fixa, envio válido e inválido, popup, FAQ, fotos, menu, blog, passaporte, movimento e modo reduzido verificados. Sem excesso horizontal em 23 larguras de 320 a 1920 px. Axe sem violações na rota em quatro larguras e no diálogo.

## Integrações

- **CRM simulado.** A ação assinada emailCapture usa a aba EMAILS. O inicializador cria a aba ausente e confere sem sobrescrever um cabeçalho existente. Ordem exata de A até H em `id criado_em email origem consentimento consentimento_em status descadastrado_em`. Ausência e erro de cabeçalho retornam falha tratada. A captura não gera lead. Um lead confirmado e reenviado gerou um aviso simulado.
- **Medição.** GTM-NRCF6MJ9 e G-8DQWHNTSCZ mantidos. Testes isolados confirmaram o bloqueio do pixel 1887134662291337 sem consentimento. Lead, ViewContent e InitiateCheckout usaram identificadores iguais no navegador e servidor. Sem validação em painéis reais.
- **MIME.** Antes do deploy, curl -I retornou 200 e tipo correto na home, curso, folhas de estilo, scripts, vídeo, pôster, blog e passaporte. Na prévia, o intervalo inicial do vídeo respondeu 206 com assinatura ftyp. Reprodução após toque nos dois motores.
- **Testes.** Build de 128 arquivos. Passaram 45 testes específicos, test:crm, test:cinema, curso-aire, sem-preco-publico, pincio-public e pincio-dominio, com 34 URLs. A varredura pública não encontrou símbolo de preço, schema de preço nem a tag vetada.
- **Falha anterior preservada.** npm test parou em `tests/public-site.mjs:204`. A home retorna “Solicitação recebida” e o teste exige “Solicitação enviada”. A asserção foi mantida e a parte posterior da suíte geral não foi executada.
