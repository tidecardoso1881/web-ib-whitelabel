# SDD-B4 · BFF do CMS

**Situação:** proposta do arquiteto, para os devs de backend · **Data:** 19/12/2026 · **Cartão:** P61-SDD-B4 · **Depende de:** [SDD-00](SDD-00-fundacao.md) (fundação), SDD-01 (parceiro, domínio), SDD-08 (workflow de aprovação, branch `docs/sdd-08-workflow-aprovacao`), SDD-09 (parceiro e Parametrizações, branch `docs/sdd-09-parceiro-parametrizacoes`) · **Conversa com:** SDD-B1 (BFF do IB, lê a marca publicada), SDD-B2 (BFF do Comercial, marca da vitrine e pedido) e o SDD do BFF da retaguarda (identidade dos operadores, botão do CMS).

Este documento diz como funciona o **CMS da Sinergia** do lado do servidor: o **BFF do CMS** (a porta que as telas do CMS usam), o **login** do operador, inclusive o **SSO** a partir da retaguarda, o **Novo parceiro** (assistente em passos travados), a **Base de parceiros** (abas editáveis com prévia pequena), o **rascunho**, as **versões imutáveis**, as **imagens** e a **publicação**, que só acontece pelo workflow de aprovação do SDD-08. Usa a fundação do SDD-00, o motor de solicitações do SDD-08 e o cadastro único do SDD-09, e não os repete.

## Fontes e precedência

| Fonte                                                           | O que vale dela aqui                                                                                                                                                                               |
| --------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tide, 18/12 (`LEIA-ME.md` dos anexos)                           | Core em Node com TypeScript; um BFF só para IB web e app (o CMS **não** usa esse BFF: tem o seu, por causa da D4)                                                                                  |
| Handoff **D4** e E15 D4 (Tide)                                  | CMS é **sistema à parte, da Sinergia**, com caminho e **controle de acesso próprios**; na retaguarda há só um botão com **SSO** para quem tem os dois acessos; **o parceiro nunca entra**          |
| Handoff **D1** e E15 D1 (Tide e aceito)                         | Parceiro primeiro. **Novo parceiro**: passos **travados**. **Base de parceiros**: abas editáveis (cada passo vira uma aba) com **prévia pequena do fundo**; sem telas de prévia grandes            |
| Handoff **X11** e seção 1.3 (Tide, 19h20)                       | Cadastro único do parceiro na retaguarda; o CMS **não cria registro próprio** e edita **só marca e conteúdo** (cores, logo, textos, fundo, contatos exibidos no banco)                             |
| Handoff **D2**, **X9**; E14/E15 **resposta f** (19h40)          | Toda troca passa pelo workflow: dia a dia, gerente comercial faz e diretor comercial aprova; parceiro novo, três aprovadores em paralelo; reprovação reabre a mesma solicitação                    |
| E15, RN-04, RN-10 a RN-20, RN-24, RN-25, RN-35, RN-40, RN-47    | Rascunho que não muda o que está no ar, versões imutáveis, desfazer, prévia com a mesma lógica, verificação antes de enviar, regra no servidor, imagens, validador único, auditoria só de inclusão |
| E15, "O que estas decisões mudam" (Tide via D2 e D4)            | Perfis do parceiro **suspensos**; sensível × comum **substituído** pelo workflow; RN-25 vira "reabre a mesma solicitação"                                                                          |
| Tide, 19/12 ("Três decisões do alinhamento dos SDDs do core")   | "CMS não precisa de Token, ele abre com senha porque é interno": o login direto do CMS é **só e-mail e senha**, sem segundo fator (R-30); a trilha de entrada e de recusa continua (8.1)           |
| `gestao-projeto/arquitetura.md` (decisão de 14/12)              | Supabase **pertence ao core** e só o core grava; BFF não guarda dado de negócio; a marca de cada cliente vem do CMS; a tela nunca fala com o core                                                  |
| SDD-00, SDD-08, SDD-09                                          | Tabelas só de inclusão, idempotência, trava, erro, trilha; tipos `cms.*` e `CORE_TOKEN_CMS` (SDD-08 D-03); ponteiro `parceiro_publicacao_cms` e `parceiroCmsSchema` (SDD-09 3.4, 4.3)              |
| `apps/cms/src` e `packages/tema/src/schema.ts` (código de hoje) | Validação de imagem (PNG, JPEG, WebP, SVG seguro, 2 MB), corpo até 8 MB, formato da marca (`brandSchema`)                                                                                          |

**O que este SDD ajusta nos SDDs anteriores** (todos ainda são proposta; vale a coluna da direita):

| Assunto                                 | Antes                                                                                                   | Aqui                                                                                                                                                                                                             |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Onde mora o conteúdo do CMS             | SDD-09 D-04: "o CMS guarda o conteúdo em versões imutáveis"                                             | O conteúdo é do **domínio** CMS, mas fica nas tabelas `core.cms_*` do Supabase, **gravadas só pelo core** (decisão de 14/12). O BFF do CMS não guarda nada (seção 3, D-01)                                       |
| Rascunho da marca do pacote             | SDD-09 R-12, R-19 e 4.7: o BFF da **retaguarda** pede ao CMS o rascunho depois da aprovação do cadastro | O rascunho nasce **dentro do core** quando o CMS abre o Novo parceiro (R-09): copia `pedido_comercial_marca`. A retaguarda não chama o CMS (respeita a D4); "Implantação incompleta" deixa de existir como falha |
| Ligar a marca                           | SDD-09 R-10: `PUT /core/v1/cms/parceiros/{p}/marca { marcaId }`                                         | `POST /core/v1/cms/parceiros/{p}/assistente` grava `marca_id` na mesma transação (mesma regra: uma vez só). A rota do SDD-09 sai do registro                                                                     |
| `PUT /api/cms/marcas/{id}`              | SDD-08 W4: deixa de gravar direto                                                                       | Continua **só para a marca da vitrine** (anônima, SDD-B2). Marca de parceiro nunca passa por ela (R-27)                                                                                                          |
| Conteúdo de `cms.primeira_configuracao` | SDD-08 4.4: `primeiraConfiguracaoCmsSchema` "do SDD do CMS"                                             | `{ itens: [{ secao, versaoCms, resumo }] }` (4.5); o aplicador grava uma linha de `parceiro_publicacao_cms` por item                                                                                             |
| Quem é o ator com o token do CMS        | SDD-08 4.2: `X-Ator` posto pelo CMS                                                                     | O core **tira o ator da sessão** (`X-Sessao-Operador`); `X-Ator`, se vier, tem de ser igual (R-03)                                                                                                               |
| Corpo até 16 KB (SDD-00 4.1)            | todas as rotas                                                                                          | Exceção só para `POST /core/v1/cms/parceiros/{p}/imagens` (3 MB) e para o rascunho (64 KB) (4.1)                                                                                                                 |

---

## 1. Objetivo e escopo

### Objetivo

Dar à equipe comercial da Sinergia um console **separado da retaguarda** onde ela prepara a marca e o conteúdo do banco de cada parceiro **sem nunca pôr nada no ar sozinha**: tudo vira rascunho, o rascunho vira uma versão imutável, a versão vira uma solicitação do workflow e só entra no ar quando o último aprovador marca a caixinha. Quem entra no CMS não precisa ter acesso à retaguarda, e quem tem os dois entra no CMS pelo botão da retaguarda sem digitar senha de novo.

### Caminho

```mermaid
sequenceDiagram
  participant R as Retaguarda (tela)
  participant BR as BFF da retaguarda
  participant T as Telas do CMS
  participant B as BFF do CMS
  participant K as Core
  participant I as BFF do IB
  R->>BR: clique em "CMS"
  BR->>K: POST /core/v1/admin/cms/sso (token R)
  K-->>BR: ticket (60 s, uso único)
  BR-->>R: formulário que se envia sozinho
  R->>B: POST /api/cms/sso/entrar { ticket }
  B->>K: POST /core/v1/cms/sso/trocar (token C)
  K-->>B: sessão do operador
  B-->>T: cookie de sessão; abre o CMS
  T->>B: edita rascunho, envia imagem, conclui passos
  B->>K: /core/v1/cms/... com X-Sessao
  T->>B: "Enviar para aprovação"
  B->>K: POST .../enviar → versão imutável + solicitação (uma transação)
  Note over K: diretor comercial aprova (SDD-08)<br/>aplicador grava o ponteiro (SDD-09 3.4)
  I->>B: GET /api/cms/marcas/{marcaId}
  B->>K: GET /core/v1/cms/publico/marcas/{marcaId}
  K-->>I: só a versão publicada
```

### Entra

1. **BFF do CMS**: rotas que as telas do CMS chamam, sessão por cookie, conferência de origem, repasse ao core com `CORE_TOKEN_CMS`.
2. **Acesso ao CMS** por operador, separado da retaguarda (D4), e **sessão** do CMS.
3. **SSO a partir da retaguarda** por ticket de uso único.
4. **Novo parceiro**: assistente em 5 passos travados, com rascunho que começa com a marca do pedido do Monte seu banco ou com o padrão da Sinergia.
5. **Base de parceiros**: seções editáveis (as abas), cada uma com seu rascunho, prévia e envio.
6. **Rascunho** com salvamento automático e aviso de edição simultânea; **versão imutável**; **imagens** guardadas por resumo (SHA-256).
7. **Publicação** pelos tipos `cms.*` do SDD-08 e **desfazer** (restaurar como rascunho ou reverter por solicitação).
8. **Leitura pública** da marca e do conteúdo **publicados**, para o BFF do IB, sem mudar a rota que ele usa hoje.
9. Concorrência, idempotência, erros, trilha, testes e a passagem do `apps/cms` de hoje.

### Não entra (e onde fica)

| Assunto                                                                                                                                  | Onde                                                                                     |
| ---------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Telas do CMS (layout, prévia desenhada, textos de botão)                                                                                 | design e front-web                                                                       |
| Identidade dos operadores da Sinergia na retaguarda (SSO corporativo com segundo fator)                                                  | SDD-B3 (aqui só o que o CMS consome; D-02). O login direto do CMS é só senha (R-30)      |
| Motor de solicitações (papéis, caixinhas, rodadas, aprovação)                                                                            | SDD-08                                                                                   |
| Cadastro, domínio, canais, produtos, situação do parceiro                                                                                | SDD-09 (o CMS só lê, R-02)                                                               |
| Marca da vitrine do Monte seu banco (`POST`/`PUT /api/cms/marcas`)                                                                       | continua como hoje, SDD-B2; ver D-12                                                     |
| Seções da fase 2: recursos (Liberado, Cadeado, Oculto), institucional, ajuda, textos legais, avisos, agendamento, favicon e ícone do app | catálogo já preparado (3.3), desligado na v1; SDD próprio quando o Tide liberar a fase 2 |
| Link de prévia compartilhável (RN-20)                                                                                                    | fora da v1; ver D-14                                                                     |
| Código, migrações aplicadas, mudança em `packages/contratos`                                                                             | fora deste cartão                                                                        |

---

## 2. Atores e permissões

### 2.1 Quem chama quem

| Chamador                 | Chama                                                                    | Como se identifica                                                                                                    |
| ------------------------ | ------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------- |
| Telas do CMS (navegador) | BFF do CMS, `/api/cms/*`                                                 | cookie `__Host-cms_sessao` (HttpOnly, Secure, SameSite=Lax) e `Origin` igual à do CMS nas escritas                    |
| BFF do CMS               | core, `/core/v1/cms/*` e as rotas do SDD-08                              | `Authorization: Bearer CORE_TOKEN_CMS` + `X-Sessao-Operador` (o core acha o operador pela sessão, R-03)               |
| BFF da retaguarda        | core, `POST /core/v1/admin/cms/sso`                                      | `CORE_TOKEN_RETAGUARDA` + `X-Ator: operador:<id>` (SDD-00)                                                            |
| BFF do IB (SDD-B1)       | BFF do CMS, `GET /api/cms/marcas/{marcaId}` e `GET /api/cms/publico/...` | sem sessão: são dados públicos (o que já está no ar); o BFF do CMS chama o core só nas rotas `/core/v1/cms/publico/*` |
| Comercial (SDD-B2)       | BFF do CMS, marca da vitrine                                             | como hoje (anônimo)                                                                                                   |
| Parceiro, cliente do IB  | **nada** (D4: "o parceiro nunca acessa")                                 | —                                                                                                                     |

Fronteiras (arquitetura.md): as telas do CMS **nunca** falam com o core; o BFF do CMS **não guarda** dado de negócio (só repassa, valida e guarda cache curto da leitura pública); só o core grava no Supabase.

### 2.2 Áreas, caixas e papéis

O CMS tem controle de acesso próprio (D4). A matriz do E14 (RN-31) cobre o IB e não tem área de CMS. Proposta, no mesmo modelo de caixas do handoff (seção 3), com o que o **core confere**:

| Caixa (proposta)                     | Quem tem                                                                   | Onde mora                               |
| ------------------------------------ | -------------------------------------------------------------------------- | --------------------------------------- |
| **CMS › Visualizar**                 | operador com acesso ao CMS, nível `consulta` ou `edicao`                   | `core.cms_acesso` (3.2)                 |
| **CMS › Incluir, alterar e excluir** | operador com nível `edicao`                                                | `core.cms_acesso`                       |
| **CMS › Aprovar**                    | membro ativo de um papel de caixinha (SDD-08 3.2), **e** com acesso ao CMS | `core.papel_membro` + `core.cms_acesso` |

| Operação                                                                                                        | Caixa exigida              | Papel exigido pelo core (SDD-08)                                     |
| --------------------------------------------------------------------------------------------------------------- | -------------------------- | -------------------------------------------------------------------- |
| Entrar no CMS (SSO ou login), ver a própria sessão, sair                                                        | Visualizar                 | —                                                                    |
| Listar Novo parceiro e Base de parceiros, abrir parceiro, ver seções, versões, imagens e prévia                 | Visualizar                 | —                                                                    |
| Iniciar o assistente, salvar rascunho, enviar imagem, concluir passo, descartar, restaurar versão como rascunho | Incluir, alterar e excluir | —                                                                    |
| Enviar para aprovação (abrir ou reabrir `cms.*`), reverter para versão antiga                                   | Incluir, alterar e excluir | papel solicitante do fluxo do tipo (padrão: `gerente_comercial`, D2) |
| Aprovar ou reprovar `cms.*`                                                                                     | Aprovar                    | membro do papel da caixinha, não o solicitante (SDD-08 R-07 a R-09)  |
| Cancelar `cms.*`                                                                                                | Incluir, alterar e excluir | solicitante ou papel responsável pela reprovação (SDD-08 2.2)        |
| Ver caixa de entrada e contagem de solicitações `cms.*`                                                         | Visualizar                 | —                                                                    |
| Conceder ou tirar acesso ao CMS                                                                                 | Incluir, alterar e excluir | solicitação `cms.acesso.alterar` (3.3, D-03)                         |

O **gerente comercial** faz e o **diretor comercial** aprova (D2). Um diretor que só aprova precisa de nível `consulta` e do papel; não precisa de `edicao`.

---

## 3. Modelo de dados no Supabase/PostgreSQL

Valem os princípios P1 a P8 do SDD-00: esquema `core`, papel `core_app` sem `DELETE`, política `core_app_tudo` em toda tabela nova (P3a), ids `text`, `timestamptz` em UTC, **nada é apagado** (correção é novo registro). **Não há dinheiro neste SDD.**

Por que as tabelas são do core (D-01): a decisão de 14/12 diz que o Supabase pertence ao core, que só ele grava e que o BFF não guarda dado de negócio. O CMS como **sistema** é o BFF do CMS mais as suas telas; o **dado** dele mora no core, num grupo de tabelas `cms_*` que só as rotas `/core/v1/cms/*` tocam. Ganho extra: a publicação (ponteiro do SDD-09) e o conteúdo ficam no mesmo banco, então o ponteiro tem chave estrangeira para a versão e não há como apontar para algo que não existe.

```mermaid
erDiagram
  PARCEIRO ||--o{ CMS_RASCUNHO : "um aberto por seção"
  CMS_RASCUNHO ||--o{ CMS_RASCUNHO_REVISAO : "cada salvamento"
  CMS_RASCUNHO ||--o{ CMS_VERSAO : "cada envio"
  CMS_VERSAO ||--o{ CMS_VERSAO_IMAGEM : "imagens usadas"
  CMS_IMAGEM ||--o{ CMS_VERSAO_IMAGEM : ""
  CMS_VERSAO ||--o{ PARCEIRO_PUBLICACAO_CMS : "SDD-09 3.4, ponteiro"
  PARCEIRO ||--o{ CMS_ASSISTENTE_PASSO : "Novo parceiro"
  CMS_ACESSO ||--o{ CMS_SESSAO : "operador"
  CMS_SSO_TICKET }o--|| CMS_ACESSO : "operador"
```

### 3.1 Seções do CMS (catálogo no código)

A unidade de edição e de aprovação é a **seção**. Ela casa com a `alvo_chave` do SDD-08 (uma solicitação aberta por alvo) e com as abas da D1.

| `secao`         | Área (SDD-09 3.4) | `alvo_chave` (SDD-08)                  | Abas / passos que a editam                               | v1                 |
| --------------- | ----------------- | -------------------------------------- | -------------------------------------------------------- | ------------------ |
| `marca`         | `marca`           | `parceiro:{id}:marca`                  | Identidade; Cores e fonte; Login e fundo (passos 1 a 3)  | **ligada**         |
| `contatos`      | `conteudo`        | `parceiro:{id}:conteudo:contatos`      | Contatos exibidos (passo 4): SAC, ouvidoria, atendimento | **ligada**         |
| `recursos`      | `conteudo`        | `parceiro:{id}:conteudo:recursos`      | Produtos e funcionalidades (RN-28 a RN-31)               | desligada (fase 2) |
| `institucional` | `conteudo`        | `parceiro:{id}:conteudo:institucional` | Página institucional                                     | desligada (fase 2) |
| `ajuda`         | `conteudo`        | `parceiro:{id}:conteudo:ajuda`         | Ajuda do cliente final                                   | desligada (fase 2) |
| `textos_legais` | `conteudo`        | `parceiro:{id}:conteudo:textos_legais` | Termos, política de privacidade                          | desligada (fase 2) |
| `avisos`        | `conteudo`        | `parceiro:{id}:conteudo:avisos`        | Avisos ao cliente final                                  | desligada (fase 2) |

As três abas de marca editam **o mesmo** rascunho e são enviadas juntas: a marca é publicada inteira ou não é publicada (RN-10 aplicada à seção). Seção desligada responde `404 secao_indisponivel` em toda rota.

**Passos do Novo parceiro** (D1, opção C do E15 enxugada pelo que o CMS edita hoje):

| Passo | Nome              | Seção      | Campos conferidos ao concluir                            |
| ----- | ----------------- | ---------- | -------------------------------------------------------- |
| 1     | Identidade        | `marca`    | `name`, `tagline`, `logo` (os três logos)                |
| 2     | Cores e fonte     | `marca`    | `colors`, `fonts`, `defaultTheme`                        |
| 3     | Login e fundo     | `marca`    | `login` (inclusive a imagem do login), `background`      |
| 4     | Contatos exibidos | `contatos` | `canais`                                                 |
| 5     | Revisar e enviar  | —          | verificação completa das duas seções e a nota de mudança |

Domínio, canais e produtos **não** são passos do CMS: são da retaguarda (D5, X11, SDD-09 3.3).

### 3.2 `core.cms_acesso` (quem entra no CMS; só inclusão, com fim)

Da plataforma, sem `parceiro_id` (como `papel_membro` no SDD-08).

| Coluna           | Tipo          | Regra                                                               |
| ---------------- | ------------- | ------------------------------------------------------------------- |
| `id`             | `text`        | PK                                                                  |
| `operador_id`    | `text`        | `NOT NULL`; o mesmo id de `X-Ator: operador:<id>`                   |
| `nome_exibicao`  | `text`        | `NOT NULL`, 1 a 120                                                 |
| `nivel`          | `text`        | `NOT NULL`, `CHECK (nivel IN ('consulta','edicao'))`                |
| `inicio`         | `timestamptz` | `NOT NULL DEFAULT now()`                                            |
| `fim`            | `timestamptz` | nulo = ativo                                                        |
| `concedido_por`  | `text`        | `NOT NULL` (último aprovador ou `sistema` no script de implantação) |
| `encerrado_por`  | `text`        | nulo                                                                |
| `solicitacao_id` | `text`        | FK → `solicitacao(id)`; nulo só na semente e na implantação         |

UQ (`operador_id`) **onde `fim IS NULL`**: um acesso ativo por pessoa. Mudar o nível é encerrar a linha e abrir outra, na mesma transação.

### 3.3 Tipo de solicitação novo (amplia SDD-08 3.3)

| `codigo`             | Origem | `alvo_chave`            | `dados`                                                         | Fluxo semente (proposta, D-03)                                                                           |
| -------------------- | ------ | ----------------------- | --------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `cms.acesso.alterar` | `cms`  | `cms_acesso:{operador}` | `{ operador, nome, nivel: 'consulta' \| 'edicao' \| 'nenhum' }` | solicitante `diretor_comercial`; caixinha `diretor_operacional`; reprovação volta ao `diretor_comercial` |

O aplicador encerra o acesso ativo (se houver), abre o novo (se `nivel` não for `nenhum`) e, quando o acesso diminui ou acaba, **encerra as sessões** do operador na mesma transação (R-06).

Os tipos `cms.primeira_configuracao`, `cms.marca.alterar` e `cms.conteudo.alterar` já estão no SDD-08; este SDD dá o conteúdo (4.5) e o aplicador (R-21). `cms.conteudo.alterar` fica `ativo = true` porque `contatos` é conteúdo.

### 3.4 `core.cms_sso_ticket`

| Coluna          | Tipo          | Regra                                                                      |
| --------------- | ------------- | -------------------------------------------------------------------------- |
| `id`            | `text`        | PK                                                                         |
| `resumo_ticket` | `text`        | UQ, `NOT NULL`; SHA-256 hex do ticket. **O ticket em si nunca é guardado** |
| `operador_id`   | `text`        | `NOT NULL`                                                                 |
| `destino`       | `text`        | `NOT NULL DEFAULT '/'`; `CHECK (destino ~ '^/[a-z0-9/_-]{0,200}$')`        |
| `emitido_em`    | `timestamptz` | `NOT NULL DEFAULT now()`                                                   |
| `expira_em`     | `timestamptz` | `NOT NULL`; `emitido_em + 60 s`                                            |
| `usado_em`      | `timestamptz` | nulo; preenchido **uma vez** na troca                                      |
| `ip_emissao`    | `text`        | nulo                                                                       |
| `ip_uso`        | `text`        | nulo                                                                       |

Índice: (`operador_id`, `emitido_em` desc). `UPDATE` só em `usado_em` e `ip_uso`, e só por `UPDATE ... SET usado_em = now() WHERE resumo_ticket = $1 AND usado_em IS NULL AND expira_em > now() RETURNING ...` (a linha que voltar é a única troca válida).

### 3.5 `core.cms_sessao`

| Coluna                | Tipo          | Regra                                                                                                   |
| --------------------- | ------------- | ------------------------------------------------------------------------------------------------------- |
| `id`                  | `text`        | PK                                                                                                      |
| `resumo_token`        | `text`        | UQ, `NOT NULL`; SHA-256 hex do token do cookie (o token nunca é guardado)                               |
| `operador_id`         | `text`        | `NOT NULL`                                                                                              |
| `origem`              | `text`        | `NOT NULL`, `CHECK (origem IN ('sso','senha','demo'))`                                                  |
| `criada_em`           | `timestamptz` | `NOT NULL DEFAULT now()`                                                                                |
| `ultimo_uso_em`       | `timestamptz` | `NOT NULL`; atualizado no máximo uma vez por minuto                                                     |
| `expira_absoluta_em`  | `timestamptz` | `NOT NULL`; `criada_em + 8 h` (proposta, D-13)                                                          |
| `encerrada_em`        | `timestamptz` | nulo                                                                                                    |
| `motivo_encerramento` | `text`        | nulo; `CHECK (motivo_encerramento IN ('saida','ociosa','expirada','acesso_alterado','encerrar_todas'))` |
| `ip`                  | `text`        | nulo                                                                                                    |

Índices: (`operador_id`) onde `encerrada_em IS NULL`. `UPDATE` só em `ultimo_uso_em`, `encerrada_em`, `motivo_encerramento`. Se o SDD do BFF da retaguarda criar uma tabela de sessão de operador com coluna "sistema", esta tabela se junta a ela (D-02).

### 3.6 `core.cms_imagem` (só inclusão)

| Coluna        | Tipo          | Regra                                                                   |
| ------------- | ------------- | ----------------------------------------------------------------------- |
| `parceiro_id` | `text`        | PK composta; FK → `parceiro(id)`                                        |
| `resumo`      | `text`        | PK composta; SHA-256 hex dos bytes, `CHECK (resumo ~ '^[0-9a-f]{64}$')` |
| `tipo`        | `text`        | `NOT NULL`, `CHECK (tipo IN ('png','jpeg','webp','svg'))`               |
| `tamanho`     | `integer`     | `NOT NULL`, `CHECK (tamanho BETWEEN 1 AND 2097152)` (2 MB, RN-35)       |
| `conteudo`    | `bytea`       | `NOT NULL`                                                              |
| `criada_em`   | `timestamptz` | `NOT NULL DEFAULT now()`                                                |
| `criada_por`  | `text`        | `NOT NULL` (`operador:<id>` ou `sistema` na cópia do pedido)            |

A mesma imagem enviada duas vezes no mesmo parceiro é **uma** linha (`INSERT ... ON CONFLICT DO NOTHING`). A chave tem `parceiro_id` para cada parceiro ver só as suas imagens (P5). No rascunho e na versão a imagem aparece como referência `img:<resumo>`, nunca como data URL: assim uma versão tem poucos KB e o SDD-09 (D-04) não precisa guardar imagem em cada rodada.

### 3.7 `core.cms_rascunho`

| Coluna            | Tipo          | Regra                                                                        |
| ----------------- | ------------- | ---------------------------------------------------------------------------- |
| `id`              | `text`        | PK                                                                           |
| `parceiro_id`     | `text`        | `NOT NULL`, FK                                                               |
| `secao`           | `text`        | `NOT NULL` (3.1)                                                             |
| `modo`            | `text`        | `NOT NULL`, `CHECK (modo IN ('assistente','aba'))`                           |
| `situacao`        | `text`        | `NOT NULL`, `CHECK (situacao IN ('aberto','publicado','descartado'))`        |
| `revisao_atual`   | `integer`     | `NOT NULL`; a última de `cms_rascunho_revisao`; trava otimista (RN-11)       |
| `base_versao_cms` | `text`        | FK → `cms_versao(id)`, nulo; a versão publicada de onde o rascunho partiu    |
| `origem`          | `text`        | `NOT NULL`, `CHECK (origem IN ('padrao','pedido','publicada','restaurada'))` |
| `criado_em`       | `timestamptz` | `NOT NULL DEFAULT now()`                                                     |
| `criado_por`      | `text`        | `NOT NULL`                                                                   |
| `encerrado_em`    | `timestamptz` | nulo; preenchido em `publicado` e `descartado`                               |

UQ (`parceiro_id`, `secao`) **onde `situacao = 'aberto'`**: no máximo um rascunho aberto por seção (RN-10). `UPDATE` só em `situacao`, `revisao_atual`, `encerrado_em`.

**Em aprovação** não é coluna: o rascunho está **travado** enquanto existir solicitação `pendente` na `alvo_chave` da seção (SDD-08 3.5). Reprovou, ficou `desatualizada` ou foi cancelada: destrava sozinho, sem nenhuma escrita aqui.

### 3.8 `core.cms_rascunho_revisao` (só inclusão)

| Coluna          | Tipo          | Regra                                                                          |
| --------------- | ------------- | ------------------------------------------------------------------------------ |
| `rascunho_id`   | `text`        | PK composta; FK                                                                |
| `revisao`       | `integer`     | PK composta; começa em 1 e sobe 1 a cada salvamento                            |
| `dados`         | `jsonb`       | `NOT NULL`; validado pelo schema da seção **sem** a verificação de envio (4.5) |
| `salva_em`      | `timestamptz` | `NOT NULL DEFAULT now()`                                                       |
| `salva_por`     | `text`        | `NOT NULL`                                                                     |
| `requisicao_id` | `text`        | `NOT NULL`                                                                     |

Cada salvamento automático é uma linha nova ("nada é apagado"). A PK é a rede de segurança da trava otimista: dois salvamentos com a mesma `revisaoBase` não gravam os dois. "Rascunho · editado por X às Y" (H15.24 a) é a última linha.

### 3.9 `core.cms_versao` (só inclusão)

| Coluna        | Tipo          | Regra                                                                               |
| ------------- | ------------- | ----------------------------------------------------------------------------------- |
| `id`          | `text`        | PK (`randomUUID()` sem hífens); é o `versaoCms` do SDD-09                           |
| `parceiro_id` | `text`        | `NOT NULL`, FK                                                                      |
| `secao`       | `text`        | `NOT NULL`                                                                          |
| `rascunho_id` | `text`        | `NOT NULL`, FK                                                                      |
| `revisao`     | `integer`     | `NOT NULL`; FK (`rascunho_id`, `revisao`) → `cms_rascunho_revisao`                  |
| `dados`       | `jsonb`       | `NOT NULL`; os mesmos dados da revisão, já aprovados na verificação de envio (R-15) |
| `resumo`      | `text`        | `NOT NULL`; SHA-256 hex do JSON canônico de `dados` (função do SDD-00 6.2)          |
| `criada_em`   | `timestamptz` | `NOT NULL DEFAULT now()`                                                            |
| `criada_por`  | `text`        | `NOT NULL`                                                                          |

UQ (`rascunho_id`, `revisao`): enviar duas vezes a mesma revisão gera **uma** versão. Índice (`parceiro_id`, `secao`, `criada_em` desc). Nenhum campo muda depois de gravado (RN-13).

### 3.10 `core.cms_versao_imagem` (só inclusão)

| Coluna        | Tipo   | Regra                                                    |
| ------------- | ------ | -------------------------------------------------------- |
| `versao_id`   | `text` | PK composta; FK → `cms_versao(id)`                       |
| `parceiro_id` | `text` | `NOT NULL`                                               |
| `resumo`      | `text` | PK composta; FK (`parceiro_id`, `resumo`) → `cms_imagem` |

Garante que a versão só cita imagem que existe **no mesmo parceiro**, e responde rápido "esta imagem é pública?" (R-25).

### 3.11 `core.cms_assistente_passo` (só inclusão)

| Coluna        | Tipo          | Regra                                       |
| ------------- | ------------- | ------------------------------------------- |
| `id`          | `text`        | PK                                          |
| `parceiro_id` | `text`        | `NOT NULL`, FK                              |
| `passo`       | `smallint`    | `NOT NULL`, `CHECK (passo BETWEEN 1 AND 4)` |
| `rascunho_id` | `text`        | `NOT NULL`, FK                              |
| `revisao`     | `integer`     | `NOT NULL`; a revisão conferida ao concluir |
| `quando`      | `timestamptz` | `NOT NULL DEFAULT now()`                    |
| `por`         | `text`        | `NOT NULL`                                  |

O passo N está **concluído** quando existe linha para ele. O passo 5 não tem linha: é o envio. Índice (`parceiro_id`, `passo`, `quando` desc).

### 3.12 Mudanças em tabelas de outros SDDs

| Tabela (SDD)                                | Mudança                                                                                                            |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `core.parceiro_publicacao_cms` (SDD-09 3.4) | FK nova (`versao_cms`) → `cms_versao(id)`; `CHECK` de que `secao` casa com a da versão é feito no aplicador (R-21) |
| `core.tipo_mudanca` (SDD-08 3.3)            | tipo novo `cms.acesso.alterar` (3.3) com fluxo semente                                                             |
| `core.parceiro` (SDD-09 3.1)                | nenhuma coluna; `marca_id` passa a ser gravado por `POST .../assistente` (R-09)                                    |
| `core.trilha` (SDD-00)                      | nenhuma; ações novas em 8.1                                                                                        |

### 3.13 Privilégios do `core_app` (amplia SDD-00 3.4, SDD-08 3.10, SDD-09 3.11)

| Tabela                                                                                          | `SELECT` | `INSERT` | `UPDATE`                                                  | `DELETE` |
| ----------------------------------------------------------------------------------------------- | -------- | -------- | --------------------------------------------------------- | -------- |
| `cms_imagem`, `cms_rascunho_revisao`, `cms_versao`, `cms_versao_imagem`, `cms_assistente_passo` | sim      | sim      | **não**                                                   | **não**  |
| `cms_rascunho`                                                                                  | sim      | sim      | só `situacao`, `revisao_atual`, `encerrado_em`            | **não**  |
| `cms_acesso`                                                                                    | sim      | sim      | só `fim`, `encerrado_por`                                 | **não**  |
| `cms_sso_ticket`                                                                                | sim      | sim      | só `usado_em`, `ip_uso`                                   | **não**  |
| `cms_sessao`                                                                                    | sim      | sim      | só `ultimo_uso_em`, `encerrada_em`, `motivo_encerramento` | **não**  |

---

## 4. API

### 4.1 Convenções

- Core: as do SDD-00 4.1 (`/core/v1`, JSON, `Idempotency-Key` em toda escrita, `X-Requisicao`, erro no `erroCoreSchema`).
- Com `CORE_TOKEN_CMS`, toda rota `/core/v1/cms/*` (menos `sso/trocar`, `sessoes` e `publico/*`) e toda rota do SDD-08 exigem **`X-Sessao-Operador`**. O core acha a sessão pelo resumo, confere que está ativa e não expirou, confere o acesso ao CMS e usa `operador:<id>` como ator. `X-Ator`, se vier, tem de ser igual (R-03).
- Rotas deste SDD **não usam** `X-Parceiro` (o parceiro vem no caminho, como no SDD-09).
- Limites de corpo: 16 KB (SDD-00), **menos** `PUT .../rascunho` (64 KB: a marca tem só referências de imagem) e `POST .../imagens` (3 MB: 2 MB em base64), declarados como `limiteCorpo` na entrada do `rotasCoreV1` (SDD-00 4.1 e 4.3, alinhamento de 19/12); acima do limite, o core responde `413 corpo_grande_demais` e o BFF devolve `413 limite_excedido`.
- **Exceção à idempotência (SDD-00 R-14):** `sso/trocar` e `sessoes` **não** guardam resposta na tabela `idempotencia`, porque a resposta é um segredo (o token da sessão; SDD-00 R-15). Elas são de uso único por natureza: a repetição de um ticket já usado é `401`.
- BFF do CMS: JSON UTF-8, `Cache-Control: no-store` (menos imagens, R-25), erro `{ erro, mensagem, requisicao, campos? }` (os dois primeiros como o `apps/cms` de hoje; formato comum dos BFFs, SDD-00 7.3), códigos em `snake_case`.

### 4.2 Schemas que já existem e são usados

| Schema                                                                                                                                                             | Arquivo ou origem                       | Uso aqui                                                                                |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------- | --------------------------------------------------------------------------------------- |
| `identificadorSchema`, `textoSchema`, `filtrosPaginaSchema`, `paginaSchema()`                                                                                      | `packages/contratos/src/comum.ts`       | ids, nota, motivo, listas                                                               |
| `marcaIdSchema`, `marcaSalvaSchema`                                                                                                                                | `packages/contratos/src/marcas.ts`      | id da marca; corpo da leitura pública (compatível com o B1)                             |
| `brandSchema`, `hexColor`, `imageSource`                                                                                                                           | `packages/tema/src/schema.ts`           | base de `marcaDoParceiroSchema`                                                         |
| `erroCoreSchema`, `chaveIdempotenciaSchema`, `rotasCoreV1`                                                                                                         | proposta do SDD-00 (`core-fundacao.ts`) | erro, chave, registro de rotas                                                          |
| `parceiroIdSchema`                                                                                                                                                 | proposta do SDD-01                      | `{p}`                                                                                   |
| `solicitacaoSchema`, `resumoSolicitacaoSchema`, `decidirSolicitacaoSchema`, `reprovarSolicitacaoSchema`, `cancelarSolicitacaoSchema`, `contagemSolicitacoesSchema` | proposta do SDD-08                      | caixinhas, aprovar, reprovar, cancelar                                                  |
| `parceiroCmsSchema`, `publicacaoCmsPropostaSchema`                                                                                                                 | proposta do SDD-09                      | lista e cabeçalho do parceiro; conteúdo de `cms.marca.alterar` e `cms.conteudo.alterar` |

### 4.3 Rotas do core

Token: **C** = `CORE_TOKEN_CMS`; **R** = `CORE_TOKEN_RETAGUARDA`. "Sessão" = exige `X-Sessao-Operador`. "Ed." = exige nível `edicao`.

**SSO e sessão**

| Método e rota                              | Token     | Pedido               | Resposta 2xx                  | Erros (seção 7)                                                         |
| ------------------------------------------ | --------- | -------------------- | ----------------------------- | ----------------------------------------------------------------------- |
| `GET /core/v1/admin/cms/acesso?operador=`  | R         | consulta             | `200` `{ temAcesso, nivel }`  | 401                                                                     |
| `POST /core/v1/admin/cms/sso`              | R         | `emitirSsoCmsSchema` | `201` `ticketSsoCmsSchema`    | 400, 401, 403 `sem_acesso_cms`                                          |
| `POST /core/v1/cms/sso/trocar`             | C         | `trocarSsoCmsSchema` | `201` `sessaoCmsCriadaSchema` | 400, 401 `ticket_invalido`                                              |
| `POST /core/v1/cms/sessoes`                | C         | `loginCmsSchema`     | `201` `sessaoCmsCriadaSchema` | 400, 401 `credenciais_invalidas`, 403 `sem_acesso_cms`, 429 `bloqueado` |
| `POST /core/v1/cms/sessoes/demo`           | C         | `{ operador }`       | `201` `sessaoCmsCriadaSchema` | 404 `nao_encontrado` fora de `CORE_AMBIENTE=demo`                       |
| `GET /core/v1/cms/sessoes/atual`           | C, sessão | —                    | `200` `sessaoCmsSchema`       | 401 `sessao_invalida`                                                   |
| `POST /core/v1/cms/sessoes/atual/encerrar` | C, sessão | `{}`                 | `200` `{ encerrada: true }`   | 401                                                                     |

`POST /core/v1/cms/sessoes` é o login direto do CMS: **só e-mail e senha, sem segundo fator e sem token** (decisão do Tide de 19/12: "CMS não precisa de Token, ele abre com senha porque é interno"; R-30). Bloqueio de 5 senhas erradas por 15 min (RN-07). Toda entrada e toda recusa vão para a trilha (8.1). Até a credencial do CMS existir (D-02), só SSO e `demo` funcionam.

**Parceiros e seções** (todas C, sessão)

| Método e rota                                                    | Ed. | Pedido                               | Resposta 2xx                                         | Erros                                                                                                                                                                                             |
| ---------------------------------------------------------------- | --- | ------------------------------------ | ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /core/v1/cms/parceiros?lista&busca&situacao&cursor`         | —   | consulta; `lista`: `novos` ou `base` | `200` `paginaSchema(parceiroCmsSchema)`              | 400, 401                                                                                                                                                                                          |
| `GET /core/v1/cms/parceiros/{p}`                                 | —   | —                                    | `200` `parceiroEditorialSchema`                      | 401, 404 `parceiro_inexistente`                                                                                                                                                                   |
| `POST /core/v1/cms/parceiros/{p}/assistente`                     | sim | `iniciarAssistenteSchema`            | `201` (ou `200` se já iniciado) `assistenteSchema`   | 400, 401, 403 `sem_permissao`, 404, 409 `primeira_configuracao_concluida`, 422 `parceiro_somente_leitura`                                                                                         |
| `GET /core/v1/cms/parceiros/{p}/assistente`                      | —   | —                                    | `200` `assistenteSchema`                             | 401, 404, 404 `assistente_nao_iniciado`                                                                                                                                                           |
| `POST /core/v1/cms/parceiros/{p}/assistente/passos/{n}/concluir` | sim | `{ revisaoBase }`                    | `200` `assistenteSchema`                             | 400, 401, 403, 404, 409 `passo_travado`, 409 `rascunho_alterado`, 422 `verificacao_com_erros`                                                                                                     |
| `POST /core/v1/cms/parceiros/{p}/assistente/enviar`              | sim | `enviarAssistenteSchema`             | `201` (abrir) ou `200` (reabrir) `solicitacaoSchema` | 400, 401, 403, 404, 409 `passo_travado`, 409 `rascunho_alterado`, 409 `rascunho_em_aprovacao`, 409 `conflito_versao`, 422 `verificacao_com_erros`, 422 `papel_sem_membro`                         |
| `GET /core/v1/cms/parceiros/{p}/secoes/{s}`                      | —   | —                                    | `200` `secaoEditorialSchema`                         | 401, 404, 404 `secao_indisponivel`                                                                                                                                                                |
| `PUT /core/v1/cms/parceiros/{p}/secoes/{s}/rascunho`             | sim | `salvarRascunhoSchema`               | `200` `rascunhoSchema`                               | 400, 401, 403, 404, 409 `rascunho_alterado`, 409 `rascunho_em_aprovacao`, 422 `conteudo_invalido`, 422 `imagem_inexistente`, 422 `parceiro_somente_leitura`, 422 `primeira_configuracao_pendente` |
| `POST /core/v1/cms/parceiros/{p}/secoes/{s}/rascunho/verificar`  | —   | `{ revisao }`                        | `200` `verificacaoSchema`                            | 401, 404                                                                                                                                                                                          |
| `POST /core/v1/cms/parceiros/{p}/secoes/{s}/rascunho/descartar`  | sim | `{ revisaoBase, motivo }`            | `200` `rascunhoSchema` (`descartado`)                | 400, 401, 403, 404, 409 `rascunho_alterado`, 409 `rascunho_em_aprovacao`                                                                                                                          |
| `POST /core/v1/cms/parceiros/{p}/secoes/{s}/enviar`              | sim | `enviarSecaoSchema`                  | `201` (abrir) ou `200` (reabrir) `solicitacaoSchema` | os mesmos do envio do assistente, mais 422 `primeira_configuracao_pendente`, 422 `sem_mudanca`                                                                                                    |
| `POST /core/v1/cms/parceiros/{p}/secoes/{s}/restaurar`           | sim | `{ versaoCms, revisaoBase }`         | `200` `rascunhoSchema`                               | 400, 401, 403, 404 `versao_inexistente`, 409 `rascunho_alterado`, 409 `rascunho_em_aprovacao`                                                                                                     |
| `POST /core/v1/cms/parceiros/{p}/secoes/{s}/reverter`            | sim | `{ versaoCms, nota }`                | `201` `solicitacaoSchema`                            | 400, 401, 403, 404 `versao_inexistente`, 409 `solicitacao_aberta_no_alvo`, 422 `versao_nunca_publicada`, 422 `versao_ja_vigente`                                                                  |
| `GET /core/v1/cms/parceiros/{p}/secoes/{s}/historico?cursor`     | —   | consulta                             | `200` `paginaSchema(publicacaoHistoricoSchema)`      | 400, 401, 404                                                                                                                                                                                     |
| `GET /core/v1/cms/parceiros/{p}/versoes/{v}`                     | —   | —                                    | `200` `versaoCmsSchema`                              | 401, 404 `versao_inexistente`                                                                                                                                                                     |
| `POST /core/v1/cms/parceiros/{p}/imagens`                        | sim | `enviarImagemSchema`                 | `201` (nova) ou `200` (já existia) `imagemCmsSchema` | 400, 401, 403, 404, 413 `imagem_grande`, 415 `imagem_tipo`, 422 `imagem_insegura`, 422 `parceiro_somente_leitura`                                                                                 |
| `GET /core/v1/cms/parceiros/{p}/imagens/{resumo}`                | —   | —                                    | `200` `{ tipo, base64 }`                             | 401, 404 `imagem_inexistente`                                                                                                                                                                     |

**Leitura pública** (C, **sem** sessão; o BFF do CMS chama para o BFF do IB)

| Método e rota                                             | Resposta 2xx                                                           | Erros                |
| --------------------------------------------------------- | ---------------------------------------------------------------------- | -------------------- |
| `GET /core/v1/cms/publico/marcas/{marcaId}?versao`        | `200` `marcaPublicadaSchema` (vigente; com `versao`, aquela)           | 404 `nao_encontrado` |
| `GET /core/v1/cms/publico/parceiros/{p}/conteudo/{secao}` | `200` `conteudoPublicadoSchema` (vigente)                              | 404 `nao_encontrado` |
| `GET /core/v1/cms/publico/parceiros/{p}/imagens/{resumo}` | `200` `{ tipo, base64 }`, só se a imagem está numa versão já publicada | 404 `nao_encontrado` |

As rotas do **SDD-08** (`/core/v1/admin/solicitacoes...`) continuam como estão; com o token C elas passam a exigir `X-Sessao-Operador` e só enxergam tipos `cms.*` (SDD-08 R-19). **Abrir e reabrir** `cms.*` não usa `POST /admin/solicitacoes` direto: usa `.../enviar` (acima), que cria a versão e abre a solicitação na **mesma transação** (R-16). `POST /core/v1/admin/solicitacoes` com tipo `cms.marca.alterar`, `cms.conteudo.alterar` ou `cms.primeira_configuracao` responde `422 use_enviar_do_cms` (sem isso, uma solicitação poderia apontar para versão de outra seção).

**Sai do registro:** `PUT /core/v1/cms/parceiros/{p}/marca` (SDD-09 4.3), substituída por `POST .../assistente` (R-09).

### 4.4 Rotas do BFF do CMS (telas → BFF)

O BFF repassa ao core trocando o cookie por `X-Sessao-Operador`. Tudo que o core responde volta igual, menos onde a coluna "o BFF faz" diz.

| Método e rota do BFF                                                                                                | Rota do core                                                            | O BFF faz                                                                                                                                                      |
| ------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /api/cms/sso/entrar` (formulário, `ticket`)                                                                   | `sso/trocar`                                                            | confere `Origin` contra `CMS_ORIGENS_SSO` (a retaguarda); grava o cookie; responde `303` para o `destino`. Erro: `303` para `/entrar?motivo=sso` (sem detalhe) |
| `POST /api/cms/sessao` (`{ email, senha }`)                                                                         | `sessoes`                                                               | grava o cookie                                                                                                                                                 |
| `GET /api/cms/sessao`                                                                                               | `sessoes/atual`                                                         | —                                                                                                                                                              |
| `POST /api/cms/sessao/sair`                                                                                         | `sessoes/atual/encerrar`                                                | apaga o cookie (`Max-Age=0`)                                                                                                                                   |
| `GET /api/cms/parceiros?lista=novos\|base&...`                                                                      | `cms/parceiros`                                                         | —                                                                                                                                                              |
| `GET /api/cms/parceiros/{p}`                                                                                        | `cms/parceiros/{p}`                                                     | —                                                                                                                                                              |
| `POST`, `GET /api/cms/parceiros/{p}/assistente`                                                                     | `assistente`                                                            | no `POST`, manda a marca-padrão da Sinergia (`sinergiaBrand` de `packages/ui`, com imagens como caminhos do site) para o caso sem pedido (R-09)                |
| `POST /api/cms/parceiros/{p}/assistente/passos/{n}/concluir`                                                        | idem                                                                    | —                                                                                                                                                              |
| `POST /api/cms/parceiros/{p}/assistente/enviar`                                                                     | idem                                                                    | antes, roda os **avisos** (contraste ajustado, texto longo) com `packages/tema` e devolve junto; avisos não bloqueiam (RN-19)                                  |
| `GET /api/cms/parceiros/{p}/secoes/{s}`                                                                             | idem                                                                    | —                                                                                                                                                              |
| `PUT /api/cms/parceiros/{p}/secoes/{s}/rascunho`                                                                    | idem                                                                    | —                                                                                                                                                              |
| `POST /api/cms/parceiros/{p}/secoes/{s}/rascunho/verificar`                                                         | idem                                                                    | junta os avisos de `packages/tema` aos erros do core                                                                                                           |
| `POST .../rascunho/descartar`, `.../enviar`, `.../restaurar`, `.../reverter`                                        | idem                                                                    | —                                                                                                                                                              |
| `GET .../historico`, `GET /api/cms/parceiros/{p}/versoes/{v}`                                                       | idem                                                                    | —                                                                                                                                                              |
| `POST /api/cms/parceiros/{p}/imagens` (corpo **binário**, `Content-Type: image/png\|jpeg\|webp\|svg+xml`, até 2 MB) | `imagens`                                                               | valida o conteúdo como o `validacao.ts` de hoje (assinatura dos bytes, SVG seguro); converte para base64; o core valida de novo (R-13)                         |
| `GET /api/cms/parceiros/{p}/imagens/{resumo}`                                                                       | `imagens/{resumo}`                                                      | devolve os bytes com os cabeçalhos da R-25                                                                                                                     |
| `GET /api/cms/solicitacoes?visao`, `GET /api/cms/solicitacoes/{id}`, `GET /api/cms/solicitacoes/contagem`           | SDD-08 4.2                                                              | —                                                                                                                                                              |
| `POST /api/cms/solicitacoes/{id}/aprovar`, `/reprovar`, `/cancelar`                                                 | SDD-08 4.2                                                              | —                                                                                                                                                              |
| `GET /api/cms/marcas/{marcaId}` (**rota de hoje**)                                                                  | marca da vitrine (arquivo, como hoje) **ou** `publico/marcas/{marcaId}` | procura primeiro a vitrine; se não achar, a marca publicada de parceiro; responde `marcaSalvaSchema` (o B1 não muda); cache de 30 s                            |
| `GET /api/cms/marcas/{marcaId}/versoes/{versaoCms}`                                                                 | `publico/marcas/{marcaId}?versao=`                                      | a versão exata que o core aponta (SDD-09 4.7); cache longo (versão é imutável)                                                                                 |
| `GET /api/cms/publico/parceiros/{p}/conteudo/{secao}`                                                               | `publico/parceiros/{p}/conteudo/{secao}`                                | cache de 30 s                                                                                                                                                  |
| `POST /api/cms/marcas`, `PUT /api/cms/marcas/{id}` (vitrine)                                                        | nenhuma (arquivo, como hoje)                                            | sem mudança (SDD-B2); recusa id que seja marca de parceiro (R-27)                                                                                              |

O **BFF da retaguarda** ganha uma rota (seu SDD detalha): `POST /api/retaguarda/cms/sso` → chama `POST /core/v1/admin/cms/sso` e devolve `{ ticket, url }` (a `url` vem de `CMS_URL_PUBLICA`, nunca do pedido); a tela da retaguarda monta um formulário `POST` para `url` com o `ticket` e o envia sozinha. O botão "CMS" só aparece se `GET /core/v1/admin/cms/acesso` disser `temAcesso`.

### 4.5 Propostas de contrato (não editar o pacote neste cartão)

Arquivo novo proposto: `packages/contratos/src/core-cms.ts` (core e BFF do CMS) e `packages/contratos/src/cms-verificacao.ts` (verificação de envio, usada pelo core e pelo BFF). Formato aproximado:

```ts
import { z } from 'zod'
import { identificadorSchema, textoSchema } from './comum.ts'
import { marcaIdSchema } from './marcas.ts'
import { brandSchema } from '@ib/tema/schema'
// propostas: parceiroIdSchema (SDD-01), solicitacaoSchema (SDD-08), parceiroCmsSchema (SDD-09)

export const secaoCmsSchema = z.enum([
  'marca',
  'contatos',
  'recursos',
  'institucional',
  'ajuda',
  'textos_legais',
  'avisos',
])
export const SECOES_CMS_LIGADAS = ['marca', 'contatos'] as const // v1 (3.1)
export const resumoSha256Schema = z.string().regex(/^[0-9a-f]{64}$/)

/** Imagem no rascunho e na versão: referência ao resumo, ou arquivo do próprio site (padrão Sinergia). */
export const imagemRefSchema = z.string().regex(/^img:[0-9a-f]{64}$/)
const caminhoDoSite = z.string().regex(/^\/(?!\/)[\w\-./]+$/) // o mesmo de imageSource
export const imagemCmsRefSchema = z.union([imagemRefSchema, caminhoDoSite])

/** Marca do parceiro: brandSchema com imagem por referência, sem data URL e sem campo a mais. */
const b = brandSchema.shape
export const marcaDoParceiroSchema = z.strictObject({
  id: b.id, // o core grava o id do parceiro
  name: z.string().max(40), // nome do banco exibido (SDD-09 D-03)
  tagline: b.tagline,
  colors: b.colors,
  logo: z.strictObject({
    default: imagemCmsRefSchema.optional(),
    negative: imagemCmsRefSchema.optional(),
    symbol: imagemCmsRefSchema.optional(),
  }),
  background: b.background.unwrap().extend({ image: imagemCmsRefSchema.optional() }).strict(),
  login: b.login.unwrap().extend({ image: imagemCmsRefSchema.optional() }).strict(),
  fonts: b.fonts,
  defaultTheme: b.defaultTheme,
})

export const canalContatoSchema = z.strictObject({
  tipo: z.enum(['sac', 'ouvidoria', 'atendimento', 'deficiencia_auditiva', 'email', 'whatsapp']),
  rotulo: z.string().trim().min(2).max(40),
  valor: z.string().trim().min(3).max(120), // telefone (só dígitos, 10 a 13) ou e-mail, conforme o tipo
  horario: z.string().trim().max(80).optional(),
})
export const contatosExibidosSchema = z.strictObject({
  canais: z.array(canalContatoSchema).max(12),
})

/** Dados de cada seção, como ficam no rascunho (sem a verificação de envio). */
export const dadosSecaoCmsSchema = z.discriminatedUnion('secao', [
  z.strictObject({ secao: z.literal('marca'), dados: marcaDoParceiroSchema }),
  z.strictObject({ secao: z.literal('contatos'), dados: contatosExibidosSchema }),
])

export const salvarRascunhoSchema = z.strictObject({
  revisaoBase: z.int().nonnegative().nullable(), // null = criar a partir da publicada (ou vazia)
  dados: z.unknown(), // validado por dadosSecaoCmsSchema com a {s} do caminho
})
export const rascunhoSchema = z.object({
  id: identificadorSchema,
  secao: secaoCmsSchema,
  situacao: z.enum(['aberto', 'publicado', 'descartado']),
  travado: z.boolean(), // há solicitação pendente na seção
  revisao: z.int().positive(),
  dados: z.unknown(),
  origem: z.enum(['padrao', 'pedido', 'publicada', 'restaurada']),
  editadoPor: z.object({ operador: identificadorSchema, nome: z.string() }),
  editadoEm: z.iso.datetime({ offset: true }),
})

export const problemaVerificacaoSchema = z.object({
  campo: z.string(), // caminho do campo, ex.: 'logo.symbol'
  codigo: z.string(), // ex.: 'imagem_obrigatoria'
  mensagem: z.string(),
})
export const verificacaoSchema = z.object({
  erros: z.array(problemaVerificacaoSchema), // bloqueiam (RN-19)
  avisos: z.array(problemaVerificacaoSchema), // não bloqueiam
})

export const versaoCmsSchema = z.object({
  id: identificadorSchema,
  secao: secaoCmsSchema,
  resumo: resumoSha256Schema,
  dados: z.unknown(),
  criadaEm: z.iso.datetime({ offset: true }),
  criadaPor: z.object({ operador: identificadorSchema, nome: z.string() }),
})

export const secaoEditorialSchema = z.object({
  secao: secaoCmsSchema,
  publicada: versaoCmsSchema.extend({ publicadaEm: z.iso.datetime({ offset: true }) }).nullable(),
  rascunho: rascunhoSchema.nullable(),
  solicitacao: z
    .object({ id: identificadorSchema, numero: z.int(), situacao: z.string(), rodada: z.int() })
    .nullable(), // aberta na alvo_chave da seção
})
export const parceiroEditorialSchema = z.object({
  parceiro: parceiroCmsSchema, // SDD-09: nunca CNPJ, razão social nem contatos cadastrais
  secoes: z.array(
    secaoEditorialSchema.omit({ publicada: true, rascunho: true }).extend({
      temPublicada: z.boolean(),
      temRascunho: z.boolean(),
    }),
  ),
})

export const passoAssistenteSchema = z.int().min(1).max(5)
export const assistenteSchema = z.object({
  parceiro: identificadorSchema,
  passos: z.array(
    z.object({
      passo: passoAssistenteSchema,
      nome: z.string(),
      secao: secaoCmsSchema.nullable(),
      concluido: z.boolean(),
      liberado: z.boolean(), // todos os anteriores concluídos (passos travados, D1)
    }),
  ),
  rascunhos: z.object({ marca: rascunhoSchema, contatos: rascunhoSchema }),
  solicitacao: secaoEditorialSchema.shape.solicitacao,
})
export const iniciarAssistenteSchema = z.strictObject({
  marcaPadrao: marcaDoParceiroSchema, // usada só se o pedido não trouxe marca (R-09)
})
export const enviarAssistenteSchema = z.strictObject({
  nota: textoSchema, // "nota de mudança" (H15.27 a)
  revisoes: z.strictObject({ marca: z.int().positive(), contatos: z.int().positive() }),
  versaoSolicitacao: z.int().positive().optional(), // obrigatória para reabrir (SDD-08 reabrir)
})
export const enviarSecaoSchema = z.strictObject({
  revisaoBase: z.int().positive(),
  nota: textoSchema,
  versaoSolicitacao: z.int().positive().optional(),
})

/** Conteúdo de cms.primeira_configuracao (SDD-08 4.4). */
export const itemPublicacaoCmsSchema = z.strictObject({
  secao: secaoCmsSchema,
  versaoCms: identificadorSchema,
  resumo: resumoSha256Schema,
})
export const primeiraConfiguracaoCmsSchema = z.strictObject({
  itens: z.array(itemPublicacaoCmsSchema).min(1).max(7),
}) // o core exige uma vez cada seção ligada (R-18)

export const enviarImagemSchema = z.strictObject({
  tipo: z.enum(['png', 'jpeg', 'webp', 'svg']),
  base64: z.string().max(2_796_204), // 2 MB em base64
})
export const imagemCmsSchema = z.object({
  ref: imagemRefSchema,
  resumo: resumoSha256Schema,
  tipo: z.enum(['png', 'jpeg', 'webp', 'svg']),
  tamanho: z.int().positive(),
})

export const publicacaoHistoricoSchema = z.object({
  versaoCms: identificadorSchema,
  resumo: resumoSha256Schema,
  publicadaEm: z.iso.datetime({ offset: true }),
  vigente: z.boolean(),
  solicitacao: z.object({ id: identificadorSchema, numero: z.int(), nota: textoSchema }),
  pediu: z.object({ operador: identificadorSchema, nome: z.string() }),
  aprovaram: z.array(
    z.object({ operador: identificadorSchema, nome: z.string(), papel: z.string() }),
  ),
  reversao: z.boolean(), // apontou para versão antiga (RN-14 b)
})

export const marcaPublicadaSchema = z.object({
  parceiro: identificadorSchema,
  marcaId: marcaIdSchema,
  versaoCms: identificadorSchema,
  resumo: resumoSha256Schema,
  marca: brandSchema, // imagens já como data URL (compatível com o IB de hoje; D-09)
  publicadaEm: z.iso.datetime({ offset: true }),
})
export const conteudoPublicadoSchema = z.object({
  parceiro: identificadorSchema,
  secao: secaoCmsSchema,
  versaoCms: identificadorSchema,
  resumo: resumoSha256Schema,
  dados: z.unknown(),
})

export const emitirSsoCmsSchema = z.strictObject({
  destino: z
    .string()
    .regex(/^\/[a-z0-9/_-]{0,200}$/)
    .default('/'),
})
export const ticketSsoCmsSchema = z.object({
  ticket: z.string().regex(/^[A-Za-z0-9_-]{43}$/), // 32 bytes em base64url
  expiraEm: z.iso.datetime({ offset: true }),
})
export const trocarSsoCmsSchema = z.strictObject({
  ticket: ticketSsoCmsSchema.shape.ticket,
  ip: z.string().max(45).optional(),
})
export const loginCmsSchema = z.strictObject({
  email: z.email().max(254),
  senha: z.string().min(1).max(200), // sem segundo fator (decisão do Tide, 19/12; R-30)
  ip: z.string().max(45).optional(),
})
export const sessaoCmsSchema = z.object({
  operador: z.object({ id: identificadorSchema, nome: z.string() }),
  nivel: z.enum(['consulta', 'edicao']),
  papeis: z.array(z.string()), // papéis do workflow (SDD-08 meus-papeis)
  origem: z.enum(['sso', 'senha', 'demo']),
  expiraOciosaEm: z.iso.datetime({ offset: true }),
  expiraAbsolutaEm: z.iso.datetime({ offset: true }),
})
export const sessaoCmsCriadaSchema = sessaoCmsSchema.extend({
  token: z.string().regex(/^[A-Za-z0-9_-]{43}$/), // só o BFF vê; vira cookie
  destino: z.string(),
})
```

`cms-verificacao.ts` (proposta): `verificarSecaoCms(secao, dados) → { erros, avisos }` com as regras de **erro** da R-15 e a lista `IMAGENS_OBRIGATORIAS`, que hoje mora em `apps/comercial/src/features/vitrine/editor/imagensObrigatorias.ts` e passa para o pacote (E15: "uma só fonte" para vitrine e console). Os avisos de contraste continuam no BFF, com `packages/tema`.

Mudanças em schemas que já existem ou já foram propostos:

| Schema                                                 | Mudança                                                                                          | Quebra?                           |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------ | --------------------------------- |
| `tipoMudancaSchema`, `dadosSolicitacaoSchema` (SDD-08) | tipo novo `cms.acesso.alterar`; `cms.primeira_configuracao` usa `primeiraConfiguracaoCmsSchema`  | não (propostas ainda não criadas) |
| `codigoErroCoreSchema` (SDD-00)                        | códigos da seção 7                                                                               | não                               |
| `rotasCoreV1` (SDD-00)                                 | rotas da 4.3; sai `PUT /core/v1/cms/parceiros/{p}/marca` (SDD-09)                                | não (ninguém chama ainda)         |
| `marcaSalvaSchema` (`marcas.ts`)                       | nenhuma: a leitura pública devolve `{ id: marcaId, criadaEm, atualizadaEm: publicadaEm, marca }` | não                               |
| `brandSchema` (`packages/tema`)                        | nenhuma                                                                                          | não                               |

### 4.6 O que cada um implementa

| Quem                        | O que faz                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Backend (core)              | Tabelas da seção 3; rotas da 4.3; regras da seção 5; aplicadores de `cms.*` e `cms.acesso.alterar`; leitura pública                                                                                                                                                                                                                                                                                                                              |
| Backend (BFF do CMS)        | Rotas da 4.4; cookie e `Origin`; validação de imagem binária; avisos de contraste; cache da leitura pública; rotas da vitrine sem mudança                                                                                                                                                                                                                                                                                                        |
| Backend (BFF da retaguarda) | `POST /api/retaguarda/cms/sso` e a consulta de acesso para mostrar o botão                                                                                                                                                                                                                                                                                                                                                                       |
| Front-web (telas do CMS)    | Entrar; lista **Novo parceiro** (`lista=novos`) e **Base de parceiros** (`lista=base`); assistente que só mostra o passo `liberado`; abas com **prévia pequena** desenhada com `packages/tema` a partir do rascunho (cada `img:<resumo>` vira `/api/cms/parceiros/{p}/imagens/{resumo}`); salvamento automático (no máximo a cada 2 s, com `revisaoBase`); caixinhas do SDD-08; histórico; restaurar e reverter. Tema sempre da Sinergia (RN-05) |
| Front-web (retaguarda)      | Botão "CMS" que envia o formulário com o ticket                                                                                                                                                                                                                                                                                                                                                                                                  |
| BFF do IB (SDD-B1)          | **Nada** na v1: continua em `GET /api/cms/marcas/{marcaId}`. Quando ler `parceiroPublicoSchema.marca.versaoCms` (SDD-09), troca para `.../versoes/{versaoCms}`                                                                                                                                                                                                                                                                                   |
| Front-mobile                | Nada                                                                                                                                                                                                                                                                                                                                                                                                                                             |

---

## 5. Regras e invariantes

**Acesso e sessão**

- **R-01.** Só entra no CMS quem tem acesso **ativo** em `cms_acesso` (D4: acesso próprio). Ter acesso à retaguarda **não** dá acesso ao CMS, e o contrário também não. Parceiro, Master e cliente nunca têm acesso (não existe ator deles nestas rotas).
- **R-02.** O CMS **não lê nem grava** dado cadastral do parceiro (X11): o token C só alcança `parceiroCmsSchema` (SDD-09 R-09) e as tabelas `cms_*`. Qualquer campo fora do schema da seção (por exemplo `cnpj` ou `dominio` dentro da marca) é recusado pelo schema estrito (`422 conteudo_invalido`).
- **R-03.** Com o token C, o ator é **sempre** o operador da sessão (`X-Sessao-Operador`). Sessão ausente, encerrada, ociosa há mais de 15 min (RN-07, proposta) ou além do prazo absoluto: `401 sessao_invalida`, e a sessão ociosa ou expirada é encerrada com o motivo. `X-Ator` diferente do da sessão: `401`.
- **R-04.** **SSO**: o ticket tem 32 bytes aleatórios, vale **60 s**, serve **uma vez** e só para o operador que o pediu; o core guarda só o SHA-256. A troca é o `UPDATE ... WHERE usado_em IS NULL AND expira_em > now() RETURNING` (3.4): ticket inexistente, expirado, já usado ou de operador sem acesso ativo dão **o mesmo** `401 ticket_invalido`. O ticket viaja no **corpo** de um `POST` de formulário, nunca na URL (não fica em histórico, log nem `Referer`).
- **R-05.** O BFF do CMS só aceita `POST /api/cms/sso/entrar` com `Origin` na lista `CMS_ORIGENS_SSO` (evita alguém logar a vítima na conta dele). Toda outra escrita do BFF exige `Origin` igual à do próprio CMS. O `destino` só aceita caminho interno (`^/[a-z0-9/_-]*$`); nada de URL de fora.
- **R-06.** Acesso tirado ou reduzido para `consulta` (aplicador de `cms.acesso.alterar`): todas as sessões do operador no CMS são encerradas **na mesma transação** (`acesso_alterado`). Ver D-04.
- **R-07.** Sair do CMS não tira da retaguarda, e sair da retaguarda não tira do CMS: são sistemas separados (D4). O "Encerrar todas as sessões" de um operador (X8, SDD do BFF da retaguarda) encerra também as do CMS.

**Parceiros e assistente**

- **R-08.** Lista **Novo parceiro** (`lista=novos`): parceiros `em_implantacao` com `primeiraConfiguracao = 'pendente'` (SDD-09). **Base de parceiros** (`lista=base`): `em_implantacao` com primeira configuração concluída, `ativo`, `suspenso` e `encerrado`. `excluido` não aparece (SDD-09 R-09). O parceiro só existe no CMS depois do cadastro aprovado na retaguarda (D1, ordem; SDD-09 R-01).
- **R-09.** **Iniciar o assistente** (uma vez por parceiro; repetir devolve o estado, `200`), numa transação: trava o parceiro (6.1); exige `em_implantacao` e primeira configuração pendente; grava `parceiro.marca_id` se nulo (gerado no formato `marcaIdSchema`; uma vez só, SDD-09 R-10); cria o rascunho `marca` (modo `assistente`) com a marca do pedido de origem se `parceiro.pedido_comercial_id` tiver `pedido_comercial_marca` (SDD-B2), **copiando as imagens** para `cms_imagem` pela validação da R-13 (imagem recusada fica de fora e vira aviso `imagem_do_pedido_recusada`); sem marca no pedido, usa a `marcaPadrao` que o BFF mandou, com `name` trocado por `parceiro.nome` (RN-04, RN-40); cria o rascunho `contatos` vazio (`{ canais: [] }`). `marca.id` recebe o id do parceiro. O CMS **não lê** o pedido: só o core copia a marca, que não tem dado pessoal (SDD-B2 3.2).
- **R-10.** **Passos travados** (D1): concluir o passo N exige os passos 1 a N−1 concluídos (`409 passo_travado`) e a verificação dos campos do passo N sem erro (`422 verificacao_com_erros` com `detalhes`). Voltar a um passo concluído e editar é livre; o envio (passo 5) confere tudo de novo, então editar um passo anterior não deixa passar nada sem verificação.
- **R-11.** **Enviar o assistente** exige os passos 1 a 4 concluídos e abre `cms.primeira_configuracao` (fluxo de três aprovadores, SDD-08 D-07) com uma versão de cada seção ligada. Enquanto a primeira configuração não for aplicada, as seções **não** podem ser enviadas pelas abas (`422 primeira_configuracao_pendente`): o parceiro fica em Novo parceiro.
- **R-12.** Parceiro `suspenso` ou `encerrado` é **só leitura** no CMS (H15.5 b, H15.6 c; SDD-09 `somenteLeitura`): toda escrita de rascunho, imagem, assistente, envio e reversão responde `422 parceiro_somente_leitura`. As leituras continuam.

**Rascunho, imagem e versão**

- **R-13.** **Imagem** (RN-35, validador único, RN-40): PNG, JPEG, WebP ou SVG; até 2 MB; o tipo vale pelo **conteúdo** (assinatura dos bytes), não pela extensão nem pelo `Content-Type`; SVG só estático (a regra de `svgSeguro` de `apps/cms/src/validacao.ts`). O BFF valida primeiro; o core valida **de novo** antes de gravar. O `resumo` é calculado pelo core sobre os bytes.
- **R-14.** **Rascunho** (RN-10 a RN-12): um aberto por seção; salvar exige `revisaoBase` igual a `revisao_atual` (senão `409 rascunho_alterado` com `editadoPor` e `editadoEm`, RN-11: "X alterou este rascunho"); cada salvamento é revisão nova; editar nunca muda o que está no ar. Salvar com `revisaoBase: null` só vale se não há rascunho aberto: cria um novo a partir da versão **publicada** vigente (ou vazio). Toda referência `img:<resumo>` tem de existir em `cms_imagem` **do mesmo parceiro** (`422 imagem_inexistente`). Rascunho **travado** (solicitação pendente na seção) não aceita salvar nem descartar (`409 rascunho_em_aprovacao`), o que garante a RN-25 ("edição depois da aprovação anula a aprovação"): para mudar, alguém reprova ou cancela, e o envio seguinte é rodada nova.
- **R-15.** **Verificação de envio** (RN-19), a mesma no BFF e no core (`cms-verificacao.ts`). **Erros** (bloqueiam): schema da seção; `name` vazio depois de tirar espaços; imagens obrigatórias faltando (os três logos e a imagem do login, a lista `IMAGENS_OBRIGATORIAS` de hoje); `contatos` com zero canais; canal com `valor` que não é telefone (10 a 13 dígitos) nem e-mail válido, conforme o `tipo`. **Avisos** (não bloqueiam): contraste ajustado pelo tema, texto perto do limite, falta de `sac` ou de `ouvidoria` (D-08). A versão **só nasce** sem erro.
- **R-16.** **Enviar** (aba ou assistente), numa transação só: trava solicitação (se houver), parceiro e rascunho (6.1); confere `revisaoBase` e a verificação (R-15); cria a `cms_versao` da revisão (ou reaproveita a da mesma revisão, UQ 3.9) e as linhas de `cms_versao_imagem`; e então **abre** a solicitação (SDD-08 4.3, com `versaoBaseAlvo` = a versão do parceiro) ou, se a solicitação da seção está `reprovada` ou `desatualizada`, **reabre** a mesma com `versaoSolicitacao` (resposta f). Falhou qualquer passo, nada fica gravado (nem a versão). Enviar uma revisão igual à versão publicada vigente (mesmo `resumo`): `422 sem_mudanca`.
- **R-17.** O conteúdo da solicitação leva **só** `{ versaoCms, resumo }` (e `secao` em conteúdo; SDD-09 D-04), nunca a marca inteira. O "antes × depois" que o aprovador vê (H15.28 a) é montado pelo BFF lendo a versão vigente e a proposta (`GET .../versoes/{v}`).

**Publicação e desfazer**

- **R-18.** `cms.primeira_configuracao` tem **exatamente um item por seção ligada** (na v1: `marca` e `contatos`), sem seção repetida (`422 conteudo_invalido`).
- **R-19.** Só a **última aprovação** põe algo no ar (RN-24, SDD-08 R-14, R-15). Não existe rota do CMS que grave `parceiro_publicacao_cms`; um teste do registro confere.
- **R-20.** O rascunho enviado continua `aberto` (travado) até a aplicação; aprovado, vira `publicado`; reprovado ou cancelado, destrava e pode ser editado e reenviado (rodada nova, mesma solicitação).
- **R-21.** **Aplicador** de `cms.marca.alterar`, `cms.conteudo.alterar` e `cms.primeira_configuracao` (na transação da última aprovação, SDD-08 R-14), para cada item: confere que a versão existe, é do parceiro e da seção certa, e que `resumo` é igual ao gravado; confere o parceiro em `em_implantacao` ou `ativo` (outro estado: `desatualizada` com "Parceiro suspenso" ou "Parceiro encerrado"); grava a linha de `parceiro_publicacao_cms` (SDD-09 R-11); põe o rascunho de origem em `publicado`. Na primeira configuração, todas as linhas ou nenhuma.
- **R-22.** **Restaurar como rascunho** (RN-14, H15.32 a): cria (ou substitui, se o aberto não está travado, com `revisaoBase`) o rascunho da seção com os dados de uma versão antiga **do mesmo parceiro e da mesma seção**; segue o fluxo normal.
- **R-23.** **Reverter** (H15.32 b): abre `cms.*` apontando para uma versão **já publicada antes** (`422 versao_nunca_publicada` se não; `422 versao_ja_vigente` se é a do ar), com nota obrigatória; passa pelo workflow como qualquer troca (D2; o atalho de emergência é a D-04 do SDD-08). Aprovada, nasce linha nova no ponteiro com a versão antiga; **nenhuma versão é apagada** (RN-14).
- **R-24.** **Leitura pública**: devolve só versões que **têm ou tiveram** linha em `parceiro_publicacao_cms` (o que já foi ao ar), de parceiro não `excluido`. Rascunho e versão nunca publicada **não existem** para a leitura pública (`404`). Sem `versao`, devolve a vigente. A marca sai com as imagens convertidas para data URL (formato do `brandSchema`, D-09). Quem decide se o parceiro atende clientes é o BFF do IB (SDD-B1 B-03), não esta rota.
- **R-25.** **Imagem servida**: pelo BFF, com `Content-Type` exato, `X-Content-Type-Options: nosniff`, `Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; sandbox` e `Cache-Control: private, max-age=31536000, immutable` (o endereço é o resumo, então nunca muda de conteúdo). A rota pública só serve imagem citada por versão publicada do mesmo parceiro.
- **R-26.** A publicação chega ao portal em até 1 minuto (RN-16): o ponteiro vale na hora; o cache da leitura pública no BFF do CMS é de 30 s e o do BFF do IB é de 60 s (SDD-B1), e quem está logado não cai (só a marca muda na próxima leitura).

**Fronteira com a vitrine e dados**

- **R-27.** A **marca da vitrine** (Monte seu banco, anônima) continua no repositório de hoje do BFF do CMS, sem parceiro, versão nem aprovação (SDD-B2). `PUT /api/cms/marcas/{id}` com o `marcaId` de um parceiro responde `404 nao_encontrado`: marca de parceiro só muda pelo rascunho e pelo workflow. A cópia da vitrine para o parceiro é **cópia** (R-09); a vitrine não vira a marca do parceiro (E15).
- **R-28.** Nada é apagado: rascunho descartado fica `descartado`; revisões, versões, imagens, passos, tickets e sessões ficam guardados. Imagem enviada e nunca usada também fica (D-10).
- **R-29.** Nenhuma tabela deste SDD guarda dado pessoal de cliente. Os nomes dos operadores ficam em `cms_acesso.nome_exibicao` e nas respostas; a trilha guarda o id.

**Acesso interno, só com senha** (decisão do Tide, 19/12)

- **R-30.** O CMS é sistema **interno** da Sinergia e abre **só com usuário (e-mail) e senha**: o login direto **não pede segundo fator, código nem token** (Tide, 19/12, "Três decisões do alinhamento dos SDDs do core": "CMS não precisa de Token, ele abre com senha porque é interno"). Continua valendo: acesso ativo em `cms_acesso` (R-01), bloqueio de 5 senhas erradas por 15 min (RN-07, `429 bloqueado`), mensagem única para e-mail ou senha errados (não revela qual), senha guardada só como resumo lento com sal (nunca em claro, nunca no log), sessão curta (R-03, D-13) e **trilha de auditoria** de toda entrada, recusa e saída (`cms.sessao.entrar`, `cms.sessao.recusar`, `cms.sessao.encerrar`, 8.1). O SSO pela retaguarda (R-04) continua como atalho para quem tem os dois acessos. O token de serviço `CORE_TOKEN_CMS` (BFF do CMS → core, 2.1) **não muda**: é segredo de servidor, o operador nunca o vê (D-16).

---

## 6. Concorrência e idempotência

### 6.1 Travas

Toda escrita roda numa transação `READ COMMITTED` com `lock_timeout = 2s` e `statement_timeout = 5s` (SDD-00 6.1), sempre nesta **ordem**, que é a do SDD-08 6.1 estendida (para não haver impasse com o aplicador):

1. `core.solicitacao` da `alvo_chave` da seção, `FOR UPDATE` (só no envio e no aplicador).
2. `core.parceiro`, `FOR UPDATE` no envio, no início do assistente e no aplicador; `FOR SHARE` em salvar, descartar, restaurar, enviar imagem e concluir passo (lê a situação, R-12, sem bloquear os outros).
3. `core.cms_rascunho` da seção, `FOR UPDATE`. No assistente, `marca` antes de `contatos` (ordem alfabética da seção).

| Corrida                                                        | O que acontece                                                                                                                                     |
| -------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Duas pessoas salvam o mesmo rascunho com a mesma `revisaoBase` | a trava do rascunho serializa; a segunda vê `revisao_atual` maior e recebe `409 rascunho_alterado` com quem salvou (RN-11)                         |
| Salvar e enviar ao mesmo tempo                                 | quem pegar a trava do rascunho primeiro vence; se o envio venceu, o salvamento lê a solicitação já `pendente` e recebe `409 rascunho_em_aprovacao` |
| Dois envios da mesma seção                                     | trava da solicitação e do rascunho; o segundo recebe `409 solicitacao_aberta_no_alvo` (SDD-08 R-03) ou, se for a mesma chave, a resposta guardada  |
| Último aprovador aprova enquanto o gerente tenta salvar        | o salvamento espera a trava do rascunho; depois vê o rascunho `publicado` e recebe `409 rascunho_alterado` (precisa abrir rascunho novo)           |
| Duas telas iniciam o assistente juntas                         | a trava do parceiro serializa; a segunda vê os rascunhos criados e devolve `200` com o mesmo estado; o UQ parcial de 3.7 é a rede de segurança     |
| Mesma imagem enviada duas vezes ao mesmo tempo                 | `ON CONFLICT DO NOTHING` na PK; as duas respondem com o mesmo `resumo`                                                                             |
| Dois `sso/trocar` com o mesmo ticket                           | o `UPDATE ... WHERE usado_em IS NULL` devolve linha só para um; o outro, `401 ticket_invalido`                                                     |
| Acesso tirado enquanto o operador salva                        | o aplicador encerra a sessão; o salvamento que confere a sessão depois disso recebe `401 sessao_invalida`; o que já tinha conferido termina        |

Trava não obtida em 2 s, impasse ou falha de serialização: até 3 repetições e depois `503 tente_novamente` (SDD-00).

### 6.2 Idempotência

Toda escrita do BFF do CMS ao core leva `Idempotency-Key` (SDD-00 6.2), menos `sso/trocar` e `sessoes` (4.1). Quem gera:

| Escrita                                                | Escopo                                                                                                            | Chave                                                                            |
| ------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Salvar rascunho                                        | `cms.rascunho.salvar`                                                                                             | UUID por tentativa de salvamento, gerado na tela                                 |
| Enviar, reverter, restaurar, descartar, concluir passo | `cms.secao.enviar`, `cms.secao.reverter`, `cms.secao.restaurar`, `cms.rascunho.descartar`, `cms.assistente.passo` | UUID **por clique** de confirmar, gerado na tela e repetido nas novas tentativas |
| Iniciar assistente                                     | `cms.assistente.iniciar`                                                                                          | `assistente:{parceiro}` (fixa: o início é um só)                                 |
| Enviar imagem                                          | `cms.imagem.enviar`                                                                                               | `imagem:{parceiro}:{resumo}` (o BFF calcula o resumo antes de chamar)            |
| Emitir ticket (BFF da retaguarda)                      | `admin.cms.sso.emitir`                                                                                            | UUID por clique; a repetição **não** devolve o ticket (ver abaixo)               |
| Aprovar, reprovar, cancelar                            | os do SDD-08 6.2                                                                                                  | UUID por clique                                                                  |

Erros de negócio (`409`, `422`) são guardados e repetidos (SDD-00). Depois de `409 rascunho_alterado`, a tela recarrega e usa chave nova.

**Exceção sobre o ticket na idempotência:** a resposta guardada de `admin.cms.sso.emitir` contém o ticket, que é segredo. Para cumprir o SDD-00 R-15, a linha de idempotência guarda só `{ ticketId }`; na repetição, o core devolve `409 ticket_ja_emitido` e a retaguarda pede outro (é um clique).

---

## 7. Erros

### 7.1 Códigos do core (novos ou usados aqui)

Formato `erroCoreSchema` (SDD-00 7.1).

| HTTP | `erro`                                                               | Mensagem                                                            | Quando                                                  |
| ---- | -------------------------------------------------------------------- | ------------------------------------------------------------------- | ------------------------------------------------------- |
| 400  | `entrada_invalida`                                                   | Confira os dados enviados.                                          | schema do pedido recusou                                |
| 401  | `nao_autenticado`                                                    | Acesso não autorizado.                                              | token de serviço errado (SDD-00)                        |
| 401  | `sessao_invalida`                                                    | Sua sessão terminou. Entre de novo.                                 | R-03                                                    |
| 401  | `ticket_invalido`                                                    | Não foi possível entrar pelo atalho. Entre de novo pela retaguarda. | R-04 (sempre igual)                                     |
| 401  | `credenciais_invalidas`                                              | E-mail ou senha incorretos.                                         | login direto (D-02)                                     |
| 403  | `sem_acesso_cms`                                                     | Você não tem acesso ao CMS.                                         | R-01                                                    |
| 403  | `sem_permissao`                                                      | Você não tem permissão para esta ação.                              | nível `consulta` em escrita; papel exigido (SDD-08)     |
| 404  | `parceiro_inexistente`                                               | Parceiro não encontrado.                                            | não existe ou `excluido`                                |
| 404  | `secao_indisponivel`                                                 | Esta área ainda não está disponível.                                | seção desligada (3.1)                                   |
| 404  | `assistente_nao_iniciado`                                            | A configuração inicial ainda não foi iniciada.                      | ler assistente antes do `POST`                          |
| 404  | `versao_inexistente`                                                 | Versão não encontrada.                                              | versão de outro parceiro, outra seção ou que não existe |
| 404  | `imagem_inexistente`                                                 | Imagem não encontrada.                                              | leitura de imagem                                       |
| 409  | `rascunho_alterado`                                                  | {nome} alterou este rascunho às {hora}. Recarregue para continuar.  | R-14                                                    |
| 409  | `rascunho_em_aprovacao`                                              | Este conteúdo está em aprovação e não pode ser editado agora.       | R-14                                                    |
| 409  | `passo_travado`                                                      | Conclua o passo anterior antes de seguir.                           | R-10, R-11                                              |
| 409  | `primeira_configuracao_concluida`                                    | Este parceiro já passou pela configuração inicial.                  | R-09                                                    |
| 409  | `ticket_ja_emitido`                                                  | Clique de novo para abrir o CMS.                                    | 6.2                                                     |
| 409  | `solicitacao_aberta_no_alvo`, `conflito_versao`, `situacao_invalida` | os do SDD-08                                                        | SDD-08 7                                                |
| 413  | `imagem_grande`                                                      | A imagem excede 2 MB.                                               | R-13                                                    |
| 415  | `imagem_tipo`                                                        | Tipo de imagem não permitido.                                       | R-13                                                    |
| 422  | `imagem_insegura`                                                    | SVG inválido ou inseguro.                                           | R-13                                                    |
| 422  | `conteudo_invalido`                                                  | Os dados desta área têm problemas.                                  | schema da seção; `detalhes` com os campos               |
| 422  | `imagem_inexistente`                                                 | Uma imagem do rascunho não foi enviada.                             | R-14                                                    |
| 422  | `verificacao_com_erros`                                              | Corrija os itens marcados antes de seguir.                          | R-10, R-15; `detalhes` = lista de erros                 |
| 422  | `parceiro_somente_leitura`                                           | Este parceiro está suspenso ou encerrado: só é possível consultar.  | R-12                                                    |
| 422  | `primeira_configuracao_pendente`                                     | Termine a configuração inicial em "Novo parceiro".                  | R-11                                                    |
| 422  | `sem_mudanca`                                                        | Não há mudança em relação ao que está no ar.                        | R-16                                                    |
| 422  | `versao_nunca_publicada`                                             | Só é possível voltar para uma versão que já esteve no ar.           | R-23                                                    |
| 422  | `versao_ja_vigente`                                                  | Esta versão já é a que está no ar.                                  | R-23                                                    |
| 422  | `use_enviar_do_cms`                                                  | Envie pelo CMS.                                                     | 4.3                                                     |
| 422  | `papel_sem_membro`                                                   | os do SDD-08                                                        | SDD-08 R-06                                             |
| 429  | `bloqueado`                                                          | Acesso bloqueado por 15 minutos.                                    | 5 senhas erradas (RN-07, identidade do D-02)            |
| 503  | `tente_novamente`                                                    | Serviço ocupado. Tente de novo em instantes.                        | 6.1                                                     |

### 7.2 O BFF do CMS para as telas

O BFF devolve `{ erro, mensagem, requisicao, campos? }` (regra comum dos BFFs, SDD-00 7.3, alinhamento de 19/12) com o **mesmo código e a mesma mensagem** do core para os `4xx` de negócio, e acrescenta:

| HTTP | `erro`             | Mensagem                                     | Quando                                                                |
| ---- | ------------------ | -------------------------------------------- | --------------------------------------------------------------------- |
| 401  | `sessao_encerrada` | Sua sessão terminou. Entre de novo.          | sem cookie; core `401 sessao_invalida` (mesmo código dos outros BFFs) |
| 403  | `origem_recusada`  | Pedido recusado.                             | `Origin` fora da regra (R-05) (mesmo código do B2 e do B3)            |
| 413  | `limite_excedido`  | O corpo excede o limite.                     | corpo acima do limite da rota                                         |
| 415  | `tipo_invalido`    | Tipo de conteúdo não aceito.                 | `Content-Type` errado (como hoje)                                     |
| 502  | `indisponivel`     | O serviço está indisponível no momento.      | core fora, `5xx` do core, resposta fora do schema                     |
| 503  | `tente_novamente`  | Serviço ocupado. Tente de novo em instantes. | repasse; a tela repete com a **mesma** chave                          |

Erro inesperado: `500 erro_interno` "Falha ao acessar o CMS.", pilha só no log técnico.

---

## 8. Auditoria e log

### 8.1 Ações novas na trilha (`core.trilha`, SDD-00 9.2)

`ator_tipo = 'operador'` (menos onde diz `sistema`); `motivo` obrigatório para operador (SDD-00): onde não há nota, o core grava o nome da ação ("Salvamento do rascunho").

| `acao`                                                                               | `alvo_tipo` / `alvo_id`           | `antes` / `depois` (sem segredo nem bytes de imagem)                                                            |
| ------------------------------------------------------------------------------------ | --------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `cms.sessao.entrar`                                                                  | `cms_sessao` / id                 | — / `{ origem: 'sso' \| 'senha' \| 'demo' }`                                                                    |
| `cms.sessao.recusar`                                                                 | `operador` / id ou `desconhecido` | — / `{ motivo: 'ticket' \| 'credenciais' \| 'sem_acesso' \| 'bloqueado' }` (RN-39 do E14: registra a tentativa) |
| `cms.sessao.encerrar`                                                                | `cms_sessao` / id                 | — / `{ motivo }`                                                                                                |
| `cms.sso.emitir`                                                                     | `cms_sso_ticket` / id             | — / `{ destino }` (nunca o ticket)                                                                              |
| `cms.assistente.iniciar`                                                             | `parceiro` / id                   | — / `{ marcaId, origemMarca: 'pedido' \| 'padrao', imagensRecusadas: n }`                                       |
| `cms.assistente.passo`                                                               | `parceiro` / id                   | — / `{ passo, revisao }`                                                                                        |
| `cms.rascunho.criar`                                                                 | `cms_rascunho` / id               | — / `{ secao, origem }`                                                                                         |
| `cms.rascunho.descartar`                                                             | `cms_rascunho` / id               | `{ situacao: 'aberto' }` / `{ situacao: 'descartado' }`; motivo do operador                                     |
| `cms.rascunho.restaurar`                                                             | `cms_rascunho` / id               | — / `{ versaoCms }`                                                                                             |
| `cms.versao.criar`                                                                   | `cms_versao` / id                 | — / `{ secao, resumo, camposAlterados: [...] }` (só os nomes)                                                   |
| `cms.imagem.enviar`                                                                  | `cms_imagem` / resumo             | — / `{ tipo, tamanho }`                                                                                         |
| `solicitacao.*`                                                                      | as do SDD-08 8.1                  | SDD-08                                                                                                          |
| `cms.marca.alterar`, `cms.conteudo.alterar`, `cms.primeira_configuracao` (aplicador) | `parceiro` / id                   | `{ versaoCms anterior }` / `{ versaoCms, resumo, secao }`; ator = último aprovador; `solicitacao_id` preenchido |
| `cms.acesso.alterar` (aplicador)                                                     | `operador` / id                   | `{ nivel }` / `{ nivel }`                                                                                       |
| `seguranca.recusa`                                                                   | rota                              | `401`/`403` em escrita (SDD-00)                                                                                 |

Salvamento automático **não** vai para a trilha (seria uma linha a cada poucos segundos): o histórico dele é a `cms_rascunho_revisao` (quem, quando, o quê). A tela de Logs da retaguarda filtra por `alvo_tipo` começando com `cms`.

### 8.2 Log técnico

Do BFF do CMS e do core, como no SDD-00 9.4 (rota sem ids, status, tempo, `requisicao`). **Nunca** grava: ticket, cookie, `X-Sessao-Operador`, senha, código, corpo do rascunho, base64 ou bytes de imagem, nota de mudança. Nível `aviso` para `401 ticket_invalido` repetido do mesmo IP (mais de 5 por minuto) e para `imagem_do_pedido_recusada`; `erro` para leitura pública cuja versão vigente não passa no schema (não deveria acontecer).

---

## 9. Casos de teste

Formato **Dado / Quando / Então**. "[PG]" = exige Postgres; "[BFF]" = teste do BFF do CMS com core falso; o resto roda no core com o repositório em arquivo e em Postgres (mesma suíte, SDD-00). Nos exemplos: G = gerente comercial com `edicao`; DC = diretor comercial com `consulta`; DO, CE = diretor operacional e CEO/COO; parceiro `boreal`.

### Acesso, SSO e sessão

- **T-01.** **Dado** G com acesso ao CMS, **quando** a retaguarda emite o ticket e o BFF troca em menos de 60 s, **então** `201`, cookie `__Host-cms_sessao` HttpOnly, `303` para o destino, e trilha `cms.sso.emitir` e `cms.sessao.entrar` (`sso`).
- **T-02.** **Dado** o mesmo ticket, **quando** trocado pela segunda vez, **então** `401 ticket_invalido`.
- **T-03.** **Dado** um ticket emitido há 61 s, **quando** trocado, **então** `401 ticket_invalido`, com o mesmo corpo de T-02.
- **T-04.** **Dado** um operador **sem** acesso ao CMS, **quando** a retaguarda pede o ticket, **então** `403 sem_acesso_cms` e nenhum ticket gravado.
- **T-05.** [PG] **Dado** um ticket válido, **quando** duas trocas chegam ao mesmo tempo, **então** exatamente uma sessão nasce e a outra recebe `401`.
- **T-06.** [BFF] **Dado** `POST /api/cms/sso/entrar` com `Origin` de outro site, **quando** chega, **então** `303` para `/entrar?motivo=sso` e o core **não** foi chamado.
- **T-07.** [BFF] **Dado** `destino = 'https://evil.example'`, **quando** a retaguarda pede o ticket, **então** `400 entrada_invalida`.
- **T-08.** **Dado** uma sessão parada há 16 min, **quando** chega qualquer rota, **então** `401 sessao_invalida` e a sessão fica `ociosa`.
- **T-09.** **Dado** G com sessão aberta, **quando** a solicitação `cms.acesso.alterar` com `nivel: 'nenhum'` é aprovada, **então** a sessão de G fica `acesso_alterado` na mesma transação e a próxima chamada dá `401`.
- **T-10.** **Dado** uma chamada com token C, `X-Sessao-Operador` de G e `X-Ator: operador:DC`, **então** `401`.
- **T-11.** **Dado** DC com nível `consulta`, **quando** salva um rascunho, **então** `403 sem_permissao`; **quando** abre a lista, **então** `200`.
- **T-12.** **Dado** a trilha e o log técnico de toda a suíte, **quando** procurados pelos tickets, tokens de sessão, senhas e códigos usados, **então** não aparecem.

### Listas e fronteira com o cadastro

- **T-13.** **Dado** `boreal` em implantação sem primeira configuração e `aurora` ativo, **quando** listo `novos`, **então** só `boreal`; **quando** listo `base`, **então** só `aurora`.
- **T-14.** **Dado** um parceiro `excluido`, **quando** pedido pelo id, **então** `404 parceiro_inexistente`.
- **T-15.** **Dado** qualquer resposta das rotas do CMS, **quando** procurada por CNPJ, razão social ou e-mail dos contatos cadastrais, **então** não aparecem (X11).
- **T-16.** **Dado** um rascunho de marca com `cnpj` ou `dominio` a mais, **quando** salvo, **então** `422 conteudo_invalido` (schema estrito).

### Novo parceiro (assistente)

- **T-17.** **Dado** `boreal` com pedido do Monte seu banco que trouxe marca, **quando** G inicia o assistente, **então** `201`, `parceiro.marca_id` gravado, rascunho `marca` com `origem = 'pedido'`, imagens do pedido em `cms_imagem` e referências `img:` no rascunho, rascunho `contatos` vazio.
- **T-18.** **Dado** um parceiro sem pedido, **quando** inicia, **então** o rascunho `marca` é a `marcaPadrao` enviada, `origem = 'padrao'`.
- **T-19.** **Dado** T-17, **quando** inicia de novo, **então** `200` com o mesmo estado e o mesmo `marca_id`; nada duplicado.
- **T-20.** **Dado** o pedido com um logo SVG com `<script>`, **quando** inicia, **então** o logo fica de fora, o resto entra e a trilha tem `imagensRecusadas: 1`.
- **T-21.** **Dado** o passo 1 não concluído, **quando** concluo o passo 2, **então** `409 passo_travado`.
- **T-22.** **Dado** o logo `symbol` faltando, **quando** concluo o passo 1, **então** `422 verificacao_com_erros` com `detalhes[].campo = 'logo.symbol'`.
- **T-23.** **Dado** os passos 1 a 4 concluídos, **quando** envio com nota, **então** `201`, duas versões (`marca`, `contatos`), uma solicitação `cms.primeira_configuracao` com dois itens e três caixinhas (SDD-08 D-07); os rascunhos ficam travados.
- **T-24.** **Dado** T-23, **quando** DC, DO e CE aprovam, **então** duas linhas em `parceiro_publicacao_cms`, rascunhos `publicado`, `primeiraConfiguracao = 'concluida'` e `boreal` passa para a Base de parceiros.
- **T-25.** **Dado** T-23, **quando** DO reprova e G corrige o contato e reenvia com `versaoSolicitacao`, **então** a **mesma** solicitação vai para a rodada 2 com versões novas, e as aprovações da rodada 1 não valem.
- **T-26.** **Dado** a primeira configuração pendente, **quando** G tenta enviar a aba `marca`, **então** `422 primeira_configuracao_pendente`.
- **T-27.** **Dado** o passo 1 concluído, **quando** G apaga um logo e tenta enviar, **então** `422 verificacao_com_erros` (o envio confere tudo de novo).

### Base de parceiros (abas)

- **T-28.** **Dado** `aurora` com marca publicada v3 e sem rascunho, **quando** G salva com `revisaoBase: null`, **então** nasce um rascunho `origem = 'publicada'`, `base_versao_cms = v3`, revisão 1; a leitura pública continua devolvendo v3.
- **T-29.** **Dado** o rascunho na revisão 4, **quando** G salva com `revisaoBase: 3`, **então** `409 rascunho_alterado` com o nome e a hora de quem salvou a 4.
- **T-30.** **Dado** um rascunho com `img:<resumo>` que não existe em `aurora` (mas existe em `boreal`), **quando** salvo, **então** `422 imagem_inexistente`.
- **T-31.** **Dado** um rascunho válido, **quando** G envia, **então** `201`, versão nova, solicitação `cms.marca.alterar` com `{ versaoCms, resumo }` e uma caixinha (DC).
- **T-32.** **Dado** T-31, **quando** G tenta salvar ou descartar, **então** `409 rascunho_em_aprovacao`.
- **T-33.** **Dado** T-31, **quando** DC aprova, **então** a vigente de `marca` é a versão nova, o rascunho fica `publicado`, e `GET /api/cms/marcas/{marcaId}` devolve a marca nova depois de no máximo 30 s.
- **T-34.** **Dado** um rascunho igual à publicada, **quando** envio, **então** `422 sem_mudanca`.
- **T-35.** **Dado** o mesmo envio com a mesma chave duas vezes, **então** uma versão, uma solicitação e `Idempotent-Replayed: true`.
- **T-36.** **Dado** a solicitação cancelada (SDD-08), **quando** G salva, **então** `200` (destravou).
- **T-37.** **Dado** `POST /core/v1/admin/solicitacoes` com tipo `cms.marca.alterar` e token C, **então** `422 use_enviar_do_cms`.
- **T-38.** **Dado** `aurora` suspenso, **quando** G salva, envia imagem ou envia, **então** `422 parceiro_somente_leitura`; **quando** lê, **então** `200`.
- **T-39.** **Dado** uma `cms.marca.alterar` pendente e `aurora` suspenso antes da aprovação, **quando** DC aprova, **então** a solicitação vai para `desatualizada` com "Parceiro suspenso" e o ponteiro não muda.

### Imagens

- **T-40.** [BFF] **Dado** um PNG de 2 MB + 1 byte, **quando** enviado, **então** `413 imagem_grande` e o core não foi chamado.
- **T-41.** **Dado** bytes de PNG com `tipo: 'jpeg'`, **quando** chegam ao core, **então** `415 imagem_tipo` (vale o conteúdo).
- **T-42.** **Dado** um SVG com `onload=` ou `href="https://..."`, **então** `422 imagem_insegura`.
- **T-43.** **Dado** a mesma imagem enviada duas vezes (e duas vezes ao mesmo tempo [PG]), **então** uma linha em `cms_imagem` e o mesmo `resumo` nas respostas.
- **T-44.** [BFF] **Dado** `GET /api/cms/parceiros/aurora/imagens/{r}`, **então** `Content-Type` exato, `nosniff`, a CSP da R-25 e `immutable`.
- **T-45.** **Dado** uma imagem só usada num rascunho, **quando** pedida pela rota pública, **então** `404`; depois que a versão que a usa é publicada, `200`.

### Desfazer e leitura pública

- **T-46.** **Dado** v2 e v3 publicadas (v3 no ar), **quando** G restaura v2 como rascunho, **então** o rascunho tem os dados de v2 e `origem = 'restaurada'`; nada muda no ar.
- **T-47.** **Dado** o mesmo cenário, **quando** G reverte para v2 com nota e DC aprova, **então** nasce linha nova no ponteiro apontando v2, o histórico mostra `reversao: true` e v3 continua guardada.
- **T-48.** **Dado** uma versão que nunca foi ao ar, **quando** G pede para reverter para ela, **então** `422 versao_nunca_publicada`; para a vigente, `422 versao_ja_vigente`.
- **T-49.** **Dado** `GET /core/v1/cms/publico/marcas/{marcaId}?versao=<versão de rascunho nunca publicada>`, **então** `404`.
- **T-50.** **Dado** a marca publicada com imagens, **quando** o BFF do IB lê `GET /api/cms/marcas/{marcaId}`, **então** o corpo passa em `marcaSalvaSchema` e `marca` passa em `brandSchema`, com imagens em data URL.
- **T-51.** **Dado** a vitrine com id `abc1234567`, **quando** o Comercial faz `PUT /api/cms/marcas/abc1234567`, **então** grava como hoje; **dado** o `marcaId` de `aurora`, **então** `404 nao_encontrado` e nada muda (R-27).

### Concorrência e segurança

- **T-52.** [PG] **Dado** duas telas salvando a mesma `revisaoBase` ao mesmo tempo, **então** um `200` e um `409 rascunho_alterado`; uma revisão nova só.
- **T-53.** [PG] **Dado** salvar e enviar ao mesmo tempo, **então** ou (envio com a revisão antiga e salvamento `409 rascunho_em_aprovacao`) ou (salvamento `200` e envio `409 rascunho_alterado`); nunca uma versão diferente da revisão travada.
- **T-54.** [PG] **Dado** o papel `core_app`, **quando** tenta `UPDATE` em `cms_versao`, `cms_rascunho_revisao` ou `cms_imagem`, ou `DELETE` em qualquer tabela `cms_*`, **então** `permission denied`.
- **T-55.** **Dado** `rotasCoreV1`, **quando** o teste lista as escritas, **então** nenhuma rota `/core/v1/cms/*` grava `parceiro_publicacao_cms` (R-19) e não há `PUT /core/v1/cms/parceiros/{p}/marca`.
- **T-56.** **Dado** o token do BFF do IB ou o da retaguarda, **quando** chama `/core/v1/cms/*` (menos `admin/cms/*` para o da retaguarda), **então** `401`.
- **T-57.** **Dado** um operador com acesso ativo e credencial do CMS (K6), **quando** faz `POST /api/cms/sessao` só com `{ email, senha }` certos, **então** `201`, cookie gravado e `cms.sessao.entrar` com `origem: 'senha'` na trilha; **quando** manda também `codigo`, **então** `400` (schema estrito, R-30); **quando** erra a senha 5 vezes, **então** `429 bloqueado` e uma linha `cms.sessao.recusar` por tentativa.

---

## 10. Migração do que existe hoje

### 10.1 Hoje

| Peça                                            | O que faz hoje                                                                              | Vai para                                                                                                                         |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `apps/cms/src/servidor.ts`                      | só API: `POST /api/cms/marcas`, `GET`/`PUT /api/cms/marcas/{id}`; sem login; corpo até 8 MB | vira o **BFF do CMS**: mantém as três rotas da vitrine e ganha as da 4.4                                                         |
| `apps/cms/src/repositorio.ts`                   | marcas num arquivo `.dados/marcas.json`, fila que serializa                                 | continua **só para a vitrine** (D-12); marca de parceiro vai para o core                                                         |
| `apps/cms/src/validacao.ts`                     | valida imagem (assinatura, SVG seguro, 2 MB) e `brandSchema`                                | a regra de imagem passa a ser usada no BFF (upload binário) e no core (R-13); a origem única vai para o pacote (proposta na 4.5) |
| `apps/comercial/.../marcaCms.ts`                | cria e atualiza a marca da vitrine                                                          | sem mudança                                                                                                                      |
| `apps/ib/src/servicos/marcas.ts` (`obterMarca`) | `GET /api/cms/marcas/{id}` direto do IB                                                     | sem mudança de rota; quando o B1 entrar, quem chama é o BFF do IB (SDD-B1)                                                       |
| `apps/core/src`                                 | nada de CMS                                                                                 | tabelas e rotas deste SDD                                                                                                        |
| Telas do CMS                                    | não existem                                                                                 | projeto novo de telas (D-11)                                                                                                     |

Não há dado de parceiro a converter: hoje nenhuma marca do arquivo tem parceiro. As marcas de parceiros da semente do SDD-09 (`boreal` com marca publicada) nascem já no core.

### 10.2 Etapas

Cada etapa é um cartão, entra na `develop` com `npm run check` verde e **não muda** o que o IB e o Comercial mostram hoje.

| Etapa  | O quê                                                                                                                                                                                                                       | Quem               | Depende de                                    | Pronto quando                                                                                                       |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| **K0** | Contratos da 4.5 (`core-cms.ts`, `cms-verificacao.ts` com `IMAGENS_OBRIGATORIAS` e a regra de imagem), tipo `cms.acesso.alterar`, códigos de erro, rotas em `rotasCoreV1`, OpenAPI regerado                                 | arquiteto          | SDD-08 W0, SDD-09 PA0                         | testes do pacote e de deriva verdes; o Comercial passa a importar `IMAGENS_OBRIGATORIAS` do pacote sem mudar a tela |
| **K1** | Core em arquivo: acesso, ticket, sessão (SSO e `demo`), imagens, rascunho e revisões, versões, assistente, envio (abre e reabre pelo motor do SDD-08), aplicadores reais de `cms.*` e `cms.acesso.alterar`, leitura pública | backend            | SDD-08 W1, SDD-09 PA1                         | T-01 a T-51 (menos os [PG] e [BFF]) verdes                                                                          |
| **K2** | Migração `0010_cms.sql` (tabelas 3.2 a 3.11, índices, privilégios 3.13, política `core_app_tudo`, FK do ponteiro, catálogo) e repositório Postgres                                                                          | backend            | K1, SDD-09 PA4                                | a mesma suíte roda em arquivo e em Postgres; T-05, T-43, T-52 a T-54 verdes                                         |
| **K3** | BFF do CMS: cookie, `Origin`, rotas da 4.4, upload binário, avisos de contraste, cache da leitura pública, `GET /api/cms/marcas/{id}` que procura vitrine e depois parceiro                                                 | backend            | K1                                            | testes [BFF] verdes; os testes de hoje de `apps/cms/src/servidor.test.ts` passam sem mudança                        |
| **K4** | BFF da retaguarda: `POST /api/retaguarda/cms/sso` e o botão                                                                                                                                                                 | backend e web      | K3, SDD do BFF da retaguarda                  | T-01 de ponta a ponta no navegador                                                                                  |
| **K5** | Telas do CMS: entrar, Novo parceiro em passos travados, Base de parceiros com abas e prévia pequena, caixinhas, histórico, restaurar e reverter                                                                             | front-web e design | K3, protótipo do design                       | critérios de H15.1 a H15.3, H15.13, H15.24 a H15.29, H15.31, H15.32 vistos na tela                                  |
| **K6** | Login direto no CMS com a identidade de operador                                                                                                                                                                            | backend            | identidade do SDD do BFF da retaguarda (D-02) | `POST /api/cms/sessao` só com e-mail e senha (R-30), bloqueio por tentativas e trilha                               |

Semente em `CORE_AMBIENTE=demo`: acesso ao CMS para os operadores fictícios do SDD-08 (`op-gerente` com `edicao`; `op-dir-comercial`, `op-dir-comercial-2`, `op-dir-operacional`, `op-ceo` com `consulta`), para testar o fluxo inteiro sem a identidade da K6.

**Como voltar atrás.** K0 a K2 só acrescentam tabelas e rotas que ninguém chama. K3 mantém as rotas da vitrine iguais; se o BFF do CMS novo falhar, volta-se a versão anterior do `apps/cms` e o Comercial e o IB continuam funcionando (a marca de parceiro, que só existe no core, deixa de aparecer até a correção). Nenhuma etapa apaga dado.

### 10.3 O que cada um muda

- **Backend (core):** K1, K2, K6. **Backend (BFF do CMS):** K3. **BFF da retaguarda:** K4.
- **Front-web:** K5 (telas do CMS) e o botão da K4.
- **BFF do IB, IB, Comercial, app:** nada nesta entrega.

---

## 11. Dúvidas em aberto

Nenhuma bloqueia K0 a K3. Cada uma traz a recomendação; até o Tide responder, os devs seguem a recomendação.

- **D-01 [aberto] Onde mora o conteúdo do CMS.** A decisão de 14/12 diz que só o core grava no Supabase e que o BFF não guarda dado de negócio; o SDD-09 (D-04) fala em "o CMS guarda o conteúdo". **Recomendação:** tabelas `core.cms_*`, gravadas só pelo core por rotas próprias com o token do CMS (este SDD). A alternativa é um esquema `cms` com papel `cms_app` próprio no mesmo Supabase, que isola mais, mas abre uma segunda porta de escrita no banco e exige exceção à decisão de 14/12. Como reverter: as tabelas `cms_*` não têm chave estrangeira de fora para dentro, além do ponteiro; dá para movê-las de esquema depois.
- **D-02 [decidido em parte, Tide 19/12] Identidade dos operadores e login direto no CMS.** **Decidido:** o login direto do CMS é **só e-mail e senha, sem segundo fator nem token**, porque o CMS é interno (R-30); a trilha de entrada e recusa fica. **Ainda aberto:** onde mora a senha. O SDD-B3 levou a retaguarda para SSO corporativo (OIDC, DR-02), sem senha no core. **Recomendação:** credencial própria do CMS no core (e-mail e resumo lento da senha com sal, ligados ao operador de `cms_acesso`), com bloqueio de 5 tentativas por 15 min (RN-07) e **acessos separados por sistema**; troca e redefinição da senha num cartão próprio. Até lá, o CMS funciona por SSO e em `demo`.
- **D-03 [aberto] Quem concede acesso ao CMS.** Ninguém disse; é o "controle de acesso próprio" da D4. **Recomendação:** pelo workflow, tipo `cms.acesso.alterar`, aberto pelo diretor comercial (dono do CMS no dia a dia, D2) e aprovado pelo diretor operacional; os primeiros acessos entram pelo script de implantação com a lista do Tide (como os membros do SDD-08).
- **D-04 [aberto] Tirar acesso vale na hora?** Para clientes, permissão muda no próximo login (Q14.10). **Recomendação:** para operador da Sinergia no CMS, **na hora** (R-06): é acesso administrativo à marca de todos os bancos, e a sessão do CMS é curta. Se o Tide preferir igual aos clientes, basta não encerrar as sessões no aplicador.
- **D-05 [aberto] Aviso urgente** (E15 A2; SDD-08 D-04). Fica para a fase 2 (seção `avisos` desligada). **Recomendação:** sem atalho; quando os avisos entrarem, seguem o workflow, com marca "urgente" na caixa do diretor comercial.
- **D-06 [aberto] Quem edita Institucional, Ajuda e textos legais** (E15 A3). **Recomendação:** o gerente comercial da Sinergia, como na marca; o parceiro pede por outro canal (e-mail, chamado), porque ele nunca entra no CMS (D4). Vale quando a fase 2 for liberada.
- **D-07 [aberto] Primeira configuração com três aprovadores** (SDD-08 D-07). **Recomendação:** manter os três, como o SDD-08 propõe; é a primeira vez que o banco aparece com a marca do parceiro.
- **D-08 [aberto] Contatos exibidos obrigatórios.** X11 cita "contatos exibidos no banco"; ninguém disse quais são obrigatórios. SAC e ouvidoria costumam ser exigência para instituição financeira, mas depende do enquadramento do parceiro (E15: **verificar**). **Recomendação:** v1 exige ao menos um canal e só **avisa** a falta de SAC e de ouvidoria; o jurídico confirma antes da produção, e virar erro é mudar uma linha da verificação.
- **D-09 [aberto] Imagem na leitura pública: data URL ou endereço.** Hoje o IB recebe a marca com as imagens dentro (data URL), até 2 MB cada. **Recomendação:** manter data URL na v1, para o SDD-B1 e o IB não mudarem; depois, servir cada imagem por endereço próprio (`/api/...imagens/{resumo}`, que o `imageSource` já aceita) com cache longo, o que deixa a marca com poucos KB.
- **D-10 [aberto] Imagens enviadas e nunca usadas.** Nada é apagado; não há dado pessoal nelas. **Recomendação:** guardar na v1 e medir; se crescer, uma tarefa marca como "órfã" (sem apagar) a imagem sem versão há mais de 90 dias, e só uma decisão do Tide autoriza apagar.
- **D-11 [aberto] Onde ficam as telas do CMS e a porta do BFF.** Hoje `apps/cms` é só servidor. **Recomendação:** `apps/cms` continua sendo o servidor (BFF do CMS, sem mudar caminho nem testes) e as telas entram num projeto novo `apps/cms-web` (React com `packages/ui` e `packages/tema`). Mexe em `package.json` e no servidor de desenvolvimento: decisão do Tide e cartão de devops.
- **D-12 [aberto] Marca da vitrine no arquivo.** A vitrine continua no arquivo local do BFF do CMS (SDD-B2 não mudou isso). Em mais de uma instância ou em nuvem, o arquivo não serve. **Recomendação:** levar a vitrine para uma tabela `core.cms_marca_vitrine` (sem parceiro, sem dado pessoal, eliminável em 90 dias sem acesso, RN-46) num cartão próprio, quando o CMS sair da máquina local.
- **D-13 [aberto] Tempo de sessão.** RN-07 propõe 15 min parado (proposta do PM). **Recomendação:** 15 min parado e 8 h no máximo; o rascunho salvo não se perde (salvamento automático).
- **D-14 [aberto] Link de prévia compartilhável** (RN-20). Com o parceiro fora do CMS (D4), quem veria o link é só quem já entra no CMS. **Recomendação:** fora da v1; a prévia é a pequena, dentro das abas (D1: "não preciso ficar mostrando tela no CMS").
- **D-15 [aberto] Nome do banco exibido × nome cadastral** (SDD-09 D-03). **Recomendação:** seguir o SDD-09: `marca.name` (CMS) é o nome exibido no banco; `parceiro.nome` (retaguarda) é o nome fantasia cadastral. O passo 1 já começa com `marca.name` igual a `parceiro.nome` quando o pedido não trouxe marca.
- **D-16 [aberto] Efeito do "CMS sem token" (Tide, 19/12) em outros documentos.** Este cartão só mexeu no SDD-B4 (R-30, 4.3, 4.4, 4.5, 7.1, 8.1, K6, D-02). Ficam para cartões próprios:
  - **SDD-00:** não pede segundo fator para o CMS, então o texto não muda. A D-13 (terceiro token de serviço, `CORE_TOKEN_CMS`) trata de segredo **entre servidores**, que o operador nunca digita; este SDD a mantém. **Pergunta ao Tide:** o "Token" da resposta de 19/12 era o código do login (o que este SDD aplicou) ou o token de serviço da D-13? Se for o segundo, a D-13 muda no SDD-00 (2.1, 6.5, R-21, T-57) e no SDD-08 (D-03, R-19).
  - **SDD-B3** (retaguarda): DR-02 diz que o SSO do CMS "sai de graça" com o OIDC. Precisa dizer que o login direto do CMS é senha própria, sem segundo fator, e que só o atalho SSO usa a identidade da retaguarda.
  - **C4** `c4/componentes-bff.md` (linha "Sessão", coluna do CMS) e `c4/conteineres.md`: acrescentar "login direto só com senha (R-30)".
