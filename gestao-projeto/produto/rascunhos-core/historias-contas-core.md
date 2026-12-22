# Core · histórias e requisitos de conta PJ, saldo e extrato

**Situação: planejado, não liberado para implementação.** Rascunho de produto do PO Conta · **Data:** 22/12/2026 · **Cartão:** P154-PO-CORE-HISTORIAS-CONTAS · **Épico de origem:** CORE-F (E17, F17.6 e F17.1) · **Pedido:** Tide, 22/12 (comunicacao/17).

**Ajuste de 22/12 (P190, item T-1 do [mapa de aderência](../../arquitetura/core-mapa-aderencia-contas.md)):** o texto foi alinhado às decisões do Tide de 22/12 e às respostas P-1 a P-14 (seção 4A). Não há regra nova: só o que o Tide aceitou e o que o código já faz (P136, P151). Os nomes de item (C-0, A-1, B-1 etc.) são os do mapa.

Este arquivo só escreve histórias e requisitos. **Não** edita SDD, ADR, épico, índice nem código, e **não** inicia sprint ou Program Board (a largada é do Tide, depois do P147). Enquanto o Tide não liberar, nenhum dev trabalha a partir daqui.

## 0. Como ler

**Escopo.** Só o Core: regra de negócio, comportamento das APIs do Core e critérios que se verificam **direto na API**. Sem tela, UX, Web, Mobile, BFF, portal, retaguarda visual ou painel. "Retaguarda" aparece só como **quem chama a rota** (token e ator), nunca como tela.

**Contrato.** Nome de rota, campo e código de erro só aparecem quando já estão **escritos** numa fonte do repositório (SDD-03, plano de QA, ADR). Os esquemas de saldo e extrato do SDD-03 4.1 ainda são **propostas**; este arquivo não cria contrato novo. Onde falta definição, a história diz "pendente" e vira pergunta (seção 4).

**Decisões fechadas, não reabertas.**

1. **Fluxo B** para abrir conta PJ: ao salvar nasce só o **pedido** (ID durável); a conta nasce **depois da aprovação**, em abertura, sem movimentar; **aprovar não libera dinheiro**; o convite do Master só sai com a conta confirmada. Fonte: [decisão do Tide, 20/12](../../02-decisoes.md) e [comparativo P129](../comparativo-momento-criacao-conta-pj.md).
2. **Agendamento sem reserva** de saldo: agendar não muda o disponível; o saldo é conferido na data, junto com o débito. Fonte: [rastreabilidade do agendamento](../rastreabilidade-agendamento.md) (R4-34a, SDD-04). Efeito aqui: o saldo **disponível** da conta nunca desconta agendamento (ver CC-H06).
3. P136 é referência de produto e **não muda o escopo do P147**. J-30 e J-31 do plano de QA estão fora ("aguarda rota de aprovação no Core; release P147"). **Atualização de 22/12:** o P136 entra na sprint 1 (fluxo B), reaproveitando P136 e P151 que já estão na develop.
4. **Decisões do Tide de 22/12** (fonte: `comunicacao/26-decisoes-tide-sprint1-core-22-12.md`): só o pedido completo de abertura, sem rascunho incompleto (D2); só o Master agora, permissões detalhadas depois (D3); conta em abertura não recebe crédito (D4); as 14 recomendações P-1 a P-14 do mapa aceitas (seção 4A).

**Fontes principais** (siglas usadas nas histórias):

| Sigla  | Arquivo                                                                                                                                                           |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| SDD-03 | [arquitetura/sdd/SDD-03-contas-extrato.md](../../arquitetura/sdd/SDD-03-contas-extrato.md) (regras `C-nn`, dúvidas `D3-nn`, testes `TC-nn`)                       |
| E17    | [epicos/E17-core-banking.md](../epicos/E17-core-banking.md) (RN-17.x, H17.1, H17.11, H17.12)                                                                      |
| E05    | [epicos/E05-extrato.md](../epicos/E05-extrato.md) (só o que o Core precisa dar; telas ficam fora)                                                                 |
| ADR-2S | [decisoes/core-dois-servicos-de-para.md](../../arquitetura/decisoes/core-dois-servicos-de-para.md) (seção 6, pedido de abertura; ainda **proposta**)              |
| P129   | [comparativo-momento-criacao-conta-pj.md](../comparativo-momento-criacao-conta-pj.md)                                                                             |
| DEC    | [02-decisoes.md](../../02-decisoes.md)                                                                                                                            |
| QA     | [arquitetura/qa-independente-plano.md](../../arquitetura/qa-independente-plano.md) (jornadas J-xx e CA-29.x; **evidência** de como o Core responde, não contrato) |
| SF     | [especificacao-funcional/saldo-extrato.md](../especificacao-funcional/saldo-extrato.md)                                                                           |
| H19.3  | História do E19 (abrir empresa, conta e usuários iniciais) em [backlog/indice.md](../backlog/indice.md), linha da H19.3                                           |

**Sobre P65, P134, P135 e P136.** P65 (cartão do PO Conta) aparece como dono dos épicos de conta no [índice do backlog](../backlog/indice.md). Não achei no repositório documentos identificados por P134, P135 ou P136; a evidência usada vem do plano de QA (J-01 a J-11, J-20B, J-21B), que já descreve respostas reais do Core. **Verificar** com o orquestrador se há relatório com esses códigos.

**Norma.** Nenhuma regra regulatória foi inventada. Pontos que dependem de norma estão marcados **"verificar"**, sem consulta à fonte oficial nesta sessão (seção 5).

**Legenda de relação com o que existe:** **completa** (acrescenta ao que já está escrito), **corrige** (o texto existente diverge da decisão ou de outra fonte) e **cria** (não existe).

## 1. Mapa das histórias

| Código | História                                                    | Relação                                                            | Fonte principal           |
| ------ | ----------------------------------------------------------- | ------------------------------------------------------------------ | ------------------------- |
| CC-H01 | Registrar o pedido de abertura da conta PJ (sem conta)      | **corrige** SDD-03 C-31/C-34 e H19.3; **completa** ADR-2S 6.1      | DEC 20/12, P129, QA J-20B |
| CC-H02 | Aprovar o pedido cria uma só conta, em abertura             | **completa** ADR-2S 6.2 e SDD-03 C-43; **corrige** SDD-03 C-31     | ADR-2S, QA J-20B/J-21B    |
| CC-H03 | Liberar a conta para movimentar                             | **completa** SDD-03 C-33/C-36; **corrige** o código de recusa (Q1) | SDD-03, QA J-02/J-05      |
| CC-H04 | Conta em abertura não movimenta nem aparece ao cliente      | **completa** SDD-03 C-01/C-33/C-34 e H17.11                        | SDD-03, QA J-03           |
| CC-H05 | Mudar a situação da conta (bloquear, desbloquear, encerrar) | **completa** E17 H17.11; **completa** SDD-03 C-02 a C-05           | SDD-03, E17               |
| CC-H06 | Saldo contábil, bloqueado e disponível                      | **completa** E17 H17.1; **completa** SDD-03 C-06 a C-09            | SDD-03, E17, SF           |
| CC-H07 | Bloquear e liberar saldo                                    | **completa** SDD-03 C-26 a C-30 (sem história de produto hoje)     | SDD-03                    |
| CC-H08 | Extrato filtrável, paginado e com totais                    | **completa** E17 H17.12; **corrige** a paginação (Q6)              | SDD-03 C-10 a C-14, E17   |
| CC-H09 | Ler um lançamento do extrato                                | **cria** a história (a rota está proposta no SDD-03)               | SDD-03 4.1                |
| CC-H10 | Quem pode ler conta, saldo e extrato                        | **completa** E17 RN-17.6 e SDD-03 C-05, C-22                       | SDD-03, E17, QA J-10      |

**Fica fora deste arquivo** (já tem dono): tarifário e cobrança de tarifas, Multicontas (consolidado), escrow, pedido e comprovante de encerramento (Ajustes 13 e 15) e transferência, Pix e boleto. Estão no SDD-03 seções 3.4 a 3.11 e C-15 a C-25, C-43 a C-100, e nos SDD-04 a SDD-06. A abertura só **toca** o tarifário padrão (CC-H02, RN-06). Se o Tide quiser histórias de produto para esses itens, é um cartão à parte.

---

## 2. Histórias

### CC-H01 · Registrar o pedido de abertura da conta PJ

**Relação:** **corrige** o SDD-03 (C-31, C-34 e C-36 descrevem o Fluxo A: salvar já cria a conta `em_abertura`) e a H19.3 (critério d). **Completa** o ADR-2S 6.1. O próprio [DEC de 20/12](../../02-decisoes.md) diz que SDD-01, SDD-03, SDD-B3 e ADR precisam ser ajustados ao Fluxo B, em cartões do arquiteto; até lá o SDD-03 não vale como desenho aprovado neste ponto.

**Objetivo.** Quando a Sinergia salva a proposta de uma empresa, o Core grava **só o pedido de abertura**, com ID próprio e durável. Nenhuma conta, número de conta, tarifário ou convite nasce nesse momento.

**Regras de negócio**

- **CC-RN-01.** O pedido nasce com ID próprio dado pelo serviço dono do pedido, e o ID não muda nunca (ADR-2S 6.2). Na sprint 1 os estados do pedido são os que o código já usa: `solicitado`, `aprovado` e `liberado` (P-2, aceita pelo Tide em 22/12; QA J-20B e J-05). A lista do ADR-2S (`em_analise`, `aprovado`, `conta_solicitada`, `concluido`, `recusado`) fica para quando o ADR-2S for aceito; o estado `recusado` não existe na sprint 1 (P-5).
- **CC-RN-02.** Salvar de novo a proposta da mesma empresa **reaproveita o mesmo pedido**; não nasce um segundo. Um segundo pedido para a mesma empresa e o mesmo modelo de conta só nasce pela mão de um operador, com motivo (ADR-2S 6.2, item 4).
- **CC-RN-03.** Antes da aprovação **não existe conta**: não há número, saldo, tarifário vigente nem convite (P129, seção 4).
- **CC-RN-04.** **Removida (decisão do Tide, 22/12, D2).** Não existe rascunho: só o pedido **completo** é guardado. Cadastro incompleto é recusado com `400 entrada_invalida` e `detalhes` do que falta, e nenhum pedido nasce (código atual, P135 critério b). O número CC-RN-04 não é reaproveitado.
- **CC-RN-05.** A abertura só é aceita para empresa que existe no parceiro e com a validação da empresa e o parceiro habilitado conforme as regras já escritas (QA J-01 e J-02: parceiro não habilitado ou suspenso é `404 parceiro_indisponivel`). Empresa com validação pendente ou sem Master é recusada com `422 ativacao_pendente` e `detalhes` (`empresa`, `master`) (P-1, aceita em 22/12; item A-1 do mapa). Hoje o código devolve `403 sem_permissao`; o ajuste de código é da frente A, depois de o C-0 publicar o código no catálogo.
- **CC-RN-06.** Toda escrita leva ator (operador) e chave de repetição; repetir a mesma chave com o mesmo corpo devolve a mesma resposta (E17 RN-17.5, RN-17.9, RN-17.10; QA J-21B).

**Critérios de aceite** (verificáveis pela API)

- **a. Dado** a empresa Atlas Comercial Ltda. (fictícia), validada, em parceiro habilitado, **quando** o operador pede a abertura, **então** a resposta traz um pedido com ID e situação inicial, e a lista de contas do parceiro continua sem a conta dela. (CC-RN-01, CC-RN-03; QA J-20B)
- **b. Dado** o pedido já criado, **quando** o operador repete com a mesma chave e o mesmo corpo, **então** recebe a mesma resposta marcada como repetição. **E quando** repete com chave nova, **então** recebe o **mesmo** pedido, e nenhum segundo pedido aparece. (CC-RN-02; QA J-21B)
- **c. Dado** uma empresa com validação pendente, **quando** o operador pede a abertura, **então** a recusa é `422 ativacao_pendente` com `detalhes` e nenhum pedido nasce. (CC-RN-05; P-1; QA J-02a, a reescrever pelo arquiteto, T-2)
- **c2. Dado** um cadastro incompleto, **quando** o operador pede a abertura, **então** a resposta é `400 entrada_invalida` com `detalhes`, e nenhum pedido nasce. (CC-RN-04 removida; P135 b)
- **d. Dado** um parceiro suspenso ou não habilitado, **quando** se pede a abertura, **então** a resposta é `404 parceiro_indisponivel` e nada é criado. (CC-RN-05; QA J-01)
- **e. Dado** o pedido aberto, **quando** se lê o pedido, **então** não há número de conta, e nenhum convite foi emitido. (CC-RN-03; P129 seção 4)
- **f. Dado** a mesma chave com corpo diferente, **quando** chega, **então** a recusa é `409 chave_em_uso` e nada muda. (CC-RN-06; E17 RN-17.10; QA J-08)

**Dependências para começar:** cartão do arquiteto que ajusta SDD-01/SDD-03/SDD-B3/ADR-2S ao Fluxo B (DEC 20/12; item T-2); C-0 publicado com `ativacao_pendente`. Respostas Q1 e Q2 já dadas (P-1, P-2). **Para aceitar:** ambiente com parceiro habilitado e empresa de teste; plano de QA J-20B e J-21B.

**Pendências com recomendação:** Q9 (quem aprova e quais documentos).

---

### CC-H02 · Aprovar o pedido cria uma só conta, em abertura

**Relação:** **completa** o ADR-2S 6.2 e o SDD-03 C-43 (tarifário padrão). **Corrige** o SDD-03 C-31 (hoje cria a conta ao salvar, com a data do tarifário igual a "hoje" da abertura).

**Objetivo.** Quando a Sinergia aprova o pedido, o Core cria **uma** conta para ele, em situação de abertura (não movimenta), com o perfil de tarifa padrão do parceiro. Repetir a aprovação nunca cria segunda conta.

**Regras de negócio**

- **CC-RN-07.** A conta só nasce na aprovação do pedido, em situação `em_abertura`, com saldo 0 (DEC 20/12; QA J-20B: `situacao: "em_abertura"`, saldo 0).
- **CC-RN-08.** O Core aceita **uma conta só por pedido e parceiro, para sempre** (não só pelo prazo da chave). Mesmo pedido com os mesmos dados devolve a mesma conta; com dados diferentes, recusa por conflito e nada é criado (ADR-2S 6.2).
- **CC-RN-09.** **Fora da sprint 1 (P-6, aceita em 22/12).** O Core não tem tarifário; a aprovação não grava perfil de tarifa até o tarifário existir. Quando existir: associar o tarifário padrão vigente do parceiro, gravar perfil e versão, e mudar o padrão depois não altera conta existente (SDD-03 C-43 e C-44); a data de início é a da criação da conta (recomendação, Q3).
- **CC-RN-10.** O número da conta só é gerado agora, depois da aprovação. Número repetido na agência: `409 numero_em_uso` (SDD-03 C-31). Na sprint 1 o dígito fica como está no código (soma dos algarismos, módulo 10), por ser número fictício de homologação (P-7, aceita em 22/12); o módulo 11 e o formato definitivo se decidem com quem integrar ao banco liquidante, **antes de qualquer número real** (Q8).
- **CC-RN-11.** O titular da conta é a razão social da empresa (QA J-20B). O SDD-03 D3-17 recomenda tirar `titular` e `numero` da entrada do operador; ver Q8.
- **CC-RN-12.** Se a resposta da criação se perder, repetir o mesmo pedido devolve a mesma conta (ADR-2S 6.3). O pedido não vai a `concluido` sem a confirmação do Core, e o convite do Master só sai nesse ponto.
- **CC-RN-13.** Aprovar exige motivo e grava trilha com o ator (SDD-03 8.1, trilha `conta.abrir`; QA J-20B envia `motivo`).

**Critérios de aceite**

- **a. Dado** o pedido da Atlas Comercial em análise, **quando** o operador aprova com motivo, **então** a resposta traz a conta com número, titular igual à razão social e situação em abertura; o saldo lido é 0. (CC-RN-07, CC-RN-10, CC-RN-11; QA J-20B)
- **b. Dado** a conta já criada, **quando** a aprovação é repetida com a mesma chave, **então** vem a **mesma** conta, marcada como repetição. **E com chave nova**, **então** continua a mesma conta e a lista do parceiro tem uma só. (CC-RN-08; QA J-21B)
- **c. Dado** a conta criada mas a resposta perdida, **quando** se repete o pedido com o mesmo número de pedido, **então** nenhuma segunda conta é criada. (CC-RN-12; ADR-2S 6.3)
- **d. Dado** o mesmo número de pedido com dados diferentes, **quando** chega ao Core, **então** a recusa é por conflito e nada é criado. (CC-RN-08)
- **e. Dado** parceiro suspenso no meio, **quando** se aprova, **então** a recusa é `404 parceiro_indisponivel` (código atual, P135 a) e o pedido segue `solicitado`. **Fora da sprint 1 (P-5, onda 2):** gravar o pedido como `recusado` com o motivo (ADR-2S 6.4; QA J-01).
- **f. Fora da sprint 1 (P-5, onda 2).** Recusar o pedido formalmente (estado `recusado`, rota de recusa e migração) não entra; por isso não há, na sprint 1, aprovar pedido `recusado`. Fica o critério: **dado** um pedido `recusado`, **quando** alguém tenta aprová-lo, **então** a recusa é de situação inválida e nenhuma conta nasce (código a definir quando a recusa existir; item A-3 do mapa).
- **g. Fora da sprint 1 (P-6).** Critério do tarifário (a conta continua na versão 3 quando a 4 vira padrão; CC-RN-09; SDD-03 C-44) fica para quando o tarifário existir.

**Dependências para começar:** CC-H01; reaproveitar P136 (aprovação já na develop); **ADR-2S aceito pelo Tide** só para o desenho de dois serviços, que não é da sprint 1. **Para aceitar:** plano de QA J-20B e J-21B; teste de perda de resposta (P136 a e c).

**Pendências com recomendação:** Q3 (data do tarifário, onda do tarifário), Q9 (quem aprova), Q10 (prazo do pedido parado em "conta solicitada": o ADR sugere 15 minutos, DS-09). Q8 respondida em P-7.

---

### CC-H03 · Liberar a conta para movimentar

**Relação:** **completa** o SDD-03 C-33, C-36 a C-42 (ativação). **Corrige** o código de recusa: vale o `422 ativacao_pendente` do SDD-03 (P-1, aceita em 22/12); o código de hoje e o plano de QA (J-02, P148) ainda dizem `403 sem_permissao` e mudam nos itens A-1 e T-2.

**Objetivo.** Depois de aprovada, a conta continua em abertura até a Sinergia liberá-la. O Core só aceita a liberação quando a empresa titular tem a validação concluída **e** há um Master com poderes confirmados **para esta conta** (R-35 do SDD-01).

**Regras de negócio**

- **CC-RN-14.** Aprovar e liberar são **dois passos**. Aprovar cria a conta em abertura; liberar passa para `ativa` (DEC 20/12).
- **CC-RN-15.** Liberar exige, conferido com a conta travada: (1) validação da empresa titular concluída; (2) ao menos um Master válido com poderes confirmados **para esta conta**. Parceiro ativo não supre a validação da empresa, e poderes de Master em outra conta não valem (SDD-03 C-33; P129 seção 2).
- **CC-RN-16.** A conta **não** passa a `ativa` sozinha quando as condições se cumprem: um operador autorizado pede (SDD-03 C-33, C-36). Na sprint 1 vale só o modo padrão, em que o mesmo operador confere e libera. **A segunda aprovação (`dois_operadores`, SDD-03 C-39 a C-42) fica fora da sprint 1 (P-8, aceita em 22/12)**, porque a sprint não tem permissões detalhadas (D3). Ressalva do coordenador ao Tide: ela precisa entrar **antes de qualquer uso real** (cartão P189, onda 2).
- **CC-RN-17.** Nenhum modo dispensa as validações (SDD-03 C-40). A trilha guarda quem liberou, quando, o motivo e a referência às evidências (SDD-03 C-37; formato da referência: D3-17 do SDD-03).
- **CC-RN-18.** O Master é vinculado à conta antes da liberação e recebe os poderes que o Core define (QA J-05: consultar, movimentar, aprovar, gerir acessos). Liberar **não credita** nada: o saldo continua 0 (QA J-05).
- **CC-RN-19.** Liberar de novo uma conta já liberada, com chave nova, **devolve o mesmo resultado** (`201` com o mesmo corpo), como no P136 e como já valem o pedido (CC-RN-02) e a aprovação (CC-RN-08): repetir o mesmo fato não é erro (P-3, aceita em 22/12). Não há `409 situacao_invalida` para a liberação repetida. O `409 situacao_invalida` do SDD-03 C-02 fica para a mudança de situação da onda 2 (CC-H05), por exemplo sair de `encerrada`.
- **CC-RN-20.** O convite do Master só sai com a conta confirmada no Core (DEC 20/12). Este arquivo não define o envio do e-mail (fica no onboarding).

**Critérios de aceite**

- **a. Dado** a conta da Atlas em abertura, empresa validada e Master vinculado com poderes, **quando** o operador autorizado pede a liberação com motivo, **então** a conta fica `ativa`, o registro mostra quem liberou, e o saldo segue 0. (CC-RN-15, CC-RN-18; QA J-05)
- **b. Dado** a conta em abertura **sem Master**, **quando** se pede a liberação, **então** a recusa é `422 ativacao_pendente` com `detalhes` (`master`), a conta segue em abertura e o pedido segue aprovado. (CC-RN-15; QA J-02b)
- **c. Dado** a empresa ainda com validação pendente, **quando** se pede a liberação, **então** a recusa é `422 ativacao_pendente` com `detalhes` (`empresa`) e a situação não muda. (CC-RN-15; SDD-03 C-33)
- **d. Dado** um Master com poderes confirmados só em **outra** conta, **quando** se pede a liberação desta, **então** a recusa é a mesma do critério b. (CC-RN-15; P129 seção 2)
- **e. Dado** a conta já `ativa`, **quando** se repete a liberação, **com chave nova ou com a mesma**, **então** a resposta é `201` com o mesmo corpo e nada muda (nenhuma segunda trilha de liberação). (CC-RN-19; P-3; teste "c · vincular o Master e liberar de novo" do P136)
- **f. Fora da sprint 1 (P-8, onda 2, cartão P189).** Parceiro com segunda aprovação exigida: o mesmo operador que pediu não pode aprovar (modo `dois_operadores`, SDD-03 C-39 a C-42). (CC-RN-16)

**Dependências para começar:** CC-H02; reaproveitar P136 (Master e liberação já na develop). **Para aceitar:** QA J-02, J-05; P-1 aplicada (A-1).

**Pendências com recomendação:** Q9 (documentos e quem confere: DR-20 do SDD-B3, **verificar** com o jurídico).

---

### CC-H04 · Conta em abertura não movimenta nem aparece ao cliente

**Relação:** **completa** SDD-03 C-01, C-33, C-34 e E17 H17.11 (que só fala de conta bloqueada). O texto de C-34 ("salvar e editar com dados incompletos") passa a valer para o **pedido** (CC-H01), e a conta só existe depois da aprovação.

**Objetivo.** Garantir que a decisão "aprovar não libera dinheiro" é uma recusa verificável na API: conta em abertura recusa qualquer lançamento e não é lida pelo cliente.

**Regras de negócio**

- **CC-RN-21.** Conta `em_abertura` não aceita lançamento nenhum: nem crédito, nem débito, nem tarifa, nem mensalidade, nem bloqueio. Recusa: `422 conta_indisponivel` (SDD-03 C-01, C-27, C-33).
- **CC-RN-22.** A recusa vale para o cliente (transferência) e para a retaguarda (ajuste), e a repetição com a mesma chave devolve a mesma recusa, sem gravar nada (QA J-03).
- **CC-RN-23.** Conta em abertura **não recebe crédito** (decisão do Tide, 22/12, D4; a metade "crédito" da Q4 está fechada). O código já recusa (`razao.ts`, R-12: situação diferente de `ativa` dá `422 conta_indisponivel`; P136 b; QA J-03). O depósito inicial entra depois da liberação.
- **CC-RN-24.** No IB a conta em abertura não é lida (SDD-03 C-34). Pela P-4 (aceita em 22/12), as rotas **novas** de saldo, extrato e lançamento (B-1) devolvem `404 conta_inexistente` para conta em abertura. `GET /core/v1/contas/{conta}` (`contas.obter`) segue como está, devolvendo `200` com saldo 0, até o BFF migrar para as rotas novas, para não quebrar quem usa (o teste `foto` do P136 lê assim).

**Critérios de aceite**

- **a. Dado** a conta aprovada e não liberada, **quando** a retaguarda pede um crédito de R$ 1.000,00, **então** a resposta é `422 conta_indisponivel`, o saldo segue 0 e o extrato não ganha lançamento. (CC-RN-21; QA J-03)
- **b. Dado** a mesma conta, **quando** o cliente pede uma transferência de R$ 10,00, **então** a resposta é `422 conta_indisponivel` e nada é gravado. (CC-RN-21)
- **c. Dado** as duas recusas, **quando** a mesma chave é repetida, **então** vem a mesma recusa e o saldo continua igual. (CC-RN-22)
- **d. Dado** a conta liberada (CC-H03), **quando** o mesmo crédito é pedido com chave nova, **então** é aceito e o saldo sobe R$ 1.000,00. (E17 RN-17.4)
- **e. Dado** a conta em abertura, **quando** o Master vinculado tenta ler saldo, extrato ou um lançamento pelas rotas novas, **então** recebe `404 conta_inexistente` (P-4). Em `contas.obter` a leitura segue `200` até o BFF migrar (CC-RN-24).

**Dependências para começar:** CC-H02. **Para aceitar:** QA J-03 e J-23 da matriz do plano.

**Pendências com recomendação:** nenhuma (Q4 respondida em D4 e P-4).

---

### CC-H05 · Mudar a situação da conta: bloquear, desbloquear e encerrar

**Relação:** **completa** E17 H17.11 (cartão, três critérios, **[aberto]** sobre bloqueio só de saída) com as transições e condições do SDD-03 C-02 a C-05. Pedido de encerramento e comprovante (Ajustes 13 e 15, C-79 a C-100) ficam **fora**: já têm regra própria.

**Situação na sprint 1: fora (onda 2).** Esta história não tem rota hoje (`POST /core/v1/admin/contas/{conta}/situacao` é só proposta do SDD-03 4.2) e não entra na sprint 1. Quando entrar, o `razao.ts` precisa passar a aceitar crédito em conta `bloqueada` (decisão Q5 de 22/12), o que hoje ele recusa.

**Objetivo.** A Sinergia muda a situação da conta com motivo e trilha; o Core aplica o que cada situação permite e recusa transições inválidas e o encerramento com pendências.

**Regras de negócio**

- **CC-RN-25.** Transições permitidas: `em_abertura → ativa` (CC-H03), `em_abertura → encerrada` (desistência), `ativa → bloqueada`, `bloqueada → ativa`, `ativa → encerrada`, `bloqueada → encerrada`. `encerrada` é final. Pedir a situação em que a conta já está, ou sair de `encerrada`: `409 situacao_invalida` (SDD-03 C-02).
- **CC-RN-26.** `bloqueada` aceita crédito e recusa débito pedido pelo cliente ou pela retaguarda, exceto cobrança de tarifa (SDD-03 C-01, C-19). Débito recusado: `422 conta_indisponivel`. **Decisão do Tide, 22/12:** conta bloqueada recebe crédito; o bloqueio impede só a saída, até o Compliance responder (era a Q5, agora fechada; ver "Decisões do Tide, 22/12"). A exceção de tarifa não vale para a TEF: TEF nunca tem tarifa (CC-RN-26A).
- **CC-RN-26A.** (Alinhada com as histórias de transferência, P155.) **TEF** é só entre contas da mesma instituição, ou seja, do mesmo parceiro, com débito e crédito na hora; destino de outro parceiro responde `404 destino_inexistente`, com corpo idêntico ao de conta inexistente, para não revelar que a conta existe (RN-CT-04.4 da P155), e a transferência para outro parceiro é TED, outro fluxo. **TEF nunca tem tarifa** (regra, não só da v1). Por isso, conta bloqueada **não cobra tarifa de TEF**: a TEF que sai dela é recusada pelo bloqueio (`422 conta_indisponivel`), e a que entra é crédito, aceito, sem tarifa.
- **CC-RN-27.** Encerrar exige, com a conta travada: saldo 0, bloqueado 0, nenhuma tarifa pendente e nenhum agendamento futuro. Faltando: `422 conta_com_pendencias`, com `detalhes` dizendo quais (`saldo`, `bloqueio`, `tarifa_pendente`, `agendamento`), sem valores (SDD-03 C-03). O Ajuste 13 acrescenta `operacao_em_andamento` e `escrow_nao_liquidado`.
- **CC-RN-28.** Mudar a situação exige motivo e grava trilha com quem, quando, de qual situação para qual (E17 RN-17.24; SDD-03 trilha `conta.situacao.alterar`).
- **CC-RN-29.** Conta `encerrada` continua legível **na retaguarda** para sempre; no IB toda rota com essa conta devolve `404 conta_inexistente` e ela não entra em lista (SDD-03 C-04, recomendação da D3-03, Q6).
- **CC-RN-30.** Empresa suspensa não muda a situação da conta; o Core recusa as rotas do IB dessa conta com `404 conta_inexistente` e segue atendendo a retaguarda (SDD-03 C-05).
- **CC-RN-31.** Bloquear, desbloquear e encerrar passam por papel "operação financeira"; encerrar passa por workflow com um aprovador (recomendação D3-10, aberta, Q7).

**Critérios de aceite**

- **a. Dado** a conta ativa da Atlas, **quando** o operador autorizado bloqueia com motivo, **então** a situação vira `bloqueada` e a trilha mostra operador, data, motivo e a mudança. (CC-RN-28; E17 H17.11b)
- **b. Dado** a conta bloqueada, **quando** o cliente pede uma transferência, **então** a recusa é `422 conta_indisponivel` e nada sai. **E quando** entra um Pix recebido, **então** é creditado. (CC-RN-26; E17 H17.11a; decisão do Tide, 22/12)
- **c. Dado** a conta bloqueada, **quando** o operador desbloqueia, **então** a conta volta a `ativa` e a transferência é aceita. (E17 H17.11c)
- **d. Dado** a conta com saldo de R$ 50,00, **quando** se pede o encerramento, **então** a resposta é `422 conta_com_pendencias` com `saldo` nos detalhes, sem o valor, e a situação não muda. (CC-RN-27)
- **e. Dado** a conta já encerrada, **quando** se pede para reativá-la, **então** a resposta é `409 situacao_invalida`. (CC-RN-25)
- **f. Dado** uma conta encerrada, **quando** o vínculo do cliente lê o extrato, **então** a resposta é `404 conta_inexistente`, igual à de conta que não existe. **E a retaguarda**, com motivo informado, lê o extrato. (CC-RN-29)
- **f2. Dado** a conta bloqueada da Atlas, **quando** chega uma TEF vinda de outra conta do mesmo parceiro, **então** o crédito entra e nenhuma tarifa é lançada; **e quando** a Atlas tenta enviar uma TEF dessa conta, **então** a recusa é `422 conta_indisponivel`, sem tarifa de TEF. (CC-RN-26, CC-RN-26A)
- **f3. Dado** uma TEF para conta de outro parceiro, **quando** chega ao Core, **então** a resposta é `404 destino_inexistente`, com corpo idêntico ao de uma conta inexistente, e nada é lançado (a TED é outro fluxo). (CC-RN-26A; RN-CT-04.4 da P155)
- **g. Dado** um pedido de bloqueio sem motivo ou sem a chave de repetição, **quando** chega, **então** é recusado e nada muda. (CC-RN-28; SDD-00 R-14)

**Dependências para começar:** CC-H03; SDD-00 (trilha, chave); SDD-04 para a consulta de agendamentos futuros (**até existir, a condição é verdadeira**, SDD-03 C-03). **Para aceitar:** TC do SDD-03 (seção 9, "Situação da conta").

**Pendências com recomendação:** Q6 (conta encerrada no IB), Q7 (workflow no encerramento). A Q5 foi decidida em 22/12. Prazo e aviso do encerramento perante o Banco Central: **verificar** (seção 5).

---

### CC-H06 · Saldo contábil, bloqueado e disponível

**Relação:** **completa** E17 H17.1 (saldo bate com os lançamentos) com os três saldos do SDD-03 C-06 a C-09. A rota de saldo é **proposta** (SDD-03 4.1); hoje o saldo só sai da leitura da conta.

**Objetivo.** O Core responde, para uma conta, o saldo contábil, o valor bloqueado e o disponível, nunca guardando o disponível. O disponível é o que vale para qualquer débito.

**Regras de negócio**

- **CC-RN-32.** `disponível = saldo contábil − bloqueado`. O Core calcula na leitura e nunca grava o disponível (SDD-03 C-06).
- **CC-RN-33.** O saldo guardado na conta (`core.conta.saldo_centavos`) e o `saldo_apos_centavos` de cada lançamento ficam, gravados na mesma transação, com a conta travada e `versao_conta` única. A regra se lê como: o saldo **nunca pode divergir** da soma dos lançamentos gravados (P-14, aceita em 22/12). Uma conferência (saldo igual à soma dos lançamentos) entra no teste de B-2. Dinheiro em centavos inteiros (E17 RN-17.1, RN-17.8). **Verificar** contra o SDD-00, que o mapa não alterou.
- **CC-RN-34.** Todo débito em conta de cliente exige `valor ≤ disponível`, conferido com a conta travada. Falta: `422 saldo_insuficiente`, e a mensagem não diz que há bloqueio (SDD-03 C-08). Conta de cliente nunca fica abaixo do bloqueado nem negativa (E17 RN-17.3).
- **CC-RN-35.** Saldo numa data `d` é o saldo após o último lançamento com data contábil menor ou igual a `d`, ou 0 se não houver. Com `em` informado, bloqueado e disponível vêm **do momento da leitura**, não da data. `em` no futuro: `400 entrada_invalida` (SDD-03 C-07).
- **CC-RN-36.** O campo "saldo" do contrato de hoje continua sendo o **contábil**; bloqueado e disponível vão em campos novos (SDD-03 C-09; Q11, D3-01). Na sprint 1, sem bloqueio de saldo (CC-H07 é da onda 2), `bloqueado` vem **0** e `disponivel` é **igual ao contábil** (P-9, aceita em 22/12). Assim o contrato não muda na onda 2.
- **CC-RN-37.** **Agendamento não reserva saldo:** o disponível não desconta pagamento ou transferência agendados; o saldo é conferido na data, junto com o débito (R4-34a do SDD-04, decisão fechada).
- **CC-RN-38.** Dois pedidos na mesma conta são atendidos em fila; o segundo vê o saldo já descontado pelo primeiro (E17 RN-17.11).
- **CC-RN-39.** **Fora da sprint 1 (D3, 22/12).** O corte do saldo por perfil (quem só vê transações vê o extrato **sem saldo**, decisão do Tide de 19/12, [DEC](../../02-decisoes.md)) depende de permissões detalhadas, que vêm depois do Master. Na sprint 1 só o Master lê, com os quatro poderes fixos. A Q12 sai da sprint 1.

**Critérios de aceite**

- **a. Dado** a conta com saldo de R$ 1.000,00, **quando** se lê o saldo na sprint 1, **então** o contábil é R$ 1.000,00, o bloqueado é R$ 0,00 e o disponível R$ 1.000,00. (CC-RN-32, CC-RN-36; P-9) **Onda 2, com CC-H07:** com R$ 300,00 bloqueados, o bloqueado é R$ 300,00 e o disponível R$ 700,00.
- **b. Dado** a conta com saldo de R$ 1.000,00, **quando** se pede um débito de R$ 1.000,01, **então** a resposta é `422 saldo_insuficiente` e nada é gravado. **E R$ 1.000,00** é aceito. (CC-RN-34) **Onda 2, com bloqueio:** a recusa não cita bloqueio (R$ 700,01 contra R$ 700,00 disponíveis).
- **c. Dado** saldo de R$ 100,00, **quando** dois pagamentos de R$ 80,00 chegam juntos, **então** um é feito, o outro é recusado, e o saldo final é R$ 20,00. (CC-RN-38; E17 H17.3a)
- **d. Dado** um pagamento de R$ 500,00 agendado para daqui a 5 dias, **quando** se lê o saldo hoje, **então** o disponível não muda; **e na data**, se o disponível for menor que R$ 500,00, o débito é recusado com `422 saldo_insuficiente`. (CC-RN-37)
- **e. Dado** o saldo em uma data passada, **quando** se pede `em` com essa data, **então** vem o saldo após o último lançamento até ela; **e com data futura**, `400 entrada_invalida`. (CC-RN-35)
- **f. Dado** um ator de outro parceiro ou que não é o Master vinculado à conta, **quando** se pede o saldo, **então** a resposta é `404 conta_inexistente`, sem revelar que a conta existe. (CC-H10)
- **g. Dado** o saldo lido depois de 50 pedidos simultâneos, **quando** terminam, **então** o saldo final é o inicial menos a soma dos aceitos, sem diferença de centavo, e o saldo da conta é igual à soma dos lançamentos. (CC-RN-33; P-14; E17 H17.3b)

**Dependências para começar:** CC-H04 (situações; CC-H05 é da onda 2); SDD-00 (lançamento, travamento, idempotência); C-0 publicado com a rota de saldo. **Para aceitar:** TC do SDD-03 "Saldo e bloqueio" (a parte de bloqueio é da onda 2); teste de concorrência de débito contra Postgres real (as suítes atuais provam concorrência na aprovação, não no débito).

**Pendências com recomendação:** nenhuma (Q11 respondida em P-9; Q12 fora da sprint 1).

---

### CC-H07 · Bloquear e liberar saldo

**Relação:** **completa** o SDD-03 C-26 a C-30; **cria** a história de produto (o SDD já tem as regras, o épico não).

**Situação na sprint 1: fora (onda 2).** Não há tabela, rota nem código de erro de bloqueio de saldo no Core. Na sprint 1, `bloqueado` vem 0 (P-9).

**Objetivo.** A retaguarda bloqueia parte do saldo (ordem judicial, administrativa ou de garantia) e depois libera, total ou parcialmente, sem a conta ficar abaixo do bloqueado.

**Regras de negócio**

- **CC-RN-40.** Bloquear: com a conta travada, `valor bloqueado = menor entre o valor pedido e o disponível`. Se o disponível for 0, a ordem fica registrada com valor bloqueado 0. O que faltou **não** é bloqueado depois sozinho (SDD-03 C-26, D3-05).
- **CC-RN-41.** Só se bloqueia conta `ativa` ou `bloqueada`; `encerrada` ou `em_abertura`: `422 conta_indisponivel` (SDD-03 C-27).
- **CC-RN-42.** Liberar: o valor tem de ser menor ou igual ao restante do bloqueio (`422 valor_acima_do_bloqueado`); bloqueio já zerado: `409 bloqueio_encerrado` (SDD-03 C-28).
- **CC-RN-43.** Invariante: `bloqueado da conta = soma dos bloqueios − soma das liberações`, e `0 ≤ bloqueado ≤ saldo` (SDD-03 C-29).
- **CC-RN-44.** Bloqueio de outro parceiro: `404 bloqueio_inexistente` (SDD-03 C-30). Bloqueio e liberação são do papel "operação financeira", sem workflow (recomendação D3-04, aberta, Q13).

**Critérios de aceite**

- **a. Dado** disponível de R$ 1.000,00, **quando** a retaguarda bloqueia R$ 400,00, **então** o bloqueado é R$ 400,00 e o disponível R$ 600,00. (CC-RN-40)
- **b. Dado** disponível de R$ 100,00, **quando** pedem bloqueio de R$ 250,00, **então** o valor bloqueado é R$ 100,00, e a resposta diz isso. (CC-RN-40)
- **c. Dado** a conta encerrada ou em abertura, **quando** se pede bloqueio, **então** `422 conta_indisponivel`. (CC-RN-41)
- **d. Dado** um bloqueio de R$ 400,00, **quando** se libera R$ 500,00, **então** `422 valor_acima_do_bloqueado`; **e quando** se libera R$ 400,00 e depois mais R$ 1,00, **então** `409 bloqueio_encerrado`. (CC-RN-42)
- **e. Dado** o bloqueio de um parceiro, **quando** outro parceiro tenta liberá-lo, **então** `404 bloqueio_inexistente`. (CC-RN-44)

**Dependências para começar:** CC-H05 e CC-H06. **Para aceitar:** conferência diária do SDD-00 9.3 (item 4) atualizada com o bloqueado (SDD-03 C-29).

**Pendências com recomendação:** Q13 (tipos e quem bloqueia). Transferência do valor bloqueado ao juízo: fora (D3-05).

---

### CC-H08 · Extrato filtrável, paginado e com totais

**Relação:** **completa** E17 H17.12 e E05 (H5.1 a H5.4, só o que depende do Core). **Corrige** a regra RN-17.25 ("paginação estável") frente ao SDD-03 C-12 e C-14, que paginam por número de página e podem repetir lançamento (Q14).

**Objetivo.** O Core devolve o extrato **filtrado e paginado no banco**, só com lançamentos efetivados, com totais e saldo inicial e final do período, igual para o IB e para a retaguarda.

**Regras de negócio**

- **CC-RN-45.** O extrato lista só lançamentos **efetivados**. Agendamento e cancelado são do SDD-04 (SDD-03 C-10).
- **CC-RN-46.** Período por data contábil. Sem `de` e sem `ate`: últimos 30 dias até hoje. Só `de`: até hoje. Só `ate`: 30 dias antes. `ate` no futuro vira hoje (não é erro). Período maior que 366 dias: `400 entrada_invalida` (SDD-03 C-11, D3-07 aberta, Q15).
- **CC-RN-47.** Ordem: do mais recente para o mais antigo pela ordem de efetivação na conta, total e estável. Duas consultas iguais sem lançamento novo devolvem as mesmas páginas (SDD-03 C-12).
- **CC-RN-48.** Filtros combinados com "e": canais, tipo (sem diferenciar maiúsculas), entradas, saídas ou tudo, valor mínimo e máximo sobre o **valor absoluto** com as pontas incluídas, e busca sem acento que procura em tipo e contraparte (SDD-03 C-13).
- **CC-RN-49.** Paginação: página 1 e tamanho 20 por padrão, máximo 100. Total, soma de entradas e soma de saídas são do conjunto **filtrado inteiro**. Página além da última: lista vazia com o total certo, sem erro. Saldo inicial e final são da **conta** no período, sem os outros filtros (SDD-03 C-14).
- **CC-RN-50.** Um lançamento nunca aparece duas vezes nem some enquanto se pagina (E17 RN-17.25). Mecanismo (P-10, aceita em 22/12): mantém página e tamanho (SDD-03 C-14) e fixa um corte. A primeira resposta devolve `ateVersao`, a maior `versao_conta` da conta naquela hora, e as páginas seguintes filtram `versao_conta <= ateVersao`. Sem migração (índice e unicidade já existem). Lançamento novo só aparece numa consulta nova.
- **CC-RN-51.** Dado de um parceiro nunca aparece em outro (E17 RN-17.6). Consulta sem parceiro e conta no filtro não roda (SDD-03 C-32).
- **CC-RN-52.** Exportação em PDF ou planilha **não** é do Core (SDD-03, "Não entra").

**Critérios de aceite**

- **a. Dado** uma conta com 45 lançamentos efetivados no mês, **quando** se pede a página 1 com tamanho 20, **então** vêm 20 itens do mais recente ao mais antigo e o total é 45. **E a página 3** traz 5 itens. **E a página 4** traz lista vazia, total 45 e sem erro. (CC-RN-49)
- **b. Dado** filtro de saídas entre R$ 100,00 e R$ 500,00, **quando** se consulta, **então** vêm só lançamentos negativos cujo valor absoluto está nesse intervalo, pontas incluídas, e os totais de entradas e saídas são do conjunto filtrado. (CC-RN-48, CC-RN-49)
- **c. Dado** período de 400 dias, **quando** se consulta, **então** a recusa é `400 entrada_invalida` apontando o campo de início. (CC-RN-46)
- **d. Dado** `ate` no futuro, **quando** se consulta, **então** a resposta é igual à consulta com `ate` igual a hoje. (CC-RN-46)
- **e. Dado** que o saldo da conta no início do período era R$ 2.000,00 e a soma dos lançamentos do período é R$ +300,00, **quando** se aplica um filtro de tipo, **então** saldo inicial e final seguem R$ 2.000,00 e R$ 2.300,00. (CC-RN-49)
- **f. Dado** um lançamento novo entrando entre a página 1 e a página 2, **quando** se pede a página 2, **então** nenhum lançamento da página 1 reaparece. (CC-RN-50; E17 H17.12b) **Hoje não está garantido** pela paginação por número de página; passa a estar com o corte `ateVersao` (CC-RN-50; P-10).
- **g. Dado** o extrato de um parceiro com mesmo valor e data de outro, **quando** consulto o meu, **então** não vejo nada do outro. (CC-RN-51; E17 H17.12c)
- **h. Dado** um ator que não é o Master vinculado à conta, **quando** consulta, **então** a resposta é `404 conta_inexistente` e nada é devolvido. (CC-H10; D3)

**Dependências para começar:** CC-H06; SDD-00 (lançamento e `versao_conta`); C-0 publicado. **Para aceitar:** TC do SDD-03 "Extrato"; teste de desempenho se o período máximo subir (D3-07).

**Pendências com recomendação:** Q15 (período padrão e máximo; meta de tempo). Q14 respondida em P-10; Q12 fora da sprint 1.

---

### CC-H09 · Ler um lançamento do extrato

**Relação:** **cria** a história. A rota está **proposta** no SDD-03 4.1; hoje não há leitura de um lançamento só (SDD-03 4.1, coluna "Hoje").

**Objetivo.** O Core devolve um lançamento da conta pelo identificador, com os dados que servem de base ao comprovante, sem precisar paginar o extrato.

**Regras de negócio**

- **CC-RN-53.** O lançamento só é lido por quem tem vínculo ativo com a conta no mesmo parceiro (SDD-03 C-22). Lançamento que não existe na conta: `404 lancamento_inexistente`; conta que o ator não pode ver: `404 conta_inexistente` (SDD-03 4.1).
- **CC-RN-54.** Lançamento é imutável (SDD-00); o que se lê hoje é o que se lerá sempre (E17 RN-17.2, RN-17.7).
- **CC-RN-55.** Campos do lançamento individual (P-11, aceita em 22/12): os de `lancamentoCoreSchema` mais `operacao`, `saldoApos` e `dataContabil`, que já existem e hoje são opcionais. O detalhe da operação de origem fica para os cartões de transferência e Pix. O contrato exato é do item C-0 (`lancamentoExtratoCoreSchema`).

**Critérios de aceite**

- **a. Dado** um lançamento existente na conta da Atlas, **quando** o vínculo autorizado o lê, **então** recebe o mesmo valor, data e tipo que viu na lista do extrato. (CC-RN-54)
- **b. Dado** um identificador de lançamento de **outra conta** do mesmo parceiro, **quando** se lê pela conta da Atlas, **então** a resposta é `404 lancamento_inexistente`. (CC-RN-53)
- **c. Dado** um lançamento de outro parceiro, **quando** se lê, **então** a resposta é a mesma de lançamento que não existe, sem revelar que ele existe. (CC-RN-53; E17 RN-17.6)
- **d. Dado** vínculo bloqueado ou de outra pessoa, **quando** se lê, **então** `404 conta_inexistente`. (CC-RN-53; SDD-03 C-22)

**Dependências para começar:** CC-H08, C-0 publicado (Q16 respondida em P-11). **Para aceitar:** TC do SDD-03 "Extrato".

---

### CC-H10 · Quem pode ler conta, saldo e extrato

**Relação:** **completa** E17 RN-17.6 e SDD-03 C-05, C-22, 2.1 e 2.2; evidência QA J-10.

**Objetivo.** A leitura de conta, saldo e extrato respeita parceiro, vínculo e situação; a retaguarda lê com motivo e deixa trilha.

**Regras de negócio**

- **CC-RN-56.** Na sprint 1 (só o Master, D3), as rotas novas do IB (`contas.saldo`, `contas.extrato`, `contas.lancamento`) conferem, nesta ordem: a conta existe **no parceiro** e é de cliente; o `X-Ator` é o Master vinculado a ela (`core.vinculo_master`); a conta não está `em_abertura` (P-4). Qualquer falha devolve o mesmo `404 conta_inexistente`, sem revelar se a conta existe (SDD-03 4.1, C-22; E17 RN-17.6). A regra de conta `encerrada` (CC-RN-29) é da onda 2. Hoje as rotas do IB **não** conferem vínculo (item B-1 do mapa).
- **CC-RN-57.** **Fora da sprint 1.** Empresa suspensa (`404 conta_inexistente` nas rotas do IB; a retaguarda continua lendo; SDD-03 C-05): o modelo de empresa de hoje não tem suspensão (validação `pendente`, `validada`, `recusada`).
- **CC-RN-58.** **Fora da sprint 1 (D3, 22/12).** A permissão Extrato › Visualizar (SDD-03 2.1) e o cabeçalho para qualquer vínculo (Q14.8 do E14) dependem de permissões detalhadas, que vêm depois. Na sprint 1 a leitura é do Master.
- **CC-RN-59.** A retaguarda lê dado de cliente **só com motivo** (`X-Motivo`): sem ele, `400 entrada_invalida`, que é o código que o P151 já publicou (P-12, aceita em 22/12; **não** se cria `motivo_obrigatorio`). Cada leitura grava a trilha `acesso_dado_cliente` (SDD-03 2.2, 4.2).
- **CC-RN-60.** Parceiro suspenso ou não habilitado: `404 parceiro_indisponivel` (QA J-01).
- **CC-RN-61.** Resposta nunca traz dado de outro parceiro, nem em mensagem de erro (QA J-10).

**Critérios de aceite**

- **a. Dado** a conta da Atlas no parceiro Aurora, **quando** um vínculo do parceiro Cometa a lê, **então** `404 conta_inexistente` com a mensagem padrão, sem nome, CNPJ ou número de Aurora. (CC-RN-56, CC-RN-61; QA J-10a)
- **b. Dado** um ator que não é o Master vinculado a esta conta (Master de outra conta, ou sem `X-Ator`), **quando** lê o saldo, **então** `404 conta_inexistente`, sempre igual. (CC-RN-56; B-1)
- **c. Fora da sprint 1 (CC-RN-57).** Empresa suspensa: cliente com `404 conta_inexistente`, retaguarda lê com motivo.
- **d. Dado** uma leitura da retaguarda sem motivo, **quando** chega, **então** `400 entrada_invalida`, e **com motivo** a trilha registra quem leu, quando e por quê. (CC-RN-59; P-12)
- **e. Fora da sprint 1 (CC-RN-58, D3).** Vínculo sem a permissão de Extrato › Visualizar.

**Dependências para começar:** vínculo do Master (P136, `core.vinculo_master`), CC-H06 e CC-H08; C-0 publicado. SDD-02 (`pode()`) só quando houver permissões detalhadas. **Para aceitar:** QA J-10; TC do SDD-03 "Situação da conta" e "Extrato".

---

## 3. Requisitos não funcionais (do Core, verificáveis na API)

- **RNF-01 Idempotência.** Toda escrita leva chave; repetir devolve o mesmo resultado marcado como repetição; corpo diferente com a mesma chave é `409 chave_em_uso` (E17 RN-17.9, RN-17.10; QA J-08).
- **RNF-02 Atomicidade.** Operação, lançamentos e trilha numa só transação; ou tudo, ou nada (E17 RN-17.2; SDD-03 C-33 da seção 6).
- **RNF-03 Isolamento por parceiro.** Toda consulta de conta, extrato, tarifa ou bloqueio roda com parceiro e conta no filtro (SDD-03 C-32 da seção 6).
- **RNF-04 Trilha.** Mudança de situação, liberação, aprovação e leitura da retaguarda gravam trilha que só acrescenta (E17 RN-17.7). Prazo de guarda: **verificar** (E17 propõe 5 anos; ato normativo a conferir com o jurídico).
- **RNF-05 Retomada.** Após reinício do Core, saldos, lançamentos, pedidos e contas voltam iguais e a repetição devolve o mesmo resultado (QA J-11).
- **RNF-06 Desempenho.** Filtro e paginação no banco, não em memória. Meta de tempo de resposta: **não definida**; pergunta Q15.

## 4. Perguntas abertas ao Tide (cada uma com recomendação)

**Situação em 22/12:** Q1, Q2, Q3 (para a sprint 1), Q4, Q8, Q11, Q12, Q14 e Q16 foram respondidas ou tiradas da sprint 1 pelas decisões abaixo (tabela da seção 4A mostra qual P-n responde cada uma). Seguem abertas Q6, Q7, Q9, Q10, Q13 e Q15 (Q6, Q7 e Q13 são da onda 2). O texto original das perguntas fica como histórico.

1. **Q1. Qual recusa quando a liberação ou a abertura falta validação da empresa ou poderes do Master?** O SDD-03 diz `422 ativacao_pendente` (com `detalhes` do que falta); o plano de QA, cartão P148, registra `403 sem_permissao`. **Recomendação:** `422 ativacao_pendente` com `detalhes`, porque `403` sugere que o operador não tem permissão, e o problema é o estado da empresa. Aplica-se a CC-H01 e CC-H03.
2. **Q2. Quais são os nomes de estado do pedido de abertura?** ADR-2S: `em_analise`, `aprovado`, `conta_solicitada`, `concluido`, `recusado`. Plano de QA: `solicitado`, `aprovado`, `liberado`. **Recomendação:** adotar a lista do ADR-2S (que cobre a perda de resposta) e registrar a tradução para o que o Core já devolve no cartão do arquiteto. Depende do aceite do ADR-2S.
3. **Q3. A data de início do tarifário é a da criação da conta ou a do pedido?** (P129, Q-2.) **Recomendação:** criação da conta, para não cobrar mensalidade proporcional de conta que ainda não existia.
4. **Q4. Conta em abertura recebe crédito? E o que o cliente lê dela?** (SDD-03 D3-16; DEC 19/12: não há movimentação real antes das validações.) **Recomendação:** nem crédito nem débito; o depósito inicial entra depois da liberação; leitura pelo cliente: `404 conta_inexistente`.
5. **Q5.** Decidida em 22/12 e movida para "Decisões do Tide, 22/12" (abaixo).
6. **Q6. Conta encerrada aparece para o cliente?** (SDD-03 D3-03.) **Recomendação:** não; o extrato antigo fica só na retaguarda, que exporta quando o cliente pedir.
7. **Q7. Encerrar conta passa por aprovador?** (SDD-03 D3-10; o Ajuste 13 já separa o **registro** do pedido, que não passa.) **Recomendação:** sim, um aprovador; "excluir" encerra e nunca apaga.
8. **Q8. Formato e geração do número da conta, e titular digitado?** (SDD-03 D3-11 e D3-17.) **Recomendação:** o Core gera sequencial por parceiro e agência com dígito verificador módulo 11 e copia o titular da razão social; **confirmar o formato** com quem integrar com o banco liquidante.
9. **Q9. Quais documentos e quem aprova o pedido de abertura, e o enquadramento regulatório?** (DR-20 do SDD-B3; SDD-03 C-38.) **Recomendação:** não definir agora; esta história cobre só o comportamento do Core. **Verificar** com o jurídico (Circular BCB nº 3.978/2020 e a resolução de abertura e encerramento de contas de depósito; seção 5).
10. **Q10. Depois de quanto tempo o pedido parado em "conta solicitada" vai à fila da Sinergia?** (ADR-2S DS-09.) **Recomendação:** 15 minutos, como o ADR sugere.
11. **Q11. Qual saldo é "saldo"?** (SDD-03 D3-01.) **Recomendação:** o campo "saldo" continua sendo o contábil; bloqueado e disponível em campos novos.
12. **Q12. Quem só vê transações vê o extrato sem saldo: o Core deixa de entregar o campo de saldo, ou entrega e quem consome o corta?** (DEC 19/12; SDD-00 D-08.) **Recomendação:** seguir o SDD-00 D-08 (o Core entrega, o consumidor corta); se o Tide quiser que o Core nunca entregue o saldo a esse perfil, vira regra do Core e muda CC-H06 e CC-H08.
13. **Q13. Tipos de bloqueio de saldo e quem bloqueia.** (SDD-03 D3-04.) **Recomendação:** três tipos (judicial, administrativo, garantia); só o papel "operação financeira"; sem workflow porque ordem judicial tem prazo curto. Confirmar com o jurídico.
14. **Q14. Como garantir que o extrato paginado não repete lançamento quando entra um novo?** O E17 (RN-17.25) exige isso; o SDD-03 pagina por número de página (C-14), em ordem do mais recente ao mais antigo, o que desloca os itens quando algo novo entra. **Recomendação:** pedir ao arquiteto uma paginação com corte fixo na ordem de efetivação (a primeira resposta fixa até onde a consulta vale), sem o PO desenhar o contrato. Alternativa: aceitar a repetição e retirar a RN-17.25.
15. **Q15. Período padrão e máximo do extrato, e meta de tempo de resposta.** (SDD-03 D3-07.) **Recomendação:** 30 dias de padrão e 366 de máximo; **meta de tempo: o Tide ou o arquiteto definem** (não há número escrito em fonte nenhuma).
16. **Q16. O que o lançamento individual traz como base do comprovante?** **Recomendação:** os mesmos campos da lista do extrato mais os dados da operação de origem, a detalhar pelo arquiteto no contrato; o PO não define campo.

### Decisões do Tide, 22/12

Fonte: `comunicacao/23-decisoes-tide-historias-core-22-12.md`. Só as que tocam as histórias de contas:

- **Q5 (fechada).** Conta bloqueada **recebe crédito**; o bloqueio impede **só a saída**, até o Compliance responder. Aplicada em CC-RN-26 e no critério CC-H05-b. Mantida a nota: suspeita de fraude segue o Ajuste 12 (SDD-03 C-71 a C-78), e a Circular BCB nº 3.978/2020 fica **verificar** com o jurídico (seção 5).
- **TEF (alinhada à P155).** TEF é só dentro do mesmo parceiro, com débito e crédito na hora; outro parceiro é TED. **TEF nunca tem tarifa**, e conta bloqueada não cobra tarifa de TEF. Aplicada em CC-RN-26A e nos critérios f2 e f3 de CC-H05. A recusa de TEF para outro parceiro usa `404 destino_inexistente` (RN-CT-04.4 da P155), sem código novo.
- Demais decisões do documento (limite, pendência vencida, horário noturno, agendamento, cobrança, protesto, metas) não tocam estas histórias. **Nota:** o horário noturno é parâmetro do parceiro na retaguarda, e o Core não fixa 20h; nada neste arquivo fixa esse horário. Meta de tempo (Q15) segue sem número, como decidido.

## 4A. Respostas do Tide, 22/12 (P-1 a P-14 do mapa de aderência)

Fonte: `comunicacao/26-decisoes-tide-sprint1-core-22-12.md`, seção 10 (aceite por voz, 22/12, 19h16) e [mapa P164](../../arquitetura/core-mapa-aderencia-contas.md), seção 3. **Aceitas por: Tide, 22/12**, todas pela recomendação do arquiteto.

| P-n  | Pergunta (Q da HIST)                                   | Resposta aceita                                                                                                                          | Onde entra neste arquivo            | Aceita por  |
| ---- | ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- | ----------- |
| P-1  | Recusa por falta de validação ou de Master (Q1)        | `422 ativacao_pendente` com `detalhes` (`empresa`, `master`), no lugar de `403 sem_permissao` (item A-1)                                 | CC-RN-05, CC-H01 c, CC-H03 b e c    | Tide, 22/12 |
| P-2  | Nomes de estado do pedido (Q2)                         | Os do código: `solicitado`, `aprovado`, `liberado`. A lista do ADR-2S fica para depois                                                   | CC-RN-01                            | Tide, 22/12 |
| P-3  | Liberar de novo conta já liberada, com chave nova      | Devolve o mesmo resultado (`201`, mesmo corpo), como no P136; não há `409 situacao_invalida` aqui                                        | CC-RN-19, CC-H03 e                  | Tide, 22/12 |
| P-4  | O que o cliente lê de conta em abertura (metade da Q4) | `404 conta_inexistente` nas rotas novas de saldo, extrato e lançamento; `contas.obter` fica como está até o BFF migrar                   | CC-RN-24, CC-H04 e, CC-RN-56        | Tide, 22/12 |
| P-5  | Recusar o pedido de abertura na sprint 1               | Fora; onda 2                                                                                                                             | CC-H02 e, f                         | Tide, 22/12 |
| P-6  | Tarifário padrão na abertura (Q3)                      | Fora da sprint 1; a aprovação não grava perfil de tarifa                                                                                 | CC-RN-09, CC-H02 g                  | Tide, 22/12 |
| P-7  | Dígito do número da conta (Q8)                         | Fica como está (módulo 10, fictício); decidir com quem integrar ao banco liquidante antes de qualquer número real                        | CC-RN-10                            | Tide, 22/12 |
| P-8  | Segunda aprovação na liberação (`dois_operadores`)     | Fora da sprint 1. Ressalva do coordenador: entra antes de qualquer uso real (cartão P189)                                                | CC-RN-16, CC-H03 f                  | Tide, 22/12 |
| P-9  | Bloqueado e disponível sem bloqueio de saldo (Q11)     | `bloqueado` vem 0; `disponivel` igual ao contábil; `saldo` segue contábil                                                                | CC-RN-36, CC-H06 a e b              | Tide, 22/12 |
| P-10 | Paginação sem repetir lançamento (Q14)                 | Página e tamanho mais corte `ateVersao` (maior `versao_conta` na primeira resposta); sem migração                                        | CC-RN-50, CC-H08 f                  | Tide, 22/12 |
| P-11 | Campos do lançamento individual (Q16)                  | Os de `lancamentoCoreSchema` mais `operacao`, `saldoApos` e `dataContabil`; origem da operação fica com Transferências e Pix             | CC-RN-55                            | Tide, 22/12 |
| P-12 | `motivo_obrigatorio` ou `entrada_invalida` (CC-RN-59)  | Mantém `entrada_invalida` (P151); a HIST não usa `motivo_obrigatorio`                                                                    | CC-RN-59, CC-H10 d                  | Tide, 22/12 |
| P-13 | Contas da massa sem Master                             | A massa robusta (item B-5) cria as contas de leitura pela jornada do P136, com Master; as contas antigas seguem nas rotas que já existem | (massa de teste; sem regra na HIST) | Tide, 22/12 |
| P-14 | Saldo guardado na conta (CC-RN-33)                     | Mantém o saldo guardado, lido como "não pode divergir"; conferência no teste de B-2; verificar contra o SDD-00                           | CC-RN-33, CC-H06 g                  | Tide, 22/12 |

**Decisões D2, D3 e D4 do mapa** (também de 22/12): D2 tira a CC-RN-04 (sem rascunho); D3 tira CC-RN-58, CC-RN-39 e a Q12 da sprint 1 (só o Master); D4 fecha a metade "crédito" da Q4 (CC-RN-23). Q4, "o que o cliente lê", é a P-4.

**Fica fora da sprint 1 e não vira pergunta nova:** Q6, Q7 e Q13 (onda 2, com CC-H05 e CC-H07); Q9 e as normas da seção 5 seguem **verificar** com o jurídico.

## 5. Normas e verificações

Nenhuma norma foi consultada na fonte oficial nesta sessão (22/12/2026). Pontos que dependem de norma e ficam **"verificar"**, sem número de artigo afirmado:

- **Abertura, manutenção e encerramento de conta de depósito, e documentação do cliente PJ:** resolução do CMN sobre contas de depósito (verificar o número e o artigo vigentes em bcb.gov.br) e a Circular BCB nº 3.978/2020 (prevenção à lavagem de dinheiro e identificação do cliente), já marcada **verificar** no E17 e no comparativo P129.
- **Prazo e aviso de encerramento da conta:** **verificar**; o SDD-03 C-87 já registra que o prazo regulatório não está fixado.
- **Antecedência para aumentar tarifa (30 dias, recomendação do SDD-03 D3-08) e prazo de guarda da trilha (5 anos, E17):** **verificar** com o jurídico; fora desta entrega (tarifário é fora do escopo).
- **Escrow:** enquadramento fora desta entrega (SDD-03 D3-22).

## 6. Dados de exemplo

Fictícios: empresa **Atlas Comercial Ltda.** (parceiro de teste Aurora), **Nova Rota Transportes** (segunda empresa do mesmo parceiro), **Ateliê Verde** (parceiro Cometa, para teste de isolamento), Master **Marina Duarte**. Valores usados nos critérios: R$ 1.000,00, R$ 300,00 bloqueados, R$ 700,00 disponíveis. Nenhum dado real, e nenhuma marca do protótipo.

## 7. Sugestão de organização para quando o Tide liberar (sem criar cartão)

Ordem lógica de dependência, **sem prazo**: sprint 1 = conta PJ pelo fluxo B, saldo e extrato (CC-H01 a CC-H04, CC-H06, CC-H08, CC-H09 e CC-H10 só com o Master), partindo do P136 e do P151 que já estão na develop; C-0 (contratos) vem antes das frentes A e B. CC-H05 e CC-H07 ficam na onda 2 e dependem das respostas Q6, Q7 e Q13 (a Q5 já foi decidida em 22/12). O ajuste dos SDDs ao Fluxo B é o item T-2 do arquiteto. O papel é sempre **backend do Core**; nenhuma história tem front-web ou front-mobile.

## 8. O que este arquivo não faz

Não edita SDD, ADR, épico, índice, padrão nem arquivo de outro PO. Não escreve interface, código, configuração ou contrato. Não decide pelo Tide. Não libera implementação, sprint nem Program Board.
