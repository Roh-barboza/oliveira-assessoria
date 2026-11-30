# Manual operacional — PINCIO

## Rotina diária

1. Verificar disponibilidade da página inicial e dos endpoints públicos sem enviar dados.
2. Conferir falhas e códigos agregados no Cloudflare e execuções do Apps Script, sem abrir dados pessoais desnecessariamente.
3. No CRM, tratar tarefas vencidas, retornos e processos parados; não enviar mensagens automáticas a contatos de teste.
4. Conferir o estado seguro do backup e do resumo diário com `checkCrmDailyAutomation()`.
5. Registrar incidente ou desvio; não silenciar erro emitindo protocolo de sucesso.

## Rotina mensal

- Revisar usuários, allowlist, compartilhamentos do Drive, cotas, versões e segredos a vencer.
- Ensaiar recuperação em cópia privada e fictícia.
- Revisar retenção pendente, documentos legais, fontes editoriais e links públicos.
- Validar acessibilidade, desempenho, navegação móvel e cabeçalhos de segurança.

## Editorial

- A automação gera apenas rascunhos. Publicação exige fonte oficial, revisão humana registrada, capa com licença, CTA interno pertinente e aprovação explícita.
- Não criar segunda automação nem comprar API. Não liberar indexação geral enquanto os dados legais e a origem definitiva não estiverem aprovados.

## Mudança e rollback

- Toda mudança passa por branch, testes, revisão e versão identificável.
- Cloudflare é a hospedagem principal; Vercel permanece referência e não deve ser alterada sem necessidade.
- Em regressão, usar a versão de rollback registrada e reconciliar gravações posteriores. Nunca restaurar backup por cima da base ativa sem comparação.

