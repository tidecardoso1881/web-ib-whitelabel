# E10 · Cartões

**Onda 4 · Tamanho M**

## Objetivo

Gerenciar os cartões da empresa e dos operadores.

## Telas do Figma

Cartão (visão master e operador).

## Features e histórias

Os critérios de aceite (Dado / Quando / Então) e a spec técnica (SDD) de cada história são escritos quando este épico começar, com o Tide decidindo o detalhe na revisão.

| #     | Feature                | História                                                                                                                |
| ----- | ---------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| F10.1 | Cartões da empresa     | **H10.1** Como usuário, quero ver todos os cartões, limites e gastos (visão master), para controlar o gasto da empresa. |
| F10.2 | Cartão do operador     | **H10.2** Como usuário, quero ver o meu cartão e as minhas compras, para acompanhar meus gastos.                        |
| F10.3 | Bloquear e desbloquear | **H10.3** Como usuário, quero bloquear um cartão na hora, com senha ou token, para evitar uso indevido.                 |
| F10.4 | Cancelar               | **H10.4** Como usuário, quero cancelar um cartão perdido, para ficar seguro.                                            |
| F10.5 | Limite do cartão       | **H10.5** Como usuário, quero ajustar o limite de cada cartão, para controlar o orçamento de cada pessoa.               |

## Critérios de aceite (P09)

### H10.1 Visão master

- **a.** Ao abrir Cartões, vejo o resumo (limite total, usado, disponível, fatura atual com vencimento) e a lista de 6 cartões fictícios (portador, final, tipo físico ou virtual, situação Ativo, Bloqueado ou A caminho, gasto do mês, limite).
- **b.** Posso buscar pelo portador e filtrar por situação; a lista se ajusta.
- **c.** Um cartão "A caminho" mostra as etapas Pedido, Produção, Enviado e Entregue, com a atual marcada.

### H10.2 Cartão e compras

- **a.** Ao abrir um cartão, vejo o desenho dele, o limite, o gasto e as compras do mês (data, estabelecimento inventado, categoria, valor, parcelas) agrupadas por dia.
- **b.** Posso filtrar as compras por período (mês atual ou anterior) e por categoria.

### H10.3 Bloquear e desbloquear

- **a.** Num cartão ativo, "Bloquear" com token muda a situação para Bloqueado na hora, no detalhe e na lista, e avisa o sucesso.
- **b.** Num cartão bloqueado, "Desbloquear" com token volta para Ativo.

### H10.4 Cancelar (desejável)

- Cancelar tem confirmação dupla com o motivo (perda, roubo, outro) e token; o cartão passa a "Cancelado" e oferece "Pedir segunda via", que o deixa "A caminho".

### H10.5 Limite do cartão (desejável)

- Ajusto o limite de um cartão com token; a soma dos limites não passa do limite total da empresa e o limite não fica abaixo do que o cartão já gastou no mês. O erro explica o que cabe.
