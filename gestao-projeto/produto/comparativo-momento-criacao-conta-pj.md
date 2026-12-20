# Quando nasce a conta PJ: comparativo e recomendação

**Situação:** **proposta** do PO de Onboarding e Conta, **aguarda a decisão do Tide** · **Data:** 19/12/2026 · **Cartão:** P129-PO-CONTA-MOMENTO-CRIACAO · **Épico:** CORE-AJUSTES-TIDE · **Origem:** pedido 27 do Tide.

Este documento **não edita** SDD, ADR, épico nem código. Ele só compara os dois desenhos e deixa a decisão para o Tide.

**Os dois fluxos**

- **Fluxo A, "salvar abre a conta" (P101, Ajuste 01, PR 193).** Ao salvar a proposta, a Sinergia já cria empresa e conta. A conta nasce `em_abertura` e **não movimenta** até a liberação. Fontes: SDD-B3 4.5.2 (condições para movimentar), SDD-03 C-31, C-33 e C-34, SDD-01 R-35 e E19 H19.3.
- **Fluxo B, "pedido primeiro, conta depois" (P123, PR 197).** Ao salvar, nasce só o **pedido de abertura**, no serviço Cadastro e Onboarding. A conta só é criada no Core Financeiro **depois da aprovação** do pedido. Fonte: ADR `core-dois-servicos-de-para.md`, seções 6.1 a 6.3. Esse ADR ainda é **proposta** e aguarda o aceite do Tide.

## 1. Os cinco momentos

| Momento                   | Fluxo A (P101)                                                                                                                                                                                                                   | Fluxo B (P123)                                                                                                                                                                                                                 |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **ID do pedido**          | Não existe pedido com número próprio. O que identifica a tentativa é a chave de repetição da tela (`K`, com `K:empresa` e `K:conta`), que vale por um prazo.                                                                     | Nasce **ao salvar**, dado pelo Cadastro, e fica para sempre. O pedido segue `em_analise`, `aprovado`, `conta_solicitada`, `concluido` ou `recusado`.                                                                           |
| **Número da conta**       | Nasce **ao salvar**, na mesma chamada que cria a conta (SDD-03 C-31). A conta já aparece na Gestão de contas como "Em abertura".                                                                                                 | Nasce **só depois da aprovação**, quando o Cadastro pede a conta ao Core Financeiro. Antes disso o pedido não tem número de conta.                                                                                             |
| **Tarifário vigente**     | Gravado **ao salvar**, junto com a conta: o perfil padrão do parceiro, `desde` = hoje (C-31).                                                                                                                                    | Gravado **na criação da conta**, depois da aprovação, com a mesma regra da C-31. A data `desde` é a da criação, não a do pedido (ver a pergunta Q-2).                                                                          |
| **Convite do Master**     | O Master nasce em `convite` **ao salvar** (SDD-01, 3.7.1). Se o e-mail sai nesse momento, o SDD não diz, e isso é uma lacuna (Q-3).                                                                                              | **Só depois** de o pedido ir para `concluido`, com a conta confirmada (ADR 6.1: "só agora o Master recebe o convite"). Até lá a tela mostra "Conta em criação".                                                                |
| **Movimentação liberada** | Em duas etapas: a conta passa a `ativa` quando a empresa tem a validação concluída **e** há um Master com poderes confirmados para a conta (R-35), **e** alguém da Sinergia pede a liberação. Sem isso: `422 ativacao_pendente`. | O ADR **não trata** disso. Ele só garante que a conta existe depois da aprovação. A liberação para movimentar continua sendo a R-35 e a decisão do Ajuste 01 (o ADR já pede conferir a situação com que a conta nasce, DS-08). |

## 2. A regra de não movimentar antes das validações

A regra é **do dinheiro, não do desenho**, e vale nos dois fluxos:

- **Fluxo A.** A trava está na própria conta: `em_abertura` recusa crédito, débito, tarifa, mensalidade e bloqueio (`422 conta_indisponivel`, C-33). Ela não aparece no IB (C-34).
- **Fluxo B.** Antes da aprovação **não existe conta**, então não há o que movimentar. Depois da aprovação, a conta deve nascer **ainda `em_abertura`** e sair dessa situação só pela R-35 e pela liberação. **Aprovar o pedido não é liberar o dinheiro:** são dois passos diferentes.
- Em nenhum dos dois o parceiro ativo substitui a validação da empresa titular, e poderes de Master confirmados em outra conta não valem.
- Em nenhum dos dois o convite é a liberação. Quem recebe o convite só entra no IB para uma conta que ainda não pode ser escolhida.

## 3. Perda de resposta sem duplicar conta

Caso: a conta foi criada, mas a resposta não chegou a quem pediu.

|                                               | Fluxo A (P101)                                                                                                                                                                                                                                  | Fluxo B (P123)                                                                                                                                                                 |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| O que protege                                 | A mesma chave `K`. O operador repete com a **mesma** `K`: a empresa criada volta pela idempotência e só a conta é tentada de novo (SDD-B3 4.5.2, RT-21).                                                                                        | O **número do pedido**, mandado ao Core Financeiro como chave de repetição e como campo da conta. O Core aceita **uma conta só por pedido e parceiro, para sempre** (ADR 6.2). |
| Repetição pelo mesmo pedido                   | Devolve a conta que já existe.                                                                                                                                                                                                                  | Devolve a mesma conta. Com dados diferentes, recusa com conflito e nada é criado.                                                                                              |
| Sem resposta e sem repetição manual           | Depende do operador. A `K` vive na tela e a chave vale por um prazo.                                                                                                                                                                            | Uma tarefa repete com o mesmo número, e a conferência diária compara o Cadastro com o Core (ADR 6.3).                                                                          |
| Pedido nunca fica "concluído" sem confirmação | Não há estado de pedido. A tela só mostra o erro.                                                                                                                                                                                               | `conta_solicitada` não vira `concluido` sem a confirmação, e o convite só sai no `concluido`.                                                                                  |
| **Risco que sobra**                           | Se o operador **recarregar a tela** ou voltar depois do prazo, a `K` se perde. Uma nova `K` cria **uma segunda conta** para a mesma empresa. O que barra é só o `409 numero_em_uso`, que depende do número da conta. Isso é um furo conceitual. | Quase nenhum para a mesma conta. Um segundo pedido para a mesma empresa e o mesmo modelo só nasce pela mão de um operador, com motivo (ADR 6.2, item 4).                       |

**Conclusão do teste conceitual:** os dois fluxos não duplicam conta **no caminho certo** (repetir com a mesma chave ou o mesmo pedido). Só o Fluxo B continua sem duplicar quando a tela se perde, porque o número do pedido é durável e vem do servidor. O Fluxo A depende de um dado que fica na tela.

## 4. Comparação direta

| Critério                                                      | Fluxo A (P101)                                                      | Fluxo B (P123)                                                                     |
| ------------------------------------------------------------- | ------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| Conta aparece já ao salvar                                    | Sim, "Em abertura"                                                  | Não, só o pedido                                                                   |
| Proposta incompleta pode ser guardada                         | Sim (C-34)                                                          | Sim, como pedido `em_analise`                                                      |
| Número de conta "queimado" por proposta que depois é recusada | Sim: a desistência exige `em_abertura → encerrada`                  | Não: pedido recusado não gera conta                                                |
| Tarifário gravado cedo demais                                 | Sim, antes de a conta ser aprovada                                  | Não, só na criação                                                                 |
| Convite antes da conta confirmada                             | Pode haver (Q-3)                                                    | Não                                                                                |
| Proteção contra conta duplicada                               | Chave de tela, com prazo                                            | Número de pedido durável                                                           |
| Esforço                                                       | Já desenhado em SDD (SDD-01, 03 e B3)                               | Depende de dois serviços (ADR ainda **proposta**) e de novos cortes (ADR, seção 8) |
| Dependência de decisão do Tide                                | DR-20 (lista de documentos, quem aprova, enquadramento regulatório) | A mesma DR-20, mais o aceite dos dois serviços e DS-01 a DS-09                     |

## 5. Recomendação (**proposta**, sem decidir pelo Tide)

**Recomendo o Fluxo B como alvo**, **mantendo a trava do Fluxo A** (conta `em_abertura` até a R-35 e a liberação). Em resumo:

1. **Ao salvar:** nasce o **pedido**, com ID próprio e durável. Ainda não há conta, tarifário nem convite.
2. **Depois da aprovação:** o Cadastro pede a conta ao Core Financeiro com o número do pedido. A conta nasce **`em_abertura`**, com o perfil de tarifa padrão.
3. **Depois da confirmação da conta** (`concluido`): sai o convite do Master.
4. **Movimentação:** só depois da validação da empresa, dos poderes do Master e da liberação por alguém da Sinergia (R-35).

**Por quê:** o pedido durável fecha o furo da `K` perdida, não queima número de conta nem grava tarifário para proposta que pode ser recusada, e o convite só sai com conta confirmada.

**Quando manter o Fluxo A:** se o Tide **não aceitar** a divisão em dois serviços, ou precisar da conta já visível ao salvar. Nesse caso a correção mínima é dar ao Fluxo A um **número de pedido durável** (a `K` passa a ser o ID do pedido, guardado no servidor), e travar o convite até a conta estar liberada.

## 6. Perguntas ao Tide

- **Q-1 [aberto].** Aprovar o pedido e liberar a movimentação são **dois passos** (a conta nasce `em_abertura`), como recomendo, ou um só (a conta nasce `ativa` quando o pedido é aprovado)? **Recomendação:** dois passos, para a regra de não movimentar antes das validações continuar valendo.
- **Q-2 [aberto].** A data do tarifário vigente é a da **criação da conta** (recomendação) ou a do **pedido**? Muda a mensalidade proporcional.
- **Q-3 [aberto].** Hoje, quando o e-mail do convite sai no Fluxo A: ao salvar ou só na liberação? **Recomendação:** nunca antes de a conta estar confirmada.
- **Q-4 [aberto].** A tela de pedido parado em "Conta em criação" avisa o operador depois de quanto tempo? O ADR sugere 15 minutos (DS-09).
- **Q-5 [aberto, depende do Tide].** A H19.3 (critério d) diz que o Master recebe o convite quando a conta é concluída. Se o Tide escolher o Fluxo B, o texto "conta concluída" passa a significar `concluido` do pedido. Os documentos ficam para um cartão próprio, **depois** da decisão.

## 7. O que este cartão não faz

Não edita SDD, ADR, épico, código nem contrato. Não decide pelo Tide. Não define a lista de documentos, quem aprova ou o enquadramento regulatório (DR-20, **verificar** a Circular BCB nº 3.978/2020 com o jurídico). Depois da decisão, a H19.3 e os SDDs mudam em cartões próprios.
