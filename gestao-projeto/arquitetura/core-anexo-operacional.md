# Anexo operacional do Core: saldo, conciliação, divergências, duplicidade, incidentes e recuperação (DOC-05)

**Situação:** proposta do arquiteto, planejada e **não liberada para implementação** · **Data:** 22/12/2026 · **Cartão:** P182-ARQ-ANEXO-OPERACIONAL-CORE · **Épico:** CORE-F · **Origem:** parecer de 19/12, item DOC-05 (`comunicacao/05-parecer-documentacao-portal.md`); decisões do Tide de 22/12 (`comunicacao/26-decisoes-tide-sprint1-core-22-12.md`).

Este anexo é a visão operacional única que um parceiro usa na implantação. Ele **não muda** nenhum SDD, contrato ou cartão: junta o que já está escrito, aponta a fonte de cada regra e marca o que ainda não tem teste ou responsável. O que não está escrito em lugar nenhum virou pergunta ao Tide (seção 10), com recomendação.

**Escopo:** só o Core (regras, APIs, identidade e autorização, dados). Ficam fora: tela, BFF, web, mobile, crédito e cartões. Os BFFs só aparecem onde a regra do Core depende do que eles fazem. Todos os nomes e valores de exemplo são fictícios.

---

## Como ler este anexo

Cada requisito tem um identificador **AO-NN** e uma situação:

| Situação       | Quer dizer                                                                                                                                                                                                       |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Verificado** | Existe teste automático no repositório (citado) **e** o responsável está confirmado. Verificado aqui é "passa na suíte do Core, em arquivo e em Postgres de teste"; não é evidência de operação em produção.     |
| **Proposta**   | Falta teste, falta responsável confirmado, ou os dois. Inclui o que já está desenhado num SDD ou numa decisão, mas ainda sem código. A coluna "Fonte" diz onde está desenhado; sem fonte, a origem é este anexo. |

**Responsáveis citados.** "Core" quer dizer o próprio código, que aplica a regra sozinho (decidido: o Core é o único lugar que guarda e muda dinheiro, especificação do Core §1). "Sinergia" é a operadora da plataforma, que age pela retaguarda (decidido). O papel **"operação financeira"** da Sinergia, que vários SDDs usam para conciliar e corrigir, **ainda não está decidido** (especificação do Core, A7; SDD-00 D-09): todo requisito que depende dele é proposta.

**Números.** Este anexo **não traz meta de disponibilidade, RTO, RPO nem prazo de atendimento**: nenhum documento do repositório define esses números (busca feita em 22/12 em `gestao-projeto/`; o caso de uso UC-01, §4.2, deixa "meta de disponibilidade" em aberto). Os tempos que aparecem abaixo são **regras de software com fonte** (por exemplo, a espera da trava) ou **padrões de simulação** (Pix), e estão marcados como tal. Nenhum deles é promessa de serviço.

---

## 1. Fonte oficial de saldo e extrato

### 1.1 O que já está decidido

Dentro da plataforma, existe **uma fonte só**: o razão do Core (tabelas `conta`, `operacao` e `lancamento`, esquema `core`). IB web, app, retaguarda e Cadastro leem o saldo e o extrato do Core pelo contrato; nenhum deles guarda saldo próprio, e o saldo que leem é só informação: o débito confere de novo, dentro da transação (decisão dos dois serviços, §7.1; especificação do Core §1 e §3).

| Id    | Requisito                                                                                                                                                   | Responsável | Situação                      | Fonte e teste                                                                                                                       |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- | ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| AO-01 | O saldo de uma conta é igual à soma dos seus lançamentos, e a versão da conta é a quantidade de lançamentos (R-07).                                         | Core        | **Verificado**                | SDD-00 R-07, T-10; `apps/core/src/repositorio.test.ts` ("R-07 e R-08"); `apps/core/test/semente-leitura.test.ts` (b)                |
| AO-02 | Toda operação soma zero, com contrapartida numa conta interna do mesmo parceiro; por isso a soma dos saldos de cada parceiro é zero (R-08).                 | Core        | **Verificado**                | SDD-00 R-08, T-09; `apps/core/src/fundacao.test.ts` (T-09); `semente-leitura.test.ts` ("cada operação soma zero")                   |
| AO-03 | Lançamento nunca é editado nem apagado; correção é estorno, uma vez por operação.                                                                           | Core        | **Verificado**                | SDD-00 R-05, R-10; `fundacao.test.ts` (T-13 a T-15, T-16); `repositorio-suite.ts` ("estorno refaz os lançamentos")                  |
| AO-04 | O saldo muda só na mesma transação que grava o lançamento; operação, lançamentos, idempotência e trilha entram juntos ou nada entra.                        | Core        | **Verificado**                | SDD-00 R-06, R-16; `fundacao.test.ts` (T-41); `repositorio-suite.ts` ("falha ao gravar a trilha desfaz a operação inteira")         |
| AO-05 | Saldo e extrato são lidos pelas rotas do Core (`contas.obter`, `contas.lancamentos` hoje; as rotas novas de saldo e extrato do P185/P192, quando entrarem). | Core        | **Verificado** (rotas atuais) | `packages/contratos/src/core-fundacao.ts` (`rotasCoreV1`); `apps/core/src/servidor.test.ts`; `jornada-transferencia.ts` (J-11)      |
| AO-06 | Três saldos: contábil, bloqueado e disponível (contábil menos bloqueado). Por ora o bloqueado vem 0 e o disponível é igual ao contábil.                     | Core        | Proposta (parcial)            | SDD-03 §3.1, C-06; decisão de 22/12 (item 10, P-14 e bloqueio fora da sprint 1)                                                     |
| AO-07 | Conta em abertura não recebe crédito e responde `404` nas rotas novas de saldo, extrato e lançamento.                                                       | Core        | Proposta                      | decisões do Tide de 22/12 (itens 4 e 10); teste previsto no P186/P187. A parte "não movimenta" já tem teste: `jornada-conta.ts` (b) |
| AO-08 | Sem datas, o extrato mostra os últimos 30 dias; cada consulta aceita no máximo 366 dias.                                                                    | Core        | Proposta                      | decisão do Tide de 22/12 (item 11); teste previsto no P192                                                                          |
| AO-09 | Data contábil no fuso do parceiro; horário do comprovante em Brasília.                                                                                      | Core        | Proposta                      | SDD-00 §8 (fuso na configuração); UC-01 §4.3, B-1 (caso de borda ainda sem teste)                                                   |

### 1.2 O que não está decidido: o Core é **o** razão oficial ou um espelho?

A matriz de disponibilidade diz, para saldo e extrato, que **não há evidência** de qual é a conta e o saldo **oficiais** do cliente fora da plataforma, nem se o razão do Core é o razão oficial ou o espelho do razão de uma instituição regulada (`gestao-projeto/produto/matriz-disponibilidade.md`, linhas de "Depende do parceiro" e "Razão de referência"). Isso decide quem é a fonte oficial perante o cliente e o regulador, e por isso é a **pergunta Q-01** (seção 10).

Até a resposta, este anexo usa a leitura mais segura (proposta):

- **AO-10 (Proposta).** Para os canais da plataforma, o Core é o **razão de referência**: tudo o que o cliente vê sai dele.
- **AO-11 (Proposta).** O dinheiro real fica numa conta de liquidação do parceiro ou do liquidante, que é de terceiro. A ponte entre os dois é a conciliação da seção 2.2. Nenhum material comercial chama o Core de "razão oficial" antes da Q-01 (alinhado ao DOC-04 do mesmo parecer).

---

## 2. Conciliação

Há três conciliações, de alcance diferente. Só a primeira tem alguma parte verificada.

### 2.1 Dentro do Core (o razão confere com ele mesmo)

| Id    | Requisito                                                                                                                                                                                                                | Responsável                                           | Situação       | Fonte e teste                                                                                                                     |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------- | -------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| AO-12 | Uma **tarefa diária** confere R-07 (saldo = soma) e R-08 (soma do parceiro = 0) e grava o resultado no log técnico, com nível `erro` se algo não bater.                                                                  | Core (tarefa); quem lê o alerta: **a definir (Q-03)** | Proposta       | SDD-00 §9.3, item 4. **Não há código da tarefa** em `apps/core/src` (busca de 22/12). As regras em si já têm teste (AO-01, AO-02) |
| AO-13 | A mesma tarefa confere o bloqueado: `bloqueado = soma dos bloqueios − liberações` e `0 <= bloqueado <= saldo`.                                                                                                           | Core                                                  | Proposta       | SDD-03 C-29; bloqueio fora da sprint 1 (decisão de 22/12, item 10)                                                                |
| AO-14 | Na importação do arquivo antigo para o Postgres, conta cujo saldo não bate com os lançamentos recebe um **acerto** (operação `migracao` com contrapartida) e um **aviso** com o id da conta; nada é apagado nem editado. | Core (importador)                                     | **Verificado** | SDD-00 F3; `apps/core/src/importador.test.ts` ("acerta e avisa a que não bate")                                                   |

### 2.2 Core × parceiro, liquidante e sistemas externos

Cada movimento que sai ou entra da plataforma passa por uma **conta interna de trânsito** do parceiro (especificação do Core §3, "Partidas dobradas"). O saldo dessas contas é o que precisa bater com o documento do lado de fora.

| Conta interna (por parceiro)               | O que o saldo representa                       | Documento externo para conferir                         | Fonte do desenho         | Situação                                                                       |
| ------------------------------------------ | ---------------------------------------------- | ------------------------------------------------------- | ------------------------ | ------------------------------------------------------------------------------ |
| `interna:{p}:ted_saida`                    | TED já debitada do cliente e ainda em trânsito | extrato do liquidante de TED                            | SDD-04 §5.1, D4-01       | Proposta: liquidante **não escolhido**; conciliação "no SDD de integração SPB" |
| `interna:{p}:pix`                          | contrapartida dos Pix pelo SPI                 | movimento da conta no SPI (direta ou por participante)  | SDD-05 §3.14, D5-01      | Proposta: participação no SPI **sem evidência** (matriz de disponibilidade)    |
| `interna:{p}:boleto_saida` e `:liquidacao` | pagamentos de boleto efetivados e liquidados   | extrato do liquidante do boleto                         | SDD-06 I6-02, D6-01      | Proposta: liquidante **sem evidência**                                         |
| `interna:{p}:cobranca`                     | liquidação de boletos emitidos pelo cliente    | lista de baixas da registradora (Núclea, quando houver) | SDD-07 CB-49, A-17       | Proposta: registradora **sem evidência**                                       |
| `interna:{p}:ajustes`, `:tarifas`          | ajustes da Sinergia e tarifas cobradas         | nenhum externo; conferência interna e contábil          | SDD-00 §3.3; SDD-03 §3.5 | Proposta: quem confere na contabilidade do parceiro **sem fonte (Q-02)**       |

- **AO-15 (Proposta).** Uma conferência por conta de trânsito e por dia útil: saldo da conta interna no fim do dia × documento externo do mesmo dia. Diferença vira pendência (seção 3). Responsável e horário: **Q-02**. O desenho de cada uma fica no SDD de integração do sistema externo, que ainda não existe (especificação do Core, A8).
- **AO-16 (Proposta).** Enquanto as portas externas forem simuladas (v1), a conferência roda só do lado interno, como a cobrança já prevê ("com a registradora simulada, a tarefa confere só o lado interno", SDD-07 CB-49). Nada nesta fase prova conciliação com terceiro.

### 2.3 Cadastro × Core Financeiro (abertura de conta)

Decidido pelo Tide em 19/12: são dois serviços, e abrir conta é uma conversa entre eles (decisão dos dois serviços, §3).

| Id    | Requisito                                                                                                                                                                                             | Responsável                         | Situação       | Fonte e teste                                                                                 |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- | -------------- | --------------------------------------------------------------------------------------------- |
| AO-17 | Uma conta só por pedido de abertura e parceiro, para sempre; repetir, mesmo ao mesmo tempo ou depois de reiniciar, devolve a mesma conta.                                                             | Core                                | **Verificado** | decisão dos dois serviços §6.2; `apps/core/src/jornada-conta.ts` (c, três testes)             |
| AO-18 | **Conferência diária** Cadastro × Core: pedido `conta_solicitada` com conta criada conclui "por conferência"; os casos que "não deveriam acontecer" viram alerta à Sinergia, sem correção automática. | Cadastro (tarefa); alerta: Sinergia | Proposta       | decisão dos dois serviços §6.3; sem código                                                    |
| AO-19 | Pedido parado em `conta_solicitada` além de um prazo aparece no painel da retaguarda.                                                                                                                 | Sinergia                            | Proposta       | decisão dos dois serviços §6.3, item 4; prazo em aberto (DS-09). Este anexo não propõe número |

---

## 3. Divergências: rotina e responsável

### 3.1 Regra geral (vale para todos os tipos)

- **AO-20 (Verificado, parte técnica).** Divergência **nunca** se corrige editando ou apagando: corrige-se com uma operação nova (ajuste ou estorno), com motivo, que vai para a trilha. Testes: `fundacao.test.ts` (T-09, T-13 a T-16, T-37); `servidor.test.ts` ("registra motivo...").
- **AO-21 (Proposta).** Quem pode fazer o ajuste ou o estorno de correção: papel "operação financeira" da Sinergia, com segundo aprovador acima de um valor. **Não decidido** (A7, V-5 da especificação do Core). Hoje qualquer chamada com o token da retaguarda faz ajuste e estorno (`admin.ajustes.criar`, `estornos.criar`).
- **AO-22 (Proposta).** Toda divergência aberta tem: tipo, conta ou operação, valores em centavos, quando foi detectada, quem resolveu, como e qual operação corrigiu. O formato já existe para a cobrança (`core.cobranca_pendencia`, SDD-07 §3) e para o Pix (`pix_envio` em `em_verificacao`, SDD-05 §4.3). Uma fila única de divergências do Core **não existe** em SDD: ver **Q-04**.

### 3.2 Catálogo de divergências

| Tipo                                                                                                | Como é detectada                                                                   | Quem resolve                                                   | O que nunca se faz                                         | Fonte                                                 | Situação                          |
| --------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | -------------------------------------------------------------- | ---------------------------------------------------------- | ----------------------------------------------------- | --------------------------------- |
| Saldo ≠ soma dos lançamentos; soma do parceiro ≠ 0                                                  | tarefa diária (AO-12), log `erro`                                                  | **a definir (Q-03)**                                           | "acertar" o número do saldo direto na tabela               | SDD-00 §9.3                                           | Proposta                          |
| Trilha alterada, linha apagada ou selo que não confere                                              | conferência diária dos selos e âncora                                              | **a definir (Q-03)**                                           | refazer os selos para "consertar"                          | SDD-00 §9.3; SDD-10 R-18 a R-20, D-09                 | Proposta (selagem sem código)     |
| Pix sem resposta do SPI (`em_verificacao`)                                                          | tarefa de pendências; fila `GET /core/v1/admin/pix/envios?situacao=em_verificacao` | papel "operação financeira" (D5-11, A7)                        | estornar sem referência do SPI                             | SDD-05 R5-24, D5-03; proposta Pix estado incerto §5.4 | Proposta (aguarda aceite do Tide) |
| Resposta tardia do SPI diferente da conciliação manual                                              | log técnico `erro`                                                                 | retaguarda (sem papel definido)                                | aplicar a resposta tardia por cima da conciliação          | proposta Pix estado incerto §5.4, item 3              | Proposta                          |
| Cobrança: pago em duplicidade, após baixa, valor diferente, baixa sem boleto, registro sem resposta | tarefa diária da cobrança e liquidação                                             | papel "operação financeira" (SDD-07, tabela de quem faz o quê) | descartar o dinheiro recebido                              | SDD-07 CB-49, RC-35, `cobranca_pendencia`             | Proposta                          |
| Pix recebido para cobrança já concluída, expirada ou removida                                       | recebimento                                                                        | Core credita sem vínculo e grava aviso                         | recusar o crédito (o dinheiro é do cliente)                | SDD-05 R5-48                                          | Proposta                          |
| Conta sem pedido de abertura, ou pedido concluído sem conta                                         | conferência Cadastro × Core (AO-18)                                                | Sinergia                                                       | correção automática; convite ou movimento antes da análise | decisão dos dois serviços §6.3                        | Proposta                          |
| Conta de trânsito × documento externo                                                               | conferência diária (AO-15)                                                         | **a definir (Q-02)**                                           | —                                                          | este anexo; SDDs de integração (A8)                   | Proposta                          |

---

## 4. Duplicidade

O Core trata duplicidade em camadas. As primeiras quatro já têm teste.

| Id    | Camada                                                                                                                                                                | Responsável                 | Situação       | Fonte e teste                                                                                       |
| ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- | -------------- | --------------------------------------------------------------------------------------------------- |
| AO-23 | Toda escrita exige `Idempotency-Key`. Mesma chave e mesmo pedido: mesma resposta, sem gravar de novo. Mesma chave com outro pedido ou outro ator: `409 chave_em_uso`. | Core                        | **Verificado** | SDD-00 §6.2; `fundacao.test.ts` (T-19 a T-22, T-26, T-27); `jornada-transferencia.ts` (J-08)        |
| AO-24 | Erro de negócio fica guardado com a chave; `503` não fica, e a repetição com a mesma chave executa.                                                                   | Core                        | **Verificado** | `fundacao.test.ts` (T-24, T-25); `repositorio-suite.ts`                                             |
| AO-25 | Pedidos ao mesmo tempo não gastam o mesmo saldo duas vezes (trava da conta).                                                                                          | Core                        | **Verificado** | SDD-00 §6.1; `repositorio-suite.ts` (T-29); `servidor.test.ts` ("serializa débitos concorrentes")   |
| AO-26 | Chave e resultado continuam valendo depois de reiniciar o Core.                                                                                                       | Core                        | **Verificado** | `jornada-transferencia.ts` (J-11); `repositorio.test.ts` (J-11 em Postgres); `jornada-conta.ts` (c) |
| AO-27 | Uma conta por pedido de abertura (AO-17) e uma empresa por cadastro, mesmo com chaves diferentes.                                                                     | Core                        | **Verificado** | `jornada-conta.ts` (c); `jornada-empresa.ts` (d)                                                    |
| AO-28 | Pix: chave gravada na transação do débito; repetição devolve o estado atual; reenvio ao SPI com o mesmo EndToEndId.                                                   | Core                        | Proposta       | proposta Pix estado incerto, G-01 e G-05 (aguarda aceite)                                           |
| AO-29 | A tela não oferece "tentar de novo" com chave nova em estado incerto.                                                                                                 | BFF e tela (fora do escopo) | Proposta       | proposta Pix estado incerto, G-07; citado só porque a garantia do Core depende disso                |
| AO-30 | Cobrança: nosso número nunca se repete; pagamento em duplicidade vira pendência, nunca é descartado.                                                                  | Core                        | Proposta       | SDD-07 CB-02, CB-49                                                                                 |
| AO-31 | Duplicidade que passar por todas as camadas (por exemplo, dois pedidos legítimos e iguais de pessoas diferentes) se corrige só por estorno com motivo (AO-20, AO-21). | Sinergia                    | Proposta       | SDD-00 R-10; papel em aberto (A7)                                                                   |

---

## 5. Incidentes

Nenhum documento define severidade, plantão, canal de aviso ao parceiro nem prazo de resposta. Esta seção lista **o comportamento do Core** em cada tipo de falha (com fonte) e deixa a parte humana como proposta (**Q-05**).

| Falha                                                      | O que o Core faz                                                                      | Situação                 | Fonte e teste                                                                 |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------- | ------------------------ | ----------------------------------------------------------------------------- |
| Trava da conta não sai a tempo, ou impasse                 | `503 tente_novamente`; repete a transação em caso de impasse; nada parcial            | Verificado (sem parcial) | SDD-00 §6.1 (2 s de espera e 3 repetições são regra de software); T-29        |
| Falha ao gravar a trilha                                   | desfaz a operação inteira                                                             | **Verificado**           | `fundacao.test.ts` (T-41)                                                     |
| Chamada sem token ou com token de outro chamador           | `401`, com `seguranca.recusa` na trilha                                               | **Verificado**           | `fundacao.test.ts` (T-36)                                                     |
| Retaguarda lê dado de cliente sem motivo                   | recusa; com motivo, o acesso vai para a trilha                                        | **Verificado**           | `fundacao.test.ts` (T-37)                                                     |
| Dado sensível em log                                       | trilha, pedido e log técnico não guardam token, corpo nem motivo                      | **Verificado**           | `fundacao.test.ts` (T-43, T-44); SDD-00 §9.4                                  |
| Porta externa sem resposta (SPI, registradora, liquidante) | Pix: `processando` e depois `em_verificacao`, sem estorno; registradora: aviso no log | Proposta                 | SDD-05 D5-03; proposta Pix estado incerto G-02 a G-04; SDD-07 (níveis de log) |
| Core cai entre o débito e o envio ao SPI                   | a tarefa de pendências reenvia com o mesmo EndToEndId                                 | Proposta                 | proposta Pix estado incerto G-05                                              |
| Divergência detectada pelas conferências diárias           | log `erro`; ninguém corrige automaticamente                                           | Proposta                 | SDD-00 §9.3; SDD-10 R-20                                                      |

- **AO-32 (Proposta).** Todo `5xx` e toda falha de conferência sai no log técnico com nível `erro`; `503 tente_novamente` sai como `aviso` (SDD-00 §9.4). Falta quem recebe o alerta e como (Q-03, Q-05).
- **AO-33 (Proposta).** Em incidente com dinheiro, a ordem é: (1) não corrigir nada à mão; (2) congelar a evidência (seção 7); (3) conferir R-07 e R-08 das contas afetadas; (4) só então corrigir por operação nova com motivo. Origem: este anexo, a partir de AO-03 e AO-20.
- **AO-34 (Proposta).** Rotas de simulação (compensar boleto, executar agendados, Pix recebido de outro banco, restaurar semente) não existem fora de `CORE_AMBIENTE=demo` e não são ferramenta de incidente (SDD-00 R-23). A restauração de massa só aceita o projeto de homologação, com confirmação (`apps/core/src/homologacao.test.ts`).

---

## 6. Recuperação

| Id    | Requisito                                                                                                                                                                                                                                                                        | Responsável          | Situação                                        | Fonte e teste                                                                                                         |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------- | ----------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| AO-35 | Reiniciar o Core no mesmo armazenamento mantém saldo, extrato, razão, chaves, conta, Master e liberação.                                                                                                                                                                         | Core                 | **Verificado**                                  | `jornada-transferencia.ts` (J-11); `repositorio.test.ts` (J-11 em Postgres); `jornada-conta.ts`, `jornada-empresa.ts` |
| AO-36 | Escolha do armazenamento por variável (`CORE_ARMAZENAMENTO`); sem ela, arquivo; valor inválido é recusado.                                                                                                                                                                       | Core                 | **Verificado**                                  | SDD-00 F5; `apps/core/src/repositorio-ambiente.test.ts`                                                               |
| AO-37 | Voltar de `postgres` para `arquivo` (F5) é a volta prevista. **Atenção:** o que foi escrito no Postgres depois da troca não está no arquivo; a volta serve à demonstração, não a dinheiro real.                                                                                  | Tide (ambiente)      | Proposta                                        | SDD-00 §10.2; a ressalva é deste anexo (Q-06)                                                                         |
| AO-38 | Cópia de segurança e restauração do banco do Core (Supabase): frequência, retenção, teste de restauração e quem executa.                                                                                                                                                         | **a definir (Q-06)** | Proposta                                        | **sem fonte** no repositório. Sem número aqui                                                                         |
| AO-39 | Depois de restaurar uma cópia, antes de reabrir: rodar a conferência R-07/R-08 (AO-12), conferir os selos da trilha e comparar as contas de trânsito com o documento externo (AO-15). O que entrou depois da cópia e não está nela vira divergência, nunca recriação silenciosa. | Sinergia             | Proposta                                        | este anexo, a partir de SDD-00 §9.3                                                                                   |
| AO-40 | Abertura de conta interrompida se recupera repetindo o mesmo pedido, pela tarefa do Cadastro e pela conferência diária.                                                                                                                                                          | Cadastro             | Proposta (repetição: verificada no Core, AO-17) | decisão dos dois serviços §6.3                                                                                        |
| AO-41 | Pix interrompido se recupera pela retomada (G-05) e, no limite, pela conciliação manual com referência do SPI.                                                                                                                                                                   | Core; retaguarda     | Proposta                                        | proposta Pix estado incerto G-05, §5.4                                                                                |

---

## 7. Evidência operacional

O que a Sinergia e o parceiro conseguem mostrar, depois, sobre o que aconteceu.

| Id    | Evidência                                                                                                                                                                                        | Guarda                                                           | Situação                                | Fonte e teste                                                                      |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------- | --------------------------------------- | ---------------------------------------------------------------------------------- |
| AO-42 | Trilha (`core.trilha`): quem, o quê, quando, de onde e por quê, na mesma transação da mudança; só inclusão.                                                                                      | prazo em aberto (V-8); recomendação: não apagar nada na v1       | **Verificado** (gravação e atomicidade) | SDD-00 §9; `fundacao.test.ts` (T-37, T-41); `repositorio-suite.ts` ("trilha: ...") |
| AO-43 | Selagem da trilha em lote (SHA-256), conferência diária e âncora no log técnico.                                                                                                                 | âncora pelo prazo da trilha                                      | Proposta (sem código)                   | SDD-00 §9.3; SDD-10 R-18 a R-20                                                    |
| AO-44 | Âncora guardada fora do alcance de quem administra o banco (armazenamento com bloqueio de escrita).                                                                                              | —                                                                | Proposta                                | SDD-10 D-09 (aberto; depende da hospedagem, A6)                                    |
| AO-45 | Log técnico: uma linha por pedido, sem corpo, token, CPF, nome de titular nem motivo.                                                                                                            | 30 dias para o log comum (SDD-00 §9.2; SDD-10, tabela de guarda) | Verificado (conteúdo); guarda: Proposta | `fundacao.test.ts` (T-43, T-44)                                                    |
| AO-46 | Comprovante liga cada operação às suas partidas.                                                                                                                                                 | como o razão                                                     | **Verificado**                          | `servidor.test.ts` ("vincula as duas partidas ao comprovante")                     |
| AO-47 | Pacote de evidência por incidente ou divergência: ids das operações, trecho da trilha com o selo que o cobre, linhas do log técnico, resultado das conferências do dia e a operação de correção. | prazo da trilha                                                  | Proposta                                | este anexo                                                                         |
| AO-48 | Massa de teste identificada pela versão gravada na trilha (`semente.restaurar`), para que evidência de QA não se confunda com dado real.                                                         | —                                                                | Proposta                                | `core-massa-de-teste.md` (versão da massa)                                         |

**Norma citada.** O prazo de guarda tem norma em discussão: a Circular BCB 3.978/2020, art. 67, citada no UC-01 (N-2), com fonte oficial `normativos.bcb.gov.br` e "versão vigente: **verificar**". Não foi reconsultada neste cartão (22/12/2026): **verificar** antes de virar regra. O prazo segue com o Tide e o jurídico (V-8).

---

## 8. O que o anexo respeita das decisões vigentes

- Só o **Master** agora; permissões detalhadas depois (decisões de 22/12, item 3). Nenhum requisito deste anexo cria papel de cliente.
- **Sem rascunho incompleto** de abertura e **sem cadastro de empresa incompleto**: só entra o pedido completo (item 2). A conferência da seção 2.3 lida só com pedidos completos.
- **Conta em abertura não recebe crédito** (item 4; AO-07).
- A segunda aprovação na liberação de conta precisa entrar **antes de qualquer uso real** (ressalva do coordenador, cartão P189). Este anexo não vale para operação real antes disso.
- **Main só com ok escrito do Tide** (item 9). Este anexo não libera nada para a fila nem para a main.

---

## 9. Resumo do que está verificado e do que é proposta

| Tópico do DOC-05         | Verificado                                                           | Proposta (principal)                                                                   |
| ------------------------ | -------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Fonte de saldo e extrato | R-07, R-08, imutabilidade, atomicidade, rotas atuais (AO-01 a AO-05) | quem é o razão oficial (Q-01); rotas novas, conta em abertura, período (AO-06 a AO-09) |
| Conciliação              | acerto na importação (AO-14); uma conta por pedido (AO-17)           | tarefa diária (AO-12); trânsito × externo (AO-15); Cadastro × Core (AO-18)             |
| Divergência              | correção só por operação nova com motivo (AO-20, parte técnica)      | papel e fila únicos (AO-21, AO-22); catálogo da 3.2                                    |
| Duplicidade              | idempotência, concorrência, reinício (AO-23 a AO-27)                 | Pix (AO-28, AO-29); cobrança (AO-30)                                                   |
| Incidente                | comportamento do Core em trava, trilha, token, motivo e log          | severidade, plantão, aviso ao parceiro (Q-05)                                          |
| Recuperação              | reinício e escolha do armazenamento (AO-35, AO-36)                   | cópia de segurança e restauração (AO-38, Q-06); roteiro pós-restauração (AO-39)        |
| Evidência operacional    | trilha, log sem dado sensível, comprovante (AO-42, AO-45, AO-46)     | selagem, âncora externa, pacote de evidência (AO-43, AO-44, AO-47)                     |

---

## 10. Perguntas ao Tide

| #    | Pergunta                                                                                                                                                             | Recomendação do arquiteto                                                                                                                                                                                                                           | Trava o quê                              |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| Q-01 | O razão do Core é o razão **oficial** do cliente ou o espelho do razão de uma instituição regulada (o parceiro ou um provedor)?                                      | Tratar o Core como razão de referência da plataforma e a conta de liquidação do parceiro como a fonte do dinheiro real, até haver contrato com a instituição. Não usar "razão oficial" em material comercial antes disso. Confirmar com o jurídico. | AO-10, AO-11; o texto comercial (DOC-04) |
| Q-02 | Quem faz a conciliação diária das contas de trânsito com o documento externo (Sinergia, parceiro ou os dois), e em que horário?                                      | Sinergia executa e o parceiro recebe o resultado diário. Desenhar cada conciliação no SDD de integração do sistema externo, quando o provedor for escolhido (A8), e não antes.                                                                      | AO-15                                    |
| Q-03 | Quem recebe os alertas de nível `erro` das conferências diárias (saldo, soma, selos) e qual a primeira ação?                                                         | Papel "operação financeira" da Sinergia (decidir junto com a A7), com a ordem da AO-33. Sem correção automática.                                                                                                                                    | AO-12, AO-43, seção 3.2                  |
| Q-04 | Uma fila única de divergências do Core ou uma fila por módulo (Pix, cobrança, abertura)?                                                                             | Manter as filas por módulo, como os SDDs já desenham, e uma consulta única só de leitura na retaguarda depois. Evita mudar três SDDs agora.                                                                                                         | AO-22                                    |
| Q-05 | Severidade de incidente, plantão, canal de aviso ao parceiro e prazo de resposta: quem define e quando?                                                              | Definir junto com a hospedagem de produção (A6), num documento de operação acordado com cada parceiro. Até lá, nenhum prazo é prometido, e este anexo não traz número.                                                                              | seção 5                                  |
| Q-06 | Cópia de segurança do banco do Core: frequência, retenção, teste de restauração e responsável. E a volta da F5 (`postgres` → `arquivo`) vale só para a demonstração? | Usar o recurso de cópia do provedor do banco escolhido para produção, com um teste de restauração antes de dinheiro real, seguido do roteiro da AO-39. Restringir a volta da F5 à demonstração e à homologação.                                     | AO-37, AO-38                             |
| Q-07 | Meta de disponibilidade do Core: existe, e quem a define?                                                                                                            | Não publicar meta antes de haver hospedagem de produção e medição. Quando houver, a meta entra com a fonte da medição. Hoje nenhum documento traz número (UC-01 §4.2).                                                                              | material ao parceiro                     |

Perguntas que já estão abertas em outros documentos e que este anexo **só cita**, sem duplicar: A7 e V-5 (papel de ajuste e estorno), V-8 (prazo de guarda), A6 (hospedagem), A8 (integrações reais), D4-01, D5-01, D5-03, D5-11, D6-01, DS-09 (prazo da abertura parada), SDD-10 D-09 (guarda externa da âncora) e a aceitação da proposta do Pix em estado incerto.

---

## 11. Fontes

- `gestao-projeto/arquitetura/especificacao-core.md` (§1, §3, §5, §6)
- `gestao-projeto/arquitetura/sdd/SDD-00-fundacao.md` (R-05 a R-10, R-16, R-23, §6.1, §6.2, §9.3, §9.4, §10.2, D-04, D-09)
- `gestao-projeto/arquitetura/sdd/SDD-03-contas-extrato.md` (§3.1, C-06, C-29)
- `gestao-projeto/arquitetura/sdd/SDD-04-transferencias-aprovacoes.md` (§5.1, D4-01)
- `gestao-projeto/arquitetura/sdd/SDD-05-pix.md` (R5-24, R5-48, D5-01, D5-03, D5-11)
- `gestao-projeto/arquitetura/sdd/SDD-06-boleto-dda.md` (I6-02)
- `gestao-projeto/arquitetura/sdd/SDD-07-cobranca.md` (CB-02, CB-49, `cobranca_pendencia`)
- `gestao-projeto/arquitetura/sdd/SDD-10-logs-compliance.md` (R-18 a R-20, D-09)
- `gestao-projeto/arquitetura/decisoes/pix-timeout-estado-incerto.md` (proposta, aguarda o Tide)
- `gestao-projeto/arquitetura/decisoes/core-dois-servicos-de-para.md` (decisão do Tide de 19/12; §6, §7.1)
- `gestao-projeto/arquitetura/core-mapa-aderencia-contas.md` (P-14) e `core-massa-de-teste.md`
- `gestao-projeto/produto/matriz-disponibilidade.md` e `gestao-projeto/produto/casos-de-uso/uc-01-saldo-extrato.md` (§4.1 N-2, §4.2)
- Testes: `apps/core/src/fundacao.test.ts`, `repositorio.test.ts`, `repositorio-suite.ts`, `servidor.test.ts`, `importador.test.ts`, `repositorio-ambiente.test.ts`, `homologacao.test.ts`, `jornada-conta.ts`, `jornada-empresa.ts`, `jornada-transferencia.ts`, `apps/core/test/semente-leitura.test.ts` (conferidos em 22/12/2026 na branch desta entrega)
- Decisões do Tide de 22/12 (`comunicacao/26-decisoes-tide-sprint1-core-22-12.md`) e parecer de 19/12, DOC-05 (`comunicacao/05-parecer-documentacao-portal.md`)
