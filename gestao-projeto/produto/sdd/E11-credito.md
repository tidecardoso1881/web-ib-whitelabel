# SDD · E11 Crédito (P10)

Épico [E11 Crédito](../epicos/E11-credito.md).

## Jornada

| História | Tela        | Comportamento                                                                                                 |
| -------- | ----------- | ------------------------------------------------------------------------------------------------------------- |
| H11.1    | Crédito     | Quatro produtos por empresa. O resumo mostra o disponível, o valor em uso e a quantidade de contratos ativos. |
| H11.2    | Simulação   | Valor dentro da oferta, prazo e carência por produto. Tabela Price e comparação de até três simulações.       |
| H11.3    | Contratação | Resumo, aceite e senha eletrônica. Na antecipação, a seleção de recebíveis deve cobrir o valor simulado.      |
| H11.4    | Assinaturas | Representantes da empresa em ordem. O titular confirma sua assinatura e pode simular a assinatura dos demais. |
| H11.5    | Contratos   | Ativos e liquidados, com saldo devedor, parcelas, próximo vencimento e simulação de desconto na antecipação.  |

As telas usam o registro de recursos `credito`, `credito.simulacao`, `credito.contratacao` e `credito.contratos`. A rota de assinaturas herda o recurso de contratação. O router aplica o `RecursoGuard` pelo endereço.

## Serviço

O domínio `servicos.credito` expõe contratos Zod e rotas REST nos comentários da interface. O simulado guarda as simulações, os contratos e o controle de publicação em `ib:credito:<conta>`, versão 1. Cada conta começa com dois contratos ativos e um liquidado.

- **Limite.** Cada produto tem seu próprio limite pré-aprovado. Os contratos em andamento reservam o principal. Os ativos usam o saldo devedor. Reprovar ou liquidar libera esse valor. A alçada usada na demonstração é de R$ 50 mil.
- **Confirmação.** A contratação e a assinatura do titular usam o `PasswordDialog` do catálogo. O hook `useConfirmarOperacao` está em `src/demo`, fora da fronteira de importação das telas.
- **Assinatura e aprovação.** Ateliê Verde tem uma representante e a confirmação da contratação libera o crédito dentro da alçada. Atlas e Nova Rota têm dois representantes. Acima da alçada, o serviço envia uma pendência do tipo Crédito e a decisão libera a entrada ou devolve o limite.
- **Razão.** A liberação registra o valor líquido como entrada efetivada no canal Crédito e as parcelas como saídas futuras. Para contratos aprovados pela fila, Aprovações registra a entrada. O domínio de Crédito publica as parcelas e referencia a entrada já registrada. Os identificadores são estáveis nas novas tentativas, inclusive após falha parcial.
- **Cálculo.** A tabela usa Price, com arredondamento em centavos e ajuste na última parcela. A carência capitaliza juros e desloca o primeiro vencimento. O IOF fictício é 0,38% do principal e é abatido da liberação. O CET anualiza a taxa que iguala o valor líquido ao valor presente das parcelas. A antecipação de parcelas calcula o valor presente das prestações em aberto pela taxa contratada.

## Verificação

- Cálculo, idempotência, assinaturas em ordem e integração com o razão em `src/features/credito/comum/*.test.ts`.
- Critérios H11.1 a H11.5 em `e2e/credito/`, nos temas claro e escuro em computador e tablet.
- Roteiro de conferência no [relatório P10](../../entregas/relatorio-p10-credito.html).
