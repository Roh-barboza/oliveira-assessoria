# PINCIO Assessoria Internacional

Site e ferramentas de apoio administrativo e documental da PINCIO, com catálogo Brasil/Itália. Site publicado: https://pincio-assessoria.vercel.app/.

O nome técnico do repositório, cookies, tabelas e variáveis legadas `oliveira-*` / `OLIVEIRA_*` é preservado por compatibilidade. Isso não é uma oferta comercial da marca anterior. A PINCIO não é apresentada como escritório de advocacia; atividades regulamentadas dependem de responsável habilitado.

## Desenvolvimento e verificação

Node 24.x. `npm ci` e `npm run serve` para o site estático local. `npm run dev` inicia o simulador local exclusivamente sintético. Não copiar credenciais reais para testes.

- `npm test` verifica navegação, formulários interceptados, acessibilidade e responsividade.
- `npm run test:cinema` verifica a cena, a pausa, a redução de movimento e os atalhos do catálogo.
- `node --test tests/vercel-build.test.mjs` confere os endereços no pacote da Vercel.
- `node --test agent/seed-knowledge.test.js` valida a carga legada com dados em memória.
- `npm run test:platform`: autenticação, MFA, permissões, documentos, backups e demais testes isolados.
- `npm run test:operational-ui`: interface operacional com APIs simuladas e contrato do webhook sem envio real.
- `npm run test:editorial`: testes locais do agente editorial e do bloqueio de publicação.
- `npm run editorial:draft -- --topic "..."`: prepara rascunho apenas após ativação e configuração do secret do provedor.
- `node --test tests/platform-public-demo-release.test.mjs tests/pincio-brand.test.mjs`: limites da demonstração pública e marca.
- `npm audit --omit=dev`: auditoria de dependências de execução.

`landing/` contém o site público; `api/` e `server/platform/` contêm as APIs e controles de acesso. `agent/` contém somente o seed histórico do banco de conhecimento do bot n8n. O agente editorial do blog é separado, fica em `scripts/editorial-agent.mjs` e começa desativado. Não executar migrações, seeds ou scripts de setup contra bancos reais como parte de uma alteração visual.

## Formulários e dados

O formulário central usa `landing/premium-consular.js` e envia JSON por `POST /api/leads` na mesma origem. Os campos são `nome`, `whatsapp`, `area`, `mensagem` com o serviço entre colchetes e `website` vazio para controle de spam. Só há confirmação de sucesso com resposta positiva e protocolo válido.

Na linha de desenvolvimento do CRM, `server/crm/public-intake.mjs` seleciona o adaptador de planilhas. O serviço depende de configuração explícita. Na Vercel, a integração é restrita ao projeto e às origens de produção permitidas. A prévia estática e os testes locais não enviam contatos à equipe. O banco PostgreSQL e os arquivos de n8n continuam no histórico técnico.

Não registrar dados pessoais ou credenciais em evidências. O checklist IR mantém o rascunho no navegador e gera arquivo local; não transmite a declaração ou acessa a conta gov.br.

## Interface e publicação

O site estático de desenvolvimento e a homologação Cloudflare usam `landing/`. O comando `node scripts/build-vercel.mjs` prepara `dist-vercel/` para a Vercel com os metadados do endereço PINCIO. O bloqueio de indexação permanece ativo. Consulte a [revisão de dezembro](docs/pincio/REVISAO-3D-2026-12-15.md) para detalhes de produção, testes e limitações.

## Marca, fotografia e pendências

Consulte [o relatório técnico e as pendências externas](docs/pincio/RELATORIO-TECNICO-2026-11-26.md).

Leia [as pendências PINCIO](docs/pincio/CODEX_PENDENCIAS.md) e [os créditos e a licença da fotografia](landing/assets/pincio-fotografia-licenca.json). O código e a marca não herdam automaticamente a licença da fotografia.

Não ativar operação real, pagamentos ou mensagens; não alterar autenticação, banco, secrets, backups, domínios ou permissões como efeito colateral do rebranding. A pessoa jurídica, o CNPJ, o canal de privacidade, domínio definitivo e caixas institucionais dependem de confirmação do titular.
