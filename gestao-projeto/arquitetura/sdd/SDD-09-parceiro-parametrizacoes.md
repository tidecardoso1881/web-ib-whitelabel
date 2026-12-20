# SDD-09 · Parceiro e Parametrizações

**Situação:** proposta do arquiteto, para os devs de backend · **Data:** 19/12/2026 · **Cartão:** P56-SDD-09 · **Depende de:** [SDD-00](SDD-00-fundacao.md) (fundação), [SDD-01](SDD-01-multitenant-identidade.md) (parceiro, domínio, sessão), SDD-08 (workflow de aprovação, branch `docs/sdd-08-workflow-aprovacao`) · **Conversa com:** SDD-02 (permissões), SDD-B2 (BFF do Comercial, pedido do Monte seu banco), SDD do CMS e SDD do BFF da retaguarda.

Este documento diz como o core guarda e mantém o **cadastro único do parceiro** que a retaguarda opera em **Parametrizações**: os dados cadastrais (CNPJ, razão social, contatos), o domínio, os canais e produtos, a **situação** (da implantação ao encerramento), a separação entre os campos que **só a retaguarda** edita e os de **marca e conteúdo** que **só o CMS** edita, o **pré-preenchimento** pelo pedido do Monte seu banco, o **pacote de onboarding** da ADR-002 e o **status dos apps nas lojas** por parceiro. Usa a fundação do SDD-00 (repositório, trilha, idempotência, erros), o parceiro e o domínio do SDD-01 e o motor de solicitações do SDD-08, e não os repete.

## Fontes e precedência

| Fonte                                                                    | O que vale dela aqui                                                                                                                                                                                                                                   |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Tide, 18/12 (`LEIA-ME.md` dos anexos)                                    | Core em Node com TypeScript; um BFF só para IB web e app                                                                                                                                                                                               |
| Handoff, seção 1.3 e **X11** (Tide, 19h20)                               | **Cadastro único** do parceiro, no core, criado e mantido na retaguarda > **Parametrizações**: CNPJ, razão social, contatos, domínio, canais, produtos, status. O CMS **não cria registro próprio**: lê e edita **só marca e conteúdo** desse cadastro |
| Handoff **X1**, Q14.7, RN-03 do E14                                      | Cadastro em Parametrizações; só a Sinergia cadastra, edita e suspende parceiros                                                                                                                                                                        |
| Handoff **D2**, **X9** e E14/E15 **resposta f** (19h40)                  | Parceiro novo: gerente comercial cadastra, aprovam diretor comercial + diretor operacional + CEO/COO, **em paralelo**; dia a dia: diretor comercial; reprovação reabre a mesma solicitação                                                             |
| Handoff **D5** e E15 D5                                                  | **Monte seu banco sem mudança**; subdomínio, canais e produtos são preenchidos no cadastro do parceiro novo; o pedido **pré-preenche** esse cadastro                                                                                                   |
| Handoff **Q14.9**/D3, **Q14.11**, resposta **e**                         | Campo domínio no cadastro; parceiro suspenso: ninguém entra, página **sem marca**, sessões caem, dado só na retaguarda                                                                                                                                 |
| Handoff **Q14.12**, **X13**, respostas **g** e **h**                     | Um app por parceiro nas lojas, código único, ID do parceiro no build, pipeline que publica todos, Expo com EAS Update; **painel de publicação** (versão, loja, status, motivo) com **alerta de rejeição**; cartão no Dashboard e aba "App nas lojas"   |
| E14 **resposta a**                                                       | Perfil de acesso **por usuário**: os "perfis padrão do parceiro" do handoff (4.8) **não existem** (SDD-02, R-02)                                                                                                                                       |
| E15, RN-02, RN-28 a RN-45, RN-49 a RN-54, H15.4 a H15.6, H15.10 a H15.12 | Estados do parceiro, exclusão × encerramento, subdomínio, pacote, LGPD (as RN sem fala do Tide são proposta do PM, E15 linha "Regras... proposta do PM")                                                                                               |
| ADR-002 (anterior a 18/12)                                               | Caminho do pacote, conferência do resumo contra o registro no core, quem é dono de quê, duplicidades                                                                                                                                                   |
| SDD-00, SDD-01, SDD-08, SDD-B2                                           | Tabelas, rotas e regras que este SDD amplia (citadas por seção)                                                                                                                                                                                        |

**Onde a ADR-002 diverge das decisões de 18/12 ou dos SDDs aprovados**, vale a coluna da direita (regra do `LEIA-ME.md`):

| Assunto                            | ADR-002                                                       | Este SDD                                                                                                                    |
| ---------------------------------- | ------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Confirmar a importação             | cria o parceiro direto no core (`POST /core/admin/parceiros`) | **abre a solicitação `parceiro.cadastrar`**; o parceiro só nasce quando os três aprovam (D2, X9; SDD-08 R-15)               |
| Id do parceiro                     | `par_` + ULID                                                 | **legível**, `^[a-z0-9-]{2,40}$` (SDD-01 3.1), porque vai no build do app (`X-App-Parceiro`) e nos logs                     |
| Estado "Implantação incompleta"    | estado próprio do parceiro                                    | **não é estado**: é uma pendência derivada de "em implantação" (R-12)                                                       |
| Subdomínio do encerrado            | reservado por 90 dias (RN-33)                                 | **nunca reaproveitado** (SDD-01 R-03); ver D-07                                                                             |
| Pacote com CNPJ e 2 consentimentos | `lead.ts` muda (CNPJ obrigatório)                             | o formulário não muda (D5); o pacote v1 não traz CNPJ nem razão social (SDD-B2 4.3); o gerente comercial digita no cadastro |
| Encerrar                           | aprovação de outro Administrador Sinergia (RN-45)             | solicitação `parceiro.encerrar` com o fluxo do workflow (D2: dia a dia, diretor comercial); ver D-05                        |

---

## 1. Objetivo e escopo

### Objetivo

Ter **um só registro de parceiro**, no core, que nasce e muda **só pelo workflow** da retaguarda, que o CMS lê sem ver dado cadastral nem sensível, que o pedido do Monte seu banco pré-preenche sem criar nada sozinho, e que guarda o andamento dos apps do parceiro nas lojas, para a Sinergia ver de relance qual app travou.

### Entra

1. **Cadastro do parceiro** (amplia `core.parceiro` do SDD-01): id, CNPJ, razão social, nome fantasia, **contatos**, situação com o ciclo **em implantação → ativo ⇄ suspenso → encerrado**, e **exclusão lógica** de quem foi cadastrado por engano.
2. **Divisão de donos** dos campos: retaguarda (cadastrais, domínio, canais, produtos, situação, app) × CMS (marca e conteúdo), com a regra de quem chama o quê.
3. **Ponteiro da marca e do conteúdo publicados** no core (o CMS guarda o conteúdo; o core guarda qual versão foi aprovada).
4. **Pré-preenchimento** a partir do pedido do Monte seu banco (SDD-B2) e **importação do pacote** (ADR-002): conferência do resumo, duplicidades, ligação pedido → solicitação → parceiro.
5. **Pendências da implantação** e a ativação (go-live).
6. **App nas lojas**: configuração do app por parceiro, checklist das contas de desenvolvedor, publicações por loja e versão com status, motivo de rejeição, alerta e contagem para o Dashboard.
7. Rotas de leitura para a retaguarda, para o CMS e para o pipeline de publicação; os tipos de solicitação novos para o SDD-08.

### Não entra (e onde fica)

| Assunto                                                                                              | Onde                                                                                      |
| ---------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Motor de solicitações (papéis, caixinhas, rodadas, aplicação)                                        | SDD-08 (aqui só os tipos novos e os aplicadores do parceiro)                              |
| Resolução do parceiro pelo host, sessões, efeito da suspensão nas sessões, empresa, conta, pessoa    | SDD-01                                                                                    |
| Pedido do Monte seu banco: tabelas, envio, e-mail, pacote, retenção de 12 meses, direitos do titular | SDD-B2 (aqui só a conferência e a conversão)                                              |
| Conteúdo da marca e do conteúdo (campos, rascunho, prévia, versões, validador de imagens)            | SDD do CMS                                                                                |
| Validação do arquivo em 8 passos (tamanho, JSON, esquema, imagens) e orquestração core → CMS         | SDD do BFF da retaguarda                                                                  |
| Perfis padrão do parceiro, "Reaplicar modelo"                                                        | não existem (resposta a; SDD-02 R-02)                                                     |
| Padrões que a conta herda do parceiro (tarifa, limite de aprovação)                                  | tarifa: decidida no Ajuste 07 (SDD-03, C-43 a C-46); limite e modelos: [aberto], ver D-10 |
| Domínio próprio com prova de DNS e certificado (RN-34)                                               | fase 3; o SDD-01 já tem `tipo = 'proprio'` e `verificado_em`                              |
| Chamadas às APIs da App Store Connect e do Google Play; chaves de assinatura                         | pipeline de CI/CD (devops); o core só recebe o status                                     |
| E-mail de alerta para o time de operação                                                             | fora; o core expõe a contagem (D-12)                                                      |
| Telas, código, migrações aplicadas, mudança em `packages/contratos`                                  | fora deste cartão                                                                         |

---

## 2. Atores e permissões

### 2.1 Atores

| Ator                                   | Por onde                         | Token no core                      | `X-Ator`           |
| -------------------------------------- | -------------------------------- | ---------------------------------- | ------------------ |
| Operador da Sinergia na **retaguarda** | BFF da retaguarda                | `CORE_TOKEN_RETAGUARDA`            | `operador:<id>`    |
| Operador da Sinergia no **CMS**        | servidor do CMS                  | `CORE_TOKEN_CMS` (SDD-08 D-03)     | `operador:<id>`    |
| **Pipeline** de publicação dos apps    | CI/CD (EAS Build e Submit)       | `CORE_TOKEN_PIPELINE` (novo, R-31) | `sistema:pipeline` |
| BFF dos clientes                       | resolução por host (SDD-01)      | `CORE_TOKEN_BFF`                   | —                  |
| Sistema                                | aplicadores do workflow, tarefas | interno                            | `sistema`          |
| Parceiro, Master, cliente do IB        | **nenhum acesso** (Q14.7, D4)    | —                                  | —                  |

### 2.2 Operação × área e caixa × papel

A retaguarda ainda não tem matriz própria. A coluna "área e caixa" é a **proposta** para o SDD do BFF da retaguarda (a mesma do SDD-08 2.2); a coluna "papel" é o que o **core** confere.

| Operação                                                                | Área e caixa (proposta)                      | Papel / regra no core                                                                      |
| ----------------------------------------------------------------------- | -------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Listar e abrir parceiros, ver disponibilidade de id/CNPJ/host           | Parametrizações › Visualizar                 | qualquer operador                                                                          |
| Ver pré-cadastro do pedido, conferir o pacote                           | Parametrizações › Visualizar                 | qualquer operador, com `X-Motivo` (SDD-B2 2.2)                                             |
| Cadastrar parceiro (com ou sem pedido)                                  | Parametrizações › Incluir, alterar e excluir | abre `parceiro.cadastrar` (SDD-08); papel solicitante do fluxo (padrão: gerente comercial) |
| Alterar dados cadastrais e contatos                                     | idem                                         | abre `parceiro.alterar`                                                                    |
| Canais, produtos (configuração)                                         | idem                                         | abre `parceiro.configuracao.alterar` (SDD-00 8)                                            |
| Incluir ou desativar domínio                                            | idem                                         | abre `parceiro.dominio.*` (SDD-01)                                                         |
| Ativar (go-live), suspender, reativar                                   | idem                                         | abre `parceiro.situacao.alterar`                                                           |
| Encerrar                                                                | idem                                         | abre `parceiro.encerrar` (**novo**)                                                        |
| Excluir (cadastro por engano)                                           | idem                                         | abre `parceiro.excluir` (**novo**)                                                         |
| Configurar o app do parceiro (identificadores, contas de desenvolvedor) | idem                                         | abre `parceiro.app.alterar` (**novo**)                                                     |
| Marcar item do checklist das contas de desenvolvedor                    | idem                                         | qualquer operador, com motivo; **sem** workflow (R-27, D-09)                               |
| Aprovar ou reprovar qualquer das solicitações acima                     | Parametrizações › Aprovar                    | membro do papel da caixinha (SDD-08 R-07 a R-09)                                           |
| Ver painel de apps e contagem; reconhecer alerta de rejeição            | Dashboard e Parametrizações › Visualizar     | qualquer operador                                                                          |
| Ler parceiros (sem dado cadastral), ligar a marca, abrir `cms.*`        | CMS (acesso próprio, D4)                     | token do CMS; só rotas `/core/v1/cms/*` e tipos `cms.*` (R-09, SDD-08 R-19)                |
| Ler configuração de build, registrar publicação e status                | —                                            | token do pipeline; só rotas `/core/v1/pipeline/*` (R-31)                                   |

Os papéis vêm do SDD-08 (3.1). Nenhuma escrita de parceiro tem rota direta (SDD-08 R-15): toda mudança é solicitação. As únicas escritas fora do workflow são técnicas ou operacionais (ligar a marca, checklist, status do pipeline, reconhecer alerta) e não mudam dado cadastral (R-09, R-27, R-33).

---

## 3. Modelo de dados no Supabase/PostgreSQL

Valem os princípios P1 a P8 do SDD-00: esquema `core`, papel `core_app` sem `DELETE`, política `core_app_tudo` em toda tabela nova (P3a), ids `text`, `timestamptz` em UTC, nada é apagado (correção é novo registro). **Não há dinheiro neste SDD**; o único valor monetário que passa por aqui (`limites.valorMaximoOperacaoCentavos`, SDD-00) continua em centavos inteiros dentro da configuração.

```mermaid
erDiagram
  PARCEIRO ||--o{ PARCEIRO_DOMINIO : "SDD-01"
  PARCEIRO ||--o{ PARCEIRO_CONFIGURACAO : "SDD-00, versões"
  PARCEIRO ||--o{ PARCEIRO_PUBLICACAO_CMS : "marca e conteúdo aprovados"
  PARCEIRO ||--o{ PARCEIRO_APP : "configuração do app, versões"
  PARCEIRO ||--o{ PARCEIRO_APP_CHECKLIST : "eventos"
  PARCEIRO ||--o{ APP_PUBLICACAO : "por loja e versão"
  APP_PUBLICACAO ||--o{ APP_PUBLICACAO_EVENTO : "status"
  APP_PUBLICACAO ||--o{ APP_PUBLICACAO_RECONHECIMENTO : "alerta visto"
  PEDIDO_COMERCIAL |o--o| PARCEIRO : "SDD-B2, convertido"
  SOLICITACAO }o--o| PARCEIRO : "SDD-08"
```

### 3.1 `core.parceiro` (amplia o SDD-01 3.1)

Colunas do SDD-01 que continuam: `id`, `nome`, `razao_social`, `cnpj`, `marca_id`, `contato`, `versao`, `criado_em`, `atualizado_em`, `suspenso_em`. Mudanças e colunas novas:

| Coluna                   | Tipo          | Regra                                                                                                                                     |
| ------------------------ | ------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `nome`                   | `text`        | `NOT NULL`; **nome fantasia** cadastral (2 a 60). O nome **exibido no banco** é da marca, no CMS (3.4, D-03)                              |
| `situacao`               | `text`        | `NOT NULL`, `CHECK (situacao IN ('em_implantacao','ativo','suspenso','encerrado','excluido'))` (substitui o `CHECK` do SDD-00/01; R-04)   |
| `contato`                | `jsonb`       | `NOT NULL`; **lista de contatos** validada por `contatosParceiroSchema` (4.6) ao gravar e ao ler. Dado pessoal (R-21)                     |
| `marca_id`               | `text`        | nulo; id da marca **no CMS** (`marcaIdSchema`); gravado **uma vez** (R-10)                                                                |
| `ativado_em`             | `timestamptz` | nulo; primeira vez que foi a `ativo` (go-live). Nunca volta a nulo. "Já publicado" de RN-45 = `ativado_em IS NOT NULL`                    |
| `encerrado_em`           | `timestamptz` | nulo                                                                                                                                      |
| `excluido_em`            | `timestamptz` | nulo                                                                                                                                      |
| `criado_por_solicitacao` | `text`        | `NOT NULL` para parceiros criados pelo workflow; FK → `solicitacao(id)`. Nulo só na semente de `demo` e nos parceiros migrados (seção 10) |
| `pedido_comercial_id`    | `text`        | nulo; FK → `pedido_comercial(id)` (SDD-B2); pedido que deu origem ao cadastro                                                             |

Índices e restrições:

- UQ **parcial** (`cnpj`) **onde `situacao <> 'excluido'`** (troca a UQ total do SDD-01): o CNPJ de um cadastro por engano volta a ficar livre; o de um **encerrado** continua ocupado (RN-43, H15.12 d).
- `id` continua PK e **nunca** é reaproveitado, nem de excluído (o id está em trilha, logs e talvez em build de app).
- UQ (`pedido_comercial_id`) onde não nulo: um pedido vira no máximo um parceiro.
- (`situacao`, `nome`) para a lista; `CHECK ((situacao = 'encerrado') = (encerrado_em IS NOT NULL))`; `CHECK ((situacao = 'excluido') = (excluido_em IS NOT NULL))`.

`UPDATE` permitido (amplia o SDD-01): `nome`, `razao_social`, `contato`, `situacao`, `marca_id`, `suspenso_em`, `ativado_em`, `encerrado_em`, `excluido_em`, `versao`, `atualizado_em`. `id`, `cnpj`, `criado_por_solicitacao` e `pedido_comercial_id` não mudam. O histórico de cada mudança fica na trilha e na `solicitacao_rodada` (SDD-08), que guarda o "antes" e o "depois".

**Ids reservados** (não viram parceiro): os de `DOMINIOS_RESERVADOS` (SDD-01 4.4) e `plataforma` (SDD-B2 B2-06).

### 3.2 Domínio, canais e produtos (sem tabela nova)

| Campo do cadastro único (handoff 1.3) | Onde mora                                                                                 |
| ------------------------------------- | ----------------------------------------------------------------------------------------- |
| Domínio                               | `core.parceiro_dominio` (SDD-01 3.2); o cadastro inicial cria **um** host `dev` ou `demo` |
| Canais (`web`, `app`)                 | `core.parceiro_configuracao.dados.canais` (SDD-00 8)                                      |
| Produtos (`pix`, `cobranca`...)       | `core.parceiro_configuracao.dados.produtos` (SDD-00 8)                                    |

O cadastro inicial grava a **versão 1** da configuração junto com o parceiro (SDD-08 3.3, `parceiro.cadastrar`).

### 3.3 Divisão de donos dos campos (X11)

| Grupo                                                                                                                                                                                    | Quem edita              | Onde mora                                                     | Tipo de solicitação                                          |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------- | ------------------------------------------------------------- | ------------------------------------------------------------ |
| id, CNPJ                                                                                                                                                                                 | ninguém depois de criar | `parceiro`                                                    | `parceiro.cadastrar`                                         |
| razão social, nome fantasia, contatos cadastrais                                                                                                                                         | **só retaguarda**       | `parceiro`                                                    | `parceiro.alterar`                                           |
| domínio                                                                                                                                                                                  | **só retaguarda**       | `parceiro_dominio`                                            | `parceiro.dominio.*`                                         |
| canais, produtos habilitados, limites, banco                                                                                                                                             | **só retaguarda**       | `parceiro_configuracao`                                       | `parceiro.configuracao.alterar`                              |
| situação                                                                                                                                                                                 | **só retaguarda**       | `parceiro`                                                    | `parceiro.situacao.alterar`, `.encerrar`, `.excluir`         |
| app nas lojas (nome na loja, identificadores, contas de desenvolvedor)                                                                                                                   | **só retaguarda**       | `parceiro_app`                                                | `parceiro.app.alterar`                                       |
| **marca**: nome exibido do banco, slogan, logos, cores, fundo, login, fonte, tema, favicon, ícone e abertura do app                                                                      | **só CMS**              | conteúdo no CMS; versão aprovada em `parceiro_publicacao_cms` | `cms.primeira_configuracao`, `cms.marca.alterar` (SDD-08)    |
| **conteúdo**: institucional, avisos, ajuda, textos legais, **contatos exibidos no banco** (SAC, ouvidoria, telefones de atendimento), estado de cada recurso (Liberado, Cadeado, Oculto) | **só CMS**              | idem                                                          | `cms.primeira_configuracao`, `cms.conteudo.alterar` (SDD-08) |

Dois cuidados de nome, para ninguém misturar:

- **Contatos cadastrais** (retaguarda) são as pessoas do parceiro com quem a Sinergia fala (responsável pelo contrato, financeiro, técnico). **Contatos exibidos** (CMS) são os canais que o cliente final vê no banco. São dados diferentes, com donos diferentes (X11 cita os dois).
- **Produtos habilitados** (retaguarda, core) dizem o que o parceiro **contratou**; o estado de cada recurso no CMS (RN-29) diz **o que aparece**. O CMS só pode **reduzir**: recurso de produto não habilitado nunca aparece como Liberado (R-08).

### 3.4 `core.parceiro_publicacao_cms` (só inclusão)

O ponteiro da versão **aprovada** da marca e de cada seção de conteúdo. O conteúdo em si fica no CMS, numa versão imutável; o core guarda qual versão vale e o resumo dela, para ninguém pôr no ar o que não passou pelo workflow (RN-24) nem trocar o conteúdo de uma versão depois de aprovada (RN-25).

| Coluna           | Tipo          | Regra                                                                                                                |
| ---------------- | ------------- | -------------------------------------------------------------------------------------------------------------------- |
| `id`             | `text`        | PK                                                                                                                   |
| `parceiro_id`    | `text`        | `NOT NULL`, FK → `parceiro(id)`                                                                                      |
| `area`           | `text`        | `NOT NULL`, `CHECK (area IN ('marca','conteudo'))`                                                                   |
| `secao`          | `text`        | `NOT NULL DEFAULT ''`; `''` na marca; na `conteudo`, a seção do CMS (`avisos`, `ajuda`...)                           |
| `versao_cms`     | `text`        | `NOT NULL`; id da versão no CMS (`identificadorSchema`)                                                              |
| `resumo`         | `text`        | `NOT NULL`; SHA-256 hex do JSON canônico da versão (mesma função do SDD-00 6.2), `CHECK (resumo ~ '^[0-9a-f]{64}$')` |
| `solicitacao_id` | `text`        | `NOT NULL`, FK → `solicitacao(id)` (SDD-08)                                                                          |
| `publicada_em`   | `timestamptz` | `NOT NULL DEFAULT now()`                                                                                             |

Índice: (`parceiro_id`, `area`, `secao`, `publicada_em` desc). A vigente de cada (`parceiro`, `area`, `secao`) é a mais recente. **Desfazer** (RN-14) é uma nova linha apontando para uma versão antiga, por solicitação; nada é apagado.

### 3.5 `core.parceiro_app` (configuração do app, só inclusão)

Uma linha por versão, como `parceiro_configuracao`. A vigente é a de maior versão.

| Coluna        | Tipo          | Regra                                                              |
| ------------- | ------------- | ------------------------------------------------------------------ |
| `parceiro_id` | `text`        | FK → `parceiro(id)`                                                |
| `versao`      | `integer`     | `NOT NULL`, `CHECK (versao > 0)`                                   |
| `dados`       | `jsonb`       | `NOT NULL`; `appParceiroSchema` (4.6), validado ao gravar e ao ler |
| `criado_em`   | `timestamptz` | `NOT NULL DEFAULT now()`                                           |
| `criado_por`  | `text`        | `NOT NULL` (último aprovador, SDD-08 8.1)                          |
| `motivo`      | `text`        | `NOT NULL`; "Solicitação {numero}"                                 |

PK (`parceiro_id`, `versao`). Índices únicos de plataforma, conferidos **no core** na abertura e na aplicação (não há coluna própria, porque os valores estão no `jsonb` versionado): o `ios.bundleId` e o `android.packageName` vigentes de um parceiro não podem ser os vigentes de outro (R-28).

**Nunca** entram aqui: chave de assinatura, certificado, senha ou token das lojas. Só a **referência** do segredo no cofre do pipeline (`cofre:<nome>`), R-29.

### 3.6 `core.parceiro_app_checklist` (só inclusão)

O checklist das contas de desenvolvedor (handoff Q14.12, pontos de atenção). Um evento por marcação; o estado de cada item é o último evento dele.

| Coluna        | Tipo          | Regra                                                                                                                                    |
| ------------- | ------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `id`          | `text`        | PK                                                                                                                                       |
| `parceiro_id` | `text`        | `NOT NULL`, FK                                                                                                                           |
| `loja`        | `text`        | `NOT NULL`, `CHECK (loja IN ('app_store','google_play'))`                                                                                |
| `item`        | `text`        | `NOT NULL`, `CHECK (item IN ('conta_desenvolvedor','acesso_sinergia','app_criado_na_loja','assinatura_no_cofre','ficha_da_loja'))` (4.6) |
| `feito`       | `boolean`     | `NOT NULL`; `false` desmarca                                                                                                             |
| `nota`        | `text`        | `NOT NULL`, 1 a 500 (o que foi conferido; nunca senha)                                                                                   |
| `quando`      | `timestamptz` | `NOT NULL DEFAULT now()`                                                                                                                 |
| `por`         | `text`        | `NOT NULL`; `operador:<id>`                                                                                                              |

Índice (`parceiro_id`, `loja`, `item`, `quando` desc).

### 3.7 `core.app_publicacao`

Uma linha por envio de uma versão de um app a uma loja. É o que o painel mostra (X13).

| Coluna            | Tipo          | Regra                                                                                                 |
| ----------------- | ------------- | ----------------------------------------------------------------------------------------------------- |
| `id`              | `text`        | PK                                                                                                    |
| `parceiro_id`     | `text`        | `NOT NULL`, FK                                                                                        |
| `loja`            | `text`        | `NOT NULL`, `app_store` ou `google_play`                                                              |
| `versao_app`      | `text`        | `NOT NULL`; `^\d+\.\d+\.\d+$` (o `version` do Expo)                                                   |
| `build`           | `integer`     | `NOT NULL`, `CHECK (build > 0)` (`buildNumber` / `versionCode`)                                       |
| `app_versao`      | `integer`     | `NOT NULL`; FK (`parceiro_id`, `app_versao`) → `parceiro_app`: configuração usada                     |
| `execucao`        | `text`        | `NOT NULL`; id da execução do pipeline (para o link de detalhes)                                      |
| `situacao`        | `text`        | `NOT NULL`, `CHECK (situacao IN ('gerando','enviado','em_revisao','publicado','rejeitado'))` (Q14.12) |
| `motivo_rejeicao` | `text`        | nulo; o texto da loja do último `rejeitado`, até 4.000, sempre tratado como texto                     |
| `situacao_desde`  | `timestamptz` | `NOT NULL`; `ocorrido_em` do evento que levou à situação atual                                        |
| `criada_em`       | `timestamptz` | `NOT NULL DEFAULT now()` ("data do último envio" do painel)                                           |
| `versao`          | `bigint`      | `NOT NULL DEFAULT 1`; sobe a cada evento aplicado                                                     |

UQ (`parceiro_id`, `loja`, `versao_app`, `build`): o mesmo build não vira duas linhas (idempotência natural do pipeline). Índices: (`situacao`, `situacao_desde` desc); (`parceiro_id`, `loja`, `criada_em` desc). `UPDATE` só em `situacao`, `motivo_rejeicao`, `situacao_desde`, `versao`: é estado derivado dos eventos de 3.8, mantido junto para o painel não recalcular tudo.

### 3.8 `core.app_publicacao_evento` (só inclusão)

| Coluna              | Tipo          | Regra                                                                                      |
| ------------------- | ------------- | ------------------------------------------------------------------------------------------ |
| `seq`               | `bigint`      | PK, `GENERATED ALWAYS AS IDENTITY`                                                         |
| `publicacao_id`     | `text`        | `NOT NULL`, FK                                                                             |
| `situacao`          | `text`        | `NOT NULL`; os mesmos 5 valores                                                            |
| `ocorrido_em`       | `timestamptz` | `NOT NULL`; quando aconteceu na loja ou no pipeline                                        |
| `motivo`            | `text`        | nulo; obrigatório em `rejeitado` (`CHECK (situacao <> 'rejeitado' OR motivo IS NOT NULL)`) |
| `link`              | `text`        | nulo; URL de detalhe, só `https` de domínios da lista (R-30)                               |
| `fonte`             | `text`        | `NOT NULL`, `CHECK (fonte IN ('pipeline','app_store_connect','google_play'))`              |
| `evento_externo_id` | `text`        | `NOT NULL`; UQ (`publicacao_id`, `evento_externo_id`): o mesmo aviso repetido não duplica  |
| `aplicado`          | `boolean`     | `NOT NULL`; `false` quando a transição não vale (R-32): fica guardado, não muda a situação |
| `recebido_em`       | `timestamptz` | `NOT NULL DEFAULT now()`                                                                   |

### 3.9 `core.app_publicacao_reconhecimento` (só inclusão)

Quem viu o alerta de rejeição (o sino deixa de contar aquela rejeição).

| Coluna          | Tipo          | Regra                                                        |
| --------------- | ------------- | ------------------------------------------------------------ |
| `publicacao_id` | `text`        | FK                                                           |
| `evento_seq`    | `bigint`      | FK → `app_publicacao_evento(seq)`; o `rejeitado` reconhecido |
| `operador_id`   | `text`        | `NOT NULL`                                                   |
| `quando`        | `timestamptz` | `NOT NULL DEFAULT now()`                                     |

PK (`publicacao_id`, `evento_seq`): basta uma pessoa reconhecer para o alerta sair do sino de todos (o time de operação é um só; D-12).

### 3.10 Mudanças em tabelas de outros SDDs

| Tabela (SDD)                         | Mudança                                                                                                                    |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| `core.parceiro` (SDD-00/01)          | 3.1: `situacao` com 5 valores; colunas novas; UQ de CNPJ parcial                                                           |
| `core.tipo_mudanca` (SDD-08 3.3)     | tipos novos `parceiro.encerrar`, `parceiro.excluir`, `parceiro.app.alterar` (4.5), com fluxo semente                       |
| `core.pedido_comercial` (SDD-B2 3.2) | nenhuma coluna; as transições `recebido → em_cadastro → convertido` passam a ser feitas também pelo workflow (R-15 a R-17) |
| `core.trilha` (SDD-00)               | nenhuma; ações novas em 8.1                                                                                                |

### 3.11 Privilégios do `core_app` (amplia SDD-00 3.4, SDD-01 3.9, SDD-08 3.10)

| Tabela                                                                                                                        | `SELECT` | `INSERT` | `UPDATE`                                                     | `DELETE` |
| ----------------------------------------------------------------------------------------------------------------------------- | -------- | -------- | ------------------------------------------------------------ | -------- |
| `parceiro_publicacao_cms`, `parceiro_app`, `parceiro_app_checklist`, `app_publicacao_evento`, `app_publicacao_reconhecimento` | sim      | sim      | **não**                                                      | **não**  |
| `app_publicacao`                                                                                                              | sim      | sim      | só `situacao`, `motivo_rejeicao`, `situacao_desde`, `versao` | **não**  |
| `parceiro`                                                                                                                    | sim      | sim      | as colunas listadas em 3.1                                   | **não**  |

RLS: todas as tabelas novas têm `parceiro_id` (ou chegam a ele pela publicação) e entram na política do SDD-01 (3.10) quando a D-02 do SDD-00 for aprovada. As rotas `/admin`, `/cms` e `/pipeline` deste SDD rodam com o repositório da plataforma (`app.parceiro_id = '*'`), porque listam vários parceiros.

---

## 4. API do core

Convenções do SDD-00 (4.1): prefixo `/core/v1`, `Authorization` de serviço, `X-Ator`, `X-Requisicao`, `Idempotency-Key` em toda escrita, erro no `erroCoreSchema`. As rotas deste SDD **não usam `X-Parceiro`** (o parceiro vem no caminho; se o cabeçalho vier, tem de ser igual, senão `400 entrada_invalida`). `X-Motivo` só onde há dado pessoal de pedido (SDD-B2 2.2). Todas entram em `rotasCoreV1` (SDD-00 4.3).

### 4.1 Schemas que já existem e são usados

| Schema                                                                                                                   | Arquivo ou origem                                 | Uso aqui                                               |
| ------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------- | ------------------------------------------------------ |
| `identificadorSchema`, `textoSchema`, `filtrosPaginaSchema`, `paginaSchema()`                                            | `packages/contratos/src/comum.ts`                 | ids, motivos, listas paginadas                         |
| `marcaIdSchema`                                                                                                          | `marcas.ts`                                       | `parceiro.marca_id`                                    |
| `isValidCpf`, `onlyDigits`                                                                                               | `cpf.ts`                                          | `onlyDigits` no CNPJ e no telefone                     |
| `limites` (`nome`, `cargo`, `email`, `telefone`)                                                                         | `lead.ts`                                         | mesmos limites nos contatos, para o pré-cadastro caber |
| `erroCoreSchema`, `chaveIdempotenciaSchema`, `configuracaoParceiroSchema`, `rotasCoreV1`                                 | proposta do SDD-00 (`core-fundacao.ts`)           | erro, chave, canais e produtos                         |
| `parceiroIdSchema`, `cnpjSchema`, `rotuloDominioSchema`, `DOMINIOS_RESERVADOS`, `parceiroPublicoSchema`, `dominioSchema` | proposta do SDD-01 (`core-identidade.ts`)         | id, CNPJ, host                                         |
| `abrirSolicitacaoSchema`, `dadosSolicitacaoSchema`, `tipoMudancaSchema`, `solicitacaoSchema`                             | proposta do SDD-08 (`core-aprovacao-sinergia.ts`) | toda escrita de parceiro                               |
| `pedidoIdSchema`, `preCadastroParceiroSchema`, `situacaoPedidoSchema`                                                    | proposta do SDD-B2 (`comercial.ts`)               | pré-preenchimento e conferência                        |

### 4.2 Rotas da retaguarda (`CORE_TOKEN_RETAGUARDA`)

| Método e rota                                                             | Pedido                                                                                | Resposta 2xx                                           | Erros (seção 7)                                                                           |
| ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- | ------------------------------------------------------ | ----------------------------------------------------------------------------------------- |
| `GET /core/v1/admin/parceiros?busca&situacao&cursor&tamanho`              | consulta (substitui a do SDD-01)                                                      | `200` `paginaSchema(parceiroResumoAdminSchema)`        | 400, 401                                                                                  |
| `GET /core/v1/admin/parceiros/{p}`                                        | —                                                                                     | `200` `parceiroDetalheAdminSchema`                     | 401, 404 `parceiro_inexistente`                                                           |
| `GET /core/v1/admin/parceiros/disponibilidade?id&cnpj&host`               | consulta (ao menos um campo)                                                          | `200` `disponibilidadeParceiroSchema`                  | 400, 401                                                                                  |
| `GET /core/v1/admin/comercial/pedidos/{id}/conferencia?resumo`            | consulta: resumo hex; `X-Motivo`                                                      | `200` `conferenciaPacoteSchema`                        | 400, 401, 404 `pedido_inexistente`, 410 `pedido_anonimizado`                              |
| `GET /core/v1/admin/parceiros/{p}/app`                                    | —                                                                                     | `200` `appDoParceiroAdminSchema` (vigente + checklist) | 401, 404                                                                                  |
| `POST /core/v1/admin/parceiros/{p}/app/checklist`                         | `marcarChecklistAppSchema`                                                            | `201` `appDoParceiroAdminSchema`                       | 400, 401, 404, 422 `parceiro_sem_app`, 422 `parceiro_encerrado`                           |
| `GET /core/v1/admin/apps/publicacoes?parceiro&loja&situacao&visao&cursor` | consulta; `visao`: `atual` (uma linha por parceiro e loja, a mais recente) ou `todas` | `200` `paginaSchema(publicacaoAppSchema)`              | 400, 401                                                                                  |
| `GET /core/v1/admin/apps/publicacoes/{id}`                                | —                                                                                     | `200` `publicacaoAppSchema` com `eventos`              | 401, 404 `publicacao_inexistente`                                                         |
| `GET /core/v1/admin/apps/resumo?parceiro`                                 | consulta                                                                              | `200` `resumoAppsSchema`                               | 400, 401                                                                                  |
| `POST /core/v1/admin/apps/publicacoes/{id}/reconhecer`                    | `{ eventoSeq }`                                                                       | `200` `publicacaoAppSchema`                            | 401, 404, 409 `alerta_ja_reconhecido` (repetição devolve o mesmo corpo pela idempotência) |

As **escritas cadastrais** são todas `POST /core/v1/admin/solicitacoes` (SDD-08 4.2) com os tipos de 4.5. Este SDD só define o conteúdo (`dados`) de cada tipo e o aplicador.

### 4.3 Rotas do CMS (`CORE_TOKEN_CMS`, SDD-08 D-03)

| Método e rota                                      | Pedido        | Resposta 2xx                            | Erros                                                                        |
| -------------------------------------------------- | ------------- | --------------------------------------- | ---------------------------------------------------------------------------- |
| `GET /core/v1/cms/parceiros?busca&situacao&cursor` | consulta      | `200` `paginaSchema(parceiroCmsSchema)` | 400, 401                                                                     |
| `GET /core/v1/cms/parceiros/{p}`                   | —             | `200` `parceiroCmsSchema`               | 401, 404 `parceiro_inexistente` (também para `excluido`)                     |
| `PUT /core/v1/cms/parceiros/{p}/marca`             | `{ marcaId }` | `200` `parceiroCmsSchema`               | 400, 401, 404, 409 `marca_ja_vinculada` (outro id), 422 `parceiro_encerrado` |

A escrita de marca e conteúdo é `POST /core/v1/admin/solicitacoes` com tipos `cms.*` (SDD-08 R-19); o aplicador grava o ponteiro de 3.4 (R-11).

### 4.4 Rotas do pipeline (`CORE_TOKEN_PIPELINE`, novo)

| Método e rota                                     | Pedido                      | Resposta 2xx                              | Erros                                                                                                |
| ------------------------------------------------- | --------------------------- | ----------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `GET /core/v1/pipeline/builds`                    | —                           | `200` `{ itens: buildParceiroSchema[] }`  | 401                                                                                                  |
| `GET /core/v1/pipeline/builds/{p}`                | —                           | `200` `buildParceiroSchema`               | 401, 404 `parceiro_inexistente`                                                                      |
| `POST /core/v1/pipeline/publicacoes`              | `novaPublicacaoAppSchema`   | `201` `publicacaoAppSchema` (`gerando`)   | 400, 401, 404, 409 `publicacao_existente` (mesmo build com outra execução), 422 `app_nao_publicavel` |
| `POST /core/v1/pipeline/publicacoes/{id}/eventos` | `eventoPublicacaoAppSchema` | `200` `{ publicacao, aplicado: boolean }` | 400, 401, 404 `publicacao_inexistente`                                                               |

O core **não** chama as lojas. Quem lê a App Store Connect e o Google Play é o pipeline (ou uma tarefa dele), com as credenciais no cofre dele, e repassa cada mudança como evento.

### 4.5 Tipos de solicitação deste SDD (conteúdo e aplicador)

Os tipos com `*` já estão no catálogo do SDD-08; os outros são **novos** e entram na mesma migração do catálogo (SDD-08 3.3, R-17: schema e aplicador no código).

| `tipo`                                                                      | `alvo_chave`                                            | `dados` (4.6)                            | Fluxo semente                    | O aplicador faz (na transação da última aprovação, SDD-08 R-14)                                        |
| --------------------------------------------------------------------------- | ------------------------------------------------------- | ---------------------------------------- | -------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `parceiro.cadastrar`*                                                       | `parceiro:{id}:cadastro`                                | `novoParceiroSchema`                     | DC + DO + CEO/COO, paralelo (D2) | cria `parceiro` em `em_implantacao`, o host inicial, a configuração versão 1; converte o pedido (R-16) |
| `parceiro.alterar`*                                                         | `parceiro:{id}:cadastro`                                | `alterarParceiroSchema`                  | DC (D2)                          | muda razão social, nome fantasia, contatos; se veio de pacote, converte o pedido (R-17)                |
| `parceiro.configuracao.alterar`*                                            | `parceiro:{id}:configuracao`                            | `configuracaoParceiroSchema` (SDD-00)    | DC (D2)                          | nova versão de `parceiro_configuracao` (SDD-00 8), conferida pela R-08                                 |
| `parceiro.dominio.incluir`_/`.desativar`_                                   | `parceiro:{id}:dominio:{host}`                          | forma do SDD-01                          | DC (D2)                          | SDD-01 3.2; recusa desativar o **último** host ativo de parceiro `ativo` (R-06)                        |
| `parceiro.situacao.alterar`*                                                | `parceiro:{id}:situacao`                                | `{ situacao: 'ativo' \| 'suspenso' }`    | DC (D2; urgência: SDD-08 D-04)   | ativar (go-live, R-05), suspender (SDD-01 R-06), reativar                                              |
| `parceiro.encerrar`                                                         | `parceiro:{id}:situacao`                                | `{ confirmacaoNome }`                    | DC (D2); ver D-05                | `encerrado` (R-13)                                                                                     |
| `parceiro.excluir`                                                          | `parceiro:{id}:situacao`                                | `{ confirmacaoNome }`                    | DC (D2); ver D-05                | `excluido` (R-14)                                                                                      |
| `parceiro.app.alterar`                                                      | `parceiro:{id}:app`                                     | `appParceiroSchema`                      | DC (D2)                          | nova versão de `parceiro_app` (R-28, R-29)                                                             |
| `cms.primeira_configuracao`_, `cms.marca.alterar`_, `cms.conteudo.alterar`* | `parceiro:{id}:marca`, `parceiro:{id}:conteudo:{secao}` | `publicacaoCmsPropostaSchema` (ver D-04) | SDD-08 (três / DC)               | grava a linha de `parceiro_publicacao_cms` (R-11)                                                      |

**Correção ao SDD-08:** `parceiro.situacao.alterar`, `.encerrar` e `.excluir` usam a **mesma** `alvo_chave` (`parceiro:{id}:situacao`), para nunca haver suspensão e encerramento do mesmo parceiro abertos ao mesmo tempo (SDD-08 R-03). `parceiro.cadastrar` e `parceiro.alterar` dividem `parceiro:{id}:cadastro`: enquanto o cadastro não for aprovado, não há o que alterar.

### 4.6 Propostas de contrato (não editar o pacote neste cartão)

Arquivo novo proposto: `packages/contratos/src/core-parceiro.ts`. Detalha os nomes que o SDD-01 e o SDD-08 já citam (`novoParceiroSchema`, `alterarParceiroSchema`). Formato aproximado:

```ts
import { z } from 'zod'
import { identificadorSchema, textoSchema } from './comum.ts'
import { onlyDigits } from './cpf.ts'
import { limites } from './lead.ts'
import { marcaIdSchema } from './marcas.ts'
// do SDD-00 e do SDD-01 (propostas): configuracaoParceiroSchema, parceiroIdSchema, cnpjSchema, DOMINIOS_RESERVADOS, dominioSchema

export const situacaoParceiroSchema = z.enum([
  'em_implantacao',
  'ativo',
  'suspenso',
  'encerrado',
  'excluido',
])

export const papelContatoSchema = z.enum([
  'responsavel_contrato',
  'comercial',
  'financeiro',
  'tecnico',
  'operacao',
])
export const contatoParceiroSchema = z.strictObject({
  papel: papelContatoSchema,
  nome: z.string().trim().min(3).max(limites.nome),
  cargo: z.string().trim().max(limites.cargo).optional(),
  email: z.string().trim().max(limites.email).pipe(z.email()),
  telefone: z
    .string()
    .transform(onlyDigits)
    .pipe(z.string().regex(/^\d{10,11}$/))
    .optional(),
})
export const contatosParceiroSchema = z
  .array(contatoParceiroSchema)
  .min(1)
  .max(10)
  .refine((l) => l.filter((c) => c.papel === 'responsavel_contrato').length === 1, {
    message: 'Informe exatamente um responsável pelo contrato',
  })

/** Id que vira parceiro: formato do SDD-01, fora dos reservados e de 'plataforma'. */
export const novoParceiroIdSchema = parceiroIdSchema.refine(
  (id) => !(DOMINIOS_RESERVADOS as readonly string[]).includes(id) && id !== 'plataforma',
  'Identificador reservado',
)

export const novoParceiroSchema = z.strictObject({
  id: novoParceiroIdSchema, // sugestão da tela: o subdomínio
  cnpj: cnpjSchema,
  razaoSocial: z.string().trim().min(3).max(150),
  nome: z.string().trim().min(2).max(60), // nome fantasia cadastral
  contatos: contatosParceiroSchema,
  dominio: z.strictObject({ host: z.string().max(253), tipo: z.enum(['dev', 'demo']) }),
  configuracao: configuracaoParceiroSchema, // SDD-00: canais, produtos, banco, limites
  origem: z
    .strictObject({
      pedidoComercial: pedidoIdSchema,
      resumo: z
        .string()
        .regex(/^[0-9a-f]{64}$/)
        .optional(),
    })
    .optional(),
})

export const alterarParceiroSchema = z
  .strictObject({
    razaoSocial: z.string().trim().min(3).max(150).optional(),
    nome: z.string().trim().min(2).max(60).optional(),
    contatos: contatosParceiroSchema.optional(),
    origem: z.strictObject({ pedidoComercial: pedidoIdSchema }).optional(), // "Atualizar com o pacote"
  })
  .refine((d) => d.razaoSocial ?? d.nome ?? d.contatos, 'Nada para alterar')

export const confirmacaoNomeSchema = z.strictObject({
  confirmacaoNome: z.string().trim().min(2).max(60),
}) // H15.5 b, H15.6

export const pendenciaImplantacaoSchema = z.enum([
  'configuracao_sem_canal_web', // canais sem 'web' (o IB web é o produto da v1)
  'dominio_ativo_ausente',
  'marca_nao_vinculada', // CMS ainda não ligou a marca (o "Implantação incompleta" da ADR-002)
  'primeira_configuracao_pendente', // cms.primeira_configuracao não aplicada
])

export const parceiroResumoAdminSchema = z.object({
  id: parceiroIdSchema,
  nome: textoSchema,
  cnpjMascarado: z.string(), // 12.345.678/****-90
  situacao: situacaoParceiroSchema,
  dominioPrincipal: z.string().nullable(),
  canais: z.array(z.enum(['web', 'app'])),
  pendencias: z.array(pendenciaImplantacaoSchema), // vazio fora de em_implantacao
  solicitacaoAberta: z.object({ numero: z.int(), tipo: z.string() }).nullable(),
  criadoEm: z.iso.datetime({ offset: true }),
})

export const parceiroDetalheAdminSchema = parceiroResumoAdminSchema.extend({
  cnpj: z.string().regex(/^[0-9A-Z]{12}\d{2}$/), // completo só no detalhe; numérico ou alfanumérico (Ajuste 18, SDD-01 3.3.2)
  razaoSocial: textoSchema,
  contatos: contatosParceiroSchema,
  versao: z.int().positive(), // versaoBaseAlvo das solicitações de cadastro e situação
  dominios: z.array(dominioSchema),
  configuracao: z
    .object({ versao: z.int().positive(), dados: configuracaoParceiroSchema })
    .nullable(),
  marca: z.object({
    marcaId: marcaIdSchema.nullable(),
    versaoPublicada: identificadorSchema.nullable(),
  }),
  app: z.object({
    configurado: z.boolean(),
    lojas: z.array(
      z.object({ loja: z.enum(['app_store', 'google_play']), situacao: z.string().nullable() }),
    ),
  }),
  ativadoEm: z.iso.datetime({ offset: true }).nullable(),
  encerradoEm: z.iso.datetime({ offset: true }).nullable(),
  pedidoComercial: identificadorSchema.nullable(),
})

export const disponibilidadeParceiroSchema = z.object({
  id: z.enum(['livre', 'ocupado', 'reservado', 'invalido']).optional(),
  cnpj: z.enum(['livre', 'ocupado', 'encerrado', 'invalido']).optional(),
  cnpjParceiro: parceiroIdSchema.optional(), // só quando ocupado ou encerrado (H15.12 b, d)
  host: z.enum(['livre', 'ocupado', 'reservado', 'invalido']).optional(),
  sugestoes: z.array(z.string()).max(3), // H15.4 c: aurora-1, aurora-banco...
})

export const conferenciaPacoteSchema = z.object({
  confere: z.boolean(), // resumo informado == pedido_comercial.resumo
  pedido: z.object({
    id: pedidoIdSchema,
    situacao: situacaoPedidoSchema,
    recebidoEm: z.iso.datetime({ offset: true }),
  }),
  parceiroId: parceiroIdSchema.nullable(), // convertido: em qual parceiro (H15.12 a)
  convertidoEm: z.iso.datetime({ offset: true }).nullable(),
  solicitacaoAberta: z.object({ numero: z.int() }).nullable(), // em_cadastro: qual solicitação
})

export const parceiroCmsSchema = z.object({
  id: parceiroIdSchema,
  nome: textoSchema,
  situacao: z.enum(['em_implantacao', 'ativo', 'suspenso', 'encerrado']),
  somenteLeitura: z.boolean(), // suspenso ou encerrado (H15.5 b, H15.6 c)
  canais: z.array(z.enum(['web', 'app'])),
  produtos: z.array(z.string()), // o CMS só reduz (R-08)
  dominioPrincipal: z.string().nullable(),
  marcaId: marcaIdSchema.nullable(),
  publicadas: z.array(
    z.object({
      area: z.enum(['marca', 'conteudo']),
      secao: z.string(),
      versaoCms: identificadorSchema,
      resumo: z.string(),
    }),
  ),
  primeiraConfiguracao: z.enum(['pendente', 'concluida']),
}) // nunca leva CNPJ, razão social nem contatos cadastrais (X11)

export const publicacaoCmsPropostaSchema = z.strictObject({
  versaoCms: identificadorSchema, // versão imutável já gravada no CMS
  resumo: z.string().regex(/^[0-9a-f]{64}$/),
  secao: identificadorSchema.optional(), // só em cms.conteudo.alterar
})

export const lojaSchema = z.enum(['app_store', 'google_play'])
const referenciaCofre = z.string().regex(/^cofre:[a-z0-9-]{3,80}$/)
export const appParceiroSchema = z
  .strictObject({
    nomeNaLoja: z.string().trim().min(2).max(30), // limite da App Store
    ios: z
      .strictObject({
        bundleId: z
          .string()
          .regex(/^[a-z][a-z0-9-]*(\.[a-z][a-z0-9-]*)+$/i)
          .max(155),
        teamId: z.string().regex(/^[A-Z0-9]{10}$/),
        ascAppId: z
          .string()
          .regex(/^\d{6,12}$/)
          .optional(), // existe depois de criar o app na loja
        contaTitular: z.string().trim().min(3).max(150), // a conta é do parceiro (Q14.12)
        assinatura: referenciaCofre,
      })
      .optional(),
    android: z
      .strictObject({
        packageName: z
          .string()
          .regex(/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/)
          .max(150),
        contaTitular: z.string().trim().min(3).max(150),
        assinatura: referenciaCofre,
      })
      .optional(),
  })
  .refine((a) => a.ios ?? a.android, 'Configure ao menos uma loja')

export const itemChecklistAppSchema = z.enum([
  'conta_desenvolvedor',
  'acesso_sinergia',
  'app_criado_na_loja',
  'assinatura_no_cofre',
  'ficha_da_loja',
])
export const marcarChecklistAppSchema = z.strictObject({
  loja: lojaSchema,
  item: itemChecklistAppSchema,
  feito: z.boolean(),
  nota: textoSchema,
})

export const situacaoPublicacaoAppSchema = z.enum([
  'gerando',
  'enviado',
  'em_revisao',
  'publicado',
  'rejeitado',
])
export const publicacaoAppSchema = z.object({
  id: identificadorSchema,
  parceiro: z.object({ id: parceiroIdSchema, nome: textoSchema }),
  loja: lojaSchema,
  versaoApp: z.string().regex(/^\d+\.\d+\.\d+$/),
  build: z.int().positive(),
  situacao: situacaoPublicacaoAppSchema,
  situacaoDesde: z.iso.datetime({ offset: true }),
  enviadaEm: z.iso.datetime({ offset: true }),
  motivoRejeicao: z.string().nullable(),
  alertaPendente: z.boolean(), // rejeitado e ainda não reconhecido
  linkDetalhes: z.url().nullable(),
  eventos: z
    .array(
      z.object({
        seq: z.int(),
        situacao: situacaoPublicacaoAppSchema,
        ocorridoEm: z.iso.datetime({ offset: true }),
        fonte: z.string(),
        aplicado: z.boolean(),
      }),
    )
    .optional(),
})
export const resumoAppsSchema = z.object({
  porSituacao: z.record(situacaoPublicacaoAppSchema, z.int().nonnegative()), // da visão "atual"
  alertasPendentes: z.int().nonnegative(), // sino (X13)
})

export const buildParceiroSchema = z.object({
  parceiroId: parceiroIdSchema, // vai no build (X-App-Parceiro, SDD-01 4.5)
  nomeNaLoja: z.string(),
  appVersao: z.int().positive(),
  ios: appParceiroSchema.shape.ios.unwrap().omit({ contaTitular: true }).nullable(),
  android: appParceiroSchema.shape.android.unwrap().omit({ contaTitular: true }).nullable(),
  marca: z
    .object({ marcaId: marcaIdSchema, versaoCms: identificadorSchema, resumo: z.string() })
    .nullable(), // ícone e abertura
  publicavel: z.boolean(),
  pendencias: z.array(
    z.enum([
      'canal_app_desligado',
      'situacao_nao_publicavel',
      'checklist_incompleto',
      'marca_nao_publicada',
    ]),
  ),
})
export const novaPublicacaoAppSchema = z.strictObject({
  parceiro: parceiroIdSchema,
  loja: lojaSchema,
  versaoApp: z.string().regex(/^\d+\.\d+\.\d+$/),
  build: z.int().positive(),
  appVersao: z.int().positive(), // a que o build usou
  execucao: identificadorSchema,
})
export const eventoPublicacaoAppSchema = z.strictObject({
  situacao: situacaoPublicacaoAppSchema.exclude(['gerando']),
  ocorridoEm: z.iso.datetime({ offset: true }),
  motivo: z.string().trim().min(1).max(4000).optional(), // obrigatório em rejeitado
  link: z.url({ protocol: /^https$/ }).optional(),
  fonte: z.enum(['pipeline', 'app_store_connect', 'google_play']),
  eventoExternoId: identificadorSchema,
})
```

Mudanças propostas em schemas que **já existem** ou já foram propostos:

| Schema                                                 | Mudança                                                                            | Quebra?                                                        |
| ------------------------------------------------------ | ---------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| `parceiroPublicoSchema` (SDD-01)                       | campo novo opcional `marca: { id, versaoCms, resumo } \| null`; `marcaId` continua | não (opcional)                                                 |
| `tipoMudancaSchema`, `dadosSolicitacaoSchema` (SDD-08) | três tipos novos (4.5); `cms.*` passam a `publicacaoCmsPropostaSchema` (D-04)      | não para quem ainda não existe (W0 do SDD-08 é o mesmo cartão) |
| `configuracaoParceiroSchema` (SDD-00)                  | nenhuma; `canais` e `produtos` continuam lá                                        | não                                                            |
| `marcaSalvaSchema` (`marcas.ts`)                       | nenhuma neste SDD; a versão imutável do CMS é do SDD do CMS                        | não                                                            |
| `codigoErroCoreSchema` (SDD-00)                        | códigos novos da seção 7                                                           | não                                                            |

### 4.7 O que o BFF da retaguarda, o CMS e o pipeline fazem (para os devs)

| Quem               | O que implementa                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| BFF da retaguarda  | Parametrizações > Parceiros: lista e detalhe (4.2); formulário de cadastro que chama `disponibilidade` ao sair de cada campo (H15.4 a, c; H14.1 c, d) e abre `parceiro.cadastrar`; "Pré-preencher do pedido" lê o `pre-cadastro` (SDD-B2) e põe os valores no formulário; "Importar pacote" valida o arquivo (ADR-002, 8 passos), chama `conferencia` e cai no mesmo formulário; aba "App nas lojas" (4.2); cartão do Dashboard e sino (`apps/resumo`); depois da aprovação do cadastro com marca no pedido, pede ao CMS o rascunho (`Idempotency-Key` = id do pedido; "Tentar de novo" repete a mesma chave) |
| CMS                | "Novo parceiro" lista os `em_implantacao` com `primeiraConfiguracao = 'pendente'`; "Base de parceiros" os demais (D1); liga a marca (`PUT .../marca`) ao criar o primeiro rascunho; abre `cms.*` com a versão imutável e o resumo; serve ao BFF dos clientes **só** a versão que o core aponta                                                                                                                                                                                                                                                                                                                |
| BFF dos clientes   | lê `parceiroPublicoSchema.marca` e pede ao CMS aquela versão; confere o resumo do que recebeu; se não bater, usa a marca vazia (SDD-01 R-05) e registra `erro`                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Pipeline           | antes de gerar, lê `pipeline/builds`; publica só `publicavel = true`; registra a publicação e cada mudança de status como evento, com um `eventoExternoId` estável                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| App (front-mobile) | `app.config.ts` lê o `buildParceiroSchema` do parceiro do build (id, nome, bundle, package, ícone) em vez do `app.json` fixo de hoje (seção 10)                                                                                                                                                                                                                                                                                                                                                                                                                                                               |

### 4.8 Dicionário de campos do parceiro (Ajuste 16, cartão P116-PO-AJUSTE-16-DICIONARIO-PARCEIRO)

**Para que serve.** Junta num lugar só o que cada campo do parceiro quer dizer, quem informa, quando é obrigatório, como é conferido, quem vê e se pode mudar. Origem: E14/H14.1 (cadastro e ficha de revisão do Ajuste 04), E15/H15.4 (cadastrar o parceiro) e a proposta de 4.6. **Não muda contrato, código nem API**: o formato exato de cada campo continua sendo o de 4.6 (e de SDD-00 e SDD-01, onde indicado), e este dicionário aponta para lá em vez de copiar. Onde o dicionário e o esquema divergirem, vale o esquema, e a divergência vira dúvida.

**Três grupos, que não se misturam:**

1. **Identidade do parceiro:** quem ele é (id, CNPJ, razão social, nome fantasia, contatos).
2. **Configuração operacional:** como ele funciona na plataforma (domínio, canais, produtos, banco, limites, app).
3. **Ficha manual de risco:** o que a Sinergia conferiu antes de ativar (Ajuste 04, E14 H14.1 b2 a b6). **Ainda não tem esquema** (D-15).

E três papéis de dado, também separados: **entrada** (o que a pessoa informa no formulário), **gerado pelo core** (o que o sistema grava sozinho, ninguém digita) e **saída** (o que cada tela ou sistema recebe).

**Situação não é campo do formulário.** "Em implantação", "Ativo", "Suspenso", "Encerrado" e "Excluído" são o **estado do cadastro**: não aparecem no `novoParceiroSchema` nem no `alterarParceiroSchema`, não há campo de escolha na tela de cadastro e só mudam por uma solicitação própria aprovada (`parceiro.situacao.alterar`, `.encerrar`, `.excluir`; R-04). As **pendências de implantação** também não são campo: o core calcula (R-05, R-12).

**Como ler as colunas.**

- **Etapas:** **Rascunho** = formulário ainda sendo preenchido (o core hoje não guarda rascunho de cadastro; ver D-17); **Envio** = abrir a solicitação `parceiro.cadastrar`; **Ativação** = pedir a ida ao ar (`parceiro.situacao.alterar` para `ativo`, R-05, e ficha do Ajuste 04). **O** obrigatório, **F** facultativo, **—** não se aplica.
- **Quem vê:** **Ret.** retaguarda da Sinergia (detalhe; na lista, só o resumo de 4.6); **CMS**; **Pip.** pipeline dos apps; **Cli.** o que chega ao cliente final pelo BFF dos clientes.
- **Muda?** "nunca", ou o tipo de solicitação que muda (todo tipo passa pelo workflow do SDD-08, com os aprovadores de 4.5).

#### 4.8.1 Identidade do parceiro (entrada)

Esquema: `novoParceiroSchema` e `alterarParceiroSchema` (4.6); `parceiroIdSchema` e `cnpjSchema` (SDD-01 4.4).

| Campo                               | Significado                                                                                   | Tipo e formato (ver esquema)                                                                         | Fonte e quem informa                                                  | Rascunho · Envio · Ativação | Validação                                                                                                                                 | Quem vê                                                                  | Muda?                                                       |
| ----------------------------------- | --------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- | --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ | ----------------------------------------------------------- |
| `id`                                | Identificador do parceiro na plataforma; vai no app, nos logs e nos endereços                 | texto curto, minúsculas, números e hífen (`novoParceiroIdSchema`)                                    | gerente comercial; a tela sugere a partir do subdomínio               | F · O · O                   | formato; fora dos reservados e de `plataforma`; livre (`disponibilidade`); conferido de novo na aprovação (R-02)                          | Ret., CMS, Pip., Cli.                                                    | **nunca**, e nunca reaproveitado, nem de excluído (R-02)    |
| `cnpj`                              | Inscrição do parceiro na Receita                                                              | texto sem máscara (`cnpjSchema`, SDD-01); **numérico ou alfanumérico** (Ajuste 18; detalhes em D-14) | gerente comercial digita; o pedido do Monte seu banco não traz (R-15) | F · O · O                   | dígito verificador; único entre parceiros não excluídos; de parceiro encerrado, bloqueado (R-17). CNPJ ativo, sozinho, não é análise (b3) | Ret. (completo só no detalhe; mascarado na lista); nunca CMS, Pip., Cli. | **nunca**; erro de digitação = excluir e recadastrar (R-14) |
| `razaoSocial`                       | Nome jurídico                                                                                 | texto, 3 a 150                                                                                       | gerente comercial digita (o pedido não traz)                          | F · O · O                   | tamanho                                                                                                                                   | só Ret.                                                                  | `parceiro.alterar`                                          |
| `nome`                              | Nome fantasia **cadastral** (listas internas, confirmação ao encerrar e excluir)              | texto, 2 a 60                                                                                        | gerente comercial; o pedido pode sugerir                              | F · O · O                   | tamanho; ao encerrar ou excluir, tem de ser redigitado igual (R-13)                                                                       | Ret., CMS (o nome **exibido** ao cliente é o da marca, D-03)             | `parceiro.alterar`                                          |
| `contatos[]`                        | Pessoas do parceiro com quem a **Sinergia** fala (não são os contatos exibidos no banco, 3.3) | lista de 1 a 10 (`contatosParceiroSchema`)                                                           | gerente comercial; o pedido sugere o primeiro                         | F · O · O                   | exatamente um `responsavel_contrato` (D-08); e-mail repetido em outro parceiro só gera aviso (R-03, R-20)                                 | só Ret. (dado pessoal, R-21)                                             | `parceiro.alterar`                                          |
| `contatos[].papel`                  | Para que se procura essa pessoa                                                               | lista fixa: responsável pelo contrato, comercial, financeiro, técnico, operação                      | gerente comercial                                                     | F · O · O                   | valor da lista                                                                                                                            | só Ret.                                                                  | `parceiro.alterar`                                          |
| `contatos[].nome`                   | Nome da pessoa                                                                                | texto, 3 até o limite do formulário do pedido (`limites.nome`)                                       | idem                                                                  | F · O · O                   | tamanho                                                                                                                                   | só Ret.                                                                  | `parceiro.alterar`                                          |
| `contatos[].cargo`                  | Cargo                                                                                         | texto curto                                                                                          | idem                                                                  | F · F · F                   | tamanho                                                                                                                                   | só Ret.                                                                  | `parceiro.alterar`                                          |
| `contatos[].email`                  | E-mail de trabalho                                                                            | e-mail                                                                                               | idem                                                                  | F · O · O                   | formato de e-mail                                                                                                                         | só Ret.                                                                  | `parceiro.alterar`                                          |
| `contatos[].telefone`               | Telefone                                                                                      | 10 ou 11 dígitos, a máscara é tirada                                                                 | idem                                                                  | F · F · F                   | quantidade de dígitos                                                                                                                     | só Ret.                                                                  | `parceiro.alterar`                                          |
| `origem.pedidoComercial`, `.resumo` | Liga o cadastro ao pedido do Monte seu banco ou ao pacote importado                           | id do pedido; resumo de 64 caracteres                                                                | **a tela** preenche ao pré-preencher ou importar; ninguém digita      | F · F · —                   | pedido existe, não anonimizado e livre; resumo igual ao registrado (R-16, R-18)                                                           | só Ret.                                                                  | não; vira `pedidoComercialId` (gerado)                      |

#### 4.8.2 Configuração operacional (entrada)

Esquema: `configuracaoParceiroSchema` (SDD-00 8), `dominio` de `novoParceiroSchema` (4.6) e `appParceiroSchema` (4.6). Marca e conteúdo **não entram aqui**: são do CMS (3.3) e têm dicionário próprio no SDD do CMS.

| Campo                                              | Significado                                                          | Tipo e formato (ver esquema)                           | Fonte e quem informa                            | Rascunho · Envio · Ativação                      | Validação                                                                    | Quem vê                                               | Muda?                                                                 |
| -------------------------------------------------- | -------------------------------------------------------------------- | ------------------------------------------------------ | ----------------------------------------------- | ------------------------------------------------ | ---------------------------------------------------------------------------- | ----------------------------------------------------- | --------------------------------------------------------------------- |
| `dominio.host`, `dominio.tipo`                     | Primeiro endereço do banco do parceiro (de teste ou de demonstração) | endereço; tipo `dev` ou `demo`                         | gerente comercial; o pedido sugere o subdomínio | F · O · O (um endereço ativo, R-05)              | formato, fora dos reservados, livre (SDD-01); conferido de novo na aprovação | Ret., CMS, Pip., Cli. (é público)                     | `parceiro.dominio.incluir` / `.desativar`; nunca reaproveitado (D-07) |
| `configuracao.canais`                              | Por onde o cliente entra: internet banking (`web`) e app (`app`)     | lista com ao menos um                                  | gerente comercial; o pedido sugere              | F · O · O (com `web`, R-05)                      | valores da lista                                                             | Ret., CMS, Cli.                                       | `parceiro.configuracao.alterar` (nova versão)                         |
| `configuracao.produtos`                            | O que o parceiro **contratou** (Pix, cobrança, extrato...)           | lista de valores fixos (pode ser vazia)                | gerente comercial                               | F · O · O                                        | valores da lista; o CMS só pode reduzir o que aparece (R-08)                 | Ret., CMS, Cli.                                       | `parceiro.configuracao.alterar`                                       |
| `configuracao.banco.codigo`, `.agenciaPadrao`      | Código do banco e agência usados nas contas do parceiro              | 3 dígitos; identificador                               | operação da Sinergia                            | F · O · O                                        | formato                                                                      | Ret. (e nas contas, SDD-03)                           | `parceiro.configuracao.alterar`                                       |
| `configuracao.limites.valorMaximoOperacaoCentavos` | Teto por operação do parceiro                                        | inteiro positivo, em centavos                          | operação da Sinergia                            | F · O · O                                        | positivo                                                                     | Ret.                                                  | `parceiro.configuracao.alterar`                                       |
| `configuracao.fuso`                                | Fuso horário                                                         | só `America/Sao_Paulo` na v1                           | fixo                                            | — · O · O                                        | valor único                                                                  | Ret.                                                  | não na v1                                                             |
| app nas lojas (`appParceiroSchema`)                | Nome na loja, identificadores do app e referência às chaves no cofre | ver 4.6; segredo nunca entra, só `cofre:<nome>` (R-29) | operação da Sinergia, **depois** do cadastro    | — · — · — (exigido só para publicar o app, R-23) | identificadores únicos entre parceiros (R-28)                                | Ret.; Pip. recebe só o necessário para o build (R-31) | `parceiro.app.alterar`                                                |

#### 4.8.3 Ficha manual de risco (entrada; proposta, sem esquema)

Conteúdo mínimo do Ajuste 04 (E14, H14.1 b2 a b6). Preenchida por pessoa da Sinergia, com o parceiro **em implantação**, antes de pedir a ativação. **Os nomes abaixo são sugestão** até o esquema existir (D-15). Rascunho e envio do cadastro: **—** (a ficha vem depois do cadastro). Ativação: obrigatória como indicado.

| Campo (sugestão)             | Significado                                                           | Tipo e formato                                    | Quem informa        | Ativação            | Validação                                                                                             | Quem vê                                    | Muda?                      |
| ---------------------------- | --------------------------------------------------------------------- | ------------------------------------------------- | ------------------- | ------------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------ | -------------------------- |
| `tipoEntidade`               | Que tipo de entidade é o parceiro (por exemplo, FIDC, securitizadora) | **lista não fechada** (D-16)                      | operador que revisa | O                   | preenchido                                                                                            | Ret. e aprovador da ativação               | por novo registro na ficha |
| `representantes[]`           | Quem responde pela entidade e com que poderes                         | lista: nome, documento, poderes, evidência (D-18) | operador que revisa | O (ao menos um)     | cada um com poderes e evidência                                                                       | idem (dado pessoal, mesmo cuidado da R-21) | idem                       |
| `operacaoPretendida`         | O que o parceiro pretende fazer com a plataforma                      | texto livre                                       | operador que revisa | O                   | preenchido                                                                                            | idem                                       | idem                       |
| `itens[].item`               | O que foi conferido                                                   | texto curto                                       | operador que revisa | O (ao menos um)     | —                                                                                                     | idem                                       | idem                       |
| `itens[].fonteEvidencia`     | Onde se viu: fonte ou referência da evidência                         | texto (referência); anexos ver D-15               | operador que revisa | O                   | preenchido                                                                                            | idem                                       | idem                       |
| `itens[].dataConferencia`    | Quando foi conferido                                                  | data                                              | operador que revisa | O                   | não pode ser futura                                                                                   | idem                                       | idem                       |
| `itens[].responsavel`        | Quem conferiu                                                         | operador da Sinergia                              | operador que revisa | O                   | operador existente                                                                                    | idem                                       | idem                       |
| `itens[].divergencias`       | O que não bateu                                                       | texto livre                                       | operador que revisa | F (vazio = nenhuma) | —                                                                                                     | idem                                       | idem                       |
| `itens[].decisao`, `.motivo` | Aprovado, reprovado ou pendente, e por quê                            | valor da lista + texto                            | operador que revisa | O                   | **com item pendente, sem decisão ou sem motivo, a ativação é recusada** com a lista do que falta (b3) | idem                                       | idem                       |
| `verificacoesAdicionais`     | Conferências extras do tipo de entidade                               | texto livre (D-16)                                | operador que revisa | F                   | —                                                                                                     | idem                                       | idem                       |

A ficha **nunca** vai para o CMS, o pipeline ou o cliente final, e **aprovar a ficha do parceiro não aprova a empresa titular** (b5).

#### 4.8.4 Dados gerados pelo core (ninguém digita)

| Campo                                                                                             | Significado                                                                      | Quando o core grava                                 | Quem vê                    |
| ------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- | --------------------------------------------------- | -------------------------- |
| `situacao`                                                                                        | Estado do cadastro (não é campo do formulário, ver acima)                        | na aprovação de cada solicitação de situação (R-04) | Ret., CMS (sem `excluido`) |
| `pendencias`                                                                                      | O que falta para ativar                                                          | calculado a cada leitura (R-05, R-12)               | Ret.                       |
| `versao`                                                                                          | Contador de mudanças do cadastro, para evitar duas mudanças em cima uma da outra | a cada mudança aplicada                             | Ret.                       |
| `criadoEm`, `ativadoEm`, `encerradoEm` (e `suspenso_em`, `excluido_em`, `atualizado_em` no banco) | Datas do ciclo de vida                                                           | na aplicação da solicitação correspondente (3.1)    | Ret.                       |
| `criado_por_solicitacao`                                                                          | Qual solicitação criou o parceiro                                                | na aprovação do cadastro                            | Ret. (pela trilha)         |
| `pedidoComercialId`                                                                               | Pedido do Monte seu banco que deu origem                                         | na aprovação do cadastro com origem (R-16)          | Ret.                       |
| `marcaId`, `marca.versaoPublicada`                                                                | Marca ligada no CMS e versão aprovada no ar                                      | escrita do CMS (R-10, R-11), não do formulário      | Ret., CMS                  |
| `configuracao.versao`                                                                             | Versão da configuração operacional                                               | a cada `parceiro.configuracao.alterar` aprovada     | Ret.                       |
| `cnpjMascarado`                                                                                   | CNPJ com parte escondida, para listas                                            | na leitura                                          | Ret. (lista)               |
| `solicitacaoAberta`                                                                               | Solicitação em andamento para o parceiro                                         | na leitura                                          | Ret.                       |
| ficha: quem registrou e quando                                                                    | Registro de quem lançou cada item (diferente de quem conferiu, que é digitado)   | ao gravar cada item (D-15)                          | Ret.                       |

#### 4.8.5 Saída: quem recebe o quê

| Quem lê                          | Esquema (4.6, SDD-01)            | Identidade                                              | Configuração operacional            | Ficha de risco  |
| -------------------------------- | -------------------------------- | ------------------------------------------------------- | ----------------------------------- | --------------- |
| Retaguarda, lista                | `parceiroResumoAdminSchema`      | id, nome, CNPJ mascarado                                | domínio principal, canais           | não             |
| Retaguarda, detalhe              | `parceiroDetalheAdminSchema`     | tudo, CNPJ completo, contatos                           | tudo, app resumido                  | proposta (D-15) |
| CMS                              | `parceiroCmsSchema`              | id, nome; **nunca** CNPJ, razão social, contatos (R-09) | canais, produtos, domínio principal | nunca           |
| Pipeline dos apps                | `buildParceiroSchema`            | id; nunca CNPJ nem contatos (R-31)                      | só o necessário para gerar o app    | nunca           |
| BFF dos clientes (cliente final) | `parceiroPublicoSchema` (SDD-01) | id; o nome exibido é o da marca (D-03)                  | o que o cliente precisa para entrar | nunca           |

#### 4.8.6 Exemplo de pedido de cadastro (proposta, fictício)

**Proposta, para ilustrar; não é contrato publicado.** Todos os dados são inventados. É o corpo de `POST /core/v1/admin/solicitacoes` (SDD-08) para `parceiro.cadastrar`, no formato de `novoParceiroSchema` (4.6). O CNPJ está como marcador porque o formato está em revisão (D-14). A ficha de risco não aparece aqui: ela vem depois, com o parceiro em implantação.

```json
{
  "conteudo": {
    "tipo": "parceiro.cadastrar",
    "dados": {
      "id": "aurora-exemplo",
      "cnpj": "<CNPJ FICTICIO, ver D-14>",
      "razaoSocial": "Aurora Exemplo Servicos Financeiros Ltda",
      "nome": "Aurora Exemplo",
      "contatos": [
        {
          "papel": "responsavel_contrato",
          "nome": "Pessoa Exemplo",
          "email": "contato@exemplo.com"
        }
      ],
      "dominio": { "host": "aurora-exemplo.dev.exemplo.com", "tipo": "dev" },
      "configuracao": {
        "fuso": "America/Sao_Paulo",
        "banco": { "codigo": "000", "agenciaPadrao": "0001" },
        "canais": ["web"],
        "produtos": ["extrato", "pix"],
        "limites": { "valorMaximoOperacaoCentavos": 100000 }
      }
    }
  },
  "versaoBaseAlvo": null,
  "nota": "Cadastro de exemplo, dados ficticios"
}
```

Note que não há `situacao` no pedido: o parceiro nasce "em implantação" pela regra (R-01, R-04), não por escolha do formulário.

**Pontos sem decisão neste dicionário:** D-14 (formato do CNPJ), D-15 (onde e como a ficha é guardada), D-16 (tipos de entidade e conferências por tipo), D-17 (rascunho), D-18 (dados dos representantes). Ligam-se às dúvidas do Ajuste 04 no E14 (quem preenche e decide, listas por tipo, onde fica registrado).

#### 4.8.7 Lista base do parceiro: o que exigir e quando (Ajuste 18, cartão P118-PO-AJUSTE-18-CAMPOS-BASE)

**Para que serve.** Diz quais itens o cadastro do parceiro exige, em que momento, e se a exigência é **regra de produto** (a Sinergia decide) ou **obrigação de norma** (vem de lei ou do Banco Central). Usa os campos de 4.8.1 a 4.8.4: **não cria cadastro paralelo** e não coleta dado real nenhum. Itens marcados "novo" ainda não existem em esquema nenhum; são proposta até o Tide responder (D-19).

**Classes:**

- **Rascunho:** o mínimo para enviar o cadastro. O parceiro aprovado nasce "em implantação" (R-01), que é o rascunho dele na prática: existe, mas não vai ao ar nem recebe empresa. O core não guarda rascunho antes do envio (D-17).
- **Ativação:** precisa estar na ficha (4.8.3) antes de pedir a ida ao ar (R-05).
- **Condicional:** só se exige conforme o tipo de entidade ou a atividade do parceiro; **não é campo universal**.
- **Gerado:** o core grava; ninguém declara (4.8.4).

**Natureza:** "produto" = regra da Sinergia, que ela pode mudar; "norma a conferir" = pode ser obrigação legal, mas **ninguém declarou** a norma aplicável ainda (D-20). Nenhum item deste quadro está declarado como obrigatório por regulação.

| Item do pedido                                                                     | Onde fica (4.8)                                                             | Classe           | Natureza         | Observação                                                                                                                       |
| ---------------------------------------------------------------------------------- | --------------------------------------------------------------------------- | ---------------- | ---------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| CNPJ                                                                               | 4.8.1 `cnpj`                                                                | Rascunho         | produto          | aceita o formato só com números e o novo, com letras e números (D-14)                                                            |
| Razão social                                                                       | 4.8.1 `razaoSocial`                                                         | Rascunho         | produto          | —                                                                                                                                |
| Tipo de entidade                                                                   | 4.8.3 `tipoEntidade`                                                        | Ativação         | produto          | lista inicial é a D-16                                                                                                           |
| Endereço da sede                                                                   | **novo**: proposta `enderecoSede` na identidade (4.8.1)                     | Ativação         | produto          | rua, número, complemento, bairro, cidade, UF, CEP; só retaguarda (D-19)                                                          |
| Contato responsável                                                                | 4.8.1 `contatos[]` com papel "responsável pelo contrato"                    | Rascunho         | produto          | é com quem a Sinergia fala; **não** prova poderes (D-08)                                                                         |
| Representantes com prova dos poderes                                               | 4.8.3 `representantes[]`                                                    | Ativação         | norma a conferir | quem responde juridicamente; evidência guardada como **referência**, não o documento (D-18)                                      |
| Finalidade da parceria                                                             | **novo**: proposta `finalidadeParceria` na ficha (4.8.3)                    | Ativação         | produto          | texto curto: para que o parceiro quer o banco (D-19)                                                                             |
| Produtos e operação pretendida                                                     | 4.8.3 `operacaoPretendida`                                                  | Ativação         | produto          | o que o parceiro **pretende** fazer; é diferente de `configuracao.produtos`, que é o que foi **habilitado**                      |
| Volume esperado                                                                    | **novo**: proposta `volumeEsperado` na ficha (4.8.3)                        | Ativação         | produto          | faixa de valor por mês e número de empresas, não número exato (D-19)                                                             |
| Evidência e resultado da avaliação de risco                                        | 4.8.3 `itens[]` (fonte, data, quem conferiu, divergências, decisão, motivo) | Ativação         | produto          | item pendente ou sem decisão recusa a ativação (b3)                                                                              |
| Registro e papéis conforme o tipo (por exemplo, administrador e gestor de um FIDC) | 4.8.3 `verificacoesAdicionais`                                              | **Condicional**  | norma a conferir | só quando o tipo ou a atividade pedir; o que cada tipo exige é a D-16                                                            |
| Domínio, canais e produtos habilitados                                             | 4.8.2                                                                       | Rascunho (envio) | produto          | **configuração operacional**: diz como o parceiro funciona, **não prova idoneidade** e não conta como item da avaliação de risco |
| Situação, pendências, datas, versões, quem registrou a ficha                       | 4.8.4                                                                       | Gerado           | —                | ninguém digita                                                                                                                   |

**Cuidados com o dado (valem para todo o quadro):**

- Coletar só o que está no quadro. Item novo entra por decisão do Tide, não por pedido de tela.
- Documento completo (contrato social, procuração, documento de identidade) **não entra** no cadastro, na trilha, no log técnico nem em exemplo: o cadastro guarda a **referência** de onde está a evidência (D-15). CPF de representante segue a R-21 e a R-09 do SDD-01.
- Exemplos e sementes usam só dado inventado, e o CNPJ fica como marcador (4.8.6).

**Formato do CNPJ (Ajuste 18).** O desenho aceita os dois formatos que a Receita Federal emite: o antigo, só com números, e o novo, com letras e números nas 12 primeiras posições e 2 dígitos verificadores numéricos no fim. O texto é guardado sem máscara e em maiúsculas, e os dois formatos convivem para sempre (CNPJ antigo não é convertido). A regra exata do dígito verificador ainda precisa ser conferida na norma da Receita antes de implementar (D-14). O ajuste do esquema está no SDD-01 (3.1, 3.3 e 4.4).

---

## 5. Regras e invariantes

**Cadastro**

- **R-01.** O parceiro **só nasce** pelo aplicador de `parceiro.cadastrar`, depois das três aprovações (D2, X9; SDD-08 R-15). Não existe rota que crie parceiro direto, nem pelo pacote (divergência com a ADR-002, tabela inicial).
- **R-02.** Id: escolhido no cadastro (a tela sugere o subdomínio), formato do SDD-01, fora de `DOMINIOS_RESERVADOS` e de `plataforma`; **imutável** e **nunca reaproveitado**, nem de excluído. CNPJ: 14 posições com dígito verificador, só com números ou com letras e números (Ajuste 18, SDD-01 3.3.2), imutável; único entre parceiros **não excluídos** (UQ parcial, 3.1). Id, CNPJ e host são conferidos na abertura (para o erro aparecer cedo) e **de novo** na aplicação (SDD-08 R-04, R-14).
- **R-03.** Contatos cadastrais: 1 a 10, **exatamente um** `responsavel_contrato` (proposta; D-08). Mesmo e-mail em outro parceiro é permitido e gera **aviso** na abertura (RN-41), nunca recusa.

**Situação**

- **R-04.** Transições (cada seta é uma solicitação aprovada; qualquer outra: `422 transicao_invalida`):

| De → para                           | Tipo                        | Condições                                                            |
| ----------------------------------- | --------------------------- | -------------------------------------------------------------------- |
| (nada) → `em_implantacao`           | `parceiro.cadastrar`        | R-01, R-02                                                           |
| `em_implantacao` → `ativo`          | `parceiro.situacao.alterar` | **sem pendências** de implantação (R-05)                             |
| `ativo` → `suspenso`                | `parceiro.situacao.alterar` | efeitos do SDD-01 R-06 (sessões caem, domínio vira página sem marca) |
| `suspenso` → `ativo`                | `parceiro.situacao.alterar` | sem pendências; sessões **não** voltam (SDD-01 R-06)                 |
| `ativo` ou `suspenso` → `encerrado` | `parceiro.encerrar`         | R-13                                                                 |
| `em_implantacao` → `excluido`       | `parceiro.excluir`          | R-14                                                                 |
| `encerrado` → `ativo`               | `parceiro.situacao.alterar` | **[aberto] D-06**: recusado até o Tide responder                     |
| `excluido` → qualquer               | —                           | final                                                                |

- **R-05.** **Ativar (go-live)** exige, no momento da aplicação: configuração vigente com `web` em `canais`, pelo menos um host ativo, `marca_id` ligado e `cms.primeira_configuracao` aplicada (uma linha `marca` em 3.4). Faltando qualquer uma, a solicitação vai para `desatualizada` com a lista em `motivo_situacao` (SDD-08 R-14), e a abertura já recusa com `422 implantacao_incompleta` e `detalhes`. A primeira ativação grava `ativado_em`.
- **R-06.** Só `ativo` **atende clientes**: a resolução por host e por id de app (SDD-01 R-02) responde `404 parceiro_indisponivel` para `em_implantacao`, `suspenso`, `encerrado` e `excluido`, com o mesmo corpo e a página **sem marca** (resposta e). Desativar o **último** host ativo de um parceiro `ativo` é recusado (`422 ultimo_dominio`).
- **R-07.** Só parceiro `ativo` recebe **empresa e conta novas** (Onboarding, handoff 4.2: "o parceiro precisa estar cadastrado e ativo"). A rota do SDD-01 `POST /admin/parceiros/{p}/empresas` e a abertura de conta recusam com `422 parceiro_nao_ativo`, lendo o parceiro com `FOR SHARE` (6.1). Leitura de empresas e contas de parceiro suspenso ou encerrado continua, com motivo (SDD-01 R-33).

**Canais, produtos e marca**

- **R-08.** Produtos e canais habilitados são **do core** (o que o parceiro contratou). O CMS só **reduz**: o aplicador de `cms.*` recusa (vira `desatualizada`) proposta que marque como Liberado um recurso de produto não habilitado; o BFF dos clientes protege o recurso de qualquer forma (RN-30). Tirar um produto da configuração vale para o CMS na hora: o recurso some, mesmo que a versão publicada diga Liberado.
- **R-09.** O token do CMS **não** lê CNPJ, razão social, contatos cadastrais, app nem pedido; só `parceiroCmsSchema` (X11: "dados cadastrais e sensíveis ficam só na retaguarda"). Parceiro `excluido` não existe para o CMS (`404`).
- **R-10.** **Ligar a marca** (`PUT /cms/parceiros/{p}/marca`) grava `marca_id` **uma vez**: repetir com o mesmo id devolve `200` sem mudar nada; outro id, `409 marca_ja_vinculada`. Só de `em_implantacao` ou `ativo`. É escrita técnica, sem workflow: não põe nada no ar (só a R-11 põe). Trocar o `marca_id` de um parceiro é [aberto] (D-04).
- **R-11.** **Publicar marca ou conteúdo** é o aplicador de `cms.*` gravar a linha de 3.4 com `versao_cms` e `resumo`. O core confere que `parceiro.marca_id` existe e que o parceiro não está `encerrado`. O que está no ar é **sempre** a linha vigente de 3.4: o BFF dos clientes pede ao CMS aquela versão e confere o resumo. Desfazer (RN-14) é outra solicitação apontando para uma versão anterior.

**Implantação incompleta**

- **R-12.** "Implantação incompleta" (ADR-002, RN-44) **não é situação**: é a pendência `marca_nao_vinculada` de um parceiro `em_implantacao` cujo pedido trouxe marca. O "Tentar de novo" é do BFF da retaguarda, que chama o CMS com a **mesma** `Idempotency-Key` (o id do pedido); o core só mostra a pendência até a R-10 acontecer.

**Encerrar e excluir**

- **R-13.** **Encerrar**: `situacao = 'encerrado'`, `encerrado_em`, na mesma transação os efeitos da suspensão (SDD-01 R-06: sessões caem), CMS em só leitura (R-09), pipeline sem publicação nova (R-31). Domínios, id e CNPJ continuam **reservados** para sempre (SDD-01 R-03; D-07). `confirmacaoNome` tem de ser igual a `parceiro.nome` (H15.5 b), senão `422 confirmacao_nome`. Proposta até o Tide responder (D-06): recusar com `422 parceiro_com_contas_ativas` se alguma conta do parceiro não estiver encerrada (o encerramento de conta é do SDD-03).
- **R-14.** **Excluir** (cadastro por engano, RN-45, H15.6 a): só de `em_implantacao`, com `ativado_em IS NULL`, **sem empresa** e **sem publicação de app**; senão `422 parceiro_com_clientes` (H15.6 b: a tela oferece Encerrar). Exclusão é **lógica** ("nada é apagado"): `situacao = 'excluido'`, `excluido_em`, hosts desativados; some das listas e do CMS; o CNPJ volta a ficar livre (3.1); o id e os hosts não. O pedido de origem continua `convertido`, apontando para o parceiro excluído (R-17). A trilha guarda tudo (H15.6 a: "fica só na auditoria").

**Pedido do Monte seu banco e pacote**

- **R-15.** **Pré-preenchimento** (D5): o BFF da retaguarda lê `GET /admin/comercial/pedidos/{id}/pre-cadastro` (SDD-B2 R-18) e usa os valores como **sugestão** no formulário; nada é criado. Os campos que o pedido não traz (CNPJ, razão social; SDD-B2 B2-02) o gerente comercial digita. O pré-cadastro nunca sobrepõe o que o operador já digitou (regra de tela, para o front).
- **R-16.** **Abrir `parceiro.cadastrar` com `origem.pedidoComercial`**, na mesma transação da abertura: trava o pedido (6.1); exige pedido existente, não anonimizado e em `recebido` (senão `409 pedido_indisponivel` com a situação e, se houver, o número da solicitação ou o parceiro); se veio `origem.resumo` (importação de arquivo), exige igualdade com `pedido_comercial.resumo` (`422 pacote_divergente`); muda o pedido para `em_cadastro` (SDD-B2 R-16). **Na aplicação**: grava `parceiro.pedido_comercial_id` e muda o pedido para `convertido` com o `parceiro_id` (SDD-B2 R-17). **No cancelamento** da solicitação (SDD-08): o pedido volta a `recebido`. Reprovação e `desatualizada` deixam o pedido em `em_cadastro` (a solicitação continua aberta).
- **R-17.** **Parceiro que já existe** (H15.12, RN-43), decidido pelo CNPJ que o operador digita: CNPJ de parceiro `em_implantacao`, `ativo` ou `suspenso` → `409 parceiro_em_uso` com `parceiroId`; a tela oferece "Atualizar este parceiro com o pacote", que abre `parceiro.alterar` **só com os campos que o operador escolheu** (campo a campo, H15.12 c) e `origem.pedidoComercial` (mesmas travas da R-16; na aplicação o pedido vira `convertido` apontando para esse parceiro). CNPJ de `encerrado` → `409 parceiro_encerrado`, bloqueado (H15.12 d). Pedido já `convertido` → a conferência (R-18) mostra quando e em qual parceiro, e nada muda (RN-38). Um pedido convertido nunca volta: a exclusão do parceiro (R-14) deixa o pedido `convertido` apontando para o parceiro excluído (é o que aconteceu; corrige-se com um pedido novo).
- **R-18.** **Importar o arquivo** (ADR-002): o BFF da retaguarda faz os 8 passos de validação do arquivo e chama `GET .../conferencia?resumo=` com `X-Motivo`. O core compara o resumo com o registrado (passo 5 da ADR-002: arquivo editado com resumo recalculado é pego aqui) e devolve a situação do pedido. `confere = false`: o BFF recusa com "O pacote foi alterado ou está corrompido" e nada é criado. Pedido que o core não conhece: `404 pedido_inexistente` ("Pedido desconhecido"). Toda conferência grava trilha (RN-54), inclusive a que não confere.
- **R-19.** A marca do pacote **nunca** é gravada no core por este SDD: ela já está em `pedido_comercial_marca` (SDD-B2) e vai para o CMS como rascunho pelo BFF da retaguarda, **depois** da aprovação do cadastro (ADR-002: core primeiro, CMS depois). Importar nunca publica (RN-42).
- **R-20.** Avisos (não bloqueiam) na abertura de `parceiro.cadastrar` e `parceiro.alterar`, devolvidos em `solicitacaoSchema.avisos`: `email_em_outro_parceiro` (RN-41), `pedido_com_mais_de_30_dias` (RN-41), `produto_desconhecido` (não acontece na v1, porque o pacote não traz produtos; fica para o pacote 1.1).

**Dados pessoais**

- **R-21.** Contatos cadastrais são dado pessoal. Ficam só em `parceiro.contato` e em `solicitacao_rodada.dados`/`antes` (SDD-08 R-20). A trilha grava só os **nomes** dos campos que mudaram (`contatos`), nunca os valores. O CMS e o pipeline nunca os recebem (R-09, R-31). O CNPJ aparece mascarado nas listas e completo só no detalhe.

**App nas lojas**

- **R-22.** Um app **por parceiro e loja** (Q14.12). A configuração vem de `parceiro_app` vigente; o id do parceiro que vai no build é o `parceiro.id` (SDD-01 R-01).
- **R-23.** **Publicável** (`buildParceiroSchema.publicavel`) só quando, ao mesmo tempo: `app` está em `canais`; situação `em_implantacao` ou `ativo`; checklist completo para a loja (os 5 itens com `feito = true`); marca publicada (3.4) para o ícone. A primeira publicação acontece ainda em implantação (handoff, nota de operação 19h28: o trabalho pesado do app vai até o go-live).
- **R-24.** `POST /pipeline/publicacoes` de parceiro ou loja não publicável: `422 app_nao_publicavel` com as pendências em `detalhes`. O mesmo (`parceiro`, `loja`, `versaoApp`, `build`) com a mesma `execucao` devolve a publicação existente (mesmo status e corpo, idempotente); com outra execução, `409 publicacao_existente`.
- **R-25.** **Máquina de situação** da publicação: `gerando → enviado → em_revisao → publicado | rejeitado`; `rejeitado → em_revisao` (reenvio do mesmo build depois de corrigir a ficha); `gerando → rejeitado` (falha da geração ou do envio, com o motivo do pipeline); `enviado → publicado` (Google Play sem revisão manual). `publicado` é final para aquele build. Versão nova é **outra** publicação.
- **R-26.** **Rejeição** (X13): ao aplicar um `rejeitado`, o core grava `motivo_rejeicao` com o texto da loja e a publicação passa a contar em `alertasPendentes` até alguém reconhecer o evento (3.9). Um novo `rejeitado` do mesmo build gera alerta novo. O texto da loja é guardado e devolvido **como texto**; a tela escapa (vem de fora).
- **R-27.** **Checklist** (handoff Q14.12): marcar ou desmarcar um item é escrita operacional **sem workflow**, com `nota` obrigatória e trilha (D-09). Recusado para parceiro sem `parceiro_app` (`422 parceiro_sem_app`) ou encerrado/excluído.
- **R-28.** `bundleId` e `packageName` vigentes são únicos entre parceiros (um app de banco não pode ser publicado com o identificador de outro). Conferido na abertura e na aplicação de `parceiro.app.alterar`; conflito: `409 app_em_uso` / `desatualizada`. Mudar o `bundleId` ou `packageName` de um app que já tem publicação `publicado` é recusado (`422 app_ja_publicado`): nas lojas, isso é outro app.
- **R-29.** **Segredos nunca entram no core** (handoff Q14.12: "guardar com segurança as chaves de assinatura"). `appParceiroSchema` só aceita referência `cofre:<nome>`; qualquer campo com cara de chave (PEM, JSON de conta de serviço) é recusado pelo schema estrito. O core não lê, não valida nem devolve o segredo.
- **R-30.** `link` de evento: só `https` em `appstoreconnect.apple.com`, `play.google.com` e o domínio do provedor do pipeline (`CORE_PIPELINE_HOSTS`, lista por ambiente); outro host: o evento é gravado **sem** o link.
- **R-31.** O token do pipeline só alcança `/core/v1/pipeline/*`; recebe só `buildParceiroSchema` (sem contatos, CNPJ nem `contaTitular`). Parceiro `encerrado`, `suspenso` ou `excluido` não aparece em `pipeline/builds` e não aceita publicação nova; eventos de publicações **já existentes** continuam sendo aceitos (a loja segue respondendo).
- **R-32.** Evento com transição inválida (fora de ordem, repetido com outro id, depois de `publicado`): gravado com `aplicado = false`, resposta `200 { aplicado: false }`, situação inalterada, log técnico `aviso`. Eventos chegam fora de ordem (o pipeline e as lojas são assíncronos); o core não reordena: aplica só o que é transição válida a partir da situação atual.
- **R-33.** Reconhecer um alerta é escrita operacional sem workflow; idempotente por (`publicacao`, `evento_seq`); só para evento `rejeitado`.

---

## 6. Concorrência e idempotência

### 6.1 Travas

| Operação                                        | Trava                                                                                                                                      | Por quê                                                                                                             |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| Aplicadores de `parceiro.*` (SDD-08 6.1)        | `SELECT ... FROM core.parceiro WHERE id = $p FOR UPDATE`                                                                                   | mudanças do mesmo parceiro em série; R-05, R-13, R-14 leem o estado certo                                           |
| Aplicador de `parceiro.cadastrar`               | sem linha para travar: a PK de `parceiro`, a UQ parcial de CNPJ e a PK de `parceiro_dominio` decidem a corrida                             | dois cadastros com o mesmo CNPJ ou host aprovados juntos: um aplica, o outro vira `desatualizada` (SDD-08 T-24)     |
| Abrir solicitação com pedido; aplicar; cancelar | `SELECT ... FROM core.pedido_comercial WHERE id = $x FOR UPDATE` (depois da trava do parceiro, quando houver)                              | dois operadores pré-preenchendo do mesmo pedido: o segundo vê `em_cadastro` e recebe `409 pedido_indisponivel`      |
| Criar empresa ou abrir conta (SDD-01)           | `SELECT ... FROM core.parceiro WHERE id = $p FOR SHARE`                                                                                    | exclusão ou encerramento concorrente: R-07 e R-14 nunca veem empresa nascendo no meio                               |
| Excluir                                         | `FOR UPDATE` no parceiro e conferência `NOT EXISTS (SELECT 1 FROM core.empresa WHERE parceiro_id = $p)`                                    | R-14                                                                                                                |
| Ligar a marca (R-10)                            | `FOR UPDATE` no parceiro                                                                                                                   | dois rascunhos simultâneos no CMS: um liga, o outro recebe o mesmo id ou `409`                                      |
| `parceiro.app.alterar` (R-28)                   | `FOR UPDATE` no parceiro; conferência de unicidade de `bundleId`/`packageName` com `pg_advisory_xact_lock(hashtext('app:' \|\| bundleId))` | não há índice sobre o `jsonb` versionado; a trava consultiva serializa dois parceiros pedindo o mesmo identificador |
| Evento de publicação                            | `SELECT ... FROM core.app_publicacao WHERE id = $x FOR UPDATE`                                                                             | dois eventos simultâneos (pipeline e loja): a máquina de R-25 vê a situação certa                                   |

Ordem das travas, quando há mais de uma: parceiro → pedido → solicitação (SDD-08) → empresa → conta (SDD-01 6.1). Espera, impasse e `503 tente_novamente`: SDD-00 6.1.

### 6.2 Idempotência

- Abrir, decidir, reabrir e cancelar solicitações: SDD-08 6.2.
- Escritas deste SDD com `Idempotency-Key` (SDD-00 6.2), escopos: `cms.marca.ligar`, `admin.app.checklist`, `admin.app.reconhecer`, `pipeline.publicacao.criar`, `pipeline.publicacao.evento`. Na tabela `core.idempotencia`, o `parceiro_id` é o do caminho ou do corpo.
- **Pipeline**: a chave é `execucao` (criar) e `eventoExternoId` (evento). Além da tabela de idempotência, as UQ de 3.7 e 3.8 garantem que repetir não duplica, mesmo se o pipeline trocar a chave por engano.
- **CMS, rascunho do pacote**: a chave da chamada BFF da retaguarda → CMS é o id do pedido (ADR-002), para "Tentar de novo" não criar dois rascunhos (R-12).

---

## 7. Erros

Formato `erroCoreSchema` (SDD-00 7.1). Códigos novos ou com uso novo aqui:

| HTTP | `erro`                       | Mensagem                                                                   | Quando                                            |
| ---- | ---------------------------- | -------------------------------------------------------------------------- | ------------------------------------------------- |
| 400  | `entrada_invalida`           | Confira os dados enviados.                                                 | schema recusou; `X-Parceiro` diferente do caminho |
| 404  | `parceiro_inexistente`       | Parceiro não encontrado.                                                   | id desconhecido; `excluido` no CMS e no pipeline  |
| 404  | `pedido_inexistente`         | Pedido desconhecido.                                                       | R-18 (SDD-B2)                                     |
| 404  | `publicacao_inexistente`     | Publicação não encontrada.                                                 | 4.2, 4.4                                          |
| 409  | `parceiro_em_uso`            | Já existe parceiro com este identificador ou CNPJ.                         | R-02, R-17 (`detalhes`: campo e `parceiroId`)     |
| 409  | `parceiro_encerrado`         | Este CNPJ é de um parceiro encerrado. Só um administrador pode reativá-lo. | R-17                                              |
| 409  | `dominio_em_uso`             | Este endereço já está em uso.                                              | SDD-01 R-03                                       |
| 409  | `pedido_indisponivel`        | Este pedido já está em cadastro ou foi convertido.                         | R-16                                              |
| 409  | `marca_ja_vinculada`         | Este parceiro já tem outra marca ligada.                                   | R-10                                              |
| 409  | `app_em_uso`                 | Este identificador de app já é de outro parceiro.                          | R-28                                              |
| 409  | `publicacao_existente`       | Este build já foi registrado por outra execução.                           | R-24                                              |
| 409  | `alerta_ja_reconhecido`      | Este alerta já foi visto.                                                  | R-33 (só com chave nova)                          |
| 410  | `pedido_anonimizado`         | Este pedido foi anonimizado.                                               | SDD-B2                                            |
| 422  | `transicao_invalida`         | Esta mudança de situação não é permitida.                                  | R-04                                              |
| 422  | `implantacao_incompleta`     | Faltam etapas da implantação.                                              | R-05 (`detalhes`: as pendências)                  |
| 422  | `ultimo_dominio`             | O parceiro ativo precisa de pelo menos um endereço.                        | R-06                                              |
| 422  | `parceiro_nao_ativo`         | O parceiro não está ativo.                                                 | R-07                                              |
| 422  | `parceiro_com_clientes`      | Este parceiro tem empresas ou app publicado. Use Encerrar.                 | R-14                                              |
| 422  | `parceiro_com_contas_ativas` | Encerre as contas do parceiro antes.                                       | R-13 (proposta, D-06)                             |
| 422  | `confirmacao_nome`           | Digite o nome do parceiro para confirmar.                                  | R-13, R-14                                        |
| 422  | `pacote_divergente`          | O pacote foi alterado ou está corrompido.                                  | R-16                                              |
| 422  | `parceiro_sem_app`           | Configure o app do parceiro antes.                                         | R-27                                              |
| 422  | `app_nao_publicavel`         | O app deste parceiro não pode ser publicado agora.                         | R-24 (`detalhes`: pendências)                     |
| 422  | `app_ja_publicado`           | O identificador de um app já publicado não muda.                           | R-28                                              |

As recusas no **aplicador** (SDD-08 R-14) não são erros HTTP: viram `desatualizada` com o texto da coluna "Mensagem" em `motivo_situacao`.

---

## 8. Auditoria e log

### 8.1 Ações da trilha (`core.trilha`, SDD-00 9.2)

| `acao`                                  | Alvo       | `antes` / `depois`                                                        | Ator                               |
| --------------------------------------- | ---------- | ------------------------------------------------------------------------- | ---------------------------------- |
| `parceiro.criar`                        | parceiro   | id, nome, situação, CNPJ **mascarado**; `pedidoComercial`                 | último aprovador; `solicitacao_id` |
| `parceiro.alterar`                      | parceiro   | nomes dos campos; valores só de `nome` e `razaoSocial` (não pessoais)     | idem                               |
| `parceiro.situacao.alterar`             | parceiro   | de → para; `sessoesEncerradas` (SDD-01)                                   | idem                               |
| `parceiro.encerrar`, `parceiro.excluir` | parceiro   | de → para; `sessoesEncerradas`                                            | idem                               |
| `parceiro.configuracao.alterar`         | parceiro   | SDD-00 8                                                                  | idem                               |
| `parceiro.marca.ligar`                  | parceiro   | `marcaId`                                                                 | `operador:` do CMS                 |
| `parceiro.publicacao_cms`               | parceiro   | área, seção, `versaoCms`, resumo                                          | último aprovador                   |
| `parceiro.app.alterar`                  | parceiro   | nomes dos campos; identificadores (não são pessoais)                      | último aprovador                   |
| `parceiro.app.checklist`                | parceiro   | loja, item, feito                                                         | `operador:`                        |
| `app.publicacao.criar`                  | publicação | loja, versão, build, execução                                             | `sistema:pipeline`                 |
| `app.publicacao.situacao`               | publicação | de → para; motivo **só** em `rejeitado` (texto da loja, sem dado pessoal) | `sistema:pipeline`                 |
| `app.publicacao.reconhecer`             | publicação | `eventoSeq`                                                               | `operador:`                        |
| `comercial.pedido.situacao`             | pedido     | de → para; `parceiroId` (SDD-B2 8.1)                                      | aprovador ou abridor               |
| `comercial.pacote.conferir`             | pedido     | `confere`, situação (RN-54)                                               | `operador:` com motivo             |

`parceiro_id` da linha: o do parceiro (em `parceiro.criar`, já o novo). Evento com `aplicado = false` **não** vai para a trilha (é ruído do assíncrono); vai para o log técnico. O "Histórico" do parceiro na retaguarda lê a trilha por `parceiro_id` e as rodadas das solicitações (SDD-08) por `alvo_chave`; a tela de Logs geral é do SDD-10.

### 8.2 Log técnico

SDD-00 9.4. Proibido: contatos (nome, e-mail, telefone), CNPJ completo, conteúdo do pacote, referência de cofre (`cofre:...`) e qualquer cabeçalho de autorização. Pode: `parceiro`, `publicacao`, `loja`, `situacao`, `aplicado`. Nível `aviso` para evento não aplicado (R-32) e para conferência de pacote que não confere; nível `erro` quando o BFF dos clientes acusa resumo de marca diferente do aprovado (4.7).

---

## 9. Casos de teste

"[PG]" exige Postgres. Semente de teste: papéis e operadores fictícios do SDD-08 (`op-gerente`, `op-dir-comercial`, `op-dir-comercial-2`, `op-dir-operacional`, `op-ceo`); parceiro `boreal` `ativo` com marca publicada; pedido `ped_A` (com marca) e `ped_B` (sem marca) em `recebido` (SDD-B2). "Aprovar tudo" = as caixinhas do fluxo semente marcadas por pessoas distintas.

### Cadastro e workflow

- **T-01.** **Dado** o gerente comercial, **quando** abre `parceiro.cadastrar` para `aurora` com CNPJ válido, host `aurora.localhost`, canais `['web']` e um responsável pelo contrato, **então** `201` com três caixinhas e **nenhum** parceiro `aurora` existe ainda (R-01).
- **T-02.** **Dado** T-01, **quando** os três aprovam, **então** `aurora` existe em `em_implantacao`, com o host `dev`, configuração versão 1, `criado_por_solicitacao` preenchido, e a trilha tem `parceiro.criar` com o último aprovador e o CNPJ mascarado.
- **T-03.** **Dado** `aurora` em implantação, **quando** o BFF resolve `aurora.localhost`, **então** `404 parceiro_indisponivel` com o mesmo corpo de um host inexistente (R-06).
- **T-04.** **Dado** ids `api`, `plataforma`, `Aurora`, `a`, **quando** abre `parceiro.cadastrar`, **então** `400 entrada_invalida` com o campo `id`.
- **T-05.** **Dado** o CNPJ de `boreal`, **quando** abre cadastro com ele, **então** `409 parceiro_em_uso` com `parceiroId: 'boreal'` (R-17).
- **T-06.** **Dado** dois cadastros pendentes com o mesmo CNPJ e ids diferentes, **quando** os dois são aprovados, **então** o primeiro aplica e o segundo fica `desatualizada` com "Já existe parceiro com este identificador ou CNPJ." [PG] com aprovações em duas conexões.
- **T-07.** **Dado** contatos sem `responsavel_contrato` ou com dois, **quando** abre, **então** `400` com o campo `contatos`.
- **T-08.** **Dado** `GET /admin/parceiros/disponibilidade?id=boreal&host=api.localhost&cnpj=<inválido>`, **então** `{ id: 'ocupado', host: 'reservado', cnpj: 'invalido', sugestoes: [...] }`, e cada sugestão passa na disponibilidade.

### Situação

- **T-09.** **Dado** `aurora` em implantação sem marca ligada, **quando** abre `parceiro.situacao.alterar` para `ativo`, **então** `422 implantacao_incompleta` com `marca_nao_vinculada` e `primeira_configuracao_pendente` em `detalhes`.
- **T-10.** **Dado** `aurora` com marca ligada e `cms.primeira_configuracao` aplicada, **quando** a ativação é aprovada, **então** `ativo`, `ativado_em` preenchido, e `aurora.localhost` resolve `200`.
- **T-11.** **Dado** a ativação aberta com tudo certo e, antes da aprovação, o único host desativado por outra solicitação aprovada, **quando** o DC aprova a ativação, **então** `desatualizada` com "Faltam etapas da implantação." (R-05, SDD-08 R-14).
- **T-12.** **Dado** `boreal` ativo com 2 sessões, **quando** a suspensão é aprovada, **então** sessões encerradas (SDD-01 T-39); **quando** a reativação é aprovada, **então** `ativo` e `ativado_em` **não** muda.
- **T-13.** **Dado** `boreal` ativo, **quando** abre `parceiro.excluir`, **então** `422 transicao_invalida`; **dado** `aurora` em implantação com uma empresa, **então** `422 parceiro_com_clientes` (R-14).
- **T-14.** **Dado** `aurora` em implantação sem empresa, **quando** a exclusão é aprovada com `confirmacaoNome` certo, **então** `excluido`, hosts desativados, `aurora` some de `GET /admin/parceiros` (padrão) e do CMS (`404`); **quando** se cadastra outro parceiro com o mesmo CNPJ, **então** é aceito; **com** o id `aurora` ou o host `aurora.localhost`, **então** `409`.
- **T-15.** **Dado** `confirmacaoNome` diferente do nome, **quando** abre encerrar ou excluir, **então** `422 confirmacao_nome`.
- **T-16.** **Dado** `boreal` com uma conta ativa, **quando** abre `parceiro.encerrar`, **então** `422 parceiro_com_contas_ativas` (proposta, D-06); **sem** contas ativas, **quando** aprovado, **então** `encerrado`, sessões caem, CMS vê `somenteLeitura: true`, `pipeline/builds` não lista `boreal`, e um cadastro com o CNPJ de `boreal` dá `409 parceiro_encerrado`.
- **T-17.** **Dado** `boreal` encerrado, **quando** abre reativação, **então** `422 transicao_invalida` (D-06).
- **T-18.** **Dado** `aurora` em implantação, **quando** a retaguarda cria empresa, **então** `422 parceiro_nao_ativo` (R-07); **dado** a exclusão de `aurora` e a criação de empresa ao mesmo tempo, **então** ou a empresa é criada e a exclusão vira `desatualizada`, ou a exclusão aplica e a empresa dá `422`, nunca os dois. [PG]
- **T-19.** **Dado** suspensão e encerramento de `boreal` abertos um depois do outro, **quando** o segundo é aberto, **então** `409 solicitacao_aberta_no_alvo` (mesma `alvo_chave`, 4.5).

### Pedido e pacote

- **T-20.** **Dado** `ped_A` em `recebido`, **quando** abre `parceiro.cadastrar` com `origem.pedidoComercial = ped_A`, **então** o pedido fica `em_cadastro`; **quando** os três aprovam, **então** o pedido fica `convertido` com `parceiro_id` e `parceiro.pedido_comercial_id = ped_A`, na mesma transação.
- **T-21.** **Dado** T-20 antes da aprovação, **quando** outro operador abre cadastro com `ped_A`, **então** `409 pedido_indisponivel` com o número da solicitação aberta.
- **T-22.** **Dado** a solicitação de T-20 cancelada, **então** `ped_A` volta a `recebido`; **dado** reprovada, **então** continua `em_cadastro`.
- **T-23.** **Dado** `ped_A` com resumo R, **quando** a conferência recebe R, **então** `confere: true`; **quando** recebe outro resumo válido, **então** `confere: false` e trilha `comercial.pacote.conferir` com `confere: false`.
- **T-24.** **Dado** abertura com `origem.resumo` diferente do registrado, **então** `422 pacote_divergente` e o pedido continua `recebido`.
- **T-25.** **Dado** `ped_A` convertido, **quando** conferido de novo, **então** `parceiroId` e `convertidoEm` preenchidos (RN-38), e abrir cadastro com ele dá `409 pedido_indisponivel`.
- **T-26.** **Dado** um pedido anonimizado, **quando** conferido ou usado como origem, **então** `410 pedido_anonimizado`; **dado** um id inventado, **então** `404 pedido_inexistente`.
- **T-27.** **Dado** `ped_B` e o CNPJ de `boreal` digitado, **quando** abre cadastro, **então** `409 parceiro_em_uso`; **quando** abre `parceiro.alterar` de `boreal` só com `contatos` e `origem.pedidoComercial = ped_B` e o DC aprova, **então** só os contatos mudam e `ped_B` fica `convertido` apontando para `boreal` (H15.12 c).
- **T-28.** **Dado** um parceiro excluído que veio de `ped_A`, **quando** conferido, **então** o pedido continua `convertido` apontando para ele (R-17).
- **T-29.** **Dado** o mesmo e-mail de contato em `boreal`, **quando** abre cadastro, **então** `201` com aviso `email_em_outro_parceiro`.

### CMS e marca

- **T-30.** **Dado** o token do CMS, **quando** lê `GET /cms/parceiros/boreal`, **então** a resposta não tem `cnpj`, `razaoSocial` nem `contatos` (varredura das chaves e dos valores da semente); **quando** chama qualquer `/admin/parceiros...`, **então** `401`.
- **T-31.** **Dado** `aurora` sem marca, **quando** o CMS liga `m-aurora-0001` duas vezes, **então** `200` nas duas e uma linha de trilha; **com** outro id, `409 marca_ja_vinculada`.
- **T-32.** **Dado** `cms.marca.alterar` de `boreal` com `versaoCms = v7` e resumo S aprovada, **então** a vigente de `marca` é `v7` e `parceiroPublicoSchema.marca` traz `{ versaoCms: 'v7', resumo: S }`; uma `cms.marca.alterar` reprovada não muda a vigente.
- **T-33.** **Dado** `produtos` sem `cartoes` na configuração, **quando** uma `cms.conteudo.alterar` marca o recurso Cartões como Liberado e é aprovada, **então** `desatualizada` (R-08).
- **T-34.** **Dado** o BFF dos clientes recebendo do CMS um conteúdo cujo resumo ≠ S, **então** usa a marca vazia e registra `erro` (4.7).

### App nas lojas

- **T-35.** **Dado** `boreal` com `canais = ['web']`, **quando** o pipeline lê `builds/boreal`, **então** `publicavel: false` com `canal_app_desligado`; **quando** tenta publicar, **então** `422 app_nao_publicavel`.
- **T-36.** **Dado** `parceiro.app.alterar` com `ios.assinatura = '-----BEGIN PRIVATE KEY-----...'`, **então** `400 entrada_invalida`; com `cofre:boreal-ios`, aceita (R-29). E `pipeline/builds` nunca devolve `contaTitular` nem contatos.
- **T-37.** **Dado** `boreal` com `bundleId = br.com.boreal.app`, **quando** `aurora` pede o mesmo, **então** `409 app_em_uso`; dois pedidos simultâneos do mesmo identificador para parceiros diferentes: só um aplica. [PG]
- **T-38.** **Dado** o checklist da App Store completo, canal `app`, marca publicada, **quando** o pipeline registra `1.4.0 (52)` com a execução E1 duas vezes, **então** uma publicação `gerando` e a mesma resposta; com a execução E2, `409 publicacao_existente`.
- **T-39.** **Dado** a publicação P, **quando** chegam `enviado`, `em_revisao`, `rejeitado` (motivo "Guideline 4.2"), **então** P fica `rejeitado` com o motivo, `alertasPendentes = 1` e `porSituacao.rejeitado = 1`; **quando** um operador reconhece, **então** `alertasPendentes = 0` para todos.
- **T-40.** **Dado** P `publicado`, **quando** chega `em_revisao` atrasado, **então** `200 { aplicado: false }`, P continua `publicado`, o evento fica guardado e não há linha nova na trilha.
- **T-41.** **Dado** o mesmo `eventoExternoId` duas vezes, **então** um só evento gravado.
- **T-42.** **Dado** P rejeitado e reenviado (`em_revisao`) e rejeitado de novo, **então** dois alertas no histórico e `alertasPendentes = 1` até reconhecer o segundo.
- **T-43.** **Dado** o evento com `link = https://evil.example/x`, **então** o evento é gravado sem link (R-30).
- **T-44.** **Dado** `boreal` encerrado com P `em_revisao`, **quando** chega `publicado`, **então** é aplicado (R-31); **quando** o pipeline tenta publicação nova, **então** `422 app_nao_publicavel`.
- **T-45.** **Dado** `GET /admin/apps/publicacoes?visao=atual`, com `boreal` tendo 3 publicações na App Store e 1 no Google Play, **então** 2 linhas, cada uma a mais recente da loja.
- **T-46.** **Dado** um app com publicação `publicado`, **quando** `parceiro.app.alterar` muda o `bundleId`, **então** `422 app_ja_publicado`.
- **T-47.** **Dado** o checklist marcado sem `nota`, **então** `400`; **com** nota, `201` e trilha `parceiro.app.checklist`.

### Plataforma

- **T-48.** **Dado** qualquer teste desta suíte, **quando** a trilha e o log técnico são varridos pelos nomes, e-mails e telefones dos contatos, pelo CNPJ completo e pelas referências `cofre:`, **então** nada aparece (R-21, 8.2).
- **T-49.** **Dado** `rotasCoreV1`, **quando** o teste lista as escritas, **então** nenhuma grava `parceiro`, `parceiro_configuracao`, `parceiro_dominio`, `parceiro_app` ou `parceiro_publicacao_cms` fora dos aplicadores (SDD-08 R-15), exceto `PUT /cms/parceiros/{p}/marca` (só `marca_id`).
- **T-50.** [PG] **Dado** o papel `core_app`, **quando** tenta `DELETE` em qualquer tabela deste SDD ou `UPDATE` em `parceiro.cnpj`, `parceiro_app`, `app_publicacao_evento`, **então** `permission denied`.
- **T-51.** **Dado** o token do pipeline, **quando** chama `/admin/*` ou `/cms/*`, **então** `401`; **dado** o token da retaguarda em `/pipeline/*`, **então** `401`.

---

## 10. Migração do que o core simulado já faz

### 10.1 Hoje

| Peça                             | O que faz hoje                                                                                | Vai para                                                                                                                                                                                |
| -------------------------------- | --------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/core/src`                  | contas, lançamentos, boletos, semente; **nenhum** parceiro (nem a palavra aparece em `apps/`) | tudo deste SDD é novo; não há dado a converter                                                                                                                                          |
| Semente do SDD-01 (10.2)         | parceiros `demo`, `aurora`, `boreal` criados direto, `ativo`                                  | ganham contatos fictícios, configuração versão 1, `criado_por_solicitacao` nulo (semente), marca ligada e publicada em `boreal`                                                         |
| `apps/cms/src/servidor.ts`       | `POST`/`PUT /api/cms/marcas` gravam a marca direto, sem parceiro                              | marca por parceiro, versão imutável, `PUT /core/v1/cms/parceiros/{p}/marca` e abertura de `cms.*` (SDD do CMS, SDD-08 W4)                                                               |
| `apps/retaguarda/src/admin.ts`   | chama `/core/admin/*` direto; sem cadastro de parceiro                                        | Parametrizações pelo BFF da retaguarda (ADR-002 BACK-2)                                                                                                                                 |
| `apps/app/app.json` e `eas.json` | um app só, "Conta PJ", `br.com.contapj.app`, perfis `preview` e `production`                  | `app.config.ts` lê `buildParceiroSchema` do parceiro do build (`APP_PARCEIRO` no ambiente do EAS); um perfil por parceiro gerado pelo pipeline; o app de hoje vira o do parceiro `demo` |
| Pedido do Monte seu banco        | SDD-B2 (C1 a C4)                                                                              | esta migração só usa o pedido já registrado                                                                                                                                             |

### 10.2 Etapas

Cada etapa é um cartão, entra na `develop` com `npm run check` verde e não muda o que o IB mostra hoje no `localhost` (parceiro `demo`).

| Etapa   | O quê                                                                                                                                                                                       | Quem                  | Depende de                                    | Pronto quando                                                          |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- | --------------------------------------------- | ---------------------------------------------------------------------- |
| **PA0** | Contratos de 4.6 (`core-parceiro.ts`), tipos novos em `tipoMudancaSchema`, códigos de erro, rotas em `rotasCoreV1`, OpenAPI regerado                                                        | arquiteto             | SDD-01 I0, SDD-08 W0                          | testes do pacote e de deriva verdes                                    |
| **PA1** | Core em arquivo: colunas de 3.1, situações e R-04 a R-07, aplicadores reais de `parceiro.*` (inclusive os três novos), disponibilidade, leitura admin e CMS, ligação de marca, ponteiro 3.4 | backend               | SDD-01 I1, SDD-08 W1                          | T-01 a T-19, T-30 a T-33, T-49 verdes                                  |
| **PA2** | Pedido: travas e transições de R-15 a R-18, conferência                                                                                                                                     | backend               | SDD-B2 C1, PA1                                | T-20 a T-29 verdes                                                     |
| **PA3** | App: tabelas 3.5 a 3.9, rotas de 4.2 (app) e 4.4, token do pipeline                                                                                                                         | backend               | PA1                                           | T-35 a T-47, T-51 verdes                                               |
| **PA4** | Migração `0009_parceiro.sql` (colunas, `CHECK`, UQ parcial, tabelas, privilégios 3.11, política `core_app_tudo`, catálogo do SDD-08) e repositório Postgres                                 | backend               | SDD-00 F2, PA1 a PA3                          | a suíte roda em arquivo e em Postgres; T-06, T-18, T-37, T-50 verdes   |
| **PA5** | BFF da retaguarda e telas de Parametrizações (lista, cadastro com disponibilidade, pré-preencher, importar, situação, aba App nas lojas), cartão do Dashboard e sino                        | backend e web         | PA2, PA3, BFF da retaguarda                   | critérios de H14.1, H15.4 a H15.6, H15.10 a H15.12, X13 vistos na tela |
| **PA6** | Pipeline: `app.config.ts` por parceiro, leitura de `builds`, registro de publicações e eventos; tarefa que lê as lojas                                                                      | devops e front-mobile | PA3; ok do Tide para `.github/` e credenciais | um app de teste publicado em faixa interna com status no painel        |

**Como voltar atrás.** PA0 a PA4 só acrescentam (a semente do SDD-01 continua valendo). Se o painel de apps não for usado, PA3 fica sem chamador e não atrapalha nada. Os aplicadores reais podem voltar aos falsos do SDD-08 W1 sem perder solicitações.

### 10.3 O que cada um muda

- **Backend (core):** PA1 a PA4. **BFF da retaguarda:** PA5. **BFF dos clientes:** ler `marca.versaoCms` e conferir o resumo (4.7); só `ativo` resolve (já é o 404 do SDD-01).
- **Front-web (retaguarda):** telas de PA5, sempre em tema claro (X6), como prévia até o design (handoff, telas [Prévia]).
- **CMS:** listar pelo core, ligar marca, abrir `cms.*` com versão imutável.
- **Front-mobile:** PA6. **IB:** nada.

---

## 11. Dúvidas em aberto

Nenhuma bloqueia PA0 a PA4. Até o Tide responder, os devs seguem a recomendação.

- **D-01 [aberto] Situação logo depois da aprovação do cadastro.** O handoff (4.8, passo 6, jornada em prévia) diz "Aprovado: parceiro ativo; aparece no Onboarding; o domínio passa a responder"; o E15 (RN-42, RN-45, proposta do PM) diz "Em implantação"; o H14.1 b diz "Ativo". **Recomendação:** `em_implantacao` até a ativação (R-04, R-05), porque o banco não deve ir ao ar sem a marca aprovada nem receber empresas antes. A ativação é uma solicitação do dia a dia (diretor comercial). Se o Tide preferir "ativo na aprovação", basta o aplicador de `parceiro.cadastrar` gravar `ativo` e a primeira configuração do CMS virar pré-requisito do cadastro.
- **D-02 [aberto] A ativação (go-live) é "entrada do parceiro novo" (três aprovadores) ou dia a dia?** A D2 só fala em três "na entrada". **Recomendação:** dia a dia (diretor comercial): o cadastro e a primeira configuração do CMS já passaram pelos três (SDD-08 D-07). Mudar é só o fluxo de `parceiro.situacao.alterar`, ou um tipo próprio `parceiro.ativar` se o Tide quiser fluxos diferentes para ativar e suspender.
- **D-03 [aberto] Nome do parceiro: cadastral × exibido.** O SDD-01 tem `parceiro.nome` ("nome de exibição"), a marca do CMS tem `nome` e a RN-21 trata o nome do banco como item sensível da marca. **Recomendação:** `parceiro.nome` = nome fantasia cadastral (retaguarda, listas internas, confirmação por digitação); nome exibido no banco = marca (CMS). O `parceiroPublicoSchema.nome` passa a ser usado só como reserva quando o parceiro não tem marca.
- **D-04 [aberto] Onde mora a marca e o conteúdo aprovados.** X11 diz que o CMS edita "esse mesmo cadastro"; a ADR-002 diz que o CMS é dono da marca por id; o SDD-08 propôs a marca inteira em `solicitacao_rodada.dados`. **Recomendação:** o CMS guarda o conteúdo em versões imutáveis; a solicitação `cms.*` leva só `{ versaoCms, resumo }`; o core guarda o ponteiro aprovado (3.4). Assim o registro do parceiro é um só, o core decide o que está no ar (RN-24) e não guarda imagens de 2 MB a cada rodada. Ajustar o SDD-08 (4.4) e o SDD do CMS. Trocar o `marca_id` de um parceiro (R-10) fica fora da v1.
- **D-05 [aberto] Quem aprova encerrar e excluir.** RN-45 (proposta do PM) pede "outro Administrador Sinergia"; a D2 diz que o dia a dia é o diretor comercial. **Recomendação:** fluxo semente com **diretor comercial e diretor operacional** para `parceiro.encerrar` (tira um banco do ar de vez) e só diretor comercial para `parceiro.excluir` (cadastro por engano, sem cliente). Como o fluxo é configurável (resposta f), o Tide ajusta sem código.
- **D-06 [aberto] Encerrar com contas ativas, e reativar encerrado.** Nenhuma fonte diz o que acontece com as contas dos clientes de um parceiro encerrado, e o E15 diz que "só um Administrador Sinergia reativa" sem dizer como. **Recomendação:** encerrar só depois de todas as contas encerradas (R-13, SDD-03); reativar encerrado fica proibido na v1 (T-17) e, se o Tide quiser, vira o tipo `parceiro.reativar` com os três aprovadores da entrada.
- **D-07 [aberto] Subdomínio de parceiro encerrado.** RN-33 (proposta do PM) reserva por 90 dias; o SDD-01 nunca reaproveita. **Recomendação:** nunca reaproveitar (SDD-01 R-03): um endereço que já foi de um banco não deve abrir outro banco (risco de golpe com links antigos). Custo: o nome fica preso para sempre.
- **D-08 [aberto] Contatos obrigatórios do parceiro.** O handoff diz "contatos" sem detalhar. **Recomendação:** pelo menos o responsável pelo contrato (um só), e até 10 contatos com papel (comercial, financeiro, técnico, operação). Os contatos exibidos ao cliente final são outra coisa (CMS).
- **D-09 [aberto] Checklist das contas de desenvolvedor passa pelo workflow?** A D2 diz "qualquer troca" no dia a dia, mas o checklist é registro de fato (a conta foi criada, o acesso foi dado), não mudança do cadastro. **Recomendação:** sem workflow, com nota e trilha (R-27); os **identificadores** do app, que mudam o que é publicado, passam pelo workflow (`parceiro.app.alterar`). Liga-se à D-02 do SDD-08.
- **D-10 [aberto] Padrões que a conta herda do parceiro** (handoff 4.2 passo 6 e 4.8 passo 4: perfil de tarifa, limite de aprovação, modelos de conta). **Recomendação:** fora deste SDD; quando o Tide decidir, entram como campos novos de `configuracaoParceiroSchema` (versão do schema sobe, padrão definido), usados pelo Onboarding (SDD-03). **Tarifário: decidido** (Ajuste 07, decisão do Tide de 19/12/2026; cartão P107-PO-AJUSTE-07-TARIFARIO-PADRAO; H19.3): a conta nova recebe o tarifário padrão vigente do parceiro e guarda a versão aplicada; mudar o padrão não muda conta existente; mudança numa conta é pedido explícito, com vigência e histórico (SDD-03, C-43 a C-46). Usa o campo que já existe (`tarifas.perfilPadrao`, SDD-03 4.3); este SDD não ganha campo novo. **Seguem em aberto** limite de aprovação e modelos de conta (dúvida para o Tide, SDD-03 D3-18 a), com a mesma recomendação acima. Permissões e alçadas do usuário não são herdadas do parceiro: ficam no vínculo.
- **D-11 [aberto] Pipeline de publicação e credenciais.** O core precisa de um terceiro chamador externo (`CORE_TOKEN_PIPELINE`) e o pipeline precisa das credenciais das lojas de cada parceiro (conta própria do parceiro, Q14.12). **Recomendação:** token próprio limitado a `/pipeline/*` (R-31); credenciais e chaves de assinatura só no cofre do provedor de CI/EAS, referenciadas por `cofre:<nome>` (R-29); o core nunca chama as lojas. Mexe em `.github/` e em segredos: decisão do Tide e cartão de devops.
- **D-12 [aberto] Alerta de rejeição: sino de quem e e-mail.** O handoff aceitou o sino e deixou o e-mail como proposta. **Recomendação:** o alerta vale para todos os operadores com Parametrizações › Visualizar e sai quando qualquer um reconhece (3.9); e-mail para o time de operação fica para quando houver o serviço de aviso (o mesmo do SDD-08 D-10).
- **D-13 [aberto] O canal "app" antes de o app existir** (RN-31: "Em preparação"). **Recomendação:** `app` em `canais` liga o login pelo app (`X-Canal: app`) e a publicação; enquanto o app do parceiro não está `publicado` em nenhuma loja, a retaguarda e o CMS mostram "Em preparação" (derivado do painel, sem campo novo).

Dúvidas do dicionário de campos (4.8; Ajuste 16, cartão P116-PO-AJUSTE-16-DICIONARIO-PARCEIRO). São **dúvidas para o Tide**; até a resposta, nada muda nos esquemas.

- **D-14 [aberto] Formato do CNPJ.** O esquema atual (`cnpjSchema`, SDD-01 4.4), a regra R-02 e a seção 3.1 aceitam só **14 números**. A Receita Federal anunciou o **CNPJ com letras e números** para inscrições novas; este dicionário **não fixa** a regra antiga nem a nova sem consultar a especificação vigente da Receita. **Recomendação:** antes de implementar o cadastro, alguém confere a norma em vigor da Receita (formato, cálculo do dígito verificador, data de início) e o SDD-01 ajusta o `cnpjSchema` (guardar como texto, sem máscara, em maiúsculas), num cartão próprio do arquiteto. Você autoriza essa conferência e a mudança no SDD-01?
  **Atualização do Ajuste 18 (cartão P118-PO-AJUSTE-18-CAMPOS-BASE):** o Tide pediu que o desenho aceite o CNPJ só com números e o com letras e números, conforme a Receita (a Receita informou a geração do primeiro CNPJ com letras em julho de 2026). O SDD-01 já foi ajustado no desenho (3.1, 3.3 e 4.4: 12 posições de letras maiúsculas ou números e 2 dígitos verificadores numéricos). **Continua aberto:** conferir na norma da Receita a conta exata do dígito verificador com letras antes de implementar, e quem faz essa conferência. **Recomendação:** o arquiteto confere na especificação técnica publicada pela Receita e escreve os casos de teste com exemplos oficiais da Receita, no cartão que mudar `packages/contratos`.
- **D-15 [aberto] Onde e como a ficha de risco é guardada.** A ficha do Ajuste 04 ainda não tem esquema nem tabela; os nomes de 4.8.3 são sugestão. **Recomendação:** registro próprio da ficha, **só inclusão** (corrigir = registrar de novo, nada é apagado), ligado ao parceiro e mostrado na solicitação de ativação ao aprovador; o core grava quem lançou e quando, e a pessoa digita quem conferiu e em que data. Anexos de documentos ficam fora da v1: a ficha guarda a **referência** de onde está a evidência. Depende das três dúvidas do Ajuste 04 no E14 (quem preenche e decide, listas por tipo, onde fica registrado). Confirma?
- **D-16 [aberto] Tipos de entidade e conferências por tipo.** O pedido manda **não fechar** a lista regulatória por tipo sem validação. **Recomendação:** o campo "tipo de entidade" começa com uma lista curta de exemplos (FIDC, securitizadora) mais "outro, descrever", e as conferências extras de cada tipo ficam como texto livre até o jurídico e o compliance da Sinergia dizerem o que cada tipo exige. Quais tipos você quer na lista inicial?
- **D-17 [aberto] Rascunho do cadastro.** O core não guarda rascunho de cadastro de parceiro: o que existe é a solicitação enviada. **Recomendação:** na v1, sem rascunho guardado no core; a obrigatoriedade vale a partir do envio, e o formulário só pode guardar o que está sendo digitado na própria tela. Se você quiser retomar um cadastro pela metade outro dia, isso vira uma história nova. Confirma?
- **D-18 [aberto] Dados dos representantes na ficha.** A ficha pede "representantes e poderes"; o documento da pessoa (CPF) é dado pessoal. **Recomendação:** guardar nome, CPF, poderes e a referência da evidência, só para a Sinergia, com o mesmo cuidado dos contatos (R-21: nunca vai para o CMS, o pipeline ou a trilha com valor). Representantes **não** são os contatos cadastrais (4.8.1): um é quem responde juridicamente, o outro é com quem a Sinergia conversa. Confirma que o CPF do representante é necessário?

Dúvidas da lista base do parceiro (4.8.7; Ajuste 18, cartão P118-PO-AJUSTE-18-CAMPOS-BASE). São **dúvidas para o Tide**; até a resposta, nada muda nos esquemas.

- **D-19 [aberto] Itens novos: endereço da sede, finalidade da parceria e volume esperado.** O pedido lista os três; nenhum existe hoje no cadastro nem na ficha. **Recomendação:** o endereço da sede entra na identidade do parceiro (4.8.1, só retaguarda, muda por `parceiro.alterar`); finalidade e volume esperado entram na ficha de risco (4.8.3), porque são do momento da avaliação e podem ser revistos numa nova ficha. Volume como **faixa** (por exemplo, até R$ 1 milhão por mês, de 1 a 10 milhões, acima de 10 milhões) e número de empresas esperado, para não pedir um número que ninguém sabe ao certo. Os três são exigidos para a ativação, não para o envio do cadastro. Confirma o lugar e as faixas?
- **D-20 [aberto] O que é norma e o que é regra da Sinergia no cadastro do parceiro.** O parceiro **não é o titular** de conta nenhuma: as normas de abertura de conta do pedido (Resolução CMN 4.753, conta de depósitos; Resolução BCB 96, conta de pagamento) tratam do titular da conta, que é a empresa (SDD-01, 3.3.1). O que se exige do parceiro tende a vir da política de prevenção à lavagem de dinheiro de quem provê a conta e do contrato com ele, e de regras próprias do tipo de entidade (por exemplo, administrador e gestor de um FIDC). **Nada disso foi conferido.** **Recomendação:** tratar todo o quadro de 4.8.7 como regra de produto até o jurídico e quem cuida da conformidade dizerem, item por item, qual norma se aplica, com a evidência (trecho da norma) e a data da conferência. Depende de quem provê a conta (SDD-01, D-18). Quem faz essa conferência?
