# PINCIO — sincronização da correção de 27/12/2026

A versão 43 está ativa em produção na Cloudflare. Esta sincronização incorpora suas correções ao código-fonte da branch de release, sem iniciar novo deploy e sem alterar a branch/Worker do CRM.

## Paridade e decisões
- Os três JS públicos e o módulo de overlay são cópias exatas da versão publicada. O build deixa de acrescentar um sufixo legado a site.js e rejeita divergência entre os arquivos fonte e o overlay. Após alterar qualquer dos três, execute `node scripts/sync-public-analytics.mjs` e depois o teste de release.
- O modo QA desativa métricas comerciais, envio de lead/e-mail e checkout na interface, rejeitando no servidor POST com marcador explícito, de Tag Assistant ou referência QA. O caminho normal continua exigindo confirmação e consentimento. Não alterar os dados históricos de analytics.
- Preservadas as validações mais estritas que já existiam no código-fonte: checkout CAPI, tratamento de e-mail, opção de WhatsApp e Range de vídeo. Incorporadas a vinculação e a lista de recuperação de assets da versão atualmente publicada. O módulo de recuperação contém somente as sete páginas HTML públicas da versão implantada, para a situação de resposta JSON inválida de ASSETS; ao atualizar uma dessas páginas, revise a cópia de recuperação com o HTML público aprovado. Não contém credenciais.
- Esta integração de código-fonte não é uma reprodução byte a byte de todos os módulos/páginas da versão Cloudflare; em particular, public-site.mjs mantém as validações extras já presentes no repo. Novos deploys requerem build, revisão da apresentação e smoke-test com o ambiente aprovado. A versão ativa permanece a versão 43; para reversão use a versão anterior pela Cloudflare, não publique uma branch histórica.

## Hashes dos arquivos sincronizados e produção
| Arquivo | SHA-256 (prefixo 12) |
|---|---|
| site.js | 8cb2c15a5310 |
| premium-consular.js | ba0e25a96037 |
| curso-aire.js | ccb6868e2ea0 |
| analytics-overlay.mjs | da9d5584741d |
| backup-pages.mjs | 905a49b0e754 |

## Validação
`npm run test:pincio-public-release` executa o build, testes de API/Worker isolados, 66 jornadas simuladas de analytics e formulário e 6 cenários Chromium com toda a rede externa bloqueada. Não envia dados à API real, CRM, Meta ou Hotmart. As sondagens de produção usam somente GET/HEAD sem sessão.

Resultado antes do commit: build 130 arquivos; 18 testes Node + 2 testes SQL PGlite isolados, 66 jornadas de conversão e 6 cenários Chromium aprovados (92 no total). A sondagem em produção às 12:33 BRT retornou 22/22. A versão pública e o CRM não foram reimplantados.
