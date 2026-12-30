# PINCIO — espelho do Worker em produção
Versão v52: 894ec8d1-b7c7-4009-a8dd-b6652d280c78, deployment bea7c1f4-98df-4e41-8082-12b548cd9c25. v51 anterior: 534b7cf5-4fb1-4963-8828-6d383ffb800d, snapshot Git b14b643991061367fca2c89481e5b1ce9019d43d. v52 corrige CTA do artigo AIRE existente. A versão em produção contém os cinco módulos deste diretório, abaixo. Assets herdados e bindings preservados. Nenhuma credencial, conteúdo editorial privado ou dado de clientes adicionado. Não usar build legado para deploy automático.

7c4526d282de2ce50b87bedd3367163efbfe7747b1d31b9a8e6eb3a23bcb7f68  meta-conversions.mjs
e54b0c1f08b93a06091bc56c17976e727785ae29823a6a5d05bc866c22b5be75  pincio-repairs.mjs
2b11fe88f7dd9b4c6063f94070f28baae9f8c330ee346d15be068ddbcb88861a  preanalysis.mjs
ebd35e8aac4970bb3e0b8f349dc1c01d54eadc1a51ee6b0a55de87974da9bd41  premium.mjs
8557b08cceb84590f82ad44369dc2c1d25bcf4f6c1ed83e869835e597a75caf2  public-site.mjs

Validação em produção: 7 rotas públicas e artigo AIRE, CTA apontando para /analise-gratuita?servico=aire, destino carregado em QA interno sem enviar dados. 7 testes CTA, 8 editoriais, build pré-análise, 8.800 caminhos amostrados, 459 combinações, 14 comparações consulares, 8 categorias CRM simulado e 10 casos de isolamento. 11 verificações da revisão editorial adicional e conferência da página em produção: quatro seções novas, H1 único, canonical preservado, data de modificação e três CTAs de pré-análise. Rollback: v52 no painel Cloudflare se regressão comprovada. Publicação automática permanece desativada; PIN-001 aprovado e publicado sem duplicata.
