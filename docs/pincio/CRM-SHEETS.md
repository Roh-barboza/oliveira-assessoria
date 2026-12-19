# PINCIO CRM | Google Sheets e Apps Script
O código não contém o ID da planilha, credenciais ou dados de clientes. A planilha privada é configurada nas propriedades do Apps Script, não no navegador.
1. Criar projeto Apps Script vinculado à conta Google responsável. Copiar Code.gs e manifest de apps-script/pincio-crm/. Habilitar serviço avançado Google Sheets v4. Usar projeto separado da planilha e acesso de edição somente ao proprietário/administradores autorizados.
2. Propriedades do script: PINCIO_CRM_SHEET_ID (ID da planilha privada) e PINCIO_CRM_SHARED_SECRET (segredo aleatório exclusivo de pelo menos 32 bytes). Implantar como aplicativo web, executar como proprietário, acesso anônimo somente ao endpoint POST assinado. Não abrir a planilha ao público. O endpoint rejeita chamadas sem HMAC, timestamp ou identidade; não tem GET de dados. Verificar política da conta Google; alguns domínios não permitem implantação anônima.
3. Criar cliente OAuth Web no Google Cloud, consentimento e usuários de teste/autorizados. URI de redirecionamento exata: https://pincio-assessoria.vercel.app/api/crm?op=callback (ou origem de homologação exata). Escopos openid email. Não enviar senhas ou chaves no chat.
4. Em variáveis privadas da Vercel configurar PINCIO_CRM_SCRIPT_URL, PINCIO_CRM_SHARED_SECRET, PINCIO_CRM_SESSION_SECRET (outro segredo aleatório), PINCIO_CRM_ORIGIN, PINCIO_GOOGLE_CLIENT_ID, PINCIO_GOOGLE_CLIENT_SECRET, PINCIO_CRM_ALLOWED_EMAILS (emails autorizados separados por vírgula). Definir PINCIO_CRM_ENABLED=1 apenas após homologação. O acesso exige também linha ativa na aba USUARIOS (email, admin ou operador, sim).
5. A aba CONFIG inicia em homologacao. Alterar modo para ativo somente após validar em uma cópia com dados fictícios. Testar login autorizado/não autorizado, chamada sem assinatura, duplicidade, falha de gravação, tarefas, venda, etapas e concorrência. PINCIO_LEADS_ENABLED=1 somente após teste real controlado. O formulário falha sem confirmar se não houver armazenamento.
6. Cadência sugerida: primeiro contato imediatamente; após ausência de resposta, retorno em 1, 3 e 7 dias, então revisão humana (não encerra sozinho). Prazos de fluxo internos editáveis, nunca promessas a clientes. Venda contratada não significa pagamento; uma oportunidade por venda. O Apps Script usa lock e batchUpdate atômico, ids de operação, células RAW string para evitar fórmula injetada e deduplicação de leads de 24h. Sem envio automático de mensagens. A primeira versão mostra até 200 leads/tarefas/processos e 100 vendas; indicadores contabilizam a base toda até limite de segurança de 15 mil linhas por aba. O painel e os indicadores mensais usam o fuso de São Paulo. O controle de recebimentos exige as duas abas financeiras opcionais.
7. Regras de acesso: o backend valida e-mail verificado pelo Google, allowlist e membros ativos da planilha. Perfis admin/operador têm acesso aos registros da equipe nesta fase; não há segregação fina por responsável. O CRM não pode ser usado para dados reais antes de revisar LGPD, retenção, permissões, backups e termos da hospedagem. Vercel Hobby destina-se a homologação não comercial. Nenhum serviço pago ou Neon/n8n é usado pelo novo adaptador.

- A interface exibe histórico de contatos e etapas, cliente relacionado ao serviço, tarefas vencidas e confirmação de duplicidade manual. O dono da planilha foi cadastrado como administrador na base, mas o OAuth e a integração ainda exigem autorização.

## Homologação com base privativa

Na conta Google PINCIO, crie uma planilha privada vazia e um projeto Apps Script independente. Adicione também `Setup.gs`. Configure `PINCIO_CRM_ADMIN_EMAIL` ao lado das duas propriedades descritas acima. Execute `initializeCrmSandbox` no editor. A função prepara as doze abas em um único lote e recusa uma base já preenchida. Os fluxos de triagem, revisão e entrega desse inicializador são exemplos exclusivos para a base fictícia. Use os fluxos aprovados pela PINCIO na base operacional.

Use a origem HTTPS estável do preview da branch para o cliente Google Web. Cadastre essa origem e o callback completo, com `/api/crm?op=callback`. Restrinja as variáveis privadas ao preview da branch e confirme a exposição da variável de sistema `VERCEL_PROJECT_ID`. O ID da planilha fica nas propriedades do Apps Script. A Vercel só precisa da URL publicada do Apps Script e de seu segredo compartilhado, além das variáveis de sessão, OAuth e origem. Gere segredos independentes e cadastre-os diretamente nos painéis.

Após instalar o aplicativo web, confira que uma chamada sem assinatura é recusada. Habilite o CRM apenas no preview restrito e altere `CONFIG.modo` para `ativo` apenas na planilha fictícia usada naquele teste. Use um administrador autorizado e uma segunda conta de teste para conferir o bloqueio. Confirme a persistência e o logout antes de preparar a base operacional. O formulário público da Vercel permanece fora desse teste de escrita, pois seu adaptador só abre no ambiente de produção. Teste a entrada pública no Worker separado com uma base fictícia. Em caso de falha, desative as flags, redeploye no mesmo ambiente e restaure a versão anterior do Apps Script.

## Hospedagem alternativa do CRM e formulário

[`wrangler.crm.jsonc`](../../wrangler.crm.jsonc) empacota o site estático e os dois endpoints do CRM em Cloudflare Workers. Use o ambiente `homologacao` para a validação remota com base fictícia. Consulte o [checklist de liberação](GO-LIVE.md) para o roteiro, os limites do plano e o rollback.

- [Termos da Vercel](https://vercel.com/legal/terms)
- [Limites do Cloudflare Workers](https://developers.cloudflare.com/workers/platform/limits/)
- [Cotas do Google Apps Script](https://developers.google.com/apps-script/guides/services/quotas)


## Parcelas e recebimentos

Execute `initializeCrmFinance` no editor da mesma base fictícia para criar `PARCELAS` e `RECEBIMENTOS`. A migração preserva as doze abas e pode ser repetida. Com as duas novas abas, o painel permite informar a forma de pagamento, cadastrar um plano cujo total coincide com o valor contratado e registrar recebimentos parciais. Saldo a receber, saldo vencido e recebimentos do mês consideram somente os lançamentos financeiros registrados. Vendas antigas ficam disponíveis para cadastramento do plano. O CRM registra valores e datas, sem processar pagamentos.

## Resumo interno e backups

Crie um projeto Apps Script separado na conta PINCIO e adicione `apps-script/pincio-crm-automation/Code.gs` e seu manifesto. Esse projeto é executado por gatilho privado e requer autorização do titular para Sheets, Drive e envio por Gmail. Configure `PINCIO_CRM_OWNER_EMAIL`, `PINCIO_CRM_SHEET_ID`, `PINCIO_CRM_ADMIN_EMAIL` e, para backup, `PINCIO_CRM_BACKUP_FOLDER_ID` apontando para uma pasta privada de propriedade do executor. O e-mail proprietário e o destinatário do resumo devem ser a mesma conta administrativa autorizada. Execute `installCrmDailyAutomation` para agendar a execução diária a partir das 8h de São Paulo.

As rotinas só executam quando suas propriedades individuais, `PINCIO_CRM_DAILY_EMAIL_ENABLED` e `PINCIO_CRM_BACKUP_ENABLED`, forem definidas como `1`. Valide em uma base fictícia antes de autorizar o acionamento operacional. Apenas o proprietário configurado, cadastrado como administrador ativo, pode receber o resumo, que libera contagens sem dados de leads. Os avisos incluem retornos e tarefas vencidos, processos sem movimentação e parcelas atrasadas. Ajuste `PINCIO_CRM_STALE_PROCESS_DAYS` para alterar a janela padrão de 7 dias. Cada backup cria uma cópia privada por data e não exclui cópias antigas. Revise o espaço disponível e a retenção no Drive.

Para provar recuperação sem tocar na base ativa, configure `PINCIO_CRM_RECOVERY_FOLDER_ID` com outra pasta privada e exclusiva do mesmo proprietário. Depois que o backup diário existir, execute manualmente `testCrmBackupRecovery`; a função cria uma nova cópia de teste, compara as 14 abas, dimensões e cabeçalhos e mantém a cópia para inspeção. `checkCrmDailyAutomation` informa flags, gatilho e os últimos estados de backup, resumo e recuperação sem devolver IDs, destinatários ou dados pessoais. Nenhuma exclusão automática de backups é executada.

No painel, administradores podem atribuir leads a membros ativos e editar os três intervalos de retorno. Os intervalos passam a valer em novos registros de contato. Em Serviços, a equipe pode registrar pendências documentais na linha do tempo sem avançar a etapa. Configure os fluxos por serviço na aba `FLUXOS`.


## Instalação simplificada a partir do modelo vazio de 14 abas

1. Use uma cópia pessoal da planilha-modelo, confirmando que o proprietário é o titular PINCIO. Não utilize a base pertencente à outra empresa. Em Extensões > Apps Script abra o projeto vinculado.
2. Substitua Code.gs pelo conteúdo de [PINCIO_CRM.gs](install/PINCIO_CRM.gs), pacote único. Não adicione Code.gs e Setup.gs separadamente neste mesmo projeto, pois o pacote já contém ambos. Habilite o serviço avançado Google Sheets v4 e use o [manifesto](../../apps-script/pincio-crm/appsscript.json) original.
3. Execute configureCrmFromBoundSheet e autorize o acesso na conta pessoal. O helper verifica as 14 abas, a ausência de registros operacionais, a existência de um único administrador ativo e a configuração em homologação. Ele vincula a planilha e configura o e-mail do administrador sem habilitar a operação.
4. Gere localmente um segredo aleatório forte de 32 bytes (por exemplo, `openssl rand -hex 32` em terminal próprio), guarde-o no gerenciador de senhas e configure PINCIO_CRM_SHARED_SECRET diretamente nas propriedades do script e na Vercel. Nunca envie esse valor por chat nem versione o segredo. Execute checkCrmSetup para confirmar a base, finanças, administrador e presença de segredo sem revelar valores.
5. Implante o aplicativo web como o usuário proprietário. Configure acesso de rede para permitir POST do servidor; a planilha permanece privada e todas as operações de dados exigem HMAC. Teste somente com base fictícia e mantenha as flags desativadas até concluir as verificações.
6. No Google Cloud, crie cliente Web e use a origem estável da branch de homologação e o callback exato informado na Vercel. Configure o OAuth e o endereço publicado do script nas variáveis privadas, restritas à branch. Depois do redeploy, valide login autorizado, bloqueio de outras contas e a gravação fictícia. Não promova para produção antes da revisão de hospedagem e proteção de dados.

## Aviso por e-mail de lead novo

Todo lead novo do formulário público (não duplicado) gera um e-mail com nome, WhatsApp, serviço, mensagem e protocolo, via Resend (`server/leads/notify-email.mjs`). Falha no e-mail nunca bloqueia a gravação do lead. Variáveis no ambiente do intake (Worker `pincio-homologacao`/CRM e/ou Vercel, conforme onde `/api/leads` estiver ativo):

- `RESEND_API_KEY` (obrigatória para ligar o aviso; sem ela, nada muda)
- `PINCIO_LEAD_NOTIFY_TO` (opcional; padrão `pincioassessoria@gmail.com`)
- `PINCIO_LEAD_NOTIFY_FROM` (opcional; padrão `PINCIO <onboarding@resend.dev>`, que sem domínio verificado só entrega ao e-mail dono da conta Resend)

Plano gratuito da Resend cobre o volume do formulário. Para remetente `@pincioassessoria.com.br`, verificar o domínio na Resend (DNS no Cloudflare) e ajustar `PINCIO_LEAD_NOTIFY_FROM`.
