# Passaporte | Integração de homologação

A configuração separada em `wrangler.passport-staging.jsonc` mantém o Worker de entrada sem rota pública, sem URL de prévia, sem conexão com o CRM real e sem acesso à base de licenças. O servidor de licenças e o serviço de e-mail ficam privados. A configuração de produção permanece intacta.

## Serviços da homologação

| Vínculo | Destino privado |
|---|---|
| `PASSPORT` na entrada | `pincio-passaporte-qa-licencas` |
| `DELIVERY` nas licenças | `pincio-passaporte-qa-entrega` |
| `DB` nas licenças | `pincio-passaporte-qa-20261223` |

O serviço privado de licenças deve manter `COMMERCE_ENABLED=0` e `TRIAL_ENABLED=0`. Esses dois controles pertencem ao serviço de licenças e não são lidos pelo Worker de entrada.

## Contrato da integração

| Rota POST | Tamanho máximo | Limite sugerido por origem de rede | Serviço |
|---|---:|---:|---|
| `/api/passaporte/licenca` | 2.048 bytes | 20 por minuto | Validação e ativação de licença |
| `/api/passaporte/hotmart` | 65.536 bytes | 120 por minuto | Eventos da Hotmart |

O limite de tráfego da Cloudflare é aproximado por localização. Os identificadores dos dois limitadores precisam ser exclusivos na conta de homologação. Somente os dados que chegam pela borda da Cloudflare podem fornecer o endereço de origem para essa contagem. Sem serviço, origem de rede ou limitador, a ponte recusa a chamada. Não há rota pública de teste gratuito, consulta administrativa ou emissão avulsa.

O serviço privado recebe o cabeçalho de autenticação da Hotmart apenas na rota de eventos. Ele confere a credencial, o produto, a oferta e os dados da compra. Mantenha o comércio e o teste desligados nesse serviço. A entrega usa um serviço interno separado. Segredos e dados reais ficam fora deste repositório.

## Validação local

Com Node 24, na raiz do projeto, execute os comandos abaixo. Eles não fazem compra nem enviam e-mail.

```sh
node scripts/build-public.mjs
node --test tests/pincio-passaporte-bridge.test.mjs tests/pincio-release-public.test.mjs
node tests/pincio-conversion-journeys.mjs
node tests/pincio-dominio.mjs
```

Os testes da ponte usam um serviço simulado. Para testar o conjunto privado, uma chamada interna de homologação deve usar o domínio canônico no objeto Request, sempre via binding ou simulação local. O código da ponte não chama o domínio pela rede. Use base de dados isolada, destinatário fictício e transporte simulado.

## Reversão

A versão anterior do site está no commit `d65f597207c912395d598af93cbdf881dfe39ce8`. Retornar àquela revisão remove a ponte sem alterar o banco privado. A configuração de homologação não deve substituir `wrangler.public.jsonc`.

## Referências

- [Limites de requisições no Cloudflare Workers](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/)
- [Service bindings via HTTP](https://developers.cloudflare.com/workers/runtime-apis/bindings/service-bindings/http/)
