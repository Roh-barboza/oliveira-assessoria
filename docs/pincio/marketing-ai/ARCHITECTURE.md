# PINCIO Marketing AI — arquitetura inicial

Status: SPEC / aguardando OAuth Meta e Google marketing. Nenhuma campanha ativa, nenhuma publicação automática.

## Objetivo
Unificar marketing orgânico, Meta Ads, Google Ads, métricas e criação de conteúdo da PINCIO. CTA prioritário: análise gratuita da assessoria. Curso AIRE como oferta secundária. Proibido misturar arquivos/dados Velloso.

## Agentes e protocolo
- orchestrator: atribui tarefas, aplica aprovação e registra decisões.
- instagram_analyst: lê insights, identifica formatos e horários que performam, sem inventar números.
- editorial_researcher: reutiliza materiais PINCIO/Muse após checagem de direitos, data e aderência.
- creative_studio: produz briefing para post, carrossel e vídeo/Reel via HeyGen e assets aprovados.
- paid_media: cria propostas de anúncios Meta/Google pausados, segmentação, limite de gasto, UTMs.
- growth_analytics: cruza Meta/Instagram/GA4/Search Console/CRM por campanhas e conversões.
- social_sdr: responde comentários e mensagens somente quando há integração/permissão e escalona.
- publisher: publica apenas após aprovação explícita; registra ID/URL/horário.

### Contrato de evento compartilhado
Campos: id, brand='PINCIO', source, type, created_at, campaign_id, content_id, owner_agent, payload, evidence_url, proposed_action, approval_status, execution_status, idempotency_key.
Eventos: insight.detected, content.proposed, creative.ready, approval.requested, approval.granted, post.published, ads.draft_created, ad.metrics.updated, lead.created, report.ready.
Enfileiramento recomendado: Cloudflare Queues + D1; mídias em R2; Workers para webhooks assinados; secrets no Cloudflare, nunca GitHub.

## Conectores
Meta: conta Instagram profissional, Página Facebook e Business Portfolio relacionados; Meta Graph API para publicação/Insights e Marketing API para Ads. OAuth/permissões concedidos pelo proprietário. Não armazenar senha Instagram. Uma integração Windsor.ai pode ser ponte inicial para orgânico/Ads/Google com autorização de conexão; não é um webhook interno automático.
Google: Drive/Docs/Sheets, Gmail, Calendar já disponíveis no ChatGPT; GA4, Search Console, Google Ads, Business Profile e YouTube dependem de conexão/propriedade separada.
HeyGen: geração sob demanda com revisão editorial, legendas e prova visual.
GitHub: código, testes e PRs. Cloudflare: execução, banco e arquivos. Vercel: painel opcional, sem duplicar a hospedagem existente.

## Política de segurança
- Nada de gasto em Ads, criação de público com dados pessoais, envio de DMs em massa ou publicação sem aprovação.
- Separação de identidade e contas PINCIO/Velloso, mínimo privilégio, consentimento LGPD.
- Nunca prometer reconhecimento de cidadania, prazo consular ou aprovação.
- Não tratar insights e seguidores simulados como dados reais.
- Deduplicar publicações/ações por idempotency_key; retries com backoff; logs sem tokens.
- Cada conteúdo deve incluir público, objetivo, fonte factual, CTA, layout 4:5 ou 9:16 e revisão.
- Manter campanha recém-criada pausada até autorização de orçamento e lançamento.

## Fases de ativação
1. Conectar Instagram profissional, Meta Business Suite e conta de anúncios ao integrador, testar leitura.
2. Conectar GA4, Google Ads, Search Console, Business Profile e verificar propriedades PINCIO.
3. Importar biblioteca editorial do Drive/Muse e confirmar identidade da marca.
4. Habilitar painel e banco compartilhado, gerar primeiro relatório e calendário.
5. Criar 1 carrossel e 1 Reel em rascunho e 1 campanha Meta pausada, revisar.
6. Testar criação/publicação e eventos de analytics somente após aprovação.
## Critérios de aceite
- Métricas reais exibem conta, janela temporal, fonte e data de coleta.
- Mídias possuem preview/versão, texto alternativo e aprovação rastreável.
- Ads têm preview, landing page PINCIO, pixel/UTM validado e cap de orçamento.
- Agente orquestrador consegue rastrear a passagem insight → conteúdo → publicação → resultado.
