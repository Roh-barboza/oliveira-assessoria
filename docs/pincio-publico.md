# PINCIO · site público

A versão pública fica em https://pincio.oliveira-assessoria-site.workers.dev/ e usa o Worker `pincio`. O CRM permanece no Worker `pincio-homologacao` e recebe somente os dados do formulário por meio do vínculo de serviço `INTAKE`. As credenciais ficam no próprio CRM. A área de imposto de renda roda localmente no navegador e permanece fora do índice.

## Validação e publicação

Na raiz do repositório, com Node.js 24 e Wrangler configurado na conta da PINCIO, execute os testes locais e monte a pasta de distribuição.

```sh
node tests/pincio-public.mjs
node scripts/build-public.mjs
npx wrangler deploy --config wrangler.public.jsonc
```

A lista de arquivos em `scripts/build-public.mjs` controla o que é publicado. Inclua ali as novas páginas e mídias e atualize o mapa do site. Os cabeçalhos da homologação e as telas administrativas ficam fora da distribuição pública.

Os dois endereços públicos antigos da Vercel usam uma regra de projeto com redirecionamento 307 para as páginas listadas, preservando parâmetros de consulta. Ao trocar de domínio, revisar a regra, as URLs canônicas, os metadados, o sitemap, robots.txt, a origem do Worker e a configuração do Web Analytics.

## Acompanhamento

O Web Analytics da Cloudflare acompanha as páginas. O conjunto `pincio_site` no Analytics Engine conta carregamentos de curso e assistente e pedidos confirmados pelo CRM. Os nomes são `curso_visita`, `passaporte_visita`, `curso_aviso`, `passaporte_contato` e `assessoria_contato`. Visitas incluem recarregamentos, robôs e verificações técnicas. Um protocolo repetido com HTTP 200 não gera novo evento. A validação de 16/12/2026 inclui um aviso de teste.

Antes de abrir vendas, validar o produto, a página de pagamento da Hotmart, as condições e os materiais da equipe. Separar o clique para o checkout da compra aprovada. O formulário atual registra interesse. O assistente monta uma lista e gera lembretes locais. O titular acessa o Prenot@mi e faz o agendamento.
