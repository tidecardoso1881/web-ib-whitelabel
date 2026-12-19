# C4 · Componentes do core

**Situação:** proposta do arquiteto · **Data:** 19/12/2026 · **Cartão:** P76-ARQ-C4-COMPONENTES-CORE · **Nível C4:** 3 (componentes) do contêiner `apps/core`.

> **Atualização de 19/12/2026 (cartão P123-ARQ-AJUSTE-23-CORE-DOIS-SERVICOS):** o Tide decidiu que o core v1 vira **dois serviços** (Cadastro e Onboarding; Core Financeiro). As seções 1 a 7 seguem descrevendo o core como um serviço só, que é o código de hoje; o alvo está na **seção 8** e na [proposta de decisão com o de-para](../decisoes/core-dois-servicos-de-para.md).

Este documento mostra **as peças de dentro do core** e **quem usa quem**: primeiro a fundação da SDD-00 (seção 10.4), depois os módulos de produto das SDD-03 a SDD-08, as portas para sistemas externos e o caminho de uma escrita. Não cria regra nova: onde as fontes divergem, o ponto está marcado como **dúvida** (DC-nn), com recomendação, e reunido na seção 7.

## Fontes

| Fonte                                                                                    | O que vale dela aqui                                                                           |
| ---------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `gestao-projeto/arquitetura.md`                                                          | o front nunca fala com o core; o Supabase pertence ao core; sem regras no banco                |
| [SDD-00](../sdd/SDD-00-fundacao.md) 2.1, 6, 8, 9, **10.4**                               | os componentes da fundação e o roteiro da escrita (6.1)                                        |
| [SDD-01](../sdd/SDD-01-multitenant-identidade.md), [SDD-02](../sdd/SDD-02-permissoes.md) | parceiro, vínculo, sessão e `pode()`: apoio usado pelos módulos de produto                     |
| [SDD-03](../sdd/SDD-03-contas-extrato.md) 6, 10                                          | contas, extrato, bloqueios, tarifário (`registrarUso`, `bloquear`)                             |
| [SDD-04](../sdd/SDD-04-transferencias-aprovacoes.md) 5.1, 6.3, 10                        | transferências, favorecidos, limites, fila de Aprovações do IB, executores, porta `Liquidante` |
| [SDD-05](../sdd/SDD-05-pix.md) 6.3, 10.5                                                 | módulo `pix/` e as portas `Dict`, `Spi`, `CobrancaRemota`, `Notificador`                       |
| [SDD-06](../sdd/SDD-06-boleto-dda.md) 5.1, 10                                            | pagamento de boleto e DDA; portas `BaseBoletos` e `LiquidanteBoleto`                           |
| [SDD-07](../sdd/SDD-07-cobranca.md) 4.6, 10                                              | cobrança (emissão, instruções, baixa); porta `Registradora`                                    |
| [SDD-08](../sdd/SDD-08-workflow-aprovacao.md) 10                                         | workflow de aprovação da Sinergia (solicitações e aplicadores)                                 |
| [SDD-10](../sdd/SDD-10-logs-compliance.md) 10                                            | catálogo da trilha, motivo obrigatório da retaguarda, selagem com janela                       |
| Código de hoje (`apps/core/src`)                                                         | `servidor.ts` → `repositorio.ts` → `semente.ts`, tudo em arquivo (`.dados/core.json`)          |

**Como ler os diagramas.** Todos são `flowchart` ou `sequenceDiagram` do Mermaid (o GitHub desenha os dois). Seta cheia `-->` = "chama ou importa"; seta tracejada `-.->` = "implementa a interface" ou "chamada só em `demo`"; seta grossa `==>` = acesso ao banco. Caixa com borda tracejada = ponto em dúvida (seção 7). Cada diagrama tem, logo abaixo, a legenda em texto e a fonte.

---

## 1. O core no contêiner (ponto de partida)

```mermaid
flowchart LR
  bffib["BFF dos clientes<br/>IB web e app<br/>SDD-B1"]
  bffret["BFF da retaguarda<br/>SDD-B3"]
  cms["Servidor do CMS<br/>SDD-B4, SDD-08 W4"]
  core["Core · apps/core<br/>Node + TypeScript"]
  pg[("Supabase/PostgreSQL<br/>esquema core")]
  arq[("Arquivo .dados/core.json<br/>dev e testes")]
  ext["Sistemas externos<br/>SPB, SPI, DICT, Núclea<br/>todos simulados na v1"]

  bffib -->|"/core/v1/* · CORE_TOKEN_BFF"| core
  bffret -->|"/core/v1/admin/* e leituras · CORE_TOKEN_RETAGUARDA"| core
  cms -.->|"DC-03: CORE_TOKEN_CMS?"| core
  core ==>|"pg, papel core_app"| pg
  core ==>|"CORE_ARMAZENAMENTO=arquivo"| arq
  core -->|portas| ext

  classDef duvida stroke-dasharray: 5 5
  class cms duvida
```

**Legenda.** O core não tem usuário final: só os BFFs chamam, cada um com o seu token de serviço. O core grava no Postgres do Supabase (alvo) ou no arquivo local (hoje, e depois só para dev e testes rápidos), escolhido por `CORE_ARMAZENAMENTO`. Os sistemas externos ficam atrás de portas, todas simuladas na v1. A seta tracejada do CMS é a dúvida DC-03. **Fonte:** SDD-00 2.1, 6.4, 6.5 e 10.1; SDD-08 10.2 (W4).

---

## 2. Componentes da fundação (SDD-00 10.4)

### 2.1 Diagrama

```mermaid
flowchart TB
  subgraph contratos["packages/contratos"]
    rotas["rotasCoreV1<br/>registro das rotas"]
    schemas["schemas zod<br/>core-fundacao, erroCoreSchema,<br/>configuracaoParceiroSchema"]
    canon["JSON canônico + SHA-256<br/>ADR-002"]
  end

  subgraph core["apps/core/src"]
    servidor["servidor.ts<br/>roteia, autentica, formata erro, log técnico"]
    dinheiro["dinheiro.ts<br/>Centavos, somar, subtrair, arredondar"]
    idem["idempotencia.ts<br/>resumo canônico, consulta e gravação"]
    razao["razao.ts<br/>travar, conferir, lançar<br/>partidas dobradas"]
    trilha["trilha.ts<br/>gravar, selar, conferir"]
    config["configuracao.ts<br/>ler, validar, cache 30 s"]
    repo["repositorio.ts<br/>interface RepositorioCore + doParceiro"]
    repoArq["repositorio-arquivo.ts"]
    repoPg["repositorio-postgres.ts"]
    semente["semente.ts<br/>só CORE_AMBIENTE=demo"]
    tarefas["tarefas · DC-01<br/>selagem, conferência diária"]
  end

  mig["migracoes/0001_fundacao.sql<br/>papel core_migracao"]
  pg[("PostgreSQL · esquema core")]
  arq[(".dados/core.json")]
  stdout[["saída padrão<br/>log técnico JSON"]]

  servidor --> rotas
  servidor --> schemas
  servidor --> idem
  servidor --> razao
  servidor --> config
  servidor --> trilha
  servidor --> repo
  servidor --> stdout
  servidor -.->|"/admin/semente, só demo"| semente

  razao --> dinheiro
  razao --> idem
  razao --> config
  razao --> trilha
  razao --> repo

  idem --> canon
  idem --> repo
  trilha --> canon
  trilha --> repo
  config --> schemas
  config --> trilha
  config --> repo
  semente --> dinheiro
  semente --> repo

  tarefas --> trilha
  tarefas --> repo
  tarefas --> stdout

  repoArq -.->|implementa| repo
  repoPg -.->|implementa| repo
  repoArq ==> arq
  repoPg ==>|"pg · core_app"| pg
  mig ==> pg

  classDef duvida stroke-dasharray: 5 5
  class tarefas duvida
```

**Legenda.** Caixas dentro de `apps/core/src` são os arquivos da 10.4 do SDD-00, com o que cada um faz. `servidor.ts` é a única entrada HTTP: confere o token, valida pelo `rotasCoreV1` e chama os demais. `razao.ts` é o único que mexe em saldo: dentro de uma transação, usa a idempotência (passos 1 e 6 da 6.1), as regras de dinheiro, a configuração (produtos e teto, R-19 e R-20) e grava a trilha. Os dois repositórios implementam a mesma interface e passam pela mesma suíte de testes. `tarefas` não existe na 10.4: é a dúvida DC-01. **Fonte:** SDD-00 4.1, 6.1, 6.2, 8, 9.3, 9.4, 10.1 e 10.4; ADR-002.

### 2.2 Cada componente e as suas dependências

| Componente                | Responsabilidade (SDD-00)                                                                      | Depende de                                                                                                    | Usado por                                                                          |
| ------------------------- | ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `servidor.ts`             | rota pelo `rotasCoreV1`, token (6.5), cabeçalhos (4.1), formato de erro (7), log técnico (9.4) | `rotasCoreV1`, schemas, `idempotencia`, `razao`, `configuracao`, `trilha`, `repositorio`, `semente` (só demo) | BFF dos clientes, BFF da retaguarda                                                |
| `dinheiro.ts`             | tipo `Centavos`, soma e subtração seguras, arredondamento (R-01 a R-03)                        | nenhum (só a linguagem)                                                                                       | `razao`, `semente`, todos os módulos de produto                                    |
| `idempotencia.ts`         | resumo de `{ rota, ator, corpo }`, consulta e gravação da chave (6.2)                          | JSON canônico (ADR-002), `repositorio`                                                                        | `servidor` (cabeçalho e repetição), `razao` (passos 1 e 6)                         |
| `razao.ts`                | roteiro da 6.1: travar contas em ordem, conferir, gravar operação e lançamentos                | `dinheiro`, `idempotencia`, `configuracao`, `trilha`, `repositorio`                                           | `servidor`, todos os módulos que movem dinheiro                                    |
| `trilha.ts`               | gravar na mesma transação (R-16), selar em lote, conferir (9.3)                                | JSON canônico, `repositorio`                                                                                  | `servidor` (recusas, acesso com motivo), `razao`, `configuracao`, tarefas, módulos |
| `configuracao.ts`         | ler a versão vigente, validar na escrita e na leitura, cache de 30 s, trava otimista (6.3, 8)  | `configuracaoParceiroSchema`, `trilha`, `repositorio`                                                         | `servidor` (parceiro indisponível), `razao`, módulos, aplicadores do SDD-08        |
| `repositorio.ts`          | interface `RepositorioCore`; `doParceiro(id)` devolve o repositório escopado (P5)              | nenhum (é a porta)                                                                                            | todos os componentes acima e os módulos                                            |
| `repositorio-arquivo.ts`  | implementação em JSON, fila `serializar()` numa instância                                      | `repositorio.ts`, sistema de arquivos                                                                         | dev, testes rápidos, `CORE_ARMAZENAMENTO=arquivo`                                  |
| `repositorio-postgres.ts` | implementação com `pg`, `FOR UPDATE`, `SET LOCAL`, repetição em impasse (6.1, 6.4)             | `repositorio.ts`, driver `pg` (D-01), `CORE_DATABASE_URL`                                                     | `CORE_ARMAZENAMENTO=postgres` (etapa F5)                                           |
| `semente.ts`              | dados de demonstração: parceiro `demo`, contas internas, operação `abertura`                   | `dinheiro`, `repositorio`                                                                                     | `servidor` em `/admin/semente`, só com `CORE_AMBIENTE=demo`                        |
| `migracoes/`              | SQL das tabelas, papéis e privilégios (3.4), executor próprio (`migracao_aplicada`)            | papel `core_migracao`                                                                                         | implantação; nunca o processo do core em execução                                  |

Regras de fronteira que valem para todos:

- Nada de `apps/core` importa de `apps/bff`, `apps/ib` ou de outro app; só de `packages/contratos` (arquitetura.md, SDD-00 4.4).
- Só os repositórios falam com o banco; nenhum módulo escreve SQL fora deles (SDD-00 10.4; P1 "o banco só guarda").
- Só `razao.ts` muda saldo; os módulos pedem o lançamento a ele (SDD-00 6.1; SDD-03 C-17; SDD-04 6.3).

---

## 3. Módulos de produto (SDD-03 a SDD-08)

### 3.1 Diagrama: quem usa quem entre os módulos

```mermaid
flowchart TB
  subgraph apoio["Apoio · SDD-01, SDD-02, SDD-10"]
    ident["identidade<br/>parceiro, empresa, vínculo,<br/>sessão e fotografia · SDD-01"]
    perm["permissoes<br/>pode, podeAprovar, alçada · SDD-02"]
    compl["compliance<br/>catalogoTrilha, motivo · SDD-10"]
  end

  subgraph produto["Módulos de produto"]
    contas["contas · SDD-03<br/>conta, extrato, saldo, bloqueios,<br/>tarifário, registrarUso, cobrador"]
    transf["transferencias · SDD-04<br/>TEF, TED, agendamento, favorecidos"]
    limites["limites · SDD-04<br/>conferirLimite, consumirLimite"]
    fila["fila de Aprovações do IB · SDD-04<br/>enfileirarAprovacao, registrarExecutor"]
    pix["pix · SDD-05<br/>chaves, consultas, envios, recebimentos,<br/>agendamentos, devoluções, MED"]
    pag["pagamentos · SDD-06<br/>boleto, lote, DDA"]
    cob["cobranca · SDD-07<br/>emissão, instruções, baixa"]
    wf["workflow da Sinergia · SDD-08<br/>solicitações, caixinhas, aplicadores"]
  end

  subgraph fundacao["Fundação · SDD-00"]
    razao["razao"]
    idem["idempotencia"]
    trilha["trilha"]
    config["configuracao"]
    repo["repositorio"]
  end

  transf --> limites
  transf --> fila
  transf --> perm
  transf -->|"registrarUso ted"| contas
  fila --> perm
  pix --> limites
  pix --> fila
  pix -->|"registrarUso, tarifaPrevista,<br/>bloquear, liberarBloqueio"| contas
  contas -.->|"DC-04: excluirChavesDaConta,<br/>existeAgendamentoPixVivo"| pix
  pag --> limites
  pag --> fila
  pag --> perm
  pag --> contas
  cob -->|"registrarUso boleto-emitido, boleto-pago"| contas
  cob -->|"gancho de instruções"| fila
  cob --> perm
  wf -->|"aplicadores parceiro.*"| ident
  wf -->|"aplicadores"| config
  contas --> perm
  contas --> ident
  perm --> ident
  compl --> trilha

  produto --> razao
  produto --> idem
  produto --> trilha
  produto --> config
  produto --> repo

  classDef duvida stroke-dasharray: 5 5
```

**Legenda.** Cada caixa de "Módulos de produto" é uma pasta proposta em `apps/core/src` (seção 5). As setas entre módulos são as funções que um SDD expõe para outro, sempre chamadas **dentro da mesma transação, com a conta já travada** (SDD-04 6.3; SDD-05 6.3; SDD-03 C-17). A seta do grupo "Módulos de produto" para a fundação vale para **todos** os módulos: movem dinheiro pelo `razao`, protegem a escrita pela `idempotencia`, gravam a `trilha`, leem a `configuracao` do parceiro e acessam dados pelo `repositorio`. A seta tracejada de `contas` para `pix` fecha um ciclo entre os dois módulos: é a dúvida DC-04. **Fonte:** SDD-03 cabeçalho, C-17, 10.1 e D3-13; SDD-04 6.3 e 10.4; SDD-05 6.3 e 10.4; SDD-06 cabeçalho, R6-24 e 10.3; SDD-07 fontes, CB-16 e CB2; SDD-08 introdução e 10.2 (W3); SDD-10 10.2 (L1).

### 3.2 O que cada módulo usa e expõe

| Módulo                    | SDD    | Usa de outros módulos                                                                                                                          | Expõe para outros módulos                                                                     | Tarefas próprias (DC-01)                          |
| ------------------------- | ------ | ---------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| `contas`                  | SDD-03 | `identidade` (empresa, vínculo), `permissoes` (`pode()` no consolidado, C-23); `pix` no encerramento (DC-04)                                   | `registrarUso`, `tarifaPrevista`, `bloquear`, `liberarBloqueio`, situação e disponível (C-08) | cobrador de tarifas, mensalidade                  |
| `transferencias`          | SDD-04 | `limites`, `fila`, `permissoes` (alçada), `contas` (`registrarUso('ted')`), porta `Liquidante`                                                 | executor do alvo `transferencia`                                                              | agendados (6h, 12h, 16h), expiração de pendências |
| `limites`                 | SDD-04 | `configuracao` (padrão do parceiro)                                                                                                            | `conferirLimite`, `consumirLimite`                                                            | —                                                 |
| `fila` (Aprovações do IB) | SDD-04 | `permissoes` (`podeAprovar`, `precisaAprovacao`)                                                                                               | `enfileirarAprovacao`, `registrarExecutor`, `precisaAprovacao`                                | expiração da fila                                 |
| `pix`                     | SDD-05 | `limites`, `fila` (executores `pix_envio`, `pix_agendamento`), `contas`; portas `Dict`, `Spi`, `CobrancaRemota`, `Notificador`                 | `existeAgendamentoPixVivo`, `excluirChavesDaConta` (para `contas`)                            | `pix/tarefas.ts`: pendências SPI, prazos, MED     |
| `pagamentos`              | SDD-06 | `limites` (tipo `Pagamentos`), `fila` (executor com `preparar`), `permissoes`, `contas` (disponível); portas `BaseBoletos`, `LiquidanteBoleto` | executor do alvo de boleto                                                                    | agendados e expiração, pelos executores do SDD-04 |
| `cobranca`                | SDD-07 | `contas` (`registrarUso` `boleto-emitido` e `boleto-pago`), `fila` (gancho de instruções), `permissoes`; porta `Registradora`                  | `receberBaixa` (liquidação com partidas dobradas)                                             | fila de envio à registradora                      |
| `workflow` da Sinergia    | SDD-08 | `identidade` (parceiro), `configuracao` (nova versão), `permissoes` (papéis da Sinergia)                                                       | aplicadores por tipo de solicitação (`parceiro.*`, `cms.marca.alterar`)                       | —                                                 |

Dois motores de aprovação, de propósito: a **fila de Aprovações do IB** (SDD-04, clientes, alçada por valor) e o **workflow da Sinergia** (SDD-08, retaguarda e CMS, solicitações). O SDD-08 (introdução) separa os dois até no nome ("solicitação", não "pendência"); aqui eles são componentes separados, sem seta entre si.

---

## 4. Portas para sistemas externos

```mermaid
flowchart LR
  transf["transferencias · SDD-04"]
  pix["pix · SDD-05"]
  pag["pagamentos · SDD-06"]
  cob["cobranca · SDD-07"]

  subgraph portas["Portas · interfaces no core"]
    liq["Liquidante"]
    dict["Dict"]
    spi["Spi"]
    cobr["CobrancaRemota"]
    notif["Notificador"]
    base["BaseBoletos"]
    liqb["LiquidanteBoleto"]
    reg["Registradora"]
  end

  subgraph simulados["Implementações simuladas · v1, todos os ambientes"]
    s1["liquidante simulado"]
    s2["pix/simulado/ dict, spi,<br/>cobrancaRemota, notificador"]
    s3["BaseBoletosSimulada,<br/>LiquidanteBoletoSimulado<br/>tabela simulador.boleto_registrado"]
    s4["registradoraSimulada"]
  end

  transf --> liq
  pix --> dict
  pix --> spi
  pix --> cobr
  pix --> notif
  pag --> base
  pag --> liqb
  cob --> reg

  s1 -.->|implementa| liq
  s2 -.->|implementa| dict
  s2 -.->|implementa| spi
  s2 -.->|implementa| cobr
  s2 -.->|implementa| notif
  s3 -.->|implementa| base
  s3 -.->|implementa| liqb
  s4 -.->|implementa| reg
```

**Legenda.** Cada módulo que fala com o mundo de fora o faz por uma interface própria ("porta"); na v1 todas têm só a implementação simulada. A integração real (SPB, SPI e DICT, Núclea) será um SDD próprio por provedor, que só implementa a porta, sem mudar o módulo. Toda chamada a porta é idempotente pelo id que o core manda. **Fonte:** SDD-04 5.1 e D4-01; SDD-05 5.9, 10.5 e D5-01; SDD-06 5.1 e D6-01; SDD-07 4.6 e D7-01.

---

## 5. Organização proposta das pastas

A 10.4 do SDD-00 só desenha a fundação; dos módulos de produto, só o SDD-05 dá uma pasta (`pix/`). Para os outros, este documento propõe o mesmo padrão (ver DC-05):

```
apps/core/src/
  servidor.ts  dinheiro.ts  idempotencia.ts  razao.ts  trilha.ts
  configuracao.ts  repositorio.ts  repositorio-arquivo.ts  repositorio-postgres.ts
  semente.ts  tarefas.ts            ← DC-01
  identidade/     SDD-01
  permissoes/     SDD-02
  contas/         SDD-03 (extrato, bloqueios, tarifario)
  transferencias/ SDD-04 (transferencias, favorecidos, limites, fila, portas.ts, simulado/)
  pix/            SDD-05 (como a 10.5 dele)
  pagamentos/     SDD-06 (boleto, dda, portas.ts, simulador/)
  cobranca/       SDD-07 (emissao, instrucoes, baixa, portas.ts, simulado/)
  workflow/       SDD-08 (solicitacoes, aplicadores)
  compliance/     SDD-10 (catalogo, motivo)
```

Regra: um módulo só importa de outro pelo `index.ts` dele (as funções da tabela 3.2); nunca o repositório nem um arquivo interno de outro módulo.

---

## 6. Caminho de uma escrita (quem chama quem, em ordem)

```mermaid
sequenceDiagram
  autonumber
  participant BFF as BFF dos clientes
  participant S as servidor.ts
  participant M as módulo de produto<br/>ex. transferencias
  participant L as limites e fila<br/>SDD-04
  participant R as razao.ts
  participant I as idempotencia.ts
  participant C as configuracao.ts
  participant T as trilha.ts
  participant P as repositorio

  BFF->>S: POST /core/v1/... + token, X-Parceiro, X-Ator, Idempotency-Key
  S->>S: token, schema do rotasCoreV1
  S->>C: configuração vigente do parceiro
  S->>M: pedido validado + ator
  M->>R: abrir transação com as contas da operação
  R->>P: BEGIN, lock_timeout 2 s
  R->>I: chave já usada? (passo 1)
  I-->>R: não
  R->>P: SELECT ... FOR UPDATE em ordem de id (passo 2)
  M->>L: conferirLimite, precisaAprovacao
  R->>C: produto habilitado, teto (R-19, R-20)
  R->>P: INSERT operacao e lancamento, UPDATE conta (passos 4 e 5)
  R->>I: grava status e resposta (passo 6)
  R->>T: INSERT trilha (passo 7)
  R->>P: COMMIT
  S-->>BFF: 201 + X-Requisicao
```

**Legenda.** Os números seguem a ordem das chamadas; os "passos" entre parênteses são os do roteiro da 6.1 do SDD-00. Tudo do passo 1 ao 7 é **uma transação**: se a trilha falhar, a operação inteira é desfeita (T-41). Em repetição com a mesma chave e o mesmo resumo, o passo 1 devolve a resposta guardada e nada mais roda. Se o módulo decide que precisa de aprovação, ele chama `enfileirarAprovacao` em vez de lançar, na mesma transação. **Fonte:** SDD-00 6.1, 6.2 e 11 (T-41); SDD-04 6.3.

---

## 7. Divergências entre as fontes (dúvidas, com recomendação)

Nenhuma bloqueia a F0 nem a F1 do SDD-00. Até o Tide responder, os devs seguem a recomendação. Este documento **não edita** os SDDs: quando a recomendação for aceita, um cartão do arquiteto ajusta o SDD citado.

- **DC-01 [aberto] Não há componente de tarefas agendadas na 10.4.** O SDD-00 pede selagem a cada minuto e conferência diária (9.3); o SDD-03 tem o cobrador e a mensalidade; o SDD-04 a tarefa de agendados e a de expiração; o SDD-05 traz `pix/tarefas.ts`; o SDD-07 a fila de envio à registradora. A 10.4 não diz quem dispara tudo isso. **Recomendação:** um `tarefas.ts` na fundação (agenda, trava de execução única por tarefa e log técnico), onde cada módulo registra a sua tarefa, como o `registrarExecutor` do SDD-04. Com mais de uma instância do core, a trava de execução única vira `pg_try_advisory_lock` no Postgres (D-10 do SDD-00, hospedagem).
- **DC-02 [aberto] Cobrança "fora da fila" ou SDD-07.** O SDD-00 1 ("Não entra") diz que cobrança e boletos ficam num "SDD próprio de cobrança (fora da fila)"; o SDD-07 existe e é a fonte da cobrança. **Recomendação:** vale o SDD-07 (mais novo e específico); o SDD-00 ganha a referência no próximo cartão que o tocar.
- **DC-03 [aberto] Terceiro chamador do core.** O SDD-00 2.1 diz que só dois chamadores existem (dois tokens); o SDD-08 W4 faz o servidor do CMS chamar o core com `CORE_TOKEN_CMS` (D-03 dele). **Recomendação:** o CMS chamar pelo BFF da retaguarda (o CMS é operado pela Sinergia, que já tem token e motivo), mantendo dois chamadores. Se o Tide preferir o token próprio, o `servidor.ts` ganha o terceiro token com permissão só para as rotas de solicitação, e a 2.1 do SDD-00 é atualizada.
- **DC-04 [aberto] Ciclo entre `contas` e `pix`.** O SDD-05 usa `registrarUso`, `bloquear` e `liberarBloqueio` do `contas`, e o `contas` (encerramento, C-03) chama `excluirChavesDaConta` e `existeAgendamentoPixVivo` do `pix`. Importação cruzada entre os dois módulos cria um ciclo. **Recomendação:** inverter a dependência como o SDD-04 já faz com executores: o `contas` expõe `registrarGanchoEncerramento({ podeEncerrar(tx, conta), aoEncerrar(tx, conta) })` e o `pix` se registra; assim `contas` não conhece `pix`, e cobrança e pagamentos podem usar o mesmo gancho depois.
- **DC-05 [aberto] Um `RepositorioCore` só ou um por módulo.** A 10.4 propõe **uma** interface `RepositorioCore`; os SDDs de produto somam dezenas de tabelas e escrevem funções que recebem `tx` (SDD-04 6.3, SDD-05 6.3). Uma interface única viraria um arquivo enorme, mexido por todos os cartões. **Recomendação:** `RepositorioCore` fica com a fundação e com `transacao(fn)`; cada módulo declara a sua parte (`RepositorioContas`, `RepositorioPix`...) com as duas implementações (arquivo e Postgres) dentro da própria pasta, e o `tx` dá acesso às partes. A suíte "a mesma nas duas implementações" passa a ser por módulo.
- **DC-06 [aberto] Números das migrações repetidos.** `0003` aparece três vezes (`0003_permissoes`, SDD-02; `0003_contas_extrato`, SDD-03; `0003_compliance`, SDD-10), `0002` duas (`0002_identidade`, SDD-01; `0002_comercial`, da versão anterior do SDD-B2, que saiu do core em 19/12), o SDD-06 usa `00NN`, o SDD-B3 `000N`, e não há `0004`. O executor próprio de migrações (`migracao_aplicada`) aplica em ordem de nome. **Recomendação:** os SDDs citam a migração **pelo tema**, e o número é dado na hora do cartão de implementação, pela ordem de entrada na `develop`; sugestão de ordem pelas dependências: 0001 fundação, 0002 identidade, 0003 permissões, 0004 compliance, 0005 contas e extrato, 0006 transferências, 0007 Pix, 0008 boleto e DDA, 0009 cobrança, 0010 workflow, depois parceiro, retaguarda e CMS. O Comercial não entra: é independente do core e não tem tabela nele (Tide, 19/12; SDD-B2).
- **DC-07 [aberto] Onde mora o JSON canônico.** A idempotência (SDD-00 6.2) e a trilha (9.3) usam "a mesma função da ADR-002", mas nenhuma fonte diz em que arquivo ela fica. **Recomendação:** `packages/contratos` (é uma regra de formato compartilhada e testável; o BFF pode precisar dela para conferir o selo), num cartão do arquiteto.

---

## 8. Alvo: dois serviços (ajuste 23 do Tide)

**Cartão:** P123-ARQ-AJUSTE-23-CORE-DOIS-SERVICOS · **Situação:** proposta, aguarda o aceite do Tide · **Detalhe, de-para e dúvidas:** [core-dois-servicos-de-para.md](../decisoes/core-dois-servicos-de-para.md). Nada desta seção muda código, contrato ou SDD; a execução vai pelo pedido 20.

```mermaid
flowchart LR
  bffret["BFF da retaguarda<br/>tela única da Sinergia"]
  bffib["BFF dos clientes"]

  subgraph cad["Serviço Cadastro e Onboarding · novo"]
    onb["onboarding<br/>pedido de abertura, aprovação,<br/>repetição e conferência"]
    ident["parceiro, empresa,<br/>representantes, documentos"]
    pess["pessoa, vínculo, permissões<br/>DS-01, DS-02"]
    wfc["workflow da Sinergia<br/>DS-05"]
  end

  subgraph fin["Serviço Core Financeiro · apps/core de hoje"]
    abrir["contas.abrir<br/>uma conta por pedido"]
    contas["contas, situação, bloqueios,<br/>saldo e extrato"]
    razao["razao, idempotencia, trilha"]
    prod["transferências, Pix, boleto,<br/>cobrança, limites, fila do IB"]
  end

  pgc[("esquema do Cadastro")]
  pgf[("esquema do Core Financeiro")]

  bffret -->|"Onboarding, Ficha, Parametrizações"| onb
  bffret -->|"Gestão de contas, Tarifário"| contas
  bffib --> contas
  bffib --> prod
  onb --> ident
  onb -->|"contrato versionado:<br/>abrir e consultar conta"| abrir
  wfc -.->|"aplicadores financeiros, por contrato"| contas
  abrir --> razao
  contas --> razao
  prod --> razao
  ident ==> pgc
  pess ==> pgc
  razao ==> pgf

  classDef duvida stroke-dasharray: 5 5
  class pess,wfc duvida
```

**Legenda.** Cada serviço escreve só no seu esquema (seta grossa); entre os dois, só o contrato (seta cheia `onb → abrir`). Os BFFs continuam sendo os únicos chamadores vindos de fora; a retaguarda segue uma tela só e usa os dois. Caixas tracejadas são decisões a validar (DS-01, DS-02, DS-05 do de-para). A consulta de saldo fica em `contas`, no Core Financeiro, e a conferência de saldo e bloqueio com o débito continua dentro de uma transação no `razao` (seção 6 deste documento). **Fonte:** pedido 23 do Tide; SDD-00 6.1; SDD-01 3.1 a 3.8; SDD-03 2.2; SDD-08; SDD-09 R-07; SDD-B3 4.5.2.

### 8.1 Onde fica cada componente das seções 2 e 3

| Componente (seções 2 e 3)                                                      | Serviço alvo                                                                           | De-para    |
| ------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------- | ---------- |
| `servidor`, `dinheiro`, `razao`, `idempotencia`, `trilha`, `repositorio*`      | Core Financeiro (manter); o Cadastro tem os seus `servidor`, `idempotencia` e `trilha` | 5.1        |
| `configuracao`                                                                 | a validar (DS-03); recomendação: parte financeira no Core Financeiro                   | 5.1, DS-03 |
| `semente`                                                                      | Core Financeiro (manter); parceiro `demo` vem do Cadastro a partir do corte 3          | 5.1        |
| `contas`, `transferencias`, `limites`, `fila`, `pix`, `pagamentos`, `cobranca` | Core Financeiro                                                                        | 5.3        |
| `identidade` · parceiro e empresa                                              | Cadastro e Onboarding (extrair)                                                        | 5.3        |
| `identidade` · pessoa e sessão; `permissoes`                                   | a validar (DS-01, DS-02); recomendação: Cadastro                                       | 5.3        |
| `workflow` da Sinergia                                                         | a validar (DS-05); recomendação: Cadastro                                              | 5.3        |
| `compliance`                                                                   | os dois, cada um com a sua trilha (DS-07)                                              | 5.3        |
| Onboarding (hoje desenhado no BFF, SDD-B3 RT-21 e RT-22)                       | Cadastro e Onboarding (adicionar)                                                      | 5.3, 7.3   |

As regras de fronteira da seção 2.2 continuam valendo dentro de cada serviço, e ganham uma: **nenhum serviço escreve no esquema do outro**. O primeiro corte de implementação (abrir conta à prova de repetição, só no Core Financeiro) está na seção 8 do de-para.
