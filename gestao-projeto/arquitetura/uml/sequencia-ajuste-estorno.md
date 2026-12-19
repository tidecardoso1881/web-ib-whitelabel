# UML · Sequência de ajuste de saldo e de estorno (Retaguarda)

**Situação:** desenho do arquiteto para começar o core · **Data:** 19/12/2026 · **Cartão:** P84-ARQ-UML-SEQ-ESTORNO · **Épico:** CORE-TEC

**Fontes:** SDD-00 (fundação: §3.2 `core.operacao`, `core.lancamento`, `core.idempotencia`, `core.trilha`; §3.3 partidas dobradas; §4.2 rotas; §5 R-05 a R-18; §6.1 transação com trava; §6.2 chave de idempotência; §7 erros; §9.2 ações da trilha; T-09, T-13 a T-16; D-09), SDD-B3 (BFF da retaguarda: §2.4 matriz, §4.1 cabeçalhos, §4.5 rotas de contas, RT-05, RT-14, RT-20, TR-48, TR-49, DR-08), SDD-03 (C-08: débito respeita o disponível), SDD-10 (R-05: motivo próprio da escrita), SDD-08 (D-09: ajuste e estorno pelo workflow), SDD-06 (R6-29: boleto não se estorna) e o código de hoje (`apps/core/src/servidor.ts`, `apps/core/src/repositorio.ts`, `apps/retaguarda/src/admin.ts`, `packages/contratos/src/core-contas.ts`).

Este arquivo **não muda** SDD, contrato nem código. Onde as fontes divergem, o ponto aparece marcado **DÚVIDA Dn** no diagrama e está explicado na seção 7, com recomendação.

## Sumário

1. [Participantes](#1-participantes)
2. [Ajuste de saldo (alvo)](#2-ajuste-de-saldo-alvo)
3. [Estorno (alvo)](#3-estorno-alvo)
4. [Chave de idempotência: repetição, conflito e corrida](#4-chave-de-idempotência-repetição-conflito-e-corrida)
5. [Acima do valor de alçada: workflow (dúvida)](#5-acima-do-valor-de-alçada-workflow-dúvida)
6. [Como é hoje (core simulado)](#6-como-é-hoje-core-simulado)
7. [Dúvidas e recomendações](#7-dúvidas-e-recomendações)
8. [O que cada lado implementa](#8-o-que-cada-lado-implementa)

---

## 1. Participantes

| Participante | Projeto                                  | Papel nas sequências                                                                                                           |
| ------------ | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Operador     | pessoa da Sinergia                       | pede o ajuste ou o estorno, escreve o motivo, reautentica quando pedido                                                        |
| Tela RT      | `apps/retaguarda`                        | gera a `Idempotency-Key` por intenção (RT-20) e reenvia a mesma em toda nova tentativa                                         |
| BFF RT       | `apps/bff-retaguarda` (proposta, SDD-B3) | confere sessão, caixa `contas › F`, reautenticação, motivo e chave; põe `X-Ator`; chama o core com `CORE_TOKEN_RETAGUARDA`     |
| Core         | `apps/core`                              | confere de novo a permissão, aplica R-05 a R-18, grava tudo numa transação                                                     |
| Postgres     | esquema `core` no Supabase (SDD-00)      | `conta`, `operacao`, `lancamento`, `idempotencia`, `trilha`; só `INSERT` nas tabelas de fato, `UPDATE` só no saldo e na versão |

Fronteira que nunca se atravessa: a tela da retaguarda **não** fala com o core (SDD-B3 §1; hoje fala, ver seção 6).

---

## 2. Ajuste de saldo (alvo)

**Legenda.** Ajuste a crédito ou a débito numa conta de cliente, feito por um operador com `contas › F`. O motivo é obrigatório e vai para a trilha; a chave de idempotência nasce na tela e atravessa BFF e core sem troca. A contrapartida é a conta interna `interna:{parceiro}:ajustes` (partidas dobradas, soma zero). Tudo o que o core grava (operação, dois lançamentos, saldos, linha de idempotência e linha de trilha `operacao.efetivar`) está numa única transação (R-16). Origem: SDD-00 §4.2, §6.1, R-05 a R-16, T-09; SDD-B3 §2.4, §4.5, RT-05, RT-14, RT-20, TR-48, TR-49; SDD-10 R-05; SDD-03 C-08.

```mermaid
sequenceDiagram
    autonumber
    actor Op as Operador
    participant Tela as Tela RT
    participant BFF as BFF RT
    participant Core as Core
    participant PG as Postgres

    Op->>Tela: Gestão de contas, ação F, Ajustar saldo<br/>conta, crédito ou débito, valor, motivo
    Tela->>Tela: gera chave K (UUID v4) para esta intenção
    Tela->>BFF: POST /api/contas/{conta}/ajustes<br/>Idempotency-Key K, X-Motivo, X-Categoria-Motivo<br/>corpo tipo, valorCentavos, motivo
    Note over Tela,BFF: DÚVIDA D3 - motivo no cabeçalho e no corpo

    BFF->>BFF: sessão viva? senão 401 sessao_invalida
    BFF->>BFF: caixa contas F? senão 403 sem_permissao, sem chamar o core
    BFF->>BFF: autenticado_em há no máximo 10 min? senão 401 reautenticacao_necessaria
    BFF->>BFF: X-Motivo de 10 a 500 caracteres? senão 400 motivo_obrigatorio
    BFF->>BFF: Idempotency-Key presente? senão 400 idempotencia_ausente
    BFF->>BFF: valida corpo com ajusteCoreSchema, senão 400 validacao
    Note over BFF: DÚVIDA D5 - valor acima da alçada vai para o workflow (seção 5)

    BFF->>Core: POST /core/v1/admin/ajustes<br/>Bearer CORE_TOKEN_RETAGUARDA, X-Ator operador:id<br/>X-Sessao-Operador, X-Parceiro, X-Motivo, X-Requisicao<br/>Idempotency-Key K (repassada sem troca)
    Core->>Core: token da retaguarda? senão 401 nao_autenticado e trilha seguranca.recusa
    Core->>Core: reconfere sessão e caixa contas F (RT-14)<br/>recusa campo de identidade no corpo (R-18)

    rect rgb(235, 242, 255)
    Note over Core,PG: uma transação READ COMMITTED, lock_timeout 2s (SDD-00 6.1)
    Core->>PG: SELECT idempotencia (parceiro, admin.ajustes.criar, K)
    alt chave já existe
        Core-->>BFF: resposta guardada (ver seção 4)
    else chave nova
        Core->>PG: SELECT conta cliente e interna ajustes<br/>ORDER BY id FOR UPDATE
        Core->>Core: R-11 mesmo parceiro, R-12 conta ativa, R-19 produto, R-20 limite
        alt débito e valor maior que o disponível (R-09, C-08)
            Core->>PG: ROLLBACK
            Core->>PG: transação curta: INSERT idempotencia 422 e trilha operacao.recusar com motivo
            Core-->>BFF: 422 saldo_insuficiente
        else regras ok
            Core->>PG: INSERT operacao tipo ajuste, modulo retaguarda, ator operador, pedido sem dado sensível
            Core->>PG: INSERT lancamento na conta cliente +V ou -V e UPDATE saldo, versao
            Core->>PG: INSERT lancamento na interna ajustes -V ou +V e UPDATE saldo, versao
            Note over Core,PG: soma dos lançamentos = 0 (R-08)<br/>DÚVIDA D4 - descrição vista pelo cliente
            Core->>PG: INSERT idempotencia status 201, resposta, operacao_id
            Core->>PG: INSERT trilha operacao.efetivar<br/>alvo operacao, motivo, acesso_id se houver, requisicao_id
            Core->>PG: COMMIT
            Core-->>BFF: 201 ajuste efetivado
            Note over Core,BFF: DÚVIDA D1 - formato da resposta
        end
    end
    end

    BFF->>BFF: valida resposta pelo schema, senão 502 indisponivel
    BFF-->>Tela: 201 com o ajuste, ou erro traduzido
    Tela-->>Op: saldo novo e número da operação
```

---

## 3. Estorno (alvo)

**Legenda.** Estorno de uma operação já efetivada (transferência ou ajuste), só pela retaguarda na v1. Não altera a operação original (R-05): cria uma operação nova `tipo = estorno` com `estorno_de` apontando a original e os mesmos lançamentos com o sinal trocado. Só um estorno por operação (`UQ estorno_de`, `409 ja_estornada`); estorno de estorno é recusado (`422 estorno_invalido`); se a conta de cliente ficar sem saldo, `422 saldo_insuficiente` e a retaguarda resolve com ajuste. Motivo, chave K e trilha `operacao.estornar` como no ajuste. Origem: SDD-00 §4.2 (`POST /core/v1/admin/estornos`, `estornoCoreSchema`), R-05, R-10, T-13 a T-16, §9.2; SDD-B3 §4.5 (`POST /api/contas/{conta}/estornos`, `contas › F, M, R, K`); SDD-06 R6-29; SDD-03 C-08.

```mermaid
sequenceDiagram
    autonumber
    actor Op as Operador
    participant Tela as Tela RT
    participant BFF as BFF RT
    participant Core as Core
    participant PG as Postgres

    Op->>Tela: no extrato da conta, escolhe a operação O e pede Estornar, com motivo
    Tela->>Tela: gera chave K (UUID v4) para esta intenção
    Tela->>BFF: POST /api/contas/{conta}/estornos<br/>Idempotency-Key K, X-Motivo, X-Categoria-Motivo<br/>corpo operacao O, motivo
    Note over Tela,BFF: DÚVIDA D2 - rota pela conta, contrato pela operação

    BFF->>BFF: sessão, caixa contas F, reautenticação 10 min, motivo, chave<br/>mesmos cortes e erros do ajuste (seção 2)
    BFF->>BFF: valida corpo com estornoCoreSchema
    BFF->>Core: POST /core/v1/admin/estornos<br/>Bearer CORE_TOKEN_RETAGUARDA, X-Ator, X-Sessao-Operador<br/>X-Parceiro, X-Motivo, X-Requisicao, Idempotency-Key K

    Core->>Core: token, sessão e caixa contas F reconferidos

    rect rgb(235, 242, 255)
    Note over Core,PG: uma transação, mesmo roteiro do SDD-00 6.1
    Core->>PG: SELECT idempotencia (parceiro, admin.estornos.criar, K)
    alt chave já existe
        Core-->>BFF: resposta guardada (ver seção 4)
    else chave nova
        Core->>PG: SELECT operacao O e seus lançamentos, só do parceiro (R-11)
        alt O não existe ou é de outro parceiro
            Core-->>BFF: 404 operacao_inexistente (não guarda na idempotência)
        else O é um estorno, ou tipo sem estorno genérico (pagamento_boleto, pix_*)
            Core->>PG: ROLLBACK e transação curta: idempotencia 422 e trilha operacao.recusar
            Core-->>BFF: 422 estorno_invalido
            Note over Core: DÚVIDA D6 - lista de tipos que não se estornam
        else O já tem estorno (UQ estorno_de)
            Core->>PG: ROLLBACK e transação curta: idempotencia 409 e trilha operacao.recusar
            Core-->>BFF: 409 ja_estornada
        else O pode ser estornada
            Core->>PG: SELECT todas as contas dos lançamentos de O<br/>ORDER BY id FOR UPDATE (inclui internas)
            Core->>Core: para cada conta de cliente que vai a débito:<br/>valor menor ou igual ao disponível (R-09, R-10, C-08) e conta ativa (R-12)
            alt alguma conta sem disponível
                Core->>PG: ROLLBACK e transação curta: idempotencia 422 e trilha operacao.recusar
                Core-->>BFF: 422 saldo_insuficiente
                Note over BFF,Op: a retaguarda resolve com ajuste (R-10)
            else ok
                Core->>PG: INSERT operacao tipo estorno, estorno_de O, motivo no pedido
                Core->>PG: para cada lançamento L de O, na ordem das travas:<br/>INSERT lancamento com -L.valor e UPDATE saldo, versao
                Note over Core,PG: soma = 0, a operação O continua igual (R-05)<br/>a UQ em estorno_de segura a corrida de dois estornos
                Core->>PG: INSERT idempotencia 201 com operacao_id
                Core->>PG: INSERT trilha operacao.estornar<br/>alvo O, depois id do estorno, motivo, acesso_id, requisicao_id
                Core->>PG: COMMIT
                Core-->>BFF: 201 operacaoCoreSchema (tipo estorno, estornoDe O, lançamentos)
            end
        end
    end
    end

    BFF-->>Tela: 201, ou erro traduzido (409 e 422 repassados com a mensagem do core)
    Tela-->>Op: operação O marcada como estornada, saldos novos
```

---

## 4. Chave de idempotência: repetição, conflito e corrida

**Legenda.** O que acontece quando a mesma chave K chega de novo, valendo igual para ajuste (escopo `admin.ajustes.criar`) e estorno (escopo `admin.estornos.criar`, nome proposto aqui, ver D7). A chave é da tela, por intenção: clique duplo, queda de rede e volta da reautenticação reenviam a **mesma** K. O resumo do pedido é o SHA-256 do JSON canônico de rota, ator e corpo; outro operador com a mesma K recebe `409 chave_em_uso`. Erro de negócio (409, 422) é guardado; 400, 401, 403, 404 e 5xx não são. Origem: SDD-00 §6.2, R-14, T-22, D-07; SDD-B3 RT-05, RT-20, TR-11.

```mermaid
sequenceDiagram
    autonumber
    participant Tela as Tela RT
    participant BFF as BFF RT
    participant Core as Core
    participant PG as Postgres

    Note over Tela,PG: Caso A - reautenticação no meio do caminho (RT-05)
    Tela->>BFF: POST ajustes, chave K
    BFF-->>Tela: 401 reautenticacao_necessaria (nada chega ao core)
    Tela->>BFF: POST /api/sessao/reautenticar e volta do provedor
    Tela->>BFF: POST ajustes de novo, MESMA chave K
    BFF->>Core: segue o fluxo da seção 2

    Note over Tela,PG: Caso B - resposta perdida e repetição
    Tela->>BFF: POST ajustes, chave K
    BFF->>Core: Idempotency-Key K
    Core->>PG: efetiva e grava idempotencia (K, resumo R, 201, resposta)
    Core--xBFF: resposta perdida (rede)
    Tela->>BFF: repete com a MESMA chave K
    BFF->>Core: Idempotency-Key K
    Core->>PG: SELECT idempotencia K, resumo igual a R
    Core-->>BFF: mesmo status e mesmo corpo, Idempotent-Replayed true
    Note over Core,PG: nada gravado de novo, nem trilha

    Note over Tela,PG: Caso C - mesma chave, pedido diferente ou outro operador
    Tela->>BFF: chave K com outro valor, ou K usada por outro operador
    BFF->>Core: Idempotency-Key K
    Core->>PG: SELECT idempotencia K, resumo diferente
    Core-->>BFF: 409 chave_em_uso

    Note over Tela,PG: Caso D - duas tentativas ao mesmo tempo
    par tentativa 1
        BFF->>Core: K
        Core->>PG: trava contas, grava, INSERT idempotencia K, COMMIT
    and tentativa 2
        BFF->>Core: K
        Core->>PG: espera a trava das contas
        Core->>PG: INSERT idempotencia K falha por PK
        Core->>PG: ROLLBACK, relê a linha de K
        Core-->>BFF: resposta guardada da tentativa 1
    end

    Note over Tela,PG: Caso E - primeira tentativa terminou em 422
    Core-->>BFF: 422 saldo_insuficiente, guardado em idempotencia
    Tela->>BFF: repete com K
    Core-->>BFF: o mesmo 422, sem nova tentativa
    Note over Tela: para tentar de novo, a tela gera uma chave nova
```

---

## 5. Acima do valor de alçada: workflow (dúvida)

**Legenda.** Desenho **condicional**: as fontes não fecham se ajuste e estorno acima de um valor passam pelo workflow de aprovação, nem o nome do tipo da solicitação. O diagrama mostra a recomendação (seção 7, D5): abaixo do valor, segue direto como nas seções 2 e 3; acima, o BFF abre uma solicitação e o **core** efetiva ao aprovar, com a mesma transação, motivo e trilha. O BFF nunca guarda mudança pendente. Origem: SDD-00 D-09; SDD-B3 §2.4 (coluna Workflow), DR-08, decisão "segue o SDD-08" (§1); SDD-08 D-09 e fora do escopo ("ajuste e estorno pelo workflow: fora da v1").

```mermaid
sequenceDiagram
    autonumber
    actor Op as Operador
    participant BFF as BFF RT
    participant Core as Core
    participant WF as Workflow no core (SDD-08)
    actor Ap as Aprovador

    Note over Op,Ap: DÚVIDA D5 - só vale se o Tide aprovar o workflow para ajuste e estorno
    Op->>BFF: ajuste ou estorno de valor V, chave K, motivo
    alt V até o valor de alçada (proposta R$ 10.000,00, configurável)
        BFF->>Core: segue direto, seções 2 e 3
    else V acima do valor
        BFF->>Core: abre solicitação (tipo conta.ajuste ou financeiro.*), chave K, motivo
        Core->>WF: registra solicitação pendente, trilha de abertura
        Core-->>BFF: 202 solicitação aberta
        BFF-->>Op: aguardando aprovação
        Ap->>BFF: aprova a caixinha (reautenticado)
        BFF->>Core: decisão aprovada, chave própria da decisão
        Core->>Core: efetiva o ajuste ou estorno com a transação da seção 2 ou 3<br/>chave derivada da solicitação, motivo do pedido, trilha com os dois atores
        Note over Core: se faltar saldo na hora da aprovação, a solicitação fica recusada com 422 guardado
    end
```

---

## 6. Como é hoje (core simulado)

**Legenda.** O ajuste que existe hoje, para comparar com o alvo. A tela chama o core direto, sem token, sem `X-Ator`, sem chave de idempotência e sem trilha; o core grava num arquivo local, um lançamento só, sem contrapartida, e devolve `200`. O motivo vira a descrição do lançamento, vista no extrato do cliente. Estorno não existe. Origem: `apps/retaguarda/src/admin.ts` (`aplicar`), `apps/core/src/servidor.ts` (rota `/core/admin/ajustes`), `apps/core/src/repositorio.ts` (`ajustar`), `packages/contratos/src/core-contas.ts` (`ajusteCoreSchema`); lacunas listadas no SDD-00 §4.2 e no SDD-B3 §10.

```mermaid
sequenceDiagram
    autonumber
    actor Op as Operador
    participant Tela as Tela RT (admin.ts)
    participant Core as Core simulado
    participant Arq as Arquivo local

    Op->>Tela: aba Contas, ajuste com motivo
    Tela->>Core: POST /core/admin/ajustes<br/>conta, tipo, valorCentavos, motivo<br/>sem token, sem ator, sem chave
    Core->>Core: valida com ajusteCoreSchema
    Core->>Arq: serializar(): registra UM lançamento<br/>descricao = motivo, sem contrapartida
    Core-->>Tela: 200 lancamentoCoreSchema
    Note over Tela,Core: lacunas frente ao alvo: chave (repetir duplica o ajuste),<br/>trilha, ator, token, 201, partidas dobradas, estorno
```

---

## 7. Dúvidas e recomendações

Cada dúvida está marcada no diagrama em que aparece. Nenhuma foi resolvida aqui; os SDDs não foram editados.

| Id     | Onde diverge                                                                                                                                                                                                                                                                                                                                            | Recomendação                                                                                                                                                                                                                                                                                                                                                         |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **D1** | **Resposta do ajuste.** SDD-00 §4.2 diz `201 lancamentoCoreSchema`; mas, com partidas dobradas (§3.3), o ajuste é uma operação com dois lançamentos, e o estorno devolve `operacaoCoreSchema`. O `lancamentoCoreSchema` de hoje não traz o id da operação, que é o que o estorno precisa receber depois.                                                | Na rota nova `/core/v1/admin/ajustes`, responder `201 operacaoCoreSchema` (igual ao estorno). A rota antiga `/core/admin/ajustes` mantém `lancamentoCoreSchema` até a tela migrar para o BFF (SDD-B3 M3). Cartão de contrato do arquiteto.                                                                                                                           |
| **D2** | **Estorno pela conta ou pela operação.** SDD-B3 §4.5 expõe `POST /api/contas/{conta}/estornos`; o `estornoCoreSchema` (SDD-00 §4.3) recebe só `operacao` e `motivo`. Uma transferência mexe em duas contas de cliente, então a conta da rota não identifica o estorno.                                                                                  | Manter a rota do BFF (é onde a tela está), mas o BFF manda ao core só `{ operacao, motivo }`. O core confere que a operação tem lançamento na conta da rota (senão `404 operacao_inexistente`, sem revelar) e usa a conta só como alvo secundário da trilha. Sem campo novo no contrato do core.                                                                     |
| **D3** | **Motivo em dois lugares.** `ajusteCoreSchema` e `estornoCoreSchema` têm `motivo` no corpo (`textoSchema`, sem limite de 10 a 500); SDD-10 R-05 exige `X-Motivo` próprio da escrita, sempre, mesmo com `X-Acesso`; SDD-B3 §2.4 aceita "acesso aberto **ou** motivo avulso". `core.trilha.motivo` é uma coluna só.                                       | A tela pede o motivo uma vez. O BFF manda o mesmo texto no `X-Motivo` (com categoria) e no corpo; o core recusa com `400 motivo_obrigatorio` se forem diferentes ou se faltar `X-Motivo` (segue SDD-10 R-05, mais restrito). A trilha grava esse motivo e o `acesso_id` quando houver. No contrato novo, o `motivo` do corpo passa a usar `motivoSchema` (10 a 500). |
| **D4** | **Motivo exposto ao cliente.** Hoje `descricao` do lançamento = motivo (`repositorio.ts`), e o extrato do IB mostra a descrição. O motivo é texto interno da Sinergia e pode conter dado de outra pessoa ou do processo. Nenhum SDD trata disso.                                                                                                        | Descrição do lançamento fixa e neutra ("Ajuste a crédito", "Ajuste a débito", "Estorno de {tipo}"); o motivo fica só na trilha e no `operacao.pedido`. Vale também para o estorno.                                                                                                                                                                                   |
| **D5** | **Workflow acima de um valor.** SDD-00 D-09 e SDD-B3 DR-08 recomendam workflow acima de R$ 10.000,00 (tipo `conta.ajuste`, aprovador `diretor_operacional`); SDD-08 coloca "ajuste e estorno pelo workflow" fora da v1 e, no D-09, sugere tipos `financeiro.*` num cartão próprio. A coluna Workflow do SDD-B3 §2.4 já marca "acima do valor de DR-08". | v1 sem workflow para ajuste e estorno, com o BFF recusando acima do valor (`422 valor_acima_do_limite`) até o cartão do workflow financeiro existir; nome do tipo `financeiro.ajuste` e `financeiro.estorno` (segue o SDD-08, dono do workflow). A seção 5 fica como desenho do passo seguinte. Decisão do Tide.                                                     |
| **D6** | **O que não se estorna.** SDD-00 R-10 fala só de estorno de estorno; SDD-06 R6-29 recusa o estorno genérico de `pagamento_boleto`; SDD-05 tem devolução própria para Pix e usa estorno só na rejeição pelo SPI (ator sistema). Não há lista única.                                                                                                      | O core mantém uma lista de tipos que aceitam o estorno genérico da retaguarda: na v1, `transferencia` e `ajuste`. Todo o resto responde `422 estorno_invalido`. Cada SDD que cria um tipo novo diz se ele entra na lista.                                                                                                                                            |
| **D7** | **Quem gera a chave e o escopo do estorno.** SDD-00 §6.2 (e SDD-08 §10.3) dizem que o BFF da retaguarda gera a chave por envio; SDD-B3 RT-20 diz que a tela gera e o BFF só repassa. O SDD-00 nomeia o escopo `admin.ajustes.criar`, mas não o do estorno.                                                                                              | Seguir o SDD-B3 (a tela gera por intenção): só assim o clique duplo e a volta da reautenticação reaproveitam a chave. Escopo do estorno `admin.estornos.criar`. Os diagramas já usam isso.                                                                                                                                                                           |
| **D8** | **Saldo ou disponível.** SDD-00 R-09 e R-10 conferem o saldo; SDD-03 C-08 diz que todo débito em conta de cliente, inclusive ajuste a débito e estorno que debita, respeita o **disponível** (saldo menos bloqueios).                                                                                                                                   | Seguir o SDD-03 (mais recente e mais restrito): os diagramas já conferem o disponível. Para tirar um valor bloqueado, a retaguarda primeiro libera o bloqueio (ação F do SDD-03).                                                                                                                                                                                    |

---

## 8. O que cada lado implementa

**Backend (core):**

- `POST /core/v1/admin/ajustes` com `Idempotency-Key` obrigatória, contrapartida em `interna:{parceiro}:ajustes`, resposta conforme D1, descrição neutra (D4).
- `POST /core/v1/admin/estornos` com `estornoCoreSchema`, R-05 e R-10, UQ parcial em `operacao.estorno_de`, lista de tipos estornáveis (D6).
- Uma transação por escrita (SDD-00 §6.1): idempotência, travas em ordem de id, operação, lançamentos, saldos, idempotência, trilha `operacao.efetivar`, `operacao.estornar` ou `operacao.recusar`, com motivo.
- Testes: SDD-00 T-09, T-13 a T-16, T-22, T-36; casos A a E da seção 4.

**Backend (BFF da retaguarda):**

- `POST /api/contas/{conta}/ajustes` e `POST /api/contas/{conta}/estornos`, com os cortes na ordem da seção 2: sessão, `contas › F`, reautenticação de 10 min, motivo, chave, schema.
- Repassa `Idempotency-Key` sem troca; põe `X-Ator`, `X-Sessao-Operador`, `X-Parceiro`, `X-Motivo`, `X-Requisicao`.
- Testes: SDD-B3 TR-11, TR-48, TR-49.

**Front (retaguarda):**

- Gera a chave por intenção e reenvia a mesma após `401 reautenticacao_necessaria` e após falha de rede; chave nova só depois de um 409 ou 422.
- Pede o motivo antes de enviar; mostra o número da operação no sucesso; no extrato, marca a operação estornada.
- Deixa de chamar `/core/admin/ajustes` direto (SDD-B3 M3, TR-65).

**Contratos (arquiteto, cartão próprio):** `operacaoCoreSchema`, `estornoCoreSchema` e resposta do ajuste (D1), `motivoSchema` no corpo (D3).
