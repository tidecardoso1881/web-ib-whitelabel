# C4 · Contêineres

**Situação:** proposta do arquiteto · **Data:** 19/12/2026 · **Cartão:** P75-ARQ-C4-CONTEINERES · **Épico:** CORE-TEC

Este documento mostra os contêineres do Portal IB Whitelabel (cada coisa que roda sozinha: um site, um servidor, um banco), quem fala com quem, por qual protocolo e com qual credencial. Há duas fotografias: **hoje** (core simulado, como o código está em `apps/`) e **alvo** (o que os SDDs pedem). Onde as fontes não batem, o diagrama marca **⚠ DV-n** e a seção 5 traz a dúvida com a recomendação.

## Fontes

| Fonte                                              | O que vale dela aqui                                                                                |
| -------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `gestao-projeto/arquitetura.md` (decisão de 14/12) | Fronteiras: tela nunca fala com o core; só o core grava no Supabase; Comercial e IB não se conhecem |
| SDD-00 §2.1, §4.1, §6.4, §6.5, R-21                | Tokens de serviço, cabeçalhos do core, `/core/v1`, conexão `pg` com o papel `core_app`              |
| SDD-B1 §4.1, §4.2                                  | BFF do IB e do app: cookie no web, `Bearer` no app, `X-Parceiro` e `X-Canal`                        |
| SDD-B2 §Caminho                                    | Módulo comercial dentro de `apps/bff`, envio de e-mail                                              |
| SDD-B3 §1.2, §4.1, §4.2                            | BFF da retaguarda (`apps/bff-retaguarda`), OIDC com segundo fator, cookie `__Host-rt_sessao`        |
| SDD-B4 §2, §4.4, D-01, D-11, D-12                  | BFF do CMS (`apps/cms`), telas do CMS, `CORE_TOKEN_CMS`, conteúdo em `core.cms_*`                   |
| SDD-08 D-03                                        | Token próprio do CMS no core                                                                        |
| Código: `scripts/servir-apps.mjs`, `apps/*/src`    | Portas, proxies e cabeçalhos de hoje                                                                |

## 1. Lista de contêineres

| Contêiner                | Pasta                           | Tecnologia             | Hoje                                                                                 | Alvo                                                                                     |
| ------------------------ | ------------------------------- | ---------------------- | ------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| IB web                   | `apps/ib`                       | React 19, Vite (SPA)   | porta base + 7, atrás do proxy da raiz; modo `VITE_SERVICOS=simulado` dispensa o BFF | só fala com o BFF (SDD-B1); a marca vem por `GET /api/parceiro`                          |
| App                      | `apps/app`                      | React Native, Expo     | `EXPO_PUBLIC_BFF_URL`; modo demo (`EXPO_PUBLIC_MODO_DEMO`) usa dados locais          | só fala com o BFF, sessão em `expo-secure-store` (SDD-B1 §4.1)                           |
| Comercial                | `apps/comercial`                | React 19, Vite (SPA)   | grava a marca da vitrine no CMS; prévia do IB por proxy `/__ib/` (provisória)        | pedido pelo BFF (módulo comercial, SDD-B2); marca da vitrine no BFF do CMS (SDD-B4 D-12) |
| Telas do CMS             | `apps/cms-web` (proposta, D-11) | React 19, Vite (SPA)   | **não existem**                                                                      | só falam com o BFF do CMS (SDD-B4 §2)                                                    |
| Retaguarda               | `apps/retaguarda`               | React 19, Vite (SPA)   | porta base + 10, em `/retaguarda/`; chama `/core/admin/*` **direto** (⚠ DV-2)        | só fala com o BFF da retaguarda, em `/retaguarda/api/*` (SDD-B3 §4.1)                    |
| BFF (IB, app, comercial) | `apps/bff`                      | Node, TypeScript, HTTP | porta base + 11; sessão fixa por `X-Sessao: <userId>` (`sessoes.ts`)                 | sessão no core (SDD-01), cookie ou `Bearer`; `CORE_TOKEN_BFF`                            |
| BFF da retaguarda        | `apps/bff-retaguarda`           | Node, TypeScript, HTTP | **não existe**                                                                       | porta base + 12; OIDC; `CORE_TOKEN_RETAGUARDA` (SDD-B3)                                  |
| BFF do CMS               | `apps/cms`                      | Node, TypeScript, HTTP | porta base + 8; só as rotas da vitrine, sem login; grava em `.dados/marcas.json`     | rotas das telas do CMS, cookie `__Host-cms_sessao`; `CORE_TOKEN_CMS` (⚠ DV-1)            |
| Core                     | `apps/core`                     | Node, TypeScript, HTTP | porta base + 9, em `127.0.0.1`; sem token; estado num arquivo JSON (`CORE_DADOS`)    | `/core/v1`, token de serviço por chamador, rede interna (SDD-00 R-21)                    |
| Banco                    | Supabase `sinergia-ib-dev`      | PostgreSQL             | **não usado** (o core grava em arquivo)                                              | esquema `core`, papel `core_app`, Data API desligada (SDD-00 §3.1)                       |
| Caixa de e-mail          | `apps/caixa-simulada` (SDD-B2)  | Node                   | `scripts/demo/caixa-de-email.mjs` só na demo                                         | adaptador `EnviadorDeEmail`; caixa simulada no teste, provedor real depois (ADR-002)     |
| Provedor de login        | externo                         | OIDC                   | não existe                                                                           | conta corporativa da Sinergia, para retaguarda e CMS (SDD-B3 DR-02)                      |

Portas de hoje: `scripts/servir-apps.mjs`. A porta de entrada (base) serve o IB e faz proxy de `/api/cms/` (CMS), `/api/` (BFF), `/core/admin/` (core) e `/retaguarda` (Retaguarda).

## 2. Hoje (core simulado)

Fonte: código em `apps/` e `scripts/servir-apps.mjs`; `gestao-projeto/arquitetura.md`, passos 3 a 6.

```mermaid
flowchart LR
  CLI(["Cliente PJ"])
  VIS(["Visitante"])
  OPE(["Operador"])

  subgraph navegador["Navegador"]
    IB["IB web<br/>apps/ib"]
    COM["Comercial<br/>apps/comercial"]
    RET["Retaguarda<br/>apps/retaguarda"]
  end
  APP["App<br/>apps/app · Expo"]

  subgraph local["127.0.0.1 · servidor da raiz"]
    PX["Proxy da raiz<br/>porta base"]
    BFF["BFF<br/>apps/bff · base+11"]
    CMS["CMS<br/>apps/cms · base+8"]
    CORE["Core simulado<br/>apps/core · base+9"]
    ARQ[("core/.dados<br/>arquivo JSON")]
    ARQC[("cms/.dados/marcas.json")]
  end

  CLI --> IB
  CLI --> APP
  VIS --> COM
  OPE --> RET

  IB -- "HTTP JSON /api/*<br/>X-Sessao: userId" --> PX
  IB -- "HTTP /api/cms/marcas/:id<br/>sem credencial" --> PX
  APP -- "HTTP JSON /api/contas<br/>X-Sessao: usuario-demo" --> BFF
  COM -- "HTTP POST/PUT /api/cms/marcas<br/>sem credencial" --> PX
  RET -- "HTTP /core/admin/*<br/>sem credencial ⚠ DV-2" --> PX

  PX -- "/api/" --> BFF
  PX -- "/api/cms/" --> CMS
  PX -- "/core/admin/" --> CORE

  BFF -- "HTTP JSON /core/*<br/>sem token" --> CORE
  CORE -- "arquivo, fila serializada" --> ARQ
  CMS -- "arquivo" --> ARQC
```

**Legenda.** Caixa = contêiner; cilindro = dado guardado; seta = quem chama quem, com protocolo e credencial. Tudo roda numa máquina só, em `127.0.0.1`. Não há token entre serviços nem login de verdade: o BFF reconhece duas sessões fixas (`usuario-demo`, `usuario-atlas`). O Supabase ainda não aparece porque o core grava em arquivo. A seta da Retaguarda pula o BFF (⚠ DV-2). Origem: `arquitetura.md` (passos 5 e 6), SDD-00 §1, SDD-B3 §1.2 item 11 e §10, SDD-B4 §10.

## 3. Alvo (SDDs)

Fonte: SDD-00, SDD-B1, SDD-B2, SDD-B3, SDD-B4 e SDD-08 D-03.

```mermaid
flowchart LR
  CLI(["Cliente PJ"])
  VIS(["Visitante"])
  OPE(["Operador da Sinergia"])

  subgraph telas["Telas"]
    IB["IB web<br/>apps/ib"]
    APP["App<br/>apps/app"]
    COM["Comercial<br/>apps/comercial"]
    CMSW["Telas do CMS<br/>apps/cms-web ⚠ DV-4"]
    RET["Retaguarda<br/>apps/retaguarda"]
  end

  subgraph bffs["BFFs · rede interna"]
    BFF["BFF do IB e app<br/>+ módulo comercial<br/>apps/bff"]
    BFFC["BFF do CMS<br/>apps/cms"]
    BFFR["BFF da retaguarda<br/>apps/bff-retaguarda"]
  end

  CORE["Core<br/>apps/core · /core/v1"]
  DB[("Supabase PostgreSQL<br/>esquema core")]
  OIDC["Provedor OIDC<br/>conta corporativa"]
  MAIL["Enviador de e-mail<br/>caixa simulada no teste"]

  CLI --> IB
  CLI --> APP
  VIS --> COM
  OPE --> RET
  OPE --> CMSW

  IB -- "HTTPS /api/*<br/>cookie __Host-ib_sessao<br/>parceiro pelo Host" --> BFF
  APP -- "HTTPS /api/*<br/>Authorization: Bearer sessão<br/>X-Parceiro, X-Canal: app" --> BFF
  COM -- "HTTPS POST /api/comercial/pedidos<br/>anônimo, Idempotency-Key" --> BFF
  COM -- "HTTPS /api/cms/marcas<br/>anônimo, só vitrine ⚠ DV-3" --> BFFC
  CMSW -- "HTTPS /api/cms/*<br/>cookie __Host-cms_sessao" --> BFFC
  RET -- "HTTPS /retaguarda/api/*<br/>cookie __Host-rt_sessao" --> BFFR

  BFF -- "HTTP /api/cms/publico, marcas<br/>sem sessão" --> BFFC
  BFF -- "HTTP /core/v1/*<br/>Bearer CORE_TOKEN_BFF<br/>X-Parceiro, X-Ator, X-Canal" --> CORE
  BFF -- "SMTP ou API" --> MAIL
  BFFC -- "HTTP /core/v1/cms/*<br/>Bearer CORE_TOKEN_CMS + X-Sessao ⚠ DV-1" --> CORE
  BFFR -- "HTTP /core/v1/admin/*<br/>Bearer CORE_TOKEN_RETAGUARDA<br/>X-Ator: operador, X-Motivo" --> CORE
  BFFR -- "OIDC code + PKCE" --> OIDC
  RET -. "atalho SSO, ticket" .-> CMSW

  CORE -- "pg, TLS<br/>papel core_app<br/>pooler modo sessão" --> DB
```

**Legenda.** Caixa = contêiner; cilindro = banco; seta cheia = chamada, com caminho e credencial; seta tracejada = só um link de navegação (o ticket de SSO, SDD-B4 §1 Caminho). As telas nunca falam com o core. Cada BFF chama o core com um token de serviço próprio, comparado em tempo constante (SDD-00 §6.5); toda escrita leva `Idempotency-Key`. Só o core abre conexão com o Supabase, com o papel `core_app`, sem a chave de serviço e sem a Data API (SDD-00 §3.1 P2, P3; §6.4). O core escuta só na rede interna (R-21). Origem: SDD-00, SDD-B1 §4.1, SDD-B2 §Caminho, SDD-B3 §4.1 e §4.2, SDD-B4 §2.

## 4. Credenciais por ligação (alvo)

```mermaid
flowchart TB
  subgraph usuario["Credencial de pessoa"]
    C1["cookie __Host-ib_sessao<br/>IB web"]
    C2["Bearer sessão<br/>App"]
    C3["cookie __Host-cms_sessao<br/>CMS"]
    C4["cookie __Host-rt_sessao<br/>Retaguarda, via OIDC + 2º fator"]
  end
  subgraph servico["Credencial de serviço"]
    T1["CORE_TOKEN_BFF"]
    T2["CORE_TOKEN_CMS ⚠ DV-1"]
    T3["CORE_TOKEN_RETAGUARDA"]
    T4["papel core_app"]
  end
  C1 --> T1
  C2 --> T1
  C3 --> T2
  C4 --> T3
  T1 --> T4
  T2 --> T4
  T3 --> T4
```

**Legenda.** Coluna da esquerda: o que a tela mostra ao BFF. Coluna da direita: o que o BFF mostra ao core, e o que o core mostra ao banco. Seta = "vira", no BFF ou no core. Nenhuma credencial de pessoa chega ao core: o BFF troca a sessão por token de serviço e `X-Ator` ou `X-Sessao`. Origem: SDD-00 §6.5, SDD-B1 §4.1, SDD-B3 §4.1, SDD-B4 §2.

| Ligação                        | Protocolo       | Credencial                                                  | Fonte                    |
| ------------------------------ | --------------- | ----------------------------------------------------------- | ------------------------ |
| IB web → BFF                   | HTTPS, JSON     | cookie `__Host-ib_sessao`; parceiro pelo `Host`             | SDD-B1 §4.1              |
| App → BFF                      | HTTPS, JSON     | `Authorization: Bearer`; `X-Parceiro`; `X-Canal: app`       | SDD-B1 §4.1              |
| Comercial → BFF                | HTTPS, JSON     | anônimo; origem conferida, limite por IP, `Idempotency-Key` | SDD-B2 §Caminho          |
| Comercial → BFF do CMS         | HTTPS, JSON     | anônimo, só a marca da vitrine                              | SDD-B4 D-12              |
| Telas do CMS → BFF do CMS      | HTTPS, JSON     | cookie `__Host-cms_sessao`; `Origin` nas escritas           | SDD-B4 §2                |
| Retaguarda → BFF da retaguarda | HTTPS, JSON     | cookie `__Host-rt_sessao`, mesmo domínio                    | SDD-B3 §4.1              |
| BFF → BFF do CMS               | HTTP interno    | sem sessão (dado público)                                   | SDD-B4 §2                |
| BFF → core                     | HTTP interno    | `Bearer CORE_TOKEN_BFF`                                     | SDD-00 §2.1              |
| BFF do CMS → core              | HTTP interno    | `Bearer CORE_TOKEN_CMS` + `X-Sessao`                        | SDD-B4 §2, SDD-08 D-03   |
| BFF da retaguarda → core       | HTTP interno    | `Bearer CORE_TOKEN_RETAGUARDA` + `X-Ator`, `X-Motivo`       | SDD-00 §2.1, SDD-B3 §4.1 |
| BFF da retaguarda → OIDC       | HTTPS           | Authorization Code + PKCE, cliente confidencial             | SDD-B3 §4.2              |
| Core → Supabase                | PostgreSQL, TLS | papel `core_app` (nunca a chave de serviço)                 | SDD-00 §3.1, §6.4        |

## 5. Divergências entre as fontes

- **DV-1 · Quantos chamadores o core tem.** SDD-00 §2.1 e `arquitetura.md` (tabela "Quem pode usar o quê") dizem que só **dois** BFFs falam com o core. O SDD-08 D-03 e o SDD-B4 §2 criam um terceiro, o BFF do CMS, com `CORE_TOKEN_CMS`. **Recomendação:** aceitar três tokens (o do CMS só nas rotas `/core/v1/cms/*` e nas solicitações de origem `cms`) e atualizar o SDD-00 §2.1, §6.5 e a tabela do `arquitetura.md` num cartão próprio. Separar o token do CMS mantém o princípio do menor acesso.
- **DV-2 · Retaguarda chama o core direto, hoje.** O proxy da raiz manda `/core/admin/*` do navegador ao core, sem token. Isso fere `arquitetura.md` ("Retaguarda não pode usar core direto") e o SDD-00 R-21. O SDD-B3 (§1.2 item 11 e §10) já prevê a migração. **Recomendação:** até o BFF da retaguarda existir, a rota fica só em `127.0.0.1` e só na demo; nenhuma publicação fora da máquina com esse proxy ligado.
- **DV-3 · Marca da vitrine fora do Supabase.** `arquitetura.md` diz que só o core grava dados. O SDD-B4 D-12 mantém a marca da vitrine (anônima, do Monte seu banco) no arquivo do `apps/cms`. **Recomendação:** aceitar enquanto for só demonstração (não é dado de cliente nem de parceiro); quando o pedido do Comercial (SDD-B2) for para o core, a marca anexada ao pedido vai junto e o arquivo passa a ser só rascunho do visitante, com prazo de vida.
- **DV-4 · Onde ficam as telas do CMS e a porta do BFF do CMS.** `arquitetura.md` tem um único "CMS"; o SDD-B4 separa servidor (`apps/cms`) de telas, e o D-11 está aberto. A porta base + 12 já foi tomada pelo BFF da retaguarda (SDD-B3 §4.1). **Recomendação:** seguir o SDD-B4 D-11 (`apps/cms-web` para as telas, `apps/cms` continua servidor) e reservar a porta base + 13 para as telas do CMS. Decisão do Tide, cartão de devops.
- **DV-5 · Onde mora o conteúdo do CMS.** O SDD-09 D-04 diz que "o CMS guarda o conteúdo em versões"; o SDD-B4 D-01 põe o conteúdo em `core.cms_*`, gravado só pelo core. **Recomendação:** seguir o SDD-B4 (é o mais novo e segue a decisão de 14/12); ajustar o texto do SDD-09 D-04 quando ele for revisto.
- **DV-6 · Quem lê a marca do cliente para o IB.** `arquitetura.md` (Caminho dos dados) põe o BFF entre o IB e o CMS; hoje o IB lê `/api/cms/marcas/:id` direto. O SDD-B1 (`GET /api/parceiro`) e o SDD-B4 §10 já levam a leitura para o BFF. **Recomendação:** seguir os SDDs; a leitura direta sai junto com a etapa do login do SDD-B1.

## 6. O que muda de hoje para o alvo

| Ligação            | Hoje                           | Alvo                                           | Cartão ou SDD     |
| ------------------ | ------------------------------ | ---------------------------------------------- | ----------------- |
| Core → dados       | arquivo JSON                   | Supabase, papel `core_app`                     | SDD-00 §6.4, D-01 |
| BFF → core         | sem token, `/core/*`           | `Bearer CORE_TOKEN_BFF`, `/core/v1/*`          | SDD-00 §4.1       |
| IB e app → BFF     | `X-Sessao` com id fixo         | cookie (web) ou `Bearer` (app), sessão no core | SDD-B1, SDD-01    |
| IB → marca         | direto no CMS                  | `GET /api/parceiro` no BFF                     | SDD-B1 §4.2.1     |
| Retaguarda → core  | direto pelo proxy              | pelo BFF da retaguarda                         | SDD-B3            |
| Comercial → pedido | não existe                     | BFF, módulo comercial                          | SDD-B2            |
| CMS                | só marca da vitrine, sem login | BFF do CMS com telas, dado no core             | SDD-B4            |
