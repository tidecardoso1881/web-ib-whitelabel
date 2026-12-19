# SDD-00 · Fundação do core

**Situação:** proposta do arquiteto, para os devs de backend · **Data:** 18/12/2026 · **Cartão:** P44-SDD-00 · **Próximos:** SDD-01 (multi-tenant e identidade), SDD-02 (permissões), SDD-03 (contas e extrato), SDD-04 (transferências e aprovações), SDD-05 (Pix).

Este documento diz **como todo o core é construído**: banco, dinheiro, lançamentos, idempotência, trava de conta, contrato, erros, auditoria, configuração por parceiro e a passagem do core simulado de hoje para o Supabase. As regras de cada produto (quem é parceiro, quem pode o quê, como é o extrato, como é a transferência) ficam nos SDDs seguintes, que **usam** esta fundação e não a repetem.

## Fontes e precedência

| Fonte                                                                      | O que vale dela aqui                                                                        |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Tide, 18/12 (anexos, `LEIA-ME.md`)                                         | Core em **Node com TypeScript** (QA.8 fechada); **um BFF só** para IB web e app             |
| `handoff-retaguarda-E14-E15.md` e E14 (respostas das 19h40)                | Permissão mora no core (X5); Sinergia com acesso total, log e motivo obrigatório (Q14.6, d) |
| E14, RN-05, RN-25, RN-27                                                   | Isolamento por parceiro; registros que não se editam nem se apagam; log da Sinergia         |
| `gestao-projeto/arquitetura.md` (decisão de 14/12)                         | Supabase pertence ao core; sem regras no banco; centavos; trava; idempotência; OpenAPI      |
| ADR-001 (anterior às decisões de 18/12; vale o épico onde houver conflito) | Coluna `parceiro_id`, repositório escopado, trilha só de inclusão                           |
| ADR-002                                                                    | JSON canônico + SHA-256 (reaproveitado aqui para o resumo do pedido idempotente)            |

Onde a ADR-001 diverge do E14, este SDD segue o E14: **identidade única por CPF** (Q14.5, não credencial por parceiro) e **permissão vale no próximo login** (Q14.10, não "na próxima ação"). Isso afeta o SDD-01 e o SDD-02, não esta fundação; está anotado para não reaparecer.

---

## 1. Objetivo e escopo

### Objetivo

Dar ao core um alicerce único para que **nenhum centavo apareça ou suma**: todo valor em centavos inteiros, todo movimento num lançamento imutável, toda escrita protegida por chave de idempotência e por trava da conta, toda mudança registrada na trilha, tudo descrito num contrato OpenAPI gerado do `packages/contratos`.

### Entra

1. Stack, organização do código do core e a porta de repositório (`RepositorioCore`) com duas implementações: arquivo (hoje) e PostgreSQL (Supabase).
2. Tipo `Centavos` e regras de dinheiro, inclusive arredondamento.
3. Tabelas de base: `parceiro` (mínimo), `parceiro_configuracao`, `conta` (mínimo), `operacao`, `lancamento`, `idempotencia`, `trilha`, `trilha_selo`, `migracao_aplicada`.
4. Lançamentos imutáveis em partidas dobradas, com estorno por novo lançamento.
5. Chave de idempotência em toda escrita.
6. Transação com trava de conta, ordem de travas e repetição em conflito.
7. Contrato OpenAPI gerado de `packages/contratos` (proposta de schemas, sem editar o pacote).
8. Padrão de erros e catálogo de códigos do core.
9. Autenticação serviço a serviço (BFF → core e BFF da retaguarda → core).
10. Auditoria (trilha) e log técnico.
11. Configuração por parceiro, versionada.
12. Migração do core simulado (`apps/core`) sem quebrar o IB.

### Não entra (e onde fica)

| Assunto                                                                                         | Onde                                   |
| ----------------------------------------------------------------------------------------------- | -------------------------------------- |
| Parceiro completo (domínio, status, CNPJ), empresa, pessoa, vínculo, sessão, resolução por host | SDD-01                                 |
| Catálogo de permissões, `pode()`, alçada, quem aprova                                           | SDD-02                                 |
| Estados da conta, extrato, filtros, paginação, saldo visível                                    | SDD-03                                 |
| Transferências, Aprovações, agendamento                                                         | SDD-04                                 |
| Pix                                                                                             | SDD-05                                 |
| Cobrança e boletos (hoje só a compensação simulada)                                             | SDD próprio de cobrança (fora da fila) |
| Telas, código, migrações aplicadas, mudança em `packages/contratos`                             | fora deste cartão                      |

---

## 2. Atores e permissões

### 2.1 Quem fala com o core

O core **não tem usuário final**. Só dois chamadores existem, cada um com um token de serviço próprio (seção 6.5 e R-21):

| Chamador                                                                     | Token                   | Rotas permitidas                                 | Quem ele representa                                                       |
| ---------------------------------------------------------------------------- | ----------------------- | ------------------------------------------------ | ------------------------------------------------------------------------- |
| BFF (IB web e app)                                                           | `CORE_TOKEN_BFF`        | `/core/v1/*`, menos `/core/v1/admin/*`           | o vínculo da sessão (pessoa numa conta); canal web ou app                 |
| BFF da retaguarda                                                            | `CORE_TOKEN_RETAGUARDA` | `/core/v1/admin/*` e as leituras de `/core/v1/*` | o operador da Sinergia, sempre com motivo nas leituras de dado de cliente |
| Sistema (tarefas internas do core: selagem da trilha, conferência de saldos) | não usa HTTP            | —                                                | `sistema`                                                                 |

Decisão do Tide de 18/12: um BFF só para web e app, com no máximo um atributo que diferencie os dois. Esse atributo é o cabeçalho `X-Canal: web | app`, que o core **só grava** na trilha e nos lançamentos; nenhuma regra do core muda por canal.

### 2.2 Quem decide a permissão

Segue a ADR-001 (seção 3.3), confirmado pela X5 do Tide ("a permissão mora no core"): as permissões são **dados do core**; o **BFF confere em toda rota** antes de chamar; o **core confere de novo nas escritas**, com o ator recebido do BFF. O detalhe (catálogo, `pode()`, alçada) é do SDD-02. Esta fundação só garante que **toda escrita chega com ator** e que o core recusa escrita sem ator (`401 nao_autenticado`).

### 2.3 Operações desta fundação e a caixa da matriz

As áreas e caixas vêm da RN-31 (E14). Onde a área não existe na matriz, está escrito quem pode.

| Operação do core                                     | Área e caixa (IB)                                                   | Retaguarda                                                                     |
| ---------------------------------------------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| `GET /core/v1/contas/{conta}` (dados e saldo)        | Extrato › Visualizar (saldo: ver [aberto] Q14.14, D-08)             | Operador da Sinergia, com motivo (Q14.6, d)                                    |
| `GET /core/v1/contas/{conta}/lancamentos`            | Extrato › Visualizar                                                | Operador da Sinergia, com motivo                                               |
| `POST /core/v1/transferencias`                       | Transacional (PIX, TED, TEF e pagamentos) › Incluir/alterar/excluir | não opera em nome do cliente                                                   |
| `POST /core/v1/admin/ajustes`                        | não existe no IB                                                    | Operador da Sinergia; papel: ver [aberto] D-09                                 |
| `POST /core/v1/admin/boletos/{id}/compensar`         | não existe no IB (é simulação de evento externo)                    | Operador da Sinergia; só fora de produção                                      |
| `POST /core/v1/admin/estornos`                       | não existe no IB                                                    | Operador da Sinergia; papel: D-09                                              |
| `GET/POST /core/v1/admin/parceiros/{p}/configuracao` | não existe no IB                                                    | Operador da Sinergia em Parametrizações (X1); mudança passa pelo workflow (X9) |
| `POST /core/v1/admin/semente`                        | não existe no IB                                                    | só com `CORE_AMBIENTE=demo`                                                    |
| `GET /core/v1/openapi.json`                          | sem permissão (documento técnico, sem dado)                         | idem                                                                           |

O Master (RN-29) tem todas as caixas. A Sinergia pode tudo (Q14.6, c), sempre com trilha.

---

## 3. Modelo de dados no Supabase/PostgreSQL

### 3.1 Princípios

- **P1. O banco só guarda.** Sem funções, gatilhos ou procedimentos com regra de negócio (decisão de 14/12). São permitidas as **restrições de integridade**: `NOT NULL`, `UNIQUE`, chave estrangeira e `CHECK` simples de domínio (por exemplo, valor diferente de zero). Ver D-03.
- **P2. Esquema próprio.** Tudo fica no esquema `core`, que **não** é exposto pela API automática do Supabase (Data API/PostgREST expõe só o que estiver na lista; `core` não entra). Os papéis `anon` e `authenticated` não recebem nenhum privilégio no esquema.
- **P3. Papel próprio do core.** O core conecta com o papel `core_app` (sem `BYPASSRLS`, sem ser dono das tabelas). A chave de serviço do Supabase **nunca** é usada pelo core. Migrações rodam com outro papel, `core_migracao`, dono das tabelas.
- **P3a. RLS ligado sozinho no projeto (revisão do orquestrador, 18/12).** O projeto `sinergia-ib-dev` foi criado com a Data API desligada e com o RLS ligado automaticamente em toda tabela nova. Com RLS ligado e sem política, `core_app` (sem `BYPASSRLS`) não enxerga nenhuma linha. Por isso a migração `0001_fundacao` cria, em cada tabela do esquema `core`, uma política `core_app_tudo` (`FOR ALL TO core_app USING (true) WITH CHECK (true)`), que não decide nada de negócio: só libera o papel do core. O isolamento continua no repositório escopado (P5) até o SDD-01 trocar essa política pela de `parceiro_id` (D-02). O teste T-12 ganha um par: `core_app` lê e grava com o RLS ligado; `anon` e `authenticated` não leem nada.
- **P4. Nada é apagado.** `core_app` não recebe `DELETE` em nenhuma tabela. Tabelas de registro (`operacao`, `lancamento`, `idempotencia`, `trilha`, `trilha_selo`) recebem só `SELECT` e `INSERT`. Correção é sempre um novo registro.
- **P5. Toda tabela de negócio tem `parceiro_id`.** Isolamento por parceiro segue a ADR-001, opção A (repositório escopado). As políticas de linha (RLS, opção B) são a QA.1, ainda aberta: ver D-02.
- **P6. Dinheiro é `bigint` em centavos.** Nunca `numeric`, `real`, `double` ou `money`.
- **P7. Tempo é `timestamptz` em UTC.** A **data contábil** é `date`, calculada no fuso do parceiro (configuração `fuso`, padrão `America/Sao_Paulo`, como `hoje()` faz hoje em `apps/core/src/semente.ts`).
- **P8. Identificadores são `text`**, gerados pelo core com `randomUUID()` (`node:crypto`) para registros novos. É `text` e não `uuid` para os ids da semente de hoje (`atlas`, `nova-rota`, `atelie-verde`) continuarem válidos e o IB não quebrar. Limite de 150 caracteres, igual a `identificadorSchema`.

### 3.2 Tabelas

Tipos em PostgreSQL. "PK" = chave primária; "FK" = chave estrangeira; "UQ" = única.

#### `core.parceiro` (mínimo; o SDD-01 completa)

| Coluna      | Tipo          | Regra                                                           |
| ----------- | ------------- | --------------------------------------------------------------- |
| `id`        | `text`        | PK                                                              |
| `nome`      | `text`        | `NOT NULL`                                                      |
| `situacao`  | `text`        | `NOT NULL`, `CHECK (situacao IN ('ativo','suspenso'))` (Q14.11) |
| `criado_em` | `timestamptz` | `NOT NULL DEFAULT now()`                                        |

O SDD-01 acrescenta CNPJ, domínio e o resto do cadastro único (X11). Esta fundação só precisa da linha para as chaves estrangeiras. Mudanças de `situacao` são `UPDATE` permitido, sempre com linha na trilha.

#### `core.parceiro_configuracao` (seção 8)

| Coluna        | Tipo          | Regra                                                                           |
| ------------- | ------------- | ------------------------------------------------------------------------------- |
| `parceiro_id` | `text`        | FK → `parceiro(id)`                                                             |
| `versao`      | `integer`     | `NOT NULL`, `CHECK (versao > 0)`                                                |
| `dados`       | `jsonb`       | `NOT NULL`; validado pelo core com `configuracaoParceiroSchema` antes de gravar |
| `criado_em`   | `timestamptz` | `NOT NULL DEFAULT now()`                                                        |
| `criado_por`  | `text`        | `NOT NULL` (operador ou `sistema`)                                              |
| `motivo`      | `text`        | `NOT NULL`                                                                      |

PK (`parceiro_id`, `versao`). Só `INSERT`: a vigente é a de maior versão.

#### `core.conta` (mínimo; o SDD-03 completa)

| Coluna           | Tipo          | Regra                                                                       |
| ---------------- | ------------- | --------------------------------------------------------------------------- |
| `id`             | `text`        | PK                                                                          |
| `parceiro_id`    | `text`        | `NOT NULL`, FK → `parceiro(id)`                                             |
| `natureza`       | `text`        | `NOT NULL`, `CHECK (natureza IN ('cliente','interna'))`                     |
| `agencia`        | `text`        | `NOT NULL`                                                                  |
| `numero`         | `text`        | `NOT NULL`                                                                  |
| `titular`        | `text`        | `NOT NULL`                                                                  |
| `situacao`       | `text`        | `NOT NULL`; valores do SDD-03 (até lá: `ativa`)                             |
| `saldo_centavos` | `bigint`      | `NOT NULL DEFAULT 0`; `CHECK (natureza = 'interna' OR saldo_centavos >= 0)` |
| `versao`         | `bigint`      | `NOT NULL DEFAULT 0`; sobe 1 a cada lançamento                              |
| `criado_em`      | `timestamptz` | `NOT NULL DEFAULT now()`                                                    |

UQ (`parceiro_id`, `agencia`, `numero`). UQ (`id`, `parceiro_id`), para as FKs compostas abaixo. `saldo_centavos` e `versao` são as **únicas colunas que o core atualiza a cada movimento**, e só dentro da transação que grava o lançamento (R-06). O empresa_id e o resto entram no SDD-01/03.

**Contas internas** (`natureza = 'interna'`) são as contrapartidas das partidas dobradas (seção 3.3). Uma por finalidade e parceiro, criadas pela migração de cada parceiro:

| `id` (exemplo)                | Para quê                               |
| ----------------------------- | -------------------------------------- |
| `interna:{parceiro}:ajustes`  | ajustes manuais da retaguarda          |
| `interna:{parceiro}:cobranca` | liquidação de boletos compensados      |
| `interna:{parceiro}:abertura` | saldo inicial da semente e da migração |

Contas internas nunca aparecem para o IB (o BFF não as conhece; o core recusa `natureza = 'interna'` em toda rota que não seja `/admin`).

#### `core.operacao`

Uma linha por fato de negócio (uma transferência, um ajuste, uma compensação, um estorno). Agrupa os lançamentos e é o que o comprovante identifica.

| Coluna          | Tipo          | Regra                                                                                                                 |
| --------------- | ------------- | --------------------------------------------------------------------------------------------------------------------- |
| `id`            | `text`        | PK (é o `comprovante.id` de hoje)                                                                                     |
| `parceiro_id`   | `text`        | `NOT NULL`, FK                                                                                                        |
| `tipo`          | `text`        | `NOT NULL`: `transferencia`, `ajuste`, `compensacao_boleto`, `estorno`, `abertura`, `migracao` (lista cresce por SDD) |
| `modulo`        | `text`        | `NOT NULL`: o `origem.modulo` de hoje (`transferencias`, `cobranca`, `retaguarda`...)                                 |
| `estorno_de`    | `text`        | FK → `operacao(id)`, nulo; UQ (só um estorno por operação)                                                            |
| `pedido`        | `jsonb`       | `NOT NULL`; o pedido validado, sem dado sensível (R-15)                                                               |
| `ator_tipo`     | `text`        | `NOT NULL`: `vinculo`, `operador`, `sistema`                                                                          |
| `ator_id`       | `text`        | `NOT NULL`                                                                                                            |
| `canal`         | `text`        | nulo; `web` ou `app` quando veio do BFF                                                                               |
| `requisicao_id` | `text`        | `NOT NULL`; correlação (seção 7)                                                                                      |
| `data_contabil` | `date`        | `NOT NULL`                                                                                                            |
| `efetivada_em`  | `timestamptz` | `NOT NULL DEFAULT now()`                                                                                              |

Índices: (`parceiro_id`, `efetivada_em` desc); (`estorno_de`) único parcial onde não nulo.

#### `core.lancamento`

| Coluna                | Tipo          | Regra                                                                                 |
| --------------------- | ------------- | ------------------------------------------------------------------------------------- |
| `id`                  | `text`        | PK                                                                                    |
| `parceiro_id`         | `text`        | `NOT NULL`                                                                            |
| `operacao_id`         | `text`        | `NOT NULL`, FK → `operacao(id)`                                                       |
| `conta_id`            | `text`        | `NOT NULL`; FK composta (`conta_id`, `parceiro_id`) → `conta(id, parceiro_id)`        |
| `valor_centavos`      | `bigint`      | `NOT NULL`, `CHECK (valor_centavos <> 0)`; positivo = crédito, negativo = débito      |
| `saldo_apos_centavos` | `bigint`      | `NOT NULL`; saldo da conta logo depois deste lançamento                               |
| `versao_conta`        | `bigint`      | `NOT NULL`; a `conta.versao` depois deste lançamento; UQ (`conta_id`, `versao_conta`) |
| `canal`               | `text`        | `NOT NULL`; `canalLancamentoSchema` (`Pix`, `TED`, `TEF`, `Crédito`, `Cobrança`...)   |
| `tipo`                | `text`        | `NOT NULL` (ex.: `TEF enviada`)                                                       |
| `contraparte`         | `text`        | `NOT NULL`                                                                            |
| `descricao`           | `text`        | `NOT NULL`                                                                            |
| `data_contabil`       | `date`        | `NOT NULL` (igual à da operação)                                                      |
| `efetivado_em`        | `timestamptz` | `NOT NULL DEFAULT now()`                                                              |

Índices: (`conta_id`, `data_contabil` desc, `versao_conta` desc) para o extrato; (`operacao_id`).

O UQ (`conta_id`, `versao_conta`) é a rede de segurança da trava: se dois processos escreverem na mesma conta sem trava (defeito), o segundo falha em vez de corromper o saldo.

O `status` do contrato atual (`efetivado`) é derivado: todo lançamento gravado é efetivado. Lançamento futuro (agendamento) não é lançamento; é do SDD-04.

#### `core.idempotencia` (seção 6.2)

| Coluna          | Tipo          | Regra                                                                           |
| --------------- | ------------- | ------------------------------------------------------------------------------- |
| `parceiro_id`   | `text`        | `NOT NULL`                                                                      |
| `escopo`        | `text`        | `NOT NULL`; nome da operação (`transferencias.criar`, `admin.ajustes.criar`...) |
| `chave`         | `text`        | `NOT NULL`, 1 a 150 caracteres                                                  |
| `resumo_pedido` | `text`        | `NOT NULL`; SHA-256 em hex do JSON canônico do pedido (ADR-002)                 |
| `status_http`   | `smallint`    | `NOT NULL`                                                                      |
| `resposta`      | `jsonb`       | `NOT NULL`                                                                      |
| `operacao_id`   | `text`        | FK → `operacao(id)`, nulo quando a resposta guardada é um erro de negócio       |
| `ator_id`       | `text`        | `NOT NULL`                                                                      |
| `criado_em`     | `timestamptz` | `NOT NULL DEFAULT now()`                                                        |

PK (`parceiro_id`, `escopo`, `chave`). Só `INSERT`.

#### `core.trilha` (seção 9)

| Coluna          | Tipo          | Regra                                                  |
| --------------- | ------------- | ------------------------------------------------------ |
| `seq`           | `bigint`      | PK, `GENERATED ALWAYS AS IDENTITY`                     |
| `id`            | `text`        | UQ                                                     |
| `parceiro_id`   | `text`        | nulo só para ações da plataforma (ex.: criar parceiro) |
| `conta_id`      | `text`        | nulo                                                   |
| `ator_tipo`     | `text`        | `NOT NULL`: `vinculo`, `operador`, `sistema`           |
| `ator_id`       | `text`        | `NOT NULL`                                             |
| `acao`          | `text`        | `NOT NULL` (catálogo na seção 9.2)                     |
| `alvo_tipo`     | `text`        | `NOT NULL`                                             |
| `alvo_id`       | `text`        | `NOT NULL`                                             |
| `antes`         | `jsonb`       | só campos que mudaram, sem dado sensível               |
| `depois`        | `jsonb`       | idem                                                   |
| `motivo`        | `text`        | obrigatório quando `ator_tipo = 'operador'` (Q14.6, d) |
| `canal`         | `text`        | nulo                                                   |
| `ip`            | `text`        | nulo; o BFF repassa                                    |
| `requisicao_id` | `text`        | `NOT NULL`                                             |
| `quando`        | `timestamptz` | `NOT NULL DEFAULT now()`                               |

Índices: (`parceiro_id`, `quando` desc); (`conta_id`, `quando` desc); (`ator_id`, `quando` desc). Só `INSERT`.

#### `core.trilha_selo`

| Coluna      | Tipo          | Regra                                                       |
| ----------- | ------------- | ----------------------------------------------------------- |
| `ate_seq`   | `bigint`      | PK; último `trilha.seq` coberto                             |
| `hash`      | `text`        | `NOT NULL`; SHA-256(hash do selo anterior + linhas do lote) |
| `selado_em` | `timestamptz` | `NOT NULL DEFAULT now()`                                    |

Só `INSERT`. Ver 9.3.

#### `core.migracao_aplicada`

| Coluna        | Tipo          | Regra                  |
| ------------- | ------------- | ---------------------- |
| `nome`        | `text`        | PK (`0001_fundacao`)   |
| `resumo`      | `text`        | SHA-256 do arquivo SQL |
| `aplicada_em` | `timestamptz` | `NOT NULL`             |

### 3.3 Partidas dobradas

Decisão do arquiteto: **toda operação grava lançamentos cuja soma é zero.** Uma transferência já é assim (débito em A, crédito em B). Ajuste, compensação de boleto e saldo inicial usam a conta interna correspondente como contrapartida.

- Por quê: dá uma conferência automática e barata (soma dos saldos de um parceiro = 0) e deixa explícito de onde veio todo dinheiro que entra numa conta de cliente. Sem isso, um ajuste a crédito "cria" dinheiro sem rastro contábil.
- Custo: uma linha a mais por ajuste e por compensação; contas internas por parceiro.
- Como reverter: tirar a contrapartida dos tipos que não são transferência e desligar a conferência R-04. Os lançamentos já gravados continuam válidos.

### 3.4 Privilégios do papel `core_app`

| Tabela                                                                                     | `SELECT` | `INSERT` | `UPDATE`                                  | `DELETE` |
| ------------------------------------------------------------------------------------------ | -------- | -------- | ----------------------------------------- | -------- |
| `operacao`, `lancamento`, `idempotencia`, `trilha`, `trilha_selo`, `parceiro_configuracao` | sim      | sim      | **não**                                   | **não**  |
| `conta`                                                                                    | sim      | sim      | só `saldo_centavos`, `versao`, `situacao` | **não**  |
| `parceiro`                                                                                 | sim      | sim      | só `situacao` e `nome` (SDD-01 amplia)    | **não**  |
| `migracao_aplicada`                                                                        | sim      | não      | não                                       | não      |

`GRANT UPDATE (coluna, ...)` por coluna é controle de acesso, não regra de negócio, e cabe em P1.

---

## 4. API do core

### 4.1 Convenções

- **Prefixo e versão:** `/core/v1/...`. Mudança que quebra cria `/core/v2`; a v1 continua até o último chamador migrar.
- **Formato:** JSON UTF-8, `Content-Type: application/json` obrigatório em corpo não vazio, corpo até 16 KB (como hoje). Resposta sempre com `Cache-Control: no-store`.
- **Dinheiro:** campos terminam em `Centavos` e são inteiros JSON (R-01). O nome `saldo` e `valor` do contrato atual continuam na v1 por compatibilidade, sempre em centavos.
- **Cabeçalhos de entrada:**

| Cabeçalho         | Obrigatório                                         | Uso                                                       |
| ----------------- | --------------------------------------------------- | --------------------------------------------------------- |
| `Authorization`   | sempre                                              | `Bearer <token de serviço>` (6.5)                         |
| `X-Parceiro`      | sempre, menos `openapi.json`                        | parceiro do pedido; o repositório é escopado por ele (P5) |
| `X-Ator`          | toda escrita; leituras da retaguarda                | `vinculo:<id>`, `operador:<id>`                           |
| `X-Motivo`        | toda chamada do BFF da retaguarda a dado de cliente | Q14.6 d; até 500 caracteres, codificado em URI            |
| `X-Canal`         | chamadas do BFF                                     | `web` ou `app` (decisão de 18/12)                         |
| `X-Requisicao`    | não; o core gera se faltar                          | id de correlação; volta na resposta                       |
| `X-Ip-Origem`     | não                                                 | IP do cliente final, para a trilha                        |
| `Idempotency-Key` | **toda escrita** (`POST`, `PUT`, `PATCH`)           | seção 6.2                                                 |

- **Cabeçalhos de saída:** `X-Requisicao` sempre; `Idempotent-Replayed: true` quando a resposta veio da tabela `idempotencia`; `Retry-After` em 503.

### 4.2 Rotas

Os schemas citados existem hoje em `packages/contratos/src/core-contas.ts`, `core-boletos.ts` e `comum.ts`. "Proposta" quer dizer schema novo, descrito em 4.3, que o arquiteto cria num cartão próprio.

| Método e rota                                         | Pedido                                             | Resposta 2xx                                      | Erros possíveis (seção 7)                                                          | Hoje                                   |
| ----------------------------------------------------- | -------------------------------------------------- | ------------------------------------------------- | ---------------------------------------------------------------------------------- | -------------------------------------- |
| `GET /core/v1/contas/{conta}`                         | caminho: `identificadorSchema`                     | `200` `contaCoreSchema`                           | 401, 404 `conta_inexistente`                                                       | `GET /core/contas/{id}`                |
| `GET /core/v1/contas/{conta}/lancamentos?de&ate`      | consulta: `periodoCoreSchema`                      | `200` `lancamentoCoreSchema[]`                    | 400 `entrada_invalida`, 401, 404                                                   | idem, sem `/v1`                        |
| `POST /core/v1/transferencias`                        | `transferenciaCoreSchema`                          | `201` `comprovanteCoreSchema`                     | 400, 401, 404, 409 `chave_em_uso`, 422 `saldo_insuficiente`, `saldo_invalido`, 503 | `POST /core/transferencias`            |
| `POST /core/v1/estornos` (só admin na v1, ver abaixo) | proposta `estornoCoreSchema`                       | `201` proposta `operacaoCoreSchema`               | 400, 401, 404, 409 `ja_estornada`, 422 `saldo_insuficiente`                        | não existe                             |
| `GET /core/v1/admin/contas`                           | —                                                  | `200` `contaCoreSchema[]`                         | 401                                                                                | `GET /core/admin/contas`               |
| `POST /core/v1/admin/ajustes`                         | `ajusteCoreSchema`                                 | `201` `lancamentoCoreSchema`                      | 400, 401, 404, 409, 422, 503                                                       | `POST /core/admin/ajustes` (sem chave) |
| `GET /core/v1/admin/boletos?status`                   | consulta: `boletoCoreSchema.shape.status` opcional | `200` `boletoCoreSchema[]`                        | 400, 401                                                                           | `GET /core/admin/boletos`              |
| `POST /core/v1/admin/boletos/{id}/compensar`          | corpo vazio `{}`                                   | `200` `boletoCoreSchema`                          | 401, 404 `boleto_inexistente`, 409 `boleto_cancelado`, 503                         | idem, sem `/v1`                        |
| `POST /core/v1/admin/estornos`                        | proposta `estornoCoreSchema`                       | `201` proposta `operacaoCoreSchema`               | 400, 401, 404, 409 `ja_estornada`, 422                                             | não existe                             |
| `GET /core/v1/admin/parceiros/{p}/configuracao`       | —                                                  | `200` proposta `configuracaoParceiroVersaoSchema` | 401, 404                                                                           | não existe                             |
| `POST /core/v1/admin/parceiros/{p}/configuracao`      | proposta `novaConfiguracaoParceiroSchema`          | `201` proposta `configuracaoParceiroVersaoSchema` | 400, 401, 404, 409 `conflito_versao`                                               | não existe                             |
| `POST /core/v1/admin/semente`                         | `{}`                                               | `200` `{ restaurada: true }`                      | 401, 404 (fora de `demo`)                                                          | `POST /core/admin/semente`             |
| `GET /core/v1/saude`                                  | —                                                  | `200` `{ ok: true, banco: 'ok' }`                 | 503                                                                                | não existe                             |
| `GET /core/v1/openapi.json`                           | —                                                  | `200` documento OpenAPI 3.1                       | —                                                                                  | não existe                             |

O estorno fica **só na retaguarda** na v1: no IB não há tela de estorno, e devolução de Pix é do SDD-05.

Comportamento que muda em relação a hoje (o resto é igual):

- `POST /transferencias` e `POST /admin/ajustes` passam a responder `201` (hoje `200`). O `clienteHttp` do BFF usa `resposta.ok`, então não quebra.
- `POST /admin/ajustes` passa a exigir `Idempotency-Key` (hoje não tem proteção contra repetição).
- `POST /transferencias` aceita a chave no corpo (`idempotencia`, como hoje) **ou** no cabeçalho; se vierem os dois, têm de ser iguais (senão `400 entrada_invalida`).

### 4.3 Propostas de contrato (não editar o pacote neste cartão)

Arquivo novo proposto: `packages/contratos/src/core-fundacao.ts`. Formato aproximado, para o cartão do arquiteto que vai criar o código:

```ts
// Dinheiro: inteiro seguro em centavos. Positivo ou com sinal conforme o campo.
export const centavosSchema = z.int().min(Number.MIN_SAFE_INTEGER).max(Number.MAX_SAFE_INTEGER)
export const centavosPositivosSchema = centavosSchema.positive()

export const chaveIdempotenciaSchema = z
  .string()
  .min(1)
  .max(150)
  .regex(/^[A-Za-z0-9_.:-]+$/)

export const erroCoreSchema = z.object({
  erro: codigoErroCoreSchema, // enum da seção 7
  mensagem: z.string(), // em português, segura para mostrar
  requisicao: identificadorSchema, // X-Requisicao
  detalhes: z.array(z.object({ campo: z.string(), problema: z.string() })).optional(),
})

export const operacaoCoreSchema = z.object({
  id: identificadorSchema,
  tipo: z.enum([
    'transferencia',
    'ajuste',
    'compensacao_boleto',
    'estorno',
    'abertura',
    'migracao',
  ]),
  estornoDe: identificadorSchema.nullable(),
  dataContabil: z.iso.date(),
  efetivadaEm: z.iso.datetime({ offset: true }),
  lancamentos: lancamentoCoreSchema.array().min(2),
})

export const estornoCoreSchema = z.strictObject({
  operacao: identificadorSchema,
  motivo: textoSchema,
})

export const configuracaoParceiroSchema = z.strictObject({
  fuso: z.literal('America/Sao_Paulo'), // único valor aceito na v1 (D-06)
  banco: z.strictObject({
    codigo: z.string().regex(/^\d{3}$/),
    agenciaPadrao: identificadorSchema,
  }),
  canais: z.array(z.enum(['web', 'app'])).min(1),
  produtos: z.array(z.enum(['extrato', 'transferencias', 'pix', 'cobranca', 'cartoes', 'credito'])),
  limites: z.strictObject({ valorMaximoOperacaoCentavos: centavosPositivosSchema }),
})
export const novaConfiguracaoParceiroSchema = z.strictObject({
  versaoAtual: z.int().nonnegative(), // trava otimista
  dados: configuracaoParceiroSchema,
  motivo: textoSchema,
})
export const configuracaoParceiroVersaoSchema = z.object({
  parceiro: identificadorSchema,
  versao: z.int().positive(),
  dados: configuracaoParceiroSchema,
  criadoEm: z.iso.datetime({ offset: true }),
  criadoPor: identificadorSchema,
})

// Registro de rotas: fonte única para o servidor do core e para o OpenAPI.
export const rotasCoreV1 = [
  {
    metodo: 'POST',
    caminho: '/core/v1/transferencias',
    id: 'transferencias.criar',
    pedido: transferenciaCoreSchema,
    resposta: comprovanteCoreSchema,
    status: 201,
    escrita: true,
    admin: false,
    erros: [
      'entrada_invalida',
      'conta_inexistente',
      'chave_em_uso',
      'saldo_insuficiente',
      'saldo_invalido',
      'tente_novamente',
    ],
  },
  // ... uma entrada por linha da tabela 4.2
] as const
```

Mudanças propostas em schemas que **já existem**, sem quebrar:

| Schema                    | Mudança                                                                                          | Quebra?                                                                            |
| ------------------------- | ------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------- |
| `contaCoreSchema.saldo`   | trocar `z.int().nonnegative()` por `centavosSchema.nonnegative()`                                | não (só acrescenta o teto seguro)                                                  |
| `lancamentoCoreSchema`    | `valor` passa a `centavosSchema`; campos novos opcionais `operacao`, `saldoApos`, `dataContabil` | não (opcionais)                                                                    |
| `transferenciaCoreSchema` | `idempotencia` passa a opcional (pode vir no cabeçalho) e usa `chaveIdempotenciaSchema`          | não para quem envia; quem lê o tipo vê `string \| undefined`. Ver a migração em 10 |
| `comprovanteCoreSchema`   | campo opcional `operacao: operacaoCoreSchema`                                                    | não                                                                                |

### 4.4 Contrato OpenAPI

Decisão de 14/12: "Contrato do core em OpenAPI, para que um core em C# ou um core real possa entrar no lugar depois". Como o core fica em Node (18/12), o OpenAPI é **gerado** e não escrito à mão:

1. A fonte é `rotasCoreV1` (4.3) mais os schemas zod de `packages/contratos`.
2. Um script do pacote (`packages/contratos/scripts/gerar-openapi.ts`, proposta) usa `z.toJSONSchema()` (nativo do zod 4, **sem dependência nova**) e monta `packages/contratos/openapi/core.v1.json` (OpenAPI 3.1, que aceita JSON Schema 2020-12 direto).
3. O arquivo gerado **é versionado**. Um teste do pacote gera de novo em memória e falha se for diferente do arquivo salvo, então ninguém muda schema sem atualizar o contrato.
4. O servidor do core usa o mesmo `rotasCoreV1` para rotear e validar: rota fora do registro responde `404 nao_encontrado` (negar por padrão).
5. `GET /core/v1/openapi.json` serve o arquivo.
6. Refinamentos (`.refine`) não viram JSON Schema; cada um ganha uma `description` em português no schema, que vai para o documento.

---

## 5. Regras e invariantes

**Dinheiro**

- **R-01.** Todo valor monetário no core, no contrato e no banco é **inteiro em centavos**. No TypeScript o tipo é `Centavos` (marca de tipo sobre `number`), criado só por `centavos(n)`, que recusa o que não for inteiro seguro (`Number.isSafeInteger`). No banco é `bigint`; o driver converte `int8` para `number` e **falha** se passar de `Number.MAX_SAFE_INTEGER` (nunca arredonda calado).
- **R-02.** Soma e subtração de `Centavos` passam por funções do core (`somar`, `subtrair`) que conferem o resultado com `Number.isSafeInteger`. Fora do intervalo: `422 saldo_invalido` (código que já existe).
- **R-03.** Conta com fração de centavo (tarifa percentual, juros, rateio) é feita em `bigint` com o numerador e o denominador inteiros, e arredondada **uma vez, no fim**, pela regra "metade para o par" (ABNT NBR 5891). Rateio distribui o resto, centavo a centavo, a partir da primeira parte, para a soma das partes ser igual ao total. Ver D-05.
- **R-04.** Conversão de reais (com vírgula) para centavos acontece **só no BFF**, na borda (hoje `centavos()` em `apps/bff/src/transferencia.ts`). O core nunca recebe reais.

**Lançamentos**

- **R-05.** Lançamento é imutável: depois de gravado, nenhum campo muda e nenhuma linha é apagada (P4). Correção é **estorno**: uma operação nova, `tipo = 'estorno'`, `estorno_de = <operação original>`, com os mesmos lançamentos e sinais trocados.
- **R-06.** O saldo da conta só muda na mesma transação que grava o lançamento, e `saldo_apos_centavos = saldo anterior + valor_centavos`.
- **R-07.** Para toda conta, `saldo_centavos = soma(valor_centavos)` dos seus lançamentos, e `versao = quantidade de lançamentos`.
- **R-08.** Para toda operação, `soma(valor_centavos) = 0` (partidas dobradas, 3.3). Consequência: para todo parceiro, a soma dos saldos de todas as contas (cliente e internas) é zero.
- **R-09.** Conta de cliente nunca fica com saldo negativo (`422 saldo_insuficiente`). Limite de cheque especial, se existir um dia, é regra do SDD-03 e muda esta regra explicitamente.
- **R-10.** Uma operação só pode ser estornada uma vez (`409 ja_estornada`); estorno de estorno é recusado (`422 estorno_invalido`). Estorno que deixaria conta de cliente negativa é recusado (`422 saldo_insuficiente`); a retaguarda resolve com ajuste.
- **R-11.** Lançamento e operação sempre pertencem ao mesmo parceiro das contas envolvidas; operação entre parceiros diferentes é recusada como `404 conta_inexistente` (não revela que a conta existe em outro parceiro, RN-05).
- **R-12.** Só se lança em conta com `situacao = 'ativa'`. Os outros estados e o que cada um bloqueia são do SDD-03.
- **R-13.** Data contábil é a data no fuso do parceiro no momento da efetivação.

**Escrita**

- **R-14.** Toda escrita exige `Idempotency-Key` (6.2) e `X-Ator` (4.1). Sem chave: `400 idempotencia_ausente`. Sem ator: `401 nao_autenticado`.
- **R-15.** O pedido guardado em `operacao.pedido`, `idempotencia.resposta` e `trilha.antes/depois` nunca contém senha, token, CPF aberto, segredo ou imagem.
- **R-16.** Toda escrita grava, **na mesma transação**: a operação, os lançamentos, os novos saldos, a linha de idempotência e a linha da trilha. Se qualquer um falha, nada fica gravado.
- **R-17.** Toda leitura e escrita passa pelo repositório escopado pelo parceiro (`repositorio.doParceiro(id)`); não existe método que consulte sem parceiro, exceto os de `/admin` usados pela retaguarda, que exigem `X-Motivo` (Q14.6, d) e gravam trilha `acesso_dado_cliente`.
- **R-18.** O core recusa qualquer campo de identidade vindo no corpo (`executadoPor`, `usuario`, `perfil`): o ator vem só de `X-Ator`, posto pelo BFF a partir da sessão (ADR-001, R5).

**Configuração e plataforma**

- **R-19.** Operação de produto desligado na configuração do parceiro é recusada com `403 produto_indisponivel` (ex.: `produtos` sem `transferencias`).
- **R-20.** Operação acima de `limites.valorMaximoOperacaoCentavos` do parceiro é recusada com `422 valor_acima_do_limite`. Alçada por usuário é outra coisa (SDD-02).
- **R-21.** O core só aceita chamadas com token de serviço válido; rotas `/admin` só com o token da retaguarda. O core escuta só na rede interna (hoje `127.0.0.1`).
- **R-22.** Parceiro com `situacao = 'suspenso'`: o core recusa toda chamada do BFF dos clientes com `404 parceiro_indisponivel` (Q14.11: ninguém entra) e continua atendendo a retaguarda (dado visível só lá).
- **R-23.** `/admin/semente` e `/admin/boletos/{id}/compensar` só existem com `CORE_AMBIENTE=demo`; fora dele respondem `404 nao_encontrado`.

---

## 6. Concorrência e idempotência

### 6.1 Transação com trava de conta

Toda escrita que mexe em saldo segue este roteiro, numa única transação `READ COMMITTED`:

```
BEGIN
  SET LOCAL lock_timeout = '2s'
  SET LOCAL statement_timeout = '5s'
  1. SELECT da chave de idempotência (6.2). Achou com o mesmo resumo → ROLLBACK e devolve a resposta guardada.
  2. SELECT ... FROM core.conta
       WHERE parceiro_id = $p AND id = ANY($contas)
       ORDER BY id
       FOR UPDATE                     -- trava todas as contas, sempre em ordem crescente de id
  3. Confere as regras (R-09 a R-12, R-19, R-20) com os saldos travados
  4. INSERT operacao
  5. Para cada conta, na mesma ordem: INSERT lancamento; UPDATE conta SET saldo_centavos, versao = versao + 1
  6. INSERT idempotencia (status, resposta, operacao_id)
  7. INSERT trilha
COMMIT
```

- **Ordem fixa das travas** (crescente por `conta.id`): duas transferências A→B e B→A ao mesmo tempo travam na mesma ordem, então não há impasse.
- **Contas internas também são travadas** quando entram na operação. Para não virarem gargalo, a retaguarda é quem mais as usa (ajustes) e o volume é baixo; se um dia pesar, a conta interna ganha "saldo por lote" (fora desta versão).
- **Tempo de espera:** se a trava não sair em 2 s (`lock_timeout`, erro `55P03`), o core responde `503 tente_novamente` com `Retry-After: 1`.
- **Impasse ou falha de serialização** (`40P01`, `40001`): o core repete a transação inteira **até 3 vezes**, com espera aleatória de 20 a 100 ms; depois disso, `503 tente_novamente`.
- **Leituras** (`GET`) não travam; leem a fotografia confirmada.
- **Implementação em arquivo** (hoje): a fila `serializar()` de `repositorioLocal` já serializa tudo numa instância; continua valendo para desenvolvimento e testes rápidos. Ela não serve para mais de um processo; o Postgres é obrigatório quando o core rodar em mais de uma instância.

### 6.2 Chave de idempotência

- **Onde:** cabeçalho `Idempotency-Key` em toda escrita (R-14). Para `POST /transferencias`, também o campo `idempotencia` do corpo (compatibilidade).
- **Quem gera:** o **front** gera uma vez por intenção do usuário (o botão "Confirmar"), em UUID, e reenvia a mesma em toda nova tentativa; o BFF repassa sem trocar. Hoje o BFF usa o `id` do pedido de transferência (`apps/bff/src/transferencia.ts`), que já é isso. Na retaguarda, o BFF da retaguarda gera por envio de formulário.
- **Escopo:** (`parceiro_id`, `escopo`, `chave`). A mesma chave em operações diferentes (transferência e ajuste) não colide.
- **Resumo do pedido:** SHA-256 do **JSON canônico** (chaves em ordem alfabética, sem espaços, UTF-8; a mesma função da ADR-002) de `{ rota, ator, corpo }` normalizado pelo schema (já sem espaços nas pontas, como o `.trim()` dos schemas faz). O ator entra no resumo: outra pessoa reusando a chave recebe `409 chave_em_uso`, não a resposta alheia.

| Situação                                                         | Resposta                                                                                                                                                                |
| ---------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Chave nova                                                       | executa; guarda status e resposta                                                                                                                                       |
| Mesma chave, mesmo resumo, operação já concluída                 | devolve **o mesmo status e o mesmo corpo**, com `Idempotent-Replayed: true`; nada é gravado de novo                                                                     |
| Mesma chave, resumo diferente                                    | `409 chave_em_uso` (código de hoje)                                                                                                                                     |
| Mesma chave, primeira tentativa ainda rodando                    | a segunda espera a trava (6.1); quando a primeira confirma, a segunda falha ao inserir a chave (violação de unicidade), desfaz tudo, relê e devolve a resposta guardada |
| Primeira tentativa terminou em erro de negócio (`409`, `422`)    | o erro **é guardado** (numa transação curta, depois de desfazer a operação) e devolvido igual nas repetições. O usuário precisa de chave nova para tentar outra vez     |
| Primeira tentativa terminou em `400`, `401`, `403`, `404`, `5xx` | **não** é guardado: nada chegou a acontecer; a repetição executa de novo                                                                                                |

- **Guarda:** sem prazo, como tudo no core (P4). A tabela cresce uma linha por escrita; é aceitável no volume previsto. Ver D-07.
- **Por que inserir no fim e não no começo:** a linha de idempotência é gravada no passo 6, na mesma transação, para a tabela continuar só de inclusão. A unicidade da PK resolve a corrida; o custo é uma operação desfeita no caso raro de duas tentativas simultâneas.

### 6.3 Trava otimista na configuração

`POST /admin/parceiros/{p}/configuracao` manda `versaoAtual`. Se a maior versão gravada for outra, `409 conflito_versao` (alguém mudou antes). A PK (`parceiro_id`, `versao`) garante isso mesmo em corrida.

### 6.4 Conexão com o Supabase

- O core usa conexão direta ao Postgres (driver `pg`, ver D-01), **não** o cliente REST do Supabase: transação, `FOR UPDATE` e `SET LOCAL` exigem SQL numa conexão.
- No plano gratuito, a conexão direta do Supabase é só IPv6. Em máquina ou rede sem IPv6 (o ZBook e o Vaio, por exemplo), usar o **pooler em modo sessão** (porta 5432 do Supavisor), que aceita IPv4.
- Pool do core: 10 conexões por instância (ajustável por `CORE_DB_POOL`). Usar o pooler do Supabase em **modo sessão** ou conexão direta; em modo transação, desligar instruções preparadas nomeadas.
- `CORE_DATABASE_URL` vem do ambiente e é segredo; nunca aparece em log, erro ou resposta.

### 6.5 Autenticação serviço a serviço

- Dois tokens aleatórios de 32 bytes, em variáveis de ambiente (`CORE_TOKEN_BFF`, `CORE_TOKEN_RETAGUARDA`), comparados com `timingSafeEqual`.
- Troca de token sem parar: o core aceita uma lista separada por vírgula durante a troca.
- Sem token válido: `401 nao_autenticado`, sem dizer o motivo.
- mTLS ou rede privada com identidade de serviço ficam para quando houver nuvem definida (D-10).

---

## 7. Erros

### 7.1 Formato

Toda resposta de erro do core tem o corpo `erroCoreSchema` (proposta 4.3):

```json
{
  "erro": "saldo_insuficiente",
  "mensagem": "Saldo insuficiente.",
  "requisicao": "c2a1…",
  "detalhes": [{ "campo": "valorCentavos", "problema": "acima do saldo" }]
}
```

- `erro` e `mensagem` continuam com os nomes de hoje, então o `traduzirErro()` do BFF (`apps/bff/src/erros.ts`) não quebra.
- `mensagem` é em português e não revela dado de outro parceiro, nome de tabela, SQL nem pilha.
- `detalhes` só em `400 entrada_invalida`, com o caminho do campo que o zod recusou. Nunca ecoa o valor recebido.
- Erro inesperado: `500 erro_interno`, mensagem genérica; a pilha vai só para o log técnico, com o mesmo `requisicao`.

### 7.2 Catálogo de códigos

| HTTP | `erro`                  | Mensagem                                      | Quando                                                    | O BFF traduz para (hoje ou proposta)      |
| ---- | ----------------------- | --------------------------------------------- | --------------------------------------------------------- | ----------------------------------------- |
| 400  | `entrada_invalida`      | Confira os dados enviados.                    | schema recusou; corpo grande; tipo de conteúdo errado     | `400 validacao` (hoje)                    |
| 400  | `idempotencia_ausente`  | Falta a chave de idempotência.                | escrita sem `Idempotency-Key`                             | `502 indisponivel` (defeito do BFF)       |
| 401  | `nao_autenticado`       | Acesso não autorizado.                        | token de serviço ou ator ausente ou inválido              | `502 indisponivel`                        |
| 403  | `sem_permissao`         | Você não tem permissão para esta operação.    | o core reconfere a permissão do ator (SDD-02) e recusa    | `403 sem_permissao` (proposta ADR-001)    |
| 403  | `produto_indisponivel`  | Este serviço não está disponível.             | R-19                                                      | `403 sem_permissao`                       |
| 404  | `nao_encontrado`        | Recurso não encontrado.                       | rota inexistente ou fora do ambiente (R-23)               | `502 indisponivel`                        |
| 404  | `conta_inexistente`     | Conta não encontrada.                         | conta não existe **ou** é de outro parceiro (R-11)        | `404 nao-encontrado` (hoje)               |
| 404  | `operacao_inexistente`  | Operação não encontrada.                      | estorno de operação que não existe ou é de outro parceiro | `404 nao-encontrado`                      |
| 404  | `boleto_inexistente`    | Boleto não encontrado.                        | hoje                                                      | —                                         |
| 404  | `parceiro_indisponivel` | Serviço indisponível.                         | R-22                                                      | `404 parceiro_indisponivel` (SDD-01)      |
| 409  | `chave_em_uso`          | Chave já usada em outra operação.             | 6.2                                                       | `409 validacao` (hoje)                    |
| 409  | `ja_estornada`          | Esta operação já foi estornada.               | R-10                                                      | —                                         |
| 409  | `conflito_versao`       | Os dados mudaram. Recarregue e tente de novo. | 6.3                                                       | —                                         |
| 409  | `boleto_cancelado`      | Boleto cancelado.                             | hoje                                                      | —                                         |
| 422  | `saldo_insuficiente`    | Saldo insuficiente.                           | R-09, R-10                                                | `422 limite` (hoje)                       |
| 422  | `saldo_invalido`        | Saldo acima do limite.                        | R-02                                                      | `422 limite` (hoje)                       |
| 422  | `valor_acima_do_limite` | Valor acima do permitido.                     | R-20                                                      | `422 limite`                              |
| 422  | `estorno_invalido`      | Esta operação não pode ser estornada.         | R-10                                                      | —                                         |
| 422  | `conta_indisponivel`    | Conta indisponível para movimentação.         | R-12                                                      | `422 limite` (a confirmar no SDD-03)      |
| 500  | `erro_interno`          | Falha ao acessar as contas.                   | inesperado (mensagem de hoje)                             | `502 indisponivel` (hoje)                 |
| 503  | `tente_novamente`       | Serviço ocupado. Tente de novo em instantes.  | trava, impasse, banco fora (6.1)                          | `503`, e o front repete com a mesma chave |

A mudança `ErroCore.status` hoje aceita só `400 | 404 | 409 | 422`; passa a aceitar os da tabela. O BFF ganha os novos casos em `traduzirErro()` no cartão de migração (10).

---

## 8. Configuração por parceiro

- Fica em `core.parceiro_configuracao`, uma linha por versão (3.2), validada por `configuracaoParceiroSchema` antes de gravar e **de novo ao ler** (se a leitura falhar, o core responde `500` e registra; nunca usa configuração inválida).
- O cadastro do parceiro e a mudança dele passam pelo workflow de aprovação da retaguarda (X9: parceiro novo com três aprovadores em paralelo; dia a dia, diretor comercial). **O core grava só a versão já aprovada**, chamada pelo BFF da retaguarda; o workflow é de outro SDD.
- Campos da v1 (proposta 4.3): `fuso`, `banco` (código e agência padrão), `canais` (`web`, `app`; D5 e Q14.12), `produtos` habilitados (D5), `limites.valorMaximoOperacaoCentavos`. Os SDDs seguintes acrescentam campos (versão do schema sobe, campos novos com padrão).
- Marca, cores e textos **não** ficam aqui: são do CMS (X11, D4).
- Cache: o core guarda a configuração vigente em memória por 30 s por parceiro; mudança vale em até 30 s. A escrita limpa o cache da própria instância na hora.
- Parceiro sem nenhuma versão gravada: toda operação do BFF dos clientes responde `404 parceiro_indisponivel` (não existe parceiro "meio configurado").
- Toda nova versão grava trilha `parceiro.configuracao.alterar` com `antes` e `depois` (só os campos que mudaram).

---

## 9. Auditoria e log

### 9.1 Duas coisas diferentes

| Trilha (`core.trilha`)                                        | Log técnico (saída padrão do processo)                    |
| ------------------------------------------------------------- | --------------------------------------------------------- |
| fato de negócio e acesso a dado: quem, o quê, quando, por quê | o que o servidor fez: rota, tempo, status, erro           |
| no banco, mesma transação da mudança (R-16)                   | em JSON por linha, coletado pela plataforma de hospedagem |
| imutável, guardada pelo prazo legal (D-04)                    | guardado por 30 dias (proposta)                           |
| vista na retaguarda (Logs) e no Histórico da conta (H14.13)   | vista só pela equipe técnica                              |

### 9.2 O que vai para a trilha (fundação)

| `acao`                          | Quando                                                                 |
| ------------------------------- | ---------------------------------------------------------------------- |
| `operacao.efetivar`             | toda operação (transferência, ajuste, compensação, abertura)           |
| `operacao.estornar`             | estorno                                                                |
| `operacao.recusar`              | erro de negócio guardado na idempotência (422/409)                     |
| `parceiro.configuracao.alterar` | nova versão de configuração                                            |
| `parceiro.situacao.alterar`     | ativo ↔ suspenso                                                       |
| `acesso_dado_cliente`           | toda leitura da retaguarda em dado de cliente, com `motivo` (Q14.6, d) |
| `seguranca.recusa`              | `401` e `403` em rota de escrita (RN-39: registra a tentativa)         |
| `semente.restaurar`             | só em `demo`                                                           |

Os SDDs seguintes acrescentam ações (vínculo, permissão, sessão...). O formato da linha é o da tabela 3.2.

- `antes` e `depois` guardam só os campos que mudaram (ADR-001, 1.4).
- Leitura do IB (cliente vendo o próprio extrato) **não** vai para a trilha; vai só para o log técnico. Ver D-04.

### 9.3 Garantia de que a trilha não muda

1. `core_app` não tem `UPDATE` nem `DELETE` na trilha (3.4).
2. **Selagem em lote:** uma tarefa do core roda a cada minuto, lê as linhas com `seq` maior que o último selo, calcula `hash = SHA-256(hash do selo anterior + JSON canônico de cada linha, em ordem de seq)` e grava em `trilha_selo`. É assíncrona de propósito: corrente por linha exigiria travar a trilha inteira (ou por parceiro) em toda escrita.
3. **Conferência diária:** refaz todos os selos e acusa linha alterada, apagada ou buraco em `seq` (um buraco é normal quando uma transação é desfeita; a conferência compara com o selo, não com a sequência).
4. A mesma tarefa diária confere R-07 e R-08 (saldo = soma; soma por parceiro = 0) e grava o resultado no log técnico com nível `erro` se algo não bater.

### 9.4 Log técnico

- Uma linha JSON por pedido: `quando`, `nivel`, `requisicao`, `parceiro`, `metodo`, `rota` (o padrão, sem ids: `/core/v1/contas/:conta`), `status`, `ms`, `erro`.
- Nunca grava: corpo do pedido, token, `Authorization`, CPF, nome de titular, `X-Motivo`, `CORE_DATABASE_URL`.
- Nível `erro` para todo `5xx` e para falha da conferência; `aviso` para `503 tente_novamente`.

---

## 10. Migração do core simulado (`apps/core`)

### 10.1 O que existe hoje e para onde vai

| Hoje (`apps/core/src`)                                                                      | Vai para                                                                                                  |
| ------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `repositorioLocal()`: JSON em `.dados/core.json`, fila `serializar`                         | continua como implementação `arquivo` do `RepositorioCore`, para dev e testes rápidos                     |
| `RepositorioCore` (interface)                                                               | ganha `doParceiro(id)`, `estornar`, `configuracao`; ganha a implementação `repositorioPostgres`           |
| `registrar()` (lança e muda saldo)                                                          | vira o roteiro de 6.1; ganha contrapartida interna (3.3) e `saldo_apos`                                   |
| `transferir` com idempotência comparando o pedido inteiro                                   | idempotência genérica (6.2), igual para toda escrita                                                      |
| `ajustar` sem idempotência                                                                  | exige `Idempotency-Key`                                                                                   |
| `compensar` idempotente pelo estado do boleto                                               | mantém a regra e ganha a chave                                                                            |
| `semente()` e `/admin/semente`                                                              | só em `CORE_AMBIENTE=demo`; semente com parceiro `demo`, contas internas e operação `abertura`            |
| rotas `/core/...` sem versão                                                                | apelido de `/core/v1/...` até o BFF e a retaguarda migrarem; depois `404`                                 |
| sem token                                                                                   | token de serviço; até a etapa F4, ausência de token só gera aviso no log (modo `CORE_AUTENTICACAO=aviso`) |
| retaguarda chama `/core/admin/*` direto pelo proxy do Vite (`apps/retaguarda/src/admin.ts`) | continua até o BFF da retaguarda existir (ADR-001, R15); depois só com token da retaguarda                |

### 10.2 Etapas

Cada etapa é um cartão, entra sozinha na `develop` com `npm run check` verde e **não muda nada que o IB veja**, salvo onde dito.

| Etapa  | O quê                                                                                                                                                                                                                                                                                                                                                                                                                                                            | Quem                      | Pronto quando                                                                                                             |
| ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| **F0** | Contratos da 4.3 (`core-fundacao.ts`, `rotasCoreV1`, mudanças compatíveis) e gerador do OpenAPI com teste de deriva                                                                                                                                                                                                                                                                                                                                              | arquiteto                 | `openapi/core.v1.json` gerado; testes do pacote verdes; BFF e IB sem mudança                                              |
| **F1** | Core em arquivo: `Centavos`, partidas dobradas com contas internas na semente, `operacao`/`saldo_apos`, idempotência genérica, estorno, formato de erro novo, `/core/v1` com apelido `/core`, `X-Requisicao`, log técnico                                                                                                                                                                                                                                        | backend                   | todos os testes de hoje do core e do BFF passam sem mudança; testes novos da seção 11 (os que não exigem Postgres) verdes |
| **F2** | Migrações SQL em `apps/core/migracoes/0001_fundacao.sql` (tabelas, índices, papéis e privilégios da 3.4), executor próprio (`migracao_aplicada`), `repositorioPostgres`                                                                                                                                                                                                                                                                                          | backend                   | a **mesma suíte de testes do repositório** roda contra arquivo e contra Postgres e passa nas duas                         |
| **F3** | Importador único `core.json` → Postgres: cria o parceiro `demo`, as contas internas e as contas; cada lançamento do arquivo vira uma operação `migracao` com o lançamento original (mesmo `id`, data e textos) e a contrapartida em `interna:demo:abertura`. Se a soma dos lançamentos de uma conta não bater com o saldo do arquivo, grava uma operação `migracao` de acerto com a diferença e avisa no log. Idempotente (usa o `id` do lançamento como chave). | backend                   | depois de importar, saldo de cada conta igual ao do arquivo; R-07 e R-08 verdes                                           |
| **F4** | Tokens de serviço e cabeçalhos (`X-Parceiro`, `X-Ator`, `X-Canal`, `Idempotency-Key`) no `clienteHttp` do BFF; `traduzirErro()` com os códigos novos; `CORE_AUTENTICACAO=exigir`                                                                                                                                                                                                                                                                                 | backend                   | testes do BFF verdes; chamada sem token → `401`                                                                           |
| **F5** | Ligar `CORE_ARMAZENAMENTO=postgres` no ambiente de demonstração                                                                                                                                                                                                                                                                                                                                                                                                  | backend + Tide (ambiente) | IB e retaguarda funcionando igual, com os testes de navegador verdes                                                      |
| **F6** | Tirar o apelido `/core/...` sem versão                                                                                                                                                                                                                                                                                                                                                                                                                           | backend                   | nenhuma chamada ao apelido no log por uma semana                                                                          |

**Como voltar atrás:** até F4, cada etapa é só código novo ao lado do antigo. Em F5, `CORE_ARMAZENAMENTO=arquivo` volta ao arquivo (os dados gravados no Postgres ficam lá, sem perda). F6 só depois de F5 estável.

### 10.3 O que o IB e o BFF precisam fazer

- **IB (front web) e app:** nada nesta fundação. O front já manda um id por transferência; o BFF passa a enviá-lo também como `Idempotency-Key`.
- **BFF:** F4 acima. Em `503 tente_novamente`, o BFF **não repete sozinho** (o front repete com a mesma chave, sem risco de duplicar).
- **Retaguarda:** nada até o BFF da retaguarda existir; o ajuste passa a precisar de chave quando o BFF da retaguarda entrar (ele gera).

### 10.4 Organização do código do core (proposta)

```
apps/core/
  migracoes/0001_fundacao.sql
  src/
    servidor.ts          roteia pelo rotasCoreV1; autentica; formata erro; log
    dinheiro.ts          Centavos, somar, subtrair, arredondar (R-01 a R-03)
    idempotencia.ts      resumo canônico; consulta e gravação (6.2)
    razao.ts             roteiro da 6.1: travar, conferir, lançar (partidas dobradas)
    trilha.ts            gravar, selar, conferir (9)
    configuracao.ts      ler, validar, cache (8)
    repositorio.ts       interface RepositorioCore + doParceiro
    repositorio-arquivo.ts
    repositorio-postgres.ts
    semente.ts
```

Dependências novas que o cartão F2 vai pedir (decisão do Tide, porque mexe em `package.json`): ver D-01.

---

## 11. Casos de teste

Formato **Dado / Quando / Então**. "[PG]" = exige Postgres (F2); os outros rodam também no repositório em arquivo. A suíte do repositório é **a mesma** para as duas implementações.

### Dinheiro

- **T-01.** **Dado** uma transferência com `valorCentavos: 10.5`, **quando** chega ao core, **então** `400 entrada_invalida` com `detalhes[0].campo = 'valorCentavos'` e nada gravado.
- **T-02.** **Dado** `valorCentavos: 0` ou negativo, **quando** chega, **então** `400 entrada_invalida`.
- **T-03.** **Dado** `valorCentavos: 9007199254740992` (acima do inteiro seguro), **quando** chega, **então** `400 entrada_invalida`.
- **T-04.** **Dado** uma conta com saldo `9007199254740990` e um crédito de `10`, **quando** o core soma, **então** `422 saldo_invalido` e o saldo não muda.
- **T-05.** **Dado** R$ 100,00 rateados em 3, **quando** `ratear(10000, 3)`, **então** `[3334, 3333, 3333]`, soma `10000`.
- **T-06.** **Dado** 2,5% sobre `12345` centavos (`308,625`), **quando** arredonda, **então** `309` (o mais perto). **Dado** 2% sobre `25` centavos (`0,5` exato), **então** `0` (par). **Dado** 2% sobre `75` centavos (`1,5` exato), **então** `2` (par).
- **T-07.** [PG] **Dado** um `bigint` no banco acima de `Number.MAX_SAFE_INTEGER` (inserido à mão no teste), **quando** o core lê, **então** erro `500 erro_interno` e log `erro`; nunca devolve número arredondado.

### Lançamentos e partidas dobradas

- **T-08.** **Dado** A com 1000 e B com 0, **quando** transfere 300 de A para B, **então** `201`; A = 700, B = 300; dois lançamentos com a mesma `operacao_id`, somando 0; `saldo_apos` 700 e 300; `versao` de cada conta +1.
- **T-09.** **Dado** um ajuste a crédito de 500 em A, **quando** efetiva, **então** há um lançamento +500 em A e um −500 em `interna:{parceiro}:ajustes`; soma dos saldos do parceiro continua 0.
- **T-10.** **Dado** qualquer sequência de operações da suíte, **quando** termina, **então** para toda conta `saldo = soma(lançamentos)` e `versao = quantidade`, e para todo parceiro a soma dos saldos = 0.
- **T-11.** **Dado** A com 100, **quando** transfere 101, **então** `422 saldo_insuficiente`; nada gravado em `operacao`, `lancamento` ou saldo; a recusa está na idempotência e na trilha (`operacao.recusar`).
- **T-12.** [PG] **Dado** o papel `core_app`, **quando** tenta `UPDATE core.lancamento` ou `DELETE` em qualquer tabela, **então** o banco recusa (`permission denied`).
- **T-13.** **Dado** uma transferência de 300 de A para B, **quando** a retaguarda estorna com motivo, **então** nova operação `estorno` com `estorno_de` apontando a original, +300 em A e −300 em B; a original continua igual.
- **T-14.** **Dado** a operação já estornada, **quando** estorna de novo, **então** `409 ja_estornada`.
- **T-15.** **Dado** uma operação de estorno, **quando** pede o estorno dela, **então** `422 estorno_invalido`.
- **T-16.** **Dado** que B já gastou o que recebeu (saldo 0), **quando** estorna a transferência para B, **então** `422 saldo_insuficiente` e nada gravado.
- **T-17.** **Dado** contas A (parceiro 1) e C (parceiro 2), **quando** o BFF pede, com `X-Parceiro: 1`, transferência de A para C, **então** `404 conta_inexistente`, com corpo igual ao de uma conta inventada.
- **T-18.** **Dado** uma efetivação às 23h30 de 31/12 em São Paulo (02h30 UTC de 01/01), **quando** grava, **então** `data_contabil = 31/12`.

### Idempotência

- **T-19.** **Dado** uma transferência com chave K efetivada, **quando** o mesmo pedido chega com K, **então** mesma resposta e mesmo status (`201`), `Idempotent-Replayed: true`, e só um par de lançamentos existe.
- **T-20.** **Dado** chave K usada numa transferência de 300, **quando** chega outra de 400 com K, **então** `409 chave_em_uso` e nada gravado.
- **T-21.** **Dado** chave K usada por um ator, **quando** outro ator usa K com o mesmo corpo, **então** `409 chave_em_uso` (o ator faz parte do resumo).
- **T-22.** **Dado** a mesma chave K em `transferencias.criar` e em `admin.ajustes.criar`, **quando** as duas chegam, **então** as duas executam (escopos diferentes).
- **T-23.** **Dado** dois pedidos iguais com K **ao mesmo tempo**, **quando** os dois rodam, **então** exatamente uma operação existe e as duas respostas são iguais. [PG] com duas conexões reais; em arquivo, com `Promise.all`.
- **T-24.** **Dado** chave K que terminou em `422 saldo_insuficiente`, **quando** o mesmo pedido chega de novo com K **depois** de a conta receber saldo, **então** continua `422` (resposta guardada); com chave nova, executa.
- **T-25.** **Dado** chave K cujo pedido falhou com `503 tente_novamente`, **quando** repete com K, **então** executa normalmente.
- **T-26.** **Dado** uma escrita sem `Idempotency-Key` (e sem `idempotencia` no corpo, no caso da transferência), **quando** chega, **então** `400 idempotencia_ausente`.
- **T-27.** **Dado** uma transferência com `idempotencia: K1` no corpo e `Idempotency-Key: K2`, **quando** chega, **então** `400 entrada_invalida`.
- **T-28.** **Dado** o pedido com espaços nas pontas da descrição, **quando** repetido sem os espaços com a mesma chave, **então** é tratado como igual (resumo sobre o pedido normalizado).

### Concorrência

- **T-29.** [PG] **Dado** A com 1000, **quando** 20 débitos de 100 com chaves diferentes chegam ao mesmo tempo, **então** exatamente 10 dão `201`, 10 dão `422 saldo_insuficiente`, e A termina em 0.
- **T-30.** [PG] **Dado** A e B com saldo, **quando** 50 transferências A→B e 50 B→A rodam ao mesmo tempo, **então** nenhuma falha por impasse visível ao chamador (no máximo `503 tente_novamente`, nunca `500`), e R-07 e R-08 valem no fim.
- **T-31.** [PG] **Dado** uma transação de teste segurando a trava de A por 3 s, **quando** chega um débito em A, **então** `503 tente_novamente` com `Retry-After: 1` em cerca de 2 s.
- **T-32.** [PG] **Dado** um defeito simulado que grava lançamento sem travar a conta, **quando** dois gravam a mesma `versao_conta`, **então** o segundo falha pela unicidade e nada fica inconsistente.

### Erros e autenticação

- **T-33.** **Dado** qualquer erro, **quando** o core responde, **então** o corpo passa em `erroCoreSchema`, traz `requisicao` igual ao cabeçalho `X-Requisicao`, e não contém SQL, pilha ou nome de tabela.
- **T-34.** **Dado** um erro inesperado (repositório lança `Error`), **quando** responde, **então** `500 erro_interno` com a mensagem genérica, e o log técnico tem a pilha com o mesmo `requisicao`.
- **T-35.** **Dado** um pedido sem `Authorization` ou com token errado, **quando** chega (modo `exigir`), **então** `401 nao_autenticado` com o mesmo corpo nos dois casos.
- **T-36.** **Dado** o token do BFF dos clientes, **quando** chama `/core/v1/admin/ajustes`, **então** `401 nao_autenticado` e trilha `seguranca.recusa`.
- **T-37.** **Dado** o BFF da retaguarda lendo `/core/v1/contas/{c}/lancamentos` sem `X-Motivo`, **quando** chega, **então** `400 entrada_invalida`; com motivo, `200` e trilha `acesso_dado_cliente` com o motivo.
- **T-38.** **Dado** um corpo de transferência com `executadoPor` ou `usuario`, **quando** chega, **então** `400 entrada_invalida` (schemas estritos).
- **T-39.** **Dado** `CORE_AMBIENTE` diferente de `demo`, **quando** chama `/admin/semente` ou `/admin/boletos/{id}/compensar`, **então** `404 nao_encontrado`.
- **T-40.** **Dado** uma rota que não está em `rotasCoreV1`, **quando** chamada, **então** `404 nao_encontrado`; e um teste lista as rotas do servidor e falha se alguma não estiver no registro.

### Auditoria

- **T-41.** **Dado** uma transferência, **quando** efetiva, **então** há uma linha `operacao.efetivar` na trilha com ator, canal e `requisicao`; **e dado** que o `INSERT` da trilha falha (simulado), **então** a transferência inteira é desfeita.
- **T-42.** **Dado** a trilha selada, **quando** uma linha é alterada à mão (como dono, no teste) e a conferência roda, **então** ela acusa o lote do selo quebrado. [PG]
- **T-43.** **Dado** qualquer linha da trilha ou de `operacao.pedido`, **quando** procurada por CPF, senha, token ou `Authorization`, **então** não aparecem.
- **T-44.** **Dado** o log técnico de uma suíte inteira, **quando** procurado por corpo de pedido, token ou motivo, **então** não aparecem.

### Configuração por parceiro

- **T-45.** **Dado** a configuração versão 3, **quando** a retaguarda envia `versaoAtual: 2`, **então** `409 conflito_versao` e nada gravado.
- **T-46.** **Dado** `produtos` sem `transferencias`, **quando** o BFF pede transferência, **então** `403 produto_indisponivel` e nada gravado.
- **T-47.** **Dado** `valorMaximoOperacaoCentavos: 100000`, **quando** chega transferência de `100001`, **então** `422 valor_acima_do_limite`; de `100000`, `201`.
- **T-48.** **Dado** um parceiro sem configuração, **quando** o BFF chama qualquer rota, **então** `404 parceiro_indisponivel`.
- **T-49.** **Dado** um parceiro suspenso, **quando** o BFF dos clientes chama, **então** `404 parceiro_indisponivel`; **quando** a retaguarda lê com motivo, **então** `200`.
- **T-50.** **Dado** uma configuração com campo desconhecido ou `canais: []`, **quando** enviada, **então** `400 entrada_invalida`.

### Contrato e migração

- **T-51.** **Dado** um schema do registro alterado sem gerar o OpenAPI, **quando** `npm run check` roda, **então** o teste de deriva falha.
- **T-52.** **Dado** o servidor do core, **quando** cada rota do registro é chamada com um pedido válido de exemplo, **então** a resposta passa no schema de resposta declarado (teste de conformidade com o próprio contrato).
- **T-53.** **Dado** os testes atuais de `apps/core/src/servidor.test.ts` e `apps/bff/src/servidor.test.ts`, **quando** rodam depois de F1, **então** passam sem mudar nenhuma asserção, salvo `200`→`201` nas escritas, se algum teste conferir o status exato.
- **T-54.** **Dado** um `core.json` de hoje, **quando** o importador F3 roda duas vezes, **então** cada conta tem no Postgres o mesmo saldo do arquivo, sem duplicação, e R-07 e R-08 valem.
- **T-55.** **Dado** uma chamada a `/core/contas/atlas` (sem versão), **quando** feita entre F1 e F6, **então** responde igual a `/core/v1/contas/atlas`.

---

## 12. Dúvidas em aberto

Nenhuma bloqueia F0 e F1. Cada uma traz a recomendação; até o Tide responder, os devs seguem a recomendação.

- **D-01 [aberto] Dependências novas do core.** O F2 precisa de um driver de Postgres. **Recomendação:** `pg` (node-postgres), maduro e sem dependências pesadas; migrações com executor próprio de ~50 linhas, sem biblioteca. Quem decide: Tide (mexe em `package.json`).
- **D-02 [aberto] Políticas de linha (RLS) no Supabase** (QA.1 da ADR-001). **Recomendação:** ligar RLS por `parceiro_id` junto com o SDD-01, com `SET LOCAL app.parceiro_id` na transação; nesta fundação, só o repositório escopado (opção A). É configuração no banco; precisa do ok do Tide como exceção a "sem regras no banco".
- **D-03 [aberto] `CHECK` no banco conta como "regra no banco"?** A decisão de 14/12 proíbe funções e gatilhos. **Recomendação:** permitir `CHECK` simples de integridade (P1), como o saldo não negativo da conta de cliente e o valor diferente de zero, porque é a última linha de defesa do dinheiro; a regra continua escrita e testada no core.
- **D-04 [aberto] Prazo de guarda e alcance da trilha.** A H14.13 deixou "por quanto tempo guardar" para a SDD; o RN-25 não diz se leituras do cliente entram. **Recomendação:** guardar trilha e lançamentos **por no mínimo 10 anos**, sem apagar nada até o jurídico dizer o prazo legal; leituras do cliente no IB ficam só no log técnico (30 dias), e leituras da Sinergia sempre na trilha. Quem confirma: Tide com o jurídico.
- **D-05 [aberto] Regra de arredondamento.** **Recomendação:** metade para o par (ABNT NBR 5891) em toda conta com fração (R-03). Se o Tide preferir "metade para cima" (mais intuitiva no comprovante), muda uma função e os testes T-06.
- **D-06 [aberto] Fuso por parceiro.** O config prevê `fuso`, mas a v1 aceita só `America/Sao_Paulo`. **Recomendação:** manter assim até haver parceiro fora do horário de Brasília.
- **D-07 [aberto] Prazo das chaves de idempotência.** **Recomendação:** guardar sem prazo (como o resto, P4); a chave serve também de prova de que o pedido foi recebido.
- **D-08 [aberto] Saldo visível** (Q14.14, aberta no E14). `GET /contas/{conta}` devolve o saldo junto. **Recomendação:** até o Tide responder, quem tem Extrato › Visualizar vê o saldo; o BFF corta o campo se a regra mudar, sem mudar o core.
- **D-09 [aberto] Papéis da retaguarda para ajuste e estorno.** O handoff não diz quem na Sinergia pode ajustar saldo ou estornar. **Recomendação:** ajuste e estorno pedem um papel próprio ("operação financeira"), e acima de um valor configurável passam pelo workflow de aprovação (X9) com um segundo aprovador.
- **D-10 [aberto] Hospedagem do core e da rede interna.** Onde o core roda define mTLS ou rede privada (6.5). **Recomendação:** mesma região do Supabase, core sem endereço público, token de serviço já na F4 e mTLS quando a hospedagem for escolhida.
- **D-11 [aberto] Postgres nos testes automáticos.** Os testes [PG] precisam de um Postgres no CI e na máquina do dev. **Recomendação:** contêiner de serviço `postgres` no GitHub Actions e Supabase CLI (ou Docker) local; os testes [PG] pulam com aviso quando `CORE_TESTE_DATABASE_URL` não existe. Mexe em `.github/`: decisão do Tide e cartão de devops.
- **D-12 [aberto] Histórico atual na importação (F3).** Os lançamentos de hoje não têm contrapartida, e uma TEF antiga aparece como dois lançamentos soltos. **Recomendação:** o desenho da F3 (cada lançamento antigo vira uma operação `migracao` com contrapartida em `interna:demo:abertura`), que mantém R-07 e R-08 sem inventar ligação entre lançamentos antigos. Como é dado de demonstração, a alternativa é descartar o histórico e recomeçar pela semente nova; só vale se o Tide não precisar do histórico de hoje.
