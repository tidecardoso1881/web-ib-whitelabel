# UML · Modelo de dados do core

**Situação:** proposta do arquiteto · **Data:** 19/12/2026 · **Cartão:** P78-ARQ-UML-DADOS · **Épico:** CORE-TEC

Diagramas ER (Mermaid `erDiagram`) das tabelas do core no alvo do SDD-00: PostgreSQL no Supabase, esquema `core`. Este arquivo **só desenha** o que os SDDs já definem. A regra de cada coluna (tipo, `CHECK`, índice, privilégio) continua valendo no SDD citado; onde os SDDs não batem, o ponto está marcado como **dúvida D-UML-nn** (seção 8), com recomendação. Nenhum SDD foi alterado.

## Fontes

| Fonte                                        | O que veio dela                                                         |
| -------------------------------------------- | ----------------------------------------------------------------------- |
| SDD-00 3.1 a 3.4                             | princípios P1 a P8, as 9 tabelas da fundação, privilégios               |
| SDD-01 3.3, 3.4, 3.7, 3.9                    | `empresa`, `vinculo`, colunas novas de `conta` e da trilha              |
| SDD-03 3.1 a 3.6                             | `conta` completa, bloqueio, tarifário                                   |
| SDD-04 3.1 a 3.12                            | transferência, favorecido, limites, faixas, fila de aprovação           |
| SDD-05 3.1 a 3.15                            | Pix (chaves, envio, recebimento, cobrança, agendamento, MED, DICT sim.) |
| SDD-06 3.1 a 3.9                             | consulta e pagamento de boleto, DDA, simulador                          |
| SDD-08 3.1 a 3.10                            | workflow de aprovação da Sinergia (solicitações)                        |
| `apps/core/src/repositorio.ts`, `semente.ts` | o core simulado de hoje (seção 7)                                       |

## Como ler os diagramas

- Cada caixa é uma tabela do esquema `core` (nome em maiúsculas; `CONTA` = `core.conta`). Tipos são os do PostgreSQL.
- `PK` = chave primária; `FK` = chave estrangeira; `UK` = única. Chave composta aparece com `PK` (ou `FK`) em cada coluna que a compõe, e o comentário diz quais colunas formam o par.
- Cardinalidade: `||` exatamente um; `|o` zero ou um; `}o` zero ou muitos; `}|` um ou muitos. Ex.: `CONTA ||--o{ LANCAMENTO` = uma conta tem zero ou muitos lançamentos; cada lançamento tem uma conta.
- **Linha cheia (`--`)**: FK declarada no SDD. **Linha tracejada (`..`)**: relação que existe no dado, mas **sem FK declarada** no SDD (ver D-UML-03).
- Tabelas de outros SDDs aparecem só com a chave, como referência, para mostrar onde o diagrama se liga.
- Para não poluir, os diagramas de 2 a 6 mostram as chaves e as colunas que explicam a relação. As colunas completas estão no SDD citado.
- Valem em todas as tabelas (SDD-00 3.1): ids `text` (P8), dinheiro `bigint` em centavos (P6), tempo `timestamptz` UTC e data contábil `date` (P7), `parceiro_id` em toda tabela de negócio (P5), nada é apagado (P4), política `core_app_tudo` (P3a).

---

## 1. Fundação (SDD-00, seção 3.2)

```mermaid
erDiagram
  PARCEIRO ||--o{ PARCEIRO_CONFIGURACAO : "versoes da configuracao"
  PARCEIRO ||--o{ CONTA : "possui"
  PARCEIRO ||--o{ OPERACAO : "registra"
  OPERACAO ||--|{ LANCAMENTO : "partidas, soma zero"
  CONTA ||--o{ LANCAMENTO : "movimenta"
  OPERACAO |o--o| OPERACAO : "estorno_de"
  OPERACAO |o--o{ IDEMPOTENCIA : "resposta guardada"
  PARCEIRO ||..o{ IDEMPOTENCIA : "parceiro_id sem FK"
  PARCEIRO |o..o{ TRILHA : "parceiro_id sem FK"
  CONTA |o..o{ TRILHA : "conta_id sem FK"
  TRILHA_SELO |o..|{ TRILHA : "sela o lote ate_seq"

  PARCEIRO {
    text id PK
    text nome
    text situacao "ativo ou suspenso"
    timestamptz criado_em
  }
  PARCEIRO_CONFIGURACAO {
    text parceiro_id PK, FK "PK (parceiro_id, versao)"
    integer versao PK "maior versao = vigente"
    jsonb dados "configuracaoParceiroSchema"
    timestamptz criado_em
    text criado_por
    text motivo
  }
  CONTA {
    text id PK "UK (id, parceiro_id) para FK composta"
    text parceiro_id FK
    text natureza "cliente ou interna"
    text agencia UK "UK (parceiro_id, agencia, numero)"
    text numero UK
    text titular
    text situacao
    bigint saldo_centavos "atualizado so com lancamento"
    bigint versao "sobe 1 por lancamento"
    timestamptz criado_em
  }
  OPERACAO {
    text id PK "e o comprovante.id de hoje"
    text parceiro_id FK
    text tipo "transferencia, ajuste, estorno... cresce por SDD"
    text modulo
    text estorno_de FK, UK "um estorno por operacao"
    jsonb pedido "sem dado sensivel"
    text ator_tipo
    text ator_id
    text canal
    text requisicao_id
    date data_contabil
    timestamptz efetivada_em
  }
  LANCAMENTO {
    text id PK
    text parceiro_id FK "parte da FK composta com conta_id"
    text operacao_id FK
    text conta_id FK "FK composta (conta_id, parceiro_id)"
    bigint valor_centavos "positivo credito, negativo debito"
    bigint saldo_apos_centavos
    bigint versao_conta UK "UK (conta_id, versao_conta)"
    text canal
    text tipo
    text contraparte
    text descricao
    date data_contabil
    timestamptz efetivado_em
  }
  IDEMPOTENCIA {
    text parceiro_id PK "PK (parceiro_id, escopo, chave)"
    text escopo PK
    text chave PK
    text resumo_pedido "SHA-256 do pedido"
    smallint status_http
    jsonb resposta
    text operacao_id FK "nulo em erro de negocio"
    text ator_id
    timestamptz criado_em
  }
  TRILHA {
    bigint seq PK "identity"
    text id UK
    text parceiro_id "nulo em acao da plataforma"
    text conta_id
    text ator_tipo "SDD-01 acrescenta pessoa"
    text ator_id
    text acao
    text alvo_tipo
    text alvo_id
    jsonb antes
    jsonb depois
    text motivo
    text canal
    text ip
    text requisicao_id
    timestamptz quando
    text solicitacao_id "coluna nova do SDD-08 3.9"
  }
  TRILHA_SELO {
    bigint ate_seq PK "ultimo trilha.seq coberto"
    text hash "SHA-256 encadeado"
    timestamptz selado_em
  }
  MIGRACAO_APLICADA {
    text nome PK "0001_fundacao"
    text resumo "SHA-256 do SQL"
    timestamptz aplicada_em
  }
```

**Legenda.** As 9 tabelas da seção 3.2 do SDD-00, com todas as colunas. O centro é a dupla **operação → lançamentos**: cada fato de negócio é uma `operacao` com dois ou mais `lancamento` cuja soma é zero (partidas dobradas, SDD-00 3.3); a contrapartida de ajuste, compensação e abertura é uma conta `interna`. `saldo_centavos` e `versao` da conta só mudam junto com um lançamento, e o UK (`conta_id`, `versao_conta`) é a rede de segurança da trava. `idempotencia`, `trilha` e `trilha_selo` só recebem `INSERT`. `migracao_aplicada` não se liga a nada: é controle das migrações. As linhas tracejadas são as relações sem FK declarada (D-UML-03). Colunas acrescentadas por SDDs posteriores aparecem no diagrama 2 (`conta`) ou com comentário (`trilha`).

Fonte: SDD-00 3.2, 3.3 e 3.4; SDD-01 3.9; SDD-08 3.9.

---

## 2. Contas, bloqueio e tarifário (SDD-03; empresa do SDD-01)

```mermaid
erDiagram
  PARCEIRO ||--o{ EMPRESA : "clientes PJ"
  EMPRESA |o--o{ CONTA : "titular, nulo em interna"
  CONTA ||--o{ BLOQUEIO : "ordens de bloqueio"
  BLOQUEIO ||--o{ BLOQUEIO_LIBERACAO : "liberacoes"
  PARCEIRO ||--o{ PERFIL_TARIFA : "perfis"
  PERFIL_TARIFA ||--o{ PERFIL_TARIFA_VERSAO : "versoes"
  PERFIL_TARIFA_VERSAO ||--o{ PERFIL_TARIFA_ITEM : "precos"
  SERVICO_TARIFAVEL ||--o{ PERFIL_TARIFA_ITEM : "servico"
  CONTA ||--o{ CONTA_PERFIL_TARIFA : "historico do perfil"
  PERFIL_TARIFA ||--o{ CONTA_PERFIL_TARIFA : "aplicado a"
  CONTA ||--o{ TARIFA : "usos e mensalidades"
  SERVICO_TARIFAVEL ||--o{ TARIFA : "servico"
  PERFIL_TARIFA_VERSAO ||..o{ TARIFA : "perfil_id e perfil_versao sem FK"
  OPERACAO |o--o{ TARIFA : "origem_operacao_id"
  TARIFA ||--o| TARIFA_BAIXA : "baixa"
  OPERACAO |o--o| TARIFA_BAIXA : "cobranca"

  PARCEIRO {
    text id PK
  }
  OPERACAO {
    text id PK
  }
  EMPRESA {
    text id PK "UK (id, parceiro_id)"
    text parceiro_id FK
    text cnpj UK "UK (parceiro_id, cnpj)"
    text razao_social
    text situacao "ativa ou suspensa"
  }
  CONTA {
    text id PK
    text parceiro_id FK
    text empresa_id FK "FK composta (empresa_id, parceiro_id)"
    text natureza "cliente ou interna"
    text modelo "movimento ou escrow"
    text categoria
    text situacao "ativa, bloqueada, encerrada"
    timestamptz situacao_desde
    bigint saldo_centavos
    bigint bloqueado_centavos "disponivel = saldo - bloqueado"
    bigint versao
    date aberta_em
    date encerrada_em
  }
  BLOQUEIO {
    text id PK
    text parceiro_id FK
    text conta_id FK "FK composta (conta_id, parceiro_id)"
    text tipo "judicial, administrativo, garantia"
    bigint valor_solicitado_centavos
    bigint valor_bloqueado_centavos
    text motivo
    text ator_id
  }
  BLOQUEIO_LIBERACAO {
    text id PK
    text parceiro_id
    text bloqueio_id FK
    bigint valor_centavos
    text motivo
  }
  SERVICO_TARIFAVEL {
    text codigo PK "catalogo da plataforma, sem parceiro_id"
    text nome
    text unidade "uso ou mes"
    text emissor
  }
  PERFIL_TARIFA {
    text id PK "UK (id, parceiro_id)"
    text parceiro_id FK
    text nome UK "UK (parceiro_id, nome)"
  }
  PERFIL_TARIFA_VERSAO {
    text perfil_id PK, FK "PK (perfil_id, versao); FK composta com parceiro_id"
    integer versao PK
    text parceiro_id FK
    bigint mensalidade_centavos
    date vigente_desde
  }
  PERFIL_TARIFA_ITEM {
    text perfil_id PK, FK "FK (perfil_id, versao)"
    integer versao PK, FK
    text servico PK, FK "nunca mensalidade"
    bigint valor_centavos
    integer gratuitas_mes
  }
  CONTA_PERFIL_TARIFA {
    text conta_id PK, FK "PK (conta_id, desde)"
    date desde PK
    text parceiro_id FK
    text perfil_id FK "FK composta (perfil_id, parceiro_id)"
  }
  TARIFA {
    text id PK
    text parceiro_id FK
    text conta_id FK "FK composta"
    text servico FK, UK "UK (conta_id, servico, competencia, ordem_no_mes)"
    date competencia UK "primeiro dia do mes"
    integer ordem_no_mes UK
    boolean gratuita
    bigint valor_centavos
    text perfil_id
    integer perfil_versao
    text origem_operacao_id FK "nulo so em mensalidade"
  }
  TARIFA_BAIXA {
    text tarifa_id PK, FK "uma baixa por tarifa"
    text parceiro_id
    text tipo "cobrada ou isentada"
    text operacao_id FK "obrigatoria em cobrada"
  }
```

**Legenda.** A `conta` completa (SDD-00 + SDD-01 + SDD-03) ligada à `empresa` titular; contas internas não têm empresa (D-UML-04). **Bloqueio não é lançamento**: só muda `conta.bloqueado_centavos`; o restante de um bloqueio é derivado das liberações. No tarifário, o **catálogo** (`servico_tarifavel`) é da plataforma; o **perfil** é do parceiro e versionado; a conta aponta para um perfil por data (`conta_perfil_tarifa`); cada uso gera uma `tarifa` (inclusive as gratuitas, que contam a cota) e a cobrança ou isenção gera uma `tarifa_baixa`, com a operação de débito. Tudo aqui é só `INSERT`, menos as colunas de estado de `conta`.

Fonte: SDD-03 3.1 a 3.6; SDD-01 3.3 e 3.4.

---

## 3. Transferências, limites e fila de aprovação do cliente (SDD-04)

```mermaid
erDiagram
  CONTA ||--o{ TRANSFERENCIA : "origem"
  CONTA |o--o{ TRANSFERENCIA : "destino, so TEF"
  TRANSFERENCIA ||--o{ TRANSFERENCIA_EVENTO : "historia"
  OPERACAO |o--o| TRANSFERENCIA : "efetivou"
  OPERACAO |o--o| TRANSFERENCIA : "ted_devolucao"
  FAVORECIDO |o--o{ TRANSFERENCIA : "destino cadastrado"
  APROVACAO |o--o| TRANSFERENCIA : "passou pela fila"
  CONTA ||--o{ FAVORECIDO : "favorecidos"
  FAVORECIDO ||--|{ FAVORECIDO_VERSAO : "versoes"
  CONTA ||--o{ LIMITE_VERSAO : "limites configurados"
  LIMITE_PEDIDO |o--o{ LIMITE_VERSAO : "veio de pedido aprovado"
  CONTA ||..o{ LIMITE_CONSUMO : "conta_id sem FK"
  OPERACAO ||--o{ LIMITE_CONSUMO : "consumiu"
  CONTA ||..o{ LIMITE_HORARIO_VERSAO : "conta_id sem FK"
  CONTA ||..o{ LIMITE_PEDIDO : "conta_id sem FK"
  LIMITE_PEDIDO |o--o| LIMITE_PEDIDO : "substitui"
  LIMITE_PEDIDO ||--o| LIMITE_PEDIDO_DECISAO : "decisao"
  CONTA ||--o{ FAIXA_APROVACAO_VERSAO : "faixas"
  FAIXA_APROVACAO_VERSAO ||--|{ FAIXA_APROVACAO : "linhas"
  CONTA ||--o{ APROVACAO : "fila"
  FAIXA_APROVACAO_VERSAO |o..o{ APROVACAO : "faixa_versao sem FK"
  APROVACAO ||--o{ APROVACAO_VOTO : "votos"
  VINCULO ||..o{ APROVACAO_VOTO : "vinculo_id sem FK"

  CONTA {
    text id PK
  }
  OPERACAO {
    text id PK
  }
  VINCULO {
    text id PK "SDD-01 3.7"
  }
  TRANSFERENCIA {
    text id PK
    text parceiro_id FK
    text conta_id FK "FK composta, origem"
    text destino_conta_id FK "FK composta, so TEF"
    text canal "TED ou TEF"
    text destino_documento "dado pessoal"
    text destino_pessoa "pf ou pj"
    text favorecido_id FK
    bigint valor_centavos
    date data_efetivacao
    boolean agendada
    text situacao "maquina no SDD-04 5"
    text operacao_id FK, UK "unico parcial"
    text devolucao_operacao_id FK
    text aprovacao_id FK, UK "unico parcial"
    integer versao
  }
  TRANSFERENCIA_EVENTO {
    text transferencia_id PK, FK "PK (transferencia_id, versao)"
    integer versao PK
    text parceiro_id
    text situacao
    text ator_tipo
    text ator_id
  }
  FAVORECIDO {
    text id PK
    text parceiro_id
    text conta_id FK "FK composta"
    integer versao "versao vigente"
  }
  FAVORECIDO_VERSAO {
    text favorecido_id PK, FK "PK (favorecido_id, versao)"
    integer versao PK
    text parceiro_id
    text documento "dado pessoal"
    text chave_destino "banco, agencia, numero e documento normalizados"
    boolean removido
  }
  LIMITE_VERSAO {
    text conta_id PK, FK "PK (conta_id, tipo, pessoa, periodo, versao)"
    text tipo PK "Pix, TED, TEF, Pagamentos, Saque, Compras"
    text pessoa PK "pj ou pf"
    text periodo PK "diurno ou noturno"
    integer versao PK
    text parceiro_id
    bigint total_centavos
    bigint por_operacao_centavos
    bigint nao_cadastrados_centavos
    text origem
    text pedido_id FK
    timestamptz vigente_desde "coluna nova do SDD-05 3.13"
  }
  LIMITE_CONSUMO {
    bigint id PK "identity"
    text parceiro_id
    text conta_id
    text tipo
    text pessoa
    text periodo
    date janela "dia em que o periodo comecou"
    boolean cadastrado
    bigint valor_centavos "negativo devolve"
    text operacao_id FK
  }
  LIMITE_HORARIO_VERSAO {
    text conta_id PK "PK (conta_id, versao)"
    integer versao PK
    text parceiro_id
    smallint inicio_noturno "19 a 22"
  }
  LIMITE_PEDIDO {
    text id PK
    text parceiro_id
    text conta_id
    text tipo
    text pessoa
    text periodo
    bigint valor_centavos
    text substitui FK
  }
  LIMITE_PEDIDO_DECISAO {
    text pedido_id PK, FK "uma decisao por pedido"
    text parceiro_id
    text decisao "aprovado, reprovado, substituido, cancelado"
  }
  FAIXA_APROVACAO_VERSAO {
    text conta_id PK, FK "PK (conta_id, versao)"
    integer versao PK
    text parceiro_id
    text origem
  }
  FAIXA_APROVACAO {
    text conta_id PK, FK "FK (conta_id, versao)"
    integer versao PK, FK
    smallint ordem PK
    text parceiro_id
    bigint ate_centavos "nulo so na ultima"
    smallint aprovacoes "1 a 10"
  }
  APROVACAO {
    text id PK
    text parceiro_id
    text conta_id FK "FK composta"
    text area "transacional ou cobranca.gestao"
    text tipo "tipoPendenciaSchema"
    text alvo_tipo UK "UK (alvo_tipo, alvo_id), sem FK: polimorfico"
    text alvo_id UK
    bigint valor_centavos
    smallint aprovacoes_necessarias
    integer faixa_versao
    timestamptz expira_em
    text situacao "pendente, aprovada, reprovada, cancelada, expirada"
    integer versao
  }
  APROVACAO_VOTO {
    text aprovacao_id PK, FK "PK (aprovacao_id, vinculo_id)"
    text vinculo_id PK "um voto por pessoa"
    text parceiro_id
    text voto "aprovar ou reprovar"
    bigint alcada_centavos
  }
  FERIADO {
    date data PK "referencia, so migracao"
    text nome
  }
```

**Legenda.** `transferencia` é a **intenção** do cliente (pedido recusado na entrada não vira linha); quando efetiva, aponta para a `operacao` que gravou os lançamentos. Toda mudança de situação grava um `transferencia_evento`. Limites são **versionados** (a vigente é a maior versão; sem linha vale o padrão do parceiro), e o uso é a soma de `limite_consumo` na janela. `aprovacao` é a **fila do cliente** (alçada por valor, Master e Operador): genérica, aponta para o registro de domínio por `alvo_tipo` + `alvo_id`, sem FK (D-UML-05). Não confundir com as solicitações da Sinergia (diagrama 6). `feriado` é tabela de referência, sem ligação.

Fonte: SDD-04 3.1 a 3.12; SDD-05 3.13 (`limite_versao.vigente_desde`).

---

## 4. Pix (SDD-05)

```mermaid
erDiagram
  CONTA ||--o{ PIX_CHAVE : "chaves"
  PIX_CHAVE ||--o{ PIX_CHAVE_EVENTO : "historia"
  PIX_CHAVE ||--o{ PIX_POSSE : "codigos de posse"
  PIX_POSSE ||--o{ PIX_POSSE_TENTATIVA : "tentativas"
  PIX_CHAVE ||--o{ PIX_REIVINDICACAO : "portabilidade e reivindicacao"
  CONTA ||--o{ PIX_CONSULTA : "consultas"
  CONTA ||--o{ PIX_ENVIO : "pagador"
  CONTA |o--o{ PIX_ENVIO : "destino interno"
  PIX_CONSULTA |o--o{ PIX_ENVIO : "destino resolvido"
  PIX_ENVIO ||--o{ PIX_ENVIO_EVENTO : "historia"
  OPERACAO |o--o| PIX_ENVIO : "debito"
  OPERACAO |o--o| PIX_ENVIO : "estorno na rejeicao"
  APROVACAO |o--o| PIX_ENVIO : "fila SDD-04"
  PIX_AGENDAMENTO |o--o{ PIX_ENVIO : "ocorrencias"
  PIX_RECEBIMENTO |o--o{ PIX_ENVIO : "devolucao_de"
  CONTA ||--o{ PIX_RECEBIMENTO : "recebedor"
  PIX_ENVIO |o--o| PIX_RECEBIMENTO : "liquidacao interna"
  PIX_ENVIO |o--o{ PIX_RECEBIMENTO : "devolucao de envio desta conta"
  PIX_CHAVE |o--o{ PIX_RECEBIMENTO : "chave usada"
  PIX_COBRANCA |o--o{ PIX_RECEBIMENTO : "txid conciliado"
  OPERACAO |o--o| PIX_RECEBIMENTO : "credito"
  CONTA ||--o{ PIX_COBRANCA : "QR gerados"
  PIX_CHAVE ||--o{ PIX_COBRANCA : "chave do QR"
  CONTA ||--o{ PIX_AGENDAMENTO : "agendados"
  PIX_AGENDAMENTO ||--o{ PIX_AGENDAMENTO_EVENTO : "historia"
  PIX_AGENDAMENTO |o--o| PIX_AGENDAMENTO : "substitui"
  PIX_CONSULTA |o..o{ PIX_AGENDAMENTO : "consulta_id sem FK"
  APROVACAO |o--o| PIX_AGENDAMENTO : "fila SDD-04"
  CONTA ||--o{ PIX_MED : "contestacoes"
  PIX_ENVIO |o--o{ PIX_MED : "lado pagador"
  PIX_RECEBIMENTO |o--o{ PIX_MED : "lado recebedor"
  PIX_ENVIO |o--o| PIX_MED : "devolucao pelo MED"
  BLOQUEIO |o--o| PIX_MED : "bloqueio cautelar"
  PIX_MED ||--o{ PIX_MED_EVENTO : "historia"

  CONTA {
    text id PK
  }
  OPERACAO {
    text id PK
  }
  APROVACAO {
    text id PK
  }
  BLOQUEIO {
    text id PK "SDD-03; ganha pix_med_id no SDD-05 3.13"
  }
  PIX_CHAVE {
    text id PK
    text parceiro_id
    text conta_id FK "FK composta"
    text tipo "cnpj, email, celular, aleatoria"
    text valor UK "UK parcial global enquanto viva"
    text origem
    text situacao "maquina no SDD-05 5"
    text dict_id
    integer versao
  }
  PIX_CHAVE_EVENTO {
    text chave_id PK, FK "PK (chave_id, versao)"
    integer versao PK
    text parceiro_id
    text situacao
    text ator_tipo "inclui dict"
  }
  PIX_POSSE {
    text id PK
    text parceiro_id
    text chave_id FK
    text codigo_hash "HMAC, nunca o codigo"
    timestamptz expira_em
  }
  PIX_POSSE_TENTATIVA {
    text posse_id PK, FK "PK (posse_id, numero)"
    smallint numero PK
    text parceiro_id
    boolean acertou
  }
  PIX_REIVINDICACAO {
    text id PK
    text parceiro_id
    text chave_id FK
    text tipo "portabilidade ou reivindicacao"
    text sentido "entrada ou saida"
    text dict_processo UK "UK (parceiro_id, dict_processo)"
    text situacao
    integer versao
  }
  PIX_CONSULTA {
    text id PK
    text parceiro_id
    text conta_id FK "FK composta"
    text vinculo_id "sem FK"
    text via "chave ou codigo"
    text resultado
    jsonb destino
    jsonb codigo
  }
  PIX_ENVIO {
    text id PK
    text parceiro_id
    text conta_id FK "FK composta, pagador"
    text finalidade "pagamento ou devolucao"
    text iniciacao
    text end_to_end_id UK
    text consulta_id FK
    text destino_conta_id FK "FK composta, so liquidacao interna"
    text liquidacao "interna ou spi"
    bigint valor_centavos
    text agendamento_id FK, UK "UK parcial (agendamento_id, ocorrencia)"
    date ocorrencia UK
    text devolucao_de FK
    text situacao
    text operacao_id FK, UK "unico parcial"
    text rejeicao_operacao_id FK
    text aprovacao_id FK, UK "unico parcial"
    integer versao
  }
  PIX_ENVIO_EVENTO {
    text envio_id PK, FK "PK (envio_id, versao)"
    integer versao PK
    text parceiro_id
    text situacao
    text ator_tipo "inclui spi"
  }
  PIX_RECEBIMENTO {
    text id PK
    text parceiro_id UK "UK (parceiro_id, end_to_end_id)"
    text conta_id FK "FK composta, recebedor"
    text end_to_end_id UK
    text natureza "pagamento ou devolucao"
    text origem "interna ou spi"
    text envio_interno_id FK
    text devolucao_de_envio FK
    text chave_id FK
    text cobranca_id FK, UK "UK parcial onde cobranca_unica"
    bigint valor_centavos
    text situacao "creditado ou recusado"
    text operacao_id FK
  }
  PIX_COBRANCA {
    text id PK
    text parceiro_id UK "UK (parceiro_id, txid)"
    text conta_id FK "FK composta"
    text chave_id FK
    text tipo "estatico ou dinamico"
    bigint valor_centavos "nulo = valor livre"
    text txid UK
    text situacao "ativa ou removida"
  }
  PIX_AGENDAMENTO {
    text id PK
    text parceiro_id
    text conta_id FK "FK composta"
    text consulta_id
    bigint valor_centavos
    date primeira_data
    text recorrencia
    text situacao
    text substitui FK
    text aprovacao_id FK
    integer versao
  }
  PIX_AGENDAMENTO_EVENTO {
    text agendamento_id PK, FK "PK (agendamento_id, versao)"
    integer versao PK
    text parceiro_id
    text situacao
    date ocorrencia "ocorrencia afetada"
  }
  PIX_MED {
    text id PK
    text parceiro_id
    text lado "pagador ou recebedor"
    text conta_id FK "FK composta"
    text envio_id FK "lado pagador"
    text recebimento_id FK "lado recebedor"
    text dict_notificacao UK "UK (parceiro_id, dict_notificacao)"
    text situacao
    bigint valor_contestado_centavos
    text bloqueio_id FK
    text devolucao_envio_id FK
    integer versao
  }
  PIX_MED_EVENTO {
    text med_id PK, FK "PK (med_id, versao)"
    integer versao PK
    text parceiro_id
    text situacao
  }
  SIM_DICT_CHAVE {
    text valor PK "so dev e demo; dado de plataforma"
    text ispb
    text parceiro_id "nulo se a chave e de fora"
    text conta_id
    text comportamento "aceita, rejeita, sem_resposta, lenta"
    boolean ativa
  }
```

**Legenda.** Três blocos: **chaves** (`pix_chave` com eventos, posse e portabilidade/reivindicação), **saída** (`pix_consulta` → `pix_envio`, que pode vir de agendamento ou ser devolução de um recebido) e **entrada** (`pix_recebimento`, conciliado com `pix_cobranca` pelo txid). O **MED** liga um envio (lado pagador) ou um recebimento (lado recebedor) a um bloqueio cautelar do SDD-03 e à devolução. Envio e recebimento apontam para a `operacao` que moveu o dinheiro; a contrapartida do SPI é a conta interna `interna:{p}:pix`. `sim_dict_chave` é o dublê do DICT, só em `dev` e `demo` (D-UML-06). A UK de `pix_chave.valor` é **global** de propósito: uma chave viva só existe em uma conta do core, de qualquer parceiro (RN-PIX-13).

Fonte: SDD-05 3.1 a 3.15.

---

## 5. Boleto e DDA (SDD-06)

```mermaid
erDiagram
  CONTA ||--o{ BOLETO_CONSULTA : "consultou"
  DDA_BOLETO |o--o{ BOLETO_CONSULTA : "entrada dda"
  CONTA ||--o{ PAGAMENTO_BOLETO : "paga"
  BOLETO_CONSULTA ||--o{ PAGAMENTO_BOLETO : "consulta confirmada"
  BOLETO_CONSULTA |o--o{ PAGAMENTO_BOLETO : "reconsulta na execucao"
  PAGAMENTO_BOLETO ||--o{ PAGAMENTO_BOLETO_EVENTO : "historia"
  BOLETO_CONSULTA |o..o{ PAGAMENTO_BOLETO_EVENTO : "consulta da tentativa, sem FK"
  OPERACAO |o--o| PAGAMENTO_BOLETO : "efetivou"
  OPERACAO |o--o| PAGAMENTO_BOLETO : "boleto_devolucao"
  APROVACAO |o--o| PAGAMENTO_BOLETO : "fila SDD-04"
  DDA_BOLETO |o--o{ PAGAMENTO_BOLETO : "veio do DDA"
  EMPRESA ||--o{ DDA_ADESAO : "adesoes"
  EMPRESA ||..o{ DDA_BOLETO : "empresa_id sem FK"
  DDA_CARGA ||--o{ DDA_BOLETO : "primeira carga"
  DDA_BOLETO ||--o{ DDA_BOLETO_EVENTO : "historia"
  DDA_CARGA ||--o{ DDA_BOLETO_EVENTO : "trouxe a mudanca"

  CONTA {
    text id PK
  }
  OPERACAO {
    text id PK
  }
  APROVACAO {
    text id PK
  }
  EMPRESA {
    text id PK "SDD-01 3.3"
  }
  BOLETO_CONSULTA {
    text id PK
    text parceiro_id
    text conta_id FK "FK composta"
    text finalidade "cliente ou execucao"
    text entrada "linha, barras, dda"
    text codigo_barras "44 digitos"
    text dda_boleto_id FK
    date data_referencia
    text resultado "ok, nao_encontrado, baixado, recusado"
    text id_base "id do boleto na base"
    bigint valor_cobrado_centavos
    jsonb resposta_base
    timestamptz valida_ate
  }
  PAGAMENTO_BOLETO {
    text id PK
    text parceiro_id
    text conta_id FK "FK composta"
    text origem "codigo ou dda"
    text dda_boleto_id FK
    text consulta_id FK
    text consulta_execucao_id FK
    text id_base UK "UK parcial (conta_id, id_base) em curso"
    bigint valor_centavos
    date data_pagamento
    boolean agendado
    text situacao "maquina no SDD-06 5"
    text operacao_id FK, UK "unico parcial"
    text devolucao_operacao_id FK
    text aprovacao_id FK, UK "unico parcial"
    text forma_liquidacao "str ou compensacao"
    integer versao
  }
  PAGAMENTO_BOLETO_EVENTO {
    text pagamento_id PK, FK "PK (pagamento_id, versao)"
    integer versao PK
    text parceiro_id
    text situacao
    text consulta_id
  }
  DDA_ADESAO {
    text id PK "uuid v5 da chave de idempotencia"
    text parceiro_id
    text empresa_id FK
    text ato "aderir ou cancelar"
    text resultado "ativa, cancelada, recusada"
    text termo_versao
    text vinculo_id
  }
  DDA_CARGA {
    text id PK
    text parceiro_id UK "UK (parceiro_id, resumo)"
    text origem "base ou simulador"
    text resumo UK "SHA-256 da carga"
    integer itens
  }
  DDA_BOLETO {
    text id PK
    text parceiro_id UK "UK (parceiro_id, empresa_id, id_base)"
    text empresa_id UK
    text id_base UK
    text codigo_barras
    date vencimento
    bigint valor_original_centavos
    text situacao_base "aberto, baixado, liquidado"
    text primeira_carga_id FK
    integer versao
  }
  DDA_BOLETO_EVENTO {
    text dda_boleto_id PK, FK "PK (dda_boleto_id, versao)"
    integer versao PK
    text parceiro_id
    text carga_id FK
    jsonb campos "de, para"
  }
  SIMULADOR_BOLETO_REGISTRADO {
    text id_base PK "esquema simulador, so demo"
    text codigo_barras UK
    text situacao
    bigint pago_centavos
  }
```

**Legenda.** `boleto_consulta` guarda **toda** resposta da base (inclusive as negativas): é a prova do que a base disse. `pagamento_boleto` é a intenção confirmada pelo cliente; aponta para a consulta que ele viu e, na execução, para a reconsulta usada no débito. A UK parcial (`conta_id`, `id_base`) impede dois pagamentos em curso do mesmo boleto na mesma conta. O **DDA** é da empresa, não da conta: `dda_adesao` registra cada ato e `dda_boleto` guarda o que a base mandou, com eventos por carga. `simulador.boleto_registrado` fica em outro esquema, só em demo, e o core não lê (D-UML-06). A liquidação (`liquidacao_boleto`) não tem coluna de ligação (D-UML-09).

Fonte: SDD-06 3.1 a 3.9.

---

## 6. Workflow de aprovação da Sinergia (SDD-08)

```mermaid
erDiagram
  PAPEL_APROVACAO ||--o{ PAPEL_MEMBRO : "membros"
  SOLICITACAO |o--o{ PAPEL_MEMBRO : "aprovou a inclusao"
  TIPO_MUDANCA ||--o{ FLUXO_APROVACAO : "versoes do fluxo"
  PAPEL_APROVACAO ||--o{ FLUXO_APROVACAO : "responsavel pela reprovacao"
  SOLICITACAO |o--o{ FLUXO_APROVACAO : "aprovou a versao"
  FLUXO_APROVACAO ||--|{ FLUXO_APROVACAO_CAIXA : "caixinhas"
  PAPEL_APROVACAO ||--o{ FLUXO_APROVACAO_CAIXA : "papel que aprova"
  FLUXO_APROVACAO ||--|{ FLUXO_APROVACAO_SOLICITANTE : "quem pode abrir"
  PAPEL_APROVACAO ||--o{ FLUXO_APROVACAO_SOLICITANTE : "papel que abre"
  TIPO_MUDANCA ||--o{ SOLICITACAO : "tipo"
  PARCEIRO |o--o{ SOLICITACAO : "alvo, nulo em cadastro"
  SOLICITACAO ||--|{ SOLICITACAO_RODADA : "rodadas"
  FLUXO_APROVACAO ||--o{ SOLICITACAO_RODADA : "fluxo da rodada"
  SOLICITACAO_RODADA ||--|{ SOLICITACAO_CAIXA : "caixinhas copiadas"
  PAPEL_APROVACAO ||--o{ SOLICITACAO_CAIXA : "papel"
  SOLICITACAO_CAIXA ||--o| SOLICITACAO_DECISAO : "decisao"
  SOLICITACAO |o..o{ TRILHA : "solicitacao_id sem FK"

  PARCEIRO {
    text id PK
  }
  TRILHA {
    bigint seq PK
  }
  PAPEL_APROVACAO {
    text id PK "ex. diretor_comercial"
    text nome
    text situacao "ativo ou inativo"
    bigint versao
  }
  PAPEL_MEMBRO {
    text id PK
    text papel_id FK, UK "UK parcial (papel_id, operador_id) onde fim nulo"
    text operador_id UK "sem tabela de operador no core"
    text nome_exibicao
    timestamptz inicio
    timestamptz fim "nulo = ativo"
    text solicitacao_id FK "nulo so na semente"
  }
  TIPO_MUDANCA {
    text codigo PK "ex. parceiro.cadastrar"
    text nome
    text origem "retaguarda, cms, plataforma"
    text escopo "parceiro ou plataforma"
    boolean ativo
  }
  FLUXO_APROVACAO {
    text tipo PK, FK "PK (tipo, versao)"
    integer versao PK
    text papel_responsavel_reprovacao FK
    text motivo
    text solicitacao_id FK "nulo so na semente"
  }
  FLUXO_APROVACAO_CAIXA {
    text tipo PK, FK "FK (tipo, versao)"
    integer versao PK, FK
    text papel_id PK, FK
    smallint ordem
  }
  FLUXO_APROVACAO_SOLICITANTE {
    text tipo PK, FK "FK (tipo, versao)"
    integer versao PK, FK
    text papel_id PK, FK
  }
  SOLICITACAO {
    text id PK
    bigint numero UK "identity, numero curto"
    text tipo FK
    text parceiro_id FK "nulo em parceiro.cadastrar e aprovacao.*"
    text alvo_chave UK "UK parcial: uma aberta por alvo"
    text origem "retaguarda ou cms"
    text situacao "pendente, reprovada, desatualizada, aprovada, cancelada"
    integer rodada
    text solicitante
    bigint versao
  }
  SOLICITACAO_RODADA {
    text solicitacao_id PK, FK "PK (solicitacao_id, rodada)"
    integer rodada PK
    text fluxo_tipo FK "FK (fluxo_tipo, fluxo_versao)"
    integer fluxo_versao FK
    jsonb dados
    jsonb antes
    bigint versao_base_alvo
    text nota
  }
  SOLICITACAO_CAIXA {
    text solicitacao_id PK, FK "FK (solicitacao_id, rodada)"
    integer rodada PK, FK
    text papel_id PK, FK
    smallint ordem
  }
  SOLICITACAO_DECISAO {
    text id PK
    text solicitacao_id FK, UK "FK (solicitacao_id, rodada, papel_id) para a caixa"
    integer rodada FK, UK
    text papel_id FK, UK "UK (solicitacao_id, rodada, papel_id)"
    text operador_id UK "UK (solicitacao_id, rodada, operador_id)"
    text decisao "aprovada ou reprovada"
    text comentario "obrigatorio em reprovada"
  }
```

**Legenda.** Aprovação **das mudanças da Sinergia** (cadastro e configuração de parceiro, marca e conteúdo do CMS, o próprio workflow), não das operações do cliente. Papéis, membros, tipos e fluxos são **da plataforma** e não têm `parceiro_id`, por decisão do SDD-08 (exceção declarada ao P5). Cada `solicitacao` tem rodadas; cada rodada copia as caixinhas do fluxo vigente; cada caixinha recebe no máximo uma decisão. A situação da caixinha (aprovada, reprovada, falta, encerrada) é **derivada**, nunca gravada. A mudança aplicada vai para a `trilha` com `solicitacao_id`. Mudanças em papel e fluxo também passam por solicitação (`papel_membro.solicitacao_id`, `fluxo_aprovacao.solicitacao_id`).

Fonte: SDD-08 3.1 a 3.10.

---

## 7. Do core simulado de hoje para o alvo

Hoje o core é um arquivo JSON local (`apps/core/src/repositorio.ts`, estado validado por `estadoSchema`). O que vira tabela:

| Hoje (`apps/core`)                              | Alvo                                                    | Fonte            |
| ----------------------------------------------- | ------------------------------------------------------- | ---------------- |
| `contas` (`contaCoreSchema`)                    | `core.conta` (cliente) + contas internas por parceiro   | SDD-00 3.2, 10.1 |
| `lancamentos` (`lancamentoCoreSchema`)          | `core.lancamento`, sempre dentro de uma `core.operacao` | SDD-00 3.2, 3.3  |
| `comprovantes` (`comprovanteCoreSchema`)        | `core.operacao` (o `id` do comprovante é o da operação) | SDD-00 3.2       |
| `boletos` (`boletoCoreSchema`, compensar)       | cobrança, fora deste arquivo (SDD-07)                   | SDD-07           |
| semente (`semente.ts`: `atlas`, `nova-rota`...) | `core.parceiro` e saldo inicial por operação `abertura` | SDD-00 P8, 3.2   |

---

## 8. Dúvidas: onde as fontes divergem

Cada linha diz o que diverge, onde, e a recomendação do arquiteto. Nada aqui muda SDD: a correção vai para o SDD dono ou para a migração, por cartão próprio.

| Id       | O que diverge                                                                                                                                                                                                                                                                                                                                                                                                            | Onde                                                                        | Recomendação                                                                                                                                                                                                                                                                                                        |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D-UML-01 | `operacao.tipo` de transferência: o SDD-00 usa `transferencia`; o SDD-04 usa `ted`, `tef` e `ted_devolucao` e remete à convivência no seu 10.2.                                                                                                                                                                                                                                                                          | SDD-00 3.2 (`operacao`); SDD-04 3.12                                        | Vale o SDD-04 para toda operação nova. `transferencia` fica só para registros migrados do simulado. Atualizar a lista do SDD-00 quando ele for revisado.                                                                                                                                                            |
| D-UML-02 | **FK simples x FK composta.** `conta`, `empresa` e `perfil_tarifa` têm UK (`id`, `parceiro_id`) para FK composta (ADR-001 1.1), mas `operacao`, `aprovacao`, `bloqueio`, `favorecido`, `pix_*` e `boleto_consulta` não, e quem aponta para eles usa FK simples (ex.: `lancamento.operacao_id`, `bloqueio_liberacao.bloqueio_id`, `dda_adesao.empresa_id`, `transferencia.aprovacao_id`).                                 | SDD-00 3.2; SDD-03 3.3; SDD-04 3.1, 3.3; SDD-05 3.3 a 3.11; SDD-06 3.2, 3.4 | Usar o mesmo padrão em tudo: UK (`id`, `parceiro_id`) em toda tabela que é apontada e FK composta (`x_id`, `parceiro_id`) em toda ligação entre tabelas de parceiro. Custo baixo (um índice a mais por tabela) e o banco recusa ligar registros de parceiros diferentes, mesmo com defeito no repositório escopado. |
| D-UML-03 | **Ligações sem FK declarada** (linhas tracejadas): `idempotencia.parceiro_id`; `limite_consumo`, `limite_horario_versao` e `limite_pedido` (`conta_id`); `aprovacao.faixa_versao`; `aprovacao_voto.vinculo_id`; `pix_consulta.vinculo_id`; `pix_agendamento.consulta_id`; `pagamento_boleto_evento.consulta_id`; `dda_boleto.empresa_id`; `trilha` (`parceiro_id`, `conta_id`, `solicitacao_id`); `trilha_selo.ate_seq`. | SDDs 00, 04, 05, 06, 08                                                     | Declarar FK em todas, menos em `trilha` e `trilha_selo`: a trilha deve gravar mesmo quando o alvo é recusado ou de plataforma, e não pode falhar por integridade referencial. Escrever essa exceção no SDD-00 9.                                                                                                    |
| D-UML-04 | `CHECK` de `conta.empresa_id`: o SDD-01 diz `(natureza = 'cliente') = (empresa_id IS NOT NULL)`; o SDD-03 diz `natureza = 'interna' OR empresa_id IS NOT NULL`, que permite conta interna com empresa.                                                                                                                                                                                                                   | SDD-01 3.4; SDD-03 3.1                                                      | Vale o do SDD-01 (mais estrito; o próprio texto do SDD-03 diz "nulo só quando interna"). Uma só migração cria a coluna e o `CHECK`.                                                                                                                                                                                 |
| D-UML-05 | `aprovacao.alvo_tipo`: o SDD-04 diz que o Pix registra `pix` e pagamentos registram `pagamento`; o SDD-05 usa `pix_envio` e `pix_agendamento`; o SDD-06 usa `pagamento_boleto`.                                                                                                                                                                                                                                          | SDD-04 3.9; SDD-05 3.13; SDD-06 4 (linhas 328, 347)                         | `alvo_tipo` = nome da tabela do alvo (`transferencia`, `pix_envio`, `pix_agendamento`, `pagamento_boleto`), como o próprio SDD-04 faz com `transferencia`. Pôr um `CHECK` com a lista e ampliá-lo na migração de cada SDD.                                                                                          |
| D-UML-06 | Dublês de sistemas externos: o Pix põe `sim_dict_chave` **no esquema `core`** (migração só em dev e demo); o boleto põe `boleto_registrado` num **esquema `simulador`** separado, com papel próprio, que o core não lê.                                                                                                                                                                                                  | SDD-05 3.12; SDD-06 3.7                                                     | Seguir o SDD-06 para os dois: esquema `simulador`, papel `simulador_app`, nada de dublê no esquema `core`. Fica impossível o código de produção ler dado simulado por engano.                                                                                                                                       |
| D-UML-07 | `tarifa.perfil_id` e `perfil_versao` guardam a versão usada no cálculo, mas sem FK para `perfil_tarifa_versao`.                                                                                                                                                                                                                                                                                                          | SDD-03 3.4                                                                  | FK composta (`perfil_id`, `perfil_versao`) → `perfil_tarifa_versao(perfil_id, versao)`: é a prova da regra aplicada e não pode apontar para versão inexistente.                                                                                                                                                     |
| D-UML-08 | Ligação MED ↔ bloqueio nos dois sentidos: `pix_med.bloqueio_id` (com `UPDATE`) e `bloqueio.pix_med_id` (coluna nova). Além disso, o `CHECK` de `bloqueio.tipo` do SDD-03 não tem `cautelar_pix`.                                                                                                                                                                                                                         | SDD-05 3.11, 3.13; SDD-03 3.2                                               | Manter só `bloqueio.pix_med_id` (gravado no `INSERT`, tabela só de inclusão) e achar o bloqueio do MED por ela; tirar `pix_med.bloqueio_id`. A migração do Pix amplia o `CHECK` de `bloqueio.tipo` (já previsto no SDD-05 3.13).                                                                                    |
| D-UML-09 | A operação `liquidacao_boleto` existe, mas `pagamento_boleto` não tem coluna que aponte para ela (tem para o débito e para a devolução).                                                                                                                                                                                                                                                                                 | SDD-06 3.2, 3.9, I6-02                                                      | Acrescentar `liquidacao_operacao_id` (FK → `operacao`, nulo, preenchido uma vez) se a liquidação for por pagamento; se for em lote, uma tabela de ligação `liquidacao_boleto_item`. Decidir junto com o SDD de integração (D6-01).                                                                                  |
| D-UML-10 | Domínio de `ator_tipo`: SDD-00 tem `vinculo`, `operador`, `sistema`; o SDD-01 acrescenta `pessoa`; o SDD-05 usa `dict` e `spi` nos eventos do Pix.                                                                                                                                                                                                                                                                       | SDD-00 3.2; SDD-01 3.9; SDD-05 3.2, 3.7                                     | Uma lista única no contrato: `pessoa`, `vinculo`, `operador`, `sistema`. Sistemas externos entram como `sistema` com `ator_id` `dict` ou `spi`, para a trilha e as operações não precisarem de valores novos.                                                                                                       |
| D-UML-11 | `favorecido` está em "só inclusão" no título, mas recebe `UPDATE` em `versao`.                                                                                                                                                                                                                                                                                                                                           | SDD-04 3.3, 3.12                                                            | Vale a tabela de privilégios (3.12): `favorecido` tem `UPDATE` só em `versao`; `favorecido_versao` é só inclusão. Corrigir o título na revisão do SDD-04.                                                                                                                                                           |
| D-UML-12 | `operador_id` (SDD-08) e `ator_id` de operador apontam para pessoas da Sinergia, mas nenhum SDD lido cria tabela de operador no core.                                                                                                                                                                                                                                                                                    | SDD-08 3.2, 3.8; SDD-00 3.2                                                 | Manter `text` sem FK, vindo do `X-Ator`, até o SDD do SSO da retaguarda dizer onde mora o operador. Não criar tabela de operador no core antes disso.                                                                                                                                                               |
