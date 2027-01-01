# PINCIO | Candidato isolado para entrada por e-mail (01/01/2027 BRT)

## O que foi verificado na produção (somente leitura)
- Worker público pincio: 100% na v56 c24d7468-3f98-4115-b788-9533e103f181; binding INTAKE aponta ao Worker pincio-homologacao.
- Worker de CRM pincio-homologacao: 100% na versão 31eb8d68-f5f2-49d0-8aec-cb03cd0b1943. Apesar do nome, recebe tráfego do site ativo. NÃO é sandbox.
- Na versão pública, pré-análise exige whatsapp; proxy /api/leads rejeita email. Worker de CRM valida whatsapp obrigatório. Apps Script no espelho Git usa schema LEADS sem email; EMAILS é editorial e não é pedido de atendimento.
- Deduplicação Meta: último monitor 01/01 às 03h07 em análise, sem erros ativos e sem amostra nova; manter mídia paga bloqueada. Sem novos eventos de teste.

## Código candidato (não publicado)
Base do espelho: release/pincio-v51-sync-2026-12-30 (967ea838). Inclui opção e-mail para AIRE/Fast It, validação de consentimento, preservação de telefone legado em outros serviços, recebimento pelo endpoint existente, identidade por e-mail/serviço/nome e fila com responsável ativo, protocolo após persistência, aviso interno e renderização CRM. A origem/UTM existente permanece na mensagem do primeiro pedido. Não confundir a captura editorial com o pedido comercial.
O arquivo v56-aire-email.patch contém a adaptação exata à versão pública lida, mantendo os controles de QA e Meta existentes. NÃO publicar a árvore v51 sobre v56.

## Testes locais
node --test tests/pincio-aire-email-candidate.test.mjs: 7/7 PASS. Store e Apps Script em memória, endereço .invalid, sem rede, sem lead em produção, mensagem ou evento. JS gerado também compila, inclusive a variante v56. Isso não é homologação de ponta a ponta nem prova de envio ou persistência real.
Os dez cenários do Portão A continuam sendo critérios independentes.

## Antes de implantar, em ambiente realmente isolado
1. Comparar Code.gs com o deployment Apps Script real. Fazer backup e testar restauração. Em cópia privada da planilha, acrescentar ao final de LEADS, nessa ordem: email, canal_contato, consentimento_contato_em; ao final de CLIENTES: email, canal_contato. Não sobrescrever colunas existentes. CONFIG deve conter responsavel_aire, apontando para usuário ativo autorizado. Validar cabeçalhos, tipos, acesso, todos os dados legados, e fluxo AIRE/Fast It. Sem essa migração, o schema candidato falha fechado.
2. Compilar e integrar o Worker CRM e seus assets de UI a partir do código fonte confirmado do deploy; conferir que o Worker usa somente o Apps Script de homologação isolado. O Worker chamado pincio-homologacao atual é produção, não testar por POST nele.
3. Executar testes completos existentes, regressões mobile/desktop, matriz A: origem estruturada, consentimento/aviso, retenção/controlador, opt-out e prevenção de reentrada, pausa/fallback, classificação, SLA e capacidade, aprovação de mensagem por versão/destinatário, isolamento e cobertura. Implementar controles faltantes no CRM; o candidato não fecha esses requisitos. Conferir fonte oficial SP e delimitação de circunscrição antes de ativar tráfego.
4. Após validação e aprovação do release, aplicar somente o patch v56 ao snapshot exato, preservar AIRE_PUBLIC, INTAKE e demais bindings/segredos, ativos e rotas restauradas. Validar rollbacks; nunca substituir pelo bundle antigo. Não acionar Meta/GA4 com QA nem cobrar.
5. Aceite final: solicitação espontânea genuína e autorizada, protocolo único, registro e retorno comprovados, sem usar inscrição editorial ou teste como lead comercial. ManyChat permanece pendente se não houver evidência de fluxo ativo por peça e entrega. Sem WhatsApp, sem gasto, sem novo anúncio. 7/10 somente com Portão A e régua acordada comprovados.

## Reversão
Não alterar produção neste candidato. Se houver release autorizado posterior, registrar versões anteriores e restauração da base. Voltar código público e CRM ao conjunto compatível; não apagar registros nem colunas com dados reais, não fazer rollback de base por cima de novas solicitações.
