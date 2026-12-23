# SDD-05 · Pix

**Situação:** proposta do arquiteto, para os devs de backend · **Data:** 19/12/2026 · **Cartão:** P52-SDD-05 · **Depende de:** [SDD-00](SDD-00-fundacao.md) (fundação), SDD-04 (limites, fila de Aprovações, tarefa de agendados, porta de liquidação) e as regras do PO em `gestao-projeto/produto/regras/pix.md` (P49-PO-PIX) · **Usa de:** SDD-01 (sessão, `X-Sessao`, confirmação por senha e token), SDD-02 (`pode()`, `podeAprovar()`, alçada), SDD-03 (situação da conta, disponível, bloqueio, `registrarUso`), SDD-10 (catálogo da trilha, nomes reservados `pix.chave.*`).

Este documento diz **como o Pix funciona no core**: chaves (cadastro, validação de posse, exclusão, portabilidade e reivindicação), consulta de chave, envio (por chave, dados bancários, QR Code e Copia e Cola), liquidação interna e pelo SPI, recebimento, QR Code de cobrança, agendamento único e recorrente, limites Pix (com o horário noturno e a espera do aumento), devolução, MED e a trilha de tudo. O **DICT** e o **SPI** são **simulados** nesta versão, atrás de duas portas (`Dict` e `Spi`), como o liquidante da TED no SDD-04 (5.1). Tudo o que a fundação e o SDD-04 já definem (centavos, lançamento imutável, partidas dobradas, idempotência, trava de conta, formato de erro, trilha, fila de Aprovações, limites, tarefa de agendados) vale aqui e **não é repetido**; este SDD cita a seção de origem quando usa.

## Ajuste de 23/12/2026 (P212, item PX-T2 do mapa)

Este SDD continua **proposta**; nada está liberado para código (decisão D9 do Tide). O ajuste aplica o item PX-T2 do [mapa de aderência do Pix](../core-mapa-aderencia-pix.md) (P197), as decisões do Tide de 23/12 (`comunicacao/26-decisoes-tide-sprint1-core-22-12.md`, seção 12) e o registro de migrações do orquestrador (`comunicacao/28-registro-migracoes-e-fila-servidor-core-23-12.md`). Onde o texto abaixo diverge deste quadro, vale o quadro.

| #   | O que mudou                                                                                                                                                                                                                                                                                                                                                                                                                                       | Onde                                    | Fonte                                   |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- | --------------------------------------- |
| A1  | Migrações: sai a `0006_pix` (a `0006` é de Contas). Entram `sim/0014_pix_dict_simulado` (PX-BASE), `0015_pix_chaves` (PX-A1), `0016_pix_envios` (PX-B1) e `0017_pix_agendamentos` (PX-C2), números reservados no registro 28. O que não cabe nelas (reivindicação, cobrança, MED) recebe o próximo número livre quando o cartão for liberado (regra I-5 do P172)                                                                                  | 3.13, 3.15, 10.3                        | registro 28; mapa 2.1                   |
| A2  | Escrita é sempre `POST` (`RotaCore.metodo` aceita só `GET` e `POST`): `DELETE .../chaves/{id}` vira `POST .../chaves/{id}/exclusao`; `PUT .../agendamentos/{id}` vira `POST .../agendamentos/{id}/substituicao`; `PUT /admin/sim/dict/chaves/{valor}` vira `POST /admin/sim/dict/chaves` (o `valor` no corpo; cria ou muda)                                                                                                                       | 2.2, 4.2, 4.4, 4.5, 4.6, R5-63          | mapa PX-K0, PX-K1                       |
| A3  | Agendado: até **365 dias**; **3 tentativas, às 6h, 12h e 16h** (fuso do parceiro); sem reservar saldo                                                                                                                                                                                                                                                                                                                                             | 3.16, R5-60, R5-65, TP-58, TP-61, D5-08 | decisão 12.4                            |
| A4  | Noturno do Pix: o parceiro escolhe **20h ou 22h** (campo do parceiro na retaguarda), **sem padrão no código**. `INICIOS_NOTURNO = [19, 20, 21, 22]` (contrato do front) e o padrão 20h do SDD-04 D4-16 não valem para o Pix do Core. Parceiro com `pix` em `produtos` e sem o campo: pergunta PP-3 do mapa (recomendação: recusar a configuração)                                                                                                 | 3.16, R5-50, D5-09 (e)                  | decisão 12.5; mapa PP-3                 |
| A5  | Retaguarda sem `X-Motivo`: `400 entrada_invalida` (não `motivo_obrigatorio`)                                                                                                                                                                                                                                                                                                                                                                      | 4.3, TP-83                              | decisão P-12                            |
| A6  | Módulo com **arquivos por área**, um dono por arquivo (mapa 2.1), para as duas frentes não editarem o mesmo arquivo                                                                                                                                                                                                                                                                                                                               | 10.5                                    | mapa 2.1                                |
| A7  | Nesta fase: só o Master vinculado à conta (`X-Ator` do vínculo; sem `movimentar` ou `consultar`, `404 conta_inexistente` antes do corpo); **sem** `confirmacao` (senha e token) nas rotas novas até a T-S1, e sem BFF nem uso real antes dela; relógio de teste só em `demo`. Decisões técnicas do orquestrador (23/12, reversíveis), iguais às da TEF. A coluna "Conf." de 2.2 e os erros `confirmacao_invalida` descrevem o alvo, não esta fase | 2.2, 4.2                                | D3; mapa PP-1, PP-2, PP-6; orquestrador |

As perguntas Pix 1 e 4 a 13 do arquivo 27 e as PP-1 a PP-6 do mapa **continuam perguntas**; este ajuste não as responde.

## Fontes e precedência

Segue a ordem do `LEIA-ME.md` dos anexos: decisões do Tide no handoff e no E14/E15, depois a matriz, depois as ADRs. Os SDDs anteriores (00 a 04) já aplicaram essa ordem; onde um deles decidiu, este SDD segue. As regras de negócio do Pix vêm do PO (`regras/pix.md`, RN-PIX-xx); onde o PO marcou **verificar**, este SDD põe o valor em **configuração do parceiro** com o padrão do PO, para a conferência com a norma vigente mudar um número e não o código.

| Fonte                                                          | O que vale dela aqui                                                                                                                                                                    |
| -------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tide, 18/12 (`LEIA-ME.md`)                                     | Core em Node com TypeScript; **um BFF só** para IB web e app, com no máximo um atributo que os diferencie (`X-Canal`, SDD-00 2.1)                                                       |
| Tide, 12/12 (citado no PO, RN-PIX-90)                          | Pix Automático **não** é Pix agendado; fica fora desta rodada                                                                                                                           |
| E14, RN-20, RN-33, RN-34, RN-35, RN-38, RN-42; H14.15 (g)      | Visualizar não envia; Incluir envia, devolve e cancela agendamento; **acima da alçada vai para Aprovações**; Aprovar por linha; ninguém aprova o que iniciou; Pix na linha Transacional |
| E14, "Divergências" 9 (levantamento de 18/12)                  | Hoje o envio de Pix **não passa por alçada**; a devolução usa a constante de R$ 50.000,00. Este SDD aplica a alçada do vínculo às duas (R5-40)                                          |
| `matriz-de-permissoes.md`, seções 5.1, 5.4, 5.7 e 6            | Telas Pix e o que cada caixa libera; onde pedir senha e token; "Limite dentro do formulário"; lista `pix.*` do que o servidor recusa                                                    |
| `regras/pix.md` (PO, P49), RN-PIX-01 a RN-PIX-97 e D-01 a D-14 | Regras de negócio do Pix. Cada regra usada é citada pelo número                                                                                                                         |
| SDD-00                                                         | `operacao`, `lancamento`, `idempotencia`, `trilha`; R-01 a R-23; 6.1 (trava), 6.2 (idempotência), 7 (erros), 8 (configuração)                                                           |
| SDD-02                                                         | Catálogo (`transacional`, `limites`), `pode()`, `podeAprovar()`, `dentroDaAlcada()`                                                                                                     |
| SDD-03                                                         | Situação da conta (C-01), disponível (C-08), bloqueio (3.2, C-26 a C-29), `registrarUso` (C-17), serviço tarifável `pix-pj` (3.4), conta encerrada (C-03, C-04)                         |
| SDD-04                                                         | Limites (3.4 a 3.7, R4-40 a R4-52), fila genérica (3.9, R4-24 a R4-32b), funções para outros módulos (6.3), porta de liquidação (5.1), confirmação (D4-12)                              |
| SDD-10                                                         | `catalogoTrilha` fechado; nomes reservados `pix.chave.registrar` e `pix.chave.excluir` (8.1), confirmados aqui (8.1)                                                                    |

**Divergências com o que existe hoje, resolvidas aqui** (conferido no código em 19/12):

| Hoje (código)                                                                                                                                  | Este SDD                                                                                                                       |
| ---------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| O Pix mora todo no navegador (`apps/ib/src/demo/pix.ts`, `servicos/simulado/pix.ts`); o BFF responde `501` em `/pix/*`; o core não conhece Pix | mora no core; o BFF repassa (10)                                                                                               |
| Envio de Pix registra a transação no navegador e **não lança** no razão do core                                                                | envio é operação com lançamentos de partidas dobradas (R5-20)                                                                  |
| Envio de Pix não passa por alçada; devolução acima de R$ 50.000,00 fixos vai para Aprovações (`DevolverPixPage.tsx`, `excedeAlcada`)           | envio, agendamento e devolução seguem a **alçada do vínculo** e as faixas da conta (R5-40, SDD-04 R4-20, R4-26)                |
| `endToEndId` com ISPB `00000000` e sufixo aleatório (`demo/pix.ts`)                                                                            | ISPB do parceiro (configuração) e sufixo do core, único (R5-05)                                                                |
| Agendamento editável no lugar (`atualizarAgendamento`), recorrência só `unica`, `semanal`, `mensal`                                            | editar = cancelar e criar outro, numa transação (RN-PIX-53, R5-63); recorrências da RN-PIX-55                                  |
| Cobrança (QR) sem validade nem tipo; `status` `aberta`, `paga`, `expirada`                                                                     | QR **estático** (sem validade, vários pagamentos) e **dinâmico** (validade, um pagamento) (RN-PIX-41, RN-PIX-46, R5-70)        |
| Chave: limite de 20 só na tela (`LIMITE_CHAVES_PJ`); sem validação de posse; portabilidade é um rótulo `status: 'portabilidade'`               | limite no core (configuração), código de posse para celular e e-mail, portabilidade e reivindicação com prazos (R5-10 a R5-19) |

---

## 1. Objetivo e escopo

### Objetivo

Que **todo Pix passe pelas mesmas regras**, venha do IB web, do app, de um agendamento, de uma aprovação ou do SPI: conta que pode enviar ou receber, saldo disponível, limites Pix do período, alçada e aprovações, identificador fim a fim único, e nenhum débito em dobro. E que cada passo (consulta, pedido, aprovação, liquidação, rejeição, devolução, MED, chave) fique registrado, sem apagar nada.

### Entra

1. **Chaves Pix** da conta: CNPJ do titular, e-mail, celular e aleatória; cadastro, validação de posse (celular e e-mail), exclusão, limite por conta, portabilidade e reivindicação (entrada e saída), horário dos pedidos de chave, verificação periódica.
2. **Consulta de chave** no DICT antes de pagar, com dado mascarado e limite de consultas.
3. **Envio** por chave, por dados bancários, por QR Code (estático e dinâmico) e por Copia e Cola; **liquidação interna** (mesmo parceiro) e pelo **SPI** (simulado); estados `processando`, `liquidado`, `rejeitado`, `em_verificacao`.
4. **Recebimento** (do SPI simulado e da liquidação interna), com conciliação pelo `txid`.
5. **QR Code de cobrança** gerado pelo cliente (tela Cobrar): estático e dinâmico, com validade.
6. **Agendamento** único e **recorrente**, execução pela tarefa de agendados, cancelamento e edição.
7. **Limites Pix** aplicados (os do SDD-04, tipo `Pix`), com a **espera do aumento** (RN-PIX-61) e o horário noturno.
8. **Alçada e Aprovações** para envio, agendamento e devolução (fila do SDD-04).
9. **Devolução** pelo recebedor (total ou parcial, até 90 dias) e devolução recebida.
10. **MED**: contestação aberta pela retaguarda, bloqueio cautelar, análise, devolução ou liberação.
11. Tarifa de envio para PJ pelo tarifário do SDD-03; concorrência, idempotência, erros, trilha, testes e migração do simulado.

### Não entra (e onde fica)

| Assunto                                                                                                                         | Onde                                                                                 |
| ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Integração real com o DICT e o SPI (mensageria ISO 20022, certificados, conta PI, conciliação)                                  | SDD de integração Pix, quando a D5-01 for decidida. Aqui só as portas                |
| Pix Automático (RN-PIX-90, RN-PIX-91), Pix por aproximação (RN-PIX-47), Pix Saque e Troco (RN-PIX-48), Pix Garantido, Parcelado | fora da rodada (PO, "O que ficou fora"); o core só recusa o BR Code de saque e troco |
| Geração de cobrança com vencimento (`cobv`) pelo cliente                                                                        | SDD de cobrança; aqui só **pagar** uma `cobv` lida do QR (RN-PIX-43)                 |
| Rastreamento de cadeia do MED 2.0 entre instituições (RN-PIX-83)                                                                | v2 do MED (D5-12); aqui o core guarda os vínculos que a consulta precisa             |
| Pix em lote (planilha, CNAB)                                                                                                    | SDD de pagamentos (tipo de item `Lote`)                                              |
| Favorecidos Pix (tela "Em breve")                                                                                               | fora; os contatos do painel são derivados dos envios (R5-36)                         |
| Telas, código, migrações aplicadas, mudança em `packages/contratos`                                                             | fora deste cartão                                                                    |

---

## 2. Atores e permissões

### 2.1 Atores

| Ator                      | O que faz aqui                                                                                                                                                           | Origem                              |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------- |
| **Operador** (vínculo)    | o que a matriz dele libera (2.2), dentro da alçada dele                                                                                                                  | RN-29, RN-30, RN-33, RN-34, SDD-02  |
| **Master** (vínculo)      | tudo da conta; segue a alçada e não aprova o que iniciou                                                                                                                 | RN-20, RN-38, SDD-02 D-06           |
| **Sinergia** (retaguarda) | registra e conduz o **MED**, decide pedidos de aumento de limite Pix (SDD-04 R4-51), lê tudo com motivo; **não** envia Pix, não cadastra chave e não aprova pelo cliente | SDD-00 2.3, SDD-04 R4-55, RN-PIX-81 |
| **Sistema**               | tarefa de agendados, tarefa de pendências do SPI, expiração de cobranças e de pedidos de chave, verificação periódica de chaves, prazos do MED                           | SDD-00 (ator `sistema`)             |
| **SPI e DICT** (portas)   | resposta da liquidação, Pix recebido, devolução recebida, pedidos de portabilidade e reivindicação vindos de outro PSP, notificação de MED                               | 5.9; simulados nesta versão         |

### 2.2 Operação × caixa da matriz

Siglas do SDD-02 e do SDD-04: `tr` = `transacional`, `li` = `limites`. "Conf." = exige `confirmacao` (senha e token, SDD-01 R-29). A coluna "Exige" é o que a rota declara em `rotasCoreV1.exige` (SDD-02 R-07). Todas as rotas têm o prefixo `/core/v1/contas/{conta}/pix`. **Nesta fase (ajuste A7):** as colunas "Exige" e "Conf." são o alvo; até as permissões detalhadas (D3) e a T-S1, toda rota confere só o Master vinculado à conta e nenhuma pede `confirmacao`.

| Operação                                                                     | Rota (seção 4)                                                                        | Exige                                                           | Conf.                                                 | Origem                                                           |
| ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- | --------------------------------------------------------------- | ----------------------------------------------------- | ---------------------------------------------------------------- |
| Painel Pix, extrato Pix, detalhe, comprovante                                | `GET .../painel`, `GET .../transacoes`, `GET .../transacoes/{id}`                     | `tr.visualizar`                                                 | —                                                     | matriz 5.1 (Painel, Extrato Pix), RN-33                          |
| Listar chaves                                                                | `GET .../chaves`                                                                      | `tr.visualizar`                                                 | —                                                     | matriz 5.1 (Minhas chaves, leitura)                              |
| Cadastrar chave, confirmar posse, pedir portabilidade ou reivindicação       | `POST .../chaves`, `POST .../chaves/{id}/posse`, `POST .../chaves/{id}/reivindicacao` | `tr.incluir`                                                    | **sim** no cadastro e no pedido; não na posse (R5-12) | matriz 5.1 ("Cadastro com senha e token")                        |
| Excluir chave, cancelar portabilidade                                        | `POST .../chaves/{id}/exclusao`, `POST .../chaves/{id}/cancelamento`                  | `tr.incluir`                                                    | não                                                   | matriz 5.1 ("excluir só confirma")                               |
| Responder pedido de outro PSP sobre chave desta conta (confirmar ou recusar) | `POST .../chaves/{id}/resposta`                                                       | `tr.incluir`                                                    | sim                                                   | RN-PIX-16, RN-PIX-17; D5-07                                      |
| Consultar chave (antes de pagar), ler QR Code ou Copia e Cola                | `POST .../consultas`                                                                  | `tr.incluir`                                                    | —                                                     | matriz 5.1 (Pagar e Ler QR são telas de ação)                    |
| Enviar Pix (imediato, agendado ou recorrente)                                | `POST .../envios`, `POST .../agendamentos`                                            | `tr.incluir`                                                    | **sim**                                               | matriz 5.1 ("Confirmar Pix", "Confirmar agendamento"), RN-PIX-33 |
| Editar agendamento                                                           | `POST .../agendamentos/{id}/substituicao`                                             | `tr.incluir`                                                    | **sim**                                               | matriz 5.1 ("Agendar e editar com senha e token")                |
| Cancelar agendamento (inteiro ou uma ocorrência)                             | `POST .../agendamentos/{id}/cancelamento`                                             | `tr.incluir`                                                    | não                                                   | RN-34, matriz 5.1; SDD-04 D4-12                                  |
| Gerar QR Code de cobrança, remover                                           | `POST .../cobrancas`, `POST .../cobrancas/{id}/remocao`                               | `tr.incluir`                                                    | não                                                   | matriz 5.1 ("Cobrar: sem senha hoje")                            |
| Listar cobranças                                                             | `GET .../cobrancas`                                                                   | `tr.visualizar`                                                 | —                                                     | matriz 5.1                                                       |
| Ver quanto ainda se pode devolver                                            | `GET .../transacoes/{id}/devolucao`                                                   | `tr.visualizar`                                                 | —                                                     | matriz 5.1 (Extrato Pix, link "Devolver")                        |
| Devolver Pix recebido                                                        | `POST .../transacoes/{id}/devolucoes`                                                 | `tr.incluir`                                                    | **sim**                                               | matriz 5.1 ("Devolver: senha e token; passa por alçada")         |
| Pedir devolução ao recebedor (pagador) e relatar fraude                      | `POST .../transacoes/{id}/contestacoes`                                               | `tr.incluir`                                                    | sim                                                   | RN-PIX-73, RN-PIX-81                                             |
| Responder a MED como recebedor (justificativa)                               | `POST .../meds/{id}/defesa`                                                           | `tr.incluir`                                                    | não                                                   | RN-PIX-84                                                        |
| Ver limite disponível dentro do formulário                                   | `GET /core/v1/contas/{conta}/limites/verificacao?tipo=Pix`                            | `alguma`: `li.visualizar` **ou** `tr.incluir`                   | —                                                     | SDD-04 2.2, matriz 5.2                                           |
| Ajustar limite Pix, início do noturno                                        | rotas de limites do SDD-04                                                            | `li.alterar`                                                    | sim                                                   | SDD-04 R4-46; espera do aumento em R5-53                         |
| Aprovar ou reprovar item Pix na fila                                         | rotas de aprovações do SDD-04                                                         | `aprovarAlguma`; por item `podeAprovar()` (área `transacional`) | sim                                                   | RN-35, matriz 5.7 (aba Transferências e pagamentos inclui Pix)   |
| Registrar MED, decidir análise, liberar ou devolver valor bloqueado          | `/core/v1/admin/pix/meds...`                                                          | retaguarda, `X-Motivo`                                          | —                                                     | RN-PIX-81 a RN-PIX-85; D5-11                                     |

Regras de avaliação e de registro de recusa: SDD-02 R-07 a R-10 e R-22. Visualizar sem Incluir lê painel, chaves, QR Codes gerados e extrato, e **nenhuma** escrita passa (E14 H14.15 a e b; matriz seção 7): o core responde `403 sem_permissao` e grava `seguranca.recusa`.

---

## 3. Modelo de dados no Supabase/PostgreSQL

Valem P1 a P8 e P3a do SDD-00 e a seção 3 do SDD-04: esquema `core`, papel `core_app` sem `DELETE`, política `core_app_tudo` em toda tabela nova até o SDD-01 trocá-la pela de `parceiro_id`, ids `text`, `timestamptz` em UTC, **dinheiro em `bigint` centavos**, **nada é apagado** (correção por novo registro). Onde uma tabela recebe `UPDATE`, ele é **só de colunas de estado** listadas em 3.15, sempre com uma linha de evento e uma de trilha na mesma transação.

```mermaid
erDiagram
  CONTA ||--o{ PIX_CHAVE : "chaves"
  PIX_CHAVE ||--o{ PIX_CHAVE_EVENTO : "historia"
  PIX_CHAVE ||--o{ PIX_POSSE : "codigos"
  PIX_POSSE ||--o{ PIX_POSSE_TENTATIVA : "tentativas"
  PIX_CHAVE ||--o{ PIX_REIVINDICACAO : "portabilidade e reivindicacao"
  CONTA ||--o{ PIX_CONSULTA : "consultas"
  CONTA ||--o{ PIX_ENVIO : "envios"
  PIX_ENVIO }o--o| PIX_CONSULTA : "destino resolvido"
  PIX_ENVIO ||--o{ PIX_ENVIO_EVENTO : "historia"
  PIX_ENVIO }o--o| OPERACAO : "debito"
  PIX_ENVIO }o--o| APROVACAO : "fila (SDD-04)"
  CONTA ||--o{ PIX_RECEBIMENTO : "recebidos"
  PIX_RECEBIMENTO }o--o| PIX_COBRANCA : "txid"
  PIX_ENVIO }o--o| PIX_RECEBIMENTO : "devolucao de"
  CONTA ||--o{ PIX_COBRANCA : "QR gerados"
  CONTA ||--o{ PIX_AGENDAMENTO : "agendados"
  PIX_AGENDAMENTO ||--o{ PIX_ENVIO : "ocorrencias"
  PIX_AGENDAMENTO ||--o{ PIX_AGENDAMENTO_EVENTO : "historia"
  PIX_RECEBIMENTO ||--o{ PIX_MED : "contestacoes"
  PIX_MED ||--o{ PIX_MED_EVENTO : "historia"
  PIX_MED }o--o| BLOQUEIO : "cautelar (SDD-03)"
```

### 3.1 `core.pix_chave`

Uma linha por **chave nesta conta** (cada cadastro, portabilidade ou reivindicação de entrada cria uma linha; a mesma chave excluída e cadastrada de novo é outra linha).

| Coluna            | Tipo          | Regra                                                                                                                                                                                 |
| ----------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`              | `text`        | PK; `randomUUID()`                                                                                                                                                                    |
| `parceiro_id`     | `text`        | `NOT NULL` (P5)                                                                                                                                                                       |
| `conta_id`        | `text`        | `NOT NULL`; FK composta (`conta_id`, `parceiro_id`) → `conta(id, parceiro_id)`                                                                                                        |
| `tipo`            | `text`        | `NOT NULL`, `CHECK (tipo IN ('cnpj','email','celular','aleatoria'))`. **Sem `cpf`**: o titular da conta é sempre uma empresa com CNPJ (SDD-01 3.3; RN-PIX-11; `TIPOS_CADASTRO` do IB) |
| `valor`           | `text`        | `NOT NULL`; **normalizado** (R5-11): CNPJ só dígitos; celular `+55` + 11 dígitos; e-mail em minúsculas, sem espaços; aleatória em minúsculas                                          |
| `origem`          | `text`        | `NOT NULL`, `CHECK (origem IN ('cadastro','portabilidade','reivindicacao','migracao','semente'))`                                                                                     |
| `situacao`        | `text`        | `NOT NULL`, `CHECK (situacao IN ('aguardando_posse','registrando','aguardando_doador','ativa','excluida','transferida','cancelada','expirada','recusada'))` (máquina em 5)            |
| `situacao_em`     | `timestamptz` | `NOT NULL DEFAULT now()`                                                                                                                                                              |
| `motivo_situacao` | `text`        | nulo; código (`posse_expirada`, `dict_recusou`, `portabilidade_saida`, `reivindicacao_perdida`, `conta_encerrada`, `verificacao_periodica`...)                                        |
| `dict_id`         | `text`        | nulo; identificador da chave no DICT, quando registrada                                                                                                                               |
| `criada_por`      | `text`        | `NOT NULL`; `vinculo:<id>`, `sistema`                                                                                                                                                 |
| `criada_em`       | `timestamptz` | `NOT NULL DEFAULT now()`                                                                                                                                                              |
| `versao`          | `integer`     | `NOT NULL DEFAULT 0`                                                                                                                                                                  |

Índices: (`conta_id`, `situacao`); **UQ parcial** (`valor`) `WHERE situacao IN ('aguardando_posse','registrando','aguardando_doador','ativa')` (no core, uma chave viva só existe em uma conta de **qualquer** parceiro: RN-PIX-13; o DICT é a fonte da verdade fora do core, e este índice é a rede de segurança dentro dele). (`parceiro_id`, `situacao`, `situacao_em`) parcial `WHERE situacao IN ('aguardando_posse','registrando','aguardando_doador')` para as tarefas.

### 3.2 `core.pix_chave_evento` (só inclusão)

| Coluna        | Tipo          | Regra                                                    |
| ------------- | ------------- | -------------------------------------------------------- |
| `chave_id`    | `text`        | PK parte 1; FK → `pix_chave(id)`                         |
| `versao`      | `integer`     | PK parte 2; igual a `pix_chave.versao` depois da mudança |
| `parceiro_id` | `text`        | `NOT NULL`                                               |
| `situacao`    | `text`        | `NOT NULL`; a situação nova                              |
| `motivo`      | `text`        | nulo                                                     |
| `ator_tipo`   | `text`        | `NOT NULL`: `vinculo`, `operador`, `sistema`, `dict`     |
| `ator_id`     | `text`        | `NOT NULL`                                               |
| `em`          | `timestamptz` | `NOT NULL DEFAULT now()`                                 |

### 3.3 `core.pix_posse` e `core.pix_posse_tentativa` (só inclusão)

Código de validação de posse de celular e e-mail (RN-PIX-14). Pedir um código novo grava outra linha; a mais recente é a que vale.

`core.pix_posse`:

| Coluna        | Tipo          | Regra                                                                                                   |
| ------------- | ------------- | ------------------------------------------------------------------------------------------------------- |
| `id`          | `text`        | PK                                                                                                      |
| `parceiro_id` | `text`        | `NOT NULL`                                                                                              |
| `chave_id`    | `text`        | `NOT NULL`; FK → `pix_chave(id)`                                                                        |
| `codigo_hash` | `text`        | `NOT NULL`; HMAC-SHA-256 do código com o segredo `CORE_SEGREDO_POSSE` (o código aberto nunca é gravado) |
| `expira_em`   | `timestamptz` | `NOT NULL`; `criado_em + pix.posse.validadeMinutos` (D5-04)                                             |
| `criado_em`   | `timestamptz` | `NOT NULL DEFAULT now()`                                                                                |

`core.pix_posse_tentativa`: (`posse_id` FK, `numero` smallint) PK; `parceiro_id`; `acertou boolean NOT NULL`; `em timestamptz`. A PK impede contar a mesma tentativa duas vezes.

### 3.4 `core.pix_reivindicacao`

Portabilidade e reivindicação de posse, **nos dois sentidos** (RN-PIX-16, RN-PIX-17). Uma linha por processo aberto no DICT.

| Coluna            | Tipo          | Regra                                                                                                                               |
| ----------------- | ------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `id`              | `text`        | PK                                                                                                                                  |
| `parceiro_id`     | `text`        | `NOT NULL`                                                                                                                          |
| `chave_id`        | `text`        | `NOT NULL`; FK → `pix_chave(id)` (a linha desta conta: a que entra, ou a que pode sair)                                             |
| `tipo`            | `text`        | `NOT NULL`, `CHECK (tipo IN ('portabilidade','reivindicacao'))`                                                                     |
| `sentido`         | `text`        | `NOT NULL`, `CHECK (sentido IN ('entrada','saida'))`; entrada = esta conta pede a chave; saída = outro PSP pede a chave desta conta |
| `dict_processo`   | `text`        | `NOT NULL`; id do processo no DICT; UQ (`parceiro_id`, `dict_processo`)                                                             |
| `situacao`        | `text`        | `NOT NULL`, `CHECK (situacao IN ('aberta','aguardando_confirmacao','confirmada','concluida','recusada','cancelada','expirada'))`    |
| `prazo_resposta`  | `timestamptz` | `NOT NULL`; abertura + `pix.chaves.prazoRespostaDias` (padrão 7, RN-PIX-16 e RN-PIX-17)                                             |
| `prazo_conclusao` | `timestamptz` | nulo; só reivindicação: abertura + `pix.chaves.prazoReivindicacaoDias` (padrão 30, RN-PIX-16)                                       |
| `situacao_em`     | `timestamptz` | `NOT NULL DEFAULT now()`                                                                                                            |
| `aberta_em`       | `timestamptz` | `NOT NULL DEFAULT now()`                                                                                                            |
| `versao`          | `integer`     | `NOT NULL DEFAULT 0`                                                                                                                |

Cada mudança grava `pix_chave_evento` da chave ligada (com `motivo = 'reivindicacao:<situacao>'`). Índice parcial (`parceiro_id`, `prazo_resposta`) `WHERE situacao IN ('aberta','aguardando_confirmacao')`.

### 3.5 `core.pix_consulta` (só inclusão)

Cada consulta de chave ou leitura de QR Code que o cliente fez antes de pagar. Serve a três coisas: o **destino resolvido** que o envio usa (o cliente confirma exatamente o que viu, RN-PIX-32), o **limite de consultas** (RN-PIX-21) e a **prova** num MED.

| Coluna        | Tipo          | Regra                                                                                                                                                                                |
| ------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `id`          | `text`        | PK                                                                                                                                                                                   |
| `parceiro_id` | `text`        | `NOT NULL`                                                                                                                                                                           |
| `conta_id`    | `text`        | `NOT NULL`; FK composta                                                                                                                                                              |
| `vinculo_id`  | `text`        | `NOT NULL`; quem consultou                                                                                                                                                           |
| `via`         | `text`        | `NOT NULL`, `CHECK (via IN ('chave','codigo'))`                                                                                                                                      |
| `chave_tipo`  | `text`        | nulo; tipo da chave consultada (ou a do QR)                                                                                                                                          |
| `chave_valor` | `text`        | nulo; normalizada. **Dado pessoal** (8.2)                                                                                                                                            |
| `resultado`   | `text`        | `NOT NULL`, `CHECK (resultado IN ('achou','nao_achou','codigo_invalido','cobranca_indisponivel','modalidade_nao_aceita'))`                                                           |
| `destino`     | `jsonb`       | nulo; destino resolvido: `ispb`, `instituicao`, `agencia`, `numero`, `tipoConta`, `nome`, `documento` (aberto, só aqui e em `pix_envio`), `contaId` quando é conta do mesmo parceiro |
| `codigo`      | `jsonb`       | nulo; só `via = 'codigo'`: tipo (`estatico`, `dinamico`), `txid`, `valorCentavos` (nulo = livre), `cobrancaId` remoto, `vencimento`, `url` do payload dinâmico                       |
| `criada_em`   | `timestamptz` | `NOT NULL DEFAULT now()`                                                                                                                                                             |

Índice: (`vinculo_id`, `criada_em` desc) para o limite de consultas. A consulta **vale** por `pix.consultaValidadeMinutos` (padrão 15) para um envio (R5-31).

### 3.6 `core.pix_envio`

Uma linha por **ordem de pagamento** que sai de uma conta: pagamento (imediato, ocorrência de agendamento, aprovado da fila) ou **devolução** de um Pix recebido. Pedido recusado na entrada (`400`, `403`, `422`) **não** cria linha (fica na idempotência e na trilha, como no SDD-04 3.1).

| Coluna                     | Tipo          | Regra                                                                                                                                                               |
| -------------------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`                       | `text`        | PK; `randomUUID()`                                                                                                                                                  |
| `parceiro_id`              | `text`        | `NOT NULL`                                                                                                                                                          |
| `conta_id`                 | `text`        | `NOT NULL`; FK composta; conta do **pagador**                                                                                                                       |
| `finalidade`               | `text`        | `NOT NULL`, `CHECK (finalidade IN ('pagamento','devolucao'))`                                                                                                       |
| `iniciacao`                | `text`        | `NOT NULL`, `CHECK (iniciacao IN ('chave','dados_bancarios','qr_estatico','qr_dinamico','copia_e_cola','agendamento','devolucao'))` (RN-PIX-30)                     |
| `end_to_end_id`            | `text`        | `NOT NULL`, UQ; 32 caracteres; gerado na criação (R5-05). Devolução começa com `D` (RN-PIX-70)                                                                      |
| `consulta_id`              | `text`        | nulo; FK → `pix_consulta(id)`; obrigatório em `chave`, `qr_*` e `copia_e_cola`                                                                                      |
| `destino_ispb`             | `text`        | `NOT NULL`, 8 dígitos                                                                                                                                               |
| `destino_instituicao`      | `text`        | `NOT NULL`; nome mostrado                                                                                                                                           |
| `destino_agencia`          | `text`        | `NOT NULL`                                                                                                                                                          |
| `destino_numero`           | `text`        | `NOT NULL`                                                                                                                                                          |
| `destino_tipo_conta`       | `text`        | `NOT NULL`, `CHECK (destino_tipo_conta IN ('corrente','poupanca','pagamento'))` (CACC, SVGS, TRAN; SLRY não é destino de envio, RN-PIX-31)                          |
| `destino_nome`             | `text`        | `NOT NULL`                                                                                                                                                          |
| `destino_documento`        | `text`        | `NOT NULL`; só dígitos (11 ou 14). **Dado pessoal** (8.2)                                                                                                           |
| `destino_pessoa`           | `text`        | `NOT NULL`, `CHECK (destino_pessoa IN ('pf','pj'))`; derivado do documento; escolhe o limite                                                                        |
| `destino_chave`            | `text`        | nulo; chave usada, normalizada (comprovante, RN-PIX-37)                                                                                                             |
| `destino_conta_id`         | `text`        | nulo; **só liquidação interna**: a conta do core que recebe (mesmo parceiro). FK composta                                                                           |
| `liquidacao`               | `text`        | `NOT NULL`, `CHECK (liquidacao IN ('interna','spi'))` (R5-22)                                                                                                       |
| `valor_centavos`           | `bigint`      | `NOT NULL`, `CHECK (valor_centavos > 0)`                                                                                                                            |
| `mensagem`                 | `text`        | nulo; até 140 caracteres (RN-PIX-35)                                                                                                                                |
| `txid`                     | `text`        | nulo; do QR (até 35 no dinâmico, 25 no estático)                                                                                                                    |
| `data_efetivacao`          | `date`        | `NOT NULL`; dia em que o dinheiro sai, no fuso do parceiro                                                                                                          |
| `agendamento_id`           | `text`        | nulo; FK → `pix_agendamento(id)`                                                                                                                                    |
| `ocorrencia`               | `date`        | nulo; data prevista da ocorrência; UQ parcial (`agendamento_id`, `ocorrencia`) onde não nulo (uma execução por ocorrência)                                          |
| `devolucao_de`             | `text`        | nulo; FK → `pix_recebimento(id)`; obrigatório quando `finalidade = 'devolucao'`                                                                                     |
| `motivo_devolucao`         | `text`        | nulo; código (`MD06`, `BE08`, `FR01`, `SL02`, a conferir, RN-PIX-71) e texto do cliente                                                                             |
| `situacao`                 | `text`        | `NOT NULL`, `CHECK (situacao IN ('aguardando_aprovacao','processando','liquidado','rejeitado','em_verificacao','reprovado','cancelado','expirado'))` (máquina em 5) |
| `situacao_em`              | `timestamptz` | `NOT NULL DEFAULT now()`                                                                                                                                            |
| `motivo_situacao`          | `text`        | nulo; código de rejeição do SPI (`AC03`, `AC06`, `AM02`... a conferir, RN-PIX-38) traduzido em 7, motivo de reprovação, `saldo_insuficiente` etc.                   |
| `operacao_id`              | `text`        | nulo; FK → `operacao(id)`; a operação do débito                                                                                                                     |
| `rejeicao_operacao_id`     | `text`        | nulo; FK → `operacao(id)`; o estorno do débito na rejeição                                                                                                          |
| `tarifa_prevista_centavos` | `bigint`      | `NOT NULL DEFAULT 0`; a tarifa mostrada antes da confirmação (RN-PIX-07, R5-26)                                                                                     |
| `aprovacao_id`             | `text`        | nulo; FK → `aprovacao(id)` (SDD-04 3.9)                                                                                                                             |
| `iniciado_por`             | `text`        | `NOT NULL`; `vinculo:<id>` ou `sistema`                                                                                                                             |
| `canal_origem`             | `text`        | nulo; `web` ou `app`                                                                                                                                                |
| `ip`, `dispositivo`        | `text`        | nulo; do BFF (RN-PIX-95)                                                                                                                                            |
| `criado_em`                | `timestamptz` | `NOT NULL DEFAULT now()`                                                                                                                                            |
| `versao`                   | `integer`     | `NOT NULL DEFAULT 0`                                                                                                                                                |

Índices: (`conta_id`, `criado_em` desc) para o extrato Pix; (`parceiro_id`, `situacao`, `situacao_em`) parcial `WHERE situacao IN ('processando','em_verificacao')` para a tarefa de pendências do SPI; (`devolucao_de`) parcial onde não nulo; (`aprovacao_id`) e (`operacao_id`) únicos parciais onde não nulos.

`CHECK`s: `(liquidacao = 'interna') = (destino_conta_id IS NOT NULL)`; `(finalidade = 'devolucao') = (devolucao_de IS NOT NULL)`; `(situacao IN ('processando','liquidado','rejeitado','em_verificacao')) = (operacao_id IS NOT NULL)`; `(situacao = 'rejeitado') = (rejeicao_operacao_id IS NOT NULL)`; `conta_id <> destino_conta_id`.

### 3.7 `core.pix_envio_evento` (só inclusão)

Mesmo formato de `transferencia_evento` (SDD-04 3.2): (`envio_id`, `versao`) PK, `parceiro_id`, `situacao`, `motivo`, `ator_tipo` (`vinculo`, `operador`, `sistema`, `spi`), `ator_id`, `tentativa` (nulo), `em`.

### 3.8 `core.pix_recebimento`

Uma linha por Pix **creditado** (ou recusado) numa conta do core: vindo do SPI, de uma liquidação interna, ou uma **devolução** de um envio desta conta.

| Coluna                                                                                     | Tipo          | Regra                                                                                                                                |
| ------------------------------------------------------------------------------------------ | ------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `id`                                                                                       | `text`        | PK                                                                                                                                   |
| `parceiro_id`                                                                              | `text`        | `NOT NULL`                                                                                                                           |
| `conta_id`                                                                                 | `text`        | `NOT NULL`; FK composta; conta do **recebedor**                                                                                      |
| `end_to_end_id`                                                                            | `text`        | `NOT NULL`; UQ (`parceiro_id`, `end_to_end_id`): o mesmo Pix nunca credita duas vezes no mesmo parceiro (idempotência natural)       |
| `natureza`                                                                                 | `text`        | `NOT NULL`, `CHECK (natureza IN ('pagamento','devolucao'))`                                                                          |
| `origem`                                                                                   | `text`        | `NOT NULL`, `CHECK (origem IN ('interna','spi'))`                                                                                    |
| `envio_interno_id`                                                                         | `text`        | nulo; FK → `pix_envio(id)`; preenchido na liquidação interna                                                                         |
| `devolucao_de_envio`                                                                       | `text`        | nulo; FK → `pix_envio(id)`; quando é devolução de um envio **desta** conta                                                           |
| `pagador_ispb`, `pagador_instituicao`, `pagador_agencia`, `pagador_numero`, `pagador_nome` | `text`        | `NOT NULL` (agência e número podem vir vazios do SPI: `''`)                                                                          |
| `pagador_documento`                                                                        | `text`        | `NOT NULL`; só dígitos. **Dado pessoal**                                                                                             |
| `chave_id`                                                                                 | `text`        | nulo; FK → `pix_chave(id)`; a chave desta conta usada pelo pagador                                                                   |
| `txid`                                                                                     | `text`        | nulo                                                                                                                                 |
| `cobranca_id`                                                                              | `text`        | nulo; FK → `pix_cobranca(id)` (conciliação, RN-PIX-45); UQ parcial (`cobranca_id`) `WHERE cobranca_unica` (QR dinâmico paga uma vez) |
| `cobranca_unica`                                                                           | `boolean`     | `NOT NULL DEFAULT false`; cópia do tipo da cobrança no momento (dinâmica = `true`)                                                   |
| `valor_centavos`                                                                           | `bigint`      | `NOT NULL`, `CHECK (valor_centavos > 0)`                                                                                             |
| `mensagem`                                                                                 | `text`        | nulo; até 140                                                                                                                        |
| `situacao`                                                                                 | `text`        | `NOT NULL`, `CHECK (situacao IN ('creditado','recusado'))`                                                                           |
| `motivo_recusa`                                                                            | `text`        | nulo; `conta_encerrada`, `conta_inexistente`, `tipo_conta`, `documento` (R5-46)                                                      |
| `operacao_id`                                                                              | `text`        | nulo; FK → `operacao(id)`; `(situacao = 'creditado') = (operacao_id IS NOT NULL)`                                                    |
| `liquidado_em`                                                                             | `timestamptz` | `NOT NULL`; hora da liquidação informada pelo SPI (ou a da operação interna); conta o prazo da devolução                             |
| `criado_em`                                                                                | `timestamptz` | `NOT NULL DEFAULT now()`                                                                                                             |

Índices: (`conta_id`, `criado_em` desc); (`devolucao_de_envio`) parcial; (`cobranca_id`) parcial. Sem `UPDATE`: recebimento não muda. Quanto ainda se pode devolver é **calculado** (R5-82).

### 3.9 `core.pix_cobranca`

QR Code gerado pelo cliente (tela Cobrar).

| Coluna           | Tipo          | Regra                                                                                                                   |
| ---------------- | ------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `id`             | `text`        | PK                                                                                                                      |
| `parceiro_id`    | `text`        | `NOT NULL`                                                                                                              |
| `conta_id`       | `text`        | `NOT NULL`; FK composta                                                                                                 |
| `chave_id`       | `text`        | `NOT NULL`; FK → `pix_chave(id)`; chave `ativa` na criação                                                              |
| `tipo`           | `text`        | `NOT NULL`, `CHECK (tipo IN ('estatico','dinamico'))`                                                                   |
| `valor_centavos` | `bigint`      | nulo = valor livre (só estático); `CHECK (valor_centavos IS NULL OR valor_centavos > 0)`; dinâmico exige valor          |
| `descricao`      | `text`        | nulo; até 140                                                                                                           |
| `txid`           | `text`        | `NOT NULL`; UQ (`parceiro_id`, `txid`); estático 1 a 25 alfanuméricos ou `***`; dinâmico 26 a 35 (RN-PIX-41, RN-PIX-42) |
| `payload`        | `text`        | `NOT NULL`; o BR Code completo (Copia e Cola), até 512                                                                  |
| `expira_em`      | `timestamptz` | nulo **só** no estático; dinâmico = criação + validade (RN-PIX-46)                                                      |
| `situacao`       | `text`        | `NOT NULL DEFAULT 'ativa'`, `CHECK (situacao IN ('ativa','removida'))`; `concluida` e `expirada` são derivadas (R5-72)  |
| `situacao_em`    | `timestamptz` | `NOT NULL DEFAULT now()`                                                                                                |
| `criada_por`     | `text`        | `NOT NULL`                                                                                                              |
| `criada_em`      | `timestamptz` | `NOT NULL DEFAULT now()`                                                                                                |

`CHECK (tipo = 'estatico' OR (valor_centavos IS NOT NULL AND expira_em IS NOT NULL))`. Índice (`conta_id`, `criada_em` desc).

### 3.10 `core.pix_agendamento` e `core.pix_agendamento_evento`

Um agendamento único ou recorrente. Cada execução cria um `pix_envio` com `agendamento_id` e `ocorrencia`.

| Coluna            | Tipo          | Regra                                                                                                                                                                        |
| ----------------- | ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`              | `text`        | PK                                                                                                                                                                           |
| `parceiro_id`     | `text`        | `NOT NULL`                                                                                                                                                                   |
| `conta_id`        | `text`        | `NOT NULL`; FK composta                                                                                                                                                      |
| `destino_*`       | `text`        | os mesmos de `pix_envio` (ispb, instituição, agência, número, tipo de conta, nome, documento, pessoa, chave, `destino_conta_id`): o destino **resolvido no ato** (RN-PIX-52) |
| `consulta_id`     | `text`        | nulo; consulta usada no ato                                                                                                                                                  |
| `valor_centavos`  | `bigint`      | `NOT NULL`, `> 0`; valor de cada ocorrência                                                                                                                                  |
| `mensagem`        | `text`        | nulo                                                                                                                                                                         |
| `primeira_data`   | `date`        | `NOT NULL`; a partir de amanhã (R5-60)                                                                                                                                       |
| `recorrencia`     | `text`        | `NOT NULL`, `CHECK (recorrencia IN ('unica','semanal','quinzenal','mensal','bimestral','trimestral','semestral','anual'))` (RN-PIX-55)                                       |
| `ate`             | `date`        | nulo; data final (inclusive)                                                                                                                                                 |
| `ocorrencias_max` | `smallint`    | nulo; número de ocorrências; `CHECK (recorrencia <> 'unica' OR (ate IS NULL AND ocorrencias_max IS NULL))`; `CHECK (ate IS NULL OR ocorrencias_max IS NULL)`                 |
| `dia_do_mes`      | `smallint`    | nulo; 1 a 31; recorrências mensais e maiores (dia 31 em mês curto = último dia, RN-PIX-55)                                                                                   |
| `situacao`        | `text`        | `NOT NULL`, `CHECK (situacao IN ('aguardando_aprovacao','ativo','encerrado','cancelado','reprovado','expirado','substituido'))`                                              |
| `situacao_em`     | `timestamptz` | `NOT NULL DEFAULT now()`                                                                                                                                                     |
| `substitui`       | `text`        | nulo; FK → `pix_agendamento(id)`: o agendamento que esta edição trocou (R5-63)                                                                                               |
| `aprovacao_id`    | `text`        | nulo; FK → `aprovacao(id)`                                                                                                                                                   |
| `iniciado_por`    | `text`        | `NOT NULL`                                                                                                                                                                   |
| `criado_em`       | `timestamptz` | `NOT NULL DEFAULT now()`                                                                                                                                                     |
| `versao`          | `integer`     | `NOT NULL DEFAULT 0`                                                                                                                                                         |

`core.pix_agendamento_evento` (só inclusão): (`agendamento_id`, `versao`) PK, `parceiro_id`, `situacao`, `ocorrencia` (nula, ou a data afetada: ocorrência pulada, não realizada, cancelada), `motivo`, `ator_tipo`, `ator_id`, `em`. **Cancelar uma ocorrência só** grava um evento `ocorrencia_cancelada` com a data; o agendamento continua `ativo` (R5-64).

As **próximas ocorrências** não são gravadas: são calculadas pela regra (`proximasOcorrencias(agendamento, de, ate)`), menos as que já têm `pix_envio` e as canceladas por evento.

### 3.11 `core.pix_med` e `core.pix_med_evento`

Uma contestação do MED (RN-PIX-80 a RN-PIX-85), dos dois lados.

| Coluna                      | Tipo          | Regra                                                                                                                                                                  |
| --------------------------- | ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`                        | `text`        | PK                                                                                                                                                                     |
| `parceiro_id`               | `text`        | `NOT NULL`                                                                                                                                                             |
| `lado`                      | `text`        | `NOT NULL`, `CHECK (lado IN ('pagador','recebedor'))`; pagador = nosso cliente foi vítima; recebedor = nosso cliente recebeu o Pix contestado                          |
| `conta_id`                  | `text`        | `NOT NULL`; FK composta                                                                                                                                                |
| `envio_id`                  | `text`        | nulo; FK → `pix_envio(id)`; lado pagador                                                                                                                               |
| `recebimento_id`            | `text`        | nulo; FK → `pix_recebimento(id)`; lado recebedor. `CHECK ((lado = 'pagador') = (envio_id IS NOT NULL))`, `CHECK ((lado = 'recebedor') = (recebimento_id IS NOT NULL))` |
| `end_to_end_id`             | `text`        | `NOT NULL`; o Pix original                                                                                                                                             |
| `tipo`                      | `text`        | `NOT NULL`, `CHECK (tipo IN ('fraude','falha_operacional'))` (RN-PIX-80)                                                                                               |
| `dict_notificacao`          | `text`        | nulo; id da notificação de infração no DICT; UQ (`parceiro_id`, `dict_notificacao`) onde não nulo                                                                      |
| `situacao`                  | `text`        | `NOT NULL`, `CHECK (situacao IN ('registrada','notificada','bloqueio_cautelar','em_analise','devolvida','devolvida_parcial','liberada','recusada','cancelada'))`       |
| `valor_contestado_centavos` | `bigint`      | `NOT NULL`, `> 0`; até o valor original                                                                                                                                |
| `bloqueio_id`               | `text`        | nulo; FK → `bloqueio(id)` (SDD-03 3.2), tipo `cautelar_pix` (3.13)                                                                                                     |
| `devolucao_envio_id`        | `text`        | nulo; FK → `pix_envio(id)`; a devolução feita pelo MED (lado recebedor)                                                                                                |
| `prazo_analise`             | `timestamptz` | nulo; `pix.med.prazoAnaliseHoras` (D5-11)                                                                                                                              |
| `relato`                    | `text`        | nulo; relato do cliente (lado pagador) ou defesa (lado recebedor); até 2.000. **Dado sensível** (8.2)                                                                  |
| `situacao_em`               | `timestamptz` | `NOT NULL DEFAULT now()`                                                                                                                                               |
| `criado_por`                | `text`        | `NOT NULL`; `operador:<id>`, `vinculo:<id>` (pedido do cliente) ou `dict`                                                                                              |
| `criado_em`                 | `timestamptz` | `NOT NULL DEFAULT now()`                                                                                                                                               |
| `versao`                    | `integer`     | `NOT NULL DEFAULT 0`                                                                                                                                                   |

`core.pix_med_evento` (só inclusão): (`med_id`, `versao`) PK, `parceiro_id`, `situacao`, `motivo`, `ator_tipo`, `ator_id`, `em`.

### 3.12 DICT e SPI simulados (só nos ambientes `dev`, `demo` e testes)

As portas (5.9) têm uma implementação **simulada** dentro do core, com dados próprios. Ela é trocada pela real sem mudar as tabelas acima.

`core.sim_dict_chave` (dado de **plataforma**, sem `parceiro_id`; só a implementação simulada lê e grava):

| Coluna                                                 | Tipo          | Regra                                                                                                                                                                     |
| ------------------------------------------------------ | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `valor`                                                | `text`        | PK; chave normalizada                                                                                                                                                     |
| `tipo`                                                 | `text`        | `NOT NULL`                                                                                                                                                                |
| `ispb`                                                 | `text`        | `NOT NULL`; ISPB do PSP dono (um parceiro do core, ou um banco fictício externo)                                                                                          |
| `instituicao`                                          | `text`        | `NOT NULL`                                                                                                                                                                |
| `agencia`, `numero`, `tipo_conta`, `nome`, `documento` | `text`        | `NOT NULL`                                                                                                                                                                |
| `parceiro_id`, `conta_id`                              | `text`        | nulo; preenchidos quando a chave é de uma conta do core                                                                                                                   |
| `comportamento`                                        | `text`        | `NOT NULL DEFAULT 'aceita'`, `CHECK (comportamento IN ('aceita','rejeita','sem_resposta','lenta'))`: o que o SPI simulado faz com um Pix para ela (testes e demonstração) |
| `motivo_rejeicao`                                      | `text`        | nulo; código usado quando `comportamento = 'rejeita'`                                                                                                                     |
| `ativa`                                                | `boolean`     | `NOT NULL DEFAULT true`                                                                                                                                                   |
| `atualizada_em`                                        | `timestamptz` | `NOT NULL DEFAULT now()`                                                                                                                                                  |

Esta é a única tabela do Pix com `UPDATE` e `DELETE` lógico livre (`ativa`): é um **dublê** de sistema externo, não dado de cliente, e nunca existe em produção (a migração que a cria, `sim/0014_pix_dict_simulado`, só roda com `CORE_AMBIENTE=demo`; ajuste A1 e aviso A-2 do mapa). O SPI simulado não tem tabela: o que ele "manda" para o outro lado é uma chamada interna (R5-95).

### 3.13 Mudanças em tabelas de outros SDDs (propostas; o executor confere a ordem das migrações)

**Alinhamento de 19/12 (SDD-00, 13.1, linhas 13 a 17):** as propostas desta seção foram aplicadas nos SDDs donos: `cautelar_pix` e `pix_med_id` no SDD-03 (3.2 e `tipoBloqueioSchema` em 4.3); `tarifaPrevista` e a isenção automática pelo `sistema` no SDD-03 (C-17a e C-20); `vigente_desde` e `resultado: 'agendado'` no SDD-04 (3.4); ações de trilha no SDD-10 (8.1); noturno padrão 20h no SDD-04 (D4-16). **Ajuste de 23/12 (A1, A4):** o noturno padrão 20h **não** vale para o Pix (decisão 12.5: o parceiro escolhe 20h ou 22h, sem padrão no código). Cada mudança desta tabela entra na migração do item que a usa, nunca numa `0006_pix`: o `CHECK` de `operacao.tipo` na `0016_pix_envios` (PX-B1, depois da migração da T-A1, nunca em paralelo); `vigente_desde` de preferência já na migração da T-B1 (`0008`), conforme o aviso A-4 do mapa, para `limite_versao` não ter dois donos; `bloqueio` e `aprovacao` só quando MED e PX-12 forem liberados, com o próximo número livre.

| Tabela (SDD)                       | Mudança                                                                                                                                                                                | Por quê                                     |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| `limite_versao` (SDD-04 3.4)       | coluna nova `vigente_desde timestamptz NOT NULL DEFAULT now()`. **Vigente** = a de maior `versao` **entre as que já têm `vigente_desde <= now()`**                                     | espera do aumento do Pix (RN-PIX-61, R5-53) |
| `bloqueio` (SDD-03 3.2)            | `tipo` ganha `cautelar_pix`; coluna nova `pix_med_id text` (FK → `pix_med`), obrigatória quando `tipo = 'cautelar_pix'`                                                                | bloqueio cautelar do MED (RN-PIX-82)        |
| `aprovacao` (SDD-04 3.9)           | `alvo_tipo` aceita `pix_envio`, `pix_agendamento`; `tipo` = `Pix` (já em `tipoPendenciaSchema`)                                                                                        | fila (R5-40)                                |
| `operacao` (SDD-00)                | `tipo` ganha `pix_envio`, `pix_interno`, `pix_recebido`, `pix_devolucao`, `pix_devolucao_recebida`, `pix_med_devolucao`; `modulo = 'pix'`. A rejeição usa o `estorno` do SDD-00 (R-05) | 3.14                                        |
| `parceiro_configuracao` (SDD-00 8) | campos de 3.16                                                                                                                                                                         |                                             |

### 3.14 Contas internas, operações e lançamentos

- Conta interna nova por parceiro: **`interna:{p}:pix`**, a contrapartida de tudo o que entra e sai pelo SPI (representa a posição do parceiro com o SPI). A liquidação interna **não** a usa: as duas pontas são contas de cliente (SDD-00 3.3).
- Lançamentos (`canal = 'Pix'`, já em `canalLancamentoSchema`):

| Operação (`operacao.tipo`) | Lançamentos                             | `lancamento.tipo`              | `contraparte`                | `descricao`                       |
| -------------------------- | --------------------------------------- | ------------------------------ | ---------------------------- | --------------------------------- |
| `pix_envio` (SPI)          | pagador −v; `interna:{p}:pix` +v        | `Pix enviado`                  | nome do recebedor            | mensagem ou "Pix"                 |
| `pix_interno`              | pagador −v; recebedor +v                | `Pix enviado` / `Pix recebido` | nome da outra ponta          | mensagem ou "Pix"                 |
| `pix_recebido` (SPI)       | `interna:{p}:pix` −v; recebedor +v      | `Pix recebido`                 | nome do pagador              | mensagem ou "Pix"                 |
| `pix_devolucao`            | como `pix_envio` ou `pix_interno`       | `Pix devolvido`                | nome de quem recebe de volta | motivo                            |
| `pix_devolucao_recebida`   | como `pix_recebido` ou `pix_interno`    | `Devolução de Pix recebida`    | nome de quem devolveu        | motivo                            |
| `pix_med_devolucao`        | como `pix_devolucao`                    | `Pix devolvido (MED)`          | idem                         | "Devolução por contestação"       |
| `estorno` (rejeição)       | o inverso do `pix_envio` (`estorno_de`) | `Pix não concluído`            | nome do recebedor            | "O valor voltou para a sua conta" |

- `operacao.pedido` guarda o `end_to_end_id`, o `pix_envio.id` ou `pix_recebimento.id` e o `txid`; nunca o documento aberto (R-15).

### 3.15 Privilégios do papel `core_app`

| Tabela                                                                                                                                                    | `SELECT` | `INSERT` | `UPDATE`                                                                                                         | `DELETE` |
| --------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | -------- | ---------------------------------------------------------------------------------------------------------------- | -------- |
| `pix_chave_evento`, `pix_posse`, `pix_posse_tentativa`, `pix_consulta`, `pix_envio_evento`, `pix_recebimento`, `pix_agendamento_evento`, `pix_med_evento` | sim      | sim      | **não**                                                                                                          | **não**  |
| `pix_chave`                                                                                                                                               | sim      | sim      | só `situacao`, `situacao_em`, `motivo_situacao`, `dict_id`, `versao`                                             | **não**  |
| `pix_reivindicacao`                                                                                                                                       | sim      | sim      | só `situacao`, `situacao_em`, `versao`                                                                           | **não**  |
| `pix_envio`                                                                                                                                               | sim      | sim      | só `situacao`, `situacao_em`, `motivo_situacao`, `operacao_id`, `rejeicao_operacao_id`, `aprovacao_id`, `versao` | **não**  |
| `pix_cobranca`                                                                                                                                            | sim      | sim      | só `situacao`, `situacao_em`                                                                                     | **não**  |
| `pix_agendamento`                                                                                                                                         | sim      | sim      | só `situacao`, `situacao_em`, `aprovacao_id`, `versao`                                                           | **não**  |
| `pix_med`                                                                                                                                                 | sim      | sim      | só `situacao`, `situacao_em`, `bloqueio_id`, `devolucao_envio_id`, `prazo_analise`, `versao`                     | **não**  |
| `sim_dict_chave`                                                                                                                                          | sim      | sim      | sim (dublê, 3.12)                                                                                                | não      |

Migrações (ajuste A1; números do registro 28, um dono por migração; o executor aplica por ordem de nome e aceita buracos):

| Migração                                             | Dono (item do mapa) | Conteúdo                                                                                                                                                                        |
| ---------------------------------------------------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/core/migracoes/sim/0014_pix_dict_simulado.sql` | PX-BASE             | `sim_dict_chave` (3.12), só com `CORE_AMBIENTE=demo`; o executor passa a ler `migracoes/sim/` só nesse ambiente (PX-BASE; aviso A-2 do mapa)                                    |
| `apps/core/migracoes/0015_pix_chaves.sql`            | PX-A1               | `pix_chave`, `pix_chave_evento`, `pix_posse`, `pix_posse_tentativa`; `pix_consulta` se PX-A2 entrar antes do merge de PX-A1 (mapa, PX-A2)                                       |
| `apps/core/migracoes/0016_pix_envios.sql`            | PX-B1               | `pix_envio`, `pix_envio_evento`, `pix_recebimento`, conta `interna:{p}:pix` dos parceiros existentes, `CHECK` de `operacao.tipo` (3.13); `pix_consulta` se não entrou na `0015` |
| `apps/core/migracoes/0017_pix_agendamentos.sql`      | PX-C2               | `pix_agendamento`, `pix_agendamento_evento`                                                                                                                                     |
| próximo número livre na liberação (regra I-5)        | a definir           | `pix_reivindicacao` (3.4), `pix_cobranca` (3.9), `pix_med` e `pix_med_evento` (3.11), mudanças de `bloqueio` e `aprovacao` (3.13): fora desta fase                              |

Cada tabela nova recebe `core_app_tudo` (P3a). Os nomes são os do registro 28; quem os publica no cartão é o arquiteto (regra I-5).

### 3.16 Configuração do parceiro (campos novos; SDD-00 seção 8)

Acrescentados a `configuracaoParceiroSchema` (versão do schema sobe; campos novos com padrão). Os marcados "verificar" vêm de regra do PO ainda não conferida na norma: o número muda aqui, sem código novo.

| Campo                                | Tipo e padrão                                                                                                                                                                                                                                                                                                                                                                                             | Uso                                         |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| `pix.ispb`                           | 8 dígitos; **obrigatório** com `produtos` contendo `pix`; demo: um fictício por parceiro (D5-02)                                                                                                                                                                                                                                                                                                          | EndToEndId (R5-05), DICT                    |
| `pix.nomeInstituicao`                | texto; padrão = nome do parceiro                                                                                                                                                                                                                                                                                                                                                                          | o que o DICT mostra ao pagador de outro PSP |
| `pix.maxChavesPorConta`              | `20` (RN-PIX-12, verificar)                                                                                                                                                                                                                                                                                                                                                                               | R5-10                                       |
| `pix.chaves.horario`                 | `{ inicio: '08:00', fim: '20:00' }`, horário de Brasília (RN-PIX-18)                                                                                                                                                                                                                                                                                                                                      | R5-16                                       |
| `pix.chaves.prazoRespostaDias`       | `7` (RN-PIX-16, RN-PIX-17, verificar)                                                                                                                                                                                                                                                                                                                                                                     | R5-17, R5-18                                |
| `pix.chaves.prazoReivindicacaoDias`  | `30` (RN-PIX-16, confirmada)                                                                                                                                                                                                                                                                                                                                                                              | R5-17                                       |
| `pix.chaves.verificacaoDias`         | `0` = desligada (RN-PIX-20, verificar; D5-06)                                                                                                                                                                                                                                                                                                                                                             | R5-19                                       |
| `pix.posse.validadeMinutos`          | `10` (D5-04)                                                                                                                                                                                                                                                                                                                                                                                              | R5-12                                       |
| `pix.posse.tentativas`               | `3` (D5-04)                                                                                                                                                                                                                                                                                                                                                                                               | R5-12                                       |
| `pix.consultas.porMinuto`, `.porDia` | `30` e `500` por vínculo (D5-05)                                                                                                                                                                                                                                                                                                                                                                          | R5-30                                       |
| `pix.consultaValidadeMinutos`        | `15`                                                                                                                                                                                                                                                                                                                                                                                                      | R5-31                                       |
| `pix.spi.esperaRespostaMs`           | `8000`                                                                                                                                                                                                                                                                                                                                                                                                    | R5-23                                       |
| `pix.spi.verificacaoMinutos`         | `30` (D5-03)                                                                                                                                                                                                                                                                                                                                                                                              | R5-24                                       |
| `pix.agendamento.maxDias`            | `365` (decisão 12.4 do Tide, 23/12: segue a TEF; substitui o `730` do PO D-09)                                                                                                                                                                                                                                                                                                                            | R5-60                                       |
| `pix.agendamento.tentativas`         | `['06:00','12:00','16:00']` (decisão 12.4: 3 tentativas, como a TEF; substitui D5-08)                                                                                                                                                                                                                                                                                                                     | R5-65                                       |
| `pix.cobranca.validadePadraoHoras`   | `24`; mínimo `1`, máximo `720` (RN-PIX-46)                                                                                                                                                                                                                                                                                                                                                                | R5-70                                       |
| `pix.devolucao.prazoDias`            | `90` (RN-PIX-70, verificar)                                                                                                                                                                                                                                                                                                                                                                               | R5-81                                       |
| `pix.limites.esperaAumentoHoras`     | `24` (RN-PIX-61, verificar)                                                                                                                                                                                                                                                                                                                                                                               | R5-53                                       |
| `pix.limites.contaNova`              | `{ dias: 0, tetoCentavos: null }` = desligado (RN-PIX-65, verificar; D5-09)                                                                                                                                                                                                                                                                                                                               | R5-54                                       |
| início do noturno do Pix             | `20` ou `22`, **escolha do parceiro**, **sem padrão no código** (decisão 12.5, até o Compliance confirmar outros valores); campo do parceiro editado pela retaguarda. Nome e lugar do campo: PX-K0/T-0b (se a TP-7 do P195 for aceita, é o `limites.inicioNoturno` único, só com 20 e 22). Parceiro com `pix` em `produtos` sem o campo: **pergunta PP-3** do mapa (recomendação: recusar a configuração) | R5-50                                       |
| `pix.med.prazoContestacaoDias`       | `90` (RN-PIX-80, verificar)                                                                                                                                                                                                                                                                                                                                                                               | R5-90                                       |
| `pix.med.prazoAnaliseHoras`          | `72` (RN-PIX-82, **não usar sem conferir**; D5-11)                                                                                                                                                                                                                                                                                                                                                        | R5-92                                       |
| `pix.med.prazoDevolucaoDias`         | `11` (RN-PIX-82, idem)                                                                                                                                                                                                                                                                                                                                                                                    | R5-93                                       |

O limite Pix em si (total, por operação, padrão e máximo do pacote por pessoa e período) já está em `limites.padrao` e `limites.maximoPacote` do SDD-04 (3.10), com `tipo = 'Pix'`.

---

## 4. API do core

Valem as convenções do SDD-00 (4.1), do SDD-01 (4.2) e do SDD-04 (4): prefixo `/core/v1`, `Authorization` de serviço, `X-Parceiro`, `X-Canal`, `X-Sessao` em toda rota do BFF dos clientes (o ator `vinculo:<id>` sai da sessão), `X-Ip-Origem` e o novo `X-Dispositivo` (identificador do aparelho que o BFF já conhece, RN-PIX-95), `X-Motivo` na retaguarda, `Idempotency-Key` em toda escrita, corpo até 16 KB, erro em `erroCoreSchema`, toda rota em `rotasCoreV1` com `exige` (tabela 2.2) e no OpenAPI gerado. Toda rota com `{conta}` segue a ordem do SDD-02 R-10 e a checagem de conta do SDD-03 4.1 (conta do parceiro, de cliente, vínculo ativo; encerrada = `404`). Produto `pix` desligado na configuração do parceiro: `403 produto_indisponivel` (SDD-00 R-19).

### 4.1 Schemas que já existem e são usados

| Schema (arquivo)                                                                                                                                                               | Uso aqui                                                                                 |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| `pixChaveSchema`, `listaChavesPixSchema`, `cadastrarChavePixSchema`, `removerChavePixSchema`, `chaveRemovidaSchema` (`pix.ts`)                                                 | contrato do BFF com o front (chaves); o BFF monta a partir de `chavePixCoreSchema` (4.4) |
| `pagarPixSchema`, `pixTransacaoSchema`, `painelPixSchema` (`pix.ts`)                                                                                                           | contrato do BFF (em reais); o BFF converte reais → centavos (SDD-00 R-04)                |
| `pixCobrancaSchema`, `cobrarPixSchema`, `listarCobrancasPixSchema`, `paginaCobrancasPixSchema` (`pix.ts`)                                                                      | contrato do BFF (cobranças)                                                              |
| `pixAgendamentoSchema`, `agendarPixSchema`, `atualizarAgendamentoPixSchema`, `cancelarAgendamentoPixSchema`, `listarAgendadosPixSchema`, `paginaAgendadosPixSchema` (`pix.ts`) | contrato do BFF (agendados)                                                              |
| `consultarDevolucaoPixSchema`, `disponivelDevolucaoPixSchema`, `devolverPixSchema` (`pix.ts`)                                                                                  | contrato do BFF (devolução)                                                              |
| `isValidChave`, `detectChaveTipo`, `isValidCnpj`, `celularDigits` (`chavePix.ts`); `isValidCpf` (`cpf.ts`)                                                                     | **o core repete** as mesmas conferências (RN-PIX-10), com a mesma função do pacote       |
| `tipoLimiteSchema` com `Pix`, `verificarLimiteCoreSchema`, `verificacaoLimiteCoreSchema`, `alterarLimiteCoreSchema`, `INICIOS_NOTURNO` (SDD-04 4.4, `limites.ts`)              | limites Pix; `INICIOS_NOTURNO` (19 a 22) **não** vale para o Pix do Core (ajuste A4)     |
| `aprovacaoCoreSchema`, `tipoPendenciaSchema` com `Pix` (SDD-04 4.4, `aprovacoes.ts`)                                                                                           | fila; o `alvo` ganha as variantes Pix (4.4)                                              |
| `centavosSchema`, `centavosPositivosSchema`, `operacaoCoreSchema`, `erroCoreSchema` (SDD-00 4.3); `confirmacao` (SDD-01)                                                       | dinheiro, comprovante, erro, senha e token                                               |

### 4.2 Rotas para o BFF dos clientes (`CORE_TOKEN_BFF`, `X-Sessao`)

Prefixo omitido: todas começam por `/core/v1/contas/{conta}/pix`.

| Método e rota                                              | Pedido                                                                                                     | Resposta 2xx                                                                                                          | Erros (seção 7)                                                                                                                                                                                                                                    | Hoje                                |
| ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- |
| `GET /painel`                                              | —                                                                                                          | `200` proposta `painelPixCoreSchema`                                                                                  | 401, 403                                                                                                                                                                                                                                           | IB simulado (`painel`)              |
| `GET /chaves`                                              | —                                                                                                          | `200` `chavePixCoreSchema[]` (vivas e as que saíram nos últimos 30 dias)                                              | 401, 403                                                                                                                                                                                                                                           | IB simulado                         |
| `POST /chaves`                                             | proposta `cadastrarChaveCoreSchema` (`tipo`, `valor`, `confirmacao`)                                       | `201` `chavePixCoreSchema` (`aguardando_posse`, `registrando` ou `ativa`)                                             | 400, 401, 403, 409 `chave_ja_na_conta`, `chave_em_outra_conta`, 422 `chave_invalida`, `documento_da_chave`, `limite_de_chaves`, `fora_do_horario_chave`, `conta_indisponivel`, `confirmacao_invalida`                                              | IB simulado (sem posse)             |
| `POST /chaves/{id}/posse`                                  | `{ codigo: '^\d{6}$' }`                                                                                    | `200` `chavePixCoreSchema`                                                                                            | 400, 401, 403, 404 `chave_inexistente`, 409 `chave_sem_posse_pendente`, 422 `codigo_posse_invalido`, `posse_bloqueada`                                                                                                                             | não existe                          |
| `POST /chaves/{id}/posse/reenvio`                          | `{}`                                                                                                       | `200` `{ expiraEm }`                                                                                                  | 401, 403, 404, 409 `chave_sem_posse_pendente`, 429 `muitas_consultas` (1 por minuto)                                                                                                                                                               | não existe                          |
| `POST /chaves/reivindicacoes`                              | proposta `pedirChaveCoreSchema` (`tipo`, `valor`, `modo: 'portabilidade'\|'reivindicacao'`, `confirmacao`) | `201` `chavePixCoreSchema` (`aguardando_doador`)                                                                      | 400, 401, 403, 409 `chave_ja_na_conta`, `chave_inexistente_no_dict`, 422 `limite_de_chaves`, `fora_do_horario_chave`, `modo_invalido`, `confirmacao_invalida`                                                                                      | rótulo `portabilidade` no simulado  |
| `POST /chaves/{id}/cancelamento`                           | `{}`                                                                                                       | `200` `chavePixCoreSchema` (`cancelada`)                                                                              | 401, 403, 404, 409 `nao_cancelavel`, 422 `fora_do_horario_chave`                                                                                                                                                                                   | "Cancelar portabilidade" (simulado) |
| `POST /chaves/{id}/resposta`                               | `{ decisao: 'confirmar'\|'recusar', confirmacao }`                                                         | `200` `chavePixCoreSchema`                                                                                            | 401, 403, 404, 409 `sem_pedido_pendente`, 422 `fora_do_horario_chave`, `confirmacao_invalida`                                                                                                                                                      | não existe                          |
| `POST /chaves/{id}/exclusao`                               | `{}`                                                                                                       | `200` `chaveRemovidaSchema`                                                                                           | 401, 403, 404, 409 `nao_excluivel` (chave com processo de saída em análise), 422 `fora_do_horario_chave`                                                                                                                                           | IB simulado (apaga)                 |
| `POST /consultas`                                          | proposta `consultarPixCoreSchema` (`{ via: 'chave', chave }` ou `{ via: 'codigo', payload }`)              | `201` proposta `consultaPixCoreSchema` (`id`, destino **mascarado**, valor do QR, tarifa prevista, limite disponível) | 400, 401, 403, 404 `chave_inexistente`, 409 `cobranca_paga`, `cobranca_indisponivel`, 422 `codigo_pix_invalido`, `modalidade_nao_aceita`, 429 `muitas_consultas`, 503 `dict_indisponivel`                                                          | só no navegador                     |
| `POST /envios`                                             | proposta `novoPixCoreSchema`                                                                               | `201` `resultadoPixCoreSchema` (`liquidado`, `rejeitado`, `aprovacao`) ou `202` (`processando`)                       | 400, 401, 403, 404 `consulta_inexistente`, 409 `chave_em_uso`, 422 `consulta_expirada`, `valor_do_codigo`, `saldo_insuficiente`, `limite_excedido`, `valor_acima_do_limite`, `conta_indisponivel`, `destino_invalido`, `confirmacao_invalida`, 503 | IB simulado (`pagar`), sem razão    |
| `GET /envios/{id}`                                         | caminho                                                                                                    | `200` `pixEnvioDetalheCoreSchema` (eventos, operação, comprovante)                                                    | 401, 403, 404 `pix_inexistente`                                                                                                                                                                                                                    | não existe                          |
| `GET /transacoes?direcao&situacao&de&ate&q&pagina&tamanho` | proposta `filtrosTransacoesPixCoreSchema`                                                                  | `200` `paginaSchema(pixTransacaoCoreSchema)` com totais                                                               | 400, 401, 403                                                                                                                                                                                                                                      | Extrato Pix simulado                |
| `GET /transacoes/{id}`                                     | caminho (envio ou recebimento)                                                                             | `200` `pixTransacaoCoreSchema` com comprovante (RN-PIX-37)                                                            | 401, 403, 404 `pix_inexistente`                                                                                                                                                                                                                    | comprovante simulado                |
| `GET /transacoes/{id}/devolucao`                           | caminho (recebimento)                                                                                      | `200` `{ disponivelCentavos, prazoAte }`                                                                              | 401, 403, 404                                                                                                                                                                                                                                      | `disponivelParaDevolucao`           |
| `POST /transacoes/{id}/devolucoes`                         | proposta `devolverPixCoreSchema` (`valorCentavos`, `motivo`, `confirmacao`)                                | `201` `resultadoPixCoreSchema`                                                                                        | 400, 401, 403, 404, 422 `devolucao_acima_do_recebido`, `devolucao_fora_do_prazo`, `nao_devolvivel`, `saldo_insuficiente`, `limite_excedido`, `conta_indisponivel`, `confirmacao_invalida`                                                          | IB simulado (alçada fixa)           |
| `POST /transacoes/{id}/contestacoes`                       | `{ tipo: 'fraude'\|'falha_operacional'\|'pedido_devolucao', relato, confirmacao }`                         | `201` `{ id, situacao: 'registrada' }`                                                                                | 400, 401, 403, 404, 409 `contestacao_existente`, 422 `contestacao_fora_do_prazo`, `nao_contestavel`, `confirmacao_invalida`                                                                                                                        | não existe                          |
| `POST /meds/{id}/defesa`                                   | `{ relato }`                                                                                               | `200` `pixMedCoreSchema`                                                                                              | 401, 403, 404 `med_inexistente`, 409 `med_encerrado`                                                                                                                                                                                               | não existe                          |
| `GET /meds?situacao`                                       | consulta                                                                                                   | `200` `pixMedCoreSchema[]` (os do lado recebedor desta conta)                                                         | 401, 403                                                                                                                                                                                                                                           | não existe                          |
| `GET /agendamentos?situacao&pagina&tamanho`                | consulta                                                                                                   | `200` `paginaSchema(pixAgendamentoCoreSchema)` com `proximas` (até 3 datas) e totais                                  | 400, 401, 403                                                                                                                                                                                                                                      | IB simulado                         |
| `POST /agendamentos`                                       | proposta `novoAgendamentoPixCoreSchema`                                                                    | `201` `resultadoAgendamentoPixCoreSchema` (`ativo` ou `aprovacao`)                                                    | 400, 401, 403, 404 `consulta_inexistente`, 422 `data_invalida`, `limite_excedido` (por operação), `valor_acima_do_limite`, `consulta_expirada`, `destino_invalido`, `confirmacao_invalida`                                                         | IB simulado                         |
| `POST /agendamentos/{id}/substituicao`                     | `novoAgendamentoPixCoreSchema` + `versaoAtual`                                                             | `200` `resultadoAgendamentoPixCoreSchema` (o **novo** agendamento; o antigo vira `substituido`)                       | os de `POST` + 404 `agendamento_inexistente`, 409 `nao_editavel`, `conflito_versao`                                                                                                                                                                | IB simulado (`PATCH` no lugar)      |
| `POST /agendamentos/{id}/cancelamento`                     | `{ ocorrencia?: 'aaaa-mm-dd' }` (sem: cancela o agendamento inteiro)                                       | `200` `pixAgendamentoCoreSchema`                                                                                      | 401, 403, 404, 409 `nao_cancelavel`, 422 `ocorrencia_invalida`                                                                                                                                                                                     | IB simulado (`DELETE`)              |
| `GET /cobrancas?situacao&pagina&tamanho`                   | consulta                                                                                                   | `200` `paginaSchema(pixCobrancaCoreSchema)`                                                                           | 400, 401, 403                                                                                                                                                                                                                                      | IB simulado                         |
| `POST /cobrancas`                                          | proposta `novaCobrancaPixCoreSchema`                                                                       | `201` `pixCobrancaCoreSchema`                                                                                         | 400, 401, 403, 404 `chave_inexistente`, 422 `chave_nao_ativa`, `validade_invalida`, 409 `txid_em_uso`                                                                                                                                              | IB simulado (sem tipo nem validade) |
| `POST /cobrancas/{id}/remocao`                             | `{}`                                                                                                       | `200` `pixCobrancaCoreSchema` (`removida`)                                                                            | 401, 403, 404, 409 `nao_removivel` (já concluída)                                                                                                                                                                                                  | não existe                          |

**Não há rota de "receber Pix"** para o BFF: crédito só entra pela porta `Spi` (5.9) ou pela liquidação interna.

### 4.3 Rotas para o BFF da retaguarda (`CORE_TOKEN_RETAGUARDA`, `X-Ator: operador:<id>`, `X-Motivo`)

| Método e rota                                                                                    | Pedido                                                                                      | Resposta 2xx                                 | Erros                                                                                                            |
| ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------- | -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `GET /core/v1/admin/contas/{conta}/pix/transacoes`, `.../chaves`, `.../agendamentos`, `.../meds` | as consultas de 4.2                                                                         | as mesmas respostas, documento **mascarado** | 400 `entrada_invalida` (sem `X-Motivo`, P-12), 401, 404                                                          |
| `GET /core/v1/admin/pix/envios?situacao=em_verificacao`                                          | consulta                                                                                    | `200` lista (fila de conciliação, R5-24)     | 401                                                                                                              |
| `POST /core/v1/admin/pix/envios/{id}/conciliacao`                                                | `{ resultado: 'liquidado'\|'rejeitado', motivo, referenciaSpi }`                            | `200` `pixEnvioDetalheCoreSchema`            | 401, 404, 409 `nao_conciliavel` (não está `em_verificacao`)                                                      |
| `POST /core/v1/admin/pix/meds`                                                                   | proposta `registrarMedCoreSchema` (`envioId`, `tipo`, `valorContestadoCentavos`, `relato`)  | `201` `pixMedCoreSchema` (`registrada`)      | 400, 401, 404 `pix_inexistente`, 409 `contestacao_existente`, 422 `contestacao_fora_do_prazo`, `nao_contestavel` |
| `POST /core/v1/admin/pix/meds/{id}/notificacao`                                                  | `{}`                                                                                        | `200` (`notificada`; chama a porta `Dict`)   | 401, 404, 409 `med_encerrado`                                                                                    |
| `POST /core/v1/admin/pix/meds/{id}/decisao`                                                      | `{ decisao: 'devolver'\|'devolver_parcial'\|'liberar'\|'recusar', valorCentavos?, motivo }` | `200` `pixMedCoreSchema`                     | 400, 401, 404, 409 `med_encerrado`, 422 `valor_acima_do_bloqueado`                                               |
| `POST /core/v1/admin/pix/chaves/verificacao`                                                     | `{}`                                                                                        | `200` `{ conferidas, retiradas }` (R5-19)    | 401                                                                                                              |

Quem na Sinergia conduz o MED e concilia: D5-11.

### 4.4 Rotas de simulação (`CORE_AMBIENTE=demo`; fora dele, `404 nao_encontrado`, SDD-00 R-23)

| Método e rota                                              | Pedido                                                                                                 | O que faz                                                                                       |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| `POST /core/v1/admin/sim/pix/recebimentos`                 | `{ chave ou conta, valorCentavos, pagador: { nome, documento, ispb }, mensagem?, txid?, endToEndId? }` | entrega um Pix vindo de "outro banco" pela porta `Spi` (mesmo caminho da produção, R5-45)       |
| `POST /core/v1/admin/sim/pix/devolucoes`                   | `{ envioId, valorCentavos, motivo }`                                                                   | o "outro banco" devolve um Pix enviado (R5-85)                                                  |
| `POST /core/v1/admin/sim/pix/reivindicacoes`               | `{ chave, tipo, prazoRespostaEm? }`                                                                    | um PSP externo pede a chave de uma conta do core (sentido `saida`)                              |
| `POST /core/v1/admin/sim/pix/reivindicacoes/{id}/resposta` | `{ decisao: 'confirmar'\|'recusar' }`                                                                  | o doador externo responde a um pedido de entrada                                                |
| `POST /core/v1/admin/sim/pix/meds`                         | `{ recebimentoId, tipo, valorCentavos }`                                                               | chega uma notificação de infração para um Pix recebido (lado recebedor)                         |
| `POST /core/v1/admin/sim/dict/chaves`                      | linha de `sim_dict_chave` (`valor` no corpo)                                                           | cria ou muda chave de banco fictício e o `comportamento` (aceita, rejeita, sem resposta, lenta) |
| `POST /core/v1/admin/sim/pix/tarefas/{nome}`               | `{ agora?: datetime }`                                                                                 | roda uma tarefa (agendados, pendências SPI, prazos de chave, cobranças, MED) num instante dado  |

### 4.5 Propostas de contrato (não editar o pacote neste cartão)

Arquivo novo proposto: `packages/contratos/src/core-pix.ts`. Formato aproximado, para o cartão do arquiteto que vai criar o código (etapa X0, 10.3). `centavosSchema`, `centavosPositivosSchema` vêm de `core-fundacao.ts` (SDD-00 4.3); `limitePeriodoCoreSchema`, `aprovacaoCoreSchema` de `core-transferencias.ts` (SDD-04 4.4).

```ts
// ---------- Comum ----------
export const endToEndIdSchema = z.string().regex(/^[ED]\d{8}\d{12}[A-Za-z0-9]{11}$/) // 32 (R5-05)
export const tipoChaveContaSchema = z.enum(['cnpj', 'email', 'celular', 'aleatoria']) // conta PJ
export const tipoChaveSchema = z.enum(['cpf', 'cnpj', 'email', 'celular', 'aleatoria']) // de terceiros
export const tipoContaPixSchema = z.enum(['corrente', 'poupanca', 'pagamento'])
const mensagemPixSchema = z.string().trim().max(140)

export const destinoPixCoreSchema = z.object({
  ispb: z.string().regex(/^\d{8}$/),
  instituicao: textoSchema,
  agencia: z.string(),
  numero: z.string(),
  tipoConta: tipoContaPixSchema,
  nome: textoSchema,
  documento: z.string(), // MASCARADO em toda resposta (R5-32)
  pessoa: z.enum(['pf', 'pj']),
  chave: z.object({ tipo: tipoChaveSchema, valor: z.string() }).nullable(), // e-mail e celular mascarados
})

// ---------- Chaves ----------
export const situacaoChaveSchema = z.enum([
  'aguardando_posse',
  'registrando',
  'aguardando_doador',
  'ativa',
  'excluida',
  'transferida',
  'cancelada',
  'expirada',
  'recusada',
])
export const chavePixCoreSchema = z.object({
  id: identificadorSchema,
  tipo: tipoChaveContaSchema,
  valor: z.string(), // aberto: é a chave da própria conta
  situacao: situacaoChaveSchema,
  motivoSituacao: z.string().nullable(),
  criadaEm: z.iso.datetime({ offset: true }),
  posse: z
    .object({ expiraEm: z.iso.datetime({ offset: true }), tentativasRestantes: z.int() })
    .nullable(),
  pedido: z // portabilidade ou reivindicação em curso, nos dois sentidos
    .object({
      tipo: z.enum(['portabilidade', 'reivindicacao']),
      sentido: z.enum(['entrada', 'saida']),
      situacao: z.string(),
      prazoResposta: z.iso.datetime({ offset: true }),
      prazoConclusao: z.iso.datetime({ offset: true }).nullable(),
    })
    .nullable(),
})
export const cadastrarChaveCoreSchema = z.strictObject({
  tipo: tipoChaveContaSchema,
  valor: z.string().trim().max(77).optional(), // ausente só em 'aleatoria' (o DICT gera)
  confirmacao: identificadorSchema,
})
export const pedirChaveCoreSchema = z.strictObject({
  tipo: z.enum(['cnpj', 'email', 'celular']),
  valor: z.string().trim().min(1).max(77),
  modo: z.enum(['portabilidade', 'reivindicacao']),
  confirmacao: identificadorSchema,
})

// ---------- Consulta ----------
export const consultarPixCoreSchema = z.discriminatedUnion('via', [
  z.strictObject({ via: z.literal('chave'), chave: z.string().trim().min(1).max(77) }), // tipo detectado (detectChaveTipo)
  z.strictObject({ via: z.literal('codigo'), payload: z.string().trim().min(1).max(512) }),
])
export const consultaPixCoreSchema = z.object({
  id: identificadorSchema,
  expiraEm: z.iso.datetime({ offset: true }),
  destino: destinoPixCoreSchema,
  codigo: z
    .object({
      tipo: z.enum(['estatico', 'dinamico']),
      txid: z.string().nullable(),
      valorCentavos: centavosPositivosSchema.nullable(), // nulo = o pagador digita
      valorAlteravel: z.boolean(),
      vencimento: z.iso.date().nullable(),
      descricao: z.string().nullable(),
    })
    .nullable(),
  tarifaPrevistaCentavos: centavosSchema.nonnegative(),
  limite: verificacaoLimiteCoreSchema, // "limite dentro do formulário" para pessoa do destino
})

// ---------- Envio e transações ----------
export const situacaoPixSchema = z.enum([
  'aguardando_aprovacao',
  'processando',
  'liquidado',
  'rejeitado',
  'em_verificacao',
  'reprovado',
  'cancelado',
  'expirado',
])
export const novoPixCoreSchema = z.discriminatedUnion('via', [
  z.strictObject({ via: z.literal('consulta'), consulta: identificadorSchema, ...base }),
  z.strictObject({
    via: z.literal('dados_bancarios'),
    destino: z.strictObject({
      ispb: z.string().regex(/^\d{8}$/),
      agencia: z.string().regex(/^\d{1,4}$/),
      numero: z.string().regex(/^\d{1,20}$/), // com dígito, sem pontuação
      tipoConta: tipoContaPixSchema,
      nome: textoSchema,
      documento: z.string().regex(/^(\d{11}|\d{14})$/), // CPF ou CNPJ válido (refine)
    }),
    ...base,
  }),
])
// base = { valorCentavos: centavosPositivosSchema.optional() /* obrigatório salvo QR de valor fixo */,
//          mensagem: mensagemPixSchema.optional(), confirmacao: identificadorSchema }
export const resultadoPixCoreSchema = z.discriminatedUnion('resultado', [
  z.object({
    resultado: z.literal('liquidado'),
    pix: pixTransacaoCoreSchema,
    operacao: operacaoCoreSchema,
  }),
  z.object({ resultado: z.literal('processando'), pix: pixTransacaoCoreSchema }), // HTTP 202
  z.object({ resultado: z.literal('rejeitado'), pix: pixTransacaoCoreSchema, motivo: z.string() }),
  z.object({
    resultado: z.literal('aprovacao'),
    pix: pixTransacaoCoreSchema,
    aprovacao: aprovacaoCoreSchema,
  }),
])
export const pixTransacaoCoreSchema = z.object({
  id: identificadorSchema,
  direcao: z.enum(['enviado', 'recebido']),
  natureza: z.enum(['pagamento', 'devolucao']),
  endToEndId: endToEndIdSchema,
  contraparte: destinoPixCoreSchema, // pagador ou recebedor, mascarado
  valorCentavos: centavosPositivosSchema,
  mensagem: z.string().nullable(),
  txid: z.string().nullable(),
  situacao: z.union([situacaoPixSchema, z.enum(['creditado', 'recusado'])]),
  motivoSituacao: z.string().nullable(),
  devolucaoDe: identificadorSchema.nullable(),
  devolvidoCentavos: centavosSchema.nonnegative(), // recebido: soma das devoluções (inclui MED)
  em: z.iso.datetime({ offset: true }),
  iniciadoPor: textoSchema.nullable(), // nome, nunca o id
  agendamentoId: identificadorSchema.nullable(),
})
export const filtrosTransacoesPixCoreSchema = filtrosPaginaSchema.extend({
  direcao: z.enum(['enviado', 'recebido']).optional(),
  situacao: situacaoPixSchema.optional(),
  de: z.iso.date().optional(),
  ate: z.iso.date().optional(),
  q: textoSchema.optional(),
})
export const devolverPixCoreSchema = z.strictObject({
  valorCentavos: centavosPositivosSchema,
  motivo: z.strictObject({
    codigo: z.enum(['erro_pagador', 'erro_banco', 'pedido_recebedor', 'outro']),
    texto: z.string().trim().min(1).max(140),
  }),
  confirmacao: identificadorSchema,
})

// ---------- Agendamento ----------
export const recorrenciaPixSchema = z.enum([
  'unica',
  'semanal',
  'quinzenal',
  'mensal',
  'bimestral',
  'trimestral',
  'semestral',
  'anual',
])
export const novoAgendamentoPixCoreSchema = z.strictObject({
  destino: z.discriminatedUnion('via', [destinoPorConsulta, destinoPorDadosBancarios]), // os de novoPixCoreSchema, sem valor nem confirmação
  valorCentavos: centavosPositivosSchema,
  mensagem: mensagemPixSchema.optional(),
  primeiraData: z.iso.date(),
  recorrencia: recorrenciaPixSchema,
  ate: z.iso.date().optional(),
  ocorrencias: z.int().min(2).max(120).optional(),
  diaDoMes: z.int().min(1).max(31).optional(),
  versaoAtual: z.int().nonnegative().optional(), // obrigatória no PUT
  confirmacao: identificadorSchema,
})
export const pixAgendamentoCoreSchema = z.object({
  id: identificadorSchema,
  destino: destinoPixCoreSchema,
  valorCentavos: centavosPositivosSchema,
  mensagem: z.string().nullable(),
  primeiraData: z.iso.date(),
  recorrencia: recorrenciaPixSchema,
  ate: z.iso.date().nullable(),
  ocorrencias: z.int().nullable(),
  diaDoMes: z.int().nullable(),
  situacao: z.enum([
    'aguardando_aprovacao',
    'ativo',
    'encerrado',
    'cancelado',
    'reprovado',
    'expirado',
    'substituido',
  ]),
  proximas: z.array(z.iso.date()).max(3),
  execucoes: z.array(
    z.object({
      ocorrencia: z.iso.date(),
      situacao: z.string(),
      envioId: identificadorSchema.nullable(),
    }),
  ),
  versao: z.int().nonnegative(),
})

// ---------- Cobrança ----------
export const novaCobrancaPixCoreSchema = z.strictObject({
  chave: identificadorSchema,
  tipo: z.enum(['estatico', 'dinamico']),
  valorCentavos: centavosPositivosSchema.nullable(), // dinâmico exige
  descricao: mensagemPixSchema.optional(),
  txid: z
    .string()
    .regex(/^[A-Za-z0-9]{1,35}$/)
    .optional(),
  validadeHoras: z.int().min(1).max(720).optional(), // só dinâmico; padrão 24
})
export const pixCobrancaCoreSchema = z.object({
  id: identificadorSchema,
  tipo: z.enum(['estatico', 'dinamico']),
  valorCentavos: centavosPositivosSchema.nullable(),
  descricao: z.string().nullable(),
  txid: z.string(),
  payload: z.string().max(512),
  criadaEm: z.iso.datetime({ offset: true }),
  expiraEm: z.iso.datetime({ offset: true }).nullable(),
  situacao: z.enum(['ativa', 'concluida', 'expirada', 'removida']),
  recebidoCentavos: centavosSchema.nonnegative(),
  pagamentos: z.int().nonnegative(),
})

// ---------- MED ----------
export const pixMedCoreSchema = z.object({
  id: identificadorSchema,
  lado: z.enum(['pagador', 'recebedor']),
  endToEndId: endToEndIdSchema,
  tipo: z.enum(['fraude', 'falha_operacional']),
  situacao: z.string(),
  valorContestadoCentavos: centavosPositivosSchema,
  bloqueadoCentavos: centavosSchema.nonnegative(),
  prazoAnalise: z.iso.datetime({ offset: true }).nullable(),
  criadoEm: z.iso.datetime({ offset: true }),
})
export const registrarMedCoreSchema = z.strictObject({
  envioId: identificadorSchema,
  tipo: z.enum(['fraude', 'falha_operacional']),
  valorContestadoCentavos: centavosPositivosSchema,
  relato: z.string().trim().min(1).max(2000),
})

// ---------- Painel ----------
// painelPixCoreSchema: chaves, últimas 20 transações, agendamentos ativos, cobranças ativas,
// contatos (R5-36), limites Pix do período atual (pj e pf), pendências de aprovação Pix que
// EU posso decidir, disponível para devolução por recebimento, resumo e fluxos (mesmos
// períodos de painelPixSchema), tudo em centavos.
```

Mudanças propostas em schemas que **já existem**, sem quebrar:

| Schema                                          | Mudança                                                                                                                                                      | Quebra?                                                                |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------- |
| `pixChaveSchema.status` (`pix.ts`)              | ganha `aguardando_posse`, `registrando`, `reivindicacao`, `saindo` (a portabilidade de hoje continua)                                                        | ampliação do enum: o IB trata os novos (10.4)                          |
| `cadastrarChavePixSchema`                       | campo opcional `confirmacao`; `valor` opcional quando `tipo = 'aleatoria'`; o `portabilidade: true` passa a chamar `POST /chaves/reivindicacoes`             | não; `confirmacao` vira obrigatória no BFF na etapa X4                 |
| `pagarPixSchema`                                | campos opcionais `consulta` (id) e `confirmacao`; `destino.via = 'conta'` ganha `ispb` opcional (o BFF acha o ISPB pelo código do banco)                     | não agora; na X4 o IB já envia                                         |
| `pixTransacaoSchema.status`                     | ganha `processando`, `em_verificacao`, `rejeitado`; campos opcionais `situacaoAprovacao` e `aprovacaoId`                                                     | ampliação do enum (10.4)                                               |
| `dadosAgendamentoSchema.recorrencia`            | ganha `quinzenal`, `bimestral`, `trimestral`, `semestral`, `anual`; campo opcional `ocorrencias`                                                             | ampliação                                                              |
| `PixServico.atualizarAgendamento`               | continua `PATCH` no BFF; o BFF monta o pedido completo e chama `POST .../substituicao` (cancela e cria); a resposta traz o **novo** `id`                     | sim para quem guarda o `id` depois de editar: o IB relê a lista (10.4) |
| `cobrarPixSchema`                               | campos opcionais `tipo` (padrão `estatico`, o comportamento de hoje) e `validadeHoras`                                                                       | não                                                                    |
| `statusCobrancaSchema`                          | ganha `removida`; `aberta` = `ativa` do core, `paga` = `concluida`                                                                                           | ampliação                                                              |
| `devolverPixSchema`                             | campo opcional `confirmacao`                                                                                                                                 | não                                                                    |
| `aprovacaoCoreSchema.alvo` (SDD-04)             | variantes `{ tipo: 'pix_envio', pix: pixTransacaoCoreSchema }` e `{ tipo: 'pix_agendamento', agendamento: pixAgendamentoCoreSchema }`                        | ampliação prevista no SDD-04                                           |
| `pendenciaSchema` (`aprovacoes.ts`)             | o campo `devolucaoPix` de hoje continua; o BFF preenche a partir do alvo `pix_envio` com `natureza = 'devolucao'`                                            | não                                                                    |
| `operacaoCoreSchema.tipo`, `tipoBloqueioSchema` | tipos de 3.13                                                                                                                                                | ampliação                                                              |
| `rotasCoreV1`, `configuracaoParceiroSchema`     | rotas de 4.2 a 4.4 com `exige` da 2.2; campos de 3.16                                                                                                        | não                                                                    |
| Novo `brcode.ts` no pacote                      | `lerBrCode(payload)` e `montarBrCode(...)` (TLV, CRC16-CCITT), movidos de `apps/ib/src/features/pix/lib/brcode.ts`, para o core e o IB usarem a mesma função | não (o IB passa a importar do pacote)                                  |

### 4.6 O que o BFF expõe ao front

O contrato do BFF já existe em `PixServico` (`pix.ts`); o BFF troca o `501` de hoje por chamadas ao core.

| Rota do BFF (comentário em `PixServico`)                                                                                                  | Chama no core                                                          | Observação                                                                                                                                                                 |
| ----------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /contas/{conta}/pix/painel`                                                                                                          | `GET .../pix/painel`                                                   | centavos → reais; `aprovacoesPendentes` = Pix que **eu** posso decidir                                                                                                     |
| `GET`, `POST /contas/{conta}/pix/chaves`                                                                                                  | `GET`, `POST .../pix/chaves` ou `.../chaves/reivindicacoes`            | `portabilidade: true` vai para reivindicações com `modo = 'portabilidade'`                                                                                                 |
| `DELETE /contas/{conta}/pix/chaves/{chaveId}`                                                                                             | `POST .../chaves/{id}/exclusao`                                        |                                                                                                                                                                            |
| rotas novas do BFF (propostas): `POST .../chaves/{id}/posse`, `.../reenvio`, `.../cancelamento`, `.../resposta`, `POST .../pix/consultas` | as de mesmo nome                                                       | a tela de chaves e a tela Pagar passam a usá-las (10.4)                                                                                                                    |
| `POST /contas/{conta}/pix/pagamentos`                                                                                                     | `POST .../pix/consultas` (se ainda não houver) e `POST .../pix/envios` | `id` do pedido vira `Idempotency-Key`; `liquidado` → `pixTransacaoSchema` `concluido`; `processando` → `202` e o front consulta `GET .../envios/{id}` a cada 2 s, até 30 s |
| `GET`, `POST`, `PATCH`, `DELETE .../pix/agendamentos`                                                                                     | rotas de agendamentos                                                  | `PATCH` → `POST .../substituicao` (cancela e cria); `DELETE` → `POST .../cancelamento`                                                                                     |
| `GET`, `POST .../pix/cobrancas`                                                                                                           | rotas de cobranças                                                     |                                                                                                                                                                            |
| `GET .../transacoes/{id}/devolucoes/disponivel`, `POST .../devolucoes`                                                                    | rotas de devolução                                                     | acima da alçada o core devolve `aprovacao`; o BFF responde como a fila responde hoje                                                                                       |

---

## 5. Regras e invariantes

Numeração própria (R5-xx) para não confundir com o SDD-00 (R-xx), o SDD-03 (C-xx) e o SDD-04 (R4-xx). Cada regra cita a RN-PIX do PO de onde vem.

**Máquinas de estado**

```mermaid
stateDiagram-v2
  direction LR
  state "Chave" as C {
    [*] --> aguardando_posse: celular, e-mail
    [*] --> registrando: CNPJ, aleatória (DICT fora)
    [*] --> ativa: CNPJ, aleatória (DICT ok)
    [*] --> aguardando_doador: portabilidade ou reivindicação de entrada
    aguardando_posse --> registrando: código certo
    aguardando_posse --> expirada: prazo ou tentativas
    registrando --> ativa: DICT registrou
    registrando --> recusada: DICT recusou
    aguardando_doador --> ativa: doador confirmou ou prazo
    aguardando_doador --> recusada
    aguardando_doador --> cancelada: cliente cancelou
    ativa --> excluida: cliente, encerramento, verificação
    ativa --> transferida: saiu por portabilidade ou reivindicação
  }
```

```mermaid
stateDiagram-v2
  [*] --> aguardando_aprovacao: acima da alçada (R5-40)
  [*] --> processando: dentro da alçada, SPI
  [*] --> liquidado: dentro da alçada, interna
  aguardando_aprovacao --> processando: última aprovação (SPI)
  aguardando_aprovacao --> liquidado: última aprovação (interna)
  aguardando_aprovacao --> reprovado
  aguardando_aprovacao --> cancelado
  aguardando_aprovacao --> expirado
  processando --> liquidado: SPI confirmou
  processando --> rejeitado: SPI rejeitou (estorno na hora)
  processando --> em_verificacao: sem resposta no prazo (R5-24)
  em_verificacao --> liquidado: conciliação
  em_verificacao --> rejeitado: conciliação
```

`liquidado`, `rejeitado`, `reprovado`, `cancelado` e `expirado` são **finais** para o envio. A devolução de um envio liquidado não muda o envio: é um `pix_recebimento` de natureza `devolucao` ligado a ele (R5-85).

**Princípios**

- **R5-01.** Pix funciona **24 horas, todos os dias** (RN-PIX-01): nenhuma regra do core recusa envio ou recebimento por hora ou dia. As únicas janelas são as dos **pedidos de chave** (R5-16) e os limites do período noturno (R5-50).
- **R5-02.** Valor em centavos inteiros positivos (SDD-00 R-01; RN-PIX-02). O BFF recusa reais com três casas antes de converter (`valorPixSchema` de hoje já faz); o core nunca arredonda. Acima de `limites.valorMaximoOperacaoCentavos`: `422 valor_acima_do_limite` (SDD-00 R-20), antes de qualquer outro limite.
- **R5-03.** Toda escrita do cliente exige `transacional.incluir` (2.2), sessão válida e conta do vínculo (SDD-02 R-10). Sem isso, nada é validado além do necessário para responder `401`/`403`/`404` (como SDD-04 R4-01).
- **R5-04.** O corpo não traz identidade (`executadoPor`, `usuario`): o iniciador vem da sessão (SDD-00 R-18).
- **R5-05.** **EndToEndId** (RN-PIX-03): gerado pelo core **na criação** do envio, uma vez, e nunca muda: `E` (pagamento) ou `D` (devolução) + `pix.ispb` do parceiro pagador (8) + data e hora `AAAAMMDDhhmm` em **UTC** + 11 alfanuméricos aleatórios (`crypto.randomBytes`, alfabeto `[A-Za-z0-9]`). A UQ de `pix_envio.end_to_end_id` garante unicidade; em colisão (improvável), o core gera outro na mesma transação. A composição exata é conferida na norma na etapa X0 (PO: "verificar"); mudar a composição não muda tabela.
- **R5-06.** A conta do **pagador** tem de estar `ativa` (SDD-03 C-01): `bloqueada` ou `encerrada` responde `422 conta_indisponivel` com a mensagem do PO "Esta conta está bloqueada para enviar Pix. Fale com o banco." (RN-PIX-06). Recebimento: R5-46.

**Chaves**

- **R5-10.** Limite de chaves **vivas** (`aguardando_posse`, `registrando`, `aguardando_doador`, `ativa`) por conta: `pix.maxChavesPorConta` (padrão 20; o titular é sempre empresa, RN-PIX-12). Atingido: `422 limite_de_chaves` ("Você atingiu o limite de chaves desta conta."). Conferido com a conta travada.
- **R5-11.** **Formato e normalização** (RN-PIX-10): o core aplica `isValidChave` do pacote e normaliza (3.1). CNPJ tem de ser o **CNPJ da empresa titular** da conta (SDD-01 3.3): senão `422 documento_da_chave` ("O CPF/CNPJ da chave precisa ser o do titular da conta.", RN-PIX-11). Chave `cpf` em conta do core: `400 entrada_invalida` (o schema não aceita). Aleatória: o cliente não manda valor; o DICT gera (UUID v4, minúsculas).
- **R5-12.** **Posse** (RN-PIX-14): celular e e-mail nascem `aguardando_posse`; o core gera um código de 6 dígitos (`crypto.randomInt`), grava só o HMAC (3.3) e manda pela porta `Notificador` (SMS ou e-mail; simulado, 5.9). Validade `pix.posse.validadeMinutos` (10), `pix.posse.tentativas` (3) por código. Código certo e dentro do prazo: a chave vai para o registro no DICT (R5-15). Errado: `422 codigo_posse_invalido` ("Código inválido ou expirado. Peça um novo."); na última tentativa errada ou depois do prazo, o código morre (`422 posse_bloqueada` até pedir outro). Reenvio: no máximo 1 por minuto e 5 por chave; depois de 24 h sem posse, a tarefa marca a chave `expirada` (libera a vaga). A confirmação do código **não** pede senha e token: o cadastro já pediu.
- **R5-13.** **Unicidade** (RN-PIX-13): antes de registrar, o core pergunta ao DICT. Chave já nesta conta (viva): `409 chave_ja_na_conta` ("Esta chave já está cadastrada na sua conta."). Chave viva em **outra** conta (deste ou de outro PSP): `409 chave_em_outra_conta`, com `detalhes[0].problema` = `portabilidade` (mesmo titular, CNPJ igual ao da empresa) ou `reivindicacao` (titular diferente, só celular e e-mail), para a tela oferecer o fluxo certo. Nunca cria duplicidade.
- **R5-14.** **Exclusão** (RN-PIX-19): imediata no DICT (porta), a chave vai a `excluida` e some do DICT simulado. Exclusão não mexe em agendamento: ele já guardou o destino (R5-61). Chave com pedido de **saída** em análise (`pix_reivindicacao` sentido `saida` aberta): `409 nao_excluivel` (resolver o pedido antes). Encerramento de conta (SDD-03 C-03) exclui todas as chaves vivas **antes**, com ator `sistema` e `motivo_situacao = 'conta_encerrada'` (RN-PIX-22): a C-03 ganha a condição "nenhuma chave viva" depois dessa exclusão automática.
- **R5-15.** **Registro** (RN-PIX-15): CNPJ e aleatória vão direto ao DICT. DICT respondeu: `ativa` (com `dict_id`). DICT fora ou sem resposta em 5 s: `registrando`, resposta `201` com essa situação ("Chave em registro"), e a tarefa de chaves tenta de novo a cada minuto por até 24 h; depois, `recusada` com `dict_indisponivel`. DICT recusou (chave de outro dono que apareceu entre a consulta e o registro): `recusada` com o motivo.
- **R5-16.** **Horário dos pedidos de chave** (RN-PIX-18): cadastrar, excluir, pedir e cancelar portabilidade ou reivindicação e responder a pedido de outro PSP só entre `pix.chaves.horario.inicio` (inclusive) e `.fim` (exclusive), **horário de Brasília**, todos os dias. Fora: `422 fora_do_horario_chave` ("Este pedido funciona das 8h às 20h. Tente de novo nesse horário."). Consultar chave, listar e confirmar posse: 24 h. Tarefas do sistema (exclusão por encerramento, prazos) não seguem a janela.
- **R5-17.** **Reivindicação de entrada** (RN-PIX-16): só celular e e-mail; exige posse (R5-12) **antes** de abrir no DICT. Aberta, a chave fica `aguardando_doador`; o PSP atual tem `prazoRespostaDias` (7) para responder; ao confirmar ou no fim do prazo sem resposta, o core pede a conclusão; o cliente tem de **confirmar ativamente** até `prazoReivindicacaoDias` (30) do início (`POST /chaves/{id}/resposta` com `confirmar`), senão `expirada`. Enquanto corre, a chave funciona na conta de origem (RN-PIX-16). Restrição de reivindicação de e-mail: D5-07.
- **R5-18.** **Portabilidade de entrada** (RN-PIX-17): o cliente pede; o doador tem `prazoRespostaDias` (7); confirmou: `ativa` aqui; recusou: `recusada`; sem resposta no prazo: o core conclui (conduta a conferir, D5-07). O cliente pode **cancelar** enquanto `aguardando_doador` (`POST /chaves/{id}/cancelamento`). **Saída** (outro PSP pede uma chave desta conta, nos dois tipos): a chave continua `ativa`, a conta recebe uma notificação (porta `Notificador`, decisão de produto do PO) e o painel mostra o pedido; o vínculo com `tr.incluir` confirma (chave vai a `transferida`) ou recusa; sem resposta em 7 dias, portabilidade: o pedido expira e a chave fica; reivindicação: a chave sai (conduta do PO a conferir, D5-07).
- **R5-19.** **Verificação periódica** (RN-PIX-20): com `pix.chaves.verificacaoDias > 0`, uma tarefa diária confere no DICT cada chave `ativa` mais antiga que o ciclo e se o CNPJ ainda é o da empresa; divergência: `excluida` com `verificacao_periodica`, trilha e aviso ao Master. Desligada por padrão até a periodicidade ser conferida (D5-06).

**Consulta e confirmação ao pagador**

- **R5-30.** **Consulta de chave** (RN-PIX-21): exige `tr.incluir`; no máximo `pix.consultas.porMinuto` (30) e `.porDia` (500) **por vínculo**, contadas em `pix_consulta`; acima: `429 muitas_consultas`. Toda consulta é gravada (inclusive `nao_achou`). Chave inexistente: `404 chave_inexistente` ("Chave Pix não encontrada."). DICT fora: `503 dict_indisponivel`.
- **R5-31.** **Envio por chave, QR ou Copia e Cola exige uma consulta** (`via: 'consulta'`): do mesmo vínculo, da mesma conta, com `resultado = 'achou'`, criada há no máximo `pix.consultaValidadeMinutos` (15) e **não usada** por outro envio ou agendamento (UQ parcial em `pix_envio.consulta_id` e `pix_agendamento.consulta_id`). Senão: `404 consulta_inexistente` (de outro vínculo ou conta, sem revelar) ou `422 consulta_expirada` ("Consulte a chave de novo."). O destino do envio é **o da consulta**, gravado no envio: o que o cliente confirmou é o que é pago (RN-PIX-32).
- **R5-32.** **Dado mostrado** (RN-PIX-21, RN-PIX-97): nome do titular, instituição e documento **mascarado**: CPF `***.456.789-**` (6 dígitos do meio); CNPJ **completo** (RN-PIX-21); e-mail e celular da chave, quando o destino veio por eles, mascarados (`fi***@atelieverde.example`, `+55 11 9****-4321`). Agência e número **não** vão ao pagador na consulta por chave. O documento aberto fica só em `pix_consulta.destino` e `pix_envio`.
- **R5-33.** **Leitura de BR Code** (RN-PIX-40 a RN-PIX-44, RN-PIX-48): `lerBrCode` confere TLV, `br.gov.bcb.pix` e CRC16-CCITT; erro: `422 codigo_pix_invalido` ("Código Pix inválido."). Com campo de **saque ou troco**: `422 modalidade_nao_aceita` ("Este tipo de Pix não é aceito aqui."). **Estático**: consulta a chave no DICT como em R5-30; valor do QR, se houver, é **fixo**. **Dinâmico**: a porta `CobrancaRemota` busca o payload pela URL (no simulado, a `pix_cobranca` de outro cliente do core, ou `sim_dict_chave` para bancos fictícios) e devolve valor, txid, vencimento e situação; concluída: `409 cobranca_paga` ("Esta cobrança já foi paga."); removida ou expirada: `409 cobranca_indisponivel` ("Esta cobrança não está mais disponível."). `cobv`: o valor é o que a URL devolve **na data do pagamento** (RN-PIX-43).
- **R5-34.** **Valor de QR** (RN-PIX-44): QR com valor fixo e pedido com `valorCentavos` diferente: `422 valor_do_codigo` ("O valor deste código não pode ser alterado."); pedido sem valor: usa o do QR. QR sem valor e pedido sem valor: `400 entrada_invalida`.
- **R5-35.** **Dados bancários** (RN-PIX-30, RN-PIX-31): o core confere formato, ISPB conhecido (tabela de participantes do SPI; no simulado, `BANCOS` do pacote com o ISPB de cada um, mais os `pix.ispb` dos parceiros), documento válido e tipo de conta (CACC, SVGS, TRAN; **conta salário nunca é destino**: o schema não aceita). Com ISPB de um parceiro do core, o core acha a conta como na TEF (SDD-04 R4-04, sem revelar qual campo errou): ISPB do **próprio** parceiro e conta achada = liquidação interna; não achada = `404 destino_inexistente`.
- **R5-36.** **Contatos** do painel = os destinos dos envios liquidados dos últimos 180 dias, agrupados por documento e chave, com a contagem (`envios`). Não há cadastro de contato Pix nesta versão (favorecidos Pix: "Em breve").

**Envio**

- **R5-20.** Todo envio liquidado ou em processamento tem **uma** operação de débito com lançamentos de soma zero (SDD-00 R-08; 3.14). O saldo só muda na mesma transação que grava o lançamento (SDD-00 R-06).
- **R5-21.** **Ordem das checagens** de um envio (7, ao fim), com a conta travada para saldo e limite (6.1): R5-03 → schema → confirmação → R5-02 → consulta (R5-31) ou destino (R5-35) → R5-34 → limite **por operação** (R5-51) → **alçada** (R5-40: vai para a fila ou segue) → R5-06 → **saldo** (R5-25) → limite do **período** (R5-50) → efetiva.
- **R5-22.** **Liquidação interna** (RN-PIX-36): destino é conta do **mesmo parceiro** (pela consulta: `destino.contaId`; por dados bancários: R5-35). Uma transação trava as duas contas (ordem de id), grava a operação `pix_interno`, o `pix_envio` `liquidado`, o `pix_recebimento` `creditado` com o **mesmo** EndToEndId e `envio_interno_id`, consome o limite e registra a tarifa. Destino de **outro parceiro** do core vai **pelo SPI** (simulado), como qualquer outro banco: nenhuma operação atravessa parceiros (SDD-00 R-11). A conta de destino interna recusa como em R5-46; recusa na liquidação interna é `422 destino_invalido` antes de debitar (nada é lançado).
- **R5-23.** **Liquidação pelo SPI** (RN-PIX-04): **transação 1** (conta e `interna:{p}:pix` travadas): confere tudo, grava o `pix_envio` `processando`, a operação `pix_envio` (débito), o consumo de limite e o uso tarifável; **COMMIT**. Depois, **fora da transação**, chama `Spi.enviar(envio)` (o EndToEndId é a chave de idempotência no SPI) e espera até `pix.spi.esperaRespostaMs` (8 s). Resposta `liquidado`: **transação 2** grava `liquidado` (sem novo lançamento) e o `POST` responde `201`. Resposta `rejeitado`: **transação 2** grava o **estorno** do SDD-00 (R-05) da operação de débito, `rejeitado` com o motivo, o consumo de limite **negativo** na mesma janela (RN-PIX-66) e responde `201 rejeitado` com a mensagem do PO ("Não foi possível concluir o Pix. O valor voltou para a sua conta.", RN-PIX-38). Sem resposta no prazo: responde `202 processando`; o resultado chega depois pela porta (evento) ou pela tarefa (R5-24). O cliente só vê "Pix enviado" em `liquidado` (RN-PIX-04).
- **R5-24.** **Pendências do SPI** (D5-03): a tarefa de pendências (a cada 30 s) pega `processando` com mais de 30 s e pergunta `Spi.consultar(endToEndId)`; resultado conhecido aplica a transação 2 de R5-23; sem resultado depois de `pix.spi.verificacaoMinutos` (30), o envio vai a `em_verificacao` (o dinheiro **continua debitado**, não há segundo débito), aviso no log técnico (nível `aviso`) e na fila de conciliação da retaguarda (`GET /admin/pix/envios?situacao=em_verificacao`), que decide com a referência do SPI (`POST .../conciliacao`). O cliente vê "Em verificação".
- **R5-25.** **Saldo** (RN-PIX-34): `valor ≤ disponível` (SDD-03 C-08), com a conta travada: senão `422 saldo_insuficiente` ("Saldo insuficiente."). A tarifa **não** entra na conta do saldo nesta versão (o cobrador do SDD-03 cobra depois, C-18); ver D5-10. Cheque especial e crédito não entram (PO D-08; SDD-04 fora).
- **R5-26.** **Tarifa** (RN-PIX-07): o titular é sempre PJ, então todo **envio** liquidado chama `registrarUso(tx, { conta, servico: 'pix-pj', origemOperacao })` (SDD-03 C-17) **na transação 1** (ou na interna). A consulta devolve `tarifaPrevistaCentavos` (a função de leitura `tarifaPrevista(conta, 'pix-pj')` do SDD-03, que diz o valor da próxima ordem na competência, ou 0 se gratuita) e o envio a grava em `tarifa_prevista_centavos`. Rejeitado: o uso fica e a tarifa é **isentada** pelo cobrador (C-20) na transação 2 (o Pix não aconteceu). Devolução e recebimento não são tarifados nesta versão (D5-10). Padrão do whitelabel: R$ 0,00 até o parceiro configurar (o perfil da semente do SDD-03 tem `pix-pj` 45 centavos com 200 grátis; o padrão de parceiro novo é sem o serviço = 0).
- **R5-27.** **Mensagem** livre até 140 caracteres (RN-PIX-35), sem quebra de linha; vai no lançamento (`descricao`) e no comprovante.
- **R5-28.** **Comprovante** (RN-PIX-37) = `GET /transacoes/{id}`: valor, data e hora, pagador (nome e CNPJ da empresa), recebedor (nome, documento mascarado, instituição, chave ou agência e conta), EndToEndId, mensagem, situação. Só de `liquidado` (enviado) ou `creditado` (recebido).

**Recebimento**

- **R5-45.** Todo Pix que chega pelo SPI entra por `receberPix(evento)` (5.9), **idempotente pelo EndToEndId** (UQ de `pix_recebimento`, R5-49). O core acha a conta pela chave (`pix_chave` ativa) ou por agência, número e ISPB do parceiro.
- **R5-46.** **Conta recebedora** (RN-PIX-39, PO D-03): `ativa` ou `bloqueada` **aceita** crédito (SDD-03 C-01 e recomendação D3-02); `encerrada` ou inexistente **recusa**: grava `pix_recebimento` `recusado` (sem operação) e devolve a rejeição ao SPI (`AC03`/`AC07`, a conferir); documento ou tipo de conta que não batem (envio por dados bancários): recusa (`motivo_recusa = 'documento'`/`'tipo_conta'`). Bloqueio cautelar de risco do parceiro na entrada (RN-PIX-39): fora desta versão (D5-11).
- **R5-47.** Crédito: operação `pix_recebido` (`interna:{p}:pix` −v, conta +v), `pix_recebimento` `creditado`, na **mesma** transação, com a conta e a interna travadas. Recebimento não consome limite.
- **R5-48.** **Conciliação** (RN-PIX-45): com `txid` igual ao de uma `pix_cobranca` da conta, grava `cobranca_id`; sem, o extrato mostra "recebimento sem identificação" (o BFF escreve o texto). Cobrança **dinâmica** já concluída, expirada ou removida: o SPI não deveria entregar (o pagador leu a situação); se entregar, o core **credita** (o dinheiro é do cliente) **sem** `cobranca_id` e grava aviso no log técnico.
- **R5-49.** Mesmo EndToEndId chegando de novo: devolve o mesmo resultado, sem segundo crédito (a UQ é a rede de segurança).

**Alçada e Aprovações** (SDD-04, aplicado ao Pix)

- **R5-40.** **Alçada de quem inicia** (RN-20, RN-PIX-33; E14 H14.15 g): envio, agendamento e **devolução** com `valorCentavos > alcadaCentavos` da **fotografia da sessão** vão para Aprovações (`precisaAprovacao`, SDD-04 6.3), tenha ou não a caixa Aprovar; alçada 0 manda tudo. Área `transacional`, `tipo = 'Pix'`, `alvo_tipo` `pix_envio` (envio imediato e devolução) ou `pix_agendamento`; faixas da conta (SDD-04 R4-26); `descricao` "Pix para <nome>" ou "Devolução de Pix para <nome>"; `expira_em` = `criada_em + aprovacoes.prazoDias` (SDD-04 R4-31) para envio e devolução, e o fim do dia anterior à primeira ocorrência para agendamento (não executa atrasado, SDD-04 R4-32).
- **R5-41.** Na fila, o envio fica `aguardando_aprovacao`: **nada** é debitado, reservado nem consumido (PO D-07; SDD-04 R4-22 e D4-13). A consulta usada fica presa ao envio, e a **consulta expirada não impede** a aprovação (o destino já está gravado).
- **R5-42.** **Aprovação final** (SDD-04 R4-30): o executor `pix_envio` roda **o mesmo caminho** do envio imediato (R5-06, R5-25, R5-50, R5-22 ou R5-23) com ator = quem deu o último voto e a alçada **não** conferida de novo. Falha por regra desfaz o voto (`recusadas`). No SPI, o voto final faz a transação 1; o envio a `Spi` acontece depois do COMMIT do voto, como em R5-23 (a resposta do voto traz o `pix` em `processando` ou `liquidado`). O executor `pix_agendamento` só ativa o agendamento.
- **R5-43.** Reprovação, cancelamento e expiração do item levam o alvo a `reprovado`, `cancelado`, `expirado` (envio) ou `reprovado`, `cancelado`, `expirado` (agendamento), pelo `aoEncerrar` do executor (SDD-04 6.3). Cancelar pendência: quem iniciou ou o Master (SDD-04 R4-32a).

**Limites Pix** (os do SDD-04 com `tipo = 'Pix'`)

- **R5-50.** **Do período** (RN-PIX-60, RN-PIX-62, RN-PIX-63): `conferirLimite(tx, { tipo: 'Pix', pessoa: destino_pessoa, valorCentavos, cadastrado: true, instante })` e `consumirLimite(...)` do SDD-04 (6.3), na transação que debita, com o período e a janela **do momento da execução** (agendado e aprovado incluídos, RN-PIX-63). Horários: os da conta (SDD-04 3.6, R4-40), um só para todos os tipos. **Ajuste de 23/12 (A4, decisão 12.5):** para o Pix, o noturno começa às **20h ou às 22h**, conforme o campo do parceiro (3.16); 19h e 21h não valem para o Pix, e não há padrão no código. Parceiro com Pix e sem o campo: pergunta PP-3 do mapa. `cadastrado: true` porque o Pix não tem favorecidos nesta versão: o sublimite "não cadastrados" não se aplica ao Pix (é o que o simulado faz, `cabeNoLimite`; D5-09).
- **R5-51.** **Por operação** (SDD-04 R4-41): conferido na entrada (também para agendamento e fila, com o período do momento) e de novo na execução.
- **R5-52.** **Mensagens** (RN-PIX-64): `422 limite_excedido` com `detalhes[0] = { problema: 'limite_periodo' | 'limite_operacao', periodo: 'diurno' | 'noturno', disponivelCentavos }`. Mensagem do core: noturno "Este Pix passa do seu limite noturno. Disponível agora: R$ X. Você pode ajustar o limite em Limites da conta."; diurno "Este Pix passa do seu limite diário. Disponível hoje: R$ X." (o core formata o valor em reais só no texto; o campo é centavos).
- **R5-53.** **Espera do aumento** (RN-PIX-61; SDD-04 D4-06 deixou o prazo do Pix para cá): toda versão nova de `limite_versao` com `tipo = 'Pix'` cujo `total_centavos` (ou `por_operacao_centavos`) seja **maior** que o vigente grava `vigente_desde = now() + pix.limites.esperaAumentoHoras` (24 h), venha do cliente, de pedido aprovado ou da retaguarda; **redução** grava `vigente_desde = now()`. A vigente é a de maior versão já em vigor (3.13), então uma redução depois de um aumento pendente vence o aumento (a versão mais nova ganha). A resposta de `POST /limites/alteracoes` traz `resultado = 'agendado'` com `vigenteDesde` (valor novo do enum, proposta ao SDD-04 4.4); `GET /limites` mostra o aumento pendente. Exceção para a retaguarda: D5-09.
- **R5-54.** **Conta nova** (RN-PIX-65): com `pix.limites.contaNova.dias > 0`, nos primeiros dias desde `conta.aberta_em` o total Pix de cada período é `min(total vigente, tetoCentavos)`. Desligado por padrão (D5-09).
- **R5-55.** **Rejeição na hora** devolve o limite (consumo negativo, R5-23); **devolução recebida depois não** devolve (RN-PIX-66). Devolução **enviada** consome o limite Pix de quem devolve (é o comportamento de hoje na tela Devolver); ver D5-09.

**Agendamento**

- **R5-60.** **Datas** (RN-PIX-50): `primeiraData` entre amanhã e `hoje + pix.agendamento.maxDias` (365, decisão 12.4), fuso do parceiro; hoje ou passado no pedido de **agendar**: `422 data_invalida` ("Escolha uma data a partir de amanhã.", como hoje): o envio imediato é `POST /envios` (o BFF, se a tela mandar data de hoje, chama o envio). `ate` ≥ `primeiraData` e ≤ o máximo; `unica` não aceita `ate` nem `ocorrencias`. Qualquer dia da semana, inclusive feriado (RN-PIX-51).
- **R5-61.** **Destino guardado** (RN-PIX-52): o agendamento grava o destino resolvido no ato (consulta, R5-31). Na **execução**, se o destino veio de chave, o core **consulta o DICT de novo** (sem contar no limite de consultas do cliente); se a chave não existe mais **ou** o documento do titular mudou, a ocorrência **não** é paga: evento `ocorrencia_nao_realizada` com `destino_mudou` e aviso "O destino da chave mudou. O Pix agendado não foi enviado.". Se a chave só mudou de conta **do mesmo titular** (portabilidade), paga para a conta nova. Chave excluída pelo **próprio** recebedor sem nova dona: paga pelos dados guardados (RN-PIX-19).
- **R5-62.** **Ocorrências** (RN-PIX-55): semanal +7 dias, quinzenal +14, mensal e maiores no `dia_do_mes` (ou o dia da `primeiraData`), dia que não existe no mês = último dia do mês. O agendamento vai a `encerrado` depois da última ocorrência (por `ate` ou `ocorrencias_max`).
- **R5-63.** **Editar** (RN-PIX-53): `POST .../agendamentos/{id}/substituicao` com `versaoAtual` cancela o antigo (`substituido`) e cria um novo com `substitui`, **na mesma transação**, passando por todas as regras de criação (consulta nova se o destino mudou, alçada, confirmação). Só agendamento `ativo` ou `aguardando_aprovacao` (`409 nao_editavel`).
- **R5-64.** **Cancelar** (RN-PIX-53): o agendamento inteiro, ou uma ocorrência (`ocorrencia`), até **23h59 do dia anterior** à ocorrência (fuso do parceiro). No dia da ocorrência: `409 nao_cancelavel` para ela. Ocorrência que não é do calendário: `422 ocorrencia_invalida`. Qualquer vínculo com `tr.incluir` cancela (RN-34; SDD-04 R4-35). Cancelado, sem tarifa. Agendamento `aguardando_aprovacao` se cancela pela fila ou por esta rota (cancela o item).
- **R5-65.** **Execução** (RN-PIX-51; decisão 12.4): a tarefa de agendados do SDD-04 (a da T-C1) ganha o executor Pix, nas horas de `pix.agendamento.tentativas` (6h, 12h e 16h, fuso do parceiro). Para cada ocorrência devida hoje e ainda sem `pix_envio`: R5-61, e o caminho do envio imediato (R5-06, R5-25, R5-50, R5-22 ou R5-23) com ator `sistema` e **sem** alçada (já conferida na criação ou na aprovação). Falha de regra na primeira tentativa: evento `tentativa` e segue; na **última**: evento `ocorrencia_nao_realizada` com o motivo e aviso ao cliente ("não realizado", RN-PIX-51); a ocorrência seguinte continua valendo. Chave interna `pixagendado:{agendamentoId}:{ocorrencia}:{tentativa}` (R4-39); a UQ (`agendamento_id`, `ocorrencia`) do `pix_envio` impede duas execuções.
- **R5-66.** **Saldo não reservado** (RN-PIX-54): agendar não lança nem consome. O BFF mostra as próximas ocorrências como futuros no extrato (SDD-03 C-10), a partir de `GET /agendamentos`.
  - **R5-66a. Consultar saldo não autoriza o débito** (decisão do Tide, 19/12/2026; Ajuste 22, cartão P122-PO-AJUSTE-22-AGENDAMENTO-SEM-RESERVA; mesma regra do SDD-04 R4-34a). Criar, editar ou aprovar um Pix agendado **não muda o disponível** da conta. Um saldo mostrado ao agendar só informa. Em cada ocorrência, o executor (R5-65) segue o caminho do envio imediato, e o saldo é conferido pelo domínio de contas **na mesma operação** do débito local, com a conta travada (R5-25; SDD-03 C-08); saldo lido antes não serve de autorização. Faltando saldo na tentativa: **nenhum débito**, evento `tentativa` (ou `ocorrencia_nao_realizada`, na última) com `saldo_insuficiente`, mantidas as horas e as tentativas da R5-65. Ficam **separadas** duas coisas: (1) autorizar e debitar localmente, que é o que esta regra trata; (2) a confirmação da liquidação pelo sistema externo do Pix, que segue o fluxo do envio (R5-22, R5-23) e não é antecipada nem garantida pelo agendamento. Outros serviços pedem saldo e débito pelo contrato do core de contas, sem ler as tabelas do razão. Reserva na fila de aprovação, barrar no cadastro e dinheiro em garantia: dúvidas do SDD-04 (D4-13 e D4-17).
- **R5-67.** Conta com agendamento `ativo` ou `aguardando_aprovacao` não pode ser encerrada (SDD-03 C-03, `detalhes: ['agendamento']`), como no SDD-04 R4-36.

**QR Code de cobrança**

- **R5-70.** **Gerar** (RN-PIX-41, RN-PIX-42, RN-PIX-46): exige chave da conta `ativa` (`422 chave_nao_ativa`). Estático: valor opcional, sem validade, txid de 1 a 25 alfanuméricos (ou `***`), nome do recebedor (razão social, cortada em 25) e cidade (cortada em 15). Dinâmico: valor obrigatório, txid de 26 a 35, `validadeHoras` entre 1 e 720 (padrão 24; fora: `422 validade_invalida`), payload com a URL do core (no simulado, `pix.exemplo/{parceiro}/cob/{txid}`). `txid` repetido no parceiro: `409 txid_em_uso`.
- **R5-71.** Estático aceita **vários** pagamentos; dinâmico, **um** (UQ parcial de `pix_recebimento.cobranca_id`).
- **R5-72.** Situação mostrada: `removida` (gravada); `concluida` se dinâmico com recebimento; `expirada` se dinâmico com `expira_em < now()`; senão `ativa`. **Remover** (`POST .../remocao`): só `ativa` (`409 nao_removivel`).

**Devolução**

- **R5-80.** **Quem devolve** (RN-PIX-70; matriz 5.1): o recebedor, com `tr.incluir`, confirmação e alçada (R5-40). Só Pix **recebido** com `natureza = 'pagamento'` e `creditado` (devolução de devolução: `422 nao_devolvivel`).
- **R5-81.** **Prazo**: até `pix.devolucao.prazoDias` (90) dias corridos da `liquidado_em` do recebido; depois: `422 devolucao_fora_do_prazo`.
- **R5-82.** **Saldo devolvível** = `valor recebido − soma das devoluções com situação em (aguardando_aprovacao, processando, liquidado, em_verificacao)` (inclusive as do MED). Uma devolução acima: `422 devolucao_acima_do_recebido` ("O valor devolvido passa do valor recebido."). Conferido com a conta travada; **pendentes na fila contam** (para duas devoluções na fila não passarem juntas do valor).
- **R5-83.** A devolução é um **envio** (`finalidade = 'devolucao'`, EndToEndId com `D`, `devolucao_de`), para os dados do pagador do recebido, pela mesma liquidação (interna se o recebido foi interno). Passa por saldo (R5-25) e limite (R5-55).
- **R5-84.** **Motivo** (RN-PIX-71): o cliente escolhe entre `erro_pagador`, `erro_banco`, `pedido_recebedor`, `outro` (texto até 140); o core traduz para o código ISO do SPI (mapa em configuração da plataforma, a conferir no Manual do SPI); `FR01` é só do MED.
- **R5-85.** **Devolução recebida** (de um Pix que esta conta **enviou**, RN-PIX-72, RN-PIX-74): entra por `receberPix` com `natureza = 'devolucao'` e o EndToEndId original; credita na hora (operação `pix_devolucao_recebida`), mesmo com a conta `bloqueada`; **não** devolve limite (R5-55). Conta **encerrada**: o crédito não pode ser recusado (RN-PIX-72): o valor vai para `interna:{p}:pix` com `pix_recebimento` `recusado` e motivo `conta_encerrada`, e a retaguarda resolve (PO D-11; D5-13).

**MED**

- **R5-90.** **Abertura pelo pagador** (RN-PIX-80, RN-PIX-81): o cliente relata (`POST /transacoes/{id}/contestacoes`) ou a retaguarda registra (`POST /admin/pix/meds`); só Pix **enviado** `liquidado` pelo SPI ou interno, dentro de `pix.med.prazoContestacaoDias` (90) da liquidação (`422 contestacao_fora_do_prazo`); uma contestação aberta por envio (`409 contestacao_existente`). Fica `registrada`; a Sinergia avalia e, com indício, **notifica** (`.../notificacao`, porta `Dict`): `notificada`. `pedido_devolucao` (RN-PIX-73) **não** é MED: só avisa o recebedor (porta `Notificador`, ou notificação no IB se o recebedor é cliente do core) e fica registrado.
- **R5-91.** **Lado recebedor** (RN-PIX-82): chega a notificação (porta `Dict`, `receberNotificacaoMed`); o core abre `pix_med` lado `recebedor` e, na mesma transação, cria um **bloqueio** `cautelar_pix` (SDD-03 C-26) de `min(valor contestado, saldo devolvível do recebido, disponível)`; o que faltar **não** é bloqueado depois nesta versão (rastreamento do MED 2.0, D5-12). Situação `bloqueio_cautelar`. O cliente vê o valor bloqueado, o motivo e o prazo (`GET /meds`) e manda a defesa (`POST /meds/{id}/defesa`, RN-PIX-84).
- **R5-92.** **Análise**: a retaguarda decide até `prazo_analise` (`pix.med.prazoAnaliseHoras`, a conferir): `devolver` (total), `devolver_parcial` (`valorCentavos` ≤ bloqueado), `liberar` ou `recusar`. Sem decisão no prazo, a tarefa de MED avisa a retaguarda (nível `aviso`) e **não** decide sozinha (D5-11).
- **R5-93.** **Devolver pelo MED** (RN-PIX-85): numa transação, libera o bloqueio (SDD-03 C-28) do valor e grava a devolução (`pix_envio` `finalidade = 'devolucao'`, motivo `FR01`, operação `pix_med_devolucao`) para o pagador, **sem** alçada, limite nem confirmação do cliente (é ordem do banco); a soma de todas as devoluções do Pix nunca passa do valor original (R5-82). Fora do prazo de 90 dias da devolução comum, o MED ainda devolve dentro do prazo próprio (RN-PIX-85). **Liberar**: libera o bloqueio, sem lançamento.
- **R5-94.** **Lado pagador**, resultado: a devolução pelo MED chega como devolução recebida (R5-85) ligada ao envio; o `pix_med` vai a `devolvida`, `devolvida_parcial` ou `recusada` (notificação do DICT).

**Portas e simulação**

- **R5-95.** O core fala com o mundo do Pix por quatro portas (5.9). As implementações **simuladas** (dev, demo, testes) são determinísticas: o SPI simulado consulta `sim_dict_chave` e a conta de destino; destino num **parceiro do core** = entrega pelo `receberPix` daquele parceiro (duas operações, uma em cada parceiro, mesmo EndToEndId); destino em banco fictício = obedece ao `comportamento` (`aceita`, `rejeita` com o motivo, `sem_resposta`, `lenta` = responde depois de `esperaRespostaMs`). Nunca chama rede.

**Invariantes (conferidas pela tarefa diária do SDD-00 9.3, item 4)**

- **I5-01.** Todo `pix_envio` em `processando`, `liquidado`, `em_verificacao` ou `rejeitado` tem exatamente uma operação de débito de `−valor_centavos` na conta do pagador, de soma zero; todo `rejeitado` tem o estorno dela.
- **I5-02.** Para todo `pix_recebimento` de natureza `pagamento`: `soma(devoluções não rejeitadas, inclusive MED) ≤ valor_centavos`.
- **I5-03.** Toda liquidação interna tem um `pix_envio` e um `pix_recebimento` com o mesmo EndToEndId e uma só operação `pix_interno`.
- **I5-04.** Saldo de `interna:{p}:pix` = soma dos envios pelo SPI não rejeitados − soma dos recebidos pelo SPI creditados (inclusive devoluções e os recusados de conta encerrada, R5-85).
- **I5-05.** Nenhuma chave viva aparece duas vezes no core (índice de 3.1) e toda chave `ativa` tem `dict_id`.
- **I5-06.** Toda cobrança dinâmica tem no máximo um recebimento.
- **I5-07.** Todo bloqueio `cautelar_pix` tem um `pix_med` e o valor bloqueado ≤ saldo devolvível do recebido.
- **I5-08.** Nenhum `pix_envio` fica em `processando` por mais de `verificacaoMinutos` + 5 min (a conferência avisa se a tarefa parou).

### 5.9 As portas do Pix

```ts
interface Dict {
  consultarChave(
    chave: string,
    pagador: { ispb: string; documento: string },
  ): Promise<DestinoDict | null>
  registrarChave(p: { tipo; valor?; conta: ContaDict }): Promise<{ dictId: string; valor: string }> // aleatória: valor gerado
  excluirChave(dictId: string, motivo: string): Promise<void>
  abrirReivindicacao(p: {
    tipo: 'portabilidade' | 'reivindicacao'
    chave
    conta
  }): Promise<{ processo: string }>
  responderReivindicacao(processo: string, decisao: 'confirmar' | 'recusar'): Promise<void>
  concluirReivindicacao(processo: string): Promise<void>
  cancelarReivindicacao(processo: string): Promise<void>
  notificarInfracao(p: {
    endToEndId
    tipo
    valorCentavos
    relato
  }): Promise<{ notificacao: string }>
}
interface Spi {
  enviar(
    envio: OrdemPix,
  ): Promise<
    { resultado: 'liquidado' | 'rejeitado'; motivo?: string; liquidadoEm?: string } | 'sem_resposta'
  >
  consultar(
    endToEndId: string,
  ): Promise<{ resultado: 'liquidado' | 'rejeitado' | 'desconhecido'; motivo?: string }>
}
interface CobrancaRemota {
  buscar(url: string, dataPagamento: string): Promise<CobrancaLida>
}
interface Notificador {
  enviarCodigo(destino: string, codigo: string): Promise<void>
  avisar(conta: string, aviso: AvisoPix): Promise<void>
}
// Eventos que chegam de fora viram chamadas internas do core (com idempotência própria):
//   receberPix(evento)            → R5-45 a R5-49, R5-85
//   resultadoEnvio(e2e, resultado) → transação 2 de R5-23
//   pedidoSobreChave(evento)       → R5-18 (saída)
//   respostaReivindicacao(evento)  → R5-17, R5-18 (entrada)
//   notificacaoMed(evento)         → R5-91, R5-94
```

- Nenhuma porta é chamada **dentro** de uma transação que trava conta (o mesmo cuidado do SDD-04 5.1): consulta e registro de chave acontecem antes da transação; `Spi.enviar` depois do COMMIT.
- O código simulado de posse, em `demo`, também vai para o log técnico com nível `info` e o texto `codigo_posse_demo` (para a demonstração funcionar sem SMS); fora de `demo`, nunca.
- A integração real (participação direta ou indireta, provedor, mensageria) é a D5-01.

---

## 6. Concorrência e idempotência

### 6.1 Travas

Ordem global (SDD-00 6.1, SDD-04 6.1): parceiro → empresa → **contas** (todas as envolvidas, inclusive `interna:{p}:pix`, em ordem crescente de `id`) → registro de domínio (`pix_envio`, `pix_agendamento`, `pix_chave`, `aprovacao`, `pix_med`) → vínculo. **Nunca** travar registro de domínio antes da conta. **Nenhuma porta externa** é chamada com trava aberta (5.9).

| Operação                                    | O que trava (nessa ordem)                                                                                                      | Por quê                                                                                                                      |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| Envio pelo SPI, transação 1                 | conta do pagador e `interna:{p}:pix`                                                                                           | saldo, disponível e uso do limite lidos e gravados sob a mesma trava; dois Pix simultâneos não passam juntos do limite       |
| Envio pelo SPI, transação 2 (resultado)     | `pix_envio FOR UPDATE`; se rejeitado, antes as contas (pagador e interna) → `pix_envio`                                        | resposta do SPI e tarefa de pendências ao mesmo tempo: quem pega primeiro aplica; o outro vê a situação final e não faz nada |
| Liquidação interna                          | as duas contas (ordem de id)                                                                                                   | A→B e B→A ao mesmo tempo sem impasse                                                                                         |
| Recebimento pelo SPI                        | conta do recebedor e `interna:{p}:pix`                                                                                         | crédito e UQ do EndToEndId                                                                                                   |
| Envio para a fila, agendar, editar          | conta do pagador (e `pix_agendamento FOR UPDATE` na edição)                                                                    | `versaoAtual`, consulta não reutilizada                                                                                      |
| Voto final de item Pix                      | contas do alvo → `aprovacao FOR UPDATE` → `pix_envio`                                                                          | igual ao SDD-04 6.1                                                                                                          |
| Execução de ocorrência agendada             | lê os ids sem trava; por ocorrência: contas → `pix_agendamento FOR UPDATE` → confere `ativo` e a ocorrência sem envio          | corrida com o cancelamento (mesma ordem); várias instâncias; a UQ (`agendamento_id`, `ocorrencia`) é a rede                  |
| Cancelar agendamento ou ocorrência          | conta → `pix_agendamento FOR UPDATE`                                                                                           | quem pega primeiro decide; o outro recebe `409 nao_cancelavel`                                                               |
| Devolução                                   | conta do recebedor original (e a interna, ou a outra conta se interna) → linhas de `pix_envio` com `devolucao_de` = o recebido | soma das devoluções (R5-82) sob a mesma trava: duas devoluções juntas não passam do valor                                    |
| Chave: cadastrar, pedir, excluir, responder | conta → `pix_chave FOR UPDATE`                                                                                                 | limite de chaves (R5-10); a UQ parcial de `valor` é a rede entre contas                                                      |
| Posse (código)                              | `pix_chave FOR UPDATE` → conta as tentativas                                                                                   | duas tentativas juntas não passam do limite; a PK da tentativa é a rede                                                      |
| MED: bloqueio cautelar, decisão             | conta do recebedor → `pix_med FOR UPDATE` (→ `bloqueio`)                                                                       | bloqueio e devolução sob a trava da conta (SDD-03 6)                                                                         |

- **Contas internas** (`interna:{p}:pix`) entram em todo envio e recebimento pelo SPI e viram fila única por parceiro. Aceito na v1 (volume da demonstração); o plano para quando pesar está na D5-14.
- **Tarefas** (agendados Pix, pendências do SPI, prazos de chave e reivindicação, expiração de posse, MED, verificação periódica): uma instância por vez, com `pg_try_advisory_lock` de chave fixa por tarefa (SDD-04 6.1).
- Espera, impasse e `503 tente_novamente`: SDD-00 6.1.

### 6.2 Idempotência

Toda escrita usa `Idempotency-Key` (SDD-00 6.2). O resumo do pedido **não** inclui o id da `confirmacao` (SDD-04 6.2). Erro de negócio (`409`, `422`) guardado e devolvido igual nas repetições.

| Escopo                                                                            | Chave                                                          | Observação                                                                                                                                                                                          |
| --------------------------------------------------------------------------------- | -------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pix.envios.criar`                                                                | do front, uma por "Confirmar Pix" (o `id` do pedido de hoje)   | a mesma resposta volta. Se a primeira deu `202 processando`, a repetição devolve o **estado atual** do envio (`liquidado` ou `rejeitado` quando já houver), com `Idempotent-Replayed: true` (R5-23) |
| `pix.consultas.criar`                                                             | do front                                                       | repetir não conta outra consulta no limite                                                                                                                                                          |
| `pix.agendamentos.criar`, `.editar`, `.cancelar`                                  | do front                                                       |                                                                                                                                                                                                     |
| `pix.devolucoes.criar`                                                            | do front                                                       |                                                                                                                                                                                                     |
| `pix.chaves.cadastrar`, `.pedir`, `.excluir`, `.cancelar`, `.responder`, `.posse` | do front                                                       | a posse com código errado guarda o `422` (o cliente digita de novo com chave nova)                                                                                                                  |
| `pix.cobrancas.criar`, `.remover`                                                 | do front                                                       |                                                                                                                                                                                                     |
| `pix.contestacoes.criar`, `pix.meds.defesa`                                       | do front                                                       |                                                                                                                                                                                                     |
| `admin.pix.meds.*`, `admin.pix.envios.conciliar`                                  | do BFF da retaguarda                                           | por envio de formulário                                                                                                                                                                             |
| `pix.spi.enviar`                                                                  | o **EndToEndId** (no SPI)                                      | reenvio depois de falha de rede nunca gera segunda liquidação                                                                                                                                       |
| `pix.spi.receber`                                                                 | o EndToEndId recebido (UQ de `pix_recebimento`)                | R5-49                                                                                                                                                                                               |
| `pix.agendados.executar`                                                          | interna `pixagendado:{agendamentoId}:{ocorrencia}:{tentativa}` | R5-65                                                                                                                                                                                               |
| `pix.dict.*` (eventos de reivindicação e MED)                                     | id do processo ou da notificação no DICT                       | UQ de `pix_reivindicacao.dict_processo` e `pix_med.dict_notificacao`                                                                                                                                |

O BFF, em `503 tente_novamente`, **não** repete sozinho; o front repete com a mesma chave (SDD-00 10.3). Em `202`, o front **não** reenvia: consulta `GET /envios/{id}`.

### 6.3 Funções do SDD-04 e do SDD-03 que este módulo usa (mesma transação, conta já travada)

`conferirLimite`, `consumirLimite`, `enfileirarAprovacao`, `registrarExecutor('pix_envio' | 'pix_agendamento', ...)`, `precisaAprovacao` (SDD-04 6.3); `registrarUso`, `tarifaPrevista` (leitura), `bloquear`, `liberarBloqueio` (SDD-03). Este SDD **não** reimplementa fila, limite, tarifa nem bloqueio. Ele expõe para o SDD-03 a consulta `existeAgendamentoPixVivo(tx, conta)` e a ação `excluirChavesDaConta(tx, conta)` (R5-14, R5-67), chamadas no encerramento.

---

## 7. Erros

Formato `erroCoreSchema` (SDD-00 7.1). Códigos novos ou com uso novo (os do SDD-00 e do SDD-04 continuam):

| HTTP | `erro`                                         | Mensagem                                                                                       | Quando                                                      | O BFF traduz para                    |
| ---- | ---------------------------------------------- | ---------------------------------------------------------------------------------------------- | ----------------------------------------------------------- | ------------------------------------ |
| 400  | `entrada_invalida`                             | Confira os dados enviados.                                                                     | schema (inclui chave `cpf` em conta do core, valor ausente) | `400 validacao`                      |
| 403  | `sem_permissao`                                | Você não tem permissão para esta operação.                                                     | R5-03 (Visualizar sem Incluir, H14.15 b)                    | `403 sem_permissao`                  |
| 403  | `produto_indisponivel`                         | Este serviço não está disponível.                                                              | parceiro sem `pix` (SDD-00 R-19)                            | `403 sem_permissao`                  |
| 404  | `chave_inexistente`                            | Chave Pix não encontrada.                                                                      | R5-30 (RN-PIX-21); chave de outra conta no `{id}`           | `404 nao-encontrado`, mesma mensagem |
| 404  | `consulta_inexistente`                         | Consulte a chave de novo.                                                                      | R5-31 (de outro vínculo ou conta, sem revelar)              | `400 validacao`                      |
| 404  | `pix_inexistente`                              | Pix não encontrado.                                                                            | id de outra conta ou parceiro                               | `404 nao-encontrado`                 |
| 404  | `agendamento_inexistente`                      | Agendamento não encontrado.                                                                    | idem                                                        | `404 nao-encontrado` (texto de hoje) |
| 404  | `destino_inexistente`                          | Conta de destino não encontrada. Confira os dados.                                             | R5-35                                                       | `404 nao-encontrado`                 |
| 404  | `med_inexistente`                              | Contestação não encontrada.                                                                    | —                                                           | `404 nao-encontrado`                 |
| 409  | `chave_ja_na_conta`                            | Esta chave já está cadastrada na sua conta.                                                    | R5-13 (RN-PIX-13)                                           | `409 validacao`                      |
| 409  | `chave_em_outra_conta`                         | Esta chave está cadastrada em outra conta. Você pode pedir a portabilidade ou a reivindicação. | R5-13 (`detalhes[0].problema`)                              | `409 validacao` com o detalhe        |
| 409  | `chave_inexistente_no_dict`                    | Esta chave não está cadastrada em outro banco.                                                 | pedido de portabilidade de chave que não existe             | `409 validacao`                      |
| 409  | `chave_sem_posse_pendente`                     | Esta chave não espera código.                                                                  | R5-12                                                       | `409 validacao`                      |
| 409  | `sem_pedido_pendente`                          | Não há pedido para responder nesta chave.                                                      | R5-18                                                       | `409 validacao`                      |
| 409  | `nao_excluivel`                                | Responda ao pedido de portabilidade antes de excluir a chave.                                  | R5-14                                                       | `409 validacao`                      |
| 409  | `nao_cancelavel`                               | Este agendamento não pode mais ser cancelado.                                                  | R5-64; chave fora de `aguardando_doador`                    | `409 validacao`                      |
| 409  | `nao_editavel`                                 | Este agendamento não pode mais ser alterado.                                                   | R5-63                                                       | `409 validacao`                      |
| 409  | `cobranca_paga`                                | Esta cobrança já foi paga.                                                                     | R5-33 (RN-PIX-42)                                           | `409 validacao`, mesma mensagem      |
| 409  | `cobranca_indisponivel`                        | Esta cobrança não está mais disponível.                                                        | R5-33 (RN-PIX-42)                                           | idem                                 |
| 409  | `nao_removivel`                                | Este QR Code já foi pago.                                                                      | R5-72                                                       | `409 validacao`                      |
| 409  | `txid_em_uso`                                  | Este identificador já foi usado em outro QR Code.                                              | R5-70                                                       | `409 validacao`                      |
| 409  | `contestacao_existente`                        | Já existe uma contestação para este Pix.                                                       | R5-90                                                       | `409 validacao`                      |
| 409  | `med_encerrado`, `nao_conciliavel`             | Este caso já foi encerrado.                                                                    | R5-92, R5-24                                                | só retaguarda / `409 validacao`      |
| 422  | `chave_invalida`                               | Chave Pix inválida.                                                                            | R5-11 (texto de hoje)                                       | `400 validacao`                      |
| 422  | `documento_da_chave`                           | O CPF/CNPJ da chave precisa ser o do titular da conta.                                         | R5-11 (RN-PIX-11)                                           | `400 validacao`                      |
| 422  | `limite_de_chaves`                             | Você atingiu o limite de chaves desta conta.                                                   | R5-10 (RN-PIX-12)                                           | `422 limite`                         |
| 422  | `codigo_posse_invalido`, `posse_bloqueada`     | Código inválido ou expirado. Peça um novo.                                                     | R5-12 (RN-PIX-14)                                           | `400 validacao`                      |
| 422  | `fora_do_horario_chave`                        | Este pedido funciona das 8h às 20h. Tente de novo nesse horário.                               | R5-16 (RN-PIX-18; horário vem da configuração)              | `422 limite`                         |
| 422  | `modo_invalido`                                | Reivindicação vale só para celular e e-mail.                                                   | R5-17                                                       | `400 validacao`                      |
| 422  | `codigo_pix_invalido`                          | Código Pix inválido.                                                                           | R5-33 (RN-PIX-40)                                           | `400 validacao`                      |
| 422  | `modalidade_nao_aceita`                        | Este tipo de Pix não é aceito aqui.                                                            | R5-33 (RN-PIX-48)                                           | `400 validacao`                      |
| 422  | `valor_do_codigo`                              | O valor deste código não pode ser alterado.                                                    | R5-34 (RN-PIX-44)                                           | `400 validacao`                      |
| 422  | `consulta_expirada`                            | Consulte a chave de novo.                                                                      | R5-31                                                       | `400 validacao`                      |
| 422  | `conta_indisponivel`                           | Esta conta está bloqueada para enviar Pix. Fale com o banco.                                   | R5-06 (RN-PIX-06; mensagem própria nas rotas Pix)           | `422 limite`                         |
| 422  | `saldo_insuficiente`                           | Saldo insuficiente.                                                                            | R5-25                                                       | `422 limite`                         |
| 422  | `limite_excedido`                              | (texto de R5-52, com o disponível)                                                             | R5-50 a R5-52 (`detalhes[0]`)                               | `422 limite`, mesma mensagem         |
| 422  | `data_invalida`                                | Escolha uma data a partir de amanhã.                                                           | R5-60                                                       | `400 validacao`                      |
| 422  | `ocorrencia_invalida`                          | Esta data não faz parte do agendamento.                                                        | R5-64                                                       | `400 validacao`                      |
| 422  | `chave_nao_ativa`                              | Escolha uma chave Pix ativa.                                                                   | R5-70 (texto de hoje)                                       | `400 validacao`                      |
| 422  | `validade_invalida`                            | Escolha uma validade entre 1 hora e 30 dias.                                                   | R5-70                                                       | `400 validacao`                      |
| 422  | `devolucao_acima_do_recebido`                  | O valor devolvido passa do valor recebido.                                                     | R5-82 (RN-PIX-70)                                           | `422 limite`                         |
| 422  | `devolucao_fora_do_prazo`                      | O prazo para devolver este Pix terminou.                                                       | R5-81                                                       | `422 limite`                         |
| 422  | `nao_devolvivel`                               | Este Pix não pode ser devolvido.                                                               | R5-80                                                       | `422 limite`                         |
| 422  | `contestacao_fora_do_prazo`, `nao_contestavel` | Este Pix não pode mais ser contestado.                                                         | R5-90                                                       | `422 limite`                         |
| 422  | `valor_acima_do_bloqueado`                     | (SDD-03)                                                                                       | R5-92 (devolução parcial maior que o bloqueado)             | só retaguarda                        |
| 422  | `confirmacao_invalida`                         | Senha ou token inválidos.                                                                      | SDD-01 R-29                                                 | igual                                |
| 429  | `muitas_consultas`                             | Muitas consultas seguidas. Aguarde um minuto.                                                  | R5-30, R5-12 (reenvio)                                      | `429` igual                          |
| 503  | `dict_indisponivel`                            | Não foi possível consultar a chave agora. Tente de novo em instantes.                          | R5-30                                                       | `503`                                |

Ordem das checagens de um envio (o mesmo pedido dá sempre o mesmo erro): `401` → `409 conta_trocada` → `403` → `400` → `422 confirmacao_invalida` → `422 valor_acima_do_limite` → `404 consulta_inexistente` / `422 consulta_expirada` / `404 destino_inexistente` → `422 valor_do_codigo` → `422 limite_excedido` (por operação) → alçada (fila ou segue) → `422 conta_indisponivel` → `422 saldo_insuficiente` → `422 limite_excedido` (período). Como no SDD-04 R4-11, a `confirmacao` só é consumida quando o pedido é aceito (`201`, `202` ou fila).

Rejeição do SPI **não** é erro HTTP: é `201` com `resultado = 'rejeitado'` e o motivo traduzido (RN-PIX-38). Tradução mínima (códigos a conferir no Manual do SPI): conta inexistente ou encerrada → "A conta de destino não existe mais."; titular não confere → "Os dados do recebedor não conferem."; conta bloqueada → "A conta de destino não pode receber."; valor acima do aceito → "O banco do recebedor recusou o valor."; outro → mensagem padrão do PO.

---

## 8. Auditoria e log

### 8.1 Ações da trilha (`core.trilha`; entram no `catalogoTrilha` do SDD-10 8.1, categoria `operacoes`)

Confirma os nomes reservados `pix.chave.registrar` e `pix.chave.excluir` do SDD-10 e acrescenta:

| `acao`                                                                | Alvo        | `antes` / `depois`                                                                                     |
| --------------------------------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------ |
| `pix.chave.registrar`                                                 | chave       | `depois`: tipo, valor **mascarado** (e-mail e celular), origem, situação                               |
| `pix.chave.situacao`                                                  | chave       | situação de → para, motivo (posse, registro, recusa, expiração, verificação, saída)                    |
| `pix.chave.excluir`                                                   | chave       | `antes`: tipo, valor mascarado; motivo (`cliente`, `conta_encerrada`, `verificacao_periodica`)         |
| `pix.chave.reivindicacao`                                             | chave       | tipo, sentido, situação de → para, prazos                                                              |
| `pix.envio.criar`                                                     | envio       | iniciação, valor, situação inicial, destino **mascarado**, EndToEndId, `ip`, `dispositivo` (RN-PIX-95) |
| `pix.envio.situacao`                                                  | envio       | situação de → para, motivo (liquidado, rejeitado com código, em verificação, reprovado, expirado...)   |
| `pix.envio.conciliar`                                                 | envio       | resultado, referência do SPI; `motivo` do operador                                                     |
| `pix.recebimento.creditar`, `pix.recebimento.recusar`                 | recebimento | valor, EndToEndId, pagador mascarado, `txid`, motivo da recusa                                         |
| `pix.devolucao.criar`                                                 | envio       | recebido de origem, valor, motivo, saldo devolvível antes e depois                                     |
| `pix.agendamento.criar`, `.editar`, `.cancelar`, `.situacao`          | agendamento | valor, recorrência, datas, destino mascarado; edição: `substitui`; cancelamento: ocorrência ou inteiro |
| `pix.agendamento.ocorrencia`                                          | agendamento | ocorrência, tentativa, resultado (`liquidado`, `nao_realizado` + motivo, `destino_mudou`)              |
| `pix.cobranca.criar`, `.remover`                                      | cobrança    | tipo, valor, txid, validade                                                                            |
| `pix.med.registrar`, `.notificar`, `.situacao`, `.decidir`, `.defesa` | MED         | lado, tipo, valor contestado, bloqueado, decisão, valor devolvido; `motivo` do operador                |
| `limite.alterar` (SDD-04)                                             | conta       | para `tipo = 'Pix'`, também `vigenteDesde` (R5-53)                                                     |
| `operacao.efetivar`, `operacao.estornar` (SDD-00)                     | operação    | uma por débito, crédito, devolução e estorno de rejeição                                               |
| `aprovacao.*` (SDD-04)                                                | aprovação   | itens Pix como os de transferência                                                                     |
| `acesso_dado_cliente` (SDD-00)                                        | conta       | toda leitura da retaguarda em Pix de cliente, com motivo                                               |
| `seguranca.recusa` (SDD-00)                                           | vínculo     | `403` nas rotas Pix (SDD-10 T-24)                                                                      |

Todas com `parceiro_id`, `conta_id`, `requisicao_id`, `canal`, `ip` e `dispositivo` quando vierem do BFF; as do ator `sistema` (com `ator_id` `sistema`, `spi` ou `dict`; `ator_tipo` é sempre `sistema`, SDD-00 4.1 e SDD-10 3.1) levam o EndToEndId ou o processo em `depois`. **Consulta de chave não vai para a trilha** (é leitura; fica em `pix_consulta`, que é a prova).

### 8.2 Dado sensível

- **Documento** de recebedor e de pagador de terceiros: aberto só em `pix_consulta.destino`, `pix_envio`, `pix_agendamento`, `pix_recebimento` (necessário para liquidar, devolver e para o MED); **mascarado** em toda resposta (R5-32) e na trilha; **nunca** no log técnico.
- **Chave de terceiro** (e-mail, celular): aberta só em `pix_consulta` e `destino_chave`; mascarada na trilha e nas respostas ao pagador; nunca no log técnico. A chave da **própria** conta é aberta para o próprio cliente.
- **Código de posse**: só o HMAC (3.3); o aberto vai só ao `Notificador` (e ao log em `demo`, 5.9).
- **Relato e defesa do MED**: guardados em `pix_med`; não vão para a trilha (só "relato registrado"); a retaguarda lê com motivo.
- Agência e número de destino, `confirmacao`, `X-Sessao`, `X-Motivo` e o corpo do pedido: nunca no log técnico (SDD-00 9.4, SDD-04 8.2).
- Guarda: tudo deste SDD segue a D-01 do SDD-10 (não apagar na v1; mínimo proposto de 10 anos), que cobre os 5 anos da RN-PIX-96.

### 8.3 Log técnico (acrescenta ao SDD-00 9.4)

- Por pedido de envio: `iniciacao`, `liquidacao` (`interna`/`spi`), `resultado` (`liquidado`, `processando`, `rejeitado`, `aprovacao`, código do erro), `ms`, `msSpi`. Nunca valor, destino, chave ou documento.
- Consulta: contador por vínculo e resultado (`achou`, `nao_achou`); nível `aviso` quando um vínculo bate o limite de R5-30 (sinal de varredura, RN-PIX-21).
- Tarefa de pendências do SPI: quantos resolvidos, quantos foram a `em_verificacao` (nível `aviso` por envio que vai), duração.
- Tarefa de agendados Pix: como a do SDD-04 8.3, por parceiro e hora.
- Portas: cada chamada ao `Dict` e ao `Spi` com operação, duração e resultado técnico; nível `erro` em falha de comunicação.
- MED: nível `aviso` quando `prazo_analise` vence sem decisão.

---

## 9. Casos de teste

Formato **Dado / Quando / Então**. "[PG]" = exige Postgres; os outros rodam também no repositório em arquivo, com as portas simuladas. Convenções: parceiro `demo` com `pix.ispb = 99900001`; parceiro `outro` com `99900002`; conta **A** (`atlas`, CNPJ `11222333000181`), conta **B** (mesmo parceiro), conta **C** (parceiro `outro`); banco fictício **X** (ISPB `12345678`) com chaves em `sim_dict_chave`. O1 = Operador `tr:V,I`, alçada `100000`; O2 = Operador `tr:V,P`, alçada `1000000`; O4 = Operador só `tr:V`; M1 = Master, alçada `5000000`. Limites Pix de A: PJ e PF diurno total `5000000`, por operação `2000000`; noturno total `100000`, por operação `100000`; início do noturno 20h. Saldo de A `10000000`. Horários em São Paulo. Toda escrita com confirmação válida, salvo dito.

### Chaves

- **TP-01.** **Dado** A sem chaves às 10h, **quando** O1 cadastra a chave CNPJ `11.222.333/0001-81`, **então** `201`, `situacao = 'ativa'`, `valor = '11222333000181'`, `dict_id` preenchido, entrada em `sim_dict_chave` com a conta A, trilha `pix.chave.registrar`.
- **TP-02.** **Dado** A, **quando** cadastra CNPJ de outra empresa, **então** `422 documento_da_chave`; **quando** manda `tipo: 'cpf'`, **então** `400 entrada_invalida`.
- **TP-03.** **Dado** A, **quando** cadastra o e-mail `Financeiro@AtlasExemplo.test `, **então** `201 aguardando_posse` com `valor` em minúsculas sem espaço, um `pix_posse` gravado (só HMAC) e o `Notificador` simulado chamado; **quando** manda o código certo, **então** `200 ativa`.
- **TP-04.** **Dado** uma chave `aguardando_posse`, **quando** erra o código 3 vezes, **então** as duas primeiras `422 codigo_posse_invalido` e a terceira `422 posse_bloqueada`; o código certo depois disso também dá `posse_bloqueada`; **quando** pede reenvio e manda o código novo, **então** `ativa`.
- **TP-05.** **Dado** um código emitido às 10h00 com validade 10 min, **quando** o código certo chega às 10h10min01s, **então** `422 codigo_posse_invalido`; **dado** 24 h sem posse, **quando** a tarefa de chaves roda, **então** a chave vai a `expirada` e a vaga volta.
- **TP-06.** **Dado** A com 20 chaves vivas (inclusive uma `aguardando_posse`), **quando** cadastra outra, **então** `422 limite_de_chaves`; **quando** exclui uma `ativa` e cadastra, **então** `201`.
- **TP-07.** **Dado** a chave `+5511987654321` ativa em A, **quando** O1 cadastra a mesma em A, **então** `409 chave_ja_na_conta`; **quando** B cadastra a mesma, **então** `409 chave_em_outra_conta` com `problema = 'reivindicacao'`; **e** nenhuma linha nova em `pix_chave` de B.
- **TP-08.** **Dado** o `Dict` simulado fora do ar, **quando** A cadastra uma aleatória, **então** `201 registrando`; **quando** o `Dict` volta e a tarefa roda, **então** `ativa` com o UUID gerado; **dado** 24 h fora, **então** `recusada` com `dict_indisponivel`.
- **TP-09.** **Dado** 20h00min00s em Brasília, **quando** O1 cadastra ou exclui chave, **então** `422 fora_do_horario_chave`; às 19h59min59s, `201`/`200`; **quando** consulta chave às 23h, **então** `201` (consulta é 24 h).
- **TP-10.** **Dado** a chave ativa e uma ocorrência agendada que a usa como destino de **outra** conta, **quando** o recebedor a exclui, **então** `200`, `excluida`, sumiu do `sim_dict_chave`, e o agendamento do pagador continua `ativo` (R5-61).
- **TP-11.** **Dado** o e-mail `fin@x.test` ativo no banco X, **quando** A pede reivindicação com confirmação, **então** primeiro `aguardando_posse` (código); com o código certo, `aguardando_doador` com `prazo_resposta` = +7 dias e `prazo_conclusao` = +30 dias; **quando** X confirma (rota de simulação), **então** a chave fica pendente da confirmação do cliente; **quando** O1 confirma (`resposta`), **então** `ativa` em A.
- **TP-12.** **Dado** a mesma reivindicação sem confirmação do cliente até o 30º dia, **quando** a tarefa roda, **então** `expirada` e a chave continua em X.
- **TP-13.** **Dado** a chave CNPJ de A cadastrada em X (mesmo titular), **quando** A pede portabilidade, **então** `aguardando_doador`; **quando** O1 cancela antes da resposta, **então** `cancelada`; fora das 8h às 20h, `422 fora_do_horario_chave`.
- **TP-14.** **Dado** um PSP externo pede a portabilidade da chave e-mail de A (sentido `saida`), **quando** O1 tenta excluí-la, **então** `409 nao_excluivel`; **quando** O1 confirma, **então** `transferida` e o `sim_dict_chave` aponta para X; **quando** O4 tenta responder, **então** `403`.
- **TP-15.** **Dado** A com 3 chaves vivas e saldo 0, **quando** a retaguarda encerra a conta, **então** as 3 vão a `excluida` com `conta_encerrada` antes do encerramento, na mesma transação; trilha `pix.chave.excluir` com ator `sistema`.

### Consulta e QR Code

- **TP-16.** **Dado** a chave CPF `34579853507` de Marina em X, **quando** O1 consulta, **então** `201` com nome, instituição de X, documento `***.798.535-**`, sem agência nem número; `pix_consulta` com o documento aberto; nada na trilha.
- **TP-17.** **Dado** a chave CNPJ de B, **quando** O1 consulta, **então** documento **completo**, `destino.contaId` de B (liquidação interna) **não** aparece na resposta (só no registro), e `tarifaPrevistaCentavos` vem preenchido.
- **TP-18.** **Dado** O1, **quando** faz 31 consultas em menos de um minuto, **então** a 31ª dá `429 muitas_consultas` e o log técnico tem `aviso`; **quando** repete a 30ª com a mesma chave de idempotência, **então** a mesma resposta, sem contar.
- **TP-19.** **Dado** uma chave inexistente, **quando** consulta, **então** `404 chave_inexistente` e a consulta é gravada com `nao_achou`.
- **TP-20.** **Dado** um BR Code com o último caractere do CRC trocado, **quando** consulta, **então** `422 codigo_pix_invalido`; com campo de Pix Saque, `422 modalidade_nao_aceita`.
- **TP-21.** **Dado** um QR estático de B sem valor, **quando** O1 consulta e paga `12345`, **então** liquidação interna com `txid` do QR, e o recebimento de B tem `cobranca_id`; **quando** outro cliente paga o mesmo QR, **então** também aceita (vários pagamentos).
- **TP-22.** **Dado** um QR dinâmico de B de `45000` com validade 24 h, **quando** O1 paga com `valorCentavos: 45000`, **então** `201 liquidado`; **quando** outra consulta do mesmo QR, **então** `409 cobranca_paga`; **quando** O1 tenta pagar `40000` num QR fixo, **então** `422 valor_do_codigo`.
- **TP-23.** **Dado** o QR dinâmico criado há 24 h 1 min, **quando** consulta, **então** `409 cobranca_indisponivel`; **dado** um QR removido, **então** o mesmo.

### Envio

- **TP-24.** **Dado** O1 às 14h20, **quando** envia `50000` para a chave CNPJ de B pela consulta, **então** `201 liquidado`, liquidação **interna**: A −50000, B +50000 numa operação `pix_interno`, um `pix_envio` e um `pix_recebimento` com o mesmo EndToEndId `E99900001...`, consumo Pix PJ diurno `+50000`, `registrarUso('pix-pj')` uma vez; trilha `pix.envio.criar` e `operacao.efetivar`.
- **TP-25.** **Dado** a chave de Marina em X (`aceita`), **quando** O1 envia `100000`, **então** `201 liquidado`; A −100000, `interna:demo:pix` +100000; EndToEndId com 32 caracteres, `E` + `99900001` + `AAAAMMDDhhmm` UTC + 11; o `Spi` simulado chamado **depois** do COMMIT da transação 1.
- **TP-26.** **Dado** uma chave em X com `comportamento = 'rejeita'` (`AC03`), **quando** O1 envia `30000`, **então** `201 rejeitado` com "A conta de destino não existe mais."; A volta ao saldo anterior por um **estorno** (`estorno_de` = o débito); consumo `+30000` e `−30000` na mesma janela; a tarifa do uso fica isentada.
- **TP-27.** **Dado** uma chave em X com `comportamento = 'sem_resposta'`, **quando** O1 envia, **então** `202 processando` em até `esperaRespostaMs`; o dinheiro saiu de A; **quando** a tarefa de pendências roda por 30 min sem resposta, **então** `em_verificacao`, aviso no log e o envio aparece em `GET /admin/pix/envios?situacao=em_verificacao`; **quando** a retaguarda concilia como `rejeitado`, **então** o estorno é feito e A volta ao saldo.
- **TP-28.** **Dado** o envio `processando` de TP-27, **quando** o front repete o `POST` com a mesma chave depois que o SPI liquidou, **então** `201` com `liquidado`, `Idempotent-Replayed: true`, e A foi debitada **uma** vez.
- **TP-29.** **Dado** uma chave em X com `comportamento = 'lenta'`, **quando** a resposta do SPI e a tarefa de pendências chegam ao mesmo tempo, **então** uma só transição para `liquidado` e um só evento.
- **TP-30.** **Dado** C (parceiro `outro`) com a chave e-mail `contato@c.test`, **quando** O1 (A, parceiro `demo`) envia `20000`, **então** liquidação pelo **SPI** simulado: operação `pix_envio` no `demo` (A −20000, `interna:demo:pix` +20000) e operação `pix_recebido` no `outro` (`interna:outro:pix` −20000, C +20000), mesmo EndToEndId, nenhuma operação com contas dos dois parceiros.
- **TP-31.** **Dado** envio por dados bancários para ISPB `99900001`, agência e conta de B e o CNPJ errado, **quando** envia, **então** `422 destino_invalido` (sem dizer o campo) e nada lançado; com o CNPJ certo, liquidação interna; tipo de conta `salario`, `400`.
- **TP-32.** **Dado** saldo 10000000 e bloqueado 9990000, **quando** envia `20000`, **então** `422 saldo_insuficiente` ("Saldo insuficiente."); de `10000`, `201`.
- **TP-33.** **Dado** A `bloqueada`, **quando** O1 envia, **então** `422 conta_indisponivel` com "Esta conta está bloqueada para enviar Pix. Fale com o banco."; **dado** B `bloqueada`, **quando** A envia para B, **então** `201` (crédito aceito); **dado** B `encerrada`, **então** a consulta da chave de B dá `404` (chave excluída no encerramento) e por dados bancários `404 destino_inexistente`.
- **TP-34.** **Dado** O4 (só `tr:V`), **quando** envia, cadastra chave, gera QR ou devolve, **então** `403 sem_permissao`, saldo igual, nada gravado, `seguranca.recusa`; **quando** lê o painel e o extrato Pix, **então** `200` (H14.15 a, b).
- **TP-35.** **Dado** uma consulta feita por O1 há 16 min, **quando** O1 envia com ela, **então** `422 consulta_expirada`; **dado** uma consulta de O2, **quando** O1 envia com ela, **então** `404 consulta_inexistente`; **dado** uma consulta já usada num envio, **quando** outro envio a usa, **então** `404 consulta_inexistente`.
- **TP-36.** **Dado** `valorMaximoOperacaoCentavos` `1000000`, **quando** envia `1000001`, **então** `422 valor_acima_do_limite` antes de qualquer limite.
- **TP-37.** **Dado** `valorCentavos: 0` ou `1.5`, **quando** chega, **então** `400 entrada_invalida`; **dado** o BFF recebe `10.005` reais, **então** o BFF recusa antes do core.
- **TP-38.** **Dado** mensagem de 141 caracteres, **quando** envia, **então** `400`; de 140, `201` e o lançamento leva a mensagem em `descricao`.

### Recebimento

- **TP-39.** **Dado** a chave CNPJ de A, **quando** a rota de simulação entrega um Pix de `30000` de "Comercial Sol" com EndToEndId `E12345678...`, **então** A +30000, `interna:demo:pix` −30000, `pix_recebimento` `creditado`; **quando** o mesmo EndToEndId chega de novo, **então** o mesmo resultado e nenhum segundo crédito.
- **TP-40.** **Dado** A `encerrada`, **quando** chega um Pix para os dados de A, **então** `pix_recebimento` `recusado` (`conta_encerrada`), nenhuma operação, e o SPI simulado recebe a rejeição.
- **TP-41.** **Dado** um Pix recebido com `txid` de um QR estático de A, **quando** credita, **então** `cobranca_id` preenchido; com `txid` desconhecido, `cobranca_id` nulo e o extrato do BFF mostra "recebimento sem identificação".
- **TP-42.** **Dado** um QR dinâmico de A já pago, **quando** o SPI entrega um segundo Pix com o mesmo `txid`, **então** o crédito acontece **sem** `cobranca_id` e há aviso no log (R5-48).

### Limites

- **TP-43.** **Dado** uso Pix PJ diurno `4900000`, **quando** envia `100001` às 14h, **então** `422 limite_excedido` com `periodo: 'diurno'`, `disponivelCentavos: 100000` e a mensagem "Este Pix passa do seu limite diário. Disponível hoje: R$ 1.000,00."; de `100000`, `201`.
- **TP-44.** **Dado** Marina (PF) como destino às 22h40 e o noturno PF total `100000`, **quando** O1 envia `150000`, **então** `422 limite_excedido` com "Este Pix passa do seu limite noturno. Disponível agora: R$ 1.000,00. Você pode ajustar o limite em Limites da conta."; **quando** envia o mesmo às 7h10 do dia seguinte, **então** `201` (exemplo do PO, RN-PIX-63).
- **TP-45.** **Dado** por operação `2000000`, **quando** O1 agenda ou manda para a fila um Pix de `2000001`, **então** `422 limite_excedido` (`limite_operacao`) na entrada.
- **TP-46.** **Dado** limite Pix PJ diurno `5000000` e máximo do pacote `10000000`, **quando** o cliente ajusta para `8000000` às 10h de 01/03, **então** `200 agendado` com `vigenteDesde` = 10h de 02/03; um Pix de `6000000` de uso às 11h de 01/03 **não** cabe; às 10h01 de 02/03, cabe.
- **TP-47.** **Dado** o aumento pendente de TP-46, **quando** o cliente reduz para `3000000` às 12h de 01/03, **então** vale na hora, e em 02/03 continua `3000000` (a versão mais nova vence).
- **TP-48.** **Dado** um Pix rejeitado pelo SPI às 14h, **quando** se lê o uso, **então** voltou ao de antes; **dado** um Pix liquidado e depois devolvido pelo recebedor, **então** o uso **não** volta (RN-PIX-66).
- **TP-49.** [PG] **Dado** disponível de limite diurno `100000`, **quando** 5 Pix de `30000` com chaves diferentes chegam juntos, **então** exatamente 3 `201` e 2 `422 limite_excedido`; uso `90000`.
- **TP-50.** **Dado** O1 com `tr:V,I` e sem `li:V`, **quando** pede `/limites/verificacao?tipo=Pix&pessoa=pf&valorCentavos=50000`, **então** `200` (limite dentro do formulário).

### Alçada e Aprovações

- **TP-51.** **Dado** O1 (alçada `100000`), **quando** envia exatamente `100000`, **então** liquida; `100001`, **então** `201 aprovacao`, `pix_envio` `aguardando_aprovacao`, item `tipo = 'Pix'`, `alvo_tipo = 'pix_envio'`, nada debitado, consumido nem tarifado.
- **TP-52.** **Dado** a pendência de TP-51, **quando** O2 aprova, **então** o envio executa na mesma transação do voto (interno: `liquidado`; SPI: `processando` e depois `liquidado`), com o voto gravado e a operação com ator O2.
- **TP-53.** **Dado** a pendência e saldo de A insuficiente no voto, **quando** O2 aprova, **então** `recusadas` com `saldo_insuficiente`, voto não gravado, envio continua `aguardando_aprovacao`.
- **TP-54.** **Dado** O1 iniciou a pendência, **quando** O1 tenta aprovar, **então** `recusadas` com `acao_sobre_si`; **quando** O2 reprova com motivo, **então** item e envio `reprovado`.
- **TP-55.** **Dado** uma devolução de `150000` iniciada por O1, **quando** pede, **então** vai para a fila com descrição "Devolução de Pix para <pagador>"; **e** uma segunda devolução de O1 que, somada à pendente, passa do recebido, **então** `422 devolucao_acima_do_recebido` (pendentes contam).
- **TP-56.** **Dado** um agendamento mensal de `150000` iniciado por O1, **quando** pede, **então** `pix_agendamento` `aguardando_aprovacao`; **quando** O2 aprova, **então** `ativo`; as ocorrências executam sem nova aprovação.
- **TP-57.** **Dado** a pendência do agendamento sem aprovação até o fim do dia anterior à primeira data, **quando** a expiração roda, **então** item e agendamento `expirado`; nenhuma ocorrência executa.

### Agendamento

- **TP-58.** **Dado** O1 em 10/01, **quando** agenda `85000` para 05/02 (único), **então** `201 ativo`, nada lançado; **quando** agenda para 10/01 (hoje) ou 09/01, **então** `422 data_invalida`; para `hoje + 365`, `201`; para `hoje + 366`, `422 data_invalida` (decisão 12.4).
- **TP-59.** **Dado** um agendamento mensal com dia 31 começando em 31/01, **quando** se pedem as próximas, **então** 31/01, 28/02 (29/02 em ano bissexto), 31/03.
- **TP-60.** **Dado** um agendado para hoje e saldo suficiente, **quando** a tarefa roda às 6h, **então** `pix_envio` com `agendamento_id` e `ocorrencia`, ator `sistema`, **sem** conferir alçada, consumo no **diurno** de hoje.
- **TP-61.** **Dado** saldo insuficiente às 6h, às 12h e às 16h, **quando** a tarefa roda as três vezes, **então** evento `tentativa` às 6h e às 12h e `ocorrencia_nao_realizada` com `saldo_insuficiente` às 16h; aviso ao cliente; a ocorrência do mês seguinte continua valendo. (Exemplo do PO: Nova Rota, R$ 850,00 em 05/01/2027.)
- **TP-62.** **Dado** a tarefa rodando duas vezes na mesma hora, **quando** termina, **então** um só `pix_envio` por ocorrência (UQ e chave interna).
- **TP-63.** **Dado** um agendado pela chave e-mail de Marina, **quando** a chave passa para **outro** titular antes da data, **então** na execução a ocorrência não é paga, evento `destino_mudou`, aviso "O destino da chave mudou. O Pix agendado não foi enviado."; **quando** a chave só foi portada para outro banco do **mesmo** titular, **então** paga para a conta nova.
- **TP-64.** **Dado** um agendado para amanhã, **quando** O7 (`tr:I`) cancela às 23h59 de hoje, **então** `200 cancelado`; **quando** tenta cancelar a ocorrência no próprio dia, **então** `409 nao_cancelavel`; **quando** cancela só a ocorrência de março de um mensal, **então** o agendamento continua `ativo` e março não executa.
- **TP-65.** **Dado** um agendamento `ativo` versão 0, **quando** O1 edita o valor com `versaoAtual: 0`, **então** o antigo vira `substituido`, nasce outro com `substitui`, e a resposta traz o **novo** id; **quando** outro edita com `versaoAtual: 0`, **então** `409 conflito_versao`.
- **TP-66.** [PG] **Dado** uma ocorrência devida hoje, **quando** o cancelamento e a tarefa das 6h chegam juntos, **então** ou cancelada e não executa, ou executa e o cancelamento recebe `409 nao_cancelavel`; nunca as duas.
- **TP-67.** **Dado** uma conta com agendamento Pix `ativo`, **quando** a retaguarda pede o encerramento, **então** `422 conta_com_pendencias` com `agendamento`.

### QR Code de cobrança

- **TP-68.** **Dado** a chave CNPJ ativa de A, **quando** O1 gera QR dinâmico de `45000` sem validade, **então** `expira_em` = criação + 24 h, txid de 26 a 35, `payload` passa em `lerBrCode` com o CRC certo; com `validadeHoras: 721`, `422 validade_invalida`; dinâmico sem valor, `400`.
- **TP-69.** **Dado** uma chave `aguardando_posse`, **quando** gera QR, **então** `422 chave_nao_ativa`; **dado** um QR estático com `txid` repetido no parceiro, **então** `409 txid_em_uso`.
- **TP-70.** **Dado** um QR dinâmico pago, **quando** O1 remove, **então** `409 nao_removivel`; **dado** ativo, **então** `removida` e consultas a ele dão `cobranca_indisponivel`.

### Devolução

- **TP-71.** **Dado** Ateliê Verde recebeu `30000`, **quando** devolve `10000` e depois `20000`, **então** duas devoluções liquidadas com EndToEndId começando por `D` e `devolucao_de` = o recebido; **quando** tenta mais `1`, **então** `422 devolucao_acima_do_recebido` ("O valor devolvido passa do valor recebido.") (exemplo do PO).
- **TP-72.** **Dado** um recebido liquidado há 90 dias e 1 minuto, **quando** devolve, **então** `422 devolucao_fora_do_prazo`; **dado** uma devolução recebida, **quando** tenta devolvê-la, **então** `422 nao_devolvivel`.
- **TP-73.** **Dado** um Pix que A enviou para X, **quando** X devolve `5000` (rota de simulação), **então** A +5000 com `Devolução de Pix recebida`, `pix_recebimento` `natureza = 'devolucao'` e `devolucao_de_envio`; o limite de A **não** volta.
- **TP-74.** **Dado** A `encerrada` e uma devolução chegando para um envio antigo de A, **quando** chega, **então** o valor vai para `interna:demo:pix` com `pix_recebimento` `recusado` (`conta_encerrada`) e o SPI **não** recebe rejeição; trilha e aviso à retaguarda.

### MED

- **TP-75.** **Dado** um Pix de `100000` que A enviou a X há 10 dias, **quando** a retaguarda registra MED de fraude com motivo, **então** `registrada`; **quando** notifica, **então** `notificada` e a porta `Dict` recebeu a infração; **quando** O1 abre outra contestação do mesmo Pix, **então** `409 contestacao_existente`.
- **TP-76.** **Dado** B recebeu `100000` e tem disponível `60000`, **quando** chega a notificação de MED de `100000`, **então** `bloqueio` `cautelar_pix` de `60000`, `pix_med` lado recebedor `bloqueio_cautelar`; B vê disponível 0 e o caso em `GET /meds`.
- **TP-77.** **Dado** o MED de TP-76, **quando** a retaguarda decide `devolver_parcial` de `60000`, **então** o bloqueio é liberado e uma devolução `FR01` de `60000` sai de B sem alçada nem confirmação; a soma das devoluções do recebido continua ≤ `100000`; **quando** decide de novo, **então** `409 med_encerrado`.
- **TP-78.** **Dado** um recebido de `30000` já devolvido em `20000` pelo cliente, **quando** chega MED de `30000`, **então** o bloqueio é de no máximo `10000` (saldo devolvível).
- **TP-79.** **Dado** um envio liquidado há 91 dias, **quando** O1 contesta, **então** `422 contestacao_fora_do_prazo`.

### Idempotência, concorrência, retaguarda e segurança

- **TP-80.** **Dado** um envio com chave K liquidado, **quando** o mesmo pedido chega com K e outra confirmação, **então** a mesma resposta e a confirmação nova não é consumida; **quando** chega um de valor diferente com K, **então** `409 chave_em_uso`.
- **TP-81.** [PG] **Dado** A→B e B→A por Pix interno ao mesmo tempo, 50 de cada, **quando** rodam, **então** nenhum `500`; R-07, R-08 do SDD-00 e I5-01 a I5-04 valem no fim.
- **TP-82.** [PG] **Dado** duas devoluções de `20000` do mesmo recebido de `30000` ao mesmo tempo, **quando** rodam, **então** uma `201` e uma `422 devolucao_acima_do_recebido`.
- **TP-83.** **Dado** o BFF da retaguarda lendo `/admin/contas/A/pix/transacoes` sem `X-Motivo`, **quando** chega, **então** `400 entrada_invalida` (P-12); com motivo, `200`, documentos mascarados e trilha `acesso_dado_cliente`.
- **TP-84.** **Dado** `CORE_AMBIENTE` diferente de `demo`, **quando** chama qualquer `/admin/sim/...`, **então** `404 nao_encontrado`; a tabela `sim_dict_chave` não existe.
- **TP-85.** **Dado** qualquer teste desta suíte, **quando** a trilha é varrida, **então** nenhum documento de terceiro, chave de terceiro (e-mail, celular) ou código de posse aparece aberto; **quando** o log técnico é varrido (fora de `demo`), **então** não há documento, chave, agência, número, valor, código nem corpo de pedido.
- **TP-86.** **Dado** um envio pelo SPI, **quando** o `INSERT` em `limite_consumo` ou na trilha falha (simulado), **então** nada fica gravado (nem operação, nem envio) e o `Spi` **não** é chamado.
- **TP-87.** **Dado** as rotas de 4.2 a 4.4, **quando** o teste percorre `rotasCoreV1`, **então** todas têm `exige` igual à tabela 2.2.
- **TP-88.** **Dado** o parceiro sem `pix` em `produtos`, **quando** qualquer rota Pix do BFF chega, **então** `403 produto_indisponivel`; o recebimento pelo SPI para esse parceiro é **rejeitado** (`pix_recebimento` `recusado`).
- **TP-89.** **Dado** a semente de demonstração, **quando** carregada, **então** as chaves, contatos, cobranças, agendamentos e transações de `demo/pix.ts` dos três clientes existem no core em centavos e passam nos schemas de 4.5 (as transações antigas como operações `migracao`, 10.3).

---

## 10. Migração do que o core simulado já faz

### 10.1 Hoje

| Peça                                                    | O que faz hoje                                                                                                                                 | Vai para                                                                      |
| ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `apps/core/src`                                         | **não conhece Pix**; a semente tem um lançamento `Pix recebido` por conta (`semente.ts`)                                                       | módulo `pix` novo (10.5); a semente ganha o Pix de demonstração (X3)          |
| `apps/bff/src/servidor.ts`                              | responde `501 nao_implementado` em `/pix/*` (teste "retorna 501 para recursos fora do escopo")                                                 | rotas de 4.6 (X4); o teste do `501` troca de rota                             |
| `apps/ib/src/demo/pix.ts`                               | chaves, contatos, transações, agendamentos e cobranças no navegador; EndToEndId com ISPB zerado; devolução sem prazo; envio não lança no razão | semente do core (X3); some do IB quando o BFF atender tudo (X5)               |
| `apps/ib/src/servicos/simulado/pix.ts`                  | `pixSimulado: PixServico`: confere saldo e limite Pix (`cabeNoLimite`), valida chave, limite de 20 chaves, agendamento sem consulta ao DICT    | o mesmo `PixServico` atendido pelo BFF (`BFF_PIX=core\|simulado`, X4)         |
| `apps/ib/src/features/pix/devolver/DevolverPixPage.tsx` | confere limite Pix, manda para Aprovações acima de `ALCADA_DEMO` (R$ 50.000,00) com `devolucaoPix`                                             | core decide a alçada (R5-40); a tela só mostra `aprovacao` (X5)               |
| `apps/ib/src/features/pix/chaves/regras.ts`             | `LIMITE_CHAVES_PJ = 20`, `TIPOS_CADASTRO` sem CPF, `validarNovaChave`                                                                          | continua como validação de tela; o core repete (R5-10, R5-11) e é quem decide |
| `apps/ib/src/features/pix/lib/brcode.ts`                | monta o BR Code                                                                                                                                | `packages/contratos/src/brcode.ts` com `lerBrCode` (X0)                       |
| `apps/ib/src/demo/aprovacoes.ts` (itens `tipo: 'Pix'`)  | fila no navegador                                                                                                                              | fila do core (SDD-04) com executores `pix_envio` e `pix_agendamento`          |

### 10.2 Convivência

Até a X5, o IB pode ler as duas fontes: o BFF em modo `core` atende o Pix pelo core; em modo `simulado`, o IB continua com `pixSimulado`. **Não há mistura por conta**: a chave `BFF_PIX` vale para o ambiente inteiro, para um Pix não ter metade no navegador e metade no core. A fila de Aprovações já junta as duas fontes por `tipo` (SDD-04 10.3).

### 10.3 Etapas

Cada etapa é um cartão e entra sozinha na `develop` com `npm run check` verde. Vêm **depois** das etapas T1 e T2 do SDD-04 (limites, fila e tarefa de agendados existem) e da E2 do SDD-03 (`registrarUso`).

| Etapa  | O quê                                                                                                                                                                                                                                                                                                                                                                                      | Quem      | Pronto quando                                                                                 |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------- | --------------------------------------------------------------------------------------------- |
| **X0** | Contrato `core-pix.ts` (4.5), `brcode.ts` no pacote (com testes do CRC), mudanças compatíveis em `pix.ts`, entradas em `rotasCoreV1`, campos de configuração; conferência da composição do EndToEndId e dos códigos de rejeição com a norma (D5-15)                                                                                                                                        | arquiteto | testes do pacote verdes; OpenAPI regenerado; IB e BFF sem mudança                             |
| **X1** | Core em arquivo: portas e simulação (5.9, 3.12), chaves com posse, consulta, envio interno e pelo SPI, recebimento, cobranças, devolução, rotas de 4.2 e 4.4                                                                                                                                                                                                                               | backend   | TP-01 a TP-48, TP-50, TP-58 a TP-65, TP-68 a TP-74, TP-80, TP-83 a TP-88 verdes               |
| **X2** | Executores `pix_envio` e `pix_agendamento` na fila e na tarefa de agendados do SDD-04; espera do aumento (`vigente_desde`); MED com bloqueio cautelar; rotas de 4.3                                                                                                                                                                                                                        | backend   | TP-51 a TP-57, TP-75 a TP-79 verdes                                                           |
| **X3** | Migrações `sim/0014_pix_dict_simulado`, `0015_pix_chaves`, `0016_pix_envios` e `0017_pix_agendamentos` (3.15, ajuste A1; cada uma no item do mapa que é dono dela), repositório Postgres; semente de demonstração a partir de `demo/pix.ts` (chaves no core e no DICT simulado; transações antigas como operações `migracao` com contrapartida em `interna:demo:pix`, como a F3 do SDD-00) | backend   | a mesma suíte nas duas implementações; TP-49, TP-66, TP-81, TP-82 [PG] e TP-89 verdes         |
| **X4** | BFF: troca o `501` pelas rotas de 4.6; reais ↔ centavos; `confirmacao`; `202` e consulta do envio; tradução de erros (7). Atrás de `BFF_PIX=core\|simulado` (proposta)                                                                                                                                                                                                                     | backend   | testes do BFF verdes nos dois modos                                                           |
| **X5** | IB: Pagar e Ler QR passam por `POST /consultas` e mostram o destino da consulta; posse por código; portabilidade e reivindicação com prazos; estados `processando`, `em_verificacao`, `rejeitado`; editar agendamento relê o id; recorrências novas; validade do QR dinâmico; Devolver sem alçada fixa                                                                                     | web       | testes de navegador das telas Pix verdes; critérios da H14.10, H14.11, H14.15 e da matriz 5.1 |
| **X6** | App: mesmas rotas do BFF (um BFF só)                                                                                                                                                                                                                                                                                                                                                       | mobile    | idem no app                                                                                   |

**Como voltar atrás:** X0 a X3 só acrescentam. Em X4, `BFF_PIX=simulado` devolve o IB ao `pixSimulado` (os dados gravados no core ficam lá, sem perda). A coluna `vigente_desde` (X2) tem padrão `now()`: desligar a espera é pôr `esperaAumentoHoras = 0`.

### 10.4 O que cada um muda

- **Backend:** X1 a X4.
- **Front web:** X5. Pontos que quebram se ignorados: `pixChaveSchema.status` com os estados novos; `pixTransacaoSchema.status` com `processando`, `em_verificacao` e `rejeitado` (não mostrar "Pix enviado" antes de `liquidado`); editar agendamento devolve **outro** id; Pagar com chave exige a consulta antes; senha e token no cadastro de chave, no envio, no agendamento, na edição e na devolução; "Enviado para aprovação" também no envio de Pix; mensagens de limite com o disponível (R5-52).
- **Front mobile:** X6, igual ao web.
- **Retaguarda:** fila de conciliação (`em_verificacao`), MED (registrar, notificar, decidir) e leitura com motivo, quando o BFF da retaguarda existir.
- **SDD-03:** `tipoBloqueioSchema` com `cautelar_pix`; C-03 chama `excluirChavesDaConta` e confere `existeAgendamentoPixVivo`; função de leitura `tarifaPrevista`.
- **SDD-04:** coluna `vigente_desde` e `resultado = 'agendado'` em `resultadoAlteracaoLimiteCoreSchema`; variantes Pix no `alvo` de `aprovacaoCoreSchema`.
- **SDD-10:** ações de 8.1 no `catalogoTrilha`.

### 10.5 Organização do código (proposta; ajuste A6, arquivos por área)

Cada área tem arquivos próprios de regra, de rotas e de SQL, com **um dono por arquivo** (mapa 2.1). O roteador e a composição do repositório juntam listas que já nascem vazias, uma por arquivo de área, para as duas frentes de Pix (P-A e P-B) rodarem juntas sem editar o mesmo arquivo. Depois de PX-BASE, nenhum item de Pix volta a `servidor.ts`, `repositorio*.ts`, `estado.ts` ou `migracoes.ts`, e **nenhum** edita `razao.ts` (o Pix chama `efetivar`, com `estornoDe` na rejeição).

```
apps/core/src/pix/
  roteador.ts               junta as listas de rotas das áreas; desvio de pix.*, admin.pix.*, sim.pix.*   PX-BASE
  portas.ts                 interfaces Dict, Spi, Notificador (CobrancaRemota fica com o QR de cobrança) PX-BASE
  simulado/                 dict.ts, spi.ts, notificador.ts (3.12, R5-95)                               PX-BASE
  repositorio-pix.ts        composição dos repositórios das áreas                                       PX-BASE
  chaves.ts                 cadastro, posse, exclusão, portabilidade e reivindicação (R5-10 a R5-19)    P-A (PX-A1)
  consultas.ts              consulta de chave e leitura de BR Code (R5-30 a R5-36)                      P-A (PX-A2)
  rotas-chaves.ts           rotas de chaves e consultas                                                 P-A
  postgres-chaves.ts        SQL de chaves, posse e consultas                                            P-A
  envios.ts                 envio, liquidação interna e SPI, transações 1 e 2 (R5-20 a R5-28)           P-B (PX-B1)
  recebimentos.ts           receberPix, conciliação (R5-45 a R5-49)                                     P-B (PX-B1)
  devolucoes.ts             devolução enviada e recebida (R5-80 a R5-85)                                P-B (PX-B2)
  tarefas.ts                pendências SPI, prazos de chave e posse, verificação                        P-B (PX-B2)
  rotas-envios.ts           rotas de envio, transações e devolução                                      P-B
  rotas-admin.ts            rotas de 4.3 (conciliação, leitura com motivo)                              P-B
  postgres-envios.ts        SQL de envio, recebimento e devolução                                       P-B
  limites-pix.ts            liga o Pix a conferirLimite e consumirLimite da T-B1 (R5-50 a R5-55)        PX-C1
  agendamentos.ts           ocorrências, executor na tarefa da T-C1 (R5-60 a R5-67)                     PX-C2
  rotas-agendamentos.ts     rotas de agendamento                                                        PX-C2
  postgres-agendamentos.ts  SQL de agendamento                                                          PX-C2
```

Fora desta fase, com arquivos próprios quando forem liberados: `cobrancas.ts` (QR de cobrança, R5-70 a R5-72, com `CobrancaRemota`) e `med.ts` (MED, R5-90 a R5-94).

---

## 11. Dúvidas em aberto

Nenhuma bloqueia X0 e X1. Até o Tide (ou o PO, quando for regra do Bacen) responder, os devs seguem a recomendação; cada uma muda um padrão de configuração ou uma regra isolada, sem refazer tabela. Entre parênteses, a dúvida do PO que esta resolve ou herda.

- **D5-01 [aberto] Participação no SPI e no DICT** (PO D-01). Direta (o parceiro ou a Sinergia como participante, com conta PI) ou indireta (por um liquidante ou PSTI). **Recomendação:** v1 com DICT e SPI **simulados** atrás das portas de 5.9; a escolha do provedor vira um SDD de integração Pix, que só implementa as portas. Nada neste SDD muda com a escolha, salvo onde a conta interna representa a posição (`interna:{p}:pix`).
- **D5-02 [aberto] ISPB de cada parceiro.** Hoje todos os parceiros usam o mesmo banco (`999`). Se a Sinergia for o único participante, todos os parceiros teriam o mesmo ISPB e um Pix entre clientes de parceiros diferentes seria "mesmo PSP" por fora, mas o isolamento (RN-05, SDD-00 R-11) proíbe operação entre parceiros. **Recomendação:** cada parceiro com o seu `pix.ispb` na configuração (na demo, fictícios distintos), e Pix entre parceiros sempre pelo SPI (R5-22, TP-30). Se o arranjo real for ISPB único, o SPI real continua sendo o caminho entre parceiros (o core nunca liquida internamente entre parceiros) e o EndToEndId usa o ISPB comum.
- **D5-03 [aberto] Envio sem resposta do SPI** (PO D-02). **Recomendação:** responder `202` depois de 8 s, consultar a cada 30 s e, depois de 30 min, `em_verificacao` com conciliação manual pela retaguarda, **sem** estornar sozinho (estornar e o SPI liquidar depois daria dinheiro em dobro ao cliente). Quem concilia na Sinergia: o mesmo papel "operação financeira" do SDD-03 (D-09).
- **D5-04 [aberto] Código de posse** (PO D-04). **Recomendação:** 6 dígitos, 10 min, 3 tentativas por código, 5 reenvios por chave, chave `expirada` em 24 h; conferir no Manual do DICT e nas regras de segurança do parceiro. Provedor de SMS e e-mail: porta `Notificador`, simulada até o Tide escolher.
- **D5-05 [aberto] Limite de consultas de chave** (PO D-06). **Recomendação:** 30 por minuto e 500 por dia por vínculo (o mesmo número por minuto da consulta de titular do SDD-04 R4-06), mais o que o DICT impuser ao PSP na integração real.
- **D5-06 [aberto] Verificação periódica das chaves** (RN-PIX-20). **Recomendação:** tarefa pronta e desligada (`verificacaoDias = 0`) até o PO conferir o ciclo; ligar é mudar a configuração.
- **D5-07 [aberto] Reivindicação e portabilidade: fim de prazo e e-mail** (PO D-05). Conduta quando o doador não responde em 7 dias, e a restrição de 2025 à reivindicação de e-mail. **Recomendação:** sem resposta, a reivindicação segue a favor de quem reivindica e a portabilidade de **saída** expira (a chave fica com o cliente, que é o mais seguro para ele); reivindicação de e-mail fica **ligada** por configuração (`pix.chaves.reivindicarEmail = true`) até o PO confirmar a regra vigente. Também: quem responde a um pedido de saída. **Recomendação:** qualquer vínculo com `tr.incluir`, com senha e token.
- **D5-08 [decidido, Tide 23/12, decisão 12.4] Hora e tentativas do agendado** (RN-PIX-51). Segue a TEF: **3 tentativas, às 6h, 12h e 16h**, até 365 dias, sem reservar saldo (3.16, R5-60, R5-65). Texto original, para histórico: O PO pede "a primeira hora do dia" e uma nova tentativa. **Recomendação:** 6h e 12h. Executar à 0h cairia no limite **noturno** (RN-PIX-63) e recusaria agendamentos que o cliente fez pensando no dia; às 6h o diurno já começou. Se o Tide preferir 0h, basta mudar `pix.agendamento.tentativas`.
- **D5-09 [aberto] Detalhes de limite Pix.** (a) A espera de 24 h vale também para aumento feito pela **retaguarda** e por pedido aprovado? **Recomendação:** sim (a regra é antifraude e não depende de quem pede). (b) Conta nova com teto menor (RN-PIX-65): **recomendação:** desligado até o PO conferir prazo e valor. (c) O sublimite "não cadastrados" do SDD-04 não se aplica ao Pix (R5-50) até existirem favorecidos Pix. (d) Devolução enviada consome limite (hoje consome): **recomendação:** manter; se a norma disser que não, a devolução passa `consumir = false` sem mudar tabela. (e) Início do noturno (PO D-10): o Pix usa o horário da conta do SDD-04 (19h a 22h); o PO pede 20h. **Recomendação:** padrão do parceiro **20h** (`limites.inicioNoturnoPadrao`), mantendo as opções 19h a 22h, até o PO conferir a norma. **Alinhamento de 19/12:** aplicado no SDD-04 (3.6 e 3.10, padrão 20, um só horário para todos os tipos); a decisão do Tide está na D4-16 do SDD-04, dono do assunto. Limite noturno padrão de PJ e MEI: decisão do parceiro, na configuração. **Item (e) decidido pelo Tide em 23/12 (decisão 12.5):** o parceiro escolhe **20h ou 22h**, campo do parceiro na retaguarda, **sem padrão no código**, até o Compliance confirmar outros valores; a recomendação de padrão 20h e as opções 19h a 22h ficam superadas para o Pix. Continua aberto: parceiro com Pix sem o campo (PP-3 do mapa). Os itens (a) a (d) seguem abertos.
- **D5-10 [aberto] Tarifa no saldo e recebimento tarifado** (PO D-14, RN-PIX-34). **Recomendação:** conferir só `valor ≤ disponível`; a tarifa é cobrada pelo cobrador do SDD-03 e mostrada antes da confirmação (`tarifaPrevistaCentavos`). Exigir `valor + tarifa` travaria o cliente por uma tarifa que pode nem ser cobrada (gratuidade). Recebimento tarifado: só quando o parceiro quiser, com um serviço novo `pix-pj-recebido` no catálogo do SDD-03.
- **D5-11 [aberto] MED: prazos, papel e bloqueio de risco** (RN-PIX-82, PO D-03). **Recomendação:** prazos em configuração (72 h, 11 dias e 90 dias como padrão provisório) até o PO conferir o Guia MED vigente; quem registra, notifica e decide é um papel novo da retaguarda "segurança e fraude", com motivo, sem workflow; o core **não** decide sozinho no fim do prazo (só avisa). Bloqueio cautelar de risco na entrada (RN-PIX-39) e a política de recebimento por tipo de bloqueio (judicial, fraude, PLD) ficam para quando a área de risco definir; até lá, conta `bloqueada` recebe (SDD-03 D3-02).
- **D5-12 [aberto] MED 2.0 e rastreamento da cadeia** (RN-PIX-83). **Recomendação:** fora da v1; o core já guarda o que a consulta precisa (recebimentos e envios ligados por conta e por tempo, EndToEndId). Quando entrar, é uma função de leitura mais o bloqueio em contas seguintes, num SDD próprio.
- **D5-13 [aberto] Devolução para conta encerrada** (PO D-11, RN-PIX-72). **Recomendação:** creditar na `interna:{p}:pix` com o recebimento `recusado` e um aviso à retaguarda, que paga ao antigo titular por fora (ajuste do SDD-00) quando houver o fluxo de encerramento com destino do saldo.
- **D5-14 [aberto] Conta interna do Pix como gargalo.** Todo envio e recebimento pelo SPI trava `interna:{p}:pix`. **Recomendação:** aceitar na v1; quando o volume pedir, dividir em N contas internas (`interna:{p}:pix:{0..N-1}`, escolhida pelo hash da conta do cliente), sem mudar regra (a I5-04 passa a somar as N).
- **D5-15 [aberto] Regras "verificar" do PO** (PO D-13). Bloqueiam só a **produção**, não a construção: composição do EndToEndId (RN-PIX-03), limites de tamanho de chave e QR (RN-PIX-10, RN-PIX-41), 20 chaves por conta (RN-PIX-12), prazos de portabilidade e reivindicação (RN-PIX-16, RN-PIX-17), códigos ISO de rejeição e de devolução (RN-PIX-38, RN-PIX-71), prazo de devolução (RN-PIX-70), horário e valor do noturno (RN-PIX-62, RN-PIX-63), espera do aumento (RN-PIX-61), prazos do MED (RN-PIX-80, RN-PIX-82). **Recomendação:** o PO fecha a lista antes da X4; cada número já está na configuração (3.16).
- **D5-16 [aberto] Pix Automático** (PO D-12). Fora da rodada; quando entrar, é um SDD próprio (mandato, cobrança do recebedor, recusa individual), separado do agendamento (decisão do Tide de 12/12).
