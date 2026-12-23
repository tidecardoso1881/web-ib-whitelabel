# Core · histórias e requisitos da transferência interna

> **PLANEJADO, NÃO LIBERADO PARA IMPLEMENTAÇÃO.** Rascunho de produto só em texto. Não abre sprint, não entra no Program Board e não autoriza cartão de desenvolvimento: a largada é do Tide, depois do P147.

**Cartão:** P155-PO-CORE-HISTORIAS-TRANSFERENCIAS · **Épico:** CORE-F (E17, F17.1, F17.7) · **Área:** transferências e pagamentos · **Escrito em:** 22/12/2026 · **Atualizado em:** 22/12/2026 com as decisões do Tide · **PO:** pagamentos

## 1. Escopo

**Transferência interna** = a TEF: dinheiro entre duas contas de cliente do **mesmo banco e do mesmo parceiro**, com **débito e crédito na hora**, liquidada dentro do Core, sem SPB. Transferência para **outro parceiro não é TEF**: a TEF a recusa; o caminho dela é a TED, que é outro fluxo e **fica fora deste arquivo** (decisão do Tide, 22/12/2026). A TED (outro banco) e o Pix ficam para outras rodadas (SDD-04 5.1 e SDD-05).

**Dentro:** regras de negócio e comportamento das APIs do Core, com critérios que se verificam chamando o Core direto.
**Fora:** telas, UX, Web, Mobile, BFF, retaguarda visual, painel, código, configuração, dados reais, QA de release, deploy.
**Não repete** Contas (P154): saldo, bloqueio e extrato são **contrato de outra história**; aqui só se **referencia** o que o SDD-03 já diz (C-01, C-04, C-08, C-10).

**Decisões fechadas, não reabertas aqui:** (1) **Fluxo B** na abertura PJ: a conta só nasce depois da aprovação do pedido; antes disso a conta é `em_abertura` e não movimenta (SDD-03 C-01, C-33). (2) **Agendamento sem reserva** (Tide, 19/12/2026, Ajuste 22, cartão P122; SDD-04 R4-34a, D4-13 no recorte do agendamento). P136 é referência de produto e **não muda o escopo do P147**. (3) **Decisões do Tide de 22/12/2026** (seção 8): TEF só entre contas do mesmo parceiro, com débito e crédito na hora; início do horário noturno é campo do parceiro na retaguarda; TEF nunca tem tarifa; conta bloqueada recebe crédito (bloqueio só de saída); acima do limite recusa; agendamento de 365 dias, 3 tentativas, sem reservar saldo.

**Sem contrato técnico novo.** Os códigos de erro, mensagens e regras abaixo são **citados** do SDD-04 (proposta do arquiteto de 19/12/2026) e do E17. Nenhum campo, rota ou tabela foi inventado aqui. Onde o SDD ainda está "proposta", a história diz.

## 2. Fontes e como ler "completa, corrige, cria"

| Sigla | Fonte                                                                                                                   | Situação             |
| ----- | ----------------------------------------------------------------------------------------------------------------------- | -------------------- |
| E17   | [E17 · Core banking](../epicos/E17-core-banking.md) (H17.1 a H17.3, H17.5, H17.10, H17.13; RN-17.x)                     | em refinamento       |
| E07   | [E07 · Transferir e pagar](../epicos/E07-transferir-e-pagar.md) (H7.3 TEF; RN-7.21 a RN-7.26)                           | em dev (produto)     |
| S04   | [SDD-04 · Transferências e aprovações](../../arquitetura/sdd/SDD-04-transferencias-aprovacoes.md) (R4-xx, TT-xx, D4-xx) | proposta, 19/12/2026 |
| S03   | [SDD-03 · Contas e extrato](../../arquitetura/sdd/SDD-03-contas-extrato.md) (C-xx)                                      | em revisão           |
| S00   | [SDD-00 · Fundação](../../arquitetura/sdd/SDD-00-fundacao.md) (R-xx, 6.2 idempotência)                                  | proposta, na develop |
| E14   | [E14 · Acessos e multitenant](../epicos/E14-acessos-e-multitenant.md) (RN-05, RN-20, RN-38)                             | lido via E17/S04     |

Em cada história, **Relação com o existente** diz: **completa** (acrescenta o que falta sem mudar o que existe), **corrige** (o texto existente diverge da regra mais nova) ou **cria** (não existe).

**Referências do pedido que não consegui abrir:** P88, P134, P154 e P136 não existem neste repositório nem aparecem por esse código em `gestao-projeto/`. Usei o que o repositório tem (E17, E07, SDD-00, SDD-03, SDD-04). Ver pergunta 1.

**Normas.** A TEF interna não tem horário nem prazo do SPB. Não encontrei, nas fontes do repositório, ato do Bacen que fixe regra específica para transferência entre contas do mesmo banco; **não consultei fonte oficial na web nesta rodada**. Onde há tema regulatório (bloqueio × PLD/FT, Circular BCB 3.978/2020; guarda da trilha), fica **"verificar"**, como já está no E17 (RN-17.7, H17.11).

## 3. Resumo das histórias

| Código | História                                                           | Relação com o existente                                          |
| ------ | ------------------------------------------------------------------ | ---------------------------------------------------------------- |
| CT-01  | Efetivar a transferência interna: débito, crédito, saldo e extrato | completa E17 H17.1 e E07 H7.3 (RN-7.23)                          |
| CT-02  | Repetir o pedido não movimenta duas vezes                          | completa E17 H17.2 (S00 6.2, S04 6.2)                            |
| CT-03  | Recusar sem lançamento: saldo, conta e valor                       | completa E17 H17.1.c/d e **corrige** RN-17.4 e E07 H7.3.h        |
| CT-04  | Validar o destino sem expor outros parceiros                       | completa E07 RN-7.22, RN-7.25, RN-7.26 com S04 R4-03 a R4-06     |
| CT-05  | Pedidos simultâneos não estouram o saldo                           | completa E17 H17.3 (S04 6.1, TT-74, TT-75)                       |
| CT-06  | Limites e valor máximo valem na transferência interna              | completa E17 H17.5; **corrige** E07 RN-7.24 (limite)             |
| CT-07  | Permissão e confirmação no Core                                    | completa E17 H17.9 (S04 2.2, R4-01, R4-11)                       |
| CT-08  | Acima da alçada, a transferência espera aprovação, sem lançar      | completa E17 H17.10; **corrige** E07 RN-7.24 (R$ 50.000 fixo)    |
| CT-09  | Agendar sem reservar saldo e executar na data                      | completa E17 H17.13 (RN-17.27); cria o detalhe de R4-34a a R4-39 |
| CT-10  | Trilha e consumo de limite da transferência                        | completa E17 H17.4 (RN-17.12)                                    |

Dependências de código (não de Contas) comuns: SDD-00 (razão, idempotência, trilha), SDD-02 (`pode()`), SDD-01 (confirmação), SDD-03 (disponível, situação da conta).

---

## 4. Histórias

### CT-01 · Efetivar a transferência interna: débito, crédito, saldo e extrato

**Objetivo.** Que cada transferência interna aceita mova o mesmo valor, ao mesmo tempo, da conta de origem para a de destino, e que o saldo e o extrato das duas contas reflitam isso.

**Relação com o existente.** **Completa** E17 H17.1 (critérios a e b) e E07 RN-7.23 (mesmo identificador nas duas contas). Fonte das regras: S04 R4-04, R4-12; S00 R-01, R-07, R-08; S03 C-10.

**Regras de negócio**

- **RN-CT-01.1** Valor em **centavos inteiros positivos**. (S00 R-01; E17 RN-17.1)
- **RN-CT-01.2** A efetivação grava **uma operação** do tipo TEF com **duas pernas** (débito na origem, crédito no destino) que **somam zero**; nada é gravado pela metade. (E17 RN-17.2; S04 I4-01)
- **RN-CT-01.3** A saída na origem e a entrada no destino levam o **mesmo identificador** da operação. (E07 RN-7.23)
- **RN-CT-01.4** O iniciador vem da sessão; o corpo do pedido **não** traz identidade (`executadoPor`, `usuario`): se trouxer, `400 entrada_invalida`. (S04 R4-12, TT-15)
- **RN-CT-01.5** A TEF funciona **em qualquer dia e horário**, sem janela. (E07 RN-7.21; S04 R4-08)
- **RN-CT-01.6** O saldo é o resultado dos lançamentos gravados; o saldo guardado pode existir, mas **não pode divergir** da soma dos lançamentos (mapa de Contas, P-14). (E17 RN-17.8; S00 R-07)
- **RN-CT-01.7** O extrato do Core lista só lançamentos **efetivados**. (S03 C-10)
- **RN-CT-01.8** **A TEF nunca tem tarifa**: nenhum lançamento de tarifa nasce de uma TEF, em nenhuma versão (decisão do Tide, 22/12/2026). Qualquer cobrança em transferência é de outro produto, não da TEF.

**Critérios de aceite** (verificáveis pelas APIs do Core)

- **a. Dado** a conta A (origem) com saldo de R$ 1.000,00 e a conta B (mesmo parceiro, ativa), **quando** o Core recebe uma TEF de R$ 250,00 de A para B com confirmação válida e chave nova, **então** responde sucesso com situação `efetivada`; o saldo de A fica R$ 750,00 e o de B sobe R$ 250,00. (RN-CT-01.1, 01.2)
- **b. Dado** a TEF do item a, **quando** consulto o extrato de A e o de B, **então** A tem **uma** saída de R$ 250,00 e B **uma** entrada de R$ 250,00, ambas com o mesmo identificador de operação, e a soma dos saldos das duas não mudou. (RN-CT-01.2, 01.3, 01.7)
- **c. Dado** o domingo às 23h, **quando** envio uma TEF válida, **então** ela é efetivada na hora, sem recusa de horário. (RN-CT-01.5)
- **d. Dado** um pedido de TEF com o campo `executadoPor` no corpo, **quando** chega ao Core, **então** é recusado com `400 entrada_invalida` e nada é gravado. (RN-CT-01.4)
- **e. Dado** um valor `0`, negativo ou não inteiro, **quando** o pedido chega, **então** é recusado como entrada inválida e nada é gravado. (RN-CT-01.1)
- **f. Dado** que a gravação do consumo de limite ou da trilha falha (simulado em teste), **quando** a TEF é efetivada, **então** nada fica gravado: nem operação, nem lançamentos, nem situação. (S04 TT-81)
- **g. Dado** uma TEF efetivada, **quando** consulto o extrato de A e o de B, **então** não há lançamento de tarifa em nenhuma das duas contas: só a saída e a entrada do valor. (RN-CT-01.8)

**Dependências para começar:** S00 (razão e partidas dobradas) e S03 (situação e disponível da conta) existentes no Core. **Para aceitar:** CT-02, CT-03 e CT-10 aceitos; contrato de saldo e extrato de Contas (P154) estável, só consultado, não alterado aqui.

**Pendências:** nenhuma. Tarifa decidida: sem tarifa (Tide, 22/12/2026).

---

### CT-02 · Repetir o pedido não movimenta duas vezes

**Objetivo.** Que clique repetido, rede que caiu ou nova tentativa com a mesma chave **nunca** gere dois débitos.

**Relação com o existente.** **Completa** E17 H17.2 (RN-17.9, RN-17.10) e E07 RN-7.3 / critério g, com a regra concreta de S00 6.2 e S04 6.2.

**Regras de negócio**

- **RN-CT-02.1** Toda escrita leva uma **chave de idempotência**. Mesma chave e **mesmo conteúdo** devolve a **mesma resposta** da primeira vez, sem novo lançamento. (E17 RN-17.9; S00 6.2)
- **RN-CT-02.2** Mesma chave com **conteúdo diferente**, ou usada por **outra pessoa**, é recusada com `409 chave_em_uso`; nada muda. (E17 RN-17.10; S00 6.2)
- **RN-CT-02.3** O resumo do pedido **não** inclui o identificador da confirmação: repetir com confirmação nova e a mesma chave devolve a resposta guardada **sem consumir** a nova confirmação. (S04 6.2)
- **RN-CT-02.4** Pedido recusado por regra (`422`) também fica guardado para a chave. (S04 6.2, tabela)

**Critérios de aceite**

- **a. Dado** uma TEF já efetivada com a chave K, **quando** o mesmo pedido chega de novo com K, **então** a resposta é a mesma (sinalizada como repetição) e o extrato das duas contas continua com **um** lançamento cada. (RN-CT-02.1; S04 TT-72)
- **b. Dado** a chave K usada com R$ 300,00, **quando** chega um pedido com K e R$ 400,00, **então** o Core recusa com `409 chave_em_uso` e nenhum saldo muda. (RN-CT-02.2; S04 TT-73)
- **c. Dado** a chave K efetivada pela pessoa P1, **quando** a pessoa P2 envia pedido com K, **então** recebe `409 chave_em_uso` e **não** vê a resposta de P1. (RN-CT-02.2)
- **d. Dado** a TEF com K efetivada e uma segunda confirmação válida ainda não usada, **quando** o pedido volta com K e essa confirmação, **então** a resposta é a guardada e a segunda confirmação **continua válida**. (RN-CT-02.3)
- **e. Dado** um pedido recusado por saldo insuficiente com a chave K, **quando** o mesmo pedido repete com K, **então** a recusa volta igual e nada é lançado. (RN-CT-02.4)

**Dependências para começar:** S00 6.2 (armazenamento de chaves). **Para aceitar:** CT-01 e CT-03.

**Pendências:** nenhuma.

---

### CT-03 · Recusar sem lançamento: saldo, situação da conta e valor máximo

**Objetivo.** Que, quando a regra diz não, o Core recuse com o código certo e **não grave nada** (nem lançamento, nem consumo de limite, nem confirmação consumida).

**Relação com o existente.** **Completa** E17 H17.1 (critérios c e d). **Corrige** dois textos (conta bloqueada recebe crédito: confirmado pelo Tide em 22/12/2026): (i) E17 **RN-17.4** ("só se movimenta conta ativa") e E07 H7.3.h ("destino suspenso ou encerrado: 'A conta de destino não pode receber agora'"), que divergem de S03 C-01 e S04 R4-09: conta **bloqueada** aceita **crédito**, só **encerrada** não existe como destino; (ii) o mesmo S03 C-01 acrescenta `em_abertura` (Fluxo B), que nenhum épico cita. Fonte: S04 R4-09, R4-10; S03 C-01, C-04, C-08; S00 R-20.

**Regras de negócio**

- **RN-CT-03.1** Débito só até o **disponível** (saldo menos bloqueado), conferido com a conta travada. **Na sprint o bloqueado é sempre 0** e o disponível é igual ao saldo contábil (mapa de Contas, P-9); o bloqueio de valor volta quando existir. Falta: `422 saldo_insuficiente`, sem dizer que há bloqueio. (S04 R4-10; S03 C-08)
- **RN-CT-03.2** A **origem** tem de estar `ativa`. `bloqueada`, `encerrada` ou `em_abertura`: `422 conta_indisponivel` ("Conta indisponível"). (S04 R4-09; S03 C-01)
- **RN-CT-03.3** O **destino** aceita crédito se estiver `ativa` ou `bloqueada`: **o bloqueio é só de saída** (decisão do Tide, 22/12/2026, até o Compliance responder). `encerrada`: `404 destino_inexistente`. `em_abertura`: não aceita lançamento nenhum; resposta **verificar** (ver pergunta 1). (S04 R4-09; S03 C-01, C-04, C-33)
- **RN-CT-03.4** Valor acima do **valor máximo por operação do parceiro**: `422 valor_acima_do_limite`, **antes** de qualquer outro limite. (S04 R4-02; S00 R-20; E17 RN-17.13)
- **RN-CT-03.5** Recusa por regra (`422`) **não consome** a confirmação, **não** grava transferência e **não** consome limite. (S04 R4-11, TT-12)
- **RN-CT-03.6** Toda recusa de regra deixa registro na trilha (`operacao.recusar`). (S04 TT-03)

**Critérios de aceite**

- **a. Dado** saldo de R$ 100,00, **quando** peço R$ 100,01, **então** `422 saldo_insuficiente`, nenhuma linha em transferência, nenhum lançamento e saldo ainda R$ 100,00. (RN-CT-03.1; E17 H17.1.c)
- **b. Dado** saldo R$ 100.000,00 com R$ 99.900,00 bloqueado, **quando** peço R$ 200,00, **então** `422 saldo_insuficiente` com a mesma mensagem da recusa sem bloqueio; **quando** peço R$ 100,00, **então** efetiva. (RN-CT-03.1; S04 TT-10)
- **c. Dado** a conta A `bloqueada`, **quando** A tenta enviar, **então** `422 conta_indisponivel` e nada é gravado. (RN-CT-03.2; E17 H17.11.a)
- **d. Dado** a conta A `em_abertura` (pedido ainda não aprovado, Fluxo B), **quando** A tenta enviar, **então** `422 conta_indisponivel` e nada é gravado. (RN-CT-03.2)
- **e. Dado** a conta de destino B `bloqueada`, **quando** A envia para B, **então** a TEF **efetiva** (crédito aceito); **dado** B `encerrada`, **então** `404 destino_inexistente`. (RN-CT-03.3; S04 TT-11)
- **f. Dado** o valor máximo do parceiro em R$ 10.000,00, **quando** peço R$ 10.000,01, **então** `422 valor_acima_do_limite` e nada é gravado. (RN-CT-03.4; S04 TT-13)
- **g. Dado** uma recusa `422 saldo_insuficiente` com confirmação válida, **quando** a saída é refeita com a mesma confirmação, **então** a confirmação ainda vale. (RN-CT-03.5; S04 TT-12)

**Dependências para começar:** S03 (estados da conta, disponível). **Para aceitar:** CT-01.

**Pendências:** pergunta 1 (resposta para destino `em_abertura`). Bloqueio só de saída: decidido (Tide, 22/12/2026); **verificar** com o Compliance (Circular BCB 3.978/2020, sem consulta à fonte oficial na web nesta rodada).

---

### CT-04 · Validar o destino sem expor outros parceiros

**Objetivo.** Que só se transfira para conta que existe **no mesmo parceiro**, e que o Core nunca revele a existência de conta de outro parceiro nem sirva de varredura de contas.

**Relação com o existente.** **Completa** E07 RN-7.22, RN-7.25 e RN-7.26 e E17 RN-17.6 com os códigos de S04 R4-03 a R4-06. Fonte: S00 R-11; E14 RN-05.

**Regras de negócio**

- **RN-CT-04.1** A TEF é **só entre contas do mesmo parceiro** e exige banco de destino igual ao banco do parceiro; o crédito no destino é na hora. Outro banco: `422 destino_invalido` ("Para transferir dentro do banco, escolha TEF." como já existe). (S04 R4-03)
- **RN-CT-04.2** O Core acha a conta pelo par agência e número (sem pontuação), **no mesmo parceiro**, de natureza cliente. O documento informado tem de ser o do titular e o tipo `corrente`; se não bater, `422 destino_invalido` **sem dizer qual campo**. (S04 R4-04)
- **RN-CT-04.3** Origem igual a destino: `422 destino_invalido`. (S04 R4-04; E07 RN-7.26)
- **RN-CT-04.4** Conta de **outro parceiro** responde `404 destino_inexistente`, **igual** à de conta que não existe. (S04 R4-05; S00 R-11; E17 RN-17.6) **Decidido pelo Tide em 22/12/2026:** na TEF, destino de outro parceiro é **recusado**; transferência para outro parceiro é TED, outro fluxo, fora deste arquivo. O código da recusa segue o do SDD-04 (R4-05); mudá-lo dependeria do arquiteto.
- **RN-CT-04.5** A **consulta de titular** devolve nome e documento **mascarado**; no máximo **30 consultas por vínculo por minuto** (`429 muitas_consultas`); cada consulta vai ao log técnico com o resultado, sem agência nem número. (S04 R4-06)
- **RN-CT-04.6** Se houver favorecido cadastrado com o mesmo destino, o Core o casa; favorecido informado que não bate com o destino: `422 destino_invalido`. (S04 R4-15) _Cadastro de favorecido é regra do SDD-04 e fica fora desta rodada._

**Critérios de aceite**

- **a. Dado** uma TEF com o documento diferente do CNPJ da conta B, **quando** chega, **então** `422 destino_invalido` com mensagem genérica e nenhuma transferência gravada. (RN-CT-04.2; S04 TT-03)
- **b. Dado** agência e número de uma conta de **outro parceiro**, **quando** o pedido chega, **então** `404 destino_inexistente` com corpo **idêntico** ao de uma conta inventada. (RN-CT-04.4; S04 TT-04)
- **c. Dado** origem igual a destino, **quando** o pedido chega, **então** `422 destino_invalido` e nada é gravado. (RN-CT-04.3; S04 TT-05)
- **d. Dado** banco de destino diferente do do parceiro, **quando** o canal é TEF, **então** `422 destino_invalido`. (RN-CT-04.1; S04 TT-06)
- **e. Dado** a conta B de CNPJ 12.345.678/0001-90 (fictício), **quando** consulto o titular pela agência e número de B, **então** recebo o nome e o documento mascarado (`12**********90`); **quando** consulto os de uma conta de outro parceiro, **então** `404 destino_inexistente`. (RN-CT-04.5; S04 TT-16)
- **f. Dado** um vínculo que fez 30 consultas no minuto, **quando** faz a 31ª, **então** `429 muitas_consultas`; passado um minuto, volta a responder. (RN-CT-04.5; S04 TT-17)

**Dependências para começar:** S00 R-11 (isolamento por parceiro) e S01 (empresa titular da conta). **Para aceitar:** CT-07 (permissão da consulta: `transacional.incluir`).

**Pendências:** nenhuma. TEF entre parceiros decidida: recusa (Tide, 22/12/2026).

---

### CT-05 · Pedidos simultâneos não estouram o saldo

**Objetivo.** Que dois pedidos ao mesmo tempo na mesma conta sejam atendidos em fila, sem saldo negativo, sem lançamento duplicado e sem travamento entre contas.

**Relação com o existente.** **Completa** E17 H17.3 (RN-17.11) com S04 6.1 e os testes TT-74 e TT-75. Fonte: S00 R-07, R-08; S03 C-08.

**Regras de negócio**

- **RN-CT-05.1** Pedidos na mesma conta são atendidos **em fila**; o segundo vê o saldo já descontado pelo primeiro. (E17 RN-17.11; S04 6.1)
- **RN-CT-05.2** Transferências cruzadas (A para B e B para A) ao mesmo tempo **não** podem travar uma à outra: a ordem de trava das contas é estável. **Verificar** o mecanismo em S04 6.1.
- **RN-CT-05.3** Ao fim de qualquer rajada, valem R-07 e R-08 (saldo = soma dos lançamentos; operação soma zero) e I4-01 a I4-03.

**Critérios de aceite**

- **a. Dado** saldo de R$ 100,00, **quando** dois pagamentos de R$ 80,00 chegam juntos com chaves diferentes, **então** um efetiva e o outro recebe `422 saldo_insuficiente`; o saldo final é R$ 20,00. (RN-CT-05.1; E17 H17.3.a)
- **b. Dado** limite diurno disponível de R$ 1.000,00, **quando** cinco TEFs de R$ 300,00 com chaves diferentes chegam juntas, **então** exatamente três efetivam e duas recebem `422 limite_excedido`; o uso fica em R$ 900,00. (S04 TT-74)
- **c. Dado** 50 TEFs de A para B e 50 de B para A ao mesmo tempo, **quando** terminam, **então** nenhuma responde erro interno e as invariantes R-07, R-08 e I4-01 a I4-03 valem. (RN-CT-05.2, 05.3; S04 TT-75)
- **d. Dado** a mesma chave K enviada duas vezes **ao mesmo tempo**, **quando** terminam, **então** há **uma** operação gravada e as duas respostas são iguais. (CT-02, RN-CT-02.1)

**Dependências para começar:** banco com transação e trava de conta (S00 F2, Postgres). **Para aceitar:** teste em Postgres real; o repositório em arquivo não prova concorrência (S04 marca [PG]).

**Pendências:** nenhuma.

---

### CT-06 · Limites e valor máximo valem na transferência interna

**Objetivo.** Que a TEF respeite o valor máximo do parceiro e os limites da conta (por operação e do período), e que **acima do limite seja recusada**, nunca lançada nem enviada à aprovação.

**Relação com o existente.** **Completa** E17 H17.5 (RN-17.13). **Corrige** E07 RN-7.24 ("acima de R$ 50.000,00 **ou do limite**, a TEF vira pendência"): **decidido pelo Tide em 22/12/2026: acima do limite, recusar** (S04 R4-45 e D4-03) (aprovação não aumenta limite). A parte "acima da **alçada**" continua válida (CT-08). Fonte: S04 R4-40 a R4-45, I4-03.

**Regras de negócio**

- **RN-CT-06.1** Ordem de checagem: valor máximo do parceiro, depois limite **por operação**, depois (na efetivação, com conta travada) limite **do período**. (S04 7, ordem das checagens)
- **RN-CT-06.2** Período: **noturno** se a hora local ≥ início do noturno **ou** < 6h; senão **diurno**. A janela de consumo é a data local do início do período (de 0h a 5h59 a janela é o dia anterior). (S04 R4-40) **O início do horário noturno é campo do parceiro, parametrizável na retaguarda; o Core não fixa 20h** nem outro horário (decisão do Tide, 22/12/2026). Valor padrão para parceiro novo, formato do campo e tela da retaguarda não são definidos aqui (pergunta 3).
- **RN-CT-06.3** Por operação: `valor ≤ limite por operação` do (tipo, pessoa do destino, período do momento), senão `422 limite_excedido` (`limite_operacao`). Do período: `uso da janela + valor ≤ total` (`limite_periodo`). (S04 R4-41, R4-42)
- **RN-CT-06.4** Para destino **não cadastrado como favorecido**, vale também o sublimite de não cadastrados (`limite_nao_cadastrados`). (S04 R4-43) Regra em aberto (pergunta 2).
- **RN-CT-06.5** Toda TEF efetivada grava consumo de limite na mesma transação. Estorno da retaguarda **não** devolve limite. (S04 R4-44)
- **RN-CT-06.6** **Acima do limite, recusa:** não vai para a fila de aprovação. (S04 R4-45, D4-03; confirmado pelo Tide em 22/12/2026: aprovação não aumenta limite)
- **RN-CT-06.7** Limites são **regra de produto do parceiro**, não norma do Bacen para TEF interna. **Verificar** com Compliance se algum limite regulatório alcança a TEF. (hipótese; nenhuma fonte oficial consultada)

**Critérios de aceite**

- **a. Dado** limite por operação de R$ 20.000,00 no diurno, **quando** peço R$ 20.000,01, **então** `422 limite_excedido` com `limite_operacao` e nada é gravado. (RN-CT-06.3)
- **b. Dado** limite diurno total de R$ 50.000,00 com R$ 45.000,00 já usados, **quando** peço R$ 6.000,00, **então** `422 limite_excedido` com `limite_periodo`; **quando** peço R$ 5.000,00, **então** efetiva e o uso vai a R$ 50.000,00. (RN-CT-06.3, 06.5)
- **c. Dado** um valor acima do limite **e** acima da alçada de quem pede, **quando** o pedido chega, **então** é **recusado** por limite e **não** entra na fila de aprovação. (RN-CT-06.6; S04 R4-21)
- **d. Dado** uma TEF efetivada no período noturno, **quando** consulto o consumo, **então** ele está no noturno da janela correta (às 3h, a janela é o dia anterior). (RN-CT-06.2)
- **e. Dado** dois parceiros com valor máximo diferente, **quando** cada um opera, **então** vale o do **seu** parceiro. (E17 H17.5.b)
- **e2. Dado** dois parceiros com início do noturno diferente na retaguarda (valores de teste: 19h e 21h), **quando** cada um faz uma TEF às 20h, **então** a do primeiro cai no noturno e a do segundo no diurno; **quando** um parceiro muda o início, **então** a mudança vale para as TEFs seguintes, sem alterar o consumo já gravado. (RN-CT-06.2)
- **f. Dado** uma TEF efetivada, **quando** a retaguarda estorna o lançamento, **então** o consumo de limite **não** diminui. (RN-CT-06.5; S04 R4-44)

**Dependências para começar:** S04 3.4 a 3.6 (limites versionados) e 3.10 (padrão do parceiro) existentes. **Para aceitar:** CT-01 e CT-10 (consumo gravado).

**Pendências:** perguntas 2 (D4-04) e 3 (padrão do noturno e limite noturno da TEF). Acima do limite recusa: decidido (Tide, 22/12/2026).

---

### CT-07 · Permissão e confirmação no Core

**Objetivo.** Que sem permissão ou sem confirmação a TEF nunca saia, mesmo se alguém chamar o Core por fora do BFF.

**Relação com o existente.** **Completa** E17 H17.9 (RN-17.19, RN-17.20) e E07 RN-7.1. Fonte: S04 2.2, R4-01, R4-11, D4-12; SDD-02; SDD-01 R-29.

**Regras de negócio**

- **RN-CT-07.1** Fazer TEF exige `transacional.incluir`, sessão válida e conta de origem do vínculo. Sem a caixa: `403 sem_permissao`, nada gravado, tentativa registrada (`seguranca.recusa`). O `403` vem **antes** de validar o corpo. (S04 R4-01, TT-14)
- **RN-CT-07.2** Ver transferências e comprovante exige `transacional.visualizar`; consultar titular exige `transacional.incluir`. (S04 2.2)
- **RN-CT-07.3** Toda TEF aceita exige uma **confirmação** (senha e token, SDD-01) válida, não usada e da mesma sessão. Errada, vencida, usada ou de outra sessão: `422 confirmacao_invalida`. A confirmação é consumida na mesma transação do pedido. (S04 R4-11) _Se confirmação completa é a regra certa: pergunta 6._
- **RN-CT-07.4** Conta de outro vínculo ou outro parceiro: não revela existência (`404`). (E17 RN-17.6)
- **RN-CT-07.5** Sem ator, o Core recusa. (E17 RN-17.5)

**Critérios de aceite**

- **a. Dado** um Operador só com Visualizar em Transacional, **quando** a TEF chega ao Core por fora do BFF, **então** `403 sem_permissao`, saldo inalterado e a recusa na trilha de segurança. (RN-CT-07.1; S04 TT-14)
- **b. Dado** o mesmo Operador e **corpo inválido**, **quando** chega, **então** o resultado também é `403` (não `400`). (RN-CT-07.1)
- **c. Dado** uma confirmação já usada, vencida ou de outra sessão, **quando** a TEF chega, **então** `422 confirmacao_invalida` e nada é gravado. (RN-CT-07.3; S04 TT-12)
- **d. Dado** uma confirmação válida e uma TEF efetivada, **quando** a mesma confirmação é usada em outro pedido, **então** `422 confirmacao_invalida`. (RN-CT-07.3)
- **e. Dado** a chamada sem identificação do ator, **quando** chega, **então** `401` e nada é gravado. (RN-CT-07.5)
- **f. Dado** o token de acesso do BFF dos clientes, **quando** chama rota de retaguarda, **então** `401` e `seguranca.recusa`. (S04 TT-78)

**Dependências para começar:** SDD-02 (`pode()`) e SDD-01 (confirmação). **Para aceitar:** CT-01.

**Pendências:** pergunta 6 (D4-12).

---

### CT-08 · Acima da alçada, a transferência espera aprovação, sem lançar

**Objetivo.** Que a TEF acima da alçada de quem pede **não mova dinheiro**, fique `aguardando_aprovacao` e só execute quando as aprovações exigidas chegarem, sem aprovar o que se iniciou.

**Relação com o existente.** **Completa** E17 H17.10 (RN-17.21 a RN-17.23) com a mecânica de S04 R4-20 a R4-32. **Corrige** E07 RN-7.24 (corte fixo em R$ 50.000,00): vale a **alçada de cada usuário** (RN-20 do E14; S04 R4-20) e a **faixa da conta** diz quantas aprovações. Fonte: S04 R4-20 a R4-30, D4-13, D4-14.

**Regras de negócio**

- **RN-CT-08.1** Valor ≤ alçada de quem inicia (fotografia da sessão): segue sozinha. Acima, ou alçada 0: `aguardando_aprovacao`, **tenha ou não** a caixa Aprovar. O Master segue a mesma regra. (S04 R4-20)
- **RN-CT-08.2** Antes de entrar na fila, passa por todas as regras que não dependem do dia da execução (permissão, destino, valor máximo, limite por operação). **Saldo e limite do período não são conferidos** na entrada; **o dinheiro não é reservado**. (S04 R4-21, R4-22) Recomendação fechada só para o agendamento; para a fila a pergunta 4 continua aberta.
- **RN-CT-08.3** Na fila, **nada** é lançado nem consumido. (S04 R4-22)
- **RN-CT-08.4** Quantas aprovações: a da **faixa vigente da conta** no momento da entrada, fotografada. Sem faixas gravadas: 1. (S04 R4-26)
- **RN-CT-08.5** Ninguém aprova o que iniciou, nem o Master; cada pessoa vota uma vez; aprovar exige aprovar na área e valor dentro da alçada de quem vota. (E17 RN-17.22; S04 R4-24, R4-27)
- **RN-CT-08.6** Na **última** aprovação a execução é feita na mesma transação do voto, com as regras do momento. Se falhar por regra (`422`), **o voto é desfeito** e o item continua pendente. A execução ocorre **uma vez**. (S04 R4-30; E17 H17.10.d)
- **RN-CT-08.7** Reprovar exige motivo (1 a 140) e um voto basta. (S04 R4-28)
- **RN-CT-08.8** Pendência sem as aprovações exigidas a tempo **expira** e **não executa atrasada** (decisão do Tide, 23/12/2026, D4-11). O prazo é: **imediata, 30 dias** (padrão do parâmetro `aprovacoes.prazoDias`, SDD-04) contados da entrada na fila; **agendada, o fim do dia marcado** para a execução. Ao expirar, a transferência fica `expirada`, **nada é lançado nem consumido**, os votos já dados continuam gravados e o evento registra a expiração (o nome do motivo é proposta, a confirmar no SDD-04). Depois de expirada, aprovar ou reprovar volta como **erro desse item dentro da resposta `200` do lote** (R4-30, como no critério e), e nada muda; o código do erro fica **a definir no SDD-04** (pergunta 8 da 8.2). Quem quiser transferir pede de novo. (S04 R4-31, R4-32) A contagem exata dos 30 dias e o fuso do "fim do dia" (hipótese: fuso de Brasília, o mesmo do dia de execução do agendamento) são detalhe de implementação a confirmar com o Tide.
- **RN-CT-08.9** Expirar e a última aprovação nunca valem juntas: se o voto final e a expiração chegam ao mesmo tempo, ou o voto executa a transferência (RN-CT-08.6) ou ela fica `expirada` e o voto volta como erro desse item na resposta `200` do lote (R4-30); nunca as duas. Expirar, como executar, ocorre **uma vez**.

**Critérios de aceite**

- **a. Dado** um usuário com alçada de R$ 10.000,00, **quando** envia R$ 12.000,00, **então** a transferência fica `aguardando_aprovacao` e os saldos das duas contas **não mudam**. (RN-CT-08.1, 08.3; E17 H17.10.a)
- **b. Dado** a pendência do item a, **quando** o próprio autor tenta aprová-la (direto no Core), **então** o item aparece em `recusadas` com `acao_sobre_si` na resposta `200` do lote (SDD-04 R4-30; QA 11) e nada muda. (RN-CT-08.5; E17 H17.10.b)
- **c. Dado** uma faixa que exige duas aprovações, **quando** só uma chega, **então** continua pendente e nada é lançado. (RN-CT-08.4)
- **d. Dado** a última aprovação feita com saldo suficiente, **quando** o Core a registra, **então** a TEF é executada **uma vez**, débito na origem e crédito no destino; repetir a mesma chave do voto não duplica. (RN-CT-08.6; E17 H17.10.d)
- **e. Dado** a última aprovação com **saldo insuficiente** no dia, **quando** o voto chega, **então** o voto é desfeito, o item continua `pendente` e o erro volta para esse item (`saldo_insuficiente`). (RN-CT-08.6)
- **f. Dado** um aprovador com alçada menor que o valor, **quando** tenta votar, **então** `422 fora_da_alcada`. (RN-CT-08.5)
- **g. Dado** uma reprovação sem motivo, **quando** chega, **então** é recusada; **com** motivo, o item e a transferência ficam `reprovada` e os votos anteriores continuam gravados. (RN-CT-08.7)
- **h. Dado** uma imediata acima da alçada, pendente há 30 dias sem as aprovações, **quando** o prazo vence, **então** fica `expirada`, saldos e limites não mudam e o evento registra a expiração. (RN-CT-08.8)
- **i. Dado** uma agendada acima da alçada, ainda `aguardando_aprovacao` quando o dia marcado termina, **quando** o dia acaba, **então** fica `expirada` e **não** executa no dia seguinte; a última aprovação **antes** do fim do dia executa normalmente (RN-CT-08.6). (RN-CT-08.8)
- **j. Dado** uma pendência `expirada`, **quando** alguém tenta aprovar ou reprovar, **então** o erro volta para esse item dentro da resposta `200` do lote (R4-30) e nada muda. (RN-CT-08.8)
- **k. Dado** o voto final e a expiração no mesmo instante, **quando** ambos terminam, **então** a transferência está `efetivada` (uma vez) ou `expirada`, nunca as duas. (RN-CT-08.9)

**Dependências para começar:** CT-01, CT-07, S04 3.8 e 3.9 (faixas e fila) e SDD-02 (`podeAprovar()`). **Para aceitar:** CT-02.

**Pendências:** perguntas 4 (D4-13) e 2 (D4-14). Expiração (D4-11) decidida pelo Tide em 23/12/2026.

---

### CT-09 · Agendar sem reservar saldo e executar na data

**Objetivo.** Que a TEF possa ser agendada para uma data futura **sem reservar saldo nem limite**, e que a execução na data confira tudo de novo e debite uma só vez.

**Relação com o existente.** **Completa** E17 H17.13 (RN-17.27, critérios a e b). **Cria** o detalhe de S04 R4-33 a R4-39 para TEF. Decisão do Tide de 19/12/2026 (Ajuste 22, P122) é a base de **RN-CT-09.1**. Fonte: S04 R4-34a, R4-37 a R4-39, TT-59 a TT-71, D4-08, D4-09.

**Regras de negócio**

- **RN-CT-09.1** **Consultar saldo não autoriza o débito.** Agendar **não** muda o disponível: nada é lançado, bloqueado nem separado. O saldo é conferido **junto com o débito, na data**, com a conta travada. (S04 R4-34a)
- **RN-CT-09.2** A data de hoje é imediata; de amanhã até o prazo máximo de **365 dias** (confirmado pelo Tide, 22/12/2026) é agendada; passada ou além do máximo: `400 entrada_invalida`. TEF agendada aceita **qualquer dia**. (S04 R4-33)
- **RN-CT-09.3** Na data, a tarefa de agendados roda **o mesmo caminho** da TEF imediata, com ator `sistema`, e **não** reconfere alçada. (S04 R4-37)
- **RN-CT-09.4** **Três tentativas** no dia (confirmado pelo Tide, 22/12/2026; os horários 6h, 12h e 16h vêm do S04 D4-08, **verificar**): falha por regra numa tentativa que não é a última mantém `agendada` com o motivo no evento; na **última**, vira `falhou`. Não há nova tentativa em outro dia. (S04 R4-38)
- **RN-CT-09.5** A execução usa chave interna `agendado:{id}:{data}:{tentativa}`: rodar duas vezes não lança duas vezes. (S04 R4-39)
- **RN-CT-09.6** Cancelar agendada: `transacional.incluir`, só em `agendada` e antes da execução do dia; outra situação: `409 nao_cancelavel`. Edição não existe: cancela e agenda de novo. (S04 R4-35, D4-09)
- **RN-CT-09.7** Lançamento futuro **não aparece** no extrato do Core (só efetivados); a lista de agendadas vem da consulta de transferências. (S03 C-10; S04 R4-34)
- **RN-CT-09.8** Conta com agendamento pendente não encerra (`conta_com_pendencias`, `agendamento`). (S04 R4-36)
- **RN-CT-09.9** Agendada **acima da alçada** entra na fila (CT-08) e, se não for aprovada até o **fim do dia marcado**, **expira**: não executa no dia seguinte e as tentativas das 6h, 12h e 16h não a executam sem aprovação. Aprovada a tempo, a tarefa a executa conforme RN-CT-09.3 e 09.4. (decisão do Tide, 23/12/2026; RN-CT-08.8)

**Critérios de aceite**

- **a. Dado** disponível de R$ 800,00, **quando** agendo uma TEF de R$ 500,00 para a quinta, **então** a transferência fica `agendada`, o disponível continua R$ 800,00, nada é lançado e nada é consumido de limite. (RN-CT-09.1; S04 TT-59, TT-63a)
- **b. Dado** a agendada do item a e uma TEF imediata de R$ 600,00 feita antes da quinta, **quando** a tarefa roda na quinta, **então** nenhum lançamento é feito, o evento da tentativa registra `saldo_insuficiente` e o disponível continua R$ 200,00. (RN-CT-09.1, 09.4; S04 TT-63a)
- **c. Dado** saldo insuficiente nas três tentativas do dia, **quando** a última roda, **então** a situação é `falhou` com motivo `saldo_insuficiente`; no dia seguinte a tarefa **não** a pega. (RN-CT-09.4; S04 TT-64)
- **d. Dado** saldo insuficiente às 6h e às 12h e suficiente às 16h, **quando** a tarefa roda as três vezes, **então** há dois eventos de tentativa com `saldo_insuficiente` e a TEF é `efetivada` às 16h, com débito e crédito uma vez. (S04 TT-63)
- **e. Dado** a tarefa disparada duas vezes na mesma hora, **quando** termina, **então** há **uma** operação por agendamento. (RN-CT-09.5; S04 TT-65)
- **f. Dado** disponível de R$ 500,00 e uma agendada de R$ 500,00 para hoje, **quando** a tarefa e uma TEF imediata de R$ 500,00 disputam a conta, **então** só uma debita; a outra recebe `saldo_insuficiente`; o disponível nunca fica negativo. (S04 TT-63b)
- **g. Dado** uma data de ontem, ou além do prazo máximo, **quando** o pedido chega, **então** `400 entrada_invalida`. (RN-CT-09.2; S04 TT-61)
- **h. Dado** uma agendada, **quando** o cancelamento e a tarefa chegam ao mesmo tempo, **então** ou fica `cancelada` e a tarefa ignora, ou fica `efetivada` e o cancelamento recebe `409 nao_cancelavel`; nunca as duas. (RN-CT-09.6; S04 TT-67)
- **i. Dado** uma agendada **já cancelada**, **quando** peço o cancelamento de novo, **então** `409 nao_cancelavel`. (S04 TT-66)
- **j. Dado** uma agendada acima da alçada sem aprovação até o fim do dia marcado, **quando** o dia termina, **então** fica `expirada`, nada é lançado e a tarefa do dia seguinte não a pega. (RN-CT-09.9)

**Dependências para começar:** CT-01 a CT-03; S04 tarefa de agendados; S03 C-08. **Para aceitar:** CT-05 (concorrência) e CT-06.

**Pendências:** perguntas 4 (D4-13, fila) e 5 (D4-17, avisar ou recusar sem saldo ao agendar). Prazo, 3 tentativas e sem reserva: confirmados (Tide, 22/12/2026). A decisão "sem reserva" **não** se reabre.

---

### CT-10 · Trilha e consumo de limite da transferência

**Objetivo.** Que cada transferência deixe prova auditável de quem pediu, quando, com que valor e chave, e o que foi consumido, sem dado sensível, e que ninguém altere ou apague o registro.

**Relação com o existente.** **Completa** E17 H17.4 (RN-17.7, RN-17.12). Fonte: S04 8.1, 8.2, I4-01 a I4-03; S00 9.

**Regras de negócio**

- **RN-CT-10.1** Cada passo (pedido, recusa, efetivação, agendamento, cancelamento, execução) grava na trilha com ator, ação, antes e depois, momento e origem. (E17 RN-17.12; S04 8.1)
- **RN-CT-10.2** A trilha **não** registra senha, token nem documento completo do destino. (E17 RN-17.12; S04 8.2, TT-80)
- **RN-CT-10.3** A trilha só acrescenta; alterar ou apagar é recusado até pelo banco. (E17 RN-17.7) Prazo de guarda: **verificar** (proposta de 5 anos no E15 RN-47; ato normativo a conferir com o jurídico).
- **RN-CT-10.4** Invariantes conferidas por tarefa diária: I4-01 (operação soma zero e débito = valor), I4-03 (consumo = efetivadas − devolvidas). (S04 5)
- **RN-CT-10.5** Leitura da retaguarda exige motivo (`X-Motivo`) e fica na trilha como `acesso_dado_cliente`. (S04 R4-55, TT-77)

**Critérios de aceite**

- **a. Dado** uma TEF efetivada, **quando** abro a trilha da conta, **então** vejo quem pediu, quando, o valor e a chave do pedido, e o documento do destino **não** aparece aberto. (RN-CT-10.1, 10.2)
- **b. Dado** uma TEF recusada por saldo, **quando** abro a trilha, **então** a recusa está registrada com o motivo e **não** há lançamento. (RN-CT-10.1; CT-03)
- **c. Dado** qualquer registro da trilha, **quando** tento alterá-lo ou apagá-lo (pela API ou pelo banco com o papel do Core), **então** é recusado. (RN-CT-10.3; E17 H17.4.b)
- **d. Dado** a trilha de um parceiro, **quando** o operador de outro parceiro tenta lê-la, **então** não encontra nada. (E17 H17.4.c)
- **e. Dado** a retaguarda lendo as transferências de uma conta **sem** motivo, **quando** a chamada chega, **então** `400 entrada_invalida` (e não `motivo_obrigatorio`, P-12 do mapa de Contas); com motivo, `200` e `acesso_dado_cliente` gravado. (RN-CT-10.5; S04 TT-77)
- **f. Dado** uma varredura do log técnico após a suíte, **quando** procuro documento, agência, número, valor ou corpo de pedido, **então** não encontro. (RN-CT-10.2; S04 TT-80)
- **g. Dado** o fim de uma rajada de TEFs, **quando** a tarefa de invariantes roda, **então** I4-01 e I4-03 valem. (RN-CT-10.4)

**Dependências para começar:** S00 9 (trilha) e S04 8. **Para aceitar:** CT-01 e CT-06.

**Pendências:** prazo de guarda da trilha (já aberto no E17 e no E15; **sem pergunta nova**).

---

## 5. Requisitos não funcionais do Core (transferência interna)

- **Segurança.** Isolamento por parceiro garantido **no banco**, não só no código (E17 RN-17.6; S00 3.1). Recusa não revela se o item existe.
- **Integridade.** Sem saldo negativo, sem lançamento pela metade, sem duplicidade (RN-17.1 a RN-17.3, RN-17.9).
- **Auditoria.** Trilha só acrescenta; sem dado sensível (RN-CT-10).
- **Desempenho e disponibilidade.** Sem número de meta nesta rodada (decisão do Tide, 22/12/2026); a meta vem da medição do primeiro ambiente de homologação.
- **LGPD.** Documento mascarado nas respostas de consulta e fora da trilha (E17 RN-17.12, RN-17.17; Lei 13.709/2018, art. 6º, necessidade; consulta do E15 de 18/12/2026).

## 6. Dados de exemplo (fictícios)

| Conta  | Titular               | Parceiro       | Situação                               | Saldo        | Observação                              |
| ------ | --------------------- | -------------- | -------------------------------------- | ------------ | --------------------------------------- |
| A      | Atlas Logística       | demo           | ativa                                  | R$ 10.000,00 | origem; Operador com alçada R$ 1.000,00 |
| B      | Nova Rota Transportes | demo           | ativa                                  | R$ 2.000,00  | destino do mesmo parceiro               |
| C      | Ateliê Verde          | outro parceiro | ativa                                  | R$ 500,00    | destino que deve parecer inexistente    |
| D      | Empresa em abertura   | demo           | `em_abertura`                          | R$ 0,00      | Fluxo B; não movimenta                  |
| Pessoa | Marina Duarte         | demo           | Master da conta A, alçada R$ 50.000,00 |              | aprova o que outro iniciou              |

## 7. O que esta rodada **não** muda

Nenhum épico, índice ou padrão de outro PO. Não altera E07, E17, SDD-00, SDD-03, SDD-04: as divergências ("corrige") ficam **registradas aqui** e o ajuste nos documentos de origem depende da decisão do Tide (pergunta 1 e as decisões da seção 8).

## 8. Decisões do Tide e pendências

### 8.1 Decisões do Tide, 22/12/2026

Fonte: decisões do Tide sobre as histórias do Core, 22/12/2026. Já aplicadas no texto acima.

- **TEF só entre contas do mesmo parceiro**, com débito e crédito na hora; destino de outro parceiro é recusado na TEF; a TED é outro fluxo, fora deste arquivo. (CT-04; antiga pergunta 2)
- **Início do horário noturno é campo parametrizável do parceiro na retaguarda**; o Core não fixa 20h. (CT-06; antiga pergunta 6, parte do horário)
- **TEF nunca tem tarifa**, regra permanente e não só da v1. (CT-01; antiga pergunta 12)
- **Conta bloqueada recebe crédito; bloqueio só de saída**, até o Compliance responder. (CT-03; antigas perguntas 9, parte do bloqueio, e 10)
- **Acima do limite, recusar**; aprovação não aumenta limite. (CT-06; antiga pergunta 3)
- **Agendamento:** 365 dias, 3 tentativas, sem reservar saldo, sem edição (só cancelar e agendar de novo). (CT-09; antiga pergunta 13)
- **Metas de desempenho:** sem número agora. (seção 5; antiga pergunta 14)

### 8.1a Decisões do Tide, 23/12/2026 (15h06, aceite das recomendações)

Fonte: seção 12 do arquivo de decisões do Tide para a sprint 1 do Core. Já aplicada no texto acima.

- **Pendência vencida expira, não executa atrasada.** Imediata expira em 30 dias; agendada, no fim do dia marcado. (CT-08 RN-CT-08.8 e 08.9; CT-09 RN-CT-09.9; antiga pergunta 7, D4-11)

### 8.2 Perguntas em aberto (cada uma com recomendação)

1. **Destino `em_abertura` na TEF.** O S03 C-01 diz que não recebe lançamento. _Recomendação (a mesma do mapa, P-4: conta em abertura dá `404` nas rotas novas):_ responder `404 destino_inexistente`, sem revelar a existência. **Segue aberta até a resposta do Tide (TP-1).** Junto: os códigos P88, P134, P154 e P136 não foram achados no repositório; o Tide confirma que o conteúdo é o do E17, E07 e SDD-04, ou envia os cartões.
2. **(a) "Não cadastrados" é sublimite do total (D4-04)?** _Recomendação:_ sim. **(b) Faixa e alçada juntas (D4-14).** _Recomendação:_ dentro da alçada do iniciador segue sem fila; acima, a faixa define quantos aprovam, sem contar quem iniciou.
3. **Noturno:** qual valor padrão um parceiro novo recebe, e se a TEF interna tem limite noturno. _Recomendação:_ o padrão é definido na criação do parceiro; limite noturno é regra de produto, a confirmar com o Compliance.
4. **Reservar saldo ao entrar na fila de aprovação (D4-13, recorte da fila).** _Recomendação:_ não reservar; conferir na execução, como no agendamento.
5. **Agendar sem saldo hoje (D4-17).** _Recomendação:_ não recusar o agendamento; o Core só informa o disponível, e o saldo do dia da execução é que vale; garantia ou saldo separado fora da v1.
6. **Confirmação (senha e token) na TEF (D4-12).** _Recomendação:_ confirmação completa para transferir, aprovar, reprovar e alterar limites; sem confirmação para cancelar agendamento.
7. **Detalhe da expiração (decorre de D4-11, já decidida em 8.1a).** Fuso do "fim do dia" e contagem dos 30 dias. _Recomendação:_ fuso de Brasília e 30 dias corridos desde a entrada na fila.
8. **Código do erro de voto em item expirado.** Hoje o SDD-04 só define o erro por item dentro da resposta `200` do lote (R4-30), sem código para "expirada"; e o nome do motivo no evento (`pendencia_expirada`) também não existe lá. _Recomendação:_ definir os dois no SDD-04, sem criar `409` para o lote.
