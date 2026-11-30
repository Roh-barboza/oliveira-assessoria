# Resposta a incidentes — PINCIO

## Classificação e resposta

1. **Detectar e conter:** registrar horário, ambiente e sintoma; desabilitar somente a integração afetada quando houver risco de gravação, exposição ou duplicidade.
2. **Preservar evidência mínima:** códigos de erro, versão e contagens; não copiar corpos de formulário, cookies, tokens, contatos ou documentos.
3. **Erradicar:** corrigir causa, rotacionar segredos possivelmente expostos e revisar acessos.
4. **Recuperar:** usar uma cópia privada, reconciliar protocolos e tarefas e publicar somente após regressão completa.
5. **Comunicar:** o responsável jurídico decide notificações a titulares e autoridades conforme natureza, impacto e legislação aplicável.
6. **Aprender:** registrar causa, alcance, decisão, responsável e ação preventiva.

## Ações rápidas

- Falha ou exposição no formulário: definir `PINCIO_LEADS_ENABLED=0` e confirmar resposta fechada sem protocolo falso.
- Falha de autenticação/CRM: definir `PINCIO_CRM_ENABLED=0`, revogar sessões/segredos quando necessário e preservar o site público.
- Regressão de código: reverter para a versão registrada do Worker; rollback não desfaz gravações já confirmadas.
- Apps Script: restaurar a versão anterior do deployment, sem trocar a planilha ativa por backup sem reconciliação.

O canal institucional de incidente e os contatos de decisão ainda precisam ser confirmados pelo responsável. Não divulgar o e-mail pessoal de login como canal público.

