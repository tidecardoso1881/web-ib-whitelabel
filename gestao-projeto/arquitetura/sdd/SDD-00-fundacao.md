# SDD-00 · Fundação do core

**Situação:** proposta do arquiteto, para os devs de backend · **Data:** 18/12/2026, alinhado com os outros SDDs em 19/12/2026 (P66, seção 13) · **Cartão:** P44-SDD-00 · **Próximos:** SDD-01 (multi-tenant e identidade), SDD-02 (permissões), SDD-03 (contas e extrato), SDD-04 (transferências e aprovações), SDD-05 (Pix).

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

O core **não tem usuário final**. Só três chamadores existem, cada um com um token de serviço próprio (seção 6.5 e R-21). O terceiro, o servidor do CMS, entrou no alinhamento de 19/12 (SDD-08 D-03, SDD-B4; ver D-13):

| Chamador                                                                     | Token                   | Rotas permitidas                                                                                      | Quem ele representa                                                       |
| ---------------------------------------------------------------------------- | ----------------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| BFF (IB web e app)                                                           | `CORE_TOKEN_BFF`        | `/core/v1/*`, menos `/core/v1/admin/*`                                                                | o vínculo da sessão (pessoa numa conta); canal web ou app                 |
| BFF da retaguarda                                                            | `CORE_TOKEN_RETAGUARDA` | `/core/v1/admin/*` e as leituras de `/core/v1/*`                                                      | o operador da Sinergia, sempre com motivo nas leituras de dado de cliente |
| Servidor do CMS (BFF do CMS, SDD-B4)                                         | `CORE_TOKEN_CMS`        | `/core/v1/cms/*` e, em `/core/v1/admin/*`, só as rotas de aprovação que o SDD-08 R-19 libera para ele | o operador da Sinergia logado no CMS; nunca dado de cliente do IB         |
| Sistema (tarefas internas do core: selagem da trilha, conferência de saldos) | não usa HTTP            | —                                                                                                     | `sistema`                                                                 |

Decisão do Tide de 18/12: um BFF só para web e app, com no máximo um atributo que diferencie os dois. Esse atributo é o cabeçalho `X-Canal: web | app`, que o core **só grava** na trilha e nos lançamentos; nenhuma regra do core muda por canal.

### 2.2 Quem decide a permissão

Segue a ADR-001 (seção 3.3), confirmado pela X5 do Tide ("a permissão mora no core"): as permissões são **dados do core**; o **BFF confere em toda rota** antes de chamar; o **core confere de novo nas escritas**, com o ator recebido do BFF. O detalhe (catálogo, `pode()`, alçada) é do SDD-02. Esta fundação só garante que **toda escrita chega com ator** e que o core recusa escrita sem ator (`401 nao_autenticado`).

### 2.3 Operações desta fundação e a caixa da matriz

As áreas e caixas vêm da RN-31 (E14). Onde a área não existe na matriz, está escrito quem pode.

| Operação do core                                | Área e caixa (IB)                                                   | Retaguarda                                                                      |
| ----------------------------------------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `GET /core/v1/contas/{conta}` (dados e saldo)   | Extrato › Visualizar (saldo: ver [aberto] Q14.14, D-08)             | Operador da Sinergia, com motivo (Q14.6, d)                                     |
| `GET /core/v1/contas/{conta}/lancamentos`       | Extrato › Visualizar                                                | Operador da Sinergia, com motivo                                                |
| `POST /core/v1/transferencias`                  | Transacional (PIX, TED, TEF e pagamentos) › Incluir/alterar/excluir | não opera em nome do cliente                                                    |
| `POST /core/v1/admin/ajustes`                   | não existe no IB                                                    | Operador da Sinergia; papel: ver [aberto] D-09                                  |
| `POST /core/v1/admin/boletos/{id}/compensar`    | não existe no IB (é simulação de evento externo)                    | Operador da Sinergia; só fora de produção                                       |
| `POST /core/v1/admin/estornos`                  | não existe no IB                                                    | Operador da Sinergia; papel: D-09                                               |
| `GET /core/v1/admin/parceiros/{p}/configuracao` | não existe no IB                                                    | Operador da Sinergia em Parametrizações (X1)                                    |
| gravar nova versão da configuração              | não existe no IB                                                    | só pelo aplicador do SDD-08 (`parceiro.configuracao.alterar`), sem rota própria |
| `POST /core/v1/admin/semente`                   | não existe no IB                                                    | só com `CORE_AMBIENTE=demo`                                                     |
| `GET /core/v1/openapi.json`                     | sem permissão (documento técnico, sem dado)                         | idem                                                                            |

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

| Coluna          | Tipo          | Regra                                                                                            |
| --------------- | ------------- | ------------------------------------------------------------------------------------------------ |
| `seq`           | `bigint`      | PK, `GENERATED ALWAYS AS IDENTITY`                                                               |
| `id`            | `text`        | UQ                                                                                               |
| `parceiro_id`   | `text`        | nulo só para ações da plataforma (ex.: criar parceiro)                                           |
| `conta_id`      | `text`        | nulo                                                                                             |
| `ator_tipo`     | `text`        | `NOT NULL`: `vinculo`, `pessoa`, `operador`, `publico`, `sistema` (lista única em 4.1, `X-Ator`) |
| `ator_id`       | `text`        | `NOT NULL`                                                                                       |
| `acao`          | `text`        | `NOT NULL` (catálogo na seção 9.2)                                                               |
| `alvo_tipo`     | `text`        | `NOT NULL`                                                                                       |
| `alvo_id`       | `text`        | `NOT NULL`                                                                                       |
| `antes`         | `jsonb`       | só campos que mudaram, sem dado sensível                                                         |
| `depois`        | `jsonb`       | idem                                                                                             |
| `motivo`        | `text`        | obrigatório quando `ator_tipo = 'operador'` (Q14.6, d)                                           |
| `canal`         | `text`        | nulo                                                                                             |
| `ip`            | `text`        | nulo; o BFF repassa                                                                              |
| `requisicao_id` | `text`        | `NOT NULL`                                                                                       |
| `quando`        | `timestamptz` | `NOT NULL DEFAULT now()`                                                                         |

Índices: (`parceiro_id`, `quando` desc); (`conta_id`, `quando` desc); (`ator_id`, `quando` desc). Só `INSERT`.

Colunas acrescentadas por outros SDDs (alinhamento de 19/12), todas nulas: `acesso_id`, `categoria_motivo` e `dispositivo` (SDD-10, 3.1, com o `CHECK` de `ator_tipo` e o do motivo); `solicitacao_id` (SDD-08, 3.9). A migração de cada SDD acrescenta as suas; a definição completa da tabela é a do SDD-10, 3.1, somada à coluna do SDD-08.

#### `core.trilha_selo`

| Coluna      | Tipo          | Regra                                                       |
| ----------- | ------------- | ----------------------------------------------------------- |
| `ate_seq`   | `bigint`      | PK; último `trilha.seq` coberto                             |
| `hash`      | `text`        | `NOT NULL`; SHA-256(hash do selo anterior + linhas do lote) |
| `selado_em` | `timestamptz` | `NOT NULL DEFAULT now()`                                    |

Só `INSERT`. Ver 9.3. O SDD-10 (3.3 e 3.5) acrescenta `anterior_ate_seq` (`NOT NULL`, UQ) e `linhas` (`NOT NULL`, maior que zero), e a tabela `trilha_conferencia`; como a selagem só começa na etapa L1 do SDD-10, a migração `0001_fundacao` **já cria** `trilha_selo` com essas duas colunas, para não precisar alterá-la depois.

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
- **Formato:** JSON UTF-8, `Content-Type: application/json` obrigatório em corpo não vazio. Resposta sempre com `Cache-Control: no-store`.
- **Limite de corpo:** 16 KB por padrão (como hoje). Rota que precisa de mais declara `limiteCorpo` na sua entrada do `rotasCoreV1` (4.3); o servidor lê o limite do registro, nunca de uma lista no código. Exceções aprovadas no alinhamento de 19/12: `PUT /core/v1/cms/parceiros/{p}/rascunho` 64 KB e `POST /core/v1/cms/parceiros/{p}/imagens` 3 MB (SDD-B4). (A exceção de 9 MB para `POST /core/v1/comercial/pedidos` saiu em 19/12: o Comercial não fala com o core, SDD-B2.) Corpo acima do limite: `413 corpo_grande_demais` (7.2), sem ler o resto. Os BFFs têm limites próprios para o que recebem do front (o B3 aceita 64 KB no lote; o B4, 2 MB de imagem binária) e traduzem o `413` para o seu catálogo.
- **Dinheiro:** campos terminam em `Centavos` e são inteiros JSON (R-01). O nome `saldo` e `valor` do contrato atual continuam na v1 por compatibilidade, sempre em centavos.
- **Cabeçalhos de entrada:**

| Cabeçalho            | Obrigatório                                                        | Uso                                                                                                                                                                                                                                                                                                                        |
| -------------------- | ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Authorization`      | sempre                                                             | `Bearer <token de serviço>` (6.5)                                                                                                                                                                                                                                                                                          |
| `X-Parceiro`         | sempre, menos `openapi.json`                                       | parceiro do pedido; o repositório é escopado por ele (P5)                                                                                                                                                                                                                                                                  |
| `X-Ator`             | toda escrita; leituras da retaguarda                               | `vinculo:<id>`, `pessoa:<id>` (SDD-01), `operador:<id>`, `publico:<linkId>` (SDD-07). Não há ator do Comercial (`visitante:anonimo` saiu em 19/12: o Comercial não fala com o core, SDD-B2). `sistema` nunca vem por HTTP; sistemas externos simulados (SPI, DICT) gravam `sistema` com `ator_id` `spi` ou `dict` (SDD-05) |
| `X-Sessao`           | rotas do BFF dos clientes que dependem de sessão                   | token opaco da sessão do **cliente** (SDD-01, R-13); o core confere a sessão e tira dela o ator                                                                                                                                                                                                                            |
| `X-Sessao-Operador`  | rotas do BFF da retaguarda e do CMS                                | sessão do **operador** da Sinergia (SDD-B3, SDD-B4); o core confere e tira dela o `operador:<id>`                                                                                                                                                                                                                          |
| `X-Motivo`           | dado de cliente pelo BFF da retaguarda (regras do SDD-10, seção 5) | Q14.6 d; 10 a 500 caracteres, sem CPF nem CNPJ (SDD-10 R-08), codificado em URI. Em leitura pode ser trocado por `X-Acesso`; em escrita sobre dado de cliente é sempre exigido                                                                                                                                             |
| `X-Categoria-Motivo` | junto com `X-Motivo` avulso                                        | enum do SDD-10, 3.2                                                                                                                                                                                                                                                                                                        |
| `X-Acesso`           | leitura de dado de cliente pela retaguarda, no lugar de `X-Motivo` | id do acesso aberto (SDD-10, 4.1 e R-03)                                                                                                                                                                                                                                                                                   |
| `X-Canal`            | chamadas do BFF                                                    | `web` ou `app` (decisão de 18/12)                                                                                                                                                                                                                                                                                          |
| `X-Requisicao`       | não; o core gera se faltar                                         | id de correlação; volta na resposta                                                                                                                                                                                                                                                                                        |
| `X-Ip-Origem`        | não                                                                | IP do cliente final, para a trilha                                                                                                                                                                                                                                                                                         |
| `X-Dispositivo`      | não                                                                | até 200 caracteres: o identificador do aparelho quando o BFF o conhece (app; exigido pelo SDD-05 no Pix, RN-PIX-95); senão, o resumo do agente do navegador (SDD-10). Vai para a coluna `trilha.dispositivo`                                                                                                               |
| `Idempotency-Key`    | **toda escrita** (`POST`, `PUT`, `PATCH`)                          | seção 6.2                                                                                                                                                                                                                                                                                                                  |

Esta tabela é a **lista única** de cabeçalhos entre BFF e core (alinhamento de 19/12). Cabeçalho que não está aqui não é lido pelo core; SDD que precisar de outro o acrescenta aqui. `X-Parceiro-Filtro` (SDD-B3) é só entre a tela e o BFF e não chega ao core.

- **Cabeçalhos de saída:** `X-Requisicao` sempre; `Idempotent-Replayed: true` quando a resposta veio da tabela `idempotencia`; `Retry-After` em 503.

### 4.2 Rotas

Os schemas citados existem hoje em `packages/contratos/src/core-contas.ts`, `core-boletos.ts` e `comum.ts`. "Proposta" quer dizer schema novo, descrito em 4.3, que o arquiteto cria num cartão próprio.

| Método e rota                                         | Pedido                                             | Resposta 2xx                                      | Erros possíveis (seção 7)                                                          | Hoje                                                                                                                                                                    |
| ----------------------------------------------------- | -------------------------------------------------- | ------------------------------------------------- | ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /core/v1/contas/{conta}`                         | caminho: `identificadorSchema`                     | `200` `contaCoreSchema`                           | 401, 404 `conta_inexistente`                                                       | `GET /core/contas/{id}`                                                                                                                                                 |
| `GET /core/v1/contas/{conta}/lancamentos?de&ate`      | consulta: `periodoCoreSchema`                      | `200` `lancamentoCoreSchema[]`                    | 400 `entrada_invalida`, 401, 404                                                   | idem, sem `/v1`                                                                                                                                                         |
| `POST /core/v1/transferencias`                        | `transferenciaCoreSchema`                          | `201` `comprovanteCoreSchema`                     | 400, 401, 404, 409 `chave_em_uso`, 422 `saldo_insuficiente`, `saldo_invalido`, 503 | `POST /core/transferencias`                                                                                                                                             |
| `POST /core/v1/estornos` (só admin na v1, ver abaixo) | proposta `estornoCoreSchema`                       | `201` proposta `operacaoCoreSchema`               | 400, 401, 404, 409 `ja_estornada`, 422 `saldo_insuficiente`                        | não existe                                                                                                                                                              |
| `GET /core/v1/admin/contas`                           | —                                                  | `200` `contaCoreSchema[]`                         | 401                                                                                | `GET /core/admin/contas`                                                                                                                                                |
| `POST /core/v1/admin/ajustes`                         | `ajusteCoreSchema`                                 | `201` `lancamentoCoreSchema`                      | 400, 401, 404, 409, 422, 503                                                       | `POST /core/admin/ajustes` (sem chave)                                                                                                                                  |
| `GET /core/v1/admin/boletos?status`                   | consulta: `boletoCoreSchema.shape.status` opcional | `200` `boletoCoreSchema[]`                        | 400, 401                                                                           | `GET /core/admin/boletos`                                                                                                                                               |
| `POST /core/v1/admin/boletos/{id}/compensar`          | corpo vazio `{}`                                   | `200` `boletoCoreSchema`                          | 401, 404 `boleto_inexistente`, 409 `boleto_cancelado`, 503                         | idem, sem `/v1`                                                                                                                                                         |
| `POST /core/v1/admin/estornos`                        | proposta `estornoCoreSchema`                       | `201` proposta `operacaoCoreSchema`               | 400, 401, 404, 409 `ja_estornada`, 422                                             | não existe                                                                                                                                                              |
| `GET /core/v1/admin/parceiros/{p}/configuracao`       | —                                                  | `200` proposta `configuracaoParceiroVersaoSchema` | 401, 404                                                                           | não existe                                                                                                                                                              |
| ~~`POST /core/v1/admin/parceiros/{p}/configuracao`~~  | —                                                  | —                                                 | —                                                                                  | **fora do registro** (19/12): a nova versão é gravada pelo aplicador do SDD-08 (`parceiro.configuracao.alterar`), com `novaConfiguracaoParceiroSchema` e a regra de 6.3 |
| `POST /core/v1/admin/semente`                         | `{}`                                               | `200` `{ restaurada: true }`                      | 401, 404 (fora de `demo`)                                                          | `POST /core/admin/semente`                                                                                                                                              |
| `GET /core/v1/saude`                                  | —                                                  | `200` `{ ok: true, banco: 'ok' }`                 | 503                                                                                | não existe                                                                                                                                                              |
| `GET /core/v1/openapi.json`                           | —                                                  | `200` documento OpenAPI 3.1                       | —                                                                                  | não existe                                                                                                                                                              |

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

Cada entrada do `rotasCoreV1` ganha também (alinhamento de 19/12): `limiteCorpo` (bytes; padrão 16 KB, 4.1), `tokens` (quais dos três tokens de 2.1 podem chamar; substitui o booleano `admin`), `dadoCliente` e `alvo` (SDD-10, 4.4) e `escopo` (nome da idempotência, igual ao `id` salvo indicação, SDD-B2). Rota governada pelo workflow (SDD-08, 4.2) **não** entra no registro.

#### 4.3.1 Lista completa para a F0 e para as etapas de contrato de cada SDD

A F0 cria só `core-fundacao.ts` (acima) e o gerador do OpenAPI. Cada SDD tem a sua etapa zero de contratos, feita pelo arquiteto depois da F0, que acrescenta seu arquivo e suas rotas ao `rotasCoreV1`. Lista conferida em 19/12:

| Arquivo em `packages/contratos/src/`           | SDD e seção | Etapa | Observação do alinhamento                                                                                                                                                                               |
| ---------------------------------------------- | ----------- | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `core-fundacao.ts`                             | SDD-00, 4.3 | F0    | `centavos*`, `chaveIdempotenciaSchema`, `erroCoreSchema` com o catálogo de 7.2 (inclui os códigos de 19/12), `operacaoCoreSchema`, `estornoCoreSchema`, configuração, `rotasCoreV1` com os campos acima |
| `core-identidade.ts`                           | SDD-01, 4.4 | I0    | `X-Ator` aceita `pessoa`; rotas de escrita de parceiro **fora** do registro (aplicador do SDD-08)                                                                                                       |
| `permissoes.ts`                                | SDD-02, 4.4 | Q0    | dado puro, sem servidor                                                                                                                                                                                 |
| `core-extrato.ts`                              | SDD-03, 4.3 | E0    | `tipoBloqueioSchema` com `cautelar_pix` (SDD-05); tarifa com `origemBoleto` (SDD-07)                                                                                                                    |
| `core-transferencias.ts`                       | SDD-04, 4.4 | T0    | limites com `vigenteDesde` e `resultado: 'agendado'` (SDD-05); início noturno padrão 20 (SDD-04 D4-16)                                                                                                  |
| `core-pix.ts`, `brcode.ts`                     | SDD-05, 4.5 | X0    | —                                                                                                                                                                                                       |
| `codigoBoleto.ts`, `core-pagamentos-boleto.ts` | SDD-06, 4.4 | B0    | `operacaoCoreSchema.tipo` ganha `pagamento_boleto`, `liquidacao_boleto`, `boleto_devolucao`                                                                                                             |
| `core-cobranca.ts`                             | SDD-07, 4.5 | CB0   | —                                                                                                                                                                                                       |
| `core-aprovacao-sinergia.ts`                   | SDD-08, 4.4 | W0    | conteúdo de `cms.*` é `{ versaoCms, resumo }` (SDD-B4 R-17), não a marca inteira                                                                                                                        |
| `core-trilha.ts`                               | SDD-10, 4.6 | L0    | catálogo de ações com as do SDD-05, SDD-06 e SDD-08                                                                                                                                                     |
| `sessao-bff.ts`                                | SDD-B1, 4.6 | —     | erro do BFF com códigos novos em `snake_case` (7.3)                                                                                                                                                     |
| ~~`comercial.ts`~~                             | —           | —     | saiu em 19/12: o contrato do pedido do Monte seu banco mora no próprio `apps/comercial` (SDD-B2 §4.2), não em `packages/contratos`                                                                      |
| `retaguarda.ts`                                | SDD-B3, 4.6 | —     | —                                                                                                                                                                                                       |
| `core-cms.ts`, `cms-verificacao.ts`            | SDD-B4, 4.5 | —     | —                                                                                                                                                                                                       |

Ordem das migrações (o executor aplica por nome; alinhamento de 19/12): `0001_fundacao`, `0002_identidade` (SDD-01), `0003_permissoes` (SDD-02), `0004_contas_extrato` (SDD-03), `0005_transferencias_aprovacoes` (SDD-04), `0006_pix` (SDD-05), `0007_cobranca` (SDD-07), `0008_workflow` (SDD-08), `0009_boleto_dda` (SDD-06), `0010_cms` (SDD-B4), `0011_compliance` (SDD-10). Não há migração do Comercial (`0012_comercial` saiu em 19/12: o Comercial não tem tabela no core, SDD-B2). Arquivos só de demonstração ficam em `migracoes/demo/` com numeração própria.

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
- **R-09.** Débito em conta de cliente nunca passa do **disponível** (saldo menos o bloqueado; regra C-08 do SDD-03, alinhamento de 19/12): `422 saldo_insuficiente`. Sem bloqueio, é o mesmo que "nunca fica negativo". A única exceção é a cobrança de tarifa pelo cobrador assíncrono do SDD-03 (C-18), que nunca passa do disponível e, sem disponível, espera. Limite de cheque especial, se existir um dia, é regra do SDD-03 e muda esta regra explicitamente.
- **R-10.** Uma operação só pode ser estornada uma vez (`409 ja_estornada`); estorno de estorno é recusado (`422 estorno_invalido`). Estorno (e ajuste a débito) que passaria do disponível da conta de cliente é recusado (`422 saldo_insuficiente`); a retaguarda resolve com ajuste.
- **R-11.** Lançamento e operação sempre pertencem ao mesmo parceiro das contas envolvidas; operação entre parceiros diferentes é recusada como `404 conta_inexistente` (não revela que a conta existe em outro parceiro, RN-05).
- **R-12.** Em conta com `situacao = 'ativa'` se lança a crédito e a débito. Os outros estados, e o que cada um aceita por sentido (por exemplo, `bloqueada` aceita crédito e só o débito de tarifa), são do SDD-03, regra C-01, que manda sobre esta.
- **R-13.** Data contábil é a data no fuso do parceiro no momento da efetivação.

**Escrita**

- **R-14.** Toda escrita exige `Idempotency-Key` (6.2) e `X-Ator` (4.1). Sem chave: `400 idempotencia_ausente`. Sem ator: `401 nao_autenticado`.
- **R-15.** O pedido guardado em `operacao.pedido`, `idempotencia.resposta` e `trilha.antes/depois` nunca contém senha, token, CPF aberto, segredo ou imagem.
- **R-16.** Toda escrita grava, **na mesma transação**: a operação, os lançamentos, os novos saldos, a linha de idempotência e a linha da trilha. Se qualquer um falha, nada fica gravado.
- **R-17.** Toda leitura e escrita passa pelo repositório escopado pelo parceiro (`repositorio.doParceiro(id)`); não existe método que consulte sem parceiro, exceto os de `/admin` usados pela retaguarda, que, em dado de cliente, exigem `X-Acesso` ou `X-Motivo` (Q14.6, d; regras do SDD-10, seção 5) e gravam trilha `acesso_dado_cliente`.
- **R-18.** O core recusa qualquer campo de identidade vindo no corpo (`executadoPor`, `usuario`, `perfil`): o ator vem só de cabeçalho posto pelo BFF a partir da sessão (ADR-001, R5): `X-Ator`, ou a sessão que o core confere (`X-Sessao` do cliente, SDD-01; `X-Sessao-Operador` do operador, SDD-B3 e SDD-B4). Se vierem `X-Ator` e uma sessão, têm de apontar o mesmo ator (senão `401 nao_autenticado`).

**Configuração e plataforma**

- **R-19.** Operação de produto desligado na configuração do parceiro é recusada com `403 produto_indisponivel` (ex.: `produtos` sem `transferencias`).
- **R-20.** Operação acima de `limites.valorMaximoOperacaoCentavos` do parceiro é recusada com `422 valor_acima_do_limite`. Alçada por usuário é outra coisa (SDD-02).
- **R-21.** O core só aceita chamadas com token de serviço válido, e cada rota só com os tokens que o `rotasCoreV1` lista (2.1): `/admin` com o da retaguarda, salvo as rotas de aprovação que o SDD-08 R-19 abre ao token do CMS; `/cms` só com o do CMS. O core escuta só na rede interna (hoje `127.0.0.1`).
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
  3. Confere as regras (R-09 a R-12, R-19, R-20; e C-01 e C-08 do SDD-03: situação por sentido e débito até o disponível) com os saldos travados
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
- **Teto de toda transação (alinhamento de 19/12, SDD-10 R-19):** além dos tempos acima, que valem para as escritas de dinheiro, **toda** transação do core (com ou sem dinheiro, inclusive tarefas internas) roda com teto de 60 s: `SET LOCAL transaction_timeout = '60s'` quando o servidor for Postgres 17 ou mais novo; antes disso, `idle_in_transaction_session_timeout = '60s'` na conexão e `statement_timeout` de no máximo 60 s. A selagem da trilha (9.3) depende desse teto. Transação de dinheiro continua com `statement_timeout = '5s'`.
- **Tarefas internas** (cobrador de tarifa do SDD-03 C-18, selagem e conferência do SDD-10, agendamentos do SDD-04 e SDD-05) usam o mesmo roteiro, com ator `sistema` e chave de idempotência derivada do que processam (por exemplo `agendado:{id}:{data}:{tentativa}`).
- **Implementação em arquivo** (hoje): a fila `serializar()` de `repositorioLocal` já serializa tudo numa instância; continua valendo para desenvolvimento e testes rápidos. Ela não serve para mais de um processo; o Postgres é obrigatório quando o core rodar em mais de uma instância.

### 6.2 Chave de idempotência

- **Onde:** cabeçalho `Idempotency-Key` em toda escrita (R-14). Para `POST /transferencias`, também o campo `idempotencia` do corpo (compatibilidade).
- **Quem gera (regra única, alinhamento de 19/12):** a **tela** gera, em todos os fronts que falam com BFF (IB web e app, retaguarda, CMS), uma chave UUID v4 por intenção do usuário (o clique em "Confirmar", "Salvar" ou "Enviar") e reenvia a mesma em toda nova tentativa; o BFF repassa sem trocar. Só a tela sabe que é "a mesma intenção": se o BFF gerasse, um duplo envio pela rede viraria duas operações. Hoje o BFF usa o `id` do pedido de transferência (`apps/bff/src/transferencia.ts`), que já é isso.
- **Exceções (o BFF ou o core geram):** chaves derivadas, calculadas do próprio pedido, quando uma ação da tela vira várias chamadas ao core (orquestrações do SDD-B3 RT-21: `<chave da tela>:<passo>`), quando a chave precisa ser fixa por natureza (SDD-B4: `assistente:{parceiro}`, `imagem:{parceiro}:{resumo}`) ou quando não há tela (tarefas internas do core, 6.1).
- **Chave ausente:** o core responde `400 idempotencia_ausente`; o BFF que recebe escrita da tela sem chave responde ao front o mesmo código, `400 idempotencia_ausente`, sem chamar o core.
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

- **Recusa por estado não fica presa na chave (confirmado em 22/12).** Se a primeira tentativa foi recusada por uma condição que depois mudou (por exemplo `404 parceiro_indisponivel` antes de o parceiro ser habilitado), a mesma chave, depois da mudança, executa normalmente e pode devolver `201`. Já `409` e `422` (como `saldo_insuficiente`) são guardados e se repetem.

- **Guarda:** sem prazo, como tudo no core (P4). A tabela cresce uma linha por escrita; é aceitável no volume previsto. Ver D-07.
- **Por que inserir no fim e não no começo:** a linha de idempotência é gravada no passo 6, na mesma transação, para a tabela continuar só de inclusão. A unicidade da PK resolve a corrida; o custo é uma operação desfeita no caso raro de duas tentativas simultâneas.

### 6.3 Trava otimista na configuração

A nova versão de configuração é gravada pelo aplicador do SDD-08 (`parceiro.configuracao.alterar`; não há rota direta desde 19/12), com `versaoAtual` no conteúdo da solicitação. Se a maior versão gravada for outra, `409 conflito_versao` (alguém mudou antes); no workflow isso aparece como `409 alvo_alterado` na abertura ou deixa a solicitação `desatualizada` (SDD-08). A PK (`parceiro_id`, `versao`) garante isso mesmo em corrida.

### 6.4 Conexão com o Supabase

- O core usa conexão direta ao Postgres (driver `pg`, ver D-01), **não** o cliente REST do Supabase: transação, `FOR UPDATE` e `SET LOCAL` exigem SQL numa conexão.
- No plano gratuito, a conexão direta do Supabase é só IPv6. Em máquina ou rede sem IPv6 (o ZBook e o Vaio, por exemplo), usar o **pooler em modo sessão** (porta 5432 do Supavisor), que aceita IPv4.
- Pool do core: 10 conexões por instância (ajustável por `CORE_DB_POOL`). Usar o pooler do Supabase em **modo sessão** ou conexão direta; em modo transação, desligar instruções preparadas nomeadas.
- `CORE_DATABASE_URL` vem do ambiente e é segredo; nunca aparece em log, erro ou resposta.

### 6.5 Autenticação serviço a serviço

- Três tokens aleatórios de 32 bytes, em variáveis de ambiente (`CORE_TOKEN_BFF`, `CORE_TOKEN_RETAGUARDA`, `CORE_TOKEN_CMS`), comparados com `timingSafeEqual`. O terceiro é a recomendação da D-13; enquanto o Tide não responde, os devs seguem com ele.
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

| HTTP | `erro`                  | Mensagem                                      | Quando                                                                                                                                                            | O BFF traduz para (hoje ou proposta)      |
| ---- | ----------------------- | --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| 400  | `entrada_invalida`      | Confira os dados enviados.                    | schema recusou; tipo de conteúdo errado                                                                                                                           | `400 validacao` (hoje)                    |
| 400  | `idempotencia_ausente`  | Falta a chave de idempotência.                | escrita sem `Idempotency-Key`                                                                                                                                     | `502 indisponivel` (defeito do BFF)       |
| 400  | `motivo_obrigatorio`    | Informe o motivo.                             | falta `X-Motivo` (ou `X-Acesso`, em leitura) onde o SDD-10 exige, ou falta o campo de motivo no corpo de uma escrita que o exige (reprovar, cancelar, isentar...) | `400 motivo_obrigatorio`                  |
| 400  | `motivo_invalido`       | Motivo inválido.                              | motivo com menos de 10 ou mais de 500 caracteres, ou com CPF/CNPJ (SDD-10 R-08); categoria fora do enum                                                           | `400 motivo_invalido`                     |
| 413  | `corpo_grande_demais`   | Os dados enviados são grandes demais.         | corpo acima do `limiteCorpo` da rota (4.1)                                                                                                                        | o código de corpo grande de cada BFF      |
| 401  | `nao_autenticado`       | Acesso não autorizado.                        | token de serviço ou ator ausente ou inválido                                                                                                                      | `502 indisponivel`                        |
| 403  | `sem_permissao`         | Você não tem permissão para esta operação.    | o core reconfere a permissão do ator (SDD-02) e recusa                                                                                                            | `403 sem_permissao` (proposta ADR-001)    |
| 403  | `produto_indisponivel`  | Este serviço não está disponível.             | R-19                                                                                                                                                              | `403 sem_permissao`                       |
| 404  | `nao_encontrado`        | Recurso não encontrado.                       | rota inexistente ou fora do ambiente (R-23)                                                                                                                       | `502 indisponivel`                        |
| 404  | `conta_inexistente`     | Conta não encontrada.                         | conta não existe **ou** é de outro parceiro (R-11)                                                                                                                | `404 nao-encontrado` (hoje)               |
| 404  | `operacao_inexistente`  | Operação não encontrada.                      | estorno de operação que não existe ou é de outro parceiro                                                                                                         | `404 nao-encontrado`                      |
| 404  | `boleto_inexistente`    | Boleto não encontrado.                        | hoje                                                                                                                                                              | —                                         |
| 404  | `parceiro_indisponivel` | Serviço indisponível.                         | R-22                                                                                                                                                              | `404 parceiro_indisponivel` (SDD-01)      |
| 409  | `chave_em_uso`          | Chave já usada em outra operação.             | 6.2                                                                                                                                                               | `409 validacao` (hoje)                    |
| 409  | `ja_estornada`          | Esta operação já foi estornada.               | R-10                                                                                                                                                              | —                                         |
| 409  | `conflito_versao`       | Os dados mudaram. Recarregue e tente de novo. | 6.3                                                                                                                                                               | —                                         |
| 409  | `boleto_cancelado`      | Boleto cancelado.                             | hoje                                                                                                                                                              | —                                         |
| 422  | `saldo_insuficiente`    | Saldo insuficiente.                           | R-09, R-10                                                                                                                                                        | `422 limite` (hoje)                       |
| 422  | `saldo_invalido`        | Saldo acima do limite.                        | R-02                                                                                                                                                              | `422 limite` (hoje)                       |
| 422  | `valor_acima_do_limite` | Valor acima do permitido.                     | R-20                                                                                                                                                              | `422 limite`                              |
| 422  | `estorno_invalido`      | Esta operação não pode ser estornada.         | R-10                                                                                                                                                              | —                                         |
| 422  | `conta_indisponivel`    | Conta indisponível para movimentação.         | R-12                                                                                                                                                              | `422 limite` (a confirmar no SDD-03)      |
| 500  | `erro_interno`          | Falha ao acessar as contas.                   | inesperado (mensagem de hoje)                                                                                                                                     | `502 indisponivel` (hoje)                 |
| 503  | `tente_novamente`       | Serviço ocupado. Tente de novo em instantes.  | trava, impasse, banco fora (6.1)                                                                                                                                  | `503`, e o front repete com a mesma chave |

A mudança `ErroCore.status` hoje aceita só `400 | 404 | 409 | 422`; passa a aceitar os da tabela. O BFF ganha os novos casos em `traduzirErro()` no cartão de migração (10).

Os SDDs de produto acrescentam códigos a este catálogo (cada um na sua seção 7); todos seguem 7.1 e a caixa de 7.3.

### 7.3 Caixa e formato dos códigos (regra única, alinhamento de 19/12)

1. **Todo código de erro é `snake_case`**, no core e nos três BFFs (B1, B3, B4). Hífen não aparece em código novo.
2. **Exceção de compatibilidade, só no BFF do IB (SDD-B1):** os códigos que o IB já consome hoje (`apps/ib/src/servicos/api/bff.ts` e `http.ts`) continuam iguais na v1: `validacao`, `nao-encontrado`, `nao-autorizado`, `limite`, `indisponivel`. São uma lista fechada; nenhum código novo entra nela. A troca para `nao_encontrado` e o fim de `nao-autorizado` (já substituído por `sessao_encerrada` e `sem_permissao`, B1) ficam para um cartão do front-web que muda o enum e as telas que comparam o código, junto com o BFF.
3. **Corpo de erro do BFF para o front:** `{ erro, mensagem, requisicao, campos? }`, com `campos` em lista `[{ campo, problema }]` (como o B3), e `requisicao` sempre presente (vem do `X-Requisicao`). Sem exceção entre os BFFs. (O servidor do Comercial, SDD-B2, não é BFF e tem o próprio formato.)
4. **Mesmo caso, mesmo código** nos BFFs: sessão vencida ou ausente `401 sessao_encerrada` (o core usa `sessao_invalida`, SDD-01, e o BFF traduz); origem do pedido recusada `403 origem_recusada`; core ocupado `503 tente_novamente`; core fora ou defeito `502 indisponivel`; chave ausente `400 idempotencia_ausente`; motivo `400 motivo_obrigatorio` e `400 motivo_invalido`.

---

## 8. Configuração por parceiro

- Fica em `core.parceiro_configuracao`, uma linha por versão (3.2), validada por `configuracaoParceiroSchema` antes de gravar e **de novo ao ler** (se a leitura falhar, o core responde `500` e registra; nunca usa configuração inválida).
- O cadastro do parceiro e a mudança dele passam pelo workflow de aprovação da retaguarda (X9: parceiro novo com três aprovadores em paralelo; dia a dia, diretor comercial). **O core grava só a versão já aprovada**, e quem grava é o aplicador do workflow, dentro do core (SDD-08, 4.2 e R-15; alinhamento de 19/12): não existe rota de escrita da configuração que o BFF da retaguarda possa chamar direto.
- Campos da v1 (proposta 4.3): `fuso`, `banco` (código e agência padrão), `canais` (`web`, `app`; D5 e Q14.12), `produtos` habilitados (D5), `limites.valorMaximoOperacaoCentavos`. Os SDDs seguintes acrescentam campos (versão do schema sobe, campos novos com padrão).
- Marca, cores e textos **não** ficam aqui: são do CMS (X11, D4). O CMS é o dono do conteúdo, mas o **dado** dele (rascunho, versões publicadas, imagens) é guardado no banco do core, em tabelas `cms_*` separadas desta, escritas só pelas rotas `/core/v1/cms/*` do SDD-B4 (alinhamento de 19/12, D-14). Assim o CMS não tem banco próprio nem fala com o Supabase, e a configuração de parceiro continua sem marca.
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

Os SDDs seguintes acrescentam ações (vínculo, permissão, sessão...). O formato da linha é o da tabela 3.2. O **catálogo completo** é o do SDD-10 (8.1), que é a fonte única: ação fora dele não grava (SDD-10 R-12). No alinhamento de 19/12 entraram lá as ações do SDD-05 (Pix), do SDD-06 (boleto e DDA) e do SDD-08 (aprovação). O SDD-10 R-17 também amplia `seguranca.recusa` a leituras e manda o `401` só para o log técnico; vale o SDD-10.

- `antes` e `depois` guardam só os campos que mudaram (ADR-001, 1.4).
- Leitura do IB (cliente vendo o próprio extrato) **não** vai para a trilha; vai só para o log técnico. Ver D-04.

### 9.3 Garantia de que a trilha não muda

1. `core_app` não tem `UPDATE` nem `DELETE` na trilha (3.4).
2. **Selagem em lote** (detalhe no SDD-10, R-18 a R-20, que manda sobre este item): uma tarefa do core roda a cada minuto, sob uma trava consultiva única (`pg_try_advisory_xact_lock`), lê as linhas com `seq` maior que o último selo **e com `quando` de mais de 5 minutos atrás** (janela que, com o teto de 60 s por transação de 6.1, garante que nenhuma transação ainda aberta grave um `seq` menor depois), grava `anterior_ate_seq` e `linhas` no selo, calcula `hash = SHA-256(hash do selo anterior + JSON canônico de cada linha, em ordem de seq)` e grava em `trilha_selo`. É assíncrona de propósito: corrente por linha exigiria travar a trilha inteira (ou por parceiro) em toda escrita.
3. **Conferência diária:** refaz todos os selos e acusa linha alterada, apagada ou buraco em `seq` (um buraco é normal quando uma transação é desfeita; a conferência compara com o selo, não com a sequência). O resultado vai para `trilha_conferencia` (SDD-10, 3.4) e para o log técnico.
4. A mesma tarefa diária confere R-07 e R-08 (saldo = soma; soma por parceiro = 0) e grava o resultado no log técnico com nível `erro` se algo não bater.

### 9.4 Log técnico

- Uma linha JSON por pedido: `quando`, `nivel`, `requisicao`, `parceiro`, `metodo`, `rota` (o padrão, sem ids: `/core/v1/contas/:conta`), `status`, `ms`, `erro`.
- Nunca grava: corpo do pedido, token, `Authorization`, CPF, nome de titular, `X-Motivo`, `CORE_DATABASE_URL`.
- Nível `erro` para todo `5xx` e para falha da conferência; `aviso` para `503 tente_novamente`.

---

## 10. Migração do core simulado (`apps/core`)

### 10.1 O que existe hoje e para onde vai

| Hoje (`apps/core/src`)                                                                      | Vai para                                                                                                                                                                                                                                                                                                                                                     |
| ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `repositorioLocal()`: JSON em `.dados/core.json`, fila `serializar`                         | continua como implementação `arquivo` do `RepositorioCore`, para dev e testes rápidos                                                                                                                                                                                                                                                                        |
| `RepositorioCore` (interface)                                                               | ganha `doParceiro(id)`, `estornar`, `configuracao`; ganha a implementação `repositorioPostgres`                                                                                                                                                                                                                                                              |
| `registrar()` (lança e muda saldo)                                                          | vira o roteiro de 6.1; ganha contrapartida interna (3.3) e `saldo_apos`; recusa débito acima do disponível e conta fora da situação que aceita o sentido (SDD-03, C-01 e C-08; na F1 o bloqueado é sempre zero, então o efeito é o mesmo de hoje)                                                                                                            |
| `transferir` com idempotência comparando o pedido inteiro                                   | idempotência genérica (6.2), igual para toda escrita                                                                                                                                                                                                                                                                                                         |
| `ajustar` sem idempotência                                                                  | exige `Idempotency-Key`                                                                                                                                                                                                                                                                                                                                      |
| `compensar` idempotente pelo estado do boleto                                               | mantém a regra e ganha a chave                                                                                                                                                                                                                                                                                                                               |
| `semente()` e `/admin/semente`                                                              | só em `CORE_AMBIENTE=demo`; semente com parceiro `demo`, contas internas e operação `abertura`                                                                                                                                                                                                                                                               |
| rotas `/core/...` sem versão                                                                | apelido de `/core/v1/...` até o BFF e a retaguarda migrarem; depois `404`                                                                                                                                                                                                                                                                                    |
| sem token                                                                                   | token de serviço; até a etapa F4, ausência de token só gera aviso no log (modo `CORE_AUTENTICACAO=aviso`)                                                                                                                                                                                                                                                    |
| sem motivo                                                                                  | regras de motivo do SDD-10; enquanto `CORE_AUTENTICACAO=aviso` o core não sabe se o pedido vem da retaguarda, então o motivo só passa a ser exigido com `CORE_AUTENTICACAO=exigir` (F4). Depois da F4, `CORE_MOTIVO=aviso` só desliga a exigência **fora de produção** (o core não sobe com `aviso` e `CORE_AMBIENTE=producao`, SDD-10); o padrão é `exigir` |
| retaguarda chama `/core/admin/*` direto pelo proxy do Vite (`apps/retaguarda/src/admin.ts`) | continua até o BFF da retaguarda existir (ADR-001, R15); depois só com token da retaguarda                                                                                                                                                                                                                                                                   |

### 10.2 Etapas

Cada etapa é um cartão, entra sozinha na `develop` com `npm run check` verde e **não muda nada que o IB veja**, salvo onde dito.

| Etapa  | O quê                                                                                                                                                                                                                                                                                                                                                                                                                                                            | Quem                      | Pronto quando                                                                                                             |
| ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| **F0** | Contratos da 4.3 (`core-fundacao.ts`, `rotasCoreV1` com `limiteCorpo`, `tokens`, `dadoCliente`, `alvo` e `escopo`, catálogo de erros de 7.2 com os códigos de 19/12, mudanças compatíveis) e gerador do OpenAPI com teste de deriva; os arquivos dos outros SDDs vêm nas etapas zero de cada um (4.3.1)                                                                                                                                                          | arquiteto                 | `openapi/core.v1.json` gerado; testes do pacote verdes; BFF e IB sem mudança                                              |
| **F1** | Core em arquivo: `Centavos`, partidas dobradas com contas internas na semente, `operacao`/`saldo_apos`, idempotência genérica, estorno, formato de erro novo, `/core/v1` com apelido `/core`, `X-Requisicao`, log técnico, limite de corpo por rota, débito até o disponível (com bloqueado zero)                                                                                                                                                                | backend                   | todos os testes de hoje do core e do BFF passam sem mudança; testes novos da seção 11 (os que não exigem Postgres) verdes |
| **F2** | Migrações SQL em `apps/core/migracoes/0001_fundacao.sql` (tabelas, índices, papéis e privilégios da 3.4; `trilha_selo` já com `anterior_ate_seq` e `linhas`), executor próprio (`migracao_aplicada`), `repositorioPostgres`, teto de 60 s por transação (6.1)                                                                                                                                                                                                    | backend                   | a **mesma suíte de testes do repositório** roda contra arquivo e contra Postgres e passa nas duas                         |
| **F3** | Importador único `core.json` → Postgres: cria o parceiro `demo`, as contas internas e as contas; cada lançamento do arquivo vira uma operação `migracao` com o lançamento original (mesmo `id`, data e textos) e a contrapartida em `interna:demo:abertura`. Se a soma dos lançamentos de uma conta não bater com o saldo do arquivo, grava uma operação `migracao` de acerto com a diferença e avisa no log. Idempotente (usa o `id` do lançamento como chave). | backend                   | depois de importar, saldo de cada conta igual ao do arquivo; R-07 e R-08 verdes                                           |
| **F4** | Tokens de serviço (os três de 6.5) e cabeçalhos (`X-Parceiro`, `X-Ator`, `X-Canal`, `X-Dispositivo`, `Idempotency-Key` repassada da tela) no `clienteHttp` do BFF; `traduzirErro()` com os códigos novos em `snake_case` (7.3); `CORE_AUTENTICACAO=exigir`, e com ele a exigência de motivo do SDD-10                                                                                                                                                            | backend                   | testes do BFF verdes; chamada sem token → `401`                                                                           |
| **F5** | Ligar `CORE_ARMAZENAMENTO=postgres` no ambiente de demonstração                                                                                                                                                                                                                                                                                                                                                                                                  | backend + Tide (ambiente) | IB e retaguarda funcionando igual, com os testes de navegador verdes                                                      |
| **F6** | Tirar o apelido `/core/...` sem versão                                                                                                                                                                                                                                                                                                                                                                                                                           | backend                   | nenhuma chamada ao apelido no log por uma semana                                                                          |

**Conferência de 19/12:** a tabela continua valendo depois do alinhamento; mudaram só o conteúdo de F0 (campos novos do registro e códigos de erro), F1 (limite por rota, débito até o disponível), F2 (`trilha_selo` completa, teto de 60 s) e F4 (três tokens, `X-Dispositivo`, motivo ligado junto com a autenticação). As séries dos outros SDDs (I do SDD-01, Q do SDD-02, E do SDD-03, T do SDD-04, X do SDD-05, B do SDD-06, CB do SDD-07, W do SDD-08, L do SDD-10; a série C do SDD-B2 não depende mais do core) vêm depois da F1 (as de Postgres, depois da F2), e três delas estendem o importador da F3 sem mudá-lo: E4 (campos novos da conta), CB3 (boletos de `core.json`) e X3 (dados de Pix da demonstração). Etapa que precisa do teto de 60 s ou da `trilha_selo` completa (L1) depende da F2.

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
- **T-37.** **Dado** o BFF da retaguarda lendo `/core/v1/contas/{c}/lancamentos` sem `X-Motivo` nem `X-Acesso`, **quando** chega (com `CORE_AUTENTICACAO=exigir`), **então** `400 motivo_obrigatorio`; com motivo de 5 caracteres, `400 motivo_invalido`; com motivo válido, `200` e trilha `acesso_dado_cliente` com o motivo.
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

### Alinhamento de 19/12

- **T-56.** **Dado** uma rota sem `limiteCorpo` e um corpo de 17 KB, **quando** chega, **então** `413 corpo_grande_demais`; **dado** `PUT /core/v1/cms/parceiros/{p}/rascunho` com 60 KB, **então** passa do limite de corpo.
- **T-57.** **Dado** o token do CMS, **quando** chama `/core/v1/admin/ajustes` ou `/core/v1/contas/{c}/lancamentos`, **então** `401 nao_autenticado`; **quando** chama uma rota `/core/v1/cms/*`, **então** é atendido.
- **T-58.** **Dado** o registro `rotasCoreV1`, **quando** um teste procura `POST /core/v1/admin/parceiros/{p}/configuracao` ou as escritas de parceiro do SDD-01, **então** não as encontra (só o aplicador do SDD-08 grava).
- **T-59.** **Dado** uma conta com saldo 1000 e bloqueado 400, **quando** chega um débito de 700, **então** `422 saldo_insuficiente`; de 600, `201`.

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
- **D-13 [aberto] Terceiro token de serviço, do CMS** (segurança; alinhamento de 19/12, vindo do SDD-08 D-03 e do SDD-B4). **Recomendação:** `CORE_TOKEN_CMS` próprio, que só abre `/core/v1/cms/*` e as rotas de aprovação que o SDD-08 R-19 libera, nunca dado de cliente do IB. A alternativa (o CMS usar o token da retaguarda) daria ao servidor do CMS, que fica mais exposto, acesso a todo `/admin`. O texto deste SDD já segue a recomendação. Quem decide: Tide.
- **D-14 [aberto] Dado do CMS no banco do core** (arquitetura com efeito na decisão D4/X11 do Tide; alinhamento de 19/12, vindo do SDD-B4). **Recomendação:** o CMS continua dono da marca e do conteúdo, mas o dado (rascunho, versões, imagens) fica no esquema `core`, em tabelas `cms_*` só do CMS, escritas pelas rotas `/core/v1/cms/*`; o rascunho de um parceiro novo nasce no core quando a Sinergia cadastra o parceiro na retaguarda, a partir do pacote que ela recebeu por e-mail e importou (o Comercial não fala com o core, SDD-B2; o texto do SDD-B4 R-09 precisa ser revisto). Motivo: o Supabase é do core (14/12), e um segundo banco só para o CMS dobraria segredo, cópia e migração. O texto deste SDD (8) já segue a recomendação. Quem confirma: Tide.

---

## 13. Registro de alinhamento (19/12)

Cartão P66-ARQ-CONSOLIDAR-CORE. O Tide pediu em 19/12 para priorizar o core. Cada linha é uma contradição entre SDDs, a escolha do arquiteto e onde o texto mudou. Onde a decisão é do Tide, a linha aponta a dúvida; o texto já segue a recomendação. **Regra para os próximos SDDs:** quem propõe mudança em outro SDD a aplica no SDD dono e acrescenta uma linha aqui.

### 13.1 Propostas dos PRs

| #   | Proposta (quem propôs)                                                                                                                             | Escolha                                                                                                                                                                                                                                             | SDDs alterados                                                                     |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| 1   | Escritas de parceiro e de configuração só pelo aplicador (SDD-08)                                                                                  | **Adotada.** Saem do `rotasCoreV1`: `POST /admin/parceiros`, `PATCH /admin/parceiros/{p}`, `/situacao`, `/dominios`, `/desativar` e `POST /admin/parceiros/{p}/configuracao`. As leituras continuam                                                 | SDD-00 (2.3, 4.2, 6.3, 8, T-58); SDD-01 (4.3)                                      |
| 2   | Terceiro token `CORE_TOKEN_CMS` com acesso a parte de `/admin` (SDD-08)                                                                            | **Adotada como recomendação** (segurança, decisão do Tide: D-13). Só `/core/v1/cms/*` e as rotas de aprovação do SDD-08 R-19                                                                                                                        | SDD-00 (2.1, 6.5, R-21, T-57, D-13)                                                |
| 3   | Selagem da trilha: janela de 5 min, teto de 60 s por transação, `anterior_ate_seq` (SDD-10)                                                        | **Adotada.** O SDD-10 manda nos detalhes; `trilha_selo` já nasce completa na `0001_fundacao`; teto de 60 s em toda transação (5 s continua nas de dinheiro); `transaction_timeout` no Postgres 17, senão os dois tempos equivalentes                | SDD-00 (3.2, 6.1, 9.3, F2)                                                         |
| 4   | Cabeçalho `X-Acesso` (SDD-10)                                                                                                                      | **Adotada**, com `X-Categoria-Motivo` e `X-Dispositivo`, na lista única de cabeçalhos                                                                                                                                                               | SDD-00 (4.1, R-17)                                                                 |
| 5   | `CORE_MOTIVO=aviso` (SDD-10)                                                                                                                       | **Adotada**, presa à etapa: o motivo só é exigido com `CORE_AUTENTICACAO=exigir` (F4), porque antes disso o core não sabe quem chama; depois, `aviso` só fora de produção                                                                           | SDD-00 (10.1, F4); SDD-10 (10.2)                                                   |
| 6   | `Idempotency-Key` gerada pela tela (SDD-B3)                                                                                                        | **Adotada para todos os fronts**, com exceções de chave derivada ou fixa geradas pelo BFF ou pelo core. Chave ausente: `400 idempotencia_ausente` no core e nos BFFs                                                                                | SDD-00 (6.2); SDD-08 (6.2, 10.3); SDD-B1 (B-26); SDD-B2                            |
| 7   | Códigos de erro em `snake_case` (SDD-B3) contra `kebab-case` (SDD-B1)                                                                              | **`snake_case` em tudo**; o B1 mantém só os cinco códigos que o IB já consome (`validacao`, `nao-encontrado`, `nao-autorizado`, `limite`, `indisponivel`) até um cartão do front trocar                                                             | SDD-00 (7.3); SDD-B1 (7); SDD-B4 (7)                                               |
| 8   | Falta de motivo sempre `400 motivo_obrigatorio` (SDD-B3)                                                                                           | **Adotada**, no cabeçalho e no corpo; motivo fora da regra `400 motivo_invalido`                                                                                                                                                                    | SDD-00 (7.2, T-37); SDD-10 (R-01, R-12a); SDD-03 (4.2); SDD-04 (TT-50); SDD-B2 (7) |
| 9   | Corpo de 64 KB no rascunho e 3 MB na imagem (SDD-B4)                                                                                               | **Adotada** por `limiteCorpo` na entrada do `rotasCoreV1` (mecanismo do SDD-B2); 16 KB continua o padrão; excesso `413 corpo_grande_demais`                                                                                                         | SDD-00 (4.1, 4.3, 7.2, T-56)                                                       |
| 10  | Rascunho da marca nasce no core (SDD-B4)                                                                                                           | **Adotada como recomendação** (D-14): dado do CMS em tabelas `cms_*` do core; o CMS continua dono do conteúdo; a configuração de parceiro não tem marca                                                                                             | SDD-00 (8, D-14); SDD-01 (1); SDD-08 (1)                                           |
| 11  | Cobrador de tarifa assíncrono (SDD-03)                                                                                                             | **Adotada.** É tarefa interna que usa o roteiro de 6.1 com ator `sistema`                                                                                                                                                                           | SDD-00 (R-09, 6.1)                                                                 |
| 12  | Débito limitado ao disponível (C-08) muda o `registrar()` (SDD-03)                                                                                 | **Adotada.** R-09 e R-10 passam a "disponível"; R-12 remete à C-01; na F1 o bloqueado é zero, então nada muda para o IB                                                                                                                             | SDD-00 (R-09, R-10, R-12, 6.1, 10.1, F1, T-59)                                     |
| 13  | Bloqueio `cautelar_pix` no SDD-03 (SDD-05)                                                                                                         | **Adotada**: `tipo` ganha `cautelar_pix` e a coluna `pix_med_id`                                                                                                                                                                                    | SDD-03 (3.2, 4.3)                                                                  |
| 14  | `tarifaPrevista` no SDD-03 (SDD-05)                                                                                                                | **Adotada**: função de leitura do SDD-03; a isenção automática de Pix rejeitado é feita pelo `sistema`, com motivo fixo                                                                                                                             | SDD-03 (C-17, C-20)                                                                |
| 15  | `vigente_desde` nos limites do SDD-04 (SDD-05)                                                                                                     | **Adotada** para todos os tipos de limite; `resultado: 'agendado'` no resultado da alteração                                                                                                                                                        | SDD-04 (3.4)                                                                       |
| 16  | Ações novas na trilha do SDD-10 (SDD-05)                                                                                                           | **Adotada**; entram também as do SDD-06 e o `aprovacao.*` do SDD-08                                                                                                                                                                                 | SDD-10 (8.1)                                                                       |
| 17  | Noturno às 20h (SDD-05) contra 19h (SDD-04)                                                                                                        | **Recomendação: 20h** como padrão do parceiro, um só para todos os tipos (comercial e regulatório, decisão do Tide: SDD-04 D4-16). Opções 19h a 22h mantidas                                                                                        | SDD-04 (3.6, 3.10, D4-16); SDD-05 (D5-09)                                          |
| 18  | `core.tarifa` ganha `origem_boleto_id` (SDD-07)                                                                                                    | **Adotada**; `registrarUso` aceita `origemBoleto`                                                                                                                                                                                                   | SDD-03 (tabela `core.tarifa`, C-17, C-17a)                                         |
| 19  | Solicitações `cms.*` só com versão e resumo (SDD-09, citado pelo SDD-B4 R-17)                                                                      | **Adotada.** O conteúdo de `cms.*` é `{ versaoCms, resumo }` (e `secao` em conteúdo); o aplicador grava o ponteiro de publicação, não a marca. O SDD-09 **não está** na `develop` (não há arquivo na pasta): o SDD-B4 é a referência até ele entrar | SDD-08 (1, 4.1, 4.4, R-19, T-06)                                                   |
| 20  | "Passa por workflow" no SDD-03 (o BFF chama o core depois da aprovação) contra o aplicador do SDD-08 (achado na conferência, apontado pelo SDD-B3) | **Vale o SDD-08**: perfil de tarifa, troca de perfil e encerramento viram tipos de solicitação; as rotas saem do registro                                                                                                                           | SDD-03 (2)                                                                         |

### 13.2 Transversais uniformizados

| Assunto                        | Regra única                                                                                                                                 | Onde está                                    |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| Caixa e corpo dos erros        | `snake_case`; corpo do BFF `{ erro, mensagem, requisicao, campos? }`; mesmos códigos para os mesmos casos                                   | SDD-00 7.3                                   |
| Quem gera a chave              | a tela; exceções derivadas ou fixas                                                                                                         | SDD-00 6.2                                   |
| Cabeçalhos BFF → core          | lista única; `X-Sessao` (cliente) e `X-Sessao-Operador` (retaguarda e CMS; o SDD-B4 usava `X-Sessao`); `X-Dispositivo` com um só sentido    | SDD-00 4.1; SDD-B4 (4)                       |
| `X-Ator` e `trilha.ator_tipo`  | `vinculo`, `pessoa`, `operador`, `publico`, `sistema`; SPI e DICT simulados são `sistema`                                                   | SDD-00 3.2 e 4.1; SDD-10 3.1; SDD-05 9       |
| Limites de corpo               | 16 KB padrão, `limiteCorpo` por rota, `413 corpo_grande_demais`                                                                             | SDD-00 4.1                                   |
| Horário do noturno             | 20h padrão, um só para todos os tipos (recomendação, D4-16)                                                                                 | SDD-04 3.6                                   |
| Motivo                         | 10 a 500 caracteres; `motivo_obrigatorio` e `motivo_invalido`                                                                               | SDD-00 4.1 e 7.2; SDD-10 5                   |
| Colunas novas em `core.trilha` | `acesso_id`, `categoria_motivo`, `dispositivo` (SDD-10) e `solicitacao_id` (SDD-08)                                                         | SDD-00 3.2; SDD-10 3.1                       |
| Números das migrações          | `0001` a `0011`, na ordem de 4.3.1; o SDD-10 deixa `0003` (colidia com o SDD-02); o SDD-B2 não tem migração (Comercial fora do core, 19/12) | SDD-00 4.3.1; SDD-10 10; SDD-B2 10; SDD-06 3 |
| Etapas F0 a F6                 | continuam valendo; conteúdo ajustado em F0, F1, F2 e F4                                                                                     | SDD-00 10.2                                  |
