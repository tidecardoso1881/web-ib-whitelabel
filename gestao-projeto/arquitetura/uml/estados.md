# UML · diagramas de estados

Cartão P85-ARQ-UML-ESTADOS (épico CORE-TEC), 19/12. Quatro objetos do core alvo (SDD-00, Postgres no Supabase): **transferência**, **envio Pix**, **pagamento de boleto** e **item de aprovação**. Cada diagrama mostra os estados, o gatilho de cada mudança, uma legenda em texto e a fonte. Os pontos em que as fontes divergem estão marcados como **Dúvida Dn**, com uma recomendação.

Este documento **não muda** nenhum SDD. Onde ele diverge de um SDD, quem manda é o SDD, até o Tide decidir a dúvida.

## Convenções

- `[*]` no início: o pedido foi aceito (passou por schema, permissão, confirmação e regras de entrada). Pedido recusado (`4xx`) não cria registro e não aparece aqui.
- `[*]` no fim: estado **final**. Nenhuma rota muda esse estado; tentar dá `409` (por exemplo `nao_cancelavel`, `situacao_invalida`).
- Gatilhos: **cliente** (ação no IB), **aprovador** (voto na fila), **tarefa** (rotina do core, ator `sistema`), **porta** (resposta de sistema externo: SPI, liquidante, base de boletos), **retaguarda** (operador no back-office).
- Nomes dos estados = valores da coluna `situacao` do SDD (sem acento, com `_`).

---

## 1. Transferência (TEF e TED)

Fonte: **SDD-04** seção 5 (máquina de estados, R4-20 a R4-39) e tabela `transferencia` (3.x, `CHECK` de `situacao`). Histórias do épico de transferências e E14 (aprovações).

```mermaid
stateDiagram-v2
  [*] --> aguardando_aprovacao: cliente confirma, valor acima da alçada (R4-20)
  [*] --> efetivada: cliente confirma, imediata e dentro da alçada
  [*] --> agendada: cliente confirma, data futura e dentro da alçada

  aguardando_aprovacao --> aguardando_aprovacao: voto que não completa as aprovações, ou voto final que falha por regra e é desfeito (R4-30)
  aguardando_aprovacao --> efetivada: aprovador dá a última aprovação, data ≤ hoje (R4-30)
  aguardando_aprovacao --> agendada: aprovador dá a última aprovação, data > hoje (R4-30)
  aguardando_aprovacao --> reprovada: aprovador reprova com motivo (R4-28)
  aguardando_aprovacao --> cancelada: quem iniciou ou Master cancela (R4-32a)
  aguardando_aprovacao --> expirada: tarefa de expiração, expira_em passou (R4-31, R4-32)

  agendada --> efetivada: tarefa de agendados, na data
  agendada --> agendada: tarefa de agendados falha, não é a última tentativa do dia (R4-38)
  agendada --> falhou: tarefa de agendados, última tentativa do dia falha (R4-38)
  agendada --> cancelada: cliente cancela o agendamento

  efetivada --> devolvida: porta do liquidante devolve (só TED)
  efetivada --> [*]
  devolvida --> [*]
  reprovada --> [*]
  cancelada --> [*]
  expirada --> [*]
  falhou --> [*]
```

**Legenda.** Uma transferência nasce de "Confirmar" no IB. Se o valor passa da alçada de quem inicia, vai para a fila de Aprovações (`aguardando_aprovacao`) sem lançar nada nem reservar saldo. Dentro da alçada, é efetivada na hora (lança débito e crédito) ou fica agendada. O último voto de aprovação executa a transferência na mesma transação; se a execução falhar por regra (saldo, limite, janela da TED), o voto é desfeito e ela continua na fila. Agendadas são executadas pela tarefa de agendados, com várias tentativas no dia; a última falha leva a `falhou`. Só a TED pode voltar como `devolvida`, quando o banco de destino devolve pelo liquidante. Finais: `efetivada` (a não ser pela devolução da TED), `devolvida`, `reprovada`, `cancelada`, `expirada`, `falhou`.

**Dúvida D1 (TED: efetivada × liquidada).** O SDD-04 não tem estado entre "débito feito" e "o outro banco recebeu": a TED fica `efetivada` e só muda se for devolvida. O SDD-06 (boleto) separa `efetivado` de `liquidado` para o mesmo papel do liquidante. **Recomendação:** manter o SDD-04 como está para TEF (liquidação interna, não precisa) e, quando a porta do liquidante real existir, acrescentar `liquidada` à TED pelo mesmo desenho do SDD-06. Não bloqueia o início do core (o liquidante é simulado).

**Dúvida D2 (estado de hoje).** No código atual (`apps/core`, `packages/contratos/src/core-contas.ts`) a transferência do core só tem `status: 'efetivado'`, e o IB vê lançamentos `efetivado`, `futuro` ou `cancelado` (`lancamentos.ts`). O resultado no BFF é `aprovacao` ou `registrada` (`transferencias.ts`). **Recomendação:** seguir a tradução de compatibilidade do SDD-04 (etapa T5): `agendada` → lançamento `futuro`; `cancelada`, `reprovada`, `expirada` e `falhou` → não aparecem no extrato, só no painel de agendados e na fila.

---

## 2. Envio Pix

Fonte: **SDD-05** seção 5 (máquinas de estado, R5-20 a R5-24, R5-40, R5-41) e tabela `pix_envio`. Agendamento: tabela `pix_agendamento` do SDD-05. Histórias do épico Pix (RN-PIX-04, RN-PIX-33, RN-PIX-38).

### 2.1 Envio (imediato e devolução enviada)

```mermaid
stateDiagram-v2
  [*] --> aguardando_aprovacao: cliente confirma, valor acima da alçada (R5-40)
  [*] --> liquidado: cliente confirma, dentro da alçada, destino no mesmo parceiro (R5-22)
  [*] --> processando: cliente confirma, dentro da alçada, destino via SPI, com débito gravado (R5-23, transação 1)

  aguardando_aprovacao --> liquidado: aprovador dá a última aprovação, liquidação interna
  aguardando_aprovacao --> processando: aprovador dá a última aprovação, via SPI
  aguardando_aprovacao --> reprovado: aprovador reprova (SDD-04 R4-28)
  aguardando_aprovacao --> cancelado: quem iniciou ou Master cancela (SDD-04 R4-32a)
  aguardando_aprovacao --> expirado: tarefa de expiração (R5-40, SDD-04 R4-31)

  processando --> liquidado: porta SPI confirma, ou tarefa de pendências consulta e acha (R5-23, R5-24)
  processando --> rejeitado: porta SPI rejeita, com estorno na mesma transação (R5-23)
  processando --> em_verificacao: tarefa de pendências sem resposta após 30 min (R5-24)

  em_verificacao --> liquidado: retaguarda concilia com a referência do SPI
  em_verificacao --> rejeitado: retaguarda concilia, com estorno

  liquidado --> [*]
  rejeitado --> [*]
  reprovado --> [*]
  cancelado --> [*]
  expirado --> [*]
```

**Legenda.** Pix funciona 24 h. Acima da alçada, o envio vai para a fila sem debitar nada. Dentro da alçada, um Pix para conta do mesmo parceiro é liquidado numa só transação; para fora, o core debita e grava `processando`, chama o SPI fora da transação e espera até 8 s. Sem resposta, o cliente recebe `202 processando` e o resultado chega pela porta ou pela tarefa de pendências; depois de 30 min sem resultado o envio vai para `em_verificacao` (o dinheiro continua debitado) e a retaguarda concilia. Rejeição sempre estorna o débito e devolve o limite. O cliente só vê "Pix enviado" em `liquidado`. A devolução de um Pix **recebido** é outro `pix_envio` (finalidade `devolucao`) e segue esta mesma máquina. A devolução de um Pix **enviado** não muda o envio: é um `pix_recebimento` ligado a ele (R5-85).

### 2.2 Agendamento Pix (único ou recorrente)

```mermaid
stateDiagram-v2
  [*] --> aguardando_aprovacao: cliente agenda, valor acima da alçada (R5-40)
  [*] --> ativo: cliente agenda, dentro da alçada
  aguardando_aprovacao --> ativo: aprovador dá a última aprovação
  aguardando_aprovacao --> reprovado: aprovador reprova
  aguardando_aprovacao --> cancelado: quem iniciou ou Master cancela
  aguardando_aprovacao --> expirado: tarefa de expiração, fim do dia anterior à 1ª ocorrência (R5-40)
  ativo --> ativo: tarefa de agendados cria um pix_envio por ocorrência
  ativo --> substituido: cliente edita (nasce outro agendamento, outro id)
  ativo --> cancelado: cliente cancela
  ativo --> encerrado: última ocorrência executada
  substituido --> [*]
  encerrado --> [*]
  cancelado --> [*]
  reprovado --> [*]
  expirado --> [*]
```

**Legenda.** O agendamento guarda o destino e gera, em cada data, um envio que segue a máquina 2.1 a partir de `processando` ou `liquidado` (a alçada não é conferida de novo). Editar não altera o agendamento: cria outro e marca o anterior `substituido`.

**Dúvida D3 (`devolvido` no contrato de hoje).** `packages/contratos/src/pix.ts` tem `pixTransacaoSchema.status` `concluido | devolvido`; o SDD-05 diz que a devolução **não** muda o envio. **Recomendação:** no core, seguir o SDD-05 (envio fica `liquidado`; a devolução é registro à parte). O BFF continua podendo mostrar `devolvido` no extrato, calculado a partir de `devolvidoCentavos > 0`, para não quebrar o front na transição X5.

**Dúvida D4 (o que acontece com a ocorrência que falha).** O SDD-05 não desenha a falha de uma ocorrência agendada (saldo insuficiente na data). Transferência (SDD-04 R4-38) e boleto (SDD-06 R6-17) usam tentativas no dia e `falhou`. **Recomendação:** registrar a ocorrência que falha como evento do agendamento (motivo e tentativa), sem criar `pix_envio`, e manter o agendamento `ativo` para as próximas datas; confirmar com o PO se o cliente quer aviso por ocorrência.

---

## 3. Pagamento de boleto

Fonte: **SDD-06** seção 5 (máquina de estados do pagamento, R6-17 a R6-24) e tabela de pagamento de boleto. Histórias do épico de boletos e DDA (RN-BD-24 a RN-BD-26).

```mermaid
stateDiagram-v2
  [*] --> aguardando_aprovacao: cliente confirma, acima da alçada OU do limite (R6-23)
  [*] --> efetivado: cliente confirma com consulta válida, data = hoje, dentro da alçada e do limite
  [*] --> agendado: cliente confirma, data futura, dentro da alçada e do limite

  aguardando_aprovacao --> efetivado: aprovador dá a última aprovação, data ≤ hoje
  aguardando_aprovacao --> agendado: aprovador dá a última aprovação, data > hoje
  aguardando_aprovacao --> reprovado: aprovador reprova
  aguardando_aprovacao --> cancelado: quem iniciou ou Master cancela
  aguardando_aprovacao --> expirado: tarefa de expiração, fim do dia da data de pagamento

  agendado --> efetivado: tarefa de agendados reconsulta a base e paga (R6-17)
  agendado --> agendado: base fora ou saldo insuficiente, não é a última tentativa (R6-17)
  agendado --> falhou: valor mudou, boleto já pago ou não achado (na hora), ou última tentativa do dia (R6-17)
  agendado --> cancelado: cliente cancela

  efetivado --> liquidado: porta do liquidante confirma a baixa
  efetivado --> devolvido: porta do liquidante, destinatária devolveu
  liquidado --> devolvido: porta do liquidante, destinatária devolveu

  devolvido --> [*]
  reprovado --> [*]
  cancelado --> [*]
  expirado --> [*]
  falhou --> [*]
```

**Legenda.** Não existe pagamento sem consulta `ok` na base de boletos (o core não calcula juros nem desconto). O pagamento vai para a fila se passar da alçada **ou** do limite; dentro dos dois, debita na hora (`efetivado`) ou agenda. Um boleto só tem um pagamento em curso por conta (R6-21). O agendado é reconsultado na data: se o valor mudou ou o boleto já foi pago, falha na hora e avisa; base fora ou saldo insuficiente esperam a próxima tentativa do dia. Depois do débito, o liquidante confirma (`liquidado`) ou a destinatária devolve (`devolvido`). `liquidado` é final para o cliente, mas ainda pode virar `devolvido`. O "boleto pago" do cartão corresponde a `efetivado` → `liquidado`.

**Dúvida D5 (limite manda para a fila?).** O SDD-06 R6-23 manda para Aprovações o pagamento acima **do limite**; o SDD-04 R4-21 e D4-13 conferem o limite do período só na execução e recusam com `422 limite_excedido`. O SDD-06 diz que resolve a D4-03 só para boleto. **Recomendação:** aceitar a diferença como regra de produto (matriz 5.2 do PO), mas registrar no `02-decisoes.md` que limite tem comportamento diferente por produto, para que Pix e transferência não copiem o do boleto por engano. Pedir ao Tide para confirmar.

**Dúvida D6 (`liquidado` final ou não).** O SDD-06 lista `liquidado` entre os finais e, na mesma frase, diz que ainda pode ir para `devolvido`. **Recomendação:** tratar `liquidado` como "concluído para o cliente" (comprovante definitivo, sai do painel de pendências) e **não** final para o core; o diagrama acima segue essa leitura.

**Dúvida D7 (expiração).** O boleto expira na fila no fim do dia da data de pagamento; a transferência expira em `criada_em + prazoDias` (30) ou no fim da janela da TED; o Pix imediato, em `criada_em + prazoDias`. **Recomendação:** manter as três regras (cada uma tem motivo de negócio), mas guardar sempre o instante em `aprovacao.expira_em` na criação, para a tarefa de expiração ser uma só e não conhecer produto.

---

## 4. Item de aprovação

Há **dois** objetos com nome parecido, e a dúvida D8 explica por que este documento desenha os dois.

### 4.1 Item da fila de Aprovações do IB (transações do cliente)

Fonte: **SDD-04** R4-24 a R4-32b, I4-05 e tabela `aprovacao` (`situacao` `pendente|aprovada|reprovada|cancelada|expirada`). Alvos: transferência (SDD-04), envio e agendamento Pix (SDD-05 R5-40), pagamento de boleto (SDD-06 R6-23). Histórias E14 (H14.15, H14.16).

```mermaid
stateDiagram-v2
  [*] --> pendente: módulo enfileira o alvo na mesma transação (R4-25) e fotografa aprovações necessárias (R4-26)

  pendente --> pendente: aprovador vota e faltam aprovações (R4-27)
  pendente --> pendente: voto final, execução do alvo falha por regra, voto desfeito (R4-30)
  pendente --> aprovada: aprovador dá a última aprovação e o alvo executa (R4-30)
  pendente --> reprovada: um aprovador reprova com motivo (R4-28)
  pendente --> cancelada: quem iniciou ou Master cancela (R4-32a)
  pendente --> expirada: tarefa de expiração, a cada 5 min (R4-31)

  aprovada --> [*]
  reprovada --> [*]
  cancelada --> [*]
  expirada --> [*]
```

**Legenda.** O item existe sempre junto com o alvo (não há item sem alvo). Vota quem tem `aprovar` na área, valor dentro da própria alçada e não iniciou o item; cada pessoa vota uma vez. Um voto de reprovação basta. O voto que completa as aprovações executa o alvo na mesma transação; se o alvo não puder ser executado, nada muda. A situação do item e a do alvo andam juntas (I4-05): `pendente` ↔ `aguardando_aprovacao`; `aprovada` ↔ `efetivada`/`agendada` (ou `processando`/`liquidado` no Pix); `reprovada`, `cancelada`, `expirada` ↔ o mesmo nome no alvo. Todos os estados além de `pendente` são finais.

### 4.2 Solicitação de mudança governada (parametrizações do parceiro)

Fonte: **SDD-08** R-03 a R-16 e tabela `solicitacao` (`situacao` `pendente|reprovada|desatualizada|aprovada|cancelada`). Handoff E14/E15, decisão D2 e X9 do Tide (18/12).

```mermaid
stateDiagram-v2
  [*] --> pendente: membro do papel solicitante abre (R-05) e o core copia as caixinhas do fluxo (R-10)

  pendente --> pendente: aprovador marca uma caixinha e faltam outras (R-07)
  pendente --> aprovada: última caixinha aprovada, conferência ok, aplicador aplica (R-14)
  pendente --> desatualizada: última caixinha aprovada, mas o alvo mudou ou conflita, nada aplicado (R-14)
  pendente --> reprovada: um aprovador reprova a sua caixinha com comentário (R-11)
  pendente --> cancelada: cancelamento com motivo e versaoAtual

  reprovada --> pendente: solicitante ou papel responsável reabre, rodada nova com caixinhas zeradas (R-12)
  desatualizada --> pendente: solicitante ou papel responsável reabre, rodada nova (R-12)
  reprovada --> cancelada: cancela com motivo
  desatualizada --> cancelada: cancela com motivo

  aprovada --> [*]
  cancelada --> [*]
```

**Legenda.** Toda mudança de parametrização (parceiro novo, tarifas, papéis e fluxos) só entra em vigor pelo aplicador, depois de todas as caixinhas da rodada aprovadas em paralelo, cada uma por uma pessoa diferente e nunca pelo solicitante. Na última aprovação o core confere se o alvo ainda está na versão de base; se não, a solicitação fica `desatualizada` (não é erro). Reprovar devolve ao diretor comercial (papel responsável), que pode reabrir a mesma solicitação numa rodada nova. Só existe uma solicitação aberta por alvo. Finais: `aprovada` e `cancelada`.

**Dúvida D8 (qual "item de aprovação").** O cartão cita o SDD-08, mas a fila de Aprovações do IB é do SDD-04; e `reprovada` é **final** no SDD-04 e **reabre** no SDD-08. **Recomendação:** manter os dois objetos separados (tabelas, rotas e contratos distintos), chamar o do SDD-08 sempre de "solicitação" e o do SDD-04 de "aprovação", e não criar um motor único de estados neste início do core: as regras de voto, quórum e reabertura são diferentes demais para compartilhar código sem acoplar os dois BFFs (IB e retaguarda).

**Dúvida D9 (estado de hoje).** `packages/contratos/src/aprovacoes.ts` tem `pendente | aprovada | reprovada`; o alvo do SDD-04 acrescenta `cancelada` e `expirada`. **Recomendação:** ampliar o enum do contrato junto com a etapa T5 (o SDD-04 já lista isso em "pontos que quebram"), com o front tratando os dois estados novos antes de o core passar a devolvê-los.

---

## Resumo das dúvidas

| Id  | Objeto            | Fontes                      | Recomendação curta                                          |
| --- | ----------------- | --------------------------- | ----------------------------------------------------------- |
| D1  | Transferência     | SDD-04 × SDD-06             | TED ganha `liquidada` só quando o liquidante real existir   |
| D2  | Transferência     | SDD-04 × código             | traduzir no BFF como no SDD-04 (etapa T5)                   |
| D3  | Pix               | SDD-05 × `pix.ts`           | envio fica `liquidado`; BFF calcula `devolvido`             |
| D4  | Agendamento Pix   | SDD-05 × SDD-04/06          | ocorrência que falha vira evento; agendamento segue `ativo` |
| D5  | Boleto            | SDD-06 R6-23 × SDD-04 R4-21 | aceitar a diferença e registrar em `02-decisoes.md`         |
| D6  | Boleto            | SDD-06 (texto interno)      | `liquidado` concluído para o cliente, não final no core     |
| D7  | Fila (3 produtos) | SDD-04 × 05 × 06            | gravar `expira_em` na criação; uma tarefa só                |
| D8  | Item de aprovação | SDD-04 × SDD-08             | dois objetos separados, sem motor comum                     |
| D9  | Item de aprovação | SDD-04 × `aprovacoes.ts`    | ampliar o enum na etapa T5                                  |
