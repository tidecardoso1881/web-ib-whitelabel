# UML · Sequência de TEF e TED

**Situação:** proposta do arquiteto, para os devs de backend e de front · **Data:** 19/12/2026 · **Cartão:** P80-ARQ-UML-SEQ-TRANSFERENCIA · **Épico:** CORE-TEC · **Fonte principal:** [SDD-04](../sdd/SDD-04-transferencias-aprovacoes.md) (transferências e aprovações) · **Usa de:** [SDD-00](../sdd/SDD-00-fundacao.md) (trava de conta 6.1, idempotência 6.2, partidas dobradas 3.3), [SDD-02](../sdd/SDD-02-permissoes.md) (`pode()`, `podeAprovar()`, alçada), [SDD-03](../sdd/SDD-03-contas-extrato.md) (disponível, situação da conta, `registrarUso`), SDD-01 (sessão e confirmação).

Este arquivo mostra, em diagramas de sequência, **o caminho de uma TEF e de uma TED** no core alvo (Postgres no Supabase, SDD-00): limite por operação e do período, alçada de quem inicia, ida para Aprovações, voto final que executa, trava de conta, partidas dobradas e idempotência, incluindo a repetição com a mesma chave. Não cria regra: cada passo cita a regra do SDD de onde vem. Onde as fontes não batem, o ponto está marcado **[dúvida DV-n]** no diagrama e explicado na seção 9, com recomendação.

**Hoje × alvo.** Hoje o core é simulado (`apps/core/src/repositorio.ts`, `transferir`): só TEF imediata, um arquivo local com a fila `serializar()` no lugar da trava, idempotência pela chave no corpo, sem alçada, limite nem permissão; a TED e a fila de Aprovações moram no navegador (`apps/ib/src/servicos/simulado/transferencias.ts`, `apps/ib/src/demo/aprovacoes.ts`). Os diagramas mostram o **alvo** do SDD-04; as diferenças para hoje estão no SDD-04, seção 10.1.

## Participantes (iguais em todos os diagramas)

| Nome no diagrama | Quem é                                                                                        | Fonte                   |
| ---------------- | --------------------------------------------------------------------------------------------- | ----------------------- |
| `Front`          | IB web ou app (um BFF só, diferença por `X-Canal`)                                            | SDD-00 2.1, SDD-B1      |
| `BFF`            | BFF dos clientes: converte reais → centavos, repassa `Idempotency-Key`, `X-Sessao`, `X-Canal` | SDD-04 4.5, SDD-00 R-04 |
| `Core`           | core em Node/TypeScript: rotas `/core/v1/contas/{conta}/...`, serviço de transferências       | SDD-04 4.2              |
| `PG`             | Postgres do core (esquema `core`, papel `core_app`, sem `DELETE`)                             | SDD-00 3                |
| `Liq`            | porta `Liquidante` (SPB); simulada nesta versão                                               | SDD-04 5.1, D4-01       |
| `Tarefa`         | tarefas internas do core (agendados, expiração), ator `sistema`                               | SDD-04 R4-37, R4-31     |

Valores em **centavos** (`bigint`). "Fotografia" = permissões e alçada lidas no login (SDD-02 R-05, Q14.10).

---

## 1. Visão geral: em que ordem o core decide

```mermaid
flowchart TD
  A[POST /transferencias] --> B{Idempotency-Key já vista?}
  B -- mesmo resumo --> R1[devolve a resposta guardada<br/>Idempotent-Replayed: true]
  B -- resumo diferente --> R2[409 chave_em_uso]
  B -- nova --> C[401 sessão · 403 tr.incluir · 400 schema e data]
  C --> D[422 confirmacao_invalida]
  D --> E[422 valor_acima_do_limite<br/>teto da plataforma, R4-02]
  E --> F[destino: 422 destino_invalido / 404 destino_inexistente<br/>R4-03 a R4-05]
  F --> G[TED imediata: janela e dia útil<br/>422 fora_do_horario, R4-08]
  G --> H[limite POR OPERAÇÃO<br/>422 limite_excedido, R4-41]
  H --> I{valor ≤ alçada de quem inicia?<br/>R4-20}
  I -- não --> Q[grava transferencia aguardando_aprovacao<br/>+ item na fila · 201 resultado aprovacao]
  I -- sim, data futura --> S[grava transferencia agendada<br/>201 resultado agendada]
  I -- sim, hoje --> J[trava contas · 422 conta_indisponivel · 422 saldo_insuficiente]
  J --> K[limite DO PERÍODO e NÃO CADASTRADOS<br/>422 limite_excedido, R4-42, R4-43]
  K --> L[operação com lançamentos somando 0<br/>+ consumo de limite · 201 resultado efetivada]
```

**Legenda.** Caixas retangulares são checagens feitas nessa ordem; a primeira que falha responde e nada é gravado em `transferencia` (o erro de negócio fica só na idempotência e na trilha `operacao.recusar`, SDD-04 3.1). Losangos são decisões. A ordem é a da SDD-04 seção 7 ("Ordem das checagens"). Acima do limite a transferência é **recusada**, não vai para Aprovações (R4-45, D4-03). A situação da conta de origem aparece só no ramo de execução, como está na seção 7: ver **[dúvida DV-1]**. Fonte: SDD-04 seções 5 e 7; SDD-00 6.2.

---

## 2. TEF imediata dentro da alçada (efetivada)

```mermaid
sequenceDiagram
  autonumber
  actor U as Usuário
  participant Front
  participant BFF
  participant Core
  participant PG as PG (Postgres)

  Note over Front,Core: Antes: senha e token viram uma confirmação de uso único (SDD-01 R-29)
  U->>Front: Confirmar TEF de 500,00 para conta B
  Front->>BFF: POST /api/contas/A/transferencias (id do pedido = chave K)
  BFF->>Core: POST /core/v1/contas/A/transferencias<br/>Idempotency-Key K, X-Sessao, X-Canal, valorCentavos 50000
  Core->>Core: sessão, pode(tr.incluir), schema, data = hoje (R4-01, R4-33)
  Core->>PG: BEGIN · lock_timeout 2s · statement_timeout 5s
  Core->>PG: SELECT idempotencia (escopo transferencias.criar, K)
  PG-->>Core: não existe
  Core->>Core: teto da plataforma (R4-02), banco = banco do parceiro (R4-03)
  Core->>PG: acha conta B por agência e número no mesmo parceiro (R4-04, R4-05)
  PG-->>Core: B ativa, documento do titular confere
  Core->>Core: limite por operação TEF/PJ/período atual (R4-41)
  Core->>Core: 50000 ≤ alçada da fotografia → segue sem fila (R4-20)
  Core->>PG: SELECT conta WHERE id IN (A, B) ORDER BY id FOR UPDATE
  Note right of PG: trava as duas contas em ordem crescente de id (SDD-00 6.1)
  Core->>PG: situação de A aceita débito (R4-09) e disponível ≥ 50000 (R4-10)
  Core->>PG: soma limite_consumo da janela: período e não cadastrados (R4-42, R4-43)
  Core->>PG: confirma e consome a confirmação (R4-11)
  Core->>PG: INSERT operacao (tipo tef, modulo transferencias)
  Core->>PG: INSERT lancamento A −50000 TEF enviada · UPDATE conta A
  Core->>PG: INSERT lancamento B +50000 TEF recebida · UPDATE conta B
  Note right of PG: partidas dobradas: soma da operação = 0 (SDD-00 R-08, I4-01)
  Core->>PG: INSERT transferencia (efetivada, operacao_id) + transferencia_evento
  Core->>PG: INSERT limite_consumo (+50000, janela do período) (R4-44)
  Core->>PG: INSERT idempotencia (201, resposta) · INSERT trilha
  Core->>PG: COMMIT
  Core-->>BFF: 201 resultado efetivada, transferencia, operacao
  BFF-->>Front: 201 tipo registrada, lancamento (em reais)
  Front-->>U: Comprovante
```

**Legenda.** Os passos 5 a 23 são **uma única transação** `READ COMMITTED` (SDD-00 6.1); qualquer falha desfaz tudo, inclusive consumo de limite e trilha (TT-81). A idempotência é lida **antes** da trava e gravada **no fim**, na mesma transação (SDD-00 6.2, "Por que inserir no fim"). A TEF não tem janela de horário (R4-08) e não usa conta interna: as duas pontas são contas de cliente (SDD-04 3.12). Trava não obtida em 2 s: `503 tente_novamente` com `Retry-After: 1`; o BFF não repete, o front repete com a **mesma** chave (SDD-04 6.2). Fonte: SDD-04 R4-01 a R4-12, R4-20, R4-41 a R4-44, 6.1; SDD-00 3.3, 6.1, 6.2; casos TT-01, TT-02.

---

## 3. TED imediata dentro da alçada (efetivada e enviada ao liquidante)

```mermaid
sequenceDiagram
  autonumber
  participant BFF
  participant Core
  participant PG as PG (Postgres)
  participant Liq as Liquidante (SPB)

  BFF->>Core: POST /core/v1/contas/A/transferencias<br/>canal TED, banco 341, Idempotency-Key K
  Core->>Core: sessão, permissão, schema, teto (R4-01, R4-02)
  Core->>Core: banco diferente do banco do parceiro, só formato do destino (R4-03, R4-07)
  alt fora de dia útil ou fora de 6h30 a 17h (R4-08)
    Core-->>BFF: 422 fora_do_horario, detalhe proximo_dia_util
  else dentro da janela
    Core->>Core: limite por operação TED (R4-41), alçada ok (R4-20)
    Core->>PG: BEGIN · SELECT idempotencia K (não existe)
    Core->>PG: SELECT conta WHERE id IN (A, interna:p:ted_saida) ORDER BY id FOR UPDATE
    Note right of PG: conta interna também é travada (SDD-00 6.1) · [dúvida DV-4]
    Core->>PG: situação, disponível, limite do período e não cadastrados (R4-09, R4-10, R4-42, R4-43)
    Core->>PG: consome confirmação · INSERT operacao (tipo ted)
    Core->>PG: lancamento A −300000 TED enviada · lancamento ted_saida +300000
    Note right of PG: soma = 0 · o dinheiro fica no trânsito até o SPB liquidar (I4-06)
    Core->>PG: transferencia efetivada + evento · limite_consumo +300000
    Core->>PG: registrarUso(tx, ted) (SDD-03 C-17)
    Core->>PG: INSERT idempotencia (201) · trilha · COMMIT
    Core-->>BFF: 201 resultado efetivada
    Note over Core,Liq: depois do COMMIT, nunca dentro da transação (SDD-04 5.1)
    Core->>Liq: enviarTed(id, valorCentavos, destino, finalidade)
    Liq-->>Core: protocolo · [dúvida DV-5]
    opt liquidante devolve a TED (outro banco recusou)
      Liq->>Core: devolucaoTed(id, motivo) · chave = protocolo da devolução
      Core->>PG: trava A e ted_saida · operacao ted_devolucao (A +300000, ted_saida −300000)
      Core->>PG: transferencia devolvida · limite_consumo −300000 na janela original (R4-44)
    end
  end
```

**Legenda.** Igual à TEF, com três diferenças: (1) janela de horário e dia útil só para a TED imediata (R4-08, D4-05); (2) a contrapartida é a conta interna `interna:{parceiro}:ted_saida`, não a conta de destino (SDD-04 3.12); (3) o envio ao SPB é **depois** do `COMMIT`, por uma fila de saída, para um sistema externo nunca segurar a trava da conta (SDD-04 5.1). A devolução é outra operação com os lançamentos trocados (I4-02) e devolve o limite com valor negativo (R4-44). Na versão 1 o liquidante é simulado (D4-01). Fonte: SDD-04 R4-07, R4-08, R4-44, 3.12, 5.1; casos TT-07, TT-08, TT-37.

---

## 4. Acima da alçada: ida para Aprovações (TEF ou TED)

```mermaid
sequenceDiagram
  autonumber
  participant BFF
  participant Core
  participant PG as PG (Postgres)

  BFF->>Core: POST /core/v1/contas/A/transferencias<br/>valorCentavos 1500000, Idempotency-Key K
  Core->>Core: sessão, permissão, schema, confirmação válida, teto (R4-01, R4-02, R4-11)
  Core->>Core: destino (R4-03 a R4-05), janela se TED imediata (R4-08)
  Core->>Core: limite POR OPERAÇÃO com o período do momento (R4-41)
  Core->>Core: 1500000 > alçada da fotografia de quem inicia (R4-20)
  Note over Core: saldo e limite do PERÍODO não são conferidos aqui (R4-21, D4-13) · [dúvida DV-1]
  Core->>PG: BEGIN · SELECT idempotencia K (não existe)
  Core->>PG: SELECT conta A FOR UPDATE (só a origem, SDD-04 6.1)
  Core->>PG: casa destino com favorecido ativo (R4-15)
  Core->>PG: lê faixa vigente da conta que contém o valor (3.8)
  PG-->>Core: faixa (1000001 a 10000000) exige 2 aprovações
  Core->>PG: INSERT transferencia (aguardando_aprovacao) + evento
  Core->>PG: enfileirarAprovacao: INSERT aprovacao (pendente,<br/>aprovacoes_necessarias 2, faixa_versao, expira_em) (R4-25, R4-26, R4-31)
  Core->>PG: consome confirmação · INSERT idempotencia (201) · trilha · COMMIT
  Note right of PG: nada lançado, nada consumido de limite (R4-22)
  Core-->>BFF: 201 resultado aprovacao, transferencia, aprovacao
  BFF-->>BFF: converte para tipo aprovacao, id
```

**Legenda.** A **alçada é de quem inicia** e vem da fotografia da sessão: acima dela a transferência vai para a fila, tenha a pessoa a caixa Aprovar ou não; alçada 0 manda tudo para a fila; o Master segue a mesma regra (R4-20, SDD-02 D-09). O **número de aprovações** vem da **faixa da conta** e é fotografado na entrada: mudar as faixas depois não muda o item (R4-26, Q14.4). Transferência e item da fila são gravados **na mesma transação**; não existe rota pública de enfileirar (SDD-04 4.2). Dentro da alçada, a faixa não é consultada (D4-14, recomendação do SDD-04). Expiração: TED imediata no fim da janela do dia, agendada no fim da data, demais em 30 dias (R4-31, D4-11). Fonte: SDD-04 R4-20 a R4-26, R4-31, 3.8, 3.9, 6.1; casos TT-02, TT-38, TT-45.

---

## 5. Aprovação: votos e voto final que executa

```mermaid
sequenceDiagram
  autonumber
  actor O3 as Aprovador 1 (O3)
  actor M1 as Aprovador 2 (M1)
  participant BFF
  participant Core
  participant PG as PG (Postgres)

  O3->>BFF: Aprovar item X (senha e token)
  BFF->>Core: POST /core/v1/contas/A/aprovacoes/aprovar<br/>ids [X], confirmacao, Idempotency-Key K1
  Core->>Core: rota exige aprovarAlguma (SDD-02 R-11)
  Core->>PG: BEGIN · idempotencia K1 · trava contas do alvo (A, e B ou ted_saida)
  Core->>PG: SELECT aprovacao X FOR UPDATE
  Core->>Core: podeAprovar: área, valor ≤ alçada de O3, O3 não iniciou (R4-24)
  Core->>PG: INSERT aprovacao_voto (X, O3, aprovar, alcada_centavos)
  Core->>PG: votos feitos 1 de 2 → item continua pendente
  Core->>PG: idempotencia · trilha aprovacao.votar · COMMIT
  Core-->>BFF: 200 decididas [X com 1 de 2], recusadas []

  M1->>BFF: Aprovar item X
  BFF->>Core: POST .../aprovacoes/aprovar ids [X], Idempotency-Key K2
  Core->>PG: BEGIN · trava contas do alvo · aprovacao X FOR UPDATE
  Core->>Core: podeAprovar para M1 (R4-24)
  Core->>PG: INSERT voto M1 → 2 de 2 → aprovação final (R4-30)
  alt data de efetivação ≤ hoje
    Core->>PG: executor transferencia: mesmas regras do momento<br/>situação, disponível, limite do período, janela da TED
    alt regras passam
      Core->>PG: operacao + lançamentos somando 0 + limite_consumo
      Core->>PG: aprovacao aprovada · transferencia efetivada · eventos
      Core->>PG: idempotencia · trilha · COMMIT
      Core-->>BFF: 200 decididas [X aprovada]
    else falha por regra, ex. saldo_insuficiente
      Core->>PG: ROLLBACK (o voto de M1 também some)
      Core->>PG: trilha aprovacao.recusar_voto · idempotencia · [dúvida DV-3]
      Core-->>BFF: 200 recusadas [X saldo_insuficiente] · item segue pendente com 1 de 2
    end
  else data futura
    Core->>PG: aprovacao aprovada · transferencia agendada · COMMIT
    Core-->>BFF: 200 decididas [X aprovada]
  end
```

**Legenda.** Ordem das travas: **contas do alvo primeiro**, depois o item da fila (SDD-04 6.1; "nunca travar um registro de domínio antes da conta"). Cada pessoa vota uma vez por item (PK do voto, `ja_votou`, R4-27); ninguém aprova o que iniciou (`acao_sobre_si`); voto acima da alçada de quem vota dá `fora_da_alcada` (R4-24). O voto final executa o alvo **na mesma transação** e com as regras do momento; se a execução falha por regra, o voto inteiro é desfeito e o erro volta **por item** em `recusadas`, com `200` (R4-30). Em lote, cada id é uma transação, em ordem crescente de id, e uma confirmação vale para o lote (R4-30a). Dois aprovadores no último voto ao mesmo tempo: a trava serializa e o segundo recebe `aprovacao_ja_decidida` (6.1, TT-46). Reprovar: um voto basta, com motivo (R4-28). Fonte: SDD-04 R4-24 a R4-30a, 6.1; casos TT-39 a TT-50.

---

## 6. Repetição com a mesma chave (idempotência)

```mermaid
sequenceDiagram
  autonumber
  participant Front
  participant BFF
  participant Core
  participant PG as PG (Postgres)

  Note over Front,PG: Caso A · resposta perdida na rede, o front repete com a MESMA chave
  Front->>BFF: POST transferencias (chave K)
  BFF->>Core: Idempotency-Key K
  Core->>PG: transação completa · INSERT idempotencia (K, resumo, 201, resposta) · COMMIT
  Core--xBFF: resposta perdida
  Front->>BFF: repete POST (chave K, mesmo corpo)
  BFF->>Core: Idempotency-Key K
  Core->>PG: SELECT idempotencia K
  PG-->>Core: existe, mesmo resumo
  Core->>PG: ROLLBACK (nada gravado de novo)
  Core-->>BFF: 201 mesmo corpo · Idempotent-Replayed true
  Note right of Core: resumo = SHA-256 do JSON canônico de rota, ator e corpo,<br/>sem o id da confirmação · [dúvida DV-2]

  Note over Front,PG: Caso B · mesma chave, pedido diferente (outro valor ou outro ator)
  BFF->>Core: Idempotency-Key K, valorCentavos diferente
  Core->>PG: SELECT idempotencia K
  PG-->>Core: existe, resumo diferente
  Core-->>BFF: 409 chave_em_uso (nada gravado)

  Note over Front,PG: Caso C · duas tentativas com K ao mesmo tempo
  par tentativa 1
    Core->>PG: SELECT idempotencia K (não existe) · trava contas · grava · INSERT idempotencia · COMMIT
  and tentativa 2
    Core->>PG: SELECT idempotencia K (não existe) · espera a trava das contas
  end
  PG-->>Core: tentativa 2: INSERT idempotencia viola a PK
  Core->>PG: tentativa 2: ROLLBACK · relê idempotencia K
  Core-->>BFF: tentativa 2: 201 mesma resposta · Idempotent-Replayed true

  Note over Front,PG: Caso D · primeira tentativa terminou em erro de negócio (409 ou 422)
  Core->>PG: ROLLBACK da operação · transação curta grava idempotencia (K, 422)
  Core-->>BFF: 422 saldo_insuficiente (confirmação NÃO consumida, R4-11)
  BFF->>Core: repete com K
  Core-->>BFF: 422 saldo_insuficiente igual (guardado) · [dúvida DV-3]
```

**Legenda.** Quem gera a chave é o **front**, uma por clique em Confirmar, e a reenvia em toda nova tentativa do **mesmo** clique; o BFF repassa sem trocar (SDD-00 6.2; hoje é o `id` do pedido, `apps/bff/src/transferencia.ts`). Escopo da chave: (`parceiro_id`, `transferencias.criar`, chave). Repetição com o mesmo pedido devolve o **mesmo status e corpo** (`201 efetivada`, `agendada` ou `aprovacao`) e não consome a confirmação nova (SDD-04 6.2, TT-72). Erros `409` e `422` são guardados e repetidos; `400`, `401`, `403`, `404` e `5xx` não são guardados e a repetição executa de novo (SDD-00 6.2). No Caso C, a PK da tabela `idempotencia` é a rede de segurança; o custo é uma operação desfeita no caso raro (SDD-00 6.2). Hoje o core simulado compara o pedido inteiro com `isDeepStrictEqual` e **não** guarda erro de negócio (`apps/core/src/repositorio.ts`, `transferir`). Fonte: SDD-00 6.1, 6.2, T-19 a T-21; SDD-04 6.2; casos TT-49, TT-72, TT-73.

---

## 7. Agendada: execução pela tarefa de agendados

```mermaid
sequenceDiagram
  autonumber
  participant Tarefa as Tarefa (sistema)
  participant Core
  participant PG as PG (Postgres)

  Tarefa->>PG: pg_try_advisory_lock(agendados) · só uma instância roda (6.1)
  Tarefa->>PG: lê ids agendada com data_efetivacao ≤ hoje (sem trava)
  loop cada transferência agendada
    Tarefa->>Core: executar com chave interna agendado:id:data:tentativa (R4-39)
    Core->>PG: BEGIN · idempotencia da chave interna
    Core->>PG: trava contas (ordem crescente) · transferencia FOR UPDATE
    Core->>PG: confere situacao = agendada (pode ter sido cancelada)
    Note over Core: alçada NÃO é conferida de novo (R4-37)
    alt regras passam (R4-02 a R4-10, limite do período)
      Core->>PG: operacao + lançamentos somando 0 + limite_consumo · efetivada · COMMIT
    else falha de regra e não é a última tentativa do dia
      Core->>PG: evento com tentativa e motivo · continua agendada · COMMIT
    else falha de regra na última tentativa (16h)
      Core->>PG: falhou com motivo_situacao · COMMIT
    end
  end
```

**Legenda.** Agendar não reserva saldo nem limite; o débito e o consumo acontecem aqui (R4-34, D4-13). Tentativas às 6h, 12h e 16h do fuso do parceiro; sem nova tentativa em outro dia (R4-38, D4-08). A chave interna impede lançar duas vezes se a tarefa rodar duas vezes (R4-39, TT-65). Cancelamento e tarefa usam a mesma ordem de travas: quem pega primeiro decide, o outro vê a situação nova (`409 nao_cancelavel` ou a tarefa ignora) (6.1, TT-67). TED agendada que cai em feriado novo é adiada, não falha (R4-38). Fonte: SDD-04 R4-33 a R4-39, 6.1; casos TT-59 a TT-71.

---

## 8. O que cada um implementa

| Quem      | O quê                                                                                                                                                                                                                        |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Backend   | serviço de transferências e executor de `transferencia` na fila, na ordem das seções 1 a 7; mesma transação para pedido, fila, voto final, consumo e idempotência; envio ao liquidante só depois do `COMMIT` (SDD-04 T1, T2) |
| BFF       | reais → centavos; `Idempotency-Key` = chave do front, sem trocar; não repetir sozinho em `503`; traduzir `resultado` e erros (SDD-04 4.5, 7, T4)                                                                             |
| Front web | gerar uma chave por clique em Confirmar e repetir a mesma em falha de rede ou `503`; pedir senha e token antes de transferir e aprovar; tratar `aprovacao`, `agendada` e `recusadas` por item (SDD-04 10.4, T5)              |
| App       | o mesmo do front web, pelo mesmo BFF (T6)                                                                                                                                                                                    |

---

## 9. Dúvidas (pontos em que as fontes divergem)

Nenhuma bloqueia a etapa T1 do SDD-04. Até o Tide responder, os devs seguem a recomendação. Este cartão não edita os SDDs: a correção fica para o dono de cada um.

- **DV-1 [dúvida] Situação da conta de origem antes de enfileirar.** A R4-21 diz que, antes da fila, a transferência passa por "R4-01 a R4-12" (o que inclui R4-09, situação da conta, e R4-10, saldo), mas na mesma frase diz que o saldo **não** é conferido; e a ordem de checagens da seção 7 põe `conta_indisponivel` **depois** da alçada, o que deixaria uma conta bloqueada enfileirar. **Recomendação:** na entrada da fila e do agendamento, conferir a situação da conta de origem (R4-09) e não o saldo (R4-10); na seção 7, mover `422 conta_indisponivel` para antes da alçada. Ajustar o texto da R4-21 para "R4-01 a R4-09, R4-11 e R4-12".
- **DV-2 [dúvida] O que entra no resumo da idempotência.** O SDD-00 6.2 diz que o resumo é `{ rota, ator, corpo }`; o SDD-04 6.2 e o TT-72 dizem que o id da `confirmacao` **não** entra (repetir com confirmação nova devolve a mesma resposta). Pelo SDD-00 literal, a repetição com confirmação nova daria `409 chave_em_uso`. **Recomendação:** vale o SDD-04 (mais específico): o normalizador do resumo, por rota, tira `confirmacao` do corpo; anotar essa exceção no SDD-00 6.2.
- **DV-3 [dúvida] Erro de negócio guardado e o "tentar de novo".** O SDD-00 6.2 guarda `409` e `422` e exige **chave nova** para tentar outra vez; o TT-12 diz que, depois de `422 saldo_insuficiente`, a confirmação "continua válida para nova tentativa"; e o SDD-04 4.5 usa o `id` do pedido como chave. Se a tela reenviar o mesmo pedido (mesmo `id`) depois de o cliente receber dinheiro, recebe o mesmo `422` guardado. No voto final que falha (R4-30), o SDD-04 também não diz em que transação gravar a trilha `aprovacao.recusar_voto` e a idempotência, já que o voto é desfeito. **Recomendação:** (a) o front gera **chave nova** a cada clique em Confirmar depois de um erro de negócio e repete a mesma chave só em falha de rede ou `503`; o SDD-04 10.4 ganha essa linha; (b) trilha e idempotência do voto recusado vão numa transação curta depois do `ROLLBACK`, como o erro guardado do SDD-00 6.2.
- **DV-4 [dúvida] Trava da conta interna `ted_saida` em toda TED.** O SDD-00 6.1 trava contas internas porque "a retaguarda é quem mais as usa e o volume é baixo"; o SDD-04 6.1 trava `ted_saida` em **toda** TED imediata e em toda execução de TED agendada. Isso serializa todas as TEDs de um parceiro numa linha só, e as tarefas das 6h, 12h e 16h concentram as execuções. **Recomendação:** manter na versão 1 (correto e simples) e medir; o teste de carga do T2 inclui 50 TEDs simultâneas de contas diferentes do mesmo parceiro. Se a espera passar de 2 s, adotar o "saldo por lote" já previsto no SDD-00 6.1 para a conta interna.
- **DV-5 [dúvida] Onde fica o protocolo do envio ao liquidante.** O SDD-04 5.1 diz que a fila de saída é "`transferencia_evento` com situação `efetivada` e sem `protocolo`", mas a tabela 3.2 (`transferencia_evento`) não tem a coluna `protocolo`, e ela é só de inclusão. **Recomendação:** uma tabela só de inclusão `core.ted_envio` (`transferencia_id`, `protocolo`, `enviado_em`), em que a ausência de linha significa "pendente de envio"; definir no SDD de integração SPB (D4-01) ou numa revisão do SDD-04 3.2.
- **DV-6 [dúvida] Rota antiga do SDD-00 acima da alçada.** Pelo SDD-04 10.2, a `POST /core/v1/transferencias` antiga, acima da alçada, responde `422 valor_acima_do_limite`, o mesmo código que o R4-02 usa para o teto da plataforma: a tela não distingue "acima do permitido pela plataforma" de "acima da sua alçada". **Recomendação:** na rota antiga, usar `422 fora_da_alcada` (código que já existe no SDD-04 7); a rota sai em T5.
- **DV-7 [dúvida, já aberta no SDD-04] Acima do limite: recusa ou fila.** Hoje o IB simulado manda TED e TEF acima do limite para Aprovações; o SDD-04 recusa (R4-45). Os diagramas seguem a recomendação do SDD-04 (recusar, `422 limite_excedido`), pendente da resposta do Tide em **D4-03**. Da mesma forma, a combinação de faixa e alçada segue a recomendação da **D4-14** (dentro da alçada não passa pela faixa).
