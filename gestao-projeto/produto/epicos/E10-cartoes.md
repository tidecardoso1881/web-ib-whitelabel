# E10 · Cartões

**Onda 4 · Tamanho M · PO: PO Conta · Situação: em dev (aguardando o aceite do Tide) · 3C completo em 19/12/2026**

Padrão de escrita: [backlog/README.md](../backlog/README.md). Visão geral: [índice](../backlog/indice.md).

## Objetivo

Gerenciar os cartões da empresa e dos operadores: ver, bloquear, cancelar e ajustar limite.

## Telas do Figma

Cartão (visão master e operador).

## Features

| #     | Feature                | Histórias | Situação |
| ----- | ---------------------- | --------- | -------- |
| F10.1 | Cartões da empresa     | H10.1     | em dev   |
| F10.2 | Cartão do operador     | H10.2     | em dev   |
| F10.3 | Bloquear e desbloquear | H10.3     | em dev   |
| F10.4 | Cancelar               | H10.4     | em dev   |
| F10.5 | Limite do cartão       | H10.5     | em dev   |

## Perguntas em aberto ao Tide (não travam o que já está em dev)

- **Q10.1 [aberto]** Quem vê a visão master e quem só vê o próprio cartão? No E14, Cartões **não tem linha na matriz** e fica só do Master até a Q14.15 (RN-40 do E14). Recomendação: Master vê tudo e age em todos; Operador vê só o cartão em que é portador, sem bloquear nem cancelar.
- **Q10.2 [aberto]** A segunda via cobra tarifa? A H12.8 lista "segunda via de cartão" como tarifa avulsa. Recomendação: a tela de cancelar mostra o valor da tarifa (a mesma da H12.8) antes de pedir o token.
- **Q10.3 [aberto]** O limite do cartão sai do limite de crédito da empresa (E11) ou é um limite próprio? Recomendação: um limite total do cartão da empresa, definido pelo banco, repartido entre os portadores (é o que a H10.5 já assume).
- **Regra do Banco Central ou da bandeira** sobre prazo de bloqueio e cancelamento: **verificar** em bcb.gov.br (consulta pendente em 19/12/2026). Sem consulta, a história usa só o que o Tide já definiu.

## Regras de negócio do épico

- **RN-10.1** Os cartões e as compras de demonstração são fictícios, com portadores e estabelecimentos inventados (por exemplo, Marina Duarte e Livraria Aurora). Fonte: existente.
- **RN-10.2** Situações do cartão: Ativo, Bloqueado, A caminho e Cancelado. Cartão virtual e físico aparecem na mesma lista, com o tipo marcado. Fonte: existente (P09).
- **RN-10.3** Bloquear, desbloquear, cancelar e mudar limite pedem **token** (e, no cancelamento, confirmação dupla). Fonte: existente (P09).
- **RN-10.4** Do número do cartão a tela mostra só os **4 últimos dígitos** ("final 1234"); o número completo e o código de segurança nunca aparecem. Fonte: proposta do PO, boa prática de proteção de dado de cartão; **verificar** o padrão PCI DSS do arranjo (consulta pendente).
- **RN-10.5** "Ocultar valores" (H3.3) esconde também limite, gasto e valor de compra. Fonte: existente.
- **RN-10.6** Bloquear é reversível; **cancelar não é**. Cartão cancelado só oferece "Pedir segunda via". Fonte: existente (P09).
- **RN-10.7** Toda ação sobre cartão (bloquear, desbloquear, cancelar, mudar limite) vai para o histórico da conta com quem, quando e o quê. Fonte: proposta do PO, no padrão da RN-25 do E14.
- **RN-10.8** A visão do cartão segue a permissão da Q10.1; sem permissão, o item some do menu (RN-14 do E14). Fonte: proposta do PO, pendente da Q14.15.

## Histórias

### F10.1 · Cartões da empresa

#### H10.1 Visão master dos cartões

**Situação:** em dev.

**Cartão.** Como Master da empresa, quero ver todos os cartões, limites e gastos, para controlar o gasto da empresa.

**Conversa.**

- **RN-10.1, RN-10.2, RN-10.4, RN-10.5 e RN-10.8** valem aqui.
- O resumo traz limite total, usado, disponível e fatura atual com vencimento. A lista tem 6 cartões fictícios: portador, final, tipo (físico ou virtual), situação, gasto do mês e limite.
- Cartão "A caminho" mostra as etapas **Pedido, Produção, Enviado e Entregue**, com a atual marcada.
- Fora do escopo: pagar a fatura (fica para o E11 ou para uma história nova quando o Tide pedir).

**Confirmação.**

- **a. Dado** que abri Cartões, **quando** a tela carrega, **então** vejo o resumo (limite total, usado, disponível, fatura atual com vencimento) e a lista de 6 cartões fictícios com portador, final, tipo, situação, gasto do mês e limite. (RN-10.2)
- **b. Dado** a lista, **quando** busco pelo portador ou filtro por situação, **então** a lista se ajusta. (RN-10.2)
- **c. Dado** um cartão "A caminho", **quando** olho a linha, **então** vejo as etapas Pedido, Produção, Enviado e Entregue, com a atual marcada. (RN-10.2)
- **d. Dado** que busquei um portador que não existe, **quando** a lista se ajusta, **então** vejo o estado vazio "Nenhum cartão encontrado" com o botão "Limpar filtros". (RN-10.2)
- **e. Dado** "Ocultar valores" ligado, **quando** olho resumo e lista, **então** todo valor aparece escondido e o final do cartão continua visível. (RN-10.4, RN-10.5)
- **f. Dado** uma pessoa sem permissão para Cartões, **quando** abro o menu, **então** Cartões não aparece e o endereço direto mostra acesso negado. (RN-10.8)

### F10.2 · Cartão do operador

#### H10.2 Cartão e compras

**Situação:** em dev.

**Cartão.** Como portador de um cartão, quero ver o meu cartão e as minhas compras, para acompanhar meus gastos.

**Conversa.**

- **RN-10.1, RN-10.4, RN-10.5** valem aqui.
- Cada compra mostra data, estabelecimento (inventado), categoria, valor e parcelas, agrupadas por dia.
- O período vai de "mês atual" a "mês anterior"; histórico mais antigo não está nesta entrega.

**Confirmação.**

- **a. Dado** que abri um cartão, **quando** a tela carrega, **então** vejo o desenho dele, o limite, o gasto e as compras do mês (data, estabelecimento, categoria, valor, parcelas) agrupadas por dia. (RN-10.1)
- **b. Dado** as compras, **quando** filtro por período (mês atual ou anterior) e por categoria, **então** a lista mostra só o que combina. (RN-10.1)
- **c. Dado** um filtro sem compras, **quando** a lista se ajusta, **então** vejo "Nenhuma compra neste período". (RN-10.1)
- **d. Dado** o desenho do cartão, **quando** olho o número, **então** vejo só o final com 4 dígitos. (RN-10.4)
- **e. Dado** "Ocultar valores" ligado, **quando** olho limite, gasto e compras, **então** os valores aparecem escondidos. (RN-10.5)

### F10.3 · Bloquear e desbloquear

#### H10.3 Bloquear e desbloquear

**Situação:** em dev.

**Cartão.** Como Master, quero bloquear um cartão na hora, com token, para evitar uso indevido.

**Conversa.**

- **RN-10.3, RN-10.6, RN-10.7** valem aqui.
- Bloqueio é imediato e vale para compras novas; compras já feitas continuam na fatura.
- Na demonstração o bloqueio só muda a situação na tela, sem enviar nada à bandeira.

**Confirmação.**

- **a. Dado** um cartão ativo, **quando** escolho "Bloquear" e informo o token, **então** a situação muda para Bloqueado na hora, no detalhe e na lista, e vejo o aviso de sucesso. (RN-10.3)
- **b. Dado** um cartão bloqueado, **quando** escolho "Desbloquear" e informo o token, **então** ele volta para Ativo. (RN-10.3, RN-10.6)
- **c. Dado** o token `000000`, **quando** confirmo, **então** vejo "Token inválido ou expirado" e a situação não muda. (RN-10.3)
- **d. Dado** um cartão "A caminho" ou "Cancelado", **quando** abro as ações, **então** "Bloquear" não é oferecido. (RN-10.6)
- **e. Dado** que bloqueei, **quando** abro o histórico, **então** vejo quem, quando e a ação. (RN-10.7)

### F10.4 · Cancelar

#### H10.4 Cancelar um cartão

**Situação:** em dev (desejável).

**Cartão.** Como Master, quero cancelar um cartão perdido ou roubado, para ficar seguro.

**Conversa.**

- **RN-10.3, RN-10.6, RN-10.7** valem aqui.
- A confirmação é dupla: escolher o motivo (perda, roubo ou outro) e confirmar de novo, com token.
- "Pedir segunda via" deixa o cartão novo "A caminho". Tarifa da segunda via: Q10.2.

**Confirmação.**

- **a. Dado** um cartão ativo ou bloqueado, **quando** escolho "Cancelar", **então** vejo a lista de motivos (perda, roubo, outro) e o aviso de que cancelar não tem volta. (RN-10.6)
- **b. Dado** o motivo escolhido, **quando** confirmo duas vezes e informo o token, **então** o cartão passa a "Cancelado" e oferece "Pedir segunda via". (RN-10.3, RN-10.6)
- **c. Dado** um cartão cancelado, **quando** peço a segunda via, **então** o cartão fica "A caminho" com a etapa "Pedido" marcada. (RN-10.2)
- **d. Dado** que não escolhi o motivo, **quando** tento avançar, **então** vejo "Escolha o motivo" e nada é cancelado. (RN-10.6)
- **e. Dado** que desisti na segunda confirmação, **quando** fecho a janela, **então** o cartão continua como estava. (RN-10.6)

### F10.5 · Limite do cartão

#### H10.5 Ajustar o limite do cartão

**Situação:** em dev (desejável).

**Cartão.** Como Master, quero ajustar o limite de cada cartão, para controlar o orçamento de cada pessoa.

**Conversa.**

- **RN-10.9** A soma dos limites dos cartões não passa do limite total da empresa. Fonte: existente (P09).
- **RN-10.10** O limite novo não pode ficar abaixo do que o cartão já gastou no mês. Fonte: existente (P09).
- **RN-10.3 e RN-10.7** valem aqui. O erro diz quanto cabe, em reais.
- Valor zero: o limite não pode ser R$ 0,00; para parar o uso, a pessoa bloqueia o cartão (H10.3). Fonte: proposta do PO.

**Confirmação.**

- **a. Dado** um cartão, **quando** informo um limite novo dentro das regras e o token, **então** o limite muda na hora no detalhe e no resumo. (RN-10.3, RN-10.9)
- **b. Dado** um limite que faria a soma passar do limite total, **quando** confirmo, **então** vejo o erro com o valor que cabe e o limite não muda. (RN-10.9)
- **c. Dado** um limite abaixo do gasto do mês, **quando** confirmo, **então** vejo o erro com o gasto atual e o limite não muda. (RN-10.10)
- **d. Dado** o valor R$ 0,00, **quando** confirmo, **então** vejo o erro orientando a bloquear o cartão. (RN-10.10)
- **e. Dado** um token inválido, **quando** confirmo, **então** o limite não muda. (RN-10.3)
