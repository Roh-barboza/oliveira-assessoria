# Fechamento operacional PINCIO — 30/11/2026

## Ambiente confirmado
- Worker pincio-homologacao, origem https://pincio-homologacao.oliveira-assessoria-site.workers.dev.
- Versão publicada após a integração editorial: 5234b42d-8549-43fa-b2c4-687bda13bfb8, deployment b8f2d18a-c92f-4016-8490-8fd4e156548c, commit 984c9567bb285e5d281e37d499f0170f39286177.
- Versão visual anterior preservada: 247d03a0-811f-45e8-9865-71981811cdbe. O visual aprovado não foi redesenhado.
- Workers Builds conectado à branch feature/pincio-crm-sheets, com testes, --keep-vars e flags explícitas.
- Rollback anterior: cd88b4ab-ba83-4939-bad9-f4bdd2c32e27. Não reverter registros sem reconciliação.
- Vercel preservada como referência.

## Pendências de validação
- Confirmar que deployment Apps Script aponta para a base fictícia isolada; a cópia localizada no Drive está em modo homologacao, sem leads e tarefas. Não alterar modo nem base real sem essa confirmação.
- Testar login de admin e operador, bloqueio de usuário não autorizado, logout e lead fictício com protocolo único e tarefa única. Não usar dados de terceiros.
- Confirmar backup e resumo automático pela conta proprietária; verificar pasta privada e restaurar em cópia separada.
- Confirmar identificação legal da prestadora/controlador e canal de privacidade. Não divulgar e-mail pessoal de login.
- Rascunho AIRE exige revisão humana registrada. Não declarar publicação sem conferência ao vivo.
- Preservar noindex até aprovação comercial; manter CRM, APIs e formulário fiscal fora dos índices.

## Controles documentados

- `POLITICA-RETENCAO.md`: matriz proposta, exceções e aprovações pendentes.
- `POLITICA-BACKUP.md`: cópia privada e recuperação não destrutiva.
- `CONTROLE-ACESSO.md`: menor privilégio, conta autorizada e evidências de homologação.
- `RESPOSTA-INCIDENTES.md`: contenção, evidência mínima, recuperação e comunicação.
- `DIREITOS-TITULARES.md`: fluxo de atendimento sem coleta excessiva.
- `MANUAL-OPERACIONAL.md`: rotinas diária/mensal, editorial, mudança e rollback.

## Proposta de retenção — não aplicada
- Leads não convertidos: revisar necessidade após 90 dias da última interação e eliminar/anonimizar em até 180 dias se não houver finalidade legítima vigente.
- Clientes e contratos: prazos definidos por categoria, obrigações legais e exercício regular de direitos; não aplicar exclusão indiscriminada.
- Backups: janela rotativa de 30 dias; cópias semanais por 90 dias somente se justificadas, acesso mínimo e teste em cópia. Preservar retenções legais e litígios. Nenhuma exclusão automática habilitada.
- Monitoramento: sondagens GET de disponibilidade, sem corpos, cookies, credenciais ou parâmetros OAuth.
