# SDD-06 · Pagamento de boleto e DDA

**Situação:** proposta do arquiteto, para os devs de backend · **Data:** 19/12/2026 · **Cartão:** P53-SDD-06 · **Depende de:** [SDD-00](SDD-00-fundacao.md) (fundação), SDD-04 (fila de Aprovações, limites, alçada, tarefa de agendados, feriados) e as regras do PO em `gestao-projeto/produto/regras/boleto-e-dda.md` (P50-PO-BOLETO-DDA) · **Usa de:** SDD-01 (sessão, `X-Sessao`, empresa, confirmação por senha e token), SDD-02 (`pode()`, `podeAprovar()`, alçada), SDD-03 (conta, disponível, situação).

Este documento diz **como o core paga um boleto de cobrança** (pela linha digitável ou pelo código de barras, agora ou agendado, sozinho ou pela fila de Aprovações) e **como funciona o DDA** (adesão, carga dos boletos, lista e pagamento de um ou vários). Tudo o que a fundação e o SDD-04 já definem (centavos, lançamento imutável, partidas dobradas, idempotência, trava de conta, formato de erro, trilha, fila, limites, agendados) vale aqui e não é repetido; este SDD cita a seção de origem quando usa.

## Fontes e precedência

Segue a ordem do `LEIA-ME.md` dos anexos: decisões do Tide (handoff, E14, E15), depois a matriz, depois as ADRs. Onde um SDD anterior já decidiu, este segue. As regras de negócio do boleto vêm do PO (RN-BD-nn); o status de cada uma (**firme**, **mercado, verificar**, **aberto**) é mantido aqui: o que é "verificar" vira **configuração** ou **porta**, nunca constante escondida no código.

| Fonte                                                           | O que vale dela aqui                                                                                                                                                           |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Tide, 18/12 (`LEIA-ME.md`)                                      | Core em Node com TypeScript; um BFF só para IB web e app, diferenciados só por `X-Canal` (SDD-00 2.1)                                                                          |
| E14, RN-20, RN-42, Q14.4, Q14.10                                | Acima da alçada de quem inicia vai para Aprovações; faixas de aprovação por conta; DDA e pagamentos na linha Transacional, com etiqueta de subárea; permissão no próximo login |
| `matriz-de-permissoes.md`, 3 (linha Pagar), 5.2 e a nota do DDA | Pagar boleto e DDA são **Transacional**; "Token"; "acima da alçada **ou do limite** vai para Aprovações" em boleto e DDA; "DDA fica em Transacional, não em Cobrança"          |
| `boleto-e-dda.md` (PO, 18/12), RN-BD-01 a RN-BD-40              | Regras de identificação, consulta à base, valores, horário, liquidação, agendamento, idempotência, aprovação, comprovante, DDA, auditoria e falha da base                      |
| Res. BCB 443/2024 (via PO, F1)                                  | VR-Boleto de R$ 250.000,00 e liquidação pelo STR em até 60 min (art. 16 e 19, RN-BD-21); devolução e acerto (art. 18, RN-BD-22)                                                |
| SDD-00                                                          | Tabelas `operacao`, `lancamento`, `idempotencia`, `trilha`; R-01 a R-23; 6.1 (trava), 6.2 (idempotência), 7 (erros), `rotasCoreV1`, contas internas                            |
| SDD-04                                                          | Fila genérica (3.9, R4-24 a R4-32b), funções para outros módulos (6.3), limites (3.4 a 3.6, R4-40 a R4-44), agendados (R4-37 a R4-39), feriados (3.11), D4-03 e D4-12          |
| ADR-001                                                         | Isolamento por parceiro e por empresa (RN-BD-37)                                                                                                                               |

**Divergências com o que existe hoje, resolvidas aqui** (conferido no código em 19/12):

| Hoje (código)                                                                                                                                           | Este SDD                                                                                                                     |
| ------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| O IB **calcula** multa (2%) e juros (1% ao mês) no navegador (`calcularEncargos`, `apps/ib/src/features/transferencias/pagar/comum/codigoPagamento.ts`) | o core **não calcula encargos**: usa o valor e os componentes da base (RN-BD-11); o cálculo vai para o **simulador** da base |
| O boleto lido do código é pago sem registro em base nenhuma (o beneficiário sai do próprio código)                                                      | todo pagamento passa por uma **consulta** à base (porta `BaseBoletos`), com id e validade (RN-BD-06, RN-BD-08)               |
| Alçada fixa de R$ 50.000,00 (`ALCADA_DEMO`) para boleto e DDA; no DDA a alçada e o limite olham o **total do lote**                                     | alçada **do vínculo** (SDD-04 R4-20), **por item** (RN-BD-35)                                                                |
| Pagamento agendado vira lançamento `futuro` na hora, sem nova conferência no dia                                                                        | agendamento é registro próprio; no dia o core **reconsulta** a base e só então debita (RN-BD-24)                             |
| DDA: lista fixa de exemplos no navegador, sem adesão                                                                                                    | adesão por empresa, carga da base, lista no core (RN-BD-30 a RN-BD-37)                                                       |
| `apps/core` só conhece boleto **emitido** pelo cliente (cobrança, `core-boletos.ts`, compensação simulada)                                              | continua igual: é cobrança, outro SDD. Pagamento de boleto é tabela e rota novas, sem tocar no de cobrança                   |

---

## 1. Objetivo e escopo

### Objetivo

Que **nenhum boleto seja pago sem a base confirmar** quem recebe e quanto, que o valor debitado seja **o da base no momento do débito**, que o mesmo boleto **não seja pago duas vezes** pela mesma conta, e que cada passo (consulta, pedido, aprovação, agendamento, débito, liquidação, devolução) fique registrado, sem apagar nada.

### Entra

1. **Leitura do código**: linha digitável (47) e código de barras (44) de boleto de **cobrança**; dígitos verificadores; fator de vencimento (RN-BD-01 a RN-BD-05).
2. **Consulta** à base centralizada por uma **porta** (`BaseBoletos`), com implementação **simulada** e registro imutável de cada consulta (RN-BD-06 a RN-BD-10, RN-BD-40).
3. **Valor a pagar**: integral, faixa (mínimo e máximo), parcial e "valor livre", sempre pelos parâmetros da base (RN-BD-11 a RN-BD-17).
4. **Pagamento** imediato e **agendado**, com saldo, limite `Pagamentos`, alçada, fila de Aprovações e confirmação (RN-BD-18, RN-BD-19, RN-BD-24 a RN-BD-27).
5. **Liquidação** com a instituição destinatária por uma porta (`LiquidanteBoleto`), com a regra do VR-Boleto (RN-BD-21) e a **devolução** (RN-BD-22, RN-BD-29).
6. **Comprovante** (RN-BD-28).
7. **DDA**: adesão e cancelamento por empresa, carga dos boletos, lista com situação derivada, consulta e pagamento de um ou vários (RN-BD-30 a RN-BD-38).
8. Concorrência, idempotência, erros, trilha, testes e migração do que o IB simulado faz hoje.

### Não entra (e onde fica)

| Assunto                                                                                      | Onde                                                                             |
| -------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| **Arrecadação**: convênios (consumo e tributos, 48 dígitos, começa com "8") e **DARF**       | SDD de arrecadação (Dúvida 10 do PO; D6-11). Até lá, continuam no simulado do IB |
| Débito automático do DDA (pagar sem ação do usuário)                                         | fora desta fase (RN-BD-34; D6-07)                                                |
| Pagamento em lote por planilha ou CNAB                                                       | SDD de lotes (usa a fila: tipo `Lote`)                                           |
| Boleto **emitido** pelo cliente (cobrança, instruções, troca de cedente, compensação)        | SDD de cobrança; `core-boletos.ts` e `/admin/boletos/{id}/compensar` não mudam   |
| Integração real com a Núclea (consulta, baixa operacional, DDA) e com a câmara de liquidação | SDD de integração (D6-01). Aqui só as **portas** e o simulador                   |
| Estorno de boleto pelo canal                                                                 | não existe (RN-BD-29); erro vira devolução pela retaguarda ou pela destinatária  |
| Limite noturno específico de boleto                                                          | não aplicar até confirmar a norma (RN-BD-23; D6-05)                              |
| Telas, código, migrações aplicadas, mudança em `packages/contratos`                          | fora deste cartão                                                                |

---

## 2. Atores e permissões

### 2.1 Atores

| Ator                      | O que faz aqui                                                                                                              | Origem                      |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------- | --------------------------- |
| **Operador** (vínculo)    | consulta, paga, agenda, cancela, vê o DDA, conforme a matriz (2.2) e dentro da alçada                                       | RN-29, RN-30, SDD-02        |
| **Master** (vínculo)      | tudo da conta; **adere e cancela o DDA** da empresa (D6-06); segue a alçada e não aprova o que iniciou                      | RN-20, RN-38, RN-BD-31      |
| **Sinergia** (retaguarda) | lê pagamentos e DDA com motivo; registra devolução vinda da destinatária; **não** paga, não aprova e não adere pelo cliente | Q14.6, SDD-00 2.3, RN-BD-29 |
| **Sistema**               | tarefa de agendados, expiração, liquidação, carga do DDA, conferência diária                                                | SDD-00 (ator `sistema`)     |
| **Base** e **liquidante** | sistemas externos, atrás das portas `BaseBoletos` e `LiquidanteBoleto` (5.1); simulados nesta fase                          | RN-BD-06, RN-BD-21          |

### 2.2 Operação × caixa da matriz

Siglas do SDD-02: `tr` = `transacional`. "Conf." = exige `confirmacao` (senha e token, SDD-01 R-29), seguindo a recomendação D4-12 do SDD-04 para toda saída de dinheiro (a matriz 5.2 diz "Token"). Toda rota leva a etiqueta de subárea (`Pagamentos` ou `DDA`, RN-42) em `rotasCoreV1`, para a Q14.13 dividir a linha depois sem migrar.

| Operação                                          | Rota do core (seção 4)                                                         | Exige                                         | Conf. | Subárea      | Origem                                     |
| ------------------------------------------------- | ------------------------------------------------------------------------------ | --------------------------------------------- | ----- | ------------ | ------------------------------------------ |
| Consultar um boleto (código ou item do DDA)       | `POST .../boletos/consultas`                                                   | `tr.incluir`                                  | —     | `Pagamentos` | matriz 3 ("Oculta: campo Linha digitável") |
| Pagar ou agendar um boleto                        | `POST .../pagamentos-boleto`                                                   | `tr.incluir`                                  | sim   | `Pagamentos` | matriz 5.2 (Pagar boleto: "Token")         |
| Pagar vários (DDA ou seleção)                     | `POST .../pagamentos-boleto/lote`                                              | `tr.incluir`                                  | sim   | `DDA`        | matriz 5.2 (DDA: "Pagar em lote")          |
| Painel, detalhe e comprovante de pagamentos       | `GET .../pagamentos-boleto`, `GET .../{id}`                                    | `tr.visualizar`                               | —     | `Pagamentos` | matriz 3 (Pagar: "Lista de pagamentos")    |
| Cancelar pagamento agendado                       | `POST .../pagamentos-boleto/{id}/cancelamento`                                 | `tr.incluir`                                  | não   | `Pagamentos` | RN-34, SDD-04 R4-35 e D4-12                |
| Ver o DDA (resumo, lista, filtros, baixar tabela) | `GET .../dda`                                                                  | `tr.visualizar`                               | —     | `DDA`        | matriz 5.2 e nota do DDA                   |
| Ver a situação da adesão ao DDA                   | `GET .../dda/adesao`                                                           | `tr.visualizar`                               | —     | `DDA`        | RN-BD-31                                   |
| Aderir ou cancelar a adesão ao DDA                | `POST .../dda/adesao`, `POST .../dda/adesao/cancelamento`                      | **Master** (D6-06)                            | sim   | `DDA`        | RN-BD-31, RN-BD-32                         |
| Aprovar ou reprovar pagamento na fila             | rotas de Aprovações do SDD-04                                                  | `tr.aprovar` por item (`podeAprovar()`)       | sim   | —            | RN-BD-27, SDD-04 R4-24                     |
| Ler pagamentos e DDA de um cliente                | `GET /admin/contas/{conta}/pagamentos-boleto`, `GET /admin/contas/{conta}/dda` | retaguarda, `X-Motivo`                        | —     | —            | Q14.6 d                                    |
| Registrar devolução da destinatária               | `POST /admin/pagamentos-boleto/{id}/devolucao`                                 | retaguarda, `X-Motivo`; papel: D-09 do SDD-00 | —     | —            | RN-BD-22, RN-BD-29                         |

Quem não tem `tr.visualizar` não vê o DDA, **mesmo que veja Cobrança** (nota do DDA na matriz 5.2). Regras de avaliação, ordem de respostas e registro de recusa: SDD-02 R-07 a R-10 e R-22.

---

## 3. Modelo de dados no Supabase/PostgreSQL

Valem P1 a P8 e P3a do SDD-00: esquema `core`, papel `core_app` sem `DELETE`, política `core_app_tudo` em toda tabela nova até o SDD-01 trocá-la, ids `text`, `timestamptz` em UTC, **dinheiro em `bigint` centavos**, **nada é apagado** (correção por novo registro). Onde uma tabela recebe `UPDATE`, é **só de colunas de estado** listadas em 3.9, sempre com uma linha de evento e uma de trilha na mesma transação.

```mermaid
erDiagram
  CONTA ||--o{ BOLETO_CONSULTA : "consultou"
  CONTA ||--o{ PAGAMENTO_BOLETO : "paga"
  PAGAMENTO_BOLETO }o--|| BOLETO_CONSULTA : "confirmada sobre"
  PAGAMENTO_BOLETO }o--o| BOLETO_CONSULTA : "executada sobre"
  PAGAMENTO_BOLETO ||--o{ PAGAMENTO_BOLETO_EVENTO : "historia"
  PAGAMENTO_BOLETO }o--o| OPERACAO : "efetivado por"
  PAGAMENTO_BOLETO }o--o| APROVACAO : "fila (SDD-04)"
  PAGAMENTO_BOLETO }o--o| DDA_BOLETO : "veio do DDA"
  EMPRESA ||--o{ DDA_ADESAO : "adesoes"
  EMPRESA ||--o{ DDA_BOLETO : "boletos"
  DDA_BOLETO ||--o{ DDA_BOLETO_EVENTO : "historia"
  DDA_CARGA ||--o{ DDA_BOLETO_EVENTO : "trouxe"
```

### 3.1 `core.boleto_consulta` (só inclusão)

Uma linha por resposta da base, **inclusive** as negativas (não encontrado, baixado). É a prova do que a base disse (RN-BD-39). A falha técnica da base (RN-BD-40) **não** cria linha: vai só ao log técnico.

| Coluna                    | Tipo          | Regra                                                                                                                               |
| ------------------------- | ------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `id`                      | `text`        | PK; `randomUUID()`                                                                                                                  |
| `parceiro_id`             | `text`        | `NOT NULL` (P5)                                                                                                                     |
| `conta_id`                | `text`        | `NOT NULL`; FK composta (`conta_id`, `parceiro_id`) → `conta(id, parceiro_id)`                                                      |
| `ator_tipo`, `ator_id`    | `text`        | `NOT NULL`; `vinculo` (consulta do cliente) ou `sistema` (reconsulta na execução)                                                   |
| `finalidade`              | `text`        | `NOT NULL`, `CHECK (finalidade IN ('cliente','execucao'))`                                                                          |
| `entrada`                 | `text`        | `NOT NULL`, `CHECK (entrada IN ('linha','barras','dda'))`                                                                           |
| `codigo_barras`           | `text`        | `NOT NULL`; 44 dígitos (a linha digitável é convertida, R6-03)                                                                      |
| `dda_boleto_id`           | `text`        | nulo; FK → `dda_boleto(id)` quando `entrada = 'dda'`                                                                                |
| `data_referencia`         | `date`        | `NOT NULL`; dia para o qual a base calculou o valor (hoje ou a data do agendamento, R6-11)                                          |
| `resultado`               | `text`        | `NOT NULL`, `CHECK (resultado IN ('ok','nao_encontrado','baixado','recusado'))`                                                     |
| `id_base`                 | `text`        | nulo; identificador do boleto **na base** (o "número de identificação" da Núclea; formato: verificar F2). Nulo em `nao_encontrado`  |
| `beneficiario_nome`       | `text`        | nulo (preenchido em `ok` e `baixado`)                                                                                               |
| `beneficiario_documento`  | `text`        | nulo; só dígitos (11 ou 14). Dado de terceiro (8.2)                                                                                 |
| `pagador_nome`            | `text`        | nulo; pagador **do boleto** (RN-BD-09)                                                                                              |
| `pagador_documento`       | `text`        | nulo; só dígitos. Dado de terceiro (8.2)                                                                                            |
| `destinataria_codigo`     | `text`        | nulo; 3 dígitos; banco do beneficiário (vai para a liquidação, R6-31)                                                               |
| `vencimento`              | `date`        | nulo; **o da base**, não o do fator (RN-BD-04)                                                                                      |
| `data_limite_pagamento`   | `date`        | nulo; último dia pagável                                                                                                            |
| `valor_original_centavos` | `bigint`      | nulo; `CHECK (>= 0)` (0 = "valor livre", RN-BD-05)                                                                                  |
| `juros_centavos`          | `bigint`      | nulo; `CHECK (>= 0)`                                                                                                                |
| `multa_centavos`          | `bigint`      | nulo; `CHECK (>= 0)`                                                                                                                |
| `desconto_centavos`       | `bigint`      | nulo; `CHECK (>= 0)`; desconto e abatimento juntos (RN-BD-12)                                                                       |
| `valor_cobrado_centavos`  | `bigint`      | nulo; `CHECK (>= 0)`; o valor da base para `data_referencia` (RN-BD-11). Zero = a base recusa (RN-BD-17)                            |
| `valor_minimo_centavos`   | `bigint`      | nulo; faixa aceita (RN-BD-11, RN-BD-15)                                                                                             |
| `valor_maximo_centavos`   | `bigint`      | nulo                                                                                                                                |
| `aceita_parcial`          | `boolean`     | nulo; `true` só com autorização expressa da base (RN-BD-15)                                                                         |
| `parciais_restantes`      | `smallint`    | nulo; quantas parciais a base ainda aceita                                                                                          |
| `situacao_base`           | `text`        | nulo; `CHECK (situacao_base IN ('aberto','baixado','liquidado'))`                                                                   |
| `mensagem_base`           | `text`        | nulo; até 140; mensagem da base em `recusado` (RN-BD-17), sem dado pessoal                                                          |
| `resposta_base`           | `jsonb`       | `NOT NULL`; a resposta normalizada da porta (só os campos acima e os códigos da base), **nunca** cabeçalhos ou credenciais          |
| `consultada_em`           | `timestamptz` | `NOT NULL DEFAULT now()`                                                                                                            |
| `valida_ate`              | `timestamptz` | `NOT NULL`; `consultada_em + pagamentos.boleto.validadeConsultaMin` (3.8; D6-03), e nunca depois do fim do dia de `data_referencia` |
| `requisicao_id`           | `text`        | `NOT NULL`                                                                                                                          |

`CHECK`s de integridade (P1, D-03 do SDD-00): `(resultado = 'nao_encontrado') = (id_base IS NULL)`; `valor_minimo_centavos IS NULL OR valor_maximo_centavos IS NULL OR valor_minimo_centavos <= valor_maximo_centavos`.

Índices: (`conta_id`, `consultada_em` desc); (`parceiro_id`, `id_base`).

### 3.2 `core.pagamento_boleto`

Uma linha por **intenção** aceita pelo core (o "Confirmar"). Pedido recusado na entrada (`400`, `403`, `409`, `422`) **não** cria linha: fica só na idempotência e na trilha (`operacao.recusar`, SDD-00 9.2), como no SDD-04 3.1.

| Coluna                    | Tipo          | Regra                                                                                                                                                                |
| ------------------------- | ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`                      | `text`        | PK; `randomUUID()`                                                                                                                                                   |
| `parceiro_id`             | `text`        | `NOT NULL`                                                                                                                                                           |
| `conta_id`                | `text`        | `NOT NULL`; FK composta → `conta(id, parceiro_id)`; conta que paga                                                                                                   |
| `origem`                  | `text`        | `NOT NULL`, `CHECK (origem IN ('codigo','dda'))`                                                                                                                     |
| `dda_boleto_id`           | `text`        | nulo; FK → `dda_boleto(id)`; `(origem = 'dda') = (dda_boleto_id IS NOT NULL)`                                                                                        |
| `consulta_id`             | `text`        | `NOT NULL`; FK → `boleto_consulta(id)`; a consulta que o usuário **confirmou** (resultado `ok`)                                                                      |
| `consulta_execucao_id`    | `text`        | nulo; FK → `boleto_consulta(id)`; a **reconsulta** usada no débito (R6-12). Preenchida uma vez                                                                       |
| `id_base`                 | `text`        | `NOT NULL`; copiado da consulta, para a unicidade de R6-21                                                                                                           |
| `codigo_barras`           | `text`        | `NOT NULL`; 44 dígitos                                                                                                                                               |
| `beneficiario_nome`       | `text`        | `NOT NULL`; copiado da consulta, para a fila e o painel sem junção                                                                                                   |
| `valor_centavos`          | `bigint`      | `NOT NULL`, `CHECK (valor_centavos > 0)`; o valor que o usuário **confirmou**                                                                                        |
| `parcial`                 | `boolean`     | `NOT NULL`; `true` quando `valor_centavos` < valor cobrado da consulta (RN-BD-15)                                                                                    |
| `beneficiario_pessoa`     | `text`        | `NOT NULL`, `CHECK (beneficiario_pessoa IN ('pf','pj'))`; derivado do documento do beneficiário; escolhe o limite (R6-24)                                            |
| `data_pagamento`          | `date`        | `NOT NULL`; dia escolhido: hoje (imediato) ou futuro (agendado), no fuso do parceiro                                                                                 |
| `agendado`                | `boolean`     | `NOT NULL`                                                                                                                                                           |
| `situacao`                | `text`        | `NOT NULL`, `CHECK (situacao IN ('aguardando_aprovacao','agendado','efetivado','liquidado','devolvido','cancelado','reprovado','expirado','falhou'))` (máquina em 5) |
| `situacao_em`             | `timestamptz` | `NOT NULL DEFAULT now()`                                                                                                                                             |
| `motivo_situacao`         | `text`        | nulo; código de erro em `falhou` (`valor_alterado`, `boleto_ja_pago`, `saldo_insuficiente`...), motivo em `reprovado` e `devolvido`                                  |
| `operacao_id`             | `text`        | nulo; FK → `operacao(id)`; a operação `pagamento_boleto`                                                                                                             |
| `valor_pago_centavos`     | `bigint`      | nulo; o débito efetivo (igual a `valor_centavos`, R6-13); preenchido com `operacao_id`                                                                               |
| `autenticacao`            | `text`        | nulo; código de autenticação do comprovante (R6-34); preenchido com `operacao_id`                                                                                    |
| `data_contabil_pagamento` | `date`        | nulo; data de pagamento **para liquidação** (R6-30: depois do corte ou em dia não útil, o próximo dia útil)                                                          |
| `forma_liquidacao`        | `text`        | nulo; `CHECK (forma_liquidacao IN ('str','compensacao'))` (R6-31)                                                                                                    |
| `recebido_em`             | `timestamptz` | nulo; instante do débito (o "recebimento" da recebedora, RN-BD-21)                                                                                                   |
| `liquidado_em`            | `timestamptz` | nulo; instante em que o liquidante confirmou                                                                                                                         |
| `protocolo_liquidacao`    | `text`        | nulo; protocolo do liquidante                                                                                                                                        |
| `devolucao_operacao_id`   | `text`        | nulo; FK → `operacao(id)`; a operação `boleto_devolucao`                                                                                                             |
| `aprovacao_id`            | `text`        | nulo; FK → `aprovacao(id)` (SDD-04 3.9)                                                                                                                              |
| `iniciado_por`            | `text`        | `NOT NULL`; `vinculo:<id>`                                                                                                                                           |
| `canal_origem`            | `text`        | nulo; `web` ou `app`                                                                                                                                                 |
| `subarea`                 | `text`        | `NOT NULL`; `Pagamentos` ou `DDA` (RN-42)                                                                                                                            |
| `criado_em`               | `timestamptz` | `NOT NULL DEFAULT now()`                                                                                                                                             |
| `versao`                  | `integer`     | `NOT NULL DEFAULT 0`; sobe a cada mudança de situação                                                                                                                |

Índices:

- (`conta_id`, `criado_em` desc) para o painel.
- **Único parcial** (`conta_id`, `id_base`) `WHERE situacao IN ('aguardando_aprovacao','agendado')`: a rede de segurança de "um pagamento em curso por boleto por conta" (RN-BD-26, R6-21).
- (`parceiro_id`, `situacao`, `data_pagamento`) parcial `WHERE situacao = 'agendado'` para a tarefa de agendados.
- (`parceiro_id`, `situacao`, `recebido_em`) parcial `WHERE situacao = 'efetivado'` para a liquidação pendente.
- (`aprovacao_id`) e (`operacao_id`) únicos parciais onde não nulos.

`CHECK`s de integridade: `(situacao IN ('efetivado','liquidado','devolvido')) = (operacao_id IS NOT NULL)`; `(operacao_id IS NULL) = (valor_pago_centavos IS NULL)`; `(situacao = 'devolvido') = (devolucao_operacao_id IS NOT NULL)`; `(situacao = 'liquidado') <= (liquidado_em IS NOT NULL)`.

### 3.3 `core.pagamento_boleto_evento` (só inclusão)

Igual ao `transferencia_evento` do SDD-04 3.2: (`pagamento_id`, `versao`) PK; `parceiro_id`, `situacao`, `motivo`, `ator_tipo`, `ator_id`, `tentativa` (nas execuções de agendado), `consulta_id` (a reconsulta daquela tentativa, nulo nas outras), `em`.

### 3.4 `core.dda_adesao` (só inclusão)

Uma linha por **ato** (aderir ou cancelar). A situação vigente é a da linha mais recente da empresa.

| Coluna           | Tipo          | Regra                                                                                                                                |
| ---------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `id`             | `text`        | PK; **derivado da chave de idempotência** (`uuid v5` de `parceiro:escopo:chave`), para a porta receber o mesmo id na repetição (6.2) |
| `parceiro_id`    | `text`        | `NOT NULL`                                                                                                                           |
| `empresa_id`     | `text`        | `NOT NULL`; FK → `empresa` (SDD-01). A adesão é do **CPF/CNPJ titular**, não da conta (RN-BD-31)                                     |
| `documento`      | `text`        | `NOT NULL`; CNPJ ou CPF da empresa, só dígitos                                                                                       |
| `ato`            | `text`        | `NOT NULL`, `CHECK (ato IN ('aderir','cancelar'))`                                                                                   |
| `resultado`      | `text`        | `NOT NULL`, `CHECK (resultado IN ('ativa','cancelada','recusada'))`; o que a base respondeu                                          |
| `termo_versao`   | `text`        | nulo; obrigatório em `aderir` (versão do termo aceito; texto do termo: D6-08)                                                        |
| `protocolo_base` | `text`        | nulo; protocolo da base                                                                                                              |
| `vinculo_id`     | `text`        | `NOT NULL`; quem aderiu ou cancelou (RN-BD-31: data, hora, quem e versão do termo)                                                   |
| `canal`          | `text`        | nulo                                                                                                                                 |
| `em`             | `timestamptz` | `NOT NULL DEFAULT now()`                                                                                                             |

Índice: (`parceiro_id`, `empresa_id`, `em` desc).

### 3.5 `core.dda_carga` (só inclusão)

| Coluna        | Tipo          | Regra                                                                                                                   |
| ------------- | ------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `id`          | `text`        | PK                                                                                                                      |
| `parceiro_id` | `text`        | `NOT NULL`                                                                                                              |
| `origem`      | `text`        | `NOT NULL`, `CHECK (origem IN ('base','simulador'))`                                                                    |
| `recebida_em` | `timestamptz` | `NOT NULL DEFAULT now()`                                                                                                |
| `itens`       | `integer`     | `NOT NULL`; quantos boletos vieram                                                                                      |
| `novos`       | `integer`     | `NOT NULL`                                                                                                              |
| `alterados`   | `integer`     | `NOT NULL`                                                                                                              |
| `resumo`      | `text`        | `NOT NULL`; SHA-256 do JSON canônico da carga (ADR-002); `UQ (parceiro_id, resumo)`: a mesma carga não entra duas vezes |

### 3.6 `core.dda_boleto` e `core.dda_boleto_evento`

`core.dda_boleto`: um boleto registrado contra o documento da empresa, como a base mandou.

| Coluna                    | Tipo          | Regra                                                                   |
| ------------------------- | ------------- | ----------------------------------------------------------------------- |
| `id`                      | `text`        | PK (o `id` de `boletoDdaSchema`)                                        |
| `parceiro_id`             | `text`        | `NOT NULL`                                                              |
| `empresa_id`              | `text`        | `NOT NULL`                                                              |
| `id_base`                 | `text`        | `NOT NULL`; `UQ (parceiro_id, empresa_id, id_base)`                     |
| `codigo_barras`           | `text`        | `NOT NULL`; 44 dígitos                                                  |
| `beneficiario_nome`       | `text`        | `NOT NULL`                                                              |
| `beneficiario_documento`  | `text`        | `NOT NULL`; dado de terceiro (8.2)                                      |
| `vencimento`              | `date`        | `NOT NULL`                                                              |
| `data_limite_pagamento`   | `date`        | nulo                                                                    |
| `valor_original_centavos` | `bigint`      | `NOT NULL`, `CHECK (>= 0)`                                              |
| `situacao_base`           | `text`        | `NOT NULL`, `CHECK (situacao_base IN ('aberto','baixado','liquidado'))` |
| `primeira_carga_id`       | `text`        | `NOT NULL`; FK → `dda_carga(id)`                                        |
| `atualizado_em`           | `timestamptz` | `NOT NULL`                                                              |
| `versao`                  | `integer`     | `NOT NULL DEFAULT 1`                                                    |

`core.dda_boleto_evento` (só inclusão): (`dda_boleto_id`, `versao`) PK; `parceiro_id`, `carga_id` (FK), `campos` (`jsonb`: só os campos que mudaram, de → para), `em`. Toda mudança vinda da carga grava um evento; a linha de `dda_boleto` só muda as colunas de 3.9.

O boleto **não some** da tabela quando a adesão é cancelada: ele some **da lista** (R6-43). Os pagos continuam no histórico (RN-BD-32).

### 3.7 `simulador.boleto_registrado` (só em `CORE_AMBIENTE=demo`)

A base simulada guarda os boletos que "existem" na Núclea de mentira, num **esquema separado** (`simulador`), que não existe fora de demo e que o código do core **não lê**: só a implementação simulada das portas lê. Colunas: `id_base` (PK), `codigo_barras` (UQ), beneficiário (nome, documento, banco), pagador (nome, documento), `vencimento`, `data_limite_pagamento`, `valor_original_centavos`, regra de encargos (`multa_bp`, `juros_mes_bp`, em pontos-base, e `desconto` com data limite), `aceita_parcial`, `minimo_centavos`, `maximo_centavos`, `parciais_max`, `situacao` (`aberto`, `baixado`, `liquidado`), `pago_centavos`. O simulador **é o único lugar** onde multa, juros e desconto são calculados (com a R-03 do SDD-00), aplicando a RN-BD-20 (vencido em dia não útil sem encargo até o dia útil seguinte). A semente recria os exemplos de hoje (`exemplosDe` e a lista do DDA simulado), com as mesmas empresas inventadas.

### 3.8 Configuração do parceiro (campos novos; SDD-00 seção 8)

| Campo                                   | Tipo e padrão                                                     | Uso                                                   |
| --------------------------------------- | ----------------------------------------------------------------- | ----------------------------------------------------- |
| `pagamentos.boleto.validadeConsultaMin` | inteiro, padrão `15` (D6-03)                                      | validade da consulta (R6-10)                          |
| `pagamentos.boleto.corte`               | `'hh:mm'`, padrão `'20:00'` (D6-02)                               | corte do dia (R6-30)                                  |
| `pagamentos.boleto.agendamentoMaxDias`  | inteiro, padrão `365` (D6-03; igual ao SDD-04 D4-09)              | janela máxima de agendamento (R6-15)                  |
| `pagamentos.boleto.tentativasAgendado`  | lista de horas, padrão `['06:00','12:00','16:00']` (SDD-04 D4-08) | tarefa de agendados (R6-17)                           |
| `pagamentos.boleto.valorMinimoCentavos` | inteiro, padrão `1` (RN-BD-17; D6-04)                             | piso próprio do banco                                 |
| `pagamentos.boleto.timeoutBaseMs`       | inteiro, padrão `5000`                                            | tempo máximo de espera da porta `BaseBoletos` (R6-08) |
| `dda.termoVersaoVigente`                | texto, padrão `'demo-1'` (D6-08)                                  | versão do termo exigida na adesão (R6-40)             |
| `dda.cargas`                            | lista de horas, padrão `['07:00','12:00','18:00']` (D6-09)        | ondas da carga (R6-44)                                |

`produtos` (SDD-00 8) ganha `pagamentos` e `dda`: produto desligado responde `403 produto_indisponivel` (SDD-00 R-19). O VR-Boleto (R$ 250.000,00) **não** é configuração do parceiro: é norma (RN-BD-21, firme); fica numa constante `VR_BOLETO_CENTAVOS = 25_000_000` com a fonte no comentário.

### 3.9 Contas internas, tipos de operação e privilégios

- Contas internas novas por parceiro: `interna:{parceiro}:boleto_saida` (trânsito do pagamento até o liquidante confirmar) e `interna:{parceiro}:liquidacao` (o que já foi entregue ao liquidante; contrapartida da devolução de pagamento liquidado).
- `operacao.tipo` ganha `pagamento_boleto`, `liquidacao_boleto` e `boleto_devolucao`; `operacao.modulo` = `pagamentos`.
- Lançamentos: `canal` `Boleto` (já em `canalLancamentoSchema`); `tipo` `Pagamento de boleto` (origem código) ou `Pagamento de boleto DDA` (origem DDA), como o simulado de hoje; `Devolução de boleto` na devolução; `contraparte` = nome do beneficiário; `descricao` = os 5 últimos dígitos da linha digitável e o vencimento (sem documento).

| Tabela                                                                                       | `SELECT` | `INSERT` | `UPDATE`                                                                                                                                                                                                                                                                               | `DELETE` |
| -------------------------------------------------------------------------------------------- | -------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| `boleto_consulta`, `pagamento_boleto_evento`, `dda_adesao`, `dda_carga`, `dda_boleto_evento` | sim      | sim      | **não**                                                                                                                                                                                                                                                                                | **não**  |
| `pagamento_boleto`                                                                           | sim      | sim      | só `situacao`, `situacao_em`, `motivo_situacao`, `consulta_execucao_id`, `operacao_id`, `valor_pago_centavos`, `autenticacao`, `data_contabil_pagamento`, `forma_liquidacao`, `recebido_em`, `liquidado_em`, `protocolo_liquidacao`, `devolucao_operacao_id`, `aprovacao_id`, `versao` | **não**  |
| `dda_boleto`                                                                                 | sim      | sim      | só `situacao_base`, `data_limite_pagamento`, `valor_original_centavos`, `vencimento`, `atualizado_em`, `versao`                                                                                                                                                                        | **não**  |
| `simulador.*`                                                                                | não      | não      | não (só o papel `simulador_app`, que existe só em demo)                                                                                                                                                                                                                                | não      |

Migração: `apps/core/migracoes/00NN_boleto_dda.sql`, com o próximo número livre na ordem de aplicação (depois da do SDD-04, `0005`, e da do SDD-05, se vier antes). O esquema `simulador` fica num arquivo à parte, `apps/core/migracoes/demo/0001_simulador_boletos.sql`, aplicado **só** com `CORE_AMBIENTE=demo`. Cada tabela nova recebe `core_app_tudo` (P3a).

---

## 4. API do core

Valem as convenções do SDD-00 (4.1), do SDD-01 e do SDD-04 (4): prefixo `/core/v1`, `Authorization` de serviço, `X-Parceiro`, `X-Canal`, `X-Sessao` nas rotas do BFF dos clientes, `X-Motivo` na retaguarda, `Idempotency-Key` em **toda escrita** (inclusive a consulta, que grava), corpo até 16 KB (o lote de 100 cabe: cada item tem 2 ids e um número), erro em `erroCoreSchema`, toda rota em `rotasCoreV1` com `exige` e `subarea`, e no OpenAPI gerado. Toda rota com `{conta}` segue a ordem do SDD-02 R-10 e a checagem de conta do SDD-03.

### 4.1 Schemas que já existem e são usados

| Schema (arquivo)                                                                                                              | Uso aqui                                                                                                                     |
| ----------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `identificadorSchema`, `textoSchema`, `contaSchema`, `dataLancamentoSchema`, `paginaSchema` (`comum.ts`)                      | ids, textos, paginação                                                                                                       |
| `consultarCodigoSchema`, `documentoPagamentoSchema`, `confirmarPagamentoSchema`, `resultadoPagamentoSchema` (`pagamentos.ts`) | contrato do **BFF** com o front (em reais); o BFF converte (SDD-00 R-04) e chama as rotas novas; mudanças compatíveis em 4.4 |
| `boletoDdaSchema`, `situacaoBoletoDdaSchema`, `pagarDdaSchema` (`dda.ts`)                                                     | contrato do BFF para o DDA; o limite de 100 itens vem daqui (RN-BD-35)                                                       |
| `canalLancamentoSchema` (`lancamentos.ts`)                                                                                    | `Boleto`                                                                                                                     |
| `tipoPendenciaSchema` (`aprovacoes.ts`)                                                                                       | tipo `Boleto` na fila                                                                                                        |
| `documentoPagadorValido`, `diaUtil` (`regrasBoleto.ts`)                                                                       | validação de CPF/CNPJ; `diaUtil` **não** basta (não olha feriado): o core usa `core.feriado` (SDD-04 3.11)                   |
| `centavosSchema`, `chaveIdempotenciaSchema`, `erroCoreSchema`, `operacaoCoreSchema` (SDD-00, proposta)                        | dinheiro, chave, erro, operação                                                                                              |
| `aprovacaoCoreSchema`, `decidirAprovacoesCoreSchema`, `resultadoDecisaoCoreSchema` (SDD-04, proposta)                         | a fila; `alvo` ganha a variante `pagamento_boleto` (4.4)                                                                     |

### 4.2 Rotas para o BFF dos clientes (`CORE_TOKEN_BFF`, `X-Sessao`)

Prefixo omitido: todas começam por `/core/v1/contas/{conta}`.

| Método e rota                                           | Pedido                                                        | Resposta 2xx                                                                        | Erros (seção 7)                                                                                                                                                                                                                                                                                                     |
| ------------------------------------------------------- | ------------------------------------------------------------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /boletos/consultas`                               | proposta `consultarBoletoCoreSchema`                          | `201` proposta `consultaBoletoCoreSchema`                                           | 400, 401, 403, 404 `boleto_nao_encontrado`, `dda_boleto_inexistente`, 409 `boleto_ja_pago`, 422 `codigo_invalido`, `tipo_nao_suportado`, `recusado_pela_base`, 503 `base_indisponivel`                                                                                                                              |
| `POST /pagamentos-boleto`                               | proposta `novoPagamentoBoletoCoreSchema`                      | `201` proposta `resultadoPagamentoBoletoCoreSchema`                                 | 400, 401, 403, 404 `consulta_inexistente`, 409 `chave_em_uso`, `consulta_expirada`, `valor_alterado`, `boleto_ja_pago`, `pagamento_em_curso`, 422 `valor_fora_da_faixa`, `parcial_nao_permitido`, `data_invalida`, `saldo_insuficiente`, `valor_acima_do_limite`, `conta_indisponivel`, `confirmacao_invalida`, 503 |
| `POST /pagamentos-boleto/lote`                          | proposta `pagarLoteBoletoCoreSchema` (1 a 100 itens)          | `200` proposta `resultadoLoteBoletoCoreSchema`                                      | 400, 401, 403, 422 `confirmacao_invalida`; os erros **de cada item** vão dentro da resposta (R6-27)                                                                                                                                                                                                                 |
| `GET /pagamentos-boleto?situacao&de&ate&pagina&tamanho` | proposta `filtrosPagamentosBoletoCoreSchema`                  | `200` `paginaSchema(pagamentoBoletoResumoCoreSchema)`                               | 400, 401, 403                                                                                                                                                                                                                                                                                                       |
| `GET /pagamentos-boleto/{id}`                           | caminho                                                       | `200` proposta `pagamentoBoletoCoreSchema` (eventos e, se efetivado, o comprovante) | 401, 403, 404 `pagamento_inexistente`                                                                                                                                                                                                                                                                               |
| `POST /pagamentos-boleto/{id}/cancelamento`             | `{}`                                                          | `200` `pagamentoBoletoCoreSchema`                                                   | 401, 403, 404, 409 `nao_cancelavel`                                                                                                                                                                                                                                                                                 |
| `GET /dda?situacao&de&ate&pagina&tamanho`               | proposta `filtrosDdaCoreSchema`                               | `200` proposta `paginaDdaCoreSchema` (com o resumo por situação)                    | 400, 401, 403, 409 `dda_nao_aderido`                                                                                                                                                                                                                                                                                |
| `GET /dda/adesao`                                       | —                                                             | `200` proposta `adesaoDdaCoreSchema`                                                | 401, 403                                                                                                                                                                                                                                                                                                            |
| `POST /dda/adesao`                                      | proposta `aderirDdaCoreSchema` (`termoVersao`, `confirmacao`) | `201` `adesaoDdaCoreSchema`                                                         | 400, 401, 403, 409 `dda_ja_aderido`, 422 `termo_desatualizado`, `confirmacao_invalida`, `adesao_recusada`, 503 `base_indisponivel`                                                                                                                                                                                  |
| `POST /dda/adesao/cancelamento`                         | `{ confirmacao }`                                             | `200` `adesaoDdaCoreSchema`                                                         | 400, 401, 403, 409 `dda_nao_aderido`, 422 `confirmacao_invalida`, 503                                                                                                                                                                                                                                               |

A aprovação, a reprovação e o cancelamento de pendência usam as rotas de Aprovações do SDD-04 (4.2); o pagamento aparece na fila com `alvo.tipo = 'pagamento_boleto'`.

### 4.3 Rotas para o BFF da retaguarda (`CORE_TOKEN_RETAGUARDA`, `X-Ator: operador:<id>`, `X-Motivo`)

| Método e rota                                                               | Pedido                                                       | Resposta 2xx                                     | Erros                                                       |
| --------------------------------------------------------------------------- | ------------------------------------------------------------ | ------------------------------------------------ | ----------------------------------------------------------- |
| `GET /core/v1/admin/contas/{conta}/pagamentos-boleto`, `.../{id}`           | as mesmas consultas de 4.2                                   | as mesmas respostas, com iniciador e votantes    | 400 `motivo_obrigatorio`, 401, 404                          |
| `GET /core/v1/admin/contas/{conta}/dda`, `.../dda/adesao` (com o histórico) | idem                                                         | idem                                             | 400 `motivo_obrigatorio`, 401, 404                          |
| `POST /core/v1/admin/pagamentos-boleto/{id}/devolucao`                      | proposta `devolucaoBoletoCoreSchema` (`motivo`, `protocolo`) | `200` `pagamentoBoletoCoreSchema`                | 400, 401, 404, 409 `nao_devolvivel`, 503                    |
| `POST /core/v1/admin/simulador/boletos`                                     | proposta `boletoSimuladoSchema`                              | `201` `{ idBase, linhaDigitavel, codigoBarras }` | 401, 404 fora de `demo` (SDD-00 R-23)                       |
| `POST /core/v1/admin/simulador/boletos/{idBase}/baixa`                      | `{ situacao: 'baixado' \| 'liquidado' }`                     | `200`                                            | 401, 404 fora de `demo`                                     |
| `POST /core/v1/admin/simulador/dda/carga`                                   | `{ parceiro? }`                                              | `200` `{ carga, novos, alterados }`              | 401, 404 fora de `demo`                                     |
| `POST /core/v1/admin/simulador/base/indisponivel`                           | `{ ligado: boolean }`                                        | `200`                                            | 401, 404 fora de `demo` (para testar RN-BD-40 no navegador) |

`POST /admin/agendados/executar` (SDD-04 4.3, só demo) passa a executar também os pagamentos agendados (mesma tarefa, executor novo).

### 4.4 Propostas de contrato (não editar o pacote neste cartão)

Arquivos novos propostos: `packages/contratos/src/codigoBoleto.ts` (leitura do código, função pura) e `packages/contratos/src/core-pagamentos-boleto.ts` (schemas do core). Formato aproximado, para o cartão do arquiteto (etapa B0, 10.3). `centavosSchema`, `centavosPositivosSchema`, `chaveIdempotenciaSchema`, `codigoErroCoreSchema` vêm de `core-fundacao.ts` (SDD-00 4.3).

```ts
// codigoBoleto.ts — função pura, usada pelo IB (validação na tela), pelo BFF e pelo core.
// Substitui lerCodigo/somenteDigitos de apps/ib/.../codigoPagamento.ts na parte de boleto.
export type CodigoBoletoLido =
  | {
      tipo: 'cobranca'
      entrada: 'linha' | 'barras'
      codigoBarras: string // 44
      linhaDigitavel: string // 47
      bancoEmissor: string // 3
      valorCentavos: number // 0 = valor livre (RN-BD-05)
      vencimentoPeloFator: string | null // aaaa-mm-dd, informativo (RN-BD-04)
    }
  | { tipo: 'arrecadacao' } // começa com 8: fora deste SDD (D6-11)
export function lerCodigoBoleto(
  texto: string,
  hoje: string,
): { ok: true; lido: CodigoBoletoLido } | { ok: false; motivo: 'tamanho' | 'dv' | 'fator' }
export function fatorParaData(fator: number, hoje: string): string | null // R6-04
```

```ts
// core-pagamentos-boleto.ts
export const codigoBoletoEntradaSchema = z
  .string()
  .trim()
  .max(80)
  .transform((t) => t.replace(/[\s.\-]/g, '')) // RN-BD-02: ignora espaço, ponto e traço
  .pipe(z.string().regex(/^\d{44}$|^\d{47}$|^\d{48}$/))

export const consultarBoletoCoreSchema = z.strictObject({
  origem: z.discriminatedUnion('tipo', [
    z.strictObject({ tipo: z.literal('codigo'), codigo: codigoBoletoEntradaSchema }),
    z.strictObject({ tipo: z.literal('dda'), ddaBoleto: identificadorSchema }),
  ]),
  dataPagamento: z.iso.date().optional(), // padrão: hoje; futura para agendar (R6-11)
})

const pessoaDocumentoSchema = z.object({
  nome: textoSchema,
  documentoMascarado: textoSchema, // R6-35
})

export const consultaBoletoCoreSchema = z.object({
  id: identificadorSchema, // vai no pagamento
  validaAte: z.iso.datetime({ offset: true }),
  linhaDigitavel: z.string().regex(/^\d{47}$/),
  codigoBarras: z.string().regex(/^\d{44}$/),
  beneficiario: pessoaDocumentoSchema,
  pagador: pessoaDocumentoSchema, // o do boleto (RN-BD-09)
  vencimento: z.iso.date(),
  dataLimitePagamento: z.iso.date().nullable(),
  dataReferencia: z.iso.date(),
  valorOriginalCentavos: centavosSchema.nonnegative(),
  jurosCentavos: centavosSchema.nonnegative(),
  multaCentavos: centavosSchema.nonnegative(),
  descontoCentavos: centavosSchema.nonnegative(),
  valorCobradoCentavos: centavosSchema.nonnegative(),
  faixa: z
    .object({ minimoCentavos: centavosPositivosSchema, maximoCentavos: centavosPositivosSchema })
    .nullable(), // null = só o valor cobrado
  aceitaParcial: z.boolean(),
  vencido: z.boolean(),
  agendavelAte: z.iso.date().nullable(), // R6-15: último dia útil permitido; null = não agendável
})

export const novoPagamentoBoletoCoreSchema = z.strictObject({
  consulta: identificadorSchema,
  valorCentavos: centavosPositivosSchema, // o que o usuário viu e confirmou
  dataPagamento: z.iso.date(), // hoje = imediato; futura = agendado
  confirmacao: identificadorSchema, // SDD-01 R-29
})

export const resultadoPagamentoBoletoCoreSchema = z.discriminatedUnion('resultado', [
  z.object({ resultado: z.literal('efetivado'), pagamento: pagamentoBoletoCoreSchema }),
  z.object({ resultado: z.literal('agendado'), pagamento: pagamentoBoletoCoreSchema }),
  z.object({
    resultado: z.literal('aprovacao'),
    pagamento: pagamentoBoletoCoreSchema,
    aprovacao: identificadorSchema,
  }),
])

export const situacaoPagamentoBoletoSchema = z.enum([
  'aguardando_aprovacao',
  'agendado',
  'efetivado',
  'liquidado',
  'devolvido',
  'cancelado',
  'reprovado',
  'expirado',
  'falhou',
])

export const comprovanteBoletoCoreSchema = z.object({
  // RN-BD-28
  autenticacao: textoSchema,
  beneficiario: pessoaDocumentoSchema,
  pagadorBoleto: pessoaDocumentoSchema,
  pagoPor: z.object({ titular: textoSchema, agencia: textoSchema, numero: textoSchema }),
  valorOriginalCentavos: centavosSchema.nonnegative(),
  jurosCentavos: centavosSchema.nonnegative(),
  multaCentavos: centavosSchema.nonnegative(),
  descontoCentavos: centavosSchema.nonnegative(),
  valorPagoCentavos: centavosPositivosSchema,
  vencimento: z.iso.date(),
  pagoEm: z.iso.datetime({ offset: true }),
  dataPagamento: z.iso.date(), // data para liquidação (R6-30)
  linhaDigitavel: z.string().regex(/^\d{47}$/),
  operacao: identificadorSchema,
})

export const pagamentoBoletoCoreSchema = z.object({
  id: identificadorSchema,
  origem: z.enum(['codigo', 'dda']),
  ddaBoleto: identificadorSchema.nullable(),
  beneficiario: textoSchema,
  valorCentavos: centavosPositivosSchema,
  parcial: z.boolean(),
  dataPagamento: z.iso.date(),
  agendado: z.boolean(),
  situacao: situacaoPagamentoBoletoSchema,
  motivo: z.string().nullable(),
  aprovacao: identificadorSchema.nullable(),
  criadoEm: z.iso.datetime({ offset: true }),
  eventos: z
    .array(
      z.object({
        situacao: situacaoPagamentoBoletoSchema,
        em: z.iso.datetime({ offset: true }),
        motivo: z.string().nullable(),
      }),
    )
    .optional(),
  comprovante: comprovanteBoletoCoreSchema.nullable(),
})
export const pagamentoBoletoResumoCoreSchema = pagamentoBoletoCoreSchema.omit({
  eventos: true,
  comprovante: true,
})

export const pagarLoteBoletoCoreSchema = z.strictObject({
  itens: z
    .array(
      z.strictObject({ consulta: identificadorSchema, valorCentavos: centavosPositivosSchema }),
    )
    .min(1)
    .max(100), // RN-BD-35, igual a pagarDdaSchema
  confirmacao: identificadorSchema,
})
export const resultadoLoteBoletoCoreSchema = z.object({
  itens: z.array(
    z.discriminatedUnion('ok', [
      z.object({
        ok: z.literal(true),
        consulta: identificadorSchema,
        resultado: resultadoPagamentoBoletoCoreSchema,
      }),
      z.object({
        ok: z.literal(false),
        consulta: identificadorSchema,
        erro: codigoErroCoreSchema,
        mensagem: z.string(),
        novaConsulta: consultaBoletoCoreSchema.optional(), // em valor_alterado
      }),
    ]),
  ),
})

// DDA
export const situacaoBoletoDdaCoreSchema = z.enum([
  'a-vencer',
  'vence-hoje',
  'vencido',
  'pago',
  'em-aprovacao',
  'agendado',
  'pago-parcial',
]) // as cinco de situacaoBoletoDdaSchema + duas novas (4.4, tabela abaixo)
export const boletoDdaCoreSchema = z.object({
  id: identificadorSchema,
  beneficiario: textoSchema,
  beneficiarioDocumentoMascarado: textoSchema,
  vencimento: z.iso.date(),
  valorOriginalCentavos: centavosSchema.nonnegative(),
  situacao: situacaoBoletoDdaCoreSchema,
  pagamento: identificadorSchema.nullable(), // o último pagamento ligado
  lancamento: identificadorSchema.nullable(), // = lancamentoId de hoje
})
export const filtrosDdaCoreSchema = filtrosPaginaSchema.extend({
  situacao: z.array(situacaoBoletoDdaCoreSchema).optional(),
  de: z.iso.date().optional(),
  ate: z.iso.date().optional(),
})
export const paginaDdaCoreSchema = paginaSchema(boletoDdaCoreSchema).extend({
  resumo: z.partialRecord(
    situacaoBoletoDdaCoreSchema,
    z.object({ quantidade: z.int().nonnegative(), valorCentavos: centavosSchema.nonnegative() }),
  ),
  ultimaCarga: z.iso.datetime({ offset: true }).nullable(),
})
export const adesaoDdaCoreSchema = z.object({
  situacao: z.enum(['nao_aderido', 'ativa', 'cancelada']),
  desde: z.iso.datetime({ offset: true }).nullable(),
  aderidoPor: textoSchema.nullable(), // nome
  termoVersao: z.string().nullable(),
  termoVigente: z.string(),
})
export const aderirDdaCoreSchema = z.strictObject({
  termoVersao: z.string().min(1).max(40),
  confirmacao: identificadorSchema,
})

// Retaguarda e simulador
export const devolucaoBoletoCoreSchema = z.strictObject({
  motivo: textoSchema,
  protocolo: identificadorSchema,
})
export const boletoSimuladoSchema = z.strictObject({/* campos de 3.7, em centavos */})
```

Mudanças propostas em schemas que **já existem**, sem quebrar:

| Schema                                        | Mudança                                                                                                                                                                           | Quebra?                                                                   |
| --------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `documentoPagamentoSchema` (`pagamentos.ts`)  | campos opcionais `consulta`, `validaAte`, `desconto`, `valorMinimo`, `valorMaximo`, `aceitaParcial`, `pagador` (nome e documento mascarado), `dataLimite`, `agendavelAte`         | não (opcionais)                                                           |
| `confirmarPagamentoSchema`                    | campos opcionais `consulta`, `valor` (reais; parcial ou valor livre) e `confirmacao`; viram obrigatórios no BFF quando `origem.tipo = 'codigo'` e o documento é boleto (etapa B5) | não agora                                                                 |
| `resultadoPagamentoSchema`                    | é `resultadoTransferenciaSchema`: recebe a variante `agendada` proposta no SDD-04 4.4                                                                                             | ampliação (já prevista no SDD-04)                                         |
| `situacaoBoletoDdaSchema` (`dda.ts`)          | ganha `agendado` e `pago-parcial`                                                                                                                                                 | ampliação do enum: quem faz `switch` exaustivo no IB trata os dois (10.4) |
| `boletoDdaSchema`                             | campos opcionais `pagamentoId` e `beneficiarioDocumento` (mascarado)                                                                                                              | não                                                                       |
| `pagarDdaSchema`                              | campo opcional `itens: [{ id, consulta, valor }]`, que substitui `ids` quando vier (D6-10)                                                                                        | não                                                                       |
| `DdaServico`                                  | métodos novos `consultar(ids)`, `adesao()`, `aderir()`, `cancelarAdesao()`                                                                                                        | não (métodos novos)                                                       |
| `aprovacaoCoreSchema.alvo` (SDD-04, proposta) | variante `{ tipo: 'pagamento_boleto', pagamento: pagamentoBoletoResumoCoreSchema }`                                                                                               | ampliação prevista no SDD-04                                              |
| `operacaoCoreSchema.tipo` (SDD-00)            | ganha `pagamento_boleto`, `boleto_devolucao`                                                                                                                                      | ampliação                                                                 |
| `configuracaoParceiroSchema` (SDD-00)         | campos de 3.8, com padrão; `produtos` ganha `pagamentos` e `dda`                                                                                                                  | não                                                                       |
| `rotasCoreV1`                                 | uma entrada por rota de 4.2 e 4.3, com `exige` e `subarea` (2.2)                                                                                                                  | não                                                                       |
| `codigoErroCoreSchema` (SDD-00)               | os códigos novos da seção 7                                                                                                                                                       | ampliação                                                                 |

### 4.5 O que o BFF expõe ao front

| Rota do BFF (contrato de hoje)                      | Chama no core                                                                   | Observação                                                                                                                                                                                                                                                                                                                          |
| --------------------------------------------------- | ------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/contas/{conta}/pagamentos/codigo?codigo=` | `POST .../boletos/consultas` (só boleto de cobrança)                            | centavos → reais; `multa`, `juros`, `total` = da base; `vencido` e `diasAtraso` derivados de `vencimento` e `dataReferencia`. Código de arrecadação (começa com 8): o BFF **não** chama o core e responde como hoje, pelo simulado (D6-11). A chave de idempotência é gerada pelo BFF por chamada (é um `GET` no contrato do front) |
| `POST /api/contas/{conta}/pagamentos`               | `POST .../pagamentos-boleto`                                                    | reais → centavos; `id` do pedido vira `Idempotency-Key`; sem `consulta` no pedido (IB antigo), o BFF consulta antes e usa o `total` como valor (compatibilidade, até B5); `efetivado` → `registrada`, `agendado` → `agendada`, `aprovacao` → `aprovacao`                                                                            |
| `GET /api/contas/{conta}/cobranca/dda`              | `GET .../dda` (todas as páginas, até 500 itens)                                 | `boletoDdaCoreSchema` → `boletoDdaSchema` (reais); `agendado` e `pago-parcial` viram `a-vencer`/`vencido` até o IB tratar o enum novo (B5)                                                                                                                                                                                          |
| `POST /api/contas/{conta}/cobranca/dda/pagamentos`  | `POST .../boletos/consultas` por item, depois `POST .../pagamentos-boleto/lote` | com `ids` só (IB antigo), o BFF consulta cada item e paga pelo valor cobrado (compatibilidade, D6-10); com `itens`, usa a consulta e o valor que o usuário viu. Devolve a lista de hoje (`BoletoDda[]`) e os recusados num cabeçalho de aviso, como o SDD-04 10.4                                                                   |

---

## 5. Regras e invariantes

Numeração própria (R6-xx). Cada regra cita a RN-BD do PO de onde vem.

**Máquina de estados do pagamento**

```mermaid
stateDiagram-v2
  [*] --> efetivado: hoje, dentro da alçada e do limite
  [*] --> agendado: data futura, dentro da alçada e do limite
  [*] --> aguardando_aprovacao: acima da alçada ou do limite (R6-23)
  aguardando_aprovacao --> efetivado: última aprovação, data ≤ hoje
  aguardando_aprovacao --> agendado: última aprovação, data > hoje
  aguardando_aprovacao --> reprovado
  aguardando_aprovacao --> cancelado: quem iniciou ou Master
  aguardando_aprovacao --> expirado: fim do dia da data de pagamento
  agendado --> efetivado: tarefa de agendados
  agendado --> falhou: reconsulta ou regra falhou (R6-17)
  agendado --> cancelado
  efetivado --> liquidado: liquidante confirmou
  efetivado --> devolvido: destinatária devolveu
  liquidado --> devolvido: destinatária devolveu
```

`liquidado`, `devolvido`, `cancelado`, `reprovado`, `expirado` e `falhou` são **finais** para o cliente (`liquidado` ainda pode ir a `devolvido`).

**Código e consulta**

- **R6-01.** A entrada aceita linha digitável ou código de barras, digitados ou colados; espaço, ponto e traço são ignorados (RN-BD-01, RN-BD-02). Tamanho: 47 (linha de cobrança) ou 44 (barras). 48, ou 44 começando com `8`: `422 tipo_nao_suportado` ("Para contas de consumo e tributos, use Pagar contas e tributos."). Outro tamanho: `422 codigo_invalido`.
- **R6-02.** Antes de qualquer chamada à base, o core confere os dígitos verificadores: módulo 10 em cada um dos três primeiros campos da linha e módulo 11 no DV geral do código de barras (RN-BD-03). Falhou: `422 codigo_invalido`, mensagem "Código inválido. Confira os números e tente de novo.", e **a base não é chamada**. Os pesos e exceções do módulo 11 (resto 0, 1 ou 10 vira 1) vêm do leiaute Febraban: **verificar F3** e cobrir com os casos de teste do manual quando ele for lido.
- **R6-03.** A linha digitável é convertida para os 44 dígitos do código de barras (`codigo_barras`), que é a **única** forma guardada e enviada à base. As duas entradas levam ao mesmo boleto (RN-BD-01).
- **R6-04.** O fator de vencimento é só **informativo** (para a tela antes da consulta e para o log). Conversão: data-base 07/10/1997; o fator reiniciou em 1000 em 22/02/2025, então um fator `f` tem candidatas a cada 9.000 dias; vale a candidata **mais próxima de hoje** (RN-BD-04). Fator `0000`: sem vencimento no código. O vencimento que vale é **sempre o da base**. Regra de janela: **verificar** no comunicado Febraban (D6-12).
- **R6-05.** Toda consulta de boleto de cobrança chama a base (porta `BaseBoletos.consultar`, 5.1), sempre com `codigo_barras` e `data_referencia`. Não existe pagamento sem consulta `ok` (RN-BD-06). O resultado é gravado em `boleto_consulta` (3.1), inclusive o negativo.
- **R6-06.** Base responde "não encontrado": `404 boleto_nao_encontrado`, "Não encontramos este boleto. Confira o código ou fale com quem o emitiu." (RN-BD-07).
- **R6-07.** Base responde baixado ou liquidado: `409 boleto_ja_pago`, "Este boleto já foi pago ou cancelado." (RN-BD-10). O core **também** recusa quando há, no mesmo parceiro, um pagamento `efetivado` **integral** do mesmo `id_base` ainda não `liquidado` (a base pode não ter recebido a baixa). Parcial aceito pela base não bloqueia a próxima parcial (RN-BD-15).
- **R6-08.** Base fora do ar, sem resposta em `timeoutBaseMs` ou com erro técnico: `503 base_indisponivel`, "Não foi possível consultar o boleto agora. Tente de novo em instantes.", com `Retry-After: 5`. **Nada é debitado e nada é gravado** além do log técnico. Não existe pagamento "às cegas" (RN-BD-40).
- **R6-09.** Base recusa por regra dela (ex.: valor zero depois do desconto, RN-BD-17): `422 recusado_pela_base`, com a mensagem da base (até 140 caracteres, sem dado pessoal; se vier vazia, "Este boleto não pode ser pago. Fale com quem o emitiu.").
- **R6-10.** A consulta tem **validade** (`valida_ate`, 3.1) e serve **só** à conta e ao vínculo que a fizeram. Pagamento com consulta vencida: `409 consulta_expirada` ("A consulta venceu. Consulte o boleto de novo."). Consulta de outra conta ou de outro vínculo: `404 consulta_inexistente` (não revela). Consulta com resultado diferente de `ok`: `404 consulta_inexistente`.
- **R6-11.** Para **agendar**, o cliente consulta com `dataPagamento` futura: a base calcula o valor **para aquela data** (desconto ainda válido ou não, RN-BD-12). Essa possibilidade da base é **verificar F2**; enquanto não confirmada, o simulador a oferece e a porta real que não souber responde o valor de hoje com `dataReferencia = hoje` (a tela avisa que o valor pode mudar no dia).

**Valor**

- **R6-12.** O core **não calcula** juros, multa nem desconto (RN-BD-11, RN-BD-13): usa `valor_cobrado_centavos` e os componentes da consulta. O cálculo só existe no simulador (3.7).
- **R6-13.** Valor aceito no pedido (`valorCentavos`):
  - sem faixa e sem parcial: tem de ser **igual** a `valor_cobrado_centavos`;
  - com faixa (`minimo`/`maximo`): `minimo ≤ valor ≤ maximo` (limites **inclusos**); fora: `422 valor_fora_da_faixa`, "O valor deve estar entre R$ <mínimo> e R$ <máximo>." (RN-BD-11), com `detalhes` `minimoCentavos` e `maximoCentavos`;
  - **valor livre** (`valor_original = 0`, RN-BD-05): o cliente informa, dentro da faixa da base; sem faixa: `422 recusado_pela_base`;
  - **parcial** (`valor < valor_cobrado`): só com `aceita_parcial = true` e `parciais_restantes > 0` (RN-BD-15); senão `422 parcial_nao_permitido`, "Este boleto só pode ser pago pelo valor total.";
  - e sempre `valor ≥ pagamentos.boleto.valorMinimoCentavos` (RN-BD-17; padrão 1 centavo).
    O débito é exatamente `valorCentavos` (`valor_pago_centavos = valor_centavos`): o core nunca debita valor que o usuário não confirmou.
- **R6-14.** **Reconsulta no débito** (RN-BD-08): todo débito (imediato, aprovação final, agendado) é precedido de uma nova consulta (`finalidade = 'execucao'`, `data_referencia = hoje`), **fora** da transação (6.1). O débito só segue se: resultado `ok`; o mesmo `id_base`; e o valor confirmado continua aceito pela R6-13 com os números novos (no caso integral, `valor_cobrado` novo **igual** ao confirmado). Senão:
  - imediato: `409 valor_alterado` ("O valor do boleto mudou. Confira o novo valor."), com a nova consulta em `detalhes` para a tela mostrar e o usuário confirmar de novo com **chave nova**; ou `409 boleto_ja_pago`, `404 boleto_nao_encontrado`, `503 base_indisponivel`, conforme a base;
  - aprovação final: o voto é desfeito e o item volta em `recusadas` com o mesmo código (SDD-04 R4-30); o item continua pendente até expirar ou ser cancelado (D6-13);
  - agendado: ver R6-17.
    Se a reconsulta for feita dentro da validade da consulta do usuário e der o mesmo valor, o pagamento segue normalmente; a consulta do usuário **não** dispensa a reconsulta.

**Horário e data**

- **R6-15.** Data do pagamento (`dataPagamento`, fuso do parceiro): igual a hoje = **imediato**, a qualquer hora e dia, inclusive fim de semana e feriado (RN-BD-18). Maior que hoje = **agendado**, e só se: for **dia útil** (`core.feriado`, SDD-04 3.11); `≤ vencimento` e `≤ data_limite_pagamento` (o menor dos dois; RN-BD-24); `≤ hoje + agendamentoMaxDias`; e o boleto não estiver vencido hoje. Senão `422 data_invalida`, com `detalhes[0].problema` = `nao_util`, `apos_vencimento`, `alem_do_maximo` ou `vencido` (a tela oferece pagar hoje). Data no passado: `400 entrada_invalida`.
- **R6-16.** O agendamento **não reserva** saldo nem limite (igual ao SDD-04 R4-34 e D4-13) e aparece como futuro no extrato e no Multicontas pelo mesmo caminho das transferências agendadas (o BFF junta `GET .../pagamentos-boleto?situacao=agendado`).
- **R6-17.** **Tarefa de agendados** (a do SDD-04 R4-37, com executor novo): nas horas de `tentativasAgendado`, para cada `agendado` com `data_pagamento ≤ hoje`, reconsulta a base e roda o caminho do imediato com ator `sistema`, **sem** conferir alçada de novo. Resultado:
  - base fora do ar ou saldo insuficiente numa tentativa que **não** é a última do dia: evento com `tentativa` e motivo, continua `agendado` (como SDD-04 R4-38);
  - valor mudou, boleto pago/baixado ou não encontrado: `falhou` **na hora**, sem esperar a última tentativa (RN-BD-24: "não paga e avisa"), com `motivo_situacao` = o código;
  - última tentativa do dia com falha: `falhou`. Não há tentativa em outro dia.
    O aviso ao cliente é a situação `falhou` no painel e no DDA; notificação ativa é do SDD de notificações.
- **R6-18.** A execução de um agendado usa a chave interna `agendado-boleto:{id}:{data}:{tentativa}` (SDD-04 R4-39).

**Débito, alçada e fila**

- **R6-19.** Todo pagamento exige `tr.incluir`, sessão válida, a conta do vínculo e uma `confirmacao` válida e não usada da sessão (2.2; SDD-01 R-29). Ela é consumida na mesma transação do pedido aceito e **não** é consumida quando o pedido falha por regra (SDD-04 R4-11).
- **R6-20.** A conta tem de aceitar débito (SDD-03: `ativa`); senão `422 conta_indisponivel`. Débito só até o **disponível** (saldo − bloqueado), conferido com a conta travada; senão `422 saldo_insuficiente`, "Saldo insuficiente para este pagamento." (RN-BD-25). Nada é debitado e o boleto não muda de situação.
- **R6-21.** Um boleto (`id_base`) tem no máximo **um pagamento em curso** (`aguardando_aprovacao` ou `agendado`) por conta (RN-BD-26). Outro pedido para o mesmo boleto na mesma conta: `409 pagamento_em_curso`, "Este boleto já tem um pagamento em andamento nesta conta.". Conferido com a conta travada; o índice único parcial (3.2) é a rede.
- **R6-22.** `valorCentavos` acima de `limites.valorMaximoOperacaoCentavos` do parceiro: `422 valor_acima_do_limite` (SDD-00 R-20), antes de alçada e limite.
- **R6-23.** **Alçada e limite decidem a fila** (matriz 5.2, Pagar boleto e DDA: "Acima da alçada **ou do limite** vai para Aprovações"; resolve a D4-03 do SDD-04 para boleto): o pagamento vai para Aprovações se `precisaAprovacao(fotografia, valor)` (SDD-04 6.3, R4-20) **ou** se `conferirLimite(tipo 'Pagamentos', ...)` falhar (por operação ou do período, R6-24). Dentro dos dois, segue sozinho (efetiva ou agenda). O que vai para a fila passa antes por **todas** as outras regras de entrada (R6-10, R6-13, R6-15, R6-19, R6-21, R6-22); saldo **não** é conferido na entrada da fila (SDD-04 R4-21).
- **R6-24.** **Limite `Pagamentos`** (SDD-04 R4-52, aplicado aqui): tipo `Pagamentos`, pessoa = a do **beneficiário** (11 dígitos = `pf`, 14 = `pj`), período e janela do momento (R4-40), `cadastrado = true` (boleto não tem favorecido; o sublimite de não cadastrados não se aplica; D6-14). Todo pagamento efetivado chama `consumirLimite` na mesma transação; a devolução grava consumo **negativo** (R4-44).
- **R6-25.** Na **aprovação final** (SDD-04 R4-30), o executor `pagamento_boleto`: reconsulta (R6-14), confere conta, saldo e `pagamento_em_curso`, e **não** confere o limite do período de novo: a aprovação é o que autoriza passar do limite (R6-23; D6-15). O consumo é gravado mesmo assim (o uso pode passar de 100%). Data ≤ hoje: efetiva; data futura: `agendado`. Na tarefa de agendados de um pagamento que passou pela fila, idem: o limite não é reconferido.
- **R6-26.** Expiração do item da fila (SDD-04 R4-31, R4-32): **fim do dia `data_pagamento`** (no fuso do parceiro), tanto para imediato quanto para agendado: um boleto não é pago numa data que o cliente não escolheu. O alvo vai a `expirado`.
- **R6-27.** **Lote** (`/pagamentos-boleto/lote`, RN-BD-35): cada item é decidido **sozinho**, na ordem enviada, cada um na sua transação, com **todas** as regras de um pagamento único (inclusive alçada e limite **por item**, e o saldo depois dos itens anteriores). Um item recusado não impede os outros. A confirmação é **uma** para o lote e é consumida se ao menos um item foi aceito. O lote é só imediato (o contrato do DDA não tem data); para agendar, paga-se um a um.
- **R6-28.** Cancelar: `agendado` por qualquer vínculo com `tr.incluir` (SDD-04 R4-35); `aguardando_aprovacao` por quem iniciou ou Master (R4-32a), que cancela o item da fila junto. Outra situação: `409 nao_cancelavel`. Corrida com a tarefa: resolve a trava (6.1).
- **R6-29.** Pagamento efetivado **não** se cancela nem se estorna pelo canal (RN-BD-29). A retaguarda não usa o estorno genérico do SDD-00 em `pagamento_boleto` (`422 estorno_invalido`): o caminho é a devolução (R6-33).

**Liquidação e devolução**

- **R6-30.** **Data de pagamento para liquidação** (`data_contabil_pagamento`): se o débito foi em dia útil e **antes** de `pagamentos.boleto.corte`, é o próprio dia; senão, o **próximo dia útil** (RN-BD-19). O comprovante mostra o instante do débito e essa data. O horário de corte é configuração **[aberto]** (D6-02).
- **R6-31.** **Forma de liquidação** (RN-BD-21, firme): `valor_pago_centavos ≥ VR_BOLETO_CENTAVOS` (R$ 250.000,00, **inclusive**) → `str`; abaixo → `compensacao` (a norma deixa a escolha à recebedora; v1 usa compensação). O core grava `recebido_em` (instante do débito) e o banco do parceiro como recebedora, para provar o prazo.
- **R6-32.** **Envio ao liquidante** por fila de saída, **depois** do `COMMIT` (nunca dentro da transação, como o SDD-04 5.1): a tarefa de liquidação pega os `efetivado` sem `protocolo_liquidacao` e chama `LiquidanteBoleto.liquidar`. Confirmado: `liquidado`, `liquidado_em`, `protocolo_liquidacao`, e a conta interna `boleto_saida` sai da operação de liquidação (6.1, I6-02). Em `str`, se `liquidado_em − recebido_em` passar de **60 minutos**, o core grava trilha `pagamento_boleto.prazo_str_excedido` e log `erro` (RN-BD-21: o prazo só pode ser excedido para apurar indício de irregularidade, o que é decisão humana). Também é na liquidação que a porta informa a baixa à base (`BaseBoletos.informarPagamento`, detalhe: verificar F2).
- **R6-33.** **Devolução** (RN-BD-22, RN-BD-29): evento da destinatária pela porta (ou a rota da retaguarda, com motivo e protocolo). Só em `efetivado` ou `liquidado`, uma vez (`409 nao_devolvivel`). Grava a operação `boleto_devolucao`: crédito na conta do cliente e débito em `boleto_saida` (se o pagamento ainda está `efetivado`) ou em `interna:{p}:liquidacao` (se já está `liquidado`: o dinheiro volta pelo liquidante); mais o consumo de limite negativo (R6-24) e a situação `devolvido`. Prazos de devolução (12h pelo STR; dia útil seguinte por automação) são do liquidante; o core só registra.

**Comprovante**

- **R6-34.** O comprovante (RN-BD-28) é montado da **reconsulta de execução** (`consulta_execucao_id`), da operação e do pagamento: beneficiário e documento mascarado, pagador **do boleto** e quem pagou (titular da conta; RN-BD-09), valor original, juros, multa, desconto, valor pago, vencimento, instante do pagamento, data de pagamento (R6-30), autenticação e linha digitável. Autenticação: 20 caracteres hexadecimais maiúsculos dos primeiros bytes de SHA-256(`operacao.id` + `codigo_barras` + `valor_pago` + `recebido_em`), em grupos de 4; é **gerada uma vez** e guardada (não recalculada).
- **R6-35.** Documento de terceiro (beneficiário, pagador do boleto) aparece **mascarado** em consulta, comprovante e DDA: CNPJ com os 2 primeiros e os 2 últimos dígitos, CPF como `***.456.789-**` (as mesmas máscaras do SDD-04 R4-06 e do SDD-03 C-24).

**DDA**

- **R6-40.** **Adesão** (RN-BD-31): por empresa (o documento titular), feita por um **Master** da empresa (D6-06), com confirmação e com `termoVersao` igual a `dda.termoVersaoVigente` (senão `422 termo_desatualizado`, para a tela recarregar o termo). O core chama `BaseBoletos.aderirDda` **antes** de gravar (6.2 explica a ordem) e grava `dda_adesao` com o resultado: `ativa` ou `recusada` (`422 adesao_recusada` com a mensagem da base). Empresa já ativa: `409 dda_ja_aderido`.
- **R6-41.** **Uma instituição por documento** (RN-BD-31): é regra da base, não do core. Aderir aqui pode desativar a adesão em outro banco; a tela avisa (texto do termo). O core não tenta saber de outros bancos.
- **R6-42.** **Cancelamento** (RN-BD-32): a qualquer momento, por um Master, com confirmação. Chama `BaseBoletos.cancelarDda` e grava `ato = 'cancelar'`. Os pagamentos já feitos ficam no histórico (painel de pagamentos) e os boletos do DDA **somem da lista** (R6-43); nada é apagado.
- **R6-43.** **Lista** (`GET .../dda`): só com adesão `ativa` (senão `409 dda_nao_aderido`, para a tela oferecer a adesão); só boletos da **empresa titular da conta** pedida, no parceiro do pedido (RN-BD-37, R-11 do SDD-00); só os que a base tem como `aberto`, **mais** os que esta empresa pagou por este parceiro (mostrados como `pago`). Boleto `baixado` pela base sem pagamento nosso **sai da lista** (D6-16). Ordem: vencimento crescente, depois beneficiário.
- **R6-44.** **Carga** (RN-BD-33): nas horas de `dda.cargas`, a tarefa pede à base os boletos de cada empresa aderida (`BaseBoletos.cargaDda(documento, desde)`), grava `dda_carga`, insere os novos em `dda_boleto` e atualiza os que mudaram (com evento). Uma carga com o mesmo `resumo` é ignorada. Frequência real das ondas da Núclea: **verificar F2** (D6-09).
- **R6-45.** **Situação no DDA** (RN-BD-33), derivada na leitura, nesta ordem:
  1. existe pagamento `efetivado`, `liquidado` (integral) ligado ao boleto, ou `situacao_base = 'liquidado'` → `pago` (com o `lancamento` quando é nosso);
  2. existe pagamento parcial efetivado e a base ainda tem o boleto `aberto` → `pago-parcial`;
  3. existe pagamento `aguardando_aprovacao` → `em-aprovacao`;
  4. existe pagamento `agendado` → `agendado`;
  5. senão, pela data de hoje no fuso do parceiro: `vencimento < hoje` → `vencido`; `= hoje` → `vence-hoje`; `> hoje` → `a-vencer`. Boleto que venceu em dia não útil continua `vencido` na lista; o valor sem encargo até o dia útil seguinte (RN-BD-20) é da base, na consulta.
     "Ligado ao boleto" = `pagamento_boleto.dda_boleto_id` **ou** o mesmo `id_base` (o cliente pode ter pago pelo código um boleto que também está no DDA).
- **R6-46.** **Pagar do DDA** (RN-BD-34 a RN-BD-36): sempre por ação do usuário, pelo mesmo caminho de 4.2 (consulta com `origem.tipo = 'dda'`, depois pagamento único ou lote). O DDA só muda a forma de **chegar** ao boleto; todas as regras R6-05 a R6-34 valem. Boleto de outra empresa ou de outro parceiro: `404 dda_boleto_inexistente`.

**Retaguarda e Sinergia**

- **R6-47.** A Sinergia lê pagamentos, consultas e DDA de um cliente só com `X-Motivo` (trilha `acesso_dado_cliente`); não paga, não aprova, não adere e não cancela pelo cliente (SDD-00 2.3). Registra devolução com motivo e protocolo (R6-33).

**Invariantes (conferidas pela tarefa diária do SDD-00 9.3, item 4)**

- **I6-01.** Todo pagamento em `efetivado`, `liquidado` ou `devolvido` tem exatamente uma operação `pagamento_boleto` com −`valor_pago_centavos` na conta do cliente e +`valor_pago_centavos` em `boleto_saida`, somando 0.
- **I6-02.** Saldo de `interna:{p}:boleto_saida` = soma dos pagamentos em `efetivado` (ainda não liquidados nem devolvidos). A operação de liquidação (tipo `liquidacao_boleto`, só contas internas: débito em `boleto_saida`, crédito em `interna:{p}:liquidacao`) tira cada pagamento liquidado do trânsito; `interna:{p}:liquidacao` é conciliada com o liquidante no SDD de integração (D6-01). `operacao.tipo` ganha também `liquidacao_boleto` (3.9).
- **I6-03.** Para todo (`conta_id`, `id_base`), no máximo um pagamento em `aguardando_aprovacao` ou `agendado`.
- **I6-04.** Todo pagamento `efetivado` tem `consulta_execucao_id` com resultado `ok`, `id_base` igual ao do pagamento e `consultada_em` no máximo `validadeConsultaMin` antes de `recebido_em`.
- **I6-05.** Todo `str` liquidado em até 60 min do `recebido_em`, ou com trilha `pagamento_boleto.prazo_str_excedido`.
- **I6-06.** `limite_consumo` do tipo `Pagamentos` bate com os pagamentos efetivados menos os devolvidos, por janela (como SDD-04 I4-03).

### 5.1 Portas externas

```ts
interface BaseBoletos {
  consultar(p: {
    codigoBarras: string
    dataReferencia: string
    parceiro: string
  }): Promise<
    | { resultado: 'ok' | 'baixado'; boleto: BoletoDaBase }
    | { resultado: 'nao_encontrado' }
    | { resultado: 'recusado'; mensagem: string }
  > // lança ErroBaseIndisponivel em falha técnica ou timeout (R6-08)
  informarPagamento(p: {
    idBase: string
    valorCentavos: number
    pagamentoId: string
    recebidoEm: string
  }): Promise<{ protocolo: string }>
  aderirDda(p: {
    id: string
    documento: string
    termoVersao: string
  }): Promise<{ resultado: 'ativa' | 'recusada'; protocolo?: string; mensagem?: string }>
  cancelarDda(p: { id: string; documento: string }): Promise<{ protocolo: string }>
  cargaDda(p: { documento: string; desde: string | null }): Promise<BoletoDaBase[]>
}

interface LiquidanteBoleto {
  liquidar(p: {
    pagamentoId: string
    valorCentavos: number
    forma: 'str' | 'compensacao'
    destinataria: string
    recebidoEm: string
  }): Promise<{ protocolo: string; liquidadoEm: string }>
}
// Evento que chega do liquidante: devolucaoBoleto(pagamentoId, motivo, protocolo) → R6-33
```

- **Simulado** (dev, demo, testes): `BaseBoletosSimulada` lê e grava `simulador.boleto_registrado` (3.7); `LiquidanteBoletoSimulado` liquida na hora (com `forma` gravada). A chave `simulador/base/indisponivel` faz toda chamada lançar `ErroBaseIndisponivel`.
- **Em arquivo** (repositório de dev do SDD-00): o simulador guarda seus boletos no mesmo `core.json`, numa chave `simulador`, separada.
- Toda chamada à porta é **idempotente pelo id** que o core manda (pagamento, adesão), para a repetição depois de uma queda não duplicar nada fora.
- A integração real (credenciamento, leiaute, certificados) é do SDD de integração (D6-01).

---

## 6. Concorrência e idempotência

### 6.1 Travas e a chamada externa

Ordem global (SDD-04 6.1): parceiro → empresa → **contas** (em ordem crescente de `id`) → registro de domínio (`pagamento_boleto`, `aprovacao`) → vínculo. **A base nunca é chamada com trava aberta.**

| Operação                          | Roteiro                                                                                                                                                                                                                                                                                                                                                                                                  |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Consulta                          | sem trava: valida o código (R6-01 a R6-03), chama a base, grava `boleto_consulta` numa transação curta                                                                                                                                                                                                                                                                                                   |
| Pagamento imediato                | **fora** da transação: lê a consulta, confere R6-10 e R6-13, **reconsulta** a base (R6-14). **Dentro** (SDD-00 6.1): idempotência → trava conta do cliente e `boleto_saida` → confere R6-07 (pagamento local), R6-19 a R6-24 com os saldos travados → grava `pagamento_boleto`, operação, lançamentos, consumo de limite, evento, idempotência, trilha → `COMMIT`. Depois: acorda a tarefa de liquidação |
| Pagamento agendado ou para a fila | dentro: trava a conta (para R6-21) → grava `pagamento_boleto` (e `aprovacao`, SDD-04 R4-25). Sem reconsulta: a consulta do usuário, ainda válida, basta                                                                                                                                                                                                                                                  |
| Aprovação final                   | o executor ganha um passo **antes** da transação do voto: `preparar(alvoId)` faz a reconsulta (proposta de extensão do SDD-04 6.3, abaixo). Na transação do voto: contas → `aprovacao FOR UPDATE` → conta os votos → se for o último, `executar(tx, alvoId, preparo)`. Se o voto não for o último, a reconsulta preparada é descartada (fica gravada em `boleto_consulta`, sem efeito)                   |
| Tarefa de agendados               | lê os ids sem trava; para cada um: reconsulta (fora) → transação normal: contas → `pagamento_boleto FOR UPDATE` → confere `situacao = 'agendado'` → executa                                                                                                                                                                                                                                              |
| Cancelamento                      | conta → `pagamento_boleto FOR UPDATE` (e `aprovacao`)                                                                                                                                                                                                                                                                                                                                                    |
| Liquidação                        | lê os `efetivado` sem protocolo sem trava; chama o liquidante **fora**; grava o resultado numa transação: `boleto_saida` e `interna:{p}:liquidacao` → `pagamento_boleto FOR UPDATE` → confere `situacao = 'efetivado'`                                                                                                                                                                                   |
| Adesão e cancelamento DDA         | trava a **empresa** (SDD-01) → confere a situação vigente → solta; chama a base; abre nova transação, trava a empresa de novo, reconfere e grava. Se outra adesão entrou no meio, a segunda vê `ativa` e responde `409 dda_ja_aderido` (a porta é idempotente pelo id, então a chamada extra não duplica)                                                                                                |
| Carga do DDA                      | `pg_try_advisory_lock` da tarefa (SDD-04 6.1); por empresa, uma transação: `INSERT ... ON CONFLICT (parceiro_id, empresa_id, id_base) DO NOTHING` e `UPDATE ... WHERE versao = $v` com evento                                                                                                                                                                                                            |

**Extensão proposta à interface do SDD-04 6.3** (compatível; o executor de `transferencia` não usa):

```ts
registrarExecutor(alvoTipo, {
  preparar?(alvoId: string, instante: Date): Promise<unknown>, // fora da transação; pode chamar sistema externo
  executar(tx, alvoId, instante, preparo?: unknown): Promise<void>,
  aoEncerrar(tx, alvoId, situacao): Promise<void>,
})
```

Duas contas pagando o **mesmo** boleto ao mesmo tempo (contas diferentes, sem trava em comum): as duas passam pela reconsulta; a base é quem resolve (pagamento em duplicidade vira devolução pela destinatária, R6-33). Dentro da **mesma** conta, a trava e a R6-21 impedem.

### 6.2 Idempotência

Toda escrita usa `Idempotency-Key` (SDD-00 6.2). O resumo do pedido **não** inclui o id da `confirmacao` (SDD-04 6.2).

| Escopo                       | Chave                                                     | Observação                                                                                                                                                                                                          |
| ---------------------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `boletos.consultar`          | do BFF, uma por consulta                                  | repetir devolve a **mesma** consulta (não chama a base de novo); `503` não é guardado (SDD-00), então repetir depois de `503` chama de novo                                                                         |
| `pagamentos_boleto.criar`    | do front, uma por "Confirmar" (hoje o `id` do pedido)     | `409 valor_alterado` e os `422` são **guardados**: para tentar com o valor novo, chave nova (o front gera ao confirmar de novo)                                                                                     |
| `pagamentos_boleto.lote`     | do front, uma por clique                                  | guarda a resposta inteira. Cada item roda com a chave derivada `lote:{chave}:{consulta}` no escopo `pagamentos_boleto.criar`: se o processo cair no meio do lote, repetir o lote **reaproveita** os itens já feitos |
| `pagamentos_boleto.cancelar` | do front                                                  |                                                                                                                                                                                                                     |
| `dda.aderir`, `dda.cancelar` | do front                                                  | o id do ato é derivado da chave (3.4), então a base recebe o mesmo id na repetição                                                                                                                                  |
| `agendados.executar`         | interna `agendado-boleto:{id}:{data}:{tentativa}` (R6-18) | ator `sistema`                                                                                                                                                                                                      |
| `pagamentos_boleto.liquidar` | interna `liquidar:{id}`                                   |                                                                                                                                                                                                                     |
| `pagamentos_boleto.devolver` | protocolo da devolução (liquidante ou retaguarda)         | a mesma devolução não credita duas vezes                                                                                                                                                                            |
| `dda.carga`                  | interna: `resumo` da carga (3.5)                          |                                                                                                                                                                                                                     |

Em `503` (`base_indisponivel` ou `tente_novamente`), o BFF **não** repete sozinho; o front repete com a mesma chave (SDD-00 10.3).

---

## 7. Erros

Formato `erroCoreSchema` (SDD-00 7.1). Códigos novos ou com uso novo:

| HTTP | `erro`                                                                | Mensagem                                                                 | Quando                                                  | O BFF traduz para                    |
| ---- | --------------------------------------------------------------------- | ------------------------------------------------------------------------ | ------------------------------------------------------- | ------------------------------------ |
| 400  | `entrada_invalida`                                                    | Confira os dados enviados.                                               | schema; data no passado; lote com 0 ou 101 itens        | `400 validacao`                      |
| 403  | `sem_permissao`                                                       | Você não tem permissão para esta operação.                               | sem `tr.incluir`/`tr.visualizar`; adesão sem ser Master | `403 sem_permissao`                  |
| 403  | `produto_indisponivel`                                                | Este serviço não está disponível.                                        | `pagamentos` ou `dda` desligado (3.8)                   | `403 sem_permissao`                  |
| 404  | `boleto_nao_encontrado`                                               | Não encontramos este boleto. Confira o código ou fale com quem o emitiu. | R6-06                                                   | `404 nao-encontrado`, mesma mensagem |
| 404  | `consulta_inexistente`                                                | Consulte o boleto de novo.                                               | R6-10                                                   | `400 validacao`                      |
| 404  | `pagamento_inexistente`                                               | Pagamento não encontrado.                                                | id de outra conta ou parceiro                           | `404 nao-encontrado`                 |
| 404  | `dda_boleto_inexistente`                                              | Este boleto não está disponível no DDA.                                  | R6-46 (texto de hoje do simulado)                       | `404 nao-encontrado`, mesma mensagem |
| 409  | `boleto_ja_pago`                                                      | Este boleto já foi pago ou cancelado.                                    | R6-07                                                   | `409 validacao`, mesma mensagem      |
| 409  | `pagamento_em_curso`                                                  | Este boleto já tem um pagamento em andamento nesta conta.                | R6-21                                                   | `409 validacao`                      |
| 409  | `consulta_expirada`                                                   | A consulta venceu. Consulte o boleto de novo.                            | R6-10                                                   | `409 validacao`                      |
| 409  | `valor_alterado`                                                      | O valor do boleto mudou. Confira o novo valor.                           | R6-14 (`detalhes` traz a nova consulta)                 | `409 validacao` + documento novo     |
| 409  | `nao_cancelavel`                                                      | Este pagamento não pode mais ser cancelado.                              | R6-28                                                   | `409 validacao`                      |
| 409  | `nao_devolvivel`                                                      | Este pagamento não pode ser devolvido.                                   | R6-33                                                   | só retaguarda                        |
| 409  | `dda_ja_aderido`                                                      | O DDA já está ativo para esta empresa.                                   | R6-40                                                   | `409 validacao`                      |
| 409  | `dda_nao_aderido`                                                     | Ative o DDA para ver seus boletos.                                       | R6-42, R6-43                                            | `409 validacao`                      |
| 422  | `codigo_invalido`                                                     | Código inválido. Confira os números e tente de novo.                     | R6-01, R6-02                                            | `400 validacao`, mesma mensagem      |
| 422  | `tipo_nao_suportado`                                                  | Para contas de consumo e tributos, use Pagar contas e tributos.          | R6-01                                                   | `400 validacao`                      |
| 422  | `recusado_pela_base`                                                  | (a da base, R6-09)                                                       | R6-09, R6-13 (valor livre sem faixa)                    | `422 limite`, mesma mensagem         |
| 422  | `valor_fora_da_faixa`                                                 | O valor deve estar entre R$ <mínimo> e R$ <máximo>.                      | R6-13                                                   | `400 validacao`, mesma mensagem      |
| 422  | `parcial_nao_permitido`                                               | Este boleto só pode ser pago pelo valor total.                           | R6-13                                                   | `400 validacao`                      |
| 422  | `data_invalida`                                                       | Escolha um dia útil até o vencimento.                                    | R6-15                                                   | `400 validacao`                      |
| 422  | `saldo_insuficiente`                                                  | Saldo insuficiente para este pagamento.                                  | R6-20 (mensagem do PO nesta rota)                       | `422 limite`                         |
| 422  | `termo_desatualizado`                                                 | O termo do DDA mudou. Leia a versão nova para continuar.                 | R6-40                                                   | `400 validacao`                      |
| 422  | `adesao_recusada`                                                     | (a da base)                                                              | R6-40                                                   | `422 limite`                         |
| 422  | `estorno_invalido`                                                    | (SDD-00)                                                                 | R6-29                                                   | —                                    |
| 422  | `valor_acima_do_limite`, `conta_indisponivel`, `confirmacao_invalida` | (SDD-00, SDD-03, SDD-01)                                                 | R6-19, R6-20, R6-22                                     | como nos SDDs de origem              |
| 503  | `base_indisponivel`                                                   | Não foi possível consultar o boleto agora. Tente de novo em instantes.   | R6-08 (`Retry-After: 5`)                                | `503`, mesma mensagem                |

`boleto_inexistente` e `boleto_cancelado` do SDD-00 continuam **só** para o boleto de cobrança (`/admin/boletos`); não são reaproveitados aqui, para não misturar boleto emitido com boleto pago.

Ordem das checagens num pagamento (o mesmo pedido dá sempre o mesmo erro): `401` → `403` (permissão, produto) → `400` (schema, data no passado) → `404 consulta_inexistente` → `409 consulta_expirada` → `422 confirmacao_invalida` → `422 valor_acima_do_limite` → `422 valor_fora_da_faixa` / `parcial_nao_permitido` → `422 data_invalida` → reconsulta (só imediato): `503 base_indisponivel`, `404 boleto_nao_encontrado`, `409 boleto_ja_pago`, `409 valor_alterado` → com a conta travada: `409 boleto_ja_pago` (local, R6-07) → `409 pagamento_em_curso` → alçada e limite (fila ou segue) → `422 conta_indisponivel` → `422 saldo_insuficiente`.

---

## 8. Auditoria e log

### 8.1 Ações novas da trilha (`core.trilha`, SDD-00 9.2)

| `acao`                                | Alvo      | `antes` / `depois`                                                                                                                           |
| ------------------------------------- | --------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `pagamento_boleto.criar`              | pagamento | `depois`: origem, valor, parcial, data, situação inicial, `consulta_id`, `id_base`, beneficiário (nome e documento **mascarado**) (RN-BD-39) |
| `operacao.efetivar` (SDD-00)          | operação  | uma por débito; `ator` = quem disparou (vínculo, ou `sistema` no agendado); referência à `consulta_execucao_id`                              |
| `pagamento_boleto.situacao`           | pagamento | situação de → para, motivo (falhou, cancelado, expirado, reprovado, liquidado, devolvido)                                                    |
| `pagamento_boleto.agendado.tentativa` | pagamento | tentativa, motivo (só quando falha e continua agendado)                                                                                      |
| `pagamento_boleto.prazo_str_excedido` | pagamento | `recebido_em`, `liquidado_em`, minutos (R6-32)                                                                                               |
| `aprovacao.*` (SDD-04)                | aprovação | iguais ao SDD-04, com `tipo = 'Boleto'`                                                                                                      |
| `dda.aderir`, `dda.cancelar`          | empresa   | resultado, termo, protocolo (RN-BD-31: data, hora, quem e versão)                                                                            |
| `dda.acessar`                         | conta     | filtros, quantidade devolvida; **sem** beneficiários nem valores (RN-BD-38; D6-17)                                                           |
| `dda.carga`                           | parceiro  | carga, itens, novos, alterados (ator `sistema`)                                                                                              |
| `acesso_dado_cliente` (SDD-00)        | conta     | toda leitura da retaguarda (pagamentos, consultas, DDA), com motivo                                                                          |
| `seguranca.recusa` (SDD-00, SDD-02)   | vínculo   | `403` nas rotas daqui                                                                                                                        |

A consulta à base **não** vai para a trilha: a própria `boleto_consulta` é o registro imutável dela (quem, quando, o que a base devolveu). Todas as linhas levam `parceiro_id`, `conta_id`, `requisicao_id`, `canal` e `ip` quando vierem do BFF.

### 8.2 Dado sensível

- **Documentos de terceiros** (beneficiário, pagador do boleto): abertos só em `boleto_consulta` e `dda_boleto` (necessários para o comprovante e para a base); **mascarados** em toda resposta e na trilha (R6-35); **nunca** no log técnico.
- **Linha digitável e código de barras**: nunca no log técnico (identificam o boleto e, pela base, o pagador). No log vai só o banco emissor (3 primeiros dígitos).
- `resposta_base` guarda só os campos normalizados pela porta, sem cabeçalho, certificado ou credencial.
- `confirmacao`, `X-Sessao`, `X-Motivo` e corpos: nunca no log técnico (SDD-00 9.4).
- Retenção: a mesma do resto do core (SDD-00 D-04, no mínimo 10 anos sem apagar); o prazo LGPD específico do DDA é D6-17.

### 8.3 Log técnico (acrescenta ao SDD-00 9.4)

- Por pedido: `resultado` (`ok`, `nao_encontrado`, `efetivado`, `agendado`, `aprovacao`, código do erro), `ms`, `ms_base` (tempo da porta). Nunca valor, código, beneficiário ou documento.
- Porta `BaseBoletos`: nível `aviso` em cada timeout ou erro técnico; `erro` se mais de 5 falhas seguidas em 1 minuto (base fora; sinal para a operação).
- Tarefa de agendados e de liquidação: por execução, quantos executados, falharam, adiados, liquidados, e a duração; `erro` em `prazo_str_excedido`.
- Carga do DDA: por execução, empresas, itens, novos, alterados, duração.

---

## 9. Casos de teste

Formato **Dado / Quando / Então**. "[PG]" = exige Postgres; os outros rodam também no repositório em arquivo. Convenções: conta **A** (`atlas`, parceiro `demo`, empresa Atlas Comércio), conta **A2** (outra conta da mesma empresa), conta **C** (outro parceiro); O1 = Operador com `tr:V,I` e alçada R$ 1.000,00 (`100000`); O2 = Operador com `tr:V,P` e alçada R$ 10.000,00; M1 = Master com alçada R$ 50.000,00. Saldo de A: `10000000`. Limite `Pagamentos` PJ diurno de A: total `5000000`, por operação `3000000`. Horários em São Paulo. A base é a simulada; "o boleto BV" é um boleto registrado da Ateliê Verde (PJ) de `125000`, vencimento 22/12/2026, sem faixa, sem parcial.

### Código

- **TB-01.** **Dado** a linha do BV com espaços e pontos, **quando** consulta, **então** `201` e `codigoBarras` com 44 dígitos; **e dado** o código de barras de 44 do mesmo boleto, **então** a mesma `idBase`.
- **TB-02.** **Dado** a linha do BV com o DV do segundo campo trocado, **quando** consulta, **então** `422 codigo_invalido` com a mensagem da RN-BD-03 e a base simulada **não** recebeu chamada (contador da porta = 0).
- **TB-03.** **Dado** um código de barras com o DV geral errado, **então** `422 codigo_invalido`.
- **TB-04.** **Dado** 46 ou 49 dígitos, **então** `422 codigo_invalido`; **dado** 48 dígitos começando com 8, **então** `422 tipo_nao_suportado`.
- **TB-05.** **Dado** hoje 19/12/2026 e o fator `1000`, **quando** `fatorParaData`, **então** 22/02/2025; **dado** o fator `9999`, **então** 21/02/2025 (o ciclo anterior está mais perto de hoje do que 2049); **dado** `0000`, **então** `null`.
- **TB-06.** **Dado** um boleto cujo fator diz 20/12 e a base diz 22/12, **quando** consulta, **então** `vencimento = 22/12` (RN-BD-04).

### Consulta e base

- **TB-07.** **Dado** um código válido que a base não conhece, **quando** consulta, **então** `404 boleto_nao_encontrado` com a mensagem da RN-BD-07 e uma linha `boleto_consulta` com `resultado = 'nao_encontrado'`.
- **TB-08.** **Dado** o BV baixado na base, **quando** consulta, **então** `409 boleto_ja_pago`.
- **TB-09.** **Dado** a base simulada "indisponível", **quando** consulta, **então** `503 base_indisponivel`, `Retry-After: 5`, nenhuma linha em `boleto_consulta` e log `aviso`.
- **TB-10.** **Dado** a base demorando mais que `timeoutBaseMs`, **quando** consulta, **então** `503 base_indisponivel` em até `timeoutBaseMs` + 200 ms.
- **TB-11.** **Dado** uma consulta com chave K, **quando** repete com K, **então** a mesma consulta (mesmo `id`) e a porta chamada **uma** vez.
- **TB-12.** **Dado** o BV vencido há 5 dias com multa 2% e juros 1% a.m. no simulador, **quando** consulta, **então** `multaCentavos = 2500`, `jurosCentavos = 208`, `valorCobradoCentavos = 127708` (exemplo 2 do PO) e o core **não** tem nenhuma função de encargos (teste de arquitetura: nenhum arquivo de `apps/core/src` fora de `simulador/` contém cálculo de juros).
- **TB-13.** **Dado** o boleto da Nova Rota de `80000` com 5% de desconto até 15/12, **quando** consulta em 14/12, **então** `descontoCentavos = 4000`, `valorCobradoCentavos = 76000` (exemplo 3).
- **TB-14.** **Dado** um boleto que venceu sáb. 19/12/2026, **quando** consulta seg. 21/12, **então** sem multa nem juros (RN-BD-20, exemplo 4).

### Valor

- **TB-15.** **Dado** a consulta do BV, **quando** paga `125000`, **então** `201 efetivado`; **quando** paga `124999` ou `125001`, **então** `422 parcial_nao_permitido` e `422 valor_fora_da_faixa`, respectivamente (sem faixa, só o valor exato).
- **TB-16.** **Dado** um boleto com faixa `20000` a `100000` que aceita parcial, **quando** paga `20000` e `100000`, **então** os dois aceitos (limites inclusos); `19999` e `100001`, **então** `422 valor_fora_da_faixa` com "O valor deve estar entre R$ 200,00 e R$ 1.000,00.".
- **TB-17.** **Dado** Marina Duarte com boleto de `100000` que aceita parcial, mínimo `20000`, **quando** paga `30000`, **então** `efetivado`, `parcial = true`, e uma nova consulta mostra a base com o saldo devido (exemplo 6); **e** o DDA mostra `pago-parcial`.
- **TB-18.** **Dado** um boleto de valor livre (valor `0` no código) com faixa da base, **quando** paga dentro da faixa, **então** aceito; **dado** valor livre sem faixa, **então** `422 recusado_pela_base`.
- **TB-19.** **Dado** um boleto com desconto que zera o valor, **quando** consulta, **então** `422 recusado_pela_base` com a mensagem da base.

### Validade e reconsulta

- **TB-20.** **Dado** uma consulta feita há `validadeConsultaMin` + 1 minuto, **quando** paga, **então** `409 consulta_expirada`.
- **TB-21.** **Dado** uma consulta de O1 na conta A, **quando** O2 paga com ela, ou O1 paga com ela na conta A2, **então** `404 consulta_inexistente`.
- **TB-22.** **Dado** uma consulta do BV às 23h59 de 21/12, **quando** paga às 00h01 de 22/12 (2 minutos depois, dentro dos 15), **então** `409 consulta_expirada` (a validade nunca passa do fim do dia de `data_referencia`).
- **TB-23.** **Dado** a consulta do BV e, antes do pagamento, a base muda o valor para `126000`, **quando** paga `125000`, **então** `409 valor_alterado`, `detalhes` com a nova consulta e `126000`, nada debitado; **e** repetir com a mesma chave devolve o mesmo `409`; com chave nova e `126000`, `201`.
- **TB-24.** **Dado** a consulta do BV e a base baixa o boleto antes do pagamento, **quando** paga, **então** `409 boleto_ja_pago`, nada debitado.
- **TB-25.** **Dado** a base indisponível só na reconsulta, **quando** paga, **então** `503 base_indisponivel`, nada debitado, a confirmação **não** consumida.

### Débito

- **TB-26.** **Dado** M1 (alçada `5000000`), **quando** paga o BV, **então** `201 efetivado`; A = `9875000`; operação `pagamento_boleto` com −`125000` em A e +`125000` em `boleto_saida`; consumo `Pagamentos` PJ de `125000`; trilha `pagamento_boleto.criar` e `operacao.efetivar`; `autenticacao` com 20 caracteres.
- **TB-27.** **Dado** A com saldo `124999`, **quando** M1 paga o BV, **então** `422 saldo_insuficiente`, "Saldo insuficiente para este pagamento.", nada gravado em `pagamento_boleto`, o DDA continua `a-vencer`.
- **TB-28.** **Dado** A com saldo exatamente `125000`, **quando** paga, **então** `201` e saldo `0`.
- **TB-29.** **Dado** o BV com um pagamento `agendado` em A, **quando** M1 tenta pagar o BV agora em A, **então** `409 pagamento_em_curso`; **em A2**, **então** `201` (outra conta; a base decide).
- **TB-30.** **Dado** o BV já pago integralmente por A e a base simulada **sem** a baixa ainda (liquidação não rodou), **quando** consulta e paga de novo, **então** `409 boleto_ja_pago` (R6-07, checagem local).
- **TB-31.** **Dado** o mesmo pedido com chave K enviado duas vezes, **quando** as duas chegam, **então** um débito só, a segunda com `Idempotent-Replayed: true`.
- **TB-32.** [PG] **Dado** dois pedidos do BV em A com chaves diferentes **ao mesmo tempo**, **quando** rodam, **então** exatamente um `201` e um `409 boleto_ja_pago` (R6-07 sob a trava), e um só débito.
- **TB-33.** **Dado** a conta A `bloqueada`, **quando** paga, **então** `422 conta_indisponivel`.
- **TB-34.** **Dado** `valorMaximoOperacaoCentavos = 100000` no parceiro, **quando** M1 paga o BV, **então** `422 valor_acima_do_limite`, antes de qualquer fila.
- **TB-35.** **Dado** `produtos` sem `pagamentos`, **quando** consulta, **então** `403 produto_indisponivel`.
- **TB-36.** **Dado** um vínculo com `tr:V` sem `I`, **quando** consulta ou paga, **então** `403 sem_permissao` e trilha `seguranca.recusa`.
- **TB-37.** **Dado** pagamento sem `confirmacao` ou com confirmação já usada, **então** `422 confirmacao_invalida`; **dado** pagamento recusado por `saldo_insuficiente`, **então** a confirmação continua utilizável.

### Alçada, limite e fila

- **TB-38.** **Dado** O1 (alçada `100000`), **quando** paga o BV (`125000`), **então** `201` com `resultado = 'aprovacao'`, pagamento `aguardando_aprovacao`, item na fila com `tipo = 'Boleto'`, nada debitado, nada consumido.
- **TB-39.** **Dado** M1 e um boleto de `3500000` (acima do por operação `3000000`, dentro da alçada), **quando** paga, **então** vai para a fila (matriz 5.2: "ou do limite"), não `422 limite_excedido`.
- **TB-40.** **Dado** o item de TB-38 e O2 aprovando, **quando** a base não mudou, **então** o voto final reconsulta, efetiva, A debitado e o item `aprovada`.
- **TB-41.** **Dado** o item de TB-38 e a base mudou o valor antes do voto, **quando** O2 aprova, **então** o voto é desfeito, `recusadas` traz `valor_alterado`, o item continua `pendente` e nada é debitado.
- **TB-42.** **Dado** o item de TB-39 aprovado com o uso do período já em `4000000`, **quando** executa, **então** efetiva (a aprovação passa do limite) e o uso vai a `7500000`.
- **TB-43.** **Dado** um item de pagamento imediato criado em 21/12, **quando** chega 00h00 de 22/12 sem aprovação, **então** a tarefa de expiração marca item e pagamento `expirado`.
- **TB-44.** **Dado** O1 tentando aprovar o próprio item, **então** `acao_sobre_si` em `recusadas` (SDD-04).
- **TB-45.** **Dado** o item pendente, **quando** O1 (quem iniciou) cancela, **então** item e pagamento `cancelado`; **e** o mesmo boleto pode ser pago de novo (R6-21 liberado).

### Agendamento

- **TB-46.** **Dado** hoje sex. 18/12/2026 e o BV (vence 22/12), **quando** agenda para seg. 21/12, **então** `agendado`, nada debitado, futuro no extrato; para sáb. 19/12, **então** `422 data_invalida` (`nao_util`); para 23/12, **então** `422 data_invalida` (`apos_vencimento`); para 25/12 com feriado em `core.feriado`, **então** `nao_util`.
- **TB-47.** **Dado** um boleto já vencido, **quando** tenta agendar, **então** `422 data_invalida` (`vencido`).
- **TB-48.** **Dado** o agendamento de TB-46 e, em 21/12 às 6h, a base com o mesmo valor, **quando** a tarefa roda, **então** `efetivado` com ator `sistema`, reconsulta gravada em `consulta_execucao_id`.
- **TB-49.** **Dado** o agendamento e a base com valor diferente no dia, **quando** a tarefa roda às 6h, **então** `falhou` com `motivo_situacao = 'valor_alterado'` **já na primeira tentativa**, nada debitado.
- **TB-50.** **Dado** o agendamento e saldo insuficiente às 6h e às 12h, **quando** o saldo chega antes das 16h, **então** efetiva às 16h com dois eventos de tentativa; **e se não chegar**, **então** `falhou` às 16h.
- **TB-51.** **Dado** o agendamento e a base fora nas três tentativas, **então** `falhou` (`base_indisponivel`) às 16h.
- **TB-52.** **Dado** a tarefa rodando duas vezes na mesma tentativa, **então** um débito só (chave interna).
- **TB-53.** [PG] **Dado** o cancelamento e a tarefa de agendados no mesmo instante, **então** um dos dois vence: ou `cancelado` sem débito, ou `efetivado` e o cancelamento recebe `409 nao_cancelavel`.

### Lote e DDA

- **TB-54.** **Dado** M1, saldo de A `120000` e 3 consultas do DDA de `50000`, `70000` e `60000`, **quando** paga em lote nessa ordem, **então** o 1º e o 2º efetivam (saldo `0`), o 3º volta com `saldo_insuficiente`, e cada efetivado tem a sua operação. **Dado** a ordem `60000`, `70000`, `50000`, **então** o 1º e o 3º efetivam e o 2º é recusado (o saldo é conferido item a item, na ordem enviada).
- **TB-55.** **Dado** um lote com 101 itens, **então** `400 entrada_invalida`; com 100, aceito.
- **TB-56.** **Dado** O1 (alçada `100000`) e um lote com itens de `50000` e `150000`, **então** o 1º efetiva e o 2º vai para a fila (alçada **por item**).
- **TB-57.** **Dado** um lote com chave K que caiu depois do 2º item (simulado), **quando** repete com K, **então** os itens 1 e 2 voltam como antes (sem novo débito) e o 3º executa.
- **TB-58.** **Dado** a empresa sem adesão, **quando** lista o DDA, **então** `409 dda_nao_aderido`.
- **TB-59.** **Dado** O1 (Operador), **quando** tenta aderir, **então** `403 sem_permissao`; **dado** M1 com o termo vigente e confirmação, **então** `201`, `dda_adesao` com `ativa`, quem, quando e versão; **com** termo antigo, **então** `422 termo_desatualizado`.
- **TB-60.** **Dado** a adesão ativa e uma carga do simulador com 8 boletos (os exemplos de hoje), **quando** lista, **então** 8 itens com situações `a-vencer`, `vence-hoje`, `vencido` e `pago` pelas datas de hoje, como o simulado do IB faz.
- **TB-61.** **Dado** a mesma carga enviada duas vezes, **então** uma linha em `dda_carga` e nenhum boleto duplicado.
- **TB-62.** **Dado** um boleto do DDA que vence hoje, **quando** a lista é pedida às 23h59 e às 00h01 (fuso de São Paulo), **então** `vence-hoje` e depois `vencido`.
- **TB-63.** **Dado** um boleto do DDA pago **pelo código** (não pelo DDA), **quando** lista, **então** `pago` (ligado pelo `id_base`).
- **TB-64.** **Dado** um boleto do DDA com pagamento `aguardando_aprovacao`, **então** `em-aprovacao`; com `agendado`, **então** `agendado` no core e `a-vencer` no BFF de hoje.
- **TB-65.** **Dado** um boleto do DDA baixado pela base sem pagamento, **quando** chega a carga e lista, **então** ele some da lista; a linha continua em `dda_boleto` com evento.
- **TB-66.** **Dado** M1 cancelando a adesão, **quando** lista, **então** `409 dda_nao_aderido`; o painel de pagamentos continua mostrando os pagos.
- **TB-67.** **Dado** um boleto do DDA da empresa da conta C (outro parceiro), **quando** A consulta com `origem.tipo = 'dda'` e esse id, **então** `404 dda_boleto_inexistente`, igual a um id inventado.
- **TB-68.** **Dado** a lista do DDA, **quando** lida pelo IB, **então** trilha `dda.acessar` sem beneficiários nem valores; **quando** lida pela retaguarda sem `X-Motivo`, **então** `400 motivo_obrigatorio`.
- **TB-69.** **Dado** o BFF de hoje com `pagarDdaSchema` só com `ids`, **quando** paga 2 boletos, **então** o BFF consulta cada um e paga pelo valor cobrado, e devolve `BoletoDda[]` com `pago` nos dois.

### Liquidação e devolução

- **TB-70.** **Dado** um pagamento de `24999999`, **quando** liquida, **então** `forma = 'compensacao'`; **de `25000000`**, **então** `str` (exemplo 7, limite inclusivo).
- **TB-71.** **Dado** um `str` cujo liquidante simulado responde 61 min depois do `recebido_em`, **então** `liquidado` com trilha `pagamento_boleto.prazo_str_excedido` e log `erro`.
- **TB-72.** **Dado** um débito sex. às 20h01 com corte `20:00`, **então** `data_contabil_pagamento` = seg. (próximo dia útil); às 19h59, a própria sexta; num sábado, a segunda.
- **TB-73.** **Dado** um pagamento `liquidado`, **quando** a retaguarda registra a devolução com protocolo P, **então** `devolvido`, crédito em A, consumo negativo no limite; **repetindo** com P, **então** nada novo; **em pagamento já devolvido com outro protocolo**, **então** `409 nao_devolvivel`.
- **TB-74.** **Dado** a retaguarda tentando o estorno genérico (SDD-00) de uma operação `pagamento_boleto`, **então** `422 estorno_invalido`.
- **TB-75.** **Dado** o processo caindo depois do `COMMIT` do pagamento e antes do envio ao liquidante, **quando** a tarefa de liquidação roda, **então** envia uma vez (o liquidante é idempotente pelo `pagamentoId`).

### Invariantes e segurança

- **TB-76.** **Dado** qualquer sequência da suíte, **quando** termina, **então** I6-01 a I6-06 valem, e R-07 e R-08 do SDD-00.
- **TB-77.** [PG] **Dado** dois pagamentos em curso do mesmo `id_base` em A gravados sem trava (defeito simulado), **então** o segundo falha pelo índice único parcial.
- **TB-78.** **Dado** o log técnico da suíte inteira, **quando** procurado por linha digitável, código de barras, CPF/CNPJ de beneficiário ou pagador, **então** não aparecem; **e** a trilha só tem documentos mascarados.
- **TB-79.** **Dado** `CORE_AMBIENTE` diferente de `demo`, **quando** chama qualquer `/admin/simulador/*`, **então** `404 nao_encontrado`, e o esquema `simulador` não existe.
- **TB-80.** **Dado** o comprovante de um pagamento de boleto da Ateliê Verde pago por Atlas Comércio, **então** mostra os dois (pagador do boleto e quem pagou, RN-BD-09), todos os campos da RN-BD-28 e passa em `comprovanteBoletoCoreSchema`.

---

## 10. Migração do que o core simulado já faz

### 10.1 Hoje

| Peça                                                                 | O que faz hoje                                                                                                                                        | Vai para                                                                                                                                             |
| -------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/core`                                                          | **não** tem pagamento de boleto nem DDA; só o boleto emitido (cobrança) com `compensar`                                                               | ganha o módulo de pagamentos (seções 3 a 6); o de cobrança fica como está                                                                            |
| `apps/bff`                                                           | não tem rotas de pagamento nem de DDA                                                                                                                 | rotas de 4.5                                                                                                                                         |
| `apps/ib/src/servicos/simulado/pagamentos.ts`                        | lê o código, **calcula** encargos no navegador, alçada fixa `ALCADA_DEMO`, limite `Boleto`, agendado vira lançamento `futuro`, idempotência pelo `id` | boleto passa ao BFF; convênio e DARF continuam aqui até o SDD de arrecadação (D6-11)                                                                 |
| `apps/ib/src/features/transferencias/pagar/comum/codigoPagamento.ts` | `lerCodigo` (DV, fator, tamanhos), `calcularEncargos`, geradores de exemplo                                                                           | leitura de boleto → `packages/contratos/src/codigoBoleto.ts`; encargos e geradores → simulador da base no core (3.7); a parte de convênio fica no IB |
| `apps/ib/src/servicos/simulado/dda.ts`                               | 8 boletos de exemplo fixos, situação derivada no navegador, lote com alçada e limite pelo **total**, `navigator.locks` como trava                     | semente do simulador + carga; situação pela R6-45; lote pela R6-27                                                                                   |
| `exemplos` (`GET /pagamentos/exemplos`)                              | gera linhas válidas com beneficiários inventados                                                                                                      | o BFF devolve as linhas dos boletos da semente do simulador (só em demo)                                                                             |

### 10.2 Etapas

Cada etapa é um cartão, entra sozinha na `develop` com `npm run check` verde e vem **depois** das etapas T0 a T3 do SDD-04 (fila, limites e tarefa de agendados no core).

| Etapa  | O quê                                                                                                                                                                                                                                                         | Quem      | Pronto quando                                                                      |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | ---------------------------------------------------------------------------------- |
| **B0** | Contratos de 4.4: `codigoBoleto.ts` (com os testes de `codigoPagamento.test.ts` que tratam de boleto, movidos), `core-pagamentos-boleto.ts`, mudanças compatíveis em `pagamentos.ts` e `dda.ts`, `rotasCoreV1`, configuração                                  | arquiteto | testes do pacote verdes; OpenAPI regenerado; IB e BFF sem mudança de comportamento |
| **B1** | Core em arquivo: portas e simulador (3.7, 5.1), consulta, pagamento imediato e agendado, executor da fila (com `preparar`), lote, liquidação e devolução, DDA (adesão, carga, lista), rotas de 4.2 e 4.3                                                      | backend   | TB-01 a TB-80 sem [PG] verdes                                                      |
| **B2** | Migração `00NN_boleto_dda.sql` e `demo/0001_simulador_boletos.sql`; repositório Postgres                                                                                                                                                                      | backend   | a mesma suíte nas duas implementações; TB-32, TB-53, TB-77 [PG] verdes             |
| **B3** | Semente: os exemplos de boleto de `exemplosDe` e os 8 do DDA de hoje no simulador; adesão ativa para as empresas da demonstração                                                                                                                              | backend   | TB-60; a tela de pagamento e o DDA abrem com os mesmos dados de hoje               |
| **B4** | BFF: rotas de 4.5, com a compatibilidade descrita (consulta automática quando o IB não manda `consulta`; `ids` no DDA); tradução de erros (7). Atrás da chave `BFF_PAGAMENTOS=core\|simulado` (proposta)                                                      | backend   | testes do BFF nos dois modos; testes de navegador de Pagar boleto e DDA verdes     |
| **B5** | IB: pagamento de boleto e DDA pelo BFF; manda `consulta`, `valor` e `confirmacao`; mostra `valor_alterado`, `consulta_expirada`, `base_indisponivel`, a faixa e o parcial; trata `agendado` e `pago-parcial`; tela de adesão do DDA; apaga `calcularEncargos` | web       | critérios da matriz 5.2 (Pagar boleto e DDA); nenhum cálculo de encargo no IB      |
| **B6** | App: mesmas rotas do BFF (um BFF só)                                                                                                                                                                                                                          | mobile    | idem no app                                                                        |

**Como voltar atrás:** B0 a B3 só acrescentam. Em B4, `BFF_PAGAMENTOS=simulado` devolve o IB ao simulado (o que foi gravado no core fica lá). Até B5, a fila de Aprovações mostra pagamentos das duas fontes, como o SDD-04 10.3 já prevê.

### 10.3 O que cada um muda

- **Backend:** B1 a B4.
- **Front web:** B5. Pontos que quebram se ignorados: a consulta passa a ter **validade** (a tela reconsulta se o usuário demorar); `valor_alterado` precisa mostrar o novo valor e pedir nova confirmação (com chave nova); `situacaoBoletoDdaSchema` com dois valores novos; o lote devolve resultado **por item**; DDA sem adesão mostra o convite (só Master adere); senha e token antes de pagar e de aderir.
- **Front mobile:** B6, igual ao web.
- **Retaguarda:** leitura de pagamentos e DDA com motivo; registro de devolução, quando o BFF da retaguarda existir.
- **SDD-04:** a interface de executor ganha `preparar` (6.1), opcional; a tarefa de agendados e a de expiração passam a ter dois executores.

---

## 11. Dúvidas em aberto

Nenhuma bloqueia B0 e B1. Até o Tide responder, os devs seguem a recomendação; cada uma muda uma configuração ou uma regra isolada, sem refazer tabela.

- **D6-01 [aberto] Manual da Núclea e integração real** (Dúvidas 1 e 9 do PO). Tudo que o PO marcou "verificar em F2" (formato do `id_base`, códigos de baixa, consulta para data futura, baixa operacional, leiaute do DDA, ondas) está atrás das portas `BaseBoletos` e `LiquidanteBoleto`. **Recomendação:** v1 só com o simulador; um SDD de integração quando o banco tiver acesso como participante; o Compliance confirma se a Res. BCB 443 é a norma em vigor para os temas que ela cobre e o que fica da 339/2023. Pergunta ao Tide: o banco tem o manual?
- **D6-02 [aberto] Horário de corte** (RN-BD-19, Dúvida 2 do PO). **Recomendação:** configuração por parceiro, padrão **20:00** (dentro da faixa de mercado de 16h a 22h citada pelo PO), até a operação dizer o corte da compensação do arranjo. Muda só `pagamentos.boleto.corte`.
- **D6-03 [aberto] Validade da consulta e janela de agendamento** (RN-BD-08, RN-BD-24, Dúvida 4 do PO). **Recomendação:** **15 minutos** de validade (cobre a leitura da tela e a confirmação com token, e é curta para o valor não envelhecer), nunca além do fim do dia; agendamento até **365 dias**, igual ao SDD-04 (na prática, o vencimento limita antes).
- **D6-04 [aberto] Piso e tetos próprios** (RN-BD-16, RN-BD-17, Dúvida 5 do PO). **Recomendação:** piso de 1 centavo (`valorMinimoCentavos = 1`) até a área de limites pedir outro; teto = limite `Pagamentos` da conta (SDD-04) e `valorMaximoOperacaoCentavos` do parceiro. Sem teto por canal (web e app iguais, decisão de 18/12).
- **D6-05 [aberto] Limite noturno para boleto** (RN-BD-23, Dúvida 3 do PO). **Recomendação:** **não** aplicar regra própria de norma até o Compliance confirmar a Res. BCB 142/2021; o limite `Pagamentos` noturno da conta (SDD-04, período `noturno`) já existe e vale como limite **do banco**. Se a norma for confirmada, vira um teto fixo do período noturno, conferido em R6-24.
- **D6-06 [aberto] Quem adere ao DDA.** O PO diz "empresa: por quem tem poder"; a matriz não tem caixa para isso. **Recomendação:** só **Master** (é quem representa a empresa no IB, RN-29), com senha e token. Se o Tide quiser liberar a Operador, entra uma caixa nova na linha Transacional (subárea DDA), sem mudar tabela.
- **D6-07 [aberto] DDA automático** (RN-BD-34, Dúvida 6 do PO). **Recomendação:** fora desta fase; a tabela `pagamento_boleto` já aceita ator `sistema` e um executor de "autorização prévia" pode entrar depois sem migrar dados.
- **D6-08 [aberto] Termo de adesão e versão** (RN-BD-31, Dúvida 7 do PO). **Recomendação:** o texto vem do jurídico e fica no CMS (E15); o core só guarda a versão aceita e exige a vigente (`dda.termoVersaoVigente`, padrão `demo-1` na demonstração).
- **D6-09 [aberto] Ondas da carga do DDA** (RN-BD-33). **Recomendação:** 7h, 12h e 18h por configuração até ler o manual; mais uma carga sob demanda ao aderir (para a lista não nascer vazia).
- **D6-10 [aberto] DDA de hoje paga só por `ids`.** O contrato atual não leva o valor confirmado, então o BFF de compatibilidade paga **o valor do dia sem o usuário ver a diferença** (risco só em boleto vencido ou com desconto vencido). **Recomendação:** aceitar na transição B4 e tirar em B5, quando o IB mandar `itens` com consulta e valor. Se o Tide não quiser o risco nem por um ciclo, o BFF em B4 recusa os itens cujo valor do dia difere do original (`valor_alterado` por item) em vez de pagar.
- **D6-11 [aberto] Arrecadação (convênios e DARF)** (Dúvida 10 do PO). **Recomendação:** cartão e SDD próprios (sem base Núclea, horário da arrecadadora, regras de tributo); até lá, o BFF manda convênio e DARF para o simulado de hoje e o core recusa com `tipo_nao_suportado`.
- **D6-12 [aberto] Janela do fator de vencimento** (RN-BD-04, Dúvida 8 do PO). **Recomendação:** "candidata mais próxima de hoje" (R6-04), só informativa; o vencimento que vale é sempre o da base, então errar a janela não muda nenhum débito.
- **D6-13 [aberto] Valor mudou na aprovação final.** A RN-BD-27 manda reconsultar; não diz o que fazer quando muda. **Recomendação:** o voto é desfeito (`valor_alterado`) e o item fica pendente até expirar no fim do dia ou ser cancelado por quem iniciou, que refaz com o valor novo (R6-14). Alternativa: pagar automaticamente quando o valor novo for **menor** que o aprovado; não recomendo, porque o aprovador aprovou um número e a regra fica difícil de explicar.
- **D6-14 [aberto] "Não cadastrados" no limite de pagamentos.** Boleto não tem favorecido. **Recomendação:** `cadastrado = true` sempre (R6-24), ou seja, só o total do período e o por operação valem para boleto.
- **D6-15 [aberto] Aprovação passa do limite?** A matriz 5.2 diz que boleto e DDA acima do limite vão para Aprovações; o SDD-04 (D4-03) recomendou **recusar** para TED e TEF, porque aprovar não aumenta limite. **Recomendação:** seguir a matriz para boleto e DDA (R6-23, R6-25: a aprovação autoriza passar do limite daquela operação, e o consumo é registrado), porque é a decisão escrita mais alta para este assunto. Se o Tide preferir a regra da TED, troca-se a R6-23 por `422 limite_excedido` e a R6-25 passa a reconferir o limite.
- **D6-16 [aberto] Boleto baixado pela base no DDA.** O contrato não tem a situação "cancelado". **Recomendação:** sumir da lista (R6-43); se o Tide quiser mostrar, entra `baixado` em `situacaoBoletoDdaSchema` (ampliação).
- **D6-17 [aberto] Acesso ao DDA na trilha e retenção LGPD** (RN-BD-38). O SDD-00 (D-04) recomenda deixar leituras do cliente só no log técnico; o PO pede que o acesso ao DDA (dado de terceiro) seja auditado. **Recomendação:** registrar `dda.acessar` na trilha sem o conteúdo (8.1), como exceção à D-04 por ser dado de terceiro; prazo de retenção igual ao do resto até o jurídico definir.
