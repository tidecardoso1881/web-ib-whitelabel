# SDD-03 · Contas e extrato

**Situação:** proposta do arquiteto, para os devs de backend · **Data:** 18/12/2026 · **Cartão:** P47-SDD-03 · **Depende de:** SDD-00 (fundação) · **Usa de:** SDD-01 (parceiro, empresa, pessoa, vínculo) e SDD-02 (`pode()`) · **Alimenta:** SDD-04 (transferências e agendamentos), SDD-05 (Pix), SDD de cobrança.

Este documento diz **o que é uma conta no core e como o cliente vê o dinheiro dela**: situação da conta, saldo, saldo bloqueado e disponível, lançamentos, extrato com filtros e paginação, tarifário e cobrança de tarifas, e a visão de várias contas da mesma pessoa dentro do parceiro. Tudo o que a fundação já define (centavos, lançamento imutável, partidas dobradas, idempotência, trava de conta, formato de erro, trilha, OpenAPI) **vale aqui e não é repetido**; este SDD cita a seção do SDD-00 quando usa.

## Fontes e precedência

Segue a ordem do `LEIA-ME.md` dos anexos: decisões do Tide no handoff e no E14/E15, depois a matriz, depois as ADRs. Onde a ADR-001 diverge do E14, vale o E14 (já anotado no SDD-00).

| Fonte                                                   | O que vale dela aqui                                                                                                                                |
| ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tide, 18/12 (`LEIA-ME.md`)                              | Core em Node com TypeScript; um BFF só para IB web e app (o atributo de canal é `X-Canal`, SDD-00 2.1)                                              |
| E14, RN-31 e resposta b de 18/12                        | Transacional › Extrato: **só Visualizar**; Conta › Tarifas: **só Visualizar**                                                                       |
| E14, RN-33 e conversa da H14.12                         | Com Visualizar a pessoa "vê saldo, extrato e consultas, mas não executa"                                                                            |
| E14, RN-40 e Q14.15 [aberto]                            | Multicontas fica fora da matriz: **só Master** até a Q14.15 responder                                                                               |
| E14, RN-41 e Q14.14 [aberto]                            | Saldo no topo e nos cartões segue a Q14.14; até lá vale a D-08 do SDD-00                                                                            |
| E14, Q14.5                                              | Identidade única por CPF; a pessoa vê **só as contas do parceiro do domínio**                                                                       |
| E14, Q14.6 (c, d) e RN-27                               | Sinergia com acesso total, **motivo obrigatório** e trilha em toda leitura de dado de cliente                                                       |
| E14, Q14.11                                             | Empresa suspensa: bloqueio depois do login; dado continua guardado e visível só na retaguarda                                                       |
| E14, RN-05 e RN-25                                      | Nada de um parceiro aparece para outro; registros não se editam nem se apagam                                                                       |
| Handoff, X2, X3, X4, X9                                 | Contas abertas pelo Onboarding da retaguarda; Gestão de contas com coluna Parceiro; **Tarifário dentro de Gestão de contas**; workflow de aprovação |
| Handoff 4.4, passo 7 [proposta] e passo 6 do Onboarding | Mudança de tarifa passa pelo workflow (X9); a conta nova recebe o perfil de tarifa padrão do parceiro                                               |
| ADR-001, 4.3 (multicontas)                              | O consolidado lê os vínculos da pessoa no mesmo parceiro e mostra **só as contas em que ela pode visualizar extrato**; o `usuario` sai do contrato  |
| Matriz de permissões, 5.3, 5.8 e 6                      | Extrato: `lancamentos.listar`, `lancamentos.saldo`, comprovante; Tarifas: `tarifas.obter`, sem ação nem exportar                                    |
| SDD-00                                                  | Tudo de base: P1 a P8, R-01 a R-23, roteiro 6.1, idempotência 6.2, erros 7, trilha 9, etapas F0 a F6                                                |

---

## 1. Objetivo e escopo

### Objetivo

Que o cliente (IB web e app) e a Sinergia (retaguarda) vejam **o mesmo saldo e o mesmo extrato**, calculados num lugar só (o core), com filtro e paginação feitos no banco e não na memória do BFF; que o saldo que pode ser gasto (**disponível**) respeite os bloqueios; e que toda tarifa cobrada tenha origem, regra e prova.

### Entra

1. A tabela `core.conta` completa: empresa, modelo, situação (em abertura, ativa, bloqueada, encerrada), abertura e encerramento. "Em abertura" vem do Ajuste 01 (cartão P101-PO-AJUSTE-01-ATIVACAO-CONTA).
2. Saldo contábil, saldo bloqueado e saldo disponível; saldo numa data.
3. Lançamentos: leitura de um e lista; o formato do lançamento no extrato.
4. Extrato com filtros (período, canais, tipo, entradas e saídas, valor mínimo e máximo, busca) e paginação, com totais e saldo inicial e final do período.
5. Bloqueio e liberação de saldo (bloqueio judicial, administrativo ou de garantia), total ou parcial.
6. Tarifário: perfis de tarifa versionados, perfil vigente por conta, catálogo de serviços tarifáveis, contagem de gratuidades, cobrança de tarifa avulsa e de mensalidade, tarifa pendente e isenção.
7. Multicontas: consolidado das contas da mesma pessoa no mesmo parceiro.
8. Abertura, bloqueio, desbloqueio e encerramento da conta pela retaguarda (só a parte do core; o Onboarding completo é do SDD-01).

### Não entra (e onde fica)

| Assunto                                                                                               | Onde                                                          |
| ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| Empresa, pessoa, vínculo, sessão, troca de conta (`PUT /api/sessao/conta`), lista de contas da sessão | SDD-01                                                        |
| Catálogo de permissões, `pode()`, Master e Operador, alçada                                           | SDD-02                                                        |
| Lançamentos futuros (agendamentos), "agendado" no Multicontas, status `futuro` e `cancelado`          | SDD-04                                                        |
| Transferência, Pix e boleto (quem **registra o uso** de um serviço tarifável)                         | SDD-04, SDD-05 e SDD de cobrança                              |
| Limite de cheque especial (R-09 do SDD-00 continua: conta de cliente nunca fica negativa)             | fora desta versão                                             |
| Transferência judicial do valor bloqueado para conta do juízo                                         | [aberto] D3-05                                                |
| Exportação em CSV e PDF (montada no BFF ou no front a partir das páginas)                             | front e BFF                                                   |
| Workflow de aprovação (quem aprova a mudança de tarifário)                                            | SDD da retaguarda (X9); o core grava só o que já foi aprovado |
| Telas, código, migrações aplicadas, mudança em `packages/contratos`                                   | fora deste cartão                                             |

---

## 2. Atores e permissões

Quem chama o core é sempre um dos dois BFFs (SDD-00 2.1). O BFF confere a permissão em toda rota; o core confere de novo nas escritas (SDD-00 2.2). Nas leituras do IB, o core confere só que a conta pertence ao parceiro (`X-Parceiro`) e que o ator tem vínculo com a conta (C-22).

### 2.1 IB web e app (token `CORE_TOKEN_BFF`)

| Operação                                    | Rota do core (seção 4)                                      | Área e caixa da matriz                                                                               | Origem                              |
| ------------------------------------------- | ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | ----------------------------------- |
| Ver dados da conta                          | `GET /core/v1/contas/{conta}`                               | Qualquer caixa em qualquer área da conta (é o cabeçalho da tela)                                     | Q14.8 (mínimo de todos) e SDD-01    |
| Ver saldo (contábil, bloqueado, disponível) | `GET /core/v1/contas/{conta}/saldo`                         | Transacional › Extrato › Visualizar; saldo no topo: Q14.14                                           | RN-31, RN-33, RN-41; D-08 do SDD-00 |
| Ver extrato e lançamento (comprovante)      | `GET /core/v1/contas/{conta}/extrato` e `/lancamentos/{id}` | Transacional › Extrato › Visualizar                                                                  | RN-31; matriz 5.3                   |
| Ver tarifário da conta e tarifas cobradas   | `GET /core/v1/contas/{conta}/tarifas`                       | Conta › Tarifas › Visualizar (única caixa da área)                                                   | RN-31, resposta b; matriz 5.8       |
| Ver consolidado (Multicontas)               | `GET /core/v1/consolidado`                                  | Fora da matriz: **só Master** na conta da sessão; cada conta listada exige Extrato › Visualizar nela | RN-40, Q14.15 [aberto]; ADR-001 4.3 |

O Master (RN-29) tem todas as caixas. O BFF corta o campo de saldo se a Q14.14 decidir que o saldo tem caixa própria, sem mudar o core (D-08 do SDD-00).

### 2.2 Retaguarda (token `CORE_TOKEN_RETAGUARDA`, sempre com `X-Ator: operador:<id>`)

Toda leitura de dado de cliente exige `X-Motivo` e grava trilha `acesso_dado_cliente` (Q14.6 d, R-17). O papel de cada operador é do SDD da retaguarda; aqui está o papel recomendado.

| Operação                                     | Rota do core                                                                        | Papel recomendado                                      | Passa por workflow (X9)?               |
| -------------------------------------------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------ | -------------------------------------- |
| Listar e ver contas, saldo, extrato, tarifas | `GET /core/v1/admin/contas...`                                                      | Operador Sinergia                                      | não                                    |
| Abrir conta                                  | `POST /core/v1/admin/contas`                                                        | Operador Sinergia (Onboarding, X2)                     | conforme o SDD-01                      |
| Bloquear, desbloquear ou encerrar a conta    | `POST /core/v1/admin/contas/{conta}/situacao`                                       | papel "operação financeira" (D-09 do SDD-00)           | encerrar: sim [recomendação, D3-10]    |
| Bloquear e liberar saldo                     | `POST /core/v1/admin/contas/{conta}/bloqueios` e `/admin/bloqueios/{id}/liberacoes` | papel "operação financeira" (D-09)                     | não (ordem judicial tem prazo) [D3-04] |
| Criar perfil de tarifa e nova versão         | `POST /core/v1/admin/perfis-tarifa...`                                              | Operador Sinergia em Gestão de contas › Tarifário (X4) | **sim** (handoff 4.4, passo 7)         |
| Trocar o perfil de tarifa de uma conta       | `POST /core/v1/admin/contas/{conta}/perfil-tarifa`                                  | idem                                                   | **sim** (idem)                         |
| Isentar tarifa pendente ou cobrada           | `POST /core/v1/admin/tarifas/{id}/isencao`                                          | papel "operação financeira" (D-09)                     | [aberto] D3-09                         |

"Passa por workflow" quer dizer (alinhamento de 19/12, regra do SDD-08): o BFF da retaguarda **abre uma solicitação** no core, e quem grava, depois da aprovação, é o **aplicador** do SDD-08, dentro do core, com o ator que aprovou por último e o motivo "Solicitação {numero}". A rota de escrita correspondente **sai do `rotasCoreV1`** e vira o serviço que o aplicador chama (como a configuração do parceiro, SDD-00 seção 8). Os tipos de solicitação que faltam no catálogo do SDD-08 (3.3) para as linhas "sim" acima (`tarifa.perfil.alterar`, `conta.perfil_tarifa.trocar`, `conta.encerrar`) entram lá no cartão de contratos deste SDD (E0); até entrarem, essas três escritas não têm rota (ver SDD-B3 DR-09).

---

## 3. Modelo de dados no Supabase/PostgreSQL

Valem os princípios P1 a P8 do SDD-00 (esquema `core`, papel `core_app`, política `core_app_tudo` por tabela, nada apagado, `parceiro_id` em tudo, dinheiro em `bigint` de centavos, `timestamptz` em UTC, data contábil `date` no fuso do parceiro, ids `text`). As tabelas novas entram na migração `0004_contas_extrato` (as `0001` a `0003` são da fundação, do SDD-01 e do SDD-02).

### 3.1 `core.conta` (completa a da fundação)

Colunas que **já existem** no SDD-00: `id`, `parceiro_id`, `natureza`, `agencia`, `numero`, `titular`, `situacao`, `saldo_centavos`, `versao`, `criado_em`. Este SDD acrescenta e fecha:

| Coluna               | Tipo          | Regra                                                                                                                                                                                          |
| -------------------- | ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `empresa_id`         | `text`        | nulo só quando `natureza = 'interna'`; FK composta (`empresa_id`, `parceiro_id`) → `empresa(id, parceiro_id)` (SDD-01); `CHECK (natureza = 'interna' OR empresa_id IS NOT NULL)`               |
| `modelo`             | `text`        | `NOT NULL DEFAULT 'movimento'`, `CHECK (modelo IN ('movimento','escrow'))` (prints de Gestão de contas, handoff 4.4)                                                                           |
| `categoria`          | `text`        | nulo; nome comercial mostrado no IB (hoje "Conta PJ Empresarial", em `apps/bff/src/sessoes.ts`). Ver D3-12                                                                                     |
| `situacao`           | `text`        | `NOT NULL DEFAULT 'em_abertura'`, `CHECK (situacao IN ('em_abertura','ativa','bloqueada','encerrada'))` (fecha o "até lá: `ativa`" do SDD-00; `em_abertura` e o padrão vêm do Ajuste 01, C-33) |
| `situacao_desde`     | `timestamptz` | `NOT NULL DEFAULT now()`                                                                                                                                                                       |
| `bloqueado_centavos` | `bigint`      | `NOT NULL DEFAULT 0`; `CHECK (bloqueado_centavos >= 0)`; `CHECK (natureza = 'interna' OR bloqueado_centavos <= saldo_centavos)`                                                                |
| `aberta_em`          | `date`        | `NOT NULL`; data contábil da abertura                                                                                                                                                          |
| `encerrada_em`       | `date`        | nulo; `CHECK ((situacao = 'encerrada') = (encerrada_em IS NOT NULL))`                                                                                                                          |

Índices novos: (`parceiro_id`, `empresa_id`); (`parceiro_id`, `situacao`). A UQ (`parceiro_id`, `agencia`, `numero`) do SDD-00 continua.

**Saldos de uma conta** (nomes usados no resto do documento):

| Nome                | Como se obtém                                                                         | Quem usa                                    |
| ------------------- | ------------------------------------------------------------------------------------- | ------------------------------------------- |
| saldo (contábil)    | `conta.saldo_centavos`                                                                | extrato, R-07 do SDD-00, conferência diária |
| bloqueado           | `conta.bloqueado_centavos`                                                            | tela de saldo; retaguarda                   |
| **disponível**      | `saldo_centavos − bloqueado_centavos` (calculado, não gravado)                        | todo débito (C-08)                          |
| saldo numa data `d` | `saldo_apos_centavos` do último lançamento com `data_contabil <= d` (0 se não houver) | extrato: saldo inicial e final              |

### 3.2 `core.bloqueio`

Uma linha por ordem de bloqueio. Só `INSERT`.

| Coluna                      | Tipo          | Regra                                                                                                                                                      |
| --------------------------- | ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`                        | `text`        | PK                                                                                                                                                         |
| `parceiro_id`               | `text`        | `NOT NULL`                                                                                                                                                 |
| `conta_id`                  | `text`        | `NOT NULL`; FK composta (`conta_id`, `parceiro_id`) → `conta(id, parceiro_id)`                                                                             |
| `tipo`                      | `text`        | `NOT NULL`, `CHECK (tipo IN ('judicial','administrativo','garantia','cautelar_pix'))` (D3-04; `cautelar_pix` do SDD-05, alinhamento de 19/12)              |
| `pix_med_id`                | `text`        | nulo; FK → `pix_med(id)` (SDD-05); `CHECK ((tipo = 'cautelar_pix') = (pix_med_id IS NOT NULL))`; a coluna e a FK entram na migração do SDD-05 (`0006_pix`) |
| `valor_solicitado_centavos` | `bigint`      | `NOT NULL`, `CHECK (> 0)`                                                                                                                                  |
| `valor_bloqueado_centavos`  | `bigint`      | `NOT NULL`, `CHECK (valor_bloqueado_centavos >= 0 AND valor_bloqueado_centavos <= valor_solicitado_centavos)`                                              |
| `referencia`                | `text`        | nulo; número do processo, ofício ou contrato, até 150 caracteres                                                                                           |
| `motivo`                    | `text`        | `NOT NULL`                                                                                                                                                 |
| `ator_id`                   | `text`        | `NOT NULL` (operador)                                                                                                                                      |
| `requisicao_id`             | `text`        | `NOT NULL`                                                                                                                                                 |
| `criado_em`                 | `timestamptz` | `NOT NULL DEFAULT now()`                                                                                                                                   |

Índice: (`conta_id`, `criado_em` desc).

### 3.3 `core.bloqueio_liberacao`

Liberação total ou parcial de um bloqueio. Só `INSERT`.

| Coluna           | Tipo          | Regra                                    |
| ---------------- | ------------- | ---------------------------------------- |
| `id`             | `text`        | PK                                       |
| `parceiro_id`    | `text`        | `NOT NULL`                               |
| `bloqueio_id`    | `text`        | `NOT NULL`, FK → `bloqueio(id)`          |
| `valor_centavos` | `bigint`      | `NOT NULL`, `CHECK (valor_centavos > 0)` |
| `motivo`         | `text`        | `NOT NULL`                               |
| `ator_id`        | `text`        | `NOT NULL`                               |
| `requisicao_id`  | `text`        | `NOT NULL`                               |
| `criado_em`      | `timestamptz` | `NOT NULL DEFAULT now()`                 |

Índice: (`bloqueio_id`). **Restante de um bloqueio** = `valor_bloqueado_centavos − soma(liberações)`; um bloqueio com restante 0 está **encerrado** (derivado, não gravado).

Bloqueio **não é lançamento**: não move dinheiro, não entra em partida dobrada, não muda `saldo_centavos` nem `versao`. Só muda `conta.bloqueado_centavos`, sob a trava da conta (6.1).

### 3.4 Tarifário

#### `core.servico_tarifavel` (catálogo da plataforma, igual para todos os parceiros)

| Coluna    | Tipo   | Regra                                                                                            |
| --------- | ------ | ------------------------------------------------------------------------------------------------ |
| `codigo`  | `text` | PK; `CHECK (codigo ~ '^[a-z0-9-]{1,50}$')`                                                       |
| `nome`    | `text` | `NOT NULL` (o `servico` do contrato: "TED", "Boleto emitido"...)                                 |
| `unidade` | `text` | `NOT NULL`, `CHECK (unidade IN ('uso','mes'))`                                                   |
| `emissor` | `text` | `NOT NULL`; módulo que registra o uso (`transferencias`, `pix`, `cobranca`, `cartoes`, `contas`) |

Carga inicial pela migração (os códigos de hoje em `apps/ib/src/servicos/simulado/tarifas.ts`, mais a mensalidade):

| `codigo`             | `nome`                 | `unidade` | `emissor`                                     |
| -------------------- | ---------------------- | --------- | --------------------------------------------- |
| `mensalidade`        | Mensalidade do pacote  | `mes`     | `contas`                                      |
| `ted`                | TED                    | `uso`     | `transferencias`                              |
| `pix-pj`             | Pix pessoa jurídica    | `uso`     | `pix`                                         |
| `boleto-emitido`     | Boleto emitido         | `uso`     | `cobranca`                                    |
| `boleto-pago`        | Boleto pago (recebido) | `uso`     | `cobranca`                                    |
| `saque`              | Saque                  | `uso`     | `contas` (sem emissor hoje; fica no catálogo) |
| `segunda-via-cartao` | Segunda via de cartão  | `uso`     | `cartoes`                                     |

O catálogo é dado de plataforma (sem `parceiro_id`): só migração inclui serviço; `core_app` tem só `SELECT`.

#### `core.perfil_tarifa`

| Coluna        | Tipo          | Regra                                  |
| ------------- | ------------- | -------------------------------------- |
| `id`          | `text`        | PK                                     |
| `parceiro_id` | `text`        | `NOT NULL`, FK → `parceiro(id)`        |
| `nome`        | `text`        | `NOT NULL`; UQ (`parceiro_id`, `nome`) |
| `criado_em`   | `timestamptz` | `NOT NULL DEFAULT now()`               |

UQ (`id`, `parceiro_id`). Só `INSERT`. É o "Perfil de tarifa" da coluna do Tarifário (handoff 4.4).

#### `core.perfil_tarifa_versao`

| Coluna                 | Tipo          | Regra                                                                       |
| ---------------------- | ------------- | --------------------------------------------------------------------------- |
| `perfil_id`            | `text`        | FK composta (`perfil_id`, `parceiro_id`) → `perfil_tarifa(id, parceiro_id)` |
| `parceiro_id`          | `text`        | `NOT NULL`                                                                  |
| `versao`               | `integer`     | `NOT NULL`, `CHECK (versao > 0)`                                            |
| `pacote_nome`          | `text`        | `NOT NULL` (o `pacote.nome` do contrato)                                    |
| `mensalidade_centavos` | `bigint`      | `NOT NULL`, `CHECK (mensalidade_centavos >= 0)`                             |
| `inclui`               | `jsonb`       | `NOT NULL`; lista de textos, validada pelo core (`pacote.inclui`)           |
| `vigente_desde`        | `date`        | `NOT NULL`; data contábil a partir da qual vale (C-15)                      |
| `criado_por`           | `text`        | `NOT NULL`                                                                  |
| `motivo`               | `text`        | `NOT NULL`                                                                  |
| `criado_em`            | `timestamptz` | `NOT NULL DEFAULT now()`                                                    |

PK (`perfil_id`, `versao`). Só `INSERT`. A versão vigente numa data `d` é a de maior `versao` com `vigente_desde <= d`.

#### `core.perfil_tarifa_item`

| Coluna           | Tipo      | Regra                                                              |
| ---------------- | --------- | ------------------------------------------------------------------ |
| `perfil_id`      | `text`    | parte da PK                                                        |
| `versao`         | `integer` | parte da PK; FK (`perfil_id`, `versao`) → `perfil_tarifa_versao`   |
| `servico`        | `text`    | parte da PK; FK → `servico_tarifavel(codigo)`; nunca `mensalidade` |
| `valor_centavos` | `bigint`  | `NOT NULL`, `CHECK (valor_centavos >= 0)`                          |
| `gratuitas_mes`  | `integer` | `NOT NULL`, `CHECK (gratuitas_mes >= 0)` (0 = sempre cobrado)      |

Só `INSERT`. Serviço que não está na versão **não é cobrado** (C-17).

#### `core.conta_perfil_tarifa`

Histórico de qual perfil vale para a conta. Só `INSERT`.

| Coluna        | Tipo          | Regra                                                                  |
| ------------- | ------------- | ---------------------------------------------------------------------- |
| `conta_id`    | `text`        | FK composta (`conta_id`, `parceiro_id`) → `conta(id, parceiro_id)`     |
| `parceiro_id` | `text`        | `NOT NULL`                                                             |
| `desde`       | `date`        | `NOT NULL`                                                             |
| `perfil_id`   | `text`        | `NOT NULL`; FK composta (`perfil_id`, `parceiro_id`) → `perfil_tarifa` |
| `ator_id`     | `text`        | `NOT NULL`                                                             |
| `motivo`      | `text`        | `NOT NULL`                                                             |
| `criado_em`   | `timestamptz` | `NOT NULL DEFAULT now()`                                               |

PK (`conta_id`, `desde`). O perfil vigente da conta numa data `d` é o de maior `desde <= d`. A troca no mesmo dia é recusada pela PK (`409 conflito_versao`): troca-se uma vez por dia.

#### `core.tarifa`

Uma linha por **uso de serviço tarifável** ou por **mensalidade devida**, inclusive os gratuitos (eles contam a cota). Só `INSERT`.

| Coluna               | Tipo          | Regra                                                                                                                                                                                                                                                         |
| -------------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`                 | `text`        | PK                                                                                                                                                                                                                                                            |
| `parceiro_id`        | `text`        | `NOT NULL`                                                                                                                                                                                                                                                    |
| `conta_id`           | `text`        | `NOT NULL`; FK composta → `conta`                                                                                                                                                                                                                             |
| `servico`            | `text`        | `NOT NULL`, FK → `servico_tarifavel(codigo)`                                                                                                                                                                                                                  |
| `competencia`        | `date`        | `NOT NULL`; primeiro dia do mês (`CHECK (extract(day from competencia) = 1)`)                                                                                                                                                                                 |
| `ordem_no_mes`       | `integer`     | `NOT NULL`, `CHECK (> 0)`; 1 para o primeiro uso do serviço na competência                                                                                                                                                                                    |
| `gratuita`           | `boolean`     | `NOT NULL`                                                                                                                                                                                                                                                    |
| `valor_centavos`     | `bigint`      | `NOT NULL`, `CHECK (valor_centavos >= 0)`; `CHECK (gratuita = (valor_centavos = 0))`                                                                                                                                                                          |
| `perfil_id`          | `text`        | `NOT NULL`                                                                                                                                                                                                                                                    |
| `perfil_versao`      | `integer`     | `NOT NULL`; versão usada no cálculo (prova da regra aplicada)                                                                                                                                                                                                 |
| `origem_operacao_id` | `text`        | FK → `operacao(id)`; nulo só para `mensalidade` ou quando `origem_boleto_id` está preenchido                                                                                                                                                                  |
| `origem_boleto_id`   | `text`        | nulo; boleto emitido que gerou a tarifa (SDD-07, `boleto-emitido` não tem operação de dinheiro); `CHECK (origem_operacao_id IS NOT NULL OR servico = 'mensalidade' OR origem_boleto_id IS NOT NULL)`; coluna criada pela migração do SDD-07 (`0007_cobranca`) |
| `data_contabil`      | `date`        | `NOT NULL`                                                                                                                                                                                                                                                    |
| `criada_em`          | `timestamptz` | `NOT NULL DEFAULT now()`                                                                                                                                                                                                                                      |

UQ (`conta_id`, `servico`, `competencia`, `ordem_no_mes`): rede de segurança da contagem de gratuidades e garantia de **uma mensalidade por competência**. Índices: (`parceiro_id`, `criada_em`); (`conta_id`, `competencia`); (`origem_operacao_id`).

#### `core.tarifa_baixa`

O que aconteceu com uma tarifa de valor maior que zero. Só `INSERT`.

| Coluna        | Tipo          | Regra                                                                                            |
| ------------- | ------------- | ------------------------------------------------------------------------------------------------ |
| `tarifa_id`   | `text`        | PK, FK → `tarifa(id)` (uma baixa por tarifa)                                                     |
| `parceiro_id` | `text`        | `NOT NULL`                                                                                       |
| `tipo`        | `text`        | `NOT NULL`, `CHECK (tipo IN ('cobrada','isentada'))`                                             |
| `operacao_id` | `text`        | FK → `operacao(id)`; `CHECK ((tipo = 'cobrada') = (operacao_id IS NOT NULL))`                    |
| `motivo`      | `text`        | `CHECK (tipo = 'cobrada' OR motivo IS NOT NULL)`                                                 |
| `ator_tipo`   | `text`        | `NOT NULL` (`sistema` na cobrança e na isenção automática da C-20; `operador` na isenção manual) |
| `ator_id`     | `text`        | `NOT NULL`                                                                                       |
| `quando`      | `timestamptz` | `NOT NULL DEFAULT now()`                                                                         |

**Situação de uma tarifa** (derivada): `gratuita` se `valor_centavos = 0`; `pendente` se valor > 0 e sem baixa; `cobrada` ou `isentada` conforme a baixa. "Tarifas pendentes" da tela do Tarifário (handoff 4.4) é a contagem das pendentes.

Isentar uma tarifa **já cobrada** não apaga a baixa: o core grava uma operação `tarifa_devolucao` (crédito na conta, débito na interna) e trilha; a linha de `tarifa_baixa` continua `cobrada` (C-20).

### 3.5 Contas internas novas e tipos de operação

Seguindo as partidas dobradas do SDD-00 (3.3), cada parceiro ganha a conta interna `interna:{parceiro}:tarifas` (contrapartida de toda cobrança e devolução de tarifa). O `operacao.tipo` ganha `tarifa` e `tarifa_devolucao`. Os lançamentos de tarifa usam `canal = 'Tarifa'` (já existe em `canalLancamentoSchema`).

### 3.6 Privilégios do papel `core_app` (acrescenta à tabela 3.4 do SDD-00)

| Tabela                                                                                                                                           | `SELECT` | `INSERT` | `UPDATE`                                                                                          | `DELETE` |
| ------------------------------------------------------------------------------------------------------------------------------------------------ | -------- | -------- | ------------------------------------------------------------------------------------------------- | -------- |
| `bloqueio`, `bloqueio_liberacao`, `perfil_tarifa`, `perfil_tarifa_versao`, `perfil_tarifa_item`, `conta_perfil_tarifa`, `tarifa`, `tarifa_baixa` | sim      | sim      | **não**                                                                                           | **não**  |
| `servico_tarifavel`                                                                                                                              | sim      | não      | não                                                                                               | não      |
| `conta`                                                                                                                                          | sim      | sim      | só `saldo_centavos`, `versao`, `situacao`, `situacao_desde`, `bloqueado_centavos`, `encerrada_em` | **não**  |

Cada tabela nova recebe a política `core_app_tudo` (P3a do SDD-00) até o SDD-01 trocá-la pela de `parceiro_id`.

---

## 4. API do core

Valem as convenções 4.1 do SDD-00: prefixo `/core/v1`, cabeçalhos (`Authorization`, `X-Parceiro`, `X-Ator`, `X-Motivo`, `X-Canal`, `X-Requisicao`, `Idempotency-Key`), corpo até 16 KB, `Cache-Control: no-store`, dinheiro em centavos inteiros, erro em `erroCoreSchema`, toda rota declarada em `rotasCoreV1` e no OpenAPI gerado.

### 4.1 Rotas do IB (token `CORE_TOKEN_BFF`)

Toda rota com `{conta}` confere, nesta ordem: conta existe **no parceiro do `X-Parceiro`** e é `natureza = 'cliente'` (senão `404 conta_inexistente`, R-11); o `X-Ator` é um vínculo ativo dessa conta (C-22, senão o mesmo `404`). Conta `encerrada` só é lida pela retaguarda; no IB devolve o mesmo `404` (C-04).

| Método e rota                                    | Pedido                                        | Resposta 2xx                                           | Erros (seção 7)                                            | Hoje                                                                     |
| ------------------------------------------------ | --------------------------------------------- | ------------------------------------------------------ | ---------------------------------------------------------- | ------------------------------------------------------------------------ |
| `GET /core/v1/contas/{conta}`                    | caminho: `identificadorSchema`                | `200` `contaCoreSchema` + campos novos opcionais (4.3) | 401, 404 `conta_inexistente`                               | `GET /core/contas/{id}`                                                  |
| `GET /core/v1/contas/{conta}/saldo`              | consulta opcional `em` (`z.iso.date()`)       | `200` proposta `saldoCoreSchema`                       | 400, 401, 404                                              | não existe (o BFF tira o saldo de `GET /contas/{id}`)                    |
| `GET /core/v1/contas/{conta}/extrato`            | consulta: proposta `filtrosExtratoCoreSchema` | `200` proposta `paginaExtratoCoreSchema`               | 400 `entrada_invalida`, 401, 404                           | não existe (o BFF filtra e pagina em memória, `apps/bff/src/extrato.ts`) |
| `GET /core/v1/contas/{conta}/lancamentos?de&ate` | consulta: `periodoCoreSchema`                 | `200` `lancamentoCoreSchema[]`                         | 400, 401, 404                                              | existe; **fica só por compatibilidade** até a etapa E3 (10)              |
| `GET /core/v1/contas/{conta}/lancamentos/{id}`   | caminho: `identificadorSchema` duas vezes     | `200` proposta `lancamentoExtratoCoreSchema`           | 401, 404 `conta_inexistente`, 404 `lancamento_inexistente` | não existe (o BFF baixa a lista inteira e procura)                       |
| `GET /core/v1/contas/{conta}/tarifas`            | consulta opcional `competencia` (`aaaa-mm`)   | `200` proposta `tarifasContaCoreSchema`                | 400, 401, 404                                              | não existe (o IB usa dado fixo em `servicos/simulado/tarifas.ts`)        |
| `GET /core/v1/consolidado`                       | nenhum; a pessoa sai do `X-Ator` (C-23)       | `200` proposta `consolidadoCoreSchema`                 | 401                                                        | não existe (o IB usa dado simulado)                                      |

Não há escrita do IB neste SDD: o cliente só **lê** conta, saldo, extrato e tarifas. Débitos e créditos chegam por SDD-04, SDD-05 e cobrança.

### 4.2 Rotas da retaguarda (token `CORE_TOKEN_RETAGUARDA`)

Leitura exige `X-Acesso` ou `X-Motivo` (senão `400 motivo_obrigatorio`; regras do SDD-10) e grava trilha `acesso_dado_cliente` (R-17). Escrita exige `Idempotency-Key` e `X-Ator: operador:<id>` (R-14).

| Método e rota                                         | Pedido                                                                                          | Resposta 2xx                                                                    | Erros                                                                                                         | Hoje                                                |
| ----------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| `GET /core/v1/admin/contas`                           | consulta: proposta `filtrosContasAdminSchema`                                                   | `200` proposta `paginaContasAdminSchema`                                        | 400, 401                                                                                                      | `GET /core/admin/contas` (sem filtro, devolve tudo) |
| `GET /core/v1/admin/contas/{conta}`                   | —                                                                                               | `200` proposta `contaAdminSchema`                                               | 401, 404                                                                                                      | não existe                                          |
| `GET /core/v1/admin/contas/{conta}/extrato`           | igual à rota do IB                                                                              | igual à rota do IB                                                              | igual                                                                                                         | não existe                                          |
| `POST /core/v1/admin/contas`                          | proposta `aberturaContaCoreSchema`                                                              | `201` proposta `contaAdminSchema`                                               | 400, 401, 404 `empresa_inexistente`, 404 `perfil_tarifa_inexistente`, 409 `numero_em_uso`, 409 `chave_em_uso` | não existe (só semente)                             |
| `POST /core/v1/admin/contas/{conta}/situacao`         | proposta `situacaoContaCoreSchema`                                                              | `200` proposta `contaAdminSchema`                                               | 400, 401, 404, 409 `situacao_invalida`, 422 `conta_com_pendencias`, 422 `ativacao_pendente` (C-33)            | não existe                                          |
| `GET /core/v1/admin/contas/{conta}/bloqueios`         | consulta opcional `abertos=true`                                                                | `200` proposta `bloqueioCoreSchema[]`                                           | 401, 404                                                                                                      | não existe                                          |
| `POST /core/v1/admin/contas/{conta}/bloqueios`        | proposta `novoBloqueioCoreSchema`                                                               | `201` proposta `bloqueioCoreSchema`                                             | 400, 401, 404, 409 `chave_em_uso`, 422 `conta_indisponivel`                                                   | não existe                                          |
| `POST /core/v1/admin/bloqueios/{bloqueio}/liberacoes` | proposta `liberacaoBloqueioCoreSchema`                                                          | `201` proposta `bloqueioCoreSchema`                                             | 400, 401, 404 `bloqueio_inexistente`, 409 `bloqueio_encerrado`, 422 `valor_acima_do_bloqueado`                | não existe                                          |
| `GET /core/v1/admin/perfis-tarifa`                    | —                                                                                               | `200` proposta `perfilTarifaCoreSchema[]` (versão vigente e próxima, se houver) | 401                                                                                                           | não existe                                          |
| `POST /core/v1/admin/perfis-tarifa`                   | proposta `novoPerfilTarifaCoreSchema` (nome + primeira versão)                                  | `201` proposta `perfilTarifaCoreSchema`                                         | 400, 401, 409 `nome_em_uso`                                                                                   | não existe                                          |
| `POST /core/v1/admin/perfis-tarifa/{perfil}/versoes`  | proposta `novaVersaoPerfilTarifaCoreSchema`                                                     | `201` proposta `perfilTarifaCoreSchema`                                         | 400, 401, 404, 409 `conflito_versao`, 422 `vigencia_invalida`                                                 | não existe                                          |
| `POST /core/v1/admin/contas/{conta}/perfil-tarifa`    | proposta `trocaPerfilTarifaCoreSchema`                                                          | `200` proposta `contaAdminSchema`                                               | 400, 401, 404, 409 `conflito_versao`, 422 `vigencia_invalida`, 422 `conta_indisponivel`                       | não existe                                          |
| `GET /core/v1/admin/contas/{conta}/tarifas`           | consulta: `situacao` (`pendente`, `cobrada`, `isentada`, `gratuita`) e `competencia`, opcionais | `200` proposta `tarifaCoreSchema[]`                                             | 400, 401, 404                                                                                                 | não existe                                          |
| `POST /core/v1/admin/tarifas/{tarifa}/isencao`        | proposta `isencaoTarifaCoreSchema`                                                              | `201` proposta `tarifaCoreSchema`                                               | 400, 401, 404 `tarifa_inexistente`, 409 `tarifa_ja_isentada`, 422 `tarifa_gratuita`                           | não existe                                          |

O ajuste de saldo (`POST /core/v1/admin/ajustes`) e o estorno continuam como no SDD-00, com uma diferença: débito respeita o **disponível** (C-08).

### 4.3 Propostas de contrato (não editar o pacote neste cartão)

Arquivo novo proposto: `packages/contratos/src/core-extrato.ts` (o arquiteto cria num cartão próprio, como a F0 do SDD-00). Usa `centavosSchema`, `centavosPositivosSchema`, `chaveIdempotenciaSchema` e `operacaoCoreSchema` propostos no SDD-00 4.3.

```ts
// Situação e modelo da conta (3.1).
// 'em_abertura': Ajuste 01 (P101-PO-AJUSTE-01-ATIVACAO-CONTA), regra C-33.
export const situacaoContaSchema = z.enum(['em_abertura', 'ativa', 'bloqueada', 'encerrada'])
export const modeloContaSchema = z.enum(['movimento', 'escrow'])

// Saldo (3.1). disponivelCentavos = saldoCentavos - bloqueadoCentavos.
export const saldoCoreSchema = z.object({
  conta: identificadorSchema,
  saldoCentavos: centavosSchema.nonnegative(),
  bloqueadoCentavos: centavosSchema.nonnegative(),
  disponivelCentavos: centavosSchema.nonnegative(),
  em: z.iso.date().nullable(), // null = agora; data = saldoCentavos no fim daquele dia; bloqueado e disponível são sempre os de agora (C-07)
  versao: z.int().nonnegative(), // conta.versao no momento da leitura
})

// Lançamento como aparece no extrato: o lancamentoCoreSchema de hoje + os opcionais
// que o SDD-00 propôs, aqui obrigatórios.
export const lancamentoExtratoCoreSchema = lancamentoCoreSchema.extend({
  operacao: identificadorSchema,
  dataContabil: z.iso.date(),
  saldoAposCentavos: centavosSchema.nonnegative(),
  efetivadoEm: z.iso.datetime({ offset: true }),
})

// Filtros do extrato (o que o BFF recebe em listarLancamentosSchema, já em centavos).
export const filtrosExtratoCoreSchema = z
  .strictObject({
    de: z.iso.date().optional(),
    ate: z.iso.date().optional(),
    canais: z.array(canalLancamentoSchema).max(canalLancamentoSchema.options.length).optional(),
    tipo: textoSchema.optional(),
    movimento: z.enum(['tudo', 'entradas', 'saidas']).optional(),
    minCentavos: centavosSchema.nonnegative().optional(),
    maxCentavos: centavosSchema.nonnegative().optional(),
    q: z.string().trim().min(1).max(100).optional(),
    pagina: z.int().positive().optional(),
    tamanho: z.int().positive().max(100).optional(),
  })
  .refine(({ de, ate }) => !de || !ate || de <= ate, { path: ['ate'] })
  .refine(
    ({ minCentavos, maxCentavos }) =>
      minCentavos === undefined || maxCentavos === undefined || minCentavos <= maxCentavos,
    { path: ['maxCentavos'] },
  )
// Período máximo e padrão: C-11 e D3-07.

export const paginaExtratoCoreSchema = z.object({
  itens: z.array(lancamentoExtratoCoreSchema),
  total: z.int().nonnegative(),
  pagina: z.int().positive(),
  tamanho: z.int().positive(),
  de: z.iso.date(), // período efetivo (com o padrão aplicado)
  ate: z.iso.date(),
  entradasCentavos: centavosSchema.nonnegative(), // soma do conjunto filtrado inteiro, não só da página
  saidasCentavos: centavosSchema.nonnegative(),
  saldoInicialCentavos: centavosSchema.nonnegative(), // saldo no fim do dia anterior a `de`
  saldoFinalCentavos: centavosSchema.nonnegative(), // saldo no fim do dia `ate`
})

// Bloqueio (3.2 e 3.3).
export const tipoBloqueioSchema = z.enum(['judicial', 'administrativo', 'garantia', 'cautelar_pix']) // cautelar_pix: SDD-05, só o core cria (MED)
export const novoBloqueioCoreSchema = z.strictObject({
  tipo: tipoBloqueioSchema,
  valorCentavos: centavosPositivosSchema,
  referencia: identificadorSchema.optional(),
  motivo: textoSchema,
})
export const liberacaoBloqueioCoreSchema = z.strictObject({
  valorCentavos: centavosPositivosSchema.optional(), // ausente = libera todo o restante
  motivo: textoSchema,
})
export const bloqueioCoreSchema = z.object({
  id: identificadorSchema,
  conta: identificadorSchema,
  tipo: tipoBloqueioSchema,
  valorSolicitadoCentavos: centavosPositivosSchema,
  valorBloqueadoCentavos: centavosSchema.nonnegative(),
  restanteCentavos: centavosSchema.nonnegative(),
  referencia: identificadorSchema.nullable(),
  criadoEm: z.iso.datetime({ offset: true }),
  liberacoes: z.array(
    z.object({
      valorCentavos: centavosPositivosSchema,
      motivo: textoSchema,
      criadoEm: z.iso.datetime({ offset: true }),
    }),
  ),
})

// Conta na retaguarda e mudanças de situação.
export const contaAdminSchema = contaCoreSchema.extend({
  parceiro: identificadorSchema,
  empresa: identificadorSchema,
  modelo: modeloContaSchema,
  categoria: textoSchema.nullable(),
  situacao: situacaoContaSchema,
  situacaoDesde: z.iso.datetime({ offset: true }),
  bloqueadoCentavos: centavosSchema.nonnegative(),
  abertaEm: z.iso.date(),
  encerradaEm: z.iso.date().nullable(),
  perfilTarifa: identificadorSchema,
  tarifasPendentes: z.int().nonnegative(),
})
export const aberturaContaCoreSchema = z.strictObject({
  empresa: identificadorSchema,
  titular: textoSchema,
  modelo: modeloContaSchema.default('movimento'),
  categoria: textoSchema.optional(),
  perfilTarifa: identificadorSchema.optional(), // ausente = tarifas.perfilPadrao da configuração do parceiro
  agencia: identificadorSchema.optional(), // ausente = banco.agenciaPadrao
  numero: identificadorSchema.optional(), // ausente = o core gera (D3-11)
})
export const situacaoContaCoreSchema = z.strictObject({
  situacao: situacaoContaSchema,
  motivo: textoSchema,
})
export const filtrosContasAdminSchema = z.strictObject({
  parceiro: identificadorSchema.optional(), // X3: coluna e filtro de Parceiro
  situacao: situacaoContaSchema.optional(),
  modelo: modeloContaSchema.optional(),
  busca: z.string().trim().min(1).max(100).optional(), // titular, número
  pagina: z.int().positive().optional(),
  tamanho: z.int().positive().max(200).optional(),
})
export const paginaContasAdminSchema = paginaSchema(contaAdminSchema)

// Tarifário (3.4).
export const itemTarifaCoreSchema = z.strictObject({
  servico: z.string().regex(/^[a-z0-9-]{1,50}$/),
  valorCentavos: centavosSchema.nonnegative(),
  gratuitasMes: z.int().nonnegative(),
})
export const versaoPerfilTarifaSchema = z.strictObject({
  pacoteNome: textoSchema,
  mensalidadeCentavos: centavosSchema.nonnegative(),
  inclui: z.array(textoSchema).max(30),
  itens: z.array(itemTarifaCoreSchema).max(100), // sem serviço repetido (refine)
  vigenteDesde: z.iso.date(),
})
export const novoPerfilTarifaCoreSchema = z.strictObject({
  nome: textoSchema,
  versao: versaoPerfilTarifaSchema,
  motivo: textoSchema,
})
export const novaVersaoPerfilTarifaCoreSchema = z.strictObject({
  versaoAtual: z.int().positive(), // trava otimista (SDD-00 6.3)
  versao: versaoPerfilTarifaSchema,
  motivo: textoSchema,
})
export const perfilTarifaCoreSchema = z.object({
  id: identificadorSchema,
  nome: textoSchema,
  versaoVigente: versaoPerfilTarifaSchema.extend({ versao: z.int().positive() }),
  proximaVersao: versaoPerfilTarifaSchema.extend({ versao: z.int().positive() }).nullable(),
})
export const trocaPerfilTarifaCoreSchema = z.strictObject({
  perfil: identificadorSchema,
  desde: z.iso.date(), // C-16
  motivo: textoSchema,
})
export const situacaoTarifaSchema = z.enum(['gratuita', 'pendente', 'cobrada', 'isentada'])
export const tarifaCoreSchema = z.object({
  id: identificadorSchema,
  conta: identificadorSchema,
  servico: identificadorSchema,
  nomeServico: textoSchema,
  competencia: z.string().regex(/^\d{4}-\d{2}$/),
  ordemNoMes: z.int().positive(),
  valorCentavos: centavosSchema.nonnegative(),
  situacao: situacaoTarifaSchema,
  dataContabil: z.iso.date(),
  operacaoOrigem: identificadorSchema.nullable(),
  operacaoCobranca: identificadorSchema.nullable(),
})
export const isencaoTarifaCoreSchema = z.strictObject({ motivo: textoSchema })

// O que o IB lê em Tarifas (o BFF converte para tarifasContaSchema, em reais).
export const tarifasContaCoreSchema = z.object({
  perfil: identificadorSchema,
  pacote: z.object({
    nome: textoSchema,
    mensalidadeCentavos: centavosSchema.nonnegative(),
    inclui: z.array(textoSchema),
  }),
  avulsas: z.array(
    z.object({
      id: identificadorSchema, // o codigo do serviço
      servico: textoSchema,
      valorCentavos: centavosSchema.nonnegative(),
      gratuitas: z.int().nonnegative(),
      usadasNoMes: z.int().nonnegative(),
    }),
  ),
  competencia: z.string().regex(/^\d{4}-\d{2}$/),
  cobradasNoMesCentavos: centavosSchema.nonnegative(),
  pendentesCentavos: centavosSchema.nonnegative(),
})

// Multicontas (C-23 a C-25). A pessoa sai do X-Ator; nada de usuario no pedido.
export const consolidadoCoreSchema = z.object({
  dataContabil: z.iso.date(),
  contas: z.array(
    z.object({
      conta: identificadorSchema,
      agencia: identificadorSchema,
      numero: identificadorSchema,
      titular: textoSchema,
      cnpjMascarado: z.string().regex(/^\d{2}\.\*{3}\.\*{3}\/\*{4}-\d{2}$/),
      situacao: situacaoContaSchema,
      saldoCentavos: centavosSchema.nonnegative(),
      bloqueadoCentavos: centavosSchema.nonnegative(),
      disponivelCentavos: centavosSchema.nonnegative(),
      entradasDiaCentavos: centavosSchema.nonnegative(),
      saidasDiaCentavos: centavosSchema.nonnegative(),
    }),
  ),
})
```

Mudanças propostas em schemas que **já existem**:

| Schema                                    | Mudança                                                                                                                                                                                                     | Quebra?                                                                                                          |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `contaCoreSchema`                         | campos opcionais `situacao`, `bloqueadoCentavos`, `disponivelCentavos`, `categoria`                                                                                                                         | não (opcionais)                                                                                                  |
| `configuracaoParceiroSchema` (SDD-00 4.3) | campo `tarifas: { perfilPadrao: identificadorSchema, diaCobrancaMensalidade: z.int().min(1).max(28) }` com padrão. `produtos` não ganha `tarifas`: a tela de Tarifas é só leitura e existe em todo parceiro | não (campo novo com padrão; versão do schema sobe, SDD-00 seção 8)                                               |
| `operacaoCoreSchema.tipo` (SDD-00 4.3)    | acrescenta `tarifa` e `tarifa_devolucao`                                                                                                                                                                    | não para quem envia; quem faz `switch` exaustivo no tipo precisa tratar os dois                                  |
| `tarifasContaSchema` (IB)                 | campos opcionais `competencia`, `cobradasNoMes`, `pendentes` (reais) e, em cada avulsa, `usadasNoMes`                                                                                                       | não (opcionais)                                                                                                  |
| `contaConsolidadaSchema` (IB)             | campo opcional `bloqueado` (reais)                                                                                                                                                                          | não                                                                                                              |
| `MulticontasServico.consolidado` (IB)     | o parâmetro `usuario` sai: o BFF usa a pessoa da sessão (ADR-001 4.3)                                                                                                                                       | **sim** para o front: a assinatura muda. Plano: o BFF aceita e ignora `usuario` na E3; o front tira depois da E3 |
| `lancamentoSchema` (IB)                   | campos opcionais `saldoApos` e `operacao`                                                                                                                                                                   | não                                                                                                              |
| `paginaLancamentosSchema` (IB)            | campos opcionais `saldoInicial` e `saldoFinal`                                                                                                                                                              | não                                                                                                              |

---

## 5. Regras e invariantes

Numeradas como **C-NN** (contas) para não colidir com R-01 a R-23 do SDD-00, que continuam valendo.

**Situação da conta**

- **C-01.** Situações: `em_abertura` (proposta salva pela Sinergia, ainda **sem movimentação real**: não aceita lançamento nenhum, nem crédito nem débito; C-33), `ativa` (movimenta), `bloqueada` (aceita **crédito**, recusa **débito** pedido pelo cliente ou pela retaguarda, exceto cobrança de tarifa, C-19; ver D3-02), `encerrada` (não aceita lançamento nenhum). Lançar em conta fora do permitido: `422 conta_indisponivel` (R-12 do SDD-00 fica refinada por esta regra).
- **C-02.** Transições permitidas: `em_abertura → ativa` (só com a C-33 cumprida), `em_abertura → encerrada` (desistência da abertura), `ativa → bloqueada`, `bloqueada → ativa`, `ativa → encerrada`, `bloqueada → encerrada`. **`encerrada` é final**: pedido de sair dela é `409 situacao_invalida`. Pedir a situação em que a conta já está também é `409 situacao_invalida` (evita trilha vazia).
- **C-03.** Encerrar exige, com a conta travada: saldo 0, bloqueado 0, nenhuma tarifa pendente e nenhum agendamento futuro (consulta ao módulo do SDD-04; até ele existir, a condição é verdadeira). Faltando qualquer uma: `422 conta_com_pendencias`, com `detalhes` dizendo quais (`saldo`, `bloqueio`, `tarifa_pendente`, `agendamento`), sem valores.
- **C-04.** Conta `encerrada` continua legível para sempre (extrato, saldo 0, tarifas) **na retaguarda**: nada é apagado (P4). No IB ela não é lida: toda rota do IB com `{conta}` de uma conta `encerrada` devolve `404 conta_inexistente`, a conta não aparece na lista de contas e fica fora do consolidado (C-23 a C-25); por isso a C-22 nunca aceita o vínculo de conta encerrada no IB. Segue a recomendação da D3-03; se o Tide escolher a alternativa da D3-03, esta regra, a C-22 e o TC-07 mudam juntos.
- **C-05.** Empresa suspensa (Q14.11) não muda a situação da conta: o bloqueio é no login e no BFF (SDD-01). O core recusa as rotas do IB para contas de empresa suspensa com `404 conta_inexistente` (mesmo corpo de conta inexistente) e continua atendendo a retaguarda.

**Saldo**

- **C-06.** `disponível = saldo − bloqueado`. O core nunca grava o disponível; sempre calcula na leitura.
- **C-07.** Saldo numa data `d` (`GET /saldo?em=d` e saldo inicial e final do extrato) é o `saldo_apos_centavos` do último lançamento da conta com `data_contabil <= d`, ou 0 se não houver. Bloqueio não tem histórico de saldo por data nesta versão: com `em`, `bloqueadoCentavos` e `disponivelCentavos` vêm do momento da leitura. `em` no futuro: `400 entrada_invalida`.
- **C-08.** Todo **débito** em conta de cliente (transferência, Pix, ajuste a débito, estorno que debita, cobrança de tarifa) exige `valor <= disponível`, conferido com a conta travada. Falta: `422 saldo_insuficiente` (mesmo código de hoje; a mensagem não diz que há bloqueio). Isto substitui o "saldo nunca negativo" do R-09 pelo mais forte "nunca abaixo do bloqueado", que o implica.
- **C-09.** O saldo que o IB mostra como "saldo" no contrato de hoje (`contaBancariaSchema.saldo`, `saldoSchema.saldo`) continua sendo o **contábil** até a D3-01 ser respondida; o disponível e o bloqueado vão em campos novos.

**Extrato**

- **C-10.** O extrato do core lista só **lançamentos efetivados** da conta. Lançamento futuro e agendamento cancelado são do SDD-04; o BFF junta as duas listas quando o filtro pede `futuros` ou `status = futuro | cancelado`.
- **C-11.** Período: filtra por `data_contabil` (que é o `data` do contrato). Sem `de` nem `ate`: os últimos 30 dias até hoje. Só `de`: até hoje. Só `ate`: 30 dias antes de `ate`. Período maior que 366 dias: `400 entrada_invalida` com `detalhes[0].campo = 'de'`. `ate` no futuro é trocado por hoje (não é erro). Padrões e limite: D3-07.
- **C-12.** Ordem: do mais recente para o mais antigo por `versao_conta` desc, que é a ordem de efetivação na conta, total e estável. Duas consultas iguais sem lançamento novo no meio devolvem as mesmas páginas.
- **C-13.** Filtros, todos combinados com "e": `canais` (qualquer um da lista); `tipo` (igual, sem diferenciar maiúsculas); `movimento = entradas` (`valor > 0`), `saidas` (`valor < 0`), `tudo` ou ausente (os dois); `minCentavos` e `maxCentavos` sobre o **valor absoluto**, com as pontas incluídas; `q` procura, sem acento e sem diferenciar maiúsculas, em `tipo` e `contraparte` (igual ao BFF de hoje), como "contém".
- **C-14.** Paginação: `pagina` padrão 1, `tamanho` padrão 20, máximo 100 (igual a `filtrosPaginaSchema`). `total`, `entradasCentavos` e `saidasCentavos` são do conjunto filtrado inteiro, não só da página (igual ao BFF de hoje). Página além da última devolve `itens: []` com o `total` certo (não é erro). `saldoInicialCentavos` e `saldoFinalCentavos` são da **conta** no período, sem os outros filtros.

**Tarifas**

- **C-15.** Uma versão nova de perfil de tarifa vale a partir de `vigenteDesde`, que tem de ser **depois de hoje** (data contábil do parceiro); senão `422 vigencia_invalida`. Não se muda tarifa com efeito no passado nem no dia corrente. Antecedência mínima para aumento: D3-08.
- **C-16.** A troca de perfil de uma conta vale a partir de `desde`, também depois de hoje. Mudança no meio do mês: os usos a partir de `desde` seguem o perfil novo, e a contagem de gratuidades **continua** na competência (a cota não recomeça; o perfil novo diz só o limite).
- **C-17.** Quando um módulo efetiva uma operação tarifável, ele chama, **na mesma transação e com a conta travada**, `registrarUso(tx, { conta, servico, origemOperacao })` (ou `origemBoleto` no lugar de `origemOperacao`, para a tarifa de boleto emitido do SDD-07; alinhamento de 19/12). A função: acha o perfil vigente da conta e a versão vigente dele na data contábil; se o serviço não está na versão, não grava nada; senão conta os usos do serviço na competência (`ordem = quantidade + 1`), marca `gratuita` se `ordem <= gratuitas_mes`, e grava a linha em `core.tarifa` com o valor da versão (0 se gratuita).
- **C-18.** A **cobrança** de tarifa não acontece na transação do cliente: a linha de `core.tarifa` nasce pendente e o **cobrador** (tarefa do core, a cada minuto) cobra. Assim a transferência do cliente não trava a conta interna de tarifas e nunca falha por causa da tarifa. O cobrador, por conta, em ordem de `criada_em` (a mais antiga primeiro): trava a conta e `interna:{parceiro}:tarifas` (em ordem de id, SDD-00 6.1); se `valor <= disponível`, grava a operação `tarifa` (−valor na conta, +valor na interna, `canal = 'Tarifa'`, `tipo = 'Tarifa ' + nome do serviço`, `contraparte` = nome do parceiro, `descricao` = nome do serviço e competência) e a baixa `cobrada`; se não, **para naquela conta** (fila estrita: a mais antiga primeiro) e tenta no próximo ciclo. Ver D3-06 sobre cobrar em parte.
- **C-19.** Conta `bloqueada` ainda paga tarifa (é débito do banco, não do cliente), sempre dentro do disponível. Conta `encerrada` não gera uso nem mensalidade, e o cobrador ignora tarifa dela (que não deveria existir, C-03).
- **C-20.** Isentar: tarifa **pendente** ganha baixa `isentada` com motivo. Tarifa **cobrada** ganha uma operação `tarifa_devolucao` (+valor na conta, −valor na interna) e a resposta mostra a situação `isentada`; a baixa `cobrada` original fica (P4), e a situação derivada passa a considerar a devolução (`tarifa_id` na `operacao.pedido` da devolução; uma devolução só por tarifa, com UQ parcial em `operacao` sobre `pedido->>'tarifa'` onde `tipo = 'tarifa_devolucao'`). Isentar tarifa gratuita: `422 tarifa_gratuita`; isentar de novo: `409 tarifa_ja_isentada`. **Isenção automática (alinhamento de 19/12, SDD-05 R5-26):** quando a operação que gerou a tarifa é rejeitada ou devolvida pelo próprio sistema (por exemplo, Pix rejeitado pelo SPI), o módulo dono isenta na mesma transação da rejeição, com ator `sistema` e motivo fixo `"Operação rejeitada: <id>"`; a regra de pendente e cobrada acima vale igual.
- **C-17a.** `tarifaPrevista(conta, servico)` (alinhamento de 19/12, pedido do SDD-05): função **só de leitura**, sem trava, que devolve `{ valorCentavos, gratuita, ordem }` que o próximo `registrarUso` gravaria agora (mesmo perfil, versão e contagem da C-17, contando as linhas com `origem_operacao_id` e com `origem_boleto_id`). Serve para mostrar a tarifa antes de confirmar; o valor gravado é sempre o da C-17 na efetivação.
- **C-21.** Mensalidade: no dia `diaCobrancaMensalidade` da configuração do parceiro (padrão 1), a tarefa diária grava, para toda conta `ativa` ou `bloqueada` aberta antes do início da competência, uma linha `servico = 'mensalidade'`, `ordem_no_mes = 1`, com `mensalidade_centavos` da versão vigente no dia; a UQ garante uma por competência mesmo se a tarefa rodar duas vezes. Mensalidade 0 grava linha gratuita. Pró-rata e mês de abertura: D3-06.

**Acesso e Multicontas**

- **C-22.** Rota do IB com `{conta}`: o `X-Ator` (`vinculo:<id>`) tem de ser vínculo **ativo** da pessoa naquela conta, no mesmo parceiro, e a conta não pode estar `encerrada` (C-04); senão `404 conta_inexistente` (não revela se a conta existe, RN-05). A permissão da caixa (Extrato, Tarifas) é conferida no BFF (SDD-02); o core confere o vínculo.
- **C-23.** `GET /consolidado`: o core acha a pessoa do vínculo do `X-Ator` e lista as contas **do mesmo parceiro** em que ela tem vínculo **ativo** (vínculo bloqueado fica de fora, RN-12), de empresa **não suspensa** (Q14.11), que não estejam `encerrada` (C-04), em que ela tem `extrato.visualizar` (`pode()` do SDD-02, ADR-001 4.3). Contas de outros parceiros nunca aparecem (Q14.5).
- **C-24.** No consolidado, `entradasDiaCentavos` e `saidasDiaCentavos` são as somas dos lançamentos com `data_contabil` = hoje no fuso do parceiro. O CNPJ vem **mascarado pelo core** (só os 2 primeiros e os 2 últimos dígitos, como o contrato do IB pede): o número inteiro não sai do core nesta rota. "Agendado" e "próximos dias" são do SDD-04; até lá o BFF preenche zero.
- **C-25.** O acesso à tela Multicontas é **só do Master** na conta da sessão (RN-40, até a Q14.15). O BFF confere; o core não sabe qual é a "conta da sessão" além do `X-Ator`.

**Bloqueio de saldo**

- **C-26.** Bloquear: com a conta travada, `valor_bloqueado = min(valorSolicitado, disponível)`; grava o bloqueio e soma em `conta.bloqueado_centavos`. Se o disponível for 0, grava com `valor_bloqueado = 0` (a ordem fica registrada) e a resposta mostra `valorBloqueadoCentavos: 0`. O que faltou **não** é bloqueado depois automaticamente (D3-05).
- **C-27.** Só se bloqueia em conta `ativa` ou `bloqueada`; conta `encerrada` (ou `em_abertura`, que não tem saldo, C-33): `422 conta_indisponivel`.
- **C-28.** Liberar: com a conta travada, `valor` (ou o restante, se ausente) tem de ser `<= restante` do bloqueio (`422 valor_acima_do_bloqueado`); bloqueio com restante 0: `409 bloqueio_encerrado`. Subtrai de `conta.bloqueado_centavos`.
- **C-29.** Invariante: para toda conta, `bloqueado_centavos = soma(valor_bloqueado_centavos) − soma(liberações)` dos seus bloqueios, e `0 <= bloqueado_centavos <= saldo_centavos`. A conferência diária do SDD-00 (9.3, item 4) passa a conferir também esta.
- **C-30.** Bloqueio é dado da conta e não de outro parceiro: `{bloqueio}` de outro parceiro é `404 bloqueio_inexistente`.

**Abertura**

- **C-31.** Abrir: a empresa tem de existir no parceiro (`404 empresa_inexistente`); o perfil de tarifa informado, ou o `perfilPadrao` da configuração, tem de existir no parceiro e ter versão vigente hoje (`404 perfil_tarifa_inexistente`). Na mesma transação: `conta` (`situacao = 'em_abertura'`, conforme a C-33; `aberta_em` = hoje, saldo 0, versão 0), `conta_perfil_tarifa` com `desde` = hoje (exceção a C-16: na abertura vale no próprio dia), idempotência e trilha. Número: D3-11; número repetido na agência: `409 numero_em_uso`.

**Condições para movimentar a conta PJ (Ajuste 01, decisão do Tide de 19/12/2026; cartão P101-PO-AJUSTE-01-ATIVACAO-CONTA; histórias H19.3 e H14.2)**

- **C-33.** Toda conta de cliente aberta pela retaguarda nasce `em_abertura` e **não movimenta dinheiro de verdade** enquanto estiver assim: nenhum lançamento (crédito, débito, tarifa, mensalidade, bloqueio) é aceito (`422 conta_indisponivel`). Ela só passa a `ativa` por um pedido da retaguarda (`POST /admin/contas/{conta}/situacao` com `ativa`), e o core, com a conta travada, confere a R-35 do SDD-01: empresa titular com a validação concluída **e** pelo menos um Master válido com poderes confirmados **para esta conta**. Faltando qualquer uma: `422 ativacao_pendente`, com `detalhes` dizendo o que falta (`validacao_empresa`, `poderes_master`), e a situação não muda. Parceiro ativo e habilitado não supre a validação da empresa. A conta não passa a `ativa` sozinha quando as condições se cumprem: alguém da Sinergia pede; quem pode pedir é dúvida para o Tide (D-15 do SDD-01).
- **C-34.** Conta `em_abertura` pode ser **salva e editada** pela retaguarda com dados incompletos (validação pendente, Master sem poderes confirmados): é assim que a Sinergia guarda uma proposta que ainda não terminou (R-36 do SDD-01). No IB ela não está disponível: não aparece como conta que se possa escolher (SDD-01, R-18 e R-19, "conta não ativa") e não entra no consolidado. Na retaguarda, a lista de contas mostra a situação "Em abertura" e o que falta.
- **C-35.** Contas `ativa` da semente de demonstração (10.1) usam validações marcadas com dados fictícios (R-37 do SDD-01). Isso **não é prova de validação real** e nenhum importador leva essas marcações para outro ambiente.

**Campos base da abertura da conta PJ (Ajuste 18, cartão P118-PO-AJUSTE-18-CAMPOS-BASE)**

- **C-36.** O que a abertura exige, por momento. Classes e natureza como no SDD-01, 3.3.1: **Rascunho** = salvar a proposta (conta `em_abertura`, C-34); **Ativação** = passar a `ativa` (C-33); **Condicional**; **Gerado** = o core decide pela regra, o operador não declara livremente. Nenhum item está declarado obrigatório por norma: depende de quem provê a conta e do tipo de conta (SDD-01, 3.3.3 e D-18). Os itens da empresa titular, do Master e dos representantes estão no SDD-01, 3.3.1; aqui só a conta.

  | Item do pedido                        | Onde fica                                        | Classe                 | Natureza         | Observação                                                                                                                           |
  | ------------------------------------- | ------------------------------------------------ | ---------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
  | Empresa titular                       | `conta.empresa_id` (campo `empresa` da abertura) | Rascunho               | norma a conferir | **o titular é a empresa**, não o Master                                                                                              |
  | Nome do titular                       | `conta.titular`                                  | Gerado                 | —                | cópia da razão social da empresa na abertura; hoje a proposta de esquema deixa o operador digitar (D3-17)                            |
  | Finalidade da conta                   | **novo**: proposta `conta.finalidade`            | Ativação               | norma a conferir | para que a empresa vai usar a conta; facultativa para salvar a proposta (D3-18)                                                      |
  | Contexto do parceiro                  | `conta.parceiro_id`                              | Gerado                 | —                | vem da empresa (FK composta, SDD-01 3.4); nunca escolhido à parte                                                                    |
  | Modelo                                | `conta.modelo` (`movimento` ou `escrow`)         | Rascunho               | produto          | padrão `movimento`                                                                                                                   |
  | Indicação do Master                   | vínculo `master` (SDD-01, 3.7 e R-24)            | Rascunho               | produto          | vínculo, não representante legal; poderes confirmados são da Ativação (SDD-01, R-35)                                                 |
  | Referências às validações             | SDD-01, 3.3 e 3.7                                | Ativação               | produto          | o core confere na C-33; nunca o documento                                                                                            |
  | Tarifário vigente                     | `conta_perfil_tarifa` (3.4)                      | Gerado                 | —                | perfil padrão do parceiro, ou um perfil **existente** escolhido da lista do parceiro (C-31); o operador nunca digita valor de tarifa |
  | Situação                              | `conta.situacao`, `situacao_desde`               | Gerado                 | —                | nasce `em_abertura`; muda só pelas transições da C-02                                                                                |
  | Identificadores (id, agência, número) | `conta.id`, `agencia`, `numero`                  | Gerado                 | —                | agência padrão do parceiro; número gerado pelo core (D3-11); hoje a proposta de esquema aceita número informado (D3-17)              |
  | Categoria                             | `conta.categoria`                                | Rascunho (facultativo) | produto          | nome comercial; D3-12                                                                                                                |

  Coletar só isso. Documento da empresa ou do Master não entra na conta, na trilha, no log técnico nem em exemplo (8.2; SDD-01, R-09). Este item **não muda** o `aberturaContaCoreSchema` (4.3) até as respostas da D3-17 e da D3-18.

**Dicionário de campos da conta PJ (Ajuste 17, cartão P117-PO-AJUSTE-17-DICIONARIO-EMPRESA-CONTA; E14/H14.2, E19/H19.3)**

Detalha, campo a campo, a lista da C-36. Usa as mesmas colunas do dicionário da empresa titular e do Master inicial (SDD-01, 3.3.4), que é o par deste: **R** = salvar a proposta; **A** = passar a `ativa` (C-33); **C** = só quando aplicável; **G** = gerado pelo core; **Ret** = retaguarda (papel e motivo); **IB** = Master e Operadores da conta; **fixo**, **edita** (com versão e trilha) e **ação** (só por ação própria registrada). A conta **aponta** para a empresa e para o Master; não repete os dados deles. Não muda código nem API.

| Campo                                      | Significado                                                                                          | Tipo                            | Fonte                                                                 | Etapa            | Validação                                                                | Quem vê                      | Mudança                                                 |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------- | ------------------------------- | --------------------------------------------------------------------- | ---------------- | ------------------------------------------------------------------------ | ---------------------------- | ------------------------------------------------------- |
| `id`                                       | código interno da conta                                                                              | texto                           | core                                                                  | G                | —                                                                        | Ret                          | fixo                                                    |
| `empresa_id`                               | empresa titular (SDD-01, 3.3.4)                                                                      | id da empresa                   | operador escolhe a empresa existente ou cria uma nova                 | R                | empresa existe **no mesmo parceiro** (C-31; FK composta)                 | Ret; IB (como razão social)  | fixo                                                    |
| `parceiro_id`                              | contexto do parceiro                                                                                 | id do parceiro                  | core, copiado da empresa                                              | G                | nunca diferente do da empresa                                            | Ret                          | fixo                                                    |
| `titular`                                  | nome do titular no extrato                                                                           | texto                           | core, cópia da razão social no dia da abertura                        | G                | igual à razão social naquele dia; hoje o esquema aceita digitado (D3-17) | Ret; IB                      | fixo (a empresa mudar de nome não muda)                 |
| `modelo`                                   | `movimento` (conta do dia a dia) ou `escrow`                                                         | lista                           | operador                                                              | R                | só os dois valores; padrão `movimento`                                   | Ret; IB                      | fixo (trocar de modelo não está previsto)               |
| Acordo escrow (só `escrow`)                | as condições da conta de garantia                                                                    | ver o dicionário do Ajuste 08   | operador                                                              | R/A              | no dicionário do Ajuste 08                                               | Ret                          | no dicionário do Ajuste 08                              |
| Finalidade (proposta)                      | para que a empresa vai usar a conta                                                                  | lista                           | operador                                                              | A                | lista da D3-18                                                           | Ret                          | edita                                                   |
| `categoria`                                | nome comercial mostrado no IB                                                                        | texto                           | operador                                                              | —                | D3-12                                                                    | Ret; IB                      | edita                                                   |
| Parâmetros aplicáveis                      | regras que valem para a conta (agência padrão, perfil de tarifa padrão, dia da mensalidade, limites) | vêm da configuração do parceiro | core, lendo a configuração vigente do parceiro                        | G                | configuração do parceiro existe e está vigente                           | Ret                          | o que a conta guarda e o que segue o parceiro: D3-A17.1 |
| `agencia`                                  | agência da conta                                                                                     | texto                           | core, a agência padrão do parceiro                                    | G                | regra de geração (D3-11); hoje o esquema aceita informada (4.3)          | Ret; IB                      | fixo                                                    |
| `numero`                                   | número da conta, com dígito                                                                          | texto                           | core, pela regra de geração                                           | G                | único na agência (`409`); formato e dígito: D3-11                        | Ret; IB                      | fixo                                                    |
| Tarifário e versão (`conta_perfil_tarifa`) | perfil de tarifa da conta e versão vigente                                                           | id do perfil; versão            | core: o padrão do parceiro, ou um perfil existente escolhido da lista | G                | perfil do parceiro com versão vigente hoje (C-31); nunca valor digitado  | Ret; IB (Tarifas)            | ação (troca de perfil, C-16)                            |
| `situacao`, `situacao_desde`               | em abertura, ativa, bloqueada, encerrada                                                             | lista; data e hora              | core                                                                  | G                | nasce `em_abertura`; transições da C-02; `ativa` só com a C-33           | Ret; IB (efeito na escolha)  | ação (`/situacao`)                                      |
| `aberta_em`                                | data de abertura                                                                                     | data contábil                   | core, o dia em que a proposta é gravada                               | G                | data do parceiro (fuso)                                                  | Ret; IB                      | fixo                                                    |
| `encerrada_em`                             | data de encerramento                                                                                 | data                            | core                                                                  | G                | só com `encerrada`                                                       | Ret                          | ação                                                    |
| Saldo, bloqueado, disponível               | dinheiro da conta (3.1)                                                                              | centavos                        | core, pelos lançamentos                                               | G                | começa em 0; nunca vem de formulário                                     | Ret; IB (conforme permissão) | só por lançamento                                       |
| Master inicial                             | quem administra os acessos                                                                           | vínculo (SDD-01, 3.3.4)         | operador indica a pessoa                                              | R (SDD-01, D-16) | mínimo de um Master (SDD-01, R-24)                                       | Ret; IB                      | ação                                                    |
| `versao`, `criado_em`                      | controle de edição                                                                                   | número; data e hora             | core                                                                  | G                | —                                                                        | Ret                          | core                                                    |

**O que nunca vem do formulário.** Saldo (e bloqueado e disponível), situação e protocolo não são dados que o operador informa: o saldo nasce 0 e só muda por lançamento; a situação nasce `em_abertura` e só muda pela C-02 e pela C-33; o protocolo, quando a abertura passar por uma solicitação de aprovação (SDD-08), é gerado pelo core. Se vierem no pedido, o core recusa (`400 entrada_invalida`, pelos esquemas estritos).

**Escrow.** Os campos do acordo de uma conta `escrow` (depositante, beneficiário, condição, modelo e versão do modelo) estão no dicionário complementar do **Ajuste 08** (cartão P108-PO-AJUSTE-08-ESCROW-ABERTURA, seção "Escrow v1: o acordo da abertura" deste SDD, em integração por outra branch). Este dicionário não os repete.

**O que o `contaCoreSchema` de hoje é.** O esquema que existe no pacote de contratos (`id`, `agencia`, `numero`, `titular`, `saldo`) descreve a **leitura da conta da demonstração**: é o que o IB mostra de uma conta que já existe. **Não é** a lista de dados para abrir uma conta. Para abrir, valem este dicionário e o da empresa titular (SDD-01, 3.3.4).

**Conciliação dos contratos de abertura (SDD-01 e SDD-03).** Hoje os dois SDDs descrevem a abertura de jeitos diferentes:

| Assunto                 | SDD-01 (4.3)                                    | SDD-03 (4.2 e 4.3)                 | Dicionário (este e SDD-01, 3.3.4)                               |
| ----------------------- | ----------------------------------------------- | ---------------------------------- | --------------------------------------------------------------- |
| Rota                    | `POST /admin/empresas/{e}/contas`               | `POST /admin/contas`               | uma só (SDD-01, D-A17.1)                                        |
| Empresa                 | no caminho                                      | campo `empresa` no corpo           | referência à empresa do mesmo parceiro                          |
| Origem do titular       | cópia da razão social na abertura (SDD-01, 3.4) | campo `titular` digitado           | cópia automática (D3-17)                                        |
| Master inicial          | no mesmo pedido (`novaContaSchema`)             | não aparece                        | no mesmo pedido, como vínculo (SDD-01, R-24)                    |
| Agência e número        | não detalhado                                   | opcionais; ausentes, o core gera   | gerados pelo core (D3-11, D3-17)                                |
| Esquema de entrada      | `novaContaSchema`, citado e nunca escrito       | `aberturaContaCoreSchema`, escrito | a ser escrito a partir dos dicionários, num cartão de contratos |
| Erro de número repetido | `409 conta_em_uso`                              | `409 numero_em_uso`                | um nome só                                                      |

Até a resposta da D-A17.1 do SDD-01, nenhum dos dois contratos muda.

**Gerais**

- **C-32.** Toda leitura do IB e da retaguarda passa pelo repositório escopado (R-17); nenhuma consulta de extrato, tarifa ou bloqueio roda sem `parceiro_id` e `conta_id` no `WHERE`.
- **C-33.** Toda escrita deste SDD segue R-14 a R-16 do SDD-00 (chave, ator, tudo na mesma transação, trilha junto).

---

## 6. Concorrência e idempotência

Vale o roteiro 6.1 do SDD-00 (transação `READ COMMITTED`, `SELECT ... FOR UPDATE` em ordem crescente de id, `lock_timeout` 2 s, até 3 repetições em impasse, `503 tente_novamente`). O que este SDD acrescenta:

| Operação                   | Contas travadas (em ordem de id)                                         | Escopo da idempotência                                      | Observação                                                                                                                               |
| -------------------------- | ------------------------------------------------------------------------ | ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Abrir conta                | nenhuma (conta nova); a UQ de número resolve a corrida                   | `admin.contas.abrir`                                        | número repetido entre duas aberturas simultâneas: a segunda leva `409 numero_em_uso`                                                     |
| Mudar situação             | a conta                                                                  | `admin.contas.situacao`                                     | encerrar confere C-03 com a trava                                                                                                        |
| Bloquear                   | a conta                                                                  | `admin.bloqueios.criar`                                     | o `min(solicitado, disponível)` é calculado com a trava (C-26)                                                                           |
| Liberar                    | a conta do bloqueio                                                      | `admin.bloqueios.liberar`                                   | duas liberações simultâneas do mesmo bloqueio: a trava da conta as serializa; a segunda vê o restante novo                               |
| Nova versão de perfil      | nenhuma conta; trava otimista `versaoAtual` + PK (`perfil_id`, `versao`) | `admin.perfis_tarifa.versao`                                | igual à configuração do parceiro (SDD-00 6.3)                                                                                            |
| Trocar perfil da conta     | a conta                                                                  | `admin.contas.perfil_tarifa`                                | PK (`conta_id`, `desde`) recusa duas trocas no mesmo dia                                                                                 |
| Isentar tarifa             | a conta (e `interna:{p}:tarifas` se já foi cobrada)                      | `admin.tarifas.isentar`                                     | PK de `tarifa_baixa` e UQ da devolução recusam a segunda                                                                                 |
| `registrarUso` (C-17)      | **já travada** pelo módulo chamador                                      | a do chamador                                               | a contagem `ordem_no_mes` é feita com a conta travada; a UQ (`conta_id`, `servico`, `competencia`, `ordem_no_mes`) é a rede de segurança |
| Cobrador de tarifas (C-18) | a conta e `interna:{p}:tarifas`                                          | não usa HTTP; a PK de `tarifa_baixa` garante cobrar uma vez | uma instância só do cobrador por vez, com `pg_try_advisory_lock` (é trava, não regra; cabe em P1). Lote de até 500 tarifas por ciclo     |
| Mensalidade (C-21)         | nenhuma (só `INSERT` em `tarifa`)                                        | a UQ de `tarifa`                                            | rodar duas vezes no mesmo dia não duplica                                                                                                |

**Leituras não travam** (SDD-00 6.1). O extrato e o saldo leem a fotografia confirmada; para a página e os totais saírem da mesma fotografia, a consulta do extrato roda numa transação `REPEATABLE READ, READ ONLY` (contagem, somas, saldos inicial e final e a página).

**Por que o cobrador e não a cobrança na hora:** se cada TED cobrasse a tarifa na própria transação, toda transferência de todos os clientes do parceiro travaria `interna:{p}:tarifas`, que viraria fila única. Com o cobrador, a transação do cliente só faz `INSERT` em `tarifa` (sem trava nova) e a interna é travada por um processo só. Custo: a tarifa aparece no extrato até um minuto depois. Como reverter: chamar a cobrança dentro de `registrarUso` e apagar o cobrador; as tabelas não mudam.

---

## 7. Erros

Formato e códigos do SDD-00 (seção 7) continuam. Códigos novos deste SDD:

| HTTP | `erro`                      | Mensagem                                              | Quando                                                  | O BFF traduz para           |
| ---- | --------------------------- | ----------------------------------------------------- | ------------------------------------------------------- | --------------------------- |
| 404  | `lancamento_inexistente`    | Lançamento não encontrado.                            | `{id}` não é da conta (ou não existe)                   | `404 nao-encontrado` (hoje) |
| 404  | `empresa_inexistente`       | Empresa não encontrada.                               | C-31                                                    | só retaguarda               |
| 404  | `perfil_tarifa_inexistente` | Perfil de tarifa não encontrado.                      | C-31, troca de perfil                                   | só retaguarda               |
| 404  | `bloqueio_inexistente`      | Bloqueio não encontrado.                              | C-30                                                    | só retaguarda               |
| 404  | `tarifa_inexistente`        | Tarifa não encontrada.                                | isenção de tarifa que não existe ou é de outro parceiro | só retaguarda               |
| 409  | `situacao_invalida`         | A conta não pode passar para esta situação.           | C-02                                                    | só retaguarda               |
| 409  | `numero_em_uso`             | Já existe conta com este número nesta agência.        | C-31                                                    | só retaguarda               |
| 409  | `nome_em_uso`               | Já existe perfil com este nome.                       | perfil novo com nome repetido no parceiro               | só retaguarda               |
| 409  | `bloqueio_encerrado`        | Este bloqueio já foi liberado.                        | C-28                                                    | só retaguarda               |
| 409  | `tarifa_ja_isentada`        | Esta tarifa já foi isentada.                          | C-20                                                    | só retaguarda               |
| 422  | `conta_com_pendencias`      | A conta tem pendências e não pode ser encerrada.      | C-03 (com `detalhes`)                                   | só retaguarda               |
| 422  | `ativacao_pendente`         | A conta ainda não pode movimentar: faltam validações. | C-33 (com `detalhes`; Ajuste 01)                        | só retaguarda               |
| 422  | `valor_acima_do_bloqueado`  | Valor acima do saldo bloqueado.                       | C-28                                                    | só retaguarda               |
| 422  | `vigencia_invalida`         | A nova regra precisa começar depois de hoje.          | C-15, C-16                                              | só retaguarda               |
| 422  | `tarifa_gratuita`           | Esta tarifa não foi cobrada.                          | C-20                                                    | só retaguarda               |

Códigos que **já existem** e ganham uso novo: `422 conta_indisponivel` (C-01, C-27; o BFF dos clientes traduz para `422 limite` com a mensagem "Conta indisponível para movimentação.", fechando o "a confirmar no SDD-03" do SDD-00 7.2); `422 saldo_insuficiente` (C-08, inclusive quando o motivo é o bloqueio, sem dizer isso ao cliente); `409 conflito_versao` (nova versão de perfil, troca de perfil no mesmo dia); `404 conta_inexistente` (C-05, C-22).

`detalhes` de `400 entrada_invalida` no extrato aponta o campo (`de`, `ate`, `maxCentavos`, `q`, `tamanho`), nunca o valor.

---

## 8. Auditoria e log

### 8.1 Ações novas na trilha (`core.trilha`, SDD-00 9.2)

| `acao`                        | Quando                                                           | `alvo_tipo` / `alvo_id` | `antes` / `depois` (só o que mudou)                                                |
| ----------------------------- | ---------------------------------------------------------------- | ----------------------- | ---------------------------------------------------------------------------------- |
| `conta.abrir`                 | C-31                                                             | `conta` / id            | `depois`: empresa, agência, número, modelo, perfil                                 |
| `conta.situacao.alterar`      | C-02                                                             | `conta` / id            | `situacao`                                                                         |
| `bloqueio.criar`              | C-26                                                             | `bloqueio` / id         | `depois`: tipo, solicitado, bloqueado, referência; e `bloqueado_centavos` da conta |
| `bloqueio.liberar`            | C-28                                                             | `bloqueio` / id         | restante e `bloqueado_centavos` da conta                                           |
| `tarifa.perfil.criar`         | perfil novo                                                      | `perfil_tarifa` / id    | `depois`: nome e versão 1                                                          |
| `tarifa.perfil.versionar`     | versão nova                                                      | `perfil_tarifa` / id    | itens e mensalidade que mudaram, `vigente_desde`                                   |
| `conta.perfil_tarifa.alterar` | C-16                                                             | `conta` / id            | perfil, `desde`                                                                    |
| `tarifa.isentar`              | C-20                                                             | `tarifa` / id           | situação                                                                           |
| `operacao.efetivar`           | cobrança e devolução de tarifa (ator `sistema` na cobrança)      | `operacao` / id         | como no SDD-00                                                                     |
| `acesso_dado_cliente`         | toda leitura da retaguarda (contas, extrato, bloqueios, tarifas) | `conta` / id            | sem `antes`/`depois`; com `motivo`                                                 |

O `motivo` de toda ação de operador é obrigatório (Q14.6 d). O motivo da trilha é o do pedido (`motivo` no corpo) para escritas e o `X-Motivo` para leituras.

**Não vai para a trilha:** o uso tarifável registrado por `registrarUso` (a linha de `core.tarifa` já é o registro, ligada à operação de origem, que tem trilha); a leitura do cliente no IB (SDD-00 9.2 e D-04); a mensalidade gerada (é a linha de `tarifa`; a cobrança dela gera `operacao.efetivar`).

### 8.2 Dado sensível

- A `referencia` do bloqueio (número de processo) **é** dado sensível do cliente: vai para a trilha só no `depois` de `bloqueio.criar` e nunca para o log técnico. O IB não recebe a lista de bloqueios nesta versão (só o total), ver D3-04.
- O CNPJ inteiro não sai na rota de consolidado (C-24) nem no log técnico.
- O `q` do extrato (o que a pessoa buscou) não vai para o log técnico (pode ter nome de terceiro); o log grava só que houve busca (`busca: true`).

### 8.3 Log técnico (acrescenta ao SDD-00 9.4)

- Cobrador: uma linha por ciclo, com `cobradas`, `ficaram_pendentes`, `ms`; nível `aviso` se o ciclo passar de 30 s; `erro` se falhar.
- Mensalidade: uma linha por parceiro por dia de cobrança, com a quantidade gerada.
- Extrato: `rota`, `status`, `ms`, `itens`, `total` e quais filtros vieram (só os nomes, não os valores).

---

## 9. Casos de teste

Formato Dado / Quando / Então. "[PG]" = exige Postgres; os outros rodam também no repositório em arquivo (SDD-00 11). Numeração **TC-NN**.

### Situação da conta

- **TC-01.** **Dado** uma conta `ativa` com saldo 0, **quando** a retaguarda pede `encerrada` com motivo, **então** `200`, `situacao = 'encerrada'`, `encerradaEm` = hoje, trilha `conta.situacao.alterar` com o motivo.
- **TC-02.** **Dado** uma conta com saldo 1, **quando** pede encerrar, **então** `422 conta_com_pendencias` com `detalhes` contendo `saldo`, e a situação não muda.
- **TC-03.** **Dado** uma conta com saldo 0 e um bloqueio com restante 0 e uma tarifa pendente de 850, **quando** pede encerrar, **então** `422 conta_com_pendencias` com `detalhes` só com `tarifa_pendente`.
- **TC-04.** **Dado** uma conta `encerrada`, **quando** pede `ativa`, **então** `409 situacao_invalida`.
- **TC-05.** **Dado** uma conta `ativa`, **quando** pede `ativa`, **então** `409 situacao_invalida` e nenhuma linha na trilha.
- **TC-06.** **Dado** uma conta `bloqueada` com saldo 1000, **quando** chega uma transferência que a debita, **então** `422 conta_indisponivel`; **quando** chega uma que a credita, **então** `201` e saldo sobe.
- **TC-07.** **Dado** uma conta `encerrada`, **quando** chega um crédito, **então** `422 conta_indisponivel`; **quando** o IB lê o extrato dela, **então** `404 conta_inexistente`; **quando** a retaguarda lê o extrato dela (com `X-Motivo`), **então** `200` com o histórico.
- **TC-08.** **Dado** uma conta de empresa suspensa, **quando** o BFF dos clientes lê o saldo, **então** `404 conta_inexistente` com o mesmo corpo de uma conta inventada; **quando** a retaguarda lê com motivo, **então** `200`.

### Saldo e bloqueio

- **TC-09.** **Dado** saldo 10000 e nenhum bloqueio, **quando** bloqueia 3000 (judicial, com referência), **então** `201`, `valorBloqueadoCentavos = 3000`, e `GET /saldo` mostra saldo 10000, bloqueado 3000, disponível 7000.
- **TC-10.** **Dado** saldo 10000 e bloqueado 3000, **quando** chega um débito de 7001, **então** `422 saldo_insuficiente`, com a mesma mensagem de sem bloqueio; de 7000, `201`.
- **TC-11.** **Dado** saldo 5000 e disponível 2000, **quando** bloqueia 4000, **então** `valorSolicitadoCentavos = 4000`, `valorBloqueadoCentavos = 2000`, disponível 0.
- **TC-12.** **Dado** disponível 0, **quando** bloqueia 1000, **então** `201` com `valorBloqueadoCentavos = 0`, `restanteCentavos = 0`, e a ordem está gravada.
- **TC-13.** **Dado** um bloqueio de 3000, **quando** libera 1000, **então** restante 2000 e bloqueado da conta cai 1000; **quando** libera sem valor, **então** restante 0; **quando** libera de novo, **então** `409 bloqueio_encerrado`.
- **TC-14.** **Dado** um bloqueio com restante 2000, **quando** libera 2001, **então** `422 valor_acima_do_bloqueado` e nada muda.
- **TC-15.** **Dado** uma conta `encerrada`, **quando** bloqueia, **então** `422 conta_indisponivel`.
- **TC-16.** [PG] **Dado** saldo 10000, **quando** um débito de 8000 e um bloqueio de 5000 chegam ao mesmo tempo, **então** ou o débito passa (8000) e o bloqueio fica com 2000, ou o bloqueio fica com 5000 e o débito dá `422`; nunca `saldo − bloqueado < 0`.
- **TC-17.** **Dado** um bloqueio de outro parceiro, **quando** a retaguarda pede a liberação com `X-Parceiro` errado, **então** `404 bloqueio_inexistente`.
- **TC-18.** **Dado** qualquer sequência de bloqueios, liberações e débitos da suíte, **quando** termina, **então** C-29 vale para toda conta.
- **TC-19.** **Dado** lançamentos em 10/12 (saldo após 500) e 12/12 (saldo após 800), **quando** pede `GET /saldo?em=2026-12-11`, **então** `saldoCentavos = 500`; `em=2026-12-09`, `0`; `em` amanhã, `400 entrada_invalida`.
- **TC-20.** **Dado** um débito de 300 com chave K que deu `201`, **quando** a mesma chave chega de novo depois de um bloqueio que zerou o disponível, **então** a resposta guardada `201` volta, sem novo débito (idempotência vem antes da regra).

### Extrato

- **TC-21.** **Dado** 45 lançamentos nos últimos 30 dias, **quando** pede o extrato sem filtros, **então** `total = 45`, `pagina = 1`, `tamanho = 20`, 20 itens do mais recente para o mais antigo, `de` = hoje − 30 dias, `ate` = hoje.
- **TC-22.** **Dado** os mesmos 45, **quando** pede `pagina=3`, **então** 5 itens; `pagina=4`, `itens: []` e `total = 45`.
- **TC-23.** **Dado** `de=2025-01-01&ate=2026-12-18` (mais de 366 dias), **quando** pede, **então** `400 entrada_invalida` com `detalhes[0].campo = 'de'`.
- **TC-24.** **Dado** `de` depois de `ate`, **quando** pede, **então** `400 entrada_invalida` com `detalhes[0].campo = 'ate'`.
- **TC-25.** **Dado** entradas de 100 e 300 e saídas de 50 e 200 no período, **quando** pede `movimento=entradas&tamanho=1`, **então** 1 item, `total = 2`, `entradasCentavos = 400`, `saidasCentavos = 0`.
- **TC-26.** **Dado** lançamentos de valor −5000, 5000 e 7000, **quando** pede `minCentavos=5000&maxCentavos=5000`, **então** os dois de valor absoluto 5000 (pontas incluídas).
- **TC-27.** **Dado** um lançamento com contraparte "Ateliê Verde", **quando** pede `q=atelie`, `q=ATELIÊ` ou `q=liê v`, **então** ele aparece nos três; `q=verde design`, não.
- **TC-28.** **Dado** `canais=Pix&canais=TED`, **quando** pede, **então** só lançamentos desses dois canais; `canais=Inexistente`, `400`.
- **TC-29.** **Dado** saldo no fim de 09/12 de 1000 e lançamentos +200 e −50 entre 10/12 e 12/12, **quando** pede `de=2026-12-10&ate=2026-12-12&movimento=saidas`, **então** `saldoInicialCentavos = 1000`, `saldoFinalCentavos = 1150` (não dependem do filtro de movimento) e `saidasCentavos = 50`.
- **TC-30.** **Dado** dois lançamentos efetivados no mesmo segundo, **quando** pede o extrato duas vezes, **então** a ordem é a mesma nas duas (por `versao_conta`).
- **TC-31.** [PG] **Dado** um extrato de 3 páginas sendo lido, **quando** um lançamento novo é gravado entre a contagem e a página na mesma chamada, **então** `total` e `itens` são coerentes entre si (mesma fotografia, `REPEATABLE READ`).
- **TC-32.** **Dado** `movimento=futuros` ou `status=futuro` no BFF, **quando** pede, **então** o BFF não chama o extrato do core para efetivados (C-10) e a resposta vem do módulo de agendamentos (antes do SDD-04: lista vazia, como hoje).
- **TC-33.** **Dado** um lançamento da conta A, **quando** pede `GET /contas/B/lancamentos/{id}` (B do mesmo parceiro, com vínculo), **então** `404 lancamento_inexistente`.
- **TC-34.** **Dado** um vínculo da pessoa só na conta A, **quando** o BFF pede o extrato da conta B com esse `X-Ator`, **então** `404 conta_inexistente`.
- **TC-35.** **Dado** a retaguarda lendo o extrato com motivo, **quando** responde, **então** trilha `acesso_dado_cliente` com o motivo; sem motivo, `400`.
- **TC-36.** [PG] **Dado** uma conta com 100 mil lançamentos em 12 meses, **quando** pede a página 1 de um período de 366 dias com `q`, **então** responde em menos de 500 ms no banco de teste (meta, não regra; o plano usa o índice (`conta_id`, `data_contabil`, `versao_conta`)).
- **TC-37.** **Dado** o log técnico depois de um extrato com `q=Fulano`, **quando** procurado por "Fulano", **então** não aparece.

### Tarifas

- **TC-38.** **Dado** o perfil com TED a 850 e 5 gratuitas, **quando** a conta faz a 1ª a 5ª TED do mês, **então** 5 linhas em `tarifa` com `gratuita = true` e valor 0; **quando** faz a 6ª, **então** linha com valor 850, pendente.
- **TC-39.** **Dado** uma tarifa pendente de 850 e disponível 1000, **quando** o cobrador roda, **então** uma operação `tarifa` com −850 na conta e +850 em `interna:{p}:tarifas`, baixa `cobrada`, lançamento com `canal = 'Tarifa'` no extrato; soma do parceiro continua 0.
- **TC-40.** **Dado** tarifas pendentes de 850 (mais antiga) e 290 e disponível 500, **quando** o cobrador roda, **então** nenhuma é cobrada (fila estrita); **quando** a conta recebe 400 e o cobrador roda de novo, **então** a de 850 é cobrada e a de 290 fica (disponível 50).
- **TC-41.** **Dado** disponível 1000 e a cota gratuita de TED esgotada, **quando** a conta faz uma TED de 1000, **então** `201` (a TED não falha por causa da tarifa) e a tarifa fica pendente.
- **TC-42.** [PG] **Dado** dois processos do cobrador ao mesmo tempo, **quando** rodam, **então** só um trabalha (trava consultiva) e nenhuma tarifa é cobrada duas vezes.
- **TC-43.** **Dado** 10 TEDs da mesma conta ao mesmo tempo com 5 gratuitas no perfil, **quando** todas efetivam, **então** exatamente 5 linhas gratuitas e 5 cobradas, `ordem_no_mes` de 1 a 10 sem repetição.
- **TC-44.** **Dado** a 31ª TED em 31/12 às 23h50 em São Paulo e a 1ª em 01/01 às 00h10, **quando** registram, **então** competências diferentes, e a de 01/01 tem `ordem_no_mes = 1`.
- **TC-45.** **Dado** o perfil v1 com TED 850 e uma v2 com TED 900 vigente desde amanhã, **quando** a TED é feita hoje, **então** 850 e `perfil_versao = 1`; amanhã, 900 e `perfil_versao = 2`.
- **TC-46.** **Dado** uma versão nova com `vigenteDesde` = hoje, **quando** enviada, **então** `422 vigencia_invalida`; com `versaoAtual` antiga, `409 conflito_versao`.
- **TC-47.** **Dado** um serviço que não está na versão do perfil, **quando** é usado, **então** nenhuma linha em `tarifa`.
- **TC-48.** **Dado** dia de cobrança 1 e 3 contas (ativa, bloqueada, encerrada), **quando** a tarefa diária roda em 01/01 duas vezes, **então** 2 mensalidades (ativa e bloqueada), uma por conta.
- **TC-49.** **Dado** uma tarifa pendente, **quando** a retaguarda isenta com motivo, **então** situação `isentada`, trilha `tarifa.isentar`, e o cobrador não a cobra.
- **TC-50.** **Dado** uma tarifa cobrada de 850, **quando** a retaguarda isenta, **então** operação `tarifa_devolucao` (+850 na conta, −850 na interna) e situação `isentada`; **quando** isenta de novo, **então** `409 tarifa_ja_isentada`.
- **TC-51.** **Dado** uma tarifa gratuita, **quando** isenta, **então** `422 tarifa_gratuita`.
- **TC-52.** **Dado** o IB lendo `GET /contas/{c}/tarifas`, **quando** responde, **então** traz pacote, mensalidade, avulsas com `usadasNoMes` e os totais cobrado e pendente da competência; e o BFF converte para `tarifasContaSchema` em reais sem perder centavo (`850` → `8.5`).
- **TC-53.** **Dado** uma troca de perfil com `desde` = amanhã e outra no mesmo `desde`, **quando** enviadas, **então** a primeira `200`, a segunda `409 conflito_versao`.
- **TC-54.** **Dado** 3 TEDs gratuitas no perfil A (cota 5) e troca para o perfil B (cota 2) valendo hoje+1, **quando** a 4ª TED é feita amanhã, **então** `ordem_no_mes = 4` e é cobrada pelo valor de B (a contagem continua, C-16).

### Multicontas

- **TC-55.** **Dado** uma pessoa com vínculos ativos nas contas A e B do parceiro 1 e na conta C do parceiro 2, **quando** o BFF do parceiro 1 pede o consolidado, **então** só A e B.
- **TC-56.** **Dado** a mesma pessoa com vínculo **bloqueado** em B, **quando** pede, **então** só A.
- **TC-57.** **Dado** a mesma pessoa sem `extrato.visualizar` em B, **quando** pede, **então** só A.
- **TC-58.** **Dado** B de empresa suspensa, **quando** pede, **então** só A.
- **TC-59.** **Dado** o consolidado, **quando** responde, **então** `cnpjMascarado` casa com `^\d{2}\.\*{3}\.\*{3}\/\*{4}-\d{2}$` e o corpo não contém o CNPJ inteiro.
- **TC-60.** **Dado** em A, hoje, entradas 300 e 200 e saída 100, e ontem uma entrada de 999, **quando** pede, **então** `entradasDiaCentavos = 500`, `saidasDiaCentavos = 100`.

### Abertura e contrato

- **TC-61.** **Dado** uma empresa do parceiro e o perfil padrão configurado, **quando** a retaguarda abre a conta sem `perfilTarifa`, **então** `201`, situação `em_abertura` (C-33; antes do Ajuste 01 era `ativa`), saldo 0, perfil = o padrão desde hoje, trilha `conta.abrir`.
- **TC-62.** **Dado** uma empresa de outro parceiro, **quando** abre a conta, **então** `404 empresa_inexistente`.
- **TC-63.** **Dado** a mesma chave K na abertura repetida, **quando** chega, **então** a mesma conta volta com `Idempotent-Replayed: true`, sem conta nova.
- **TC-64.** **Dado** o registro `rotasCoreV1`, **quando** o OpenAPI é gerado, **então** todas as rotas da seção 4 estão nele, e o teste de conformidade (T-52 do SDD-00) passa para cada uma.
- **TC-65.** **Dado** os testes de hoje de `apps/bff/src/servidor.test.ts` sobre extrato, **quando** o BFF passa a usar `/extrato` do core (E3), **então** passam sem mudar asserção.

### Condições para movimentar (Ajuste 01, cartão P101-PO-AJUSTE-01-ATIVACAO-CONTA)

- **TC-66.** **Dado** uma conta `em_abertura`, **quando** chega um crédito, um débito, uma tarifa ou um bloqueio, **então** `422 conta_indisponivel` e saldo, lançamentos e tarifas não mudam (C-33).
- **TC-67.** **Dado** uma conta `em_abertura` com a empresa pendente e o Master com poderes confirmados, **quando** a retaguarda pede `ativa`, **então** `422 ativacao_pendente` com `detalhes` só com `validacao_empresa`.
- **TC-68.** **Dado** a empresa validada e o único Master sem poderes confirmados, **quando** pede `ativa`, **então** `422 ativacao_pendente` com `detalhes` só com `poderes_master`.
- **TC-69.** **Dado** a empresa validada e um Master em `convite` com poderes confirmados para esta conta, **quando** pede `ativa`, **então** `200`, `situacao = 'ativa'` e trilha `conta.situacao.alterar` com o motivo.
- **TC-70.** **Dado** o parceiro ativo e a empresa pendente, **quando** pede `ativa`, **então** `422 ativacao_pendente` (parceiro habilitado não substitui a validação da empresa).
- **TC-71.** **Dado** a pessoa com poderes confirmados na conta A, **quando** a conta B (mesma pessoa como Master, sem confirmação em B) pede `ativa`, **então** `422 ativacao_pendente` com `poderes_master`.
- **TC-72.** **Dado** uma conta `em_abertura`, **quando** o Master entra no IB, **então** ela não pode ser escolhida (`422 conta_indisponivel`) e não aparece no consolidado (C-34).
- **TC-73.** **Dado** uma conta `ativa`, **quando** pede `em_abertura`, **então** `409 situacao_invalida` (C-02).

---

## 10. Migração do que o core simulado já faz (`apps/core`)

### 10.1 O que existe hoje e para onde vai

| Hoje                                                                                                                | Vai para                                                                                                                                                                                                                                            |
| ------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ContaCore` com `id`, `agencia`, `numero`, `titular`, `saldo` (`apps/core/src/semente.ts`)                          | `core.conta` completa (3.1); a semente ganha empresa, `modelo = 'movimento'`, `situacao = 'ativa'` (com validações de demonstração, C-35), `aberta_em`, perfil de tarifa                                                                            |
| CNPJ e categoria fixos no BFF (`apps/bff/src/sessoes.ts`, mapa `cadastro`)                                          | CNPJ na empresa (SDD-01); categoria em `conta.categoria`; o BFF para de inventar                                                                                                                                                                    |
| `GET /core/contas/{id}/lancamentos?de&ate` devolvendo tudo; o BFF filtra, soma e pagina (`apps/bff/src/extrato.ts`) | `GET /core/v1/contas/{conta}/extrato` com filtro, soma e página no core; o BFF só converte centavos ↔ reais e junta futuros                                                                                                                         |
| Detalhe do lançamento: o BFF baixa a lista e procura (`apps/bff/src/servidor.ts`)                                   | `GET /core/v1/contas/{conta}/lancamentos/{id}`                                                                                                                                                                                                      |
| Saldo: o BFF lê `GET /core/contas/{id}` e tira `saldo`                                                              | `GET /core/v1/contas/{conta}/saldo` (com bloqueado e disponível)                                                                                                                                                                                    |
| Tarifas: dado fixo no IB (`apps/ib/src/servicos/simulado/tarifas.ts`)                                               | perfil "Pacote Empresa Essencial" na semente com os mesmos valores em centavos (mensalidade 4200; TED 850/5; boleto emitido 290/10; boleto pago 180/20; Pix PJ 45/200; saque 690/2; segunda via 2500/0); rota `GET /core/v1/contas/{conta}/tarifas` |
| Multicontas: dado simulado no IB, com `usuario` no pedido                                                           | `GET /core/v1/consolidado`; o BFF tira `usuario` (ADR-001 4.3)                                                                                                                                                                                      |
| `registrar()` recusa só saldo negativo                                                                              | recusa abaixo do bloqueado (C-08) e conta fora de `ativa` (C-01)                                                                                                                                                                                    |
| Sem bloqueio, sem situação, sem tarifa                                                                              | tabelas e rotas novas (3 e 4)                                                                                                                                                                                                                       |

### 10.2 Etapas

Começam depois da F1 do SDD-00 (core em arquivo com a fundação) e, para o que pede Postgres, depois da F2. Cada etapa é um cartão, entra sozinha com `npm run check` verde e **não muda nada que o IB veja**, salvo onde dito.

| Etapa  | O quê                                                                                                                                                                                                   | Quem      | Pronto quando                                                                                                                                              |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **E0** | Contratos da 4.3 (`core-extrato.ts`, mudanças compatíveis, rotas em `rotasCoreV1`) e OpenAPI gerado de novo                                                                                             | arquiteto | testes do pacote e deriva do OpenAPI verdes; BFF e IB sem mudança                                                                                          |
| **E1** | Core em arquivo: conta completa, situação, saldo com bloqueado e disponível, `/saldo`, `/extrato` (filtros, página, totais, saldos inicial e final), `/lancamentos/{id}`, bloqueios, abertura, situação | backend   | testes TC-01 a TC-35 (os que não pedem [PG]) e TC-61 a TC-63 verdes; testes de hoje do core e do BFF passam                                                |
| **E2** | Tarifário: tabelas, `registrarUso`, cobrador, mensalidade, isenção, `/tarifas`, semente do perfil                                                                                                       | backend   | TC-38 a TC-54 verdes (os sem [PG]); `registrarUso` chamado pela transferência de hoje (TED, que no core é TEF: ver D3-13)                                  |
| **E3** | BFF: extrato, detalhe e saldo passam a usar as rotas novas; `extrato.ts` vira conversão de reais e junção de futuros; tarifas e multicontas do IB passam do simulado para o BFF                         | backend   | TC-65 verde; testes de navegador do Extrato, Tarifas e Multicontas verdes; **o IB vê dados do core em Tarifas e Multicontas** (mudança visível, combinada) |
| **E4** | Migração SQL `0004_contas_extrato` e implementação Postgres das rotas; importador da F3 do SDD-00 ganha os campos novos com os valores padrão                                                           | backend   | mesma suíte em arquivo e em Postgres; testes [PG] verdes                                                                                                   |
| **E5** | Tirar a rota `GET /core/v1/contas/{conta}/lancamentos` (lista sem página)                                                                                                                               | backend   | nenhuma chamada a ela no log por uma semana                                                                                                                |

**Como voltar atrás:** E0 a E2 são código novo ao lado do antigo. Na E3, o BFF volta a chamar `/lancamentos` e a filtrar em memória (a função de hoje fica até a E5). Na E4, `CORE_ARMAZENAMENTO=arquivo` (SDD-00 F5).

### 10.3 Impacto por projeto

- **Backend (core):** etapas E1, E2 e E4.
- **Backend (BFF):** E3. O BFF converte `minCentavos`/`maxCentavos` a partir de `min`/`max` em reais na borda (R-04 do SDD-00), repassa `X-Ator` do vínculo da sessão, e traduz `422 conta_indisponivel` para `422 limite`.
- **Front web e app:** nada até a E3; na E3, Tarifas e Multicontas trocam o serviço simulado pelo HTTP; campos novos (saldo bloqueado, disponível, cobradas e pendentes no mês) só aparecem se o Design pedir. O parâmetro `usuario` do Multicontas sai depois da E3.
- **Retaguarda:** as telas novas (bloqueios, situação, Tarifário) dependem do BFF da retaguarda (ADR-001, M6); até lá, nada muda na retaguarda de hoje.

---

## 11. Dúvidas em aberto

Nenhuma bloqueia E0 e E1. Cada uma traz a recomendação; até o Tide responder, os devs seguem a recomendação.

- **D3-01 [aberto] Qual saldo o IB chama de "saldo".** O contrato do IB tem um campo `saldo` só. Com bloqueio, saldo e disponível diferem. **Recomendação:** o número grande da tela continua sendo o saldo **contábil** (C-09), com "Bloqueado" e "Disponível" logo abaixo quando houver bloqueio; o Design decide a tela. Quem decide: Tide com o Design. (Quem pode ver o saldo é a Q14.14, D-08 do SDD-00.)
- **D3-02 [aberto] Conta `bloqueada` aceita crédito?** **Recomendação:** sim (C-01): bloquear a conta impede o cliente de tirar dinheiro, não de receber; recusar crédito devolveria Pix e TED de terceiros sem o cliente saber. Se o Tide quiser um bloqueio total, entra uma quarta situação (`bloqueada_total`), sem mudar as outras.
- **D3-03 [aberto] Conta encerrada no IB.** **Recomendação:** não aparece na lista de contas nem no Multicontas; o extrato dela fica só na retaguarda. Se o cliente precisar do extrato antigo, a retaguarda exporta. Alternativa: aparecer com o selo "Encerrada" e só o extrato. Até a resposta, a C-04, a C-22, a C-23 e o TC-07 seguem a recomendação.
- **D3-04 [aberto] Tipos de bloqueio, quem bloqueia e o que o cliente vê.** O handoff não fala de bloqueio de saldo. **Recomendação:** três tipos (`judicial`, `administrativo`, `garantia`); só o papel "operação financeira" da retaguarda (D-09) bloqueia e libera, **sem workflow** (ordem judicial tem prazo curto); o cliente vê só o total bloqueado no saldo, sem a referência do processo. Confirmar com o jurídico se o cliente deve ver a origem.
- **D3-05 [aberto] Bloqueio que não coube e transferência judicial.** **Recomendação:** nesta versão, o que faltou não é bloqueado depois (C-26); a retaguarda cria outro bloqueio quando houver saldo. Bloqueio contínuo (reiteração automática) e a transferência do valor bloqueado para conta do juízo ficam para um SDD próprio, quando houver integração com o sistema do Judiciário.
- **D3-06 [aberto] Regras da mensalidade e da tarifa pendente.** **Recomendação:** mensalidade cobrada no dia 1 (configurável de 1 a 28) pelo mês que começa; **sem pró-rata**; o mês da abertura não paga (só contas abertas antes do início da competência, C-21); tarifa pendente cobrada **inteira**, nunca em parte, em fila estrita (C-18); sem prazo para cobrar pendente. Quem decide: Tide (é regra comercial).
- **D3-07 [aberto] Período padrão e máximo do extrato.** **Recomendação:** padrão de 30 dias e máximo de 366 por consulta (C-11), para o banco responder rápido; exportar mais de um ano é feito em partes pelo front. Se o Tide quiser "tudo desde a abertura", o máximo sobe e entra um índice de busca (`pg_trgm`), com teste de desempenho.
- **D3-08 [aberto] Antecedência para aumentar tarifa.** A C-15 só exige "depois de hoje". **Recomendação:** aumento de valor ou redução de gratuidade com no mínimo **30 dias** de antecedência e aviso ao cliente (o IB mostra a próxima versão em Tarifas); redução sem antecedência. Confirmar com o jurídico a regra do Banco Central aplicável a conta PJ antes de virar regra do core.
- **D3-09 [aberto] Isenção de tarifa passa por workflow?** **Recomendação:** isentar até um valor configurável por parceiro sem workflow, e acima dele com segundo aprovador (X9), como a D-09 do SDD-00 para ajuste.
- **D3-10 [aberto] Encerrar conta passa por workflow?** O handoff deixa em aberto se "Excluir" na Gestão de contas encerra a conta ou apaga o registro. **Recomendação:** "Excluir" **encerra** (nada é apagado, P4), e encerrar passa pelo workflow (X9) com um aprovador.
- **D3-11 [aberto] Formato e geração do número da conta.** Hoje os números são fixos na semente (`12345-6`). **Recomendação:** o core gera um sequencial por parceiro e agência, com dígito verificador módulo 11, quando a retaguarda não informa; informado, o core só confere a unicidade. Confirmar o formato com quem fará a integração com o banco liquidante.
- **D3-12 [aberto] O que é a "categoria" da conta.** Hoje ("Conta PJ Empresarial", "Premium", "Essencial") é fixa no BFF e parece o nome do pacote. **Recomendação:** coluna própria, preenchida na abertura e editável pela retaguarda, sem ligar ao perfil de tarifa, até o Tide dizer se categoria e pacote são a mesma coisa.
- **D3-13 [aberto] TEF entre contas do mesmo banco é tarifável?** A transferência de hoje do core é TEF; o tarifário simulado tem TED e não tem TEF. **Recomendação:** TEF não é tarifada (não está no catálogo); a TED, quando o SDD-04 trouxer TED para outro banco, chama `registrarUso('ted')`.
- **D3-14 [aberto] Estorno da operação devolve a tarifa?** **Recomendação:** não automaticamente; a retaguarda isenta (C-20) quando for o caso, com motivo. Assim o estorno do SDD-00 não precisa conhecer tarifa.
- **D3-15 [aberto] Multicontas para Operador** (Q14.15). **Recomendação:** seguir a RN-40 (só Master) até a resposta; quando liberar para Operador, o core não muda (C-23 já filtra por `extrato.visualizar` em cada conta), só a conferência do BFF.
- **D3-16 [aberto, dúvida para o Tide] Conta em abertura pode receber dinheiro?** (Ajuste 01, cartão P101-PO-AJUSTE-01-ATIVACAO-CONTA.) A decisão de 19/12 diz que não há movimentação real antes das validações. **Recomendação:** nem crédito nem débito (C-33), porque receber dinheiro de quem ainda não foi validado já é movimentação; o depósito inicial, se houver, entra depois da liberação. Quem libera a conta, a lista de documentos e o enquadramento regulatório ficam com as dúvidas D-14 e D-15 do SDD-01.
- **D3-17 [aberto, dúvida para o Tide] Nome do titular e número da conta digitados pelo operador.** (Ajuste 18, cartão P118-PO-AJUSTE-18-CAMPOS-BASE.) O pedido diz que situação e identificadores seguem a regra do core, não declaração livre; a proposta de `aberturaContaCoreSchema` (4.3) ainda aceita `titular` digitado e `numero` informado. **Recomendação:** tirar os dois da entrada: `titular` vira cópia automática da razão social da empresa, e o número é sempre gerado pelo core (D3-11). Se for preciso aceitar um número vindo do banco que liquida, ele entra por integração, com a origem registrada, e não pela tela. A mudança no esquema fica para o cartão de contratos depois da resposta. Confirma?
- **D3-18 [aberto, dúvida para o Tide] Finalidade da conta.** (Ajuste 18, cartão P118-PO-AJUSTE-18-CAMPOS-BASE.) Não existe campo hoje. **Recomendação:** lista curta (recebimentos de clientes, pagamentos a fornecedores, conta de garantia, outra, descrever), facultativa para salvar a proposta e exigida para a conta passar a `ativa`, entrando como mais um item da C-33. Se a norma confirmada na D-18 do SDD-01 exigir na abertura, passa a ser exigida para salvar. Confirma a lista?
- **D3-A17.1 [aberto, dúvida para o Tide] O que a conta herda do parceiro.** (Ajuste 17, cartão P117-PO-AJUSTE-17-DICIONARIO-EMPRESA-CONTA; dicionário da conta, seção 5.) O pedido manda não decidir as lacunas de herança. Hoje a conta usa, na abertura, a agência padrão e o perfil de tarifa padrão do parceiro, e a mensalidade segue o dia configurado no parceiro (C-21); não está escrito o que acontece com a conta quando o parceiro muda essas configurações depois, nem se limites e outros parâmetros podem ser próprios da conta. **Recomendação:** o que **identifica** a conta ou foi **contratado** na abertura fica gravado nela e não muda sozinho (agência, número, perfil e versão de tarifa); o que é **regra de operação** do parceiro (dia da mensalidade, horários, limites gerais) segue o parceiro, salvo quando a conta tiver um valor próprio registrado pela retaguarda. Antes de virar regra, o Tide confirma a lista item por item. Confirma o critério?
