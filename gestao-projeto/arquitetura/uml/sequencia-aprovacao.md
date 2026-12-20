# UML · Sequência de aprovação

**Situação:** proposta do arquiteto, para os devs de backend e de front · **Data:** 19/12/2026 · **Cartão:** P83-ARQ-UML-SEQ-APROVACAO · **Fontes:** [SDD-04](../sdd/SDD-04-transferencias-aprovacoes.md) (fila de Aprovações do IB), [SDD-08](../sdd/SDD-08-workflow-aprovacao.md) (workflow da Sinergia), [SDD-02](../sdd/SDD-02-permissoes.md) (`podeAprovar()`), [SDD-10](../sdd/SDD-10-logs-compliance.md) (catálogo da trilha), [SDD-00](../sdd/SDD-00-fundacao.md) (trava, idempotência, erro).

Este arquivo mostra, em diagramas de sequência, **como um item é aprovado, reprovado ou expira até ser executado**. São dois motores diferentes e **não se misturam** (SDD-08, "Não entra"; SDD-04, "Fontes"):

| Motor                        | Quem usa                                          | Item                            | Mais de um aprovador                         | Reprovar                         | Expira               | Executa                                      |
| ---------------------------- | ------------------------------------------------- | ------------------------------- | -------------------------------------------- | -------------------------------- | -------------------- | -------------------------------------------- |
| **Fila de Aprovações do IB** | cliente do banco (Master, Operador), IB web e app | `core.aprovacao` (SDD-04 3.9)   | N votos pela faixa de valor da conta (Q14.4) | um voto basta, **final** (R4-28) | sim (R4-31, R4-32)   | executor do alvo, no voto final (R4-30)      |
| **Workflow da Sinergia**     | operador da Sinergia, retaguarda e CMS            | `core.solicitacao` (SDD-08 3.5) | uma caixinha por papel, em paralelo (R-07)   | **reabre a mesma** (R-11, R-12)  | **não** na v1 (D-10) | aplicador do tipo, na última caixinha (R-14) |

A parte 1 é a fila do IB (o "item da fila" do cartão). A parte 2 é o workflow da Sinergia. A parte 3 junta os pontos em que as fontes divergem, cada um com recomendação. Nos diagramas, **⚠ DV-nn** marca uma divergência explicada na parte 3.

**Participantes usados em todos os diagramas**

| Nome no diagrama | O que é                                                                                          |
| ---------------- | ------------------------------------------------------------------------------------------------ |
| Front IB         | IB web ou app (um BFF só, `X-Canal`, SDD-00 2.1)                                                 |
| BFF IB           | BFF dos clientes (SDD-B1); troca reais por centavos, põe `X-Sessao` e `Idempotency-Key`          |
| Retaguarda / CMS | BFF da retaguarda (SDD-B3) ou servidor do CMS (SDD-B4); põe `X-Ator: operador:<id>`              |
| Core             | serviço do core (Node com TypeScript); dono das regras                                           |
| Banco            | Postgres no Supabase (SDD-00); no core simulado de hoje, o repositório em arquivo de `apps/core` |
| Tarefa           | tarefa interna do core, ator `sistema` (expiração, agendados)                                    |
| Liquidante       | porta para o SPB (SDD-04 5.1); simulado na v1                                                    |

---

## Parte 1 · Fila de Aprovações do IB (SDD-04)

### 1.1 Entrada na fila

```mermaid
sequenceDiagram
  autonumber
  actor O1 as Operador O1 (inicia)
  participant F as Front IB
  participant B as BFF IB
  participant C as Core
  participant DB as Banco

  O1->>F: Confirmar TEF de R$ 15.000,00 com senha e token
  F->>B: POST /api/contas/{c}/transferencias
  B->>C: POST /core/v1/contas/{c}/transferencias (centavos, Idempotency-Key, X-Sessao)
  C->>C: R4-01 a R4-12, limite por operação (R4-41), janela da TED se imediata (R4-08)
  C->>C: alçada de O1 na fotografia da sessão menor que o valor (R4-20)
  C->>DB: BEGIN, trava a conta de origem (SDD-04 6.1)
  C->>DB: INSERT transferencia (aguardando_aprovacao), nada lançado nem consumido (R4-22)
  C->>DB: lê a faixa vigente da conta e fotografa aprovacoes_necessarias (R4-26)
  C->>DB: INSERT aprovacao (pendente, expira_em pela R4-31)
  C->>DB: trilha transferencia.criar e aprovacao.enfileirar (8.1), idempotência, COMMIT
  C-->>B: 201 resultado = aprovacao
  B-->>F: tipo = aprovacao
  F-->>O1: "Enviado para aprovação"
```

**Legenda.** Quem inicia acima da própria alçada não executa: a transferência e o item da fila nascem juntos, na mesma transação (R4-25), e não existe rota pública de enfileirar (SDD-04 4.2). A quantidade de aprovações é a da faixa **no momento da entrada** e não muda se a retaguarda trocar as faixas depois (R4-26, TT-54). Saldo e limite do período **não** são reservados (R4-21, D4-13). `expira_em` = criação + `aprovacoes.prazoDias` (30), ou o fim da janela da TED do dia para TED imediata, ou o fim do dia para agendada (R4-31). Origem: SDD-04 R4-20 a R4-26, TT-02, TT-38; história H14.15.

### 1.2 Aprovar com mais de um aprovador, até a execução

```mermaid
sequenceDiagram
  autonumber
  actor O3 as Operador O3
  actor M1 as Master M1
  participant F as Front IB
  participant B as BFF IB
  participant C as Core
  participant DB as Banco
  participant L as Liquidante

  Note over C,DB: item pendente de R$ 15.000,00 iniciado por O1, faixa pede 2 aprovações

  O3->>F: Aprovar (senha e token, D4-12)
  F->>B: POST /api/contas/{c}/aprovacoes/aprovar
  B->>C: POST .../aprovacoes/aprovar { ids, confirmacao }
  C->>C: rota exige aprovarAlguma (SDD-02 R-11)
  C->>DB: lê o item sem trava para achar as contas do alvo
  C->>DB: BEGIN, trava contas do alvo, depois aprovacao FOR UPDATE (6.1)
  C->>C: situacao = pendente? podeAprovar(fotografia de O3, item) (R4-24)
  C->>DB: INSERT aprovacao_voto (aprovar, alcada_centavos de O3)
  C->>C: votos 1 de 2, ainda não é o último
  C->>DB: trilha aprovacao.votar, COMMIT
  C-->>B: 200 decididas = [item 1 de 2]
  B-->>F: pendência com aprovacoesFeitas = 1
  F-->>O3: "Aprovado por você, falta 1"

  M1->>F: Aprovar (senha e token)
  F->>B: POST .../aprovacoes/aprovar
  B->>C: POST .../aprovacoes/aprovar { ids, confirmacao }
  C->>DB: BEGIN, trava contas do alvo, depois aprovacao FOR UPDATE
  C->>C: podeAprovar(M1) ok, voto 2 de 2 = último (R4-30)
  C->>DB: INSERT aprovacao_voto (aprovar)
  C->>C: executor do alvo transferencia, regras do momento: saldo, situação das contas, limite do período, janela da TED

  alt execução passa e data ≤ hoje
    C->>DB: operação tef ou ted, lançamentos, limite_consumo, transferencia efetivada
    C->>DB: aprovacao = aprovada, decidida_por = M1, trilha aprovacao.situacao e operacao.efetivar, COMMIT
    C-->>B: 200 decididas = [item aprovada]
    opt canal TED
      C->>L: enviarTed depois do COMMIT (5.1)
    end
  else execução passa e data > hoje
    C->>DB: transferencia = agendada, aprovacao = aprovada, COMMIT
    C-->>B: 200 decididas = [item aprovada]
    Note over C,DB: segue no diagrama 1.5
  else execução falha por regra (saldo_insuficiente, limite_excedido, fora_do_horario...)
    C->>DB: ROLLBACK, o voto de M1 é desfeito, item continua pendente com 1 de 2
    C->>DB: trilha aprovacao.recusar_voto (transação própria)
    C-->>B: 200 recusadas = [{ id, erro: saldo_insuficiente }]
    Note over C,DB: ⚠ DV-04: no SDD-08 a decisão fica gravada e a solicitação vai a desatualizada
  end

  B-->>F: decididas e recusadas
  F-->>M1: resultado por item
```

**Legenda.** Cada pessoa vota uma vez por item (PK do voto, R4-27); quem iniciou nunca vota, nem o Master (R4-24, SDD-02 R-14, `acao_sobre_si`). O voto final executa o alvo **na mesma transação**, com as regras do momento da aprovação, não do momento do pedido (R4-30). Em lote, cada `id` é decidido sozinho, em ordem crescente, cada um na sua transação, e a confirmação é consumida se ao menos um voto foi gravado (R4-30a). A TED só vai ao liquidante depois do `COMMIT` (5.1). Origem: SDD-04 R4-24 a R4-30a, 6.1, TT-39, TT-40, TT-47, TT-48; histórias H14.15 e H14.16; Q14.4.

### 1.3 Reprovar

```mermaid
sequenceDiagram
  autonumber
  actor O2 as Operador O2
  participant F as Front IB
  participant B as BFF IB
  participant C as Core
  participant DB as Banco

  Note over C,DB: item pendente, pode já ter votos de aprovação

  O2->>F: Reprovar com motivo "Fornecedor errado" (senha e token)
  F->>B: POST /api/contas/{c}/aprovacoes/reprovar
  B->>C: POST .../aprovacoes/reprovar { ids, confirmacao, motivo }
  alt motivo vazio ou acima de 140
    C-->>B: 400 entrada_invalida, nada muda (TT-50)
  else motivo válido
    C->>DB: BEGIN, trava contas do alvo, depois aprovacao FOR UPDATE
    C->>C: pendente? podeAprovar(O2, item)? (R4-24)
    C->>DB: INSERT aprovacao_voto (reprovar, motivo)
    C->>DB: aprovacao = reprovada, decidida_por = O2, motivo
    C->>C: executor.aoEncerrar(alvo, reprovada) (6.3)
    C->>DB: transferencia = reprovada, motivo_situacao = motivo, nada lançado
    C->>DB: trilha aprovacao.votar, aprovacao.situacao, transferencia.situacao, COMMIT
    C-->>B: 200 decididas = [item reprovada]
  end
  B-->>F: resultado por item
  F-->>O2: "Reprovado"
  Note over C,DB: votos de aprovação anteriores ficam no histórico. Reprovada é final: não reabre (⚠ DV-05)
```

**Legenda.** Um voto de reprovação basta, seja qual for a faixa (R4-28). O item e o alvo vão juntos para `reprovada` e não voltam: corrigir é fazer outro pedido. Quem tenta votar depois recebe `aprovacao_ja_decidida` dentro de `recusadas`. Origem: SDD-04 R4-28, TT-50; RN-35, RN-38.

### 1.4 Expirar

```mermaid
sequenceDiagram
  autonumber
  participant T as Tarefa de expiração (a cada 5 min)
  participant C as Core
  participant DB as Banco
  actor O2 as Operador O2
  participant B as BFF IB

  T->>DB: pg_try_advisory_lock da tarefa (só uma instância, 6.1)
  T->>DB: lê ids com situacao = pendente e expira_em ≤ now(), sem trava
  loop para cada item, numa transação própria
    T->>C: expirar(id), chave interna expirar:{id} (6.2)
    C->>DB: BEGIN, trava contas do alvo, depois aprovacao FOR UPDATE
    alt ainda pendente e expira_em ≤ now()
      C->>DB: aprovacao = expirada, decidida_por = sistema
      C->>C: executor.aoEncerrar(alvo, expirada)
      C->>DB: transferencia = expirada, trilha aprovacao.situacao e transferencia.situacao, COMMIT
    else já decidido (último voto ganhou a trava antes)
      C->>DB: COMMIT sem mudança
    end
  end

  Note over O2,DB: corrida: voto chega depois de expira_em e antes da tarefa rodar
  O2->>B: Aprovar às 17h01 uma TED imediata que expirou às 17h00
  B->>C: POST .../aprovacoes/aprovar
  C->>DB: BEGIN, trava contas, aprovacao FOR UPDATE
  alt tarefa já expirou o item
    C-->>B: 200 recusadas = [{ erro: aprovacao_ja_decidida }] (TT-57)
  else tarefa ainda não rodou (⚠ DV-03)
    C->>C: recomendação: o voto confere expira_em ≤ now() sob a trava
    C->>DB: expira o item e o alvo nesta transação, ator sistema, sem gravar o voto
    C-->>B: 200 recusadas = [{ erro: aprovacao_ja_decidida }]
  end
```

**Legenda.** Um item pendente expira em três casos (R4-31): TED imediata no fim da janela da TED do dia; agendada no fim do dia da data escolhida; os demais em `aprovacoes.prazoDias` (30) a partir da criação. Item expirado **nunca** é executado atrasado (R4-32). A tarefa usa a mesma ordem de travas do voto, por isso a corrida com o último voto termina com um vencedor só. Origem: SDD-04 R4-31, R4-32, 6.1, 6.2, TT-57, TT-58, TT-69; D4-11.

### 1.5 Agendada aprovada até a execução

```mermaid
sequenceDiagram
  autonumber
  participant T as Tarefa de agendados (6h, 12h, 16h)
  participant C as Core
  participant DB as Banco
  participant L as Liquidante

  Note over C,DB: transferência saiu do voto final como agendada (diagrama 1.2), aprovacao = aprovada

  T->>DB: pg_try_advisory_lock da tarefa
  T->>DB: lê agendadas com data_efetivacao ≤ hoje, sem trava
  loop para cada transferência
    T->>C: executar, chave agendado:{id}:{data}:{tentativa} (R4-39)
    C->>DB: BEGIN, trava contas, depois transferencia FOR UPDATE, situacao = agendada?
    C->>C: mesmo caminho da imediata (R4-02 a R4-10, limite do período), alçada NÃO reconferida (R4-37)
    alt passa
      C->>DB: operação, lançamentos, limite_consumo, transferencia = efetivada, COMMIT
      opt TED
        C->>L: enviarTed depois do COMMIT
      end
    else falha por regra e não é a última tentativa do dia
      C->>DB: evento com tentativa e motivo, continua agendada, COMMIT
    else falha na última tentativa
      C->>DB: transferencia = falhou, motivo_situacao, COMMIT
    end
  end
```

**Legenda.** A aprovação de uma agendada não move dinheiro: só troca `aguardando_aprovacao` por `agendada` (R4-30). A execução é da tarefa, com ator `sistema`, e não passa pela fila de novo. Um agendamento aprovado ainda pode ser cancelado por qualquer vínculo com `tr:I` antes da execução (R4-35, D4-10). Origem: SDD-04 R4-30, R4-35, R4-37 a R4-39, TT-62 a TT-64, TT-68.

### 1.6 Dois aprovadores no último voto ao mesmo tempo

```mermaid
sequenceDiagram
  autonumber
  actor O3 as Operador O3
  actor M1 as Master M1
  participant C as Core
  participant DB as Banco

  Note over C,DB: item pede 2 aprovações e ainda não tem voto. O3 e M1 clicam juntos

  par O3 vota
    O3->>C: aprovar
    C->>DB: trava contas e aprovacao, ganha a trava primeiro
    C->>DB: voto 1 de 2, COMMIT
    C-->>O3: decididas (1 de 2)
  and M1 vota
    M1->>C: aprovar
    C->>DB: espera a trava (lock_timeout 2s)
    C->>DB: lê o voto de O3 já confirmado, voto 2 de 2 = último
    C->>C: executa o alvo (diagrama 1.2)
    C->>DB: COMMIT
    C-->>M1: decididas (aprovada)
  end
  Note over C,DB: se o item pedisse 1 aprovação, o segundo leria aprovada e receberia aprovacao_ja_decidida. Exatamente uma execução (TT-46)
```

**Legenda.** A trava da conta e do item serializa os votos; a PK (`aprovacao_id`, `vinculo_id`) é a rede de segurança. Trava não obtida em 2 s vira `503 tente_novamente` depois de 3 repetições (SDD-00 6.1). Origem: SDD-04 6.1, TT-46.

### 1.7 Estados do item da fila

```mermaid
stateDiagram-v2
  [*] --> pendente: enfileirar (R4-25)
  pendente --> pendente: voto aprovar não final, ou voto final desfeito por regra (R4-30)
  pendente --> aprovada: voto final e execução ok
  pendente --> reprovada: um voto reprovar (R4-28)
  pendente --> cancelada: quem iniciou ou Master (R4-32a)
  pendente --> expirada: expira_em (R4-31)
  aprovada --> [*]
  reprovada --> [*]
  cancelada --> [*]
  expirada --> [*]
```

**Legenda.** Estados de `core.aprovacao.situacao` (SDD-04 3.9). Todos menos `pendente` são finais. O alvo acompanha (I4-05): `aprovada` leva a transferência a `efetivada` ou `agendada`; os outros três levam o alvo à mesma situação. Origem: SDD-04 3.9, 5, I4-04, I4-05.

---

## Parte 2 · Workflow da Sinergia (SDD-08)

### 2.1 Parceiro novo: três caixinhas em paralelo até a aplicação

```mermaid
sequenceDiagram
  autonumber
  actor G as Gerente comercial
  actor CE as CEO ou COO
  actor DC as Diretor comercial
  actor DO as Diretor operacional
  participant R as Retaguarda
  participant C as Core
  participant DB as Banco

  G->>R: Cadastrar parceiro aurora (nota de mudança)
  R->>C: POST /core/v1/admin/solicitacoes { conteudo, versaoBaseAlvo: null, nota }
  C->>C: schema do tipo, G é solicitante (R-05), cada caixinha tem membro ≠ G (R-06)
  C->>DB: solicitacao pendente rodada 1, solicitacao_rodada, 3 solicitacao_caixa copiadas do fluxo (R-10)
  C-->>R: 201, caixinhas DC, DO, CE em falta

  par em qualquer ordem (R-07)
    CE->>R: Aprovar
    R->>C: POST .../solicitacoes/{id}/aprovar { rodada: 1 }
    C->>DB: solicitacao FOR UPDATE, decisão aprovada (CE), continua pendente
  and
    DC->>R: Aprovar
    R->>C: POST .../aprovar { rodada: 1 }
    C->>DB: solicitacao FOR UPDATE, decisão aprovada (DC), continua pendente
  end

  DO->>R: Aprovar
  R->>C: POST .../aprovar { rodada: 1 }
  C->>DB: BEGIN, solicitacao FOR UPDATE
  C->>C: DO é membro ativo, não é o solicitante, não decidiu outra caixinha (R-08, R-09)
  C->>DB: decisão aprovada (DO), é a última caixinha
  C->>C: revalida dados, trava o alvo, confere id, CNPJ e domínio livres (R-14)
  alt conferência ok
    C->>C: aplicador parceiro.cadastrar
    C->>DB: parceiro, domínio, configuração versão 1, trilha com solicitacao_id, ator DO
    C->>DB: solicitacao = aprovada, encerrada_em, COMMIT
    C-->>R: 200 situacao aprovada
  else conferência falha (ex.: domínio já em uso)
    C->>DB: decisão fica gravada, nada aplicado, solicitacao = desatualizada, COMMIT
    C-->>R: 200 situacao desatualizada, motivoSituacao
  else aplicador lança exceção (defeito)
    C->>DB: ROLLBACK de tudo, inclusive a decisão de DO
    C-->>R: 500 erro_interno, caixinha de DO continua falta (T-26)
  end
  Note over C,DB: não há expiração neste motor (D-10, ⚠ DV-06)
```

**Legenda.** Cada papel é uma caixinha; todas abrem juntas e a solicitação fica `pendente` até a **última** ser aprovada (D2, resposta f). Três pessoas diferentes (R-08, D-06). A mudança só entra em vigor pelo aplicador, na mesma transação da última aprovação (R-14, R-15, RN-24). Para os tipos do dia a dia, o fluxo é o mesmo com uma caixinha só (diretor comercial). Origem: SDD-08 R-05 a R-10, R-14, T-01 a T-04, T-24, T-26; handoff D2 e X9; E15 resposta f.

### 2.2 Reprovar e reabrir a mesma solicitação

```mermaid
sequenceDiagram
  autonumber
  actor DO as Diretor operacional
  actor G as Gerente comercial
  participant R as Retaguarda
  participant C as Core
  participant DB as Banco

  Note over C,DB: rodada 1, CE e DC já aprovaram, DO falta

  DO->>R: Reprovar com comentário
  R->>C: POST .../solicitacoes/{id}/reprovar { rodada: 1, comentario }
  C->>DB: solicitacao FOR UPDATE, decisão reprovada (DO)
  C->>DB: solicitacao = reprovada na hora, caixinhas sem decisão = encerrada (R-11)
  C-->>R: 200 reprovada, aparece em para_resolver de G e do diretor comercial

  G->>R: Reabrir com conteúdo corrigido e nota
  R->>C: POST .../solicitacoes/{id}/reabrir { versaoAtual, conteudo, versaoBaseAlvo, nota }
  C->>DB: solicitacao FOR UPDATE, confere versaoAtual (409 conflito_versao)
  C->>C: G é solicitante ou membro do papel responsável (R-12)
  C->>DB: mesma solicitação, rodada 2, fluxo vigente, 3 caixinhas novas em falta
  C-->>R: 200 pendente rodada 2
  Note over C,DB: aprovações de CE e DC na rodada 1 ficam no histórico e não valem na rodada 2. Voto com rodada 1 recebe 409 rodada_desatualizada (R-13)
```

**Legenda.** Reprovar exige comentário (RN-25) e põe a solicitação em `reprovada` na hora, mesmo com outras caixinhas já aprovadas. Reabrir é a **mesma** solicitação (mesmo `id` e `numero`), rodada seguinte, todas as caixinhas de novo em `falta`. Uma solicitação reprovada sem conserto se encerra por cancelamento (D-12). Origem: SDD-08 R-11 a R-13, T-07, T-09 a T-11; E15 resposta f, RN-25, H15.28.

### 2.3 Estados da solicitação

```mermaid
stateDiagram-v2
  [*] --> pendente: abrir (rodada 1)
  pendente --> pendente: caixinha aprovada, não é a última
  pendente --> aprovada: última caixinha e aplicação ok (R-14)
  pendente --> desatualizada: última caixinha e conferência falhou (R-14)
  pendente --> reprovada: qualquer caixinha reprovada (R-11)
  pendente --> cancelada: solicitante ou responsável (D-12)
  reprovada --> pendente: reabrir, rodada + 1 (R-12)
  desatualizada --> pendente: reabrir, rodada + 1 (R-12)
  reprovada --> cancelada
  desatualizada --> cancelada
  aprovada --> [*]
  cancelada --> [*]
```

**Legenda.** Estados de `core.solicitacao.situacao` (SDD-08 3.5). Só `aprovada` e `cancelada` são finais (R-16). Não existe `expirada` (D-10). Origem: SDD-08 3.5, R-11, R-12, R-14, R-16.

---

## Parte 3 · Divergências entre as fontes

Cada linha é uma dúvida para o Tide. Até a resposta, os devs seguem a recomendação. Nenhuma SDD foi editada neste cartão.

| Id        | Onde diverge                                                                                                                                                                                                                                                                                                                                                          | Recomendação                                                                                                                                                                                                                                                       |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **DV-01** | **Quem vê o item na fila.** SDD-02 R-11: a fila devolve só itens "dentro da alçada dela e que ela não iniciou". SDD-04 R4-32b: devolve também os que ela iniciou, com `podeDecidir = false`, para acompanhar (TT-43).                                                                                                                                                 | Seguir o **SDD-04** (dono do motor e mais detalhado). Ler a R-11 do SDD-02 como "itens que ela **pode decidir**"; o contador (`pendentesPorTipo`) continua contando só esses. Ajustar o texto do SDD-02 na próxima revisão.                                        |
| **DV-02** | **Nomes da trilha.** SDD-10 (catálogo, ações reservadas) lista `aprovacao.aprovar` e `aprovacao.reprovar`, com alvo "operação". SDD-04 8.1 usa `aprovacao.enfileirar`, `aprovacao.votar`, `aprovacao.recusar_voto` e `aprovacao.situacao`, com alvo "aprovação".                                                                                                      | Seguir o **SDD-04** (o SDD-10 só reservou o prefixo para ele). O catálogo do SDD-10 troca os dois nomes pelos quatro do SDD-04 na próxima revisão; a tela de Logs filtra por `aprovacao.*`.                                                                        |
| **DV-03** | **Voto depois de `expira_em` e antes da tarefa.** SDD-04 R4-31 e 6.1 põem a expiração só na tarefa (a cada 5 min) e não dizem se o voto confere `expira_em`. O TT-57 espera `aprovacao_ja_decidida` às 17h01, o que só é garantido se o voto conferir o prazo; sem isso, o voto final tenta executar e cai em `fora_do_horario` (voto desfeito, item ainda pendente). | **O voto confere `expira_em ≤ now()` depois da trava**: se venceu, expira o item e o alvo na mesma transação (ator `sistema`, trilha igual à da tarefa), não grava o voto e devolve `aprovacao_ja_decidida`. A tarefa continua para os itens que ninguém toca.     |
| **DV-04** | **Falha na execução da última aprovação.** SDD-04 R4-30: falha por regra **desfaz o voto**, o item continua `pendente`. SDD-08 R-14: falha da conferência **grava a decisão** e põe a solicitação em `desatualizada`.                                                                                                                                                 | **Manter a diferença**, de propósito: no IB a falha costuma ser passageira (saldo, horário) e o mesmo aprovador tenta de novo; na Sinergia a falha é conflito de dado (domínio em uso) e precisa de reabertura. O front não reaproveita a mesma mensagem nos dois. |
| **DV-05** | **Reprovar.** SDD-04 R4-28: reprovada é **final**. SDD-08 R-11 e R-12: reprovada **reabre a mesma** solicitação. O cartão trata os dois como "item da fila".                                                                                                                                                                                                          | **Manter**: são motores diferentes (SDD-08, "Não entra"; resposta f vale só para a Sinergia). No IB, corrigir é fazer outra transferência. Se o Tide quiser reabrir no IB, é história nova no SDD-04.                                                              |
| **DV-06** | **Expirar.** SDD-04 expira (R4-31, D4-11). SDD-08 não expira na v1 (D-10). O cartão pede expiração para os dois.                                                                                                                                                                                                                                                      | Seguir cada SDD: expiração só na fila do IB. No workflow, a caixa mostra "aberta há N dias" (D-10).                                                                                                                                                                |
| **DV-07** | **Código de hoje.** `apps/ib/src/demo/aprovacoes.ts` (core simulado no navegador): uma aprovação basta, qualquer usuário vê e aprova tudo, quem iniciou aprova, sem expiração e executa atrasado. Já listado em SDD-04, "Divergências".                                                                                                                               | Seguir o **SDD-04**; o código muda nas etapas T1 a T5 (SDD-04 10.3). Até lá, os diagramas da parte 1 descrevem o alvo, não o comportamento de hoje.                                                                                                                |
| **DV-08** | **Onde mora o workflow da Sinergia.** SDD-10 ("Não entra") diz "SDD próprio da retaguarda; o core grava só o aprovado". SDD-08 põe o motor **no core** (D2: "configurável por tipo de mudança, no core").                                                                                                                                                             | Seguir o **SDD-08** (decisão D2 do Tide, mais nova). O SDD-10 passa a apontar para o SDD-08 na próxima revisão.                                                                                                                                                    |
| **DV-09** | **Ordem de leitura no voto.** SDD-04 6.1 manda travar "contas do alvo" antes do item, mas as contas só se sabem lendo o item. Não é contradição, é lacuna.                                                                                                                                                                                                            | Ler o item **sem trava** para achar as contas, travar contas e depois o item, e **reconferir** `situacao` e alvo depois da trava (como no diagrama 1.2). Se o alvo mudou de conta (não deveria), `503 tente_novamente`.                                            |

---

## O que cada um faz com isto

- **Backend (core):** os diagramas 1.1 a 1.6 são o roteiro das etapas T1 e T2 do SDD-04; 2.1 e 2.2, das etapas W1 a W3 do SDD-08. DV-03 e DV-09 entram já na T1.
- **BFF IB:** gera uma `Idempotency-Key` por clique de Aprovar ou Reprovar; repassa `decididas` e `recusadas` por item (SDD-04 4.5, 10.4).
- **Front web e mobile:** mostram "aprovado por X, falta N", tratam `cancelada` e `expirada` e o resultado por item no lote (SDD-04 10.4).
- **Retaguarda e CMS:** caixinhas e caixa de entrada do SDD-08 (W5).
