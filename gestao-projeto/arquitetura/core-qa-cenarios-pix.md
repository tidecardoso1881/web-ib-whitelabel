# Core · Cenários de QA do Pix com adaptador fictício

> **PLANEJADO, NÃO LIBERADO PARA IMPLEMENTAÇÃO.** Proposta do arquiteto, escrita **antes do código**. Não abre sprint, não cria cartão, não entra no Program Board e não libera nada para a fila nem para a `main`. **DICT e SPI são adaptadores fictícios**: nenhum cenário prova, e nenhuma resposta pode dizer, que houve operação real com o Banco Central.

**Cartão:** P171-ARQ-QA-CENARIOS-PIX-CORE · **Épico:** CORE-F · **Escrito em:** 22/12/2026 · **Origem:** decisões 5 e 8 do Tide de 22/12 (comunicacao/26: "entrega de código só depois dos cenários de QA da própria entrega"; "Pix começa por texto e cenários de QA") e PI Planning (comunicacao/24, linha "Pix/pagamentos": "adaptadores fictícios, retorno incerto e conciliação, dependência de limites e ledger").

**Ajuste de 23/12/2026** (cartão P212, item PX-T2 do [mapa de aderência do Pix](core-mapa-aderencia-pix.md), P197): massa sobre as contas com Master, rotas de escrita só `POST`, situação de cada Q-QA conforme o mapa, noturno da massa em 20h e 22h (aviso A-3), e o que fica fora desta fase. Fontes: decisões do Tide de 23/12 (`comunicacao/26`, seção 12), decisões técnicas do orquestrador de 23/12 (reversíveis) e o registro de migrações (`comunicacao/28`). Continua **planejado, não liberado**. Onde o texto abaixo diverge da seção A, vale a seção A.

## A. O que mudou em 23/12 (PX-T2)

**a. Massa sobre contas com Master (decisão P-13; mapa PX-M).** As contas `atlas`, `nova-rota` e `atelie-verde` da semente `demo` **não** têm Master e não passam nas rotas Pix. Os nomes continuam nos cenários como **apelidos**, e cada apelido aponta para uma conta da massa da T-M (P195; nomes do [P171 de Transferências](core-qa-cenarios-transferencias.md), seção 1) ou da B-5 (`CONTAS_MASSA_LEITURA`, já na `develop`), nos parceiros de teste `aurora-teste` e `cometa-teste` (decisão técnica do orquestrador, 23/12):

| Apelido no cenário                   | Conta da massa                                                   | Parceiro       | Observação                                                               |
| ------------------------------------ | ---------------------------------------------------------------- | -------------- | ------------------------------------------------------------------------ |
| parceiro `demo`                      | —                                                                | `aurora-teste` | bloco `pix` na configuração (PX-M fase 1); ISPB fictício: pergunta Pix 7 |
| parceiro `outro`                     | —                                                                | `cometa-teste` | outro ISPB fictício                                                      |
| `atlas`                              | Conta A (M-A da T-M), Master M-M1                                | `aurora-teste` | pagadora; saldo por ajuste da retaguarda antes do cenário                |
| `nova-rota`                          | Conta B (M-B da T-M), Master M-MB                                | `aurora-teste` | destino interno                                                          |
| `atelie-verde`                       | `aurora-leitura-1` (B-5), Master `vinculo:massa-master-aurora-1` | `aurora-teste` | recebedora (M7)                                                          |
| conta **C**                          | Conta C (M-C da T-M)                                             | `cometa-teste` | destino em outro parceiro (QP-06.k, QP-07.c)                             |
| `atlas-abertura`                     | Conta D (M-D da T-M), Master M-MD                                | `aurora-teste` | `em_abertura`                                                            |
| `atlas-bloqueada`, `atlas-encerrada` | M-BL e Conta E (M-E da T-M)                                      | `aurora-teste` | situações da onda 2: ver item e                                          |
| `interna:demo:pix`                   | `interna:aurora-teste:pix` (e `interna:cometa-teste:pix`)        | —              | criada pela `0016_pix_envios` (PX-B1)                                    |

Quem grava a massa é o cartão PX-M proposto pelo mapa (fase 1 para chaves e consulta, fase 2 para envio), escrevendo só em `semente.ts` e no teste dela, depois da T-M. O cartão não existe ainda; criar é do orquestrador.

**b. Ator e confirmação nesta fase (decisões técnicas do orquestrador, 23/12, reversíveis; D3; mapa PP-1 e PP-2).** O ator é o **Master vinculado à conta** (`X-Ator` do vínculo), como na TEF. Sem vínculo com a conta: `404 conta_inexistente`, sem ler o corpo. "O1 envia", "O1 cadastra" etc. passam a ser o Master da conta. As rotas novas **não** pedem `confirmacao` (senha e token) até a T-S1, e não vão ao BFF nem a uso real antes dela: "confirmação válida" nos cenários não se aplica nesta fase.

**c. Escrita só com `POST`** (`RotaCore.metodo` aceita só `GET` e `POST`; SDD-05, ajuste A2): `DELETE /chaves/{id}` → `POST /chaves/{id}/exclusao`; `PUT /agendamentos/{id}` → `POST /agendamentos/{id}/substituicao`; `PUT /core/v1/admin/sim/dict/chaves/{valor}` → `POST /core/v1/admin/sim/dict/chaves` (o `valor` no corpo; cria ou muda).

**d. Valores decididos pelo Tide em 23/12.** Agendado: até 365 dias, 3 tentativas às 6h, 12h e 16h, sem reservar saldo (decisão 12.4; P170 Q2). Noturno do Pix: 20h ou 22h, escolha do parceiro, sem padrão no código (decisão 12.5; P170 Q3). Retaguarda sem `X-Motivo`: `400 entrada_invalida` (P-12). Massa do noturno (aviso A-3): **20h** em `aurora-teste` e **22h** em `cometa-teste`; nunca 19h nem 21h.

**e. Fora desta fase (mapa 2.3; não contam como aprovados nem como reprovados).**

| O quê                        | Cenários                                                                                                       | Espera                                 |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| Operador (D3)                | QP-02.i, QP-03.f, QP-04.e, QP-05.g, QP-06.h, QP-07.f, QP-10.i, QP-11.j, QP-13.l                                | permissões detalhadas                  |
| Alçada e fila (PX-12)        | QP-12.a a QP-12.h, QP-13.m                                                                                     | permissões detalhadas e fila do SDD-04 |
| Confirmação                  | QP-06.i; a parte "outra confirmação" de QP-06.b                                                                | confirmação no Core (T-0c, T-S1)       |
| `bloqueada` e `encerrada`    | QP-02.j (bloqueada), QP-06.d (bloqueada, encerrada), QP-09.c (bloqueada, encerrada), QP-10.g, QP-10.h, QP-03.d | onda 2 (P189, CC-H05); pergunta Pix 1  |
| Portabilidade completa       | QP-04.c, QP-04.d                                                                                               | pergunta Pix 9                         |
| `txid` de cobrança conhecida | QP-09.e (primeira metade)                                                                                      | QR de cobrança (pergunta Pix 10); PP-5 |

QP-05.h (aceite de PX-B1) usa os Masters de duas contas do mesmo parceiro: consulta feita por M-MB (Conta B) e usada num envio de M-M1 (Conta A). QP-11.f (aceite de PX-C1) segue valendo: acima do limite é recusado por limite, antes de qualquer alçada. QP-03.d também espera a pergunta Q-E5 do mapa de encerramento. O que sobra de cada cenário dividido (`em_abertura` em QP-02.j e QP-06.d; conta inexistente em QP-09.c; "recebimento sem identificação" em QP-09.e) **conta**.

**f. Situação das perguntas Q-QA (seção 8), conforme o mapa.** Nenhuma foi respondida pelo Tide. O mapa diz em que item cada uma pesa:

| Pergunta | Situação em 23/12                                                                                                                                                                                                                                         |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Q-QA-1   | **aberta**; trava o PX-K0 (rota de disponibilidade do DICT simulado). QP-02.f, QP-03.d (falha) e QP-05.f seguem ⚠                                                                                                                                         |
| Q-QA-2   | **aberta**; trava o PX-K1. Até lá, QP-08.b, QP-08.c e QP-07.e com dublê da porta `Spi` (aceite de PX-B2 e PX-B1)                                                                                                                                          |
| Q-QA-3   | **aberta**; QP-08.h com dublê no nível PG (aceite de PX-B2)                                                                                                                                                                                               |
| Q-QA-4   | **aberta**; QP-01.f, QP-09.f e QP-T.4 só com dublê em processo (aceite de PX-BASE e PX-B1), seguem ⚠                                                                                                                                                      |
| Q-QA-5   | **aberta**; trava o PX-K0 (nomes das tarefas)                                                                                                                                                                                                             |
| Q-QA-6   | decisão técnica do **orquestrador** (23/12, reversível): relógio de teste só em `demo`, um mecanismo só para TEF e Pix (TP-4 do P195; PP-6 do mapa). Quando existir, os cenários de horário também rodam no nível H; até lá, só A e PG. O Tide pode mudar |
| Q-QA-7   | **aberta**; trava o PX-K1. QP-08.i segue ⚠                                                                                                                                                                                                                |
| Q-QA-8   | **aberta**; trava o PX-K1. QP-08.j segue ⚠                                                                                                                                                                                                                |
| Q-QA-9   | **aberta**; o mapa não trata                                                                                                                                                                                                                              |
| Q-QA-10  | **aberta**; o mapa põe `spi.esperaRespostaMs` no bloco `pix` da configuração (PX-K1), o que permite o valor menor da recomendação se o Tide aceitar                                                                                                       |
| Q-QA-11  | encaminhada pelo mapa: cartão PX-M (seção 4 do mapa), sobre as contas da T-M e da B-5 (item a). Criar o cartão é do orquestrador                                                                                                                          |
| Q-QA-12  | **aberta**                                                                                                                                                                                                                                                |

**g. Aviso A-2 do mapa.** O nível H supõe `CORE_AMBIENTE=demo` em `homologacao-qa`; **verificar** antes de PX-BASE. Se não for `demo`, os cenários com rotas de simulação não rodam lá. Testes [PG] só com `CORE_TESTE_DATABASE_URL`, nunca com `CORE_DATABASE_URL`.

## 0. Regras do jogo

1. **Escopo.** Só o Core (`/core/v1`): regras, APIs e dados. Sem tela, BFF, web, mobile, crédito nem cartões. Só dados fictícios.
2. **Base.** Cada cenário vem de um critério de aceite das histórias do P170 ([historias-pix-core.md](../produto/rascunhos-core/historias-pix-core.md), PX-01 a PX-13) e aponta o caso de teste do [SDD-05](sdd/SDD-05-pix.md) seção 9 (TP-xx) que já o cobre. **Nada aqui substitui o TP**: o cenário diz o que o QA chama, o que espera e o que guarda como prova. Onde o TP já diz tudo, o cenário só o cita.
3. **Formato e regras herdadas da matriz da jornada PJ** ([qa-jornada-pj-core.md](qa-jornada-pj-core.md), P131): teste pulado não aprova; **[PG]** só com `CORE_TESTE_DATABASE_URL`; no CI, [PG] sem banco **falha**; cenário **CRÍTICO** reprova a entrega se falhar, se for pulado ou se não rodar no CI do SHA entregue.
4. **Nunca afirma operação real.** Todo cenário tem a evidência **EV-FIC** (seção 3). Ela reprova se a resposta, o comprovante, a mensagem ao cliente ou o aviso disserem que o Pix passou pelo "Banco Central", pelo "SPI" ou pelo "DICT" como se fossem reais (RN-PX-01.6). O log técnico **deve** identificar o ambiente fictício.
5. **O que não está escrito vira pergunta.** Onde o SDD-05 ou o P170 não dizem como o fictício provoca um comportamento, o cenário fica marcado **⚠ Qn** e a pergunta está na seção 8, com recomendação. Nenhuma rota, campo, código de erro ou tabela foi criado aqui.
6. **Decisões pendentes do P170.** Os resultados esperados seguem a **recomendação** das perguntas do P170 (Q1, Q2, Q3, Q8, Q9, Q11, Q12). A seção 7 lista o que muda em cada cenário se o Tide decidir diferente.

### Níveis

| Nível  | O que é                                                                                                                                                                                                                  |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **A**  | Core em processo, repositório em arquivo, **relógio fixado** pelo teste (como em `apps/core/src/repositorio-suite.ts`) e portas simuladas.                                                                               |
| **PG** | Core em processo, HTTP de verdade, Postgres de `CORE_TESTE_DATABASE_URL`. Obrigatório para saldo, estorno, concorrência e idempotência de crédito.                                                                       |
| **H**  | Pela API no ambiente `homologacao-qa` com `CORE_AMBIENTE=demo` (verificar, aviso A-2). Só cenários que **não** dependem de falha injetada; hora fixa só quando o relógio de teste em `demo` existir (Q-QA-6, seção A f). |

## 1. Fontes

| Fonte                                                                              | Uso                                                                                                           |
| ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| [Histórias do Pix no Core](../produto/rascunhos-core/historias-pix-core.md) (P170) | critérios de aceite (PX-xx a, b, c...), regras RN-PX, perguntas Q1 a Q13                                      |
| [SDD-05 · Pix](sdd/SDD-05-pix.md)                                                  | tabelas 3.6 a 3.16, rotas 4.2 a 4.4, portas 5.9, travas e idempotência 6, casos TP-01 a TP-89, etapas X0 a X3 |
| [SDD-04](sdd/SDD-04-transferencias-aprovacoes.md)                                  | limites (3.4 a 3.6, 3.10, 3.13), fila (3.9), tarefa de agendados                                              |
| [SDD-00](sdd/SDD-00-fundacao.md)                                                   | razão, estorno (R-05), idempotência (6.2), trava (6.1), `R-23` (rotas de simulação)                           |
| [Matriz de QA da jornada PJ](qa-jornada-pj-core.md) (P131)                         | formato, níveis, regra de CRÍTICO, cabeçalhos                                                                 |
| Código na `develop` em 22/12/2026                                                  | o que já existe para a dependência (seção 4)                                                                  |

**Normas.** Este documento não cita norma nova. Prazos e valores regulatórios (90 dias da devolução, 20 chaves, 24 h de espera do aumento, noturno 20h ou 22h, cancelamento até 23h59) vêm da seção 5 do P170 (consulta de 22/12/2026 em bcb.gov.br, artigo **verificar** em todos). O cenário usa o número da **configuração** do parceiro (SDD-05 3.16), nunca um número fixo: se a norma mudar, muda a massa, não o cenário.

## 2. Como o adaptador fictício é provocado

As portas são `Dict`, `Spi`, `CobrancaRemota` e `Notificador` (SDD-05 5.9). Só existe a implementação simulada (RN-PX-01.1); as rotas de simulação só respondem com `CORE_AMBIENTE=demo` (SDD-05 4.4).

| Comportamento pedido                      | Como o QA provoca                                                                                                          | O que está escrito                                     | Lacuna                                     |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ | ------------------------------------------ |
| Envio **aceito** pelo SPI fictício        | chave do banco fictício X com `comportamento = 'aceita'` (`POST /core/v1/admin/sim/dict/chaves`, `valor` no corpo)         | SDD-05 3.12, 4.4; RN-PX-01.2                           | —                                          |
| Envio **recusado**                        | mesma rota com `comportamento = 'rejeita'` e `motivo_rejeicao` (ex.: `AC03`, a conferir na norma, N15)                     | SDD-05 3.12; TP-26                                     | —                                          |
| Envio **sem resposta** (timeout)          | `comportamento = 'sem_resposta'`: `Spi.enviar` devolve `'sem_resposta'` depois de `pix.spi.esperaRespostaMs` (padrão 8000) | SDD-05 5.9, 3.16, R5-23                                | duração no teste: Q-QA-10                  |
| Resposta **tardia** (corrida)             | `comportamento = 'lenta'`                                                                                                  | SDD-05 3.12; TP-29                                     | quanto demora e por onde chega: **Q-QA-3** |
| Resultado **conhecido depois** do timeout | mudar o `comportamento` da chave e rodar a tarefa de pendências                                                            | **não escrito** como `Spi.consultar` simulado decide   | **Q-QA-2**                                 |
| **DICT indisponível**                     | —                                                                                                                          | TP-08 e PX-05 f supõem; nenhuma rota de 4.4 o liga     | **Q-QA-1**                                 |
| Falha de rede no envio, falha de gravação | —                                                                                                                          | PX-01 f, PX-09 f, TP-86 supõem; nenhuma rota o provoca | **Q-QA-4**                                 |
| Pix **chegando** de outro banco           | `POST /core/v1/admin/sim/pix/recebimentos` (`chave` ou `conta`, `valorCentavos`, `pagador`, `txid?`, `endToEndId?`)        | SDD-05 4.4; R5-45                                      | corpo da resposta: **Q-QA-9**              |
| **Devolução** chegando de outro banco     | `POST /core/v1/admin/sim/pix/devolucoes` (`envioId`, `valorCentavos`, `motivo`)                                            | SDD-05 4.4; R5-85                                      | —                                          |
| Pedido de chave de PSP externo            | `POST /core/v1/admin/sim/pix/reivindicacoes` e `.../{id}/resposta`                                                         | SDD-05 4.4                                             | —                                          |
| Tarefas (pendências, agendados, prazos)   | `POST /core/v1/admin/sim/pix/tarefas/{nome}` com `{ agora }`                                                               | SDD-05 4.4                                             | nomes: **Q-QA-5**                          |
| Hora do pedido (noturno, janela de chave) | relógio fixado no teste (nível A ou PG)                                                                                    | `repositorio-suite.ts` fixa o instante                 | pela API (H): **Q-QA-6**                   |
| Código de posse                           | em `demo`, log técnico `info` com `codigo_posse_demo`                                                                      | SDD-05 5.9                                             | —                                          |

### 2.1 Resultado incerto, passo a passo (critério b do cartão)

Este é o roteiro do QA para PX-08 (cenários QP-08.a a QP-08.h) e para todo cenário marcado "resultado incerto".

1. **Massa.** Conta `atlas` com saldo conhecido (S0) e limite diurno com folga. Chave `incerto@bancox.test` do banco fictício X (ISPB `12345678`) gravada no DICT simulado com `comportamento = 'sem_resposta'`.
2. **Envio (instante T).** `POST /core/v1/contas/atlas/pix/consultas` pela chave; depois `POST .../envios` com a consulta, `valorCentavos: 80000`, `Idempotency-Key: qp-08-a`.
3. **Como o fictício simula o timeout.** A transação 1 grava o débito, o consumo de limite e o `pix_envio` em `processando`, e faz COMMIT. Só depois o Core chama `Spi.enviar` (RN-PX-01.5). O SPI simulado lê o `comportamento` da chave e devolve `'sem_resposta'` quando passa `pix.spi.esperaRespostaMs`. Nenhuma rede é chamada (RN-PX-01.2).
4. **Estado intermediário.** Resposta `202` com `situacao: 'processando'`. No banco: `pix_envio.situacao = 'processando'`, `operacao_id` preenchido, `rejeicao_operacao_id` nulo; **uma** operação `pix_envio` (atlas −80000, `interna:demo:pix` +80000); saldo S0 − 80000; consumo de limite +80000. O dinheiro **continua debitado** (RN-PX-08.1).
5. **Repetição do cliente.** O mesmo `POST` com `qp-08-a` devolve o **estado atual** e `Idempotent-Replayed: true`. Nenhum débito novo (RN-PX-T1; SDD-05 6.2).
6. **Pendências (T + 31 s).** `POST /core/v1/admin/sim/pix/tarefas/<pendências>` com `agora = T + 31 s` (nome: Q-QA-5). A tarefa chama `Spi.consultar(endToEndId)`. Três saídas:
   - o fictício diz `liquidado` → a transação 2 só muda a situação para `liquidado`; **nenhum lançamento novo**;
   - o fictício diz `rejeitado` → a transação 2 grava **um** estorno ligado ao débito (`estorno_de`), devolve o consumo de limite, isenta a tarifa e muda para `rejeitado`;
   - o fictício diz `desconhecido` → nada muda.
   - Como o QA faz o fictício "mudar de ideia": **Q-QA-2** (recomendação: mudar o `comportamento` da chave para `aceita` ou `rejeita`). Até a resposta, QP-08.b e QP-08.c rodam em processo (nível A e PG) com a porta `Spi` trocada no próprio teste por um dublê que devolve `liquidado` ou `rejeitado` na consulta; por isso continuam CRÍTICOS e não ficam bloqueados.
7. **Prazo vencido (T + 30 min + 1 s).** Ainda `desconhecido`: a tarefa muda para `em_verificacao`, grava aviso no log técnico e o envio aparece em `GET /core/v1/admin/pix/envios?situacao=em_verificacao`. **Sem estorno**: o saldo continua S0 − 80000 (RN-PX-08.3).
8. **Conciliação.** A retaguarda chama `POST /core/v1/admin/pix/envios/{id}/conciliacao` com `X-Motivo` e `{ resultado, motivo, referenciaSpi }`:
   - `liquidado` → só muda a situação; nenhum lançamento;
   - `rejeitado` → **um** estorno; saldo volta a S0; consumo devolvido;
   - segunda conciliação → `409 nao_conciliavel` (RN-PX-08.4).
9. **Prova de que não houve dupla movimentação** (EV-DUP, seção 3): para o EndToEndId, no fim existe exatamente **uma** operação `pix_envio` e **no máximo um** estorno; soma zero em cada operação; `saldo final = S0 − 80000` (liquidado) ou `S0` (rejeitado); a soma de `interna:demo:pix` com as contas de cliente não mudou (I5-01); o SPI simulado recebeu **um** EndToEndId, nunca dois.
10. **Pontos que o texto não fecha:** a tarefa continua consultando quem já está `em_verificacao`? (Q-QA-7). A retaguarda pode conciliar `rejeitado` quando o fictício diz `liquidado`? (Q-QA-8). Até a resposta, os cenários QP-08.i e QP-08.j ficam **⚠** e não aprovam nem reprovam a entrega.

## 3. Evidências

Cada cenário lista as evidências que o QA anexa ao relatório. **EV-FIC** vale para todos.

| Código     | O que o QA guarda                                                                                                                                         |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **EV-API** | status, corpo validado pelo schema proposto (SDD-05 4.5; `erroCoreSchema` no erro) e cabeçalhos relevantes (`Idempotent-Replayed`)                        |
| **EV-RAZ** | operações e lançamentos da conta e da `interna:{p}:pix` antes e depois; soma zero por operação; saldo antes e depois                                      |
| **EV-DUP** | contagem por EndToEndId: operações de débito, estornos, créditos; o número esperado (normalmente 1) e o encontrado                                        |
| **EV-LIM** | uso do limite (período, janela) antes e depois                                                                                                            |
| **EV-REG** | a linha de domínio e sua situação (`pix_envio`, `pix_recebimento`, `pix_chave`, `pix_consulta`, `pix_agendamento`, `aprovacao`) e os eventos              |
| **EV-TRI** | a ação na trilha (SDD-05 8.1) ou `seguranca.recusa`; nada de documento, chave de terceiro ou código aberto (TP-85)                                        |
| **EV-SIM** | o que o simulador recebeu (EndToEndId, chamadas a `Spi.enviar`, `Spi.consultar`, `Dict.*`, `Notificador`) e o log técnico com o ambiente fictício         |
| **EV-NAO** | "nada gravado": nenhuma linha nova em `operacao`, `pix_envio`, consumo de limite; saldo igual                                                             |
| **EV-FIC** | varredura do corpo da resposta, do comprovante, da mensagem e do aviso: sem "Banco Central", "SPI" ou "DICT" apresentados como operação real (RN-PX-01.6) |

## 4. Dependências e massa

### 4.1 Do razão (R), dos limites (L) e de outros módulos

Estado conferido no código da `develop` em 22/12/2026.

| Código | O que precisa                                                                                                              | Existe hoje?                                                                                                      | Quem entrega (SDD-05 10.3)  |
| ------ | -------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | --------------------------- |
| **R0** | nenhuma escrita no razão (consulta, chave, recusa antes do débito)                                                         | —                                                                                                                 | —                           |
| **R1** | operação de soma zero, estorno ligado (R-05) e idempotência (6.2)                                                          | **sim**: `apps/core/src/razao.ts` (estorno com `estornoDe`) e `idempotencia.ts`                                   | P68/P69, já na develop      |
| **R2** | conta interna `interna:{p}:pix` e os tipos de operação Pix (SDD-05 3.13, 3.14)                                             | **não**: as internas de hoje são `ajustes`, `cobranca`, `abertura` (`estado.ts`)                                  | X1 (arquivo), X3 (Postgres) |
| **R3** | trava das contas em ordem de id e unicidade no Postgres (concorrência, crédito único)                                      | parcial: Postgres existe (`repositorio-postgres.ts`); tabelas Pix não                                             | X3                          |
| **L0** | nenhum limite                                                                                                              | —                                                                                                                 | —                           |
| **L1** | limite Pix por operação e por período, `conferirLimite` e `consumirLimite` (SDD-04 3.4 a 3.6)                              | **não** existe no Core                                                                                            | SDD-04 T1, antes do X1      |
| **L2** | início do noturno do parceiro, só 20h ou 22h para o Pix (decisão 12.5; T-0b, T-B2, PX-C1) e janela do dia anterior (R4-40) | **não**                                                                                                           | SDD-04 T1                   |
| **L3** | espera do aumento (`vigente_desde`, SDD-04 3.13)                                                                           | **não**                                                                                                           | X2                          |
| **F1** | fila de aprovação e alçada (SDD-04 3.9; `podeAprovar()`)                                                                   | **não**                                                                                                           | SDD-04 T2, depois X2        |
| **A1** | tarefa de agendados (SDD-04)                                                                                               | **não**                                                                                                           | SDD-04 T2, depois X2        |
| **C1** | situação da conta (C-01), disponível (C-08), tarifa `pix-pj` (SDD-03)                                                      | situação e saldo existem na jornada (`jornada-conta.ts`); disponível com bloqueio e tarifa: conferir no SDD-03 E2 | SDD-03                      |

**Comum a todos os cenários com escrita:** confirmação (senha e token, SDD-01), `pode()` (SDD-02) e as portas simuladas (PX-01). Sem PX-01 nenhum cenário roda. **Nesta fase (seção A b):** no lugar de confirmação e `pode()`, o Master vinculado à conta; sem confirmação até a T-S1. Quem entrega cada dependência, pelo mapa (seção 2.2): R2 e R3 → PX-BASE e PX-B1 (`0016_pix_envios`); L1 → T-B1 e T-B2, ligados ao Pix pelo PX-C1; L2 → T-0b e T-B2; L3 → T-B1 (aviso A-4 do mapa); A1 → T-C1, ligado pelo PX-C2; F1 → fora desta fase.

### 4.2 Massa fictícia

**Ajuste de 23/12:** a massa é a da seção A a (contas com Master da T-M e da B-5, parceiros `aurora-teste` e `cometa-teste`); `atlas`, `nova-rota`, `atelie-verde`, `demo` e `outro` abaixo são apelidos. Texto original: reaproveita a semente `demo` (`apps/core/src/semente.ts`: contas `atlas`, `nova-rota`, `atelie-verde`) e a convenção do SDD-05 9. Os saldos da semente **não** são os do cenário: o QA fixa o saldo por ajuste da retaguarda antes do cenário, como na jornada PJ (P131).

| Código | Item                                                                                                                                                                                                                                                               | Existe?                                                     |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------- |
| **M1** | parceiro `aurora-teste` (apelido `demo`) com `pix.ispb` fictício (exemplo `99900001`; valor pela pergunta Pix 7) e produto `pix`; Contas A e B da T-M e `aurora-leitura-1` da B-5 `ativa`, cada uma com Master                                                     | contas da B-5 sim; T-M e configuração Pix não (PX-M fase 1) |
| **M2** | parceiro `cometa-teste` (apelido `outro`, outro ISPB fictício, exemplo `99900002`) com a Conta C da T-M e a chave `contato@c.test` (SDD-05 9, TP-30)                                                                                                               | **não** (PX-M fase 2)                                       |
| **M3** | banco fictício **X** (ISPB `12345678`) no DICT simulado com quatro chaves: `aceita@bancox.test`, `rejeita@bancox.test` (`AC03`), `incerto@bancox.test` (`sem_resposta`), `lenta@bancox.test` (`lenta`); chave celular de Marina Duarte `+5511987654321` (`aceita`) | **não**                                                     |
| **M4** | nesta fase só os Masters: M-M1 (Conta A), M-MB (Conta B), M-MD (Conta D) e o Master de `aurora-leitura-1`. Operadores O1, O2, O4 (`tr:V,I`, `tr:V,P`, só `tr:V`) e alçadas: fora desta fase (D3; seção A e)                                                        | Masters da B-5 sim; da T-M não                              |
| **M5** | limites Pix de `atlas`: diurno total `5000000`, por operação `2000000`; noturno total `100000`, por operação `100000`; início **20h** em `aurora-teste` (aviso A-3)                                                                                                | **não** (depende de L1)                                     |
| **M6** | contas em outras situações: `atlas-bloqueada` (`bloqueada`), `atlas-abertura` (`em_abertura`, Fluxo B), `atlas-encerrada` (`encerrada`)                                                                                                                            | conferir (situações do SDD-03 C-01)                         |
| **M7** | recebimentos prontos: R$ 300,00 creditados em `atelie-verde` há 1, 90 e 91 dias (para PX-10)                                                                                                                                                                       | **não** (entra pela rota de simulação com relógio fixado)   |
| **M8** | `cometa-teste` com início do noturno em **22h** (para PX-11 c), e `aurora-teste` em **20h** (M5). Nunca 19h nem 21h: a massa da T-B usa 19h e 21h e precisa mudar para o Pix (aviso A-3 do mapa; decisão 12.5)                                                     | **não**                                                     |
| **M9** | ambiente `CORE_AMBIENTE` ≠ `demo` (para as recusas das rotas de simulação)                                                                                                                                                                                         | sim (é o padrão fora de `demo`)                             |

CNPJ e documentos são de teste e inventados; conferir o dígito antes de usar. Nenhum dado real entra na massa (decisão 6 do Tide).

## 5. Cenários

**Legenda.** "Cen." = cenário (`QP-<história>.<critério>`). "Dep." = dependências da seção 4 (razão R, limites L, fila F, agendados A, contas C) e massa (M). **CRÍTICO** = reprova a entrega se falhar ou não rodar. Toda escrita leva `Idempotency-Key` própria do cenário e confirmação válida, salvo dito (nesta fase, sem confirmação e com o Master como ator: seção A b). Rotas sem prefixo começam em `/core/v1/contas/{conta}/pix`.

### 5.1 PX-01 · Adaptadores fictícios e a fronteira com o mundo real

| Cen.                | Entrada                                                                                                 | Resposta esperada                                                                                                   | Evidência              | Dep.                   | Nível | SDD        |
| ------------------- | ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | ---------------------- | ---------------------- | ----- | ---------- |
| QP-01.a             | O1 de `atlas` envia `10000` para `aceita@bancox.test` duas vezes, com chaves de idempotência diferentes | `201 liquidado` nas duas; o fictício responde igual para a mesma entrada                                            | EV-API, EV-SIM, EV-FIC | R1, R2, L1; M1, M3, M5 | A     | TP-25      |
| QP-01.b             | envio para `rejeita@bancox.test` (motivo "conta encerrada")                                             | `201 rejeitado` com o motivo traduzido; **não** é erro HTTP                                                         | EV-API, EV-RAZ, EV-FIC | R1, R2, L1; M3         | A     | TP-26      |
| QP-01.c             | envio para `incerto@bancox.test`                                                                        | `202 processando` depois de `esperaRespostaMs` (segue em 5.8)                                                       | EV-API, EV-SIM, EV-FIC | R1, R2, L1; M3         | A     | TP-27      |
| QP-01.d             | com M9, qualquer `POST` em `/core/v1/admin/sim/...`                                                     | `404 nao_encontrado`; a tabela `sim_dict_chave` não existe                                                          | EV-API, EV-FIC         | R0, L0; M9             | A, H  | TP-84      |
| QP-01.e             | token do BFF dos clientes numa rota de simulação e na conciliação da retaguarda                         | `401`; `seguranca.recusa` na trilha                                                                                 | EV-API, EV-TRI, EV-FIC | R0, L0; M1             | A, H  | TP-87      |
| QP-01.f ⚠           | falha de rede no primeiro `Spi.enviar` e reenvio com o mesmo EndToEndId                                 | **uma** liquidação no fictício e um débito                                                                          | EV-DUP, EV-SIM, EV-FIC | R1, R2; M3             | A     | — (Q-QA-4) |
| QP-01.g **CRÍTICO** | varredura dos corpos de resposta e comprovantes de QP-01.a a QP-01.c, QP-06.a e QP-09.a                 | nenhum texto apresenta "Banco Central", "SPI" ou "DICT" como operação real; o log técnico marca o ambiente fictício | EV-FIC, EV-SIM         | R0, L0; M1, M3         | A, H  | —          |

### 5.2 PX-02 · Cadastrar chave

| Cen.      | Entrada                                                                             | Resposta esperada                                                                                             | Evidência                              | Dep.           | Nível | SDD            |
| --------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | -------------------------------------- | -------------- | ----- | -------------- |
| QP-02.a   | O1 de `atlas` (3 chaves) cadastra o CNPJ da própria empresa às 10h (`POST /chaves`) | `201 ativa`; a chave está no DICT simulado com a conta `atlas`; trilha `pix.chave.registrar`                  | EV-API, EV-REG, EV-SIM, EV-TRI, EV-FIC | R0, L0; M1, M4 | A     | TP-01          |
| QP-02.b   | CNPJ de outra empresa                                                               | `422 documento_da_chave`; nada gravado                                                                        | EV-API, EV-NAO, EV-FIC                 | R0, L0; M1     | A, H  | TP-02          |
| QP-02.c   | 20 chaves vivas e a 21ª; depois uma das 20 `expirada`                               | `422 limite_de_chaves`; com uma expirada, `201`                                                               | EV-API, EV-REG, EV-FIC                 | R0, L0; M1     | A     | TP-06          |
| QP-02.d   | e-mail já ativo na mesma conta; celular ativo noutra conta do DICT simulado         | `409 chave_ja_na_conta`; `409 chave_em_outra_conta` com `problema` correto; nenhuma linha nova                | EV-API, EV-NAO, EV-FIC                 | R0, L0; M1, M3 | A, H  | TP-07          |
| QP-02.e   | celular novo; código certo em 10 min; depois outra chave com 3 erros                | `aguardando_posse` (código só em HMAC), `ativa`; terceiro erro `422 posse_bloqueada`                          | EV-API, EV-REG, EV-SIM, EV-TRI, EV-FIC | R0, L0; M1     | A     | TP-03, TP-04   |
| QP-02.f ⚠ | DICT simulado fora do ar, cadastro de aleatória; DICT volta; 24 h fora              | `201 registrando`; tarefa deixa `ativa`; após 24 h `recusada` com `dict_indisponivel` (**resultado incerto**) | EV-API, EV-REG, EV-SIM, EV-FIC         | R0, L0; M1     | A     | TP-08 (Q-QA-1) |
| QP-02.g   | o mesmo cadastro repetido com a mesma `Idempotency-Key`                             | mesma resposta; **uma** chave                                                                                 | EV-API, EV-DUP, EV-FIC                 | R1, L0; M1     | A, H  | TP-80          |
| QP-02.h   | cadastro às 21h (relógio fixado)                                                    | `422 fora_do_horario_chave`; confirmação continua válida                                                      | EV-API, EV-NAO, EV-FIC                 | R0, L0; M1     | A     | TP-09          |
| QP-02.i   | O4 cadastra com corpo inválido                                                      | `403 sem_permissao` (antes do schema); `seguranca.recusa`                                                     | EV-API, EV-TRI, EV-FIC                 | R0, L0; M4     | A, H  | TP-34          |
| QP-02.j   | `atlas-abertura` e `atlas-bloqueada` cadastram chave                                | `422 conta_indisponivel` (bloqueada: recomendação da Q1 do P170)                                              | EV-API, EV-NAO, EV-FIC                 | R0, L0, C1; M6 | A     | —              |

### 5.3 PX-03 · Excluir chave e encerramento

| Cen.      | Entrada                                                                            | Resposta esperada                                                                                                                                   | Evidência                      | Dep.                   | Nível | SDD            |
| --------- | ---------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ | ---------------------- | ----- | -------------- |
| QP-03.a   | `POST /chaves/{id}/exclusao` às 15h; depois consulta por essa chave                | `200 excluida`; some do DICT simulado; consulta `404 chave_inexistente`                                                                             | EV-API, EV-REG, EV-SIM, EV-FIC | R0, L0; M1             | A     | TP-10          |
| QP-03.b   | chave com pedido de saída aberto (rota de simulação)                               | `409 nao_excluivel`                                                                                                                                 | EV-API, EV-NAO, EV-FIC         | R0, L0; M1             | A     | TP-14          |
| QP-03.c   | agendamento de `nova-rota` para a chave excluída de `atlas`; tarefa na data        | o Pix segue pelos dados guardados                                                                                                                   | EV-REG, EV-RAZ, EV-FIC         | R1, R2, L1, A1; M1, M5 | A     | TP-10          |
| QP-03.d ⚠ | encerramento de conta com 3 chaves; depois com o DICT simulado falhando a exclusão | 3 chaves `excluida` com `conta_encerrada` antes do encerramento; com falha, a conta **não** encerra e o motivo é registrado (**resultado incerto**) | EV-REG, EV-TRI, EV-SIM, EV-FIC | R0, L0, C1; M6         | A     | TP-15 (Q-QA-1) |
| QP-03.e   | `verificacaoDias = 0`; tarefa de verificação                                       | nada conferido (`conferidas: 0`)                                                                                                                    | EV-API, EV-SIM, EV-FIC         | R0, L0; M1             | A     | —              |
| QP-03.f   | O4 exclui                                                                          | `403 sem_permissao`; `seguranca.recusa`                                                                                                             | EV-API, EV-TRI, EV-FIC         | R0, L0; M4             | A, H  | TP-34          |

### 5.4 PX-04 · Portabilidade e reivindicação (recorte mínimo, condicional à Q9 do P170)

Sem a decisão da Q9, **só QP-04.a e QP-04.b** contam para a entrega. Os outros ficam escritos e não rodam.

| Cen.              | Entrada                                                               | Resposta esperada                                                                | Evidência              | Dep.       | Nível | SDD          |
| ----------------- | --------------------------------------------------------------------- | -------------------------------------------------------------------------------- | ---------------------- | ---------- | ----- | ------------ |
| QP-04.a           | cadastro do celular ativo noutra conta do DICT simulado               | `409 chave_em_outra_conta` com `problema`; nenhuma chave nova                    | EV-API, EV-NAO, EV-FIC | R0, L0; M3 | A, H  | TP-07        |
| QP-04.b           | `POST /chaves/reivindicacoes` com CNPJ e `modo: 'reivindicacao'`      | `422 modo_invalido`                                                              | EV-API, EV-NAO, EV-FIC | R0, L0; M1 | A, H  | —            |
| QP-04.c (condic.) | portabilidade aberta, doador simulado sem resposta, tarefa em +7 dias | pedido `expirada`/`cancelada`; a chave não muda de conta (**resultado incerto**) | EV-REG, EV-SIM, EV-FIC | R0, L0; M3 | A     | TP-12, TP-13 |
| QP-04.d (condic.) | pedido de saída simulado sem resposta; tarefa em +7 dias              | a chave continua `ativa` na conta                                                | EV-REG, EV-FIC         | R0, L0; M3 | A     | —            |
| QP-04.e (condic.) | O4 responde a pedido de saída                                         | `403 sem_permissao`                                                              | EV-API, EV-TRI, EV-FIC | R0, L0; M4 | A     | TP-14        |

### 5.5 PX-05 · Consultar chave e ler código

| Cen.      | Entrada                                                | Resposta esperada                                                                            | Evidência              | Dep.       | Nível | SDD        |
| --------- | ------------------------------------------------------ | -------------------------------------------------------------------------------------------- | ---------------------- | ---------- | ----- | ---------- |
| QP-05.a   | `POST /consultas` pela chave de Marina Duarte          | `201` com nome, instituição, documento mascarado; **sem** agência e número; consulta gravada | EV-API, EV-REG, EV-FIC | R0, L1; M3 | A, H  | TP-16      |
| QP-05.b   | chave inexistente                                      | `404 chave_inexistente`; consulta `nao_achou` gravada                                        | EV-API, EV-REG, EV-FIC | R0, L0; M1 | A, H  | TP-19      |
| QP-05.c   | 31 consultas no mesmo minuto; depois o minuto seguinte | 31ª `429 muitas_consultas`; depois volta                                                     | EV-API, EV-FIC         | R0, L0; M1 | A     | TP-18      |
| QP-05.d   | BR Code com CRC trocado; com campo de saque            | `422 codigo_pix_invalido`; `422 modalidade_nao_aceita`                                       | EV-API, EV-NAO, EV-FIC | R0, L0; M1 | A, H  | TP-20      |
| QP-05.e   | consulta já usada; consulta de 16 min (relógio fixado) | `404 consulta_inexistente`; `422 consulta_expirada`                                          | EV-API, EV-NAO, EV-FIC | R1, L1; M1 | A     | TP-35      |
| QP-05.f ⚠ | DICT simulado fora do ar                               | `503 dict_indisponivel`; nada debitado (**indisponível**)                                    | EV-API, EV-NAO, EV-FIC | R0, L0; M1 | A     | — (Q-QA-1) |
| QP-05.g   | O4 consulta                                            | `403 sem_permissao`                                                                          | EV-API, EV-TRI, EV-FIC | R0, L0; M4 | A, H  | TP-34      |
| QP-05.h   | consulta de O2 usada num envio de O1                   | mesmo corpo de `404 consulta_inexistente` (não revela)                                       | EV-API, EV-NAO, EV-FIC | R1, L1; M4 | A     | TP-35      |

### 5.6 PX-06 · Enviar Pix por chave

| Cen.                | Entrada                                                                                    | Resposta esperada                                                                                                            | Evidência                                      | Dep.               | Nível | SDD          |
| ------------------- | ------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- | ------------------ | ----- | ------------ |
| QP-06.a **CRÍTICO** | `atlas` com `1000000`; envio de `128050` para a chave de `nova-rota` (**aceito**, interno) | `201 liquidado`; `atlas` `871950`; `nova-rota` +`128050`; mesmo EndToEndId nas duas pontas; soma dos saldos igual            | EV-API, EV-RAZ, EV-DUP, EV-LIM, EV-TRI, EV-FIC | R1, L1; M1, M5     | A, PG | TP-24        |
| QP-06.b **CRÍTICO** | o pedido de QP-06.a repetido com a mesma chave (e com outra confirmação)                   | mesma resposta; **um** débito; a confirmação nova não é consumida                                                            | EV-API, EV-DUP, EV-FIC                         | R1, L1; M1         | A, PG | TP-80        |
| QP-06.c **CRÍTICO** | saldo `10000`; envio de `10001`                                                            | `422 saldo_insuficiente`; nenhum lançamento nem consumo; confirmação válida                                                  | EV-API, EV-NAO, EV-LIM, EV-FIC                 | R1, L1; M1, M5     | A, PG | TP-32        |
| QP-06.d             | pagador `atlas-bloqueada`, `atlas-abertura`, `atlas-encerrada`                             | `422 conta_indisponivel`; nada gravado                                                                                       | EV-API, EV-NAO, EV-FIC                         | R1, C1; M6         | A     | TP-33        |
| QP-06.e **CRÍTICO** | envio de `50000` para `rejeita@bancox.test` (**recusado**)                                 | `201 rejeitado`; saldo volta; consumo volta; extrato com saída e estorno; tarifa isenta                                      | EV-API, EV-RAZ, EV-DUP, EV-LIM, EV-FIC         | R1, R2, L1; M3, M5 | A, PG | TP-26        |
| QP-06.f **CRÍTICO** | envio para `incerto@bancox.test`; repetição com a mesma chave                              | `202 processando`; dinheiro debitado; repetição sem segundo débito (**resultado incerto**, roteiro 2.1)                      | EV-API, EV-RAZ, EV-DUP, EV-SIM, EV-FIC         | R1, R2, L1; M3     | A, PG | TP-27, TP-28 |
| QP-06.g             | 50 Pix de `atlas` para `nova-rota` e 50 de volta, juntos                                   | nenhum `500`; I5-01 e I5-03 valem                                                                                            | EV-RAZ, EV-DUP, EV-FIC                         | R1, R3, L1; M1, M5 | PG    | TP-81        |
| QP-06.h             | O4 envia                                                                                   | `403 sem_permissao`; saldo igual; `seguranca.recusa`                                                                         | EV-API, EV-NAO, EV-TRI, EV-FIC                 | R0, L0; M4         | A, H  | TP-34        |
| QP-06.i             | confirmação usada, vencida ou de outra sessão                                              | `422 confirmacao_invalida`; nada gravado                                                                                     | EV-API, EV-NAO, EV-FIC                         | R0, L0; M4         | A     | —            |
| QP-06.j             | domingo 23h (relógio fixado), envio válido dentro do noturno                               | efetiva na hora; nenhuma recusa por horário                                                                                  | EV-API, EV-RAZ, EV-FIC                         | R1, L1, L2; M5     | A     | —            |
| QP-06.k **CRÍTICO** | envio de `20000` para a chave de C (parceiro `outro`)                                      | pelo SPI fictício: `pix_envio` no `demo` e `pix_recebido` no `outro`; mesmo EndToEndId; nenhuma operação atravessa parceiros | EV-RAZ, EV-DUP, EV-SIM, EV-FIC                 | R1, R2, L1; M2     | A, PG | TP-30        |

### 5.7 PX-07 · Enviar Pix por dados bancários

| Cen.    | Entrada                                                                 | Resposta esperada                                         | Evidência                      | Dep.           | Nível | SDD   |
| ------- | ----------------------------------------------------------------------- | --------------------------------------------------------- | ------------------------------ | -------------- | ----- | ----- |
| QP-07.a | ISPB `99900001`, agência e conta de `atelie-verde`, CNPJ certo, `30000` | `201 liquidado` interno; mesmo EndToEndId nas duas pontas | EV-API, EV-RAZ, EV-DUP, EV-FIC | R1, L1; M1     | A, PG | TP-31 |
| QP-07.b | o mesmo com documento diferente do titular                              | `422 destino_invalido` genérico; nada gravado             | EV-API, EV-NAO, EV-FIC         | R0, L0; M1     | A     | TP-31 |
| QP-07.c | conta de outro parceiro com ISPB `99900001` e uma conta inventada       | as duas respostas com o mesmo corpo                       | EV-API, EV-NAO, EV-FIC         | R0, L0; M1, M2 | A     | —     |
| QP-07.d | `tipo: 'salario'`                                                       | `400 entrada_invalida`                                    | EV-API, EV-NAO, EV-FIC         | R0, L0; M1     | A, H  | TP-31 |
| QP-07.e | ISPB do banco X com destino `sem_resposta`                              | `202 processando` (roteiro 2.1)                           | EV-API, EV-RAZ, EV-DUP, EV-FIC | R1, R2, L1; M3 | A     | —     |
| QP-07.f | O4 envia                                                                | `403 sem_permissao`                                       | EV-API, EV-TRI, EV-FIC         | R0, L0; M4     | A, H  | TP-34 |

Observação: QP-07.e precisa que o comportamento do SPI fictício valha também para envio **sem chave** (o `comportamento` hoje mora na linha da chave em `sim_dict_chave`). Ver Q-QA-2. Até a resposta, QP-07.e roda no nível A com a porta `Spi` trocada no próprio teste por um dublê que não responde; por isso não leva ⚠.

### 5.8 PX-08 · Resultado incerto e conciliação

Roteiro completo na seção 2.1. Os marcados ⚠ não aprovam nem reprovam a entrega até a resposta da pergunta citada. QP-08.b, QP-08.c (Q-QA-2) e QP-08.h (Q-QA-3) **não** são ⚠: até a resposta, rodam em processo com a porta `Spi` trocada no próprio teste (QP-08.h no nível PG, com o dublê respondendo pela entrada de resultado do envio ao mesmo tempo que a tarefa) e continuam CRÍTICOS.

| Cen.                | Entrada                                                                       | Resposta esperada                                                                             | Evidência                              | Dep.           | Nível | SDD            |
| ------------------- | ----------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | -------------------------------------- | -------------- | ----- | -------------- |
| QP-08.a **CRÍTICO** | envio de `80000` para `incerto@bancox.test`; tarefa de pendências em T + 31 s | `202 processando`; saldo −`80000`; o fictício recebe `Spi.consultar`                          | EV-API, EV-RAZ, EV-SIM, EV-FIC         | R1, R2, L1; M3 | A, PG | TP-27          |
| QP-08.b **CRÍTICO** | o fictício passa a dizer `liquidado` (Q-QA-2); tarefa roda                    | `liquidado`; **nenhum** lançamento novo                                                       | EV-REG, EV-DUP, EV-SIM, EV-FIC         | R1, R2; M3     | A, PG | —              |
| QP-08.c **CRÍTICO** | o fictício passa a dizer `rejeitado`; tarefa roda                             | **um** estorno; consumo devolvido; `rejeitado`; saldo igual ao anterior                       | EV-RAZ, EV-DUP, EV-LIM, EV-FIC         | R1, R2, L1; M3 | A, PG | —              |
| QP-08.d **CRÍTICO** | 30 min sem resposta; tarefa em T + 30 min + 1 s                               | `em_verificacao`; **sem** estorno; saldo segue debitado; aparece na fila da retaguarda        | EV-API, EV-REG, EV-RAZ, EV-SIM, EV-FIC | R1, R2; M3     | A, PG | TP-27          |
| QP-08.e **CRÍTICO** | conciliação `rejeitado` com `X-Motivo`; depois de novo                        | estorno gravado **uma** vez; segunda `409 nao_conciliavel`                                    | EV-API, EV-RAZ, EV-DUP, EV-TRI, EV-FIC | R1, R2; M3     | A, PG | TP-27          |
| QP-08.f             | conciliação sem `X-Motivo`                                                    | `400 entrada_invalida` (P-12); nada muda                                                      | EV-API, EV-NAO, EV-FIC                 | R0; M3         | A, H  | TP-83          |
| QP-08.g             | token do BFF dos clientes na conciliação                                      | `401`; `seguranca.recusa`                                                                     | EV-API, EV-TRI, EV-FIC                 | R0; M1         | A, H  | —              |
| QP-08.h **CRÍTICO** | `lenta@bancox.test`: resposta tardia e tarefa ao mesmo tempo                  | **um** resultado, **um** evento; I5-01 vale                                                   | EV-REG, EV-DUP, EV-RAZ, EV-FIC         | R1, R2, R3; M3 | PG    | TP-29 (Q-QA-3) |
| QP-08.i ⚠           | envio `em_verificacao`; o fictício passa a dizer `liquidado`; tarefa roda     | (recomendação Q-QA-7) `liquidado` sem lançamento; conciliação depois dá `409 nao_conciliavel` | EV-REG, EV-DUP, EV-FIC                 | R1, R2; M3     | A     | —              |
| QP-08.j ⚠           | retaguarda concilia `rejeitado` enquanto o fictício diz `liquidado`           | (recomendação Q-QA-8) recusado; nenhum estorno                                                | EV-API, EV-DUP, EV-FIC                 | R1, R2; M3     | A     | —              |

**Do resultado incerto nas outras histórias:** QP-02.f, QP-03.d, QP-04.c, QP-05.f, QP-06.f, QP-07.e, QP-09.f, QP-10.e, QP-11.k, QP-12.e e QP-13.j usam o mesmo roteiro ou o mesmo princípio: o estado intermediário é sempre gravado e visível, e o desfecho tardio nunca move dinheiro duas vezes.

### 5.9 PX-09 · Receber e creditar

Recebimento entra **só** pela rota de simulação `POST /core/v1/admin/sim/pix/recebimentos` (não há rota de receber para o BFF).

| Cen.                | Entrada                                                                            | Resposta esperada                                                                                                                     | Evidência                              | Dep.           | Nível | SDD          |
| ------------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- | -------------- | ----- | ------------ |
| QP-09.a **CRÍTICO** | `45000` do banco X para `atelie-verde` **ativa**                                   | `creditado`; saldo +`45000`; `interna:demo:pix` −`45000`; extrato com o EndToEndId                                                    | EV-REG, EV-RAZ, EV-FIC                 | R1, R2; M1, M3 | A, PG | TP-39        |
| QP-09.b **CRÍTICO** | o mesmo EndToEndId entregue de novo                                                | mesmo resultado; **um** crédito                                                                                                       | EV-DUP, EV-RAZ, EV-FIC                 | R1, R2, R3; M1 | A, PG | TP-39        |
| QP-09.c **CRÍTICO** | Pix para `atlas-bloqueada`; depois para `atlas-encerrada` e para conta inexistente | bloqueada: `creditado` (recomendação Q1 do P170); encerrada e inexistente: `recusado` sem lançamento e rejeição devolvida ao fictício | EV-REG, EV-RAZ, EV-NAO, EV-SIM, EV-FIC | R1, R2, C1; M6 | A, PG | TP-40, TP-33 |
| QP-09.d **CRÍTICO** | Pix para `atlas-abertura` (Fluxo B)                                                | `recusado`; sem lançamento (decisão 4 do Tide, 22/12)                                                                                 | EV-REG, EV-NAO, EV-FIC                 | R1, C1; M6     | A, PG | —            |
| QP-09.e             | `txid` de cobrança da conta; depois `txid` desconhecido                            | ligado à cobrança; depois "recebimento sem identificação"                                                                             | EV-REG, EV-FIC                         | R1, R2; M1     | A     | TP-41        |
| QP-09.f ⚠           | falha de gravação do crédito; reentrega                                            | nada gravado; a reentrega credita **uma** vez (**resultado incerto**)                                                                 | EV-NAO, EV-DUP, EV-SIM, EV-FIC         | R1, R2, R3; M1 | PG    | — (Q-QA-4)   |
| QP-09.g             | dois Pix simultâneos para a mesma conta                                            | os dois creditam; saldo é a soma; I5-04 vale                                                                                          | EV-RAZ, EV-DUP, EV-FIC                 | R1, R2, R3; M1 | PG    | —            |
| QP-09.h             | token do BFF dos clientes na rota de recebimento; com M9                           | `401`; com M9, `404`                                                                                                                  | EV-API, EV-TRI, EV-FIC                 | R0; M1, M9     | A, H  | TP-84        |

### 5.10 PX-10 · Devolver Pix recebido

| Cen.                | Entrada                                                                          | Resposta esperada                                                                                                                     | Evidência                      | Dep.               | Nível | SDD          |
| ------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ | ------------------ | ----- | ------------ |
| QP-10.a **CRÍTICO** | `atelie-verde` recebeu `30000` (M7); devolve `10000`, `20000` e `1`              | duas liquidam com EndToEndId `D...` ligado ao recebido; a terceira `422 devolucao_acima_do_recebido`                                  | EV-API, EV-RAZ, EV-REG, EV-FIC | R1, R2, L1; M7     | A, PG | TP-71        |
| QP-10.b             | recebido há 91 dias; há 90 dias (relógio fixado)                                 | `422 devolucao_fora_do_prazo`; com 90, aceita                                                                                         | EV-API, EV-NAO, EV-FIC         | R1, L1; M7         | A     | TP-72        |
| QP-10.c **CRÍTICO** | duas devoluções de `20000` sobre `30000`, juntas                                 | uma `201`, uma `422`; I5-02 vale                                                                                                      | EV-API, EV-DUP, EV-RAZ, EV-FIC | R1, R3, L1; M7     | PG    | TP-82        |
| QP-10.d             | devolver uma devolução recebida                                                  | `422 nao_devolvivel`                                                                                                                  | EV-API, EV-NAO, EV-FIC         | R1; M7             | A     | TP-72        |
| QP-10.e             | devolução para o banco X com `sem_resposta`                                      | `202 processando`; saldo caiu; o devolvível já desconta; PX-08 fecha (roteiro 2.1)                                                    | EV-API, EV-RAZ, EV-DUP, EV-FIC | R1, R2, L1; M3, M7 | A, PG | —            |
| QP-10.f             | devolução de um Pix recebido por liquidação interna                              | devolução interna, `D...`, ligada ao original                                                                                         | EV-RAZ, EV-REG, EV-FIC         | R1, L1; M1         | A     | —            |
| QP-10.g **CRÍTICO** | o banco X devolve um Pix de `atlas-bloqueada` (`POST /admin/sim/pix/devolucoes`) | credita na hora; o limite **não** volta                                                                                               | EV-RAZ, EV-LIM, EV-REG, EV-FIC | R1, R2, L1; M3, M6 | A, PG | TP-73        |
| QP-10.h             | devolução chegando para `atlas-encerrada`                                        | não é recusada ao fictício: fica na `interna:demo:pix`, `recusado` (`conta_encerrada`), aviso à retaguarda (recomendação Q10 do P170) | EV-RAZ, EV-REG, EV-SIM, EV-FIC | R1, R2; M6         | A, PG | TP-74        |
| QP-10.i             | O4 devolve; O1 devolve acima da alçada                                           | `403 sem_permissao`; acima da alçada vai para a fila, nada debitado                                                                   | EV-API, EV-NAO, EV-TRI, EV-FIC | R0, F1; M4, M7     | A     | TP-34, TP-55 |

### 5.11 PX-11 · Limites e horário noturno

Todos rodam com **relógio fixado** (nível A ou PG): a hora do pedido decide o período.

| Cen.                | Entrada                                                                                      | Resposta esperada                                                                                               | Evidência                      | Dep.               | Nível | SDD          |
| ------------------- | -------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | ------------------------------ | ------------------ | ----- | ------------ |
| QP-11.a **CRÍTICO** | início 20h, noturno por operação `100000`; `atlas` envia `150000` às 22h40                   | `422 limite_excedido`, `limite_operacao`, `periodo: noturno`, `disponivelCentavos`; texto noturno; nada gravado | EV-API, EV-NAO, EV-LIM, EV-FIC | R0, L1, L2; M5     | A     | TP-44        |
| QP-11.b             | o mesmo às 7h10 do dia seguinte                                                              | aceita (diurno)                                                                                                 | EV-API, EV-RAZ, EV-LIM, EV-FIC | R1, L1, L2; M5     | A     | TP-44        |
| QP-11.c             | parceiros com início 20h (M5) e 22h (M8), Pix às 21h; depois um muda o início                | noturno no primeiro, diurno no segundo; a mudança vale só para os seguintes                                     | EV-API, EV-LIM, EV-FIC         | R1, L1, L2; M5, M8 | A     | —            |
| QP-11.d             | gravar início 19h e, depois, 21h na configuração do Pix                                      | os dois recusados: só 20h ou 22h (decisão 12.5 do Tide, 23/12)                                                  | EV-API, EV-NAO, EV-FIC         | L2; M1             | A     | —            |
| QP-11.e **CRÍTICO** | diurno `500000` com `450000` usados; envio de `60000`, depois `50000`                        | `422 limite_excedido` com `limite_periodo`; `50000` efetiva                                                     | EV-API, EV-LIM, EV-RAZ, EV-FIC | R1, L1; M5         | A, PG | TP-43        |
| QP-11.f **CRÍTICO** | Pix acima do limite e acima da alçada                                                        | **recusado** por limite; **não** entra na fila                                                                  | EV-API, EV-NAO, EV-FIC         | R0, L1, F1; M4, M5 | A     | —            |
| QP-11.g **CRÍTICO** | cinco Pix de `30000` juntos com `100000` disponível                                          | exatamente três efetivam; uso `90000`                                                                           | EV-API, EV-LIM, EV-DUP, EV-FIC | R1, R3, L1; M5     | PG    | TP-49        |
| QP-11.h             | Pix rejeitado pelo fictício; depois uma devolução recebida de outro Pix                      | o consumo volta no rejeitado; **não** volta na devolução recebida                                               | EV-LIM, EV-RAZ, EV-FIC         | R1, R2, L1; M3     | A     | TP-48        |
| QP-11.i             | aumento do diário às 10h; Pix que só cabe no novo às 15h e às 10h01 do dia seguinte; redução | recusa às 15h; aceita no dia seguinte; redução vale na hora                                                     | EV-API, EV-LIM, EV-FIC         | R1, L1, L3; M5     | A     | TP-46, TP-47 |
| QP-11.j             | O4 ajusta o limite pelo Core                                                                 | `403 sem_permissao`                                                                                             | EV-API, EV-TRI, EV-FIC         | L1; M4             | A, H  | —            |
| QP-11.k             | Pix `processando` (roteiro 2.1); leitura do uso                                              | o consumo segue gravado até o desfecho; rejeitado devolve                                                       | EV-LIM, EV-REG, EV-FIC         | R1, R2, L1; M3     | A     | —            |

### 5.12 PX-12 · Acima da alçada

| Cen.                | Entrada                                              | Resposta esperada                                                                                  | Evidência                              | Dep.                   | Nível | SDD   |
| ------------------- | ---------------------------------------------------- | -------------------------------------------------------------------------------------------------- | -------------------------------------- | ---------------------- | ----- | ----- |
| QP-12.a **CRÍTICO** | Operador com alçada `1000000` envia `1200000`        | `resultado: aprovacao`; saldos iguais; limite não consumido                                        | EV-API, EV-NAO, EV-LIM, EV-REG, EV-FIC | R0, L1, F1; M4         | A     | TP-51 |
| QP-12.b             | o autor aprova; depois um aprovador com alçada menor | `422 acao_sobre_si`; `422 fora_da_alcada`                                                          | EV-API, EV-NAO, EV-FIC                 | F1; M4                 | A     | TP-54 |
| QP-12.c **CRÍTICO** | última aprovação com saldo                           | executa **uma** vez (interno `liquidado` ou fictício `processando`/`liquidado`), ator = quem votou | EV-RAZ, EV-DUP, EV-TRI, EV-FIC         | R1, R2, L1, F1; M4     | A, PG | TP-52 |
| QP-12.d             | última aprovação sem saldo                           | voto desfeito; item pendente; `saldo_insuficiente`                                                 | EV-API, EV-NAO, EV-FIC                 | R1, L1, F1; M4         | A     | TP-53 |
| QP-12.e             | última aprovação com destino `incerto@bancox.test`   | `processando`; segue o roteiro 2.1                                                                 | EV-API, EV-DUP, EV-FIC                 | R1, R2, L1, F1; M3, M4 | A     | —     |
| QP-12.f             | reprovação sem motivo; com motivo                    | recusada; com motivo, `reprovado`                                                                  | EV-API, EV-REG, EV-FIC                 | F1; M4                 | A     | TP-54 |
| QP-12.g             | vínculo sem a caixa Aprovar vota                     | `403 sem_permissao`                                                                                | EV-API, EV-TRI, EV-FIC                 | F1; M4                 | A, H  | —     |
| QP-12.h             | pendência com 31 dias; tarefa de expiração           | `expirado`; nada debitado (recomendação Q11 do P170)                                               | EV-REG, EV-NAO, EV-FIC                 | F1; M4                 | A     | TP-57 |

### 5.13 PX-13 · Agendar Pix sem reservar saldo

| Cen.                | Entrada                                                                                     | Resposta esperada                                                                                      | Evidência                      | Dep.               | Nível | SDD   |
| ------------------- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | ------------------------------ | ------------------ | ----- | ----- |
| QP-13.a **CRÍTICO** | disponível `80000`; agenda `50000` para quinta                                              | `ativo`; disponível continua `80000`; **nada** lançado nem consumido                                   | EV-API, EV-NAO, EV-LIM, EV-FIC | R1, L1; M5         | A, PG | TP-58 |
| QP-13.b **CRÍTICO** | o mesmo e um Pix imediato de `60000` antes; tarefa de agendados na quinta                   | nenhum débito; evento `saldo_insuficiente`; disponível `20000`                                         | EV-REG, EV-RAZ, EV-NAO, EV-FIC | R1, L1, A1; M5     | A, PG | TP-61 |
| QP-13.c             | saldo insuficiente em todas as tentativas do dia; tarefa no dia seguinte                    | ocorrência `não realizada`; no dia seguinte a tarefa não a pega                                        | EV-REG, EV-NAO, EV-FIC         | R1, A1; M5         | A     | TP-61 |
| QP-13.d **CRÍTICO** | insuficiente na primeira tentativa e suficiente na seguinte                                 | efetivado **uma** vez                                                                                  | EV-RAZ, EV-DUP, EV-FIC         | R1, L1, A1; M5     | A, PG | —     |
| QP-13.e **CRÍTICO** | tarefa disparada duas vezes ao mesmo tempo                                                  | **um** Pix por ocorrência                                                                              | EV-DUP, EV-RAZ, EV-FIC         | R1, R3, A1; M5     | PG    | TP-62 |
| QP-13.f             | data de hoje, de ontem, além do máximo (hoje + 366; hoje + 365 aceita)                      | `422 data_invalida`                                                                                    | EV-API, EV-NAO, EV-FIC         | R0; M1             | A, H  | TP-58 |
| QP-13.g             | mensal a partir de 31/01; tarefa em fevereiro                                               | executa no último dia de fevereiro                                                                     | EV-REG, EV-FIC                 | R1, A1; M5         | A     | TP-59 |
| QP-13.h             | agendado por chave cuja titularidade mudou                                                  | **não** paga; aviso "O destino da chave mudou. O Pix agendado não foi enviado."                        | EV-REG, EV-NAO, EV-SIM, EV-FIC | R1, A1; M3         | A     | TP-63 |
| QP-13.i **CRÍTICO** | cancelamento e tarefa ao mesmo tempo                                                        | ou `cancelado` e a tarefa ignora, ou efetiva e o cancelamento leva `409 nao_cancelavel`; nunca as duas | EV-API, EV-DUP, EV-FIC         | R1, R3, A1; M5     | PG    | TP-66 |
| QP-13.j **CRÍTICO** | agendado para `incerto@bancox.test`; tarefa executa; depois roda a próxima tentativa do dia | ocorrência `processando`; **nenhuma** nova tentativa debita de novo (roteiro 2.1)                      | EV-REG, EV-DUP, EV-RAZ, EV-FIC | R1, R2, A1; M3     | A, PG | —     |
| QP-13.k             | agendado às 23h30 com início em 22h                                                         | vale o limite do período **na execução**                                                               | EV-LIM, EV-FIC                 | R1, L1, L2, A1; M5 | A     | —     |
| QP-13.l             | O4 agenda, edita e cancela                                                                  | `403 sem_permissao`                                                                                    | EV-API, EV-TRI, EV-FIC         | R0; M4             | A, H  | TP-34 |
| QP-13.m             | agendamento acima da alçada                                                                 | `aguardando_aprovacao`; a aprovação só o **ativa**; as ocorrências executam depois                     | EV-REG, EV-NAO, EV-FIC         | F1, A1; M4         | A     | TP-56 |

Horas e número de tentativas do dia seguem a configuração (`pix.agendamento.tentativas`), que a decisão 12.4 do Tide (23/12) fixou em **6h, 12h e 16h**, até 365 dias, sem reservar saldo. QP-13.c roda as três tentativas; em QP-13.d, "a seguinte" é a das 12h (ou a das 16h, numa variante).

### 5.14 Transversais: idempotência e segurança

| Cen.               | Entrada                                                                    | Resposta esperada                                                     | Evidência              | Dep.       | Nível | SDD            |
| ------------------ | -------------------------------------------------------------------------- | --------------------------------------------------------------------- | ---------------------- | ---------- | ----- | -------------- |
| QP-T.1 **CRÍTICO** | mesma `Idempotency-Key` com valor diferente; de outro vínculo              | `409 chave_em_uso`; nada gravado                                      | EV-API, EV-NAO, EV-FIC | R1; M4     | A, PG | TP-80          |
| QP-T.2             | consulta repetida com a mesma chave                                        | mesma resposta; não conta no limite de consultas                      | EV-API, EV-FIC         | R0; M1     | A     | TP-18          |
| QP-T.3             | varredura da trilha e do log técnico (fora de `demo`) de toda a suíte      | sem documento, chave de terceiro, código de posse nem corpo de pedido | EV-TRI, EV-FIC         | R0; M1     | A     | TP-85          |
| QP-T.4 ⚠           | falha simulada no consumo de limite ou na trilha durante um envio pelo SPI | nada gravado; o `Spi` **não** é chamado                               | EV-NAO, EV-SIM, EV-FIC | R1, L1; M3 | A     | TP-86 (Q-QA-4) |
| QP-T.5             | parceiro sem o produto `pix`                                               | `403 produto_indisponivel`; recebimento `recusado`                    | EV-API, EV-REG, EV-FIC | R0; M1     | A     | TP-88          |

## 6. Cobertura

| História | Critérios no P170 | Cenários | Com ⚠ (esperam pergunta)  | CRÍTICOS |
| -------- | ----------------- | -------- | ------------------------- | -------- |
| PX-01    | 7 (a a g)         | 7        | QP-01.f                   | 1        |
| PX-02    | 10 (a a j)        | 10       | QP-02.f                   | 0        |
| PX-03    | 6 (a a f)         | 6        | QP-03.d (Q-QA-1)          | 0        |
| PX-04    | 5 (a a e)         | 5        | c, d, e condicionais (Q9) | 0        |
| PX-05    | 8 (a a h)         | 8        | QP-05.f                   | 0        |
| PX-06    | 11 (a a k)        | 11       | —                         | 6        |
| PX-07    | 6 (a a f)         | 6        | —                         | 0        |
| PX-08    | 8 (a a h)         | 8 + 2    | QP-08.i, QP-08.j          | 6        |
| PX-09    | 8 (a a h)         | 8        | QP-09.f                   | 4        |
| PX-10    | 9 (a a i)         | 9        | —                         | 3        |
| PX-11    | 11 (a a k)        | 11       | —                         | 4        |
| PX-12    | 8 (a a h)         | 8        | —                         | 2        |
| PX-13    | 13 (a a m)        | 13       | —                         | 6        |
| Transv.  | RN-PX-T1 a T7     | 5        | QP-T.4 (Q-QA-4)           | 1        |
| Total    | 110               | 117      | 8                         | 33       |

Os 8 cenários ⚠ são QP-01.f, QP-02.f, QP-03.d, QP-05.f, QP-08.i, QP-08.j, QP-09.f e QP-T.4; nenhum deles é CRÍTICO, e nenhum dos 33 CRÍTICOS depende de pergunta aberta. QP-04.c a QP-04.e não são ⚠: dependem da Q9 do P170 (seção 7), não de pergunta deste documento. QP-07.e, QP-08.b, QP-08.c e QP-08.h rodam com a porta `Spi` trocada no próprio teste até a resposta da Q-QA-2 e da Q-QA-3.

**Ajuste de 23/12:** a contagem acima não muda (nenhum cenário entrou ou saiu). O que fica fora desta fase e não conta como aprovado nem como reprovado está na seção A e; entre os CRÍTICOS, QP-12.a e QP-12.c inteiros e as partes `bloqueada`/`encerrada` de QP-09.c e QP-10.g.

Todo critério de aceite do P170 tem um cenário com entrada, resposta esperada e evidência. QP-08.i e QP-08.j são **acréscimos** do arquiteto (resposta tardia depois de `em_verificacao` e conciliação divergente) e não contam até as perguntas Q-QA-7 e Q-QA-8.

**Ordem em que os cenários ficam executáveis** (segue a ordem do P170 e as etapas do SDD-05): só com PX-01 e R0: QP-01, QP-02, QP-03 (menos c), QP-04.a e b, QP-05 (menos e, h). Com R2 e L1: QP-06, QP-07, QP-09, QP-08, QP-11. Com F1: QP-12, QP-10.i. Com A1: QP-13, QP-03.c. Os [PG] só contam no X3.

## 7. O que muda se o Tide decidir diferente das recomendações do P170

| Pergunta do P170                       | Cenários afetados              | Se a decisão for outra                                                                                                |
| -------------------------------------- | ------------------------------ | --------------------------------------------------------------------------------------------------------------------- |
| Q1 conta bloqueada recebe e cadastra   | QP-02.j, QP-09.c, QP-10.g      | bloqueada recusa: QP-09.c e QP-10.g esperam `recusado`; QP-02.j muda o lado da bloqueada                              |
| Q2 agendamento 365/3 ou 730/2          | QP-13.c, QP-13.d, QP-13.f      | **decidida** em 23/12 (12.4): 365 dias, 6h, 12h e 16h. Aplicada na massa e em QP-13.f                                 |
| Q3 noturno só 20h e 22h                | QP-11.c, QP-11.d               | **decidida** em 23/12 (12.5): 20h ou 22h, escolha do parceiro, sem padrão. QP-11.d recusa 19h e 21h; M8 com 20h e 22h |
| Q8 prazos do resultado incerto e papel | QP-08.a a QP-08.h, roteiro 2.1 | outros prazos mudam os instantes da tarefa; estorno automático **invalida** QP-08.d e exige revisão do roteiro        |
| Q9 portabilidade e reivindicação       | QP-04.c a QP-04.e              | fluxo completo: entram e ganham cenários de conclusão (TP-11 a TP-14)                                                 |
| Q10 devolução para conta encerrada     | QP-10.h                        | recusar ao fictício: espera rejeição devolvida e nenhuma linha na interna                                             |
| Q11 fila não reserva e expira          | QP-12.a, QP-12.h               | reservar: QP-12.a passa a esperar o disponível reduzido                                                               |
| Q12 limites de PJ e devolução consome  | QP-11.h, QP-10.a               | devolução não consome: QP-10.a ganha EV-LIM sem consumo                                                               |

## 8. Perguntas ao Tide (cada uma com recomendação)

Situação de cada uma em 23/12 e o item do mapa em que pesa: seção A f. Continuam perguntas; só a Q-QA-6 tem uma decisão técnica do orquestrador, reversível. Nenhuma bloqueia a escrita do X0. As marcadas **bloqueia cenário** impedem que o cenário ⚠ conte para a entrega.

1. **Q-QA-1 · Como o QA deixa o DICT simulado "fora do ar"?** (bloqueia QP-02.f, QP-03.d na parte da falha, QP-05.f.) O SDD-05 4.4 não tem rota para isso; TP-08 e PX-05 f supõem que existe. **Recomendação:** o arquiteto acrescenta ao SDD-05, no X0, um jeito de ligar e desligar a disponibilidade do DICT simulado (só em `demo`, como as outras rotas de 4.4). Até lá, os três cenários rodam só no nível A, com a porta trocada no próprio teste, mas seguem ⚠ e não contam para a entrega: sem a rota, o QA não consegue repeti-los na homologação.
2. **Q-QA-2 · De onde o `Spi.consultar` simulado tira o resultado tardio?** (não bloqueia: até a resposta, QP-08.b, QP-08.c e QP-07.e rodam em processo com a porta `Spi` trocada no próprio teste e contam para a entrega.) O SDD diz que o envio obedece ao `comportamento` da chave, mas não diz o que a consulta devolve depois, nem como fica o envio **sem chave** (dados bancários). **Recomendação:** a consulta lê o `comportamento` **atual** da chave de destino (`aceita` → `liquidado`, `rejeita` → `rejeitado`, `sem_resposta` → `desconhecido`), e o QA muda o comportamento com `POST /admin/sim/dict/chaves` (ajuste de 23/12: escrita só com `POST`). Para dados bancários, o comportamento vem de uma chave do mesmo banco fictício com a mesma agência e número. Registrar no SDD-05 3.12.
3. **Q-QA-3 · Quanto a chave `lenta` demora e por onde a resposta chega?** (não bloqueia: até a resposta, QP-08.h roda no nível PG com a porta `Spi` trocada no próprio teste, e o dublê entrega o resultado pela entrada de resultado do envio ao mesmo tempo que a tarefa; conta para a entrega.) **Recomendação:** responde depois de `esperaRespostaMs` mais um atraso de teste, pela entrada `resultadoEnvio(e2e, resultado)` (SDD-05 5.9), para disputar com a tarefa de pendências.
4. **Q-QA-4 · Falhas injetadas (rede no envio, gravação do crédito, consumo de limite) entram pela API?** (bloqueia QP-01.f, QP-09.f, QP-T.4.) **Recomendação:** não. Ficam só em teste em processo (nível A ou PG), com dublê da porta ou do repositório; nenhuma rota de falha em `demo`.
5. **Q-QA-5 · Nomes das tarefas em `/admin/sim/pix/tarefas/{nome}`.** O SDD lista as tarefas por descrição, sem o nome. **Recomendação:** fixar a lista no X0 (pendências do SPI, agendados, prazos de chave e posse, cobranças, MED, verificação), para o roteiro 2.1 citar o nome exato.
6. **Q-QA-6 · Relógio pela API em `homologacao-qa`.** Só as tarefas aceitam `agora`; a hora do envio vem do relógio do Core. **Recomendação:** os cenários de horário (noturno, janela de chave, prazos) rodam só nos níveis A e PG com relógio fixado, como hoje em `repositorio-suite.ts`; não abrir rota para mudar o relógio.
7. **Q-QA-7 · A tarefa de pendências continua consultando quem já está `em_verificacao`?** O índice parcial do SDD-05 3.6 inclui `em_verificacao`, mas a R5-24 só fala de `processando`. **Recomendação:** sim; se o SPI responder depois, o Core aplica o resultado (liquidado sem lançamento; rejeitado com um estorno) e a conciliação manual passa a dar `409 nao_conciliavel`. Fecha o caso sem trabalho manual e sem risco de dobra.
8. **Q-QA-8 · A conciliação manual confere o SPI antes de aplicar?** Se a retaguarda escolher `rejeitado` e o SPI tiver liquidado, o estorno dá dinheiro em dobro ao cliente. **Recomendação:** o Core consulta `Spi.consultar` antes de aplicar e recusa quando o resultado conhecido for o oposto; o código de erro é definido no X0 (este documento não cria código).
9. **Q-QA-9 · O que a rota `POST /admin/sim/pix/recebimentos` devolve e como o QA vê a "rejeição devolvida" ao fictício?** **Recomendação:** devolve o `pix_recebimento` (situação e motivo) e o fictício registra a rejeição no log técnico com o ambiente fictício; o QA usa isso como EV-SIM.
10. **Q-QA-10 · Espera de 8 s nos testes.** **Recomendação:** o parceiro de teste usa um `pix.spi.esperaRespostaMs` menor, se o schema da configuração aceitar; se não aceitar, os cenários esperam os 8 s e só rodam nos níveis A e PG.
11. **Q-QA-11 · Quem prepara a massa nova (parceiro `outro`, banco X, contas nas situações M6, recebimentos M7, segundo parceiro M8)?** A decisão 6 do Tide pede massa robusta e fictícia; a semente de hoje só tem o parceiro `demo` e três contas ativas. **Recomendação:** a massa do Pix entra junto com o X3 (semente do Pix), e a carga em `homologacao-qa` segue a decisão 6 (roda sem aprovador). Não crio cartão.
12. **Q-QA-12 · P133 a P136 e P148 a P163.** Herdada da Q13 do P170: não encontrei cenários de QA do Pix com esses códigos no repositório. **Recomendação:** o Tide confirma que não há cenário anterior a reaproveitar além do SDD-05 9 e da matriz P131.
