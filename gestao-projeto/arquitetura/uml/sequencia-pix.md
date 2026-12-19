# UML · Sequência do Pix

**Situação:** proposta do arquiteto, para os devs de backend e front · **Data:** 19/12/2026 · **Cartão:** P81-ARQ-UML-SEQ-PIX · **Épico:** CORE-TEC · **Fonte principal:** [SDD-05 · Pix](../sdd/SDD-05-pix.md) · **Usa de:** [SDD-00](../sdd/SDD-00-fundacao.md) (idempotência, travas, estorno), [SDD-04](../sdd/SDD-04-transferencias-aprovacoes.md) (limites, fila de Aprovações), [SDD-03](../sdd/SDD-03-contas-extrato.md) (disponível, tarifa), [SDD-B1](../sdd/SDD-B1-bff-ib.md) (BFF do IB e do app).

Este documento desenha, em diagramas de sequência, o **Pix por chave** (consulta e envio), a **liquidação interna**, o **SPI sem resposta** ("em verificação") e o **Pix recebido**. Não cria regra: cada passo cita a regra do SDD de onde vem (R5-xx, RN-PIX-xx). Onde as fontes divergem, o ponto está marcado no diagrama como **⚠ DQ-nn** e explicado na seção 7, com recomendação. Os SDDs não foram editados.

**Hoje × alvo.** Hoje o Pix mora no navegador (`apps/ib/src/demo/pix.ts`), o BFF responde `501` em `/pix/*` e o core simulado (arquivo local em `apps/core`) não conhece Pix (SDD-05, "Divergências com o que existe hoje"). Os diagramas mostram o **alvo**: core em Node com Postgres no Supabase (SDD-00), DICT e SPI **simulados** atrás das portas `Dict` e `Spi` (SDD-05 5.9).

## Como ler

| Participante          | O que é                                                                                         | Fonte              |
| --------------------- | ----------------------------------------------------------------------------------------------- | ------------------ |
| Cliente               | operador ou Master no IB web (`apps/ib`) ou no app (`apps/app`)                                 | SDD-05 2.1         |
| BFF                   | `apps/bff`, um só para web e app (`X-Canal`); valida sessão, converte reais ↔ centavos          | SDD-B1, SDD-00 2.1 |
| Core                  | `apps/core`, regras do Pix; único que escreve no banco                                          | SDD-05 5           |
| Banco                 | Postgres no Supabase, esquema `core` (`pix_envio`, `pix_recebimento`, `operacao`, `lancamento`) | SDD-05 3, SDD-00   |
| Porta Dict, Porta Spi | interfaces do core para o DICT e o SPI; nesta versão, implementações simuladas, sem rede        | SDD-05 5.9, R5-95  |
| Tarefa de pendências  | tarefa do core, a cada 30 s, para envios `processando`                                          | SDD-05 R5-24       |
| Retaguarda            | BFF da retaguarda (Sinergia), fila de conciliação                                               | SDD-05 4.3, SDD-B3 |

Regras gerais que valem em todos os diagramas e não são repetidas em cada seta: o front **nunca** fala com o core direto (`gestao-projeto/arquitetura.md`); toda escrita leva `Idempotency-Key` (SDD-00 6.2); **nenhuma porta externa é chamada com trava de conta aberta** (SDD-05 5.9 e 6.1); "Tx" nos diagramas é uma transação do Postgres com as travas da SDD-05 6.1.

---

## 1. Visão geral: quem chama quem

```mermaid
flowchart LR
  C[Cliente<br/>IB web ou app] -->|HTTPS + sessão| B[BFF<br/>apps/bff]
  B -->|/core/v1 + X-Sessao<br/>Idempotency-Key| K[Core<br/>apps/core]
  K -->|SQL, transações| D[(Postgres<br/>Supabase)]
  K -->|porta Dict| DI[DICT<br/>simulado]
  K -->|porta Spi| S[SPI<br/>simulado]
  S -.->|receberPix, resultadoEnvio| K
  R[BFF retaguarda] -->|/core/v1/admin<br/>X-Motivo| K
  T[Tarefa de pendências] -->|Spi.consultar| K
```

**Legenda:** setas cheias são chamadas síncronas; tracejadas são eventos que chegam de fora e viram chamadas internas do core (`receberPix`, `resultadoEnvio`, SDD-05 5.9). O cliente só fala com o BFF; o BFF só fala com o core; só o core fala com o banco e com as portas. **Origem:** SDD-05 4.2, 4.6 e 5.9; SDD-B1; `gestao-projeto/arquitetura.md` (fronteiras).

---

## 2. Pix por chave · passo 1: consulta da chave

```mermaid
sequenceDiagram
  autonumber
  actor U as Cliente
  participant B as BFF
  participant K as Core
  participant D as Banco
  participant DI as Porta Dict

  U->>B: digita a chave e pede "Continuar"
  B->>K: POST /contas/{c}/pix/consultas via chave
  K->>K: sessão, tr.incluir, conta do vínculo (R5-03)
  K->>D: conta consultas do vínculo no minuto e no dia (R5-30)
  alt acima de 30 por minuto ou 500 por dia
    K-->>B: 429 muitas_consultas
    B-->>U: "Muitas consultas. Tente daqui a pouco."
  else dentro do limite
    K->>DI: consultarChave(chave, pagador) fora de transação
    alt DICT fora do ar
      K-->>B: 503 dict_indisponivel
      B-->>U: mensagem de indisponível
    else chave não existe
      K->>D: grava pix_consulta resultado nao_achou
      K-->>B: 404 chave_inexistente
      B-->>U: "Chave Pix não encontrada."
    else chave achada
      K->>D: grava pix_consulta achou, destino aberto, validade 15 min (R5-31)
      K-->>B: 201 consulta com destino mascarado, tarifa prevista, limite disponível (R5-32)
      B-->>U: tela de confirmação com nome, instituição e documento mascarado
    end
  end
```

**Legenda:** a consulta é **obrigatória** antes de pagar por chave e vale 15 minutos para um só envio (R5-31); o que o cliente confirma é exatamente o destino gravado na consulta (RN-PIX-32). O documento aberto fica só no banco; a resposta sai mascarada (R5-32). Toda consulta é gravada, inclusive `nao_achou`, para o limite de consultas e como prova num MED. **Origem:** SDD-05 R5-30 a R5-32, 3.5 e 4.2 (`POST /consultas`); RN-PIX-21.

---

## 3. Pix por chave · passo 2: envio pelo SPI (com resposta)

```mermaid
sequenceDiagram
  autonumber
  actor U as Cliente
  participant B as BFF
  participant K as Core
  participant D as Banco
  participant S as Porta Spi

  U->>B: "Confirmar Pix" com senha e token
  B->>K: POST /contas/{c}/pix/envios via consulta, Idempotency-Key = id do pedido
  K->>K: checagens na ordem da R5-21 até a alçada
  alt valor acima da alçada do vínculo (R5-40)
    K->>D: Tx grava pix_envio aguardando_aprovacao e item na fila, sem débito (R5-41)
    K-->>B: 201 resultado aprovacao
    B-->>U: "Enviado para aprovação"
  else dentro da alçada
    Note over K,D: Tx 1 trava conta do pagador e interna:{p}:pix (6.1)
    K->>D: confere situação da conta, saldo, limite do período (R5-06, R5-25, R5-50)
    K->>D: grava pix_envio processando com EndToEndId E... (R5-05)
    K->>D: operação pix_envio, débito do pagador e crédito da interna (3.14)
    K->>D: consome limite e registra uso tarifável pix-pj (R5-26)
    Note over K,D: COMMIT da Tx 1, dinheiro já saiu do disponível
    K->>S: Spi.enviar(ordem) depois do COMMIT, chave de idempotência = EndToEndId
    S-->>K: resposta dentro de 8 s ⚠ DQ-01
    alt SPI liquidou
      K->>D: Tx 2 pix_envio liquidado, sem novo lançamento
      K-->>B: 201 resultado liquidado com operação
      B-->>U: "Pix enviado" e comprovante (RN-PIX-04, R5-28)
    else SPI rejeitou
      Note over K,D: Tx 2 trava contas e depois pix_envio FOR UPDATE
      K->>D: estorno da operação (SDD-00 R-05), limite consumido negativo, tarifa isentada
      K->>D: pix_envio rejeitado com o motivo traduzido (RN-PIX-38)
      K-->>B: 201 resultado rejeitado
      B-->>U: "Não foi possível concluir o Pix. O valor voltou para a sua conta."
    end
  end
```

**Legenda:** o envio pelo SPI tem **duas transações** separadas pela chamada ao SPI, que acontece com as travas soltas. O débito é gravado antes de falar com o SPI; a rejeição devolve o dinheiro por **estorno** (lançamento novo, nada é apagado) e devolve o limite (R5-55). O cliente só vê "Pix enviado" em `liquidado`. Acima da alçada nada é debitado até a última aprovação, que roda este mesmo caminho a partir da Tx 1 (R5-42). **Origem:** SDD-05 R5-20 a R5-26, R5-40 a R5-42, 6.1, 6.2 e 3.14; RN-PIX-04, RN-PIX-38; SDD-04 (fila, limites).

---

## 4. Pix por chave · liquidação interna (destino no mesmo parceiro)

```mermaid
sequenceDiagram
  autonumber
  actor U as Cliente
  participant B as BFF
  participant K as Core
  participant D as Banco

  U->>B: "Confirmar Pix" com senha e token
  B->>K: POST /contas/{c}/pix/envios via consulta
  K->>K: consulta trouxe destino.contaId do mesmo parceiro (R5-22)
  K->>K: checagens da R5-21 até a alçada
  Note over K,D: Tx única trava as duas contas em ordem de id (6.1)
  alt conta de destino encerrada ou inexistente
    K-->>B: 422 destino_invalido, nada lançado
    B-->>U: mensagem de destino inválido
  else destino aceita
    K->>D: operação pix_interno, débito do pagador e crédito do recebedor
    K->>D: pix_envio liquidado e pix_recebimento creditado com o mesmo EndToEndId (I5-03)
    K->>D: consome limite e registra tarifa
    Note over K,D: COMMIT
    K-->>B: 201 resultado liquidado
    B-->>U: "Pix enviado" e comprovante
  end
```

**Legenda:** destino em conta do **mesmo parceiro** liquida dentro do core, numa transação só, sem conta interna e sem SPI; não existe caso "sem resposta". Destino em **outro parceiro** do core vai pelo SPI (seção 3), porque nenhuma operação atravessa parceiros (SDD-00 R-11). **Origem:** SDD-05 R5-22, I5-03, 6.1; RN-PIX-36.

---

## 5. Pix enviado sem resposta do SPI ("em verificação")

```mermaid
sequenceDiagram
  autonumber
  actor U as Cliente
  participant B as BFF
  participant K as Core
  participant D as Banco
  participant S as Porta Spi
  participant T as Tarefa de pendências
  participant R as Retaguarda

  Note over K,D: Tx 1 já fez o COMMIT, pix_envio processando e valor debitado (seção 3)
  K->>S: Spi.enviar(ordem)
  S--xK: sem resposta em 8 s ou falha de rede ⚠ DQ-04
  K-->>B: 202 resultado processando ⚠ DQ-01
  B-->>U: "Pix em processamento" ⚠ DQ-03

  loop a cada 2 s, por até 30 s (SDD-05 4.6) ⚠ DQ-02
    U->>B: consulta a situação do envio
    B->>K: GET /contas/{c}/pix/envios/{id}
    K-->>B: situação atual
  end

  opt cliente repete "Confirmar Pix" com a mesma Idempotency-Key
    B->>K: POST /envios mesma chave
    K-->>B: estado atual do envio, Idempotent-Replayed true, sem segundo débito (6.2)
  end

  par resposta atrasada do SPI
    S-)K: resultadoEnvio(EndToEndId, resultado)
    K->>D: Tx 2 com pix_envio FOR UPDATE, aplica liquidado ou estorno (R5-23)
  and tarefa a cada 30 s
    T->>K: envios processando há mais de 30 s
    K->>S: Spi.consultar(EndToEndId)
    alt liquidado ou rejeitado
      K->>D: Tx 2 com pix_envio FOR UPDATE, aplica o resultado
    else desconhecido
      K->>K: mantém processando e tenta no próximo ciclo
    end
  end
  Note over K,D: quem trava pix_envio primeiro aplica, o outro vê a situação final e não faz nada (6.1)

  opt 30 min sem resultado (pix.spi.verificacaoMinutos)
    K->>D: pix_envio em_verificacao, dinheiro continua debitado, sem estorno automático
    K->>K: log técnico nível aviso
    U->>B: abre o Extrato Pix
    B-->>U: "Em verificação" ⚠ DQ-03
    R->>K: GET /core/v1/admin/pix/envios?situacao=em_verificacao
    R->>K: POST /core/v1/admin/pix/envios/{id}/conciliacao com referência do SPI e X-Motivo
    alt SPI confirma que liquidou
      K->>D: pix_envio liquidado
    else SPI confirma que não liquidou
      K->>D: estorno, limite negativo, pix_envio rejeitado
    end
    Note over S,K: resposta do SPI que chegar depois de em_verificacao ⚠ DQ-05
  end
```

**Legenda:** sem resposta em 8 s, o core responde `202` e **não estorna**: estornar e o SPI liquidar depois daria o dinheiro em dobro ao cliente (D5-03). O resultado chega depois por dois caminhos que disputam a mesma trava (evento do SPI ou tarefa de pendências); o primeiro a travar `pix_envio` aplica a Tx 2 e o outro não faz nada. Depois de 30 min sem resultado, o envio vai a `em_verificacao` e só a conciliação da retaguarda o encerra. A invariante I5-08 avisa se algum envio ficar `processando` mais de 35 min (tarefa parada). **Origem:** SDD-05 R5-23, R5-24, 4.3 (conciliação), 4.6, 6.1, 6.2, I5-08, D5-03.

---

## 6. Pix recebido (do SPI)

```mermaid
sequenceDiagram
  autonumber
  participant S as Porta Spi
  participant K as Core
  participant D as Banco
  participant B as BFF
  actor U as Cliente recebedor

  S-)K: receberPix(evento) com EndToEndId, chave ou conta, valor, txid
  K->>D: já existe pix_recebimento com este EndToEndId no parceiro?
  alt repetição (R5-49)
    K-->>S: mesmo resultado da primeira vez, sem segundo crédito
  else primeira vez
    K->>D: acha a conta pela pix_chave ativa ou por agência, número e ISPB (R5-45)
    Note over K,D: Tx trava conta do recebedor e interna:{p}:pix (6.1)
    alt pagamento para conta encerrada ou inexistente, ou documento e tipo de conta que não batem
      K->>D: pix_recebimento recusado, sem operação (R5-46)
      Note over K,D: COMMIT
      K-->>S: rejeição AC03 ou AC07 (códigos a conferir, D5-15)
    else devolução de um Pix enviado, conta encerrada
      K->>D: crédito em interna:{p}:pix, pix_recebimento recusado conta_encerrada (R5-85)
      Note over K,D: COMMIT, a retaguarda resolve (D5-13)
      K-->>S: aceito
    else conta ativa ou bloqueada
      K->>D: operação pix_recebido, débito da interna e crédito do recebedor (R5-47)
      K->>D: pix_recebimento creditado, sem consumir limite
      opt txid igual ao de uma pix_cobranca da conta (R5-48)
        K->>D: liga cobranca_id, QR dinâmico aceita um só pagamento (R5-71)
      end
      Note over K,D: COMMIT
      K-->>S: aceito
    end
  end

  U->>B: abre o painel ou o Extrato Pix
  B->>K: GET /contas/{c}/pix/transacoes
  K-->>B: recebido creditado, com txid ou "sem identificação"
  B-->>U: "Pix recebido" ⚠ DQ-06
```

**Legenda:** o crédito só entra pela porta `Spi` (ou pela liquidação interna da seção 4); não existe rota de "receber Pix" no BFF (SDD-05 4.2). O EndToEndId é a idempotência natural: o mesmo Pix nunca credita duas vezes (UQ de `pix_recebimento`). Conta `bloqueada` recebe; `encerrada` recusa, salvo devolução de Pix que ela mesma enviou, que não pode ser recusada e cai na conta interna. Em `demo`, a retaguarda simula a chegada por `POST /core/v1/admin/sim/pix/recebimentos`, pelo mesmo caminho da produção (SDD-05 4.4). **Origem:** SDD-05 R5-45 a R5-49, R5-71, R5-85, 3.8, 3.14, 4.4, 6.1; RN-PIX-39, RN-PIX-45, RN-PIX-72.

---

## 7. Dúvidas: onde as fontes divergem

Cada dúvida aparece no diagrama como **⚠ DQ-nn**. Nenhuma bloqueia o início do core; a recomendação é o que os devs seguem até o Tide decidir. A correção, quando aceita, vai para o SDD citado num cartão próprio (este cartão não edita SDDs).

| Id    | Onde         | O que diverge                                                                                                                                                                                                                                                                                                                  | Recomendação                                                                                                                                                                                                                                                                                                             |
| ----- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| DQ-01 | seções 3 e 5 | O core espera o SPI por até **8 s** antes de responder `202` (SDD-05 R5-23, `pix.spi.esperaRespostaMs = 8000`), mas o BFF corta toda chamada ao core em **5 s** (SDD-B1, "Tempo limite: 5 s por chamada"). Com o SPI lento, o BFF devolve `502` com o dinheiro já debitado, e o cliente não vê o `202`.                        | Manter o BFF em 5 s e baixar o padrão de `pix.spi.esperaRespostaMs` para **3000** (folga para a Tx 1 e a rede). Regra a escrever no SDD-05: espera do SPI sempre menor que o tempo limite do BFF. Enquanto isso, o `502` não perde dinheiro: o front repete com a mesma `Idempotency-Key` e recebe o estado atual (6.2). |
| DQ-02 | seção 5      | SDD-05 4.6 manda o front consultar `GET .../envios/{id}` a cada 2 s por até 30 s, mas a tabela de rotas do BFF (SDD-05 4.6) e o `PixServico` em `packages/contratos/src/pix.ts` **não** têm rota de consulta de um envio. E o `em_verificacao` só aparece aos 30 **min**: o texto não diz o que a tela mostra depois dos 30 s. | Acrescentar ao BFF `GET /contas/{c}/pix/envios/{id}` (contrato novo, cartão do arquiteto). Depois de 30 s sem resultado, a tela para de consultar e mostra "Pix em processamento. Acompanhe no Extrato Pix."; o extrato mostra a situação real.                                                                          |
| DQ-03 | seções 3 e 5 | O contrato do BFF `pixTransacaoSchema` só aceita `status` `concluido` ou `devolvido` (`packages/contratos/src/pix.ts`, linha 101). O core devolve `processando`, `rejeitado`, `em_verificacao`, `aguardando_aprovacao` (SDD-05 4.5, `situacaoPixSchema`). O front não consegue mostrar "Em verificação".                       | Estender o enum do contrato do BFF com `processando`, `rejeitado`, `em_verificacao` e `aguardando_aprovacao` (versão nova, sem quebrar quem lê `concluido`), antes da etapa em que o BFF troca o `501` pelo core (SDD-05 10.3).                                                                                          |
| DQ-04 | seção 5      | A porta `Spi.enviar` devolve `'sem_resposta'` (SDD-05 5.9), mas o SDD não diz o que fazer quando a chamada **lança erro** (rede caiu, processo reiniciou entre a Tx 1 e o envio). Se o erro virar `500` ou estorno, há risco de débito sem envio ou de dinheiro em dobro.                                                      | Tratar qualquer exceção de `Spi.enviar` como `sem_resposta`: responder `202` e deixar a tarefa de pendências decidir com `Spi.consultar`. Nunca estornar sem resposta do SPI (mesma razão da D5-03). Se o processo cair depois do COMMIT da Tx 1, a tarefa pega o envio em `processando` do mesmo jeito.                 |
| DQ-05 | seção 5      | A máquina de estados do SDD-05 (seção 5) só tira um envio de `em_verificacao` pela **conciliação**; mas o evento `resultadoEnvio` (5.9) pode chegar depois dos 30 min, e o SDD não diz se ele vale.                                                                                                                            | Aceitar o resultado do SPI também em `em_verificacao` (é a fonte da verdade), aplicando a Tx 2 com ator `spi`, trilha e retirada da fila de conciliação. A conciliação manual fica para o que o SPI nunca responder. Registrar como transição nova na máquina do SDD-05.                                                 |
| DQ-06 | seção 6      | O recebimento não tem aviso ao cliente: a porta `Notificador` (5.9) só tem `enviarCodigo` e `avisar`, e nenhuma regra de recebimento (R5-45 a R5-49) chama `avisar`. O cliente só descobre o Pix recebido abrindo o painel.                                                                                                    | Fora do escopo do core v1 (não muda saldo nem regra). Levar ao PO como história de notificação de Pix recebido; se aprovada, chamar `Notificador.avisar` **depois** do COMMIT do crédito, nunca dentro da transação.                                                                                                     |

---

## 8. O que cada um faz com isto

- **Backend (core):** implementar as duas transações do envio pelo SPI com a chamada à porta entre elas (seção 3), a tarefa de pendências e a disputa pela trava de `pix_envio` (seção 5), e `receberPix` idempotente (seção 6); seguir as recomendações das DQ-01, DQ-04 e DQ-05.
- **Backend (BFF):** tratar `202` sem repetir sozinho; nova rota de consulta do envio (DQ-02).
- **Front web e app:** não reenviar em `202`; consultar a situação por até 30 s e mostrar "Em processamento" e "Em verificação" (DQ-02, DQ-03).
- **Arquiteto:** cartões de contrato para DQ-02 e DQ-03; propor ao SDD-05 as correções da DQ-01, DQ-04 e DQ-05.
