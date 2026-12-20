# PINCIO · Movimento no celular

**Revisão privada de 20/12/2026. Produção aguarda aprovação de Rodrigo.** A base `419f9e1` já inclui o original da equipe `4f974fe`. Não houve outro conflito de integração.

## O que mudou

O bloqueio global em `site.css` desligava as animações quando o sistema pedia menos movimento. O domínio tinha uma correção parcial em um arquivo ausente da branch. O seletor usado ali para o AIRE não alcançava a foto da versão premium. O blog também ficava de fora.

- A home mantém avião, rota e mapa alinhados. A foto de Roma acompanha a rolagem e continua em movimento com a tela parada.
- No AIRE, a paisagem se aproxima enquanto a ficha muda de inclinação. O link, o formulário e os botões mantêm a posição.
- O assistente movimenta passaporte e bússola. Nos serviços a foto se move dentro da área do degradê. O blog anima a capa e as fotos dos artigos. Títulos sobem e descem em todas as páginas. Nas aberturas sem foto há um mapa ou um traço dourado.
- Reduzir Movimento mantém a animação ambiente e reduz a amplitude do título. O controle de pausa e retomada fica na cena da home e no cabeçalho das demais páginas. O navegador pausa camadas fora da área visível. A animação CSS usa transformação e opacidade.

## Prova com a tela parada

Playwright em WebKit e Chromium, com toque e tela de 390 × 844. As capturas são de navegadores emulados. O teste não usou um iPhone físico. Nenhuma página foi rolada durante os cinco segundos de observação.

| Cenário | WebKit | Chromium |
|---|---:|---:|
| Reduzir Movimento ativado | 35/35 | 35/35 |
| Preferência padrão, amostra das páginas principais | 10/10 | 10/10 |

Com a preferência ativada, houve mudança na transformação do título e da imagem ou detalhe entre 1 e 3 segundos em todas as páginas. No WebKit, os títulos subiram de 4,1 a 4,4 px nesse intervalo. Entre os prints de 1 e 5 segundos, a ficha do AIRE subiu 12,7 px. As larguras continuaram em 390 px. No Chromium, o CLS foi zero nas 35 páginas. Nenhuma requisitou o vídeo antes do toque. A reprodução avançou após o toque nos dois navegadores.

O teste de pausa e retomada passou nas 35 páginas. A verificação de cabeçalhos em 19 páginas e 14 larguras entre 320 e 1440 px não encontrou sobreposição de controles nem rolagem horizontal. O teste do AIRE cobriu menu, rolagem, ficha, formulário, teclado simulado, barra inferior, FAQ e popup nos dois navegadores em 360 × 740, 390 × 844 e 430 × 932.

## Desempenho de /curso-aire

Medianas de três rodadas do Lighthouse 13.6 móvel na prévia local, com gzip, 4G simulado, CPU 4× e terceiros bloqueados. As notas desta revisão foram 99, 98 e 98. As medições de laboratório não incluem a rede de produção.

| Medida | Integração anterior | Com movimento |
|---|---:|---:|
| Desempenho | 97 | 98 |
| LCP | 1,96 s | 1,96 s |
| TBT | 168 ms | 112 ms |
| CLS | 0 | 0 |
| Transferência inicial | 161.767 B | 165.286 B |

O INP foi medido separadamente com web-vitals e interações no Chromium, sob 4G e CPU 4×. Foram 104 ms a 360 px, 72 ms a 390 px e 64 ms a 430 px. A ficha manteve a altura ao trocar de caso.

## Conferência de versões

O build público de 130 arquivos aplica os primeiros 12 dígitos do SHA-256 dos bytes finais a cada CSS e JS local. O teste HTTP conferiu as referências no HTML de 35 páginas e os hashes completos dos 29 arquivos da prévia. A pasta de publicação é `dist-pincio-public`. A pasta `landing` contém os originais e não inclui a montagem do build.

| Arquivo | Versão na prévia |
|---|---|
| ambient-motion.css | `967ba4fc3dc3` |
| ambient-motion.js | `f0fe9096fbe2` |
| site.css | `880765db5371` |
| site-aire.css | `acee1d281e84` |
| curso-aire.css | `fa78fb16e995` |
| cinema.js | `3491007f84a1` |
| kinetic-type.js | `4b4e65be54d7` |
| scroll-motion.js | `892943f9d3f2` |
| page-motion.css | `ac17e5bc7f6e` |

No domínio público, home, AIRE, assistente e os serviços AIRE e passaporte ainda referenciavam `ambient-motion.css?v=9849fca6db`. O SHA-256 desse CSS começa com `72f6a3f910a9`. A capa do blog e o artigo sobre AIRE consultados não carregavam o arquivo. Nenhuma das sete páginas apresentou valor em reais.

## Testes e pendências

Passaram o build, 45 testes específicos e as suítes de movimento, cinema, AIRE, domínio, Worker público e ausência de preço. CRM e eventos foram simulados. A captura na planilha e a notificação real continuam pendentes conforme a [auditoria de integração](AUDITORIA-CURSO-AIRE.md).

O comando geral `npm test` parou na divergência preexistente em `tests/public-site.mjs:204`. A home retorna “Solicitação recebida” e o teste espera “Solicitação enviada”. Essa asserção permanece intacta.

Para reproduzir a verificação local, execute na raiz do projeto com Node 24 e Chromium.

```sh
node scripts/build-public.mjs
node tests/pincio-motion.mjs
node tests/curso-aire.mjs
npm run test:cinema
```

Após a aprovação de Rodrigo e o deploy único do Worker público, Codex deve comparar versões e hashes com o mesmo build e testar a navegação no domínio. Este comando de leitura verifica as referências no HTML, os tipos e os bytes de CSS e JS.

```sh
node tests/pincio-motion.mjs --verify=https://pincioassessoria.com.br
```
