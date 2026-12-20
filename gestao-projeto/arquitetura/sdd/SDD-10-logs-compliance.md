# SDD-10 · Logs e compliance

**Situação:** proposta do arquiteto, para os devs de backend · **Data:** 18/12/2026 · **Cartão:** P57-SDD-10 · **Depende de:** [SDD-00](SDD-00-fundacao.md), [SDD-01](SDD-01-multitenant-identidade.md) · **Usa nomes reservados para:** SDD-02 (permissões), SDD-03 a SDD-05 (contas, transferências, Pix).

Este documento diz como o core **registra e mostra** três coisas: (1) todo acesso da Sinergia a dado de cliente, com **motivo informado antes de abrir**; (2) a trilha de operações e de mudanças de permissão; (3) a guarda e a consulta desses registros na tela **Logs** da retaguarda e no **Histórico** da conta no IB. A trilha em si (`core.trilha`, selagem, mesma transação) nasceu no SDD-00; aqui ela ganha catálogo fechado, regras de motivo, consulta, exportação, conferência de integridade e prazo de guarda. Não repete o que o SDD-00 e o SDD-01 já dizem.

## Fontes e precedência

| Fonte                                              | O que vale dela aqui                                                                                                                                                                                                                                   |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Tide, 18/12 (`LEIA-ME.md` dos anexos)              | Core em Node com TypeScript; um BFF só para IB web e app                                                                                                                                                                                               |
| Handoff, Q14.6 (respostas das 19h40, no E14)       | Sinergia com **acesso total**, **log** de todo acesso a dado de cliente (quem e por quê), **motivo obrigatório antes de abrir**; dashboards agregados livres; pode editar permissões no lugar do Master, com log. **Se o parceiro vê o log: [aberto]** |
| Handoff, 4.7 Logs [Prévia]                         | Objetivo "auditoria e compliance: quem fez o quê, quando e de onde"; fala do Tide "A Sinergia tem que ter auditoria e compliance de tudo". Filtros e colunas são **proposta**; a tela é prévia                                                         |
| E14: H14.13, H14.14, RN-05, RN-25, RN-27, RN-39    | Histórico da conta, log da Sinergia, isolamento, registro imutável, recusa registrada no histórico de segurança                                                                                                                                        |
| E15: RN-47, RN-48                                  | Auditoria só acrescenta, com IP, aparelho e motivo; guarda mínima de **5 anos (verificar)**; exportar é registrado                                                                                                                                     |
| `matriz-de-permissoes.md`                          | Gestão de acessos (e o Histórico dela) é só do Master; Sinergia edita no lugar do Master com log e motivo                                                                                                                                              |
| SDD-00 (seções 3.2, 3.4, 4.1, 9; D-04)             | `core.trilha`, `trilha_selo`, `X-Motivo`, `acesso_dado_cliente`, `seguranca.recusa`, log técnico de 30 dias, guarda recomendada de 10 anos                                                                                                             |
| SDD-01 (seções 3.9, 8)                             | Ator `pessoa`, ações de parceiro, empresa, pessoa, credencial, vínculo, Master e sessão                                                                                                                                                                |
| Tide, Ajuste 10 de 20/12 (SDD-03 3.9, C-64 a C-70) | Escrow: prazo vencido e contestação vão para análise manual, com **motivo, responsável e evidências** registrados na trilha e sem saída de dinheiro (cartão P110-PO-AJUSTE-10-ESCROW-VENCIMENTO; 8.1, T-53)                                            |

Não há conflito entre ADR e épico neste assunto. O SDD-01 já registrou que a visibilidade do log ao parceiro segue [aberto] (Q14.6), e não "visível" como na ADR-001; este SDD mantém isso (D-02).

---

## 1. Objetivo e escopo

### Objetivo

Que qualquer pergunta de compliance do tipo "**quem** viu ou mudou **o quê**, **quando**, **de onde** e **por quê**" tenha resposta no core, com prova de que o registro não foi alterado, e que nenhuma pessoa da Sinergia consiga ver dado de cliente sem antes dizer o motivo.

### Entra

1. **Abertura de acesso** da Sinergia a dado de cliente: motivo e categoria informados **antes** de abrir, com alcance (empresa, conta ou pessoa) e validade.
2. **Classificação das rotas** do core pelo tipo de dado que devolvem (nenhum, agregado, lista, detalhe), que decide se a rota exige motivo e o que grava.
3. **Catálogo fechado de ações** da trilha (todas as dos SDD-00 e SDD-01, as novas deste SDD e os nomes reservados para SDD-02 a SDD-05), com área, categoria e onde cada ação aparece.
4. Trilha de **operações** (dinheiro) e de **mudanças de permissão e acesso**: o que cada linha precisa ter.
5. **Registro das recusas** (RN-39) no histórico de segurança da conta.
6. **Consulta** na retaguarda (Logs): filtros, paginação, detalhe, exportação em CSV, consulta por pessoa (pedido de titular).
7. **Histórico da conta** no IB (H14.13): o que o Master vê.
8. **Integridade:** conferência dos selos registrada, âncora diária, regra para a selagem não perder linha.
9. **Guarda (retenção)** de cada tipo de registro.

### Não entra (e onde fica)

| Assunto                                                                     | Onde                                                                         |
| --------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Formato básico da trilha, selagem em lote, log técnico, `X-Motivo`          | SDD-00, seção 9 (aqui só se amplia)                                          |
| Quais ações de vínculo, sessão e cadastro existem                           | SDD-01, seção 8.1 (aqui entram no catálogo)                                  |
| Ações de matriz e alçada, e o `pode()` que gera `sem_permissao`             | SDD-02 (aqui só os nomes reservados)                                         |
| Papéis da Sinergia (quem vê ou exporta Logs) e login da retaguarda (crachá) | SDD do BFF da retaguarda; aqui fica a recomendação (D-06)                    |
| Central de Download (arquivo gerado em segundo plano, sino, validade)       | tela prévia do handoff (4.6); fora da fila                                   |
| Auditoria do CMS (publicar, revisar, aprovar marca)                         | E15 (RN-47); o CMS grava a própria auditoria. Ver D-12 sobre juntar nos Logs |
| Workflow de aprovação da retaguarda (X9)                                    | SDD próprio da retaguarda; o core grava só o aprovado, com a linha da trilha |
| Desenho das telas Logs e Histórico                                          | design (as duas telas são prévia); aqui só o que a API entrega               |
| Telas, código, migrações aplicadas, mudança em `packages/contratos`         | fora deste cartão                                                            |

---

## 2. Atores e permissões

### 2.1 Atores

| Ator                     | O que faz neste SDD                                                 | Como chega ao core                                                                            |
| ------------------------ | ------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Operador da Sinergia     | abre acesso com motivo, lê dado de cliente, consulta e exporta Logs | BFF da retaguarda, `CORE_TOKEN_RETAGUARDA`, `X-Ator: operador:<id>`, `X-Acesso` ou `X-Motivo` |
| Master (vínculo)         | lê o Histórico da própria conta                                     | BFF dos clientes, `X-Sessao` (SDD-01)                                                         |
| Operador do IB (vínculo) | não lê o Histórico; suas recusas são registradas                    | BFF dos clientes, `X-Sessao`                                                                  |
| Sistema                  | sela a trilha, confere os selos, grava a âncora diária              | tarefa interna, sem HTTP                                                                      |

### 2.2 Operação × quem pode

O Histórico de acessos é uma aba da **Gestão de acessos**, que é **só do Master** (RN-29, matriz linha "Gestão de acessos"). A tela Logs é da retaguarda; o core não conhece os papéis da Sinergia (crachá é do BFF da retaguarda), então o BFF da retaguarda confere o papel e o core **registra** quem fez.

| Operação                                                   | IB (área e caixa)                 | Retaguarda (Sinergia)                                              |
| ---------------------------------------------------------- | --------------------------------- | ------------------------------------------------------------------ |
| Abrir acesso a empresa, conta ou pessoa (motivo)           | —                                 | sim, qualquer operador (papel: D-06)                               |
| Encerrar o próprio acesso aberto                           | —                                 | sim, só o dono do acesso                                           |
| Ler detalhe de dado de cliente                             | regras do SDD de cada área        | só com acesso aberto que cubra o alvo, ou `X-Motivo` avulso (R-04) |
| Ler lista ou busca de cadastro (empresas, contas)          | —                                 | sim, sem motivo, registrado (R-06; ver D-03)                       |
| Ler painéis agregados por parceiro                         | —                                 | sim, livre (Q14.6)                                                 |
| Consultar Logs (lista e detalhe)                           | —                                 | sim, registrado em `logs.consultar` (papel: D-06; motivo: D-07)    |
| Exportar Logs em CSV                                       | —                                 | sim, registrado em `logs.exportar` (RN-48; papel: D-06)            |
| Consultar a trilha de uma pessoa (pedido de titular, LGPD) | —                                 | sim, **com motivo** (é dado de cliente)                            |
| Ver o estado da integridade (selos e conferências)         | —                                 | sim                                                                |
| Ver o Histórico da própria conta                           | **só Master** (Gestão de acessos) | sim, com motivo (é dado de cliente)                                |
| Ver acessos da Sinergia no Histórico da conta              | **[aberto]** (Q14.6; D-02)        | —                                                                  |
| Editar, apagar ou ocultar qualquer registro                | **ninguém** (RN-25, H14.13.c)     | **ninguém**, nem a Sinergia (RN-47)                                |

Recomendação para os papéis (D-06), tirada da tabela de perfis do E15 para a Sinergia: ver Logs, todos os papéis da Sinergia, inclusive "Consulta Sinergia" (compliance); exportar, só administrador e compliance.

---

## 3. Modelo de dados no Supabase/PostgreSQL

Valem os princípios P1 a P8 do SDD-00: esquema `core`, papel `core_app` sem `DELETE`, ids `text`, `timestamptz` em UTC, nada é apagado, correção por novo registro. Não há dinheiro neste SDD (valores que aparecem dentro de `antes`/`depois` seguem em centavos inteiros, R-01 do SDD-00).

```mermaid
erDiagram
  ACESSO_CLIENTE ||--o{ TRILHA : "justifica"
  TRILHA }o--|| TRILHA_SELO : "selada por"
  TRILHA_SELO ||--o{ TRILHA_CONFERENCIA : "conferido em"
  PARCEIRO ||--o{ TRILHA : "dono da linha"
  PARCEIRO ||--o{ ACESSO_CLIENTE : "alvo de"
```

### 3.1 `core.trilha` (amplia o SDD-00)

Colunas novas ou com regra nova (as outras seguem o SDD-00, 3.2):

| Coluna             | Tipo          | Regra                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ------------------ | ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ator_tipo`        | `text`        | `NOT NULL`, `CHECK (ator_tipo IN ('vinculo','pessoa','operador','publico','visitante','sistema'))` (`pessoa` vem do SDD-01; `publico` do SDD-07; `visitante` do SDD-B2; lista única no SDD-00 4.1)                                                                                                                                                                                                                               |
| `acao`             | `text`        | `NOT NULL`; **só** valores do catálogo (seção 8.1). `CHECK (acao ~ '^[a-z_]+(\.[a-z_]+)*$')` no banco; a lista fechada é conferida no core (R-12)                                                                                                                                                                                                                                                                                |
| `motivo`           | `text`        | obrigatório quando `ator_tipo = 'operador'`, **exceto** nas ações com `exigeMotivo: false` no `catalogoTrilha` (R-12a): `CHECK (ator_tipo <> 'operador' OR motivo IS NOT NULL OR acao IN ('acesso_lista_cliente','acesso_cliente.encerrar','logs.consultar','logs.exportar','trilha.conferir','seguranca.recusa'))`; até 500 caracteres. A lista do `CHECK` é cópia da do catálogo e o teste T-02 confere que as duas são iguais |
| `acesso_id`        | `text`        | **nova**; nulo; FK → `acesso_cliente(id)`; preenchida quando a linha nasce de uma leitura ou ação sob um acesso aberto                                                                                                                                                                                                                                                                                                           |
| `categoria_motivo` | `text`        | **nova**; nulo; cópia da categoria do acesso (3.2), para filtrar sem junção                                                                                                                                                                                                                                                                                                                                                      |
| `dispositivo`      | `text`        | **nova**; nulo; valor do `X-Dispositivo` (SDD-00 4.1): identificador do aparelho quando o BFF o conhece, senão o resumo do agente; até 200 caracteres (RN-47 pede "de onde: IP e aparelho")                                                                                                                                                                                                                                      |
| `solicitacao_id`   | `text`        | **nova, do SDD-08** (3.9); nulo; índice (`solicitacao_id`); a migração do SDD-08 a cria                                                                                                                                                                                                                                                                                                                                          |
| `quando`           | `timestamptz` | `NOT NULL DEFAULT now()` (do SDD-00); é a hora **do banco**, nunca a enviada pelo BFF                                                                                                                                                                                                                                                                                                                                            |

Índices (os do SDD-00 ficam; trocam a ordem secundária para o cursor da seção 4):

| Índice                                              | Para                                            |
| --------------------------------------------------- | ----------------------------------------------- |
| (`parceiro_id`, `quando` desc, `seq` desc)          | Logs filtrado por parceiro e período            |
| (`conta_id`, `quando` desc, `seq` desc)             | Histórico da conta e Logs por conta             |
| (`ator_tipo`, `ator_id`, `quando` desc)             | Logs por usuário ou operador                    |
| (`alvo_tipo`, `alvo_id`, `quando` desc)             | histórico de um alvo (pessoa, vínculo, empresa) |
| (`acao`, `quando` desc)                             | filtro por ação ou área                         |
| (`acesso_id`) parcial `WHERE acesso_id IS NOT NULL` | tudo o que um acesso aberto leu                 |
| (`quando` desc, `seq` desc)                         | Logs sem filtro de parceiro (todos)             |

Privilégios: só `SELECT` e `INSERT` (SDD-00, 3.4). Nenhuma coluna aceita `UPDATE`.

**O que nunca vai na linha** (SDD-00 R-15, SDD-01 R-09): CPF aberto, senha, código de token, token de sessão, semente, `Authorization`, cookie, número de cartão, imagem. Nomes de pessoas **não** vão em `antes`/`depois`, exceto em `pessoa.alterar` (campo `nome`), e são resolvidos na hora da consulta a partir dos ids (R-15).

### 3.2 `core.acesso_cliente` (nova)

Uma linha por **abertura de acesso** da Sinergia: o motivo é dado uma vez, antes de abrir, e vale para as leituras seguintes do mesmo alvo por um prazo curto.

| Coluna          | Tipo          | Regra                                                                                                                                                    |
| --------------- | ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`            | `text`        | PK (`randomUUID()`)                                                                                                                                      |
| `operador_id`   | `text`        | `NOT NULL`; o id de `X-Ator: operador:<id>`                                                                                                              |
| `parceiro_id`   | `text`        | nulo só quando `alvo_tipo = 'pessoa'` (a pessoa cruza parceiros, SDD-01 3.5); FK → `parceiro(id)`                                                        |
| `alvo_tipo`     | `text`        | `NOT NULL`, `CHECK (alvo_tipo IN ('empresa','conta','pessoa'))`                                                                                          |
| `alvo_id`       | `text`        | `NOT NULL`                                                                                                                                               |
| `categoria`     | `text`        | `NOT NULL`, `CHECK (categoria IN ('atendimento','onboarding','operacao','prevencao_fraude','ordem_judicial','auditoria','titular_lgpd','outro'))` (D-04) |
| `motivo`        | `text`        | `NOT NULL`, `CHECK (char_length(motivo) BETWEEN 10 AND 500)`                                                                                             |
| `chamado`       | `text`        | nulo; número do chamado ou do processo, até 60 caracteres                                                                                                |
| `aberto_em`     | `timestamptz` | `NOT NULL DEFAULT now()`                                                                                                                                 |
| `expira_em`     | `timestamptz` | `NOT NULL`; `aberto_em` + `compliance.acessoMinutos` (padrão proposto 30, D-04)                                                                          |
| `encerrado_em`  | `timestamptz` | nulo; preenchido quando o operador fecha a ficha antes do prazo                                                                                          |
| `ip`            | `text`        | nulo; `X-Ip-Origem`                                                                                                                                      |
| `dispositivo`   | `text`        | nulo                                                                                                                                                     |
| `requisicao_id` | `text`        | `NOT NULL`                                                                                                                                               |

`CHECK ((alvo_tipo = 'pessoa') OR (parceiro_id IS NOT NULL))`. `CHECK (expira_em > aberto_em)`.

Índices: (`operador_id`, `aberto_em` desc); (`parceiro_id`, `aberto_em` desc); (`alvo_tipo`, `alvo_id`, `aberto_em` desc).

Privilégios: `SELECT`, `INSERT`; `UPDATE` **só** em `encerrado_em`. É estado (aberto ou fechado), não registro: o fato "abriu" e o fato "encerrou" vão também para a trilha (`acesso_cliente.abrir`, `acesso_cliente.encerrar`), então a linha da trilha é a prova e a coluna é só para a conferência rápida.

**Alcance** (o que um acesso cobre):

| `alvo_tipo` | Cobre                                                                                                                | Não cobre                                              |
| ----------- | -------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| `empresa`   | a empresa (ficha), todas as contas dela, vínculos, extrato, saldo, operações, Histórico das contas dela              | outras empresas do mesmo parceiro; a pessoa por CPF    |
| `conta`     | a conta, o cabeçalho da empresa dona (razão social, CNPJ), vínculos, extrato, saldo, operações, Histórico            | outras contas da mesma empresa                         |
| `pessoa`    | a pessoa (`pessoaAdminSchema`: dados e lista de vínculos em todos os parceiros) e a trilha em que ela é alvo ou ator | extrato ou saldo das contas dela (pede acesso à conta) |

Acesso a um **parceiro inteiro** (investigação ampla) não existe na v1: ver D-13.

### 3.3 `core.trilha_selo` (amplia o SDD-00)

| Coluna             | Tipo          | Regra                                                                                                                                                                        |
| ------------------ | ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ate_seq`          | `bigint`      | PK (SDD-00)                                                                                                                                                                  |
| `anterior_ate_seq` | `bigint`      | **nova**; `NOT NULL`, **UQ**; `ate_seq` do selo anterior (0 no primeiro). Impede dois selos com o mesmo antecessor (corrente bifurcada) mesmo se duas tarefas rodarem juntas |
| `linhas`           | `integer`     | **nova**; `NOT NULL`, `CHECK (linhas > 0)`; quantas linhas o lote cobre                                                                                                      |
| `hash`             | `text`        | `NOT NULL` (SDD-00)                                                                                                                                                          |
| `selado_em`        | `timestamptz` | `NOT NULL DEFAULT now()` (SDD-00)                                                                                                                                            |

`CHECK (ate_seq > anterior_ate_seq)`. Só `INSERT`.

### 3.4 `core.trilha_conferencia` (nova)

Uma linha por execução da conferência diária (SDD-00, 9.3) ou pedida na retaguarda.

| Coluna                     | Tipo          | Regra                                                                                      |
| -------------------------- | ------------- | ------------------------------------------------------------------------------------------ |
| `id`                       | `text`        | PK                                                                                         |
| `iniciada_em`              | `timestamptz` | `NOT NULL`                                                                                 |
| `concluida_em`             | `timestamptz` | `NOT NULL`                                                                                 |
| `ate_seq`                  | `bigint`      | `NOT NULL`; último selo conferido                                                          |
| `selos`                    | `integer`     | `NOT NULL`; quantos selos refez                                                            |
| `resultado`                | `text`        | `NOT NULL`, `CHECK (resultado IN ('ok','divergente'))`                                     |
| `primeiro_selo_divergente` | `bigint`      | nulo; `ate_seq` do primeiro lote que não bateu                                             |
| `linhas_sem_selo`          | `integer`     | `NOT NULL DEFAULT 0`; linhas com `seq` ≤ último selo que não estavam em nenhum lote (R-19) |
| `hash_ancora`              | `text`        | `NOT NULL`; hash do último selo, também gravado no log técnico (âncora, R-20)              |
| `pedida_por`               | `text`        | `NOT NULL`; `sistema` ou `operador:<id>`                                                   |

Só `INSERT`.

### 3.5 Mudanças na fundação e no SDD-01

| Onde                                | Mudança                                                                                                                      | Por quê                                                     |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| `core.trilha`                       | colunas `acesso_id`, `categoria_motivo`, `dispositivo`; `CHECK` do motivo; índices de 3.1                                    | alcance do motivo; "de onde" (RN-47); consulta              |
| `core.trilha_selo`                  | colunas `anterior_ate_seq` (UQ) e `linhas`                                                                                   | corrente sem bifurcação (R-18)                              |
| Cabeçalhos (SDD-00, 4.1)            | novo `X-Acesso` (id do acesso aberto); `X-Motivo` continua aceito para leitura avulsa (R-04)                                 | motivo antes de abrir, sem repetir a cada tela              |
| `rotasCoreV1` (SDD-00, 4.3)         | cada rota ganha `dadoCliente` e `alvo` (seção 4.4)                                                                           | o servidor decide sozinho o que exige motivo                |
| `parceiro_configuracao` (SDD-00, 8) | nada: o prazo do acesso é da **plataforma** (`CORE_ACESSO_MINUTOS`), não do parceiro                                         | a regra é da Sinergia, igual para todos                     |
| SDD-01, 8.1                         | `sessao.entrar` grava `dispositivo` na coluna nova, não em `depois`                                                          | filtro e exportação                                         |
| Transações do core (SDD-00, 6.1)    | `SET LOCAL transaction_timeout = '60s'` (Postgres 17) ou `statement_timeout` + `idle_in_transaction_session_timeout` de 60 s | a selagem precisa de um teto para transações abertas (R-19) |

### 3.6 Políticas de linha (RLS)

Segue o SDD-01, 3.10 (se o Tide aprovar a D-02 do SDD-00). `trilha` e `acesso_cliente` têm `parceiro_id` **nulo** em linhas de plataforma ou de pessoa: com a política por parceiro, essas linhas só aparecem com `app.parceiro_id = '*'`, que só o repositório da plataforma (rotas `/admin`) abre. O Histórico da conta no IB roda escopado e nunca vê linha de outro parceiro, nem linha de plataforma. `trilha_selo` e `trilha_conferencia` não têm parceiro: `core_app_tudo`, lidas só pelo módulo de trilha.

---

## 4. API do core

Convenções do SDD-00 (4.1) e do SDD-01 (4.2). Rotas `/admin` só com `CORE_TOKEN_RETAGUARDA` e `X-Ator: operador:`. Erros no `erroCoreSchema`.

### 4.1 Cabeçalhos novos ou com regra nova

| Cabeçalho            | Quem manda        | Regra                                                                                                                                                         |
| -------------------- | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `X-Acesso`           | BFF da retaguarda | id de `acesso_cliente`; exigido (ou `X-Motivo`) em toda rota `dadoCliente = 'detalhe'` chamada com o token da retaguarda                                      |
| `X-Motivo`           | BFF da retaguarda | (SDD-00) motivo avulso; em leitura, vale só para aquele pedido (R-04); em **escrita** sobre dado de cliente é **sempre** exigido, mesmo com `X-Acesso` (R-05) |
| `X-Categoria-Motivo` | BFF da retaguarda | obrigatório junto com `X-Motivo` avulso; valor do enum de 3.2                                                                                                 |
| `X-Dispositivo`      | os dois BFFs      | resumo do agente (até 200 caracteres), para a trilha; opcional                                                                                                |

### 4.2 Schemas que já existem e são usados

| Schema (arquivo)                                                 | Uso aqui                                                                                 |
| ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `identificadorSchema`, `textoSchema` (`comum.ts`)                | ids e textos                                                                             |
| `paginaSchema` (`comum.ts`)                                      | **não** serve para a trilha (exige `total` e número de página); ver `paginaTrilhaSchema` |
| `registroSchema`, `RegistroDeAcesso` (`acessos.ts`)              | formato que o IB já usa no Histórico (`AcessosServico.historico`); o BFF converte (4.6)  |
| `erroCoreSchema`, `rotasCoreV1` (proposta do SDD-00)             | erros e registro de rotas                                                                |
| `vinculoDaContaSchema`, `pessoaAdminSchema` (proposta do SDD-01) | rotas que passam a exigir acesso aberto                                                  |

### 4.3 Rotas

**Retaguarda** (`CORE_TOKEN_RETAGUARDA`, `X-Ator: operador:`):

| Método e rota                                                                        | Pedido                                      | Resposta 2xx                                        | Erros (seção 7)                                                       |
| ------------------------------------------------------------------------------------ | ------------------------------------------- | --------------------------------------------------- | --------------------------------------------------------------------- |
| `POST /core/v1/admin/acessos`                                                        | `abrirAcessoSchema`; `Idempotency-Key`      | `201` `acessoClienteSchema`                         | 400 `entrada_invalida`, 400 `motivo_invalido`, 404 `alvo_inexistente` |
| `GET /core/v1/admin/acessos/{id}`                                                    | —                                           | `200` `acessoClienteSchema`                         | 404 `acesso_inexistente` (também se for de outro operador)            |
| `POST /core/v1/admin/acessos/{id}/encerrar`                                          | `{}`; `Idempotency-Key`                     | `200` `acessoClienteSchema`                         | 404 `acesso_inexistente`                                              |
| `GET /core/v1/admin/acessos?operador&parceiro&alvoTipo&alvoId&de&ate&cursor&tamanho` | consulta                                    | `200` `paginaAcessosSchema`                         | 400                                                                   |
| `GET /core/v1/admin/trilha?…` (filtros em 4.5)                                       | consulta                                    | `200` `paginaTrilhaSchema`                          | 400 `entrada_invalida`, 400 `periodo_invalido`                        |
| `GET /core/v1/admin/trilha/{id}`                                                     | —                                           | `200` `registroTrilhaSchema`                        | 404 `registro_inexistente`                                            |
| `GET /core/v1/admin/trilha/exportar?…` (mesmos filtros)                              | consulta                                    | `200` `text/csv; charset=utf-8`, em fluxo           | 400, 422 `exportacao_grande_demais`                                   |
| `GET /core/v1/admin/pessoas/{pessoa}/trilha?de&ate&cursor&tamanho`                   | consulta; **`X-Acesso` com alvo pessoa**    | `200` `paginaTrilhaSchema`                          | 400, 403 `acesso_fora_do_alcance`, 404 `pessoa_inexistente`           |
| `GET /core/v1/admin/contas/{c}/historico?…`                                          | consulta; **`X-Acesso`** (conta ou empresa) | `200` `paginaTrilhaSchema` (mesmo recorte do IB)    | 403 `acesso_fora_do_alcance`, 404                                     |
| `GET /core/v1/admin/trilha/integridade`                                              | —                                           | `200` `integridadeTrilhaSchema`                     | —                                                                     |
| `POST /core/v1/admin/trilha/conferencias`                                            | `{}`; `Idempotency-Key`                     | `202` `{ conferencia: id }` (roda em segundo plano) | 409 `conferencia_em_andamento`                                        |

**IB** (`CORE_TOKEN_BFF`, `X-Sessao`):

| Método e rota                                                           | Pedido                                    | Resposta 2xx                       | Erros                                                                                    |
| ----------------------------------------------------------------------- | ----------------------------------------- | ---------------------------------- | ---------------------------------------------------------------------------------------- |
| `GET /core/v1/contas/{conta}/historico?categoria&de&ate&cursor&tamanho` | consulta (`historicoContaConsultaSchema`) | `200` `paginaHistoricoContaSchema` | 401 `sessao_invalida`, 403 `sem_permissao`, 404 `conta_inexistente`, 409 `conta_trocada` |

Toda rota de dado de cliente que já existe nos SDDs anteriores (por exemplo `GET /core/v1/contas/{c}/lancamentos`, `GET /core/v1/admin/contas/{c}/usuarios`, `GET /core/v1/admin/pessoas?cpf=`) passa a obedecer às regras de motivo da seção 5, **sem mudar o caminho nem o corpo**.

### 4.4 Classificação das rotas (`rotasCoreV1`)

Cada entrada do registro ganha dois campos, conferidos por teste (T-01):

```ts
dadoCliente: 'nenhum' | 'agregado' | 'lista' | 'detalhe'
alvo?: (params, consulta) => { tipo: 'empresa' | 'conta' | 'pessoa'; id: string } // obrigatório em 'detalhe'
```

| Valor      | Exemplos                                                                                                | Com o token da retaguarda                                                                            |
| ---------- | ------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `nenhum`   | parceiros, domínios, configuração, `openapi.json`, `trilha/integridade`                                 | sem motivo; escrita grava a ação do catálogo com `X-Motivo` (como no SDD-01)                         |
| `agregado` | painéis por parceiro (totais, quantidades), sem nome, CNPJ, conta ou pessoa                             | **livre** (Q14.6), sem linha na trilha                                                               |
| `lista`    | `admin/parceiros/{p}/empresas?busca`, lista de contas de um parceiro                                    | sem motivo; grava **uma** linha `acesso_lista_cliente` por pedido (R-06; D-03)                       |
| `detalhe`  | ficha da empresa, conta, saldo, extrato, usuários da conta, pessoa por CPF, Histórico, trilha da pessoa | **exige** `X-Acesso` que cubra o alvo ou `X-Motivo` avulso; grava `acesso_dado_cliente` (R-03, R-04) |

Com o token do BFF dos clientes, a classificação não muda nada: o cliente vendo o próprio dado não grava trilha (SDD-00, D-04), salvo o Histórico (R-24).

A busca `GET /admin/pessoas?cpf=` é `detalhe` sem alvo conhecido antes: aceita **só** `X-Motivo` avulso (não há acesso aberto para uma pessoa que ainda não se achou), e a linha grava `alvo_tipo = 'pessoa'` com o id achado ou `alvo_id = 'nao_encontrada'`.

### 4.5 Filtros da consulta de Logs

`GET /core/v1/admin/trilha` (e `exportar`), pedido `consultaTrilhaSchema`:

| Parâmetro            | Regra                                                                                      |
| -------------------- | ------------------------------------------------------------------------------------------ |
| `de`, `ate`          | **obrigatórios**, data-hora ISO com fuso; `ate - de` até 366 dias (`400 periodo_invalido`) |
| `parceiro`           | opcional; `plataforma` filtra as linhas sem parceiro                                       |
| `conta`              | opcional                                                                                   |
| `ator`               | opcional; `vinculo:<id>`, `pessoa:<id>`, `operador:<id>` ou `sistema`                      |
| `area`               | opcional, repetível; valores do catálogo (8.1)                                             |
| `acao`               | opcional, repetível; valores do catálogo; desconhecida → `400 entrada_invalida`            |
| `alvoTipo`, `alvoId` | opcionais, juntos                                                                          |
| `acesso`             | opcional; tudo o que um acesso aberto leu ou fez                                           |
| `requisicao`         | opcional; todas as linhas de um mesmo pedido                                               |
| `categoriaMotivo`    | opcional                                                                                   |
| `cursor`             | opcional; opaco (base64url de `quando` e `seq` da última linha)                            |
| `tamanho`            | 1 a 200, padrão 50                                                                         |

Ordem **sempre** do mais recente ao mais antigo: `ORDER BY quando DESC, seq DESC`, com `WHERE (quando, seq) < (cursor.quando, cursor.seq)`. Sem `OFFSET` e sem `total` (contar milhões de linhas a cada página não cabe): a resposta diz só se há próxima página.

Filtro por **usuário do IB pelo nome ou CPF** não existe na trilha: a tela busca a pessoa antes (com motivo, `GET /admin/pessoas?cpf=`) e filtra por `ator` ou usa `GET /admin/pessoas/{pessoa}/trilha`.

### 4.6 Propostas de contrato (não editar o pacote neste cartão)

Arquivo novo proposto: `packages/contratos/src/core-trilha.ts`. Formato aproximado:

```ts
export const areaTrilhaSchema = z.enum([
  'operacoes', // dinheiro: operacao.*
  'acessos', // vínculo, Master, matriz, alçada (Gestão de acessos)
  'sessoes', // login, saída, encerrar sessões
  'cadastro', // parceiro, domínio, empresa, conta, pessoa
  'seguranca', // credencial, recusas
  'acesso_sinergia', // acesso_cliente.*, acesso_dado_cliente, acesso_lista_cliente
  'configuracao', // parceiro.configuracao.alterar
  'compliance', // logs.*, trilha.*
])

export const categoriaMotivoSchema = z.enum([
  'atendimento',
  'onboarding',
  'operacao',
  'prevencao_fraude',
  'ordem_judicial',
  'auditoria',
  'titular_lgpd',
  'outro',
]) // lista proposta (D-04)

/** Texto livre sem CPF nem CNPJ (R-08). */
export const motivoSchema = z
  .string()
  .trim()
  .min(10)
  .max(500)
  .refine((t) => !/\d{3}\.?\d{3}\.?\d{3}-?\d{2}|\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}/.test(t), {
    message: 'Não escreva CPF ou CNPJ no motivo.',
  })

export const abrirAcessoSchema = z.strictObject({
  alvo: z.strictObject({
    tipo: z.enum(['empresa', 'conta', 'pessoa']),
    id: identificadorSchema,
  }),
  parceiro: parceiroIdSchema.optional(), // obrigatório se tipo != 'pessoa' (refine)
  categoria: categoriaMotivoSchema,
  motivo: motivoSchema,
  chamado: z.string().trim().max(60).optional(),
})

export const acessoClienteSchema = z.object({
  id: identificadorSchema,
  operador: identificadorSchema,
  parceiro: parceiroIdSchema.nullable(),
  alvo: z.object({ tipo: z.enum(['empresa', 'conta', 'pessoa']), id: identificadorSchema }),
  categoria: categoriaMotivoSchema,
  motivo: z.string(),
  chamado: z.string().nullable(),
  abertoEm: z.iso.datetime({ offset: true }),
  expiraEm: z.iso.datetime({ offset: true }),
  encerradoEm: z.iso.datetime({ offset: true }).nullable(),
  vigente: z.boolean(),
})

export const atorTrilhaSchema = z.object({
  tipo: z.enum(['vinculo', 'pessoa', 'operador', 'sistema']),
  id: identificadorSchema,
  nome: z.string().nullable(), // resolvido na consulta (R-15); null para operador (o BFF da retaguarda resolve)
})

export const registroTrilhaSchema = z.object({
  id: identificadorSchema,
  seq: z.string(), // bigint como texto
  quando: z.iso.datetime({ offset: true }),
  parceiro: parceiroIdSchema.nullable(),
  conta: identificadorSchema.nullable(),
  ator: atorTrilhaSchema,
  acao: z.string(), // valor do catálogo
  area: areaTrilhaSchema,
  alvo: z.object({ tipo: z.string(), id: identificadorSchema, rotulo: z.string().nullable() }),
  antes: z.record(z.string(), z.unknown()).nullable(),
  depois: z.record(z.string(), z.unknown()).nullable(),
  motivo: z.string().nullable(),
  categoriaMotivo: categoriaMotivoSchema.nullable(),
  acesso: identificadorSchema.nullable(),
  canal: z.enum(['web', 'app']).nullable(),
  ip: z.string().nullable(),
  dispositivo: z.string().nullable(),
  requisicao: identificadorSchema,
  selada: z.boolean(), // já coberta por um selo
})

export const paginaTrilhaSchema = z.object({
  itens: z.array(registroTrilhaSchema),
  proximoCursor: z.string().nullable(),
})
export const paginaAcessosSchema = z.object({
  itens: z.array(acessoClienteSchema),
  proximoCursor: z.string().nullable(),
})

export const consultaTrilhaSchema = z
  .strictObject({
    de: z.iso.datetime({ offset: true }),
    ate: z.iso.datetime({ offset: true }),
    parceiro: z.union([parceiroIdSchema, z.literal('plataforma')]).optional(),
    conta: identificadorSchema.optional(),
    ator: z
      .string()
      .regex(/^(vinculo|pessoa|operador):.+$|^sistema$/)
      .optional(),
    area: z.array(areaTrilhaSchema).optional(),
    acao: z.array(z.string()).optional(), // conferido contra o catálogo
    alvoTipo: z.string().optional(),
    alvoId: identificadorSchema.optional(),
    acesso: identificadorSchema.optional(),
    requisicao: identificadorSchema.optional(),
    categoriaMotivo: categoriaMotivoSchema.optional(),
    cursor: z.string().max(200).optional(),
    tamanho: z.coerce.number().int().min(1).max(200).default(50),
  })
  .refine(({ de, ate }) => de <= ate)
  .refine(({ alvoTipo, alvoId }) => !alvoTipo === !alvoId) // 366 dias: conferido no core (periodo_invalido)

// Histórico da conta no IB (H14.13): recorte do registro, sem IP, motivo livre nem ids internos
export const registroHistoricoContaSchema = z.object({
  id: identificadorSchema,
  quando: z.iso.datetime({ offset: true }),
  quem: z.string(), // nome do usuário da conta, ou "Sinergia" (R-25)
  acao: z.string(), // catálogo
  rotuloAcao: z.string(), // texto em português do catálogo
  alvo: z.string().nullable(), // nome do usuário afetado
  de: z.record(z.string(), z.unknown()).nullable(),
  para: z.record(z.string(), z.unknown()).nullable(),
  categoria: z.enum(['acessos', 'sessoes', 'seguranca']),
})
export const paginaHistoricoContaSchema = z.object({
  itens: z.array(registroHistoricoContaSchema),
  proximoCursor: z.string().nullable(),
})
export const historicoContaConsultaSchema = z.strictObject({
  categoria: z.enum(['acessos', 'sessoes', 'seguranca']).optional(),
  de: z.iso.date().optional(),
  ate: z.iso.date().optional(),
  cursor: z.string().max(200).optional(),
  tamanho: z.coerce.number().int().min(1).max(100).default(30),
})

export const integridadeTrilhaSchema = z.object({
  ultimoSelo: z
    .object({ ateSeq: z.string(), seladoEm: z.iso.datetime({ offset: true }) })
    .nullable(),
  linhasSemSelo: z.int().nonnegative(), // ainda dentro da janela (R-19)
  ultimaConferencia: z
    .object({
      id: identificadorSchema,
      concluidaEm: z.iso.datetime({ offset: true }),
      resultado: z.enum(['ok', 'divergente']),
      primeiroSeloDivergente: z.string().nullable(),
    })
    .nullable(),
})

/** Catálogo fechado (seção 8.1). Fonte única para o core, o BFF e as telas. */
export const catalogoTrilha = {
  'vinculo.tipo.alterar': {
    area: 'acessos',
    rotulo: 'Tipo de acesso alterado',
    naConta: 'acessos',
    exigeMotivo: true,
  },
  'logs.consultar': {
    area: 'compliance',
    rotulo: 'Logs consultados',
    naConta: null,
    exigeMotivo: false,
  },
  // ... uma entrada por linha de 8.1
} as const satisfies Record<
  string,
  {
    area: z.infer<typeof areaTrilhaSchema>
    rotulo: string
    naConta: 'acessos' | 'sessoes' | 'seguranca' | null
    /** Linha gravada por operador precisa de motivo? (R-12a). Só vale para `ator_tipo = 'operador'`. */
    exigeMotivo: boolean
  }
>
```

Mudanças em schemas que já existem:

| Schema                                      | Mudança                                                                                                    | Quebra?                           |
| ------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | --------------------------------- |
| `registroSchema` (`acessos.ts`)             | fica igual; o BFF monta a partir de `registroHistoricoContaSchema` (`quem`, `acao` = `rotuloAcao`, `alvo`) | não                               |
| `AcessosServico.historico`                  | ganha parâmetros opcionais `categoria`, `cursor`; o retorno continua `RegistroDeAcesso[]` até a tela nova  | não                               |
| `rotasCoreV1` (proposta do SDD-00)          | campos `dadoCliente` e `alvo` em toda entrada                                                              | não (o pacote ainda não publicou) |
| `codigoErroCoreSchema` (proposta do SDD-00) | códigos novos da seção 7                                                                                   | não (enum só cresce)              |

### 4.7 O que os BFFs expõem

| Rota do BFF                                                         | Chama no core                   | Observação                                                                                  |
| ------------------------------------------------------------------- | ------------------------------- | ------------------------------------------------------------------------------------------- |
| IB: `GET /api/contas/{conta}/acessos/historico`                     | `GET /contas/{conta}/historico` | caminho de hoje (`AcessosServico.historico`); converte para `registroSchema`                |
| Retaguarda: `POST /api/acessos`                                     | `POST /admin/acessos`           | a tela abre o modal de motivo **antes** de mostrar a ficha; guarda o `id` na memória da aba |
| Retaguarda: chamadas de ficha, conta, extrato                       | rotas `detalhe`, com `X-Acesso` | em `403 acesso_fora_do_alcance` ou `422 acesso_vencido`, a tela reabre o modal de motivo    |
| Retaguarda: `GET /api/logs`, `/api/logs/{id}`, `/api/logs/exportar` | `/admin/trilha...`              | o BFF troca `ator.id` de operador pelo nome (cadastro da retaguarda)                        |
| Retaguarda: `GET /api/logs/integridade`                             | `/admin/trilha/integridade`     | selo verde ou alerta vermelho na tela                                                       |

---

## 5. Regras e invariantes

**Motivo antes de abrir (Q14.6, H14.14.a, RN-27)**

- **R-01.** Nenhuma rota `detalhe` devolve dado ao token da retaguarda sem motivo válido no **mesmo pedido** (`X-Acesso` vigente que cubra o alvo, ou `X-Motivo` avulso com categoria). Sem nenhum dos dois: `400 motivo_obrigatorio` com `detalhes: [{ campo: 'X-Motivo', problema: 'obrigatório' }]` (o mesmo código da T-37 do SDD-00 e de todos os SDDs desde o alinhamento de 19/12, para a tela saber que deve abrir o modal), **e nada é lido**.
- **R-02.** **Abrir um acesso** exige alvo, categoria e motivo (R-08) e confere que o alvo existe e é do parceiro informado (`404 alvo_inexistente` igual para "não existe" e "é de outro parceiro"). A abertura grava a linha em `acesso_cliente` e a linha `acesso_cliente.abrir` na trilha, na mesma transação. Validade: `aberto_em` + `CORE_ACESSO_MINUTOS` (padrão proposto 30; D-04), prazo fixo, sem renovação automática.
- **R-03.** **Usar um acesso:** o core confere, nesta ordem, (a) o acesso existe e é do mesmo `operador_id` do `X-Ator` (senão `404 acesso_inexistente`), (b) não está encerrado nem vencido (`422 acesso_vencido`), (c) o alvo da rota está no alcance (tabela de 3.2; senão `403 acesso_fora_do_alcance`). Passou: lê o dado **e** grava `acesso_dado_cliente` com `acesso_id`, `categoria_motivo`, o motivo copiado do acesso, o alvo exato da rota e, em `depois`, `{ rota: <id da rota>, filtros }` sem dado sensível.
- **R-04.** **`X-Motivo` avulso** (sem acesso aberto) vale **para um pedido só**: exige `X-Categoria-Motivo`, passa pela mesma validação de R-08 e grava `acesso_dado_cliente` com `acesso_id` nulo. Serve para a busca por CPF e para integrações da retaguarda; a tela usa o acesso aberto.
- **R-05.** **Escrita** da Sinergia sobre dado de cliente (editar permissão no lugar do Master, trocar Master, encerrar sessões, desbloquear credencial, ajuste, estorno) exige **sempre** `X-Motivo` próprio daquela ação (H14.14.c), mesmo com `X-Acesso`. A linha da ação (por exemplo `vinculo.tipo.alterar`) guarda esse motivo e, se veio `X-Acesso`, o `acesso_id`.
- **R-06.** Rotas `lista` com o token da retaguarda não pedem motivo e gravam **uma** linha `acesso_lista_cliente` por pedido, com `depois = { rota, filtros, quantidade }` (sem nomes, CNPJ ou números de conta). Rotas `agregado` são livres e não gravam trilha (Q14.6). Ver D-03.
- **R-07.** **Sem registro, sem dado.** A leitura `detalhe` e a gravação da linha `acesso_dado_cliente` acontecem na **mesma transação**, com a linha gravada **antes** de a resposta sair. Se a gravação falhar, o pedido responde `503 tente_novamente` e nenhum dado vai ao BFF.
- **R-08.** O motivo tem de 10 a 500 caracteres depois de tirar espaços, e **não pode conter CPF nem CNPJ** (com ou sem máscara): `400 motivo_invalido`. O motivo é texto da Sinergia, guardado na trilha, e nunca vai ao log técnico (SDD-00, 9.4).
- **R-09.** Um acesso é **pessoal**: só o operador que o abriu usa, consulta ou encerra. Encerrar é idempotente (`200` com o mesmo estado).
- **R-10.** Alerta (log técnico, nível `aviso`, campo `alerta: 'acessos_em_excesso'`): um operador que abre mais de `CORE_ACESSO_ALERTA_HORA` acessos em 1 hora (padrão proposto 30) ou acessa mais de 10 empresas distintas num dia. O alerta não bloqueia; serve ao compliance.

**Trilha de operações e de permissões (RN-25, H14.13)**

- **R-11.** Toda escrita do core grava sua linha na trilha **na mesma transação** (SDD-00 R-16), incluindo as recusas guardadas na idempotência (`operacao.recusar`). Isso cobre a trilha de **operações** (dinheiro, SDD-00 e SDD-03 a SDD-05) e a de **mudanças de permissão e acesso** (SDD-01 e SDD-02).
- **R-12.** O core só aceita `acao` do catálogo (8.1). Gravar ação fora dele é erro de programação: lança exceção, desfaz a transação e o teste T-02 pega. Ação nova entra pelo contrato (`catalogoTrilha`), com área, rótulo e `exigeMotivo`.
- **R-12a.** **Motivo do operador por ação.** Toda linha gravada com `ator_tipo = 'operador'` leva `motivo`, **exceto** as ações com `exigeMotivo: false` no `catalogoTrilha`. A lista fechada dessas exceções na v1 é: `acesso_lista_cliente` (R-06, D-03), `acesso_cliente.encerrar` (encerrar não abre dado; R-09), `logs.consultar` e `logs.exportar` (R-23, D-07), `trilha.conferir` (conferência pedida pela tela, corpo `{}`; 4.3) e `seguranca.recusa` (a recusa pode acontecer justamente porque não havia motivo ou acesso válido; R-17). Nessas ações o core grava o motivo **se** ele veio (por exemplo `X-Acesso` vigente) e grava `null` se não veio; nunca recusa o pedido por falta de motivo. Todas as outras ações do catálogo têm `exigeMotivo: true`: o core confere antes de gravar (sem motivo, `400 motivo_obrigatorio` com `campo: 'X-Motivo'`, e nada é lido nem escrito) e o `CHECK` de 3.1 é a segunda barreira. Ação nova entra com `exigeMotivo: true`, a não ser que o SDD dela justifique a exceção, e a lista do `CHECK` muda na mesma migração.
- **R-13.** Mudança de permissão registra **de → para** completo do que mudou (H14.13.a): tipo de acesso, situação, e (SDD-02) cada caixa da matriz que mudou como `{ area, permissao, de, para }` e a alçada em centavos. Nunca a matriz inteira quando só uma caixa mudou (ADR-001, 1.4).
- **R-14.** Toda linha tem `requisicao_id`. Uma mesma requisição que grava várias linhas (troca de Master: promoção, saída, encerramento de sessões) usa o mesmo `requisicao_id`, para o Logs mostrar o conjunto.
- **R-15.** A trilha guarda **ids**; nomes são resolvidos na consulta (pessoa pelo vínculo, empresa pela razão social atual). Exceção: `alvo.rotulo` de linhas cujo alvo não tem tabela (por exemplo busca sem resultado). Assim o registro não espalha dado pessoal e um nome corrigido aparece corrigido (ver D-11).
- **R-16.** A hora da linha é a do banco (`now()` da transação). O core nunca grava hora vinda do BFF.

**Recusas (RN-39)**

- **R-17.** Toda recusa `403 sem_permissao` (leitura ou escrita) de um ator com conta grava `seguranca.recusa` com `conta_id`, ator, `depois = { rota, motivoRecusa }` (motivo técnico, por exemplo `sem_permissao`, `alcada`, `acesso_fora_do_alcance`). Recusa `401` sem sessão válida não tem ator: vai só para o log técnico. Para não inundar a trilha, grava-se **no máximo uma linha por ator, rota e minuto**; as repetidas somam `repeticoes` no log técnico (o core faz um `SELECT` com `quando > now() - interval '1 minute'` antes de inserir, sem trava: uma linha a mais numa corrida é aceitável).

**Integridade**

- **R-18.** A selagem (SDD-00, 9.3) roda com `pg_try_advisory_xact_lock` de uma chave fixa; se outra tarefa tem a trava, não faz nada. O selo novo grava `anterior_ate_seq` = `ate_seq` do último selo; a UQ impede bifurcação mesmo se a trava falhar.
- **R-19.** **Janela da selagem.** `seq` é dado na inserção, mas transações terminam fora de ordem: uma linha de `seq` menor pode aparecer depois de outra maior. Por isso o lote só cobre linhas com `quando < now() - interval '5 minutes'`, e o teto de 60 s por transação (3.5) garante que nenhuma linha "atrasada" apareça depois do selo. A conferência acusa como `linhas_sem_selo` qualquer linha com `seq` ≤ último selo que não entrou em lote nenhum (sinal de transação acima do teto ou de inserção à mão).
- **R-20.** **Âncora.** Ao fim de cada conferência, o hash do último selo vai para `trilha_conferencia.hash_ancora` **e** para o log técnico (nível `info`, `evento: 'trilha_ancora'`), que fica fora do banco. Quem alterar a trilha e refizer os selos no banco não consegue mudar o log técnico já coletado. Guarda externa imutável em produção: D-09.
- **R-21.** Conferência `divergente` gera log técnico nível `erro` (alerta para a equipe) e aparece em `GET /admin/trilha/integridade`. O core **não corrige** nada: investigar é humano.

**Guarda (retenção)**

- **R-22.** Nenhuma rota, papel ou tarefa do core apaga ou altera linha de `trilha`, `trilha_selo`, `trilha_conferencia`, `acesso_cliente` (salvo `encerrado_em`), `operacao`, `lancamento`, `idempotencia` ou `sessao` (P4). Os prazos de guarda estão em 8.3; enquanto o jurídico não fixar o prazo legal, **nada sai** (SDD-00 D-04; D-01 aqui).

**Consulta**

- **R-23.** Consulta de Logs exige período (`de` e `ate`, até 366 dias) e devolve no máximo 200 linhas por página, do mais recente ao mais antigo, por cursor. Toda consulta e toda exportação gravam `logs.consultar` ou `logs.exportar` com os filtros usados (RN-48); a consulta aos próprios Logs não exige motivo (D-07).
- **R-24.** **Histórico da conta (IB).** Só sessão `com_conta` cuja fotografia diga `master` (Gestão de acessos; Operador: `403 sem_permissao`). Mostra só linhas com `conta_id` da conta da sessão (H14.13.d, RN-05) e ações com `naConta` não nulo no catálogo: vínculo, Master, matriz, alçada, `sessao.encerrar_todas`, recusas (`seguranca.recusa`). Nunca mostra IP, `requisicao_id`, ids internos nem motivo livre. Abrir o Histórico grava `historico.consultar` (é o único "ler" do cliente que vai para a trilha, porque mostra dado de outras pessoas da conta).
- **R-25.** No Histórico da conta, ação feita pela Sinergia aparece com `quem = "Sinergia"`, **sem** o nome do operador e sem o motivo livre. Leituras da Sinergia (`acesso_dado_cliente`, `acesso_lista_cliente`, `acesso_cliente.*`) **não aparecem** até o Tide decidir (Q14.6; D-02); a linha já tem `parceiro_id` e `conta_id`, então ligar depois é só um filtro.
- **R-26.** **Exportação** em CSV (UTF-8 com BOM, separador `;`, para abrir no Excel em português): mesmas colunas da consulta, nomes resolvidos, até `CORE_EXPORTACAO_MAX_LINHAS` (padrão proposto 50 000; acima, `422 exportacao_grande_demais` pedindo período menor). Toda célula que começa com `=`, `+`, `-`, `@`, tabulação ou retorno ganha um apóstrofo na frente (injeção de fórmula). A exportação sai em fluxo, lida em lotes de 1 000 por cursor, numa transação só de leitura.
- **R-27.** **Pedido de titular (LGPD).** `GET /admin/pessoas/{pessoa}/trilha` devolve as linhas em que a pessoa é ator (`pessoa:<id>` ou qualquer `vinculo:` dela) ou alvo (a pessoa ou um vínculo dela), em todos os parceiros, e exige acesso aberto com alvo `pessoa` (categoria sugerida `titular_lgpd`).

---

## 6. Concorrência e idempotência

### 6.1 Travas

| Operação                       | Trava                                                                                               | Por quê                                                                                |
| ------------------------------ | --------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Gravar linha da trilha         | nenhuma própria: vai na transação da escrita, que já tem a trava de conta (SDD-00, 6.1)             | a trilha não pode virar gargalo global                                                 |
| Leitura `detalhe` com registro | nenhuma; transação curta (`INSERT` da trilha e `SELECT` do dado)                                    | R-07                                                                                   |
| Abrir acesso                   | nenhuma (cada abertura é uma linha nova)                                                            | dois acessos iguais ao mesmo tempo são dois fatos; a idempotência evita o duplo clique |
| Encerrar acesso                | `UPDATE ... SET encerrado_em = now() WHERE id = $1 AND operador_id = $2 AND encerrado_em IS NULL`   | idempotente sem trava explícita                                                        |
| Selar                          | `pg_try_advisory_xact_lock(<chave fixa>)` + UQ `anterior_ate_seq`                                   | uma corrente só (R-18)                                                                 |
| Conferir                       | `pg_try_advisory_lock(<outra chave>)` na sessão da tarefa; ocupada → `409 conferencia_em_andamento` | conferir lê a trilha inteira; duas ao mesmo tempo só gastam                            |
| Exportar                       | transação `READ ONLY`, `REPEATABLE READ`                                                            | o arquivo é uma fotografia coerente mesmo com escritas no meio                         |

No repositório em arquivo, as travas viram a fila `serializar` de hoje (SDD-00, 10.1).

### 6.2 Idempotência

- `POST /admin/acessos`, `POST /admin/acessos/{id}/encerrar` e `POST /admin/trilha/conferencias` seguem a SDD-00, 6.2: `Idempotency-Key` obrigatório; escopos `admin.acessos.abrir`, `admin.acessos.encerrar`, `admin.trilha.conferir`. Repetir a abertura com a mesma chave devolve **o mesmo acesso** (não cria outro e não grava outra `acesso_cliente.abrir`).
- Leituras (`GET`) não usam chave: cada leitura é um fato e grava sua linha. Um BFF que repete um `GET` por falha de rede gera duas linhas `acesso_dado_cliente` com `requisicao_id` diferente; é o comportamento certo (o dado saiu duas vezes).
- A linha da trilha de uma escrita repetida com a mesma chave **não** se repete: a resposta vem da tabela `idempotencia` e nada novo é gravado (SDD-00).

---

## 7. Erros

Formato `erroCoreSchema` (SDD-00, 7.1). Códigos novos ou com uso novo:

| HTTP | `erro`                     | Mensagem                                                                                                          | Quando                                           | O BFF da retaguarda / IB traduz para            |
| ---- | -------------------------- | ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ | ----------------------------------------------- |
| 400  | `entrada_invalida`         | Confira os dados enviados. (mensagem do SDD-00; `detalhes` traz `{ campo: 'X-Motivo', problema: 'obrigatório' }`) | R-01 (sem `X-Acesso` nem `X-Motivo`)             | abre o modal de motivo                          |
| 400  | `motivo_invalido`          | Escreva o motivo com 10 a 500 caracteres, sem CPF ou CNPJ.                                                        | R-08                                             | igual                                           |
| 400  | `periodo_invalido`         | Escolha um período de até 366 dias.                                                                               | R-23                                             | igual                                           |
| 403  | `acesso_fora_do_alcance`   | Este dado não faz parte do acesso aberto. Informe um novo motivo.                                                 | R-03 (c)                                         | reabre o modal                                  |
| 403  | `sem_permissao`            | Você não tem permissão para esta operação.                                                                        | Histórico por Operador (R-24)                    | igual                                           |
| 404  | `acesso_inexistente`       | Acesso não encontrado.                                                                                            | R-03 (a), R-09 (também acesso de outro operador) | reabre o modal                                  |
| 404  | `alvo_inexistente`         | Empresa, conta ou pessoa não encontrada.                                                                          | R-02                                             | igual                                           |
| 404  | `registro_inexistente`     | Registro não encontrado.                                                                                          | `GET /admin/trilha/{id}`                         | igual                                           |
| 409  | `conferencia_em_andamento` | Já existe uma conferência em andamento.                                                                           | 6.1                                              | igual                                           |
| 422  | `acesso_vencido`           | O acesso expirou. Informe o motivo de novo.                                                                       | R-03 (b)                                         | reabre o modal com o motivo anterior preenchido |
| 422  | `exportacao_grande_demais` | A exportação passa de 50.000 linhas. Escolha um período menor.                                                    | R-26                                             | igual                                           |
| 503  | `tente_novamente`          | (SDD-00)                                                                                                          | R-07 (a linha da trilha não gravou)              | igual                                           |

O IB nunca recebe os códigos de acesso da Sinergia: são só do token da retaguarda.

---

## 8. Auditoria e log

### 8.1 Catálogo de ações

Fonte única: `catalogoTrilha` (4.6). "Na conta" diz em qual filtro do Histórico da conta (R-24) a ação aparece; vazio = só no Logs da retaguarda.

| `acao`                                                                                                                                                     | Origem                                                                           | Área              | Na conta  | Alvo                                                                              |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- | ----------------- | --------- | --------------------------------------------------------------------------------- |
| `operacao.efetivar`, `operacao.estornar`, `operacao.recusar`                                                                                               | SDD-00                                                                           | `operacoes`       | —         | operação                                                                          |
| `parceiro.configuracao.alterar`                                                                                                                            | SDD-00                                                                           | `configuracao`    | —         | parceiro                                                                          |
| `parceiro.criar`, `parceiro.alterar`, `parceiro.situacao.alterar`                                                                                          | SDD-01                                                                           | `cadastro`        | —         | parceiro                                                                          |
| `parceiro.dominio.incluir`, `parceiro.dominio.desativar`                                                                                                   | SDD-01                                                                           | `cadastro`        | —         | domínio                                                                           |
| `empresa.criar`, `empresa.alterar`, `empresa.situacao.alterar`                                                                                             | SDD-01                                                                           | `cadastro`        | —         | empresa                                                                           |
| `conta.abrir`                                                                                                                                              | SDD-01                                                                           | `cadastro`        | —         | conta                                                                             |
| `pessoa.criar`, `pessoa.alterar`                                                                                                                           | SDD-01                                                                           | `cadastro`        | —         | pessoa                                                                            |
| `credencial.senha.alterar`, `credencial.bloquear`, `credencial.desbloquear`                                                                                | SDD-01                                                                           | `seguranca`       | —         | pessoa                                                                            |
| `vinculo.criar`, `vinculo.tipo.alterar`, `vinculo.situacao.alterar`                                                                                        | SDD-01                                                                           | `acessos`         | acessos   | vínculo                                                                           |
| `master.trocar`                                                                                                                                            | SDD-01                                                                           | `acessos`         | acessos   | conta                                                                             |
| `sessao.entrar`, `sessao.falhar`, `sessao.conta.escolher`, `sessao.encerrar`                                                                               | SDD-01                                                                           | `sessoes`         | —         | sessão ou pessoa                                                                  |
| `sessao.encerrar_todas`                                                                                                                                    | SDD-01                                                                           | `sessoes`         | sessoes   | pessoa                                                                            |
| `seguranca.recusa`                                                                                                                                         | SDD-00                                                                           | `seguranca`       | seguranca | rota                                                                              |
| `semente.restaurar`                                                                                                                                        | SDD-00                                                                           | `configuracao`    | —         | plataforma                                                                        |
| `vinculo.permissoes.alterar`, `vinculo.alcada.alterar`                                                                                                     | reservado SDD-02                                                                 | `acessos`         | acessos   | vínculo                                                                           |
| `perfil_padrao.alterar`                                                                                                                                    | reservado SDD-02                                                                 | `configuracao`    | —         | parceiro                                                                          |
| `aprovacao.enfileirar`, `aprovacao.votar`, `aprovacao.recusar_voto`, `aprovacao.situacao`                                                                  | SDD-04 (confirmado em 19/12; substitui a reserva `aprovacao.aprovar`/`reprovar`) | `operacoes`       | —         | operação                                                                          |
| `limite.alterar` (com `vigenteDesde`, SDD-05)                                                                                                              | SDD-04                                                                           | `operacoes`       | —         | conta                                                                             |
| `pix.chave.registrar`, `pix.chave.excluir`, `pix.chave.situacao`, `pix.chave.reivindicacao`                                                                | SDD-05 (19/12)                                                                   | `operacoes`       | —         | chave                                                                             |
| `pix.envio.criar`, `pix.envio.situacao`, `pix.envio.conciliar`, `pix.recebimento.creditar`, `pix.recebimento.recusar`, `pix.devolucao.criar`               | SDD-05 (19/12)                                                                   | `operacoes`       | —         | operação                                                                          |
| `pix.agendamento.criar`, `.editar`, `.cancelar`, `.situacao`, `pix.agendamento.ocorrencia`; `pix.cobranca.criar`, `.remover`                               | SDD-05 (19/12)                                                                   | `operacoes`       | —         | agendamento ou cobrança                                                           |
| `pix.med.registrar`, `.notificar`, `.situacao`, `.decidir`, `.defesa`                                                                                      | SDD-05 (19/12)                                                                   | `operacoes`       | —         | MED                                                                               |
| `pagamento_boleto.criar`, `pagamento_boleto.situacao`, `pagamento_boleto.agendado.tentativa`, `pagamento_boleto.prazo_str_excedido`                        | SDD-06 (19/12)                                                                   | `operacoes`       | —         | operação                                                                          |
| `dda.aderir`, `dda.cancelar`, `dda.acessar`, `dda.carga`                                                                                                   | SDD-06 (19/12)                                                                   | `operacoes`       | —         | empresa                                                                           |
| `solicitacao.abrir`, `.aprovar`, `.reprovar`, `.reabrir`, `.cancelar`, `.aprovada`, `.desatualizada`; `aprovacao.fluxo.alterar`, `aprovacao.papel.alterar` | SDD-08 (19/12)                                                                   | `configuracao`    | —         | solicitação, fluxo ou papel                                                       |
| `acordo_escrow.registrar`, `escrow.condicao.confirmar`, `escrow.liberar`, `escrow.analise.encaminhar`                                                      | SDD-03 8.1 (Ajustes 08, 09 e 10; P110-PO-AJUSTE-10-ESCROW-VENCIMENTO)            | `operacoes`       | —         | acordo escrow                                                                     |
| `acesso_cliente.abrir`, `acesso_cliente.encerrar`                                                                                                          | **este**                                                                         | `acesso_sinergia` | — (D-02)  | empresa, conta ou pessoa                                                          |
| `acesso_dado_cliente`                                                                                                                                      | SDD-00, regras deste                                                             | `acesso_sinergia` | — (D-02)  | empresa, conta ou pessoa                                                          |
| `acesso_lista_cliente`                                                                                                                                     | **este**                                                                         | `acesso_sinergia` | —         | parceiro                                                                          |
| `historico.consultar`                                                                                                                                      | **este**                                                                         | `compliance`      | —         | conta                                                                             |
| `logs.consultar`, `logs.exportar`                                                                                                                          | **este**                                                                         | `compliance`      | —         | plataforma                                                                        |
| `trilha.conferir`                                                                                                                                          | **este**                                                                         | `compliance`      | —         | plataforma (só quando pedida por operador; a diária fica em `trilha_conferencia`) |

Os SDDs seguintes **confirmam** os nomes reservados ou os trocam no `catalogoTrilha`; ação fora do catálogo não grava (R-12). As linhas marcadas "19/12" vieram do alinhamento (SDD-00, 13.1, linha 16); a área (coluna 3) de cada uma é a proposta do arquiteto, e o SDD dono pode trocá-la no seu cartão de contratos, atualizando esta tabela. Os atores de sistemas externos simulados (SPI, DICT, CIP) gravam `ator_tipo = 'sistema'` com `ator_id` `spi`, `dict` ou `cip`.

**Escrow em análise (Ajuste 10, cartão P110-PO-AJUSTE-10-ESCROW-VENCIMENTO; SDD-03 3.9, C-64 a C-70).** As ações do escrow já estavam na trilha do SDD-03 (8.1) e entram aqui no catálogo, na área `operacoes`, sem aparecer no Histórico da conta do IB (o cliente não vê o acordo, D3-19 e do SDD-03). A `escrow.analise.encaminhar` responde às perguntas da 8.2 assim: **quem** é `operador:<id>` na contestação e `sistema` com `ator_id` `escrow-vencimento` no prazo vencido (tarefa interna do core, sem motivo de operador, como as linhas de `sistema` acima); **o quê** é o acordo, a origem (`prazo_vencido` ou `contestacao`) e a versão do acordo no `depois`; **por quê** é o `motivo` (na contestação, o que a parte alega, com a R-08: sem CPF nem CNPJ) e a referência às evidências no `depois`. Nome de quem contestou e referência às evidências ficam só no `depois` da trilha, nunca no log técnico (8.4). A linha **não** vem acompanhada de `operacao.efetivar`: vencimento e contestação não movem dinheiro (C-68). Quem decide o destino do dinheiro é dúvida do Tide (D3-24 do SDD-03), e qualquer ação nova para isso entra no catálogo só com aquele ajuste.

**Motivo do operador (`exigeMotivo`, R-12a):** `false` só em `acesso_lista_cliente`, `acesso_cliente.encerrar`, `logs.consultar`, `logs.exportar`, `trilha.conferir` e `seguranca.recusa`; `true` em todas as outras linhas desta tabela, inclusive as reservadas. A regra só vale para `ator_tipo = 'operador'`; linhas de `vinculo`, `pessoa` e `sistema` não têm motivo.

### 8.2 O que cada linha tem de responder

| Pergunta      | Coluna                                               |
| ------------- | ---------------------------------------------------- |
| Quem          | `ator_tipo`, `ator_id` (nome resolvido na consulta)  |
| O quê         | `acao`, `alvo_tipo`, `alvo_id`, `antes`, `depois`    |
| Quando        | `quando` (hora do banco)                             |
| De onde       | `canal`, `ip`, `dispositivo`                         |
| Por quê       | `motivo`, `categoria_motivo`, `acesso_id` (Sinergia) |
| Em que pedido | `requisicao_id`                                      |
| De quem é     | `parceiro_id`, `conta_id`                            |

### 8.3 Guarda (retenção)

| Registro                                     | Onde                     | Guarda                                                                                           | Fonte                                            |
| -------------------------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------ | ------------------------------------------------ |
| Trilha, selos, conferências, acessos abertos | Postgres (`core`)        | **sem apagar** na v1; mínimo proposto de **10 anos** depois do fim da relação com o cliente      | SDD-00 D-04; E15 RN-47 (5 anos, verificar); D-01 |
| Operações, lançamentos, idempotência         | Postgres                 | idem                                                                                             | SDD-00 P4, D-07                                  |
| Sessões                                      | Postgres                 | idem (são prova de login)                                                                        | SDD-01 P4                                        |
| Log técnico (inclui âncoras e alertas)       | plataforma de hospedagem | 30 dias para o log comum; **as linhas `trilha_ancora` e de alerta, pelo prazo da trilha** (D-09) | SDD-00 9.4                                       |
| Arquivo exportado                            | não fica no core         | o core não guarda; o BFF da retaguarda entrega direto (Download é prévia)                        | handoff 4.6                                      |

Arquivar (mover linhas antigas para armazenamento frio) não é apagar, mas mexe na conferência: fica para quando o volume pedir (D-10).

### 8.4 Log técnico

Segue a SDD-00, 9.4 e a SDD-01, 8.2. Acrescenta:

- Pode: `acesso.id`, `operador` (id), `categoria`, `rota`, `alvo_tipo`. Nunca: `motivo`, `chamado`, CPF, CNPJ, nomes, `antes`/`depois`.
- Eventos com nome fixo, para alerta: `trilha_ancora` (`info`), `trilha_divergente` (`erro`), `trilha_linhas_sem_selo` (`aviso`), `acessos_em_excesso` (`aviso`), `seguranca_recusa_repetida` (`info`, com `repeticoes`).

---

## 9. Casos de teste

"[PG]" exige Postgres; os outros rodam também no repositório em arquivo. Semente: parceiros `aurora` e `boreal` do SDD-01; empresas E1 e E2 em `aurora`, contas A1 (de E1) e A2 (de E2); empresa B1 em `boreal`, conta B1c; operadores `operador:ana` e `operador:bruno`; pessoa P com vínculos em A1 e B1c.

### Registro de rotas e catálogo

- **T-01.** **Dado** o `rotasCoreV1`, **quando** o teste do pacote roda, **então** toda rota tem `dadoCliente` e toda rota `detalhe` tem `alvo`; rota nova sem os campos quebra o teste.
- **T-02.** **Dado** cada escrita da suíte inteira, **quando** termina, **então** toda `acao` gravada está em `catalogoTrilha`; **dado** um código que tenta gravar `acao = 'inventada'`, **então** a transação é desfeita.
- **T-02a.** **Dado** o `catalogoTrilha` e a migração da trilha, **quando** o teste roda, **então** a lista do `CHECK` de `motivo` (3.1) é igual às ações com `exigeMotivo: false`; **dado** um `INSERT` direto com `ator_tipo = 'operador'`, `acao = 'vinculo.tipo.alterar'` e `motivo` nulo, **então** o banco recusa; **dado** o mesmo `INSERT` com `acao = 'logs.consultar'`, **então** o banco aceita (R-12a).
- **T-02b.** **Dado** um operador que pede a troca de tipo de um vínculo (rota que grava `vinculo.tipo.alterar`, SDD-01) sem `X-Motivo`, **quando** o core recebe, **então** `400 motivo_obrigatorio` com `campo: 'X-Motivo'` e nada é gravado (R-05, R-12a).

### Motivo antes de abrir

- **T-03.** **Dado** `operador:ana` com o token da retaguarda, **quando** lê `GET /contas/A1/lancamentos` sem `X-Acesso` nem `X-Motivo`, **então** `400 motivo_obrigatorio` com `detalhes[0].campo = 'X-Motivo'`, nenhuma linha `acesso_dado_cliente` e nenhum dado na resposta.
- **T-04.** **Dado** Ana abre acesso à conta A1 (`categoria: 'atendimento'`, motivo válido), **quando** lê saldo, extrato e usuários de A1 com `X-Acesso`, **então** `200` nas três e três linhas `acesso_dado_cliente` com o mesmo `acesso_id`, o motivo do acesso, `conta_id = A1` e `parceiro_id = aurora`.
- **T-05.** **Dado** o acesso de Ana à conta A1, **quando** lê A2 (mesmo parceiro) ou B1c com ele, **então** `403 acesso_fora_do_alcance` e nada lido.
- **T-06.** **Dado** acesso de Ana à **empresa** E1, **quando** lê A1 (conta de E1), **então** `200`; **quando** lê A2 (de E2), **então** `403 acesso_fora_do_alcance`.
- **T-07.** **Dado** acesso de Ana à **pessoa** P, **quando** lê `GET /admin/pessoas/P` e `GET /admin/pessoas/P/trilha`, **então** `200`; **quando** lê o extrato de B1c, **então** `403 acesso_fora_do_alcance`.
- **T-08.** **Dado** o acesso de Ana, **quando** `operador:bruno` usa o mesmo `X-Acesso`, **então** `404 acesso_inexistente`, igual a um id inventado (corpo idêntico menos `requisicao`).
- **T-09.** **Dado** um acesso aberto há 31 minutos (relógio simulado; `CORE_ACESSO_MINUTOS = 30`), **quando** usado, **então** `422 acesso_vencido`; **dado** um acesso encerrado por Ana, **quando** usado, **então** `422 acesso_vencido`.
- **T-10.** **Dado** os motivos `"ver"`, 501 caracteres, `"cliente 123.456.789-09 ligou"`, `"cnpj 12345678000190"` e `"          a         "`, **quando** Ana abre acesso, **então** todos dão `400 motivo_invalido` e nada é gravado.
- **T-11.** **Dado** Ana abre acesso à conta `inventada` e à conta B1c informando `parceiro: aurora`, **quando** pede, **então** os dois dão `404 alvo_inexistente` com o mesmo corpo.
- **T-12.** **Dado** a busca `GET /admin/pessoas?cpf=<CPF de P>` com `X-Motivo` e `X-Categoria-Motivo`, **quando** feita, **então** `200` e uma linha `acesso_dado_cliente` com `alvo_id = P`, sem o CPF em nenhuma coluna; **dado** um CPF que não existe, **então** `404 pessoa_inexistente` e a linha tem `alvo_id = 'nao_encontrada'`.
- **T-13.** **Dado** a abertura repetida com a mesma `Idempotency-Key`, **quando** enviada duas vezes, **então** um só acesso, uma só `acesso_cliente.abrir` e `Idempotent-Replayed: true` na segunda.
- **T-14.** **Dado** a gravação da `acesso_dado_cliente` falhando (simulada), **quando** Ana lê A1 com acesso válido, **então** `503 tente_novamente` e o corpo não contém nenhum dado de A1 (R-07).
- **T-15.** **Dado** Ana com acesso à A1, **quando** muda o tipo de um vínculo de A1 sem `X-Motivo`, **então** `400 motivo_obrigatorio`; com `X-Motivo`, **então** `200` e a linha `vinculo.tipo.alterar` tem o motivo da ação e o `acesso_id`.
- **T-16.** **Dado** a lista `GET /admin/parceiros/aurora/empresas` sem motivo, **quando** pedida, **então** `200` e uma linha `acesso_lista_cliente` com `depois.quantidade` e **sem** razão social, CNPJ ou número de conta; a linha tem `motivo` nulo e o `CHECK` de 3.1 aceita, porque `acesso_lista_cliente` tem `exigeMotivo: false` (R-06, R-12a).
- **T-17.** **Dado** um painel `agregado` por parceiro, **quando** lido, **então** `200` e nenhuma linha na trilha.
- **T-18.** **Dado** o BFF dos clientes (sessão de P) lendo o extrato de A1, **quando** lê, **então** nenhuma linha na trilha (SDD-00 D-04) e o cabeçalho `X-Acesso`, se enviado, é ignorado.
- **T-19.** **Dado** Ana abre 31 acessos em 1 hora, **quando** abre o 31º, **então** `201` e o log técnico tem `acessos_em_excesso` com o id de Ana e sem motivo.

### Trilha de operações e de permissões

- **T-20.** **Dado** o Master de A1 muda o Operador O para Master, **quando** consulta o Logs pela ação, **então** a linha tem ator, `antes = { tipoAcesso: 'operador' }`, `depois = { tipoAcesso: 'master' }`, `conta_id = A1`, canal, IP e dispositivo.
- **T-21.** **Dado** a troca de Master pela Sinergia (SDD-01 T-32), **quando** consulta o Logs por `requisicao`, **então** vê `master.trocar`, `vinculo.tipo.alterar` ou `vinculo.situacao.alterar` e `sessao.encerrar_todas`, todas com o mesmo `requisicao_id` e o mesmo motivo.
- **T-22.** **Dado** uma transferência recusada por saldo, **quando** consulta o Logs, **então** há `operacao.recusar`; **dado** a mesma chave repetida, **então** não há segunda linha.
- **T-23.** **Dado** um BFF que manda `X-Requisicao` e uma data no corpo, **quando** a linha é gravada, **então** `quando` é a hora do banco.

### Recusas (RN-39)

- **T-24.** **Dado** um Operador sem Visualizar em Pix, **quando** lê o Pix pelo servidor, **então** `403 sem_permissao` e uma linha `seguranca.recusa` com `conta_id`, o ator e a rota; **quando** repete 10 vezes no mesmo minuto, **então** continua uma linha só e o log técnico tem `repeticoes`.
- **T-25.** **Dado** um pedido sem sessão, **quando** recusado com `401`, **então** nenhuma linha na trilha e uma linha no log técnico.

### Consulta de Logs

- **T-26.** **Dado** 250 linhas no período, **quando** Ana pede `tamanho=100` e segue o cursor, **então** recebe 100, 100 e 50, sem repetição nem buraco, do mais recente ao mais antigo, e `proximoCursor = null` na última.
- **T-27.** **Dado** linhas gravadas **durante** a paginação, **quando** Ana segue o cursor, **então** as páginas seguintes não repetem nem pulam as linhas que já existiam (cursor por `quando`, `seq`).
- **T-28.** **Dado** `de` e `ate` com 367 dias, **quando** consulta, **então** `400 periodo_invalido`; sem `de`, `400 entrada_invalida`; `acao=inventada`, `400 entrada_invalida`.
- **T-29.** **Dado** o filtro `parceiro=aurora`, **quando** consulta, **então** nenhuma linha de `boreal` nem de plataforma; com `parceiro=plataforma`, só linhas sem parceiro.
- **T-30.** **Dado** o filtro `area=acessos`, **quando** consulta, **então** só ações cuja área no catálogo é `acessos`.
- **T-31.** **Dado** o filtro `acesso=<id do acesso de Ana>`, **quando** consulta, **então** vê tudo o que esse acesso leu e fez, e só isso.
- **T-32.** **Dado** cada consulta e exportação de Logs, **quando** feita, **então** há uma linha `logs.consultar` ou `logs.exportar` com os filtros em `depois` e o ator; o pedido sem `X-Motivo` responde `200` e a linha fica com `motivo` nulo, aceita pelo `CHECK` de 3.1 (`exigeMotivo: false`; R-23, R-12a, D-07).
- **T-33.** **Dado** o pedido de titular de P, **quando** Ana lê `GET /admin/pessoas/P/trilha` com acesso à pessoa, **então** vê as linhas em que P é ator (`pessoa:P` e os vínculos de P em `aurora` e `boreal`) ou alvo, e nenhuma de outra pessoa.

### Exportação

- **T-34.** **Dado** 1 200 linhas no filtro, **quando** exporta, **então** CSV com BOM, `;`, cabeçalho em português, 1 200 linhas e nomes resolvidos.
- **T-35.** **Dado** uma linha cujo `motivo` começa com `=HYPERLINK(` ou `@SUM(`, **quando** exportada, **então** a célula sai com apóstrofo na frente.
- **T-36.** **Dado** 50 001 linhas no filtro, **quando** exporta, **então** `422 exportacao_grande_demais` antes de mandar qualquer byte do arquivo.
- **T-37.** [PG] **Dado** escritas acontecendo durante uma exportação longa, **quando** ela termina, **então** o arquivo é coerente com o início da exportação (sem linha pela metade, sem duplicata).

### Histórico da conta (IB)

- **T-38.** **Dado** o Master de A1, **quando** abre o Histórico, **então** vê vínculo, Master, `sessao.encerrar_todas` e recusas de A1, do mais recente ao mais antigo, sem IP, motivo livre nem `requisicao_id`, e uma linha `historico.consultar` é gravada.
- **T-39.** **Dado** um Operador de A1, **quando** pede o Histórico, **então** `403 sem_permissao`.
- **T-40.** **Dado** o Master de A1, **quando** pede `/contas/A2/historico` (outra empresa) ou `/contas/B1c/historico`, **então** `409 conta_trocada` (conta diferente da sessão) e nada de A2 ou B1c volta.
- **T-41.** **Dado** a Sinergia mudou o tipo de um vínculo de A1 com motivo, **quando** o Master abre o Histórico, **então** a linha mostra `quem = "Sinergia"`, sem nome do operador e sem motivo.
- **T-42.** **Dado** Ana leu A1 com acesso aberto, **quando** o Master de A1 abre o Histórico, **então** a leitura **não** aparece (D-02).
- **T-43.** **Dado** o Histórico, **quando** o BFF converte para `registroSchema`, **então** o IB de hoje mostra a lista sem mudar a tela.

### Integridade

- **T-44.** **Dado** linhas com mais de 5 minutos, **quando** a selagem roda, **então** um selo novo cobre todas, com `anterior_ate_seq` igual ao selo anterior; linhas mais novas que 5 minutos ficam para o próximo.
- **T-45.** [PG] **Dado** duas tarefas de selagem ao mesmo tempo, **quando** rodam, **então** exatamente um selo novo é gravado (trava e UQ).
- **T-46.** [PG] **Dado** a transação T1 que insere `seq = 10` e demora 40 s para confirmar, e T2 que insere `seq = 11` e confirma logo, **quando** a selagem roda 1 minuto depois, **então** não sela nenhuma das duas antes de 5 minutos e, depois, sela as duas no mesmo lote; a conferência dá `ok`.
- **T-47.** [PG] **Dado** a trilha selada, **quando** uma linha é alterada à mão (como dono) e a conferência roda, **então** `trilha_conferencia.resultado = 'divergente'`, `primeiro_selo_divergente` aponta o lote e o log técnico tem `trilha_divergente`. (Amplia a T-42 do SDD-00.)
- **T-48.** **Dado** uma conferência `ok`, **quando** termina, **então** o log técnico tem `trilha_ancora` com o mesmo hash de `trilha_conferencia.hash_ancora`.
- **T-49.** **Dado** uma conferência em andamento, **quando** a retaguarda pede outra, **então** `409 conferencia_em_andamento`. A primeira, pedida com corpo `{}` e sem `X-Motivo`, gravou `trilha.conferir` com `motivo` nulo (R-12a).
- **T-50.** [PG] **Dado** o papel `core_app`, **quando** tenta `UPDATE` ou `DELETE` em `trilha`, `trilha_selo`, `trilha_conferencia`, ou `UPDATE` em `acesso_cliente.motivo`, **então** `permission denied`.

### Dados sensíveis

- **T-51.** **Dado** a suíte inteira, **quando** a trilha, `acesso_cliente`, as respostas de Logs, o CSV e o log técnico são varridos pelo CPF de P (com e sem máscara), senhas, tokens e `Authorization`, **então** nada aparece; o log técnico também não tem nenhum motivo.
- **T-52.** **Dado** P mudou de nome (`pessoa.alterar`), **quando** o Logs mostra uma ação antiga de P, **então** o nome que aparece é o atual (R-15), e a linha `pessoa.alterar` guarda `antes.nome` e `depois.nome`.

### Escrow em análise (Ajuste 10, cartão P110-PO-AJUSTE-10-ESCROW-VENCIMENTO)

- **T-53.** **Dado** o cenário de documentação dos TC-112 e TC-116 do SDD-03 (um acordo vencido pela tarefa e outro contestado pelo operador Ana), **quando** a retaguarda consulta o Logs com `area=operacoes`, **então** há uma linha `escrow.analise.encaminhar` para cada um: a do vencimento com `ator_tipo = 'sistema'`, `ator_id = 'escrow-vencimento'`, origem `prazo_vencido`, prazo e versão do acordo; a da contestação com `operador:ana`, `motivo` preenchido, origem `contestacao`, papel e nome de quem contestou e a referência às evidências. **Nenhuma** das duas requisições tem linha `operacao.efetivar`; o Histórico da conta no IB não mostra nenhuma das duas; e o log técnico não traz o nome de quem contestou nem a referência às evidências (C-68, C-69 do SDD-03; R-12, R-24).

---

## 10. Migração do que o core simulado já faz

### 10.1 Hoje

| Peça                                                                                           | O que faz hoje                                                                                                   | Vai para                                                                                                       |
| ---------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `apps/core/src/servidor.ts`                                                                    | rotas `/core/admin/*` (contas, boletos, compensar, ajustes, semente) sem token, sem ator, sem motivo, sem trilha | `/core/v1/admin/*` com token, ator, classificação `dadoCliente` e trilha (etapas abaixo)                       |
| `apps/core/src/repositorio.ts`                                                                 | nenhuma trilha; `ajustar` e `transferir` não registram quem nem por quê                                          | trilha do SDD-00 (F1) e catálogo deste SDD (L1)                                                                |
| `apps/retaguarda/src/admin.ts`                                                                 | chama `/core/admin/*` direto pelo proxy do Vite                                                                  | continua até o BFF da retaguarda (SDD-00 10.1, ADR-001 R15); **até lá o motivo não é cobrado** (risco, abaixo) |
| `packages/contratos/src/acessos.ts` (`historico`, `registroSchema`) e o serviço simulado do IB | Histórico gerado no navegador                                                                                    | `GET /api/contas/{conta}/acessos/historico` no BFF, lendo `/core/v1/contas/{conta}/historico`                  |

**Risco até o BFF da retaguarda existir:** a retaguarda de hoje lê dado de conta sem motivo e sem trilha. O core não tem como cobrar motivo de quem não se identifica. Recomendação: em `CORE_AUTENTICACAO=exigir` (SDD-00, F4), as rotas sem versão de `/core/admin/*` deixam de existir, e a retaguarda só volta a ler contas pelo BFF dela. Até lá, os dados são de demonstração (semente), sem cliente real.

### 10.2 Etapas

Cada etapa é um cartão, entra sozinha na `develop` com `npm run check` verde. Vêm depois da F1 do SDD-00 e da I1 do SDD-01 (as [PG], depois da F2).

| Etapa  | O quê                                                                                                                                                                                                                                                                                                                                   | Quem      | Pronto quando                                                              |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | -------------------------------------------------------------------------- |
| **L0** | Contratos de 4.6 (`core-trilha.ts`, `catalogoTrilha`, `dadoCliente`/`alvo` no `rotasCoreV1`, códigos de erro) com testes; OpenAPI regenerado                                                                                                                                                                                            | arquiteto | T-01 verde; nada muda no IB nem na retaguarda                              |
| **L1** | Core: colunas e tabelas de 3.1 a 3.4 (migração `0011_compliance.sql`, número fixado no SDD-00 4.3.1 em 19/12, e repositório em arquivo; `trilha_selo` já vem completa da `0001_fundacao`), middleware de motivo (R-01 a R-10), catálogo (R-12), recusas (R-17), selagem com janela e conferência registrada (R-18 a R-21), rotas de 4.3 | backend   | T-02 a T-52 verdes (os [PG] na suíte com Postgres); testes atuais intactos |
| **L2** | BFF dos clientes: `GET /api/contas/{conta}/acessos/historico` real, atrás de `BFF_SESSAO=real` (SDD-01 I2)                                                                                                                                                                                                                              | backend   | T-38 a T-43 pelo BFF                                                       |
| **L3** | BFF da retaguarda (quando existir): `X-Acesso`, `X-Motivo`, `X-Categoria-Motivo`, `X-Dispositivo`; rotas de 4.7; nome do operador na consulta; papel para ver e exportar (D-06)                                                                                                                                                         | backend   | chamada de ficha sem motivo nunca chega ao core sem o cabeçalho            |
| **L4** | Telas (depois do design, porque Logs é prévia): modal de motivo antes de abrir ficha, Logs com filtros, exportação, selo de integridade; IB: Histórico real                                                                                                                                                                             | web       | critérios de H14.13 e H14.14 (a e c); H14.14.b só se o Tide decidir (D-02) |

**Como voltar atrás:** L0 e L1 só acrescentam colunas, tabelas e rotas; a classificação `dadoCliente` pode ser desligada por `CORE_MOTIVO=aviso` (o core registra a falta de motivo no log técnico e deixa passar), só fora de produção, para destravar a retaguarda durante a transição. Em produção, `CORE_MOTIVO=exigir` é obrigatório (o core não sobe com `aviso` se `CORE_AMBIENTE=producao`). Alinhamento de 19/12 (SDD-00 10.1): enquanto `CORE_AUTENTICACAO=aviso` (até a F4 do SDD-00), o core não sabe com certeza se o pedido vem da retaguarda, e a exigência de motivo fica desligada qualquer que seja `CORE_MOTIVO`; ela liga junto com `CORE_AUTENTICACAO=exigir`.

### 10.3 O que cada um muda

- **Backend:** L1, L2, L3.
- **Front web (IB):** nada até a L4; o Histórico continua no `registroSchema` de hoje.
- **Retaguarda:** L4 (modal de motivo, Logs). Até o BFF da retaguarda existir, nada muda.
- **Front mobile:** nada; o app não tem Histórico nem Logs na v1. Se ganhar, usa a mesma rota do BFF.

---

## 11. Dúvidas em aberto

Nenhuma bloqueia L0 e L1. Até o Tide responder, os devs seguem a recomendação.

- **D-01 [aberto] Prazo de guarda.** A H14.13 deixou para a SDD; o handoff (4.7) marca [aberto]; a RN-47 do E15 diz "mínimo de 5 anos, verificar"; o SDD-00 (D-04) recomenda 10. **Recomendação:** não apagar nada na v1 e adotar como mínimo **10 anos depois do fim da relação** com o cliente, até o jurídico dizer o prazo legal aplicável a banco (o maior entre os que se aplicarem). Quem decide: Tide com o jurídico.
- **D-02 [aberto] O parceiro vê o log de acesso da Sinergia?** (Q14.6, H14.14.b.) **Recomendação:** sim, no Histórico da conta, para o Master, mostrando data, "Sinergia" e só a **categoria** (sem nome do operador nem texto livre), e **nunca** para as categorias `prevencao_fraude` e `ordem_judicial` (avisar o cliente pode atrapalhar uma investigação ou descumprir sigilo). Até a decisão, o filtro da R-25 esconde tudo; ligar é uma linha no catálogo.
- **D-03 [aberto] Listas e buscas pedem motivo?** O Tide disse "motivo obrigatório antes de abrir o dado" e "log de todo acesso". **Recomendação:** lista e busca de cadastro (razão social, situação, quantidade) sem motivo, mas registradas (`acesso_lista_cliente`, R-06); abrir qualquer empresa, conta ou pessoa, com motivo. Pedir motivo para ver a lista de empresas de um parceiro travaria o trabalho diário sem proteger muito, porque o dado sensível está no detalhe.
- **D-04 [aberto] Categorias do motivo e validade do acesso.** **Recomendação:** as 8 categorias de 3.2 e 30 minutos de prazo fixo (cobre um atendimento; a tela oferece reabrir com o motivo anterior preenchido). Revisar com o po-retaguarda.
- **D-05 [aberto] Ações dos clientes no IB entram em Logs?** (handoff 4.7.) **Recomendação:** as **escritas** sim (já estão na trilha: operações, vínculos, sessões); as **leituras** do cliente não (ficam no log técnico, SDD-00 D-04), salvo o Histórico (R-24).
- **D-06 [aberto] Papéis da Sinergia para ver e exportar Logs.** **Recomendação:** ver, todos os papéis da Sinergia (inclusive o de consulta, para compliance); exportar, só administrador e compliance, como na tabela de perfis do E15. A conferência manual da integridade, também só administrador e compliance. Liga-se à D-09 do SDD-00 e à D-10 do SDD-01.
- **D-07 [aberto] Consultar Logs exige motivo?** **Recomendação:** não (o trabalho de compliance é o próprio motivo), mas toda consulta e exportação ficam registradas (R-23). A exceção é a trilha de uma pessoa (R-27), que exige acesso aberto, porque responde a pedido de titular e mostra tudo de um CPF.
- **D-08 [aberto] Nome de quem fez, no Histórico da conta.** **Recomendação:** usuários da conta aparecem pelo nome; a Sinergia aparece como "Sinergia" (R-25), para proteger a equipe e porque o parceiro não conhece os operadores.
- **D-09 [aberto] Guarda externa imutável em produção.** O dono do banco consegue alterar trilha e selos juntos; a âncora no log técnico (R-20) só ajuda se o log for guardado fora do alcance dele. **Recomendação:** na hospedagem de produção, exportar a âncora diária para um armazenamento com bloqueio de escrita (retenção imutável) e guardar pelo prazo da D-01. Liga-se à D-10 do SDD-00 (hospedagem).
- **D-10 [aberto] Arquivamento.** **Recomendação:** sem partição na v1; quando a trilha passar de cerca de 50 milhões de linhas, particionar por mês e mover meses antigos para armazenamento frio, **sem apagar**, com os selos junto, para a conferência continuar possível.
- **D-11 [aberto] Pedido de eliminação (LGPD) e a trilha.** A trilha não pode ser apagada (RN-25, RN-47). **Recomendação:** a trilha guarda ids e não nomes (R-15), o que reduz o dado pessoal guardado; o pedido de eliminação não alcança a trilha por obrigação legal de guarda. Os artigos aplicáveis ficam para o jurídico **verificar** (o E15 já marca os artigos 15, 16 e 18 da LGPD para conferência).
- **D-12 [aberto] Auditoria do CMS nos Logs.** O E15 (RN-47) pede auditoria própria no CMS. **Recomendação:** o CMS grava a dele; numa segunda fase, os Logs da retaguarda leem as duas fontes pela mesma tela, com a coluna "Sistema". Não juntar as tabelas: o core não deve depender do CMS.
- **D-13 [aberto] Acesso a um parceiro inteiro.** Investigação de fraude ou auditoria pode precisar ver várias empresas. **Recomendação:** não existe na v1; abrir um acesso por empresa. Se for necessário, criar o alcance `parceiro` só com as categorias `auditoria` e `ordem_judicial`, aprovado por uma segunda pessoa no workflow (X9).
- **D-14 [aberto] Limites de alerta.** **Recomendação:** 30 aberturas por hora ou 10 empresas distintas por dia por operador (R-10); ajustar depois de um mês de uso real.
