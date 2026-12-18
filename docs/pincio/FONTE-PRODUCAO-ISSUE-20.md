# PINCIO em produção em 18/12/2026

- Fonte pública conferida no commit `d0716c7860fdca6300b685246f0b43fd754d888a`, da branch `preview/pincio-imagens-servicos-2026-12-17`.
- Cloudflare Worker `pincio`, deployment `928a0a57-670d-4a7e-a620-cde7a164c438`, versão `d6828512-bde4-4b1e-8314-613a608956eb` com 100% do tráfego. O módulo `server/public-site.mjs` coincidiu byte a byte com o módulo publicado.
- `node scripts/build-public.mjs` preparou 118 arquivos. Cada SHA-256 do build coincidiu com a resposta HTTP de `https://pincioassessoria.com.br`, incluindo as 32 entradas de `sitemap.xml`, a ficha `/ir/formulario.html` e todos os recursos estáticos da lista de publicação.
- Uma instância isolada do Wrangler executou o mesmo Worker com os artefatos do build. Os 118 SHA-256 coincidiram novamente. O preview usou CRM simulado, sem gravar registros reais.
- `node tests/pincio-dominio.mjs` passou. Abrange as 32 rotas canônicas nas duas origens aceitas, atalhos, redirecionamentos, cache e contratos de captura com CRM simulado.

Para reconstruir a referência, use os arquivos `scripts/build-public.mjs`, `server/public-site.mjs` e `wrangler.public.jsonc` deste commit. A opção `--dry-run` permite empacotar a configuração do Worker sem publicação. Os bindings `ASSETS`, `EVENTS` e `INTAKE` são provisionados no Cloudflare. O código versionado não inclui os dados do CRM, credenciais ou estado de configuração da conta Cloudflare.
