# C4 · Contêineres

**Situação:** proposta do arquiteto · **Data:** 19/12/2026 · **Cartão:** P75-ARQ-C4-CONTEINERES · **Épico:** CORE-TEC

Este documento mostra os contêineres do Portal IB Whitelabel (cada coisa que roda sozinha: um site, um servidor, um banco), quem fala com quem, por qual protocolo e com qual credencial. Há duas fotografias: **hoje** (core simulado, como o código está em `apps/`) e **alvo** (o que os SDDs pedem). Onde as fontes não batem, o diagrama marca **⚠ DV-n** e a seção 5 traz a dúvida com a recomendação.

## Fontes

| Fonte                                              | O que vale dela aqui                                                                                                                                                                                                |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `gestao-projeto/arquitetura.md` (decisão de 14/12) | Fronteiras: tela nunca fala com o core; só o core grava no Supabase; Comercial e IB não se conhecem                                                                                                                 |
| Tide, 19/12                                        | **O Comercial é independente:** usa só os componentes compartilhados (`@ib/ui`, `@ib/tema`), em nível de projeto; não se liga ao core, a BFF nenhum, ao CMS, ao IB nem à retaguarda. Nenhum BFF guarda dado próprio |
| SDD-00 §2.1, §4.1, §6.4, §6.5, R-21                | Tokens de serviço, cabeçalhos do core, `/core/v1`, conexão `pg` com o papel `core_app`                                                                                                                              |
| SDD-B1 §4.1, §4.2                                  | BFF do IB e do app: cookie no web, `Bearer` no app, `X-Parceiro` e `X-Canal`                                                                                                                                        |
| SDD-B2 §Caminho (revisto em 19/12)                 | Servidor próprio do Comercial, dentro de `apps/comercial`; o pedido vai por e-mail à Sinergia                                                                                                                       |
| SDD-B3 §1.2, §4.1, §4.2                            | BFF da retaguarda (`apps/bff-retaguarda`), OIDC com segundo fator, cookie `__Host-rt_sessao`                                                                                                                        |
| SDD-B4 §2, §4.4, D-01, D-11, D-12                  | BFF do CMS (`apps/cms`), telas do CMS, `CORE_TOKEN_CMS`, conteúdo em `core.cms_*`                                                                                                                                   |
| SDD-08 D-03                                        | Token próprio do CMS no core                                                                                                                                                                                        |
| Código: `scripts/servir-apps.mjs`, `apps/*/src`    | Portas, proxies e cabeçalhos de hoje                                                                                                                                                                                |

## 1. Lista de contêineres

| Contêiner             | Pasta                               | Tecnologia             | Hoje                                                                                                                                            | Alvo                                                                                                   |
| --------------------- | ----------------------------------- | ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| IB web                | `apps/ib`                           | React 19, Vite (SPA)   | porta base + 7, atrás do proxy da raiz; modo `VITE_SERVICOS=simulado` dispensa o BFF                                                            | só fala com o BFF (SDD-B1); a marca vem por `GET /api/parceiro`                                        |
| App                   | `apps/app`                          | React Native, Expo     | `EXPO_PUBLIC_BFF_URL`; modo demo (`EXPO_PUBLIC_MODO_DEMO`) usa dados locais                                                                     | só fala com o BFF, sessão em `expo-secure-store` (SDD-B1 §4.1)                                         |
| Comercial             | `apps/comercial`                    | React 19, Vite (SPA)   | porta base: é a porta de entrada e o proxy da raiz (⚠ DV-8); grava a marca da vitrine no CMS (⚠ DV-3); prévia do IB por proxy `/__ib/` (⚠ DV-7) | solução isolada: só `@ib/ui` e `@ib/tema`; marca no navegador; pedido pelo servidor do Comercial       |
| Servidor do Comercial | `apps/comercial` (proposta, SDD-B2) | Node, TypeScript, HTTP | **não existe**; o pedido fica no navegador (`demoSender`) ou vai à caixa da demo                                                                | recebe o pedido, monta o pacote e manda o e-mail à Sinergia; sem banco, sem token de core              |
| Telas do CMS          | `apps/cms-web` (proposta, D-11)     | React 19, Vite (SPA)   | **não existem**                                                                                                                                 | só falam com o BFF do CMS (SDD-B4 §2)                                                                  |
| Retaguarda            | `apps/retaguarda`                   | React 19, Vite (SPA)   | porta base + 10, em `/retaguarda/`; chama `/core/admin/*` **direto** (⚠ DV-2)                                                                   | só fala com o BFF da retaguarda, em `/retaguarda/api/*` (SDD-B3 §4.1)                                  |
| BFF (IB e app)        | `apps/bff`                          | Node, TypeScript, HTTP | porta base + 11; sessão fixa por `X-Sessao: <userId>` (`sessoes.ts`)                                                                            | sessão no core (SDD-01), cookie ou `Bearer`; `CORE_TOKEN_BFF`                                          |
| BFF da retaguarda     | `apps/bff-retaguarda`               | Node, TypeScript, HTTP | **não existe**                                                                                                                                  | porta base + 12; OIDC; `CORE_TOKEN_RETAGUARDA` (SDD-B3)                                                |
| BFF do CMS            | `apps/cms`                          | Node, TypeScript, HTTP | porta base + 8; só as rotas da vitrine, sem login; grava em `.dados/marcas.json`                                                                | rotas das telas do CMS, cookie `__Host-cms_sessao`; `CORE_TOKEN_CMS` (⚠ DV-1)                          |
| Core                  | `apps/core`                         | Node, TypeScript, HTTP | porta base + 9, em `127.0.0.1`; sem token; estado num arquivo JSON (`CORE_DADOS`)                                                               | `/core/v1`, token de serviço por chamador, rede interna (SDD-00 R-21)                                  |
| Banco                 | Supabase `sinergia-ib-dev`          | PostgreSQL             | **não usado** (o core grava em arquivo)                                                                                                         | esquema `core`, papel `core_app`, Data API desligada (SDD-00 §3.1)                                     |
| Caixa de e-mail       | `apps/caixa-simulada` (SDD-B2)      | Node                   | `scripts/demo/caixa-de-email.mjs` só na demo                                                                                                    | ferramenta de teste; o servidor do Comercial entrega nela no teste e no provedor real depois (ADR-002) |
| Provedor de login     | externo                             | OIDC                   | não existe                                                                                                                                      | conta corporativa da Sinergia, para retaguarda e CMS (SDD-B3 DR-02)                                    |

Portas de hoje: `scripts/servir-apps.mjs`. A porta de entrada (base) é o Vite do **Comercial** (`subir(comercial, entrada)`), que serve o site Comercial, repassa o IB em `/__ib/` (pelo `apps/comercial/vite.config.ts`) e faz proxy de `/api/cms/` (CMS), `/api/` (BFF), `/core/admin/` (core) e `/retaguarda` (Retaguarda).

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
    PX["Proxy da raiz<br/>porta base · é o Vite do Comercial ⚠ DV-8"]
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
  COM -- "HTTP POST/PUT /api/cms/marcas<br/>sem credencial ⚠ DV-3" --> PX
  COM -- "proxy /entrar, /banco… ao IB<br/>prévia ⚠ DV-7" --> IB
  RET -- "HTTP /core/admin/*<br/>sem credencial ⚠ DV-2" --> PX

  PX -- "/api/" --> BFF
  PX -- "/api/cms/" --> CMS
  PX -- "/core/admin/" --> CORE

  BFF -- "HTTP JSON /core/*<br/>sem token" --> CORE
  CORE -- "arquivo, fila serializada" --> ARQ
  CMS -- "arquivo" --> ARQC
```

**Legenda.** Caixa = contêiner; cilindro = dado guardado; seta = quem chama quem, com protocolo e credencial. Tudo roda numa máquina só, em `127.0.0.1`. Não há token entre serviços nem login de verdade: o BFF reconhece duas sessões fixas (`usuario-demo`, `usuario-atlas`). O Supabase ainda não aparece porque o core grava em arquivo. A seta da Retaguarda pula o BFF (⚠ DV-2). As duas setas do Comercial (CMS e IB) são o código de hoje e somem no alvo (⚠ DV-3, DV-7). O "proxy da raiz" aparece separado para ler melhor, mas no código é o próprio servidor Vite do Comercial; essa ligação também some no alvo (⚠ DV-8). Origem: `arquitetura.md` (passos 5 e 6), SDD-00 §1, SDD-B3 §1.2 item 11 e §10, SDD-B4 §10.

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
    CMSW["Telas do CMS<br/>apps/cms-web ⚠ DV-4"]
    RET["Retaguarda<br/>apps/retaguarda"]
  end

  subgraph comercial["Comercial · solução isolada"]
    COM["Comercial<br/>apps/comercial"]
    SCOM["Servidor do Comercial<br/>apps/comercial · sem banco"]
    UIP["componentes compartilhados<br/>@ib/ui, @ib/tema, versão fixa"]
  end

  subgraph bffs["BFFs · rede interna"]
    BFF["BFF do IB e app<br/>apps/bff"]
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
  COM -- "HTTPS POST /api/pedidos<br/>anônimo, Idempotency-Key" --> SCOM
  COM -. "usa no build" .-> UIP
  CMSW -- "HTTPS /api/cms/*<br/>cookie __Host-cms_sessao" --> BFFC
  RET -- "HTTPS /retaguarda/api/*<br/>cookie __Host-rt_sessao" --> BFFR

  BFF -- "HTTP /api/cms/publico, marcas<br/>sem sessão" --> BFFC
  BFF -- "HTTP /core/v1/*<br/>Bearer CORE_TOKEN_BFF<br/>X-Parceiro, X-Ator, X-Canal" --> CORE
  SCOM -- "SMTP ou API<br/>pacote do pedido" --> MAIL
  MAIL -. "a Sinergia lê e importa o pacote<br/>na retaguarda, fora do Comercial" .-> OPE
  BFFC -- "HTTP /core/v1/cms/*<br/>Bearer CORE_TOKEN_CMS + X-Sessao ⚠ DV-1" --> CORE
  BFFR -- "HTTP /core/v1/admin/*<br/>Bearer CORE_TOKEN_RETAGUARDA<br/>X-Ator: operador, X-Motivo" --> CORE
  BFFR -- "OIDC code + PKCE" --> OIDC
  RET -. "atalho SSO, ticket" .-> CMSW

  CORE -- "pg, TLS<br/>papel core_app<br/>pooler modo sessão" --> DB
```

**Legenda.** Caixa = contêiner; cilindro = banco; seta cheia = chamada, com caminho e credencial; seta tracejada = não é chamada entre contêineres (o ticket de SSO, SDD-B4 §1 Caminho; o uso dos componentes no build; o pacote que a pessoa da Sinergia leva do e-mail à retaguarda). **O Comercial não tem seta para BFF, CMS, core, IB ou retaguarda, nem recebe seta deles** (Tide, 19/12). As telas nunca falam com o core. Cada BFF chama o core com um token de serviço próprio, comparado em tempo constante (SDD-00 §6.5); toda escrita leva `Idempotency-Key`. Só o core abre conexão com o Supabase, com o papel `core_app`, sem a chave de serviço e sem a Data API (SDD-00 §3.1 P2, P3; §6.4). O core escuta só na rede interna (R-21). Origem: SDD-00, SDD-B1 §4.1, SDD-B2 §Caminho, SDD-B3 §4.1 e §4.2, SDD-B4 §2.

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
| Comercial → seu servidor       | HTTPS, JSON     | anônimo; origem conferida, limite por IP, `Idempotency-Key` | SDD-B2 §Caminho          |
| Servidor do Comercial → e-mail | SMTP ou API     | credencial do provedor, só no servidor do Comercial         | SDD-B2 §4.1              |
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
- **DV-3 · Marca da vitrine no CMS (hoje).** O código grava a marca do Monte seu banco no `apps/cms` (`apps/comercial/src/features/vitrine/editor/marcaCms.ts`, `POST/PUT /api/cms/marcas`), e o SDD-B4 D-12 descreve isso. Pela regra do Tide de 19/12, o Comercial não fala com o CMS. **Recomendação:** no alvo, a marca fica no navegador (armazenamento da aba) e segue junto com o pedido para o servidor do Comercial; o `marcaCms.ts` e as rotas da vitrine no CMS saem num cartão de front-web e num de backend. O código não foi mudado neste cartão; o SDD-B4 D-12 precisa ser revisto (fora dos arquivos deste cartão).
- **DV-7 · O Comercial ainda se liga ao IB (hoje).** `apps/comercial/vite.config.ts` e `scripts/demo/iniciar.mjs` repassam `/entrar`, `/banco`, `/tema`, `/componentes`, `/brands` ao IB; `BrandEditor.tsx` lê a sessão do IB (`@ib/contratos/sessao`); a prévia usa `@ib/contratos/bancos`. **Recomendação:** a prévia passa a usar só telas do próprio Comercial (já existe `features/vitrine/previa/`); o proxy e a leitura da sessão saem; o que o Comercial usa de `@ib/contratos` vira dado do próprio projeto. Cartão de front-web; o código não foi mudado aqui.
- **DV-8 · O Comercial é a porta de entrada do dev (hoje).** `scripts/servir-apps.mjs` sobe o Vite do Comercial na porta base com o proxy de `/api/` (BFF), `/api/cms/` (CMS), `/core/admin/` (core) e `/retaguarda` (retaguarda); `scripts/demo/iniciar.mjs` faz o mesmo na demo. O Comercial vira, na prática, o portão das outras soluções, o que fere a regra do Tide de 19/12, e a rota `/api/pedidos` do SDD-B2 cairia no proxy `/api/` → BFF. **Recomendação:** porta de entrada num proxy neutro em `scripts/`, que não pertence a nenhuma solução; o Comercial sobe sozinho na porta dele e só repassa `/api/pedidos` ao próprio servidor (SDD-B2 B2-18). Cartão de devops, com ok do Tide; o código não foi mudado aqui.
- **DV-4 · Onde ficam as telas do CMS e a porta do BFF do CMS.** `arquitetura.md` tem um único "CMS"; o SDD-B4 separa servidor (`apps/cms`) de telas, e o D-11 está aberto. A porta base + 12 já foi tomada pelo BFF da retaguarda (SDD-B3 §4.1). **Recomendação:** seguir o SDD-B4 D-11 (`apps/cms-web` para as telas, `apps/cms` continua servidor) e reservar a porta base + 13 para as telas do CMS. Decisão do Tide, cartão de devops.
- **DV-5 · Onde mora o conteúdo do CMS.** O SDD-09 D-04 diz que "o CMS guarda o conteúdo em versões"; o SDD-B4 D-01 põe o conteúdo em `core.cms_*`, gravado só pelo core. **Recomendação:** seguir o SDD-B4 (é o mais novo e segue a decisão de 14/12); ajustar o texto do SDD-09 D-04 quando ele for revisto.
- **DV-6 · Quem lê a marca do cliente para o IB.** `arquitetura.md` (Caminho dos dados) põe o BFF entre o IB e o CMS; hoje o IB lê `/api/cms/marcas/:id` direto. O SDD-B1 (`GET /api/parceiro`) e o SDD-B4 §10 já levam a leitura para o BFF. **Recomendação:** seguir os SDDs; a leitura direta sai junto com a etapa do login do SDD-B1.

## 6. O que muda de hoje para o alvo

| Ligação            | Hoje                                                              | Alvo                                           | Cartão ou SDD      |
| ------------------ | ----------------------------------------------------------------- | ---------------------------------------------- | ------------------ |
| Core → dados       | arquivo JSON                                                      | Supabase, papel `core_app`                     | SDD-00 §6.4, D-01  |
| BFF → core         | sem token, `/core/*`                                              | `Bearer CORE_TOKEN_BFF`, `/core/v1/*`          | SDD-00 §4.1        |
| IB e app → BFF     | `X-Sessao` com id fixo                                            | cookie (web) ou `Bearer` (app), sessão no core | SDD-B1, SDD-01     |
| IB → marca         | direto no CMS                                                     | `GET /api/parceiro` no BFF                     | SDD-B1 §4.2.1      |
| Retaguarda → core  | direto pelo proxy                                                 | pelo BFF da retaguarda                         | SDD-B3             |
| Comercial → pedido | não existe                                                        | servidor do próprio Comercial, por e-mail      | SDD-B2             |
| Comercial → CMS    | grava a marca da vitrine                                          | nenhuma ligação; marca no navegador            | SDD-B2, DV-3       |
| Comercial → IB     | proxy da prévia, sessão do IB                                     | nenhuma ligação; prévia própria                | DV-7               |
| Porta de entrada   | Vite do Comercial, com proxy para IB, BFF, CMS, core e retaguarda | proxy neutro; o Comercial sobe sozinho         | DV-8, SDD-B2 B2-18 |
| CMS                | só marca da vitrine, sem login                                    | BFF do CMS com telas, dado no core             | SDD-B4             |
