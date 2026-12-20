# UML · Sequência de pagar boleto e de pagar pelo DDA

**Situação:** proposta do arquiteto, para os devs de backend e de front · **Data:** 19/12/2026 · **Cartão:** P82-ARQ-UML-SEQ-BOLETO · **Fonte principal:** [SDD-06](../sdd/SDD-06-boleto-dda.md) (boleto e DDA) · **Usa de:** [SDD-00](../sdd/SDD-00-fundacao.md) (transação, idempotência, erros), [SDD-04](../sdd/SDD-04-transferencias-aprovacoes.md) (fila de Aprovações, limites, alçada, agendados), [SDD-B1](../sdd/SDD-B1-bff-ib.md) (BFF do IB e do app), [SDD-10](../sdd/SDD-10-logs-compliance.md) (trilha).

Este arquivo só **desenha** o que o SDD-06 já decide. Não cria regra. Onde as fontes divergem, o ponto aparece no diagrama como **⚠ DQ-n** e está explicado, com recomendação, na seção [Dúvidas](#dúvidas-onde-as-fontes-divergem). Os números R6-nn, RN-BD-nn e D6-nn são os do SDD-06.

**Hoje × alvo.** Hoje o `apps/core` **não** tem pagamento de boleto nem DDA, e o `apps/bff` não tem as rotas: tudo roda no navegador, em `apps/ib/src/servicos/simulado/pagamentos.ts` e `dda.ts` (SDD-06 10.1). Os diagramas mostram o **alvo** (core em Node sobre Postgres no Supabase, SDD-00). A Núclea aparece como a porta `BaseBoletos` (SDD-06 5.1); nesta fase ela é o **simulador** (`simulador.boleto_registrado`, 3.7), e a integração real é a D6-01.

## Participantes

Os mesmos nomes valem em todos os diagramas.

| Nome no diagrama | O que é                                                                                               | Fonte                    |
| ---------------- | ----------------------------------------------------------------------------------------------------- | ------------------------ |
| `Usuario`        | vínculo da empresa (Operador ou Master) no IB web ou no app                                           | SDD-06 2.1               |
| `Front`          | IB web ou app; só fala com o BFF, nunca com o core                                                    | `arquitetura.md`, SDD-00 |
| `BFF`            | BFF dos clientes (um só para web e app, `X-Canal`); converte reais ↔ centavos e traduz erros          | SDD-B1, SDD-06 4.5       |
| `Core`           | API `/core/v1` e domínio de pagamentos                                                                | SDD-06 4.2               |
| `BD`             | Postgres, esquema `core` (`boleto_consulta`, `pagamento_boleto`, `operacao`, `lancamento`, `trilha`…) | SDD-06 3                 |
| `Nuclea`         | porta `BaseBoletos` (consulta, baixa, DDA); simulada nesta fase                                       | SDD-06 5.1, D6-01        |
| `Fila`           | fila genérica de Aprovações (`aprovacao`) e seus executores                                           | SDD-04 3.9 e 6.3         |
| `Liquidante`     | porta `LiquidanteBoleto` (STR ou compensação); simulada nesta fase                                    | SDD-06 5.1, R6-31        |
| `Tarefa`         | tarefas do ator `sistema`: agendados, liquidação, carga do DDA, expiração                             | SDD-06 R6-17, R6-32      |

Regra que atravessa todos os diagramas: **a Núclea e o liquidante nunca são chamados com trava aberta** (SDD-06 6.1). Toda chamada externa fica **fora** da transação; a transação só grava.

---

## 1. Consultar o boleto (linha digitável ou código de barras)

```mermaid
sequenceDiagram
  autonumber
  actor Usuario
  participant Front
  participant BFF
  participant Core
  participant Nuclea as Nuclea (BaseBoletos)
  participant BD

  Usuario->>Front: digita ou cola a linha (47) ou o código de barras (44)
  Front->>Front: lerCodigoBoleto: tamanho, DV, fator (só aviso na tela)
  Front->>BFF: GET /api/contas/{c}/pagamentos/codigo?codigo=
  alt começa com 8 ou tem 48 dígitos (arrecadação)
    BFF-->>Front: responde pelo simulado de hoje (D6-11)
  else boleto de cobrança
    BFF->>Core: POST /core/v1/contas/{c}/boletos/consultas + Idempotency-Key gerada pelo BFF
    Core->>Core: sessão, tr.incluir, produto pagamentos (401, 403)
    Core->>Core: R6-01 a R6-03: limpa, confere tamanho e DV, converte para 44 dígitos
    alt DV ou tamanho errado
      Core-->>BFF: 422 codigo_invalido (a Núclea NÃO é chamada)
    else código válido
      Note over Core,Nuclea: fora de transação, sem trava. Timeout pagamentos.boleto.timeoutBaseMs
      Core->>Nuclea: consultar(codigoBarras, dataReferencia = hoje ou data do agendamento)
      alt falha técnica ou timeout
        Nuclea--xCore: ErroBaseIndisponivel
        Core-->>BFF: 503 base_indisponivel, Retry-After 5 (nada gravado, só log técnico)
      else respondeu
        Nuclea-->>Core: ok, baixado, nao_encontrado ou recusado
        Core->>BD: INSERT boleto_consulta (inclusive negativa), valida_ate = agora + 15 min
        alt ok
          Core-->>BFF: 201 consulta: id, validaAte, beneficiário e pagador mascarados, valores da base, faixa, aceitaParcial, agendavelAte
        else nao_encontrado
          Core-->>BFF: 404 boleto_nao_encontrado
        else baixado ou liquidado
          Core-->>BFF: 409 boleto_ja_pago
        else recusado pela regra da base
          Core-->>BFF: 422 recusado_pela_base (mensagem da base)
        end
      end
    end
    BFF-->>Front: documento em reais (multa, juros, desconto e total são os da base)
  end
  Front-->>Usuario: mostra os dados para conferir e o valor a pagar
```

**Legenda.** O usuário informa o código; o front faz só a validação de tela. O core confere os dígitos **antes** de gastar uma chamada à Núclea; com o código válido, consulta a base e grava a resposta (positiva ou negativa) em `boleto_consulta`, que é a prova do que a base disse (RN-BD-39). O core **não calcula** juros, multa nem desconto: usa os da base (R6-12). A consulta vale 15 minutos e só para a conta e o vínculo que a fizeram (R6-10). Falha técnica da base não grava nada e não permite pagar "às cegas" (R6-08, RN-BD-40). ⚠ **DQ-5:** consulta para data futura depende do que a Núclea oferece.
**Origem:** SDD-06 R6-01 a R6-11, 4.2 (`POST /boletos/consultas`), 4.5 (tradução do BFF), 6.1 (linha "Consulta"); RN-BD-01 a RN-BD-10, RN-BD-40.

---

## 2. Pagar boleto agora (imediato), com reconsulta, limite e alçada

```mermaid
sequenceDiagram
  autonumber
  actor Usuario
  participant Front
  participant BFF
  participant Core
  participant Nuclea as Nuclea (BaseBoletos)
  participant BD
  participant Fila as Fila (SDD-04)
  participant Tarefa as Tarefa de liquidação

  Usuario->>Front: confirma valor e data = hoje, informa senha e token
  Front->>BFF: POST /api/contas/{c}/pagamentos (id do pedido, consulta, valor, confirmacao)
  BFF->>Core: POST /core/v1/contas/{c}/pagamentos-boleto, Idempotency-Key = id do pedido, valor em centavos
  Core->>BD: idempotência: mesma chave já respondida?
  alt chave já usada com o mesmo pedido
    Core-->>BFF: resposta guardada, Idempotent-Replayed true
  else chave nova
    Note over Core: Checagens de entrada sem trava, na ordem do SDD-06 seção 7
    Core->>Core: 404 consulta_inexistente, 409 consulta_expirada (R6-10)
    Core->>Core: 422 confirmacao_invalida (R6-19), 422 valor_acima_do_limite (R6-22)
    Core->>Core: 422 valor_fora_da_faixa ou parcial_nao_permitido (R6-13), 422 data_invalida (R6-15)
    Note over Core,Nuclea: Reconsulta fora da transação (R6-14). ⚠ DQ-3
    Core->>Nuclea: consultar(codigoBarras, hoje)
    Nuclea-->>Core: resposta nova
    Core->>BD: INSERT boleto_consulta (finalidade execucao)
    alt base fora, não encontrado, já pago ou valor confirmado não é mais aceito
      Core-->>BFF: 503 base_indisponivel, 404, 409 boleto_ja_pago ou 409 valor_alterado com a nova consulta
      Note over Core: nada debitado, confirmação não consumida
    else mesmo id_base e valor confirmado continua aceito
      Core->>BD: BEGIN, trava conta do cliente e boleto_saida (ordem global SDD-04 6.1)
      Core->>BD: R6-07 pagamento integral local ainda não liquidado? R6-21 pagamento em curso?
      alt já pago localmente ou em curso
        Core->>BD: ROLLBACK
        Core-->>BFF: 409 boleto_ja_pago ou 409 pagamento_em_curso
      else livre
        Core->>Core: precisaAprovacao(alçada do vínculo, valor) OU conferirLimite(Pagamentos, pessoa do beneficiário) falhou? (R6-23, R6-24) ⚠ DQ-1 ⚠ DQ-2
        alt acima da alçada ou do limite
          Core->>BD: INSERT pagamento_boleto aguardando_aprovacao, consome confirmação
          Core->>Fila: criar item tipo Boleto, alvo pagamento_boleto (SDD-04 R4-25)
          Core->>BD: trilha pagamento_boleto.criar, COMMIT
          Core-->>BFF: 201 resultado aprovacao (nada debitado, nada consumido, saldo não conferido)
        else dentro da alçada e do limite
          Core->>Core: 422 conta_indisponivel (R6-20), 422 saldo_insuficiente pelo disponível travado
          Core->>BD: INSERT pagamento_boleto efetivado, operacao pagamento_boleto
          Core->>BD: lançamentos: menos valor na conta, mais valor em boleto_saida
          Core->>BD: consumirLimite Pagamentos, evento, autenticação, data contábil (R6-30), idempotência, trilha
          Core->>BD: COMMIT
          Core-->>BFF: 201 resultado efetivado com comprovante
          Core-)Tarefa: acorda a liquidação (depois do COMMIT, R6-32)
        end
      end
    end
  end
  BFF-->>Front: registrada, aprovacao ou erro traduzido (SDD-06 seção 7)
  Front-->>Usuario: comprovante, aviso de aprovação ou mensagem
```

**Legenda.** O pagamento nasce de uma consulta válida. Antes de debitar, o core **consulta a Núclea de novo** (fora da transação) e só segue se o boleto é o mesmo e o valor que o usuário confirmou ainda é aceito; senão devolve `valor_alterado` com o valor novo e o usuário confirma de novo com chave nova (R6-14, RN-BD-08). Com a conta travada, o core impede pagar duas vezes o mesmo boleto na mesma conta (R6-07, R6-21). A decisão **alçada ou limite** escolhe entre ir para a fila (nada debitado) e efetivar na hora (débito, consumo de limite e comprovante na mesma transação). A liquidação só começa depois do `COMMIT`.
**Origem:** SDD-06 R6-10, R6-13 a R6-15, R6-19 a R6-24, R6-30, R6-34, seção 6.1 (linha "Pagamento imediato"), seção 7 (ordem das checagens); matriz 5.2 ("acima da alçada **ou do limite** vai para Aprovações"); SDD-04 R4-20, R4-21, R4-25.

---

## 3. Decisão: fila, efetiva ou agenda

```mermaid
flowchart TD
  A["Pedido de pagamento aceito nas checagens de entrada<br/>(R6-10, R6-13, R6-15, R6-19, R6-21, R6-22)"] --> B{"Valor acima da alçada do vínculo?<br/>precisaAprovacao (SDD-04 R4-20)"}
  B -- sim --> F["aguardando_aprovacao<br/>item na fila tipo Boleto<br/>nada debitado"]
  B -- não --> C{"Cabe no limite Pagamentos?<br/>por operação e do período, pessoa do beneficiário<br/>(R6-24) ⚠ DQ-2"}
  C -- não --> F
  C -- sim --> D{"Data do pagamento"}
  D -- "hoje" --> E["Reconsulta ok, conta ativa, saldo disponível<br/>→ efetivado (débito agora)"]
  D -- "futura (dia útil, até o vencimento)" --> G["agendado<br/>sem reserva de saldo nem de limite (R6-16)"]
  F --> H{"Última aprovação (SDD-04 R4-30)<br/>reconsulta, conta, saldo, em curso<br/>limite NÃO reconferido ⚠ DQ-4"}
  H -- "valor mudou ⚠ DQ-6" --> I["voto desfeito, item segue pendente<br/>até expirar no fim do dia ou ser cancelado"]
  H -- "data ≤ hoje" --> E
  H -- "data > hoje" --> G
  F -- "reprovado, cancelado, expirado no fim do dia da data (R6-26)" --> J["situação final, nada debitado"]
  G -- "tarefa de agendados no dia (diagrama 5)" --> E
```

**Legenda.** Resume as decisões que os diagramas 2, 4 e 5 tomam. Alçada e limite **juntos** decidem a fila: estourar qualquer um dos dois manda para Aprovações (não é erro). Dentro dos dois, a data decide entre efetivar agora e agendar. Depois da aprovação final, o limite do período **não** é reconferido: a aprovação é o que autoriza passar dele (R6-25), e o consumo é gravado mesmo acima de 100%.
**Origem:** SDD-06 R6-15, R6-16, R6-23 a R6-26, máquina de estados da seção 5; matriz 5.2 (Pagar boleto e DDA); SDD-04 R4-20, R4-30.

---

## 4. Aprovação final de um pagamento de boleto

```mermaid
sequenceDiagram
  autonumber
  actor Aprovador as Aprovador (Master ou Operador com tr.aprovar)
  participant Front
  participant BFF
  participant Fila as Core: Fila (SDD-04)
  participant Exec as Core: executor pagamento_boleto
  participant Nuclea as Nuclea (BaseBoletos)
  participant BD

  Aprovador->>Front: aprova o item, senha e token
  Front->>BFF: POST /api/contas/{c}/aprovacoes/decisoes
  BFF->>Fila: rotas de Aprovações do SDD-04 (4.2)
  Fila->>Fila: podeAprovar por item, não aprova o que iniciou (acao_sobre_si)
  Note over Exec,Nuclea: Passo novo proposto ao SDD-04 6.3: preparar, fora da transação do voto
  Fila->>Exec: preparar(alvoId)
  Exec->>Nuclea: consultar(codigoBarras, hoje)
  Nuclea-->>Exec: resposta
  Exec->>BD: INSERT boleto_consulta (finalidade execucao)
  Exec-->>Fila: preparo (reconsulta)
  Fila->>BD: BEGIN, trava contas, aprovacao FOR UPDATE, conta os votos
  alt não é o último voto
    Fila->>BD: grava o voto, COMMIT (reconsulta preparada fica sem efeito)
  else último voto
    Fila->>Exec: executar(tx, alvoId, preparo)
    alt reconsulta falhou ou valor não é mais aceito ⚠ DQ-6
      Exec-->>Fila: erro valor_alterado, boleto_ja_pago, boleto_nao_encontrado ou base_indisponivel
      Fila->>BD: desfaz o voto, item segue pendente
      Fila-->>BFF: item em recusadas com o código
    else reconsulta ok
      Exec->>BD: confere conta ativa, saldo disponível, R6-07 e R6-21 (limite não, ⚠ DQ-4)
      alt data do pagamento ≤ hoje
        Exec->>BD: efetivado: operação, lançamentos, consumirLimite, comprovante
      else data futura
        Exec->>BD: agendado
      end
      Fila->>BD: item aprovada, trilha aprovacao.* e pagamento_boleto.situacao, COMMIT
      Fila-->>BFF: item em aprovadas
    end
  end
  BFF-->>Front: resultado por item
```

**Legenda.** O pagamento que foi para a fila só é debitado no **último** voto. Como a Núclea não pode ser chamada dentro da transação, o executor de boleto ganha um passo `preparar`, que reconsulta a base antes de abrir a transação do voto; se o voto não for o último, a reconsulta é descartada. Se o valor mudou, o voto é desfeito e o item continua pendente até expirar ou ser cancelado por quem iniciou.
**Origem:** SDD-06 R6-14, R6-25, R6-26, seção 6.1 (linha "Aprovação final" e "Extensão proposta à interface do SDD-04 6.3"), D6-13, D6-15; SDD-04 R4-24 a R4-32b, 6.3; RN-BD-27.

---

## 5. Agendado: a tarefa do dia

```mermaid
sequenceDiagram
  autonumber
  participant Tarefa as Tarefa de agendados (sistema)
  participant Core
  participant Nuclea as Nuclea (BaseBoletos)
  participant BD

  Note over Tarefa: nas horas de pagamentos.boleto.tentativasAgendado (06:00, 12:00, 16:00)
  Tarefa->>BD: lê, sem trava, os agendado com data_pagamento ≤ hoje
  loop cada pagamento agendado
    Tarefa->>Nuclea: consultar(codigoBarras, hoje), fora da transação
    Nuclea-->>Tarefa: resposta ou indisponível
    Tarefa->>BD: INSERT boleto_consulta (finalidade execucao)
    Tarefa->>Core: executa com chave agendado-boleto:{id}:{data}:{tentativa}, ator sistema
    Core->>BD: BEGIN, trava conta, pagamento_boleto FOR UPDATE, situacao ainda agendado?
    alt cancelado no meio
      Core->>BD: ROLLBACK (nada a fazer)
    else valor mudou, boleto pago, baixado ou não encontrado
      Core->>BD: falhou na hora, motivo = código (RN-BD-24: não paga e avisa)
    else base fora ou saldo insuficiente, e não é a última tentativa
      Core->>BD: evento de tentativa, continua agendado
    else base fora ou saldo insuficiente na última tentativa
      Core->>BD: falhou
    else tudo certo
      Core->>BD: efetivado: operação, lançamentos, consumirLimite (alçada não reconferida)
    end
    Core->>BD: evento, trilha, COMMIT
  end
```

**Legenda.** Agendar não debita nem reserva nada. No dia, a tarefa reconsulta a Núclea e roda o caminho do imediato como `sistema`, sem conferir alçada de novo. Mudança no boleto faz o agendamento **falhar na hora**; base fora ou saldo curto espera a próxima tentativa do mesmo dia. Não há tentativa em outro dia. O aviso ao cliente é a situação `falhou` no painel e no DDA.
**Origem:** SDD-06 R6-15 a R6-18, R6-25, seção 6.1 (linha "Tarefa de agendados"), TB-48 a TB-53; SDD-04 R4-37 a R4-39; RN-BD-24.

---

## 6. Depois do débito: liquidação e devolução

```mermaid
sequenceDiagram
  autonumber
  participant Tarefa as Tarefa de liquidação (sistema)
  participant Liquidante as Liquidante (LiquidanteBoleto)
  participant Nuclea as Nuclea (BaseBoletos)
  participant Core
  participant BD
  actor Sinergia as Sinergia (retaguarda)

  Tarefa->>BD: lê, sem trava, os efetivado sem protocolo de liquidação
  loop cada pagamento
    Tarefa->>Tarefa: forma = str se valor ≥ R$ 250.000,00, senão compensacao (R6-31)
    Tarefa->>Liquidante: liquidar(pagamentoId, valor, forma, destinatária, recebidoEm), fora da transação
    Liquidante-->>Tarefa: protocolo, liquidadoEm
    Tarefa->>Nuclea: informarPagamento(idBase, valor, pagamentoId) ⚠ DQ-5
    Tarefa->>Core: grava o resultado com chave liquidar:{id}
    Core->>BD: BEGIN, trava boleto_saida e liquidacao, pagamento FOR UPDATE, ainda efetivado?
    Core->>BD: operação liquidacao_boleto (boleto_saida para liquidacao), liquidado, COMMIT
    opt str e mais de 60 min entre recebido e liquidado
      Core->>BD: trilha pagamento_boleto.prazo_str_excedido, log erro
    end
  end

  alt destinatária devolve (evento do liquidante) ou Sinergia registra com X-Motivo
    Sinergia->>Core: POST /core/v1/admin/pagamentos-boleto/{id}/devolucao (motivo, protocolo)
    Core->>BD: só efetivado ou liquidado, uma vez (409 nao_devolvivel)
    Core->>BD: operação boleto_devolucao: crédito na conta, débito em boleto_saida ou liquidacao
    Core->>BD: consumo de limite negativo, devolvido, trilha, COMMIT
  end
```

**Legenda.** O débito põe o dinheiro em trânsito (`boleto_saida`); a tarefa entrega ao liquidante **depois** do `COMMIT`, escolhe STR ou compensação pelo VR-Boleto e informa a baixa à Núclea. Pagamento efetivado não se estorna pelo canal: o erro vira **devolução** da destinatária, que credita o cliente e devolve o consumo do limite.
**Origem:** SDD-06 R6-29 a R6-33, I6-01, I6-02, I6-05, seção 6.1 (linha "Liquidação"); RN-BD-21, RN-BD-22, RN-BD-29; Res. BCB 443/2024 (via PO).

---

## 7. DDA: adesão e carga dos boletos

```mermaid
sequenceDiagram
  autonumber
  actor Master
  participant Front
  participant BFF
  participant Core
  participant Nuclea as Nuclea (BaseBoletos)
  participant BD
  participant Tarefa as Tarefa de carga do DDA

  Master->>Front: lê o termo (texto no CMS), aceita, senha e token
  Front->>BFF: aderir ao DDA
  BFF->>Core: POST /core/v1/contas/{c}/dda/adesao (termoVersao, confirmacao) + Idempotency-Key
  Core->>Core: só Master (403 sem_permissao), termo = dda.termoVersaoVigente (422 termo_desatualizado)
  Core->>BD: trava empresa, situação vigente ativa? (409 dda_ja_aderido), solta a trava
  Core->>Nuclea: aderirDda(id derivado da chave, documento da empresa, termo), fora da transação
  alt base fora
    Core-->>BFF: 503 base_indisponivel
  else respondeu
    Nuclea-->>Core: ativa ou recusada, protocolo
    Core->>BD: trava empresa de novo, reconfere, INSERT dda_adesao, trilha dda.aderir, COMMIT
    Core-->>BFF: 201 adesão ativa ou 422 adesao_recusada
  end
  opt adesão ativa: carga sob demanda (D6-09)
    Core-)Tarefa: pede a primeira carga
  end

  Note over Tarefa: ondas de dda.cargas (07:00, 12:00, 18:00) e sob demanda
  Tarefa->>Tarefa: pg_try_advisory_lock
  loop cada empresa com adesão ativa
    Tarefa->>Nuclea: cargaDda(documento, desde)
    Nuclea-->>Tarefa: boletos registrados contra o documento
    Tarefa->>BD: resumo SHA-256 já existe? ignora
    Tarefa->>BD: INSERT dda_carga, dda_boleto novos, UPDATE com versão e dda_boleto_evento, trilha dda.carga
  end
```

**Legenda.** A adesão é da **empresa** (CPF ou CNPJ titular), feita por um Master, com a versão do termo vigente. O core confere, solta a trava, chama a Núclea e grava o resultado numa segunda transação; a porta é idempotente pelo id do ato, então uma repetição não duplica a adesão lá fora. Os boletos chegam por **carga** periódica, gravada sem apagar nada; a mesma carga não entra duas vezes. Cancelar a adesão segue o mesmo desenho com `cancelarDda` e tira os boletos da lista (não do banco).
**Origem:** SDD-06 R6-40 a R6-44, 3.4 a 3.6, seção 6.1 (linhas "Adesão e cancelamento DDA" e "Carga do DDA"), D6-06, D6-08, D6-09; RN-BD-31 a RN-BD-33.

---

## 8. DDA: ver a lista e pagar um ou vários

```mermaid
sequenceDiagram
  autonumber
  actor Usuario
  participant Front
  participant BFF
  participant Core
  participant Nuclea as Nuclea (BaseBoletos)
  participant BD

  Usuario->>Front: abre o DDA
  Front->>BFF: GET /api/contas/{c}/cobranca/dda
  BFF->>Core: GET /core/v1/contas/{c}/dda (todas as páginas, até 500)
  Core->>Core: tr.visualizar, adesão ativa (senão 409 dda_nao_aderido)
  Core->>BD: dda_boleto da empresa titular, no parceiro, aberto ou pago por nós
  Core->>Core: situação derivada (R6-45): pago, pago-parcial, em-aprovacao, agendado, vencido, vence-hoje, a-vencer
  Core->>BD: trilha dda.acessar sem beneficiários nem valores
  Core-->>BFF: página com resumo por situação
  BFF-->>Front: boletos em reais (agendado e pago-parcial viram a-vencer ou vencido até a etapa B5)

  Usuario->>Front: seleciona 1 a 100 boletos, senha e token
  Front->>BFF: POST /api/contas/{c}/cobranca/dda/pagamentos
  loop cada boleto selecionado
    BFF->>Core: POST /boletos/consultas, origem dda (404 dda_boleto_inexistente se de outra empresa)
    Core->>Nuclea: consultar (diagrama 1)
    Core-->>BFF: consulta ou erro do item
  end
  Note over BFF: ⚠ DQ-7 com só ids (IB de hoje) o BFF usa o valor cobrado do dia
  BFF->>Core: POST /pagamentos-boleto/lote (itens consulta e valor, confirmacao), chave do clique
  loop cada item, na ordem enviada, cada um na sua transação ⚠ DQ-8
    Core->>Core: caminho inteiro do diagrama 2 (reconsulta, trava, R6-21, alçada e limite POR ITEM, saldo depois dos itens anteriores)
    Core->>BD: chave derivada lote:{chave}:{consulta}
  end
  Core->>BD: confirmação consumida se ao menos um item foi aceito
  Core-->>BFF: 200 resultado por item (efetivado, aprovacao ou erro com nova consulta em valor_alterado)
  BFF-->>Front: lista BoletoDda atualizada e recusados no cabeçalho de aviso
```

**Legenda.** O DDA só muda **como se chega** ao boleto: cada item selecionado passa pela mesma consulta à Núclea e pelas mesmas regras do pagamento único. No lote, cada item é decidido sozinho, na ordem, com alçada, limite e saldo **por item**: um item recusado não impede os outros, e um item acima da alçada vai para a fila enquanto os outros efetivam. O lote é só imediato; para agendar, paga-se um a um.
**Origem:** SDD-06 R6-27, R6-43, R6-45, R6-46, 4.2 (`/pagamentos-boleto/lote`, `/dda`), 4.5, 6.2 (escopo `pagamentos_boleto.lote`), D6-10, D6-16, D6-17; RN-BD-34 a RN-BD-38; matriz 5.2 (DDA: "Pagar em lote").

---

## Dúvidas onde as fontes divergem

Cada uma aparece marcada nos diagramas. Nenhuma bloqueia o backend: a recomendação é o que os diagramas desenham.

| Id   | Onde            | O que diverge                                                                                                                                                                                                                                                                                                                                      | Recomendação                                                                                                                                                                                                                                                                                         |
| ---- | --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| DQ-1 | diagramas 2 e 3 | **Alçada.** O IB simulado usa a alçada fixa `ALCADA_DEMO` (R$ 50.000,00) em `apps/ib/src/servicos/simulado/pagamentos.ts`; o SDD-06 usa a alçada **do vínculo** (SDD-04 R4-20). O cartão cita o SDD-08 para aprovação, mas o SDD-08 é o workflow da **Sinergia** (retaguarda e CMS) e diz que as Aprovações do IB são do SDD-04 (SDD-08, linha 7). | Seguir o SDD-06 e o SDD-04: alçada do vínculo, fila genérica do SDD-04. O SDD-08 não entra no pagamento de boleto. `ALCADA_DEMO` sai na etapa B5.                                                                                                                                                    |
| DQ-2 | diagramas 2 e 3 | **Tipo do limite.** O IB simulado confere o limite como `'Boleto'` (`apps/ib/src/servicos/simulado/dda.ts:74`, `tipoOperacaoSchema` em `packages/contratos/src/limites.ts`); o SDD-06 R6-24 usa o tipo `Pagamentos` (que é o que existe em `tiposLimite`), com a pessoa do beneficiário.                                                           | Seguir o SDD-06: tipo `Pagamentos`. `Boleto` fica só como tipo de **operação** (rótulo), não como limite próprio.                                                                                                                                                                                    |
| DQ-3 | diagrama 2      | **Reconsulta e fila.** A tabela 6.1 do SDD-06 diz que o pedido "para a fila" **não** reconsulta, mas a fila só é decidida **dentro** da transação (limite do período com a conta travada), depois da reconsulta do imediato; a seção 7 também põe a reconsulta antes da decisão de alçada e limite.                                                | Todo pedido **imediato** reconsulta antes da transação, mesmo que acabe na fila (custa uma chamada à base, mas o resultado é previsível e a ordem dos erros da seção 7 vale para todos). Só o **agendado** dispensa a reconsulta na criação. Pedir ao SDD-06 que deixe isso explícito na tabela 6.1. |
| DQ-4 | diagramas 3 e 4 | **Aprovação passa do limite?** A matriz 5.2 manda boleto e DDA acima do limite para Aprovações; o SDD-04 (D4-03) recomenda **recusar** TED e TEF acima do limite. É a D6-15, aberta.                                                                                                                                                               | Seguir a matriz para boleto e DDA, como o SDD-06 R6-23 e R6-25: a aprovação autoriza passar do limite e o consumo é gravado. Decisão do Tide.                                                                                                                                                        |
| DQ-5 | diagramas 1 e 6 | **O que a Núclea oferece.** Consulta para data futura (R6-11), formato do `id_base` e a baixa (`informarPagamento`, R6-32) estão como "verificar F2"; não há manual (D6-01). Os diagramas mostram a porta, não o leiaute.                                                                                                                          | Manter atrás das portas `BaseBoletos` e `LiquidanteBoleto` com o simulador; quando a base não souber calcular para a data futura, responder com `dataReferencia = hoje` e a tela avisar. Desenhar a integração real num SDD próprio.                                                                 |
| DQ-6 | diagramas 3 e 4 | **Valor mudou na aprovação final.** A RN-BD-27 manda reconsultar, mas não diz o que fazer se mudou. É a D6-13, aberta.                                                                                                                                                                                                                             | Voto desfeito, item pendente até expirar ou ser cancelado por quem iniciou, que refaz com o valor novo (como desenhado). Não pagar automaticamente quando o valor cair.                                                                                                                              |
| DQ-7 | diagrama 8      | **DDA de hoje paga só por `ids`.** Sem o valor confirmado no contrato, o BFF de transição paga o valor do dia sem o usuário ver a diferença. É a D6-10, aberta.                                                                                                                                                                                    | Aceitar só durante a etapa B4 e tirar na B5, quando o IB mandar `itens` com consulta e valor. Se o Tide não aceitar o risco, o BFF recusa o item com `valor_alterado` quando o valor do dia difere do original.                                                                                      |
| DQ-8 | diagrama 8      | **Lote: total × por item.** Hoje `apps/ib/src/servicos/simulado/dda.ts:73-79` soma o lote e confere alçada, limite e saldo pelo **total** (tudo ou nada); o SDD-06 R6-27 e a RN-BD-35 decidem **por item**, na ordem.                                                                                                                              | Seguir o SDD-06: por item. O front da etapa B5 precisa mostrar resultado parcial (alguns pagos, alguns na fila, alguns recusados).                                                                                                                                                                   |

## Quem usa este documento

- **Backend (etapas B1 a B4 do SDD-06):** ordem das chamadas, onde abre e fecha cada transação, o passo `preparar` no executor da fila e o que acontece em cada erro.
- **Front web e app (B5, B6):** o que esperar do BFF em cada ramo: `valor_alterado` com nova consulta, `consulta_expirada`, `base_indisponivel`, `aprovacao`, resultado do lote por item, convite à adesão quando `dda_nao_aderido`.
