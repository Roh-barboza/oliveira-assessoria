# PINCIO · sistema visual de /curso-aire

Extração da base fcc389f em landing/site.css, curso-aire.css, page-motion.css e ofertas.css, confrontada com o CSS servido em /curso-aire.css?v=c645f7ab6a. A marca em assets/logo-mark-pincio.svg reúne o pinheiro, o terraço do Pincio e um filete tricolor. A fotografia local de Roma tem crédito e licença em assets/pincio-fotografia-licenca.json.

## Paleta e tipografia

| Token | Cor | Uso |
|---|---|---|
| night | #021c19 | palco, cabeçalho e rodapé |
| forest-deep / forest / forest-soft | #061f1b / #0b332b / #17483d | profundidade, texto, superfícies |
| paper / cream | #fffdfa / #f7f2e9 | papel da ficha, alternância de seções |
| ink / muted / line | #202a26 / #5d665f / #deded3 | leitura, notas e divisórias |
| gold / champagne | #c8a767 / #f1d39b | detalhes, ênfase sobre verde |
| CTA | #f2d7a1 → #d8b271 | ação principal com tinta #08251e |
| bronze / wine | #72541e / #782b3c | legenda no claro, erros |

DM Sans variável 400–700 para corpo (16 px, entrelinha 1,65), controles e etiquetas. Playfair Display variável 500–700 para títulos e numerais. H1 de referência 3,35–5,3 rem, peso 500, entrelinha 1,08 e tracking −0,05 em. H2 de 2–3,3 rem, 1,16 e −0,035 em. H3 de 1,32–1,68 rem e −0,02 em. Ênfase minúscula em itálico, sintetizado pelo navegador sobre a fonte local. Eyebrow de 0,705 rem, 700, tracking 0,14 em, caixa alta e traço horizontal. Subsets latinos WOFF2 com swap.

## Composição e controles

- Shell de 1240 px com margens mínimas de 20 px no celular e 32 px no desktop. Seções de 64–104 px de respiro. Cena original em duas colunas 0,9/1,1, passos em grade, FAQ 2/3. Empilhar no celular.
- Raio base de 4 px, CTA de 6 px e moldura de 1,05 rem. Borda fina, sombra da cena de 0 1.5rem 3.5rem #00130f88. CTA com seta, 3,4 rem de altura mínima e luz 0 3px 25px #e7bf7126. Ação secundária em texto. Badge compacto com fundo tonal e rótulo legível.
- FAQ nativo com divisórias e indicador +/−. Barra de ação móvel no rodapé com margem de segurança. Feedback de foco por contorno.
- Interações de 250 ms, elevação de 2 px. Entrada de página de 570 ms em cubic-bezier(.2,.75,.25,1), quadro de 1080 ms em cubic-bezier(.2,.73,.22,1), revelação de 700 ms e deslocamento de 22 px. Animar somente opacidade e transformação.
- Movimento ambiente desde a abertura, sem depender da rolagem. Fotos em ciclos alternados de 6,4 s, ficha em 5,2 s e título em 5 s, com aceleração e desaceleração suaves. Reduzir Movimento suaviza o deslocamento do título de ±5 para ±3,5 px e mantém a cena em movimento. Oferecer pausa e retomada por toque. Manter botões e campos imóveis.

## Aplicação à análise

A abertura aproxima a ficha do visitante como uma pasta de papel com a marca do terraço. A foto de Roma dá contexto. A mesma linguagem reaparece na simulação e no pedido de análise. A seção de risco usa papel e números editoriais. A assessoria tem passos e serviços ordenados. A prévia e o guia ocupam uma única seção secundária. O CTA dourado conduz à análise. Reservar a área dos cinco casos e manter as ações principais ao alcance do polegar.
