# SDD-B2 · BFF do Comercial

**Situação:** proposta do arquiteto, para os devs de backend · **Data:** 18/12/2026 · **Cartão:** P59-SDD-B2 · **Depende de:** SDD-00 (fundação do core) · **Conversa com:** SDD-01 (parceiro), SDD do BFF da retaguarda (importação e cadastro).

Este documento diz como o pedido do **Monte seu banco** sai do site Comercial, passa pelo BFF, fica guardado no core e chega à retaguarda para **pré-preencher o cadastro do parceiro novo**. Tudo que é de fundação (idempotência, trilha, erros, tokens de serviço, versão `/core/v1`, papel `core_app`, "nada é apagado") vem do SDD-00 e **não é repetido aqui**; este SDD só diz o que muda ou o que é próprio do pedido.

## Fontes e precedência

Ordem do `LEIA-ME.md` dos anexos: decisões do Tide no handoff e nos épicos valem sobre as ADRs.

| Fonte                                              | O que vale dela aqui                                                                                                                                                                     |
| -------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tide, 18/12, **D5** (E15 e handoff)                | **Monte seu banco sem mudança.** Subdomínio, canais e produtos são preenchidos no cadastro do parceiro novo, em Parametrizações; o pedido **pré-preenche** esse cadastro                 |
| Tide, 18/12 (E15, "Onboarding do parceiro")        | O parceiro **nasce na retaguarda**, que gera o ID no core; o pedido do Comercial **chega por e-mail como pacote**; no teste, numa caixa simulada                                         |
| Tide, 18/12 (`LEIA-ME.md`)                         | Core em Node com TypeScript; **um BFF só** para IB web e app                                                                                                                             |
| E15, RN-35 a RN-55 (H15.7 a H15.9, H15.35, H15.36) | Pacote, limites, consentimentos, LGPD, retenção, caixa simulada                                                                                                                          |
| E14, Q14.6 e X1, X9, X11                           | Sinergia com acesso total e motivo; cadastro único do parceiro em Parametrizações; workflow de aprovação                                                                                 |
| `gestao-projeto/arquitetura.md`                    | Comercial só fala com pacotes e BFF; o BFF fala com contratos, core e CMS; BFF não guarda dado de negócio                                                                                |
| SDD-00                                             | Toda a fundação: seções 3 (tabelas base), 4.1 (cabeçalhos), 6.2 (idempotência), 7 (erros), 9 (trilha e log)                                                                              |
| ADR-002 (anterior a D5; ainda aguardando o Tide)   | Desenho técnico do pedido e do pacote. Vale onde não contradiz D5: pedido guardado no core, resumo SHA-256 sobre JSON canônico, chave de idempotência, limites de envio, e-mail simulado |

**Onde este SDD diverge da ADR-002, e por quê:**

1. **O formulário não muda (D5).** A ADR-002 pedia CNPJ obrigatório e dois consentimentos no `lead.ts`, com quebra. D5 é decisão do Tide e vem depois: o pedido v1 usa o `leadSchema` **como está**. CNPJ, segundo consentimento e CPF viram dúvidas (B2-02, B2-03).
2. **Quem monta o pacote é o core, não o BFF.** O core é o dono do pedido (ADR-002, seção 2); se ele mesmo gera id, data, conteúdo e resumo, não há duas fontes da verdade. O BFF só valida a borda, busca a marca e manda o e-mail.
3. **Sem assinatura Ed25519 na v1.** A própria ADR-002 diz que o registro no core e a assinatura são alternativas para provar a origem; com o pedido guardado no core, o resumo registrado basta (B2-05).

---

## 1. Objetivo e escopo

### Objetivo

Receber o pedido do visitante do Comercial (formulário de contato + marca montada no Monte seu banco), **validar**, **guardar no core** um registro único e imutável, **avisar o time** por e-mail e **entregar à retaguarda** os dados já arrumados no formato do cadastro do parceiro, para o gerente comercial não digitar de novo. Sem dado sensível além do que o formulário já pede.

### Caminho

```mermaid
sequenceDiagram
  participant V as Visitante (Comercial)
  participant B as BFF (módulo comercial)
  participant S as CMS
  participant K as Core
  participant M as EnviadorDeEmail (caixa simulada no teste)
  participant R as BFF da retaguarda
  V->>B: POST /api/comercial/pedidos + Idempotency-Key { lead, marcaId? }
  B->>B: origem, limite por IP, leadSchema
  B->>S: GET /api/cms/marcas/:marcaId (se veio)
  B->>K: POST /core/v1/comercial/pedidos (lead normalizado, marca, consentimento)
  K->>K: gera ped_…, monta o pacote, resumo SHA-256, grava, trilha
  K-->>B: 201 { id, resumo, pacote }
  B->>M: e-mail "Pedido nº … · empresa" (anexo no teste, link em produção)
  B->>K: POST /core/v1/comercial/pedidos/{id}/notificacoes (enviada ou falhou)
  B-->>V: 201 { pedidoId } ou 502 envio_falhou (repetir com a mesma chave não duplica)
  R->>K: GET /core/v1/admin/comercial/pedidos/{id}/pre-cadastro (com motivo)
  K-->>R: dados no formato do cadastro do parceiro
```

### Entra

1. Rota pública do BFF `POST /api/comercial/pedidos` (anônima), com origem conferida, limite de envios e chave de idempotência.
2. Leitura da marca da vitrine no CMS pelo id que a aba já guarda (`comercial:marca-cms`).
3. Rotas do core para registrar o pedido, registrar o resultado do e-mail e consultar se o e-mail já saiu.
4. Tabelas do pedido no esquema `core` (pedido, dados versionados, marca, consentimentos, notificações).
5. Montagem do **pacote v1** e do resumo, feita pelo core (formato da ADR-002 ajustado a D5).
6. Envio pelo `EnviadorDeEmail` (interface da ADR-002), só a chamada; o adaptador de teste é outro cartão (ADR-002, BACK-3).
7. Rotas de administração do core para a retaguarda: listar, abrir, **pré-cadastro**, baixar o pacote, corrigir, revogar consentimento, anonimizar, mudar a situação.
8. Retenção de 12 meses (tarefa do core) e direitos do titular, só no lado do core.
9. Migração do envio de demonstração de hoje (`demoSender`) para o envio real.

### Não entra (e onde fica)

| Assunto                                                                                                | Onde                                      |
| ------------------------------------------------------------------------------------------------------ | ----------------------------------------- |
| Criar o parceiro, CNPJ e subdomínio únicos, estados do parceiro                                        | SDD-01                                    |
| Tela e BFF da retaguarda (Novo parceiro, importar arquivo, validar em 8 passos, orquestrar core → CMS) | SDD do BFF da retaguarda                  |
| Workflow de aprovação do parceiro novo (X9, D2)                                                        | SDD do workflow                           |
| Caixa simulada (`apps/caixa-simulada`) e adaptador de teste do e-mail                                  | cartão BACK-3 da ADR-002                  |
| Provedor de e-mail de produção e link seguro de 7 dias (RN-53)                                         | fase 3; aqui só a interface               |
| Esquema da marca (`marca.ts`) e validador comum                                                        | cartão ARQ-0 da ADR-002                   |
| Telas do Comercial (formulário, mensagens)                                                             | front-web; o formulário não muda (D5)     |
| Código, migrações aplicadas, mudança em `packages/contratos`                                           | fora deste cartão; contratos ficam em 4.4 |

---

## 2. Atores e permissões

### 2.1 Quem chama o quê

A matriz de permissões (RN-31, E14) é **do IB** e não se aplica aqui: o visitante é anônimo e a retaguarda não tem matriz por caixas (Q14.6: a Sinergia pode tudo, com log e motivo).

| Ator                                       | Por onde                      | Token no core (SDD-00, 6.5) | `X-Ator`                | O que pode                                                                               |
| ------------------------------------------ | ----------------------------- | --------------------------- | ----------------------- | ---------------------------------------------------------------------------------------- |
| Visitante do Comercial (anônimo)           | `POST /api/comercial/pedidos` | `CORE_TOKEN_BFF`            | `visitante:anonimo`     | criar um pedido; nada mais (não lê pedido nenhum, nem o próprio)                         |
| BFF (módulo comercial), em nome do sistema | rotas `/core/v1/comercial/*`  | `CORE_TOKEN_BFF`            | `sistema:bff-comercial` | registrar o resultado do e-mail; ler **só** a situação do e-mail de um pedido            |
| Operador Sinergia (gerente comercial etc.) | BFF da retaguarda             | `CORE_TOKEN_RETAGUARDA`     | `operador:<id>`         | listar, abrir, pré-cadastro, baixar pacote, marcar situação                              |
| Administrador Sinergia                     | BFF da retaguarda             | `CORE_TOKEN_RETAGUARDA`     | `operador:<id>`         | o do operador + direitos do titular: corrigir, revogar consentimento, anonimizar (RN-52) |
| Sistema (tarefa do core)                   | interno, sem HTTP             | —                           | `sistema`               | retenção de 12 meses (RN-51)                                                             |

**Proposta para o SDD-00:** o tipo de ator ganha o valor `visitante` (hoje `vinculo`, `operador`, `sistema`). `ator_id` é sempre `anonimo`: o core não identifica o visitante (não há login), e a chave de idempotência, que é um UUID por intenção, separa um visitante do outro.

### 2.2 Operações e quem libera

| Operação                                                               | Quem                                  | Regra de acesso                                                                                                         |
| ---------------------------------------------------------------------- | ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `POST /api/comercial/pedidos` (BFF)                                    | qualquer visitante                    | origem na lista (R-03), limite por IP e por e-mail (R-05, R-06)                                                         |
| `POST /core/v1/comercial/pedidos`                                      | só o BFF                              | token do BFF; `X-Ator: visitante:anonimo`                                                                               |
| `POST /core/v1/comercial/pedidos/{id}/notificacoes`                    | só o BFF                              | token do BFF; `X-Ator: sistema:bff-comercial`                                                                           |
| `GET /core/v1/comercial/pedidos/{id}/notificacao`                      | só o BFF                              | token do BFF; devolve só a situação do e-mail, sem dado pessoal                                                         |
| `GET /core/v1/admin/comercial/pedidos` (lista)                         | operador Sinergia                     | lista **sem dado pessoal** (2.3); sem motivo                                                                            |
| `GET /core/v1/admin/comercial/pedidos?email=` (busca do titular)       | operador Sinergia                     | `X-Motivo` obrigatório; trilha `comercial.pedido.acessar`                                                               |
| `GET …/{id}`, `GET …/{id}/pre-cadastro`, `GET …/{id}/pacote`           | operador Sinergia                     | `X-Motivo` obrigatório; trilha (RN-54 para o pacote)                                                                    |
| `POST …/{id}/situacao`                                                 | operador Sinergia (gerente comercial) | `X-Motivo` obrigatório                                                                                                  |
| `POST …/{id}/correcoes`, `…/consentimentos/revogacoes`, `…/anonimizar` | Administrador Sinergia                | o **BFF da retaguarda** confere o papel; o core confere de novo quando o SDD-02 trouxer os papéis da retaguarda (B2-08) |

### 2.3 Por que a lista não pede motivo

Q14.6 manda pedir motivo antes de abrir **dado de cliente**. O pedido não é de cliente (é de alguém que ainda não é parceiro), mas tem dado pessoal (nome, e-mail, telefone). Decisão do arquiteto: a **lista** mostra só número, empresa, datas, situação, vencimento e se o e-mail saiu, sem nada da pessoa, e por isso não pede motivo; **abrir** um pedido, ver o pré-cadastro, baixar o pacote e buscar por e-mail pedem motivo e vão para a trilha. Confirmação do Tide em B2-13.

---

## 3. Modelo de dados no Supabase/PostgreSQL

Valem os princípios P1 a P8 do SDD-00 (esquema `core`, papel `core_app`, política `core_app_tudo` em cada tabela nova, sem `DELETE`, `timestamptz` em UTC, ids em `text`). Não há dinheiro neste SDD, então nenhuma coluna em centavos.

### 3.1 Exceção ao P5: pedido é da plataforma

O pedido existe **antes** do parceiro, então as tabelas deste SDD **não têm `parceiro_id` obrigatório**. Elas são da plataforma (Sinergia). Consequências:

- O repositório tem um escopo próprio, `repositorio.daPlataforma()`, usado só pelas rotas `/core/v1/comercial/*` e `/core/v1/admin/comercial/*`. As rotas de conta continuam só com `doParceiro(id)`.
- Essas rotas **não exigem `X-Parceiro`**; se ele vier, `400 entrada_invalida` (evita alguém achar que o pedido é de um parceiro).
- Na tabela `core.idempotencia` (SDD-00), cujo `parceiro_id` é `NOT NULL`, o escopo da plataforma usa o valor reservado **`plataforma`**. O SDD-01 precisa **reservar** esse id para que nenhum parceiro o receba (B2-06).
- Na `core.trilha`, `parceiro_id` fica nulo (o SDD-00 já permite para ações da plataforma).

### 3.2 Tabelas

#### `core.pedido_comercial` (cabeçalho, uma linha por pedido)

| Coluna           | Tipo          | Regra                                                                                                      |
| ---------------- | ------------- | ---------------------------------------------------------------------------------------------------------- |
| `id`             | `text`        | PK; `ped_` + ULID (26 caracteres, Crockford), gerado pelo core (R-08)                                      |
| `recebido_em`    | `timestamptz` | `NOT NULL`; é o `geradoEm` do pacote                                                                       |
| `vence_em`       | `timestamptz` | `NOT NULL`; `recebido_em + 12 meses` (RN-51)                                                               |
| `situacao`       | `text`        | `NOT NULL DEFAULT 'recebido'`; `CHECK (situacao IN ('recebido','em_cadastro','convertido','descartado'))`  |
| `parceiro_id`    | `text`        | nulo; FK → `parceiro(id)`; preenchido só quando `situacao = 'convertido'`                                  |
| `formato_versao` | `text`        | `NOT NULL`; versão do pacote (`1.0.0`)                                                                     |
| `resumo`         | `text`        | `NOT NULL`; SHA-256 em hex do JSON canônico do pacote original (R-10); `CHECK (resumo ~ '^[0-9a-f]{64}$')` |
| `tamanho_bytes`  | `integer`     | `NOT NULL`; tamanho do pacote canônico em UTF-8; `CHECK (tamanho_bytes <= 8388608)` (RN-35)                |
| `avisos`         | `text[]`      | `NOT NULL DEFAULT '{}'`; códigos de aviso da recepção (R-12)                                               |
| `anonimizado_em` | `timestamptz` | nulo; preenchido na anonimização (R-20)                                                                    |
| `requisicao_id`  | `text`        | `NOT NULL`; correlação (SDD-00, 9.4)                                                                       |

`CHECK ((situacao = 'convertido') = (parceiro_id IS NOT NULL))`.

Índices: (`recebido_em` desc); (`situacao`, `recebido_em` desc); (`vence_em`) parcial `WHERE anonimizado_em IS NULL` (para a retenção).

`UPDATE` permitido só em `situacao`, `parceiro_id` e `anonimizado_em`, sempre com linha na trilha (3.3).

#### `core.pedido_comercial_dados` (dados do formulário, versionados)

Correção é **nova versão**, nunca edição. A versão 1 é o que o visitante mandou e é a base do pacote e do resumo.

| Coluna              | Tipo          | Regra                                                                                    |
| ------------------- | ------------- | ---------------------------------------------------------------------------------------- |
| `pedido_id`         | `text`        | FK → `pedido_comercial(id)`                                                              |
| `versao`            | `integer`     | `NOT NULL`, `CHECK (versao > 0)`                                                         |
| `empresa`           | `text`        | `NOT NULL`; até 80 (`limites.empresa`)                                                   |
| `nome`              | `text`        | nulo só depois de anonimizar; até 80                                                     |
| `cargo`             | `text`        | nulo; até 60                                                                             |
| `email`             | `text`        | nulo só depois de anonimizar; até 120; como o visitante digitou (sem espaços nas pontas) |
| `email_normalizado` | `text`        | nulo só depois de anonimizar; `lower(email)`; usado no limite por e-mail e na busca      |
| `telefone`          | `text`        | nulo; até 16                                                                             |
| `mensagem`          | `text`        | nulo; até 500                                                                            |
| `link_marca`        | `text`        | nulo; até 8.500; só se passou pela R-11                                                  |
| `criado_em`         | `timestamptz` | `NOT NULL DEFAULT now()`                                                                 |
| `criado_por`        | `text`        | `NOT NULL`; `visitante:anonimo` na versão 1, `operador:<id>` nas correções               |
| `motivo`            | `text`        | nulo na versão 1; `NOT NULL` nas correções (`CHECK (versao = 1 OR motivo IS NOT NULL)`)  |

PK (`pedido_id`, `versao`). Índice (`email_normalizado`, `criado_em` desc). A versão vigente é a de maior número.

"`nome` e `email` só ficam nulos depois de anonimizar" não vira `CHECK`, porque a marca de anonimizado mora em `pedido_comercial`; a regra fica no core (R-20) e no teste T-42.

#### `core.pedido_comercial_marca` (cópia da marca no momento do envio)

| Coluna       | Tipo    | Regra                                                                                 |
| ------------ | ------- | ------------------------------------------------------------------------------------- |
| `pedido_id`  | `text`  | PK, FK → `pedido_comercial(id)`                                                       |
| `id_vitrine` | `text`  | `NOT NULL`; `marcaIdSchema`                                                           |
| `dados`      | `jsonb` | `NOT NULL`; a marca como o CMS devolveu, imagens em data URL (ADR-002: nunca por URL) |

Só existe quando o visitante montou marca. Não tem dado pessoal e **não é anonimizada**. A cópia existe porque a marca da vitrine continua editável na aba (o `PUT` do editor) e pode ser eliminada em 90 dias (RN-46): o pedido precisa da marca **como estava** no envio.

#### `core.pedido_comercial_consentimento` (só inclusão)

| Coluna           | Tipo          | Regra                                                                                    |
| ---------------- | ------------- | ---------------------------------------------------------------------------------------- |
| `id`             | `text`        | PK (`randomUUID()`)                                                                      |
| `pedido_id`      | `text`        | `NOT NULL`, FK                                                                           |
| `finalidade`     | `text`        | `NOT NULL`; `CHECK (finalidade IN ('contato-comercial','compartilhar-com-implantacao'))` |
| `evento`         | `text`        | `NOT NULL`; `CHECK (evento IN ('concedido','revogado'))`                                 |
| `versao_texto`   | `text`        | `NOT NULL`; versão do texto mostrado (ex.: `2026-12-01`)                                 |
| `quando`         | `timestamptz` | `NOT NULL`                                                                               |
| `registrado_por` | `text`        | `NOT NULL`; `visitante:anonimo` ou `operador:<id>`                                       |
| `motivo`         | `text`        | nulo na concessão; `NOT NULL` na revogação                                               |

Índice (`pedido_id`, `quando`). A situação vigente de uma finalidade é o último evento dela. Na v1 só se grava `contato-comercial` (é o único consentimento do formulário de hoje; B2-03).

#### `core.pedido_comercial_notificacao` (só inclusão)

| Coluna        | Tipo          | Regra                                                               |
| ------------- | ------------- | ------------------------------------------------------------------- |
| `pedido_id`   | `text`        | FK                                                                  |
| `tentativa`   | `integer`     | `NOT NULL`, `CHECK (tentativa > 0)`                                 |
| `resultado`   | `text`        | `NOT NULL`; `CHECK (resultado IN ('enviada','falhou'))`             |
| `adaptador`   | `text`        | `NOT NULL`; `caixa-simulada` ou `provedor`                          |
| `erro_codigo` | `text`        | nulo; código curto do adaptador (nunca a mensagem crua do provedor) |
| `quando`      | `timestamptz` | `NOT NULL DEFAULT now()`                                            |

PK (`pedido_id`, `tentativa`). A situação do e-mail de um pedido é: `enviada` se existe alguma linha `enviada`; senão `falhou` se existe alguma linha; senão `pendente`.

### 3.3 Privilégios do papel `core_app` (acréscimo à tabela 3.4 do SDD-00)

| Tabela                                                                                     | `SELECT` | `INSERT` | `UPDATE`                                                                                                          | `DELETE` |
| ------------------------------------------------------------------------------------------ | -------- | -------- | ----------------------------------------------------------------------------------------------------------------- | -------- |
| `pedido_comercial_marca`, `pedido_comercial_consentimento`, `pedido_comercial_notificacao` | sim      | sim      | **não**                                                                                                           | **não**  |
| `pedido_comercial`                                                                         | sim      | sim      | só `situacao`, `parceiro_id`, `anonimizado_em`                                                                    | **não**  |
| `pedido_comercial_dados`                                                                   | sim      | sim      | só `nome`, `cargo`, `email`, `email_normalizado`, `telefone`, `mensagem`, `link_marca` (só para anonimizar, R-20) | **não**  |

O `UPDATE` em `pedido_comercial_dados` é a **única** exceção a "registro não se edita" neste SDD, e só serve para apagar dado pessoal por exigência da LGPD (RN-51, RN-52). O código do core só o usa dentro de `anonimizar()` e o teste T-47 confere que nenhum outro caminho o chama.

---

## 4. API

### 4.1 Rota pública do BFF (Comercial → BFF)

**`POST /api/comercial/pedidos`**

| Item           | Regra                                                                                                                                          |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Autenticação   | nenhuma (visitante anônimo); sem cookie e sem `X-Sessao`. Se vier `X-Sessao`, é ignorado                                                       |
| Origem         | cabeçalho `Origin` precisa estar em `COMERCIAL_ORIGENS` (lista separada por vírgula); senão `403 origem_recusada` (R-03)                       |
| Tipo e tamanho | `Content-Type: application/json`; corpo até **16 KB** (o visitante nunca manda imagem: a marca vem do CMS pelo id)                             |
| Cabeçalho      | `Idempotency-Key` obrigatório, `chaveIdempotenciaSchema` (SDD-00, 4.3); o front gera um UUID por clique em "Enviar" e repete na nova tentativa |
| Pedido         | proposta `pedidoComercialEnvioSchema` (4.4): `{ lead: Lead, marcaId?: string }`, com `leadSchema` **sem mudança** (D5)                         |
| Resposta 201   | proposta `pedidoComercialCriadoSchema`: `{ pedidoId }`                                                                                         |
| Erros          | tabela 7.2                                                                                                                                     |

Passos do BFF, nesta ordem (módulo `apps/bff/src/comercial/`):

1. Conferir `Origin`, `Content-Type`, tamanho e `Idempotency-Key`.
2. Limite por IP (R-05). A repetição com a mesma chave **não conta** (o BFF guarda em memória as chaves já vistas na janela).
3. Validar o corpo com `pedidoComercialEnvioSchema`. Erro → `400 validacao` com `campos` no formato de `errosDoLead()` (os mesmos textos do formulário).
4. Conferir `linkMarca` (R-11). Se não passar, descarta o campo e anota o aviso `link_marca_descartado`.
5. Se veio `marcaId`: `GET /api/cms/marcas/{marcaId}` no CMS, com tempo limite de 5 s. `200` → usa `marca`. `404` → segue **sem marca**, aviso `marca_nao_encontrada` (H15.7 d: sem marca vale o padrão da Sinergia). Outro erro ou tempo esgotado → `503 tente_novamente` (não manda pedido sem a marca que o visitante montou).
6. `POST /core/v1/comercial/pedidos` com a mesma `Idempotency-Key`, `X-Ator: visitante:anonimo`, `X-Ip-Origem` e o corpo `pedidoComercialCoreSchema`, que inclui o consentimento `contato-comercial` com `versaoTexto = COMERCIAL_VERSAO_TERMO` e `aceitoEm = agora`.
7. `GET /core/v1/comercial/pedidos/{id}/notificacao`. Se `enviada`, pula para o passo 9 (é uma repetição de um envio que já deu certo).
8. Montar a mensagem (R-14) e chamar `EnviadorDeEmail.enviar()`. Registrar o resultado em `POST /core/v1/comercial/pedidos/{id}/notificacoes`. Se falhou → `502 envio_falhou`.
9. Responder `201 { pedidoId }`.

### 4.2 Rotas do core

Convenções do SDD-00 (4.1): prefixo `/core/v1`, `Authorization`, `X-Ator` em escrita, `Idempotency-Key` em toda escrita, `X-Requisicao`, erros em `erroCoreSchema`. Diferença: estas rotas **não usam `X-Parceiro`** (3.1). "Proposta" = schema novo da seção 4.4.

| Método e rota                                                          | Token      | Pedido                                                   | Resposta 2xx                                                                                   | Erros (seção 7)                                                                     |
| ---------------------------------------------------------------------- | ---------- | -------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `POST /core/v1/comercial/pedidos`                                      | BFF        | proposta `pedidoComercialCoreSchema`; corpo até **9 MB** | `201` proposta `pedidoComercialRegistradoSchema`                                               | 400, 401, 409 `chave_em_uso`, 422 `pacote_grande_demais`, 429 `muitos_pedidos`, 503 |
| `POST /core/v1/comercial/pedidos/{id}/notificacoes`                    | BFF        | proposta `notificacaoPedidoSchema`                       | `201` `{ tentativa }`                                                                          | 400, 401, 404 `pedido_inexistente`, 409                                             |
| `GET /core/v1/comercial/pedidos/{id}/notificacao`                      | BFF        | caminho: `pedidoIdSchema`                                | `200` `{ situacao: 'pendente' \| 'enviada' \| 'falhou' }`                                      | 401, 404                                                                            |
| `GET /core/v1/admin/comercial/pedidos?situacao&de&ate&cursor&email`    | retaguarda | consulta: proposta `filtroPedidosComercialSchema`        | `200` proposta `paginaPedidosComercialSchema`                                                  | 400, 401                                                                            |
| `GET /core/v1/admin/comercial/pedidos/{id}`                            | retaguarda | —                                                        | `200` proposta `pedidoComercialDetalheSchema`                                                  | 400 (sem motivo), 401, 404                                                          |
| `GET /core/v1/admin/comercial/pedidos/{id}/pre-cadastro`               | retaguarda | —                                                        | `200` proposta `preCadastroParceiroSchema`                                                     | 400, 401, 404, 410 `pedido_anonimizado`                                             |
| `GET /core/v1/admin/comercial/pedidos/{id}/pacote`                     | retaguarda | —                                                        | `200` o pacote (JSON canônico, `Content-Disposition: attachment; filename="pedido-<id>.json"`) | 400, 401, 404, 410, 500 `erro_interno` (resumo não bate, R-10)                      |
| `POST /core/v1/admin/comercial/pedidos/{id}/situacao`                  | retaguarda | proposta `mudancaSituacaoPedidoSchema`                   | `200` `pedidoComercialDetalheSchema`                                                           | 400, 401, 404, 409 `conflito_versao`, 422 `transicao_invalida`, 410                 |
| `POST /core/v1/admin/comercial/pedidos/{id}/correcoes`                 | retaguarda | proposta `correcaoPedidoComercialSchema`                 | `201` `pedidoComercialDetalheSchema`                                                           | 400, 401, 404, 409 `conflito_versao`, 410                                           |
| `POST /core/v1/admin/comercial/pedidos/{id}/consentimentos/revogacoes` | retaguarda | proposta `revogacaoConsentimentoSchema`                  | `201` `pedidoComercialDetalheSchema`                                                           | 400, 401, 404, 410                                                                  |
| `POST /core/v1/admin/comercial/pedidos/{id}/anonimizar`                | retaguarda | `{ motivo: textoSchema }`                                | `200` `pedidoComercialDetalheSchema`                                                           | 400, 401, 404                                                                       |

Notas:

- **Corpo de 9 MB só em `POST /comercial/pedidos`.** O SDD-00 limita a 16 KB; o registro de rotas (`rotasCoreV1`) ganha o campo `limiteCorpo` por rota, e esta é a única que passa do padrão. O pacote em si tem teto de 8 MB (RN-35); a folga é do envelope.
- **Leituras admin pedem `X-Motivo`**, menos a lista sem `email` (2.3).
- **A rota de notificação do BFF** é uma escrita: leva `Idempotency-Key` = `notif:<pedidoId>:<tentativa>`. A `tentativa` é o número da última + 1, lido no passo 7; se dois BFFs gravarem a mesma tentativa, a PK recusa o segundo e ele relê (6.3).
- **Anonimizar é idempotente pelo estado:** anonimizar de novo devolve `200` com o mesmo detalhe e não grava trilha nova.

### 4.3 O pacote v1 (montado pelo core)

Formato da ADR-002, seção 1, **ajustado a D5** (o formulário não muda):

```json
{
  "formato": "pacote-parceiro",
  "versao": "1.0.0",
  "integridade": { "algoritmo": "sha256", "resumo": "<64 hex>" },
  "conteudo": {
    "pedido": { "id": "ped_01JFZ…", "geradoEm": "2026-12-18T18:04:05.000Z", "origem": "comercial", "idioma": "pt-BR" },
    "solicitante": { "nome": "…", "cargo": "…", "email": "…", "telefone": "…" },
    "empresa": { "nome": "…" },
    "escolhas": { "canais": ["web"], "produtos": [], "mensagem": "…", "linkMarca": "…" },
    "marca": { "idVitrine": "…", "dados": { "…formato do CMS…" } },
    "consentimentos": [{ "finalidade": "contato-comercial", "versaoTexto": "2026-12-01", "aceitoEm": "…" }]
  }
}
```

- `empresa` leva só `nome`: CNPJ, razão social e subdomínio sugerido **não existem no formulário** e são preenchidos no cadastro (D5). Quando o formulário ganhar CNPJ (B2-02), entram como opcionais numa versão `1.1.0`.
- `escolhas.canais` é sempre `["web"]` (RN-39: o Comercial usa web quando o visitante não escolhe) e `produtos` é sempre vazio na v1 (D5).
- Campos opcionais ausentes **não aparecem** no JSON (nada de `null`), para o resumo não depender de como cada lado escreve "vazio".
- `marca` só aparece quando houve marca.
- O resumo é SHA-256 em hex do JSON canônico de `{ formato, versao, conteudo }` (ADR-002; mesma função do SDD-00, 6.2).

### 4.4 Propostas de contrato (não editar o pacote neste cartão)

Arquivo novo proposto: `packages/contratos/src/comercial.ts`. `lead.ts` e `marcas.ts` **não mudam** (D5).

```ts
import { leadSchema } from './lead'
import { marcaIdSchema } from './marcas'
import { identificadorSchema, textoSchema } from './comum'
import { chaveIdempotenciaSchema } from './core-fundacao' // proposta do SDD-00

export const pedidoIdSchema = z.string().regex(/^ped_[0-9A-HJKMNP-TV-Z]{26}$/)

// Comercial → BFF
export const pedidoComercialEnvioSchema = z.strictObject({
  lead: leadSchema.strict(),
  marcaId: marcaIdSchema.optional(),
})
export const pedidoComercialCriadoSchema = z.object({ pedidoId: pedidoIdSchema })

// BFF → core
export const avisoPedidoSchema = z.enum(['marca_nao_encontrada', 'link_marca_descartado'])
export const finalidadeConsentimentoSchema = z.enum([
  'contato-comercial',
  'compartilhar-com-implantacao',
])
export const consentimentoPedidoSchema = z.strictObject({
  finalidade: finalidadeConsentimentoSchema,
  versaoTexto: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  aceitoEm: z.iso.datetime({ offset: true }),
})
export const pedidoComercialCoreSchema = z.strictObject({
  lead: leadSchema.strict(),
  marca: z.strictObject({ idVitrine: marcaIdSchema, dados: z.unknown() }).optional(), // dados: marcaSchema quando o ARQ-0 existir
  consentimentos: consentimentoPedidoSchema.array().min(1),
  avisos: avisoPedidoSchema.array(),
})
export const pedidoComercialRegistradoSchema = z.object({
  id: pedidoIdSchema,
  recebidoEm: z.iso.datetime({ offset: true }),
  venceEm: z.iso.datetime({ offset: true }),
  resumo: z.string().regex(/^[0-9a-f]{64}$/),
  pacote: z.unknown(), // pacoteParceiroV1Schema quando o ARQ-0 existir
})
export const notificacaoPedidoSchema = z.strictObject({
  tentativa: z.int().positive(),
  resultado: z.enum(['enviada', 'falhou']),
  adaptador: z.enum(['caixa-simulada', 'provedor']),
  erroCodigo: z
    .string()
    .max(40)
    .regex(/^[a-z0-9_]+$/)
    .optional(),
})

// Retaguarda (via BFF da retaguarda) → core
export const situacaoPedidoSchema = z.enum(['recebido', 'em_cadastro', 'convertido', 'descartado'])
export const filtroPedidosComercialSchema = z.strictObject({
  situacao: situacaoPedidoSchema.optional(),
  de: z.iso.date().optional(),
  ate: z.iso.date().optional(),
  email: z.string().trim().max(120).optional(), // busca do titular: exige X-Motivo
  cursor: identificadorSchema.optional(),
})
export const pedidoComercialResumoSchema = z.object({
  id: pedidoIdSchema,
  empresa: z.string(),
  recebidoEm: z.iso.datetime({ offset: true }),
  venceEm: z.iso.datetime({ offset: true }),
  situacao: situacaoPedidoSchema,
  email: z.enum(['pendente', 'enviada', 'falhou']),
  temMarca: z.boolean(),
  anonimizado: z.boolean(),
})
export const paginaPedidosComercialSchema = z.object({
  itens: pedidoComercialResumoSchema.array().max(50),
  proximo: identificadorSchema.nullable(),
})
export const pedidoComercialDetalheSchema = pedidoComercialResumoSchema.extend({
  versaoDados: z.int().positive(),
  dados: leadSchema.omit({ consentimento: true }).partial().extend({ empresa: z.string() }), // vazio depois de anonimizar
  consentimentos: z.array(
    z.object({
      finalidade: finalidadeConsentimentoSchema,
      situacao: z.enum(['concedido', 'revogado']),
      versaoTexto: z.string(),
      quando: z.iso.datetime({ offset: true }),
    }),
  ),
  avisos: z.array(z.string()),
  resumo: z.string(),
  parceiroId: identificadorSchema.nullable(),
})
export const preCadastroParceiroSchema = z.object({
  pedidoId: pedidoIdSchema,
  nomeMarca: z.string(),
  razaoSocial: z.null(), // não vem do formulário (D5)
  cnpj: z.null(), // idem; B2-02
  subdominioSugerido: z.string().nullable(),
  canais: z.array(z.enum(['web', 'app'])).min(1),
  produtos: z.array(z.string()),
  contato: z.object({
    nome: z.string(),
    cargo: z.string().optional(),
    email: z.string(),
    telefone: z.string().optional(),
  }),
  marcaVitrineId: marcaIdSchema.nullable(),
  mensagem: z.string().optional(),
  linkMarca: z.string().optional(),
  avisos: z.array(
    z.enum(['email_em_outro_pedido', 'marca_nao_encontrada', 'pedido_com_mais_de_30_dias']),
  ),
})
export const mudancaSituacaoPedidoSchema = z.strictObject({
  de: situacaoPedidoSchema, // trava otimista: a situação que a tela mostrava
  para: situacaoPedidoSchema,
  parceiroId: identificadorSchema.optional(), // obrigatório quando para = 'convertido'
  motivo: textoSchema,
})
export const correcaoPedidoComercialSchema = z.strictObject({
  versaoAtual: z.int().positive(),
  dados: leadSchema.omit({ consentimento: true }).partial(), // só os campos que mudam
  motivo: textoSchema,
})
export const revogacaoConsentimentoSchema = z.strictObject({
  finalidade: finalidadeConsentimentoSchema,
  motivo: textoSchema,
})
```

Mudanças em schemas que **já existem**: nenhuma. Quem usa `lead.ts` e `marcas.ts` não quebra.

Acréscimos ao registro do SDD-00: `rotasCoreV1` ganha `escopo: 'parceiro' | 'plataforma'` e `limiteCorpo?: number` em cada rota; códigos de erro novos na seção 7.

---

## 5. Regras e invariantes

**Entrada**

- **R-01.** O formulário e o contrato `lead.ts` não mudam (D5). O BFF valida com `leadSchema` exatamente como o navegador; as mensagens de erro de campo são as mesmas (`mensagens` de `lead.ts`).
- **R-02.** Nenhum dado além do `leadSchema` é aceito do visitante: objetos estritos, campo desconhecido = `400`. Nunca senha, documento, CPF ou dado de cliente final (RN-49).
- **R-03.** O BFF só aceita a rota com `Origin` na lista `COMERCIAL_ORIGENS`. Sem `Origin` (ferramenta de linha de comando) também é recusado. Não há CORS aberto: a resposta não manda `Access-Control-Allow-Origin` para origem fora da lista.
- **R-04.** Corpo até 16 KB no BFF. A marca não passa pelo navegador nessa chamada: o BFF a busca no CMS pelo id.
- **R-05.** Limite por IP no BFF: **5 pedidos novos por hora** por IP (ADR-002, proposta). Repetição com a mesma chave não conta. Passou: `429 muitos_pedidos` com `Retry-After` em segundos.
- **R-06.** Limite por e-mail no core: **5 pedidos por hora** com o mesmo `email_normalizado` (contado em `pedido_comercial_dados` versão 1). Passou: `429 muitos_pedidos`. Fica no core porque é ele quem tem os dados, e vale mesmo com mais de uma instância do BFF.
- **R-07.** `falha@teste.com` **não** é mais tratado no navegador: quem simula a falha é o adaptador de teste do `EnviadorDeEmail` (ADR-002, seção 3). O pedido é gravado e a resposta é `502 envio_falhou`, como no E13 (H13.3 b).

**Pedido**

- **R-08.** O id do pedido é gerado pelo core: `ped_` + ULID (tempo + 80 bits de `randomBytes`, `node:crypto`, sem dependência nova). Nunca vem do navegador; a chave de idempotência vem, o número não (ADR-002).
- **R-09.** Um envio com a mesma `Idempotency-Key` e o mesmo conteúdo devolve **o mesmo pedido** (SDD-00, 6.2). O ator de todos os visitantes é o mesmo (`visitante:anonimo`), então quem separa os visitantes é a chave; por isso ela precisa ser um UUID gerado no navegador.
- **R-10.** O core monta o pacote (4.3), calcula o resumo e grava os dois na mesma transação. O pacote **não é guardado pronto**: é remontado, quando pedido, a partir da versão 1 dos dados, da marca e dos consentimentos originais, e o core confere que o resumo bate com o gravado. Se não bater, `500 erro_interno` e log `erro` (alguém mexeu no banco por fora).
- **R-11.** `linkMarca` só é aceito se for URL `https:` (ou `http:` com `COMERCIAL_AMBIENTE=demo`) cuja origem está em `COMERCIAL_ORIGENS`, com caminho `/entrar` e só o fragmento `#marca=`. Senão o BFF descarta o campo e anota `link_marca_descartado`. Na retaguarda ele é mostrado como texto, nunca como link clicável sem essa mesma conferência.
- **R-12.** Avisos da recepção (`marca_nao_encontrada`, `link_marca_descartado`) não impedem o pedido; ficam gravados e aparecem no pré-cadastro.
- **R-13.** Pacote canônico acima de **8 MB** (RN-35) é recusado com `422 pacote_grande_demais`; o BFF diz ao visitante para reduzir as imagens da marca. Nada é gravado.

**E-mail**

- **R-14.** O e-mail vai para `COMERCIAL_EMAIL_TIME`. Assunto: `Pedido nº <id> · <empresa>`, com CR e LF removidos da empresa e no máximo 80 caracteres. Corpo: **só** empresa e número (RN-53). No teste, anexo `pedido-<id>.json` (nome fixo, nunca vindo do visitante); em produção, link (fase 3). Texto escapado; nunca HTML vindo do visitante.
- **R-15.** O e-mail é transporte, não registro: se falhar, o pedido continua guardado e aparece na lista da retaguarda com `email: falhou`. Repetir com a mesma chave reenvia o e-mail sem criar outro pedido. Se o e-mail já saiu, a repetição não reenvia.

**Retaguarda**

- **R-16.** Transições de situação permitidas: `recebido → em_cadastro`, `recebido → descartado`, `em_cadastro → recebido`, `em_cadastro → convertido`, `em_cadastro → descartado`, `descartado → recebido`. `convertido` é final. Outra transição: `422 transicao_invalida`.
- **R-17.** `convertido` exige `parceiroId` de um parceiro que existe no core; o SDD-01 decide quando o cadastro do parceiro chama essa rota (o mais simples: o próprio "criar parceiro" a partir de um pedido muda a situação na mesma transação).
- **R-18.** Pré-cadastro (D5, X11) é **só leitura e só sugestão**: nada é criado. Mapeamento:

| Campo do cadastro     | Vem de                                                                                                                                           |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `nomeMarca`           | `marca.dados.nome`, se houver marca; senão `empresa`                                                                                             |
| `razaoSocial`, `cnpj` | `null` (não estão no formulário; o gerente comercial preenche; B2-02)                                                                            |
| `subdominioSugerido`  | `nomeMarca` sem acento, minúsculo, espaço e símbolo viram hífen, cortado em 30; `null` se não passar na RN-32. Unicidade é conferida pelo SDD-01 |
| `canais`              | `['web']` (RN-39)                                                                                                                                |
| `produtos`            | `[]` (D5: escolhidos no cadastro)                                                                                                                |
| `contato`             | versão **vigente** dos dados (com correções), não a versão 1                                                                                     |
| `marcaVitrineId`      | `pedido_comercial_marca.id_vitrine`, ou `null`                                                                                                   |
| `avisos`              | `email_em_outro_pedido` (mesmo e-mail em outro pedido, RN-41), `marca_nao_encontrada`, `pedido_com_mais_de_30_dias` (RN-41)                      |

- **R-19.** Toda leitura de dado pessoal pela retaguarda exige `X-Motivo` e grava trilha (2.3, Q14.6, RN-54).

**Privacidade**

- **R-20.** Anonimizar = numa transação: `UPDATE pedido_comercial_dados` pondo `NULL` em `nome`, `cargo`, `email`, `email_normalizado`, `telefone`, `mensagem`, `link_marca` de **todas** as versões; `pedido_comercial.anonimizado_em = now()`; trilha. Ficam: id, empresa, datas, situação, resumo, marca, consentimentos (sem dado pessoal) e notificações. A linha **nunca é apagada**.
- **R-21.** Pedido anonimizado: detalhe responde com `dados` só com `empresa`; pré-cadastro e pacote respondem `410 pedido_anonimizado`; correção e situação respondem `410`.
- **R-22.** Retenção (RN-51): uma tarefa diária do core anonimiza todo pedido com `vence_em < now()`, `anonimizado_em IS NULL` e `situacao <> 'convertido'`. Pedido convertido: ver B2-14.
- **R-23.** Revogar o consentimento `contato-comercial` grava o evento `revogado` e faz o pedido aparecer na lista com o sinal "não contatar". Não anonimiza sozinho (o titular pode só não querer contato).
- **R-24.** A trilha e o log **nunca** guardam nome, e-mail, telefone, mensagem, link da marca, a marca ou o pacote. Guardam id do pedido, resumo, ator, motivo e nomes de campos alterados.

---

## 6. Concorrência e idempotência

Não há dinheiro nem conta neste SDD, então **não há trava de conta** (SDD-00, 6.1). Os pontos de corrida e como cada um é resolvido:

### 6.1 Criar o pedido

Transação `READ COMMITTED`, `lock_timeout = 2s`:

```
BEGIN
  1. SELECT em core.idempotencia (parceiro_id = 'plataforma', escopo = 'comercial.pedidos.criar', chave)
     achou e o resumo do pedido é igual → ROLLBACK, devolve a resposta guardada (Idempotent-Replayed: true)
     achou e é diferente → 409 chave_em_uso
  2. SELECT pg_advisory_xact_lock(hashtext('pedido-email:' || email_normalizado))
     -- serializa só envios do mesmo e-mail, para a contagem da R-06 não ser furada em corrida
  3. SELECT count(*) dos pedidos com esse e-mail na última hora → passou de 5: 429 (não guarda na idempotência)
  4. gera id, monta pacote, resumo, confere 8 MB
  5. INSERT pedido_comercial, pedido_comercial_dados (versão 1), pedido_comercial_marca, pedido_comercial_consentimento
  6. INSERT idempotencia (201 e a resposta, sem o pacote: guarda { id, recebidoEm, venceEm, resumo })
  7. INSERT trilha (comercial.pedido.receber)
COMMIT
```

- A trava consultiva é de transação: some no `COMMIT` ou `ROLLBACK`. Não é regra de negócio no banco (P1), é só uma trava.
- Na repetição, a resposta guardada não tem o pacote (para a tabela de idempotência não guardar dado pessoal nem 8 MB). O core **remonta** o pacote ao devolver a repetição (R-10), então a resposta é igual.
- `429` e `422 pacote_grande_demais` **não** são guardados na idempotência: com a mesma chave, o visitante pode tentar de novo depois de esperar ou de reduzir as imagens. (Diferente do SDD-00, que guarda 422 de negócio: aqui o 422 depende do tamanho da marca, que o visitante corrige sem mudar a intenção.)
- Duas tentativas iguais ao mesmo tempo: a segunda falha ao inserir a chave (PK), desfaz e devolve a resposta da primeira (SDD-00, 6.2).

### 6.2 Escopos de idempotência

| Escopo                             | Quem gera a chave                          |
| ---------------------------------- | ------------------------------------------ |
| `comercial.pedidos.criar`          | navegador (UUID por clique em "Enviar")    |
| `comercial.notificacoes.registrar` | BFF: `notif:<pedidoId>:<tentativa>`        |
| `admin.comercial.situacao`         | BFF da retaguarda, por envio de formulário |
| `admin.comercial.correcao`         | idem                                       |
| `admin.comercial.revogacao`        | idem                                       |
| `admin.comercial.anonimizar`       | idem                                       |

Todos com `parceiro_id = 'plataforma'` na `core.idempotencia`.

### 6.3 E-mail repetido em corrida

Duas repetições do mesmo envio ao mesmo tempo podem ler `pendente` e mandar **dois e-mails** do mesmo pedido. Aceito: o número é o mesmo, a importação deduplica pelo id (RN-38) e o custo de evitar (fila com dono) não compensa nesta fase. Quem grava a notificação usa a PK (`pedido_id`, `tentativa`): se dois gravarem a mesma tentativa, o segundo recebe `409`, relê e grava a seguinte.

### 6.4 Retaguarda

- **Situação:** `SELECT … FOR UPDATE` na linha do pedido; se a situação atual for diferente de `de`, `409 conflito_versao`.
- **Correção:** trava a linha do pedido; se a maior versão for diferente de `versaoAtual`, `409 conflito_versao`. A PK (`pedido_id`, `versao`) garante em corrida.
- **Anonimizar contra corrigir:** as duas travam a mesma linha do pedido; quem chega depois de anonimizar recebe `410`.

---

## 7. Erros

### 7.1 Formato

- **Core:** `erroCoreSchema` do SDD-00 (7.1).
- **BFF para o Comercial:** o formato de hoje do BFF (`{ erro, mensagem }`, `apps/bff/src/erros.ts`), mais `campos` no `400 validacao`, no formato de `errosDoLead()` (`{ nome?: string, empresa?: string, email?: string, consentimento?: string }`). A mensagem nunca repete o valor recebido.

### 7.2 Códigos

| HTTP | Código no core                          | Mensagem do core                                 | Quando                                                       | O BFF devolve ao Comercial                                                                               |
| ---- | --------------------------------------- | ------------------------------------------------ | ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------- |
| 400  | `entrada_invalida`                      | Confira os dados enviados.                       | schema recusou; `X-Parceiro` presente                        | `400 validacao` com `campos` (o BFF valida antes; se o core recusar, é defeito: `502 indisponivel`)      |
| 400  | `idempotencia_ausente`                  | Falta a chave de idempotência.                   | SDD-00                                                       | `400 idempotencia_ausente` "Tente enviar de novo." (front sem chave é defeito; código único, SDD-00 7.3) |
| 400  | `motivo_obrigatorio`, `motivo_invalido` | SDD-00 7.2                                       | leitura da retaguarda sem motivo ou com motivo fora da regra | o mesmo código (rotas da retaguarda; alinhamento de 19/12)                                               |
| 403  | —                                       | —                                                | `Origin` fora da lista (só no BFF)                           | `403 origem_recusada` "Envio não permitido."                                                             |
| 404  | `pedido_inexistente`                    | Pedido não encontrado.                           | id não existe                                                | — (o visitante não lê pedido)                                                                            |
| 409  | `chave_em_uso`                          | Chave já usada em outra operação.                | mesma chave, conteúdo diferente                              | `409 validacao` "Este envio já foi feito com outros dados. Recarregue a página e envie de novo."         |
| 409  | `conflito_versao`                       | Os dados mudaram. Recarregue e tente de novo.    | 6.4                                                          | —                                                                                                        |
| 410  | `pedido_anonimizado`                    | Os dados pessoais deste pedido foram eliminados. | R-21                                                         | —                                                                                                        |
| 422  | `pacote_grande_demais`                  | A marca ficou grande demais.                     | R-13                                                         | `422 marca_grande` "Sua marca ficou grande demais. Use imagens menores e envie de novo."                 |
| 422  | `transicao_invalida`                    | Esta mudança de situação não é permitida.        | R-16, R-17                                                   | —                                                                                                        |
| 429  | `muitos_pedidos`                        | Muitos pedidos em pouco tempo.                   | R-06                                                         | `429 muitos_pedidos` "Recebemos muitos pedidos seus. Tente de novo mais tarde." + `Retry-After`          |
| —    | —                                       | —                                                | limite por IP (R-05, só no BFF)                              | idem                                                                                                     |
| —    | —                                       | —                                                | e-mail falhou (R-15)                                         | `502 envio_falhou` "Não conseguimos enviar o seu pedido. Tente de novo."                                 |
| —    | —                                       | —                                                | CMS fora ao ler a marca (4.1, passo 5)                       | `503 tente_novamente` "Serviço indisponível. Tente de novo em instantes."                                |
| 503  | `tente_novamente`                       | SDD-00                                           | trava, banco fora                                            | `503 tente_novamente`; o front repete com a mesma chave                                                  |
| 500  | `erro_interno`                          | SDD-00                                           | inesperado; resumo não bate (R-10)                           | `502 indisponivel`                                                                                       |

Os códigos `401` e `404 nao_encontrado` do SDD-00 viram `502 indisponivel` no BFF (são defeito de configuração, não do visitante).

**Proposta para o SDD-00:** `codigoErroCoreSchema` ganha `pedido_inexistente`, `pedido_anonimizado`, `pacote_grande_demais`, `transicao_invalida`, `muitos_pedidos`; `ErroCore.status` passa a aceitar `410` e `429`.

---

## 8. Auditoria e log

### 8.1 Trilha (`core.trilha`, SDD-00 9.2), com `parceiro_id` nulo

| `acao`                              | Quando                                                  | `alvo`                 | `antes`/`depois`, `motivo`                                                   |
| ----------------------------------- | ------------------------------------------------------- | ---------------------- | ---------------------------------------------------------------------------- |
| `comercial.pedido.receber`          | pedido gravado                                          | `pedido_comercial`, id | `depois`: `{ resumo, temMarca, avisos }`; `ip` do visitante                  |
| `comercial.notificacao.registrar`   | resultado do e-mail                                     | pedido                 | `depois`: `{ tentativa, resultado, erroCodigo }`                             |
| `comercial.pedido.acessar`          | detalhe, pré-cadastro ou busca por e-mail na retaguarda | pedido (ou `busca`)    | `motivo` obrigatório; a busca grava só que houve busca, não o e-mail buscado |
| `comercial.pacote.baixar`           | pacote baixado (RN-54)                                  | pedido                 | `motivo`; `depois`: `{ resumo }`                                             |
| `comercial.pedido.situacao.alterar` | mudança de situação                                     | pedido                 | `antes`/`depois`: `{ situacao, parceiroId }`; `motivo`                       |
| `comercial.pedido.corrigir`         | nova versão dos dados                                   | pedido                 | `depois`: `{ versao, campos: ['telefone'] }` (só os nomes); `motivo`         |
| `comercial.consentimento.revogar`   | revogação                                               | pedido                 | `depois`: `{ finalidade }`; `motivo`                                         |
| `comercial.pedido.anonimizar`       | anonimização pedida pelo titular ou pela retenção       | pedido                 | `motivo` (na retenção, `ator_tipo = sistema`, motivo `retencao_12_meses`)    |
| `seguranca.recusa`                  | `401` em rota de escrita (SDD-00)                       | rota                   | —                                                                            |

Recusas do visitante (`400`, `403 origem`, `429`) **não** vão para a trilha (não há fato de negócio nem ator identificado); vão para o log técnico do BFF, com contagem, para ver abuso.

Prazo de guarda: o da trilha do SDD-00 (D-04 lá, recomendação de 10 anos); o E15 pede no mínimo 5 anos (RN-47). Não há conflito: o maior vale.

### 8.2 Log técnico do BFF e do core

- Uma linha JSON por pedido (SDD-00, 9.4), com `rota` sem ids (`/api/comercial/pedidos`, `/core/v1/admin/comercial/pedidos/:id`).
- **Nunca** grava: corpo, nome, e-mail, telefone, mensagem, link da marca, marca, pacote, `Idempotency-Key`, IP completo (o BFF grava o IP truncado: `/24` no IPv4, `/48` no IPv6).
- `aviso` para `429` e para `502 envio_falhou`; `erro` para resumo que não bate (R-10) e para falha da tarefa de retenção.
- Métricas mínimas (contadores no log): pedidos criados, repetições, recusas por motivo, e-mails falhos.

---

## 9. Casos de teste

**Dado / Quando / Então**. "[PG]" = exige Postgres. "[BFF]" = teste do BFF com core e CMS falsos; o resto roda no core com o repositório em arquivo e em Postgres (mesma suíte, SDD-00).

### Envio pelo BFF

- **T-01.** [BFF] **Dado** um lead válido sem marca e chave K, **quando** envio, **então** `201 { pedidoId }` com `pedidoId` casando `pedidoIdSchema`; o core recebeu `consentimentos[0].finalidade = 'contato-comercial'` e o e-mail foi chamado uma vez.
- **T-02.** [BFF] **Dado** `nome` vazio e e-mail inválido, **quando** envio, **então** `400 validacao` com `campos.nome = 'Informe seu nome'` e `campos.email = 'Informe um e-mail válido'`, e o core não foi chamado.
- **T-03.** [BFF] **Dado** `consentimento: false` ou ausente, **quando** envio, **então** `400` com `campos.consentimento = 'Marque para podermos falar com você'`.
- **T-04.** [BFF] **Dado** um corpo com campo extra (`cpf`, `cnpj` ou `senha`), **quando** envio, **então** `400 validacao` e nada chega ao core (R-02).
- **T-05.** [BFF] **Dado** `Origin` fora de `COMERCIAL_ORIGENS`, ou sem `Origin`, **quando** envio, **então** `403 origem_recusada` e nenhum cabeçalho `Access-Control-Allow-Origin`.
- **T-06.** [BFF] **Dado** corpo de 16 KB + 1 byte, **quando** envio, **então** `400 validacao`.
- **T-07.** [BFF] **Dado** envio sem `Idempotency-Key`, **quando** chega, **então** `400 validacao` e o core não foi chamado.
- **T-08.** [BFF] **Dado** `marcaId` que o CMS conhece, **quando** envio, **então** o core recebe `marca.dados` igual ao que o CMS devolveu e `avisos = []`.
- **T-09.** [BFF] **Dado** `marcaId` que o CMS responde `404`, **quando** envio, **então** `201` e o core recebe sem `marca` e com `avisos = ['marca_nao_encontrada']`.
- **T-10.** [BFF] **Dado** o CMS demorando 6 s, **quando** envio com `marcaId`, **então** `503 tente_novamente` e o core não foi chamado.
- **T-11.** [BFF] **Dado** `linkMarca = 'javascript:alert(1)'` ou de outra origem, **quando** envio, **então** `201`, o core recebe sem `linkMarca` e com aviso `link_marca_descartado`. **Dado** `https://<origem permitida>/entrar#marca=abc`, **então** o link segue.
- **T-12.** [BFF] **Dado** 5 pedidos novos do mesmo IP na última hora, **quando** chega o sexto com chave nova, **então** `429 muitos_pedidos` com `Retry-After`; **quando** chega uma repetição de um dos 5 com a mesma chave, **então** não é barrada.
- **T-13.** [BFF] **Dado** o adaptador de teste e o e-mail `falha@teste.com`, **quando** envio, **então** `502 envio_falhou`, o pedido existe no core e a notificação `falhou` foi registrada (R-07).
- **T-14.** [BFF] **Dado** T-13, **quando** repito com a mesma chave e o adaptador agora aceita, **então** `201` com o **mesmo** `pedidoId`, um só pedido no core e notificações `falhou` (1) e `enviada` (2).
- **T-15.** [BFF] **Dado** um envio que deu `201`, **quando** repito com a mesma chave, **então** `201` com o mesmo `pedidoId` e o e-mail **não** é chamado de novo.
- **T-16.** [BFF] **Dado** a mesma chave K com outro `nome`, **quando** envio, **então** `409 validacao` com a mensagem de recarregar.
- **T-17.** [BFF] **Dado** um envio com `X-Sessao` de um cliente do IB, **quando** chega, **então** o cabeçalho é ignorado e o core recebe `X-Ator: visitante:anonimo`.

### Core: registro e pacote

- **T-18.** **Dado** um pedido válido, **quando** o core grava, **então** existem uma linha em `pedido_comercial` (`situacao = 'recebido'`, `vence_em = recebido_em + 12 meses`), a versão 1 em `pedido_comercial_dados`, um consentimento `concedido`, a idempotência e a trilha `comercial.pedido.receber`, sem `parceiro_id`.
- **T-19.** **Dado** o pacote devolvido, **quando** recalculo SHA-256 do JSON canônico de `{ formato, versao, conteudo }`, **então** é igual a `resumo` e a `pedido_comercial.resumo`.
- **T-20.** **Dado** dois pedidos com os mesmos dados em ordens de chave diferentes no JSON, **quando** monto o pacote canônico, **então** o texto canônico só difere em `pedido.id` e `geradoEm`.
- **T-21.** **Dado** um lead sem `cargo`, **quando** o pacote é montado, **então** `solicitante` não tem a chave `cargo` (nem `null`).
- **T-22.** **Dado** uma marca que deixa o pacote com 8 MB + 1 byte, **quando** chega, **então** `422 pacote_grande_demais` e nada gravado; **dado** exatamente 8 MB, **então** `201`.
- **T-23.** **Dado** um pedido com `X-Parceiro`, **quando** chega a `/core/v1/comercial/pedidos`, **então** `400 entrada_invalida`.
- **T-24.** **Dado** o token da retaguarda, **quando** chama `POST /core/v1/comercial/pedidos`, **então** `401`; **dado** o token do BFF chamando `/core/v1/admin/comercial/pedidos`, **então** `401` e trilha `seguranca.recusa`.
- **T-25.** **Dado** 5 pedidos com `Ana@Exemplo.com` e `ana@exemplo.com` na última hora, **quando** chega o sexto com `ANA@exemplo.com` e chave nova, **então** `429 muitos_pedidos` e nada é gravado na idempotência; **quando** a mesma chave chega uma hora depois, **então** `201`.
- **T-26.** [PG] **Dado** 10 pedidos novos do mesmo e-mail **ao mesmo tempo**, **quando** rodam, **então** exatamente 5 dão `201` e 5 dão `429`.
- **T-27.** [PG] **Dado** dois pedidos iguais com a mesma chave ao mesmo tempo, **quando** rodam, **então** um só pedido existe e as duas respostas têm o mesmo `id` e o mesmo `resumo`.
- **T-28.** **Dado** a repetição de um pedido, **quando** o core devolve a resposta guardada, **então** o `pacote` remontado é igual, byte a byte, ao da primeira resposta.
- **T-29.** [PG] **Dado** um pedido gravado e alterado à mão no banco (`empresa`), **quando** a retaguarda baixa o pacote, **então** `500 erro_interno` e log `erro` (R-10).

### Retaguarda

- **T-30.** **Dado** 3 pedidos, **quando** a retaguarda lista sem `email`, **então** `200` sem `X-Motivo`, e nenhum item tem nome, e-mail, telefone ou mensagem.
- **T-31.** **Dado** a busca `?email=ana@exemplo.com` sem `X-Motivo`, **quando** chega, **então** `400`; com motivo, `200` com os pedidos desse e-mail (em qualquer caixa) e trilha `comercial.pedido.acessar` sem o e-mail buscado.
- **T-32.** **Dado** um pedido com marca de nome "Banco Aurora", **quando** a retaguarda pede o pré-cadastro com motivo, **então** `nomeMarca = 'Banco Aurora'`, `subdominioSugerido = 'banco-aurora'`, `canais = ['web']`, `produtos = []`, `cnpj = null`, `marcaVitrineId` preenchido.
- **T-33.** **Dado** empresa "Ação & Cia. Crédito Popular do Vale do Jequitinhonha Ltda", sem marca, **quando** pede o pré-cadastro, **então** `subdominioSugerido` tem no máximo 30 caracteres, só `[a-z0-9-]`, sem hífen nas pontas; **dado** empresa `"www"`, **então** `null` (reservado, RN-32).
- **T-34.** **Dado** dois pedidos com o mesmo e-mail, **quando** pede o pré-cadastro de um, **então** `avisos` contém `email_em_outro_pedido`.
- **T-35.** **Dado** um pedido de 31 dias, **quando** pede o pré-cadastro, **então** `avisos` contém `pedido_com_mais_de_30_dias`.
- **T-36.** **Dado** uma correção de telefone com `versaoAtual: 1`, **quando** grava, **então** existe a versão 2, a versão 1 continua igual, o pré-cadastro mostra o telefone novo e o pacote continua com o original e o mesmo resumo.
- **T-37.** **Dado** a versão vigente 2, **quando** chega correção com `versaoAtual: 1`, **então** `409 conflito_versao`.
- **T-38.** **Dado** um pedido `recebido`, **quando** muda para `convertido` direto, **então** `422 transicao_invalida`; **quando** vai `em_cadastro` e depois `convertido` sem `parceiroId`, **então** `422`; com `parceiroId` existente, `200`.
- **T-39.** **Dado** um pedido `convertido`, **quando** tenta voltar para `recebido`, **então** `422 transicao_invalida`.
- **T-40.** **Dado** a tela com situação `recebido` e outro operador que já mudou para `descartado`, **quando** envia `de: 'recebido'`, **então** `409 conflito_versao`.
- **T-41.** **Dado** o download do pacote com motivo, **quando** termina, **então** trilha `comercial.pacote.baixar` com o resumo e o arquivo se chama `pedido-<id>.json`.

### Privacidade e retenção

- **T-42.** **Dado** um pedido com duas versões, **quando** um administrador anonimiza com motivo, **então** todas as versões ficam com `nome`, `email`, `email_normalizado`, `telefone`, `cargo`, `mensagem`, `link_marca` nulos; `empresa`, marca e resumo continuam; nenhuma linha some; trilha `comercial.pedido.anonimizar`.
- **T-43.** **Dado** um pedido anonimizado, **quando** pede pré-cadastro, pacote, correção ou mudança de situação, **então** `410 pedido_anonimizado`; **quando** anonimiza de novo, **então** `200` sem trilha nova.
- **T-44.** **Dado** pedidos com `vence_em` ontem nas situações `recebido`, `descartado` e `convertido`, **quando** a tarefa diária roda, **então** os dois primeiros são anonimizados com ator `sistema` e o convertido não (B2-14).
- **T-45.** **Dado** a revogação de `contato-comercial`, **quando** grava, **então** existe o evento `revogado` com motivo, o detalhe mostra `situacao: 'revogado'` e os dados pessoais continuam.
- **T-46.** [PG] **Dado** o papel `core_app`, **quando** tenta `UPDATE pedido_comercial_dados SET empresa = …` ou `DELETE` em qualquer tabela deste SDD, **então** `permission denied`.
- **T-47.** **Dado** o código do core, **quando** um teste procura chamadas de `UPDATE` em `pedido_comercial_dados`, **então** só existe a de `anonimizar()`.
- **T-48.** **Dado** a suíte inteira, **quando** se procura na trilha, na tabela de idempotência e no log técnico por nome, e-mail, telefone, mensagem ou link de marca usados nos testes, **então** não aparecem (R-24).
- **T-49.** **Dado** o e-mail montado pelo BFF, **quando** confiro, **então** assunto `Pedido nº <id> · <empresa>`, corpo só com empresa e número, anexo `pedido-<id>.json` com o mesmo resumo do core; **dado** empresa com `\r\nBcc: x@y`, **então** o assunto não tem quebra de linha.

---

## 10. Migração do que existe hoje

### 10.1 O que existe e para onde vai

| Hoje                                                                                                                   | Vai para                                                                                                               |
| ---------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `packages/ui/src/contato/leadSender.ts`: `demoSender` espera 600–900 ms, guarda na sessão, falha com `falha@teste.com` | continua como padrão quando não há `VITE_LEAD_ENDPOINT` (demonstração sem servidor); ganha um irmão `bffSender`        |
| `ContactForm` chama `sender.send(lead)`                                                                                | igual; o `LeadSender` real (`bffSender`) manda `{ lead, marcaId: idDoEditor() }` e gera a `Idempotency-Key` por clique |
| `jaEnviouPedido()` lê a sessão (H13.3 c)                                                                               | igual; o `bffSender` também grava a marca na sessão depois do `201`                                                    |
| Marca da vitrine: `POST/PUT /api/cms/marcas` (`apps/comercial/.../marcaCms.ts`), id em `comercial:marca-cms`           | igual; o BFF lê pelo mesmo id                                                                                          |
| BFF sem rota do Comercial e sem cliente do CMS                                                                         | módulo `apps/bff/src/comercial/` (rota, limite por IP, cliente do CMS, `EnviadorDeEmail`)                              |
| Core sem pedido                                                                                                        | rotas e tabelas deste SDD                                                                                              |
| Core simulado em arquivo (`.dados/core.json`)                                                                          | o repositório em arquivo ganha `daPlataforma()` com as mesmas operações, para dev e testes rápidos (SDD-00, 10.1)      |

Não há dado a migrar: hoje nenhum pedido sai do navegador.

### 10.2 Etapas

Cada etapa entra sozinha na `develop` com `npm run check` verde e **não muda nada que o visitante veja**, salvo C4.

| Etapa  | O quê                                                                                                                                                                           | Quem                | Depende de                | Pronto quando                                                                                   |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- | ------------------------- | ----------------------------------------------------------------------------------------------- |
| **C0** | Contratos da 4.4 (`comercial.ts`), códigos de erro novos, `escopo` e `limiteCorpo` no `rotasCoreV1`; teste de cada schema                                                       | arquiteto           | SDD-00 F0                 | testes do pacote verdes; `lead.ts` e `marcas.ts` sem mudança                                    |
| **C1** | Core em arquivo: `daPlataforma()`, rotas `/core/v1/comercial/*` e `/core/v1/admin/comercial/*`, pacote, resumo, limite por e-mail, anonimização, retenção                       | backend             | SDD-00 F1, C0             | T-18 a T-25, T-28, T-30 a T-45, T-47, T-48 verdes                                               |
| **C2** | BFF: módulo `comercial`, cliente do CMS, limite por IP, `EnviadorDeEmail` com adaptador "memória" (guarda numa lista, usado nos testes) até a caixa simulada existir            | backend             | C1                        | T-01 a T-17 e T-49 verdes                                                                       |
| **C3** | Postgres: `apps/core/migracoes/0012_comercial.sql` (número fixado no SDD-00 4.3.1 em 19/12; tabelas, índices, `core_app_tudo`, privilégios da 3.3)                              | backend             | SDD-00 F2, C1             | a mesma suíte passa em arquivo e em Postgres; T-26, T-27, T-29, T-46 verdes                     |
| **C4** | Comercial: `bffSender` ligado por `VITE_LEAD_ENDPOINT`; tirar o teste de `falha@teste.com` do navegador quando o endereço existe; mensagens de `429`, `502`, `422 marca_grande` | front-web           | C2                        | teste de navegador: enviar, falhar com `falha@teste.com`, tentar de novo sem duplicar (H15.8 b) |
| **C5** | Trocar o adaptador "memória" pelo da caixa simulada                                                                                                                             | backend             | ADR-002 BACK-3            | H15.9 a e c no navegador                                                                        |
| **C6** | Retaguarda: lista de pedidos e "Novo parceiro a partir do pedido" usando o pré-cadastro                                                                                         | backend + front-web | BFF da retaguarda, SDD-01 | o gerente comercial abre o cadastro com os campos já preenchidos (D5)                           |

**Como voltar atrás:** até C4, tudo é código novo ao lado; sem `VITE_LEAD_ENDPOINT`, o Comercial volta ao `demoSender` de hoje. Os pedidos gravados ficam no core.

### 10.3 O que cada lado faz

- **Backend:** C1, C2, C3, C5; o módulo do BFF não importa nada de sessão do IB (`sessoes.ts`), para as duas portas não se misturarem.
- **Front-web (Comercial):** C4. Gera a chave com `crypto.randomUUID()` no clique em "Enviar" e **guarda na memória do formulário** até o `201` (reenviar depois de erro usa a mesma; envio novo depois do `201` usa outra, H15.8 c).
- **Front-mobile:** nada.
- **Retaguarda:** C6, pelo BFF da retaguarda, nunca direto no core.

---

## 11. Dúvidas em aberto

Nenhuma bloqueia C0 a C3. Até o Tide responder, os devs seguem a recomendação.

- **B2-01 [aberto] Mesmo processo do BFF dos clientes?** O Tide decidiu "um BFF só para IB web e app"; o Comercial não é nem um nem outro, mas o `arquitetura.md` já diz que o Comercial usa o BFF. **Recomendação:** módulo `comercial` **dentro** de `apps/bff`, sem tocar em sessão, com limite e origem próprios. Separar em processo próprio só se a hospedagem pedir exposição diferente (o Comercial é público e anônimo; o IB tem login).
- **B2-02 [aberto] CNPJ e CPF no formulário.** O Tide disse (handoff, D5) que o formulário "já envia CNPJ, telefone, CPF", mas o `leadSchema` de hoje não tem CNPJ nem CPF. **Recomendação:** manter o formulário como está (D5) e o gerente comercial preenche o CNPJ no cadastro; se o Tide quiser o CNPJ no pedido, entra como campo **opcional** (não quebra) e o pacote sobe para `1.1.0`. **CPF nunca**: o pedido é de empresa, e a RN-49 proíbe documento.
- **B2-03 [aberto] Segundo consentimento (RN-50).** O E15 pede dois consentimentos; D5 diz que o formulário não muda e ele tem um só. **Recomendação:** na v1, gravar só `contato-comercial`, com a versão do texto; usar o pedido para pré-preencher o cadastro é parte do mesmo contato comercial (preparar a proposta). O jurídico confirma a base legal; se pedir o segundo, ele entra como caixa opcional e a tabela já aceita.
- **B2-04 [aberto] Pedido guardado no core** (pergunta 2 da ADR-002). Este SDD depende disso. **Recomendação:** sim: um lugar só, com prazo, busca do titular e prova de origem do pacote.
- **B2-05 [aberto] Assinatura Ed25519 do pacote.** **Recomendação:** não fazer na v1; o resumo conferido contra o registro do core prova a origem. Reavaliar se o pacote precisar ser conferido fora do alcance do core.
- **B2-06 [aberto] Escopo "plataforma" e id reservado.** **Recomendação:** tabelas do pedido sem `parceiro_id` e o valor reservado `plataforma` na `core.idempotencia`; o SDD-01 reserva esse id (como os subdomínios reservados da RN-32).
- **B2-07 [aberto] Eliminar ou anonimizar** (RN-51, RN-52, "nada é apagado"). **Recomendação:** anonimizar (apagar o conteúdo das colunas pessoais, manter a linha), que cumpre a eliminação de dado pessoal sem apagar registro. O jurídico confirma.
- **B2-08 [aberto] Papéis da retaguarda.** Quem lê pedidos e quem exerce direitos do titular. **Recomendação:** ler e mudar a situação: qualquer operador Sinergia com o papel comercial (gerente e diretores, D2); corrigir, revogar e anonimizar: Administrador Sinergia. O BFF da retaguarda confere até o SDD-02 dar ao core os papéis da retaguarda.
- **B2-09 [aberto] Limite de envios e captcha.** **Recomendação:** 5 por hora por IP (no BFF) e por e-mail (no core), sem captcha; captcha só se aparecer abuso, e exige ok do Tide (serviço externo).
- **B2-10 [aberto] Caixa do time e texto do consentimento.** **Recomendação:** `COMERCIAL_EMAIL_TIME` por ambiente (no teste, um endereço fictício da caixa simulada) e `COMERCIAL_VERSAO_TERMO` com a data do texto atual; o Tide diz o endereço real de produção.
- **B2-11 [aberto] Esquema da marca** (cartão ARQ-0 da ADR-002). **Recomendação:** até o `marca.ts` existir, o core aceita `marca.dados` como objeto JSON vindo só do BFF, que o leu do CMS (que já valida); quando existir, o core valida com ele e o pacote usa `pacoteParceiroV1Schema`.
- **B2-12 [aberto] E-mail duplicado em corrida** (6.3). **Recomendação:** aceitar; o número do pedido é o mesmo e a importação deduplica.
- **B2-13 [aberto] Motivo para ler pedido** (Q14.6 fala de dado de cliente). **Recomendação:** a seção 2.3: lista sem dado pessoal e sem motivo; detalhe, pré-cadastro, pacote e busca por e-mail com motivo.
- **B2-14 [aberto] O que fica do pedido convertido** (RN-51 "verificar"). **Recomendação:** o contato passa para o cadastro do parceiro (SDD-01) e o pedido convertido é anonimizado **12 meses depois da conversão**, pela mesma tarefa; até o Tide e o jurídico confirmarem, a tarefa não anonimiza convertidos (T-44).
- **B2-15 [aberto] E-mail e pré-cadastro, os dois?** O Tide decidiu que o pedido chega por e-mail como pacote (E15); D5 diz que o pedido pré-preenche o cadastro. **Recomendação:** os dois, sem duplicar fonte: o e-mail **avisa** (e leva o pacote no teste), e a retaguarda **pré-preenche direto do core** pelo id do pedido, sem precisar baixar e importar o arquivo. A importação do arquivo continua valendo para o caso em que o operador só tem o arquivo.
