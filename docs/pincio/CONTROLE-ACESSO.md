# Controle de acesso — PINCIO

## Regras mínimas

- Conta proprietária autorizada: `rodrigo.barboza1994@gmail.com`; não usar contas da Velloso ou de terceiros.
- OAuth, Apps Script, Sheets, Drive, Cloudflare e GitHub devem usar o menor privilégio necessário.
- O CRM exige e-mail Google verificado, allowlist do Worker e usuário ativo na aba de usuários.
- Administrador gerencia configurações e usuários; operador acessa somente funções operacionais previstas. A segregação fina por responsável ainda não existe e deve ser considerada antes de dados reais.
- Remover acesso imediatamente em desligamento, suspeita de comprometimento ou mudança de função.
- Revisar usuários ativos e compartilhamentos mensalmente, registrando data, responsável e resultado sem copiar dados pessoais.

## Proibições

- Não compartilhar contas, senhas, códigos, tokens ou links públicos de arquivos.
- Não inserir segredos em commits, planilhas, tickets, logs ou mensagens.
- Não testar contas não autorizadas nem reutilizar credenciais de outro projeto.

## Evidência de homologação

Antes da liberação real, registrar: login do administrador, permissões de operador autorizado, bloqueio de usuário ausente/inativo, logout, expiração e ausência de cache nas respostas privadas. Testes que exigem uma segunda identidade dependem de conta fictícia autorizada pelo responsável; não usar terceiros como substitutos.

