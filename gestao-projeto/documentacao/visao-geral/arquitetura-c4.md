# Arquitetura C4 · Visão geral (técnica)

- **Produto:** Visão geral
- **Área:** Arquitetura da plataforma
- **Tipo:** técnica
- **Fontes:** [`arquitetura.md`](../../arquitetura.md), [`02-decisoes.md`](../../02-decisoes.md) (14/12/2026), [README da raiz](../../../README.md); código conferido em `apps/` e `packages/`
- **Estado:** rascunho
- **Atualizada em:** 18/12/2026

## 1. Como ler

Esta página mostra a plataforma em dois níveis do modelo C4:

- **Nível 1, contexto:** quem usa a plataforma e com que sistemas ela conversa.
- **Nível 2, contêineres:** as peças que rodam e se falam: telas, serviços, banco e pacotes.

Os diagramas mostram o **alvo** decidido em `arquitetura.md`. Onde o código de hoje ainda não chegou lá, a seção [Estado atual de cada contêiner](#4-estado-atual-de-cada-contêiner) diz o que existe de fato. Os níveis 3 (componentes) e 4 (código) ficam nas páginas técnicas de cada produto.

Legenda dos diagramas: caixa escura é pessoa; caixa verde é parte da plataforma; caixa tracejada é o que ainda não existe hoje ou é de fora da plataforma. No nível 2, o BFF dos clientes e o core são caixas verdes, mas existem só em parte (veja o estado atual).

## 2. Nível 1: contexto

```mermaid
flowchart TB
  visitante(["Visitante<br/>conhece a vitrine e monta o próprio banco"])
  cliente(["Cliente do banco<br/>usuário da empresa, no computador, no tablet ou no celular"])
  operador(["Operador do banco<br/>cadastra clientes e contas, ajusta saldos, simula eventos"])
  timebanco(["Time do banco<br/>cadastra a marca de cada cliente"])

  plataforma["Plataforma IB white-label<br/>vitrine, internet banking, app, retaguarda, CMS e core simulado"]
  corereal["Core bancário real<br/>pode entrar no lugar do core simulado, sem mudar as telas"]

  visitante -->|"monta o banco e fala com o time"| plataforma
  cliente -->|"consulta, transfere, paga, usa o Pix"| plataforma
  operador -->|"administra contas e simula eventos"| plataforma
  timebanco -->|"cadastra logo, cores e imagens"| plataforma
  plataforma -.->|"futuro: mesma API do core"| corereal

  classDef pessoa fill:#24304A,stroke:#0B1220,color:#FFFFFF
  classDef sistema fill:#0B6B6E,stroke:#0A4547,color:#FFFFFF
  classDef externo fill:#FFFFFF,stroke:#5B6472,color:#1B1B2F,stroke-dasharray:5 4
  class visitante,cliente,operador,timebanco pessoa
  class plataforma sistema
  class corereal externo
```

- **Visitante:** conhece a vitrine, monta o banco com a própria marca e fala com o time pelo formulário de contato.
- **Cliente do banco:** usa o internet banking (web) ou o app: saldo, extrato, transferências, Pix, cobrança e demais áreas.
- **Operador do banco:** usa a retaguarda. Cadastra clientes e contas, ajusta saldos e simula eventos, como a compensação de um boleto.
- **Time do banco:** cadastra a marca de cada cliente no CMS.
- **Core bancário real (futuro):** pode substituir o core simulado. O contrato do core é feito para isso: OpenAPI, para aceitar um core em outra tecnologia (`arquitetura.md`).

## 3. Nível 2: contêineres

```mermaid
flowchart TB
  visitante(["Visitante"])
  cliente(["Cliente no computador<br/>ou no tablet"])
  celular(["Cliente no celular"])
  operador(["Operador"])
  timebanco(["Time do banco"])

  subgraph plataforma["Plataforma IB white-label"]
    comercial["Comercial<br/>vitrine e Monte seu banco<br/>web, apps/comercial"]
    ib["Internet Banking web<br/>o produto do cliente<br/>apps/ib"]
    app["App<br/>React Native com Expo<br/>apps/app, passo 7"]
    cms["CMS<br/>marca de cada cliente<br/>apps/cms"]
    retaguarda["Retaguarda<br/>web dos operadores<br/>apps/retaguarda"]
    bff["BFF dos clientes<br/>sessão e cache<br/>apps/bff"]
    bffr["BFF da retaguarda<br/>confere o crachá do operador<br/>apps/bff-retaguarda, passo 6"]
    core["Core simulado<br/>contas, saldos e lançamentos<br/>apps/core"]
    banco[("Banco de dados<br/>Supabase PostgreSQL<br/>só guarda dados")]
    pacotes["Pacotes compartilhados<br/>ui, tema e contratos<br/>packages/"]
  end

  visitante --> comercial
  cliente --> ib
  celular --> app
  operador --> retaguarda
  timebanco --> cms

  comercial -->|"salva a marca"| cms
  ib -->|"pede dados"| bff
  app -->|"pede dados"| bff
  bff -->|"busca a marca do cliente"| cms
  bff -->|"pede operações"| core
  retaguarda -->|"pede dados"| bffr
  bffr -->|"API de administração"| core
  core -->|"só o core grava"| banco

  comercial -.->|"usa"| pacotes
  ib -.->|"usa"| pacotes
  retaguarda -.->|"usa"| pacotes
  app -.->|"usa só tema e contratos"| pacotes
  bff -.->|"usa contratos"| pacotes
  bffr -.->|"usa contratos"| pacotes
  core -.->|"usa contratos"| pacotes

  classDef pessoa fill:#24304A,stroke:#0B1220,color:#FFFFFF
  classDef parte fill:#0B6B6E,stroke:#0A4547,color:#FFFFFF
  classDef futuro fill:#FFFFFF,stroke:#5B6472,color:#1B1B2F,stroke-dasharray:5 4
  class visitante,cliente,celular,operador,timebanco pessoa
  class comercial,ib,cms,retaguarda,bff,core,pacotes parte
  class app,bffr,banco futuro
```

### Fronteiras

As regras de quem pode usar quem estão em [`arquitetura.md`](../../arquitetura.md). Em resumo:

- **Comercial e Internet Banking não se usam em nenhum sentido.** Isso protege a venda futura do IB, sozinho, como serviço ou como código.
- **A marca do cliente sempre vem do CMS.**
- **Só os dois BFFs falam com o core**, e só o core fala com o banco de dados. Os BFFs não guardam dados de negócio, só sessão e cache.
- **O banco de dados só guarda dados.** Nenhuma regra de negócio em funções ou gatilhos; a chave de acesso fica só no core.
- **O app usa tema, contratos e BFF**, não os componentes web.
- **Pacotes só usam outros pacotes**, nunca um projeto de `apps/`.

A checagem automática dessas fronteiras é o comando `npm run check:fronteiras` (`scripts/check-fronteiras.mjs`), parte de `npm run check:repo`.

## 4. Estado atual de cada contêiner

Conferido no código em 18/12/2026.

- **Comercial: existe.** `apps/comercial` traz a vitrine e o Monte seu banco. É a porta de entrada no servidor local e encaminha as rotas do IB na mesma origem.
- **Internet Banking web: existe.** `apps/ib` traz todas as telas. Os serviços são **simulados no navegador**. O modo `VITE_SERVICOS=api` existe, mas ainda não chama o BFF: cada serviço responde "A API do banco ainda não está disponível."
- **App: não existe.** É o passo 7 da migração, ainda não iniciado.
- **CMS: existe.** `apps/cms` é um serviço Node com `/api/cms/marcas` e guarda as marcas num arquivo local.
- **Retaguarda: existe.** `apps/retaguarda` faz ajuste de saldo e compensação de boletos. Hoje chama `/core/admin/*` **direto no core**, porque o BFF da retaguarda ainda não existe.
- **BFF dos clientes: parcial.** `apps/bff` atende contas, saldo, lançamentos e a transferência entre contas do próprio banco (TEF). Qualquer outra rota responde `501 nao_implementado`. A sessão de demonstração fica em memória.
- **BFF da retaguarda: não existe.** É o passo 6 da migração, ainda não iniciado.
- **Core simulado: parcial.** `apps/core` atende contas, lançamentos, transferências e administração (ajustes, boletos, restaurar a semente). Os dados ficam num arquivo local, ainda não no banco.
- **Banco de dados: não existe.** O Supabase ainda não está ligado ao core.
- **Pacotes: existem.** `packages/contratos`, `packages/ui` e `packages/tema`.

Duas diferenças entre o alvo e o código que importam para quem lê os fluxos:

1. **Hoje o IB não chama o BFF.** Todas as áreas (Pix, extrato, cobrança, cartões e as demais) usam serviços simulados no navegador, que seguem os contratos de `packages/contratos/`. O BFF e o core já respondem a um pedaço das rotas (contas, saldo, lançamentos e transferência entre contas do banco), mas nenhuma tela os usa ainda. Os fluxos "IB → BFF → core" das páginas técnicas descrevem o alvo.
2. **A retaguarda fala com o core sem BFF.** Quando o BFF da retaguarda entrar, o caminho passa a ser retaguarda → BFF da retaguarda → core.

## 5. Decisões que sustentam o desenho

- **Monorepo** com npm workspaces; `apps/` para os projetos e `packages/` para as peças compartilhadas. Onde: [`arquitetura.md`](../../arquitetura.md).
- **Core e BFFs em Node com TypeScript**; contrato do core em OpenAPI. Onde: [`02-decisoes.md`](../../02-decisoes.md), 14/12/2026.
- **Banco Supabase (PostgreSQL)**, que pertence ao core; sem regras no banco; acesso do navegador desligado. Onde: [`02-decisoes.md`](../../02-decisoes.md), 14/12/2026.
- **Retaguarda com BFF próprio.** Onde: [`02-decisoes.md`](../../02-decisoes.md), 14/12/2026.
- **Camada de serviços com contrato de API (Zod) e respostas simuladas**, até as APIs reais existirem. Onde: [`02-decisoes.md`](../../02-decisoes.md), 12/12/2026.
- **Web em computador e tablet; app de celular em React Native**, reaproveitando os contratos. Onde: [`02-decisoes.md`](../../02-decisoes.md), 12/12/2026.
- **Cuidados com dinheiro no core:** centavos inteiros, validação de entrada, transações, idempotência e lançamentos imutáveis. Onde: [`arquitetura.md`](../../arquitetura.md).

Ainda não existe pasta de ADRs: as decisões estão em `02-decisoes.md` e em `arquitetura.md` (ver Pendências).

## 6. Pendências

- **Pasta de ADRs inexistente.** O perfil do doc prevê "ADRs em `gestao-projeto/arquitetura/`", mas a pasta não existe; as decisões ficam em `02-decisoes.md`. _Quem decide: arquiteto._
- **Documentos antigos divergem.** `02-decisoes.md` ainda diz, na decisão de "sete projetos", que a retaguarda fala direto com o core; a decisão seguinte (oito projetos) a substitui. Esta página segue a mais recente. _Quem decide: arquiteto, para limpar o texto antigo._
- **Rede Pix e outros parceiros externos.** O desenho aprovado não tem sistemas externos além do core real (futuro). Quando o core real entrar, falta desenhar a ligação dele com a rede Pix do Banco Central. _Quem decide: arquiteto._
- **Como a marca chega ao IB hoje.** O desenho diz que o BFF busca a marca no CMS; hoje o servidor local encaminha `/api/cms/` direto ao CMS. _Quem decide: arquiteto, no passo 5._

## 7. Referências

- [Arquitetura do monorepo](../../arquitetura.md)
- [Registro de decisões](../../02-decisoes.md)
- [README da raiz](../../../README.md)
- [Contratos](../../../packages/contratos/src)
