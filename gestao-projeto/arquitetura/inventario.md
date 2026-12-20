# Inventário técnico: o que existe hoje

**Situação:** retrato do código em 19/12/2026, feito pelo arquiteto · **Cartão:** P72-ARQ-INVENTARIO · **Épico:** CORE-TEC · **Base:** `origin/develop` (commit `06c7021`).

Este documento diz **o que existe hoje** em `apps/` e `packages/`, onde está, o que é simulado e o que falta para chegar ao alvo dos SDDs. Não decide nada novo: onde as fontes discordam, há uma **dúvida marcada** (`DI-nn`) com a recomendação. As decisões continuam em [`arquitetura.md`](../arquitetura.md), em [`02-decisoes.md`](../02-decisoes.md) e nos SDDs de [`sdd/`](sdd/).

Fontes lidas: `gestao-projeto/arquitetura.md`; SDD-00 (fundação), SDD-03 a SDD-08, SDD-10, SDD-B1 a SDD-B4; `package.json` de cada workspace; `scripts/servir-apps.mjs`, `scripts/demo/iniciar.mjs`, `scripts/check-fronteiras.mjs`; o código citado em cada tabela.

## Em uma frase

Hoje existem **sete apps e três pacotes**. Só **contas, saldo, extrato e TEF entre contas da mesma sessão** passam pelo caminho de verdade (IB → BFF → core); tudo o mais do IB (Pix, boletos, cobrança, aprovações, cartões, crédito etc.) é **simulado no próprio navegador**. O core guarda tudo num **arquivo JSON** (`apps/core/.dados/core.json`), não no Supabase.

## Como ler

- **Simulado** = dado inventado que mora no front (`apps/ib/src/servicos/simulado`, `apps/ib/src/demo`, `apps/app/src/servicos/demo.ts`) ou num arquivo JSON local. Nada aqui é dinheiro real.
- **Alvo** = o que o SDD citado descreve. Todos os SDDs ainda são **proposta** (18 e 19/12).
- Portas: a raiz sobe tudo a partir de uma **porta base** (5173 em `npm run dev`, 4173 em `npm run preview`, ou `--port`). As outras são base + deslocamento (tabela na seção 3).

---

## 1. Mapa de hoje

```mermaid
flowchart LR
  subgraph navegador["Navegador"]
    COM["apps/comercial<br/>porta base"]
    IB["apps/ib<br/>base+7, caminho /__ib/"]
    RET["apps/retaguarda<br/>base+10, caminho /retaguarda/"]
    APP["apps/app<br/>Expo web, porta própria"]
  end

  subgraph servicos["Node no 127.0.0.1"]
    BFF["apps/bff<br/>base+11"]
    CMS["apps/cms<br/>base+8"]
    CORE["apps/core<br/>base+9"]
  end

  ARQC[("apps/cms/.dados/marcas.json")]
  ARQ[("apps/core/.dados/core.json")]
  SIM["Simulado no front<br/>apps/ib/src/servicos/simulado"]

  COM -- "proxy de páginas /entrar, /banco..." --> IB
  COM -- "POST e PUT /api/cms/marcas" --> CMS
  IB -- "GET /api/cms/marcas/id" --> CMS
  IB -- "/api/contas/* com X-Sessao" --> BFF
  IB -. "todo o resto" .-> SIM
  APP -- "/api/contas/* com X-Sessao" --> BFF
  BFF -- "/core/contas, /core/transferencias" --> CORE
  RET -- "/core/admin/* direto (DI-01)" --> CORE
  CMS --> ARQC
  CORE --> ARQ

  linkStyle 7 stroke:#e3120b,stroke-width:3px,color:#e3120b
```

**Legenda.** Caixas são projetos de `apps/`; cilindros são arquivos JSON locais (não há banco). Seta cheia = chamada HTTP que existe no código; seta tracejada = o front usa dado simulado em vez de chamar alguém. A **seta vermelha** é a retaguarda falando com o core sem BFF, o que o `arquitetura.md` e o SDD-B3 proíbem no alvo (dúvida DI-01). Todas as chamadas do navegador passam pelo proxy do Vite da porta base (`scripts/servir-apps.mjs`), por isso não há CORS; esse Vite é o do Comercial, uma ligação que some no alvo (DI-07). **Fonte:** código de `scripts/servir-apps.mjs`, `apps/ib/src/servicos/index.ts`, `apps/retaguarda/src/admin.ts`, `apps/bff/src/clienteCore.ts`; comparado com o diagrama "Caminho dos dados" de `arquitetura.md`.

---

## 2. Apps

### 2.1 `apps/ib` — Internet Banking (o produto)

| Item              | Hoje                                                                                                                                                                                                                                                                                                                                                                      |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| O que faz         | O IB PJ inteiro: acesso, home, extrato, transferências, Pix, cobrança, boletos/DDA, aprovações, cartões, crédito, limites, multicontas, tarifas, ajuda, tours, laboratório de tema (`src/features/*`, 19 pastas)                                                                                                                                                          |
| Tecnologias       | Vite 8, React 19.3, TypeScript 7, Tailwind 4.3, React Router 8.5, zod 4.6, radix-ui 1.8, TanStack Table 9, date-fns 4, jsPDF 4, qrcode, jsQR, dnd-kit, driver.js                                                                                                                                                                                                          |
| Porta             | base + 7 (`IB_PORT`), só em 127.0.0.1; o visitante entra pela porta base, que repassa `/entrar`, `/banco`, `/tema`, `/componentes`, `/brands` para `/__ib/` (`apps/comercial/vite.config.ts`)                                                                                                                                                                             |
| Rotas que expõe   | Telas (React Router); nenhuma API                                                                                                                                                                                                                                                                                                                                         |
| Chama             | BFF: `/api/contas`, `/api/contas/{id}`, `/saldo`, `/lancamentos`, `/lancamentos/{id}`, `POST /transferencias` (`src/servicos/api/*.ts`, cabeçalho `X-Sessao`); CMS: `GET /api/cms/marcas/{id}` (`src/servicos/marcas.ts`)                                                                                                                                                 |
| Liga o real       | `VITE_SERVICOS=api` (padrão em `npm run dev`); senão tudo simulado (`src/servicos/http.ts`, `escolherImplementacao`). Na prévia do Comercial e em `npm run demo` é sempre simulado                                                                                                                                                                                        |
| Simulado          | 21 domínios do objeto `servicos` (`src/servicos/index.ts`), com dados em `src/servicos/simulado/*.ts` e `src/demo/*.ts`. **Só `contas`, `lancamentos` e `transferencias` têm versão API**, e a de transferências só cobre **TEF imediata entre contas da própria sessão** (o BFF responde `501` para o resto). Pix, pagamentos, DDA, cobrança, aprovações: 100% simulados |
| Testes            | 76 arquivos de unidade (Vitest + Testing Library) dentro de `src/`; os testes de navegador ficam em `e2e/` na raiz (seção 5)                                                                                                                                                                                                                                              |
| Falta para o alvo | Trocar cada domínio simulado pela API do BFF conforme SDD-03 (contas), SDD-04 (transferências e aprovações), SDD-05 (Pix), SDD-06 (boleto e DDA), SDD-07 (cobrança), SDD-08 (workflow); login real por CPF e cookie (SDD-B1); ler a marca pelo BFF, não pelo CMS (DI-03)                                                                                                  |

### 2.2 `apps/comercial` — site Comercial e Monte seu banco

| Item              | Hoje                                                                                                                                                                                                                                                                                                                        |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| O que faz         | Landing e editor de marca (`src/features/vitrine`). É também a **porta de entrada** do ambiente de dev: serve na porta base e faz proxy para IB, retaguarda, CMS, BFF e core ⚠ DI-07                                                                                                                                        |
| Tecnologias       | Vite 8, React 19.3, Tailwind 4.3, React Router 8.5, `@ib/ui`, `@ib/tema`, `@ib/contratos`                                                                                                                                                                                                                                   |
| Porta             | porta base                                                                                                                                                                                                                                                                                                                  |
| Rotas que expõe   | Telas da vitrine; proxy de `/__ib/`, `/retaguarda/`, `/api/`, `/api/cms/`, `/core/admin/` (`scripts/servir-apps.mjs`)                                                                                                                                                                                                       |
| Chama             | CMS: `POST /api/cms/marcas` e `PUT /api/cms/marcas/{id}` (`src/features/vitrine/editor/marcaCms.ts`) ⚠ DI-08; IB pelo proxy da prévia ⚠ DI-07                                                                                                                                                                               |
| Usa de outros     | `@ib/ui` e `@ib/tema` (permitido: componentes compartilhados); `@ib/contratos/sessao` em `BrandEditor.tsx` (lê a sessão do IB) e `@ib/contratos/bancos` na prévia ⚠ DI-08                                                                                                                                                   |
| Simulado          | O formulário de contato não sai do navegador (`demoSender`); só na demo vai à caixa de e-mail local (`caixaSender`, `/api/mensagens`); a prévia mostra o IB de verdade em modo simulado                                                                                                                                     |
| Testes            | 3 arquivos de unidade; e2e em `e2e/vitrine` e `e2e/contato`                                                                                                                                                                                                                                                                 |
| Falta para o alvo | Solução isolada (Tide, 19/12): SDD-B2, servidor próprio do Comercial que recebe o pedido (lead + marca), monta o pacote e manda o e-mail à Sinergia, sem core, BFF, CMS nem banco; marca no navegador, sem CMS; prévia com telas próprias, sem o IB por dentro; deixa de ser a porta de entrada das outras soluções (DI-07) |

### 2.3 `apps/retaguarda` — operadores

| Item              | Hoje                                                                                                                                                                                                                            |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| O que faz         | Três telas: contas com ajuste de saldo, boletos em aberto com "compensar", restaurar semente (`src/Retaguarda.tsx`, `AjusteSaldo.tsx`, `Boletos.tsx`)                                                                           |
| Tecnologias       | Vite 8, React 19.3, Tailwind 4.3, `@ib/ui`, `@ib/contratos` (sem React Router)                                                                                                                                                  |
| Porta             | base + 10, caminho `/retaguarda/`                                                                                                                                                                                               |
| Chama             | **Core direto**: `GET /core/admin/contas`, `GET /core/admin/boletos?status=aberto`, `POST /core/admin/boletos/{id}/compensar`, `POST /core/admin/ajustes`, `POST /core/admin/semente` (`src/admin.ts`)                          |
| Simulado          | Sem login nem operador; ninguém confere quem fez o ajuste                                                                                                                                                                       |
| Testes            | 2 arquivos de unidade (`Retaguarda.test.tsx`, `admin.test.ts`); e2e em `e2e/retaguarda`                                                                                                                                         |
| Falta para o alvo | SDD-B3: `apps/bff-retaguarda` (porta base + 12), login do operador, motivo obrigatório, 10 telas do menu, `Idempotency-Key` gerada no front; trocar o proxy `/core/admin/` por `/retaguarda/api/` (SDD-B3, etapa M3). Ver DI-01 |

### 2.4 `apps/app` — celular

| Item              | Hoje                                                                                                                                                                                                                        |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| O que faz         | Conta PJ em React Native: entrada, Início, troca e filtro de contas, movimentos, TEF (`src/app/*` são rotas do Expo Router; `src/inicio/`, `src/servicos/`)                                                                 |
| Tecnologias       | Expo 58, Expo Router 58, React Native 0.88, React 19.3, react-native-web 0.21; usa só `@ib/tema` e `@ib/contratos`                                                                                                          |
| Porta             | sem porta fixa: `expo start`, ou `expo export --platform web` + `vite preview` com proxy `/api/contas` → `BFF_URL` (`apps/app/README.md`, `vite.config.mjs`)                                                                |
| Chama             | BFF: `EXPO_PUBLIC_BFF_URL` + `/contas...` com `X-Sessao: usuario-demo` fixo (`src/servicos/bff.ts`, `contas.ts`, `pix.ts`)                                                                                                  |
| Simulado          | `EXPO_PUBLIC_MODO_DEMO=1` desliga o BFF (`src/servicos/demo.ts`). Resumos, aprovações, avisos e token em `src/servicos/resumos.ts`. Pix, Pagar, Cobrar, Aprovações e Ajuda só abrem aviso. O nome `pix.ts` faz TEF, não Pix |
| Testes            | 13 arquivos de unidade (projeto `app` do Vitest); jornada no navegador em `apps/app/jornada.mjs` (fora do `e2e/`)                                                                                                           |
| Falta para o alvo | SDD-B1: mesmo BFF do web com `X-Canal: app`, parceiro pelo ID no build (Q14.12), login por CPF, sessão real; telas de Pix e pagamentos                                                                                      |

### 2.5 `apps/bff` — BFF dos clientes (IB web e app)

| Item              | Hoje                                                                                                                                                                                                                                                                                                       |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| O que faz         | Confere a sessão, autoriza a conta, converte centavos ↔ reais, monta extrato e transferência a partir do core                                                                                                                                                                                              |
| Tecnologias       | Node 24 `node:http` puro (sem framework), TypeScript rodando direto, zod 4.6, `@ib/contratos`                                                                                                                                                                                                              |
| Porta             | base + 11 (`BFF_PORT`), 127.0.0.1                                                                                                                                                                                                                                                                          |
| Rotas que expõe   | `GET /api/contas`; `GET /api/contas/{conta}`; `GET .../saldo`; `GET .../lancamentos`; `GET .../lancamentos/{id}`; `POST .../transferencias` (só TEF imediata). Qualquer outra → `501 nao_implementado` (`src/servidor.ts`)                                                                                 |
| Chama             | Core em `CORE_URL` ou base + 9: `/core/contas/{id}`, `/core/contas/{id}/lancamentos`, `POST /core/transferencias` (`src/clienteCore.ts`)                                                                                                                                                                   |
| Simulado          | **Sessão fixa**: cabeçalho `X-Sessao` com `usuario-demo` (3 contas) ou `usuario-atlas` (1 conta), sem login, senha ou cookie; CNPJ e categoria das contas fixos no código (`src/sessoes.ts`)                                                                                                               |
| Segurança hoje    | Valida entrada com zod; corpo até 16 KB; `Cache-Control: no-store`; `403` para conta de outra sessão; centavos só por `centavos()`, que recusa mais de duas casas. **Falta:** token de serviço para o core, `X-Parceiro`, `X-Ator`, `Idempotency-Key` em cabeçalho, log, limite de taxa                    |
| Testes            | 1 arquivo (`src/servidor.test.ts`), com core falso (`ClienteCore`)                                                                                                                                                                                                                                         |
| Falta para o alvo | SDD-B1: login CPF + senha + token, cookie opaco, parceiro pelo domínio, tabela rota → permissão, menu, `X-Canal`, catálogo de erros, rotas de Pix, pagamentos, aprovações; SDD-00 F4: token e cabeçalhos do core. Não ganha rota do Comercial (Tide, 19/12; SDD-B2). Ver DI-05 (formato do código de erro) |

### 2.6 `apps/cms` — marcas

| Item              | Hoje                                                                                                                                                                                                                                                                                                                                                                                                 |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| O que faz         | Guarda a marca montada na vitrine e a devolve para o IB                                                                                                                                                                                                                                                                                                                                              |
| Tecnologias       | Node `node:http`, zod 4.6, `@ib/tema` (`brandSchema`), `@ib/contratos/marcas`                                                                                                                                                                                                                                                                                                                        |
| Porta             | base + 8 (`CMS_PORT`), 127.0.0.1                                                                                                                                                                                                                                                                                                                                                                     |
| Rotas que expõe   | `POST /api/cms/marcas`; `GET /api/cms/marcas/{id}`; `PUT /api/cms/marcas/{id}` (`src/servidor.ts`). Corpo até 8 MB; imagem PNG, JPEG, WebP ou SVG seguro até 2 MB (`src/validacao.ts`)                                                                                                                                                                                                               |
| Chama             | ninguém                                                                                                                                                                                                                                                                                                                                                                                              |
| Simulado          | Sem login: quem souber o id lê e altera a marca. Grava em **arquivo próprio** `apps/cms/.dados/marcas.json`, com fila que serializa as escritas (`src/repositorio.ts`)                                                                                                                                                                                                                               |
| Testes            | 1 arquivo (`src/servidor.test.ts`)                                                                                                                                                                                                                                                                                                                                                                   |
| Falta para o alvo | SDD-B4: vira o **BFF do CMS**, com login e SSO da retaguarda, Novo parceiro, Base de parceiros, rascunho, versões e publicação pelo workflow (SDD-08); marca de parceiro passa a morar nas tabelas `core.cms_*`, gravadas só pelo core. O SDD-B4 D-12 deixava o arquivo **só para a vitrine**; pela regra do Tide de 19/12, a vitrine sai do CMS (o Comercial não fala com o CMS). Ver DI-02 e DI-08 |

### 2.7 `apps/core` — core bancário simulado

| Item              | Hoje                                                                                                                                                                                                                                                                                                                             |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| O que faz         | Único dono de contas, saldos, lançamentos e boletos. Transfere entre contas, ajusta saldo, compensa boleto, restaura a semente                                                                                                                                                                                                   |
| Tecnologias       | Node `node:http`, zod 4.6, `@ib/contratos/core-contas` e `core-boletos`                                                                                                                                                                                                                                                          |
| Porta             | base + 9 (`CORE_PORT`), 127.0.0.1                                                                                                                                                                                                                                                                                                |
| Rotas que expõe   | `GET /core/contas/{id}`; `GET /core/contas/{id}/lancamentos?de&ate`; `POST /core/transferencias`; `GET /core/admin/contas`; `GET /core/admin/boletos?status`; `POST /core/admin/boletos/{id}/compensar`; `POST /core/admin/ajustes`; `POST /core/admin/semente` (`src/servidor.ts`). Sem `/v1`, sem `/saude`, sem `openapi.json` |
| Chama             | ninguém; lê e grava `apps/core/.dados/core.json` (ou `CORE_DADOS`)                                                                                                                                                                                                                                                               |
| Simulado          | **Armazenamento em arquivo JSON**, uma instância só, fila em memória no lugar de trava de banco (`src/repositorio.ts`, `serializar`). Semente fixa em `src/semente.ts`                                                                                                                                                           |
| Já certo          | Valores em centavos inteiros com `Number.isSafeInteger`; saldo não fica negativo (`422 saldo_insuficiente`); idempotência na transferência pelo campo `idempotencia` (mesma chave com pedido diferente → `409 chave_em_uso`); compensação idempotente pelo estado do boleto; erros `{ erro, mensagem }` em `snake_case`          |
| Falta             | Sem autenticação (qualquer um no 127.0.0.1 chama `/core/admin/*`); sem parceiro (`X-Parceiro`); sem ator; ajuste **sem idempotência**; sem partidas dobradas nem `saldo_apos`; lançamento sem contrapartida; sem estorno; sem trilha nem log; semente aberta sem `CORE_AMBIENTE`                                                 |
| Testes            | 1 arquivo (`src/servidor.test.ts`)                                                                                                                                                                                                                                                                                               |
| Falta para o alvo | SDD-00 etapas F0 a F6 (seção 6): `/core/v1`, tokens de serviço, Postgres no Supabase com `pg`, migrações, partidas dobradas, idempotência genérica, trilha (SDD-10), configuração por parceiro; depois os domínios do SDD-01 ao SDD-08                                                                                           |

---

## 3. Portas e como subir

| Peça       | `npm run dev` (base 5173) | `npm run preview` (base 4173) | Variável de ambiente  | `npm run demo` (`scripts/demo/iniciar.mjs`) |
| ---------- | ------------------------- | ----------------------------- | --------------------- | ------------------------------------------- |
| Comercial  | base                      | base                          | `--port`, `PW_PORT`   | 5401                                        |
| IB         | base + 7                  | base + 7                      | `IB_PORT`             | 5403 (sempre simulado)                      |
| CMS        | base + 8                  | base + 8                      | `CMS_PORT`            | 5402                                        |
| Core       | base + 9                  | base + 9                      | `CORE_PORT`           | 5406                                        |
| Retaguarda | base + 10                 | base + 10                     | —                     | 5404                                        |
| BFF        | base + 11                 | base + 11                     | `BFF_PORT`            | 5405                                        |
| App        | Expo, à parte             | —                             | `EXPO_PUBLIC_BFF_URL` | —                                           |

Reservada pelo SDD-B3: base + 12 para `apps/bff-retaguarda`. O SDD-B4 não fixa porta para o BFF do CMS porque ele é o próprio `apps/cms` (base + 8). Os servidores Node escutam só em `127.0.0.1`; só o Vite da porta base fica exposto.

---

## 4. Pacotes

| Pacote               | O que faz                                                                                                                                                                                                                | Tecnologias                                                                         | Quem usa                                                  | Testes                        | Falta para o alvo                                                                                                                                                                                      |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------- | --------------------------------------------------------- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `packages/contratos` | Esquemas zod e tipos de todos os domínios (31 módulos em `src/`, exportados um a um no `package.json`). Do core: `core-contas.ts`, `core-boletos.ts`; do front: `contas`, `transferencias`, `pix`, `marcas`, `lead` etc. | zod 4.6                                                                             | todos os apps                                             | **1 arquivo** (`cpf.test.ts`) | SDD-00 F0: `core-fundacao.ts`, `rotasCoreV1`, gerador do OpenAPI (`openapi/core.v1.json`) com teste de deriva; schemas novos de cada SDD; testes de contrato para cada módulo (checklist do arquiteto) |
| `packages/tema`      | Paleta, derivação de cores, contraste AA, fundo, `brandSchema`, guardar e compartilhar a marca (`src/*.ts`)                                                                                                              | culori 4, zod 4.6                                                                   | IB, Comercial, CMS, App, `ui`                             | 5 arquivos                    | Nenhuma mudança pedida pelos SDDs do core; SDD-B4 propõe mover para cá a regra única de imagem (4.5)                                                                                                   |
| `packages/ui`        | Componentes web, catálogo `/componentes`, tema CSS, contexto de marca, fontes (`src/components`, `src/catalogo`, `src/theme`)                                                                                            | React 19.3, radix-ui, TanStack Table, react-day-picker, dnd-kit, lucide, Fontsource | IB, Comercial, Retaguarda (o App **não**, por ser nativo) | 17 arquivos (inclui axe-core) | Fora do escopo do core                                                                                                                                                                                 |

**Fronteiras automáticas.** `scripts/check-fronteiras.mjs` (roda em `npm run check`) barra: pacote que importa app, app que importa outro app, dependência entre pacotes não declarada e qualquer projeto que não seja o core importando Supabase. A regra "só os BFFs chamam o core" **não** é checada: é chamada HTTP, não import (DI-01).

---

## 5. Testes que existem

| Onde                   | Ferramenta                                                                                         | Quantidade (arquivos)                                                                                                                 | Como rodar                                              |
| ---------------------- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| Unidade, todos os apps | Vitest 5 (`vitest.config.ts` com 7 projetos)                                                       | ib 76, app 13, comercial 3, retaguarda 2, bff 1, cms 1, core 1                                                                        | `npm test` (parte de `npm run check`)                   |
| Unidade, pacotes       | Vitest 5, dentro do projeto `ib` (`apps/ib/vitest.config.ts` inclui `packages/*/src` e `scripts/`) | ui 17, tema 5, contratos 1                                                                                                            | idem                                                    |
| Navegador              | Playwright 1.66 + axe-core                                                                         | 75 em `e2e/`: pix 10, cobrança 7, transferências 7, aprovações 6, conta 6, cartões 5, crédito 5, extrato 5, base 4, outros 1 a 3 cada | `npm run test:e2e` (com `PW_PORT`)                      |
| Ponta a ponta com BFF  | Playwright                                                                                         | `e2e/api` (1) e `e2e/ponta-a-ponta` (1)                                                                                               | idem; com `e2e/retaguarda`, são os que passam pelo core |
| Scripts de checagem    | Vitest, projeto `ib`                                                                               | `check-fronteiras.test.ts`, `check-tokens.test.ts`, `tool-tokens.test.ts`                                                             | `npm test`                                              |

O que **não** existe: teste contra Postgres, teste de concorrência real (duas instâncias do core), teste de contrato entre BFF e core além do core falso, teste de segurança (token, isolamento por parceiro). O SDD-00 §11 e o SDD-B1 §9 listam os casos que faltam.

---

## 6. Alvo dos SDDs e distância de hoje

```mermaid
flowchart LR
  subgraph telas["Telas"]
    IB["IB web"]
    APP["App"]
    RET["Retaguarda"]
    CMSU["Telas do CMS<br/>não existem"]
  end

  subgraph comercial["Comercial · solução isolada"]
    COM["apps/comercial<br/>só @ib/ui e @ib/tema"]
    SCOM["servidor do Comercial<br/>SDD-B2, sem banco<br/>não existe"]
  end
  MAIL["e-mail à Sinergia<br/>caixa simulada no teste"]

  subgraph bffs["BFFs"]
    BFF["apps/bff<br/>SDD-B1<br/>existe, parcial"]
    BFFR["apps/bff-retaguarda<br/>SDD-B3<br/>não existe"]
    BFFC["apps/cms vira BFF do CMS<br/>SDD-B4<br/>existe só a vitrine"]
  end

  CORE["apps/core /core/v1<br/>SDD-00 a SDD-10<br/>existe, em arquivo"]
  DB[("Supabase Postgres<br/>SDD-00 §3<br/>não existe")]

  IB --> BFF
  APP --> BFF
  COM -- "pedido, SDD-B2" --> SCOM
  SCOM -- "pacote por e-mail" --> MAIL
  RET --> BFFR
  CMSU --> BFFC
  BFF -- "CORE_TOKEN_BFF" --> CORE
  BFFR -- "CORE_TOKEN_RETAGUARDA" --> CORE
  BFFC -- "CORE_TOKEN_CMS, DI-04" --> CORE
  BFF -- "marca publicada, DI-03" --> BFFC
  CORE -- "só o core grava" --> DB

  classDef falta stroke-dasharray: 5 5
  class BFFR,CMSU,DB,SCOM falta
```

**Legenda.** Desenho do alvo montado com o SDD-00 §2.1 (quem fala com o core e com qual token), o SDD-B1 (um BFF só para web e app), o SDD-B2 (Comercial isolado, com servidor próprio e sem ligação com core, BFF, CMS, IB ou retaguarda; Tide, 19/12), o SDD-B3 (`apps/bff-retaguarda`) e o SDD-B4 (CMS com BFF próprio). Caixa com **borda tracejada = ainda não existe** no código. O texto em cada caixa diz o SDD de origem e o estado de hoje. As setas marcadas **DI-03** e **DI-04** são pontos em que as fontes divergem (seção 7). **Fonte:** SDD-00, SDD-B1 a SDD-B4; `arquitetura.md` para a regra "só o core grava".

### 6.1 Por domínio

| Domínio (SDD)                                | Front hoje (`apps/ib`)                                                                   | BFF hoje                         | Core hoje                               | Falta, em resumo                                                                            |
| -------------------------------------------- | ---------------------------------------------------------------------------------------- | -------------------------------- | --------------------------------------- | ------------------------------------------------------------------------------------------- |
| Fundação (SDD-00)                            | —                                                                                        | sem token nem cabeçalhos do core | arquivo JSON, sem `/v1`, sem trilha     | F0 a F6 (seção 6.2)                                                                         |
| Identidade e parceiro (SDD-01)               | login simulado (`src/demo/session.ts`, `usuarios.ts`)                                    | sessão fixa por `X-Sessao`       | não há parceiro, empresa nem pessoa     | tabelas de parceiro, pessoa, vínculo, sessão; login CPF + senha + token; domínio → parceiro |
| Permissões (SDD-02)                          | `simulado/acessos.ts`                                                                    | só "conta é da sessão"           | não há                                  | catálogo, `pode()`, alçada, tabela rota → permissão                                         |
| Contas e extrato (SDD-03)                    | **API** (`api/contas.ts`, `api/lancamentos.ts`); tarifas simuladas                       | `/api/contas/*`                  | contas, lançamentos, período            | estados da conta, paginação, saldo visível (D-08), tarifas                                  |
| Transferências e aprovações (SDD-04, SDD-08) | **API só para TEF imediata**; TED, agendada, limites, favorecidos e aprovações simulados | `POST .../transferencias` (TEF)  | `POST /core/transferencias`             | TED, agendamento, limites, favorecidos, workflow de aprovação com aprovadores em paralelo   |
| Pix (SDD-05)                                 | simulado (`simulado/pix.ts`)                                                             | não há                           | não há                                  | tudo                                                                                        |
| Boleto e DDA (SDD-06)                        | simulado (`simulado/pagamentos.ts`, `dda.ts`)                                            | não há                           | boletos com compensação pela retaguarda | pagamento, DDA, ligação com a compensação que já existe                                     |
| Cobrança (SDD-07)                            | simulado (`simulado/cobranca.ts`)                                                        | não há                           | não há                                  | tudo                                                                                        |
| Logs e compliance (SDD-10)                   | —                                                                                        | sem log                          | sem trilha, sem log técnico             | trilha só de inclusão com selo, log técnico, motivo nas leituras da Sinergia                |

### 6.2 Etapas do core (SDD-00 §10.2)

```mermaid
flowchart LR
  F0["F0 contratos e OpenAPI<br/>arquiteto"] --> F1["F1 core em arquivo<br/>centavos, partidas, /v1"]
  F1 --> F2["F2 migrações e<br/>repositorio Postgres"]
  F2 --> F3["F3 importar core.json<br/>para o Postgres"]
  F1 --> F4["F4 tokens e cabeçalhos<br/>no BFF"]
  F3 --> F5["F5 ligar Postgres<br/>na demonstração"]
  F4 --> F5
  F5 --> F6["F6 tirar /core sem versão"]
```

**Legenda.** Ordem das etapas de migração do core simulado para o Supabase, como o SDD-00 §10.2 descreve; nenhuma começou (em 19/12 não há `core-fundacao.ts`, `apps/core/migracoes/` nem `repositorio-postgres.ts`). Cada caixa é um cartão; a seta diz "depende de". F4 depende só de F1 porque é mudança no BFF; F5 precisa de F3 e F4 juntas. **Fonte:** SDD-00 §10.2 e §10.4.

---

## 7. Onde as fontes divergem

Cada dúvida tem a recomendação do arquiteto. Nenhuma trava o trabalho de hoje; quem decide é o Tide.

- **DI-01 [aberto] Retaguarda chama o core direto.** `arquitetura.md` ("Retaguarda não pode usar core direto") e SDD-B3 §1 ("nunca chama o core direto") contra o código (`apps/retaguarda/src/admin.ts` + proxy `^/core/admin/` em `scripts/servir-apps.mjs` e `scripts/demo/iniciar.mjs`). O SDD-00 §10.1 aceita isso como provisório até o BFF da retaguarda existir. Hoje o `/core/admin/*` não tem autenticação e fica exposto pela porta base. **Recomendação:** manter só em dev e demonstração até a etapa M1 do SDD-B3; nenhum ambiente com dado real antes de M3. Vale também uma regra na checagem de fronteiras que proíba a string `/core/` dentro de `apps/{ib,comercial,retaguarda,app}`, quando M3 entrar.
- **DI-02 [aberto] CMS guarda dado em arquivo próprio.** `arquitetura.md` diz que o banco pertence ao core e que BFF não guarda dado de negócio; o SDD-B4 §3 manda a marca de parceiro para `core.cms_*`. Hoje `apps/cms` grava `apps/cms/.dados/marcas.json` e o SDD-B4 D-12 mantém esse arquivo para a vitrine. **Recomendação (revista em 19/12):** a vitrine sai do CMS, porque o Comercial não fala com o CMS (DI-08); com isso o arquivo deixa de ser necessário e o CMS guarda só pelo core.
- **DI-03 [aberto] Quem busca a marca para o IB.** O diagrama "Caminho dos dados" do `arquitetura.md` mostra o BFF buscando a marca no CMS; o código faz o IB chamar `GET /api/cms/marcas/{id}` direto (`apps/ib/src/servicos/marcas.ts`), e o SDD-B4 diz que o BFF do IB "lê a marca publicada". **Recomendação:** seguir o `arquitetura.md` e o SDD-B4 no alvo (IB → BFF → marca publicada); manter a chamada direta enquanto a marca for só a da vitrine.
- **DI-04 [aberto] Quantos chamadores o core tem.** SDD-00 §2.1 diz "só dois chamadores" (`CORE_TOKEN_BFF`, `CORE_TOKEN_RETAGUARDA`); o SDD-B4 (com SDD-08 D-03) acrescenta um terceiro, `CORE_TOKEN_CMS`. `arquitetura.md` diz "os dois BFFs são os únicos que falam com o core". **Recomendação:** aceitar três tokens (BFF, retaguarda, CMS), porque a D4 separa o CMS da retaguarda, e atualizar `arquitetura.md` e o SDD-00 §2.1 numa ADR curta. O Comercial não é chamador do core (Tide, 19/12; SDD-B2).
- **DI-05 [aberto] Formato dos códigos de erro.** O BFF de hoje usa `kebab-case` (`nao-autorizado`, `nao-encontrado` em `apps/bff/src/sessoes.ts` e `servidor.ts`), mas responde `nao_implementado` com sublinhado no `501`; o core usa `snake_case`; o SDD-B1 mantém `kebab-case`, o SDD-B3 escolhe `snake_case` (DR-12). **Recomendação:** `snake_case` em todos os BFFs novos e no core; o BFF do IB traduz para os códigos de `apps/ib/src/servicos/http.ts` (`CodigoErroServico`) até o front migrar, para não quebrar as telas.
- **DI-06 [aberto] `arquitetura.md` desatualizado.** A tabela "Ordem da migração" diz passos 3 a 7 "Não iniciado", mas já existem `apps/comercial`, `apps/cms`, `apps/core`, `apps/bff`, `apps/retaguarda` e `apps/app`, e o pacote `ui` e `tema` já saíram do IB. **Recomendação:** um cartão do arquiteto que atualize a tabela de estado e aponte para este inventário (este cartão não pode mexer no arquivo).
- **DI-07 [aberto] A porta base serve o IB por proxy do Comercial.** `arquitetura.md` diz que Comercial e IB "não se conhecem". Não há import entre eles (a checagem de fronteiras passa), mas `apps/comercial/vite.config.ts` e `scripts/demo/iniciar.mjs` repassam `/entrar`, `/banco` e outras rotas para o IB. **Recomendação (revista em 19/12):** pela regra do Tide ("o Comercial não tem conexão com nenhuma outra solução"), o proxy da prévia é uma ligação a desfazer, não só infraestrutura: a prévia passa a usar só telas do próprio Comercial (`features/vitrine/previa/`) e o proxy sai. Até lá, fica só em dev e demonstração. Cartão de front-web; o código não foi mudado. **Complemento (P127, 19/12):** além da prévia, o Vite do Comercial é a **porta de entrada** de todo o ambiente (`scripts/servir-apps.mjs`, `subir(comercial, entrada)`; `scripts/demo/iniciar.mjs`) e repassa `/api/` ao BFF, `/api/cms/` ao CMS, `/core/admin/` ao core e `/retaguarda` à retaguarda. Com isso, a rota `/api/pedidos` do SDD-B2 cairia no BFF. **Recomendação:** porta de entrada num proxy neutro em `scripts/`, que não pertence a nenhuma solução; o Comercial sobe sozinho na porta dele e só repassa `/api/pedidos` ao próprio servidor (SDD-B2 B2-18; `c4/conteineres.md` DV-8). Muda a URL de entrada do dev e o `PW_PORT` dos testes do Comercial. Cartão de devops, com ok do Tide.
- **DI-08 [aberto] O Comercial ainda fala com o CMS e lê o IB (código).** Pela regra do Tide de 19/12, o Comercial usa só `@ib/ui` e `@ib/tema`. O código de hoje: grava a marca da vitrine no CMS (`marcaCms.ts`, chave `comercial:marca-cms`); lê a sessão do IB em `BrandEditor.tsx` (`@ib/contratos/sessao`, `CHAVE_SESSAO`); usa `@ib/contratos/bancos` na prévia. **Recomendação:** marca no armazenamento do navegador, enviada junto com o pedido ao servidor do Comercial (SDD-B2); tirar a leitura da sessão do IB; copiar para o Comercial o pouco que ele usa de `@ib/contratos`. Cartões de front-web e backend (rotas da vitrine saem do `apps/cms`); o código não foi mudado neste cartão.

---

## 8. Para um dev novo: por onde começar

1. `npm run dev` sobe tudo (seção 3). Entre pela porta base; o IB usa o BFF só em contas, extrato e TEF.
2. Para ver o caminho real de ponta a ponta: `apps/ib/src/servicos/api/transferencias.ts` → `apps/bff/src/transferencia.ts` → `apps/bff/src/clienteCore.ts` → `apps/core/src/servidor.ts` → `apps/core/src/repositorio.ts`.
3. Formato dos dados: `packages/contratos/src/core-contas.ts` (core) e `packages/contratos/src/contas.ts`, `transferencias.ts` (BFF ↔ front).
4. Para zerar os dados do core: `POST /core/admin/semente` (botão na retaguarda) ou apague `apps/core/.dados/core.json`.
5. O que vem a seguir: SDD-00 §10 (core) e §10 do SDD-B1 (BFF).
