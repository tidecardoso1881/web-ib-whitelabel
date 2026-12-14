# Arquitetura do monorepo

Um repositório, oito projetos e uma caixa de peças em comum. Comercial e Internet Banking não se usam em nenhum sentido, e a marca de cada cliente sempre vem do CMS. Com essas duas regras, o IB pode ser vendido sozinho no futuro, como SaaS ou como código, sem desmontar nada.

Decidido pelo Tide em 14/12/2026 (ver [02-decisoes.md](02-decisoes.md)). A estrutura de pastas e como rodar estão no [README da raiz](../README.md).

## Em palavras simples

Pense num prédio comercial. Hoje temos uma loja só, onde o showroom (Monte seu banco) e o banco de verdade (Internet Banking) dividem o mesmo salão. O monorepo transforma isso num prédio com várias lojas, cada uma com sua porta, e um almoxarifado comum (`packages/`) de onde todas pegam as mesmas peças: botões, cores, fontes e o formato dos dados.

- O **cofre** é o core bancário simulado: o único lugar que guarda contas, saldos e lançamentos. Uma transferência tira de uma conta e põe na outra, e aparece no extrato das duas. Um dia ele pode ser trocado por um core real sem mudar nenhuma tela.
- O **escritório** é a retaguarda: o operador cadastra clientes e contas, ajusta saldos e simula eventos. Ele tem a própria recepção (o BFF da retaguarda), separada da recepção dos clientes.
- Ninguém entra no cofre sem passar por uma recepção (um BFF).

## Quem pode usar o quê

```mermaid
flowchart TB
  subgraph telas["apps/ · telas"]
    COM["Comercial<br/>Monte seu banco"]
    IB["Internet Banking<br/>o produto"]
    CMS["CMS<br/>marca do cliente"]
    RET["Retaguarda<br/>operadores"]
    APP["App<br/>celular"]
  end

  subgraph servicos["apps/ · serviços"]
    BFF["BFF<br/>clientes"]
    BFFR["BFF da retaguarda<br/>operadores"]
    CORE["Core simulado<br/>contas, saldos, lançamentos"]
  end

  subgraph packages["packages/"]
    UI["ui<br/>componentes"]
    TEMA["tema<br/>paleta e contraste"]
    CONT["contratos<br/>formato dos dados"]
  end

  DB[("Supabase<br/>só guarda dados")]

  COM x-. "proibido nos dois sentidos" .-x IB

  telas -- "usam" --> packages
  servicos -- "usam contratos" --> CONT
  CORE --> DB

  linkStyle 0 stroke:#e3120b,stroke-width:3px,color:#e3120b
```

A linha vermelha tracejada é a regra que protege a venda futura do IB: Comercial e IB não se conhecem. A prévia do Monte seu banco terá telas próprias, com dados fictícios, feitas com os pacotes compartilhados. Exceção: o App usa só `tema` e `contratos`, porque os componentes web não rodam no celular.

| Projeto           | Pode usar                               | Não pode usar                                              |
| ----------------- | --------------------------------------- | ---------------------------------------------------------- |
| Comercial         | pacotes, BFF                            | IB (nem por dentro da página)                              |
| Internet Banking  | pacotes, BFF                            | Comercial                                                  |
| CMS               | pacotes, BFF                            | Comercial, IB                                              |
| BFF               | contratos, core, CMS                    | telas; guardar dados de negócio                            |
| BFF da retaguarda | contratos, API de administração do core | telas; guardar dados de negócio                            |
| Core              | contratos, banco de dados (Supabase)    | telas; só os dois BFFs falam com ele                       |
| Retaguarda        | pacotes, BFF da retaguarda              | Comercial, IB, BFF dos clientes, core direto               |
| Banco de dados    | só guarda dados                         | regras de negócio (funções, gatilhos); acesso além do core |
| App               | tema, contratos, BFF                    | Comercial, componentes web                                 |
| Pacotes           | só uns aos outros                       | qualquer projeto de `apps/`                                |

A partir do passo 3 essas regras viram uma checagem automática no CI: se alguém (pessoa ou agente) fizer o IB depender do Comercial, ou o Comercial carregar o IB, o PR fica vermelho.

## Caminho dos dados

```mermaid
flowchart LR
  VIS(["Visitante"]) --> COM["Comercial"]
  CLI(["Cliente"]) --> IB["Internet Banking"]
  CEL(["Celular"]) --> APP["App"]
  OPE(["Operador"]) --> RET["Retaguarda"]

  COM -- "salva a marca" --> CMS["CMS"]
  IB -- "pede dados" --> BFF["BFF dos clientes<br/>só sessão e cache"]
  APP -- "pede dados" --> BFF
  BFF -- "marca do cliente" --> CMS
  BFF -- "pede operações" --> CORE["Core simulado<br/>amanhã, um core real"]

  RET -- "pede dados" --> BFFR["BFF da retaguarda<br/>confere o crachá"]
  BFFR -- "API de administração" --> CORE

  CORE -- "só o core grava" --> DB[("Supabase")]
```

Na arquitetura final, ninguém fala direto com os dados: tudo passa por um BFF. Os operadores têm sua própria porta, separada da porta dos clientes, e os dois BFFs são os únicos que falam com o core.

**Exemplo: uma transferência de R$ 100 (fictícia).** O IB envia o pedido ao BFF; o BFF confere a sessão e repassa ao core; o core debita R$ 100 da conta A, credita na conta B e grava os dois lançamentos; o extrato de A mostra a saída e o de B mostra a entrada. Boleto e QR Pix seguem o mesmo caminho.

## De onde vem o código atual

| Hoje (em `apps/ib/src`)                                                   | Vai para                                       |
| ------------------------------------------------------------------------- | ---------------------------------------------- |
| `features/vitrine` (landing e editor)                                     | `apps/comercial`                               |
| `features/portal`, `home`, `pix`, `extrato`, `transferencias` e as demais | continuam em `apps/ib`                         |
| `components` e `features/catalog` (catálogo /componentes)                 | `packages/ui`                                  |
| `theme` (paleta, contraste, marca)                                        | `packages/tema`                                |
| `servicos/contratos`                                                      | `packages/contratos` (feito, PR 93)            |
| `servicos/simulado` e `demo` (dados fictícios)                            | ficam no IB até o passo 5, depois viram o core |
| marca salva no navegador do visitante                                     | cadastro no CMS (passo 4)                      |

## Ordem da migração

Cada passo é entregue sozinho, com todos os testes verdes. Nos passos 1 e 2 nada muda na tela.

| Passo | O que acontece                                                                                     | Estado                                                          |
| ----- | -------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| 1     | O site inteiro vai para `apps/ib` e o repositório passa a aceitar vários projetos (npm workspaces) | Feito (PR 91)                                                   |
| 2     | Componentes, tema e contratos saem para `packages/`                                                | Em andamento: `contratos` feito (PR 93); `tema` e `ui` a seguir |
| 3     | Comercial separado do IB, com prévia própria; checagem de fronteiras ligada no CI                  | Não iniciado                                                    |
| 4     | CMS; a marca sai do navegador                                                                      | Não iniciado                                                    |
| 5     | Core simulado e BFF, juntos (o core primeiro)                                                      | Não iniciado                                                    |
| 6     | Retaguarda e BFF da retaguarda                                                                     | Não iniciado                                                    |
| 7     | App de celular                                                                                     | Não iniciado                                                    |

## Decisões

- **Monorepo:** npm workspaces, que já vem com o npm. Turborepo só se os testes ficarem lentos.
- **Nomes:** padrão de mercado, `apps/` para os projetos e `packages/` para as peças compartilhadas.
- **Core e BFFs:** Node com TypeScript. Contrato do core em OpenAPI, para que um core em C# ou um core real possa entrar no lugar depois.
- **Banco de dados:** Supabase (PostgreSQL), pertence ao core. Sem regras dentro do banco; acesso direto do navegador desligado; a chave fica só no core.
- **Retaguarda:** tem BFF próprio, que chama a API de administração do core com permissão de operador.
- **App:** React Native com Expo. Reaproveita tema e contratos, com componentes próprios.
- **Prévia do Monte seu banco:** telas próprias com dados fictícios. A prévia atual, que mostra o IB por dentro da página, é provisória e sai no passo 3.
- **Em aberto:** SaaS ou entrega de código. A arquitetura serve aos dois.

## Cuidados com dinheiro no core (TypeScript)

| Risco                   | Como evitar                                                                                                                |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Dinheiro com vírgula    | Sempre em centavos inteiros (`bigint` no banco) e tipo próprio para dinheiro; decimais com regra de arredondamento escrita |
| Tipos somem na execução | Validar todo pedido que entra com Zod ou com o contrato OpenAPI                                                            |
| Saldo inconsistente     | Transações do banco com trava na conta                                                                                     |
| Pedido repetido         | Chave de idempotência em toda operação                                                                                     |
| Erros silenciosos       | Modo estrito, lint contra erros ignorados e lançamentos que nunca são apagados, só corrigidos por novo lançamento          |
