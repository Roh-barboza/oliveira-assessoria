# Política de backup e recuperação — PINCIO

## Escopo e controles

- Fonte operacional: planilha privada do CRM; o backup diário é uma cópia privada no Google Drive da conta proprietária autorizada.
- A pasta e cada cópia não podem ter editores ou leitores adicionais. Compartilhamento por link é proibido.
- O resumo diário contém apenas contagens operacionais, sem nomes, contatos, mensagens ou documentos.
- Segredos, tokens e credenciais não entram em planilhas, backups, relatórios ou logs.
- Nenhuma cópia é apagada automaticamente enquanto a política de retenção não estiver aprovada.

## Recuperação segura

1. Identificar a cópia pelo horário e registrar o motivo do ensaio ou incidente.
2. Criar uma cópia em pasta privada de recuperação; nunca restaurar diretamente sobre a base ativa.
3. Comparar as 14 abas obrigatórias, dimensões e cabeçalhos.
4. Validar relações entre protocolo, lead e tarefa com dados fictícios.
5. Para incidente real, reconciliar alterações posteriores ao backup antes de qualquer troca de base.
6. Registrar resultado e responsável; remover a cópia de ensaio apenas depois da aprovação da política de retenção.

O método manual `testCrmBackupRecovery()` implementa o ensaio não destrutivo. `checkCrmDailyAutomation()` expõe somente estados seguros, sem IDs, e-mails ou dados de clientes.

