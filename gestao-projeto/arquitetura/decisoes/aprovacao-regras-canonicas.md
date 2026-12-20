# Proposta de decisão · regras canônicas de aprovação (DOC-03)

**Para:** Tide · **Data:** 19/12/2026 · **Cartão:** P100-ARQ-APROVACAO-REGRAS-CANONICAS · **Situação:** proposta do arquiteto, aguardando a decisão do Tide. Nenhum SDD, caso de uso ou diagrama foi alterado neste cartão.

**Fontes conferidas:** [UML de aprovação](../uml/sequencia-aprovacao.md) (parte 3: DV-01, DV-03, DV-04, DV-05), [UC-05](../../produto/casos-de-uso/uc-05-aprovacao.md), [SDD-04](../sdd/SDD-04-transferencias-aprovacoes.md) (R4-08, R4-24 a R4-32b, 6.1, TT-43, TT-46, TT-47, TT-57), [SDD-08](../sdd/SDD-08-workflow-aprovacao.md) (R-07 a R-16, caixa de entrada, T-11, T-24 a T-26, D-10), [SDD-02](../sdd/SDD-02-permissoes.md) (R-11, R-14). O parecer de 19/12 (item DOC-03 de `gestao-projeto/backlog-ajustes-documentacao/README.md`) **não está neste repositório**; a lista das divergências foi tirada da parte 3 do UML, que o parecer cita.

---

## 1. Resumo da decisão pedida

São **dois motores** e eles continuam separados. A proposta não junta os dois: dá uma regra única **dentro** de cada motor e deixa explícito onde a diferença entre eles é de propósito.

| Ponto                            | Fila de Aprovações do IB (financeira)                                                         | Workflow da Sinergia (administrativo)                     | Divergência                       |
| -------------------------------- | --------------------------------------------------------------------------------------------- | --------------------------------------------------------- | --------------------------------- |
| Item que a pessoa iniciou        | aparece na fila **para acompanhar**, sem decidir; não conta no menu                           | aparece em `minhas`, nunca em `para_decidir`              | DV-01                             |
| Voto depois do prazo             | o voto confere o prazo **sob a trava**; vencido, o próprio voto expira o item e não é gravado | não existe prazo na v1 (D-10)                             | DV-03                             |
| Falha no último voto por regra   | **o voto é desfeito**, item continua `pendente`                                               | **a decisão fica**, solicitação vai a `desatualizada`     | DV-04                             |
| Falha no último voto por defeito | `500`, tudo desfeito (igual nos dois)                                                         | `500`, tudo desfeito                                      | (lacuna no SDD-04)                |
| Reprovação                       | **final**; corrigir é fazer outra operação                                                    | **reabre a mesma** solicitação, rodada seguinte           | DV-05                             |
| Concorrência                     | trava contas → item; um vencedor; o perdedor recebe `aprovacao_ja_decidida`                   | trava a solicitação; um vencedor; o perdedor recebe `409` | (sem divergência; falta escrever) |

---

## 2. Os dois fluxos, separados

### 2.1 Fluxo A · Aprovação financeira do IB (SDD-04, UC-05)

- **Quem:** usuários da empresa cliente (Master e Operador), no IB web e no app.
- **O que se aprova:** uma operação que tira dinheiro da conta (TED, TEF; Pix, pagamentos, lote e cobrança pelos seus SDDs), parada porque passou da alçada de quem a iniciou.
- **Registro:** `core.aprovacao` + `core.aprovacao_voto`, com o alvo (`transferencia` etc.) em `aguardando_aprovacao`.
- **Quantos votos:** N, pela faixa de valor da conta fotografada na entrada (R4-26).
- **Efeito do último voto:** executa o dinheiro na mesma transação, com as regras do momento (R4-30).
- **Estados:** `pendente` → `aprovada` | `reprovada` | `cancelada` | `expirada`. Todos, menos `pendente`, são finais.
- **Por que é assim:** há dinheiro e uma data escolhida pelo cliente. O risco maior é pagar algo que o cliente já não espera (atrasado, reaproveitando aprovação velha).

### 2.2 Fluxo B · Workflow administrativo da Sinergia (SDD-08, UC-05b)

- **Quem:** operadores da Sinergia (gerente comercial abre; diretores e CEO/COO aprovam), na retaguarda e no CMS. Cliente e parceiro nunca acessam.
- **O que se aprova:** uma mudança de cadastro ou configuração (parceiro novo, domínio, marca, conteúdo, papéis e fluxos).
- **Registro:** `core.solicitacao`, `solicitacao_rodada`, `solicitacao_caixa`.
- **Quantos votos:** uma caixinha por papel do fluxo, em paralelo, uma pessoa por caixinha (R-07, R-08).
- **Efeito da última caixinha:** o aplicador grava a mudança na mesma transação, depois de conferir a versão do alvo (R-14).
- **Estados:** `pendente` → `aprovada` | `desatualizada` | `reprovada` | `cancelada`; `reprovada` e `desatualizada` **reabrem** para `pendente` na rodada seguinte. Só `aprovada` e `cancelada` são finais (R-16).
- **Por que é assim:** não há dinheiro nem data; há um histórico de revisão da **mesma** mudança (resposta f do Tide), e a falha típica é conflito de dado, que não se resolve tentando de novo.

**Regra de fronteira (canônica):** nenhum documento chama os dois de "item da fila". O IB fala em **pendência** (`aprovacao`), a Sinergia em **solicitação**. Códigos de erro, mensagens e telas não se reaproveitam de um para o outro.

---

## 3. Regra canônica de cada divergência

Formato: o que dizem as fontes, opções, regra proposta, estado final.

### DV-01 · Visibilidade do item que a própria pessoa iniciou

**Fontes.** SDD-02 R-11: a fila devolve só o que ela "não iniciou". SDD-04 R4-32b e TT-43: devolve também o que ela iniciou, com `podeDecidir = false`. UC-05 passo 5: "vê só o que pode decidir"; A7: acompanha "na própria tela da operação". São três textos diferentes.

**Opções.** (a) Esconder da fila, acompanhar só no Histórico/tela da operação (SDD-02, UC-05). (b) Mostrar na fila, sem botão (SDD-04).

**Regra proposta (opção b, recomendada).**

1. `GET /aprovacoes?status=pendente` devolve **dois grupos**: os que a pessoa **pode decidir** (`podeDecidir = true`) e os que ela **iniciou** (`podeDecidir = false`). Nada mais.
2. `pendentesPorTipo` (contador do menu e da Home) conta **só** os decidíveis.
3. O front mostra os iniciados num bloco "Iniciadas por você", com "aguardando N de M", sem Aprovar nem Reprovar, e com **Cancelar** (R4-32a).
4. O voto do iniciador é recusado no core mesmo que o front erre: `422 acao_sobre_si`, inclusive para o Master (R4-24, SDD-02 R-14).
5. **Sinergia:** sem mudança. O solicitante vê em `minhas`, nunca em `para_decidir`; o voto dele recebe `422 aprovar_propria` (R-08).

**Por quê.** Já é o contrato do SDD-04 (dono do motor) e do teste TT-43; o cliente que iniciou precisa ver onde a operação parou para poder cancelar. O contador continua honesto.

**Estado final:** o item continua `pendente`; a tentativa do iniciador não grava voto nem trilha de voto, só a recusa.

### DV-03 · Voto depois de `expira_em` e antes da tarefa de expiração

**Fontes.** SDD-04 R4-31 e 6.1 põem a expiração só na tarefa (a cada 5 min). O TT-57 espera `aprovacao_ja_decidida` às 17h01, o que só acontece se o voto conferir o prazo. UC-05 A6 e o losango C5 tratam o prazo como checagem do fluxo, sem dizer quem a faz.

**Opções.** (a) Só a tarefa expira; um voto na janela de até 5 min tenta executar e cai em `fora_do_horario` (voto desfeito, item ainda pendente, depois expira). (b) O voto confere o prazo sob a trava e expira na hora.

**Regra proposta (opção b, recomendada).**

1. **Instante da decisão:** o core lê **um** instante (`clock_timestamp()`) **depois** de obter as travas e usa esse mesmo instante para o prazo, para a janela da TED e para gravar o voto. Não usar `now()` do Postgres, que é a hora do início da transação (antes da espera pela trava).
2. **Prazo vence em** `expira_em ≤ instante` (o fim é exclusivo, igual à janela da TED, R4-08: 17h00min00s já está fora).
3. Se venceu: na **mesma transação**, o item e o alvo vão a `expirada`, ator `sistema`, trilha igual à da tarefa (`aprovacao.situacao`); o voto **não** é gravado; o item volta em `recusadas` com o código de item expirado (ver pergunta 2 ao Tide).
4. A tarefa de 5 min continua, para os itens que ninguém toca.
5. Vale também para **reprovar** e **cancelar** um item vencido: quem chega depois do prazo encontra o item expirado, não decide.
6. **Sinergia:** não se aplica (sem prazo na v1, D-10).

**Por quê.** O prazo deixa de depender da hora em que a tarefa rodou; o resultado do TT-57 fica garantido; nunca se executa nada atrasado (R4-32).

**Estado final:** `expirada` (item e alvo), sem voto gravado.

### DV-04 · Falha na execução do último voto

**Fontes.** SDD-04 R4-30 e TT-47: falha por regra desfaz o voto, item `pendente`. SDD-08 R-14 e T-24: falha da conferência grava a decisão e a solicitação vai a `desatualizada`. SDD-08 T-26 cobre o defeito (exceção → `500`, tudo desfeito); o SDD-04 não diz nada sobre defeito.

**Opções.** (a) Unificar no "desfaz". (b) Unificar no "grava e marca". (c) Manter a diferença, escrita como intencional.

**Regra proposta (opção c, recomendada), com a lacuna fechada.**

| Falha                                                                 | IB (fila)                                                                                                         | Sinergia (workflow)                                                                           |
| --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| **Por regra** (saldo, limite, horário, conta; domínio em uso, versão) | voto desfeito; item `pendente` com os votos anteriores; `recusadas` com o código; trilha `aprovacao.recusar_voto` | decisão gravada; nada aplicado; `desatualizada` com `motivoSituacao`; `200`; reabre pela R-12 |
| **Por defeito** (exceção do executor ou do aplicador)                 | **novo no SDD-04:** `500 erro_interno`, tudo desfeito, voto não gravado, item `pendente`                          | `500 erro_interno`, tudo desfeito, caixinha continua `falta` (T-26)                           |

**Por quê.** No IB a falha costuma ser passageira (o saldo entra, a janela da TED abre amanhã) e o próprio aprovador pode tentar de novo sem pedir a ninguém. Gravar o voto e encerrar obrigaria o cliente a refazer a operação e a pedir N aprovações de novo. Na Sinergia a falha é conflito de dado: tentar de novo dá o mesmo resultado, e a rodada nova (com nota) é o caminho certo.

**Estado final:** IB `pendente`; Sinergia `desatualizada`; defeito, o estado anterior nos dois.

### DV-05 · Reprovação e reabertura

**Fontes.** SDD-04 R4-28 e UC-05 A2: reprovada é final. SDD-08 R-11, R-12 e UC-05b B1, B2: reprovada reabre a mesma solicitação. O UML e o cartão de origem chamavam os dois de "item da fila".

**Opções.** (a) Reabrir também no IB. (b) Manter: final no IB, reabre na Sinergia.

**Regra proposta (opção b, recomendada).**

1. **IB:** um voto de reprovação basta e é **final** para item e alvo. Não há rota de reabrir. Corrigir é iniciar outra operação (que entra na fila de novo, com faixa e prazo novos). Votos de aprovação anteriores ficam no histórico.
2. **Sinergia:** a reprovação põe a solicitação em `reprovada` na hora; a reabertura é da **mesma** solicitação, rodada + 1, caixinhas todas em `falta`, aprovações da rodada anterior não valem (R-12). Voto com rodada velha: `409 rodada_desatualizada` (R-13).
3. Se o Tide quiser reabrir no IB, é história nova no SDD-04, não ajuste de texto.

**Por quê.** No IB a operação tem data e valor ligados ao dia; reabrir semanas depois reaproveitaria um pedido que o cliente pode não querer mais. Na Sinergia o histórico de revisão da mesma mudança é o que a resposta f pediu.

**Estado final:** IB `reprovada` (final); Sinergia `reprovada` (aberta, reabrível ou cancelável).

---

## 4. Matriz de estado final por cenário

**Convenção:** item de 2 aprovações (IB) ou de 3 caixinhas (Sinergia), salvo dito. "Voto não gravado" = nem voto nem decisão ficam na base; a trilha registra a recusa.

### 4.1 Fluxo A · IB

| #    | Cenário                                                 | Resposta ao ator                          | Item (`aprovacao`)         | Alvo                   | Regra            |
| ---- | ------------------------------------------------------- | ----------------------------------------- | -------------------------- | ---------------------- | ---------------- |
| A-01 | Voto aprovar, não é o último                            | `decididas` (1 de 2)                      | `pendente`                 | `aguardando_aprovacao` | R4-27            |
| A-02 | Último voto, execução ok, data ≤ hoje                   | `decididas` (aprovada)                    | `aprovada`                 | `efetivada`            | R4-30            |
| A-03 | Último voto, execução ok, data > hoje                   | `decididas` (aprovada)                    | `aprovada`                 | `agendada`             | R4-30            |
| A-04 | Último voto, falha por regra                            | `recusadas` com o código                  | `pendente` (1 de 2)        | `aguardando_aprovacao` | R4-30, DV-04     |
| A-05 | Último voto, falha por defeito                          | `500 erro_interno`                        | `pendente` (1 de 2)        | `aguardando_aprovacao` | **DV-04 (novo)** |
| A-06 | Um voto reprovar (com ou sem aprovações anteriores)     | `decididas` (reprovada)                   | `reprovada` (final)        | `reprovada`            | R4-28, DV-05     |
| A-07 | Iniciador (mesmo Master) tenta votar                    | `recusadas` `acao_sobre_si`               | inalterado                 | inalterado             | R4-24, DV-01     |
| A-08 | Mesma pessoa vota de novo                               | `recusadas` `ja_votou`                    | inalterado                 | inalterado             | R4-27            |
| A-09 | Voto antes de `expira_em`                               | conforme A-01 a A-06                      | conforme                   | conforme               | R4-31            |
| A-10 | Voto com `expira_em ≤ instante`, tarefa ainda não rodou | `recusadas`, item expirado                | `expirada`, ator `sistema` | `expirada`             | **DV-03**        |
| A-11 | Voto depois de a tarefa expirar                         | `recusadas`, item expirado                | `expirada`                 | `expirada`             | R4-31, TT-57     |
| A-12 | Iniciador ou Master cancela pendente                    | `200`                                     | `cancelada`                | `cancelada`            | R4-32a           |
| A-13 | Qualquer ação em item já final                          | `recusadas`/`409` `aprovacao_ja_decidida` | inalterado                 | inalterado             | R4-32a, 6.1      |
| A-14 | Tentativa de reabrir uma reprovada                      | não existe rota (`404`)                   | `reprovada`                | `reprovada`            | DV-05            |

### 4.2 Fluxo B · Sinergia

| #    | Cenário                                                            | Resposta ao ator               | Solicitação                                    | Alvo             | Regra       |
| ---- | ------------------------------------------------------------------ | ------------------------------ | ---------------------------------------------- | ---------------- | ----------- |
| B-01 | Caixinha aprovada, não é a última                                  | `200`                          | `pendente`                                     | inalterado       | R-07        |
| B-02 | Última caixinha, conferência ok                                    | `200` `aprovada`               | `aprovada` (final)                             | mudança aplicada | R-14        |
| B-03 | Última caixinha, conferência falha                                 | `200` `desatualizada` + motivo | `desatualizada` (reabrível)                    | inalterado       | R-14, DV-04 |
| B-04 | Última caixinha, aplicador com defeito                             | `500 erro_interno`             | `pendente`, caixinha em `falta`                | inalterado       | R-14, T-26  |
| B-05 | Uma caixinha reprovada                                             | `200` `reprovada`              | `reprovada`; caixinhas sem decisão `encerrada` | inalterado       | R-11, DV-05 |
| B-06 | Reabrir reprovada ou desatualizada                                 | `200` `pendente` rodada + 1    | `pendente`, caixinhas novas em `falta`         | inalterado       | R-12        |
| B-07 | Solicitante tenta aprovar                                          | `422 aprovar_propria`          | inalterado                                     | inalterado       | R-08, DV-01 |
| B-08 | Mesma pessoa, segunda caixinha                                     | `422 uma_caixa_por_pessoa`     | inalterado                                     | inalterado       | R-08        |
| B-09 | Decisão com rodada velha                                           | `409 rodada_desatualizada`     | inalterado                                     | inalterado       | R-13        |
| B-10 | Decisão em `aprovada`, `cancelada`, `reprovada` ou `desatualizada` | `409 situacao_invalida`        | inalterado                                     | inalterado       | R-16        |
| B-11 | Solicitação aberta há muito tempo                                  | —                              | `pendente` (não expira na v1)                  | inalterado       | D-10        |

---

## 5. Os três cenários pedidos

### 5.1 Próprio iniciador

| Fluxo    | Situação                                                   | Resultado esperado                                                                                                                              | Regra que decide   |
| -------- | ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| IB       | O1 inicia TEF acima da alçada e abre Aprovações            | Vê o item no bloco "Iniciadas por você", "aguardando 0 de 2", sem Aprovar/Reprovar, com Cancelar. O contador do menu **não** conta esse item.   | DV-01; R4-32b      |
| IB       | M1 (Master) iniciou e chama a rota de aprovar mesmo assim  | `recusadas` com `acao_sobre_si` ("Você não pode aprovar o que iniciou."). Item `pendente`, nenhum voto gravado.                                 | R4-24; SDD-02 R-14 |
| IB       | O1 quer desistir                                           | Cancela: item e alvo `cancelada`.                                                                                                               | R4-32a             |
| Sinergia | Gerente G abriu e também é membro do papel de uma caixinha | Vê em `minhas`, nunca em `para_decidir`; se chamar aprovar, `422 aprovar_propria`. Na abertura, se só G cobre um papel, `422 papel_sem_membro`. | R-06; R-08         |

### 5.2 Voto na hora limite

Exemplo: TED imediata na fila desde 10h de terça; janela da TED até 17h00 (exclusive), logo `expira_em` = terça 17h00min00s; item pede 2 aprovações e já tem 1.

| Chegada do voto final de O2                                     | Instante da decisão (após a trava) | Resultado esperado                                                                                                      | Regra que decide    |
| --------------------------------------------------------------- | ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | ------------------- |
| 16h59min58s, trava livre                                        | 16h59min58s                        | executa: item `aprovada`, TED `efetivada`, enviada ao liquidante depois do `COMMIT`                                     | R4-30; DV-03 item 1 |
| 16h59min59,5s, espera 1 s pela trava (outro voto em outro item) | 17h00min00,5s                      | prazo vencido: item e TED `expirada` (ator `sistema`), voto **não** gravado, `recusadas` com item expirado              | DV-03 itens 1 a 3   |
| 17h00min00s exatos                                              | 17h00min00s                        | vencido (fim exclusivo): igual à linha acima                                                                            | DV-03 item 2; R4-08 |
| 17h01, tarefa ainda não rodou                                   | 17h01                              | igual: o voto expira o item na hora                                                                                     | DV-03               |
| 17h01, tarefa já rodou às 17h00                                 | 17h01                              | item já `expirada`: `recusadas`, nada muda                                                                              | R4-31; TT-57        |
| Agendada para hoje, voto às 23h59, faixa pede 1                 | 23h59                              | executa como data ≤ hoje: `efetivada` agora (TEF) ou `fora_do_horario` (TED, voto desfeito; o item expira à meia-noite) | R4-30; R4-31; DV-04 |

**Sinergia:** não há hora limite na v1 (D-10). Nada a decidir.

**Ponto-chave:** como o mesmo instante decide o prazo e a janela, nunca acontece o caso "dentro do prazo, mas fora da janela" por causa da espera pela trava; o resultado é sempre `expirada`, nunca um voto desfeito que deixa o item pendurado até a tarefa.

### 5.3 Aprovação concorrente

| Fluxo    | Situação                                                         | Resultado esperado                                                                                                                                                                          | Regra que decide                         |
| -------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| IB       | Item pede 2 e não tem voto; O3 e M1 aprovam ao mesmo tempo       | Quem pega a trava primeiro grava 1 de 2; o segundo lê esse voto e é o último: executa uma vez. Os dois recebem `decididas`.                                                                 | SDD-04 6.1; TT-46                        |
| IB       | Item pede 1; O3 e M1 aprovam ao mesmo tempo                      | O primeiro executa (`aprovada`); o segundo lê `aprovada` e recebe `aprovacao_ja_decidida`. **Exatamente uma** execução.                                                                     | 6.1; R4-27 (PK do voto como rede); TT-46 |
| IB       | Último aprovar e um reprovar ao mesmo tempo                      | Vence quem trava primeiro. Aprovar primeiro: `aprovada`, o reprovar recebe `aprovacao_ja_decidida`. Reprovar primeiro: `reprovada`, o aprovar recebe o mesmo código.                        | 6.1; R4-28                               |
| IB       | Último voto e tarefa de expiração ao mesmo tempo                 | Mesma ordem de travas: um vencedor. Tarefa primeiro: `expirada`. Voto primeiro: o voto confere o instante (DV-03) e executa ou expira; a tarefa encontra o item decidido e sai sem mudança. | 6.1 linha Expiração; DV-03               |
| IB       | Último voto e Cancelar do iniciador ao mesmo tempo               | Um vencedor: `aprovada` (cancelar recebe `aprovacao_ja_decidida`) ou `cancelada` (voto recebe o mesmo código).                                                                              | 6.1; R4-32a                              |
| IB       | Trava não sai em 2 s                                             | `503 tente_novamente` depois de 3 tentativas; nada gravado.                                                                                                                                 | SDD-00 6.1                               |
| Sinergia | Duas pessoas marcam as **duas últimas** caixinhas ao mesmo tempo | `solicitacao FOR UPDATE` serializa: a primeira grava a dela (não é a última); a segunda é a última e aplica. Uma aplicação.                                                                 | SDD-08 6.1; R-07; R-14                   |
| Sinergia | Duas pessoas marcam **a mesma** caixinha ao mesmo tempo          | A primeira grava; a segunda recebe `409 caixa_ja_decidida` (UQ por caixinha e rodada como rede).                                                                                            | SDD-08 6.1; UQ da decisão                |
| Sinergia | Última aprovação e uma reprovação ao mesmo tempo                 | Vence quem trava primeiro: `aprovada` (o outro recebe `409 situacao_invalida`) ou `reprovada` (idem).                                                                                       | R-11; R-16                               |
| Sinergia | Reabertura e aprovação da rodada velha ao mesmo tempo            | Reabertura primeiro: a aprovação recebe `409 rodada_desatualizada`. Aprovação primeiro: a reabertura recebe `409 situacao_invalida` (a solicitação não está mais reprovada).                | R-12; R-13                               |

---

## 6. Trechos que mudariam, se o Tide aprovar

Nada disto foi feito neste cartão. Cada linha vira um cartão de documentação (PM para o UC, arquiteto para SDD e UML).

### 6.1 UC-05 (`produto/casos-de-uso/uc-05-aprovacao.md`)

| Onde                     | Hoje                                      | Passa a dizer                                                                                                 | Divergência  |
| ------------------------ | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------- | ------------ |
| 1.1 passo 5              | "Vê só o que pode decidir"                | "Vê o que pode decidir e, à parte, o que ele mesmo iniciou, só para acompanhar e cancelar"                    | DV-01        |
| 1.2 A7                   | acompanha "na própria tela da operação"   | acompanha no bloco "Iniciadas por você" da fila **e** no Histórico                                            | DV-01        |
| 1.2 A6                   | expira pelo prazo, sem dizer quem confere | acrescentar: "quem tenta decidir depois do prazo encontra a pendência expirada, mesmo antes da rotina passar" | DV-03        |
| 1.3 (novo E12)           | —                                         | "Decidir pendência vencida: nada é votado; a pendência expira" + mensagem da pergunta 2                       | DV-03        |
| 1.3 (novo E13)           | —                                         | "Falha interna na aprovação final: nada é votado nem lançado; tente de novo"                                  | DV-04        |
| 1.5 diagrama, losango C5 | prazo conferido antes da decisão          | mover C5 para depois de P4/P5 (conferido no voto) e manter a saída X3                                         | DV-03        |
| 3 UC5-4 e UC5-8          | dúvidas abertas                           | marcar como decididas, apontando para este documento                                                          | DV-01, DV-05 |
| 2.2 (UC-05b) B3          | correto                                   | acrescentar "de propósito diferente do IB (E6 a E9)"                                                          | DV-04        |

### 6.2 SDD-04 (`arquitetura/sdd/SDD-04-transferencias-aprovacoes.md`)

| Onde                         | Mudança                                                                                                                                                                                                   | Divergência  |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| R4-30                        | acrescentar: "falha por **defeito** (exceção): `500 erro_interno`, tudo desfeito, voto não gravado" e "a diferença para o SDD-08 R-14 é intencional"                                                      | DV-04        |
| R4-31                        | acrescentar o **instante da decisão** (lido depois das travas, `clock_timestamp()`), o fim exclusivo (`expira_em ≤ instante`) e a expiração pelo próprio voto, reprovação ou cancelamento                 | DV-03        |
| R4-28                        | acrescentar "não há reabertura; corrigir é nova operação; ver SDD-08 R-12 para o motor da Sinergia"                                                                                                       | DV-05        |
| R4-32b                       | sem mudança de regra; acrescentar que o front separa os dois grupos e que o Cancelar aparece só nos iniciados                                                                                             | DV-01        |
| 6.1, linhas Voto e Expiração | trocar `now()` pelo instante da decisão; acrescentar a corrida voto × reprovação × cancelamento                                                                                                           | DV-03        |
| 7 (erros)                    | conforme a pergunta 2: novo `409 aprovacao_expirada` dentro de `recusadas` **ou** nada                                                                                                                    | DV-03        |
| 8.1 (trilha)                 | `aprovacao.situacao` com ator `sistema` também quando a expiração vem do voto                                                                                                                             | DV-03        |
| 9 (testes)                   | TT-57 conforme a pergunta 2; novos: voto com espera de trava que atravessa `expira_em` (5.2, linha 2); voto às 17h00min00s; defeito no executor (`500`, voto não gravado); aprovar × reprovar simultâneos | DV-03, DV-04 |

### 6.3 SDD-08 (`arquitetura/sdd/SDD-08-workflow-aprovacao.md`)

| Onde        | Mudança                                                                                                  | Divergência |
| ----------- | -------------------------------------------------------------------------------------------------------- | ----------- |
| R-14        | acrescentar "a diferença para o SDD-04 R4-30 é intencional (falha por conflito de dado, não passageira)" | DV-04       |
| R-11 / R-12 | acrescentar "reabertura só existe neste motor; a fila do IB não reabre (SDD-04 R4-28)"                   | DV-05       |
| 6.1         | acrescentar as corridas aprovar × reprovar e reabrir × aprovar da rodada velha (5.3), com os códigos     | —           |
| 9 (testes)  | novos: aprovar × reprovar simultâneos; reabrir × aprovar `rodada: 1` simultâneos                         | —           |

### 6.4 SDD-02 (`arquitetura/sdd/SDD-02-permissoes.md`)

| Onde | Mudança                                                                                                                         | Divergência |
| ---- | ------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| R-11 | "A fila devolve os itens que a pessoa **pode decidir** (…) e, marcados como não decidíveis, os que ela iniciou (SDD-04 R4-32b)" | DV-01       |

### 6.5 Diagramas (`arquitetura/uml/`)

| Arquivo e lugar                            | Mudança                                                                                                               | Divergência |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------- | ----------- |
| `sequencia-aprovacao.md` 1.2, nota ⚠ DV-04 | trocar "⚠" por "diferença intencional, ver decisão"; acrescentar o ramo `else defeito → 500, ROLLBACK`                | DV-04       |
| `sequencia-aprovacao.md` 1.3, nota ⚠ DV-05 | idem, "reprovada é final por decisão"                                                                                 | DV-05       |
| `sequencia-aprovacao.md` 1.4               | ramo "tarefa ainda não rodou" vira o comportamento normal: "lê o instante depois da trava; vencido → expira"; tirar ⚠ | DV-03       |
| `sequencia-aprovacao.md` 1.6               | acrescentar a corrida aprovar × reprovar                                                                              | —           |
| `sequencia-aprovacao.md` 1.7               | `pendente --> expirada: expira_em (tarefa ou voto)`                                                                   | DV-03       |
| `sequencia-aprovacao.md` parte 3           | DV-01, DV-03, DV-04 e DV-05 com a coluna "Decisão do Tide" e link para este documento                                 | todas       |
| `estados.md`, transferência                | `aguardando_aprovacao --> expirada: tarefa ou voto depois de expira_em`                                               | DV-03       |

### 6.6 Contratos (`packages/contratos`)

Só se a pergunta 2 for "código próprio": `aprovacao_expirada` entra no enum dos códigos de `recusadas` (ampliação; quem faz `switch` exaustivo no IB trata o novo valor). Fora isso, **nenhum contrato muda**: `podeDecidir` e os dois grupos já cabem no `pendenciaSchema` descrito no SDD-04.

---

## 7. Consequências e como reverter

- **Front IB (web e app):** bloco "Iniciadas por você" na fila; mensagem de item expirado no resultado por item; tratamento de `500` no voto final igual ao de qualquer `500` (nada mudou, tentar de novo).
- **Backend (core):** instante da decisão lido depois das travas; expiração dentro do voto; ramo de defeito no voto final. Tudo entra nas etapas T1 e T2 do SDD-04.
- **Retaguarda e CMS:** nenhuma mudança de comportamento; só os testes novos de concorrência no SDD-08.
- **Reverter:** cada regra é independente. DV-01 volta a esconder os iniciados trocando o filtro da R4-32b (o contrato aceita lista sem eles). DV-03 volta a "só a tarefa" removendo a checagem do voto (TT-57 passa a depender da tarefa ter rodado). DV-04 e DV-05 já são o que os SDDs dizem hoje.

---

## 8. Perguntas ao Tide

1. **Aprova as quatro regras (DV-01 opção b, DV-03 opção b, DV-04 opção c, DV-05 opção b)?** Recomendação: sim, as quatro.
2. **Código do voto em item expirado.** (a) Manter `aprovacao_ja_decidida` ("Este item já foi decidido.", como o TT-57); (b) código próprio `aprovacao_expirada` com a mensagem do UC-05 A6 ("Pendência expirada. Faça a operação novamente."). **Recomendação: (b)**, porque o cliente precisa saber que tem de refazer a operação, e "já foi decidido" sugere que alguém decidiu.
3. **Onde o iniciador acompanha.** Recomendação: na fila (bloco separado) e no Histórico. Se preferir só no Histórico, o filtro da R4-32b muda e o TT-43 também.
