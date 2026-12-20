# SDD-08 · Workflow de aprovação configurável

**Situação:** proposta do arquiteto, para os devs de backend · **Data:** 19/12/2026 · **Cartão:** P55-SDD-08 · **Depende de:** SDD-00 (fundação), SDD-01 (parceiro, domínio), SDD-02 (permissões).

Este documento diz **como o core controla as mudanças da Sinergia que precisam de aprovação**: os papéis de quem aprova (gerente comercial, diretor comercial, diretor operacional, CEO/COO), o fluxo de cada tipo de mudança, a **solicitação** que fica **Pendente** até a última caixinha ser marcada, a reprovação que **reabre a mesma solicitação** e a aplicação automática da mudança quando o último aprova. Usa a fundação do SDD-00 (repositório, idempotência, trava, erros, trilha) e o parceiro do SDD-01 e não os repete.

Não confundir com as **Aprovações do IB** (`packages/contratos/src/aprovacoes.ts`): aquelas são de clientes (alçada por valor, Master e Operador, SDD-02 e SDD-04). Este SDD é da **Sinergia**, na retaguarda e no CMS. Para não misturar os nomes, aqui o item se chama **solicitação** e não "pendência".

## Fontes e precedência

| Fonte                                                          | O que vale dela aqui                                                                                                                                                                                                                                                                                  |
| -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E14 e E15, respostas do Tide às 19h40 de 18/12, **resposta f** | Aprovadores **em paralelo**; reprovação **reabre a mesma solicitação**; papéis (gerente comercial, diretores, CEO/COO) **configuráveis**                                                                                                                                                              |
| Handoff E14/E15, **D2** e **X9** (Tide, ligação de 18/12)      | Workflow configurável **por tipo de mudança, no core**; parceiro novo: gerente comercial cadastra, aprovam diretor comercial + diretor operacional + CEO/COO; dia a dia: diretor comercial; **caixinhas** "falta fulano"; **Pendente** até o último aprovar; reprovado **volta ao diretor comercial** |
| E15, "O que estas decisões mudam" (Tide via D2)                | A divisão "sensível × comum" (RN-21 a RN-23) é **substituída**: no dia a dia **qualquer troca** passa pelo diretor comercial; RN-25 e H15.28 passam a "reabre a mesma solicitação"                                                                                                                    |
| E15, RN-23, RN-24, RN-25                                       | Quem pediu nunca aprova a própria mudança; a regra vale **no servidor**; reprovar exige comentário; edição depois da aprovação anula a aprovação                                                                                                                                                      |
| Handoff, X11 e seção 1.3 (Tide 19h20)                          | Cadastro único do parceiro na retaguarda > Parametrizações; o CMS edita só marca e conteúdo desse registro                                                                                                                                                                                            |
| Handoff D4                                                     | CMS é sistema à parte da Sinergia, com SSO; parceiro nunca entra                                                                                                                                                                                                                                      |
| Q14.6 e resposta d                                             | Sinergia com acesso total, com trilha; motivo obrigatório para abrir dado de cliente                                                                                                                                                                                                                  |
| SDD-00 (seções 3, 6, 7, 9) e SDD-01 (4.3)                      | Tabelas só de inclusão, `parceiro_id`, idempotência, trava, formato de erro, trilha; rotas de parceiro que "chegam já aprovadas pelo workflow"                                                                                                                                                        |
| LEIA-ME dos anexos (Tide 18/12)                                | Core em Node com TypeScript                                                                                                                                                                                                                                                                           |

Onde o handoff marcava **[aberto]** "em sequência ou em paralelo", "edita a mesma ou abre outra" e "papéis configuráveis", **vale a resposta f** (E14, tabela "Respostas do Tide às 19h40"; E15, D2). O que a resposta f não fechou está na seção 11 (A1, A2 e A4 do E15 incluídos).

---

## 1. Objetivo e escopo

### Objetivo

Garantir que **nenhuma mudança governada entra em vigor sem as aprovações exigidas**, mesmo por chamada direta ao core (RN-24), e que a retaguarda e o CMS mostrem, para cada solicitação, **quem já aprovou e quem falta**, e para cada aprovador, **o que está esperando por ele**.

### Entra

1. **Papéis de aprovação** configuráveis e quem ocupa cada papel (membros).
2. **Catálogo de tipos de mudança** (parceiro novo, alteração de cadastro, configuração, domínio, situação, marca e conteúdo do CMS, e a própria configuração do workflow).
3. **Fluxo por tipo**, versionado: quem pode abrir, quais caixinhas (papéis que aprovam), quem resolve a reprovação.
4. **Solicitação** com rodadas: abrir, aprovar, reprovar, reabrir (mesma solicitação), cancelar.
5. **Caixinhas** por papel e **caixa de entrada** por aprovador; contagem para o Dashboard e o sino.
6. **Aplicação automática** da mudança na mesma transação da última aprovação, com conferência de versão do alvo.
7. Fechamento das rotas diretas de escrita de parceiro e configuração (SDD-00, SDD-01) para fora do workflow.
8. Concorrência, idempotência, erros, trilha e testes.

### Não entra (e onde fica)

| Assunto                                                                                     | Onde                                                                                                             |
| ------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Aprovações do IB (alçada por valor, Master e Operador)                                      | SDD-02 (filtro) e SDD-04 (motor)                                                                                 |
| Login, crachá e SSO dos operadores da Sinergia na retaguarda e no CMS                       | SDD do BFF da retaguarda e SDD do CMS                                                                            |
| Matriz de permissões da retaguarda (áreas e caixas por operador da Sinergia)                | SDD do BFF da retaguarda (aqui só a proposta da 2.2)                                                             |
| Campos do parceiro, domínio, configuração                                                   | SDD-01 e SDD-00 (aqui só o pedido de mudança deles)                                                              |
| Rascunho, prévia, link de prévia, verificação antes de enviar, agendamento, desfazer do CMS | SDD-B4 (E15, H15.24 a H15.32); o dado fica em tabelas `cms_*` do core (SDD-00 8, D-14)                           |
| Solicitações Gerais (pedidos de clientes do IB para a retaguarda)                           | fora da v1; ver D-08                                                                                             |
| Abertura de conta, ajuste e estorno pelo workflow                                           | fora da v1; ver D-09. **Exceção:** a ativação da conta PJ com a segunda aprovação ligada entra (Ajuste 06, 3.11) |
| Envio de e-mail ou push de aviso                                                            | fora; o core só expõe a contagem (4.2)                                                                           |
| Telas, código, migrações aplicadas, mudança em `packages/contratos`                         | fora deste cartão                                                                                                |

---

## 2. Atores e permissões

### 2.1 Atores

| Ator                                   | O que faz                                                                            | Como chega ao core                                                                        |
| -------------------------------------- | ------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------- |
| Operador da Sinergia na **retaguarda** | abre, aprova, reprova, reabre e cancela solicitações; consulta caixas                | BFF da retaguarda, `CORE_TOKEN_RETAGUARDA`, `X-Ator: operador:<id>` (SDD-00, 4.1)         |
| Operador da Sinergia no **CMS**        | abre e acompanha solicitações de marca e conteúdo; aprova as do CMS se tiver o papel | servidor do CMS, token próprio `CORE_TOKEN_CMS` (proposta, D-03), `X-Ator: operador:<id>` |
| Sistema                                | aplica a mudança aprovada; marca `desatualizada`; semente dos papéis                 | dentro do core, ator `sistema`                                                            |
| Cliente do IB, Master, parceiro        | **nenhum acesso**. O parceiro nunca entra no CMS nem na retaguarda (D4, Q14.7)       | o BFF dos clientes recebe `404 nao_encontrado` em toda rota deste SDD                     |

O operador é o mesmo id na retaguarda e no CMS (SSO, D4). O core **não autentica** pessoas da Sinergia: confia no `X-Ator` posto pelo BFF da retaguarda ou pelo servidor do CMS a partir do crachá (SDD-00, R-18). O que o core decide é **o papel**: quem pode abrir e quem pode marcar cada caixinha vem das tabelas deste SDD, não do chamador.

### 2.2 Operação × área e caixa × papel

A retaguarda ainda não tem matriz própria (o E14 e a matriz-de-permissoes cobrem o IB). A coluna "área e caixa" é a **proposta** para o SDD do BFF da retaguarda, que a confere antes de chamar o core; a coluna "papel" é a regra que **o core confere** (R-05 a R-09).

| Operação do core                               | Área e caixa na retaguarda (proposta)                      | Papel exigido pelo core                                                                                                       |
| ---------------------------------------------- | ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Listar tipos, fluxos, papéis e membros         | Parametrizações › Visualizar                               | qualquer operador                                                                                                             |
| Listar e ver solicitações; ver caixinhas       | Parametrizações › Visualizar (no CMS: acesso ao CMS)       | qualquer operador                                                                                                             |
| Abrir solicitação                              | Parametrizações › Incluir/alterar/excluir (no CMS: editar) | um dos `papeis_solicitantes` do fluxo vigente do tipo (padrão: gerente comercial)                                             |
| Aprovar ou reprovar uma caixinha               | Parametrizações › Aprovar (no CMS: aprovar)                | membro ativo do papel daquela caixinha, que **não** seja o solicitante e **não** tenha marcado outra caixinha na mesma rodada |
| Reabrir solicitação reprovada ou desatualizada | Parametrizações › Incluir/alterar/excluir                  | o solicitante **ou** membro do `papel_responsavel_reprovacao` (padrão: diretor comercial)                                     |
| Cancelar solicitação                           | Parametrizações › Incluir/alterar/excluir                  | o solicitante **ou** membro do `papel_responsavel_reprovacao`                                                                 |
| Mudar fluxo, papéis ou membros                 | Parametrizações › Incluir/alterar/excluir                  | é uma solicitação dos tipos `aprovacao.*` (3.3), com o fluxo deles (D-05)                                                     |

Onde a área fica é [aberto] no E15 (A1); a recomendação (D-01) é Parametrizações, que é onde o parceiro nasce (X1).

---

## 3. Modelo de dados no Supabase/PostgreSQL

Segue os princípios P1 a P8 do SDD-00: esquema `core`, papel `core_app` sem `DELETE`, política `core_app_tudo` em toda tabela nova (P3a), `text` para ids, `timestamptz` em UTC. **Não há dinheiro neste SDD**; quando o conteúdo de uma solicitação traz valor (por exemplo, `limites.valorMaximoOperacaoCentavos` da configuração), ele segue em centavos inteiros dentro do `jsonb`, validado pelo schema do tipo.

Papéis, membros, tipos e fluxos são **da plataforma** (Sinergia), não de um parceiro: não têm `parceiro_id`, como `core.pessoa` no SDD-01. A solicitação tem `parceiro_id` quando o alvo é um parceiro que já existe.

### 3.1 `core.papel_aprovacao`

| Coluna       | Tipo          | Regra                                                    |
| ------------ | ------------- | -------------------------------------------------------- |
| `id`         | `text`        | PK; `^[a-z][a-z0-9_]{2,40}$` (ex.: `diretor_comercial`)  |
| `nome`       | `text`        | `NOT NULL`, 1 a 80 caracteres (ex.: "Diretor comercial") |
| `descricao`  | `text`        | nulo, até 500                                            |
| `situacao`   | `text`        | `NOT NULL`, `CHECK (situacao IN ('ativo','inativo'))`    |
| `versao`     | `bigint`      | `NOT NULL DEFAULT 1`; sobe 1 a cada mudança              |
| `criado_em`  | `timestamptz` | `NOT NULL DEFAULT now()`                                 |
| `criado_por` | `text`        | `NOT NULL` (`operador:<id>` ou `sistema`)                |

Semente (migração `0008_workflow`, ator `sistema`): `gerente_comercial`, `diretor_comercial`, `diretor_operacional`, `ceo_coo` (D2; "CEO ou COO" é um papel só, ver D-06). Papel não é apagado: desativa-se. O Ajuste 06 acrescenta `operador_ativacao` ("Operador de ativação de conta"), usado só pelo tipo `conta.ativar` (3.11; proposta D-13).

### 3.2 `core.papel_membro`

| Coluna           | Tipo          | Regra                                                                    |
| ---------------- | ------------- | ------------------------------------------------------------------------ |
| `id`             | `text`        | PK                                                                       |
| `papel_id`       | `text`        | `NOT NULL`, FK → `papel_aprovacao(id)`                                   |
| `operador_id`    | `text`        | `NOT NULL`; o id do `X-Ator: operador:<id>`                              |
| `nome_exibicao`  | `text`        | `NOT NULL`; nome mostrado na caixinha ("falta Ana Souza"); vem do pedido |
| `inicio`         | `timestamptz` | `NOT NULL DEFAULT now()`                                                 |
| `fim`            | `timestamptz` | nulo = membro ativo                                                      |
| `incluido_por`   | `text`        | `NOT NULL`                                                               |
| `encerrado_por`  | `text`        | nulo                                                                     |
| `solicitacao_id` | `text`        | FK → `solicitacao(id)`; nulo só na semente                               |

Índices: UQ (`papel_id`, `operador_id`) **onde `fim IS NULL`** (um vínculo ativo por pessoa e papel); (`operador_id`) onde `fim IS NULL` (achar os papéis do ator em cada pedido). Remover um membro é preencher `fim` (nunca apagar).

### 3.3 `core.tipo_mudanca` (referência; muda só por migração)

| Coluna   | Tipo      | Regra                                                             |
| -------- | --------- | ----------------------------------------------------------------- |
| `codigo` | `text`    | PK                                                                |
| `nome`   | `text`    | `NOT NULL`                                                        |
| `origem` | `text`    | `NOT NULL`, `CHECK (origem IN ('retaguarda','cms','plataforma'))` |
| `escopo` | `text`    | `NOT NULL`, `CHECK (escopo IN ('parceiro','plataforma'))`         |
| `ativo`  | `boolean` | `NOT NULL DEFAULT true`                                           |

Cada código tem, **no código do core**, um schema de conteúdo e um aplicador (4.4 e 5, R-17). Por isso o catálogo só muda por migração, junto com o código.

| `codigo`                        | Origem     | O que aplica (dono do dado)                                                               | Fluxo semente (3.4)                            |
| ------------------------------- | ---------- | ----------------------------------------------------------------------------------------- | ---------------------------------------------- |
| `parceiro.cadastrar`            | retaguarda | cria parceiro, domínio inicial e configuração versão 1 (SDD-01 3.1/3.2, SDD-00 8)         | **três** aprovadores (D2, Tide)                |
| `parceiro.alterar`              | retaguarda | campos cadastrais do parceiro (SDD-01 `alterarParceiroSchema`)                            | diretor comercial (D2, Tide)                   |
| `parceiro.configuracao.alterar` | retaguarda | nova versão de `parceiro_configuracao` (SDD-00 8)                                         | diretor comercial (D2, Tide)                   |
| `parceiro.dominio.incluir`      | retaguarda | novo domínio (SDD-01 3.2)                                                                 | diretor comercial (D2, Tide)                   |
| `parceiro.dominio.desativar`    | retaguarda | desativa domínio (SDD-01 3.2)                                                             | diretor comercial (D2, Tide)                   |
| `parceiro.situacao.alterar`     | retaguarda | ativo ↔ suspenso (SDD-01; Q14.11)                                                         | diretor comercial (proposta; urgência em D-04) |
| `cms.marca.alterar`             | cms        | campos de marca do cadastro único (X11; dono: SDD do CMS)                                 | diretor comercial (D2, Tide)                   |
| `cms.conteudo.alterar`          | cms        | conteúdo do banco do parceiro (avisos, ajuda, institucional, textos legais; SDD do CMS)   | diretor comercial (D2, Tide)                   |
| `cms.primeira_configuracao`     | cms        | primeira marca e conteúdo do parceiro novo ("Novo parceiro" do CMS, D1)                   | três aprovadores (proposta; ver D-07)          |
| `aprovacao.fluxo.alterar`       | plataforma | nova versão do fluxo de um tipo (3.4)                                                     | proposta D-05                                  |
| `aprovacao.papel.alterar`       | plataforma | cria, renomeia ou desativa papel; inclui ou encerra membro (3.1, 3.2)                     | proposta D-05                                  |
| `conta.ativar`                  | retaguarda | `em_abertura → ativa` da conta PJ, só com a segunda aprovação ligada (SDD-03, C-39; 3.11) | segundo operador autorizado (Ajuste 06; D-13)  |

### 3.4 `core.fluxo_aprovacao` e filhas (só inclusão)

`core.fluxo_aprovacao` — uma linha por versão do fluxo de um tipo. A vigente é a de maior versão.

| Coluna                         | Tipo          | Regra                                      |
| ------------------------------ | ------------- | ------------------------------------------ |
| `tipo`                         | `text`        | FK → `tipo_mudanca(codigo)`                |
| `versao`                       | `integer`     | `NOT NULL`, `CHECK (versao > 0)`           |
| `papel_responsavel_reprovacao` | `text`        | `NOT NULL`, FK → `papel_aprovacao(id)`     |
| `criado_em`                    | `timestamptz` | `NOT NULL DEFAULT now()`                   |
| `criado_por`                   | `text`        | `NOT NULL`                                 |
| `motivo`                       | `text`        | `NOT NULL`                                 |
| `solicitacao_id`               | `text`        | FK → `solicitacao(id)`; nulo só na semente |

PK (`tipo`, `versao`).

`core.fluxo_aprovacao_caixa` — as caixinhas (papéis que aprovam, **todos em paralelo**, resposta f).

| Coluna     | Tipo       | Regra                                                         |
| ---------- | ---------- | ------------------------------------------------------------- |
| `tipo`     | `text`     | PK composta; FK (`tipo`, `versao`) → `fluxo_aprovacao`        |
| `versao`   | `integer`  | PK composta                                                   |
| `papel_id` | `text`     | PK composta; FK → `papel_aprovacao(id)`                       |
| `ordem`    | `smallint` | `NOT NULL`; só para exibir as caixinhas sempre na mesma ordem |

`core.fluxo_aprovacao_solicitante` — papéis que podem abrir.

| Coluna     | Tipo      | Regra                                                  |
| ---------- | --------- | ------------------------------------------------------ |
| `tipo`     | `text`    | PK composta; FK (`tipo`, `versao`) → `fluxo_aprovacao` |
| `versao`   | `integer` | PK composta                                            |
| `papel_id` | `text`    | PK composta; FK → `papel_aprovacao(id)`                |

Semente (versão 1 de cada tipo, ator `sistema`, motivo "Decisão do Tide 18/12 (D2, resposta f)"):

| Tipo                                                        | Solicitantes                     | Caixinhas                                             | Responsável pela reprovação |
| ----------------------------------------------------------- | -------------------------------- | ----------------------------------------------------- | --------------------------- |
| `parceiro.cadastrar`                                        | `gerente_comercial`              | `diretor_comercial`, `diretor_operacional`, `ceo_coo` | `diretor_comercial`         |
| `cms.primeira_configuracao` (D-07)                          | `gerente_comercial`              | `diretor_comercial`, `diretor_operacional`, `ceo_coo` | `diretor_comercial`         |
| demais `parceiro.*` e `cms.*`                               | `gerente_comercial`              | `diretor_comercial`                                   | `diretor_comercial`         |
| `aprovacao.fluxo.alterar`, `aprovacao.papel.alterar` (D-05) | `diretor_operacional`, `ceo_coo` | `diretor_operacional`, `ceo_coo`                      | `ceo_coo`                   |
| `conta.ativar` (Ajuste 06, 3.11; proposta D-13)             | `operador_ativacao`              | `operador_ativacao`                                   | `operador_ativacao`         |

### 3.5 `core.solicitacao`

| Coluna              | Tipo          | Regra                                                                                                                                                                                                                                                                      |
| ------------------- | ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`                | `text`        | PK (`randomUUID()`)                                                                                                                                                                                                                                                        |
| `numero`            | `bigint`      | UQ, `GENERATED ALWAYS AS IDENTITY`; número curto para a tela ("Solicitação 128")                                                                                                                                                                                           |
| `tipo`              | `text`        | `NOT NULL`, FK → `tipo_mudanca(codigo)`                                                                                                                                                                                                                                    |
| `parceiro_id`       | `text`        | FK → `parceiro(id)`; nulo em `parceiro.cadastrar` (o parceiro ainda não existe) e nos tipos `aprovacao.*`                                                                                                                                                                  |
| `alvo_chave`        | `text`        | `NOT NULL`; o que a mudança toca (R-03): `parceiro:{id}:cadastro`, `parceiro:{id}:configuracao`, `parceiro:{id}:dominio:{host}`, `parceiro:{id}:marca`, `parceiro:{id}:conteudo:{secao}`, `fluxo:{tipo}`, `papel:{id}`, `parceiro:{id}:conta:{conta}:ativacao` (Ajuste 06) |
| `origem`            | `text`        | `NOT NULL`: `retaguarda` ou `cms` (de qual token veio)                                                                                                                                                                                                                     |
| `situacao`          | `text`        | `NOT NULL`, `CHECK (situacao IN ('pendente','reprovada','desatualizada','aprovada','cancelada'))`                                                                                                                                                                          |
| `rodada`            | `integer`     | `NOT NULL DEFAULT 1`, `CHECK (rodada > 0)`; sobe 1 a cada reabertura                                                                                                                                                                                                       |
| `solicitante`       | `text`        | `NOT NULL`; `operador:<id>` de quem abriu. **Não muda** na reabertura                                                                                                                                                                                                      |
| `motivo_situacao`   | `text`        | nulo; o comentário da reprovação, o motivo do cancelamento ou da desatualização                                                                                                                                                                                            |
| `versao`            | `bigint`      | `NOT NULL DEFAULT 1`; trava otimista da solicitação, sobe a cada mudança de situação ou rodada                                                                                                                                                                             |
| `criada_em`         | `timestamptz` | `NOT NULL DEFAULT now()`                                                                                                                                                                                                                                                   |
| `atualizada_em`     | `timestamptz` | `NOT NULL DEFAULT now()`                                                                                                                                                                                                                                                   |
| `encerrada_em`      | `timestamptz` | nulo; preenchido em `aprovada` e `cancelada`                                                                                                                                                                                                                               |
| `politica_aplicada` | `jsonb`       | nulo nos outros tipos; em `conta.ativar`, `{ modo: 'dois_operadores', configuracaoVersao }` gravado pelo core na abertura e **nunca mudado** (Ajuste 06, R-24)                                                                                                             |

Índices:

- UQ (`alvo_chave`) **onde `situacao IN ('pendente','reprovada','desatualizada')`**: uma solicitação aberta por alvo (R-03).
- (`situacao`, `criada_em` desc); (`parceiro_id`, `situacao`, `criada_em` desc); (`solicitante`, `situacao`); (`tipo`, `situacao`).

### 3.6 `core.solicitacao_rodada` (só inclusão)

Uma linha por rodada: o conteúdo proposto, a fotografia do "antes" e o fluxo que vale para a rodada.

| Coluna             | Tipo          | Regra                                                                                       |
| ------------------ | ------------- | ------------------------------------------------------------------------------------------- |
| `solicitacao_id`   | `text`        | PK composta; FK → `solicitacao(id)`                                                         |
| `rodada`           | `integer`     | PK composta                                                                                 |
| `fluxo_tipo`       | `text`        | `NOT NULL`                                                                                  |
| `fluxo_versao`     | `integer`     | `NOT NULL`; FK (`fluxo_tipo`, `fluxo_versao`) → `fluxo_aprovacao`                           |
| `dados`            | `jsonb`       | `NOT NULL`; validado pelo schema do tipo (4.4) antes de gravar e **de novo** ao aplicar     |
| `antes`            | `jsonb`       | nulo em criação; os valores atuais dos campos que `dados` muda, lidos na abertura da rodada |
| `versao_base_alvo` | `bigint`      | nulo em criação; a versão do alvo lida na abertura da rodada (R-14)                         |
| `nota`             | `text`        | `NOT NULL`, 1 a 500; "nota de mudança" (H15.27.a) ou resposta à reprovação                  |
| `aberta_por`       | `text`        | `NOT NULL`                                                                                  |
| `aberta_em`        | `timestamptz` | `NOT NULL DEFAULT now()`                                                                    |

### 3.7 `core.solicitacao_caixa` (só inclusão)

As caixinhas da rodada, copiadas do fluxo vigente quando a rodada abre (R-10).

| Coluna           | Tipo       | Regra                                                               |
| ---------------- | ---------- | ------------------------------------------------------------------- |
| `solicitacao_id` | `text`     | PK composta; FK (`solicitacao_id`, `rodada`) → `solicitacao_rodada` |
| `rodada`         | `integer`  | PK composta                                                         |
| `papel_id`       | `text`     | PK composta; FK → `papel_aprovacao(id)`                             |
| `ordem`          | `smallint` | `NOT NULL`                                                          |

Índice: (`papel_id`, `solicitacao_id`) para a caixa de entrada.

### 3.8 `core.solicitacao_decisao` (só inclusão)

| Coluna           | Tipo          | Regra                                                                         |
| ---------------- | ------------- | ----------------------------------------------------------------------------- |
| `id`             | `text`        | PK                                                                            |
| `solicitacao_id` | `text`        | `NOT NULL`                                                                    |
| `rodada`         | `integer`     | `NOT NULL`                                                                    |
| `papel_id`       | `text`        | `NOT NULL`; FK (`solicitacao_id`, `rodada`, `papel_id`) → `solicitacao_caixa` |
| `operador_id`    | `text`        | `NOT NULL`                                                                    |
| `nome_exibicao`  | `text`        | `NOT NULL`; copiado de `papel_membro` no momento da decisão                   |
| `decisao`        | `text`        | `NOT NULL`, `CHECK (decisao IN ('aprovada','reprovada'))`                     |
| `comentario`     | `text`        | `CHECK (decisao = 'aprovada' OR comentario IS NOT NULL)`; até 500             |
| `decidida_em`    | `timestamptz` | `NOT NULL DEFAULT now()`                                                      |
| `requisicao_id`  | `text`        | `NOT NULL`                                                                    |

UQ (`solicitacao_id`, `rodada`, `papel_id`): uma decisão por caixinha e rodada. UQ (`solicitacao_id`, `rodada`, `operador_id`): uma caixinha por pessoa e rodada (R-08). São a rede de segurança da trava (6.1).

A situação de cada caixinha **é derivada**, nunca gravada:

| Caixinha    | Quando                                                                                    |
| ----------- | ----------------------------------------------------------------------------------------- |
| `aprovada`  | há decisão `aprovada` para (solicitação, rodada, papel)                                   |
| `reprovada` | há decisão `reprovada`                                                                    |
| `falta`     | sem decisão e a solicitação está `pendente` na rodada                                     |
| `encerrada` | sem decisão e a rodada acabou (reprovada, cancelada, desatualizada ou de rodada anterior) |

### 3.9 Mudanças em tabelas de outros SDDs

| Tabela                                | Mudança                                                           | Por quê                                                     |
| ------------------------------------- | ----------------------------------------------------------------- | ----------------------------------------------------------- |
| `core.trilha` (SDD-00)                | coluna nova `solicitacao_id text` nula, índice (`solicitacao_id`) | ligar cada mudança aplicada à solicitação que a aprovou (8) |
| `core.parceiro_configuracao` (SDD-00) | `motivo` recebe "Solicitação {numero}" na aplicação               | já é `NOT NULL`; sem coluna nova                            |
| `core.parceiro` (SDD-01)              | nenhuma                                                           | a `versao` dele já existe (trava otimista do SDD-01)        |

### 3.10 Privilégios do `core_app` (amplia o SDD-00, 3.4)

| Tabela                                                                                                                                      | `SELECT` | `INSERT` | `UPDATE`                                                                              | `DELETE` |
| ------------------------------------------------------------------------------------------------------------------------------------------- | -------- | -------- | ------------------------------------------------------------------------------------- | -------- |
| `solicitacao_rodada`, `solicitacao_caixa`, `solicitacao_decisao`, `fluxo_aprovacao`, `fluxo_aprovacao_caixa`, `fluxo_aprovacao_solicitante` | sim      | sim      | **não**                                                                               | **não**  |
| `solicitacao`                                                                                                                               | sim      | sim      | só `situacao`, `rodada`, `motivo_situacao`, `versao`, `atualizada_em`, `encerrada_em` | **não**  |
| `papel_aprovacao`                                                                                                                           | sim      | sim      | só `nome`, `descricao`, `situacao`, `versao`                                          | **não**  |
| `papel_membro`                                                                                                                              | sim      | sim      | só `fim`, `encerrado_por`                                                             | **não**  |
| `tipo_mudanca`                                                                                                                              | sim      | não      | não                                                                                   | não      |

`politica_aplicada` é gravada só na inclusão da solicitação e fica fora da lista de `UPDATE`: depois de gravada, nada a muda.

### 3.11 Ativação da conta PJ com segunda aprovação (Ajuste 06)

**Decisão do Tide de 19/12/2026; cartão P106-PO-AJUSTE-06-SEGUNDA-APROVACAO; história H19.3. Complementa o Ajuste 05 (P105-PO-AJUSTE-05-OPERADOR-ATIVACAO).**

A Sinergia pode exigir **segunda aprovação** para ativar a conta PJ desde a v1. É uma opção da configuração de cada parceiro, mudada na retaguarda da Sinergia, no contexto do parceiro, e **vem desligada**. Os dois modos:

| Modo              | Opção              | Como a conta passa de "em abertura" para "ativa"                                                                                                                                                                  |
| ----------------- | ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `um_operador`     | desligada (padrão) | Um operador autorizado, depois das validações do Ajuste 01, registra a ativação direto (SDD-03, C-36 e C-37). **Não** abre solicitação deste SDD.                                                                 |
| `dois_operadores` | ligada             | O primeiro operador autorizado, depois das validações, **abre** uma solicitação `conta.ativar`. Um **segundo** operador autorizado, diferente do primeiro, aprova a caixinha; só então o aplicador ativa a conta. |

Não há segundo motor: o modo `dois_operadores` é este workflow, com um tipo a mais (3.3), um fluxo semente (3.4) e as regras R-22 a R-26. **Não confundir** com a aprovação do parceiro novo (`parceiro.cadastrar`, três aprovadores) nem com as aprovações de transações do IB (SDD-04): são outras coisas e não mudam.

- **Onde fica a opção.** Campo proposto `onboarding.segundaAprovacaoAbertura` (sim ou não, padrão não) na configuração do parceiro (SDD-00, seção 8). Mudar a opção é uma `parceiro.configuracao.alterar` (passa pelo workflow como qualquer configuração; é isso que a torna "configuração autorizada").
- **Quem é "operador autorizado".** Na retaguarda, a caixa de liberação do onboarding (SDD-B3, 4.5.2 e DR-20); no core, ser membro ativo do papel `operador_ativacao`. Os dois juntos são a proposta da D-13.
- **Política registrada.** A solicitação guarda o modo e a versão da configuração lida na abertura (`politica_aplicada`, 3.5). No modo `um_operador`, quem registra é a trilha da ativação (SDD-03, C-41).

---

## 4. API do core

Convenções do SDD-00 (4.1): prefixo `/core/v1`, JSON, `Idempotency-Key` em toda escrita, `X-Ator` obrigatório em **toda** rota deste SDD (inclusive leituras: a caixa de entrada depende de quem pergunta), `X-Requisicao`. `X-Motivo` **não** é exigido: solicitação é dado da Sinergia, não dado de cliente do IB (Q14.6 d trata de dado de cliente). Todas as rotas ficam em `/core/v1/admin/...` e entram em `rotasCoreV1` (SDD-00 4.3).

### 4.1 Schemas que já existem e são usados

| Schema                                                            | Arquivo                                 | Uso aqui                                                                                                    |
| ----------------------------------------------------------------- | --------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `identificadorSchema`, `textoSchema`                              | `packages/contratos/src/comum.ts`       | ids, nota, comentário, motivo                                                                               |
| `filtrosPaginaSchema`, `paginaSchema()`                           | `comum.ts`                              | listas paginadas                                                                                            |
| `marcaSalvaSchema` (base)                                         | `marcas.ts`                             | **não** é mais conteúdo de `cms.marca.alterar` (19/12): a solicitação leva só `{ versaoCms, resumo }` (4.4) |
| `erroCoreSchema`, `chaveIdempotenciaSchema`                       | proposta do SDD-00 (`core-fundacao.ts`) | formato de erro e chave                                                                                     |
| `novoParceiroSchema`, `alterarParceiroSchema`, `parceiroIdSchema` | proposta do SDD-01                      | conteúdo de `parceiro.cadastrar` e `parceiro.alterar`                                                       |
| `configuracaoParceiroSchema`                                      | proposta do SDD-00                      | conteúdo de `parceiro.configuracao.alterar`                                                                 |

Os schemas de `aprovacoes.ts` (`pendenciaSchema`, `motivoReprovacaoSchema`) **não** são reaproveitados: são do IB, com valor em reais e 140 caracteres de motivo.

### 4.2 Rotas

Token: **R** = `CORE_TOKEN_RETAGUARDA`; **C** = `CORE_TOKEN_CMS` (proposta, D-03). Com C, o core só aceita solicitações de tipos com `origem = 'cms'` e as leituras delas (R-19).

| Método e rota                                        | Token | Pedido                                | Resposta 2xx                                      | Erros (seção 7)                                                                                                                                                                                   |
| ---------------------------------------------------- | ----- | ------------------------------------- | ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /core/v1/admin/aprovacao/tipos`                 | R, C  | —                                     | `200` `tipoMudancaSchema[]` com o fluxo vigente   | 401                                                                                                                                                                                               |
| `GET /core/v1/admin/aprovacao/fluxos/{tipo}/versoes` | R     | —                                     | `200` `fluxoAprovacaoSchema[]`                    | 401, 404 `tipo_inexistente`                                                                                                                                                                       |
| `GET /core/v1/admin/aprovacao/papeis`                | R, C  | —                                     | `200` `papelAprovacaoSchema[]` com membros ativos | 401                                                                                                                                                                                               |
| `GET /core/v1/admin/aprovacao/meus-papeis`           | R, C  | —                                     | `200` `{ papeis: papelAprovacaoId[] }`            | 401                                                                                                                                                                                               |
| `POST /core/v1/admin/solicitacoes`                   | R     | `abrirSolicitacaoSchema`              | `201` `solicitacaoSchema`                         | 400, 401, 403 `sem_permissao`, 404 `alvo_inexistente`, 409 `solicitacao_aberta_no_alvo`, 409 `alvo_alterado`, 422 `papel_sem_membro`, 422 `conteudo_invalido`                                     |
| `GET /core/v1/admin/solicitacoes`                    | R, C  | consulta `listarSolicitacoesSchema`   | `200` `paginaSchema(resumoSolicitacaoSchema)`     | 400, 401                                                                                                                                                                                          |
| `GET /core/v1/admin/solicitacoes/caixa`              | R, C  | consulta `{ visao, pagina, tamanho }` | `200` `paginaSchema(resumoSolicitacaoSchema)`     | 400, 401                                                                                                                                                                                          |
| `GET /core/v1/admin/solicitacoes/contagem`           | R, C  | —                                     | `200` `contagemSolicitacoesSchema`                | 401                                                                                                                                                                                               |
| `GET /core/v1/admin/solicitacoes/{id}`               | R, C  | —                                     | `200` `solicitacaoSchema` (com rodadas)           | 401, 404 `solicitacao_inexistente`                                                                                                                                                                |
| `POST /core/v1/admin/solicitacoes/{id}/aprovar`      | R, C  | `decidirSolicitacaoSchema`            | `200` `solicitacaoSchema`                         | 400, 401, 403 `sem_permissao`, 404, 409 `situacao_invalida`, 409 `rodada_desatualizada`, 409 `caixa_ja_decidida`, 422 `aprovar_propria`, 422 `uma_caixa_por_pessoa`, 422 `papel_nao_exigido`, 503 |
| `POST /core/v1/admin/solicitacoes/{id}/reprovar`     | R, C  | `reprovarSolicitacaoSchema`           | `200` `solicitacaoSchema`                         | os mesmos de aprovar                                                                                                                                                                              |
| `POST /core/v1/admin/solicitacoes/{id}/reabrir`      | R, C  | `reabrirSolicitacaoSchema`            | `200` `solicitacaoSchema`                         | 400, 401, 403, 404, 409 `situacao_invalida`, 409 `conflito_versao`, 409 `alvo_alterado`, 422 `papel_sem_membro`, 422 `conteudo_invalido`                                                          |
| `POST /core/v1/admin/solicitacoes/{id}/cancelar`     | R, C  | `cancelarSolicitacaoSchema`           | `200` `solicitacaoSchema`                         | 400, 401, 403, 404, 409 `situacao_invalida`, 409 `conflito_versao`                                                                                                                                |

**Caixa de entrada (`/solicitacoes/caixa`), por `visao`:**

| `visao`         | O que traz                                                                                                                                  |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `para_decidir`  | `pendente` em que o ator é membro ativo de um papel com caixinha `falta`, **não** é o solicitante e **não** decidiu nesta rodada            |
| `minhas`        | abertas pelo ator, em qualquer situação                                                                                                     |
| `para_resolver` | `reprovada` ou `desatualizada` em que o ator é o solicitante ou membro do `papel_responsavel_reprovacao` (D2: "volta ao diretor comercial") |
| `decididas`     | em que o ator marcou alguma caixinha                                                                                                        |

`/solicitacoes/contagem` devolve `{ paraDecidir, paraResolver, pendentesPorTipo }` do ator: alimenta o sino e o cartão "Solicitações pendentes" do Dashboard (handoff 4.1). O core não envia aviso; o BFF da retaguarda consulta a contagem.

**Rotas que deixam de ser chamáveis de fora.** As escritas governadas de outros SDDs passam a ser feitas **só pelo aplicador**, dentro do core:

| Rota (SDD de origem)                                         | O que muda                                                                      |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------- |
| `POST /admin/parceiros` (SDD-01)                             | sai de `rotasCoreV1`; o serviço vira o aplicador de `parceiro.cadastrar`        |
| `PATCH /admin/parceiros/{p}` (SDD-01)                        | idem, `parceiro.alterar`                                                        |
| `POST /admin/parceiros/{p}/situacao` (SDD-01)                | idem, `parceiro.situacao.alterar` (D-04 trata a urgência)                       |
| `POST /admin/parceiros/{p}/dominios` e `/desativar` (SDD-01) | idem, `parceiro.dominio.*`                                                      |
| `POST /admin/parceiros/{p}/configuracao` (SDD-00)            | idem, `parceiro.configuracao.alterar`                                           |
| `PUT /api/cms/marcas/{id}` (CMS de hoje)                     | deixa de gravar direto; vira "abrir solicitação `cms.marca.alterar`" (seção 10) |

As **leituras** dessas rotas continuam. Isso cumpre a RN-24: sem rota, não há como pular a etapa.

### 4.3 Comportamento das escritas

**Abrir** (`POST /solicitacoes`):

1. Valida o pedido; `dados` passa no schema do `tipo` (4.4), senão `422 conteudo_invalido` com `detalhes`.
2. Confere que o ator é membro ativo de um papel solicitante do fluxo vigente (R-05).
3. Calcula `alvo_chave`; com o alvo existente, lê-o com a trava (6.1), confere `versaoBaseAlvo` do pedido contra a versão atual (`409 alvo_alterado` se diferente) e guarda o `antes`.
4. Confere que cada papel das caixinhas tem ao menos um membro ativo diferente do solicitante (R-06).
5. Grava `solicitacao` (`pendente`, rodada 1), `solicitacao_rodada`, as `solicitacao_caixa` copiadas do fluxo, idempotência e trilha.

**Aprovar e reprovar:** o pedido traz a `rodada` que o aprovador viu e o `papel` da caixinha (obrigatório só se o ator tem mais de um papel exigido na rodada; senão o core escolhe o único). Na reprovação, `comentario` é obrigatório (RN-25). Ver R-07 a R-14.

**Reabrir:** pedido com `versaoAtual` da solicitação, `dados` (podem ser iguais aos da rodada anterior), `nota` obrigatória (a resposta à reprovação) e `versaoBaseAlvo`. Cria a rodada seguinte com o fluxo **vigente** e caixinhas novas, todas em `falta` (R-12).

**Cancelar:** pedido com `versaoAtual` e `motivo`. Só de `pendente`, `reprovada` ou `desatualizada`.

### 4.4 Propostas de contrato (não editar o pacote neste cartão)

Arquivo novo proposto: `packages/contratos/src/core-aprovacao-sinergia.ts`. Formato aproximado:

```ts
import { z } from 'zod'
import { filtrosPaginaSchema, identificadorSchema, paginaSchema, textoSchema } from './comum.ts'

export const papelAprovacaoIdSchema = z.string().regex(/^[a-z][a-z0-9_]{2,40}$/)

export const tipoMudancaSchema = z.enum([
  'parceiro.cadastrar',
  'parceiro.alterar',
  'parceiro.configuracao.alterar',
  'parceiro.dominio.incluir',
  'parceiro.dominio.desativar',
  'parceiro.situacao.alterar',
  'cms.marca.alterar',
  'cms.conteudo.alterar',
  'cms.primeira_configuracao',
  'aprovacao.fluxo.alterar',
  'aprovacao.papel.alterar',
  'conta.ativar', // Ajuste 06 (P106-PO-AJUSTE-06-SEGUNDA-APROVACAO), 3.11
])

export const situacaoSolicitacaoSchema = z.enum([
  'pendente',
  'reprovada',
  'desatualizada',
  'aprovada',
  'cancelada',
])
export const situacaoCaixaSchema = z.enum(['falta', 'aprovada', 'reprovada', 'encerrada'])

export const papelAprovacaoSchema = z.object({
  id: papelAprovacaoIdSchema,
  nome: z.string().trim().min(1).max(80),
  descricao: textoSchema.nullable(),
  situacao: z.enum(['ativo', 'inativo']),
  versao: z.int().positive(),
  membros: z.array(
    z.object({ operador: identificadorSchema, nome: z.string().trim().min(1).max(120) }),
  ),
})

export const fluxoAprovacaoSchema = z.object({
  tipo: tipoMudancaSchema,
  versao: z.int().positive(),
  solicitantes: z.array(papelAprovacaoIdSchema).min(1),
  caixas: z.array(papelAprovacaoIdSchema).min(1), // em paralelo (resposta f)
  responsavelReprovacao: papelAprovacaoIdSchema,
  criadoEm: z.iso.datetime({ offset: true }),
  criadoPor: identificadorSchema,
})

// Conteúdo por tipo: um objeto por código, com o schema do dono do dado.
export const dadosSolicitacaoSchema = z.discriminatedUnion('tipo', [
  z.strictObject({ tipo: z.literal('parceiro.cadastrar'), dados: novoParceiroSchema }), // SDD-01
  z.strictObject({
    tipo: z.literal('parceiro.alterar'),
    parceiro: parceiroIdSchema,
    dados: alterarParceiroSchema,
  }),
  z.strictObject({
    tipo: z.literal('parceiro.configuracao.alterar'),
    parceiro: parceiroIdSchema,
    dados: configuracaoParceiroSchema,
  }), // SDD-00
  z.strictObject({
    tipo: z.literal('parceiro.dominio.incluir'),
    parceiro: parceiroIdSchema,
    dados: z.strictObject({ host: z.string(), tipo: z.string() }),
  }), // forma do SDD-01
  z.strictObject({
    tipo: z.literal('parceiro.dominio.desativar'),
    parceiro: parceiroIdSchema,
    dados: z.strictObject({ host: z.string() }),
  }),
  z.strictObject({
    tipo: z.literal('parceiro.situacao.alterar'),
    parceiro: parceiroIdSchema,
    dados: z.strictObject({ situacao: z.enum(['ativo', 'suspenso']) }),
  }),
  z.strictObject({
    tipo: z.literal('cms.marca.alterar'),
    parceiro: parceiroIdSchema,
    dados: z.strictObject({ versaoCms: z.int().positive(), resumo: textoSchema }),
  }), // alinhamento de 19/12: só a versão do CMS e o resumo (SDD-B4 R-17)
  z.strictObject({
    tipo: z.literal('cms.conteudo.alterar'),
    parceiro: parceiroIdSchema,
    secao: identificadorSchema,
    dados: conteudoDoParceiroSchema,
  }), // SDD do CMS
  z.strictObject({
    tipo: z.literal('cms.primeira_configuracao'),
    parceiro: parceiroIdSchema,
    dados: primeiraConfiguracaoCmsSchema,
  }), // SDD do CMS
  z.strictObject({
    tipo: z.literal('aprovacao.fluxo.alterar'),
    fluxo: tipoMudancaSchema,
    dados: fluxoAprovacaoSchema.pick({
      solicitantes: true,
      caixas: true,
      responsavelReprovacao: true,
    }),
  }),
  z.strictObject({
    tipo: z.literal('aprovacao.papel.alterar'),
    papel: papelAprovacaoIdSchema,
    dados: z.discriminatedUnion('acao', [
      z.strictObject({
        acao: z.literal('criar'),
        nome: z.string().trim().min(1).max(80),
        descricao: textoSchema.optional(),
      }),
      z.strictObject({
        acao: z.literal('renomear'),
        nome: z.string().trim().min(1).max(80),
        descricao: textoSchema.optional(),
      }),
      z.strictObject({ acao: z.literal('desativar') }),
      z.strictObject({ acao: z.literal('reativar') }),
      z.strictObject({
        acao: z.literal('incluir_membro'),
        operador: identificadorSchema,
        nome: z.string().trim().min(1).max(120),
      }),
      z.strictObject({ acao: z.literal('encerrar_membro'), operador: identificadorSchema }),
    ]),
  }),
  // Ajuste 06 (P106-PO-AJUSTE-06-SEGUNDA-APROVACAO): só abre com a segunda aprovação ligada (R-22).
  z.strictObject({
    tipo: z.literal('conta.ativar'),
    parceiro: parceiroIdSchema,
    conta: identificadorSchema,
    dados: z.strictObject({ motivo: textoSchema, referenciaEvidencias: textoSchema }), // SDD-03 C-37
  }),
])

// Ajuste 06: gravada pelo core na abertura de `conta.ativar`; nunca vem do pedido (R-24).
export const politicaAprovacaoSchema = z.object({
  modo: z.enum(['um_operador', 'dois_operadores']),
  configuracaoVersao: z.int().positive(),
})

export const abrirSolicitacaoSchema = z.strictObject({
  conteudo: dadosSolicitacaoSchema,
  versaoBaseAlvo: z.int().nonnegative().nullable(), // null só em criação (parceiro.cadastrar, papel 'criar')
  nota: textoSchema,
})

export const decidirSolicitacaoSchema = z.strictObject({
  rodada: z.int().positive(),
  papel: papelAprovacaoIdSchema.optional(),
  comentario: textoSchema.optional(),
})
export const reprovarSolicitacaoSchema = decidirSolicitacaoSchema.extend({
  comentario: textoSchema,
})

export const reabrirSolicitacaoSchema = z.strictObject({
  versaoAtual: z.int().positive(),
  conteudo: dadosSolicitacaoSchema, // mesmo tipo e mesmo alvo da solicitação (R-12)
  versaoBaseAlvo: z.int().nonnegative().nullable(),
  nota: textoSchema,
})
export const cancelarSolicitacaoSchema = z.strictObject({
  versaoAtual: z.int().positive(),
  motivo: textoSchema,
})

export const caixaSolicitacaoSchema = z.object({
  papel: papelAprovacaoIdSchema,
  papelNome: z.string(),
  situacao: situacaoCaixaSchema,
  decididaPor: z.object({ operador: identificadorSchema, nome: z.string() }).nullable(),
  decididaEm: z.iso.datetime({ offset: true }).nullable(),
  comentario: textoSchema.nullable(),
  podem: z.array(z.object({ operador: identificadorSchema, nome: z.string() })), // "falta fulano": membros ativos aptos
})

export const resumoSolicitacaoSchema = z.object({
  id: identificadorSchema,
  numero: z.int().positive(),
  tipo: tipoMudancaSchema,
  parceiro: identificadorSchema.nullable(),
  situacao: situacaoSolicitacaoSchema,
  rodada: z.int().positive(),
  solicitante: z.object({ operador: identificadorSchema, nome: z.string() }),
  caixas: z.array(caixaSolicitacaoSchema.pick({ papel: true, papelNome: true, situacao: true })),
  criadaEm: z.iso.datetime({ offset: true }),
  atualizadaEm: z.iso.datetime({ offset: true }),
  versao: z.int().positive(),
})

export const solicitacaoSchema = resumoSolicitacaoSchema.extend({
  motivoSituacao: textoSchema.nullable(),
  caixas: z.array(caixaSolicitacaoSchema),
  rodadas: z.array(
    z.object({
      rodada: z.int().positive(),
      fluxoVersao: z.int().positive(),
      conteudo: dadosSolicitacaoSchema,
      antes: z.record(z.string(), z.unknown()).nullable(), // antes × depois (H15.28.a)
      nota: textoSchema,
      abertaPor: identificadorSchema,
      abertaEm: z.iso.datetime({ offset: true }),
      decisoes: z.array(caixaSolicitacaoSchema.omit({ podem: true })),
    }),
  ),
  aplicadaEm: z.iso.datetime({ offset: true }).nullable(),
  politicaAplicada: politicaAprovacaoSchema.nullable(), // Ajuste 06; nulo fora de `conta.ativar`
})

export const listarSolicitacoesSchema = filtrosPaginaSchema.extend({
  situacao: situacaoSolicitacaoSchema.optional(),
  tipo: tipoMudancaSchema.optional(),
  parceiro: identificadorSchema.optional(),
  solicitante: identificadorSchema.optional(),
})

export const contagemSolicitacoesSchema = z.object({
  paraDecidir: z.int().nonnegative(),
  paraResolver: z.int().nonnegative(),
  pendentesPorTipo: z.partialRecord(tipoMudancaSchema, z.int().nonnegative()),
})
```

**Alinhamento de 19/12 (SDD-00, 13.1, linha 19):** as solicitações `cms.*` **nunca** levam a marca ou o conteúdo inteiros. Levam só `{ versaoCms, resumo }` (e `secao` em `cms.conteudo.alterar`; `primeiraConfiguracaoCmsSchema = { itens: [{ secao, versaoCms, resumo }] }`), como define o SDD-B4 (R-17, 4.5). A versão é imutável no CMS (tabelas `cms_*` do core, SDD-B4), então aprovar uma versão é aprovar exatamente aquele conteúdo. O aplicador de `cms.*` grava o **ponteiro de publicação** (`parceiro_publicacao_cms`, SDD-B4 R-21), não a marca. As solicitações `cms.*` são abertas só pelas rotas `/core/v1/cms/*` do SDD-B4 ("enviar para aprovação"); `POST /admin/solicitacoes` com tipo `cms.*` responde `422 use_enviar_do_cms`. Decidir, reabrir, cancelar e ler continuam nas rotas deste SDD.

Também entram em `codigoErroCoreSchema` (SDD-00) os códigos novos da seção 7, e em `rotasCoreV1` as rotas da 4.2. Nada muda em schema existente: **sem quebra**.

### 4.5 O que o BFF da retaguarda e o CMS expõem

- Repassam as rotas como estão, trocando o crachá pelo `X-Ator`. Não guardam solicitação.
- A tela "caixinhas" é `solicitacaoSchema.caixas`: cada papel com `aprovada por X em data`, `falta` com os nomes de `podem`, ou `reprovada` com o comentário.
- O botão Aprovar aparece só quando a solicitação está em `para_decidir` do ator; o servidor recusa de qualquer jeito (RN-24). Para o solicitante, o botão fica desabilitado com o motivo "Você abriu esta solicitação" (H15.28.b).

---

## 5. Regras e invariantes

**Configuração**

- **R-01.** Papéis, membros e fluxos são configuráveis (resposta f), **mas só por solicitação** dos tipos `aprovacao.*`, com o fluxo vigente deles. Não existe rota que mude fluxo, papel ou membro direto. A semente (`sistema`) é a única exceção, só na migração.
- **R-02.** Todo fluxo tem pelo menos um papel solicitante e uma caixinha; um papel aparece no máximo uma vez nas caixinhas; o responsável pela reprovação é papel ativo. Papel `inativo` não entra em fluxo novo. Desativar um papel que está numa caixinha de fluxo vigente é recusado (`422 papel_em_uso`), e o mesmo vale para encerrar o **último** membro ativo desse papel (`422 papel_sem_membro`). As duas checagens rodam na abertura (erro `422`) e de novo na aplicação (vira `desatualizada`, R-14).

**Abertura**

- **R-03.** Existe no máximo **uma** solicitação aberta (`pendente`, `reprovada` ou `desatualizada`) por `alvo_chave` (UQ parcial, 3.5). A segunda recebe `409 solicitacao_aberta_no_alvo` com o `numero` da aberta. Assim duas mudanças no mesmo dado nunca disputam a aplicação.
- **R-04.** `parceiro.cadastrar` reserva o id do parceiro proposto pela `alvo_chave` (`parceiro:{id}:cadastro`). CNPJ e domínio do parceiro novo são conferidos contra parceiros existentes na abertura e **de novo** na aplicação (R-14).
- **R-05.** Só abre quem é membro ativo de um dos papéis solicitantes do fluxo vigente do tipo (`403 sem_permissao`). Padrão: gerente comercial (D2).
- **R-06.** Na abertura e na reabertura, cada papel de caixinha precisa de pelo menos um membro ativo **diferente do solicitante**; senão `422 papel_sem_membro` com o papel em `detalhes`, e nada é gravado. Se os membros existem mas não dá para formar pessoas distintas para todas as caixinhas (R-08), a solicitação abre e fica `pendente` até a configuração de membros mudar.

**Decisão**

- **R-07.** **Paralelo** (resposta f): todas as caixinhas da rodada abrem juntas e podem ser marcadas em qualquer ordem. A solicitação fica `pendente` até a **última** caixinha ser aprovada (D2).
- **R-08.** **Segregação** (RN-23): o solicitante não marca nenhuma caixinha da própria solicitação, mesmo sendo membro do papel (`422 aprovar_propria`). Uma pessoa marca **no máximo uma caixinha por rodada** (`422 uma_caixa_por_pessoa`): a "tripla validação" do parceiro novo são três pessoas (D-06).
- **R-09.** Só decide quem é membro **ativo** do papel da caixinha **no momento da decisão** (`403 sem_permissao`). Quem deixa o papel depois de decidir não desfaz a decisão.
- **R-10.** As caixinhas de uma rodada são copiadas do fluxo vigente **quando a rodada abre**. Mudar o fluxo não mexe em rodadas em andamento; vale na próxima solicitação ou na próxima reabertura.
- **R-11.** **Reprovação** (D2, resposta f, RN-25): qualquer aprovador reprova a sua caixinha com comentário obrigatório. A solicitação vai **na hora** para `reprovada`; as caixinhas sem decisão ficam `encerrada`; as aprovações já dadas nesta rodada ficam no histórico, mas **não valem** para a próxima. A solicitação aparece em `para_resolver` do solicitante e do papel responsável (diretor comercial).
- **R-12.** **Reabertura da mesma solicitação** (resposta f): mesmo `id` e `numero`, `rodada + 1`, conteúdo novo (pode ser igual), nota obrigatória, caixinhas novas **todas em `falta`**, fluxo vigente. Só de `reprovada` ou `desatualizada`, e só pelo solicitante ou por membro do papel responsável pela reprovação (2.2). O tipo e a `alvo_chave` não mudam (outro alvo é outra solicitação). Editar uma solicitação `pendente` não existe: quem quer mudar cancela ou espera a reprovação (RN-25: qualquer edição anula a aprovação; aqui isso é garantido porque toda edição é rodada nova).
- **R-13.** Pedido de decisão com `rodada` diferente da atual: `409 rodada_desatualizada` (o aprovador estava vendo a versão anterior).

**Aplicação**

- **R-14.** Quando a última caixinha é aprovada, **na mesma transação**: o core revalida `dados` no schema do tipo, trava o alvo, confere que a versão do alvo ainda é `versao_base_alvo` (e, em criação, que id, CNPJ e domínio continuam livres; em `aprovacao.*`, a R-02), chama o aplicador do tipo, grava a trilha da mudança com `solicitacao_id` e põe a solicitação em `aprovada` com `encerrada_em`. **Se a conferência falha**, a decisão é gravada, a mudança **não** é aplicada, a solicitação vai para `desatualizada` com `motivo_situacao` (ex.: "O domínio já está em uso"), e a resposta é `200` com essa situação. Se o **aplicador** falhar por defeito (exceção), tudo é desfeito, inclusive a decisão (`500`), e a caixinha continua `falta`.
- **R-15.** Mudança governada **só entra em vigor pelo aplicador** (RN-24). As rotas diretas da 4.2 saem do registro; um teste lista `rotasCoreV1` e falha se alguma escrita de alvo governado estiver lá.
- **R-16.** `aprovada` e `cancelada` são finais: nenhuma rota muda a situação de novo (`409 situacao_invalida`). Corrigir uma mudança aprovada é **outra** solicitação (nada é apagado).
- **R-17.** Cada tipo tem exatamente um schema de conteúdo e um aplicador no código; o teste do catálogo falha se um código de `tipo_mudanca` ativo não tiver os dois.

**Chamadores e dados**

- **R-18.** O BFF dos clientes não alcança nenhuma rota deste SDD (`404 nao_encontrado`, SDD-00 R-21).
- **R-19.** Com o token do CMS, o core só aceita decidir, reabrir, cancelar e ler solicitações de tipos `origem = 'cms'` (abrir é pelas rotas `/core/v1/cms/*` do SDD-B4; 4.4); outros tipos respondem `404 solicitacao_inexistente` (não revela que existem). Com o token da retaguarda, todos.
- **R-20.** Dados pessoais no conteúdo (por exemplo, CPF e telefone do contato do parceiro vindos do Monte seu banco, D5) ficam **só** em `solicitacao_rodada.dados` e `antes`. A trilha guarda o id da solicitação e só os nomes dos campos que mudaram, nunca os valores pessoais (SDD-00 R-15).
- **R-21.** Nada é apagado: rodadas, caixinhas e decisões são só de inclusão; a solicitação muda só nas colunas de 3.10.

**Ativação da conta PJ com segunda aprovação (Ajuste 06, cartão P106-PO-AJUSTE-06-SEGUNDA-APROVACAO; H19.3; ver 3.11)**

- **R-22.** `conta.ativar` só abre com a opção de segunda aprovação **ligada** na configuração vigente do parceiro da conta. Desligada: `422 segunda_aprovacao_desligada` e nada é gravado; a ativação segue o modo `um_operador` (SDD-03, C-36). Ligada, a rota direta de ativação do SDD-03 recusa o pedido (`422 segunda_aprovacao_exigida`, SDD-03 C-39): só o aplicador deste tipo ativa a conta.
- **R-23.** **Nenhum modo dispensa as validações do Ajuste 01.** Na abertura (e na reabertura), com a conta travada, o core confere que ela está `em_abertura` e que a R-35 do SDD-01 está cumprida (empresa validada e Master com poderes confirmados para esta conta); faltando algo, `422 ativacao_pendente` (SDD-03, C-33) e nada é gravado. Na aplicação (R-14), confere **de novo** a situação, a versão da conta e a R-35; se algo mudou, a solicitação vai para `desatualizada` com o motivo e a conta não é ativada. Editar a proposta da conta depois da abertura muda a versão dela e, por isso, também leva a `desatualizada` (a aprovação dada valia para o que foi visto, RN-25).
- **R-24.** **A política fica na solicitação.** Na abertura, o core grava em `politica_aplicada` o modo `dois_operadores` e a versão da configuração lida. Mudar a opção depois **não libera** nenhuma solicitação que já aguarda aprovação: ela não é aprovada, nem cancelada, nem perde a caixinha; a reabertura mantém a mesma política. Ela só termina pela aprovação do segundo operador (aplica), pela reprovação seguida de reabertura ou por cancelamento com motivo (R-12, D-12). Enquanto ela estiver aberta, a rota direta de ativação do SDD-03 recusa o pedido com `409 solicitacao_aberta_no_alvo`, **mesmo com a opção já desligada** (SDD-03, C-42). O que fazer com essas solicitações depois de desligar é a D-14.
- **R-25.** **Duas pessoas diferentes.** O primeiro operador é o solicitante; a R-08 já impede que ele marque a caixinha (`422 aprovar_propria`), e a R-06 recusa a abertura se o papel `operador_ativacao` não tem outro membro ativo além dele (`422 papel_sem_membro`). Assim a mesma pessoa não aprova duas vezes, e até a caixinha ser aprovada a conta fica `em_abertura`, sem movimentar (SDD-03, C-33): ninguém antecipa a ativação. Se o segundo operador precisa ser diferente também de quem validou a empresa ou confirmou o Master é a D-15.
- **R-26.** O aplicador de `conta.ativar` usa o mesmo serviço da transição `em_abertura → ativa` do SDD-03, com o `motivo` e a `referenciaEvidencias` da rodada. A trilha `conta.situacao.alterar` sai com ator = o segundo operador (último aprovador), `solicitacao_id` preenchido e, em `depois`, a referência, a política aplicada e o solicitante (SDD-03, C-37 e C-41). Na retaguarda, quem abre e quem aprova passam pela caixa do onboarding (SDD-B3, 4.5.2), não por Parametrizações (2.2).

---

## 6. Concorrência e idempotência

### 6.1 Travas

Toda escrita roda numa transação `READ COMMITTED` com `lock_timeout = 2s` e `statement_timeout = 5s` (SDD-00 6.1), nesta ordem fixa de travas, para não haver impasse:

1. `SELECT ... FROM core.solicitacao WHERE id = $1 FOR UPDATE` (aprovar, reprovar, reabrir, cancelar).
2. Na aplicação (R-14) e na abertura com alvo existente: a linha do alvo `FOR UPDATE` (`core.parceiro` para `parceiro.*` e `cms.*`; o maior `fluxo_aprovacao` do tipo; `papel_aprovacao`; `core.conta` para `conta.ativar`, Ajuste 06, que também lê a configuração vigente do parceiro dentro da mesma transação).
3. Se a mudança mexe em saldo (nenhum tipo da v1), as contas, pela ordem do SDD-00.

| Corrida                                                               | O que acontece                                                                                                                                                                     |
| --------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dois aprovadores marcam as **duas últimas** caixinhas juntos          | a trava da solicitação serializa; o segundo lê as decisões já confirmadas, vê que é o último e aplica. Exatamente uma aplicação.                                                   |
| Um aprova e outro reprova ao mesmo tempo                              | quem pegar a trava primeiro vence; o segundo vê a situação nova: se a primeira foi reprovação, `409 situacao_invalida`; se foi aprovação não final, a reprovação entra normalmente |
| Mesma pessoa clica em Aprovar duas vezes (chaves diferentes)          | a segunda dá `409 caixa_ja_decidida` (UQ de 3.8)                                                                                                                                   |
| Duas aberturas no mesmo alvo                                          | a UQ parcial de `alvo_chave` deixa passar só uma; a outra `409 solicitacao_aberta_no_alvo`                                                                                         |
| Reabrir e cancelar juntos                                             | trava + `versaoAtual`: o segundo dá `409 conflito_versao`                                                                                                                          |
| Mudança de membro aprovada enquanto o membro decide outra solicitação | a decisão confere o membro **dentro** da transação, depois da trava da solicitação; se a saída do membro confirmou antes, `403 sem_permissao`                                      |

Trava não obtida em 2 s, impasse ou falha de serialização: até 3 repetições e depois `503 tente_novamente` (SDD-00).

### 6.2 Idempotência

Toda escrita exige `Idempotency-Key` (SDD-00 6.2). Escopos: `admin.solicitacoes.abrir`, `admin.solicitacoes.aprovar`, `admin.solicitacoes.reprovar`, `admin.solicitacoes.reabrir`, `admin.solicitacoes.cancelar`. O resumo inclui a rota com o `{id}` e o ator. Quem gera a chave é a **tela** (da retaguarda ou do CMS), **uma por clique** de Confirmar, e o BFF repassa (regra única do SDD-00 6.2, alinhamento de 19/12).

- Repetição com a mesma chave e o mesmo pedido: mesma resposta, `Idempotent-Replayed: true`; nenhuma decisão a mais.
- Erros de negócio (`409`, `422`) são guardados e repetidos, como no SDD-00. Isso inclui `409 rodada_desatualizada` e `409 conflito_versao`: o front recarrega a solicitação e usa chave nova no próximo clique.

---

## 7. Erros

Formato `erroCoreSchema` (SDD-00 7.1). Códigos novos ou usados aqui:

| HTTP | `erro`                        | Mensagem                                                          | Quando                                                                                         |
| ---- | ----------------------------- | ----------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| 400  | `entrada_invalida`            | Confira os dados enviados.                                        | schema do pedido recusou (inclui comentário vazio na reprovação)                               |
| 401  | `nao_autenticado`             | Acesso não autorizado.                                            | token ausente ou errado; `X-Ator` ausente ou não `operador:`                                   |
| 403  | `sem_permissao`               | Você não tem o papel exigido para esta ação.                      | R-05, R-09, reabrir ou cancelar sem ser solicitante nem responsável                            |
| 404  | `solicitacao_inexistente`     | Solicitação não encontrada.                                       | id não existe ou é de tipo fora do token (R-19)                                                |
| 404  | `tipo_inexistente`            | Tipo de mudança não encontrado.                                   | fluxo de tipo desconhecido ou inativo                                                          |
| 404  | `alvo_inexistente`            | O item a alterar não foi encontrado.                              | parceiro, domínio ou papel do pedido não existe                                                |
| 409  | `solicitacao_aberta_no_alvo`  | Já existe a solicitação {numero} aberta para este item.           | R-03                                                                                           |
| 409  | `alvo_alterado`               | Este item mudou desde que você abriu a tela. Recarregue e refaça. | `versaoBaseAlvo` diferente na abertura ou reabertura                                           |
| 409  | `situacao_invalida`           | Esta solicitação não aceita esta ação na situação atual.          | decidir fora de `pendente`; reabrir fora de `reprovada`/`desatualizada`; mexer em final (R-16) |
| 409  | `rodada_desatualizada`        | A solicitação foi reaberta. Recarregue para ver a versão atual.   | R-13                                                                                           |
| 409  | `caixa_ja_decidida`           | Esta aprovação já foi registrada.                                 | UQ de 3.8 por papel                                                                            |
| 409  | `conflito_versao`             | Os dados mudaram. Recarregue e tente de novo.                     | `versaoAtual` errada (SDD-00)                                                                  |
| 422  | `aprovar_propria`             | Quem abriu a solicitação não pode aprová-la.                      | R-08                                                                                           |
| 422  | `uma_caixa_por_pessoa`        | Você já aprovou esta solicitação por outro papel.                 | R-08                                                                                           |
| 422  | `papel_nao_exigido`           | Este papel não aprova esta solicitação.                           | `papel` do pedido não é caixinha da rodada                                                     |
| 422  | `papel_sem_membro`            | Não há quem aprove pelo papel {papel}. Ajuste os membros antes.   | R-06, R-02                                                                                     |
| 422  | `papel_em_uso`                | Este papel está num fluxo em vigor.                               | R-02                                                                                           |
| 422  | `conteudo_invalido`           | A mudança proposta tem dados inválidos.                           | `dados` não passa no schema do tipo; `detalhes` com os campos                                  |
| 422  | `segunda_aprovacao_desligada` | Este parceiro não exige segunda aprovação. Ative a conta direto.  | R-22 (Ajuste 06)                                                                               |
| 422  | `ativacao_pendente` (SDD-03)  | A conta ainda não pode movimentar: faltam validações.             | R-23, na abertura ou reabertura de `conta.ativar`                                              |
| 503  | `tente_novamente`             | Serviço ocupado. Tente de novo em instantes.                      | 6.1                                                                                            |

`desatualizada` **não é erro**: a decisão foi gravada e a resposta é `200` com `situacao: 'desatualizada'` e `motivoSituacao` (R-14). O BFF da retaguarda traduz os `422` e `409` para a mesma mensagem, sem mudar o texto.

---

## 8. Auditoria e log

### 8.1 Ações novas da trilha (`core.trilha`, SDD-00 9.2)

| `acao`                      | `alvo_tipo` / `alvo_id`                                                                                    | `antes` / `depois` (sem dado pessoal, R-20)                               | `motivo`                |
| --------------------------- | ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- | ----------------------- |
| `solicitacao.abrir`         | `solicitacao` / id                                                                                         | — / `{ tipo, alvoChave, rodada: 1, camposAlterados: [...] }`              | a nota                  |
| `solicitacao.aprovar`       | `solicitacao` / id                                                                                         | — / `{ rodada, papel }`                                                   | o comentário, se houver |
| `solicitacao.reprovar`      | `solicitacao` / id                                                                                         | `{ situacao: 'pendente' }` / `{ situacao: 'reprovada', rodada, papel }`   | o comentário            |
| `solicitacao.reabrir`       | `solicitacao` / id                                                                                         | `{ rodada: n }` / `{ rodada: n+1, camposAlterados }`                      | a nota                  |
| `solicitacao.cancelar`      | `solicitacao` / id                                                                                         | `{ situacao }` / `{ situacao: 'cancelada' }`                              | o motivo                |
| `solicitacao.aprovada`      | `solicitacao` / id                                                                                         | `{ situacao: 'pendente' }` / `{ situacao: 'aprovada' }`; ator `sistema`   | "última caixinha"       |
| `solicitacao.desatualizada` | `solicitacao` / id                                                                                         | idem, `desatualizada`; ator `sistema`                                     | o motivo da conferência |
| ação do aplicador           | a do dono do dado (ex.: `parceiro.configuracao.alterar`, `parceiro.situacao.alterar`, `cms.marca.alterar`) | a do SDD dono; ator = **o último aprovador**, `solicitacao_id` preenchido | "Solicitação {numero}"  |
| `seguranca.recusa`          | rota                                                                                                       | —                                                                         | `403` de papel (SDD-00) |

`ator_tipo = 'operador'` em todas, menos as de `sistema`. `motivo` é obrigatório para operador (SDD-00), e aqui sempre existe: nota, comentário ou motivo. `parceiro_id` é o da solicitação (nulo em `parceiro.cadastrar` até aplicar; a linha do aplicador já leva o id novo).

O histórico de uma solicitação na tela vem de `solicitacao_rodada` e `solicitacao_decisao` (não da trilha). A tela de **Logs** da retaguarda lê a trilha e filtra por `solicitacao_id`.

### 8.2 Log técnico

Igual ao SDD-00 9.4: rota sem ids, status, tempo. Nunca grava `dados`, nota, comentário nem nomes. Nível `aviso` para cada `desatualizada` (indica disputa pelo mesmo dado) e para `422 papel_sem_membro` (indica papel vazio na configuração).

---

## 9. Casos de teste

Formato **Dado / Quando / Então**. "[PG]" = exige Postgres; os outros rodam também no repositório em arquivo. Nos exemplos: G = gerente comercial; DC = diretor comercial; DO = diretor operacional; CE = CEO/COO; DC2 = segundo membro do diretor comercial.

### Fluxo do parceiro novo (três aprovadores, paralelo)

- **T-01.** **Dado** o fluxo semente, **quando** G abre `parceiro.cadastrar` para `aurora`, **então** `201`, situação `pendente`, rodada 1, três caixinhas `falta` (DC, DO, CE) com os nomes dos membros em `podem`.
- **T-02.** **Dado** T-01, **quando** CE aprova primeiro, depois DC, **então** a solicitação continua `pendente`, as caixinhas de CE e DC `aprovada` e a de DO `falta`; o parceiro `aurora` **não** existe.
- **T-03.** **Dado** T-02, **quando** DO aprova, **então** `aprovada`, `aplicadaEm` preenchido, o parceiro `aurora` existe com domínio e configuração versão 1, e a trilha tem `parceiro.*` com `solicitacao_id` e ator DO.
- **T-04.** **Dado** T-01, **quando** as três aprovações chegam em ordens diferentes (todas as 6 permutações), **então** o resultado é o mesmo de T-03.

### Dia a dia (diretor comercial)

- **T-05.** **Dado** `aurora` ativo, **quando** G abre `parceiro.configuracao.alterar` com `versaoBaseAlvo` igual à atual, **então** uma caixinha (DC) `falta`; **quando** DC aprova, **então** nova versão de `parceiro_configuracao` com motivo "Solicitação {numero}".
- **T-06.** **Dado** `cms.marca.alterar` aberta pelo CMS com `{ versaoCms: 7, resumo }`, **quando** DC aprova pelo CMS, **então** o ponteiro de publicação da marca do parceiro passa a apontar a versão 7 e a solicitação fica `aprovada`.

### Reprovação e reabertura da mesma solicitação

- **T-07.** **Dado** T-02 (CE e DC aprovaram), **quando** DO reprova com comentário, **então** `reprovada`, caixinha de DO `reprovada`, nenhuma `falta` (a que sobrasse fica `encerrada`), e a solicitação aparece em `para_resolver` de G e de DC.
- **T-08.** **Dado** uma reprovação sem comentário, **quando** chega, **então** `400 entrada_invalida` e nada muda.
- **T-09.** **Dado** T-07, **quando** G reabre com conteúdo corrigido e nota, **então** mesmo `id` e `numero`, `rodada = 2`, três caixinhas **novas** em `falta` (as aprovações de CE e DC da rodada 1 não valem), e o detalhe mostra as duas rodadas.
- **T-10.** **Dado** T-07, **quando** DC (responsável pela reprovação) reabre, **então** `200`; **quando** DO (aprovador, não responsável) tenta reabrir, **então** `403 sem_permissao`.
- **T-11.** **Dado** a rodada 2 aberta, **quando** CE manda aprovar com `rodada: 1`, **então** `409 rodada_desatualizada`.
- **T-12.** **Dado** uma solicitação `pendente`, **quando** G tenta reabrir, **então** `409 situacao_invalida`.

### Segregação e papéis

- **T-13.** **Dado** G também membro de `diretor_comercial`, **quando** G aprova a própria solicitação, **então** `422 aprovar_propria`.
- **T-14.** **Dado** DC também membro de `ceo_coo`, **quando** DC aprova como `diretor_comercial` e depois como `ceo_coo` na mesma rodada, **então** a segunda dá `422 uma_caixa_por_pessoa`.
- **T-15.** **Dado** um operador sem papel de caixinha, **quando** aprova, **então** `403 sem_permissao` e trilha `seguranca.recusa`.
- **T-16.** **Dado** DC com dois papéis exigidos na rodada, **quando** aprova sem `papel`, **então** `400 entrada_invalida` (`detalhes` em `papel`); com um só papel exigido, o core escolhe sozinho.
- **T-17.** **Dado** `papel: 'gerente_comercial'` num pedido de aprovação, **quando** chega, **então** `422 papel_nao_exigido`.
- **T-18.** **Dado** DO saiu do papel (`fim` preenchido) depois de aprovar a rodada, **quando** a última caixinha é aprovada, **então** a aprovação de DO continua valendo e a solicitação é aplicada.
- **T-19.** **Dado** DO saiu do papel **antes** de decidir, **quando** DO aprova, **então** `403 sem_permissao`.
- **T-20.** **Dado** o papel `diretor_operacional` sem membro além do solicitante, **quando** abre `parceiro.cadastrar`, **então** `422 papel_sem_membro` e nada gravado.
- **T-21.** **Dado** um operador sem papel solicitante, **quando** abre qualquer tipo, **então** `403 sem_permissao`.

### Um por alvo, versões e aplicação

- **T-22.** **Dado** uma `parceiro.configuracao.alterar` `pendente` em `aurora`, **quando** outra é aberta para o mesmo parceiro, **então** `409 solicitacao_aberta_no_alvo` com o número da primeira; uma `parceiro.alterar` (outro alvo) abre normalmente.
- **T-23.** **Dado** a configuração de `aurora` na versão 3, **quando** G abre com `versaoBaseAlvo: 2`, **então** `409 alvo_alterado`.
- **T-24.** **Dado** dois `parceiro.cadastrar` pendentes com ids diferentes e o **mesmo domínio**, **quando** o primeiro é aprovado e depois a última caixinha do segundo é aprovada, **então** o segundo vai para `desatualizada` com "O domínio já está em uso", a decisão fica gravada, nada é aplicado, e a resposta é `200`.
- **T-25.** **Dado** T-24, **quando** G reabre com outro domínio, **então** rodada 2 com caixinhas novas.
- **T-26.** **Dado** um aplicador que lança erro (simulado), **quando** a última caixinha é aprovada, **então** `500 erro_interno`, a decisão **não** fica gravada, a caixinha continua `falta` e o alvo não muda.
- **T-27.** **Dado** uma solicitação `aprovada`, **quando** alguém tenta reprovar, reabrir ou cancelar, **então** `409 situacao_invalida`.
- **T-28.** **Dado** `rotasCoreV1`, **quando** o teste do registro roda, **então** não há `POST /admin/parceiros`, `PATCH /admin/parceiros/{p}`, `/situacao`, `/dominios` nem `POST /admin/parceiros/{p}/configuracao` (R-15).
- **T-29.** **Dado** o catálogo `tipo_mudanca`, **quando** o teste roda, **então** todo código ativo tem schema e aplicador no código (R-17).

### Configuração do próprio workflow

- **T-30.** **Dado** o fluxo `parceiro.alterar` versão 1, **quando** uma `aprovacao.fluxo.alterar` que acrescenta DO às caixinhas é aprovada, **então** existe a versão 2; uma `parceiro.alterar` já pendente continua com **uma** caixinha (R-10); a próxima aberta tem duas.
- **T-31.** **Dado** T-30 e uma `parceiro.alterar` reprovada aberta antes, **quando** é reaberta, **então** a rodada 2 já usa a versão 2 (duas caixinhas).
- **T-32.** **Dado** uma `aprovacao.fluxo.alterar` com `caixas: []` ou com papel repetido, **quando** aberta, **então** `422 conteudo_invalido`.
- **T-33.** **Dado** `diretor_operacional` em caixinha de fluxo vigente, **quando** uma `aprovacao.papel.alterar` `desativar` é aprovada, **então** a solicitação vai para `desatualizada` com o motivo `papel_em_uso` e o papel continua ativo.
- **T-34.** **Dado** uma `aprovacao.papel.alterar` `incluir_membro` aprovada, **quando** o novo membro abre a caixa, **então** vê as solicitações `pendente` com caixinha `falta` do papel, inclusive as abertas antes da inclusão.

### Caixa de entrada e contagem

- **T-35.** **Dado** 3 pendentes com caixinha de DC em `falta`, 1 em que DC já aprovou e 1 aberta pelo próprio DC, **quando** DC lê `visao=para_decidir`, **então** vê as 3; `contagem.paraDecidir = 3`.
- **T-36.** **Dado** uma reprovada de G, **quando** G e DC leem `para_resolver`, **então** os dois a veem; DO não.
- **T-37.** **Dado** o token do CMS, **quando** lista solicitações, **então** só aparecem tipos `cms.*`; **quando** pede o detalhe de uma `parceiro.alterar` pelo id, **então** `404 solicitacao_inexistente` (R-19).
- **T-38.** **Dado** o token do BFF dos clientes, **quando** chama qualquer rota deste SDD, **então** `404 nao_encontrado`.

### Concorrência e idempotência

- **T-39.** [PG] **Dado** T-01 com só CE já aprovado (faltam DC e DO), **quando** DC e DO aprovam ao mesmo tempo, **então** as duas respostas são `200`, a solicitação termina `aprovada`, o parceiro é criado **uma** vez, e há exatamente três decisões e uma linha de trilha do aplicador.
- **T-40.** [PG] **Dado** uma pendente, **quando** DC aprova e DC2 aprova a mesma caixinha ao mesmo tempo, **então** um `200` e outro `409 caixa_ja_decidida`; uma decisão só.
- **T-41.** [PG] **Dado** uma pendente com caixinhas DC e DO, **quando** DC aprova e DO reprova ao mesmo tempo, **então** o resultado é coerente com a ordem das travas: ou (aprovada DC, reprovada DO, situação `reprovada`) ou (reprovada DO, e DC recebe `409 situacao_invalida`); nunca `aprovada`.
- **T-42.** [PG] **Dado** duas aberturas simultâneas no mesmo alvo, **quando** rodam, **então** exatamente uma `201` e outra `409 solicitacao_aberta_no_alvo`.
- **T-43.** **Dado** uma aprovação com chave K, **quando** repetida com K, **então** a mesma resposta com `Idempotent-Replayed: true` e uma decisão só.
- **T-44.** **Dado** reabrir e cancelar com a mesma `versaoAtual` ao mesmo tempo, **quando** rodam, **então** um `200` e outro `409 conflito_versao`.

### Auditoria e dados

- **T-45.** **Dado** um ciclo completo (abrir, reprovar, reabrir, aprovar), **quando** a trilha é lida por `solicitacao_id`, **então** tem `abrir`, `reprovar`, `reabrir`, `aprovar` (por caixinha), `aprovada` e a ação do aplicador, nessa ordem, cada uma com ator e motivo.
- **T-46.** **Dado** um `parceiro.cadastrar` com CPF e telefone do contato, **quando** a trilha e o log técnico são procurados por esses valores, **então** não aparecem (R-20).
- **T-47.** [PG] **Dado** o papel `core_app`, **quando** tenta `UPDATE` em `solicitacao_decisao` ou `DELETE` em qualquer tabela deste SDD, **então** o banco recusa.
- **T-48.** **Dado** uma tentativa de pular o workflow chamando `PATCH /core/v1/admin/parceiros/aurora` com o token da retaguarda, **quando** chega, **então** `404 nao_encontrado` e nada muda (RN-24).

### Ativação da conta PJ com segunda aprovação (Ajuste 06, cartão P106-PO-AJUSTE-06-SEGUNDA-APROVACAO)

Nos exemplos: A1 e A2 = dois membros de `operador_ativacao`; conta C `em_abertura` do parceiro `aurora`, com empresa validada e Master com poderes confirmados.

- **T-49.** **Dado** a opção desligada (padrão), **quando** A1 abre `conta.ativar` para C, **então** `422 segunda_aprovacao_desligada` e nada é gravado; **quando** A1 pede a ativação direta (SDD-03), **então** C fica `ativa` (modo `um_operador`).
- **T-50.** **Dado** a opção ligada, **quando** A1 abre `conta.ativar` para C, **então** `201`, uma caixinha (`operador_ativacao`) em `falta`, `politicaAplicada = { modo: 'dois_operadores', configuracaoVersao }` e C continua `em_abertura`.
- **T-51.** **Dado** T-50, **quando** A1 aprova a própria solicitação, **então** `422 aprovar_propria` e C continua `em_abertura`; **quando** A1 pede a ativação direta, **então** `409 solicitacao_aberta_no_alvo` (R-24, R-25).
- **T-52.** **Dado** T-50, **quando** A2 aprova, **então** `aprovada`, C `ativa`, e a trilha `conta.situacao.alterar` tem ator A2, `solicitacao_id`, solicitante A1, a referência e a política aplicada (R-26).
- **T-53.** **Dado** T-50 e depois uma `parceiro.configuracao.alterar` aprovada que **desliga** a opção, **quando** a solicitação é lida, **então** continua `pendente`, com a mesma caixinha e a mesma `politicaAplicada`; C continua `em_abertura`; a ativação direta dá `409 solicitacao_aberta_no_alvo` (R-24).
- **T-54.** **Dado** a opção ligada e a empresa de C com validação pendente, **quando** A1 abre `conta.ativar`, **então** `422 ativacao_pendente` e nada é gravado (R-23).
- **T-55.** **Dado** T-50 e a proposta de C editada depois da abertura, **quando** A2 aprova, **então** `desatualizada` com o motivo, a decisão fica gravada e C continua `em_abertura` (R-23).
- **T-56.** **Dado** a opção ligada e A1 como único membro de `operador_ativacao`, **quando** A1 abre `conta.ativar`, **então** `422 papel_sem_membro` e nada é gravado (R-25).

---

## 10. Migração do que o core simulado já faz

### 10.1 Hoje

| Peça                                   | O que faz hoje                                                                                 | Lacuna                                                           |
| -------------------------------------- | ---------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `apps/core/src`                        | contas, lançamentos, transferência, ajuste, boletos, semente. **Nenhum** parceiro nem workflow | tudo deste SDD é novo; não há dado a converter                   |
| `apps/cms/src/servidor.ts`             | `POST /api/cms/marcas` e `PUT /api/cms/marcas/{id}` gravam a marca **direto**, sem aprovação   | passa a abrir `cms.marca.alterar` em vez de gravar               |
| `apps/retaguarda/src/admin.ts`         | chama `/core/admin/*` direto pelo proxy do Vite                                                | ganha as telas de solicitação quando o BFF da retaguarda existir |
| `packages/contratos/src/aprovacoes.ts` | Aprovações do **IB** (pendências de clientes)                                                  | não muda; não é este motor                                       |

### 10.2 Etapas

Cada etapa é um cartão, entra na `develop` com `npm run check` verde e **não muda nada que o IB veja**.

| Etapa  | O quê                                                                                                                                                                       | Quem      | Pronto quando                                                                              |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | ------------------------------------------------------------------------------------------ |
| **W0** | Contratos da 4.4 (`core-aprovacao-sinergia.ts`), códigos de erro novos em `codigoErroCoreSchema`, rotas em `rotasCoreV1`, OpenAPI regerado                                  | arquiteto | testes do pacote e de deriva verdes                                                        |
| **W1** | Motor em arquivo: papéis, membros, fluxos com semente, solicitação, rodadas, caixinhas, decisões, caixa de entrada, contagem; aplicadores **falsos** que só gravam a trilha | backend   | T-01 a T-23, T-27, T-30 a T-38, T-43 a T-46 verdes no repositório em arquivo               |
| **W2** | Migração `0008_workflow.sql` (tabelas 3.1 a 3.8, índices, privilégios 3.10, política `core_app_tudo`, coluna `trilha.solicitacao_id`, semente) e repositório Postgres       | backend   | a mesma suíte roda em arquivo e em Postgres; T-39 a T-42 e T-47 verdes                     |
| **W3** | Aplicadores reais de `parceiro.*` sobre os serviços do SDD-01 e do SDD-00; retirada das rotas diretas de `rotasCoreV1`                                                      | backend   | T-03, T-05, T-24 a T-26, T-28, T-29, T-48 verdes. **Depende** do SDD-01 entregue           |
| **W4** | CMS: o servidor do CMS chama o core com `CORE_TOKEN_CMS` (D-03) e abre `cms.marca.alterar`; aplicador de marca                                                              | backend   | T-06 e T-37 verdes; marca só muda depois da aprovação. **Depende** do SDD do CMS e de D-03 |
| **W5** | Telas: caixinhas, caixa de entrada, sino e cartão do Dashboard na retaguarda; botões no CMS                                                                                 | front-web | critérios das histórias do PO; T-35 e T-36 vistos na tela                                  |

**Membros reais na semente.** A migração cria os quatro papéis **sem membros** fora de `demo`; os primeiros membros entram por um script de implantação (`sistema`, com motivo "Implantação"), lendo uma lista que o Tide fornece (D-05). Em `CORE_AMBIENTE=demo`, a semente cria operadores fictícios: `op-gerente`, `op-dir-comercial`, `op-dir-comercial-2`, `op-dir-operacional`, `op-ceo` (um por papel, dois no diretor comercial para os testes de corrida).

**Como voltar atrás.** W1 e W2 são só código e tabelas novas. W3 é o único passo que muda comportamento: para voltar, as rotas diretas entram de novo em `rotasCoreV1` (o serviço é o mesmo), e as solicitações abertas ficam guardadas para quando o workflow voltar.

### 10.3 O que cada um muda

- **Backend (core):** W1 a W4. O tipo `conta.ativar` (Ajuste 06, 3.11) entra no catálogo em W1 com aplicador falso e ganha o aplicador real junto com a transição de situação do SDD-03 (T-49 a T-56); depende do campo da opção na configuração do parceiro (SDD-00, seção 8).
- **BFF da retaguarda:** repassar as rotas da 4.2, repassar a `Idempotency-Key` que a tela gera por clique (SDD-00 6.2), consultar a contagem para o sino.
- **CMS:** em W4, trocar a gravação direta por abertura de solicitação; mostrar caixinhas e situação.
- **Front-web (retaguarda):** telas de W5. **IB e app:** nada.

---

## 11. Dúvidas em aberto

Nenhuma bloqueia W0 a W2. Cada uma traz a recomendação; até o Tide responder, os devs seguem a recomendação.

- **D-01 [aberto] Onde se configura o workflow** (E15, A1). **Recomendação:** em Parametrizações da retaguarda, numa aba "Aprovações" com papéis, membros e fluxos por tipo; toda mudança ali vira solicitação `aprovacao.*` (R-01). O core não depende da resposta.
- **D-02 [aberto] Quais mudanças do dia a dia vão ao workflow** (E15, A4). O Tide disse "qualquer troca". **Recomendação:** todas as do catálogo 3.3, sem isenção. Se o Tide isentar alguma, a isenção vira um tipo sem fluxo, decisão explícita, e não uma regra escondida no código; hoje o core exige ao menos uma caixinha (R-02).
- **D-03 [aberto] Como o CMS chama o core.** (Levada ao SDD-00 como D-13 em 19/12; o SDD-00 já tem o terceiro token em 2.1 e 6.5.) O SDD-00 prevê só dois chamadores; o CMS é sistema à parte, com acesso próprio (D4), e precisa abrir e aprovar solicitações. **Recomendação:** um terceiro token, `CORE_TOKEN_CMS`, limitado às rotas deste SDD para tipos `cms.*` e às leituras de marca e conteúdo (R-19). A alternativa, passar pelo BFF da retaguarda, mistura os dois acessos que o Tide quis separados.
- **D-04 [aberto] Aviso urgente e suspensão urgente** (E15, A2). Pela D2 tudo passa pelo diretor comercial. A RN-26 deixava o aviso urgente sem revisão, e suspender um parceiro (Q14.11) pode ser urgente (fraude, incidente). **Recomendação:** sem atalho na v1: o diretor comercial aprova pelo celular, e a solicitação mostra "urgente" no topo da caixa dele. Se o Tide quiser atalho, criar um tipo `*.urgente` com fluxo próprio (por exemplo, qualquer diretor) e revisão depois, nunca uma rota que pule o core.
- **D-05 [aberto] Quem aprova mudança de papéis, membros e fluxos.** Ninguém disse; é o ponto mais sensível (quem se põe no papel de CEO aprova parceiro sozinho). **Recomendação:** abrem o diretor operacional ou o CEO/COO; aprovam **os dois** papéis (com R-08, duas pessoas diferentes); a reprovação volta ao CEO/COO. Os primeiros membros entram por script de implantação com a lista do Tide.
- **D-06 [aberto] "CEO ou COO" é um papel ou dois?** O Tide disse "o CEO (ou COO)". **Recomendação:** um papel `ceo_coo` com os dois como membros; qualquer um deles marca a caixinha. E a "tripla validação" exige três **pessoas** diferentes (R-08): confirmar com o Tide que uma pessoa com dois cargos não marca duas caixinhas.
- **D-07 [aberto] A primeira configuração do CMS** (Novo parceiro do CMS, D1) é "entrada do parceiro novo" (três aprovadores) ou dia a dia (diretor comercial)? **Recomendação:** três aprovadores, porque é a primeira vez que o banco do parceiro vai ao ar com a marca dele; fica como tipo próprio (`cms.primeira_configuracao`), então mudar é só configurar o fluxo.
- **D-08 [aberto] Solicitações Gerais** (handoff 4.9: pedidos de clientes, como aumento de limite) usam este motor? **Recomendação:** não na v1. O motor é genérico e aceita depois um tipo `cliente.*` com papel de atendimento, mas esses pedidos têm prazo, resposta ao cliente e dado de cliente (exigem `X-Motivo`), o que pede um SDD próprio.
- **D-09 [aberto] Abertura de conta, ajuste e estorno pelo workflow** (handoff 4.2 passo 7; D-09 do SDD-00; mudanças em lote da Gestão de contas, handoff 4.4). **Recomendação:** abertura de conta sem workflow na v1 (o Onboarding já é operado pela Sinergia com motivo); ajuste e estorno acima de um valor configurável entram como tipos `financeiro.*` num cartão próprio, porque mexem em saldo e precisam das travas de conta do SDD-00. **Atualização (Ajuste 06, Tide 19/12/2026, cartão P106-PO-AJUSTE-06-SEGUNDA-APROVACAO):** a **ativação** da conta PJ passa pelo workflow quando o parceiro tem a segunda aprovação ligada (3.11, tipo `conta.ativar`); desligada (padrão), continua sem workflow. Ajuste e estorno seguem como acima.
- **D-10 [aberto] Prazo e lembrete.** Nenhuma fonte diz se uma solicitação expira ou se o aprovador recebe lembrete. **Recomendação:** sem prazo nem expiração na v1; a caixa mostra "aberta há N dias" e a contagem alimenta o sino. Lembrete por e-mail fica para quando houver serviço de aviso.
- **D-11 [aberto] O solicitante pode ser outro papel além do gerente comercial?** A D2 diz "quem faz é o gerente comercial". **Recomendação:** semente só com `gerente_comercial`; como é configurável (resposta f), o Tide inclui o diretor comercial se quiser, e a R-08 continua impedindo que ele aprove o que abriu.
- **D-12 [aberto] Cancelar.** Nenhuma fonte fala em desistir de uma solicitação. **Recomendação:** permitir ao solicitante e ao responsável pela reprovação (diretor comercial), com motivo; sem isso, uma reprovada sem conserto prende o alvo para sempre (R-03).
- **D-13 [aberto, dúvida para o Tide] Quem é o "operador autorizado" na segunda aprovação** (Ajuste 06, cartão P106-PO-AJUSTE-06-SEGUNDA-APROVACAO; H19.3). A decisão diz "segundo operador autorizado e distinto do primeiro", sem dizer qual autorização. **Recomendação:** um papel próprio `operador_ativacao`, que abre e aprova `conta.ativar`, com pelo menos duas pessoas quando algum parceiro liga a opção; na retaguarda, a mesma caixa de liberação proposta na DR-20 do SDD-B3. Assim quem só cadastra não ativa conta, e os diretores não viram fila de onboarding. Os membros entram como os demais papéis (`aprovacao.papel.alterar`, D-05).
- **D-14 [aberto, dúvida para o Tide] O que fazer com solicitações abertas quando a opção é desligada** (Ajuste 06). A decisão manda não liberar automaticamente. **Recomendação:** elas seguem até o fim com a política gravada (R-24); se a Sinergia quiser usar o modo de um operador para aquela conta, um dos operadores cancela a solicitação com motivo, e só depois a ativação direta é aceita. O cancelamento fica na trilha, então a troca de modo é sempre um ato de alguém, nunca efeito da configuração.
- **D-15 [aberto, dúvida para o Tide] O segundo operador pode ser quem validou a empresa ou confirmou o Master?** (Ajuste 06.) A decisão exige só que seja diferente do primeiro (quem abriu a solicitação). **Recomendação:** na v1, exigir apenas isso (R-25); a tela mostra ao segundo operador quem validou e quem confirmou. Se o Tide quiser separar também essas etapas, o core passa a recusar a aprovação de quem marcou a validação ou a confirmação daquela conta, com um código próprio.
