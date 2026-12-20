# Proposta de decisão · Estorno e ajuste com uma regra só (DOC-02)

**Situação:** proposta do arquiteto, **aguarda o aceite do Tide** · **Data:** 19/12/2026 · **Cartões:** P125-ARQ-ESTORNO-AJUSTE-PROPOSTA; revisão P128-ARQ-ESTORNO-AJUSTE-REVISAO (achados da revisão do PR 196) · **Épico:** CORE-AJUSTES-TIDE · **Origem:** parecer independente de 19/12, item DOC-02 · **Afeta:** [SDD-00 · Fundação](../sdd/SDD-00-fundacao.md), [SDD-B3 · BFF da retaguarda](../sdd/SDD-B3-bff-retaguarda.md), [SDD-08 · Workflow de aprovação](../sdd/SDD-08-workflow-aprovacao.md), [UML de ajuste e estorno](../uml/sequencia-ajuste-estorno.md); por consequência, citações em SDD-03, SDD-05 e SDD-07 (seção 6.5).

Este documento **não muda** nenhum SDD. Se o Tide aceitar, a seção 6 vira um cartão próprio, que copia os textos como estão aqui.

### O que mudou nesta revisão (P128)

A revisão do PR 196 achou dois furos. A recomendação continua a mesma (Opção A em dois degraus); mudam duas regras de detalhe.

1. **Quanto vale um estorno.** A versão anterior contava só o dinheiro que a operação original **pôs** em contas de cliente. No estorno de um ajuste a débito (tirou R$ 25.000,00 do cliente e pôs numa conta interna da Sinergia), essa conta dá zero: o estorno sairia na hora, sem aprovação, mesmo com o limite em zero. **Agora** o valor do estorno é o **maior** entre o que a operação tirou e o que pôs em contas de cliente. Ajuste a crédito, ajuste a débito e transferência entre clientes contam o valor certo, e a transferência não conta em dobro. Mudou em: garantias (seção 3), tabela da recomendação (seção 5), SDD-00 R-10a e testes T-13d a T-13f (6.1), SDD-08 teste T-52 (6.3).
2. **Solicitação reaberta depois de falhar por saldo.** A versão anterior usava uma marca fixa por solicitação (`solicitacao:{id}`) para garantir um lançamento só na aprovação. Como o core guarda para sempre os erros de negócio de uma marca (SDD-00 §6.2), a falta de saldo ficaria gravada: depois de repor o saldo e reabrir, aprovar devolveria o erro velho, e corrigir o valor daria `409 chave_em_uso`. **Agora** a marca vale **por rodada** de aprovação (`solicitacao:{id}:rodada:{n}`) e uma tentativa que falha **não** grava nada nessa marca: o motivo fica só na solicitação (`desatualizada`). Mudou em: garantias (seção 3), tabela da recomendação (seção 5), SDD-00 R-10b e teste T-13g (6.1), SDD-08 R-14 e testes T-50, T-51 e T-53 (6.3), UML (6.4).

---

## 1. O problema, em palavras simples

Na retaguarda, a Sinergia tem dois jeitos de mexer no saldo de um cliente:

- **Estorno:** desfaz uma operação que já aconteceu (por exemplo, uma transferência feita por engano). O sistema não apaga a operação: grava uma operação nova, com os mesmos valores e o sinal trocado.
- **Ajuste:** põe ou tira um valor da conta sem que exista uma operação para desfazer (por exemplo, uma diferença de migração). O dinheiro sai ou entra numa conta interna da Sinergia, para que nada "apareça do nada".

Os dois mexem em dinheiro de cliente. Por isso, a pergunta é sempre a mesma: **quem pode pedir, quem precisa aprovar e a partir de que valor.** Quatro documentos respondem de jeitos diferentes:

- o **SDD-00** quer um papel próprio, "operação financeira", e um segundo aprovador acima de um valor;
- o **SDD-B3** usa uma permissão (a caixa "F") dentro do perfil de operador, e manda para aprovação acima de R$ 10.000,00, com um tipo de solicitação que o SDD-08 não tem;
- o **SDD-08**, dono das aprovações, diz que ajuste e estorno **ficam fora da v1** e, quando entrarem, com outro nome de tipo;
- o **UML** desenha a aprovação, mas recomenda o contrário: na v1, **recusar** o que passa do valor.

Enquanto isso não fecha, quem implementa escolhe sozinho, e cada parte (tela, BFF, core) pode escolher diferente. O risco mais grave é **dinheiro lançado duas vezes**: um pedido que vira lançamento direto e também uma solicitação de aprovação, ou um ajuste feito para corrigir algo que outra pessoa já estornou.

---

## 2. As divergências, com o trecho de origem

| Id     | Tema                              | Trecho de origem                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ------ | --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **E1** | Quem pode pedir: papel ou caixa   | **SDD-00 D-09:** "ajuste e estorno pedem um papel próprio ("operação financeira"), e acima de um valor configurável passam pelo workflow de aprovação (X9) com um segundo aprovador." **SDD-B3 §2.4:** "Duas caixas novas, só na retaguarda: **E** Exportar (SDD-10 D-06) e **F** Operação financeira (SDD-00 D-09)" e, na linha de Gestão de contas, "F: ajuste, estorno, bloqueio e liberação de saldo". **SDD-03 §2.2:** "papel "operação financeira" (D-09 do SDD-00)". |
| **E2** | Aprovação acima de um valor na v1 | **SDD-B3 DR-08:** "acima de R$ 10.000,00 (`1000000` centavos, configurável) abre solicitação num tipo novo do SDD-08 `conta.ajuste` com um aprovador do papel `diretor_operacional`." **SDD-B3 §2.4**, coluna Workflow: "Ajuste, estorno, bloqueio e liberação de saldo · contas › F · … · acima do valor de DR-08". **SDD-08 §1**, fora do escopo: "Abertura de conta, ajuste e estorno pelo workflow · fora da v1; ver D-09".                                             |
| **E3** | Nome do tipo de solicitação       | **SDD-B3 DR-08:** "um tipo novo do SDD-08 `conta.ajuste`". **SDD-08 D-09:** "ajuste e estorno acima de um valor configurável entram como tipos `financeiro.*` num cartão próprio, porque mexem em saldo e precisam das travas de conta do SDD-00." O estorno não tem tipo em nenhum dos dois.                                                                                                                                                                               |
| **E4** | Quem aprova                       | **SDD-00 D-09:** "com um segundo aprovador" (sem dizer qual papel). **SDD-B3 DR-08:** "um aprovador do papel `diretor_operacional`". **SDD-08:** nenhum fluxo para ajuste ou estorno na tabela de fluxos (§3.4).                                                                                                                                                                                                                                                            |
| **E5** | O que o UML desenha e recomenda   | **UML §5:** "abaixo do valor, segue direto como nas seções 2 e 3; acima, o BFF abre uma solicitação e o **core** efetiva ao aprovar", com "tipo conta.ajuste ou financeiro.\*". **UML D5:** "v1 sem workflow para ajuste e estorno, com o BFF recusando acima do valor (`422 valor_acima_do_limite`) até o cartão do workflow financeiro existir". **UML §5**, nota: "se faltar saldo na hora da aprovação, a solicitação fica recusada com 422 guardado".                  |
| **E6** | Bloqueio e liberação junto        | **SDD-B3 §2.4** põe "Ajuste, estorno, bloqueio e liberação de saldo" na mesma linha, com aprovação "acima do valor de DR-08". **SDD-03 D3-04:** "só o papel "operação financeira" da retaguarda (D-09) bloqueia e libera, **sem workflow** (ordem judicial tem prazo curto)".                                                                                                                                                                                               |
| **E7** | Ajuste em produção                | **E19 RN-19.23:** "O ajuste só existe em ambiente de **demonstração**; em produção é substituído por estorno com motivo e aprovação." **SDD-00 R-10:** "Estorno (e ajuste a débito) que passaria do disponível da conta de cliente é recusado (`422 saldo_insuficiente`); a retaguarda resolve com ajuste." **SDD-B3 TR-48** trata ajuste como ação normal da caixa F. (Também apontado no UC-06, Div-1.)                                                                   |

Ficam **fora** desta proposta as outras dúvidas do UML (D1 formato da resposta, D2 rota pela conta, D3 e D4 motivo, D6 lista do que não se estorna, D8 disponível): não mudam quem pede nem quem aprova. A D7 (quem gera a chave de repetição) **já foi fechada** pelo SDD-00 §6.2 ("a **tela** gera, em todos os fronts … uma chave UUID v4 por intenção"); esta proposta a usa como está.

---

## 3. O que vale em qualquer opção (as garantias)

Estas regras já estão espalhadas nos SDDs ou decorrem deles. Valem para A, B e C e entram nos textos da seção 6.

1. **Quem pede é a pessoa com a caixa F** em Gestão de contas, com motivo e reautenticação de até 10 minutos (SDD-B3 §2.4, RT-05). Não existe papel separado "operação financeira": a caixa F **é** essa permissão.
2. **Quem pede nunca aprova** o próprio pedido (SDD-08 R-08, `422 aprovar_propria`).
3. **Ajuste e estorno nunca geram segundo lançamento.** Na prática:
   - **Mesmo pedido, mesmo resultado.** A tela gera uma chave por clique em Confirmar e reenvia a mesma em toda nova tentativa (SDD-00 §6.2). Repetir devolve o resultado guardado, seja ele o lançamento feito, a recusa ou a solicitação aberta. Nunca um segundo.
   - **Um pedido vai por um caminho só.** O **core** decide, pelo valor, se efetiva na hora ou se abre solicitação. A tela e o BFF não decidem isso; se decidissem, uma tela desatualizada poderia lançar direto algo que devia esperar aprovação.
   - **A aprovação efetiva uma vez.** Ao aprovar, o core lança com uma chave derivada da solicitação **e da rodada** (`solicitacao:{id}:rodada:{n}`). Aprovar de novo, ou a rede repetir, devolve o mesmo lançamento. Se a tentativa falha (falta saldo, operação já estornada, conta bloqueada), **nada** fica guardado nessa chave: o motivo fica só na solicitação, que vai para `desatualizada`. Assim, quando a solicitação é reaberta (SDD-08 R-12), a rodada nova tem chave nova e pode ser aprovada, com o mesmo valor ou com valor corrigido.
   - **Uma operação se estorna uma vez.** Já garantido pelo SDD-00 (R-10, `409 ja_estornada`). Enquanto houver uma solicitação de estorno aberta para a operação O, outro pedido de estorno de O, direto ou por solicitação, é recusado (`409 solicitacao_aberta_no_alvo`, SDD-08 R-03).
   - **Um pedido grande de ajuste por conta.** Enquanto houver uma solicitação de ajuste aberta numa conta, outra na mesma conta é recusada com o número da aberta (SDD-08 R-03). Ajustes pequenos continuam livres.
   - **Ajuste não desfaz operação.** Se existe uma operação a desfazer, o caminho é o estorno. Ajuste só serve para diferença sem operação de origem, ou quando o estorno é recusado por saldo (SDD-00 R-10). A tela mostra os estornos e solicitações abertas da conta antes de confirmar um ajuste.
4. **Se a aprovação chega e já não dá para efetivar** (falta saldo, a operação já foi estornada, a conta foi bloqueada), nada é lançado e a solicitação fica `desatualizada`, com o motivo. É o comportamento padrão do SDD-08 (R-14), **não** "recusada com 422", como diz a nota do UML §5.
5. **Bloqueio e liberação de saldo** não passam por aprovação (SDD-03 D3-04: ordem judicial tem prazo). Usam a mesma caixa F, mas saem da linha de aprovação do SDD-B3.

---

## 4. As opções

### Opção A · Aprovação acima do valor desde a v1

- **Como fica:** até R$ 10.000,00 o pedido é efetivado na hora. Acima disso o core abre uma solicitação, um diretor operacional (que não seja quem pediu) aprova, e o core efetiva sozinho na aprovação. Os tipos de solicitação são `financeiro.ajuste` e `financeiro.estorno`, no SDD-08.
- **O que muda para a operação:** fluxo completo desde o começo, como descrito no caso de uso UC-06 (fluxo A1). O operador nunca fica sem saída para um valor grande.
- **Risco:** a primeira entrega da retaguarda fica presa ao workflow do SDD-08 estar pronto e ao aplicador financeiro, a parte mais delicada (trava de conta e saldo dentro da aprovação). Se atrasar, atrasa também ajuste e estorno pequenos, que não precisam de aprovação.
- **Esforço:** **alto.** Dois tipos novos no SDD-08 com aplicador, conferência de valor no core, fila de aprovação na tela, testes de concorrência entre aprovação e lançamento direto.

### Opção B · v1 sem aprovação, com teto (o que o UML recomenda)

- **Como fica:** até R$ 10.000,00 o pedido é efetivado na hora; acima disso é **recusado** ("Valor acima do limite. Peça a um diretor."). Não existe solicitação.
- **O que muda para a operação:** valor grande não tem caminho dentro do sistema; fica para um procedimento fora dele até a aprovação existir.
- **Risco:** a saída mais fácil para um valor grande é **fracionar** (três ajustes de R$ 9.000,00). Isso derruba o controle que o teto devia dar, e a trilha mostra três pedidos legítimos. O teto seria por pedido, não por dia. Para o estorno nem há saída: uma transferência de R$ 25.000,00 não se estorna em partes.
- **Esforço:** **baixo.** Só a conferência do teto no core e a mensagem na tela.

### Opção C · Aprovação para todo ajuste e estorno

- **Como fica:** todo pedido, de qualquer valor, abre solicitação e espera um diretor operacional. É o espírito do E19 RN-19.23.
- **O que muda para a operação:** a tarifa de R$ 89,90 cobrada duas vezes (exemplo do UC-06) espera um diretor como um estorno de R$ 25.000,00. A fila cresce com pedidos pequenos, e o cliente espera mais.
- **Risco:** a fila enche e o aprovador passa a aprovar sem olhar, o que derruba o controle de outro jeito. Também depende de o workflow estar pronto.
- **Esforço:** **médio-alto.** O mesmo maquinário da Opção A, sem a regra do valor.

| Critério                      | A · aprovação acima do valor | B · teto sem aprovação     | C · aprovação sempre |
| ----------------------------- | ---------------------------- | -------------------------- | -------------------- |
| Valor grande tem caminho?     | sim                          | não (fica fora do sistema) | sim                  |
| Pedido pequeno é rápido?      | sim                          | sim                        | não                  |
| Risco de fracionar            | baixo (soma diária, seção 5) | **alto**                   | nenhum               |
| Depende do workflow do SDD-08 | sim, só para o valor grande  | não                        | sim, para tudo       |
| Esforço                       | alto                         | baixo                      | médio-alto           |

---

## 5. Recomendação

**Opção A como regra única, entregue em dois degraus.** Ela é a única que fecha ao mesmo tempo o SDD-00 D-09, o SDD-B3 DR-08, o SDD-08 D-09 e o caso de uso UC-06.

1. **Degrau 1 (entra com o BFF da retaguarda):** ajuste e estorno com caixa F, efetivados na hora até o valor de aprovação. Acima do valor, o **core** recusa com `422 aprovacao_necessaria` ("Este valor precisa de aprovação. A aprovação ainda não está disponível."). Isso é a Opção B, mas como **etapa temporária**, com data para acabar, e não como regra.
2. **Degrau 2 (cartão próprio do workflow financeiro, como o SDD-08 D-09 já prevê):** em vez de recusar, o core abre a solicitação `financeiro.ajuste` ou `financeiro.estorno`. Só muda a resposta acima do valor; nada abaixo dele muda.

**A regra, em uma frase:** quem tem a caixa F pede; até o valor de aprovação, o core lança na hora; acima, o core abre uma solicitação, um diretor operacional que não seja quem pediu aprova, e o core lança uma única vez na aprovação.

Pontos que a recomendação fixa:

| Ponto                    | Proposta                                                                                                                                                                                                                                                                                                                                                                |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Quem pede                | operador da Sinergia com `contas › F` (SDD-B3). Não há papel "operação financeira" separado.                                                                                                                                                                                                                                                                            |
| Quem aprova              | um membro ativo do papel `diretor_operacional` (já existe na semente do SDD-08), diferente de quem pediu. Uma caixinha só.                                                                                                                                                                                                                                              |
| Reprovação               | volta para quem pediu, que corrige e reabre ou cancela (SDD-08 R-11, R-12). Papel responsável pela reprovação: `diretor_operacional`.                                                                                                                                                                                                                                   |
| Valor de aprovação       | R$ 10.000,00 (`1000000` centavos), configurável por parceiro na configuração (SDD-00 §8). Vale "acima de": R$ 10.000,00 exatos não pedem aprovação.                                                                                                                                                                                                                     |
| Valor que conta          | no ajuste, o valor pedido (a crédito ou a débito). No estorno, o **maior** entre o total que a operação original debitou e o total que ela creditou em contas de cliente. Ajuste a débito de R$ 25.000,00: vale R$ 25.000,00. Transferência de R$ 25.000,00 entre dois clientes: vale R$ 25.000,00, não o dobro. Com o limite em zero, todo estorno vai para aprovação. |
| Contra o fracionamento   | no degrau 2, a conta soma os ajustes efetivados na hora no mesmo dia (horário de Brasília) e na mesma conta, mais o pedido novo; se passar do valor, o novo vai para aprovação. No degrau 1, a mesma soma faz o core recusar. Estorno não soma (cada operação se estorna uma vez só).                                                                                   |
| Nome dos tipos           | `financeiro.ajuste` e `financeiro.estorno` (segue o SDD-08, dono do workflow). `conta.ajuste` deixa de existir.                                                                                                                                                                                                                                                         |
| Alvo da solicitação      | `conta:{conta}:ajuste` e `operacao:{operacao}:estorno`. Uma aberta por alvo (SDD-08 R-03).                                                                                                                                                                                                                                                                              |
| Conferência na aprovação | não usa a versão da conta (ela muda a cada lançamento e deixaria toda solicitação desatualizada). Confere de novo: conta ativa, saldo disponível, operação ainda não estornada. Se falhar, `desatualizada` (garantia 4), sem guardar nada na chave da rodada.                                                                                                           |
| Chave da aprovação       | `solicitacao:{id}:rodada:{n}`, uma por rodada. Só o lançamento feito fica guardado nela; a falha não. Reabrir (SDD-08 R-12) cria a rodada seguinte e, com ela, uma chave nova: aprovar depois de repor o saldo funciona, e corrigir o valor não dá `409 chave_em_uso`.                                                                                                  |
| Ajuste em produção (E7)  | **sim**, como exceção auditada: caixa F, motivo, reautenticação, aprovação acima do valor. RN-19.23 do E19 muda (é do PM; a mudança vai como pedido ao PM, seção 6.5).                                                                                                                                                                                                  |
| Bloqueio e liberação     | sem aprovação, com a caixa F (SDD-03 D3-04).                                                                                                                                                                                                                                                                                                                            |

**Por que não B ou C.** A B deixa o valor grande sem caminho e convida a fracionar. A C põe na fila o que não precisa de fila. A A, entregue em degraus, tem o custo da B no começo e chega ao controle completo sem refazer nada: o degrau 2 só troca a resposta acima do valor.

**Como reverter.** Se o Tide quiser a C depois, basta pôr o valor de aprovação em zero na configuração do parceiro: o mesmo maquinário passa a mandar tudo para aprovação. Se quiser a B de forma permanente, o degrau 2 não é feito e a recusa fica.

---

## 6. Mudanças exatas, por arquivo

Textos para o cartão de documentação copiar. "Trocar" significa substituir o trecho citado inteiro.

### 6.1 SDD-00 · Fundação

1. **§2.3, tabela "Operações desta fundação e a caixa da matriz", linhas de `POST /core/v1/admin/ajustes` e `POST /core/v1/admin/estornos`.** Trocar "Operador da Sinergia; papel: ver [aberto] D-09" e "Operador da Sinergia; papel: D-09" por: "Operador da Sinergia com `contas › F` (SDD-B3 §2.4); acima do valor de aprovação, abre solicitação (D-09)".
2. **§5, regra nova R-10a**, depois da R-10:
   > **R-10a.** Ajuste e estorno pela retaguarda conferem o valor no core, nunca só no BFF. O valor é: no ajuste, o pedido somado aos ajustes efetivados na hora na mesma conta no mesmo dia (horário de Brasília); no estorno, o **maior** entre a soma dos débitos e a soma dos créditos que a operação original lançou em contas de cliente (`natureza = 'cliente'`; os lançamentos em contas internas não entram). Assim o estorno de um ajuste a débito vale o débito, e o de uma transferência entre clientes vale o valor transferido uma vez só. Se o valor passar de `aprovacao.financeiroAcimaDeCentavos` da configuração do parceiro (padrão `1000000`), ou se esse limite for zero, nada é lançado: até existir o tipo `financeiro.*` no SDD-08, a resposta é `422 aprovacao_necessaria`; depois, `202` com a solicitação aberta (SDD-08). Um pedido segue um caminho só, e a chave de repetição guarda o resultado (lançamento, recusa ou solicitação).
3. **§5, regra nova R-10b:**
   > **R-10b.** Estorno de uma operação com solicitação `financeiro.estorno` aberta é recusado (`409 solicitacao_aberta_no_alvo`). O lançamento feito na aprovação usa a chave interna `solicitacao:{id}:rodada:{n}` no escopo da rota (`admin.ajustes.criar` ou `admin.estornos.criar`). Essa chave é uma **exceção** ao §6.2: só o lançamento feito é guardado nela; um erro de negócio (`409`, `422`) **não** é guardado, porque o resultado da tentativa já fica na solicitação (`desatualizada` com o motivo, SDD-08 R-14). Cada rodada (SDD-08 R-12) tem chave própria, então a reabertura com o mesmo conteúdo ou com valor corrigido nunca encontra resposta antiga nem dá `409 chave_em_uso`.
4. **§7.2, catálogo de erros:** incluir `422 aprovacao_necessaria`, mensagem "Este valor precisa de aprovação.", causa R-10a, e `409 solicitacao_aberta_no_alvo` (vindo do SDD-08) na lista de erros de `admin/ajustes` e `admin/estornos` em §4.2.
5. **§8, configuração do parceiro:** campo novo `aprovacao.financeiroAcimaDeCentavos`, inteiro ≥ 0, padrão `1000000`. Zero manda tudo para aprovação.
6. **§11, testes novos (grupo "Lançamentos e partidas dobradas"):**
   - **T-13a.** Dado o valor de aprovação de 1.000.000 e um ajuste de 1.000.001, quando efetiva, então `422 aprovacao_necessaria` e nenhum lançamento.
   - **T-13b.** Dado dois ajustes de 600.000 na mesma conta no mesmo dia, quando o segundo chega, então `422 aprovacao_necessaria`.
   - **T-13c.** Dado a mesma chave K num ajuste acima do valor, quando repete, então a mesma resposta e nenhuma solicitação ou lançamento novo.
   - **T-13d.** Dado o valor de aprovação de 1.000.000 e um ajuste a débito de 2.500.000 já efetivado (débito no cliente, crédito na conta interna), quando se pede o estorno dele, então o valor conferido é 2.500.000, a resposta é `422 aprovacao_necessaria` e nada é lançado.
   - **T-13e.** Dado o valor de aprovação em zero e o mesmo ajuste a débito de 2.500.000, quando se pede o estorno, então `422 aprovacao_necessaria` (degrau 1) e nada é lançado.
   - **T-13f.** Dado o valor de aprovação de 1.000.000 e uma transferência de 600.000 entre dois clientes, quando se pede o estorno, então o valor conferido é 600.000 (não 1.200.000) e o estorno é efetivado na hora.
   - **T-13g.** Dado uma aplicação com a chave `solicitacao:{id}:rodada:1` que falhou por `saldo_insuficiente`, quando se procura a chave, então ela não existe (nenhum erro guardado).
7. **§12, D-09.** Trocar "[aberto]" e a recomendação por: "**[decidido, Tide, data do aceite]** Quem pede é o operador com `contas › F` (SDD-B3); não há papel próprio. Acima do valor de aprovação, solicitação `financeiro.ajuste` ou `financeiro.estorno` (SDD-08) com um aprovador do papel `diretor_operacional`. Até o tipo existir, o core recusa (R-10a). Ver `decisoes/estorno-ajuste-regra-unica.md`."

### 6.2 SDD-B3 · BFF da retaguarda

1. **§2.4, tabela de ações.** Trocar a linha "Ajuste, estorno, bloqueio e liberação de saldo · contas › F · sim · **sim** · acima do valor de DR-08" por duas linhas:
   - "Ajuste e estorno · contas › F · sim · **sim** · acima do valor de aprovação, decidido pelo core (DR-08)"
   - "Bloqueio e liberação de saldo · contas › F · sim · **sim** · não (SDD-03 D3-04)"
2. **§4.5.4, rotas `POST /api/contas/{conta}/ajustes` e `/estornos`.** Acrescentar à coluna Core: "o core decide se efetiva (`201`) ou abre solicitação (`202`); o BFF **não** confere o valor e repassa a resposta."
3. **§7.2, linha dos erros 422 repassados do core:** incluir `aprovacao_necessaria` e `solicitacao_aberta_no_alvo`.
4. **§9, grupo "Onboarding, contas e lote", teste novo TR-49a:** "Dado um ajuste acima do valor de aprovação, quando o BFF repassa, então devolve a resposta do core (`422 aprovacao_necessaria` no degrau 1; `202` com o número da solicitação no degrau 2) sem chamar o core de novo."
5. **§11, DR-08.** Trocar "[aberto]" e a recomendação por: "**[decidido, Tide, data do aceite]** Caixa `F` para pedir. Acima de R$ 10.000,00 (configurável por parceiro, SDD-00 R-10a), o core abre `financeiro.ajuste` ou `financeiro.estorno` (SDD-08), com um aprovador do papel `diretor_operacional`. O tipo `conta.ajuste` não existe. Ver `decisoes/estorno-ajuste-regra-unica.md`."

### 6.3 SDD-08 · Workflow de aprovação

1. **§1, tabela "fica fora".** Trocar "Abertura de conta, ajuste e estorno pelo workflow · fora da v1; ver D-09" por "Abertura de conta pelo workflow · fora da v1; ver D-09". Ajuste e estorno passam a "entra, no degrau 2 (cartão próprio do workflow financeiro)".
2. **§3.3, catálogo de tipos:** dois tipos novos.
   - `financeiro.ajuste` · origem `retaguarda` · alvo `conta:{conta}:ajuste` · conteúdo `{ conta, tipo, valorCentavos, motivo }` (o `ajusteCoreSchema`) · aplicador: o mesmo serviço de `POST /core/v1/admin/ajustes`.
   - `financeiro.estorno` · origem `retaguarda` · alvo `operacao:{operacao}:estorno` · conteúdo `{ operacao, motivo }` (o `estornoCoreSchema`) · aplicador: o mesmo serviço de `POST /core/v1/admin/estornos`.
3. **§3.4, fluxos iniciais:** linha nova "`financeiro.ajuste`, `financeiro.estorno` · solicitante: quem tem `contas › F` (ver R-05a) · caixinha: `diretor_operacional` · responsável pela reprovação: `diretor_operacional`".
4. **§5, regra nova R-05a:** "Nos tipos `financeiro.*`, a solicitação **não** é aberta por rota de solicitação: o core a abre dentro de `POST /core/v1/admin/ajustes` ou `/estornos` quando o valor passa do limite (SDD-00 R-10a). Quem abre é conferido pela caixa `contas › F` (SDD-B3 RT-14), não por papel solicitante. `POST /solicitacoes` com tipo `financeiro.*` responde `404 tipo_inexistente`, como tipo desconhecido."
5. **§5, R-14, acréscimo:** "Nos tipos `financeiro.*`, não há `versao_base_alvo`: a conferência é conta ativa, saldo disponível e operação ainda não estornada, feitas pelo próprio aplicador. Se falhar, `desatualizada` com o motivo do core (ex.: "Saldo insuficiente na aprovação"), e a chave da rodada fica sem nada guardado (SDD-00 R-10b). O lançamento usa a chave `solicitacao:{id}:rodada:{n}`; a reabertura (R-12) cria a rodada seguinte e, com ela, chave nova."
6. **§5, R-15, acréscimo:** "Exceção: `POST /core/v1/admin/ajustes` e `/estornos` continuam em `rotasCoreV1`, porque abaixo do valor efetivam direto. O teste da R-15 lista as duas como permitidas."
7. **§9, testes novos (grupo "Um por alvo, versões e aplicação"):**
   - **T-49.** Dado um `financeiro.estorno` pendente para a operação O, quando outro operador pede estorno de O pela rota direta, então `409 solicitacao_aberta_no_alvo` e nada lançado.
   - **T-50.** Dado um `financeiro.ajuste` a débito aprovado quando a conta já não tem disponível, quando a última caixinha é aprovada, então `desatualizada`, nenhum lançamento, trilha com o motivo e nada guardado na chave `solicitacao:{id}:rodada:1`.
   - **T-51.** Dado um `financeiro.ajuste` aprovado, quando a mesma decisão chega de novo pela rede, então a mesma resposta e um só par de lançamentos.
   - **T-52.** Dado um ajuste a débito de 2.500.000 efetivado e o valor de aprovação de 1.000.000, quando se pede o estorno dele, então `202` com um `financeiro.estorno` aberto e nada lançado até a aprovação.
   - **T-53.** Dado o `financeiro.ajuste` do T-50 em `desatualizada` por falta de saldo, quando o saldo é reposto, a solicitação é reaberta (rodada 2) com o mesmo valor e aprovada, então o ajuste é lançado uma vez com a chave `solicitacao:{id}:rodada:2` e a solicitação fica `aprovada`. Variante: reaberta com o valor corrigido, a aprovação também lança e nunca devolve `409 chave_em_uso`.
8. **§11, D-09.** Trocar a recomendação por: "**[decidido, Tide, data do aceite]** Abertura de conta sem workflow na v1. Ajuste e estorno acima do valor de aprovação entram como `financeiro.ajuste` e `financeiro.estorno` (3.3, R-05a), em cartão próprio. Ver `decisoes/estorno-ajuste-regra-unica.md`."

### 6.4 UML · sequência de ajuste e estorno

1. **Seções 2 e 3:** tirar as notas "DÚVIDA D5" do BFF. Pôr no core, antes da transação: "Core confere o valor (R-10a): acima do limite, segue a seção 5".
2. **Seção 5, título:** "Acima do valor de aprovação: workflow (decidido)". Trocar a legenda inteira por: "O core confere o valor. Degrau 1: `422 aprovacao_necessaria`. Degrau 2: abre `financeiro.ajuste` ou `financeiro.estorno` e efetiva ao aprovar, com a chave `solicitacao:{id}:rodada:{n}`. No estorno, o valor conferido é o maior entre o que a operação original debitou e creditou em contas de cliente. Origem: decisão `decisoes/estorno-ajuste-regra-unica.md`; SDD-00 R-10a e R-10b; SDD-08 R-03, R-05a, R-14."
3. **Seção 5, diagrama:**
   - trocar `alt V até o valor de alçada` (no BFF) por uma decisão no **Core**: o BFF sempre chama `POST /core/v1/admin/ajustes` ou `/estornos`, e o core escolhe;
   - trocar "tipo conta.ajuste ou financeiro.\*" por "tipo financeiro.ajuste ou financeiro.estorno";
   - trocar "chave derivada da solicitação" por "chave solicitacao:{id}:rodada:{n}";
   - trocar a nota "se faltar saldo na hora da aprovação, a solicitação fica recusada com 422 guardado" por "se faltar saldo, a operação já tiver sido estornada ou a conta estiver bloqueada, nada é lançado, nada é guardado na chave da rodada e a solicitação fica desatualizada com o motivo (SDD-08 R-14); reaberta, a rodada seguinte usa chave nova (SDD-00 R-10b)";
   - acrescentar um ramo "degrau 1: `422 aprovacao_necessaria`, nada gravado além da chave".
4. **Seção 7, linha D5:** trocar a recomendação por "**Decidido** (`decisoes/estorno-ajuste-regra-unica.md`): Opção A em dois degraus."
5. **Seção 8, Backend (core):** acrescentar "conferência do valor e da soma do dia; no estorno, o maior entre débitos e créditos em contas de cliente (R-10a); chave por rodada sem guardar falha (R-10b); bloqueio de estorno com solicitação aberta (R-10b)". **Backend (BFF):** acrescentar "não confere valor; repassa `201`, `202` ou `422 aprovacao_necessaria`". **Front:** acrescentar "mostra 'Enviado para aprovação' com o número; antes de confirmar um ajuste, mostra os estornos e solicitações abertas da conta".

### 6.5 Citações em outros documentos (mesmo cartão)

- **SDD-03 §2.2** (linhas "Bloquear, desbloquear ou encerrar", "Bloquear e liberar saldo", "Isentar tarifa") e **D3-04**: trocar "papel "operação financeira" (D-09 do SDD-00)" por "caixa `contas › F` (SDD-B3 §2.4)".
- **SDD-05 D5-03** e **SDD-07 §2.3** ("papel "operação financeira""): mesma troca.
- **E19 RN-19.23** (documento do PM, não do arquiteto): pedido ao PM para trocar por "O ajuste existe em produção como exceção: caixa F, motivo, reautenticação e aprovação acima do valor (decisão DOC-02)."
- **UC-06** Div-1, Div-2 e Div-3 e D-06.1 e D-06.2: marcar como resolvidas por esta decisão (documento do PO).

---

## 7. Quem precisa mudar o quê

| Quem                        | Degrau 1                                                                                                                                                    | Degrau 2                                                                                                                           |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Core (backend)              | conferência do valor (no estorno, o maior entre débitos e créditos em contas de cliente) e da soma do dia; `422 aprovacao_necessaria`; testes T-13a a T-13f | tipos `financeiro.*` com aplicador; `202` com a solicitação; chave por rodada sem guardar falha (R-10b, T-13g); testes T-49 a T-53 |
| BFF da retaguarda (backend) | repassar `422 aprovacao_necessaria` e `409 solicitacao_aberta_no_alvo`; não conferir valor                                                                  | repassar `202`                                                                                                                     |
| Front da retaguarda         | mensagem do limite; estornos e solicitações abertas antes do ajuste                                                                                         | "Enviado para aprovação"; ajuste e estorno na caixa de entrada de aprovações                                                       |
| Contratos (arquiteto)       | códigos de erro novos; campo `aprovacao.financeiroAcimaDeCentavos` na configuração                                                                          | resposta `202` das duas rotas; schemas de conteúdo dos tipos `financeiro.*`                                                        |
| IB web e app                | nada                                                                                                                                                        | nada                                                                                                                               |

---

## 8. Perguntas ao Tide

1. Aceita a **Opção A em dois degraus** como regra única para ajuste e estorno?
2. O valor de aprovação de **R$ 10.000,00 por parceiro**, somando os ajustes do dia na mesma conta, está bom?
3. Ajuste **vale em produção** como exceção auditada (muda a RN-19.23 do E19)?
4. Um só aprovador (`diretor_operacional`) basta, ou estorno acima de um segundo valor pede dois?
5. **Dúvida (revisão P128):** no estorno, o valor conferido é o maior lado em contas de cliente. Se a tarifa for lançada na mesma operação, numa transferência de R$ 9.995,00 com tarifa de R$ 10,00 o lado que sai do cliente soma R$ 10.005,00 e o estorno vai para aprovação, embora a transferência em si esteja abaixo do limite. Está bom assim (mais seguro), ou a tarifa deve ficar fora da conta?
