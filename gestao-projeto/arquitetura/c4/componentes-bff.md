# C4 · Componentes dos BFFs

**Situação:** proposta do arquiteto · **Data:** 19/12/2026 · **Cartão:** P77-ARQ-C4-COMPONENTES-BFF · **Épico:** CORE-TEC · **Fontes:** [SDD-B1](../sdd/SDD-B1-bff-ib.md), [SDD-B2](../sdd/SDD-B2-bff-comercial.md), [SDD-B3](../sdd/SDD-B3-bff-retaguarda.md), [SDD-B4](../sdd/SDD-B4-bff-cms.md), [SDD-00](../sdd/SDD-00-fundacao.md), [`arquitetura.md`](../../arquitetura.md) e o código de `apps/bff`, `apps/cms` e `apps/retaguarda`.

Este documento é o nível 3 do C4 (componentes) para as quatro portas do core: o **BFF do IB** (web e app), o **BFF do Comercial**, o **BFF da Retaguarda** e o **BFF do CMS**. Para cada um, mostra **hoje** (o que o código faz) e o **alvo** (o que os SDDs pedem), sempre com os mesmos cinco componentes de base: **sessão**, **permissão**, **cliente do core**, **tradução de erro** e **rotas**. Não decide nada novo: onde as fontes divergem, o ponto está marcado como dúvida (`C-xx`, seção 7) com a recomendação.

## Como ler os diagramas

Todos os diagramas são Mermaid (`flowchart`) e usam a mesma convenção:

| Forma ou cor                 | Significa                                                                  |
| ---------------------------- | -------------------------------------------------------------------------- |
| Caixa azul                   | componente que **existe hoje** no código                                   |
| Caixa verde                  | componente **alvo**, pedido pelo SDD citado                                |
| Caixa cinza                  | sistema fora do BFF (tela, core, CMS, provedor de identidade, e-mail)      |
| Caixa laranja com ⚠ e `C-xx` | ponto em que as fontes divergem; ver a dúvida na seção 7                   |
| Caixa vermelha com ✖         | caminho de hoje que fere a fronteira de `arquitetura.md` e some no alvo    |
| Seta contínua                | chamada síncrona (HTTP ou função)                                          |
| Seta tracejada               | chamada assíncrona ou que não atrasa a resposta (ex.: evento de segurança) |

Cada diagrama tem, logo abaixo, uma **legenda em texto** com o que ele mostra e a **origem** (SDD, seção e história).

---

## 1. Visão geral: as quatro portas (alvo)

```mermaid
flowchart LR
  classDef ext fill:#eeeeee,stroke:#777777,color:#222222
  classDef alvo fill:#dff3e4,stroke:#2e7d32,color:#1b3d20
  classDef duvida fill:#ffe9cc,stroke:#e67e00,color:#4a2a00

  IBW["IB web"]:::ext
  APP["App React Native"]:::ext
  COM["Site Comercial"]:::ext
  RET["Telas da retaguarda"]:::ext
  CMSW["Telas do CMS"]:::ext
  IDP["Provedor OIDC da Sinergia"]:::ext
  MAIL["EnviadorDeEmail"]:::ext
  CORE["Core /core/v1<br/>Postgres no Supabase"]:::ext

  subgraph PBFF["Processo apps/bff"]
    B1["BFF do IB<br/>SDD-B1"]:::alvo
    B2["BFF do Comercial<br/>módulo comercial, SDD-B2"]:::alvo
  end
  B3["BFF da Retaguarda<br/>apps/bff-retaguarda, SDD-B3"]:::alvo
  B4["BFF do CMS<br/>apps/cms, SDD-B4"]:::alvo
  D1["⚠ C-01 quem fala com o core<br/>⚠ C-02 Comercial: módulo ou processo"]:::duvida

  IBW -- "cookie __Host-ib_sessao" --> B1
  APP -- "Bearer + X-Canal: app" --> B1
  COM -- "anônimo + Idempotency-Key" --> B2
  RET -- "cookie __Host-rt_sessao" --> B3
  CMSW -- "cookie __Host-cms_sessao" --> B4

  B1 -- "CORE_TOKEN_BFF" --> CORE
  B2 -- "CORE_TOKEN_BFF" --> CORE
  B3 -- "CORE_TOKEN_RETAGUARDA<br/>/core/v1/admin" --> CORE
  B4 -- "CORE_TOKEN_CMS" --> CORE
  B1 -- "marca publicada" --> B4
  B2 -- "marca da vitrine" --> B4
  B2 --> MAIL
  B3 -- "login" --> IDP
  B4 -.->|SSO ⚠ C-04| IDP
  D1 --- CORE
```

**Legenda.** Quem chama cada BFF, com qual credencial, e com qual token cada BFF chama o core. O BFF do Comercial é um **módulo** dentro do processo `apps/bff` (recomendação B2-01), por isso aparece no mesmo grupo do BFF do IB. Nenhuma tela fala com o core; o BFF do IB e o do Comercial leem marca pelo BFF do CMS, que lê a versão publicada no core. **Origem:** `arquitetura.md` (fronteiras); SDD-B1 §2.1 e §4.3; SDD-B2 §1 (Caminho) e §2.1; SDD-B3 §1.4 e §4.1; SDD-B4 §1 (Caminho) e §2.1; SDD-00 §6.5 (tokens). Dúvidas: C-01, C-02, C-04.

---

## 2. Os cinco componentes de base, lado a lado (alvo)

| Componente            | BFF do IB (B1)                                                                                                                         | BFF do Comercial (B2)                                                        | BFF da Retaguarda (B3)                                                                                           | BFF do CMS (B4)                                                                                       |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| **Rotas**             | tabela `rotasBff`, negar por padrão (B-05); `501` só em `simulada: true` (B-06)                                                        | uma rota pública `POST /api/comercial/pedidos` (§4.1)                        | registro `rotasRetaguarda` com área, caixa, M, R, K (RT-01, §10.4)                                               | rotas da §4.4; repasse 1 para 1 ao core                                                               |
| **Sessão**            | opaca, no core (`core.sessao`); cookie no web, Bearer no app; desafio de login por CPF, senha e token; cache 10 s (§3.2, §3.4, §4.2.2) | **não tem** (visitante anônimo; `X-Sessao` ignorado)                         | OIDC com segundo fator; `core.sessao_operador`; cookie `SameSite=Strict`; reautenticação de 10 min (§4.2, RT-05) | `core.cms_sessao`; entrada por SSO ou login direto; cookie trocado por `X-Sessao` (§2.1) ⚠ C-04, C-05 |
| **Permissão**         | `pode()` sobre a fotografia da sessão + produto do parceiro; conta ativa; evento `seguranca.recusa` (§2.4)                             | **não tem** matriz; só origem na lista e limite por IP (§2.2)                | `podeRetaguarda()` + motivo (`X-Acesso`/`X-Motivo`) + reautenticação + chave (RT-14 a RT-16)                     | **o BFF não confere caixa**: repassa e o core confere por `cms_acesso` (§2.2, R-03)                   |
| **Cliente do core**   | `/core/v1`, `X-Parceiro`, `X-Canal`, `X-Ator`, `X-Sessao`, 5 s, valida resposta com schema (§4.3)                                      | `/core/v1/comercial/*`, sem `X-Parceiro`, `X-Ator: visitante:anonimo` (§4.2) | `/core/v1/admin/*`, `X-Ator: operador:id`, `X-Sessao-Operador`, sem `X-Canal` (§4.1) ⚠ C-06                      | `/core/v1/cms/*` e rotas do SDD-08 com `X-Sessao`; `publico/*` sem sessão (§4.3) ⚠ C-06               |
| **Tradução de erro**  | `traduzirErro()` → `erroBffSchema`, códigos em `kebab-case` (§7) ⚠ C-03                                                                | `{ erro, mensagem, campos? }`, códigos em `snake_case` (§7.2) ⚠ C-03         | `traduzirErroRetaguarda()`, `snake_case`, repasse dos códigos do core (§7.3)                                     | repasse do código do core + seis códigos próprios em `snake_case` (§7.2)                              |
| Outros (não são base) | resolvedor de parceiro, menu, agregação por tela, centavos ↔ reais, caches, limites de tentativa, log técnico                          | cliente do CMS, `EnviadorDeEmail`, chaves vistas na janela, log técnico      | orquestração (Onboarding, lote), exportação CSV, menu `/api/inicio`, limites de taxa, log técnico                | validação de imagem binária, avisos de contraste, leitura pública com cache, repositório da vitrine   |

---

## 3. BFF do IB (SDD-B1)

### 3.1 Hoje (`apps/bff`)

```mermaid
flowchart LR
  classDef hoje fill:#dceaf7,stroke:#1f5f99,color:#0d2a44
  classDef ext fill:#eeeeee,stroke:#777777,color:#222222
  classDef fora fill:#f9d6d5,stroke:#b3261e,color:#4a0d0a

  IB["IB web<br/>chamar envia X-Sessao: userId"]:::ext
  APP["App<br/>X-Sessao: usuario-demo fixo"]:::ext
  PROXY["scripts/servir-apps.mjs<br/>proxy /api"]:::ext
  CORE["Core simulado<br/>apps/core, arquivo .dados/core.json"]:::ext
  CMS["apps/cms<br/>GET /api/cms/marcas/:id"]:::ext
  X1["✖ IB lê a marca direto do CMS<br/>apps/ib/src/servicos/marcas.ts"]:::fora

  subgraph BFF["apps/bff/src"]
    SRV["servidor.ts<br/>ROTAS: if e regex<br/>rota desconhecida → 501<br/>corpo JSON até 16 KB"]:::hoje
    SES["sessoes.ts<br/>SESSÃO: mapa fixo userId → contas<br/>PERMISSÃO: autorizar, conta fora → 403<br/>CNPJ e categoria fixos"]:::hoje
    EXT["extrato.ts<br/>filtra e pagina em memória<br/>emReais"]:::hoje
    TRF["transferencia.ts<br/>centavos, destino só entre<br/>contas da sessão"]:::hoje
    CLI["clienteCore.ts<br/>CLIENTE DO CORE: /core sem versão<br/>sem token nem cabeçalhos<br/>5 s, redirect error, parse com schema"]:::hoje
    ERR["erros.ts<br/>TRADUÇÃO: traduzirErro, 5 códigos<br/>resto → 502 indisponivel"]:::hoje
  end

  IB --> PROXY --> SRV
  APP --> SRV
  SRV --> SES
  SRV --> EXT
  SRV --> TRF
  SES --> CLI
  EXT --> CLI
  TRF --> CLI
  CLI --> ERR
  CLI -- "GET /core/contas, POST /core/transferencias" --> CORE
  IB -.-> X1 -.-> CMS
```

**Legenda.** O BFF de hoje tem os cinco componentes de base, mas na forma mínima: a **sessão** é um mapa fixo lido do cabeçalho `X-Sessao` (sem login), a **permissão** é só "a conta está na lista da sessão", as **rotas** são `if` e regex com `501` para o resto (o IB cai no simulado), o **cliente do core** chama `/core/...` sem versão, sem token e sem `X-Ator`, e a **tradução** conhece 5 códigos. Fora do BFF, o IB ainda lê a marca direto do CMS, caminho que fere a fronteira ("o front fala só com o BFF"). **Origem:** código de `apps/bff/src` em 19/12; SDD-B1 §10.1 (tabela "o que existe e para onde vai"); SDD-B4 §10.1 (`obterMarca`).

### 3.2 Alvo

```mermaid
flowchart TB
  classDef alvo fill:#dff3e4,stroke:#2e7d32,color:#1b3d20
  classDef ext fill:#eeeeee,stroke:#777777,color:#222222
  classDef duvida fill:#ffe9cc,stroke:#e67e00,color:#4a2a00

  IB["IB web<br/>Host + cookie"]:::ext
  APP["App<br/>X-Canal: app, X-Parceiro, Bearer"]:::ext
  CORE["Core /core/v1<br/>SDD-00, SDD-01 a SDD-05"]:::ext
  BCMS["BFF do CMS<br/>leitura pública da marca"]:::ext
  CT["packages/contratos<br/>sessao-bff.ts: pode, montarMenu,<br/>erroBffSchema, sessaoSchema"]:::ext

  subgraph B1["apps/bff · BFF do IB"]
    ENT["Entrada HTTP<br/>X-Requisicao, 16 KB, no-store"]:::alvo
    PAR["Resolvedor de parceiro e canal<br/>Host ou X-Parceiro → 404 parceiro-indisponivel<br/>cache 60 s"]:::alvo
    ROT["ROTAS: tabela rotasBff<br/>negar por padrão, 501 só simulada"]:::alvo
    SES["SESSÃO<br/>cookie ou Bearer, desafio de login,<br/>cache 10 s, limites de tentativa"]:::alvo
    ORI["Conferência de origem<br/>só web e só escrita"]:::alvo
    PER["PERMISSÃO<br/>produto do parceiro → pode na fotografia<br/>→ conta ativa: 409 ou 404"]:::alvo
    VAL["Validação<br/>schemas zod do contrato"]:::alvo
    AGR["Agregação por tela<br/>inicio, extrato, transferência<br/>centavos ↔ reais"]:::alvo
    MEN["Menu<br/>montarMenu do contrato"]:::alvo
    CLI["CLIENTE DO CORE<br/>CORE_TOKEN_BFF, X-Parceiro, X-Canal,<br/>X-Ator, X-Sessao, Idempotency-Key<br/>5 s, valida resposta"]:::alvo
    CCM["Cliente do CMS<br/>marca, 3 s, cache 60 s"]:::alvo
    ERR["TRADUÇÃO DE ERRO<br/>tabela 7.3 → erroBffSchema"]:::alvo
    LOG["Log técnico<br/>uma linha JSON por pedido"]:::alvo
    D3["⚠ C-03 kebab-case × snake_case<br/>⚠ C-06 nome do cabeçalho de sessão<br/>⚠ C-07 tempo de sessão"]:::duvida
  end

  IB --> ENT
  APP --> ENT
  ENT --> PAR --> ROT --> SES --> ORI --> PER --> VAL --> AGR
  PAR --> CCM
  SES --> MEN
  MEN --> CT
  PER --> CT
  AGR --> CLI
  SES --> CLI
  PER -.->|seguranca.recusa, sem esperar| CLI
  CLI --> CORE
  CCM --> BCMS
  CLI --> ERR
  ERR --> LOG
  ERR --- D3
```

**Legenda.** A ordem das caixas de cima é a ordem das conferências da §2.4 do SDD-B1: parceiro → rota → sessão → origem → produto e permissão → conta → corpo → core; a primeira que falha responde e o core não é chamado. A **sessão** mora no core (D-B02) e o BFF guarda só um cache de 10 s; a **permissão** usa a fotografia gravada ao escolher a conta (vale até o próximo login, Q14.10) e a mesma `pode()` do contrato que o front e o app usam; o **cliente do core** leva os cabeçalhos da §4.3; a **tradução** segue a tabela da §7.3. A recusa de permissão manda o evento `seguranca.recusa` sem atrasar a resposta (§8.2). **Origem:** SDD-B1 §1.4, §2.4, §2.5, §3.4, §3.5, §4.3, §4.4, §4.6, §7, §8; etapas B2 a B5 da §10.2; histórias H14.4 a H14.6 e H14.10 a H14.12 (E14). Dúvidas: C-03, C-06, C-07.

---

## 4. BFF do Comercial (SDD-B2)

### 4.1 Hoje

```mermaid
flowchart LR
  classDef hoje fill:#dceaf7,stroke:#1f5f99,color:#0d2a44
  classDef ext fill:#eeeeee,stroke:#777777,color:#222222

  FORM["ContactForm<br/>apps/comercial"]:::ext
  DEMO["leadSender.ts · demoSender<br/>espera 600 a 900 ms, grava na sessão<br/>falha com falha@teste.com"]:::hoje
  MC["marcaCms.ts<br/>marca da vitrine"]:::hoje
  CMS["apps/cms<br/>POST e PUT /api/cms/marcas"]:::ext
  NADA["apps/bff: nenhuma rota do Comercial<br/>nenhum pedido sai do navegador"]:::ext

  FORM --> DEMO
  FORM --> MC --> CMS
  DEMO -.->|não chama| NADA
```

**Legenda.** Hoje não existe BFF do Comercial: o pedido do Monte seu banco fica no navegador (`demoSender`) e só a marca da vitrine sai, direto para o CMS. Não há sessão, permissão, cliente do core nem tradução de erro. **Origem:** SDD-B2 §10.1; `packages/ui/src/contato/leadSender.ts`; histórias H13.3 e H15.7 a H15.9 (E15).

### 4.2 Alvo

```mermaid
flowchart TB
  classDef alvo fill:#dff3e4,stroke:#2e7d32,color:#1b3d20
  classDef ext fill:#eeeeee,stroke:#777777,color:#222222
  classDef duvida fill:#ffe9cc,stroke:#e67e00,color:#4a2a00

  COM["Site Comercial · bffSender<br/>Idempotency-Key por clique"]:::ext
  BCMS["BFF do CMS<br/>GET /api/cms/marcas/:marcaId"]:::ext
  CORE["Core /core/v1/comercial<br/>monta o pacote e o resumo"]:::ext
  MAIL["Caixa simulada ou provedor"]:::ext

  subgraph B2["apps/bff/src/comercial · BFF do Comercial"]
    ROT["ROTAS<br/>POST /api/comercial/pedidos, anônima"]:::alvo
    SES["SESSÃO: não há<br/>X-Sessao ignorado"]:::alvo
    ORI["PERMISSÃO da borda<br/>Origin em COMERCIAL_ORIGENS,<br/>Content-Type, 16 KB, chave obrigatória"]:::alvo
    LIM["Limite por IP<br/>5 por hora, chaves já vistas não contam"]:::alvo
    VAL["Validação<br/>pedidoComercialEnvioSchema, leadSchema sem mudança"]:::alvo
    CCM["Cliente do CMS<br/>404 → segue sem marca; erro → 503"]:::alvo
    CLI["CLIENTE DO CORE<br/>CORE_TOKEN_BFF, X-Ator visitante:anonimo<br/>ou sistema:bff-comercial, sem X-Parceiro"]:::alvo
    ENV["EnviadorDeEmail<br/>memória → caixa simulada → produção"]:::alvo
    ERR["TRADUÇÃO DE ERRO<br/>tabela 7.2, erro, mensagem, campos"]:::alvo
    LOG["Log técnico"]:::alvo
    D2["⚠ C-02 módulo ou processo próprio<br/>⚠ C-03 snake_case no mesmo processo<br/>do B1 em kebab-case"]:::duvida
  end

  COM --> ROT --> ORI --> LIM --> VAL --> CCM
  ROT --- SES
  CCM --> BCMS
  VAL --> CLI
  CLI -- "POST pedidos; GET notificacao" --> CORE
  CLI --> ENV --> MAIL
  ENV -- "POST notificacoes" --> CLI
  CLI --> ERR --> LOG
  ERR --- D2
```

**Legenda.** Os passos 1 a 9 da §4.1 do SDD-B2, na ordem: origem e chave, limite por IP, validação, marca no CMS, registro no core (que monta o pacote e o resumo), consulta se o e-mail já saiu, envio e registro do resultado. Não há **sessão** nem matriz: a **permissão** é a da borda (origem na lista, limite, chave). O **cliente do core** fala só com `/core/v1/comercial/*`, sem `X-Parceiro` (o pedido é da plataforma). A retaguarda lê o pedido pelo BFF da Retaguarda, nunca por este módulo. O módulo não importa nada de `sessoes.ts` (§10.3). **Origem:** SDD-B2 §1 (Caminho), §2.1, §2.2, §4.1, §4.2, §7, §10.2 (etapas C2, C4, C5); histórias H15.7 a H15.9 (E15). Dúvidas: C-02, C-03.

---

## 5. BFF da Retaguarda (SDD-B3)

### 5.1 Hoje

```mermaid
flowchart LR
  classDef hoje fill:#dceaf7,stroke:#1f5f99,color:#0d2a44
  classDef ext fill:#eeeeee,stroke:#777777,color:#222222
  classDef fora fill:#f9d6d5,stroke:#b3261e,color:#4a0d0a

  RET["apps/retaguarda/src/admin.ts<br/>sem login"]:::hoje
  PRX["✖ proxy ^/core/admin/<br/>scripts/servir-apps.mjs e scripts/demo/iniciar.mjs"]:::fora
  CORE["Core simulado<br/>/core/admin/contas, boletos, ajustes, semente<br/>sem token, sem ator, sem chave"]:::ext
  NADA["apps/bff-retaguarda: não existe"]:::ext

  RET --> PRX --> CORE
  RET -.->|deveria passar por| NADA
```

**Legenda.** Hoje a tela da retaguarda chama a API de administração do core **direto**, por um proxy de desenvolvimento, sem login, sem token, sem `X-Ator` e sem chave de idempotência. Nenhum dos cinco componentes existe. É o caminho que `arquitetura.md` proíbe ("retaguarda não fala com o core direto") e que sai na etapa M3. **Origem:** SDD-B3 §10.1; `apps/retaguarda/src/admin.ts`; `arquitetura.md` (tabela de fronteiras).

### 5.2 Alvo

```mermaid
flowchart TB
  classDef alvo fill:#dff3e4,stroke:#2e7d32,color:#1b3d20
  classDef ext fill:#eeeeee,stroke:#777777,color:#222222
  classDef duvida fill:#ffe9cc,stroke:#e67e00,color:#4a2a00

  RET["Telas da retaguarda<br/>proxy /retaguarda/api, mesmo domínio"]:::ext
  IDP["Provedor OIDC<br/>Google Workspace ou Entra, DR-02"]:::ext
  CORE["Core /core/v1/admin<br/>reconfere área, caixa e sessão viva"]:::ext
  CT["packages/contratos<br/>retaguarda.ts: podeRetaguarda,<br/>menuRetaguarda, CATALOGO_RETAGUARDA"]:::ext

  subgraph B3["apps/bff-retaguarda/src · BFF da Retaguarda"]
    SRV["servidor.ts<br/>X-Requisicao, 16 KB ou 64 KB no lote"]:::alvo
    ROT["ROTAS · rotas.ts<br/>rotasRetaguarda: área, caixa, M, R, K<br/>fora do registro → 404"]:::alvo
    OIDC["oidc.ts<br/>entrar, retorno, reautenticar<br/>id_token com segundo fator<br/>cache de chaves 1 h"]:::alvo
    SES["SESSÃO · sessao.ts<br/>__Host-rt_sessao Strict, cache 10 s,<br/>15 min parado, 8 h no total"]:::alvo
    ORI["Origem e limites de taxa<br/>RT-34, RT-35"]:::alvo
    PER["PERMISSÃO<br/>podeRetaguarda na fotografia<br/>+ motivo X-Acesso ou X-Motivo<br/>+ reautenticação + chave"]:::alvo
    MEN["Menu · GET /api/inicio<br/>10 itens na ordem do Tide"]:::alvo
    TEL["telas/<br/>uma pasta por item do menu"]:::alvo
    ORQ["orquestracao.ts<br/>Onboarding, lote até 200, chaves K:parte"]:::alvo
    EXP["exportar.ts<br/>CSV em fluxo"]:::alvo
    CLI["CLIENTE DO CORE · clienteCore.ts<br/>CORE_TOKEN_RETAGUARDA, X-Ator operador:id,<br/>X-Sessao-Operador, X-Acesso ou X-Motivo<br/>5 s, 60 s em lote e exportação"]:::alvo
    ERR["TRADUÇÃO DE ERRO · erros.ts<br/>traduzirErroRetaguarda, snake_case"]:::alvo
    LOG["Log técnico<br/>sem motivo, sem segredo"]:::alvo
    D4["⚠ C-04 SSO para o CMS<br/>⚠ C-05 identidade do operador<br/>⚠ C-06 X-Sessao-Operador<br/>⚠ C-08 quem gera a chave"]:::duvida
  end

  RET --> SRV --> ROT --> SES --> ORI --> PER --> TEL
  SRV --> OIDC --> IDP
  OIDC --> SES
  SES --> MEN
  MEN --> CT
  PER --> CT
  TEL --> ORQ
  TEL --> EXP
  TEL --> CLI
  ORQ --> CLI
  EXP --> CLI
  SES --> CLI
  CLI --> CORE
  CLI --> ERR --> LOG
  OIDC --- D4
```

**Legenda.** A organização de código proposta na §10.4 do SDD-B3, com os cinco componentes destacados. A **sessão** nasce do login OIDC com segundo fator e é gravada no core (`core.sessao_operador`); a **permissão** junta a matriz da retaguarda, o motivo antes de abrir dado de cliente (resposta d do Tide), a reautenticação recente nas ações sensíveis e a chave de idempotência; o core reconfere tudo pela sessão viva (RT-14). O **cliente do core** só alcança `/core/v1/admin/*`. A **tradução** repassa os códigos do core que fazem sentido para o operador e transforma defeito de integração em `502`. **Origem:** SDD-B3 §1.2, §1.4, §3.4, §4.1 a §4.4, §5 (RT-01 a RT-35), §7.3, §10.2 (M1 a M4), §10.4; Q14.6, Q14.7, Q14.10, X8 (E14). Dúvidas: C-04, C-05, C-06, C-08.

---

## 6. BFF do CMS (SDD-B4)

### 6.1 Hoje (`apps/cms`)

```mermaid
flowchart LR
  classDef hoje fill:#dceaf7,stroke:#1f5f99,color:#0d2a44
  classDef ext fill:#eeeeee,stroke:#777777,color:#222222
  classDef fora fill:#f9d6d5,stroke:#b3261e,color:#4a0d0a

  COM["Comercial · marcaCms.ts"]:::ext
  IB["✖ IB · obterMarca<br/>chama o CMS sem passar pelo BFF"]:::fora

  subgraph CMS["apps/cms/src"]
    SRV["servidor.ts<br/>ROTAS: POST /api/cms/marcas,<br/>GET e PUT /api/cms/marcas/:id<br/>sem login, corpo até 8 MB, 413 e 415"]:::hoje
    VAL["validacao.ts<br/>imagem por assinatura, SVG seguro,<br/>2 MB, brandSchema"]:::hoje
    REP["repositorio.ts<br/>.dados/marcas.json, fila que serializa"]:::hoje
  end

  COM --> SRV
  IB --> SRV
  SRV --> VAL
  SRV --> REP
```

**Legenda.** Hoje o "CMS" é só um servidor de marcas num arquivo local, sem login e sem core: não há **sessão**, **permissão**, **cliente do core** nem **tradução** (o erro é o da validação local). Serve a marca da vitrine ao Comercial e a marca ao IB, que chama direto (caminho marcado com ✖; no alvo, quem chama é o BFF do IB). **Origem:** código de `apps/cms/src` em 19/12; SDD-B4 §10.1.

### 6.2 Alvo

```mermaid
flowchart TB
  classDef alvo fill:#dff3e4,stroke:#2e7d32,color:#1b3d20
  classDef ext fill:#eeeeee,stroke:#777777,color:#222222
  classDef duvida fill:#ffe9cc,stroke:#e67e00,color:#4a2a00

  TEL["Telas do CMS<br/>apps/cms-web, D-11"]:::ext
  RET["Retaguarda<br/>botão CMS"]:::ext
  B1["BFF do IB"]:::ext
  B2["BFF do Comercial"]:::ext
  CORE["Core /core/v1/cms e rotas do SDD-08<br/>confere cms_acesso e papéis"]:::ext
  TEMA["packages/tema e cms-verificacao.ts"]:::ext

  subgraph B4["apps/cms · BFF do CMS"]
    ROT["ROTAS<br/>§4.4: sessão, parceiros, assistente,<br/>seções, imagens, solicitações, marcas"]:::alvo
    SSO["Entrada por SSO<br/>POST /api/cms/sso/entrar com ticket<br/>Origin em CMS_ORIGENS_SSO"]:::alvo
    SES["SESSÃO<br/>__Host-cms_sessao → X-Sessao<br/>15 min parado, 8 h"]:::alvo
    ORI["Conferência de origem<br/>toda escrita com Origin do CMS"]:::alvo
    PER["PERMISSÃO: só no core<br/>o BFF não confere caixa"]:::alvo
    IMG["Validação de imagem binária<br/>assinatura, SVG seguro, 2 MB → base64"]:::alvo
    AVI["Avisos de contraste e texto<br/>não bloqueiam"]:::alvo
    PUB["Leitura pública<br/>vitrine primeiro, depois marca publicada<br/>cache 30 s; versão exata com cache longo"]:::alvo
    VIT["Repositório da vitrine<br/>arquivo, como hoje"]:::alvo
    CLI["CLIENTE DO CORE<br/>CORE_TOKEN_CMS + X-Sessao<br/>publico sem sessão"]:::alvo
    ERR["TRADUÇÃO DE ERRO<br/>repasse do core + 6 códigos, snake_case"]:::alvo
    LOG["Log técnico"]:::alvo
    D5["⚠ C-04 SSO por ticket × por OIDC<br/>⚠ C-05 login direto com senha<br/>⚠ C-06 X-Sessao"]:::duvida
  end

  TEL --> ROT
  RET --> SSO
  B1 --> PUB
  B2 --> PUB
  SSO --> SES
  ROT --> SES --> ORI --> PER
  PER --> CLI
  ROT --> IMG --> CLI
  ROT --> AVI --> TEMA
  PUB --> VIT
  PUB --> CLI
  CLI --> CORE
  CLI --> ERR --> LOG
  SSO --- D5
```

**Legenda.** O `apps/cms` de hoje vira o BFF do CMS e mantém as três rotas da vitrine. A **sessão** vem do SSO (ticket de uso único emitido pelo core a pedido do BFF da Retaguarda) ou do login direto, e o cookie é trocado por `X-Sessao` em toda chamada. Diferente dos outros BFFs, a **permissão** fica só no core: o BFF não guarda a matriz do CMS e repassa (o core acha o operador pela sessão e confere `cms_acesso`, R-03). O **cliente do core** tem duas faces: com sessão (`/core/v1/cms/*`, rotas do SDD-08) e sem sessão (`publico/*`, para o BFF do IB e o do Comercial). A **tradução** repassa o código do core e acrescenta os seis da §7.2. Publicar só acontece pelo workflow do SDD-08; nenhuma rota do BFF grava o ponteiro (R-19). **Origem:** SDD-B4 §1 (Caminho), §2.1, §2.2, §4.1, §4.3, §4.4, §4.6, §5 (R-01 a R-07, R-13, R-24 a R-27), §7.2, §10.2 (K3, K4, K6); D4 e D2 do handoff; histórias H15.1 a H15.3, H15.24 a H15.32 (E15). Dúvidas: C-04, C-05, C-06.

Observação de desenho (não é divergência): o BFF do CMS é o único que **não confere permissão antes** do core. Os SDDs B1 e B3 conferem antes e o core reconfere ("recusar cedo"). No CMS a matriz é pequena (três caixas) e o custo de uma chamada a mais é baixo; se o Tide quiser o mesmo padrão em todos, basta o BFF do CMS guardar o nível do operador na sessão (`GET /core/v1/cms/sessoes/atual` já devolve) e recusar `edicao` antes de chamar o core.

---

## 7. Dúvidas (onde as fontes divergem)

Cada dúvida cita as fontes que divergem e traz a recomendação. Nenhuma bloqueia as primeiras etapas (B0 a B2, C0 a C3, M0 a M3, K0 a K3); até o Tide responder, os devs seguem a recomendação.

| Id       | Ponto                                        | O que diz cada fonte                                                                                                                                                                                                                                                                                                     | Recomendação                                                                                                                                                                                                                                                                    |
| -------- | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **C-01** | Quem fala com o core                         | `arquitetura.md`, tabela de fronteiras: "só os dois BFFs falam com ele" (clientes e retaguarda). SDD-B4 §2.1 e SDD-08 D-03: o BFF do CMS chama o core com `CORE_TOKEN_CMS`, um terceiro chamador.                                                                                                                        | Atualizar `arquitetura.md` para "só os BFFs falam com o core: clientes (com o módulo Comercial), retaguarda e CMS, cada um com o seu token". A regra que importa continua: tela nunca fala com o core. Cartão de arquiteto, só texto.                                           |
| **C-02** | BFF do Comercial: módulo ou processo         | O cartão e a série de SDDs tratam como "quatro BFFs". SDD-B2 B2-01 recomenda **módulo** dentro de `apps/bff`. SDD-B1 §1.4: "um BFF só para IB web e app" (não fala do Comercial).                                                                                                                                        | Módulo em `apps/bff/src/comercial/`, com rotas, limites e tradução próprios e sem importar a sessão do IB (como o B2 já pede). Separar em processo só se a hospedagem exigir exposição diferente (público e anônimo × com login). Neste documento ele conta como um dos quatro. |
| **C-03** | Formato dos códigos de erro                  | SDD-B1 §7: `kebab-case` (`sem-permissao`). SDD-B2 §7, SDD-B3 §7 e SDD-B4 §4.1: `snake_case`, igual ao core. Dentro do mesmo processo `apps/bff`, o módulo Comercial responderia em `snake_case` e o IB em `kebab-case`.                                                                                                  | Seguir a DR-12 do SDD-B3: `snake_case` em todos os BFFs. O BFF do IB migra junto da etapa B1 (o IB e o app passam a aceitar os dois) e B5 (o BFF troca). Até lá, `nao-encontrado` e `validacao` de hoje continuam.                                                              |
| **C-04** | SSO da retaguarda para o CMS                 | SDD-B3 §4.2 e rota `GET /api/cms/entrar`: o botão só redireciona para `CMS_URL_PUBLICA` e o CMS faz o próprio login OIDC no mesmo provedor (sem ticket). SDD-B4 §1, §3.4, §4.4 e R-04: ticket de uso único emitido pelo core (`POST /core/v1/admin/cms/sso`) e rota `POST /api/retaguarda/cms/sso` no BFF da retaguarda. | Se o Tide aprovar o OIDC (DR-02 do B3), seguir o **B3**: o BFF do CMS vira cliente OIDC do mesmo provedor, e a tabela `core.cms_sso_ticket` e as duas rotas de ticket não são feitas. O ticket do B4 fica como plano B só se não houver provedor corporativo.                   |
| **C-05** | Identidade do operador e login direto no CMS | SDD-B4 §4.3 e D-02: login direto `POST /core/v1/cms/sessoes` com e-mail, senha e segundo fator, "do SDD do BFF da retaguarda". SDD-B3 §4.2 e RT-03: o operador entra **só** por OIDC; não há senha no core.                                                                                                              | Uma identidade só, a do B3 (OIDC com segundo fator no provedor). A etapa K6 do B4 vira "login OIDC direto no CMS"; `loginCmsSchema` com senha sai. O acesso continua separado por sistema (`cms_acesso` × matriz da retaguarda), como D4 pede.                                  |
| **C-06** | Nome do cabeçalho de sessão para o core      | SDD-B1 §4.3: `X-Sessao` com o **id** da sessão, e `X-Sessao-Segredo-Hash` para resolver. SDD-B3 §4.1: `X-Sessao-Operador`. SDD-B4 §4.1: `X-Sessao`, e o core acha a sessão "pelo resumo" (hash). Hoje, `X-Sessao` é o que o **cliente** manda ao BFF do IB (com o `userId`), outro significado.                          | Padronizar no SDD-00 §4.1: `X-Sessao: <id da sessão>` em todos os BFFs (o core sabe pelo token se é sessão de cliente, de operador ou do CMS) e `X-Sessao-Segredo-Hash` só na rota que resolve a sessão a partir do cookie. O `X-Sessao` vindo do navegador some na etapa B5.   |
| **C-07** | Tempo de sessão                              | SDD-B1 D-B01: 10 min parado e 8 h. SDD-B3 DR-11 e SDD-B4 D-13: 15 min parado e 8 h. Os três estão `[aberto]`.                                                                                                                                                                                                            | Aceitar a diferença por público: 10 min para cliente (canal bancário, mais exposto) e 15 min para operador da Sinergia; 8 h no total para todos. Cada valor numa variável de ambiente do BFF, para mudar sem código.                                                            |
| **C-08** | Quem gera a `Idempotency-Key` na retaguarda  | SDD-00 §6.2 e SDD-08 §10.3: "o BFF da retaguarda gera por envio". SDD-B3 RT-20: a **tela** gera (UUID por intenção) e o BFF só confere e repassa. SDD-B1 B-26 e SDD-B2 §4.1 também pedem a tela.                                                                                                                         | Seguir o B3 (a tela gera em todos os BFFs; o BFF só deriva `K:parte` nas orquestrações, RT-21). Corrigir o texto do SDD-00 §6.2 e do SDD-08 §10.3 num cartão de arquiteto.                                                                                                      |

## 8. O que muda para cada um

- **Backend:** monta os componentes alvo na ordem das etapas de cada SDD (B2 a B7, C1 a C5, M1 a M6, K1 a K6). Os cinco componentes de base têm o mesmo nome em todos os BFFs (`rotas`, `sessao`, `permissao` ou conferências, `clienteCore`, `erros`), para quem passa de um para outro achar as mesmas peças.
- **Front-web:** o IB deixa de ler a marca direto do CMS (etapa B3 do B1) e de mandar `X-Sessao` (B5); a retaguarda deixa o proxy de `/core/admin` (M3); o Comercial liga o `bffSender` (C4).
- **Front-mobile:** login, `X-Canal: app`, `X-Parceiro` e Bearer (etapa B5 do B1).
- **Arquiteto:** C-01, C-06 e C-08 viram cartões de texto (`arquitetura.md`, SDD-00, SDD-08) depois da resposta do Tide.
