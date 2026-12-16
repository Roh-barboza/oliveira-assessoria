# PINCIO CRM — Homologação e uso diário

## Uso do CRM

1. Abra o Preview e entre com a conta Google autorizada. Use **Atualizar painel** para buscar o estado mais recente.
2. Em **Leads**, registre o nome, WhatsApp e serviço. Os filtros localizam registros por origem e serviço. O Kanban mostra as etapas do funil.
3. Abra o lead para registrar o resultado de um contato, ajustar o retorno ou lançar uma venda. A venda gera o cliente e o fluxo do serviço.
4. Em **Tarefas**, acompanhe os retornos e vencimentos. Em **Serviços**, registre pendências e conclua etapas à medida que o atendimento avança.
5. Em **Financeiro**, use uma parcela para pagamento à vista ou divida o total em várias parcelas. Registre cada recebimento com o valor e a data efetivos. Valores contratados, recebidos e a receber têm significados diferentes.
6. Se um envio ficar sem confirmação, repita com os mesmos dados na mesma página para reutilizar o identificador. Se o painel estiver desatualizado, atualize antes de continuar. Use **Sair** ao terminar.

## Consulta de registros antigos

O painel mostra 25 resultados por página. **Anterior**, **Próxima** e o seletor de página aparecem quando há mais de uma página. Leads, tarefas, clientes, vendas, serviços, planos de pagamento e parcelas têm páginas independentes. A troca de aba preserva a posição. Tarefas pendentes seguem a ordem de vencimento. As demais listas começam pelas últimas linhas gravadas.

A busca por nome, telefone, serviço ou protocolo percorre toda a base carregada pelo Apps Script antes da paginação. Ela ignora acentos nos nomes e aceita telefones com pontuação. Mudar a pesquisa volta à primeira página das listas. Origem e serviço filtram apenas o funil. Os indicadores gerais e financeiros continuam refletindo a base completa. Em históricos de contatos, etapas e serviços do cliente, use **Carregar mais** para consultar os próximos 25 itens.

A consulta usa o corpo de uma requisição autenticada e não coloca o termo na URL. A abertura do painel, a busca e a navegação não gravam linhas em OPERACOES. As páginas refletem a planilha no momento da consulta. Novas inclusões e baixas podem mudar a posição dos registros entre leituras. Use o protocolo para localizar uma ficha específica.

### Atualização e validação

1. Use uma cópia privada com dados fictícios. Confira o vínculo da implantação do Apps Script com essa cópia na conta proprietária. Não altere o modo de uma base desconhecida.
2. Atualize a implantação de teste do aplicativo web com [PINCIO_CRM.gs](install/PINCIO_CRM.gs). O arquivo reúne Code.gs e Setup.gs. Preserve as propriedades e a URL da implantação. A paginação não exige novas colunas nem a reinicialização da planilha.
3. Use o site e a API da mesma revisão. Uma implantação antiga do Apps Script continua enviando listas limitadas. O painel antigo pode mostrar apenas parte da base. Se a versão instalada ainda não devolver `pagination`, o novo painel mantém o aviso de cobertura quando identifica esses limites.
4. Em ambiente isolado, envie um contato fictício no site, anote o protocolo e repita os mesmos dados. Procure o protocolo no CRM com uma conta autorizada. Confira um lead de origem site, uma tarefa pendente de primeiro contato e uma entrada de criação na auditoria. O reenvio pode gerar outro identificador em OPERACOES, mas deve devolver o mesmo protocolo.
5. Execute `npm run test:crm` no clone com dependências e Chrome disponíveis. O teste automatizado usa o navegador, os handlers e o código do Apps Script com sessão e serviços do Google simulados. A validação da implantação hospedada e do login real é uma etapa independente.

## Segurança e integridade

- O Google verifica a identidade. O backend exige a lista de e-mails permitidos e o cadastro de usuário ativo na planilha. A sessão tem validade de oito horas e usa cookie HttpOnly, Secure e SameSite. A autorização é verificada novamente no Apps Script.
- Chamadas à planilha usam assinatura HMAC e janela de cinco minutos. A origem é verificada pelo backend e operações de escrita exigem formato e tamanho definidos. Administradores podem alterar responsáveis e cadências. A equipe autorizada compartilha a visão dos registros.
- O Apps Script serializa operações com trava e envia um lote de mudanças para o Sheets. O identificador e o hash da operação protegem novas tentativas. As células de texto são escritas como texto explícito, inclusive textos iniciados por sinais de fórmula. Eventuais exportações para outros formatos precisam preservar essa proteção.
- Os valores financeiros são armazenados em centavos. A soma das parcelas deve igualar a venda e cada recebimento é limitado ao saldo. A aba AUDITORIA registra ações e entidades. O histórico é editável pelo proprietário da planilha e precisa de controle de acesso.
- O backend lê a base sob trava e limita cada aba a 15.000 linhas. Monitore latência, volume nas abas OPERACOES e AUDITORIA e quotas do Google. Qualquer política de arquivamento precisa preservar auditoria, relacionamentos e proteção contra novas tentativas. Teste restauração em cópia privada antes de trocar a base ativa.

## Operação com dados pessoais

- Defina a finalidade e a base legal do tratamento por formulário. Acompanhe as solicitações de acesso e exclusão, inclusive nos backups. Defina prazos de retenção conforme finalidade e obrigações aplicáveis e documente exceções.
- Preserve a planilha e o diretório de backup privados. Verifique proprietários, colaboradores e acessos efetivos. Antes de uso real, teste a restauração e confirme o inventário de integrações e os destinatários dos relatórios.
- O formulário consular usa validação, honeypot, limitação de envios na base e confirmação após armazenamento. Homologue o fluxo completo em uma base fictícia antes de habilitar a captação. Revise separadamente o formulário de IR e as interfaces legadas antes de redirecionar dados ao CRM.
- O backup do Apps Script gera uma cópia por dia e o resumo usa contagens internas. O gatilho de 8h usa America/Sao_Paulo e pode executar ao longo da hora. A instalação exige autorização da conta pessoal para Drive, Sheets e e-mail. As rotinas atuais preservam todas as cópias. Defina retenção e verifique a capacidade do Drive antes da operação real.

## Hospedagem

O Worker encaminha as APIs do CRM e do formulário e serve os arquivos estáticos. O empacotamento local pelo Wrangler passou. Um ambiente separado requer conta Cloudflare, endereço estável, autorização OAuth para o callback, segredos configurados no Worker e teste com base fictícia. O endpoint público deve permanecer desligado até a homologação de segurança e privacidade.

O Workers Free tem limite de 100.000 requisições por dia e 10 ms de CPU por invocação. A Cloudflare indica workers.dev para projetos pessoais ou não críticos e recomenda rota própria ou domínio personalizado para produção. A avaliação comercial deve considerar os termos vigentes e a disponibilidade necessária. Consulte [limites do Workers](https://developers.cloudflare.com/workers/platform/limits/), [orientação sobre workers.dev](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/), [termos da Cloudflare](https://www.cloudflare.com/terms/) e [cotas do Apps Script](https://developers.google.com/apps-script/guides/services/quotas).
