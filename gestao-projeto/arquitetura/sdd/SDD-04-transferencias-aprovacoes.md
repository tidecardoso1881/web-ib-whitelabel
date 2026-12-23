# SDD-04 · Transferências e aprovações

**Situação:** proposta do arquiteto, para os devs de backend · **Data:** 19/12/2026 · **Cartão:** P48-SDD-04 · **Depende de:** [SDD-00](SDD-00-fundacao.md) (fundação), SDD-02 (permissões, `pode()`, `podeAprovar()`, alçada) e SDD-03 (conta, saldo disponível, `registrarUso`) · **Usa de:** SDD-01 (vínculo, sessão, `X-Sessao`, confirmação por senha e token) · **Alimenta:** SDD-05 (Pix), SDD de pagamentos e SDD de cobrança, que **reaproveitam** a fila de aprovações, os limites e a tarefa de agendados daqui.

Este documento diz **como o dinheiro sai de uma conta por TED e TEF**: o pedido, o favorecido, os **limites** (diurno, noturno e por operação) e o **Alterar** de Limites, a **alçada** de quem inicia e de quem aprova, a **quantidade de aprovadores por faixa de valor** da conta (Q14.4), a **fila de Aprovações** com várias aprovações por item, o **agendamento** e o **cancelamento**. Tudo o que a fundação já define (centavos, lançamento imutável, partidas dobradas, idempotência, trava de conta, formato de erro, trilha, OpenAPI) vale aqui e não é repetido; este SDD cita a seção de origem quando usa.

## Fontes e precedência

Segue a ordem do `LEIA-ME.md` dos anexos: decisões do Tide no handoff e no E14/E15, depois a matriz, depois as ADRs. As SDDs anteriores (00 a 03) já aplicaram essa ordem; onde uma delas decidiu, este SDD segue.

| Fonte                                                                               | O que vale dela aqui                                                                                                                                                                     |
| ----------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tide, 18/12 (`LEIA-ME.md`)                                                          | Core em Node com TypeScript; um BFF só para IB web e app, com no máximo um atributo que os diferencie (`X-Canal`, SDD-00 2.1)                                                            |
| E14, **Q14.4** (Tide; handoff 2, Q14.4)                                             | "A **conta** define quantos aprovadores cada **faixa de valor** exige; **cada usuário** tem o seu valor de alçada na conta" (tela "Limite de aprovação": Aprovadores aptos, Valor/Qtd)   |
| E14, RN-20, RN-34, RN-35, RN-36, RN-38, RN-42; H14.9, H14.15, H14.16                | Acima da alçada vai para Aprovações; Incluir cancela agendamento; Aprovar por linha e dentro da alçada; Alterar só em Limites, com senha e token; ninguém aprova o que iniciou           |
| E14, Q14.10 e SDD-02 R-05                                                           | Permissão e alçada valem no **próximo login** (fotografia da sessão)                                                                                                                     |
| `matriz-de-permissoes.md`, seções 2, 5.2, 5.4, 5.7 e 6                              | Telas TED, TEF, Favorecidos, Limites, Aprovações e o que cada caixa libera; "Limite dentro do formulário"; acima do máximo do pacote vira pedido em análise (não passa por Aprovações)   |
| `handoff-retaguarda-E14-E15.md`, 4.4 (Gestão de contas › Limite de aprovação) e 4.9 | Faixas por conta editadas na retaguarda; pedidos de clientes (aumento de limite) chegam à Sinergia                                                                                       |
| SDD-00                                                                              | Tabelas `operacao`, `lancamento`, `idempotencia`, `trilha`; R-01 a R-23; 6.1 (trava), 6.2 (idempotência), 7 (erros), `rotasCoreV1`                                                       |
| SDD-02                                                                              | Catálogo (`transacional`, `limites`, `cobranca.gestao`), `pode()`, `podeAprovar()`, `dentroDaAlcada()`, R-11, R-12, R-14, D-06 e **D-09** (a aplicação da alçada é daqui)                |
| SDD-03                                                                              | Disponível = saldo − bloqueado (C-08); situação da conta (C-01); `registrarUso('ted')` (C-17, D3-13); conta encerrada só com nenhum agendamento futuro (C-03); futuros no extrato (C-10) |
| SDD-08                                                                              | O workflow da Sinergia é **outro** motor; as Aprovações do IB ficam aqui (SDD-08, "Não entra")                                                                                           |

**Divergências com o que existe hoje, resolvidas aqui** (levantamento do E14, "Divergências" 9 e 10, conferido no código em 19/12):

| Hoje (código)                                                                                                                              | Este SDD                                                                                            |
| ------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------- |
| TED, TEF, pagamentos e devolução de Pix vão para Aprovações acima de **R$ 50.000,00 fixos** (`ALCADA_DEMO`, `apps/ib/src/demo/limites.ts`) | alçada **do vínculo** que inicia, lida da fotografia da sessão (R4-20)                              |
| Qualquer usuário vê e aprova a fila toda; uma aprovação basta; quem iniciou pode aprovar (`apps/ib/src/demo/aprovacoes.ts`)                | fila filtrada por `podeAprovar()`; **N aprovações** pela faixa da conta; segregação (R4-24 a R4-30) |
| Acima do limite, TED e TEF vão para Aprovações (`transferencias.ts` do simulado)                                                           | acima do limite a operação é **recusada** (`422 limite_excedido`); ver D4-03                        |
| Limites, favorecidos e aprovações moram no navegador (`armazenamentoSimulado`)                                                             | moram no core (X5: "a permissão e o dado moram no core")                                            |
| Início do noturno aplicado sem senha nem token (matriz, divergência 13)                                                                    | exige confirmação (RN-36, R4-46)                                                                    |

---

## 1. Objetivo e escopo

### Objetivo

Que **nenhuma transferência saia sem passar pelas mesmas regras**, venha do IB web, do app, de um agendamento ou de uma aprovação: saldo disponível, situação da conta, limite do período, limite por operação, alçada de quem inicia e aprovações exigidas pela faixa da conta. E que cada passo (pedido, aprovação, agendamento, cancelamento, execução, devolução) fique registrado, sem apagar nada.

### Entra

1. **TEF** (entre contas do mesmo banco e do mesmo parceiro) e **TED** (para outro banco), imediatas e agendadas.
2. **Consulta de titular** (TEF) e **favorecidos** (cadastrar, editar, remover, listar).
3. **Limites** por conta, tipo (TED, TEF; tabela pronta para Pix, Pagamentos, Saque e Compras), pessoa do destino (PJ ou PF) e período (**diurno** e **noturno**), com **limite por operação**, **horário do noturno**, **máximo do pacote** e **pedido de aumento**.
4. **Alterar de Limites** (`limites.alterar`): ajustar o limite até o máximo do pacote, pedir aumento acima dele, mudar o início do noturno.
5. **Alçada** de quem inicia (aplicação da D-09 do SDD-02) e de quem aprova.
6. **Faixas de aprovação** por conta (Q14.4): quantas aprovações cada faixa de valor exige.
7. **Fila de Aprovações** genérica: enfileirar, listar, aprovar (uma a uma ou em lote), reprovar, cancelar, expirar; executor por tipo de item.
8. **Agendamento** de transferência, **cancelamento** e a **tarefa de agendados** que executa no dia.
9. Concorrência, idempotência, erros, trilha, testes e migração do que o core e o IB simulados fazem hoje.

### Não entra (e onde fica)

| Assunto                                                                                         | Onde                                                                                 |
| ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Pix (envio, agendamento, recorrência, devolução, limites Pix aplicados)                         | SDD-05 (usa a fila, os limites e a tarefa de agendados daqui)                        |
| Pagamento de boleto, convênios, DARF, DDA, lotes (CNAB e planilha)                              | SDD de pagamentos (usa a fila: tipos `Boleto`, `Lote`)                               |
| Instruções de boleto e troca de cedente                                                         | SDD de cobrança (usa a fila: área `cobranca.gestao`)                                 |
| Crédito (contratação acima de R$ 50.000,00 vai para Aprovações)                                 | SDD de crédito (só Master, RN-40); usa a fila                                        |
| **Integração real com o SPB** (envio da TED à câmara, TED recebida de outro banco, conciliação) | SDD de integração SPB (fora da fila). Aqui só a **porta** `Liquidante` e a simulação |
| Edição de um agendamento (trocar valor ou data)                                                 | não existe: cancela e agenda de novo (D4-09)                                         |
| Workflow da Sinergia (parceiro, configuração, CMS)                                              | SDD-08                                                                               |
| Limite de cheque especial                                                                       | fora desta versão (SDD-03)                                                           |
| Telas, código, migrações aplicadas, mudança em `packages/contratos`                             | fora deste cartão                                                                    |

---

## 2. Atores e permissões

### 2.1 Atores

| Ator                      | O que faz aqui                                                                                                                                    | Origem                               |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| **Operador** (vínculo)    | o que a matriz dele libera (2.2), dentro da alçada dele                                                                                           | RN-29, RN-30, SDD-02                 |
| **Master** (vínculo)      | tudo da conta; **segue a alçada** e **não aprova o que iniciou**                                                                                  | RN-20, RN-38, SDD-02 D-06            |
| **Sinergia** (retaguarda) | edita as **faixas de aprovação** da conta, decide **pedidos de aumento de limite**, lê tudo com motivo; **não** transfere nem aprova pelo cliente | Q14.6, SDD-00 2.3, handoff 4.4 e 4.9 |
| **Sistema**               | tarefa de agendados, expiração de pendências, retorno do liquidante (devolução de TED)                                                            | SDD-00 (ator `sistema`)              |

### 2.2 Operação × caixa da matriz

Siglas do SDD-02: `tr` = `transacional`, `li` = `limites`, `ge` = `cobranca.gestao`. "Conf." = exige `confirmacao` (senha e token, SDD-01 R-29). A coluna "Exige" é o que a rota declara em `rotasCoreV1.exige` (SDD-02 R-07).

| Operação                                                                                   | Rota do core (seção 4)                                   | Exige                                                   | Conf.       | Origem                                    |
| ------------------------------------------------------------------------------------------ | -------------------------------------------------------- | ------------------------------------------------------- | ----------- | ----------------------------------------- |
| Painel de transferências (enviadas, agendadas, aguardando aprovação), detalhe, comprovante | `GET .../transferencias`, `GET .../transferencias/{id}`  | `tr.visualizar`                                         | —           | matriz 5.2, SDD-02 2.5                    |
| Consultar titular (TEF)                                                                    | `GET .../transferencias/titular`                         | `tr.incluir`                                            | —           | SDD-02 2.5                                |
| Fazer TED ou TEF (imediata ou agendada)                                                    | `POST .../transferencias`                                | `tr.incluir`                                            | sim (D4-12) | RN-34, matriz 5.2 ("Token")               |
| Cancelar transferência agendada                                                            | `POST .../transferencias/{id}/cancelamento`              | `tr.incluir`                                            | não (D4-12) | RN-34                                     |
| Listar favorecidos                                                                         | `GET .../favorecidos`                                    | `tr.visualizar`                                         | —           | SDD-02 2.5                                |
| Salvar ou remover favorecido                                                               | `POST`, `PUT`, `DELETE .../favorecidos`                  | `tr.incluir`                                            | não (D4-12) | SDD-02 2.5, matriz 5.2 ("Sem senha hoje") |
| Ver limites, uso, horários, máximo do pacote e pedidos                                     | `GET .../limites`, `GET .../limites/configuracao`        | `li.visualizar`                                         | —           | RN-36, matriz 5.4                         |
| Ver o **limite disponível dentro do formulário** de transferir                             | `GET .../limites/verificacao`                            | `alguma`: `li.visualizar` **ou** `tr.incluir`           | —           | matriz 5.2, "Limite dentro do formulário" |
| Ajustar limite, pedir aumento, mudar início do noturno                                     | `POST .../limites/alteracoes`, `PUT .../limites/noturno` | `li.alterar`                                            | **sim**     | RN-36                                     |
| Ver a fila de Aprovações e o contador                                                      | `GET .../aprovacoes`                                     | `aprovarAlguma` (P em alguma linha, ou Master)          | —           | RN-35, SDD-02 R-11                        |
| Aprovar ou reprovar um item                                                                | `POST .../aprovacoes/aprovar`, `.../reprovar`            | `aprovarAlguma` na rota; **por item**: `podeAprovar()`  | sim (D4-12) | RN-35, RN-38, SDD-02 R-12, R-14           |
| Cancelar uma pendência que eu iniciei                                                      | `POST .../aprovacoes/{id}/cancelamento`                  | `minimo` na rota; por item: ser quem iniciou, ou Master | não         | D4-10                                     |
| Ver as faixas e os aprovadores aptos da conta                                              | `GET .../aprovacoes/faixas`                              | `aprovarAlguma` **ou** `tr.incluir` (`alguma`)          | —           | Q14.4                                     |
| Editar faixas de aprovação                                                                 | `PUT /admin/contas/{conta}/faixas-aprovacao`             | retaguarda, `X-Motivo`                                  | —           | Q14.4, handoff 4.4; D4-07                 |
| Decidir pedido de aumento de limite                                                        | `POST /admin/limites/pedidos/{id}/decisao`               | retaguarda, `X-Motivo`                                  | —           | matriz 5.4, handoff 4.9; D4-06            |

Regras de avaliação, ordem de respostas e registro de recusa: SDD-02 R-07 a R-10 e R-22. **Itens da fila** de `cobranca.gestao` usam `ge.aprovar`; os de `transacional`, `tr.aprovar` (`podeAprovar()` do SDD-02 já recebe a área do item).

---

## 3. Modelo de dados no Supabase/PostgreSQL

Valem P1 a P8 e P3a do SDD-00: esquema `core`, papel `core_app` sem `DELETE`, política `core_app_tudo` em toda tabela nova até o SDD-01 trocá-la pela de `parceiro_id`, ids `text`, `timestamptz` em UTC, **dinheiro em `bigint` centavos**, **nada é apagado** (correção por novo registro). Onde uma tabela recebe `UPDATE`, ele é **só de colunas de estado** listadas em 3.12, sempre com uma linha de evento e uma de trilha na mesma transação.

```mermaid
erDiagram
  CONTA ||--o{ TRANSFERENCIA : "origem"
  TRANSFERENCIA ||--o{ TRANSFERENCIA_EVENTO : "historia"
  TRANSFERENCIA }o--o| OPERACAO : "efetivada por"
  TRANSFERENCIA }o--o| FAVORECIDO : "para"
  FAVORECIDO ||--o{ FAVORECIDO_VERSAO : "versoes"
  CONTA ||--o{ LIMITE_VERSAO : "limites"
  CONTA ||--o{ LIMITE_CONSUMO : "uso"
  CONTA ||--o{ LIMITE_PEDIDO : "pedidos"
  LIMITE_PEDIDO ||--o| LIMITE_PEDIDO_DECISAO : "decisao"
  CONTA ||--o{ FAIXA_APROVACAO_VERSAO : "faixas"
  FAIXA_APROVACAO_VERSAO ||--|{ FAIXA_APROVACAO : "linhas"
  CONTA ||--o{ APROVACAO : "fila"
  APROVACAO ||--o{ APROVACAO_VOTO : "votos"
```

### 3.1 `core.transferencia`

Uma linha por **intenção** do cliente (o "Confirmar"), aceita pelo core. Pedido recusado na entrada (`400`, `403`, `422`) **não** cria linha: fica só na idempotência e na trilha (`operacao.recusar`, SDD-00 9.2).

| Coluna                  | Tipo          | Regra                                                                                                                                                                      |
| ----------------------- | ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`                    | `text`        | PK; gerado pelo core (`randomUUID()`)                                                                                                                                      |
| `parceiro_id`           | `text`        | `NOT NULL` (P5)                                                                                                                                                            |
| `conta_id`              | `text`        | `NOT NULL`; FK composta (`conta_id`, `parceiro_id`) → `conta(id, parceiro_id)`; conta de **origem**                                                                        |
| `canal`                 | `text`        | `NOT NULL`, `CHECK (canal IN ('TED','TEF'))`                                                                                                                               |
| `destino_banco`         | `text`        | `NOT NULL`, 3 dígitos; TEF = código do banco do parceiro (`configuracao.banco.codigo`, SDD-00 8)                                                                           |
| `destino_agencia`       | `text`        | `NOT NULL`                                                                                                                                                                 |
| `destino_numero`        | `text`        | `NOT NULL`; sem pontuação, com dígito                                                                                                                                      |
| `destino_tipo_conta`    | `text`        | `NOT NULL`, `CHECK (destino_tipo_conta IN ('corrente','poupanca','pagamento'))`                                                                                            |
| `destino_nome`          | `text`        | `NOT NULL`                                                                                                                                                                 |
| `destino_documento`     | `text`        | `NOT NULL`; só dígitos (11 ou 14). **Dado pessoal**: nunca vai para log técnico; na trilha, mascarado (8.2)                                                                |
| `destino_pessoa`        | `text`        | `NOT NULL`, `CHECK (destino_pessoa IN ('pf','pj'))`; derivado do documento (11 = PF, 14 = PJ); escolhe o limite (3.5)                                                      |
| `destino_conta_id`      | `text`        | nulo; **só TEF**: a conta do core que recebe. FK composta (`destino_conta_id`, `parceiro_id`) → `conta(id, parceiro_id)` (mesmo parceiro, R4-05)                           |
| `favorecido_id`         | `text`        | nulo; FK → `favorecido(id)`; preenchido quando o destino bate com um favorecido ativo da conta (R4-15)                                                                     |
| `valor_centavos`        | `bigint`      | `NOT NULL`, `CHECK (valor_centavos > 0)`                                                                                                                                   |
| `finalidade`            | `text`        | `NOT NULL`; até 500 (é o `tipo` do lançamento de hoje)                                                                                                                     |
| `data_efetivacao`       | `date`        | `NOT NULL`; dia em que o dinheiro sai (hoje, para imediata; futura, para agendada), no fuso do parceiro                                                                    |
| `agendada`              | `boolean`     | `NOT NULL`; `true` quando o cliente escolheu data futura                                                                                                                   |
| `situacao`              | `text`        | `NOT NULL`, `CHECK (situacao IN ('aguardando_aprovacao','agendada','efetivada','devolvida','cancelada','reprovada','expirada','falhou'))` (máquina em 5)                   |
| `situacao_em`           | `timestamptz` | `NOT NULL DEFAULT now()`                                                                                                                                                   |
| `motivo_situacao`       | `text`        | nulo; código de erro em `falhou` (`saldo_insuficiente`, `limite_excedido`, `conta_indisponivel`...), motivo do cliente em `reprovada`, motivo do liquidante em `devolvida` |
| `operacao_id`           | `text`        | nulo; FK → `operacao(id)`; a operação que efetivou (preenchida uma vez)                                                                                                    |
| `devolucao_operacao_id` | `text`        | nulo; FK → `operacao(id)`; a operação `ted_devolucao` (só TED)                                                                                                             |
| `aprovacao_id`          | `text`        | nulo; FK → `aprovacao(id)`; quando passou pela fila                                                                                                                        |
| `iniciada_por`          | `text`        | `NOT NULL`; ator `vinculo:<id>`                                                                                                                                            |
| `canal_origem`          | `text`        | nulo; `web` ou `app` (`X-Canal`)                                                                                                                                           |
| `subarea`               | `text`        | `NOT NULL`; etiqueta da Q14.13 (`TED` ou `TEF`), para dividir a linha Transacional depois sem migrar (RN-42)                                                               |
| `criada_em`             | `timestamptz` | `NOT NULL DEFAULT now()`                                                                                                                                                   |
| `versao`                | `integer`     | `NOT NULL DEFAULT 0`; sobe a cada mudança de situação (trava otimista e rede de segurança)                                                                                 |

Índices: (`conta_id`, `criada_em` desc) para o painel; (`parceiro_id`, `situacao`, `data_efetivacao`) **parcial `WHERE situacao = 'agendada'`** para a tarefa de agendados; (`aprovacao_id`) único parcial onde não nulo; (`operacao_id`) único parcial onde não nulo.

`CHECK`s de integridade (P1, D-03 do SDD-00): `(canal = 'TEF') = (destino_conta_id IS NOT NULL)`; `(situacao IN ('efetivada','devolvida')) = (operacao_id IS NOT NULL)`; `(situacao = 'devolvida') = (devolucao_operacao_id IS NOT NULL)`; `conta_id <> destino_conta_id`.

### 3.2 `core.transferencia_evento` (só inclusão)

A história legível de cada transferência (o painel e a retaguarda mostram), uma linha por mudança de situação.

| Coluna             | Tipo          | Regra                                                                                          |
| ------------------ | ------------- | ---------------------------------------------------------------------------------------------- |
| `transferencia_id` | `text`        | PK parte 1; FK → `transferencia(id)`                                                           |
| `versao`           | `integer`     | PK parte 2; igual a `transferencia.versao` depois da mudança (a PK impede dois eventos iguais) |
| `parceiro_id`      | `text`        | `NOT NULL`                                                                                     |
| `situacao`         | `text`        | `NOT NULL`; a situação nova                                                                    |
| `motivo`           | `text`        | nulo                                                                                           |
| `ator_tipo`        | `text`        | `NOT NULL`: `vinculo`, `operador`, `sistema`                                                   |
| `ator_id`          | `text`        | `NOT NULL`                                                                                     |
| `tentativa`        | `smallint`    | nulo; nas execuções da tarefa de agendados (R4-38)                                             |
| `em`               | `timestamptz` | `NOT NULL DEFAULT now()`                                                                       |

### 3.3 `core.favorecido` e `core.favorecido_versao` (só inclusão)

`favorecido` é a identidade; cada edição ou remoção grava uma **versão nova** (nada é apagado).

`core.favorecido`:

| Coluna        | Tipo          | Regra                                                    |
| ------------- | ------------- | -------------------------------------------------------- |
| `id`          | `text`        | PK                                                       |
| `parceiro_id` | `text`        | `NOT NULL`                                               |
| `conta_id`    | `text`        | `NOT NULL`; FK composta → `conta(id, parceiro_id)`       |
| `versao`      | `integer`     | `NOT NULL DEFAULT 1`; versão vigente (sobe com a edição) |
| `criado_em`   | `timestamptz` | `NOT NULL DEFAULT now()`                                 |
| `criado_por`  | `text`        | `NOT NULL`                                               |

`core.favorecido_versao`:

| Coluna          | Tipo          | Regra                                                                                                                                     |
| --------------- | ------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `favorecido_id` | `text`        | PK parte 1; FK → `favorecido(id)`                                                                                                         |
| `versao`        | `integer`     | PK parte 2                                                                                                                                |
| `parceiro_id`   | `text`        | `NOT NULL`                                                                                                                                |
| `nome`          | `text`        | `NOT NULL`                                                                                                                                |
| `documento`     | `text`        | `NOT NULL`; só dígitos; dado pessoal (8.2)                                                                                                |
| `banco`         | `text`        | `NOT NULL`, 3 dígitos                                                                                                                     |
| `agencia`       | `text`        | `NOT NULL`                                                                                                                                |
| `numero`        | `text`        | `NOT NULL`                                                                                                                                |
| `tipo_conta`    | `text`        | `NOT NULL`, mesmo `CHECK` de 3.1                                                                                                          |
| `apelido`       | `text`        | nulo                                                                                                                                      |
| `chave_destino` | `text`        | `NOT NULL`; `banco\|agencia\|numero\|documento` normalizado (sem pontuação, maiúsculas), para achar duplicado e casar com a transferência |
| `removido`      | `boolean`     | `NOT NULL DEFAULT false`; `true` = a versão que remove                                                                                    |
| `criado_por`    | `text`        | `NOT NULL`                                                                                                                                |
| `criado_em`     | `timestamptz` | `NOT NULL DEFAULT now()`                                                                                                                  |

Índice: (`parceiro_id`, `chave_destino`). A unicidade "um favorecido **ativo** por destino na conta" é regra do core, com a conta travada (R4-14), porque depende da versão vigente.

### 3.4 `core.limite_versao` (só inclusão)

O limite **configurado** de cada combinação. A vigente é a de maior `versao` por (`conta_id`, `tipo`, `pessoa`, `periodo`) **entre as que já têm `vigente_desde <= now()`** (alinhamento de 19/12, pedido do SDD-05: um aumento pode ficar agendado para valer depois do prazo regulatório; vale para todos os tipos, e sem prazo a versão nasce vigente).

| Coluna                     | Tipo          | Regra                                                                                                                                                                                        |
| -------------------------- | ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `conta_id`                 | `text`        | PK parte 1; FK composta → `conta(id, parceiro_id)`                                                                                                                                           |
| `tipo`                     | `text`        | PK parte 2; `CHECK (tipo IN ('Pix','TED','TEF','Pagamentos','Saque','Compras'))` (os 6 de `limites.ts`)                                                                                      |
| `pessoa`                   | `text`        | PK parte 3; `CHECK (pessoa IN ('pj','pf'))`                                                                                                                                                  |
| `periodo`                  | `text`        | PK parte 4; `CHECK (periodo IN ('diurno','noturno'))`                                                                                                                                        |
| `versao`                   | `integer`     | PK parte 5; começa em 1                                                                                                                                                                      |
| `parceiro_id`              | `text`        | `NOT NULL`                                                                                                                                                                                   |
| `total_centavos`           | `bigint`      | `NOT NULL`, `CHECK (total_centavos >= 0)`; teto do período                                                                                                                                   |
| `por_operacao_centavos`    | `bigint`      | `NOT NULL`, `CHECK (por_operacao_centavos > 0)`; teto de **uma** operação                                                                                                                    |
| `nao_cadastrados_centavos` | `bigint`      | `NOT NULL`, `CHECK (nao_cadastrados_centavos >= 0)`; sublimite do período para destino **não** cadastrado como favorecido (D4-04)                                                            |
| `origem`                   | `text`        | `NOT NULL`, `CHECK (origem IN ('padrao','cliente','retaguarda','pedido','migracao','semente'))`                                                                                              |
| `pedido_id`                | `text`        | nulo; FK → `limite_pedido(id)` quando veio de um pedido aprovado                                                                                                                             |
| `criado_por`               | `text`        | `NOT NULL`                                                                                                                                                                                   |
| `motivo`                   | `text`        | nulo; obrigatório quando `origem = 'retaguarda'`                                                                                                                                             |
| `criado_em`                | `timestamptz` | `NOT NULL DEFAULT now()`                                                                                                                                                                     |
| `vigente_desde`            | `timestamptz` | `NOT NULL DEFAULT now()`; a partir de quando a versão vale (SDD-05, 19/12). Alteração com `vigente_desde` no futuro responde `resultado: 'agendado'` em `resultadoAlteracaoLimiteCoreSchema` |

**Sem linha gravada** para uma combinação, vale o **padrão do parceiro** (3.10). A abertura da conta não precisa gravar 24 linhas: a primeira mudança grava a versão 1.

### 3.5 `core.limite_consumo` (só inclusão)

Quanto de cada limite foi usado. Uma linha por operação que consome, gravada **na mesma transação** da operação, com a conta travada.

| Coluna           | Tipo          | Regra                                                                                                                                 |
| ---------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `id`             | `bigint`      | PK, `GENERATED ALWAYS AS IDENTITY`                                                                                                    |
| `parceiro_id`    | `text`        | `NOT NULL`                                                                                                                            |
| `conta_id`       | `text`        | `NOT NULL`                                                                                                                            |
| `tipo`           | `text`        | `NOT NULL` (mesmo `CHECK` de 3.4)                                                                                                     |
| `pessoa`         | `text`        | `NOT NULL`                                                                                                                            |
| `periodo`        | `text`        | `NOT NULL`                                                                                                                            |
| `janela`         | `date`        | `NOT NULL`; o **dia em que o período começou**, no fuso do parceiro (a madrugada de 02/01 às 03h é do noturno da janela 01/01, R4-42) |
| `cadastrado`     | `boolean`     | `NOT NULL`; destino era favorecido ativo                                                                                              |
| `valor_centavos` | `bigint`      | `NOT NULL`, `CHECK (valor_centavos <> 0)`; positivo consome, **negativo devolve** (devolução de TED, R4-44)                           |
| `operacao_id`    | `text`        | `NOT NULL`, FK → `operacao(id)`                                                                                                       |
| `em`             | `timestamptz` | `NOT NULL DEFAULT now()`                                                                                                              |

Índice: (`conta_id`, `tipo`, `pessoa`, `periodo`, `janela`). **Uso** do período = `soma(valor_centavos)` dessas linhas; **disponível do limite** = `total − uso` (nunca menor que 0 na tela).

### 3.6 `core.limite_horario_versao` (só inclusão)

| Coluna           | Tipo          | Regra                                                                     |
| ---------------- | ------------- | ------------------------------------------------------------------------- |
| `conta_id`       | `text`        | PK parte 1                                                                |
| `versao`         | `integer`     | PK parte 2                                                                |
| `parceiro_id`    | `text`        | `NOT NULL`                                                                |
| `inicio_noturno` | `smallint`    | `NOT NULL`, `CHECK (inicio_noturno IN (19,20,21,22))` (`INICIOS_NOTURNO`) |
| `criado_por`     | `text`        | `NOT NULL`                                                                |
| `criado_em`      | `timestamptz` | `NOT NULL DEFAULT now()`                                                  |

Sem linha: vale `limites.inicioNoturno` do parceiro (3.10). É **campo do parceiro**, com **o mesmo horário para TEF e Pix** (D4-16, decidida); o SDD-05 não tem horário próprio. Valores aceitos: **20h ou 22h**, até o Compliance confirmar outros (Tide, 23/12/2026), **sem padrão fixo no código**. Parceiro sem o campo: recomendação TP-7 do mapa P195, ainda sem resposta do Tide (o limite noturno não se aplica e vale o diurno). TED e pagamentos seguem o mesmo horário por recomendação (fora da sprint). Diurno = das **6h** até uma hora antes do início do noturno; noturno = do início até **5h59** (simulado, `faixas()` em `servicos/simulado/limites.ts`).

### 3.7 `core.limite_pedido` e `core.limite_pedido_decisao` (só inclusão)

Pedido de aumento acima do máximo do pacote (matriz 5.4: "vira Pedido de aumento enviado para análise; não passa por Aprovações").

`core.limite_pedido`:

| Coluna                      | Tipo          | Regra                                                                      |
| --------------------------- | ------------- | -------------------------------------------------------------------------- |
| `id`                        | `text`        | PK                                                                         |
| `parceiro_id`               | `text`        | `NOT NULL`                                                                 |
| `conta_id`                  | `text`        | `NOT NULL`                                                                 |
| `tipo`, `pessoa`, `periodo` | `text`        | `NOT NULL`, mesmos `CHECK`s de 3.4                                         |
| `valor_centavos`            | `bigint`      | `NOT NULL`, `CHECK (valor_centavos > 0)`; total pedido para o período      |
| `criado_por`                | `text`        | `NOT NULL` (vínculo)                                                       |
| `criado_em`                 | `timestamptz` | `NOT NULL DEFAULT now()`                                                   |
| `substitui`                 | `text`        | nulo; FK → `limite_pedido(id)`: o pedido em análise que este troca (R4-50) |

`core.limite_pedido_decisao`:

| Coluna                 | Tipo          | Regra                                                                               |
| ---------------------- | ------------- | ----------------------------------------------------------------------------------- |
| `pedido_id`            | `text`        | PK; FK → `limite_pedido(id)` (uma decisão por pedido)                               |
| `parceiro_id`          | `text`        | `NOT NULL`                                                                          |
| `decisao`              | `text`        | `NOT NULL`, `CHECK (decisao IN ('aprovado','reprovado','substituido','cancelado'))` |
| `motivo`               | `text`        | nulo; obrigatório em `reprovado` (vai ao cliente) e quando o ator é operador        |
| `ator_tipo`, `ator_id` | `text`        | `NOT NULL`                                                                          |
| `em`                   | `timestamptz` | `NOT NULL DEFAULT now()`                                                            |

Situação do pedido (derivada): sem decisão = `em_analise`; com decisão = a `decisao`.

### 3.8 `core.faixa_aprovacao_versao` e `core.faixa_aprovacao` (só inclusão)

As faixas da conta (Q14.4). A vigente é a maior versão; **sem versão gravada, vale "1 aprovação para qualquer valor"** (o comportamento de hoje).

`core.faixa_aprovacao_versao`:

| Coluna        | Tipo          | Regra                                                                        |
| ------------- | ------------- | ---------------------------------------------------------------------------- |
| `conta_id`    | `text`        | PK parte 1; FK composta → `conta(id, parceiro_id)`                           |
| `versao`      | `integer`     | PK parte 2; começa em 1                                                      |
| `parceiro_id` | `text`        | `NOT NULL`                                                                   |
| `origem`      | `text`        | `NOT NULL`, `CHECK (origem IN ('retaguarda','padrao','migracao','semente'))` |
| `criado_por`  | `text`        | `NOT NULL`                                                                   |
| `motivo`      | `text`        | nulo; obrigatório quando `origem = 'retaguarda'` (Q14.6 d)                   |
| `criado_em`   | `timestamptz` | `NOT NULL DEFAULT now()`                                                     |

`core.faixa_aprovacao`:

| Coluna         | Tipo       | Regra                                                                                      |
| -------------- | ---------- | ------------------------------------------------------------------------------------------ |
| `conta_id`     | `text`     | PK parte 1                                                                                 |
| `versao`       | `integer`  | PK parte 2; FK (`conta_id`, `versao`) → `faixa_aprovacao_versao`                           |
| `ordem`        | `smallint` | PK parte 3; 1, 2, 3...                                                                     |
| `parceiro_id`  | `text`     | `NOT NULL`                                                                                 |
| `ate_centavos` | `bigint`   | nulo **só na última** ordem (sem teto); `CHECK (ate_centavos IS NULL OR ate_centavos > 0)` |
| `aprovacoes`   | `smallint` | `NOT NULL`, `CHECK (aprovacoes BETWEEN 1 AND 10)`                                          |

A faixa de um valor `v` é a de menor `ordem` com `ate_centavos IS NULL OR v <= ate_centavos` (o limite superior **entra** na faixa). Exemplo da tela "1, 3, 3": `(1, 1000000, 1)`, `(2, 10000000, 3)`, `(3, null, 3)`.

### 3.9 `core.aprovacao` e `core.aprovacao_voto`

A **fila** é genérica: cada item aponta para o registro de domínio que será executado quando aprovado (`alvo_tipo`, `alvo_id`). Este SDD registra o executor de `transferencia`; o SDD-05 registra `pix`, o de pagamentos `pagamento` e `lote`, o de cobrança `instrucao_cobranca` e `troca_cedente`.

`core.aprovacao`:

| Coluna                   | Tipo          | Regra                                                                                                                             |
| ------------------------ | ------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `id`                     | `text`        | PK                                                                                                                                |
| `parceiro_id`            | `text`        | `NOT NULL`                                                                                                                        |
| `conta_id`               | `text`        | `NOT NULL`; FK composta → `conta(id, parceiro_id)`                                                                                |
| `area`                   | `text`        | `NOT NULL`, `CHECK (area IN ('transacional','cobranca.gestao'))` (linhas com Aprovar, SDD-02 2.2)                                 |
| `tipo`                   | `text`        | `NOT NULL`; `tipoPendenciaSchema` (`TED`, `TEF`, `Boleto`, `Pix`, `Lote`, `Instrução de cobrança`, `Troca de cedente`, `Crédito`) |
| `alvo_tipo`              | `text`        | `NOT NULL` (`transferencia`, e os dos outros SDDs)                                                                                |
| `alvo_id`                | `text`        | `NOT NULL`; UQ (`alvo_tipo`, `alvo_id`): um item por registro                                                                     |
| `descricao`              | `text`        | `NOT NULL`; texto pronto para a fila (ex.: "TED para Oficina Campo Azul")                                                         |
| `valor_centavos`         | `bigint`      | `NOT NULL`, `CHECK (valor_centavos >= 0)` (troca de cedente pode ser 0)                                                           |
| `aprovacoes_necessarias` | `smallint`    | `NOT NULL`, `CHECK (aprovacoes_necessarias >= 1)`; fotografado da faixa na entrada (R4-26)                                        |
| `faixa_versao`           | `integer`     | nulo; versão de `faixa_aprovacao_versao` usada (nulo = padrão "1 para tudo")                                                      |
| `iniciada_por`           | `text`        | `NOT NULL`; `vinculo:<id>`                                                                                                        |
| `iniciada_por_nome`      | `text`        | `NOT NULL`; nome da pessoa no momento (a fila mostra "criada por")                                                                |
| `criada_em`              | `timestamptz` | `NOT NULL DEFAULT now()`                                                                                                          |
| `expira_em`              | `timestamptz` | `NOT NULL`; R4-31                                                                                                                 |
| `situacao`               | `text`        | `NOT NULL DEFAULT 'pendente'`, `CHECK (situacao IN ('pendente','aprovada','reprovada','cancelada','expirada'))`                   |
| `situacao_em`            | `timestamptz` | nulo                                                                                                                              |
| `decidida_por`           | `text`        | nulo; quem deu o voto final (aprovou por último, reprovou, cancelou) ou `sistema`                                                 |
| `motivo`                 | `text`        | nulo; obrigatório em `reprovada` (1 a 140, `motivoReprovacaoSchema`)                                                              |
| `versao`                 | `integer`     | `NOT NULL DEFAULT 0`                                                                                                              |

Índices: (`conta_id`, `situacao`, `criada_em` desc) para a fila; (`parceiro_id`, `situacao`, `expira_em`) parcial `WHERE situacao = 'pendente'` para a expiração.

`core.aprovacao_voto` (só inclusão):

| Coluna            | Tipo          | Regra                                                                 |
| ----------------- | ------------- | --------------------------------------------------------------------- |
| `aprovacao_id`    | `text`        | PK parte 1; FK → `aprovacao(id)`                                      |
| `vinculo_id`      | `text`        | PK parte 2 (**um voto por pessoa por item**, R4-27)                   |
| `parceiro_id`     | `text`        | `NOT NULL`                                                            |
| `voto`            | `text`        | `NOT NULL`, `CHECK (voto IN ('aprovar','reprovar'))`                  |
| `nome`            | `text`        | `NOT NULL`; nome no momento (a tela mostra "aprovado por X, falta 1") |
| `alcada_centavos` | `bigint`      | `NOT NULL`; alçada da fotografia usada no voto (prova da R4-24)       |
| `motivo`          | `text`        | nulo; obrigatório em `reprovar`                                       |
| `canal`           | `text`        | nulo                                                                  |
| `em`              | `timestamptz` | `NOT NULL DEFAULT now()`                                              |

### 3.10 Configuração do parceiro (campos novos; SDD-00 seção 8)

Acrescentados a `configuracaoParceiroSchema` (versão do schema sobe; campos novos com padrão):

| Campo                                         | Tipo e padrão                                                                  | Uso                                       |
| --------------------------------------------- | ------------------------------------------------------------------------------ | ----------------------------------------- |
| `transferencias.ted.janela`                   | `{ inicio: '06:30', fim: '17:00' }` (D4-05)                                    | horário da TED imediata (R4-08)           |
| `transferencias.agendamentoMaxDias`           | inteiro, padrão `365` (D4-09)                                                  | data máxima de agendamento (R4-33)        |
| `transferencias.tentativasAgendado`           | lista de **3** horas, padrão `['06:00','12:00','16:00']` (D4-08)               | tarefa de agendados (R4-38)               |
| `aprovacoes.prazoDias`                        | inteiro, padrão `30` (D4-11)                                                   | expiração de pendência (R4-31)            |
| `limites.inicioNoturno`                       | **opcional**, `20` ou `22`, sem padrão no código (D4-16; Tide 23/12)           | 3.6                                       |
| `limites.padrao[tipo][pessoa][periodo]`       | `{ totalCentavos, porOperacaoCentavos, naoCadastradosCentavos }`               | limite sem versão gravada (3.4)           |
| `limites.maximoPacote[tipo][pessoa][periodo]` | centavos; padrão = **2 ×** o padrão (`FATOR_MAXIMO_DO_PACOTE = 2` do simulado) | até onde o cliente ajusta sozinho (R4-48) |

`limites.valorMaximoOperacaoCentavos` (SDD-00 R-20) continua: é o teto da **plataforma** por operação, acima de qualquer limite da conta.

### 3.11 `core.feriado` (referência)

| Coluna | Tipo   | Regra      |
| ------ | ------ | ---------- |
| `data` | `date` | PK         |
| `nome` | `text` | `NOT NULL` |

Feriados **bancários nacionais**, carregados por migração (um arquivo por ano). Dia útil = segunda a sexta, fora desta tabela. Só TED depende de dia útil (R4-08); TEF roda todo dia. Quem mantém: D4-05.

### 3.12 Contas internas, tipos de operação e privilégios

- Conta interna nova por parceiro: `interna:{parceiro}:ted_saida` (trânsito da TED até o liquidante confirmar; contrapartida da TED enviada e da devolução). TEF não precisa: as duas pontas são contas de cliente (SDD-00 3.3).
- `operacao.tipo` ganha `ted` , `tef` e `ted_devolucao` (o SDD-00 tinha `transferencia`; ver 10.2 para a convivência). `operacao.modulo` = `transferencias`.
- Lançamentos: `canal` `TED` ou `TEF` (já em `canalLancamentoSchema`); `tipo` `TED enviada`, `TEF enviada`, `TEF recebida`, `TED devolvida`; `descricao` = finalidade.

| Tabela                                                                                                                                                                                                           | `SELECT` | `INSERT` | `UPDATE`                                                                                                          | `DELETE` |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | -------- | ----------------------------------------------------------------------------------------------------------------- | -------- |
| `transferencia_evento`, `favorecido_versao`, `limite_versao`, `limite_consumo`, `limite_horario_versao`, `limite_pedido`, `limite_pedido_decisao`, `faixa_aprovacao_versao`, `faixa_aprovacao`, `aprovacao_voto` | sim      | sim      | **não**                                                                                                           | **não**  |
| `transferencia`                                                                                                                                                                                                  | sim      | sim      | só `situacao`, `situacao_em`, `motivo_situacao`, `operacao_id`, `devolucao_operacao_id`, `aprovacao_id`, `versao` | **não**  |
| `favorecido`                                                                                                                                                                                                     | sim      | sim      | só `versao`                                                                                                       | **não**  |
| `aprovacao`                                                                                                                                                                                                      | sim      | sim      | só `situacao`, `situacao_em`, `decidida_por`, `motivo`, `versao`                                                  | **não**  |
| `feriado`                                                                                                                                                                                                        | sim      | não      | não                                                                                                               | não      |

Migração: `apps/core/migracoes/0005_transferencias_aprovacoes.sql` (o número segue a ordem dos SDDs aplicados; o executor do SDD-00 confere a ordem). Cada tabela nova recebe `core_app_tudo` (P3a).

---

## 4. API do core

Valem as convenções do SDD-00 (4.1) e do SDD-01 (4.2): prefixo `/core/v1`, `Authorization` de serviço, `X-Parceiro`, `X-Canal`, `X-Sessao` em toda rota do BFF dos clientes (o ator `vinculo:<id>` sai da sessão), `X-Motivo` na retaguarda, `Idempotency-Key` em toda escrita, corpo até 16 KB, erro em `erroCoreSchema`, toda rota em `rotasCoreV1` com `exige` (SDD-02 R-07) e no OpenAPI gerado. Toda rota com `{conta}` segue a ordem do SDD-02 R-10 e a checagem de conta do SDD-03 4.1 (conta do parceiro, de cliente, vínculo ativo; encerrada = `404`).

### 4.1 Schemas que já existem e são usados

| Schema (arquivo)                                                                                                                                                                            | Uso aqui                                                                                          |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `identificadorSchema`, `textoSchema`, `contaSchema`, `filtrosPaginaSchema`, `paginaSchema` (`comum.ts`)                                                                                     | ids, textos, paginação                                                                            |
| `favorecidoSchema`, `salvarFavorecidoSchema`, `paginaFavorecidosSchema`, `remocaoFavorecidoSchema` (`favorecidos.ts`)                                                                       | favorecido no **BFF** (formato de hoje, sem dinheiro); a base do schema do core (4.4)             |
| `destinoTransferenciaSchema`, `consultarTitularSchema`, `titularSchema`, `confirmarTransferenciaSchema`, `resultadoTransferenciaSchema` (`transferencias.ts`)                               | contrato do BFF com o front; o BFF converte reais → centavos (SDD-00 R-04) e chama as rotas novas |
| `BANCO_PROPRIO` (`bancos.ts`)                                                                                                                                                               | código do banco na TEF; no core vem da configuração do parceiro (`banco.codigo`)                  |
| `transferenciaCoreSchema`, `comprovanteCoreSchema` (`core-contas.ts`)                                                                                                                       | rota antiga `POST /core/v1/transferencias` (SDD-00), mantida até a etapa T5 (10.3)                |
| `limitesSchema`, `configuracaoLimitesSchema`, `solicitarAumentoSchema`, `resultadoAumentoSchema`, `definirInicioNoturnoSchema`, `verificarLimiteSchema`, `INICIOS_NOTURNO` (`limites.ts`)   | contrato do BFF (em reais); o core responde em centavos (4.4) e o BFF converte                    |
| `tipoPendenciaSchema`, `pendenciaSchema`, `listarAprovacoesSchema`, `paginaAprovacoesSchema`, `aprovarEmLoteSchema`, `reprovarAprovacoesSchema`, `motivoReprovacaoSchema` (`aprovacoes.ts`) | contrato do BFF; `pendenciaSchema` ganha campos opcionais (4.4)                                   |
| `lancamentoCoreSchema`, `operacaoCoreSchema` (SDD-00, proposta)                                                                                                                             | o comprovante leva a operação                                                                     |
| `confirmacao` (SDD-01, `POST /sessoes/atual/confirmacoes`)                                                                                                                                  | id de uso único da senha e token                                                                  |
| `podeAprovar()`, `dentroDaAlcada()`, `fotografiaAcessoSchema` (SDD-02, proposta `permissoes.ts`)                                                                                            | alçada e aprovação                                                                                |

### 4.2 Rotas para o BFF dos clientes (`CORE_TOKEN_BFF`, `X-Sessao`)

Prefixo omitido: todas começam por `/core/v1/contas/{conta}`.

| Método e rota                                                   | Pedido                                                        | Resposta 2xx                                                                              | Erros (seção 7)                                                                                                                                                                                                                               | Hoje                                                 |
| --------------------------------------------------------------- | ------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| `GET /transferencias/titular?agencia&numero`                    | consulta: proposta `consultarTitularCoreSchema`               | `200` proposta `titularCoreSchema`                                                        | 400, 401, 403, 404 `destino_inexistente`, 422 `destino_invalido` (mesma conta), 429 `muitas_consultas`                                                                                                                                        | IB simulado (`titularNaConta`)                       |
| `POST /transferencias`                                          | proposta `novaTransferenciaCoreSchema`                        | `201` proposta `resultadoTransferenciaCoreSchema`                                         | 400, 401, 403, 404 `destino_inexistente`, 409 `chave_em_uso`, 422 `saldo_insuficiente`, `limite_excedido`, `valor_acima_do_limite`, `fora_do_horario`, `data_invalida`, `destino_invalido`, `conta_indisponivel`, `confirmacao_invalida`, 503 | BFF só TEF imediata, via `POST /core/transferencias` |
| `GET /transferencias?situacao&de&ate&pagina&tamanho`            | proposta `filtrosTransferenciasCoreSchema`                    | `200` proposta `paginaTransferenciasCoreSchema`                                           | 400, 401, 403                                                                                                                                                                                                                                 | não existe                                           |
| `GET /transferencias/{id}`                                      | caminho                                                       | `200` proposta `transferenciaDetalheCoreSchema` (com eventos e, se efetivada, a operação) | 401, 403, 404 `transferencia_inexistente`                                                                                                                                                                                                     | não existe                                           |
| `POST /transferencias/{id}/cancelamento`                        | `{}`                                                          | `200` `transferenciaDetalheCoreSchema`                                                    | 401, 403, 404, 409 `nao_cancelavel`                                                                                                                                                                                                           | não existe                                           |
| `GET /favorecidos?busca&pagina&tamanho`                         | proposta `filtrosFavorecidosCoreSchema`                       | `200` `paginaSchema(favorecidoCoreSchema)`                                                | 400, 401, 403                                                                                                                                                                                                                                 | IB simulado                                          |
| `POST /favorecidos`                                             | proposta `salvarFavorecidoCoreSchema`                         | `201` proposta `favorecidoCoreSchema`                                                     | 400, 401, 403, 409 `favorecido_duplicado`                                                                                                                                                                                                     | IB simulado                                          |
| `PUT /favorecidos/{id}`                                         | `salvarFavorecidoCoreSchema` + `versaoAtual`                  | `200` `favorecidoCoreSchema`                                                              | 400, 401, 403, 404 `favorecido_inexistente`, 409 `conflito_versao`, `favorecido_duplicado`                                                                                                                                                    | IB simulado                                          |
| `DELETE /favorecidos/{id}`                                      | —                                                             | `200` `remocaoFavorecidoSchema`                                                           | 401, 403, 404                                                                                                                                                                                                                                 | IB simulado (remove de verdade)                      |
| `GET /limites`                                                  | —                                                             | `200` proposta `limitesCoreSchema`                                                        | 401, 403                                                                                                                                                                                                                                      | IB simulado                                          |
| `GET /limites/configuracao`                                     | —                                                             | `200` proposta `configuracaoLimitesCoreSchema`                                            | 401, 403                                                                                                                                                                                                                                      | IB simulado                                          |
| `GET /limites/verificacao?tipo&pessoa&valorCentavos&cadastrado` | proposta `verificarLimiteCoreSchema`                          | `200` proposta `verificacaoLimiteCoreSchema`                                              | 400, 401, 403                                                                                                                                                                                                                                 | IB simulado (`permitido`)                            |
| `POST /limites/alteracoes`                                      | proposta `alterarLimiteCoreSchema`                            | `200` proposta `resultadoAlteracaoLimiteCoreSchema` (`aplicado` ou `em_analise`)          | 400, 401, 403, 409 `conflito_versao`, 422 `confirmacao_invalida`                                                                                                                                                                              | IB simulado (`ajustar`, `solicitarAumento`)          |
| `PUT /limites/noturno`                                          | proposta `definirInicioNoturnoCoreSchema`                     | `200` `configuracaoLimitesCoreSchema`                                                     | 400, 401, 403, 422 `confirmacao_invalida`                                                                                                                                                                                                     | IB simulado, sem confirmação                         |
| `GET /aprovacoes?status&tipo&pagina&tamanho`                    | `listarAprovacoesSchema` sem `conta` (vem do caminho)         | `200` proposta `paginaAprovacoesCoreSchema`                                               | 400, 401, 403                                                                                                                                                                                                                                 | IB simulado (fila toda, sem filtro)                  |
| `GET /aprovacoes/{id}`                                          | caminho                                                       | `200` proposta `aprovacaoCoreSchema`                                                      | 401, 403, 404 `aprovacao_inexistente`                                                                                                                                                                                                         | não existe                                           |
| `GET /aprovacoes/faixas`                                        | —                                                             | `200` proposta `faixasAprovacaoCoreSchema`                                                | 401, 403                                                                                                                                                                                                                                      | não existe                                           |
| `POST /aprovacoes/aprovar`                                      | proposta `decidirAprovacoesCoreSchema` (`ids`, `confirmacao`) | `200` proposta `resultadoDecisaoCoreSchema`                                               | 400, 401, 403, 422 `confirmacao_invalida` (erros por item vão **dentro** da resposta, R4-30)                                                                                                                                                  | IB simulado                                          |
| `POST /aprovacoes/reprovar`                                     | `decidirAprovacoesCoreSchema` + `motivo`                      | `200` `resultadoDecisaoCoreSchema`                                                        | idem                                                                                                                                                                                                                                          | IB simulado                                          |
| `POST /aprovacoes/{id}/cancelamento`                            | `{}`                                                          | `200` `aprovacaoCoreSchema`                                                               | 401, 403, 404, 409 `aprovacao_ja_decidida`                                                                                                                                                                                                    | não existe                                           |

**Não há rota pública de enfileirar.** O `AprovacoesServico.enfileirar` de hoje existe porque cada serviço simulado do IB enfileira sozinho. No core, cada módulo enfileira **por dentro**, na mesma transação do pedido (5, R4-25). `gerarExemplos` vira semente de demonstração (`CORE_AMBIENTE=demo`), sem rota.

### 4.3 Rotas para o BFF da retaguarda (`CORE_TOKEN_RETAGUARDA`, `X-Ator: operador:<id>`, `X-Motivo`)

| Método e rota                                                                                          | Pedido                                                                  | Resposta 2xx                                                                        | Erros                                                                       |
| ------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| `GET /core/v1/admin/contas/{conta}/faixas-aprovacao`                                                   | —                                                                       | `200` `faixasAprovacaoCoreSchema` (com `aprovadoresAptos` e o histórico de versões) | 400 `entrada_invalida`, 401, 404                                            |
| `PUT /core/v1/admin/contas/{conta}/faixas-aprovacao`                                                   | proposta `alterarFaixasAprovacaoCoreSchema` (`versaoAtual`, `faixas`)   | `200` `faixasAprovacaoCoreSchema`                                                   | 400 `faixas_invalidas`, `entrada_invalida`, 401, 404, 409 `conflito_versao` |
| `GET /core/v1/admin/contas/{conta}/transferencias`, `.../aprovacoes`, `.../limites`, `.../favorecidos` | as mesmas consultas de 4.2                                              | as mesmas respostas, com o nome do iniciador e dos votantes                         | 400 `entrada_invalida`, 401, 404                                            |
| `GET /core/v1/admin/limites/pedidos?situacao&parceiro`                                                 | consulta                                                                | `200` proposta `paginaPedidosLimiteCoreSchema`                                      | 400, 401                                                                    |
| `POST /core/v1/admin/limites/pedidos/{id}/decisao`                                                     | proposta `decidirPedidoLimiteCoreSchema` (`decisao`, `motivo`)          | `200` proposta `pedidoLimiteCoreSchema`                                             | 400, 401, 404 `pedido_inexistente`, 409 `pedido_ja_decidido`                |
| `PUT /core/v1/admin/contas/{conta}/limites`                                                            | `alterarLimiteCoreSchema` sem `confirmacao`, sem teto do pacote (R4-51) | `200` `resultadoAlteracaoLimiteCoreSchema`                                          | 400, 401, 404, 409                                                          |
| `POST /core/v1/admin/agendados/executar`                                                               | `{ data?: 'aaaa-mm-dd' }`                                               | `200` `{ executadas, falharam, adiadas }`                                           | 401, 404 fora de `demo` (SDD-00 R-23)                                       |
| `POST /core/v1/admin/transferencias/{id}/devolucao`                                                    | `{ motivo }`                                                            | `200` `transferenciaDetalheCoreSchema`                                              | 401, 404 fora de `demo`; 409 `nao_devolvivel`                               |

Falta de `X-Motivo` (ou de motivo no corpo) dá `400 entrada_invalida`, o mesmo código de Contas (C10, aceito pelo Tide em 22/12/2026); `motivo_obrigatorio` não é usado nas rotas desta SDD.

As duas últimas são **simulação** de evento externo (como a compensação de boleto do SDD-00): só existem com `CORE_AMBIENTE=demo`. Em produção, a execução é da tarefa interna e a devolução vem do liquidante (porta `Liquidante`, 5.1).

### 4.4 Propostas de contrato (não editar o pacote neste cartão)

Arquivo novo proposto: `packages/contratos/src/core-transferencias.ts`. Formato aproximado, para o cartão do arquiteto que vai criar o código (etapa T0, 10.3). `centavosSchema`, `centavosPositivosSchema`, `chaveIdempotenciaSchema` vêm de `core-fundacao.ts` (SDD-00 4.3).

```ts
// ---------- Transferências ----------
export const canalTransferenciaSchema = z.enum(['TED', 'TEF'])
export const situacaoTransferenciaSchema = z.enum([
  'aguardando_aprovacao',
  'agendada',
  'efetivada',
  'devolvida',
  'cancelada',
  'reprovada',
  'expirada',
  'falhou',
])
const digitos = (min: number, max: number) => z.string().regex(new RegExp(`^\\d{${min},${max}}$`))

export const destinoCoreSchema = z.strictObject({
  banco: digitos(3, 3),
  agencia: z
    .string()
    .trim()
    .regex(/^\d{1,8}(?:-[\dXx])?$/),
  numero: z
    .string()
    .trim()
    .regex(/^\d{1,20}(?:-[\dXx])?$/),
  tipoConta: z.enum(['corrente', 'poupanca', 'pagamento']),
  nome: textoSchema,
  documento: z.string().regex(/^(\d{11}|\d{14})$/), // só dígitos; CPF ou CNPJ válido (refine)
})

export const novaTransferenciaCoreSchema = z.strictObject({
  canal: canalTransferenciaSchema,
  destino: destinoCoreSchema, // TEF: o core confere com o titular da conta (R4-04)
  favorecido: identificadorSchema.optional(), // escolhido da lista; o core confere que bate com o destino
  valorCentavos: centavosPositivosSchema,
  data: z.iso.date(), // hoje = imediata; futura = agendada (R4-32)
  finalidade: textoSchema,
  confirmacao: identificadorSchema, // SDD-01 R-29 (D4-12)
})

export const resultadoTransferenciaCoreSchema = z.discriminatedUnion('resultado', [
  z.object({
    resultado: z.literal('efetivada'),
    transferencia: transferenciaResumoCoreSchema,
    operacao: operacaoCoreSchema,
  }),
  z.object({ resultado: z.literal('agendada'), transferencia: transferenciaResumoCoreSchema }),
  z.object({
    resultado: z.literal('aprovacao'),
    transferencia: transferenciaResumoCoreSchema,
    aprovacao: aprovacaoCoreSchema,
  }),
])

export const transferenciaResumoCoreSchema = z.object({
  id: identificadorSchema,
  canal: canalTransferenciaSchema,
  destino: destinoCoreSchema.extend({ documento: z.string() }), // documento MASCARADO na resposta (8.2)
  valorCentavos: centavosPositivosSchema,
  finalidade: textoSchema,
  dataEfetivacao: z.iso.date(),
  agendada: z.boolean(),
  situacao: situacaoTransferenciaSchema,
  motivoSituacao: z.string().nullable(),
  iniciadaPor: textoSchema, // nome, nunca o id do vínculo
  criadaEm: z.iso.datetime({ offset: true }),
})
export const transferenciaDetalheCoreSchema = transferenciaResumoCoreSchema.extend({
  eventos: z.array(
    z.object({
      situacao: situacaoTransferenciaSchema,
      em: z.iso.datetime({ offset: true }),
      por: z.enum(['cliente', 'sistema', 'sinergia']),
      motivo: z.string().nullable(),
    }),
  ),
  operacao: operacaoCoreSchema.nullable(),
  aprovacao: aprovacaoCoreSchema.nullable(),
})
export const filtrosTransferenciasCoreSchema = filtrosPaginaSchema.extend({
  situacao: situacaoTransferenciaSchema.optional(),
  de: z.iso.date().optional(),
  ate: z.iso.date().optional(), // por data_efetivacao
})
export const paginaTransferenciasCoreSchema = paginaSchema(transferenciaResumoCoreSchema).extend({
  totais: z.object({
    enviadoCentavos: centavosSchema,
    agendadoCentavos: centavosSchema,
    aguardandoAprovacaoCentavos: centavosSchema,
  }), // "Resumo da semana" do painel
})

export const consultarTitularCoreSchema = z.strictObject({
  agencia: z.string(),
  numero: z.string(),
})
export const titularCoreSchema = z.object({
  destino: destinoCoreSchema.extend({ documento: z.string() }), // mascarado
  propria: z.boolean(), // a conta é de outra empresa ou da mesma pessoa (Multicontas)
})

// ---------- Favorecidos ----------
export const favorecidoCoreSchema = destinoCoreSchema.extend({
  id: identificadorSchema,
  apelido: textoSchema.nullable(),
  versao: z.int().positive(),
  documento: z.string(), // aberto para o próprio cliente da conta (é o dado que ele cadastrou)
})
export const salvarFavorecidoCoreSchema = destinoCoreSchema.extend({
  apelido: textoSchema.optional(),
  versaoAtual: z.int().positive().optional(),
}) // obrigatória no PUT
export const filtrosFavorecidosCoreSchema = filtrosPaginaSchema.extend({
  busca: textoSchema.optional(),
})

// ---------- Limites ----------
export const tipoLimiteSchema = z.enum(['Pix', 'TED', 'TEF', 'Pagamentos', 'Saque', 'Compras'])
export const periodoLimiteSchema = z.enum(['diurno', 'noturno'])
const limitePeriodoCoreSchema = z.object({
  totalCentavos: centavosSchema.nonnegative(),
  usadoCentavos: centavosSchema.nonnegative(),
  disponivelCentavos: centavosSchema.nonnegative(),
  porOperacaoCentavos: centavosPositivosSchema,
  naoCadastradosCentavos: centavosSchema.nonnegative(),
  maximoPacoteCentavos: centavosSchema.nonnegative(),
  versao: z.int().nonnegative(), // 0 = padrão do parceiro
})
export const limitesCoreSchema = z.object({
  periodoAtual: periodoLimiteSchema,
  horarios: z.object({
    diurno: z.object({ inicio: z.string(), fim: z.string() }),
    noturno: z.object({ inicio: z.string(), fim: z.string() }),
  }),
  inicioNoturno: z.union(INICIOS_NOTURNO.map((h) => z.literal(h))),
  tipos: z.record(
    tipoLimiteSchema,
    z.object({
      pj: z.object({ diurno: limitePeriodoCoreSchema, noturno: limitePeriodoCoreSchema }),
      pf: z.object({ diurno: limitePeriodoCoreSchema, noturno: limitePeriodoCoreSchema }),
    }),
  ),
  pedidos: z.array(pedidoLimiteCoreSchema), // só em análise
})
export const configuracaoLimitesCoreSchema = limitesCoreSchema.pick({
  inicioNoturno: true,
  pedidos: true,
})
export const verificarLimiteCoreSchema = z.strictObject({
  tipo: tipoLimiteSchema,
  pessoa: z.enum(['pj', 'pf']),
  valorCentavos: centavosPositivosSchema,
  cadastrado: z.coerce.boolean().default(false),
})
export const verificacaoLimiteCoreSchema = z.object({
  permitido: z.boolean(),
  motivo: z.enum(['limite_periodo', 'limite_operacao', 'limite_nao_cadastrados']).nullable(),
  disponivelCentavos: centavosSchema.nonnegative(), // "Limite dentro do formulário" (matriz 5.2)
})
export const alterarLimiteCoreSchema = z.strictObject({
  tipo: tipoLimiteSchema,
  pessoa: z.enum(['pj', 'pf']),
  periodo: periodoLimiteSchema,
  totalCentavos: centavosSchema.nonnegative(),
  versaoAtual: z.int().nonnegative(), // trava otimista (0 = padrão)
  confirmacao: identificadorSchema, // RN-36
})
export const resultadoAlteracaoLimiteCoreSchema = z.object({
  resultado: z.enum(['aplicado', 'em_analise']),
  limite: limitePeriodoCoreSchema,
  pedido: pedidoLimiteCoreSchema.optional(),
})
export const pedidoLimiteCoreSchema = z.object({
  id: identificadorSchema,
  tipo: tipoLimiteSchema,
  pessoa: z.enum(['pj', 'pf']),
  periodo: periodoLimiteSchema,
  valorCentavos: centavosPositivosSchema,
  situacao: z.enum(['em_analise', 'aprovado', 'reprovado', 'substituido', 'cancelado']),
  motivo: z.string().nullable(),
  criadoEm: z.iso.datetime({ offset: true }),
})
export const definirInicioNoturnoCoreSchema = z.strictObject({
  inicio: z.union(INICIOS_NOTURNO.map((h) => z.literal(h))),
  confirmacao: identificadorSchema,
})
export const decidirPedidoLimiteCoreSchema = z.strictObject({
  decisao: z.enum(['aprovado', 'reprovado']),
  motivo: textoSchema,
})

// ---------- Aprovações ----------
export const situacaoAprovacaoSchema = z.enum([
  'pendente',
  'aprovada',
  'reprovada',
  'cancelada',
  'expirada',
])
export const aprovacaoCoreSchema = z.object({
  id: identificadorSchema,
  area: z.enum(['transacional', 'cobranca.gestao']),
  tipo: tipoPendenciaSchema,
  descricao: textoSchema,
  valorCentavos: centavosSchema.nonnegative(),
  situacao: situacaoAprovacaoSchema,
  criadaEm: z.iso.datetime({ offset: true }),
  criadaPor: textoSchema, // nome
  expiraEm: z.iso.datetime({ offset: true }),
  aprovacoesNecessarias: z.int().positive(),
  votos: z.array(
    z.object({
      nome: textoSchema,
      voto: z.enum(['aprovar', 'reprovar']),
      em: z.iso.datetime({ offset: true }),
      motivo: z.string().nullable(),
    }),
  ),
  podeDecidir: z.boolean(), // podeAprovar() para quem pergunta, e ainda não votou
  alvo: z.discriminatedUnion('tipo', [
    z.object({ tipo: z.literal('transferencia'), transferencia: transferenciaResumoCoreSchema }),
    // SDD-05 e seguintes acrescentam 'pix', 'pagamento', 'lote', 'instrucao_cobranca', 'troca_cedente'
  ]),
})
export const paginaAprovacoesCoreSchema = paginaSchema(aprovacaoCoreSchema).extend({
  pendentesPorTipo: z.partialRecord(tipoPendenciaSchema, z.int().nonnegative()), // do que EU posso decidir
})
export const decidirAprovacoesCoreSchema = z.strictObject({
  ids: z.array(identificadorSchema).min(1).max(100),
  confirmacao: identificadorSchema,
})
export const reprovarAprovacoesCoreSchema = decidirAprovacoesCoreSchema.extend({
  motivo: motivoReprovacaoSchema,
})
export const resultadoDecisaoCoreSchema = z.object({
  decididas: z.array(aprovacaoCoreSchema), // voto registrado (com ou sem execução)
  recusadas: z.array(
    z.object({ id: identificadorSchema, erro: codigoErroCoreSchema, mensagem: z.string() }),
  ),
})

export const faixaAprovacaoSchema = z.object({
  ateCentavos: centavosPositivosSchema.nullable(),
  aprovacoes: z.int().min(1).max(10),
})
export const faixasAprovacaoCoreSchema = z.object({
  versao: z.int().nonnegative(), // 0 = padrão "1 para tudo"
  faixas: z.array(faixaAprovacaoSchema).min(1),
  aprovadoresAptos: z.object({
    transacional: z.int().nonnegative(),
    cobrancaGestao: z.int().nonnegative(),
  }),
})
export const alterarFaixasAprovacaoCoreSchema = z.strictObject({
  versaoAtual: z.int().nonnegative(),
  faixas: z.array(faixaAprovacaoSchema).min(1).max(10).superRefine(validarFaixas), // R4-29
})
```

Mudanças propostas em schemas que **já existem**, sem quebrar:

| Schema                                                        | Mudança                                                                                                                                                                                                             | Quebra?                                                                                                                              |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `pendenciaSchema` (`aprovacoes.ts`)                           | campos opcionais `aprovacoesNecessarias`, `aprovacoesFeitas`, `votos` (nome, voto, em), `podeDecidir`, `expiraEm`; `status` ganha `cancelada` e `expirada`                                                          | o enum é **ampliação**: quem faz `switch` exaustivo no IB precisa tratar os dois novos; plano em 10.4                                |
| `confirmarTransferenciaSchema` (`transferencias.ts`)          | campo opcional `confirmacao` (id da confirmação); vira obrigatório no BFF na etapa T4                                                                                                                               | não agora; na T4, o IB já envia                                                                                                      |
| `resultadoTransferenciaSchema`                                | variante nova `{ tipo: 'agendada', id }`; a `registrada` continua para imediata                                                                                                                                     | ampliação do `discriminatedUnion`: o IB trata a nova variante (10.4)                                                                 |
| `aprovarEmLoteSchema`, `reprovarAprovacoesSchema`             | campo opcional `confirmacao`                                                                                                                                                                                        | não                                                                                                                                  |
| `aprovacoes.ts`: `AprovacoesServico.aprovarEmLote`/`reprovar` | devolvem também `recusadas` (opcional) além das decididas                                                                                                                                                           | não (campo novo em objeto que hoje é lista: ver 10.4, o BFF mantém a lista e põe `recusadas` num cabeçalho de aviso até o IB migrar) |
| `limites.ts`                                                  | nada muda no contrato do BFF; o BFF monta `limitesSchema` (reais) a partir de `limitesCoreSchema`: `total`/`disponivel` = o **período atual**; `cadastrados` = `total`; `naoCadastrados` = `naoCadastradosCentavos` | não                                                                                                                                  |
| `operacaoCoreSchema.tipo` (SDD-00)                            | ganha `ted`, `tef`, `ted_devolucao`                                                                                                                                                                                 | ampliação                                                                                                                            |
| `rotasCoreV1` (SDD-00, SDD-02)                                | uma entrada por rota de 4.2 e 4.3, com `exige` da tabela 2.2                                                                                                                                                        | não                                                                                                                                  |
| `configuracaoParceiroSchema` (SDD-00)                         | campos de 3.10, com padrão                                                                                                                                                                                          | não                                                                                                                                  |

### 4.5 O que o BFF expõe ao front

| Rota do BFF (já existe no contrato)                                                                                                                          | Chama no core                    | Observação                                                                                                                                                                                                                         |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/contas/{conta}/transferencias/titular`                                                                                                             | `GET .../transferencias/titular` | devolve `titularSchema` com `contaId` só quando `propria = true` (Multicontas)                                                                                                                                                     |
| `POST /api/contas/{conta}/transferencias`                                                                                                                    | `POST .../transferencias`        | reais → centavos (`centavos()` de hoje); `id` do pedido vira `Idempotency-Key`; `resultado` `efetivada` → `{ tipo: 'registrada', lancamento }`, `agendada` → `{ tipo: 'agendada', id }`, `aprovacao` → `{ tipo: 'aprovacao', id }` |
| `GET/POST/PUT/DELETE /api/contas/{conta}/favorecidos`                                                                                                        | rotas de favorecidos             | formato de hoje (`favorecidoSchema`)                                                                                                                                                                                               |
| `GET /api/contas/{conta}/limites`, `/configuracao`, `/verificacao`; `PUT /limites/horarios/noturno`; `POST /limites/{tipo}/pedidos`; `PATCH /limites/{tipo}` | rotas de limites                 | centavos → reais; `PATCH` (ajustar) e `POST .../pedidos` (aumento) chamam a mesma `POST /limites/alteracoes`; o período é o **atual** se o front não mandar                                                                        |
| `GET /api/contas/{conta}/aprovacoes`, `POST .../aprovar`, `POST .../reprovar`                                                                                | rotas de aprovações              | `aprovacaoCoreSchema` → `pendenciaSchema` (reais, campos novos opcionais)                                                                                                                                                          |
| `GET /api/contas/{conta}/transferencias`                                                                                                                     | idem                             | **rota nova do BFF** (proposta) para o painel; hoje o painel lê o extrato                                                                                                                                                          |

---

## 5. Regras e invariantes

Numeração própria (R4-xx) para não confundir com o SDD-00 (R-xx), o SDD-02 (R-xx) e o SDD-03 (C-xx).

**Máquina de estados da transferência**

```mermaid
stateDiagram-v2
  [*] --> efetivada: imediata, dentro da alçada
  [*] --> agendada: data futura, dentro da alçada
  [*] --> aguardando_aprovacao: acima da alçada (R4-20)
  aguardando_aprovacao --> efetivada: última aprovação, data ≤ hoje
  aguardando_aprovacao --> agendada: última aprovação, data > hoje
  aguardando_aprovacao --> reprovada
  aguardando_aprovacao --> cancelada: quem iniciou ou Master
  aguardando_aprovacao --> expirada: prazo (R4-31)
  agendada --> efetivada: tarefa de agendados
  agendada --> falhou: última tentativa do dia (R4-38)
  agendada --> cancelada
  efetivada --> devolvida: só TED, liquidante devolve
  efetivada --> [*]
```

Transição fora do desenho: `409 nao_cancelavel` (cancelamento) ou erro interno (defeito). `efetivada`, `devolvida`, `cancelada`, `reprovada`, `expirada` e `falhou` são **finais**.

**Pedido e destino**

- **R4-01.** Toda transferência exige `transacional.incluir` (2.2), sessão válida e conta de origem do vínculo (SDD-02 R-10). Sem isso, nada é validado além do necessário para responder `401`/`403`/`404`.
- **R4-02.** Valor em centavos inteiros positivos (SDD-00 R-01). `valorCentavos` acima de `limites.valorMaximoOperacaoCentavos` do parceiro: `422 valor_acima_do_limite` (SDD-00 R-20), antes de qualquer outro limite.
- **R4-03.** `canal = 'TEF'` exige `destino.banco` = `configuracao.banco.codigo` do parceiro; `canal = 'TED'` exige banco **diferente** (senão `422 destino_invalido`, mensagem "Para transferir dentro do banco, escolha TEF.", como hoje).
- **R4-04.** **TEF:** o core acha a conta pelo par (`agencia`, `numero` sem pontuação) **no mesmo parceiro**, `natureza = 'cliente'`, `situacao` que aceite crédito (SDD-03 C-01). O `documento` do pedido tem de ser o do titular (empresa da conta, SDD-01) e `tipoConta = 'corrente'`; se não bater, `422 destino_invalido` (sem dizer qual campo, para não virar consulta de titular). Conta não achada: `404 destino_inexistente`. Conta de origem = destino: `422 destino_invalido`.
- **R4-05.** TEF para conta de **outro parceiro** é tratada como conta inexistente (`404 destino_inexistente`, SDD-00 R-11). Ver D4-02.
- **R4-06.** **Consulta de titular** (TEF) devolve nome e documento **mascarado** (CNPJ: 2 primeiros e 2 últimos dígitos, como o SDD-03 C-24; CPF: `***.456.789-**`). Exige `transacional.incluir`. No máximo **30 consultas por vínculo por minuto** (`429 muitas_consultas`) para não virar varredura de contas; cada consulta vai ao log técnico com o resultado (`achou`/`nao_achou`), sem agência nem número.
- **R4-07.** **TED:** o core confere só o formato (banco de 3 dígitos da lista `BANCOS`, agência, conta, CPF ou CNPJ válidos). O dinheiro sai para `interna:{p}:ted_saida` e o **liquidante** (5.1) leva ao outro banco.
- **R4-08.** **Janela da TED imediata:** dia útil (3.11) e hora local entre `ted.janela.inicio` (inclusive) e `ted.janela.fim` (exclusive). Fora: `422 fora_do_horario` com `detalhes[0] = { campo: 'data', problema: 'proximo_dia_util:<aaaa-mm-dd>' }`, para a tela oferecer o agendamento. A TEF não tem janela (24 h, todo dia).
- **R4-09.** A conta de origem tem de aceitar débito (SDD-03 C-01: `ativa`); `bloqueada` ou `encerrada`: `422 conta_indisponivel`. A de destino da TEF tem de aceitar crédito (`ativa` ou `bloqueada`); `encerrada`: `404 destino_inexistente` (a conta encerrada não existe para o IB, SDD-03 C-04).
- **R4-10.** Débito só até o **disponível** (saldo − bloqueado, SDD-03 C-08), conferido com a conta travada: senão `422 saldo_insuficiente`, com a mesma mensagem sem bloqueio.
- **R4-11.** Toda transferência aceita exige uma `confirmacao` válida e não usada da mesma sessão (SDD-01 R-29). Confirmação errada, vencida ou já usada: `422 confirmacao_invalida`. A confirmação é consumida **na mesma transação** do pedido; se o pedido falhar por regra (`422`), ela **não** é consumida.
- **R4-12.** O corpo não traz identidade (`executadoPor`, `usuario`): o iniciador vem da sessão (SDD-00 R-18).

**Favorecidos**

- **R4-13.** Favorecido é **da conta** (todos os vínculos com `transacional.visualizar` veem os mesmos). Editar grava uma versão nova; remover grava uma versão com `removido = true`. Um favorecido removido não aparece na lista nem casa com transferência nova; as transferências antigas continuam apontando para ele.
- **R4-14.** Um destino (`chave_destino`) tem no máximo **um favorecido ativo** por conta: salvar outro igual dá `409 favorecido_duplicado` (conferido com a conta travada). Editar exige `versaoAtual` igual à vigente (`409 conflito_versao`).
- **R4-15.** Na transferência, o core **casa** o destino com um favorecido ativo pela `chave_destino` (mesmo que o front não mande `favorecido`). Se o front manda `favorecido` e ele não bate com o destino, `422 destino_invalido`. O destino casado é "cadastrado" para o limite (R4-43).
- **R4-16.** Salvar favorecido **não** muda nem aprova nada além do cadastro: o "Salvar como favorecido" da tela de TED é uma chamada separada, depois da transferência.

**Alçada e entrada na fila**

- **R4-20.** **Alçada de quem inicia** (aplica a D-09 do SDD-02 e a RN-20): se `valorCentavos ≤ alcadaCentavos` da **fotografia da sessão** de quem inicia, a transferência segue sozinha (efetiva ou agenda); se for maior, vai para Aprovações, **tenha ou não** a caixa Aprovar. Alçada 0 manda tudo para Aprovações. O Master segue a mesma regra (RN-20, SDD-02 D-06).
- **R4-21.** Antes de ir para a fila, a transferência passa por **todas** as regras que não dependem do dia da execução: R4-01 a R4-12, limite **por operação** (R4-41) e, se for imediata, janela da TED (R4-08). Saldo e limite do período **não** são conferidos na entrada da fila (o dinheiro não é reservado): serão na execução (R4-30). Ver D4-13.
- **R4-22.** Na fila, a transferência fica `aguardando_aprovacao` e **nada** é lançado nem consumido.

**Fila de Aprovações**

- **R4-24.** **Quem pode votar** num item: `podeAprovar(fotografia, { area, valorCentavos, iniciadoPor }, eu)` do SDD-02: `aprovar` na **área do item**, valor **dentro da própria alçada** e não ter iniciado o item (RN-35, RN-38, H14.16). O Master também (SDD-02 R-12, D-06). A fotografia é a da sessão de quem vota (próximo login, R-05 do SDD-02).
- **R4-25.** **Enfileirar** é interno: o módulo (transferências aqui; Pix, pagamentos, cobrança nos outros SDDs) grava o registro de domínio e a `aprovacao` **na mesma transação**, com `area`, `tipo`, `alvo`, `valorCentavos`, `descricao` e `expira_em`. Não existe item sem alvo.
- **R4-26.** **Quantas aprovações** (Q14.4): `aprovacoes_necessarias` = `aprovacoes` da faixa vigente da conta que contém o valor (3.8), **fotografado na entrada**. Mudar as faixas depois **não** muda itens já na fila. Sem faixas gravadas: 1.
- **R4-27.** Cada pessoa vota **uma vez** por item (PK do voto). Votar de novo: `409 ja_votou` (por item, dentro de `recusadas`).
- **R4-28.** **Reprovar** exige motivo (1 a 140) e um único voto basta: o item fica `reprovada`, o alvo também (`transferencia.situacao = 'reprovada'`, `motivo_situacao` = motivo). Votos de aprovação anteriores continuam registrados.
- **R4-29.** **Faixas válidas** (`400 faixas_invalidas`, com `detalhes` por faixa): de 1 a 10 faixas; `ateCentavos` estritamente crescente; só a última com `ateCentavos = null`; `aprovacoes` de 1 a 10. Quantidade maior que os aprovadores aptos é **aceita** (pode haver contratação de aprovador depois), e a resposta traz `aprovadoresAptos` para a tela avisar.
- **R4-30.** **Aprovação final:** quando o voto deixa `aprovacoes feitas = aprovacoes_necessarias`, o core executa o alvo **na mesma transação** do voto, com todas as regras do momento (saldo disponível, situação das contas, limite do período, janela da TED). Se a execução falhar por regra (`422`), **o voto inteiro é desfeito**, o item continua `pendente` e o erro volta para esse item em `recusadas` (é o comportamento de hoje: "Saldo insuficiente para aprovar"). Execução: data ≤ hoje → efetiva agora; data > hoje → `agendada`.
- **R4-30a.** Aprovar ou reprovar em lote: cada `id` é decidido **sozinho**, em ordem crescente de `id`, cada um na sua transação; os que passam vão em `decididas`, os que não passam em `recusadas` com o código (`aprovacao_inexistente`, `aprovacao_ja_decidida`, `ja_votou`, `sem_permissao`, `fora_da_alcada`, `acao_sobre_si`, `saldo_insuficiente`, `limite_excedido`, `fora_do_horario`...). Um item recusado não impede os outros. A confirmação é **uma** para o lote e é consumida se ao menos um voto foi gravado.
- **R4-31.** **Expiração:** `expira_em` = `criada_em + aprovacoes.prazoDias` (padrão 30), **ou**, para TED imediata, o fim da janela da TED do dia (o dinheiro tinha de sair naquele dia); para agendada, o fim do dia `data_efetivacao`. A tarefa de expiração (a cada 5 min) marca `expirada` e o alvo também. Ver D4-11.
- **R4-32.** Item `pendente` com a data já passada (agendada para ontem e não aprovada a tempo) **expira**; não é executado atrasado. Isso substitui o comportamento de hoje (executar no dia da aprovação); ver D4-11.
- **R4-32a.** **Cancelar** uma pendência: quem a iniciou, ou um Master da conta (D4-10); outro: `403 sem_permissao`. Pendência já decidida: `409 aprovacao_ja_decidida`. O alvo vai a `cancelada`.
- **R4-32b.** **Listar a fila** (`GET /aprovacoes`): com `status = pendente` (padrão), só itens em que `podeDecidir = true` para quem pergunta (R4-24 e ainda não votou) **mais** os que ele mesmo iniciou, marcados `podeDecidir = false` (para ele acompanhar). Com outro `status`, os itens das áreas em que ele tem `aprovar` (Master: todas) e os que ele iniciou. `pendentesPorTipo` conta só o que ele pode decidir (é o contador do menu e da Home). Itens de `cobranca.gestao` somem sem `ge.aprovar` (H14.16.b).

**Agendamento e cancelamento**

- **R4-33.** Data: `data = hoje` (fuso do parceiro) é imediata; `hoje < data ≤ hoje + agendamentoMaxDias` é agendada; passado ou além do máximo: `400 entrada_invalida`. TED agendada exige **dia útil** (`422 data_invalida` com o próximo dia útil em `detalhes`); TEF agendada aceita qualquer dia.
- **R4-34.** Agendar **não** reserva saldo nem limite: o débito e o consumo acontecem na execução. O agendamento aparece como **futuro** no extrato e no Multicontas ("agendado", "próximos dias"): o BFF junta a lista do core (`GET /transferencias?situacao=agendada`) com o extrato (SDD-03 C-10, C-24).
  - **R4-34a. Consultar saldo não autoriza o débito** (decisão do Tide, 19/12/2026; Ajuste 22, cartão P122-PO-AJUSTE-22-AGENDAMENTO-SEM-RESERVA; fecha o recorte de agendamento da D4-13). Criar uma transferência agendada **não muda o disponível** da conta: nada é lançado, bloqueado nem separado. Quem agenda pode consultar o saldo para mostrar ao cliente, mas esse número só informa: não garante nem autoriza a execução. Na data, a tarefa de agendados (R4-37) pede o débito ao domínio de contas (SDD-03), que confere disponível e bloqueios **na mesma operação** do débito, com a conta travada (SDD-03 C-08); um saldo lido antes, por quem quer que seja, nunca serve de autorização. Se faltar saldo nessa tentativa, **não há débito** e o motivo `saldo_insuficiente` fica gravado no evento da tentativa, seguindo as tentativas e a falha da R4-38 (que não mudam). Outros serviços (agendador, BFF, Pix) pedem saldo e débito pelo contrato do core de contas; nenhum lê direto as tabelas do razão.
- **R4-35.** **Cancelar** uma agendada: exige `transacional.incluir` (RN-34), qualquer vínculo da conta (não só quem agendou); só em `agendada` e **antes** de a execução daquele dia começar (a trava resolve: R4-38 e 6.1). Outra situação: `409 nao_cancelavel`. Transferência em `aguardando_aprovacao` cancela-se pela fila (R4-32a), e a rota de cancelamento da transferência faz o mesmo (cancela o item e o alvo).
- **R4-36.** Conta com transferência `agendada` não pode ser encerrada (SDD-03 C-03, `detalhes: ['agendamento']`); a consulta é `exists(transferencia WHERE conta_id = $c AND situacao IN ('agendada','aguardando_aprovacao'))`.
- **R4-37.** **Tarefa de agendados:** nas horas de `tentativasAgendado` (padrão 6h, 12h, 16h, fuso do parceiro), para cada transferência `agendada` com `data_efetivacao ≤ hoje`, roda **o mesmo** caminho da transferência imediata (R4-02 a R4-10, limite do período) com ator `sistema` e a alçada **não** é conferida de novo (já foi na entrada ou na aprovação).
- **R4-38.** Falha de regra (`saldo_insuficiente`, `limite_excedido`, `conta_indisponivel`, `fora_do_horario`) numa tentativa que **não** é a última do dia: grava evento com `tentativa` e motivo, continua `agendada`. Na **última** tentativa: `falhou`, com `motivo_situacao` (o cliente vê "Não efetivada: saldo insuficiente"). Não há nova tentativa em outro dia. TED agendada que, por mudança de feriado, cai em dia não útil é **adiada** para o próximo dia útil (evento `adiada`), sem falhar.
- **R4-39.** A execução de um agendado usa uma chave de idempotência interna `agendado:{id}:{data}:{tentativa}`: rodar a tarefa duas vezes não lança duas vezes.

**Limites**

- **R4-40.** **Período** de um instante = noturno se a hora local ≥ `inicio_noturno` **ou** < 6h; senão diurno. **Janela** do consumo = a data local do início do período (de 0h a 5h59, a janela é o dia anterior).
- **R4-41.** **Por operação:** `valorCentavos ≤ por_operacao_centavos` do (tipo, pessoa, período do momento). Senão `422 limite_excedido` com `detalhes[0].problema = 'limite_operacao'`. Conferido na entrada (também para agendada e fila, com o período do momento) e de novo na execução.
- **R4-42.** **Do período:** `uso(janela) + valorCentavos ≤ total_centavos`, conferido com a conta travada na **execução**. Senão `422 limite_excedido` (`problema = 'limite_periodo'`).
- **R4-43.** **Não cadastrados:** se o destino **não** é favorecido ativo (R4-15), também `uso_nao_cadastrado(janela) + valor ≤ nao_cadastrados_centavos` (`problema = 'limite_nao_cadastrados'`). Ver D4-04.
- **R4-44.** **Consumo:** toda transferência efetivada grava uma linha em `limite_consumo` (tipo = canal, pessoa do destino, período e janela do momento da efetivação). Devolução de TED grava a mesma linha com valor **negativo** na janela original (o limite volta, se ainda for a mesma janela, e o histórico fica). Estorno pela retaguarda (SDD-00) **não** devolve limite.
- **R4-45.** Acima do limite, a transferência é **recusada**; não vai para Aprovações (aprovação não aumenta limite). Ver D4-03.
- **R4-46.** **Alterar** de Limites (RN-36) exige `limites.alterar` **e** confirmação (senha e token), inclusive o início do noturno (corrige a divergência 13 da matriz).
- **R4-47.** Diminuir o limite: aplicado na hora (versão nova, `origem = 'cliente'`). O uso já feito na janela continua contando; o disponível pode ficar 0.
- **R4-48.** Aumentar até o **máximo do pacote** (3.10): aplicado na hora (`resultado = 'aplicado'`). Acima do máximo: grava `limite_pedido` e responde `em_analise`, sem mudar o limite (matriz 5.4). Ver D4-06 sobre prazo de vigência.
- **R4-49.** `por_operacao_centavos` e `nao_cadastrados_centavos` **não** são editados pelo cliente nesta versão (a tela só tem "Novo limite diurno"/total): ficam no padrão do parceiro ou no que a retaguarda gravou. Se o novo total ficar menor que eles, a versão nova grava `por_operacao = min(por_operacao, total)` e `nao_cadastrados = min(nao_cadastrados, total)`.
- **R4-50.** Um pedido **em análise** por (conta, tipo, pessoa, período): pedir de novo **substitui** o anterior (decisão `substituido` + pedido novo com `substitui`), como o simulado faz hoje. Aplicar um aumento dentro do pacote no mesmo (tipo, pessoa, período) também encerra o pedido em análise (`substituido`).
- **R4-51.** **Retaguarda** pode gravar qualquer limite, acima do pacote, com motivo (`origem = 'retaguarda'`) e decide os pedidos: `aprovado` grava a versão nova (`origem = 'pedido'`, `pedido_id`) na mesma transação; `reprovado` exige motivo, que o cliente vê. O papel da Sinergia que decide é D4-06.
- **R4-52.** Os limites de **Pix, Pagamentos, Saque e Compras** são **guardados e mostrados** por este módulo, mas **aplicados** pelos SDDs donos (SDD-05, pagamentos, cartões), que chamam `conferirLimite(tx, ...)` e `consumirLimite(tx, ...)` daqui (6.3). Até lá, valem os do simulado.

**Retaguarda e Sinergia**

- **R4-53.** Faixas de aprovação mudam **só pela retaguarda**, com `X-Motivo` (Q14.6 d) e trava otimista; nova versão e trilha `conta.faixas_aprovacao.alterar` (antes e depois). D4-07 diz se passa pelo workflow do SDD-08.
- **R4-54.** **Aprovadores aptos** (coluna da tela "Limite de aprovação") = vínculos **ativos** da conta com `aprovar` na área (Master conta), lidos do **estado gravado** (não da fotografia). Alçada não entra na contagem (D4-07).
- **R4-55.** A Sinergia **não** cria transferência, não vota e não cancela pelo cliente (SDD-00 2.3). Toda leitura dela grava `acesso_dado_cliente` com motivo.

**Invariantes (conferidas pela tarefa diária do SDD-00 9.3, item 4)**

- **I4-01.** Toda transferência `efetivada` ou `devolvida` tem exatamente uma operação (`ted` ou `tef`) cujos lançamentos somam 0 e cujo débito na conta de origem é `-valor_centavos`.
- **I4-02.** Toda `devolvida` tem a operação `ted_devolucao` com os lançamentos trocados, e soma 0.
- **I4-03.** Para todo (conta, tipo, pessoa, período, janela), `soma(limite_consumo)` = soma dos valores das transferências efetivadas na janela − devolvidas.
- **I4-04.** Toda `aprovacao` em `aprovada` tem exatamente `aprovacoes_necessarias` votos `aprovar`, todos de vínculos diferentes de `iniciada_por`.
- **I4-05.** Toda transferência com `aprovacao_id` está numa situação compatível com a do item (`aguardando_aprovacao` ↔ `pendente`; `reprovada` ↔ `reprovada`; `expirada` ↔ `expirada`; `cancelada` ↔ `cancelada`; demais ↔ `aprovada`).
- **I4-06.** Saldo de `interna:{p}:ted_saida` = soma das TEDs efetivadas e ainda não liquidadas nem devolvidas (com o liquidante simulado, que liquida na hora, a conferência só olha devoluções).

### 5.1 TED: a porta `Liquidante`

A TED depende de um sistema externo (SPB). O core fala com ele por uma porta, como o repositório:

```ts
interface Liquidante {
  enviarTed(ted: {
    id: string
    valorCentavos: number
    destino: Destino
    finalidade: string
  }): Promise<{ protocolo: string }>
}
// Eventos que chegam do liquidante viram chamadas internas do core:
//   devolucaoTed(id, motivo)  → operação ted_devolucao, situação 'devolvida'
```

- **Simulado** (dev, demo, testes): `enviarTed` aceita na hora; a devolução é a rota de demo `POST /admin/transferencias/{id}/devolucao`.
- `enviarTed` é chamado **depois** do `COMMIT` da efetivação (o dinheiro já saiu da conta para o trânsito), por uma fila de saída (`transferencia_evento` com situação `efetivada` e sem `protocolo` = pendente de envio). Nunca dentro da transação: um sistema externo não pode segurar a trava da conta. A integração real e a conciliação de `ted_saida` são do SDD de integração SPB (D4-01).

---

## 6. Concorrência e idempotência

### 6.1 Travas

Ordem global (SDD-01 6.1, SDD-02 6.1): parceiro → empresa → **contas** (todas as envolvidas, em ordem crescente de `id`, SDD-00 6.1) → registro de domínio (`transferencia`, `aprovacao`, `favorecido`) → vínculo. **Nunca** travar um registro de domínio antes da conta.

| Operação                              | O que trava (nessa ordem)                                                                                                             | Por quê                                                                                                                                   |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Transferência imediata                | contas de origem e destino (TEF) ou origem e `ted_saida` (TED)                                                                        | saldo, disponível e uso do limite lidos e gravados sob a mesma trava; duas TEDs simultâneas não passam juntas do limite                   |
| Transferência agendada ou para a fila | conta de origem                                                                                                                       | a numeração e a checagem do favorecido; nada de saldo                                                                                     |
| Voto (aprovar ou reprovar)            | contas do alvo → `aprovacao ... FOR UPDATE` → conta os votos                                                                          | dois aprovadores ao mesmo tempo no último voto: o segundo vê o item já `aprovada` e recebe `aprovacao_ja_decidida`; a PK do voto é a rede |
| Cancelar agendada ou pendência        | conta de origem → `transferencia FOR UPDATE` (e `aprovacao`, se houver)                                                               | corrida com a tarefa de agendados: quem pega a trava primeiro decide; o outro vê a situação nova                                          |
| Tarefa de agendados                   | lê os ids **sem trava**; para cada um, abre a transação normal: contas → `transferencia FOR UPDATE` → confere `situacao = 'agendada'` | evita impasse com o cancelamento (mesma ordem) e permite várias instâncias                                                                |
| Expiração                             | mesma ordem do voto; confere `situacao = 'pendente'` e `expira_em ≤ now()`                                                            | corrida com o último voto                                                                                                                 |
| Favorecido (salvar, editar, remover)  | conta → `favorecido FOR UPDATE` (edição)                                                                                              | unicidade do destino ativo (R4-14); `versaoAtual`                                                                                         |
| Alterar limite, noturno               | conta                                                                                                                                 | `versaoAtual` lida sob a trava; `409 conflito_versao` se mudou                                                                            |
| Faixas (retaguarda)                   | conta                                                                                                                                 | `versaoAtual`; a PK (`conta_id`, `versao`) é a rede                                                                                       |
| Decidir pedido de limite              | conta → pedido (a PK de `limite_pedido_decisao` impede duas decisões)                                                                 | `409 pedido_ja_decidido`                                                                                                                  |

- **Só uma instância** roda cada tarefa (agendados, expiração) por vez: `pg_try_advisory_lock` com uma chave fixa por tarefa, no início; quem não pega, sai. É trava técnica, não regra de negócio (P1). Com o repositório em arquivo, a fila `serializar()` já garante.
- Espera, impasse e `503 tente_novamente`: SDD-00 6.1.

### 6.2 Idempotência

Toda escrita usa `Idempotency-Key` (SDD-00 6.2). O resumo do pedido **não** inclui o id da `confirmacao` (como no SDD-02 6.2): repetir com confirmação nova e a mesma chave devolve a mesma resposta, sem consumir a nova confirmação.

| Escopo                                                                           | Chave                                                  | Observação                                                                               |
| -------------------------------------------------------------------------------- | ------------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| `transferencias.criar`                                                           | do front, uma por "Confirmar" (hoje o `id` do pedido)  | a mesma resposta (`efetivada`, `agendada` ou `aprovacao`) volta; `422` guardado (SDD-00) |
| `transferencias.cancelar`                                                        | do front                                               |                                                                                          |
| `aprovacoes.aprovar`, `aprovacoes.reprovar`                                      | do front, uma por clique                               | guarda a resposta inteira (`decididas` e `recusadas`); repetir não vota de novo          |
| `aprovacoes.cancelar`                                                            | do front                                               |                                                                                          |
| `favorecidos.salvar`, `.alterar`, `.remover`                                     | do front                                               |                                                                                          |
| `limites.alterar`, `limites.noturno`                                             | do front                                               |                                                                                          |
| `admin.faixas.alterar`, `admin.limites.alterar`, `admin.limites.pedidos.decidir` | do BFF da retaguarda                                   | por envio de formulário                                                                  |
| `agendados.executar`                                                             | interna: `agendado:{id}:{data}:{tentativa}` (R4-39)    | ator `sistema`                                                                           |
| `aprovacoes.expirar`                                                             | interna: `expirar:{id}`                                |                                                                                          |
| `ted.devolver`                                                                   | do liquidante (protocolo da devolução) ou da rota demo |                                                                                          |

O BFF, em `503 tente_novamente`, **não** repete sozinho; o front repete com a mesma chave (SDD-00 10.3).

### 6.3 Funções para os outros módulos (mesma transação, conta já travada)

```ts
conferirLimite(tx, { conta, tipo, pessoa, valorCentavos, cadastrado, instante }): void   // lança limite_excedido
consumirLimite(tx, { conta, tipo, pessoa, valorCentavos, cadastrado, instante, operacao }): void
enfileirarAprovacao(tx, { conta, area, tipo, alvo, valorCentavos, descricao, iniciadaPor, expiraEm }): Aprovacao
registrarExecutor(alvoTipo, { executar(tx, alvoId, instante): Promise<void>, aoEncerrar(tx, alvoId, situacao): Promise<void> })
precisaAprovacao(fotografia, valorCentavos): boolean   // = !dentroDaAlcada(fotografia, valorCentavos) (R4-20)
```

O SDD-05 (Pix) e os de pagamentos e cobrança **usam** estas funções; não reimplementam fila nem limite.

---

## 7. Erros

Formato `erroCoreSchema` (SDD-00 7.1). Códigos novos ou com uso novo:

| HTTP | `erro`                                     | Mensagem                                                                       | Quando                                                                                                                  | O BFF traduz para                    |
| ---- | ------------------------------------------ | ------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| 400  | `entrada_invalida`                         | Confira os dados enviados.                                                     | schema; data no passado ou além do máximo (R4-33); sem `X-Motivo` ou sem motivo (C10, no lugar de `motivo_obrigatorio`) | `400 validacao`                      |
| 400  | `faixas_invalidas`                         | Confira as faixas de aprovação.                                                | R4-29 (`detalhes` por faixa)                                                                                            | só retaguarda                        |
| 403  | `sem_permissao`                            | Você não tem permissão para esta operação.                                     | `pode()` falso; cancelar pendência de outro sem ser Master (R4-32a); voto sem `aprovar` na área (por item)              | `403 sem_permissao`                  |
| 404  | `destino_inexistente`                      | Conta de destino não encontrada. Confira a agência e a conta.                  | R4-04, R4-05, R4-09                                                                                                     | `404 nao-encontrado`, mesma mensagem |
| 404  | `transferencia_inexistente`                | Transferência não encontrada.                                                  | id de outra conta ou parceiro                                                                                           | `404 nao-encontrado`                 |
| 404  | `favorecido_inexistente`                   | Favorecido não encontrado.                                                     | id de outra conta, ou removido                                                                                          | `404 nao-encontrado`                 |
| 404  | `aprovacao_inexistente`                    | Item de aprovação não encontrado.                                              | id de outra conta, ou de área sem `aprovar` para quem pede (não revela)                                                 | `404 nao-encontrado`                 |
| 404  | `pedido_inexistente`                       | Pedido não encontrado.                                                         | retaguarda                                                                                                              | —                                    |
| 409  | `nao_cancelavel`                           | Esta transferência não pode mais ser cancelada.                                | R4-35 (já efetivada, falhou, cancelada)                                                                                 | `409 validacao`                      |
| 409  | `aprovacao_ja_decidida`                    | Este item já foi decidido.                                                     | voto ou cancelamento em item não pendente                                                                               | dentro de `recusadas`                |
| 409  | `ja_votou`                                 | Você já votou neste item.                                                      | R4-27                                                                                                                   | dentro de `recusadas`                |
| 409  | `favorecido_duplicado`                     | Este favorecido já está cadastrado.                                            | R4-14                                                                                                                   | `409 validacao`                      |
| 409  | `pedido_ja_decidido`                       | Este pedido já foi decidido.                                                   | retaguarda                                                                                                              | —                                    |
| 409  | `nao_devolvivel`                           | Esta transferência não pode ser devolvida.                                     | devolução de TEF ou de TED não efetivada (demo)                                                                         | —                                    |
| 409  | `conflito_versao`                          | Os dados mudaram. Recarregue e tente de novo.                                  | favorecido, limite, faixas                                                                                              | igual                                |
| 422  | `limite_excedido`                          | Valor acima do limite disponível.                                              | R4-41 a R4-43 (`detalhes[0].problema`: `limite_operacao`, `limite_periodo`, `limite_nao_cadastrados`)                   | `422 limite`, mesma mensagem         |
| 422  | `valor_acima_do_limite`                    | Valor acima do permitido.                                                      | SDD-00 R-20 (teto da plataforma)                                                                                        | `422 limite`                         |
| 422  | `fora_do_horario`                          | TED disponível em dias úteis, das 6h30 às 17h. Agende para o próximo dia útil. | R4-08 (horário vem da configuração)                                                                                     | `422 limite`, com `proximoDiaUtil`   |
| 422  | `data_invalida`                            | Escolha um dia útil para a TED.                                                | R4-33                                                                                                                   | `400 validacao`                      |
| 422  | `destino_invalido`                         | Revise os dados da conta de destino.                                           | R4-03, R4-04, R4-15                                                                                                     | `400 validacao`, mesma mensagem      |
| 422  | `fora_da_alcada`                           | Valor acima da sua alçada.                                                     | voto em item acima da alçada de quem vota (por item)                                                                    | dentro de `recusadas`                |
| 422  | `acao_sobre_si`                            | Você não pode aprovar o que iniciou.                                           | R4-24 (o código é o do SDD-02 R-14, mensagem própria aqui)                                                              | dentro de `recusadas`                |
| 422  | `confirmacao_invalida`                     | Senha ou token inválidos.                                                      | R4-11, R4-46 (SDD-01)                                                                                                   | igual                                |
| 422  | `saldo_insuficiente`, `conta_indisponivel` | (SDD-00, SDD-03)                                                               | R4-09, R4-10; também dentro de `recusadas` na aprovação final                                                           | `422 limite`                         |
| 429  | `muitas_consultas`                         | Muitas consultas seguidas. Aguarde um minuto.                                  | R4-06                                                                                                                   | `429` igual                          |

Ordem das checagens numa transferência (para o mesmo pedido dar sempre o mesmo erro): `401` → `409 conta_trocada` → `403` → `400` (schema, data) → `422 confirmacao_invalida` → `422 valor_acima_do_limite` → `422 destino_invalido` / `404 destino_inexistente` → `422 fora_do_horario` / `data_invalida` → `422 limite_excedido` (por operação) → alçada (fila ou segue) → `422 conta_indisponivel` → `422 saldo_insuficiente` → `422 limite_excedido` (período, não cadastrados).

---

## 8. Auditoria e log

### 8.1 Ações novas da trilha (`core.trilha`, SDD-00 9.2)

| `acao`                                     | Alvo          | `antes` / `depois`                                                                                 |
| ------------------------------------------ | ------------- | -------------------------------------------------------------------------------------------------- |
| `transferencia.criar`                      | transferência | `depois`: canal, valor, data, situação inicial, destino **mascarado**, `favorecido_id`             |
| `operacao.efetivar` (SDD-00)               | operação      | uma por efetivação (imediata, aprovada ou agendada); `ator` = quem disparou (vínculo ou `sistema`) |
| `transferencia.agendado.tentativa`         | transferência | `depois`: tentativa, motivo (só quando falha e continua agendada)                                  |
| `transferencia.situacao`                   | transferência | situação de → para, motivo (falhou, cancelada, expirada, reprovada, devolvida, adiada)             |
| `aprovacao.enfileirar`                     | aprovação     | área, tipo, valor, `aprovacoesNecessarias`, `faixaVersao`                                          |
| `aprovacao.votar`                          | aprovação     | voto, alçada usada, votos feitos / necessários                                                     |
| `aprovacao.recusar_voto`                   | aprovação     | código do erro (voto desfeito por regra, R4-30)                                                    |
| `aprovacao.situacao`                       | aprovação     | situação de → para (aprovada, reprovada, cancelada, expirada)                                      |
| `favorecido.criar`, `.alterar`, `.remover` | favorecido    | versão de → para; campos mudados, documento mascarado                                              |
| `limite.alterar`                           | conta         | tipo, pessoa, período, total de → para, origem                                                     |
| `limite.noturno.alterar`                   | conta         | início de → para                                                                                   |
| `limite.pedido.criar`, `.decidir`          | pedido        | valor, decisão, motivo                                                                             |
| `conta.faixas_aprovacao.alterar`           | conta         | lista de faixas de → para, versão; `motivo` (operador)                                             |
| `acesso_dado_cliente` (SDD-00)             | conta         | toda leitura da retaguarda (transferências, fila, limites, favorecidos), com motivo                |
| `seguranca.recusa` (SDD-00, SDD-02)        | vínculo       | `403` nas rotas daqui (com o limite de 1 por vínculo, rota e minuto)                               |

Todas com `parceiro_id`, `conta_id`, `requisicao_id`, `canal` e `ip` quando vierem do BFF.

### 8.2 Dado sensível

- **Documento do destino e do favorecido** (CPF ou CNPJ de terceiro): guardado aberto em `transferencia` e `favorecido_versao` (é necessário para a TED e para o comprovante); na **trilha** e nas respostas de consulta de titular vai **mascarado**; **nunca** no log técnico. Na lista de favorecidos, o cliente da conta vê aberto (foi ele quem cadastrou).
- Agência e número da conta de destino não vão para o log técnico.
- `confirmacao` (id), `X-Sessao`, `X-Motivo` e o corpo do pedido: nunca no log técnico (SDD-00 9.4, SDD-01).

### 8.3 Log técnico (acrescenta ao SDD-00 9.4)

- Por pedido: `canal` (TED/TEF), `resultado` (`efetivada`, `agendada`, `aprovacao`, código do erro), `ms`. Nunca valor, destino ou documento.
- Tarefa de agendados: por execução, `parceiro`, `data`, `tentativa`, quantas executadas, falharam, adiadas, e duração. Nível `aviso` se alguma falhou por erro técnico; `erro` se a tarefa não terminou.
- Consulta de titular: contador por vínculo; nível `aviso` quando um vínculo bate o limite de R4-06 (sinal de varredura).
- Fila: nível `aviso` quando um item expira sem nenhum voto e a conta tem 0 aprovadores aptos (configuração da conta errada).

---

## 9. Casos de teste

Formato **Dado / Quando / Então**. "[PG]" = exige Postgres (SDD-00 F2); os outros rodam também no repositório em arquivo. Convenções: conta **A** (origem, `atlas`, parceiro `demo`), conta **B** (mesmo parceiro), conta **C** (outro parceiro); O1 = Operador com `tr:V,I` e alçada R$ 1.000,00 (`100000`); O2 = Operador com `tr:V,P` e alçada R$ 10.000,00; O3 = Operador com `tr:V,P` e alçada R$ 50.000,00; M1 = Master com alçada R$ 50.000,00. Horários em São Paulo. Limites de A, salvo dito: TEF PJ diurno total `5000000`, por operação `2000000`, não cadastrados `1000000`; noturno total `100000`, por operação `100000`. Saldo de A: `10000000`.

### TEF e TED imediatas

- **TT-01.** **Dado** O1 numa terça às 10h, **quando** faz TEF de `50000` para B com confirmação válida, **então** `201` `resultado = 'efetivada'`; A −50000, B +50000; operação `tef` com dois lançamentos somando 0; `transferencia.situacao = 'efetivada'`; uma linha em `limite_consumo` (TEF, pj, diurno, janela = hoje, `+50000`); trilha `transferencia.criar` e `operacao.efetivar`.
- **TT-02.** **Dado** O1, **quando** faz TEF de exatamente `100000` (igual à alçada), **então** efetiva direto; de `100001`, **então** `201` `resultado = 'aprovacao'`, `situacao = 'aguardando_aprovacao'`, nada lançado nem consumido.
- **TT-03.** **Dado** TEF com `destino.documento` diferente do CNPJ de B, **quando** pede, **então** `422 destino_invalido` com a mensagem genérica; nenhuma linha em `transferencia`; trilha `operacao.recusar`.
- **TT-04.** **Dado** TEF com agência e número de uma conta de C (outro parceiro), **quando** pede, **então** `404 destino_inexistente`, com corpo igual ao de uma conta inventada.
- **TT-05.** **Dado** TEF com origem = destino, **quando** pede, **então** `422 destino_invalido`.
- **TT-06.** **Dado** TED com `destino.banco = '999'` (banco do parceiro), **quando** pede, **então** `422 destino_invalido` ("escolha TEF"); TEF com banco `341`, **então** `422 destino_invalido`.
- **TT-07.** **Dado** M1 numa quarta às 10h, **quando** faz TED de `300000` para o banco 341, **então** `201 efetivada`; A −300000, `interna:demo:ted_saida` +300000; `registrarUso(tx, { servico: 'ted' })` chamado uma vez (SDD-03 C-17); o liquidante simulado recebe `enviarTed` **depois** do commit.
- **TT-08.** **Dado** uma terça às 17h00min00s, **quando** pede TED imediata, **então** `422 fora_do_horario` com `proximo_dia_util` = quarta; às 16h59min59s, `201`.
- **TT-09.** **Dado** sábado ou 25/12, **quando** pede TED imediata, **então** `422 fora_do_horario` com o próximo dia útil; **quando** pede TEF no mesmo instante, **então** `201`.
- **TT-10.** **Dado** saldo 10000000 e bloqueado 9990000 (SDD-03), **quando** faz TEF de `20000`, **então** `422 saldo_insuficiente` com a mensagem sem bloqueio; de `10000`, `201`.
- **TT-11.** **Dado** A `bloqueada`, **quando** faz TEF, **então** `422 conta_indisponivel`; **dado** B `bloqueada`, **quando** A faz TEF para B, **então** `201` (crédito aceito); **dado** B `encerrada`, **então** `404 destino_inexistente`.
- **TT-12.** **Dado** confirmação já usada, vencida ou de outra sessão, **quando** faz TEF, **então** `422 confirmacao_invalida` e nada gravado; **dado** confirmação válida e saldo insuficiente, **então** `422 saldo_insuficiente` e a confirmação **continua** válida para nova tentativa.
- **TT-13.** **Dado** `valorMaximoOperacaoCentavos` do parceiro `1000000`, **quando** TEF de `1000001`, **então** `422 valor_acima_do_limite`, antes de qualquer outra regra de limite.
- **TT-14.** **Dado** O4 com só `tr:V`, **quando** faz TEF, **então** `403 sem_permissao`, trilha `seguranca.recusa`, nada validado do corpo (o mesmo `403` com corpo inválido).
- **TT-15.** **Dado** corpo com `executadoPor`, **quando** chega, **então** `400 entrada_invalida`.

### Consulta de titular

- **TT-16.** **Dado** B com CNPJ `12345678000190`, **quando** O1 consulta a agência e o número de B, **então** `200` com nome e documento `12**********90`; **quando** consulta a de C, **então** `404 destino_inexistente`.
- **TT-17.** **Dado** O1, **quando** faz 31 consultas em menos de um minuto, **então** a 31ª dá `429 muitas_consultas`; depois de um minuto, volta a `200`.
- **TT-18.** **Dado** O4 só com `tr:V`, **quando** consulta titular, **então** `403`.

### Favorecidos

- **TT-19.** **Dado** nenhum favorecido, **quando** O1 salva um (banco 341, ag 1, conta 123-4, CPF), **então** `201` versão 1; listar mostra 1; trilha `favorecido.criar` com documento mascarado.
- **TT-20.** **Dado** esse favorecido, **quando** salva outro com o mesmo destino (com pontuação diferente), **então** `409 favorecido_duplicado`.
- **TT-21.** **Dado** o favorecido na versão 1, **quando** edita o apelido com `versaoAtual: 1`, **então** versão 2; **quando** outro edita com `versaoAtual: 1`, **então** `409 conflito_versao`.
- **TT-22.** **Dado** o favorecido removido, **quando** lista, **então** não aparece; a linha e as versões continuam no banco; **quando** salva de novo o mesmo destino, **então** `201` (novo id).
- **TT-23.** **Dado** uma TED para um destino igual a um favorecido ativo, **sem** mandar `favorecido`, **quando** efetiva, **então** `transferencia.favorecido_id` preenchido e o consumo com `cadastrado = true`.
- **TT-24.** **Dado** `favorecido` de outra conta no pedido, **quando** pede, **então** `422 destino_invalido` (não revela o favorecido alheio).

### Limites

- **TT-25.** **Dado** uso diurno de TEF PJ de `4900000` hoje, **quando** TEF de `100001` para favorecido cadastrado, **então** `422 limite_excedido` (`limite_periodo`); de `100000`, `201`, uso = `5000000`, disponível 0.
- **TT-26.** **Dado** por operação `2000000`, **quando** TEF de `2000001`, **então** `422 limite_excedido` (`limite_operacao`), também se agendada ou acima da alçada (conferido na entrada).
- **TT-27.** **Dado** não cadastrados `1000000` e uso não cadastrado `900000`, **quando** TEF de `200000` para destino **não** cadastrado, **então** `422 limite_excedido` (`limite_nao_cadastrados`); para cadastrado, `201`.
- **TT-28.** **Dado** início do noturno 20h, **quando** uma TEF às 19h59min59s, **então** consome o diurno; às 20h00, o noturno (total `100000`).
- **TT-29.** **Dado** noturno com uso `80000` às 23h de 01/01, **quando** TEF de `30000` às 2h de 02/01, **então** `422 limite_excedido` (mesma janela 01/01); às 6h de 02/01, consome o diurno de 02/01.
- **TT-30.** **Dado** limite total `5000000` e máximo do pacote `10000000`, **quando** O-com-`li:V,A` ajusta para `8000000` com confirmação e `versaoAtual` certa, **então** `200 aplicado`, versão nova `origem = 'cliente'`; para `12000000`, **então** `200 em_analise`, pedido gravado, limite **igual**.
- **TT-31.** **Dado** um pedido em análise de TED PJ diurno, **quando** pede outro, **então** o primeiro ganha decisão `substituido` e o novo tem `substitui`; **quando** ajusta dentro do pacote, **então** o pedido em análise vira `substituido`.
- **TT-32.** **Dado** um Operador com `li:V` sem `A`, **quando** ajusta o limite ou muda o noturno, **então** `403`; **quando** lê `/limites`, **então** `200`.
- **TT-33.** **Dado** `PUT /limites/noturno` sem confirmação, **quando** chega, **então** `400 entrada_invalida` (schema); com confirmação errada, `422 confirmacao_invalida`.
- **TT-34.** **Dado** O1 com `tr:V,I` e sem `li:V`, **quando** pede `/limites/verificacao`, **então** `200` com `disponivelCentavos` (limite dentro do formulário); **quando** pede `/limites`, **então** `403`.
- **TT-35.** **Dado** uso `5000000` e o cliente reduz o total para `3000000`, **quando** lê, **então** disponível 0 (nunca negativo); `por_operacao` gravado = `min(2000000, 3000000)`.
- **TT-36.** **Dado** um pedido em análise, **quando** a retaguarda aprova com motivo, **então** versão nova `origem = 'pedido'` com `pedido_id`, trilha `limite.pedido.decidir`; **quando** decide de novo, **então** `409 pedido_ja_decidido`; **quando** reprova sem motivo, **então** `400`.
- **TT-37.** **Dado** uma TED de `300000` efetivada hoje (uso diurno `300000`), **quando** o liquidante devolve, **então** operação `ted_devolucao` (+300000 em A, −300000 em `ted_saida`), `situacao = 'devolvida'`, consumo `−300000` na mesma janela; uso volta a 0.

### Alçada, faixas e fila

Nesta subseção (TT-38 a TT-58), salvo dito, os limites de A são outros, para que nenhum caso seja barrado por limite antes de chegar à alçada ou à fila: TEF PJ diurno total `20000000`, por operação `20000000` e não cadastrados `20000000`; `valorMaximoOperacaoCentavos` do parceiro ≥ `20000000`; saldo de A `50000000`; uso do dia 0. Toda TEF é para **B**, cadastrada como **favorecido ativo** de A (destino "cadastrado", R4-15 e R4-43), às 10h de um dia útil. As alçadas são as das convenções acima.

- **TT-38.** **Dado** faixas `[(1000000, 1), (10000000, 2), (null, 3)]`, **quando** O1 inicia TEFs de `1000000`, `1000001`, `10000000` e `10000001`, **então** `aprovacoes_necessarias` = 1, 2, 2, 3.
- **TT-39.** **Dado** uma pendência de `500000` (1 aprovação) iniciada por O1, **quando** O2 aprova, **então** o item vira `aprovada`, a transferência `efetivada` na mesma transação, voto gravado com `alcada_centavos = 1000000`.
- **TT-40.** **Dado** uma pendência de `1500000` (2 aprovações), **quando** O3 aprova, **então** o item continua `pendente` com 1 de 2 e nada é lançado; **quando** M1 aprova, **então** `aprovada` e efetivada.
- **TT-41.** **Dado** a pendência com 1 de 2 votos de O3, **quando** O3 vota de novo, **então** o item vem em `recusadas` com `ja_votou`.
- **TT-42.** **Dado** uma pendência de `2000000`, **quando** O2 (alçada `1000000`) aprova, **então** `recusadas` com `fora_da_alcada`; **e** ela **não** aparece na fila de O2 (`podeDecidir = false`, fora da lista pendente).
- **TT-43.** **Dado** M1 iniciou uma TEF de `6000000` (acima da própria alçada), **quando** M1 tenta aprovar, **então** `recusadas` com `acao_sobre_si`; a fila de M1 mostra o item como iniciado por ele, `podeDecidir = false`.
- **TT-44.** **Dado** O5 com `tr:V,I` e alçada `100000000` (sem P), **quando** inicia uma TEF de `5000000`, **então** efetiva direto (alçada de quem inicia, R4-20); **quando** tenta aprovar um item de outro, **então** `403 sem_permissao` na rota (sem `aprovarAlguma`).
- **TT-45.** **Dado** O1 com alçada 0, **quando** inicia TEF de `1`, **então** vai para Aprovações.
- **TT-46.** **Dado** uma pendência de 2 aprovações e O3 e M1 votando **ao mesmo tempo** o último voto, **quando** os dois chegam, **então** exatamente uma execução; um recebe `decididas`, o outro `recusadas` com `aprovacao_ja_decidida` (ou `decididas` se votou primeiro e o item ainda pedia 2). [PG] com duas conexões; em arquivo, com `Promise.all`.
- **TT-47.** **Dado** uma pendência de `500000` e saldo de A `400000` no momento do voto final, **quando** O2 aprova, **então** `recusadas` com `saldo_insuficiente`, o voto **não** fica gravado, o item continua `pendente` com 0 votos, trilha `aprovacao.recusar_voto`.
- **TT-48.** **Dado** um lote de 3 ids (um válido, um já decidido, um de outra conta), **quando** O2 aprova, **então** `200` com 1 em `decididas` e 2 em `recusadas` (`aprovacao_ja_decidida`, `aprovacao_inexistente`); a confirmação foi consumida.
- **TT-49.** **Dado** o mesmo lote repetido com a mesma `Idempotency-Key`, **quando** chega, **então** a mesma resposta, `Idempotent-Replayed: true`, nenhum voto novo.
- **TT-50.** **Dado** O2 reprova com motivo "Fornecedor errado", **quando** grava, **então** item `reprovada`, transferência `reprovada` com o motivo; **quando** O3 tenta aprovar depois, **então** `aprovacao_ja_decidida`. Reprovar sem motivo: `400 entrada_invalida` (código único de falta de motivo, C10, como em Contas).
- **TT-51.** **Dado** uma pendência iniciada por O1, **quando** O1 cancela, **então** item e transferência `cancelada`; **quando** O6 (outro Operador, com P) tenta cancelar, **então** `403`; **quando** M1 cancela, **então** `200`.
- **TT-52.** **Dado** O2 com `tr:V,P` e sem `ge:P`, **quando** lista a fila com itens de transacional e de cobrança, **então** só os de transacional, e `pendentesPorTipo` sem `Instrução de cobrança` nem `Troca de cedente` (SDD-02 T-53).
- **TT-53.** **Dado** a alçada de O2 subida de `1000000` para `5000000` com O2 logado, **quando** O2 aprova um item de `2000000` na mesma sessão, **então** `fora_da_alcada` (fotografia); depois de novo login, aprova (Q14.10).
- **TT-54.** **Dado** faixas mudadas de 1 para 3 aprovações depois de um item entrar com 1, **quando** O2 aprova, **então** o item é aprovado com 1 (fotografado na entrada, R4-26).
- **TT-55.** **Dado** faixas `[(1000, 1), (500, 2)]` ou duas faixas com `ateCentavos = null` ou `aprovacoes = 0`, **quando** a retaguarda grava, **então** `400 faixas_invalidas`; sem `X-Motivo`, `400 entrada_invalida`; com `versaoAtual` velha, `409 conflito_versao`.
- **TT-56.** **Dado** a conta com 2 Operadores com `tr:P` ativos, 1 inativo e 1 Master, **quando** a retaguarda lê as faixas, **então** `aprovadoresAptos.transacional = 3`.
- **TT-57.** **Dado** uma TED imediata na fila às 10h de terça, **quando** chega 17h00 sem a última aprovação, **então** a tarefa de expiração marca item e transferência `expirada`; **quando** O2 tenta aprovar às 17h01, **então** `aprovacao_ja_decidida`.
- **TT-58.** **Dado** uma TEF imediata na fila criada em 01/03 e `prazoDias = 30`, **quando** chega 31/03 no horário de criação, **então** expira; **e** se aprovada em 15/03, efetiva em 15/03.

### Agendamento e cancelamento

- **TT-59.** **Dado** O1 na segunda, **quando** agenda TED de `50000` para a quinta, **então** `201 agendada`, nada lançado, nada consumido; `GET /transferencias?situacao=agendada` mostra; o extrato no BFF mostra como futuro.
- **TT-60.** **Dado** agendamento para um sábado (TED), **quando** pede, **então** `422 data_invalida` com a segunda seguinte; TEF para sábado, `201`.
- **TT-61.** **Dado** data de ontem ou `hoje + 366`, **quando** pede, **então** `400 entrada_invalida`.
- **TT-62.** **Dado** a TED agendada para hoje e saldo suficiente, **quando** a tarefa roda às 6h, **então** `efetivada`, operação com ator `sistema`, consumo no diurno de hoje, `registrarUso('ted')`.
- **TT-63.** **Dado** a TED agendada e saldo insuficiente às 6h e às 12h, e suficiente às 16h, **quando** a tarefa roda as três vezes, **então** dois eventos de tentativa com `saldo_insuficiente` e `efetivada` às 16h.
- **TT-63a.** (R4-34a; cartão P122-PO-AJUSTE-22-AGENDAMENTO-SEM-RESERVA) **Dado** disponível de `80000`, **quando** O1 agenda TED de `50000` para a quinta, **então** `GET /saldo` devolve o mesmo disponível e o mesmo bloqueado de antes. **Dado** que entre o agendamento e a quinta sai uma TEF de `60000`, **quando** a tarefa roda às 6h, **então** nenhum lançamento, evento de tentativa com `saldo_insuficiente`, e o disponível continua `20000` (o saldo visto no agendamento não autoriza nada).
- **TT-63b.** [PG] (R4-34a) **Dado** disponível de `50000` e uma TED agendada de `50000` para hoje, **quando** a tarefa das 6h e uma TEF imediata de `50000` disputam a mesma conta, **então** só uma debita e a outra recebe `saldo_insuficiente`; o disponível nunca fica negativo (SDD-03 C-08).
- **TT-64.** **Dado** saldo insuficiente nas três tentativas, **quando** a última roda, **então** `falhou` com `motivo_situacao = 'saldo_insuficiente'`; no dia seguinte a tarefa não a pega.
- **TT-65.** **Dado** a tarefa rodando duas vezes na mesma hora (duas instâncias ou repetição), **quando** termina, **então** uma operação por agendamento (idempotência interna e trava de tarefa).
- **TT-66.** **Dado** uma agendada para amanhã, **quando** O7 (outro Operador com `tr:I`) cancela, **então** `200 cancelada`; **quando** cancela de novo, **então** `409 nao_cancelavel`; **quando** um Operador só com `tr:V` cancela, **então** `403`.
- **TT-67.** [PG] **Dado** uma agendada para hoje, **quando** o cancelamento e a tarefa das 6h chegam ao mesmo tempo, **então** ou `cancelada` e a tarefa a ignora, ou `efetivada` e o cancelamento recebe `409 nao_cancelavel`; nunca as duas.
- **TT-68.** **Dado** O1 agenda TEF de `150000` (acima da alçada) para daqui a 5 dias, **quando** O2 aprova amanhã, **então** a transferência passa a `agendada` (não efetiva); **quando** a data chega, **então** a tarefa efetiva.
- **TT-69.** **Dado** a mesma pendência agendada sem aprovação até o fim da data, **quando** a expiração roda, **então** `expirada`; não efetiva atrasada (R4-32).
- **TT-70.** **Dado** uma conta com uma agendada, **quando** a retaguarda pede o encerramento, **então** `422 conta_com_pendencias` com `agendamento` (SDD-03 C-03).
- **TT-71.** **Dado** uma TED agendada para 20/11 e 20/11 vira feriado depois do agendamento, **quando** a tarefa roda em 20/11, **então** `adiada` para 21/11 (evento), e efetiva em 21/11.

### Idempotência e concorrência

- **TT-72.** **Dado** uma TEF com chave K efetivada, **quando** o mesmo pedido chega com K e **outra** confirmação válida, **então** a mesma resposta `201`, `Idempotent-Replayed: true`, e a confirmação nova **não** é consumida.
- **TT-73.** **Dado** chave K numa TEF de 300, **quando** chega uma de 400 com K, **então** `409 chave_em_uso`.
- **TT-74.** [PG] **Dado** limite diurno disponível `100000`, **quando** 5 TEFs de `30000` com chaves diferentes chegam juntas, **então** exatamente 3 dão `201` e 2 dão `422 limite_excedido`; `uso = 90000`.
- **TT-75.** [PG] **Dado** A→B e B→A ao mesmo tempo, 50 de cada, **quando** rodam, **então** nenhum `500`; R-07 e R-08 do SDD-00 e I4-01 a I4-03 valem no fim.
- **TT-76.** **Dado** dois Masters salvando o mesmo favorecido ao mesmo tempo, **quando** rodam, **então** um `201` e um `409 favorecido_duplicado`.

### Retaguarda, segurança e trilha

- **TT-77.** **Dado** o BFF da retaguarda lendo `/admin/contas/A/transferencias` sem `X-Motivo`, **quando** chega, **então** `400 entrada_invalida` (C10); com motivo, `200` e trilha `acesso_dado_cliente`.
- **TT-78.** **Dado** o token do BFF dos clientes, **quando** chama `PUT /admin/contas/A/faixas-aprovacao`, **então** `401` e `seguranca.recusa`.
- **TT-79.** **Dado** `CORE_AMBIENTE` diferente de `demo`, **quando** chama `/admin/agendados/executar` ou `/admin/transferencias/{id}/devolucao`, **então** `404 nao_encontrado`.
- **TT-80.** **Dado** qualquer teste desta suíte, **quando** a trilha é varrida, **então** nenhum documento de destino aparece aberto; **quando** o log técnico é varrido, **então** não há documento, agência, número, valor nem corpo de pedido.
- **TT-81.** **Dado** uma transferência efetivada, **quando** o `INSERT` em `limite_consumo` ou na trilha falha (simulado), **então** nada fica gravado (nem operação, nem consumo, nem situação).
- **TT-82.** **Dado** as rotas de 4.2 e 4.3, **quando** o teste percorre `rotasCoreV1`, **então** todas têm `exige` igual à tabela 2.2 (SDD-02 T-61).
- **TT-83.** **Dado** a semente de demonstração, **quando** carregada, **então** os limites de `atlas`, `nova-rota` e `atelie-verde` em centavos batem com os de `dadosDaConta()` × 100, e as aprovações de exemplo passam em `aprovacaoCoreSchema`.

---

## 10. Migração do que o core simulado já faz

### 10.1 Hoje

| Peça                                                                  | O que faz hoje                                                                                                                             | Vai para                                                                             |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------ |
| `apps/core/src/repositorio.ts`, `transferir`                          | TEF entre duas contas conhecidas, idempotência pelo pedido inteiro, sem alçada, sem limite, sem permissão, operação sem tipo próprio       | serviço de transferências desta SDD; `transferir` antigo vira apelido (10.2)         |
| `apps/core/src/servidor.ts`, `POST /core/transferencias`              | rota única de escrita do IB                                                                                                                | `POST /core/v1/contas/{conta}/transferencias`; a antiga fica até T5                  |
| `apps/bff/src/transferencia.ts`                                       | só TEF imediata para contas da própria sessão (Multicontas), confere banco `999`, CNPJ e corrente; TED e agendada **não** passam pelo core | chama a rota nova para TED e TEF, imediata e agendada; converte o resultado          |
| `apps/ib/src/servicos/simulado/transferencias.ts`                     | TED só no navegador; alçada fixa `50000` reais; acima do limite ou da alçada vai para Aprovações; TEF agendada recusada                    | some quando o BFF atender tudo (T4); a regra passa a ser R4-20, R4-45                |
| `apps/ib/src/demo/limites.ts`, `servicos/simulado/limites.ts`         | limites por tipo e pessoa do período atual, máximo do pacote = 2 ×, pedido em análise, noturno sem confirmação, só o Pix desconta o uso    | tabelas 3.4 a 3.7; padrão do parceiro (3.10); semente com os valores de hoje         |
| `apps/ib/src/demo/aprovacoes.ts`                                      | fila no navegador; uma aprovação; sem filtro; executa atrasado; lotes validam saldo do conjunto                                            | fila do core (3.9); executores por alvo; lotes e Pix ficam no simulado até seus SDDs |
| `apps/ib/src/servicos/simulado/favorecidos.ts`, `demo/favorecidos.ts` | favorecidos no navegador; remover apaga                                                                                                    | tabelas 3.3; remoção lógica                                                          |

### 10.2 Convivência com o `POST /core/v1/transferencias` do SDD-00

A rota do SDD-00 não tem sessão nem confirmação. Enquanto existir (até T5), ela passa **pelo mesmo serviço** desta SDD como TEF imediata, com estas diferenças explícitas: sem `confirmacao` (o BFF antigo não manda) e com a alçada **do vínculo do `X-Ator`** lida do estado gravado (não há fotografia sem sessão). Acima da alçada, responde `422 valor_acima_do_limite` em vez de enfileirar (o contrato antigo não sabe dizer "foi para aprovação"). A operação ganha `tipo = 'tef'`; o tipo `transferencia` do SDD-00 fica só para o histórico importado.

### 10.3 Etapas

Cada etapa é um cartão e entra sozinha na `develop` com `npm run check` verde. Vêm **depois** de F1 do SDD-00, Q1 do SDD-02 e da etapa de conta do SDD-03.

| Etapa  | O quê                                                                                                                                                                                                     | Quem      | Pronto quando                                                                                                         |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | --------------------------------------------------------------------------------------------------------------------- |
| **T0** | Contrato `core-transferencias.ts` (4.4), mudanças compatíveis em `aprovacoes.ts` e `transferencias.ts`, entradas em `rotasCoreV1`, campos de configuração                                                 | arquiteto | testes do pacote verdes; OpenAPI regenerado; IB e BFF sem mudança                                                     |
| **T1** | Core em arquivo: favorecidos, limites (consumo, horário, pedidos), faixas, fila genérica com executor de `transferencia`, TEF e TED com liquidante simulado, agendamento, tarefas, rotas de 4.2 e 4.3     | backend   | TT-01 a TT-73, TT-76 a TT-83 verdes (os sem [PG])                                                                     |
| **T2** | Migração `0005_transferencias_aprovacoes.sql` e repositório Postgres                                                                                                                                      | backend   | a mesma suíte nas duas implementações; TT-46, TT-67, TT-74, TT-75 [PG] verdes                                         |
| **T3** | Semente: limites de hoje (reais × 100) como padrão do parceiro `demo` e versões por conta onde o valor difere; favorecidos de `demo/favorecidos.ts`; exemplos de aprovação (`gerarExemplos`) só em `demo` | backend   | TT-83                                                                                                                 |
| **T4** | BFF: rotas de 4.5; `confirmacao` no pedido; tradução de erros (7); TED e agendada pelo core; `resultado` → `resultadoTransferenciaSchema`. Atrás da chave `BFF_TRANSFERENCIAS=core\|simulado` (proposta)  | backend   | testes do BFF verdes nos dois modos; testes de navegador das telas TED, TEF, Favorecidos, Limites e Aprovações verdes |
| **T5** | IB: usa o BFF para transferências, favorecidos, limites e aprovações; trata `agendada`, `cancelada`, `expirada`, `recusadas`; pede senha e token no início do noturno; tira a rota antiga do core         | web       | critérios da H14.9, H14.15, H14.16 e da matriz 5.2, 5.4, 5.7                                                          |
| **T6** | App: mesmas rotas do BFF (um BFF só)                                                                                                                                                                      | mobile    | idem no app                                                                                                           |

**Como voltar atrás:** T0 a T3 só acrescentam. Em T4, `BFF_TRANSFERENCIAS=simulado` devolve o IB ao serviço simulado (os dados gravados no core ficam lá, sem perda). Pix, pagamentos, lotes, cobrança e crédito continuam enfileirando no **simulado** até os seus SDDs: a fila do IB, nesse meio-tempo, mostra as duas fontes (o BFF junta a do core e o IB a simulada, pelo `tipo`), e isso some quando o último módulo migrar.

### 10.4 O que cada um muda

- **Backend:** T1 a T4.
- **Front web:** T5. Pontos que quebram se ignorados: `status` da pendência com `cancelada` e `expirada`; `resultadoTransferenciaSchema` com `agendada`; aprovar em lote devolve `recusadas` (mostrar por item, não um erro só); "Enviado para aprovação" também quando a alçada do usuário é 0; contador de aprovações vem de `pendentesPorTipo` (já filtrado por quem pode decidir); confirmação (senha e token) antes de TED, TEF, aprovar, reprovar, ajustar limite e mudar o noturno.
- **Front mobile:** T6, igual ao web (H14.12).
- **Retaguarda:** tela "Limite de aprovação" (faixas e aprovadores aptos), decisão de pedidos de limite e leitura com motivo, quando o BFF da retaguarda existir.
- **SDD-05 e seguintes:** usam 6.3 e registram o executor do seu alvo.

---

## 11. Dúvidas em aberto

Nenhuma bloqueia T0 e T1. Até o Tide responder, os devs seguem a recomendação; cada uma muda um padrão de configuração ou uma regra isolada, sem refazer tabela.

- **D4-01 [aberto] Integração com o SPB.** Quem é o liquidante real (banco liquidante, PSTI, provedor), e se a TED recebida de outro banco entra na v1. **Recomendação:** v1 com o liquidante simulado e a porta `Liquidante` (5.1); a integração real, a TED recebida e a conciliação de `ted_saida` num SDD próprio quando o provedor for escolhido.
- **D4-02 [decidido, H] TEF entre parceiros diferentes.** A TEF é **só no mesmo parceiro** (HIST 8.1, decisões do Tide de 22/12/2026, linha H do mapa P195). Conta de outro parceiro é tratada como inexistente (`404 destino_inexistente`, R4-05), sem revelar que existe. Transferência para cliente de outro parceiro é outro fluxo (TED), fora desta frente.
- **D4-03 [decidido, H] Acima do limite: recusa.** Acima do limite, a TEF é **recusada** (`422 limite_excedido`, R4-45); não vai para Aprovações (HIST 8.1, linha H do mapa P195). O caminho para mais limite é o Alterar de Limites (RN-36) ou o pedido de aumento. A TED segue a mesma recomendação, fora da sprint; boleto e DDA decidem no SDD de pagamentos.
- **D4-04 [aberto] O que são "cadastrados" e "não cadastrados" no limite.** O contrato tem os dois números por tipo e pessoa, sem regra escrita. **Recomendação:** "não cadastrados" é um sublimite do período para destino que não é favorecido (R4-43); "cadastrados" é o próprio total (o BFF devolve `cadastrados = total`). Se o Tide disser que são limites independentes, `limite_versao` ganha a coluna `cadastrados_centavos` e a R4-42 confere os dois.
- **D4-05 [aberto] Janela da TED e feriados.** Nenhuma fonte diz o horário. **Recomendação:** 6h30 às 17h, dias úteis, por configuração do parceiro (3.10), e feriados bancários nacionais carregados por migração anual (3.11), mantidos pela equipe técnica. Feriado municipal não entra (a TED é nacional).
- **D4-06 [aberto] Pedido de aumento de limite: quem decide na Sinergia e quando vale.** O handoff (4.9) coloca esses pedidos em "Solicitações Gerais" e o SDD-08 (D-08) os deixa fora do workflow na v1. **Recomendação:** um papel da retaguarda "operação de conta" decide, com motivo; o aumento aprovado vale na hora para TED e TEF. Para o Pix, o SDD-05 aplica o prazo regulatório próprio.
- **D4-07 [aberto] Faixas de aprovação: quem edita, e se passa pelo workflow.** O print da Gestão de contas mostra a edição na retaguarda; nenhuma fonte diz se o Master da conta edita no IB nem se a mudança passa pelo workflow (handoff 4.4: "mudanças sensíveis (alçada, tarifa) passam pelo workflow [proposta]"). **Recomendação:** só a retaguarda, com motivo, sem workflow na v1 (R4-53); se o Tide quiser o workflow, entra como tipo `conta.faixas_aprovacao` do SDD-08, e o `PUT` desta SDD passa a ser chamado só pela aplicação da solicitação. "Aprovadores aptos" conta quem tem Aprovar e está ativo, sem olhar a alçada (R4-54).
- **D4-08 [decidido só na quantidade, H] Tentativas do agendado.** **Três tentativas no dia** (HIST 8.1, linha H do mapa P195), sem tentativa em outro dia. Os horários são `transferencias.tentativasAgendado` do parceiro, padrão 6h, 12h e 16h (os mesmos que a decisão de 23/12 cita para o Pix agendado); fixar esses horários como regra, e não só como padrão, não foi decidido.
- **D4-09 [decidido, H] Agendamento: prazo máximo, TEF agendada e edição.** Agendamento **até 365 dias**, o Core aceita **TEF agendada** (mesma regra da TED, sem janela), **sem reservar saldo** (D4-13, recorte do agendamento) e **sem edição**: editar = cancelar e agendar de novo (HIST 8.1, linha H do mapa P195). O **Pix agendado segue a mesma regra** (até 365 dias, 3 tentativas, sem reservar saldo; Tide, 23/12/2026, item 4), no SDD-05. Liberar a TEF agendada na tela é do BFF e do front, fora do Core.
- **D4-10 [aberto] Quem cancela uma pendência da fila.** Nenhuma fonte. **Recomendação:** quem iniciou e o Master da conta (R4-32a). A agendada já aprovada pode ser cancelada por qualquer vínculo com `tr:I` (RN-34, R4-35), porque já não depende de quem iniciou.
- **D4-11 [decidido para a TEF; TED segue aberto] Prazo da pendência e aprovação depois da data.** **Decisão do Tide (23/12/2026, item 1):** transferência interna acima da alçada sem aprovação a tempo **expira** e não executa atrasada; a **imediata expira em 30 dias** e a **agendada no fim do dia marcado** (R4-31, R4-32). A parte da TED imediata (fim da janela do dia) continua recomendação. Texto original: hoje uma pendência não expira e, aprovada depois da data, efetiva no dia da aprovação. **Recomendação:** expirar (R4-31, R4-32): TED imediata no fim da janela do dia; agendada no fim da data; TEF imediata em 30 dias. Pagar depois da data escolhida pelo cliente, sem ele saber, é o risco maior.
- **D4-12 [aberto] Onde pedir senha e token.** A matriz diz "Token" em TED e TEF, "Sem senha hoje" em favorecidos, e nada sobre aprovar e cancelar; a RN-26 manda senha e token nas ações sensíveis; a confirmação do SDD-01 é senha **e** token. **Recomendação:** confirmação completa (senha e token) para transferir, aprovar, reprovar e alterar limites; sem confirmação para cancelar agendamento e para favorecidos. Se o Tide quiser só token na transferência, o SDD-01 ganha um tipo de confirmação "só token" e esta SDD não muda.
- **D4-13 [aberto, só para a fila] Reservar saldo ao entrar na fila ou no agendamento.** **Recorte do agendamento: decidido** pelo Tide em 19/12/2026 (Ajuste 22, cartão P122-PO-AJUSTE-22-AGENDAMENTO-SEM-RESERVA): agendamento comum não reserva e não muda o disponível; o saldo é conferido junto com o débito, na data (R4-34a). **Continua aberto** o recorte da fila de aprovação em geral (R4-21). **Recomendação para a fila:** não reservar: reservar trava dinheiro do cliente por até 30 dias sem que ele veja por quê, e o saldo é conferido de novo na execução. Se o Tide quiser reservar na fila, a reserva vira um bloqueio administrativo do SDD-03 (tipo novo `reserva_aprovacao`), liberado na decisão.
- **D4-14 [aberto] Faixa e alçada do iniciador juntos.** A Q14.4 dá as faixas à conta e a alçada à pessoa, sem dizer como combinam quando o valor está dentro da alçada de quem inicia mas numa faixa de 2 ou mais aprovações. **Recomendação:** dentro da alçada de quem inicia, segue sem fila (a alçada é "até quanto a pessoa faz sozinha", SDD-02 D-09); acima, a faixa diz quantos aprovam, **sem contar** quem iniciou. Alternativa, se o Tide preferir: a faixa vale sempre, e quem inicia dentro da própria alçada conta como uma das aprovações.
- **D4-15 [aberto] As faixas valem também para Cobrança › Gestão?** A Q14.4 fala de "faixa de valor" sem separar as linhas. **Recomendação:** as mesmas faixas da conta para as duas áreas; se precisar separar, `faixa_aprovacao_versao` ganha a coluna `area`.
- **D4-16 [decidido] Início do período noturno: campo do parceiro, mesmo horário para TEF e Pix.** O início do noturno é **campo do parceiro** na retaguarda (HIST 8.1, linha H do mapa P195), `limites.inicioNoturno` da configuração versionada, gravado pela rota que já existe (`admin.parceiros.configuracao.criar`), **um só horário para TEF e Pix**. O parceiro escolhe **20h ou 22h** até o Compliance confirmar outros valores, **sem padrão fixo no código** (Tide, 23/12/2026, item 5, dado para o Pix e estendido à TEF por ser o mesmo horário). **Continuam perguntas ao Tide:** (a) parceiro sem o campo: a recomendação TP-7 do mapa P195 é não aplicar o limite noturno e usar o diurno; (b) se o cliente ainda escolhe o próprio horário por conta (3.6, hoje `19` a `22`) ou fica só com o do parceiro; (c) a massa de teste usa 19h e 21h (QA-06.e2) e troca para 20h e 22h se a restrição valer também para a TEF. Texto anterior, para histórico: (comercial e regulatório; alinhamento de 19/12). Este SDD dizia 19h (como o simulado); o SDD-05 (D5-09 e) trouxe o pedido do PO de 20h. **Recomendação:** padrão do parceiro **20h**, um só horário para todos os tipos da conta, com as opções 19h a 22h mantidas para o cliente. Motivo: 20h é o início do noturno no Pix pelo regulamento do Banco Central (a confirmar pelo Compliance, SDD-05 D5-15), e um horário só evita que o mesmo valor seja diurno numa TED e noturno num Pix. Efeito: o simulado de hoje (`servicos/simulado/limites.ts`, 19h) passa a 20h no cartão de migração do IB; quem já escolheu um horário não muda. O padrão de 20h no código foi substituído pela decisão acima (sem padrão fixo).
- **D4-17 [aberto] Agendamento: barrar no cadastro por falta de saldo, e dinheiro separado em garantia** (deixados de fora do Ajuste 22, cartão P122-PO-AJUSTE-22-AGENDAMENTO-SEM-RESERVA). Duas perguntas: (a) se, ao agendar, o saldo de hoje não cobre o valor, o agendamento é **recusado** ou só avisado? (b) algum produto vai exigir dinheiro **separado em garantia** até a data (por exemplo, pagamento com garantia entre as partes)? **Recomendação:** (a) não recusar; no máximo um aviso na tela ("hoje o saldo não cobre este valor"), porque o saldo do dia da execução é que vale (R4-34a); (b) fora da v1; se surgir, entra num SDD próprio, como bloqueio do SDD-03 com motivo visível ao cliente, sem mudar a R4-34a. Quem decide: Tide.
