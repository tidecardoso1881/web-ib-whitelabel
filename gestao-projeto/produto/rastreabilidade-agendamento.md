# Rastreabilidade dos cenários de agendamento

Pedido 28 do Tide. Cartão P130-PO-PAGAMENTOS-RASTREABILIDADE-AGENDAMENTO. Consulta feita em 19/12/2026 na branch `docs/rastreabilidade-agendamento`.

Esta página **só liga** a regra de agendamento sem reserva (Ajuste 22, cartão P122, PR 200) aos cenários e às evidências. Não reescreve a regra: o texto dela está nos SDDs. Não muda código, telas nem SDDs. O QA continua dono da bateria de testes.

## Como ler a coluna de evidência

| Marca             | Significa                                                                                                                                                                                             |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **[SDD]**         | Teste **escrito** no SDD, em Dado/Quando/Então. Ainda não é código e não foi rodado por ninguém.                                                                                                      |
| **[AUTO]**        | Teste **automatizado** que existe como arquivo no repositório. "Rodado" só vale quando há relatório de execução; nesta tarefa **não rodei nada** (o cartão só autoriza documento).                    |
| **[PG]**          | Teste do SDD que exige Postgres (SDD-00, seção 11). O inventário diz que ainda **não existe** teste contra Postgres nem de concorrência real (`gestao-projeto/arquitetura/inventario.md`, linha 196). |
| **não encontrei** | Procurei e não achei. Não significa que não exista fora do repositório (por exemplo, no card do QA).                                                                                                  |

## Regra de origem (uma linha cada)

| Regra        | Onde está | Resumo de uma linha                                                                                                 |
| ------------ | --------- | ------------------------------------------------------------------------------------------------------------------- |
| R4-34a       | SDD-04    | Agendar não muda o disponível; o saldo é conferido junto com o débito, na data.                                     |
| C-08a        | SDD-03    | Só vale a conferência feita na mesma operação do débito, com a conta travada.                                       |
| R5-66a       | SDD-05    | Mesma regra para o Pix agendado.                                                                                    |
| R4-38, R4-39 | SDD-04    | Sem saldo na tentativa: nada é debitado; tentativas e falha final continuam como já eram; a execução é idempotente. |
| R6-16        | SDD-06    | Boleto agendado também não reserva (referência a R4-34 e D4-13; não ganhou "a" no Ajuste 22).                       |

## Os três cenários

### 1. Saldo livre até a execução (agendar não muda o disponível)

| Item                      | Onde                                                                                                                                                                                                                                                                        |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Regra**                 | R4-34a (SDD-04), C-08a (SDD-03), R5-66a (SDD-05), R6-16 (SDD-06). Casos de uso: DV-2 em `casos-de-uso/README.md`; D-06 em `uc-02-transferencia.md`; UC5-7 em `uc-05-aprovacao.md`.                                                                                          |
| **Cenário existente**     | TED/TEF: **TT-59** e **TT-63a** (primeira metade: `GET /saldo` igual antes e depois de agendar). Pix: **TP-58** ("nada lançado"). Boleto: **TB-46** ("nada debitado").                                                                                                      |
| **Evidência**             | **[SDD]** TT-59, TT-63a, TP-58, TB-46. **[AUTO]**: não encontrei. Não há executor nem rota de agendamento no `apps/core` (nenhuma ocorrência de "agendad" em `apps/core/src`), e o BFF e o IB simulados não implementam a R4-34a.                                           |
| **Card de implementação** | Não encontrei card com código para o agendador do core. O que existe no repositório é o IB simulado de Pix agendado (`apps/ib/src/features/pix/agendado/agendado.test.tsx`, **[AUTO]**), que testa a tela e o simulado, **não** o core. Não serve como evidência da R4-34a. |
| **Lacuna**                | **Falta para o QA:** teste automatizado de que agendar não altera `GET /saldo` (precisa do core com agendador). Não falta cenário escrito.                                                                                                                                  |

Observação: a D4-17(a) (recusar ou só avisar no cadastro quando o saldo de hoje não cobre o valor) está **aberta**. Os cenários acima valem para as duas respostas, pois testam só o disponível, não a recusa.

### 2. Falta de saldo na data: nenhum débito, motivo gravado

| Item                      | Onde                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Regra**                 | R4-34a e R4-38 (SDD-04); R5-66a e R5-65 (SDD-05); R6-16 e RN-BD-24 (SDD-06).                                                                                                                                                                                                                                                                                                                                              |
| **Cenário existente**     | TED/TEF: **TT-63a** (segunda metade: sai TEF de 60000, a tarefa das 6h não lança nada e grava `saldo_insuficiente`, disponível segue 20000), **TT-63** (falha nas 6h e 12h, efetiva às 16h), **TT-64** (falha nas três: `falhou` com `motivo_situacao`). Pix: **TP-61** (6h e 12h: `tentativa` e depois `ocorrencia_nao_realizada`). Boleto: **TB-50** (6h, 12h, 16h).                                                    |
| **Evidência**             | **[SDD]** TT-63a, TT-63, TT-64, TP-61, TB-50. **[AUTO]** de recusa por saldo no débito comum (não agendado): `apps/core/src/fundacao.test.ts` **T-11** (422, nada gravado) e **T-24** (recusa guardada com a chave); `apps/core/src/servidor.test.ts` "serializa débitos concorrentes e recusa saldo insuficiente sem gravação parcial". Esses três provam a recusa **no débito imediato**, não o caminho do agendamento. |
| **Card de implementação** | Não encontrei.                                                                                                                                                                                                                                                                                                                                                                                                            |
| **Lacuna**                | **Falta para o QA:** teste automatizado da tarefa de agendados (6h/12h/16h) sem saldo, com o evento de tentativa. Hoje só há o texto no SDD.                                                                                                                                                                                                                                                                              |

Observação: o motivo `saldo_insuficiente` no evento de tentativa e a mensagem ao cliente já estão escritos (R4-38; TP-61). Nada a acrescentar na regra.

### 3. Concorrência com outra movimentação

| Item                      | Onde                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Regra**                 | C-08 e C-08a (SDD-03: conta travada, disponível nunca negativo); R4-34a; R4-39 e R5-65 (idempotência da execução).                                                                                                                                                                                                                                                                                                                                                                                                                       |
| **Cenário existente**     | **TT-63b** [PG] (tarefa das 6h e TEF imediata disputam a mesma conta: só uma debita). **TC-16** [PG] (débito e bloqueio ao mesmo tempo; nunca `saldo − bloqueado < 0`). **TT-65** e **TP-62** (tarefa duas vezes na mesma hora: uma operação só). **TB-52** (boleto: um débito só). Concorrência com **cancelamento**, que é outra movimentação: **TT-67** [PG], **TP-66** [PG], **TB-53** [PG].                                                                                                                                         |
| **Evidência**             | **[SDD]** TT-63b, TC-16, TT-65, TP-62, TB-52 (e os [PG] acima, **ainda sem como rodar**: não há Postgres). **[AUTO]** parcial: `apps/core/src/servidor.test.ts`, "serializa débitos concorrentes e recusa saldo insuficiente sem gravação parcial" (duas transferências imediatas disputam o saldo: `200` e `422`, saldo final 0); `apps/core/src/fundacao.test.ts` **T-23** (dois pedidos iguais ao mesmo tempo geram uma operação só, idempotência). Os dois rodam no core em memória/arquivo e **não** incluem a tarefa de agendados. |
| **Card de implementação** | Não encontrei.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| **Lacuna**                | **Falta para o QA:** (a) TT-63b automatizado com agendador e débito imediato; (b) TT-63b, TC-16 e os cancelamentos [PG] dependem de Postgres, que o inventário diz não existir.                                                                                                                                                                                                                                                                                                                                                          |

## O que ficou aberto de propósito

- **D4-13**, recorte da **fila de aprovação** em geral (R4-21): continua aberta. O recorte do agendamento está decidido. Não mexi.
- **D4-17**: (a) barrar o agendamento por falta de saldo ou só avisar, e (b) dinheiro separado em garantia. Continua aberta; as recomendações estão no SDD-04, não repeti aqui.
- A coluna "card" fala só de implementação (código). Cartões de documento, como o P122, já estão citados nas regras dos SDDs.

## Já existe cobertura equivalente?

- **Cenários escritos: sim.** Os três cenários já têm texto em Dado/Quando/Então nos SDDs, ligados à regra pelo número (R4-34a ↔ TT-63a/63b, R5-66a ↔ TP-58/61/62, R6-16 ↔ TB-46/50/52). Por isso **não abro outro card de documento**.
- **Rastreabilidade de ida e volta: não.** Fora esta página, **não encontrei** uma matriz regra ↔ teste ↔ card no repositório (as únicas ocorrências de "rastreabilidade" são em saldo/extrato e aprovações, outro assunto). Esta página passa a ser o registro.
- **Teste automatizado do agendamento no core: não encontrei.** Isto é o que o QA precisa decidir se abre. Não abri card.
- Em SDD-05, os testes TP-58, TP-61 e TP-62 existem, mas **nenhum cita a R5-66a** pelo número (o Ajuste 22 não acrescentou teste ao SDD-05). A ligação acima é por conteúdo, não por citação. O QA pode pedir ao PO que os cite, se quiser.

## Resumo para o QA

| Cenário                    | Regra                 | Cenário escrito                              | Automatizado que existe                        | Falta                                       |
| -------------------------- | --------------------- | -------------------------------------------- | ---------------------------------------------- | ------------------------------------------- |
| Saldo livre até a execução | R4-34a, C-08a, R5-66a | TT-59, TT-63a, TP-58, TB-46                  | não encontrei                                  | teste de que agendar não altera o saldo     |
| Falta de saldo sem débito  | R4-34a, R4-38, R5-66a | TT-63a, TT-63, TT-64, TP-61, TB-50           | só no débito imediato (T-11, T-24)             | tarefa de agendados sem saldo               |
| Concorrência               | C-08a, R4-39          | TT-63b [PG], TC-16 [PG], TT-65, TP-62, TB-52 | só no débito imediato (servidor.test.ts, T-23) | TT-63b com agendador; Postgres para os [PG] |
