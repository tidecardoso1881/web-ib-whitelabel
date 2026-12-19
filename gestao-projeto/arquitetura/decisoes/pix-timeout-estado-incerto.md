# Proposta de decisão · Pix em estado incerto (DOC-01)

**Situação:** proposta do arquiteto, **aguarda o aceite do Tide** · **Data:** 19/12/2026 · **Cartão:** P98-ARQ-PIX-TIMEOUT-INCERTO · **Épico:** CORE-PARECER · **Origem:** parecer independente de 19/12, item DOC-01; [UML de sequência do Pix](../uml/sequencia-pix.md) §3, §5, DQ-01, DQ-04 e DQ-05 · **Afeta:** [SDD-05 · Pix](../sdd/SDD-05-pix.md), [SDD-B1 · BFF do IB](../sdd/SDD-B1-bff-ib.md), [UML do Pix](../uml/sequencia-pix.md).

Este documento **não muda** nenhum SDD. Se o Tide aceitar, a seção 6 vira um cartão próprio, que copia os textos como estão aqui.

> **Todos os tempos deste documento são de simulação** (DICT e SPI simulados, SDD-05 3.12). São padrões de configuração do parceiro ou do BFF, escolhidos para o sistema se comportar bem na demonstração e nos testes. **Não são limites do arranjo Pix** nem prazos do Banco Central. Os números reais entram quando a integração com o SPI for decidida (SDD-05 D5-01) e podem mudar sem mudar o código.

---

## 1. O problema, em palavras simples

Quando o cliente confirma um Pix para outro banco, o core faz três coisas, nesta ordem:

1. **Tira o dinheiro da conta** e grava o Pix como `processando` (transação 1, já confirmada no banco).
2. **Manda a ordem ao SPI** e espera a resposta por até **8 s** (`pix.spi.esperaRespostaMs`).
3. Com a resposta, grava `liquidado` ou devolve o dinheiro (`rejeitado`, por estorno). Sem resposta, responde `202 processando`.

Só que o BFF, que fica entre a tela e o core, **desiste de qualquer chamada ao core em 5 s** (SDD-B1 6.3). Se o SPI demora entre 5 e 8 s, o BFF corta antes do core responder, e a tela recebe `503 tente_novamente` ("Serviço ocupado"). Nesse momento:

- o dinheiro **já saiu** da conta;
- o Pix pode **já ter chegado** ao recebedor, ou ainda não;
- a tela diz que deu erro.

Isso é o **estado incerto**: nem o cliente nem a tela sabem se o Pix foi. O risco não é só a mensagem errada. São dois:

- **Segundo débito.** O cliente acha que falhou e faz outro Pix (ou a tela repete com uma chave de idempotência nova). Se o primeiro foi, o recebedor recebe duas vezes.
- **Estorno prematuro.** Alguém (o core, ao tratar o erro, ou um operador) devolve o dinheiro antes de saber o resultado. Se o SPI liquidou, o cliente fica com o dinheiro e o recebedor também: o parceiro perde o valor (SDD-05 D5-03).

Há ainda dois buracos que o parecer não citou e que pertencem ao mesmo problema:

- **Onde fica gravada a chave de idempotência do envio.** A regra geral (SDD-00 6.2) grava a chave na mesma transação da operação, com a resposta final. No Pix pelo SPI há **duas** transações, e a resposta final só existe na segunda. Se a chave só fosse gravada na transação 2, a repetição feita enquanto o core espera o SPI não acharia a chave e **executaria de novo**: no envio por dados bancários, que não usa consulta, isso é um segundo débito. Hoje o SDD-05 6.2 diz o comportamento ("devolve o estado atual"), mas não diz onde a chave é gravada.
- **Queda do core entre a transação 1 e o envio ao SPI.** O Pix fica `processando` sem nunca ter ido ao SPI. A tarefa de pendências pergunta ao SPI, que responde "desconhecido" para sempre; aos 30 min o envio vai para a conciliação manual. O dinheiro não some, mas o cliente espera meia hora por algo que podia ter sido resolvido em segundos.

Uma correção no UML: a DQ-01 diz que o BFF devolve `502`. Pelo SDD-B1 7.3, tempo esgotado em **escrita** vira `503 tente_novamente`, e é isso que o front recebe. O texto do UML muda na seção 6.3.

---

## 2. O que vale em qualquer opção (as garantias)

Estas regras resolvem o risco de dinheiro. As opções da seção 3 só mudam **o que o cliente vê** e **quantas vezes** cai no estado incerto. Proponho aprovar as garantias junto com a opção.

| Id   | Garantia                                                                                                                                                                                                                                                                                                                                                                                      | Por que fecha o risco                                                                                                         |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| G-01 | A linha de idempotência de `pix.envios.criar` é gravada **na transação 1**, junto com o débito, apontando para o `pix_envio.id`. A repetição com a mesma chave **não** devolve uma resposta guardada: lê o envio e devolve o **estado atual** (`202 processando`, `201 liquidado`, `201 rejeitado`, ou `em_verificacao` como `202`), com `Idempotent-Replayed: true`.                         | Depois do COMMIT do débito, nenhuma repetição com a mesma chave executa de novo. Antes do COMMIT, nada aconteceu.             |
| G-02 | **Só o SPI decide o estorno.** O core só estorna com resposta `rejeitado` do SPI (na hora, pelo evento, pela tarefa) ou com a conciliação da retaguarda baseada numa referência do SPI. Tempo esgotado, exceção na porta, queda do processo, erro do BFF ou da tela **nunca** estornam.                                                                                                       | Fecha o estorno prematuro.                                                                                                    |
| G-03 | Qualquer exceção de `Spi.enviar` (rede, tempo, erro do adaptador) é tratada como `sem_resposta` (DQ-04).                                                                                                                                                                                                                                                                                      | Exceção não vira `500` nem estorno.                                                                                           |
| G-04 | Depois do COMMIT da transação 1, o core **termina** o envio mesmo que o BFF tenha desistido da chamada: não cancela a espera do SPI nem a transação 2 quando a conexão de entrada fecha.                                                                                                                                                                                                      | O resultado do SPI é gravado assim que chega, e a próxima repetição ou consulta já o vê.                                      |
| G-05 | **Retomada:** a tarefa de pendências, para um envio `processando` em que `Spi.consultar` devolve `desconhecido`, chama `Spi.enviar` **de novo com o mesmo EndToEndId** (idempotente no SPI, SDD-05 6.2 `pix.spi.enviar`), no máximo uma vez por ciclo, gravando `pix_envio_evento` com `tentativa`. O resultado segue o caminho normal da transação 2.                                        | Cobre a queda entre a transação 1 e o envio: o Pix sai na próxima volta da tarefa, sem segundo débito (o débito já existe).   |
| G-06 | Resultado do SPI que chega com o envio em `em_verificacao` **vale** (DQ-05): aplica a transação 2 com ator `spi` e tira o envio da fila de conciliação. Resultado que chega com o envio já em situação final **não faz nada** (quem trava `pix_envio` primeiro aplica, SDD-05 6.1).                                                                                                           | A conciliação manual fica só para o que o SPI nunca responder; o evento atrasado não estorna o que já foi conciliado.         |
| G-07 | **A tela trata o estado incerto como incerto.** No envio de Pix, `503 tente_novamente` ou falha de rede: repete **a mesma** chave (SDD-B1 6.2, 3 vezes, 1 s, 2 s e 4 s). Se ainda não tiver resposta, mostra uma mensagem neutra (seção 4) e **não** oferece "Tentar de novo" com chave nova na mesma tela; o cliente confere no Extrato Pix. Em `202`, **não** reenvia: consulta a situação. | Fecha o segundo débito por ação da tela. O cliente só cria um Pix novo depois de ver no extrato que o primeiro não aconteceu. |

---

## 3. Opções

Em todas, as garantias G-01 a G-07 valem. O que muda é **quem espera quanto**.

### Opção A · O core responde sempre antes do BFF desistir (orçamento de tempo)

O core passa a ter um **orçamento** para responder ao envio, contado da chegada do pedido: `pix.envio.prazoRespostaMs`, padrão **4000** (simulação). A espera do SPI é **o que sobra** desse orçamento depois da transação 1, com teto em `pix.spi.esperaRespostaMs`, cujo padrão cai de 8000 para **3000** (simulação). Se a transação 1 demorou (trava esperando, até 2 s pelo SDD-00 6.1), a espera encolhe; se não sobrou tempo, o core responde `202 processando` logo depois do COMMIT. Regra fixa: `prazoRespostaMs` < tempo limite do BFF por chamada (5 s) com pelo menos 1 s de folga, conferida na validação da configuração.

> Por que orçamento, e não só baixar para 3 s, como a DQ-01 sugeriu: a trava da transação 1 pode esperar até 2 s; 2 s + 3 s = 5 s, exatamente o limite do BFF. Com a soma no limite, o estado incerto volta a acontecer nos dias de mais disputa.

- **O que o cliente vê:** com o SPI rápido (o caso normal), "Pix enviado" como hoje. Com o SPI lento, em até 4 s, "Pix em processamento" e a tela acompanha a situação (2 s, por até 30 s, SDD-05 4.6); depois, "Acompanhe no Extrato Pix". "Serviço ocupado" só aparece se o próprio core estiver fora ou travado, e aí a tela repete com a mesma chave (G-07).
- **Risco:** mais Pix passam por `processando` quando o SPI está lento (de 3 a 8 s), e a tela precisa estar pronta para isso (DQ-02 e DQ-03 já pedem). O estado incerto fica restrito a falha real do core ou da rede.
- **Esforço:** **baixo.** Um campo novo na configuração do parceiro, um número trocado, um cálculo de prazo no envio. As garantias G-01 a G-07 são as mesmas em qualquer opção.

### Opção B · O BFF espera mais no envio de Pix

Mantém o core em 8 s e dá ao BFF um tempo limite próprio para `POST /pix/pagamentos`: **12 s** por chamada e 15 s para o pedido inteiro (simulação), contra 5 s e 10 s das outras rotas.

- **O que o cliente vê:** com o SPI lento, a tela fica até 10 s com o botão "Enviando..." antes de dizer "em processamento". Menos `202`, mais espera.
- **Risco:** a exceção vira regra difícil de manter (todo tempo limite novo do BFF precisa lembrar do Pix); conexões presas no BFF e no app em rede móvel ruim, onde o celular pode cortar antes; a trava de 2 s continua somando, então o limite precisa crescer de novo se a espera do SPI mudar. O estado incerto não some, só fica mais raro.
- **Esforço:** **baixo** no código; **médio** no cuidado (SDD-B1 6.3 passa a ter tempo por rota, e o teste T-B48 ganha uma variante).

### Opção C · Envio sempre assíncrono

O core responde `202 processando` **logo depois do COMMIT** da transação 1 e manda ao SPI em segundo plano. A tela sempre acompanha a situação até `liquidado` ou `rejeitado`.

- **O que o cliente vê:** todo Pix para outro banco passa por "Pix em processamento" antes de "Pix enviado", mesmo com o SPI rápido (por 1 ou 2 s, no ritmo da consulta).
- **Risco:** o mais seguro contra tempo esgotado (a resposta do core nunca espera rede externa), mas muda a experiência combinada no protótipo e no PO (RN-PIX-04, "Pix enviado" na hora); triplica as consultas de situação; precisa de um executor em segundo plano no core, que hoje não existe fora das tarefas.
- **Esforço:** **médio a alto.** Fila ou executor no core, tela de acompanhamento obrigatória em web e app, mudança no contrato do BFF (o `pagamentos` passa a responder sempre `202`).

### Comparação

| Critério                         | A · orçamento no core     | B · BFF espera mais      | C · sempre assíncrono                 |
| -------------------------------- | ------------------------- | ------------------------ | ------------------------------------- |
| Cliente com SPI rápido           | "Pix enviado" na hora     | "Pix enviado" na hora    | "Em processamento" e depois "Enviado" |
| Cliente com SPI lento            | "Em processamento" em 4 s | "Enviando..." até 10 s   | "Em processamento" logo               |
| Estado incerto (`503`) acontece  | só com core ou rede fora  | mais raro, mas acontece  | só com core ou rede fora              |
| Segundo débito / estorno precoce | fechados por G-01 a G-07  | fechados por G-01 a G-07 | fechados por G-01 a G-07              |
| Muda o combinado com o PO        | não                       | não                      | sim (RN-PIX-04)                       |
| Esforço                          | baixo                     | baixo a médio            | médio a alto                          |
| Reversível                       | sim, mudando dois números | sim                      | caro de voltar                        |

---

## 4. Recomendação do arquiteto

**Opção A, com as garantias G-01 a G-07.** Ela mantém a experiência combinada (Pix rápido aparece como enviado na hora), tira o caso comum do estado incerto com uma mudança pequena, e deixa o `503` só para quando algo está de fato quebrado, que é quando a idempotência (G-01) e a tela neutra (G-07) seguram o dinheiro. A opção C fica como caminho natural quando entrar o SPI real, se as medições mostrarem espera alta com frequência; não vale pagar o custo agora, com o SPI simulado.

**Como reverter:** voltar `pix.spi.esperaRespostaMs` a 8000 e remover `pix.envio.prazoRespostaMs` (o cálculo cai para o teto). As garantias não se revertem: são correções, não escolhas.

### O que o cliente vê na opção A

| Momento                                              | Tela (web e app)                                                                                                  |
| ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `201 liquidado`                                      | "Pix enviado" e comprovante                                                                                       |
| `201 rejeitado`                                      | "Não foi possível concluir o Pix. O valor voltou para a sua conta." (RN-PIX-38)                                   |
| `202 processando`                                    | "Pix em processamento"; consulta a cada 2 s por até 30 s                                                          |
| 30 s sem resultado                                   | "Pix em processamento. Acompanhe no Extrato Pix." (DQ-02)                                                         |
| `503` ou rede, mesmo depois das 3 repetições         | "Não conseguimos confirmar o seu Pix agora. Confira no Extrato Pix antes de enviar de novo." Sem botão de reenvio |
| Extrato Pix, envio `processando` ou `em_verificacao` | "Em processamento" ou "Em verificação" (DQ-03); o valor aparece debitado                                          |

Os textos são propostos ao PO e ao Design; o arquiteto só fixa que nenhum deles diz "falhou" sem resposta do SPI.

---

## 5. Os cenários, passo a passo (critério b)

Em todos, "chave" é a `Idempotency-Key` gerada pela tela ao abrir a confirmação, e tempos são de simulação.

### 5.1 Tempo esgotado na espera do SPI

1. Pedido chega ao core em t = 0. Transação 1 termina em t = 0,4 s: débito, `pix_envio` `processando`, **linha de idempotência** (G-01). COMMIT.
2. `Spi.enviar` com espera de até 3 s (o que sobra do orçamento de 4 s, com teto 3 s).
3. SPI não responde. Em t ≈ 3,4 s o core responde `202 processando`. O BFF (limite 5 s) repassa.
4. A tela mostra "Pix em processamento" e consulta a situação.
5. O SPI responde depois (evento) ou a tarefa de pendências pergunta (`Spi.consultar`). Quem travar `pix_envio` primeiro aplica a transação 2.

**Segundo débito?** Não: só a transação 1 debita, e ela roda uma vez por chave. **Estorno prematuro?** Não: em t ≈ 3,4 s nada é estornado (G-02); o estorno só sai com `rejeitado` do SPI.

### 5.2 Repetição com a mesma chave

| Quando a repetição chega                                    | O que o core faz                                                                                                                                     | Débitos |
| ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| Transação 1 do primeiro pedido ainda aberta                 | espera a trava; o primeiro confirma; a repetição falha ao inserir a chave (unicidade), desfaz tudo, relê e devolve o estado atual (SDD-00 6.2, G-01) | 1       |
| Transação 1 confirmada, core ainda esperando o SPI          | acha a chave, lê o envio: `202 processando`, `Idempotent-Replayed: true`                                                                             | 1       |
| Depois do resultado                                         | `201 liquidado` ou `201 rejeitado` com `Idempotent-Replayed: true` (SDD-05 TP-28)                                                                    | 1       |
| Transação 1 desfeita (trava esgotou, queda antes do COMMIT) | nenhuma chave gravada: executa como pedido novo. Nada tinha sido debitado                                                                            | 1       |
| Mesma chave com corpo diferente (defeito da tela)           | `409 chave_em_uso`; nada é gravado                                                                                                                   | 0 novos |

A confirmação por senha e token não entra no resumo do pedido (SDD-05 6.2), e só é consumida quando a transação 1 confirma; então a repetição de um pedido que não chegou a confirmar não esbarra numa confirmação já usada. **Ponto a conferir no SDD-01** no cartão de mudança: o desafio é marcado como consumido dentro da transação 1, e não antes.

### 5.3 Retomada depois de falha

| Onde caiu                                           | Estado gravado                     | Como se resolve                                                                                                   |
| --------------------------------------------------- | ---------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Core, antes do COMMIT da transação 1                | nada                               | a tela repete com a mesma chave (G-07) e o pedido roda inteiro                                                    |
| Core, depois do COMMIT e antes de `Spi.enviar`      | `processando`, debitado, sem envio | tarefa de pendências: `Spi.consultar` → `desconhecido` → `Spi.enviar` com o mesmo EndToEndId (G-05) → transação 2 |
| Core, depois de `Spi.enviar` e antes da transação 2 | `processando`, debitado, enviado   | evento do SPI ou tarefa (`Spi.consultar` → resultado) → transação 2                                               |
| `Spi.enviar` lança exceção                          | `processando`, debitado            | tratada como `sem_resposta` (G-03): `202`; tarefa resolve                                                         |
| BFF caiu ou desistiu                                | o que o core já gravou             | o core termina sozinho (G-04); a tela repete com a mesma chave e recebe o estado atual                            |
| App fechado pelo cliente                            | o que o core já gravou             | o Extrato Pix mostra o envio com a situação real                                                                  |

Em nenhuma linha há segundo débito (a transação 1 é a única que debita e é protegida pela chave) nem estorno sem resposta do SPI. O reenvio ao SPI pela tarefa (G-05) usa o mesmo EndToEndId, que é a idempotência do SPI: se o primeiro envio tinha chegado, o SPI não liquida duas vezes. **Ponto a conferir na D5-01:** a janela em que o SPI real aceita reenviar o mesmo EndToEndId; no simulado, sem janela.

### 5.4 Conciliação

1. Passados `pix.spi.verificacaoMinutos` (30 min, simulação) sem resultado, o envio vai a `em_verificacao`. O dinheiro **continua debitado**; nada é estornado (G-02).
2. A retaguarda vê a fila (`GET /core/v1/admin/pix/envios?situacao=em_verificacao`) e decide **com a referência do SPI** (`POST .../conciliacao`, com `X-Motivo`): `liquidado` grava a liquidação; `rejeitado` faz o estorno, devolve o limite e isenta a tarifa, na mesma transação 2 da R5-23.
3. Se o SPI responder antes da conciliação, o resultado vale e o envio sai da fila (G-06). Se responder depois, encontra o envio em situação final e não faz nada; uma divergência entre a resposta tardia e a conciliação vai para o log técnico como `erro`, para a retaguarda revisar.

**Segundo débito?** Não: a conciliação não debita. **Estorno prematuro?** Não: só com referência do SPI, e o envio só pode ser estornado uma vez (`rejeicao_operacao_id` único por envio; `CHECK` da SDD-05 3.6).

---

## 6. Texto exato que muda, se aprovado

Os trechos abaixo são para o cartão de mudança. "Hoje" é o texto atual; "Proposto" é o novo, para copiar.

### 6.1 SDD-05 · Pix

**3.16, tabela de configuração.** Hoje:

> `| pix.spi.esperaRespostaMs | 8000 | R5-23 |`

Proposto (troca a linha e acrescenta uma):

> `| pix.envio.prazoRespostaMs | 4000 (simulação; menor que o tempo limite do BFF por chamada, com folga de 1 s) | R5-23 |`
> `| pix.spi.esperaRespostaMs | 3000 (simulação; teto da espera, nunca maior que pix.envio.prazoRespostaMs) | R5-23 |`

E, abaixo da tabela, acrescentar: "Os tempos de `pix.envio.*` e `pix.spi.*` são de **simulação** (SPI simulado); não são limites do arranjo Pix. Os valores reais vêm da D5-01."

**R5-23**, trecho "e espera até `pix.spi.esperaRespostaMs` (8 s)". Proposto:

> e espera **o que sobra do orçamento** `pix.envio.prazoRespostaMs` (contado da chegada do pedido), com teto em `pix.spi.esperaRespostaMs`; se não sobrou tempo, responde `202` logo depois do COMMIT. A linha de idempotência do pedido é gravada **na transação 1**, apontando para o `pix_envio` (6.2). Qualquer exceção de `Spi.enviar` vale como `sem_resposta`. Depois do COMMIT da transação 1, o core termina o envio mesmo que a conexão de entrada tenha fechado. **Só o SPI decide o estorno:** tempo esgotado, exceção, queda do processo ou erro do BFF nunca estornam.

**R5-24**, depois de "pergunta `Spi.consultar(endToEndId)`;". Acrescentar:

> com `desconhecido`, chama `Spi.enviar` de novo com o **mesmo** EndToEndId (no máximo uma vez por ciclo; evento com `tentativa`), o que cobre a queda entre a transação 1 e o envio;

**R5-24**, frase final. Acrescentar: "Resultado do SPI que chega com o envio em `em_verificacao` vale (transação 2 com ator `spi`) e tira o envio da fila; com o envio já final, não faz nada e, se divergir, vai ao log técnico como `erro`."

**Máquina de estados (seção 5)**, acrescentar duas transições:

> `em_verificacao --> liquidado: SPI respondeu depois (R5-24)`
> `em_verificacao --> rejeitado: SPI respondeu depois (R5-24)`

**5.9, depois da interface `Spi`.** Acrescentar o item:

> - `Spi.enviar` que lança exceção (rede, tempo, adaptador) é tratado como `'sem_resposta'`. Nunca vira `500` nem estorno.

**6.2, linha `pix.envios.criar`**, coluna Observação. Proposto:

> a linha de idempotência é gravada **na transação 1** (R5-23), com o `pix_envio.id` em vez da resposta final. Toda repetição devolve o **estado atual** do envio (`202` em `processando` ou `em_verificacao`; `201` em `liquidado` ou `rejeitado`), com `Idempotent-Replayed: true`. Recusa por regra (`409`, `422`) é guardada como no SDD-00 6.2.

**6.2, parágrafo final.** Proposto:

> O BFF, em `503 tente_novamente` ou tempo esgotado, **não** repete sozinho; o front repete com a mesma chave (SDD-B1 6.2). No envio de Pix, se as repetições acabarem sem resposta, a tela mostra a mensagem neutra de estado incerto e manda conferir o Extrato Pix, sem oferecer reenvio com chave nova. Em `202`, o front **não** reenvia: consulta `GET /envios/{id}`.

**D5-03**, trecho "responder `202` depois de 8 s". Proposto: "responder `202` quando o orçamento `pix.envio.prazoRespostaMs` acabar (4 s em simulação)".

**Seção de testes**, acrescentar:

> - **TP-90.** **Dado** uma chave em X com `comportamento = 'lenta'` (responde depois do orçamento, R5-95), **quando** O1 envia, **então** o core responde `202 processando` em até `pix.envio.prazoRespostaMs`, A foi debitada uma vez, e o resultado aparece em `GET /envios/{id}` quando o SPI responde.
> - **TP-91.** **Dado** o envio de TP-90 ainda esperando o SPI, **quando** o front repete o `POST` com a mesma chave, **então** `202 processando` com `Idempotent-Replayed: true`, e existe **uma** operação `pix_envio` para a chave.
> - **TP-92.** **Dado** o core parado logo depois do COMMIT da transação 1 (antes de `Spi.enviar`), **quando** a tarefa de pendências roda, **então** chama `Spi.enviar` com o mesmo EndToEndId, o envio chega a `liquidado`, e não há estorno nem segundo débito.
> - **TP-93.** **Dado** `Spi.enviar` que lança exceção, **quando** O1 envia, **então** `202 processando` (nunca `500`), sem estorno.
> - **TP-94.** **Dado** um envio `em_verificacao`, **quando** chega `resultadoEnvio` `liquidado`, **então** o envio vai a `liquidado`, sai da fila de conciliação e não há lançamento novo.

### 6.2 SDD-B1 · BFF do IB

**6.2, item "Repetição do front".** Acrescentar ao fim:

> No envio de Pix, depois das 3 repetições sem resposta, a tela **não** diz que falhou nem oferece reenvio com chave nova: mostra "Não conseguimos confirmar o seu Pix agora. Confira no Extrato Pix antes de enviar de novo." (texto final do PO e do Design). O estado do Pix é o que o core gravou.

**6.3, tabela de tempos.** Acrescentar abaixo da tabela:

> Os tempos são de simulação e servem de referência para os tempos do core: toda espera do core por sistema externo dentro de uma escrita (hoje, a espera do SPI no Pix, SDD-05 R5-23) termina **antes** do limite por chamada, com pelo menos 1 s de folga. Tempo esgotado numa escrita de dinheiro é **estado incerto**, não falha: o BFF responde `503 tente_novamente` e nunca pede estorno.

**7.2, linha `503 tente_novamente`**, coluna "O que o front faz". Proposto:

> repete com a mesma chave (6.2); no envio de Pix, sem resposta depois das repetições, mostra a mensagem de estado incerto e manda ao Extrato Pix

**Testes**, acrescentar:

> - **T-B57.** **Dado** o core respondendo o envio de Pix depois de 5 s (core travado ou lento), **quando** o tempo de 5 s esgota, **então** `503 tente_novamente`, o BFF chamou o core uma vez, e a repetição do front com a mesma chave recebe o estado atual do envio, sem segundo débito no core.

### 6.3 UML · Sequência do Pix

**§3, seta 108.** Hoje: `S-->>K: resposta dentro de 8 s ⚠ DQ-01`. Proposto: `S-->>K: resposta dentro do orçamento (4 s em simulação, R5-23)`.

**§5, setas 174 a 176.** Proposto:

```
  S--xK: sem resposta no orçamento, exceção ou falha de rede (R5-23)
  K-->>B: 202 resultado processando, antes do limite do BFF
  B-->>U: "Pix em processamento" ⚠ DQ-03
```

**§5, antes do `loop`.** Acrescentar:

```
  opt BFF desistiu (core ou rede fora): 503 tente_novamente
    B-->>U: tela repete com a mesma Idempotency-Key, até 3 vezes
    B->>K: POST /envios mesma chave
    K-->>B: estado atual do envio, Idempotent-Replayed true (chave gravada na Tx 1)
  end
```

**§5, dentro do ramo da tarefa**, trocar `K->>K: mantém processando e tenta no próximo ciclo` por:

```
      K->>S: Spi.enviar(ordem) de novo, mesmo EndToEndId (retomada)
```

**§5, nota da linha 215.** Trocar `resposta do SPI que chegar depois de em_verificacao ⚠ DQ-05` por `resposta do SPI em em_verificacao vale e tira da fila; depois de final, não faz nada`.

**§5, legenda.** Trocar "sem resposta em 8 s, o core responde `202`" por "sem resposta dentro do orçamento do envio (4 s em simulação), o core responde `202`", e acrescentar ao fim: "A chave de idempotência é gravada na Tx 1: qualquer repetição com a mesma chave depois do débito devolve o estado atual, nunca executa de novo. Só o SPI decide o estorno."

**§7, tabela de dúvidas.** DQ-01, DQ-04 e DQ-05: a coluna Recomendação passa a "**Resolvida** pela decisão Pix em estado incerto (`../decisoes/pix-timeout-estado-incerto.md`)". Na DQ-01, corrigir "o BFF devolve `502`" para "o BFF devolve `503 tente_novamente`".

**§8, Backend (core).** Acrescentar: "orçamento de resposta do envio, chave de idempotência na Tx 1, reenvio pela tarefa (retomada)".

---

## 7. Impacto

| Quem            | O que muda                                                                                                                                                                               |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Backend core    | orçamento de resposta no envio; chave de idempotência na transação 1; exceção = `sem_resposta`; não cancelar depois do COMMIT; reenvio pela tarefa; resultado aceito em `em_verificacao` |
| Backend BFF     | nada no tempo limite (fica 5 s); teste T-B57                                                                                                                                             |
| Front web e app | mensagem neutra de estado incerto no envio de Pix; sem reenvio com chave nova depois das repetições; "Em processamento" e "Em verificação" no extrato (já pedido nas DQ-02 e DQ-03)      |
| Contratos       | campo novo `pix.envio.prazoRespostaMs` na configuração do parceiro, quando o `core-pix.ts` for criado (etapa X0); nenhuma quebra                                                         |
| PO e Design     | textos da seção 4                                                                                                                                                                        |

## 8. Perguntas ao Tide

1. Aprova a **opção A** com as garantias G-01 a G-07?
2. Aceita que, no envio de Pix, a tela **não ofereça** "Tentar de novo" com chave nova depois do estado incerto, mandando o cliente ao Extrato Pix?
3. O resumo desta decisão vai para `gestao-projeto/02-decisoes.md` no mesmo cartão de mudança dos SDDs?
