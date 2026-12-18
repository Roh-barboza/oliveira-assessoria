# PINCIO | SEO fase 1 e analytics — issue #20

A referência do Worker e a paridade com a produção estão em [FONTE-PRODUCAO-ISSUE-20.md](FONTE-PRODUCAO-ISSUE-20.md). As correções foram aplicadas diretamente sobre a fonte conferida.

## Conferência das páginas

As 32 páginas abaixo têm um carregador de `GTM-NRCF6MJ9` e o fallback `noscript`, Open Graph com URL, título, descrição e imagem, além de Twitter Card `summary_large_image`. O arquivo `landing/sitemap.xml` registra `2026-12-18` como `lastmod` das páginas alteradas. A ficha local de Imposto de Renda, fora do sitemap, ficou fora da medição.

| Arquivo | Textos alternativos preenchidos | Dados estruturados e links |
| --- | ---: | --- |
| [`assistente-passaporte.html`](../../landing/assistente-passaporte.html) | 1 | BreadcrumbList, link para a página principal de passaporte |
| [`conteudos.html`](../../landing/conteudos.html) | 15 | BreadcrumbList |
| [`creditos.html`](../../landing/creditos.html) | 0 | BreadcrumbList |
| [`curso-aire.html`](../../landing/curso-aire.html) | 2 | BreadcrumbList, FAQPage (7 perguntas) |
| [`imposto-de-renda.html`](../../landing/imposto-de-renda.html) | 0 | Service, 2 links para artigos, BreadcrumbList, FAQPage (4 perguntas) |
| [`index.html`](../../landing/index.html) | 5 | Organization |
| [`italia.html`](../../landing/italia.html) | 0 | BreadcrumbList |
| [`privacidade.html`](../../landing/privacidade.html) | 0 | BreadcrumbList, divulgação da medição de visitas |
| [`servicos/aire.html`](../../landing/servicos/aire.html) | 0 | Service, 3 links para artigos, BreadcrumbList, FAQPage (4 perguntas) |
| [`servicos/estado-civil.html`](../../landing/servicos/estado-civil.html) | 0 | Service, 2 links para artigos, BreadcrumbList, FAQPage (4 perguntas) |
| [`servicos/fast-it.html`](../../landing/servicos/fast-it.html) | 0 | Service, 2 links para artigos, BreadcrumbList, FAQPage (4 perguntas) |
| [`servicos/montagem-pasta-processual.html`](../../landing/servicos/montagem-pasta-processual.html) | 0 | Service, 3 links para artigos, BreadcrumbList, FAQPage (4 perguntas) |
| [`servicos/passaporte-italiano.html`](../../landing/servicos/passaporte-italiano.html) | 0 | Service, 3 links para artigos, BreadcrumbList, FAQPage (4 perguntas) |
| [`servicos-consulares.html`](../../landing/servicos-consulares.html) | 0 | Service, 3 links para artigos, BreadcrumbList |
| [`servicos.html`](../../landing/servicos.html) | 0 | BreadcrumbList |
| [`termos.html`](../../landing/termos.html) | 0 | BreadcrumbList |
| [`servicos/processos-administrativos.html`](../../landing/servicos/processos-administrativos.html) | 0 | Service, 2 links para artigos, BreadcrumbList |
| [`blog/cidadania-italiana-tribunal-europeu.html`](../../landing/blog/cidadania-italiana-tribunal-europeu.html) | 4 | Article, link para `montagem-pasta-processual.html`, BreadcrumbList |
| [`blog/decreto-flussi-2027-calendario.html`](../../landing/blog/decreto-flussi-2027-calendario.html) | 4 | Article, link para `montagem-pasta-processual.html`, BreadcrumbList |
| [`blog/veneza-taxa-acesso-2027.html`](../../landing/blog/veneza-taxa-acesso-2027.html) | 4 | Article, link para `passaporte-italiano.html`, BreadcrumbList |
| [`blog/filhos-menores-prazo-cidadania.html`](../../landing/blog/filhos-menores-prazo-cidadania.html) | 4 | Article, link para `estado-civil.html`, BreadcrumbList |
| [`blog/natal-bolzano-mercados.html`](../../landing/blog/natal-bolzano-mercados.html) | 4 | Article, link para `passaporte-italiano.html`, BreadcrumbList |
| [`blog/cidadania-italiana-regra-descendencia.html`](../../landing/blog/cidadania-italiana-regra-descendencia.html) | 4 | Article, link para `montagem-pasta-processual.html`, BreadcrumbList |
| [`blog/carteira-identidade-italiana-papel-cie.html`](../../landing/blog/carteira-identidade-italiana-papel-cie.html) | 4 | Article, link para `aire.html`, BreadcrumbList |
| [`blog/cozinha-italiana-unesco.html`](../../landing/blog/cozinha-italiana-unesco.html) | 4 | Article, link para `passaporte-italiano.html`, BreadcrumbList |
| [`blog/readquirir-cidadania-italiana-2027.html`](../../landing/blog/readquirir-cidadania-italiana-2027.html) | 4 | Article, link para `montagem-pasta-processual.html`, BreadcrumbList |
| [`blog/ees-etias-dupla-cidadania.html`](../../landing/blog/ees-etias-dupla-cidadania.html) | 4 | Article, link para `passaporte-italiano.html`, BreadcrumbList |
| [`blog/pordenone-capital-cultura-2027.html`](../../landing/blog/pordenone-capital-cultura-2027.html) | 4 | Article, link para `passaporte-italiano.html`, BreadcrumbList |
| [`blog/turismo-italia-verao-2026.html`](../../landing/blog/turismo-italia-verao-2026.html) | 4 | Article, link para `passaporte-italiano.html`, BreadcrumbList |
| [`blog/conta-fast-it.html`](../../landing/blog/conta-fast-it.html) | 4 | Article, link para `fast-it.html`, BreadcrumbList |
| [`blog/mudanca.html`](../../landing/blog/mudanca.html) | 4 | Article, link para `aire.html`, BreadcrumbList |
| [`blog/passaporte.html`](../../landing/blog/passaporte.html) | 4 | Article, link para `passaporte-italiano.html`, BreadcrumbList |

## Resultado em preview

- `node scripts/build-public.mjs` e `node tests/pincio-dominio.mjs` passaram. No Chromium, as 32 URLs retornaram HTTP 200. Foram conferidos os dados estruturados, links, metadados e os 164 elementos de imagem. Todos têm texto alternativo.
- O `gtm.js` retornou HTTP 200 e o `page_view` de `G-8DQWHNTSCZ` recebeu HTTP 204 do endpoint de coleta do GA4. O contêiner publicado inclui uma tag Meta com o pixel `1887134662291337` e `PageView`. Nenhuma das páginas carregou `GTM-TFBPDNPQ`.
- O Pixel carregou `fbevents.js`, buscou a configuração de `1887134662291337` e registrou uma inicialização e um evento no estado do navegador. O recebimento do `PageView` pela Meta ainda precisa ser confirmado em **Test Events**.

## API de Conversões

O Worker usa `PINCIO_META_CAPI_TOKEN` como segredo e aceita `PINCIO_META_TEST_EVENT_CODE` para o teste isolado. O contêiner GTM continua responsável pela tag Meta de `PageView`. O código do site envia `ViewContent` nas páginas públicas de conteúdo, `Contact` após uma solicitação de atendimento confirmada e `Lead` após uma inscrição ou interesse comercial confirmado. O navegador e o Worker compartilham o mesmo `event_id` para cada evento. Envio de formulário sem gravação nova no CRM não emite outra conversão.

A opção de medição avançada fica na [Política de Privacidade](../../landing/privacidade.html). Quando ativada, o Worker envia IP, agente do usuário e os identificadores `_fbc` e `_fbp` disponíveis. Em `Contact` e `Lead`, envia o SHA-256 do telefone informado. Os formulários atuais não coletam e-mail. Nome, mensagem e parâmetros da URL do formulário ficam fora do payload da Meta.

O teste `node --test tests/pincio-meta-conversions.test.mjs` passou com a Graph API e o CRM simulados. O teste em Chromium confirmou que os três eventos chamam o pixel simulado com o mesmo `event_id` das requisições ao Worker. O aceite real da API e a deduplicação no painel da Meta dependem da credencial e do código de teste no ambiente isolado. O token nunca deve integrar esta branch ou o frontend.

## Search Console

O registro TXT solicitado foi publicado na raiz de `pincioassessoria.com.br` e lido de volta nos resolvedores públicos do Google e da Cloudflare. A propriedade ainda precisa ser verificada no Search Console. Depois, o sitemap público é `https://pincioassessoria.com.br/sitemap.xml`.
