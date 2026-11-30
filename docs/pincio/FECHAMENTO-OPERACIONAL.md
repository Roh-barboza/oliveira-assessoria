# Fechamento operacional PINCIO — 29/11/2026

## Ambiente confirmado
- Worker pincio-homologacao, origem https://pincio-homologacao.oliveira-assessoria-site.workers.dev.
- Visual publicado: versão 247d03a0-811f-45e8-9865-71981811cdbe, commit e8806ae8035657acd1cc3df718605a6515a4c710.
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

## Proposta de retenção — não aplicada
- Leads não convertidos: revisar necessidade após 90 dias da última interação e eliminar/anonimizar em até 180 dias se não houver finalidade legítima vigente.
- Clientes e contratos: prazos definidos por categoria, obrigações legais e exercício regular de direitos; não aplicar exclusão indiscriminada.
- Backups: janela rotativa de 30 dias; cópias semanais por 90 dias somente se justificadas, acesso mínimo e teste em cópia. Preservar retenções legais e litígios. Nenhuma exclusão automática habilitada.
- Monitoramento: sondagens GET de disponibilidade, sem corpos, cookies, credenciais ou parâmetros OAuth.
