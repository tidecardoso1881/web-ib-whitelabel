# Documentos do projeto

Índice único de todos os documentos, agrupados por tipo. Ele é gerado a partir das pastas, então os links não mudam quando um documento entra.

## Visão e gestão

- [Visão e objetivo](00-visao-objetivo.md)
- [Roadmap](01-roadmap.md)
- [Changelog](03-changelog.md)
- [Arquitetura do monorepo](arquitetura.md)
- [Lições aprendidas e economia de tokens](licoes-aprendidas.md)
- [Regras de trabalho](regras-de-trabalho.md)

## Decisões

- [Registro de decisões](02-decisoes.md)

## Arquitetura: visão geral, inventário e especificação

- [Especificação do core](arquitetura/especificacao-core.md)
- [Inventário técnico: o que existe hoje](arquitetura/inventario.md)

## Arquitetura: SDDs

- [SDD-00 · Fundação do core](arquitetura/sdd/SDD-00-fundacao.md)
- [SDD-01 · Multi-tenant e identidade](arquitetura/sdd/SDD-01-multitenant-identidade.md)
- [SDD-02 · Permissões](arquitetura/sdd/SDD-02-permissoes.md)
- [SDD-03 · Contas e extrato](arquitetura/sdd/SDD-03-contas-extrato.md)
- [SDD-04 · Transferências e aprovações](arquitetura/sdd/SDD-04-transferencias-aprovacoes.md)
- [SDD-05 · Pix](arquitetura/sdd/SDD-05-pix.md)
- [SDD-06 · Pagamento de boleto e DDA](arquitetura/sdd/SDD-06-boleto-dda.md)
- [SDD-07 · Cobrança](arquitetura/sdd/SDD-07-cobranca.md)
- [SDD-08 · Workflow de aprovação configurável](arquitetura/sdd/SDD-08-workflow-aprovacao.md)
- [SDD-09 · Parceiro e Parametrizações](arquitetura/sdd/SDD-09-parceiro-parametrizacoes.md)
- [SDD-10 · Logs e compliance](arquitetura/sdd/SDD-10-logs-compliance.md)
- [SDD-B1 · BFF do IB (web e app)](arquitetura/sdd/SDD-B1-bff-ib.md)
- [SDD-B2 · BFF do Comercial](arquitetura/sdd/SDD-B2-bff-comercial.md)
- [SDD-B3 · BFF da Retaguarda](arquitetura/sdd/SDD-B3-bff-retaguarda.md)
- [SDD-B4 · BFF do CMS](arquitetura/sdd/SDD-B4-bff-cms.md)

## Arquitetura: C4

- [C4 · Portal IB Whitelabel](arquitetura/c4/README.md)
- [C4 · Componentes dos BFFs](arquitetura/c4/componentes-bff.md)
- [C4 · Componentes do core](arquitetura/c4/componentes-core.md)
- [C4 · Contêineres](arquitetura/c4/conteineres.md)

## Arquitetura: UML

- [UML · diagramas de estados](arquitetura/uml/estados.md)
- [UML · Modelo de dados do core](arquitetura/uml/modelo-de-dados.md)
- [UML · Sequência de ajuste de saldo e de estorno (Retaguarda)](arquitetura/uml/sequencia-ajuste-estorno.md)
- [UML · Sequência de aprovação](arquitetura/uml/sequencia-aprovacao.md)
- [UML · Sequência de pagar boleto e de pagar pelo DDA](arquitetura/uml/sequencia-boleto.md)
- [UML · Sequência do Pix](arquitetura/uml/sequencia-pix.md)
- [UML · Sequência de saldo e extrato](arquitetura/uml/sequencia-saldo-extrato.md)
- [UML · Sequência de TEF e TED](arquitetura/uml/sequencia-transferencia.md)

## Produto: PRD, contratos e padrões

- [Produto](produto/README.md)
- [Matriz de permissões do IB web](produto/conta/matriz-de-permissoes.md)
- [Contrato do IB completo · pacotes P00 a P14](produto/contrato-ib.md)
- [Padrões de desenvolvimento](produto/padroes-de-desenvolvimento.md)
- [Contrato do Pix · agentes 2 a 6](produto/pix-contrato.md)
- [PRD · Vitrine de internet banking white-label](produto/prd.md)

## Produto: casos de uso

- [Casos de uso do core · diagrama geral e índice](produto/casos-de-uso/README.md)
- [UC-01 · Saldo e extrato](produto/casos-de-uso/uc-01-saldo-extrato.md)
- [UC-02 · Transferência TEF e TED](produto/casos-de-uso/uc-02-transferencia.md)
- [UC-03 · Pix (enviar, receber e devolver)](produto/casos-de-uso/uc-03-pix.md)
- [UC-04 · Pagar boleto e DDA](produto/casos-de-uso/uc-04-boleto.md)
- [UC-05 · Aprovar ou reprovar uma operação](produto/casos-de-uso/uc-05-aprovacao.md)
- [UC-06 · Ajuste e estorno pela Retaguarda](produto/casos-de-uso/uc-06-ajuste-estorno.md)
- [UC-07 · Cobrança: emitir e receber boletos](produto/casos-de-uso/uc-07-cobranca.md)

## Produto: regras

- [Regras de negócio: pagamento de boleto e DDA](produto/regras/boleto-e-dda.md)
- [Regras de negócio de cobrança (boleto, liquidação, híbrido e link)](produto/regras/cobranca.md)
- [Regras de negócio do Pix (core)](produto/regras/pix.md)

## Produto: backlog

- [Backlog do produto: épico > feature > história](produto/backlog/README.md)
- [Índice do backlog: épico > feature > história](produto/backlog/indice.md)

## Produto: épicos

- [E1 · Monte seu banco](produto/epicos/E01-monte-seu-banco.md)
- [E2 · Acesso](produto/epicos/E02-acesso.md)
- [E3 · Estrutura do portal](produto/epicos/E03-estrutura-do-portal.md)
- [E4 · Home e painel de widgets](produto/epicos/E04-home-painel-de-widgets.md)
- [E05 · Extrato e comprovantes](produto/epicos/E05-extrato.md)
- [E06 · Pix](produto/epicos/E06-pix.md)
- [E07 · Transferir e pagar](produto/epicos/E07-transferir-e-pagar.md)
- [E08 · Cobrança](produto/epicos/E08-cobranca.md)
- [E09 · Aprovações](produto/epicos/E09-aprovacoes.md)
- [E10 · Cartões](produto/epicos/E10-cartoes.md)
- [E11 · Crédito](produto/epicos/E11-credito.md)
- [E12 · Conta e configurações](produto/epicos/E12-conta-e-configuracoes.md)
- [E13 · Contato](produto/epicos/E13-contato.md)
- [E14 · Acessos e multi-tenant](produto/epicos/E14-acessos-e-multitenant.md)
- [E15 · Administração do CMS](produto/epicos/E15-cms-administracao.md)
- [E16 · App da conta PJ](produto/epicos/E16-app-conta-pj.md)
- [E17 · Core banking](produto/epicos/E17-core-banking.md)
- [E18 · BFF do IB (web e app)](produto/epicos/E18-bff-do-ib.md)
- [E19 · Retaguarda](produto/epicos/E19-retaguarda.md)
- [E20 · Vitrine Comercial e página institucional](produto/epicos/E20-vitrine-comercial.md)
- [Épicos da fase 4](produto/epicos/README.md)

## Produto: SDDs de tela

- [E00 · Base do internet banking](produto/sdd/E00-base-ib.md)
- [SDD · E1 Monte seu banco](produto/sdd/E01-monte-seu-banco.md)
- [SDD · E2 Acesso](produto/sdd/E02-acesso.md)
- [SDD · E3 Estrutura do portal](produto/sdd/E03-estrutura-do-portal.md)
- [SDD · E4 Home e painel de widgets](produto/sdd/E04-home-painel-de-widgets.md)
- [SDD · E05 Extrato da conta](produto/sdd/E05-extrato.md)
- [SDD · E6 Pix](produto/sdd/E06-pix.md)
- [E07 · Transferir e pagar](produto/sdd/E07-transferir-e-pagar.md)
- [E08 · Cobrança](produto/sdd/E08-cobranca.md)
- [E09 · Aprovações](produto/sdd/E09-aprovacoes.md)
- [SDD · E10 Cartões (P09)](produto/sdd/E10-cartoes.md)
- [SDD · E11 Crédito (P10)](produto/sdd/E11-credito.md)
- [SDD · E12 Conta e configurações (área do usuário, P13)](produto/sdd/E12-conta-e-configuracoes.md)
- [SDD · E13 Contato](produto/sdd/E13-contato.md)
- [SDD · Specs técnicas por história](produto/sdd/README.md)
- [Modelo de spec (SDD)](produto/sdd/_modelo.md)

## Entregas e testes

- [Entregas](entregas/README.md)
- [Empresas de teste](testes/empresas-de-teste.md)

## Outros

- [Documentos do projeto](documentos.md)
