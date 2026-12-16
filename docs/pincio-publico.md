# PINCIO · site público

O site oficial é [pincioassessoria.com.br](https://pincioassessoria.com.br/) e usa o Worker `pincio`. O www redireciona para o endereço sem www e preserva os parâmetros de campanha. O endereço [workers.dev](https://pincio.oliveira-assessoria-site.workers.dev/) permanece disponível como alternativa. Os dois endereços utilizam URLs canônicas do domínio oficial. O CRM permanece no Worker `pincio-homologacao` e recebe somente os dados do formulário por meio do vínculo de serviço `INTAKE`. As credenciais ficam no próprio CRM. A área de imposto de renda roda localmente no navegador e permanece fora do índice.

## Validação e publicação

Na raiz do repositório, com Node.js 24 e Wrangler configurado na conta da PINCIO, execute os testes locais e monte a pasta de distribuição.

```sh
node tests/pincio-public.mjs
node tests/curso-aire.mjs
node scripts/build-public.mjs
node tests/pincio-dominio.mjs
npx wrangler deploy --config wrangler.public.jsonc
```

A lista de arquivos em `scripts/build-public.mjs` controla o que é publicado. Inclua ali as novas páginas e mídias e atualize o mapa do site. Os cabeçalhos da homologação e as telas administrativas ficam fora da distribuição pública.

Os dois endereços públicos antigos da Vercel usam uma regra de projeto com redirecionamento 307 para as páginas listadas, preservando parâmetros de consulta. O Worker aceita formulários e eventos apenas quando a origem HTTPS coincide com o endereço da página. O atalho `/aire` leva a `/servicos/aire.html` e `/bot-passaporte` leva a `/assistente-passaporte`. O curso mantém `/curso-aire`.

## Acompanhamento

O Web Analytics da Cloudflare acompanha as páginas. O conjunto `pincio_site` no Analytics Engine conta carregamentos de curso e assistente e pedidos confirmados pelo CRM. Os nomes são `curso_visita`, `passaporte_visita`, `curso_aviso`, `passaporte_contato` e `assessoria_contato`. Visitas incluem recarregamentos, robôs e verificações técnicas. Um protocolo repetido com HTTP 200 não gera novo evento. A validação de 16/12/2026 inclui um aviso de teste.

Antes de abrir vendas, validar o produto, a página de pagamento da Hotmart, as condições e os materiais da equipe. Separar o clique para o checkout da compra aprovada. O formulário atual registra interesse. O assistente monta uma lista e gera lembretes locais. O titular acessa o Prenot@mi e faz o agendamento.


### Pré-lançamento de AIRE

Em `/curso-aire`, a aula interativa funciona sem cadastro. O formulário reutiliza o endpoint de contatos e envia só os dados da lista do curso. Os registros são identificados pelo prefixo `[AIRE] (Curso AIRE e FAST IT)`. A consultoria é uma contratação separada. A página do curso não carrega scripts de publicidade e não abre checkout.

O navegador conta cada etapa no máximo uma vez por carregamento da página. As requisições de estatísticas não têm corpo. A API aceita somente os nomes previstos e o servidor registra separadamente o cadastro confirmado.

| Indicador | Momento de contagem |
| --- | --- |
| curso_visita | A página abre com sucesso |
| curso_aula_inicio | O visitante responde ao primeiro caso |
| curso_aula_fim | O visitante responde ao terceiro caso |
| curso_aviso_clique | O visitante usa um atalho para a lista |
| curso_form_inicio | O visitante começa a preencher |
| curso_form_falha | A API falha ou o envio fica sem confirmação |
| curso_aviso | O CRM confirma um pedido novo com protocolo válido |

A pessoa pode entrar na lista sem fazer a aula ou sem clicar em um atalho. A contagem de avisos inclui os pedidos da página inicial. Os números não representam pessoas únicas. Para acompanhar os totais no Analytics Engine, execute a consulta abaixo.

```sql
SELECT blob1 AS etapa, SUM(_sample_interval) AS total
FROM pincio_site
WHERE timestamp >= NOW() - INTERVAL '7' DAY AND startsWith(blob1, 'curso_')
GROUP BY blob1
ORDER BY total DESC
```
