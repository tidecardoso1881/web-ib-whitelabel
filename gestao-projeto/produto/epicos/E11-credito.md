# E11 · Crédito

**Onda 4 · Tamanho G · PO: PO Conta · Situação: em dev (código da demonstração em `apps/ib/src/features/credito/`, sem o aceite do Tide) · 3C completo em 19/12/2026**

Padrão de escrita: [backlog/README.md](../backlog/README.md). Visão geral: [índice](../backlog/indice.md). Contrato dos dados: `packages/contratos/src/credito.ts`.

## Objetivo

Mostrar a jornada de crédito PJ: da oferta à assinatura e ao acompanhamento do contrato.

## Telas do Figma

Crédito (ofertas, simulação, contratação, assinaturas, contratos).

## Features

| #     | Feature                       | Histórias | Situação |
| ----- | ----------------------------- | --------- | -------- |
| F11.1 | Ofertas disponíveis           | H11.1     | em dev   |
| F11.2 | Simulação                     | H11.2     | em dev   |
| F11.3 | Contratação                   | H11.3     | em dev   |
| F11.4 | Assinaturas                   | H11.4     | em dev   |
| F11.5 | Contratos ativos e liquidados | H11.5     | em dev   |

**Como foi escrito.** Os critérios abaixo descrevem a **demonstração**, a partir do que o código e o contrato já fazem. Tudo o que depende de regra do produto real (taxa, IOF, análise de crédito, assinatura com validade jurídica) está nas perguntas ao Tide e **não é inventado**. Nenhum número de taxa ou de IOF abaixo é regra: são valores fictícios da demonstração.

## Fontes normativas consultadas (19/12/2026)

- **CET.** A Resolução CMN nº 3.517/2007 foi **revogada a partir de 1º/2/2021 pela Resolução CMN nº 4.881, de 23/12/2020**, que trata do cálculo e da informação do Custo Efetivo Total em operações de crédito e arrendamento mercantil financeiro (consulta ao normativos.bcb.gov.br em 19/12/2026, só pela página de resultados). **Verificar:** se a 4.881 obriga a informar o CET em operação com **pessoa jurídica** (a norma antiga era voltada a pessoa física) e quais campos a simulação precisa mostrar.
- **Assinatura eletrônica.** Lei nº 14.063/2020 (assinatura simples, avançada e qualificada) e MP nº 2.200-2/2001 (ICP-Brasil). Consulta ao planalto.gov.br em 19/12/2026, sem leitura artigo por artigo. **Verificar:** qual nível vale para contrato de crédito PJ entre particulares (a Lei 14.063 trata de interação com entes públicos e de saúde; a validade entre particulares segue o art. 10, § 2º, da MP 2.200-2, **verificar**).
- **IOF.** Decreto nº 6.306/2007 (Regulamento do IOF). **Verificar** alíquotas e base de cálculo atuais na Receita Federal; **não consultado** em 19/12/2026.
- **Cédula de Crédito Bancário.** Lei nº 10.931/2004. **Verificar** se o contrato de capital de giro será CCB; **não consultado**.

## Perguntas em aberto ao Tide

- **Q11.1 [aberto]** As ofertas são **pré-aprovadas** (a conta já tem um limite) ou o pedido passa por análise de crédito depois da contratação? O contrato já prevê o status "aguardando aprovação". Recomendação: ofertas pré-aprovadas pelo parceiro; pedido acima da alçada do usuário vai para a fila do E9, e o banco analisa só o que não for pré-aprovado.
- **Q11.2 [aberto]** Quem define taxa, prazos e limites de cada produto: o parceiro (E15, CMS) ou a Sinergia? Recomendação: o parceiro, por produto, dentro de um teto da Sinergia, cadastrado em Parametrizações.
- **Q11.3 [aberto]** Que nível de assinatura vale? Recomendação: assinatura eletrônica avançada (senha, token e registro de data, hora e IP), com certificado ICP-Brasil como opção, decidida com o jurídico depois da consulta à MP 2.200-2.
- **Q11.4 [aberto]** O que é "limite especial" aqui (cheque especial PJ ou conta garantida)? Recomendação: tratar como conta garantida, com o mesmo fluxo; descrever no CMS.
- **Q11.5 [aberto]** O hot money tem prazo de dias, não de meses, e vencimento único. O simulador de hoje só calcula prestações mensais. Recomendação: prazos em dias para o hot money (um só vencimento), história nova quando o Tide quiser.
- **Q11.6 [aberto]** A antecipação de recebíveis usa quais recebíveis (boletos a receber do E8, cartão)? Hoje a demonstração usa uma lista fixa de até 20. Recomendação: boletos a receber da própria conta (E8) e, mais tarde, recebíveis de cartão.
- **Q11.7 [aberto]** Quem pode contratar? No E14, Crédito **não tem linha na matriz** e fica só do Master (RN-40 do E14, até a Q14.15). Recomendação: contratar só Master ou quem tiver Aprovar e alçada; Operador com Visualizar só consulta.

## Regras de negócio do épico

- **RN-11.1** Quatro produtos: capital de giro, antecipação de recebíveis, hot money e limite especial. Fonte: existente (contrato `credito.ts`).
- **RN-11.2** Cada oferta traz limite, valor disponível, valor mínimo, taxa ao mês, prazos e carências possíveis. Fonte: existente.
- **RN-11.3** Na simulação: valor entre o mínimo da oferta e R$ 1.000.000,00 (e nunca acima do disponível); prazo de 1 a 60 meses entre os da oferta; carência de 0, 30 ou 60 dias. Fonte: existente (contrato `credito.ts`).
- **RN-11.4** A simulação mostra parcela, total a pagar, taxa ao mês e ao ano, **CET anual**, IOF, primeiro vencimento e a tabela de parcelas (número, vencimento, valor, juros, amortização e saldo). Fonte: existente. Obrigatoriedade do CET para PJ: **verificar** (Res. CMN 4.881/2020).
- **RN-11.5** A carência faz o juro correr sobre o saldo antes da primeira parcela, e a primeira parcela vence depois dela. Fonte: existente (`calculoCredito.ts`).
- **RN-11.6** Na demonstração o IOF é uma taxa **fictícia** fixa sobre o principal; ele é descontado na liberação, e o CET considera o valor líquido. Fonte: existente; alíquota real: **verificar** (Decreto 6.306/2007).
- **RN-11.7** Simular **não compromete** nada: a simulação fica guardada com um identificador e só vira contrato quando a pessoa contrata. Fonte: existente.
- **RN-11.8** Antecipação de recebíveis exige escolher de 1 a 20 recebíveis. Fonte: existente (`recebiveis` até 20).
- **RN-11.9** Contratar pede o aceite do termo e a confirmação com senha e token. Fonte: proposta do PO, no padrão das operações sensíveis (RN-26 do E14).
- **RN-11.10** Situações do contrato: aguardando aprovação, aguardando assinaturas, ativo, liquidado e reprovado. Fonte: existente.
- **RN-11.11** Contrato acima da alçada de quem pediu vai para Aprovações antes das assinaturas; ninguém aprova o que ele mesmo pediu. Fonte: RN-20 e RN-38 do E14 (proposta do PM); Q14.15 aberta quanto à matriz.
- **RN-11.12** A liberação credita o **valor líquido** (principal menos IOF) na conta e gera um lançamento no extrato. Fonte: existente (`valorLiquido`, `lancamentoId`).
- **RN-11.13** Cada assinante assina uma vez, na ordem definida; contrato só fica ativo quando **todos** assinaram. Fonte: existente (assinantes com `assinouEm`).
- **RN-11.14** Antecipar parcelas de contrato ativo desconta cada parcela pelos meses que faltam até o vencimento; parcela vencida não leva desconto. Fonte: existente (`anteciparParcelas`).
- **RN-11.15** Valores em reais com duas casas; as contas são feitas no servidor. Fonte: SDD-00, R-04 (como na RN-16.11 do E16).
- **RN-11.16** "Ocultar valores" (H3.3) esconde todos os valores do crédito. Fonte: existente.
- **RN-11.17** Todos os dados de empresas e assinantes da demonstração são fictícios (Atlas Comércio, Marina Duarte). Fonte: existente.

## Histórias

### F11.1 · Ofertas disponíveis

#### H11.1 Ver as ofertas de crédito

**Situação:** em dev.

**Cartão.** Como Master da empresa, quero ver as ofertas de crédito da conta, para saber quanto posso pegar.

**Conversa.**

- **RN-11.1, RN-11.2, RN-11.15, RN-11.16 e RN-11.17** valem aqui.
- O resumo traz limite total disponível, valor em uso e quantidade de contratos ativos.
- Quem vê Crédito: Q11.7. Origem das ofertas: Q11.1 e Q11.2.

**Confirmação.**

- **a. Dado** que abri Crédito, **quando** a tela carrega, **então** vejo o resumo (limite total disponível, em uso e contratos ativos) e uma oferta para cada produto, com limite, disponível, mínimo e taxa ao mês. (RN-11.1, RN-11.2)
- **b. Dado** uma oferta, **quando** clico em "Simular", **então** abro a simulação já com aquele produto escolhido. (RN-11.7)
- **c. Dado** uma oferta sem valor disponível, **quando** olho o cartão dela, **então** vejo "Sem limite disponível" e o botão de simular fica desabilitado. (RN-11.3)
- **d. Dado** que o serviço de crédito falhou, **quando** a tela abre, **então** vejo o aviso de falha com "Tentar de novo", sem tela em branco.
- **e. Dado** "Ocultar valores" ligado, **quando** olho as ofertas, **então** limites e valores aparecem escondidos e as taxas continuam visíveis. (RN-11.16)
- **f. Dado** uma pessoa sem permissão para Crédito, **quando** abro o menu, **então** Crédito não aparece e o endereço direto mostra acesso negado. (Q11.7)

### F11.2 · Simulação

#### H11.2 Simular valor, prazo e parcelas

**Situação:** em dev.

**Cartão.** Como Master da empresa, quero simular valor, prazo e carência, para comparar as parcelas e o custo total antes de contratar.

**Conversa.**

- **RN-11.3 a RN-11.7 e RN-11.15** valem aqui.
- A simulação é só leitura: nada é gravado como dívida, e a pessoa pode simular quantas vezes quiser.
- Fora do escopo: comparar duas simulações lado a lado (história nova se o Tide pedir); hot money em dias (Q11.5).

**Confirmação.**

- **a. Dado** um produto, **quando** informo valor, prazo e carência dentro dos limites, **então** vejo parcela, total a pagar, taxa ao mês e ao ano, CET, IOF, primeiro vencimento e a tabela de parcelas. (RN-11.4)
- **b. Dado** um valor abaixo do mínimo, acima do disponível ou acima de R$ 1.000.000,00, **quando** tento simular, **então** vejo o erro no campo dizendo o mínimo e o máximo permitidos, e nada é calculado. (RN-11.3)
- **c. Dado** o valor R$ 0,00, **quando** tento simular, **então** vejo o erro no campo e o botão não avança. (RN-11.3)
- **d. Dado** uma carência de 30 ou 60 dias, **quando** simulo, **então** o primeiro vencimento é depois da carência e o total a pagar é maior que o da simulação sem carência. (RN-11.5)
- **e. Dado** que mudo o prazo, **quando** a simulação recalcula, **então** parcela, total e CET mudam na mesma tela, sem recarregar. (RN-11.4)
- **f. Dado** uma simulação feita, **quando** saio da tela sem contratar, **então** nenhum contrato é criado e nada muda no saldo. (RN-11.7)
- **g. Dado** que só uso o teclado, **quando** preencho a simulação, **então** cada campo tem rótulo, o erro é lido junto com o campo e o foco vai ao primeiro erro. (acessibilidade)

### F11.3 · Contratação

#### H11.3 Contratar capital de giro, antecipação, hot money ou limite especial

**Situação:** em dev.

**Cartão.** Como Master da empresa, quero contratar o crédito simulado, para financiar a operação.

**Conversa.**

- **RN-11.8 a RN-11.12 e RN-11.15** valem aqui.
- O termo de contratação é um texto de demonstração; o texto jurídico real e o nível de assinatura são da Q11.3.
- O pedido pode ir para Aprovações (RN-11.11) ou para análise (Q11.1). Na demonstração, a liberação acontece depois das assinaturas.

**Confirmação.**

- **a. Dado** uma simulação, **quando** clico em "Contratar", leio o termo, marco o aceite e confirmo com senha e token, **então** o contrato é criado e vejo o comprovante com valor, parcelas, taxa e CET. (RN-11.9)
- **b. Dado** o termo, **quando** não marco o aceite, **então** "Contratar" fica desabilitado. (RN-11.9)
- **c. Dado** o produto antecipação, **quando** não escolho nenhum recebível, **então** vejo "Escolha ao menos um recebível" e não avança. (RN-11.8)
- **d. Dado** o produto antecipação, **quando** tento escolher o 21º recebível, **então** o banco recusa e avisa o máximo de 20. (RN-11.8)
- **e. Dado** um token inválido (000000), **quando** confirmo, **então** vejo o erro e nenhum contrato é criado. (RN-11.9)
- **f. Dado** que toco duas vezes em "Contratar", **quando** olho a lista de contratos, **então** existe **um** só contrato. (RN-11.7; idempotência do SDD-00, seção 6.2)
- **g. Dado** um valor acima da minha alçada, **quando** confirmo, **então** vejo "Enviado para aprovação", o contrato fica "Aguardando aprovação" e nenhum valor é liberado. (RN-11.10, RN-11.11)
- **h. Dado** um contrato ativo, **quando** olho o extrato, **então** vejo o lançamento de liberação com o valor líquido. (RN-11.12)

### F11.4 · Assinaturas

#### H11.4 Definir a ordem dos assinantes e assinar

**Situação:** em dev. **Atenção:** o título do índice diz "Definir a ordem", mas a demonstração tem a ordem **fixa** e o código não permite reordenar (conferido em `OrdemAssinaturas.tsx`). Reordenar é a Q11.8.

**Cartão.** Como Master da empresa, quero ver a ordem em que os representantes assinam e assinar a minha vez, para cumprir as regras societárias.

**Conversa.**

- **RN-11.13** vale aqui. A tela mostra a lista numerada, com "Assinado" ou "Pendente" por assinante; o titular logado aparece como "(você)".
- Só quem é o **próximo** da fila pode assinar; os demais ficam com o botão desabilitado. O titular assina com senha e token.
- Na demonstração, o botão "Simular assinatura" assina no lugar de outro representante quando chega a vez dele. Ele **nunca** vai para a produção (campo `simular` do contrato).
- **Q11.8 [aberto]** A empresa define a ordem dos assinantes ou ela vem do contrato social? Recomendação: a ordem vem do cadastro dos representantes (E12, H12.4), o Master só a confere, e mudar a ordem é pedido à Sinergia. Quem é obrigado a assinar: **verificar** com o jurídico (Q11.3).

**Confirmação.**

- **a. Dado** um contrato "Aguardando assinaturas", **quando** abro as assinaturas, **então** vejo os assinantes numerados na ordem, cada um com "Assinado" ou "Pendente". (RN-11.13)
- **b. Dado** que sou o próximo da fila, **quando** clico em "Assinar" e confirmo com senha e token, **então** meu nome passa a "Assinado" e a vez passa ao seguinte. (RN-11.13)
- **c. Dado** que não sou o próximo da fila, **quando** olho a minha linha, **então** o botão da linha está desabilitado. (RN-11.13)
- **d. Dado** que o último assinante assinou, **quando** a tela atualiza, **então** o contrato passa a "Ativo" e o valor líquido é creditado. (RN-11.12, RN-11.13)
- **e. Dado** a build de demonstração, **quando** chega a vez de outro representante, **então** vejo "Simular assinatura" e o aviso de que é só demonstração; na build de produção esse botão não existe. (RN-11.13)
- **f. Dado** uma senha ou token inválidos, **quando** confirmo a assinatura, **então** vejo "A assinatura não foi confirmada" e nada muda. (RN-11.13)

### F11.5 · Contratos ativos e liquidados

#### H11.5 Acompanhar parcelas e contratos encerrados

**Situação:** em dev.

**Cartão.** Como Master da empresa, quero acompanhar as parcelas e os contratos encerrados, para controlar a dívida.

**Conversa.**

- **RN-11.10, RN-11.14, RN-11.15 e RN-11.16** valem aqui.
- Cada contrato mostra saldo devedor, parcelas pagas, próxima parcela e a tabela completa. A **cobrança da parcela** na conta acontece pelo core (SDD-00) e não é tela desta história.
- Antecipar parcelas mostra o **desconto antes de confirmar**. A tarifa ou o IOF sobre a antecipação: **verificar** (Decreto 6.306/2007, não consultado).

**Confirmação.**

- **a. Dado** que abri a lista de contratos, **quando** escolho "Ativos" ou "Liquidados", **então** vejo só os contratos daquela situação, com produto, valor, parcelas pagas e saldo devedor. (RN-11.10)
- **b. Dado** um contrato ativo, **quando** o abro, **então** vejo saldo devedor, próxima parcela e a tabela de parcelas com pagas e a vencer marcadas. (RN-11.10)
- **c. Dado** um contrato ativo, **quando** escolho "Antecipar parcelas" e seleciono parcelas, **então** vejo total, desconto e valor a pagar antes de confirmar, e a parcela vencida não leva desconto. (RN-11.14)
- **d. Dado** que confirmei a antecipação com senha e token, **quando** a tela atualiza, **então** o saldo devedor cai e as parcelas somem das a vencer. (RN-11.14)
- **e. Dado** que não há contrato liquidado, **quando** abro "Liquidados", **então** vejo o estado vazio "Nenhum contrato liquidado". (RN-11.10)
- **f. Dado** um contrato que não está ativo (aguardando, reprovado ou liquidado), **quando** abro o contrato, **então** vejo a situação e não vejo "Antecipar parcelas". (RN-11.10)
