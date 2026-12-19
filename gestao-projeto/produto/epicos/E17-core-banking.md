# E17 · Core banking

**Plataforma · Tamanho G · PO: PM · Situação: em refinamento (SDD-00 pronto; SDD-01 a SDD-03 em revisão; SDD-04 e SDD-05 a escrever) · Escrito pelo PM em 18/12/2026**

Padrão de escrita: [backlog/README.md](../backlog/README.md). Visão geral: [índice](../backlog/indice.md).

## Objetivo

O core é onde o dinheiro mora: contas, saldos, lançamentos, parceiros, identidades, permissões e trilha. Nenhum cliente o vê, mas **tudo o que o cliente vê depende dele estar certo**. Este épico descreve o core **do ponto de vista de quem usa o resultado**: o cliente PJ que confere saldo e extrato, a pessoa que aprova, o operador da retaguarda que investiga, o parceiro que protege os próprios clientes. Como o core é feito está nos SDDs; este épico diz o que precisa ser verdade.

Decisões de 18/12/2026 (Tide): core em **Node com TypeScript** (QA.8 fechada); banco no **Supabase/PostgreSQL**; permissão **mora no core** (X5) e o BFF a confere em toda rota (E18).

## Por que agora

- **Valor.** A vitrine hoje usa um core simulado em arquivo. Para vender como banco, o saldo precisa ser confiável e a separação entre parceiros precisa ser real.
- **Risco.** Dinheiro duplicado, saldo negativo e dado de um parceiro aparecendo para outro são os três erros que acabam com a confiança. As histórias abaixo existem para que **nenhum dos três** seja possível.
- **Dependência.** E14 (acessos), E16 (app), E18 (BFF) e E19 (retaguarda) usam este épico.

## SDDs do core

| SDD             | Tema                                                               | Situação                                                                                          | Histórias      |
| --------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------- | -------------- |
| SDD-00          | Fundação: contas, lançamentos, auditoria, configuração do parceiro | proposta, na develop (P44)                                                                        | H17.1 a H17.5  |
| SDD-01          | Multi-tenant e identidade                                          | proposta em revisão (P45)                                                                         | H17.6 a H17.8  |
| SDD-02          | Permissões, alçada e segregação                                    | em revisão (P46)                                                                                  | H17.9, H17.10  |
| SDD-03          | Contas e extrato                                                   | em revisão (P47)                                                                                  | H17.11, H17.12 |
| SDD-04          | Transferências e aprovações                                        | a escrever                                                                                        | H17.13         |
| SDD-05          | Pix                                                                | a escrever                                                                                        | H17.14         |
| SDD-06 a SDD-10 | Demais temas do core                                               | a escrever (P56 e P57 são SDD-09 e SDD-10; o PM escreve a história quando o tema estiver fechado) | a criar        |

## Features

| #     | Feature                          | SDD    | Histórias           |
| ----- | -------------------------------- | ------ | ------------------- |
| F17.1 | Saldo e movimentação confiáveis  | SDD-00 | H17.1, H17.2, H17.3 |
| F17.2 | Rastro de tudo o que muda        | SDD-00 | H17.4               |
| F17.3 | Regras do parceiro valem no core | SDD-00 | H17.5               |
| F17.4 | Parceiros, empresas e identidade | SDD-01 | H17.6, H17.7, H17.8 |
| F17.5 | Permissão e alçada               | SDD-02 | H17.9, H17.10       |
| F17.6 | Situação da conta e extrato      | SDD-03 | H17.11, H17.12      |
| F17.7 | Transferências e aprovações      | SDD-04 | H17.13              |
| F17.8 | Pix                              | SDD-05 | H17.14              |

## Regras de negócio do épico

- **RN-17.1** Todo valor em dinheiro é **centavos inteiros**; reais só na tela. Fonte: SDD-00, R-04.
- **RN-17.2** Todo lançamento tem **duas pernas** (débito e crédito) que fecham em zero; nada é gravado pela metade. Fonte: SDD-00, seção 3.3 (partidas dobradas).
- **RN-17.3** Conta de cliente **nunca fica com saldo negativo**. Fonte: SDD-00, R-09.
- **RN-17.4** Só se movimenta conta **ativa**. Fonte: SDD-00, R-12.
- **RN-17.5** Toda escrita no core chega com **ator** (quem pediu); sem ator, o core recusa. Fonte: SDD-00, seção 2.2 (`401 nao_autenticado`).
- **RN-17.6** Os dados de um parceiro nunca aparecem a outro; a recusa não revela se o item existe. Fonte: RN-05 do E14; no banco, isolamento por parceiro em todas as tabelas (SDD-00, seção 3.1, e SDD-01).
- **RN-17.7** A trilha de auditoria **só acrescenta**. Ninguém a edita ou apaga. Fonte: SDD-00, seção 9.3; RN-25 do E14. Prazo de guarda: **verificar** (proposta de 5 anos no E15, RN-47; ato normativo a conferir com o jurídico).

## Histórias

### F17.1 · Saldo e movimentação confiáveis

#### H17.1 Ver o saldo certo depois de cada movimentação

**Cartão.** Como cliente PJ, quero que o saldo da minha conta bata com tudo o que entrou e saiu, para confiar no número que vejo.

**Conversa.**

- SDD: **SDD-00**, seções 3.3 e 5 (partidas dobradas, invariantes).
- **RN-17.1, RN-17.2, RN-17.3** valem aqui.
- **RN-17.8** O saldo mostrado é sempre o resultado das movimentações gravadas, nunca um número guardado à parte que possa divergir. Fonte: SDD-00, seção 3.3.

**Confirmação.**

- **a. Dado** uma conta com saldo de R$ 1.000,00, **quando** faço uma transferência de R$ 250,00 para outra conta do mesmo parceiro, **então** o saldo mostra R$ 750,00 e o extrato tem **um** lançamento de saída de R$ 250,00. (RN-17.2)
- **b. Dado** a conta de destino, **quando** o operador consulta, **então** o saldo dela subiu os mesmos R$ 250,00 e a soma dos dois saldos não mudou. (RN-17.2)
- **c. Dado** um saldo de R$ 100,00, **quando** tento transferir R$ 100,01, **então** o pedido é recusado com "Saldo insuficiente" e nada é gravado. (RN-17.3)
- **d. Dado** uma conta que não está ativa, **quando** tento movimentá-la, **então** o pedido é recusado com "Conta indisponível". (RN-17.4)

#### H17.2 Repetir o mesmo pedido não duplica a operação

**Cartão.** Como cliente PJ, quero que um clique repetido ou uma rede que caiu no meio não gere dois pagamentos, para não pagar em dobro.

**Conversa.**

- SDD: **SDD-00**, seção 6.2 (chave de idempotência).
- **RN-17.9** Cada pedido de escrita leva uma chave única. Repetir a **mesma chave com o mesmo conteúdo** devolve o resultado da primeira vez, sem novo lançamento. Fonte: SDD-00, seção 6.2.
- **RN-17.10** Repetir a mesma chave com **conteúdo diferente** é recusado como conflito. Fonte: SDD-00, seção 6.2.

**Confirmação.**

- **a. Dado** uma transferência já feita com a chave K, **quando** o mesmo pedido chega de novo com K, **então** o resultado é o mesmo comprovante e o extrato continua com **um** lançamento. (RN-17.9)
- **b. Dado** a chave K usada com R$ 250,00, **quando** chega um pedido com K e valor R$ 300,00, **então** o core recusa por conflito e nenhum valor muda. (RN-17.10)

#### H17.3 Dois pedidos ao mesmo tempo não estouram o saldo

**Cartão.** Como cliente PJ, quero que dois pagamentos disparados juntos não gastem o mesmo dinheiro duas vezes, para o saldo nunca ficar negativo.

**Conversa.**

- SDD: **SDD-00**, seção 6.1 (transação com trava de conta).
- **RN-17.11** Dois pedidos na mesma conta são atendidos **em fila**; o segundo vê o saldo já descontado pelo primeiro. Fonte: SDD-00, seção 6.1.

**Confirmação.**

- **a. Dado** saldo de R$ 100,00, **quando** dois pagamentos de R$ 80,00 chegam juntos, **então** um é feito e o outro é recusado com "Saldo insuficiente"; o saldo final é R$ 20,00. (RN-17.11, RN-17.3)
- **b. Dado** dezenas de pedidos pequenos ao mesmo tempo, **quando** terminam, **então** o saldo final é igual ao inicial menos a soma dos aceitos, sem diferença de centavo. (RN-17.1)

### F17.2 · Rastro de tudo o que muda

#### H17.4 Provar quem fez o quê

**Cartão.** Como operador da retaguarda, quero ver quem fez cada mudança, quando e por quê, para investigar uma contestação com prova que ninguém alterou.

**Conversa.**

- SDD: **SDD-00**, seção 9 (trilha de auditoria; log técnico é outra coisa).
- **RN-17.7** vale aqui.
- **RN-17.12** A trilha registra o ator, a ação, o antes e o depois, o momento e a origem (canal e endereço). Nunca registra senha, token nem documento completo. Fonte: SDD-00, seção 9.2; LGPD art. 6º, necessidade (Lei 13.709/2018, texto do Planalto, consulta de 18/12/2026 feita no E15).
- **[aberto]** Por quanto tempo guardar a trilha (E15, RN-47, proposta de 5 anos, **verificar**).

**Confirmação.**

- **a. Dado** uma transferência feita por um usuário, **quando** o operador abre a trilha da conta, **então** vê quem pediu, quando, o valor e a chave do pedido, sem dado sensível. (RN-17.12)
- **b. Dado** qualquer registro da trilha, **quando** tento alterá-lo ou apagá-lo (pela API ou pelo banco com o papel do core), **então** o banco recusa. (RN-17.7)
- **c. Dado** a trilha de um parceiro, **quando** o operador de outro parceiro tenta abri-la, **então** não encontra nada. (RN-17.6)

### F17.3 · Regras do parceiro valem no core

#### H17.5 O limite que o parceiro definiu vale para todas as contas dele

**Cartão.** Como parceiro, quero definir o valor máximo por operação das contas dos meus clientes, para controlar meu risco sem depender de tela.

**Conversa.**

- SDD: **SDD-00**, seção 8 (configuração por parceiro; `limites.valorMaximoOperacaoCentavos`) e seção 6.3 (trava otimista na configuração).
- **RN-17.13** Operação acima do valor máximo do parceiro é recusada (`422 valor_acima_do_limite`). Isso **não é** alçada: alçada é por usuário (SDD-02). Fonte: SDD-00, R-20.
- **RN-17.14** Duas pessoas editando a configuração ao mesmo tempo: a segunda a salvar recebe aviso de conflito e escolhe recarregar. Fonte: SDD-00, seção 6.3.

**Confirmação.**

- **a. Dado** um parceiro com máximo de R$ 50.000,00 por operação, **quando** um cliente tenta pagar R$ 50.000,01, **então** é recusado com "Valor acima do limite" e nada é gravado. (RN-17.13)
- **b. Dado** dois parceiros com máximos diferentes, **quando** cada cliente opera, **então** vale o do **seu** parceiro. (RN-17.6)
- **c. Dado** duas edições simultâneas da configuração, **quando** a segunda salva, **então** vê o aviso de conflito e a primeira edição não é perdida. (RN-17.14)

### F17.4 · Parceiros, empresas e identidade

#### H17.6 Os clientes de um parceiro nunca aparecem para outro

**Cartão.** Como parceiro, quero que minhas empresas, contas e usuários nunca apareçam para outro parceiro, para proteger os meus clientes.

**Conversa.**

- SDD: **SDD-01** (modelo e isolamento) e **SDD-00**, seção 3.1 (isolamento automático por parceiro no banco).
- É a história de **H14.3** (E14) vista pelo core: a regra mora aqui, a tela mora lá.
- **RN-17.6** vale aqui.

**Confirmação.**

- **a. Dado** dois parceiros com empresas diferentes, **quando** uma consulta do parceiro A pede uma conta do parceiro B, **então** a resposta é "não encontrado", igual à de uma conta que não existe. (RN-17.6)
- **b. Dado** um erro no código que esqueça o filtro de parceiro, **quando** a consulta roda, **então** o banco, por si só, não devolve linha do outro parceiro. (RN-17.6; SDD-00, 3.1)
- **c. Dado** o mesmo CNPJ cadastrado nos dois parceiros, **quando** cada parceiro lista as empresas, **então** cada um vê só a sua. (RN-02 do E14)

#### H17.7 Uma identidade por pessoa, com vínculos por parceiro e conta

**Cartão.** Como cliente PJ que opera contas de mais de uma empresa, quero entrar com o mesmo CPF, senha e token, para não ter vários logins.

**Conversa.**

- SDD: **SDD-01** (identidade, credencial, vínculo, sessão).
- **RN-17.15** Uma pessoa = um CPF = uma credencial; ela tem **vínculos** a parceiros e contas, cada um com o seu tipo de acesso e a sua matriz. Fonte: Tide, Q14.5; RN-08 e RN-10 do E14.
- **RN-17.16** Trocar a senha vale para todos os vínculos. Fonte: Tide, Q14.5 (RN-28).
- **RN-17.17** O CPF é dado pessoal: aparece mascarado fora do cadastro. Fonte: LGPD art. 6º (necessidade); proposta do PM de máscara.

**Confirmação.**

- **a. Dado** um CPF com contas em dois parceiros, **quando** entro pelo domínio do parceiro A, **então** o core devolve só as contas do A. (RN-17.15)
- **b. Dado** que troquei a senha entrando por A, **quando** entro por B, **então** vale a senha nova. (RN-17.16)
- **c. Dado** um convite para um CPF que já existe em outro parceiro, **quando** o Master convida, **então** só nasce o vínculo novo e nenhum dado do outro vínculo aparece. (RN-17.15, RN-17.6)

**Complemento do critério c** (cartão P103-PO-AJUSTE-03-NOVO-VINCULO; referências: SDD-01 §3.7 e SDD-02, matriz e alçada por vínculo). Dois fluxos distintos, que não se misturam (ajuste do pedido 26 do Tide, mesmo cartão):

- **Fluxo 1 · Onboarding de acesso à conta PJ (v1):** quem concede o vínculo é **um operador autorizado da Sinergia, na retaguarda central** (back-office). O Master da empresa **não** concede vínculo neste fluxo.
- **Fluxo 2 · Convite fora desse onboarding:** vale a **regra existente do Master**, do critério c acima ("quando o Master convida"), **sem alteração**. É outro fluxo: essa permissão do Master **não se estende** ao onboarding de acesso à conta PJ.

Os pontos abaixo descrevem o Fluxo 1; as garantias de identidade, de não copiar e de não expor valem também no Fluxo 2, como já diz o critério c.

- **Três coisas distintas.** (1) **Identidade da pessoa:** o CPF, com credencial única; existe uma só. (2) **Vínculo com a conta PJ:** a autorização de uma pessoa operar uma conta específica. (3) **Poderes conferidos nesse vínculo:** a matriz de permissões e a alçada, que pertencem ao vínculo e não à pessoa (SDD-02).
- **CPF já cadastrado que recebe acesso a outra conta:** mantém-se a identidade e cria-se **só o vínculo autorizado**, com poderes próprios, definidos para aquela conta.
- **Não copiar permissões:** os poderes de outro vínculo da mesma pessoa não são herdados nem pré-preenchidos.
- **Não expor outros vínculos:** quem concede o acesso não vê contas, vínculos ou poderes da pessoa em outra conta ou outro parceiro (RN-17.6).
- **Sem vínculo, sem acesso:** pessoa cadastrada que não tem vínculo com a conta **não ganha acesso** pelo mero cadastro.
- **Quem administra e concede na v1:** os vínculos do onboarding de acesso à conta PJ são administrados e concedidos **por um operador autorizado da Sinergia, na retaguarda central**. Quem concede o vínculo no convite fora desse onboarding continua sendo o Master, pela regra existente.
- **Aceite documental:** para um CPF existente que recebe acesso a outra conta, nasce só o vínculo, com poderes próprios; nada é copiado nem exposto; sem vínculo, sem acesso.
- **Dúvida para o Tide (não fechada aqui):** a H17.7 **continua aberta** e este complemento não a encerra. Fica em aberto como o vínculo passará a ser administrado depois da v1 (hoje só a Sinergia). Recomendação: manter a Sinergia como única administradora até o desenho do SDD-02 estar aprovado, e só então avaliar abrir ao Master da empresa, com dupla aprovação.

#### H17.8 Parceiro ou empresa suspensos não operam

**Cartão.** Como operador da Sinergia, quero suspender um parceiro ou uma empresa, para impedir que operem sem apagar nada.

**Conversa.**

- SDD: **SDD-01** (estados) e **SDD-B1** (sessões).
- **RN-17.18** Parceiro suspenso: ninguém entra, todas as sessões caem, dado guardado e visível só na retaguarda. Empresa suspensa: o bloqueio vem **depois do login** (o CPF pode ter conta em outra empresa ativa). Fonte: Tide, Q14.11.

**Confirmação.**

- **a. Dado** um parceiro suspenso, **quando** qualquer pessoa tenta entrar, **então** o pedido é recusado e as sessões abertas caem. (RN-17.18)
- **b. Dado** uma empresa suspensa e uma outra empresa ativa do mesmo CPF, **quando** a pessoa entra, **então** só vê a empresa ativa e a suspensa não pode ser escolhida. (RN-17.18)
- **c. Dado** um parceiro suspenso, **quando** o operador da retaguarda abre as contas dele, **então** os dados estão lá, intactos. (RN-17.18)

### F17.5 · Permissão e alçada

#### H17.9 Sem permissão, o core recusa

**Cartão.** Como empresa, quero que ninguém sem permissão consiga executar uma operação nem por fora da tela, para a matriz de acessos valer de verdade.

**Conversa.**

- SDD: **SDD-02** (catálogo de permissões, `pode()`).
- É a história de **H14.11** e **H14.15** (E14) vista pelo core. O BFF confere primeiro e o core **confere de novo** nas escritas (X5; SDD-00, 2.2).
- **RN-17.19** Cada operação exige uma linha da matriz e uma caixa (consulta: Visualizar; ação: Incluir ou Alterar; aprovar: Aprovar). Sem a caixa, `403 sem_permissao`, nada gravado e a tentativa registrada. Fonte: RN-39 do E14.
- **RN-17.20** Quem não é Master só faz o que a matriz dele marcar. A conta tem sempre ao menos um Master. Fonte: RN-29 e RN-19 do E14.

**Confirmação.**

- **a. Dado** um Operador só com Visualizar em Transacional, **quando** um pedido de Pix chega ao core por fora do BFF, **então** é recusado como "sem permissão" e o saldo não muda. (RN-17.19)
- **b. Dado** a recusa, **quando** o operador abre a trilha de segurança da conta, **então** vê quem tentou, quando e qual operação. (RN-17.19, RN-17.7)
- **c. Dado** o único Master da conta, **quando** alguém tenta bloqueá-lo ou mudar o tipo dele, **então** o core recusa. (RN-17.20)

#### H17.10 Operação acima da alçada espera por quem pode aprovar

**Cartão.** Como aprovador, quero que o que passa da alçada de quem iniciou espere a minha aprovação, e que ninguém aprove o que ele mesmo iniciou, para manter a segregação de funções.

**Conversa.**

- SDD: **SDD-02** (alçada e segregação) e **SDD-04** (fila de aprovações).
- **RN-17.21** A **conta** define quantas aprovações cada faixa de valor exige; **cada usuário** tem o seu valor de alçada na conta. Fonte: Tide, Q14.4 (RN-20 do E14).
- **RN-17.22** Ninguém aprova o que iniciou, nem o Master. Fonte: RN-38 do E14 (segregação de funções).
- **RN-17.23** Os aprovadores de uma faixa aprovam **em paralelo**; a operação fica pendente até o último. Fonte: proposta do PM, coerente com D2 do E15. **[aberto]** para operações de clientes: o Tide decidiu em paralelo só para o workflow interno da Sinergia.

**Confirmação.**

- **a. Dado** um usuário com alçada de R$ 10.000,00, **quando** ele manda R$ 12.000,00, **então** a operação fica "Aguardando aprovação" e o saldo não muda. (RN-17.21)
- **b. Dado** a mesma operação, **quando** o próprio autor tenta aprová-la (pela tela ou por fora dela), **então** o core recusa. (RN-17.22)
- **c. Dado** uma faixa que exige duas aprovações, **quando** só uma chega, **então** a operação continua pendente e mostra quem falta. (RN-17.21)
- **d. Dado** a última aprovação feita, **quando** o core a registra, **então** a operação é executada **uma vez** (sem duplicar, RN-17.9) e o autor é avisado.

### F17.6 · Situação da conta e extrato

#### H17.11 A situação da conta diz o que ela pode fazer

**Cartão.** Como operador da retaguarda, quero marcar a conta como ativa, bloqueada ou encerrada, para controlar o que ela pode fazer.

**Conversa.**

- SDD: **SDD-03** (estados da conta). Este SDD define a lista final de estados e o que cada um bloqueia.
- **RN-17.4** vale aqui. **RN-17.24** Mudar a situação da conta exige motivo e vai para a trilha. Fonte: proposta do PM; SDD-00, seção 9.2.
- **[aberto]** Se bloqueio é só de saída (cliente ainda recebe) ou total. A resposta depende das regras de prevenção a fraude e a lavagem de dinheiro (**verificar**, Circular BCB 3.978/2020, consulta pendente).

**Confirmação.**

- **a. Dado** uma conta bloqueada, **quando** o cliente tenta enviar, **então** vê "Conta indisponível" e nada sai. (RN-17.4)
- **b. Dado** que o operador bloqueou a conta, **quando** abre a trilha, **então** vê o motivo, quem fez e quando. (RN-17.24)
- **c. Dado** a conta voltou a ativa, **quando** o cliente envia, **então** a operação é feita. (RN-17.4)

#### H17.12 Extrato certo, filtrável e sem lançamento repetido

**Cartão.** Como cliente PJ, quero filtrar o extrato por período, tipo e valor e rolar a lista sem ver lançamento repetido, para achar uma transação rápido.

**Conversa.**

- SDD: **SDD-03** (filtros, paginação, saldo visível). Telas: **E5**.
- **RN-17.25** A paginação é estável: lançamento que entra enquanto a pessoa rola não repete nem some. Fonte: proposta do PM; o SDD-03 define o mecanismo.
- **RN-17.26** O saldo mostrado no topo segue a regra de saldo visível por permissão (Q14.14, **[aberta]**). Fonte: E14.

**Confirmação.**

- **a. Dado** um extrato com 500 lançamentos, **quando** filtro por um período e rolo até o fim, **então** vejo cada lançamento do período **uma** vez, do mais recente ao mais antigo. (RN-17.25)
- **b. Dado** que um lançamento novo entrou enquanto eu rolava, **quando** carrego a página seguinte, **então** nenhum lançamento aparece duas vezes. (RN-17.25)
- **c. Dado** o extrato de outro parceiro com o mesmo valor e data, **quando** consulto o meu, **então** não vejo nada dele. (RN-17.6)

### F17.7 · Transferências e aprovações

#### H17.13 Transferir agora, agendar e aprovar

**Cartão.** Como cliente PJ, quero transferir na hora ou agendar, e ter o que passa da alçada aprovado por outra pessoa, para pagar fornecedores com controle.

**Conversa.**

- SDD: **SDD-04** (a escrever). Telas: **E7** e **E9**; regras de alçada: **H17.10**.
- **RN-17.27** Agendamento **não é lançamento**: só vira lançamento no dia, e só se ainda houver saldo e permissão. Fonte: SDD-00, seção 3.2 (lançamento futuro é do SDD-04).
- **RN-17.28** Regra de TED (horário, grade, devolução) segue o regulamento do arranjo: **verificar** na fonte oficial do Banco Central (consulta pendente em 18/12/2026).

**Confirmação.**

- **a. Dado** uma transferência agendada para amanhã, **quando** olho o saldo hoje, **então** ele não mudou e o item aparece em "agendados". (RN-17.27)
- **b. Dado** o dia do agendamento sem saldo, **quando** o core tenta executar, **então** o item fica "não executado" com o motivo e o cliente é avisado. (RN-17.27, RN-17.3)
- **c. Dado** uma transferência acima da alçada, **quando** o aprovador aprova, **então** ela é executada uma vez. (H17.10)

### F17.8 · Pix

#### H17.14 Pix enviado, recebido e devolvido no core

**Cartão.** Como cliente PJ, quero que o Pix que envio, recebo e devolvo seja liquidado na minha conta com o mesmo rigor de qualquer outra operação, para o saldo e o comprovante baterem.

**Conversa.**

- SDD: **SDD-05** (a escrever). Telas: **E6**; regras de produto: [`../pix-contrato.md`](../pix-contrato.md).
- **RN-17.29** Pix usa as mesmas garantias de H17.1 a H17.3 (centavos, duas pernas, idempotência, trava). Fonte: SDD-00.
- **RN-17.30** Devolução de Pix **só até o valor recebido**, e só dentro do prazo do Regulamento Pix. Prazo e regras: **verificar** (Regulamento Pix, Resolução BCB nº 1/2020 e alterações, consulta pendente em 18/12/2026).

**Confirmação.**

- **a. Dado** um Pix enviado de R$ 300,00, **quando** o core o liquida, **então** o extrato tem uma saída de R$ 300,00 com o identificador do Pix. (RN-17.29)
- **b. Dado** um Pix recebido de R$ 300,00, **quando** devolvo R$ 400,00, **então** o pedido é recusado: a devolução não pode passar do recebido. (RN-17.30)
- **c. Dado** o mesmo pedido de Pix repetido, **quando** chega ao core, **então** só uma saída é gravada. (RN-17.9)

## Fora do escopo

Telas (são dos épicos de cada área); BFF (E18); retaguarda (E19); cobrança, cartões e crédito no core (viram features aqui quando houver SDD); cheque especial. Pagamento de boleto e cobrança têm regras próprias a definir com o PO Pagamentos.

## Perguntas ao Tide

- **Q17.1.** O bloqueio da conta é só de saída ou total? (Proposta do PM: só de saída, até a regra de PLD/FT ser conferida.)
- **Q17.2.** Aprovação de operação de cliente por vários aprovadores é em paralelo, como no workflow interno? (Proposta do PM: sim, RN-17.23.)
