# UML · Sequência de saldo e extrato

**Situação:** proposta do arquiteto, para os devs de front, BFF e core · **Data:** 19/12/2026 · **Cartão:** P79-ARQ-UML-SEQ-SALDO · **Épico:** CORE-TEC

Este arquivo mostra, em diagramas de sequência, **como a pessoa consulta o saldo e o extrato**: do clique na tela até o banco, com cabeçalhos, token, permissão e erros. Não cria regra nova. Cada passo cita a regra de origem. Quando duas fontes não batem, o passo leva a marca **⚠ DV-NN**, e a seção 5 traz a dúvida e a recomendação.

## Fontes

| Fonte                                                                       | O que vale dela aqui                                                                                                                     |
| --------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| SDD-03 (contas e extrato), 2.1, 4.1, 4.3, C-04 a C-14, C-22, 6, 7           | rotas `/saldo`, `/extrato` e `/lancamentos/{id}` do core, filtros, paginação, saldos, `REPEATABLE READ`                                  |
| SDD-B1 (BFF do IB), 1.4, 2.3, 2.4, 4.1, 4.3, 4.4, B-18, B-21 a B-25, 6.3, 7 | canal, sessão (cookie ou Bearer), ordem das conferências, cabeçalhos ao core, catálogo e tradução de erros                               |
| SDD-00 (fundação), 4.1, 6.1, 6.5, 7, 9                                      | prefixo `/core/v1`, token de serviço, `X-Parceiro`, formato de erro, log técnico, leitura sem trava                                      |
| SDD-02 (permissões)                                                         | `pode(fotografia, area, caixa)`, conferido no BFF                                                                                        |
| E14: RN-05, RN-31, RN-33, RN-41, Q14.14                                     | extrato só tem a caixa Visualizar; com Visualizar a pessoa vê saldo e extrato; saldo no topo ainda aberto                                |
| Código de hoje                                                              | `apps/ib/src/servicos/api/bff.ts`, `apps/bff/src/servidor.ts`, `extrato.ts`, `sessoes.ts`, `clienteCore.ts`, `apps/core/src/servidor.ts` |

## Como ler

**Participantes** (iguais em todos os diagramas):

| Nome no diagrama | O que é                                                                                              |
| ---------------- | ---------------------------------------------------------------------------------------------------- |
| Pessoa           | quem usa o IB web ou o app, já logada e com conta escolhida (SDD-B1 4.2.2 e 4.2.3)                   |
| Tela             | IB web (`apps/ib`, Início e Extrato) ou app (`apps/app`, `extrato/Saldos.tsx` e `extrato/Lista.tsx`) |
| BFF              | `apps/bff`, o único BFF do IB web e do app (SDD-B1 1.4)                                              |
| Core             | `apps/core`; alvo: Node com TypeScript, `/core/v1` (SDD-00)                                          |
| Banco            | alvo: PostgreSQL no Supabase, esquema `core`, papel `core_app` (SDD-00 3). Hoje: arquivo JSON local  |

**Convenções:**

- Seta cheia (`->>`) é pedido; seta tracejada (`-->>`) é resposta.
- Blocos `alt` mostram os caminhos de erro; o primeiro erro responde e nada depois acontece (SDD-B1 2.4).
- Erro do BFF: `HTTP erro-com-hífen` (SDD-B1 7.2). Erro do core: `HTTP erro_com_sublinhado` (SDD-00 7.2, SDD-03 7).
- Dinheiro: o core fala **centavos inteiros**; a tela fala **reais**; só o BFF converte (SDD-B1 3.6).
- "Alvo" é o desenho dos SDDs. "Hoje" é o código da branch `develop` em 19/12.

---

## 1. Consultar saldo

### 1.1 Saldo · alvo

**Legenda.** A pessoa abre o Início ou o Extrato e a tela pede o saldo da conta da sessão. O BFF resolve o parceiro e a sessão, confere a permissão `extrato › visualizar` (RN-31, RN-33) e se a conta do caminho é a conta ativa da sessão. Só então chama o core com o token de serviço e o ator. O core confere token, parceiro e vínculo (C-22) e lê a conta **sem trava** (SDD-00 6.1). Saldo, bloqueado e disponível voltam em centavos (`saldoCoreSchema`, SDD-03 4.3); o BFF valida, converte para reais e responde `saldoSchema`. **Origem:** SDD-03 2.1 e 4.1 (`GET /core/v1/contas/{conta}/saldo`); SDD-B1 2.3, 2.4 e 4.3; D-08 do SDD-00; Q14.14.

```mermaid
sequenceDiagram
    autonumber
    actor P as Pessoa
    participant T as Tela (IB web / app)
    participant B as BFF
    participant C as Core /core/v1
    participant D as Banco (Postgres, esquema core)

    P->>T: abre Início ou Extrato
    Note over T: web: cookie __Host-ib_sessao (HttpOnly)<br/>app: Authorization Bearer + X-Canal app + X-Parceiro (build)
    T->>B: GET /api/contas/{conta}/saldo<br/>+ X-Requisicao (opcional)

    Note over B: Conferências do SDD-B1 2.4, nesta ordem
    alt 1. parceiro desconhecido, reservado, suspenso ou sem o canal
        B-->>T: 404 parceiro-indisponivel (corpo igual em todos, RN-07)
    else 3. sem sessão, vencida, encerrada, de outro parceiro ou canal
        B-->>T: 401 sessao-encerrada
        T-->>P: volta ao login do mesmo endereço
    else 5. produto Extrato desligado no parceiro
        B-->>T: 403 sem-permissao
    else 6. pode(fotografia, extrato, visualizar) = não  ⚠ DV-03
        B-->>T: 403 sem-permissao
        B-)C: POST /core/v1/eventos-seguranca (seguranca.recusa, sem esperar)
        T-->>P: tela de acesso negado (H14.11.b)
    else 7. conta é de outra conta da pessoa neste parceiro  ⚠ DV-06
        B-->>T: 409 conta-trocada
        T->>B: GET /api/sessao (recarrega)
    else 7. conta que não é da pessoa ou inventada
        B-->>T: 404 nao-encontrado (igual a conta inventada, RN-05)
    end

    B->>C: GET /core/v1/contas/{conta}/saldo  ⚠ DV-02<br/>Authorization Bearer CORE_TOKEN_BFF<br/>X-Parceiro, X-Canal, X-Ator vinculo:id  ⚠ DV-04<br/>X-Sessao, X-Requisicao, X-Ip-Origem

    alt token de serviço ausente ou inválido (SDD-00 6.5)
        C-->>B: 401 nao_autenticado
        B-->>T: 502 indisponivel + log erro (defeito do BFF)
    else parceiro sem configuração ou suspenso (R-22)
        C-->>B: 404 parceiro_indisponivel
        B-->>T: 404 parceiro-indisponivel + limpa o cache do parceiro
    else em no futuro ou data inválida (C-07)
        C-->>B: 400 entrada_invalida
        B-->>T: 400 validacao
    end

    C->>D: SELECT conta + vínculo (escopo parceiro_id e conta_id, C-32)<br/>WHERE natureza = cliente AND situacao <> encerrada<br/>AND vínculo do X-Ator ativo AND empresa não suspensa
    D-->>C: linha da conta ou nada

    alt conta inexistente, de outro parceiro, encerrada, empresa suspensa ou sem vínculo (C-04, C-05, C-22)
        C-->>B: 404 conta_inexistente (mesmo corpo em todos)
        B-->>T: 404 nao-encontrado
    else banco fora ou tempo do lock (SDD-00 6.1)
        C-->>B: 503 tente_novamente
        B-->>T: 502 indisponivel (leitura não vira 503, SDD-B1 6.3 e 7.3)
    end

    opt consulta com em = data passada (C-07)
        C->>D: SELECT saldo_apos_centavos do último lançamento com data_contabil <= em
        D-->>C: saldo naquela data (0 se não houver)
    end

    Note over C: disponível = saldo - bloqueado, calculado na leitura (C-06)
    C-->>B: 200 saldoCoreSchema<br/>saldoCentavos, bloqueadoCentavos, disponivelCentavos, em, versao<br/>Cache-Control no-store, X-Requisicao

    alt resposta fora do schema, conta diferente da pedida ou mais de 5 s
        B-->>T: 502 indisponivel + log erro (B-23)
    end
    Note over B: centavos para reais só aqui (B-22)<br/>saldo = contábil até a D3-01 (C-09)
    B-->>T: 200 saldoSchema saldo em reais<br/>Cache-Control no-store, X-Requisicao
    T-->>P: mostra o saldo
```

**Erros do fluxo de saldo, resumidos:**

| Onde nasce | Código no core              | O BFF responde                | O que a tela faz                      |
| ---------- | --------------------------- | ----------------------------- | ------------------------------------- |
| BFF        | —                           | `404 parceiro-indisponivel`   | página neutra, sem marca              |
| BFF        | —                           | `401 sessao-encerrada`        | login                                 |
| BFF        | —                           | `403 sem-permissao`           | acesso negado, com volta ao Início    |
| BFF        | —                           | `409 conta-trocada`           | recarrega `/api/sessao` e a tela      |
| BFF        | —                           | `404 nao-encontrado`          | aviso, sem dizer se a conta existe    |
| core       | `400 entrada_invalida`      | `400 validacao`               | aviso                                 |
| core       | `401 nao_autenticado`       | `502 indisponivel` + log erro | aviso genérico                        |
| core       | `404 conta_inexistente`     | `404 nao-encontrado`          | aviso                                 |
| core       | `404 parceiro_indisponivel` | `404 parceiro-indisponivel`   | página neutra                         |
| core       | `500`, `503`, rede, 5 s     | `502 indisponivel`            | aviso genérico; a pessoa pode repetir |

### 1.2 Saldo · hoje (código em `develop`)

**Legenda.** Como funciona agora, para o dev saber o que muda. A tela manda o `userId` da sessão de demonstração em `X-Sessao`; o BFF acha as contas num mapa fixo (`sessoes.ts`) e lê a conta inteira no core sem token nem parceiro; o saldo sai do campo `saldo` de `GET /core/contas/{id}`. Se o BFF responder `501`, a tela usa o simulado. **Origem:** `apps/ib/src/servicos/api/bff.ts`, `apps/bff/src/servidor.ts`, `apps/bff/src/sessoes.ts`, `apps/core/src/servidor.ts`; SDD-03 10.1; SDD-B1 10.1.

```mermaid
sequenceDiagram
    autonumber
    actor P as Pessoa
    participant T as Tela (IB web / app)
    participant B as BFF
    participant C as Core simulado
    participant D as Arquivo JSON local

    P->>T: abre Início ou Extrato
    T->>B: GET /api/contas/{conta}/saldo<br/>X-Sessao = userId da demonstração  ⚠ DV-07
    alt X-Sessao fora do mapa fixo
        B-->>T: 401 nao-autorizado
    else conta fora das contas da sessão
        B-->>T: 403 nao-autorizado  ⚠ DV-06
    end
    B->>C: GET /core/contas/{conta} (sem token, sem X-Parceiro)
    C->>D: lê a conta
    D-->>C: conta com saldo
    alt conta inexistente
        C-->>B: 404 conta_inexistente
        B-->>T: 404 nao-encontrado
    else core fora, resposta fora do schema ou mais de 5 s
        B-->>T: 502 indisponivel
    end
    C-->>B: 200 contaCoreSchema (saldo em centavos)
    B-->>T: 200 saldo em reais
    alt BFF responde 501 ou não existe
        T->>T: usa o serviço simulado
    end
    T-->>P: mostra o saldo
```

---

## 2. Consultar extrato

### 2.1 Extrato · alvo (lista com filtros e paginação)

**Legenda.** A pessoa abre o Extrato ou muda um filtro (período, canais, tipo, entradas ou saídas, valor, busca, página). A tela manda os filtros em reais. O BFF faz as mesmas conferências do saldo (2.4 do SDD-B1), valida `listarLancamentosSchema`, converte `min` e `max` para centavos e, conforme o filtro, chama o extrato do core, a lista de futuros do SDD-04, ou as duas. O core confere vínculo, aplica o período padrão (C-11) e, numa transação **`REPEATABLE READ, READ ONLY`**, conta, soma, calcula os saldos inicial e final e lê a página (SDD-03 6), para os totais e a página saírem da mesma fotografia. O BFF valida a resposta, confere que todo item é da conta, converte para reais e responde `paginaLancamentosSchema`. **Origem:** SDD-03 4.1, 4.3 (`filtrosExtratoCoreSchema`, `paginaExtratoCoreSchema`), C-10 a C-14, C-22, 6, 8.2; SDD-B1 2.3, 2.4, 4.4, B-21 a B-24; RN-31.

```mermaid
sequenceDiagram
    autonumber
    actor P as Pessoa
    participant T as Tela (IB web / app)
    participant B as BFF
    participant C as Core /core/v1
    participant D as Banco (Postgres, esquema core)

    P->>T: abre Extrato ou aplica filtro
    Note over T: web: cookie __Host-ib_sessao<br/>app: Authorization Bearer + X-Canal app + X-Parceiro
    T->>B: GET /api/contas/{conta}/lancamentos?de&ate&canais&tipo&status<br/>&movimento&min&max&q&pagina&tamanho (valores em reais)

    Note over B: Conferências 1 a 7 do SDD-B1 2.4, iguais às do saldo (1.1)
    alt parceiro indisponível
        B-->>T: 404 parceiro-indisponivel
    else sessão ausente ou vencida
        B-->>T: 401 sessao-encerrada
    else produto desligado
        B-->>T: 403 sem-permissao
    else sem extrato visualizar e sem transacional visualizar (B-21)
        B-->>T: 403 sem-permissao + seguranca.recusa no core
    else outra conta da pessoa
        B-->>T: 409 conta-trocada
    else conta que não é da pessoa
        B-->>T: 404 nao-encontrado
    end

    Note over B: 8. valida listarLancamentosSchema<br/>descarta usuario, executadoPor, perfil (B-11)
    alt schema recusou (de depois de ate, min maior que max, canal inválido, tamanho acima de 100)
        B-->>T: 400 validacao
    else min ou max com mais de duas casas (centavos(), SDD-B1 3.6)
        B-->>T: 400 validacao
    end

    opt só transacional visualizar, sem extrato visualizar (B-21)  ⚠ DV-08
        Note over B: força canais = Pix, TED, TEF, Boleto, Convênio<br/>e não devolve saldo inicial nem final
    end

    alt movimento = futuros ou status = futuro ou cancelado (C-10)  ⚠ DV-09
        B->>C: lista de agendamentos (SDD-04). Antes do SDD-04: lista vazia, sem chamar o core
        C-->>B: futuros
    else efetivados (padrão)
        B->>C: GET /core/v1/contas/{conta}/extrato  ⚠ DV-01<br/>?de&ate&canais&tipo&movimento&minCentavos&maxCentavos&q&pagina&tamanho<br/>Authorization Bearer CORE_TOKEN_BFF<br/>X-Parceiro, X-Canal, X-Ator vinculo:id  ⚠ DV-04, X-Sessao, X-Requisicao, X-Ip-Origem

        alt token de serviço inválido
            C-->>B: 401 nao_autenticado
            B-->>T: 502 indisponivel + log erro
        else filtros recusados por filtrosExtratoCoreSchema, período maior que 366 dias (C-11), q com mais de 100 caracteres  ⚠ DV-10
            C-->>B: 400 entrada_invalida, detalhes com o campo (nunca o valor)
            B-->>T: 400 validacao
        end

        C->>D: SELECT conta + vínculo (C-22, C-32)
        D-->>C: linha ou nada
        alt conta inexistente, de outro parceiro, encerrada, empresa suspensa, sem vínculo
            C-->>B: 404 conta_inexistente
            B-->>T: 404 nao-encontrado
        end

        Note over C: período padrão: sem de nem ate, últimos 30 dias<br/>ate no futuro vira hoje (C-11)  ⚠ DV-11
        C->>D: BEGIN ISOLATION LEVEL REPEATABLE READ, READ ONLY (SDD-03 6)
        C->>D: COUNT e somas de entradas e saídas do conjunto filtrado (C-13, C-14)
        C->>D: saldo_apos do último lançamento antes de de e até ate (C-07, C-14)
        C->>D: página ORDER BY versao_conta DESC LIMIT tamanho OFFSET (pagina-1)*tamanho (C-12)
        C->>D: COMMIT
        D-->>C: total, entradas, saídas, saldos, itens
        alt banco fora ou tempo esgotado
            C-->>B: 503 tente_novamente
            B-->>T: 502 indisponivel
        end
        Note over C: log técnico: rota, status, ms, itens, total, nomes dos filtros<br/>busca true, nunca o texto de q (SDD-03 8.2)
        C-->>B: 200 paginaExtratoCoreSchema (centavos)<br/>itens, total, pagina, tamanho, de, ate,<br/>entradasCentavos, saidasCentavos, saldoInicialCentavos, saldoFinalCentavos
    end

    alt resposta fora do schema, item de outra conta ou mais de 5 s (B-23)
        B-->>T: 502 indisponivel + log erro
    end
    Note over B: junta futuros, se pedidos<br/>centavos para reais só aqui (B-22), sem cache (B-24)
    B-->>T: 200 paginaLancamentosSchema (reais)<br/>itens, total, pagina, tamanho, entradas, saidas<br/>(+ saldoInicial e saldoFinal opcionais, SDD-03 4.3)
    T-->>P: lista, totais e paginação
```

### 2.2 Detalhe do lançamento (comprovante) · alvo

**Legenda.** A pessoa toca num item do extrato. O BFF repete as conferências, valida `obterLancamentoSchema` e pede ao core só aquele lançamento (hoje baixa a lista inteira e procura). O core devolve `404 lancamento_inexistente` se o id não é da conta, sem dizer se existe noutra (TC-33). **Origem:** SDD-03 4.1 (`GET /core/v1/contas/{conta}/lancamentos/{id}`), 7, TC-33; SDD-B1 2.3 e 4.4.

```mermaid
sequenceDiagram
    autonumber
    actor P as Pessoa
    participant T as Tela (IB web / app)
    participant B as BFF
    participant C as Core /core/v1
    participant D as Banco (Postgres, esquema core)

    P->>T: toca num lançamento
    T->>B: GET /api/contas/{conta}/lancamentos/{id}<br/>cookie (web) ou Bearer + X-Canal + X-Parceiro (app)
    alt conferências 1 a 7 do SDD-B1 2.4 (iguais ao 1.1)
        B-->>T: 404 parceiro-indisponivel, 401 sessao-encerrada,<br/>403 sem-permissao, 409 conta-trocada ou 404 nao-encontrado
    else id inválido em obterLancamentoSchema
        B-->>T: 400 validacao
    end
    B->>C: GET /core/v1/contas/{conta}/lancamentos/{id}<br/>Authorization Bearer CORE_TOKEN_BFF, X-Parceiro, X-Canal, X-Ator, X-Requisicao
    C->>D: SELECT conta + vínculo (C-22)
    D-->>C: linha ou nada
    alt conta inexistente, encerrada ou sem vínculo
        C-->>B: 404 conta_inexistente
        B-->>T: 404 nao-encontrado
    end
    C->>D: SELECT lançamento WHERE id AND conta_id AND parceiro_id
    D-->>C: lançamento ou nada
    alt lançamento não é da conta
        C-->>B: 404 lancamento_inexistente
        B-->>T: 404 nao-encontrado
    else core fora, 503 ou mais de 5 s
        B-->>T: 502 indisponivel
    end
    C-->>B: 200 lancamentoExtratoCoreSchema (centavos)
    B-->>T: 200 lancamentoSchema (reais)
    T-->>P: comprovante
```

**Erros do fluxo de extrato, além dos do saldo (1.1):**

| Onde nasce | Código no core               | O BFF responde        | Quando                                                        |
| ---------- | ---------------------------- | --------------------- | ------------------------------------------------------------- |
| BFF        | —                            | `400 validacao`       | `listarLancamentosSchema` recusou, ou `min`/`max` com 3 casas |
| core       | `400 entrada_invalida`       | `400 validacao`       | período acima de 366 dias, `q` longo, filtro inválido         |
| core       | `404 lancamento_inexistente` | `404 nao-encontrado`  | detalhe de lançamento que não é da conta                      |
| BFF        | —                            | `502 indisponivel`    | item de outra conta na página, resposta fora do schema        |
| —          | —                            | `200` com `itens: []` | página além da última (não é erro, C-14)                      |

### 2.3 Extrato · hoje (código em `develop`)

**Legenda.** Hoje o core devolve **todos** os lançamentos do período e o BFF filtra, soma e pagina em memória (`apps/bff/src/extrato.ts`). O detalhe também baixa a lista inteira. Sem token, sem parceiro, sem ator. **Origem:** `apps/bff/src/extrato.ts`, `apps/bff/src/servidor.ts`, `apps/bff/src/clienteCore.ts`; SDD-03 10.1 (etapa E3 troca isto pelo 2.1).

```mermaid
sequenceDiagram
    autonumber
    actor P as Pessoa
    participant T as Tela (IB web / app)
    participant B as BFF
    participant C as Core simulado
    participant D as Arquivo JSON local

    P->>T: abre Extrato ou aplica filtro
    T->>B: GET /api/contas/{conta}/lancamentos?filtros<br/>X-Sessao = userId da demonstração
    alt sessão desconhecida
        B-->>T: 401 nao-autorizado
    else conta fora da sessão
        B-->>T: 403 nao-autorizado
    else filtros recusados
        B-->>T: 400 validacao
    end
    B->>C: GET /core/contas/{conta}/lancamentos?de&ate
    C->>D: lê todos os lançamentos da conta no período
    D-->>C: lista
    C-->>B: 200 lancamentoCoreSchema[] (todos, centavos)
    alt item de outra conta, fora do schema, core fora ou mais de 5 s
        B-->>T: 502 indisponivel
    end
    Note over B: filtra em memória (canal, tipo, status, movimento,<br/>min, max, q sem acento), entradas com valor >= 0  ⚠ DV-05<br/>soma em centavos, corta a página
    B-->>T: 200 paginaLancamentosSchema (reais)
    alt BFF responde 501
        T->>T: usa o serviço simulado
    end
    T-->>P: lista
```

---

## 3. Cabeçalhos em uma tabela

| Trecho     | Cabeçalho                                            | Saldo         | Extrato  | Origem                            |
| ---------- | ---------------------------------------------------- | ------------- | -------- | --------------------------------- |
| Tela → BFF | `Cookie: __Host-ib_sessao` (web)                     | sim           | sim      | SDD-B1 4.2.2                      |
| Tela → BFF | `Authorization: Bearer` (app)                        | sim           | sim      | SDD-B1 1.4                        |
| Tela → BFF | `X-Canal: app`, `X-Parceiro` (app)                   | sim           | sim      | SDD-B1 1.4, 4.1                   |
| Tela → BFF | `X-Requisicao`                                       | opcional      | opcional | SDD-B1 4.1                        |
| BFF → core | `Authorization: Bearer CORE_TOKEN_BFF`               | sim           | sim      | SDD-00 6.5                        |
| BFF → core | `X-Parceiro` (o resolvido pelo BFF, nunca o cru)     | sim           | sim      | B-01, SDD-00 4.1                  |
| BFF → core | `X-Ator: vinculo:<id>`                               | sim           | sim      | SDD-03 C-22, SDD-B1 4.3 (⚠ DV-04) |
| BFF → core | `X-Canal`, `X-Sessao`, `X-Requisicao`, `X-Ip-Origem` | sim           | sim      | SDD-B1 4.3                        |
| BFF → core | `Idempotency-Key`                                    | não (leitura) | não      | SDD-B1 6.2                        |
| saída      | `Cache-Control: no-store`, `X-Requisicao`            | sim           | sim      | SDD-00 4.1, B-24                  |

**O que nunca vai para o log técnico:** cookie, `Authorization`, segredo de sessão, CPF, o texto de `q` (SDD-B1 8.1, SDD-03 8.2). A leitura do cliente **não** vai para a trilha (SDD-00 9.2, D-04).

---

## 4. O que cada um implementa

| Quem                  | Saldo                                                                                      | Extrato                                                                                             |
| --------------------- | ------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------- |
| front (web, app)      | só troca o transporte da sessão (cookie ou Bearer) quando o SDD-B1 entrar; a rota não muda | idem; trata `409 conta-trocada` e `403 sem-permissao` (etapa B1 do SDD-B1)                          |
| BFF                   | conferências 2.4, cabeçalhos 4.3, `/saldo` do core, validação e conversão                  | idem + conversão de `min`/`max`, B-21, junção de futuros; `extrato.ts` vira só conversão (etapa E3) |
| core                  | `GET /core/v1/contas/{conta}/saldo` com C-06, C-07, C-22                                   | `GET /core/v1/contas/{conta}/extrato` e `/lancamentos/{id}` com C-10 a C-14, `REPEATABLE READ`      |
| contratos (arquiteto) | `saldoCoreSchema`                                                                          | `filtrosExtratoCoreSchema`, `paginaExtratoCoreSchema`, `lancamentoExtratoCoreSchema` (etapa E0)     |

---

## 5. Dúvidas (onde as fontes divergem)

Nenhuma impede o desenho. Até o Tide responder, os devs seguem a recomendação.

- **DV-01 [dúvida] Rota do extrato no core.** O SDD-B1 4.3 lista `GET /core/v1/contas/{conta}/lancamentos?...&cursor&limite`. O SDD-03 4.1 define `GET /core/v1/contas/{conta}/extrato` com `pagina` e `tamanho`, e deixa `/lancamentos` só por compatibilidade até a E5. **Recomendação:** seguir o SDD-03, que é o dono do extrato: `/extrato` com `pagina` e `tamanho`. Paginação por cursor só entra se a D3-07 subir o período máximo. Corrigir a tabela do SDD-B1 4.3 num cartão próprio.
- **DV-02 [dúvida] De onde vem o saldo.** O SDD-B1 4.3 só tem `GET /core/v1/contas/{conta}` ("dados e saldo da conta"). O SDD-03 cria `GET /core/v1/contas/{conta}/saldo`, com bloqueado e disponível. **Recomendação:** a rota `/api/contas/{conta}/saldo` do BFF chama `/saldo` do core. `GET /contas/{conta}` continua servindo só o cabeçalho da tela.
- **DV-03 [dúvida] Quem vê o saldo.** O SDD-03 2.1 e o SDD-B1 2.3 exigem `extrato › visualizar` em `/saldo`. Mas `GET /api/contas/{conta}` (mínimo) e `GET /api/contas` também devolvem `saldo`, para todos, até a etapa B4 (B-25); e a Q14.14 (saldo no topo) está aberta. **Recomendação:** seguir a D-08 do SDD-00 e a B-25 (Master ou `extrato › visualizar`; os outros recebem `saldo: null`), com a mudança de `contaBancariaSchema.saldo` para `number | null` antes. Quem decide a Q14.14: Tide.
- **DV-04 [dúvida] `X-Ator` em leitura do IB.** O SDD-00 4.1 diz que `X-Ator` é obrigatório em "toda escrita; leituras da retaguarda". O SDD-03 C-22 precisa dele para conferir o vínculo nas leituras do IB, e o SDD-B1 4.3 manda sempre. **Recomendação:** `X-Ator` obrigatório em toda rota do IB com `{conta}`. Sem ele, o core responde `401 nao_autenticado` (o BFF traduz para `502`, porque é defeito do BFF).
- **DV-05 [dúvida] Lançamento de valor zero em "entradas".** Hoje o BFF conta `valor >= 0` como entrada (`extrato.ts`). O SDD-03 C-13 diz `valor > 0`. **Recomendação:** seguir a C-13. Lançamento de valor zero não deveria existir; se existir, não é entrada nem saída. Conferir os testes do BFF na E3 (TC-65).
- **DV-06 [dúvida] Conta do caminho diferente da conta da sessão.** Hoje o BFF responde `403 nao-autorizado`. O SDD-B1 (B-18) quer `409 conta-trocada` para outra conta da pessoa e `404 nao-encontrado` para conta alheia. **Recomendação:** seguir o SDD-B1, na etapa B5 dele, depois de o IB tratar os dois códigos (etapa B1).
- **DV-07 [dúvida] O cabeçalho `X-Sessao` muda de sentido.** Hoje a **tela** manda `X-Sessao` com o `userId` da demonstração, e o BFF confia nele. No alvo, a sessão vem de cookie ou Bearer, e o `X-Sessao` passa a ser um cabeçalho do **BFF para o core** (SDD-B1 4.3). **Recomendação:** quando a sessão real entrar (SDD-01, SDD-B1 etapa de sessão), o BFF ignora qualquer `X-Sessao` vindo da tela, e o IB e o app deixam de mandá-lo no mesmo cartão. Assim ninguém escolhe a própria sessão por cabeçalho.
- **DV-08 [dúvida] Extrato para quem só tem `transacional › visualizar`.** A B-21 do SDD-B1 manda devolver o extrato filtrado nos canais de pagamento, "sem saldo". A página do SDD-03 traz `saldoInicialCentavos` e `saldoFinalCentavos`, e o SDD-03 não fala desse caso. **Recomendação:** o BFF força `canais` e **omite** `saldoInicial` e `saldoFinal` (campos opcionais na proposta de `paginaLancamentosSchema`). O core não muda.
- **DV-09 [dúvida] Filtros do IB que o core não tem.** `listarLancamentosSchema` tem `canal` (um só), `status`, `movimento = futuros` e `incluirFuturosAposFim`; `filtrosExtratoCoreSchema` não tem nenhum deles. **Recomendação:** o BFF junta `canal` em `canais`; `status = efetivado` vira a chamada normal; `futuro`, `cancelado`, `futuros` e `incluirFuturosAposFim` vão para os agendamentos do SDD-04 (C-10). Até o SDD-04, lista vazia, como hoje.
- **DV-10 [dúvida] Tamanho da busca `q`.** No IB, `q` é `textoSchema` (até 500 caracteres). No core, até 100 (SDD-03 4.3). Uma busca de 101 a 500 caracteres passa no BFF e cai no core com `400`. **Recomendação:** limitar `q` a 100 no contrato do IB (mudança de contrato, cartão do arquiteto), para o erro sair no BFF, antes de chamar o core.
- **DV-11 [dúvida] Período padrão muda o que a tela vê.** Hoje, sem `de` nem `ate`, o core devolve tudo. No alvo, o padrão é 30 dias e o máximo 366 (C-11, D3-07 aberta). **Recomendação:** a tela manda sempre `de` e `ate` explícitos; o padrão do core fica como rede de segurança. Conferir na E3 se alguma tela do IB ou do app pede o extrato sem datas.
