# Liberação da PINCIO

## Hospedagem e custo

O ambiente Wrangler `homologacao` usa um Worker dedicado com CRM e recebimento de leads desativados por padrão. A URL esperada é `https://pincio-homologacao.<subdomínio-da-conta>.workers.dev/`. A interface do CRM fica em `/crm.html` e o acesso a dados exige sessão e autorização na planilha. O pacote conserva os cinco redirecionamentos existentes do catálogo e exclui as páginas legadas de demonstração. O checklist de IR continua local.

O Workers Free custa US$ 0/mês dentro das cotas. Os limites publicados incluem 100 mil invocações por dia por conta, 10 ms de CPU por invocação, 50 subrequisições externas por invocação, 20 mil arquivos estáticos por versão e 25 MiB por arquivo. Nesta release, todas as páginas e assets passam primeiro pelo Worker para receber cabeçalhos de segurança uniformes; portanto, as solicitações do site contam como invocações. Os termos gerais permitem à Cloudflare encerrar o serviço gratuito a seu critério. A Cloudflare recomenda rota ou domínio próprio para produção e descreve `workers.dev` como voltado a projetos pessoais ou de hobby que não são críticos para o negócio. Proposta para produção, caso a titular aprove uma zona que já controla, é servir o site e o CRM pela mesma origem HTTPS nessa zona. A URL definitiva depende dessa confirmação. O endereço Vercel atual segue como referência de homologação.

Apps Script publica limite de seis minutos por execução, 30 execuções simultâneas por usuário e 1.000 por script. A cota diária de URL Fetch é 20 mil para contas pessoais e 100 mil em Google Workspace quando o próprio script usa esse serviço. As cotas podem mudar. O código de recebimento também aplica um teto de 60 solicitações por hora, cinco por telefone e deduplicação por 24 horas. O custo incremental de Sheets e Apps Script é US$ 0/mês com a conta existente, dentro das cotas. Qualquer assinatura Google existente tem custo separado.

- [Termos da Cloudflare](https://www.cloudflare.com/terms/)
- [Preço do Workers](https://developers.cloudflare.com/workers/platform/pricing/)
- [Limites do Workers](https://developers.cloudflare.com/workers/platform/limits/)
- [Subdomínios workers.dev](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/)
- [Cotas do Apps Script](https://developers.google.com/apps-script/guides/services/quotas)

## Publicação de homologação

1. Autorizar Wrangler na conta PINCIO e confirmar que o subdomínio workers.dev da conta está configurado. Rodar `npx wrangler@4.169.0 deploy --config wrangler.crm.jsonc --env homologacao --dry-run --keep-vars`. Publicar com o mesmo comando sem `--dry-run`. `--keep-vars` é obrigatório enquanto origem, cliente OAuth, endpoint do Apps Script e allowlist forem gerenciados no painel; sem ele, o Wrangler remove variáveis remotas ausentes do arquivo. Registrar a URL, a versão e o estado das duas flags.
2. Coordenar com o Work uma planilha privada fictícia e um deployment Apps Script exclusivos da homologação. Conferir o schema e a lista de usuários, bem como a permissão para executar o app como proprietário com acesso ao endpoint assinado. Testar gravações apenas nessa cópia, com o modo que permite gravação nela. O modo `homologacao` do script bloqueia gravações.
3. Cadastrar `PINCIO_CRM_SCRIPT_URL`, `PINCIO_CRM_SHARED_SECRET`, `PINCIO_CRM_SESSION_SECRET`, `PINCIO_GOOGLE_CLIENT_ID`, `PINCIO_GOOGLE_CLIENT_SECRET` e `PINCIO_CRM_ALLOWED_EMAILS` no ambiente de homologação com `wrangler secret put NOME --config wrangler.crm.jsonc --env homologacao`. Usar segredos distintos para a sessão e a assinatura, exclusivos dessa base. Usar um cliente OAuth próprio e cadastrar o callback exato `https://<host>/api/crm?op=callback`.
4. Aplicar `PINCIO_CRM_ORIGIN` com a origem HTTPS exata sem barra final. Habilitar `PINCIO_CRM_ENABLED` e `PINCIO_LEADS_ENABLED` apenas nesse Worker durante os testes, usando `--var PINCIO_CRM_ENABLED:1 --var PINCIO_LEADS_ENABLED:1` junto de `--keep-vars`. Os valores que acompanham o repositório desabilitam as duas integrações. Registrar as flags e a origem no roteiro de cada implantação para evitar desativação involuntária no próximo deploy.
5. Confirmar login autorizado, recusa de conta fora da lista ou inativa, logout, expiração da sessão, cabeçalhos privados e recebimento do protocolo somente após gravação. Validar uma solicitação fictícia de cada serviço e verificar no Sheets o lead, o mesmo protocolo e uma única tarefa de primeiro atendimento. Repetir um envio idêntico e simular indisponibilidade em homologação. Verificar o checklist de IR sem transmissão de dados.

## Aprovação da produção

- [ ] Work confirma schema, permissões, automações, backup privado e recuperação em cópia.
- [ ] OAuth e Apps Script passam pela homologação remota na conta PINCIO. Confirmar acesso da equipe e recusa a usuários não autorizados.
- [ ] Confirmar com a titular a identificação da prestadora, o canal de privacidade, a base legal e a retenção de dados de contato.
- [ ] Aprovar origem HTTPS definitiva e configuração de produção separada da homologação. Aplicar o mesmo host no OAuth, site e CRM.
- [ ] Validar Lighthouse mobile e desktop, latência remota em horários distintos, erros de CPU, 5xx, 429, CSP, cache e `noindex` na URL de homologação. Acompanhar contagens e códigos de erro em Workers Metrics e Apps Script Executions. Usar apenas GET sem dados para sondagem de disponibilidade.
- [ ] Registrar versão anterior do Worker, versões e identificadores dos deployments Apps Script, flags e responsável por rollback. Ensaiar a reversão na homologação.
- [ ] Somente após aprovação, habilitar integrações comerciais. Atualizar canonicals, Open Graph, dados estruturados e sitemap para a URL definitiva. Liberar indexação apenas das páginas institucionais aprovadas e manter `noindex` no CRM, APIs e checklist fiscal.
- [ ] Após a liberação, verificar páginas públicas, autenticação e recebimento. Monitorar cotas, latência e falhas nos painéis da Cloudflare e do Google.

## Rollback

Em falha de recebimento ou de autorização, desativar as flags afetadas e confirmar que as APIs falham sem emitir protocolo ou divulgar dados. Para regressão de código, usar `wrangler rollback <ID-da-versão> --config wrangler.crm.jsonc --env homologacao` na homologação e a configuração dedicada equivalente em produção. Se houver regressão no Apps Script, restaurar a versão anterior do deployment correspondente, mantendo a planilha privada. O rollback de código não reverte gravações confirmadas. Reconciliar os protocolos e as tarefas com o backup referente ao incidente, sem restaurar por cima de registros posteriores.
