# Proposta de decisão · Core v1 em dois serviços: Cadastro e Onboarding, e Core Financeiro

**Situação:** proposta do arquiteto, **aguarda o aceite do Tide** · **Data:** 19/12/2026 · **Cartão:** P123-ARQ-AJUSTE-23-CORE-DOIS-SERVICOS · **Épico:** CORE-AJUSTES-TIDE · **Origem:** pedido 23 do Tide ("Core v1: separar Cadastro/Onboarding do Core Financeiro"), decisão de 19/12/2026 · **Afeta:** [E17](../../produto/epicos/E17-core-banking.md), [SDD-00](../sdd/SDD-00-fundacao.md), [SDD-01](../sdd/SDD-01-multitenant-identidade.md), [SDD-02](../sdd/SDD-02-permissoes.md), [SDD-03](../sdd/SDD-03-contas-extrato.md), [SDD-08](../sdd/SDD-08-workflow-aprovacao.md), [SDD-09](../sdd/SDD-09-parceiro-parametrizacoes.md), [C4 do core](../c4/componentes-core.md) seção 8 · **Execução:** pelo pedido 20 do Tide.

Este documento **não muda** código, contrato, SDD nem banco. Não há refatoração, migração real nem publicação neste cartão. Quando o Tide aceitar, a seção 8 vira o primeiro cartão de execução, dentro do pedido 20.

---

## 1. Em palavras simples

Hoje o core é **um programa só** (`apps/core`): guarda o parceiro, as contas, os saldos e o histórico de movimentos. Os SDDs planejam colocar nele também empresas, pessoas, acessos e a abertura de contas.

O Tide decidiu dividir em **dois programas, publicados separadamente**:

| Serviço                   | Cuida de                                                                                                       | Não cuida de                                        |
| ------------------------- | -------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| **Cadastro e Onboarding** | parceiro, empresa titular, representantes, documentos, pedido de abertura de conta e a aprovação desse pedido  | saldo, dinheiro, bloqueio de valor                  |
| **Core Financeiro**       | a conta e a situação dela, bloqueios de valor, saldo, o livro de movimentos (razão) e tudo o que move dinheiro | quem é a empresa, documentos, aprovação da abertura |

Os dois conversam **só por pedidos combinados e com versão** (contratos). Nenhum escreve nas tabelas do outro. A retaguarda da Sinergia continua **uma tela só**, que usa os dois por trás.

Não é um serviço por função: transferência, Pix, boleto e cobrança continuam **dentro do Core Financeiro**, porque todos mexem em saldo.

---

## 2. O que existe hoje (conferido, não suposto)

Conferido na `origin/develop` em `06d0d0e` (19/12/2026):

| Peça                                                                                                                | Origem                                                                                                                                                                                                                                                                                                              | Situação             |
| ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------- |
| Contratos da fundação do core (`packages/contratos`: `core-fundacao`, `core-contas`, `core-boletos`, `rotasCoreV1`) | P67-CORE-F0-CONTRATOS, commit `d9f0628`                                                                                                                                                                                                                                                                             | integrado na develop |
| Razão com partidas dobradas, idempotência, trilha e `/core/v1` em `apps/core/src`                                   | **P68-CORE-F1-ARQUIVO**, commit `f48d195`, **PR #187**, merge `c4c149d`                                                                                                                                                                                                                                             | integrado na develop |
| Saldos, transferências e boletos em arquivo (antes da F1)                                                           | commits `3cf222a`, `5629a90`, `f4ba575`, `b386b77` (branch `feature/core-simulado`)                                                                                                                                                                                                                                 | integrado na develop |
| Armazenamento                                                                                                       | só arquivo (`.dados/core.json`); `repositorio-postgres.ts` ainda não existe                                                                                                                                                                                                                                         | —                    |
| Rotas que existem no `rotasCoreV1`                                                                                  | `contas.obter`, `contas.lancamentos`, `transferencias.criar`, `estornos.criar`, `admin.contas.listar`, `admin.ajustes.criar`, `admin.boletos.listar`, `admin.boletos.compensar`, `admin.estornos.criar`, `admin.parceiros.configuracao.obter` e `.criar`, `admin.semente.restaurar`, `saude.obter`, `openapi.obter` | —                    |
| Abrir conta                                                                                                         | **não existe rota**; conta só nasce pela semente de demonstração                                                                                                                                                                                                                                                    | —                    |
| Empresa, pessoa, vínculo, permissões, workflow, Onboarding                                                          | só nos SDDs (SDD-01, 02, 08, 09, B3); **nenhum código**                                                                                                                                                                                                                                                             | —                    |

Branches de documentação **ainda não integradas** que tocam o mesmo tema e **não foram consideradas** aqui: `docs/ajuste-01-ativacao-conta` (muda SDD-01, SDD-03 e SDD-B3) e `docs/ajuste-03-novo-vinculo` (muda o E17). Quando entrarem, o de-para da seção 5 deve ser conferido de novo (DS-08). Não consultei PRs abertos no GitHub nesta sessão; a lista acima vem das branches remotas.

**Por que isso importa:** quase tudo o que já existe em código é do Core Financeiro. A divisão é barata agora, porque o Cadastro ainda é só papel.

---

## 3. Opções e decisão

| Opção                                    | A favor                                                                                                            | Contra                                                                                                                                         |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| A. Um serviço só (como os SDDs desenham) | uma transação cobre empresa e conta; menos coisa para publicar                                                     | cadastro e dinheiro mudam no mesmo pacote; falha num cadastro pode parar o saldo; difícil dar acesso só a uma parte                            |
| **B. Dois serviços (decisão do Tide)**   | dinheiro isolado e publicado no seu ritmo; cada lado com seu dono de dados; código atual quase todo fica onde está | abrir conta vira uma conversa entre dois serviços, que pode falhar no meio: exige a regra da seção 6                                           |
| C. Um serviço por função                 | —                                                                                                                  | transferência, Pix e boleto precisam travar a mesma conta na mesma transação; separar quebra a garantia de não gastar o mesmo saldo duas vezes |

**Decisão (Tide, 19/12/2026):** opção B. **Não** se cria um terceiro serviço por antecipação (nem para identidade, nem para permissões, nem para consulta de saldo).

**Consequências.**

- Abrir conta deixa de ser uma transação única: precisa de repetição segura e conferência (seção 6).
- A conta guarda o identificador da empresa e do parceiro, mas **sem ligação de banco** com as tabelas do Cadastro (hoje o SDD-01 3.4 prevê essa ligação; ver seção 7).
- O BFF da retaguarda passa a ter dois destinos; a tela de Onboarding fala com o Cadastro, e a Gestão de contas com o Core Financeiro.

**Como reverter.** Enquanto o Cadastro não existir em código (até o corte 2 da seção 8), basta não seguir esta decisão: o corte 1 serve igual para um serviço só. Depois do corte 2, juntar de volta é mover a pasta do Cadastro para dentro do core e trocar a chamada pelo contrato por uma chamada interna; os dados não mudam de forma, porque cada tabela já tem um dono só.

---

## 4. Quem é dono de cada dado

Regra para todos: **só o dono escreve**. O outro serviço guarda, no máximo, o identificador e o que recebeu pelo contrato.

| Dado                                                                                | Dono                  | Fonte (SDD)                        | Quem mais lê, e como                                                                |
| ----------------------------------------------------------------------------------- | --------------------- | ---------------------------------- | ----------------------------------------------------------------------------------- |
| Parceiro (cadastro, situação, domínio, app, publicação no CMS)                      | Cadastro e Onboarding | SDD-01 3.1 e 3.2; SDD-09 3.1 a 3.9 | Core Financeiro recebe a parte financeira por contrato (**DS-03**)                  |
| Configuração financeira do parceiro (produtos ligados, teto por operação, fuso)     | **a validar (DS-03)** | SDD-00 seção 8; SDD-02 3.6         | o razão usa dentro da transação (R-19, R-20)                                        |
| Empresa titular                                                                     | Cadastro e Onboarding | SDD-01 3.3                         | Core Financeiro guarda só o id e a razão social da abertura (já é assim: `titular`) |
| Representantes e documentos                                                         | Cadastro e Onboarding | handoff 4.2; SDD-B3 4.5.2          | —                                                                                   |
| Pedido (solicitação) de abertura e a aprovação dele                                 | Cadastro e Onboarding | SDD-B3 4.5.2; SDD-08 D-09          | Core Financeiro guarda o id do pedido na conta (seção 6)                            |
| Pessoa, credencial, sessão (identidade)                                             | **a validar (DS-01)** | SDD-01 3.5, 3.6, 3.8               | —                                                                                   |
| Vínculo pessoa↔conta, matriz de permissões, alçada                                  | **a validar (DS-02)** | SDD-01 3.7; SDD-02 3.1 a 3.5       | a fila de Aprovações do IB (SDD-04) precisa saber quem pode aprovar                 |
| Conta e situação dela (ativa, bloqueada, encerrada)                                 | Core Financeiro       | SDD-00 3.2; SDD-03 3.1             | Cadastro consulta por contrato                                                      |
| Bloqueio de valor e liberação                                                       | Core Financeiro       | SDD-03 3.2 e 3.3                   | —                                                                                   |
| Saldo, operações, lançamentos (razão)                                               | Core Financeiro       | SDD-00 3.2 e 3.3                   | **consulta de saldo é contrato do Core Financeiro** (`contas.obter` já existe)      |
| Tarifário, transferências, Pix, boleto, cobrança, limites, fila de Aprovações do IB | Core Financeiro       | SDD-03 3.4; SDD-04 a SDD-07        | —                                                                                   |
| Workflow de solicitações da Sinergia                                                | **a validar (DS-05)** | SDD-08                             | aplicadores que mudam dado financeiro chamam o contrato do Core Financeiro          |
| Trilha de auditoria                                                                 | cada serviço a sua    | SDD-00 9; SDD-10                   | tela de Logs junta as duas (**DS-07**)                                              |
| Chaves de repetição (idempotência)                                                  | cada serviço a sua    | SDD-00 6.2                         | —                                                                                   |

---

## 5. De-para: o que existe → manter, extrair ou adicionar

**Manter** = fica no Core Financeiro como está. **Extrair** = o dono passa a ser o Cadastro (sai do Core Financeiro num corte futuro). **Adicionar** = não existe e precisa nascer.

### 5.1 Código atual (`apps/core/src`, P68 em `f48d195`)

| Arquivo                                                                                             | O que faz hoje                                                 | Destino                                                                                   | Dono dos dados  | Observação                                                                    |
| --------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | --------------- | ----------------------------------------------------------------------------- |
| `servidor.ts`                                                                                       | entrada HTTP, tokens, rotas do `rotasCoreV1`, erro, log        | **manter**                                                                                | —               | o Cadastro terá a sua própria entrada (adicionar, corte 2)                    |
| `dinheiro.ts`                                                                                       | centavos, soma, arredondamento                                 | **manter**                                                                                | —               | o Cadastro não mexe em dinheiro                                               |
| `razao.ts`                                                                                          | trava contas, confere saldo, lança partidas dobradas           | **manter**                                                                                | Core Financeiro | é aqui que saldo e débito ficam juntos (seção 7.1)                            |
| `idempotencia.ts`                                                                                   | guarda resposta por chave de repetição                         | **manter**; o Cadastro usa o mesmo desenho                                                | cada serviço    | se o código for repetido, extrair para um pacote comum depois, não no corte 1 |
| `trilha.ts`                                                                                         | grava a trilha de auditoria                                    | **manter**; idem                                                                          | cada serviço    | ver DS-07                                                                     |
| `erro.ts`                                                                                           | formato de erro do core                                        | **manter**                                                                                | —               | —                                                                             |
| `repositorio.ts` e `repositorio-arquivo.ts`                                                         | acesso aos dados (hoje só arquivo)                             | **manter**                                                                                | Core Financeiro | `repositorio-postgres.ts` (SDD-00 F5) só com tabelas do Core Financeiro       |
| `estado.ts` · `contas`, `internas`, `operacoes`, `lancamentos`, `boletos`, `idempotencia`, `trilha` | forma do arquivo                                               | **manter**                                                                                | Core Financeiro | —                                                                             |
| `estado.ts` · `parceiros`                                                                           | lista de parceiros (id, nome, situação)                        | **extrair** o cadastro; o Core Financeiro fica com uma cópia mínima recebida por contrato | Cadastro        | ver DS-03 e DS-04                                                             |
| `estado.ts` · `configuracoes`                                                                       | versões da configuração do parceiro                            | **a validar (DS-03)**                                                                     | —               | o razão usa produtos e teto na mesma transação                                |
| `semente.ts`                                                                                        | cria parceiro `demo`, contas internas e contas de demonstração | **manter**; a parte do parceiro passa a vir do Cadastro no corte 3                        | —               | só em `CORE_AMBIENTE=demo`                                                    |

### 5.2 Contratos e rotas (`packages/contratos`, P67 em `d9f0628`)

| Rota (`rotasCoreV1`)                                                    | Destino                                  | Observação                                                                                               |
| ----------------------------------------------------------------------- | ---------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `contas.obter`, `contas.lancamentos`                                    | **manter**                               | é a consulta de saldo e extrato; **não** vira terceiro serviço                                           |
| `transferencias.criar`, `estornos.criar`                                | **manter**                               | —                                                                                                        |
| `admin.contas.listar`, `admin.ajustes.criar`, `admin.estornos.criar`    | **manter**                               | —                                                                                                        |
| `admin.boletos.listar`, `admin.boletos.compensar`                       | **manter**                               | —                                                                                                        |
| `admin.parceiros.configuracao.obter` e `.criar`                         | **a validar (DS-03)**                    | se a configuração financeira ficar no Core Financeiro, quem escreve passa a ser o Cadastro, por contrato |
| `admin.semente.restaurar`, `saude.obter`, `openapi.obter`               | **manter**                               | o Cadastro terá as suas `saude` e `openapi`                                                              |
| **`admin.contas.abrir`** (`POST /core/v1/admin/contas`, SDD-03 2.2 e 6) | **adicionar** (corte 1)                  | quem chama passa a ser o Cadastro, não o BFF; com o id do pedido de abertura (seção 6)                   |
| **consulta de conta pelo pedido de abertura**                           | **adicionar** (corte 1)                  | serve à conferência da seção 6.3                                                                         |
| rotas de parceiro, empresa, Onboarding (SDD-01, SDD-09, SDD-B3 4.5.2)   | **adicionar no Cadastro** (cortes 2 e 3) | hoje só no papel                                                                                         |

### 5.3 Módulos planejados nos SDDs (ainda sem código)

| Módulo planejado (C4 seção 3)                      | Serviço                        | Referência                                                            |
| -------------------------------------------------- | ------------------------------ | --------------------------------------------------------------------- |
| `contas` (situação, bloqueios, tarifário, extrato) | Core Financeiro                | SDD-03                                                                |
| `transferencias`, `limites`, `fila` do IB          | Core Financeiro                | SDD-04                                                                |
| `pix`, `pagamentos`, `cobranca`                    | Core Financeiro                | SDD-05, SDD-06, SDD-07                                                |
| `identidade` · parceiro, domínio, empresa          | Cadastro e Onboarding          | SDD-01 3.1 a 3.3; SDD-09                                              |
| `identidade` · pessoa, credencial, sessão          | **a validar (DS-01)**          | SDD-01 3.5, 3.6, 3.8                                                  |
| `permissoes` e vínculo                             | **a validar (DS-02)**          | SDD-01 3.7; SDD-02                                                    |
| `workflow` da Sinergia                             | **a validar (DS-05)**          | SDD-08                                                                |
| `compliance` (catálogo da trilha, motivo)          | os dois (cada um a sua trilha) | SDD-10                                                                |
| Onboarding (pedido, documentos, aprovação)         | Cadastro e Onboarding          | SDD-B3 4.5.2 (hoje desenhado como orquestração no BFF, RT-21 e RT-22) |

---

## 6. Abrir conta sem abrir duas, e o que fazer se a resposta se perder

### 6.1 Os passos do pedido de abertura (no Cadastro)

| Situação do pedido | Quer dizer                                                                                                |
| ------------------ | --------------------------------------------------------------------------------------------------------- |
| `em_analise`       | a Sinergia está conferindo empresa, representantes e documentos                                           |
| `aprovado`         | conferido; a conta ainda não foi pedida                                                                   |
| `conta_solicitada` | o Cadastro já pediu a conta ao Core Financeiro e **ainda não tem a confirmação**                          |
| `concluido`        | o Core Financeiro confirmou: a conta existe, com número; só agora o Master recebe o convite               |
| `recusado`         | a Sinergia recusou, ou o Core Financeiro recusou com um erro definitivo (por exemplo, parceiro não ativo) |

**Regra:** o pedido **nunca** vai para `concluido` sem a confirmação do Core Financeiro, seja pela resposta da criação, seja pela conferência da 6.3. Enquanto estiver em `conta_solicitada`, a tela mostra "Conta em criação" e não envia convite.

### 6.2 Repetir o mesmo pedido sem abrir duas contas

1. Cada pedido de abertura tem um **número próprio**, dado pelo Cadastro quando o pedido nasce.
2. O Cadastro manda esse número ao Core Financeiro em todo pedido de criação, **como chave de repetição** e também como campo da conta (`pedido de abertura de origem`).
3. O Core Financeiro aceita **uma conta só por número de pedido e parceiro**, para sempre (não só pelo prazo da chave de repetição). Se o mesmo número chegar de novo:
   - com os mesmos dados: devolve **a mesma conta**, como se fosse a primeira vez;
   - com dados diferentes: recusa com conflito, e nada é criado.
4. O Cadastro **não cria um pedido novo** para tentar de novo; repete o mesmo. Um segundo pedido para a mesma empresa e o mesmo modelo de conta só nasce pela mão de um operador, com motivo.

Assim, apertar o botão duas vezes, a rede repetir, ou o Cadastro reiniciar no meio **nunca** gera duas contas.

### 6.3 A conta foi criada, mas a resposta se perdeu

Caso: o Core Financeiro criou a conta e gravou tudo, mas a resposta não chegou ao Cadastro (queda de rede, tempo esgotado). O pedido fica em `conta_solicitada`.

1. **Na hora:** o Cadastro repete o mesmo pedido (mesmo número). Pela 6.2, recebe a conta que já existe e conclui.
2. **Se o Core Financeiro estiver fora:** o pedido continua em `conta_solicitada`. Uma tarefa do Cadastro tenta de novo de tempos em tempos, sempre com o mesmo número.
3. **Conferência diária:** o Cadastro pede ao Core Financeiro a lista de contas criadas por pedido de abertura e compara com os seus pedidos:

| O Cadastro tem                | O Core Financeiro tem | O que acontece                                                                                        |
| ----------------------------- | --------------------- | ----------------------------------------------------------------------------------------------------- |
| `conta_solicitada`            | conta criada          | o Cadastro conclui o pedido com o número da conta e grava na trilha "concluído por conferência"       |
| `conta_solicitada`            | nada                  | repete a criação com o mesmo número                                                                   |
| `concluido`                   | nada                  | não deveria acontecer; alerta para a Sinergia, sem correção automática                                |
| nenhum pedido com esse número | conta criada          | não deveria acontecer; alerta para a Sinergia; a conta não recebe convite nem movimento até a análise |

4. Pedido parado em `conta_solicitada` por mais tempo que o combinado aparece no painel da retaguarda para um operador olhar (prazo: DS-09).

### 6.4 Sobre o parceiro suspenso no meio

Hoje o SDD-09 R-07 recusa a conta nova de parceiro não ativo travando o parceiro na mesma transação. Com dois serviços, isso vira duas conferências: o Cadastro confere antes de pedir, e o Core Financeiro confere na sua cópia mínima do parceiro. Se o Core Financeiro recusar, o pedido vai para `recusado` com o motivo. Ver DS-04.

---

## 7. Regras que continuam e regras que mudam

### 7.1 Saldo e débito juntos (continua)

- A consulta de saldo é um contrato do **Core Financeiro** (`contas.obter`). Não existe "serviço de saldo".
- A conferência de saldo e de bloqueio e o débito acontecem **dentro da mesma transação**, no `razao.ts`, com a conta travada (SDD-00 6.1). No arquivo de hoje isso já vale pela fila única do repositório (P68); no Postgres, pela trava da conta (SDD-00 6.1 e 6.4).
- O saldo que o BFF ou o Cadastro leem é **só informação**. Nenhuma decisão de débito usa um saldo lido antes; o razão sempre confere de novo.

### 7.2 Escrita só pelo dono (muda)

- Nenhuma tabela é escrita pelos dois serviços. No banco, o papel de cada serviço só tem permissão no seu próprio esquema (DS-06).
- A ligação de banco `conta → empresa` (SDD-01 3.4) e `conta → parceiro` (SDD-00 3.2) deixa de existir entre serviços: a conta guarda os identificadores, e quem garante que existem é o contrato de abertura.

### 7.3 Retaguarda única (continua)

A retaguarda da Sinergia segue sendo uma tela só, com um BFF só. Por trás:

- Onboarding, Ficha cadastral, Parametrizações › Parceiro → **Cadastro e Onboarding**;
- Gestão de contas, Tarifário, bloqueios, extrato → **Core Financeiro**;
- Logs → os dois (DS-07); Usuários e permissões → depende de DS-02.

A orquestração do Onboarding que o SDD-B3 desenhou no BFF (4.5.2, RT-21, RT-22: criar empresa e depois conta) **passa para dentro do Cadastro**, que é quem pede a conta ao Core Financeiro. O BFF só manda o pedido de abertura ao Cadastro.

### 7.4 SDDs que mudam quando o Tide aceitar (não editados aqui)

| SDD    | Seção                 | Mudança                                                                                              |
| ------ | --------------------- | ---------------------------------------------------------------------------------------------------- |
| SDD-00 | 2.1, 6.5              | o Cadastro vira chamador do Core Financeiro, com token próprio só para abrir e consultar conta       |
| SDD-00 | 3.2 (`core.parceiro`) | vira a cópia mínima do parceiro no Core Financeiro                                                   |
| SDD-01 | 3.1 a 3.4             | parceiro e empresa vão para o esquema do Cadastro; a conta perde a ligação de banco com a empresa    |
| SDD-01 | 3.5 a 3.8             | conforme DS-01 e DS-02                                                                               |
| SDD-03 | 2.2 "Abrir conta", 6  | quem chama é o Cadastro; a conta ganha o campo "pedido de abertura de origem", único por parceiro    |
| SDD-08 | 10                    | conforme DS-05                                                                                       |
| SDD-09 | R-07 e 6.1            | a trava do parceiro vira as duas conferências da 6.4                                                 |
| SDD-B3 | 4.5.2, RT-21, RT-22   | a orquestração do Onboarding sai do BFF e vai para o Cadastro                                        |
| C4     | `conteineres.md`      | dois contêineres no lugar de um (fora deste cartão; a seção 8 do C4 de componentes já mostra o alvo) |
| E17    | F17.4                 | a história de parceiros e empresas passa a ser do Cadastro                                           |

O resumo desta decisão em `gestao-projeto/02-decisoes.md` fica para o cartão que registrar o aceite (fora dos arquivos deste cartão).

---

## 8. Primeiro corte pequeno de implementação (para o pedido 20)

Os cortes vão na ordem. Cada um funciona sozinho e não obriga o seguinte.

| Corte | O que entra                                                                                                                                                                                                                                                                                    | Onde                                                                       | Não entra                                       |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- | ----------------------------------------------- |
| **1** | **Abrir conta no Core Financeiro, à prova de repetição:** contrato `admin.contas.abrir` com o número do pedido de abertura; uma conta só por pedido e parceiro; consulta de conta pelo pedido; testes da 6.2 e da 6.3 (mesmo pedido duas vezes, dados diferentes, resposta perdida e repetida) | `packages/contratos` (arquiteto) e `apps/core` (backend), ainda em arquivo | Cadastro, banco, tela, mudança no BFF           |
| 2     | Serviço de Cadastro mínimo: pedido de abertura com as situações da 6.1, chamada ao corte 1, tarefa de repetição e conferência diária                                                                                                                                                           | `apps/cadastro` novo, em arquivo                                           | empresa e parceiro completos; tela              |
| 3     | Parceiro e empresa passam a ter o Cadastro como dono; o Core Financeiro fica com a cópia mínima                                                                                                                                                                                                | os dois serviços                                                           | identidade e permissões (esperam DS-01 e DS-02) |
| 4     | BFF da retaguarda aponta o Onboarding para o Cadastro                                                                                                                                                                                                                                          | `apps/bff`                                                                 | —                                               |

**Por que o corte 1 primeiro:** é pequeno, usa só o que o P68 já deixou pronto (razão, idempotência, trilha, repositório em arquivo), não depende de nenhuma dúvida da seção 9 e já é o desenho final — não será refeito se o Tide mudar de ideia sobre os outros cortes.

---

## 9. Dúvidas para o Tide (com recomendação)

Nada aqui bloqueia o corte 1. Até a resposta, os cartões seguem a recomendação.

- **DS-01 [aberto] Quem é dono da identidade (pessoa, senha e token, sessão).** O pedido manda marcar como decisão a validar, sem terceiro serviço. **Recomendação:** fica no **Cadastro e Onboarding** na v1, numa pasta separada dentro dele, para poder sair depois sem refazer. Não criar serviço de identidade agora.
- **DS-02 [aberto] Quem é dono dos vínculos e das permissões (quem acessa qual conta, alçada de aprovação).** A fila de Aprovações do IB, no Core Financeiro, precisa saber quem pode aprovar, na hora de aprovar. **Recomendação:** o **Cadastro** é o dono e o único que escreve; o Core Financeiro recebe, por contrato, uma cópia só para leitura do que precisa para a alçada, e nunca escreve nela. A validar antes do corte 3.
- **DS-03 [aberto] Onde mora a configuração financeira do parceiro (produtos ligados, teto por operação).** O razão precisa dela dentro da transação do débito. **Recomendação:** o cadastro do parceiro e as parametrizações ficam no Cadastro; a **parte financeira** fica guardada no Core Financeiro, que é quem a usa, e o Cadastro a envia por contrato versionado. As rotas `admin.parceiros.configuracao.*` passam a ser chamadas pelo Cadastro.
- **DS-04 [aberto] Parceiro suspenso durante uma abertura.** Sem transação única, há uma janela pequena entre a conferência do Cadastro e a do Core Financeiro. **Recomendação:** as duas conferências da 6.4; se o Core Financeiro recusar, o pedido vai para `recusado` e o operador vê o motivo. Aceitar a janela, que é de segundos e só afeta conta nova sem saldo.
- **DS-05 [aberto] Onde mora o workflow de solicitações da Sinergia (SDD-08).** Ele aprova mudanças de parceiro e, no futuro, de tarifário e encerramento de conta. **Recomendação:** no **Cadastro**, porque é fluxo de aprovação e não dinheiro; o aplicador de uma mudança financeira chama o contrato do Core Financeiro. A abertura de conta continua sem workflow na v1 (SDD-08 D-09).
- **DS-06 [aberto] Um banco ou dois.** **Recomendação:** o mesmo projeto Supabase, com **dois esquemas** (um por serviço) e um papel de acesso por serviço, sem permissão no esquema do outro. Separa a escrita sem dobrar o custo; separar em dois bancos depois é só mover o esquema.
- **DS-07 [aberto] Trilha de auditoria.** **Recomendação:** cada serviço grava a sua, no mesmo formato e com o mesmo número de requisição; a tela de Logs da retaguarda junta as duas pelo BFF.
- **DS-08 [aberto] Ajustes 01 e 03 ainda não integrados.** As branches `docs/ajuste-01-ativacao-conta` e `docs/ajuste-03-novo-vinculo` mudam SDD-01, SDD-03, SDD-B3 e E17 nos mesmos pontos. **Recomendação:** conferir este de-para de novo quando entrarem, em especial a situação com que a conta nasce (ativação) e o novo vínculo (DS-02).
- **DS-09 [aberto] Quanto tempo um pedido pode ficar em `conta_solicitada` antes de ir para o painel.** **Recomendação:** 15 minutos, como padrão de configuração, revisto quando houver números reais.

---

## Entrega (P123-ARQ-AJUSTE-23-CORE-DOIS-SERVICOS)

Aceite do pedido 23, ponto a ponto:

| Pedido                                                                                   | Onde está                                        |
| ---------------------------------------------------------------------------------------- | ------------------------------------------------ |
| ADR com o alvo de dois serviços, não um por função                                       | seções 1 e 3                                     |
| Mapa existente → manter/extrair/adicionar, com dono dos dados e referência dos SDDs      | seções 4 e 5                                     |
| Reaproveitar `apps/core` e o P68, confirmando revisão e PR                               | seção 2 (P68 `f48d195`, PR #187) e 5.1           |
| Consulta de saldo como contrato do Core Financeiro; saldo, bloqueio e débito juntos      | seção 7.1                                        |
| Retaguarda única como interface; cada serviço controla suas escritas                     | seções 7.2 e 7.3                                 |
| Dono da identidade e de vínculos/permissões como decisão a validar, sem terceiro serviço | DS-01 e DS-02                                    |
| Repetir a mesma solicitação sem abrir duas contas                                        | seção 6.2                                        |
| Reconciliar quando a conta foi criada e a resposta se perdeu                             | seção 6.3                                        |
| Não marcar onboarding concluído sem confirmar a criação                                  | seção 6.1                                        |
| Primeiro corte pequeno, ligado ao pedido 20; sem refatoração, migração nem publicação    | seção 8 e cabeçalho                              |
| C4 atualizado                                                                            | [C4 do core](../c4/componentes-core.md), seção 8 |
