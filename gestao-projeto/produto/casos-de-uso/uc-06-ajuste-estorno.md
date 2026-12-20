# UC-06 · Ajuste e estorno pela Retaguarda

Escrito para o Tide, sem termo técnico. Épico de origem: **CORE-NEG** (E19 Retaguarda, história H19.6). SDDs de origem: **SDD-00** (fundação do core: lançamentos, estorno, ajuste) e **SDD-B3** (retaguarda: permissões, reautenticação, aprovação). Última consulta às fontes: 19/12/2026.

## 1. O caso de uso

| Campo               | Conteúdo                                                                                                                                                                                                                       |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Código**          | UC-06                                                                                                                                                                                                                          |
| **Ator principal**  | Operador da Sinergia com a caixa **Fazer** (`F`) na área Gestão de contas.                                                                                                                                                     |
| **Atores de apoio** | Aprovador (papel "diretor operacional"), só quando o valor passa do limite; o cliente PJ, que vê o resultado no extrato do IB.                                                                                                 |
| **Objetivo**        | Corrigir o saldo ou desfazer uma operação já efetivada, sem apagar nada do histórico: toda correção é um **novo lançamento** com motivo, quem fez e quem aprovou.                                                              |
| **Pré-condições**   | 1) Operador logado na Retaguarda e com a caixa `F`. 2) Conta existente e ativa. 3) Para estorno: operação original efetivada e ainda não estornada. 4) Login confirmado nos últimos 10 minutos (senão o sistema pede de novo). |
| **Pós-condição**    | O extrato do cliente mostra o lançamento de ajuste ou estorno com o motivo; a soma dos saldos do parceiro continua zerada; a trilha de auditoria guarda o registro.                                                            |
| **Limite do caso**  | O estorno existe só na Retaguarda na v1 (não há tela de estorno no IB). Devolução de Pix pelo cliente é outro caso (SDD-05).                                                                                                   |

### Fluxo principal (estorno de uma operação)

1. O operador abre **Gestão de contas** e escolhe a conta do cliente.
2. Abre o extrato e seleciona a operação a desfazer (ou escolhe "Ajuste" para corrigir saldo sem operação de origem).
3. O sistema mostra um resumo: valor, data, quem fez e o efeito do estorno no saldo.
4. O operador escolhe a **categoria do motivo**, escreve o **motivo** (texto obrigatório) e, se houver, o número do chamado.
5. O operador confirma. O sistema pede **reautenticação** (segundo fator) se o login tiver mais de 10 minutos.
6. O sistema confere as regras: operação ainda não estornada, não é um estorno, saldo suficiente, valor dentro do limite.
7. Valor **até** o limite de aprovação (sugestão R$ 10.000,00): o sistema efetiva na hora, grava o lançamento contrário e a trilha, e mostra "Estorno efetivado".
8. Saldo e extrato do cliente já refletem o lançamento. Fim.

### Fluxos alternativos

- **A1. Valor acima do limite.** No passo 7 o sistema não efetiva: abre uma **solicitação de aprovação** e mostra "Enviado para aprovação". Um aprovador **diferente** de quem pediu analisa; ao aprovar, o sistema efetiva sozinho e avisa o solicitante; ao recusar, nada muda e o motivo da recusa fica registrado.
- **A2. Ajuste sem operação de origem.** Crédito ou débito manual para corrigir diferença de conciliação. Segue os passos 3 a 8; a contrapartida é a conta interna de ajustes do parceiro.
- **A3. Estorno que deixaria a conta negativa.** O sistema recusa. A saída é um ajuste a crédito antes, ou outra recomposição decidida pela Retaguarda (SDD-00 R-10).
- **A4. Reautenticação.** Se o login passou de 10 minutos, o sistema pede nova confirmação e, depois dela, repete o envio **sem duplicar** (mesma chave de repetição).
- **A5. Clique duplo ou repetição.** Reenviar o mesmo pedido devolve o resultado do primeiro; nunca gera dois lançamentos.

### Erros e a mensagem que o usuário vê

| Situação                                | Mensagem                                                                                       | Origem                        |
| --------------------------------------- | ---------------------------------------------------------------------------------------------- | ----------------------------- |
| Motivo vazio                            | "Informe o motivo do ajuste." (**proposta**)                                                   | RN-19.22                      |
| Operador sem a caixa `F`                | "Você não tem permissão para esta ação." (**proposta**)                                        | SDD-B3, TR-49                 |
| Login com mais de 10 min                | "Confirme sua identidade para continuar."                                                      | SDD-B3, RT-05                 |
| Operação já estornada                   | "Esta operação já foi estornada." (**proposta**)                                               | SDD-00 R-10                   |
| Tentativa de estornar um estorno        | "Não é possível estornar um estorno." (**proposta**)                                           | SDD-00 R-10                   |
| Saldo insuficiente para o estorno       | "Saldo insuficiente na conta para estornar. Faça um ajuste a crédito primeiro." (**proposta**) | SDD-00 R-10                   |
| Operador tenta aprovar o próprio pedido | "Você não pode aprovar uma solicitação feita por você." (**proposta**)                         | SDD-B3 (`aprovar_propria`)    |
| Conta indisponível                      | "Conta indisponível para esta operação." (**proposta**)                                        | SDD-B3 (`conta_indisponivel`) |
| Falha do core                           | "Não foi possível concluir agora. Nada foi alterado. Tente novamente." (**proposta**)          | SDD-B3                        |

### Regras aplicadas

- **RN-19.22** Todo ajuste é lançamento em partidas dobradas, com motivo e ator; nunca altera saldo direto (SDD-00, 3.3 e 9.2).
- **R-05 (SDD-00)** Lançamento é imutável; correção é estorno: operação nova com os mesmos lançamentos e sinais trocados.
- **R-10 (SDD-00)** Uma operação só é estornada uma vez; estorno de estorno é recusado; estorno que negativa a conta é recusado.
- **SDD-B3, 2.4** Ajuste e estorno exigem caixa `F`, motivo, reautenticação recente (10 min), chave de repetição e, acima do limite, aprovação.
- **DR-08 (SDD-B3)** Limite sugerido de R$ 10.000,00 (configurável) e aprovador no papel "diretor operacional".
- **Segregação de funções:** quem pede não aprova.

**História de origem:** H19.6 (E19). **SDD:** SDD-00 (3.3, 9.2, R-05, R-10, T-09) e SDD-B3 (2.4, RT-05, DR-08, TR-48, TR-49).

## 2. Diagrama de atividade

```mermaid
flowchart TD
  subgraph OP["Operador da Sinergia"]
    A1(["Início: abre Gestão de contas"]) --> A2["Escolhe a conta e a operação a estornar, ou Ajuste"]
    A2 --> A3["Informa categoria e motivo"]
    A3 --> A4{"Motivo preenchido?"}
    A4 -- "Não" --> E1["Erro: Informe o motivo do ajuste"]
    E1 --> A3
    A4 -- "Sim" --> A5["Confirma"]
  end
  subgraph SIS["Sistema Retaguarda e core"]
    A5 --> B1{"Tem a caixa F?"}
    B1 -- "Não" --> E2["Erro: sem permissão"]
    B1 -- "Sim" --> B2{"Login com até 10 min?"}
    B2 -- "Não" --> B3["Pede reautenticação e repete com a mesma chave"]
    B3 --> B4
    B2 -- "Sim" --> B4{"Pedido repetido?"}
    B4 -- "Sim" --> B5["Devolve o resultado do primeiro"]
    B4 -- "Não" --> B6{"Estorno: já estornada ou é estorno?"}
    B6 -- "Sim" --> E3["Erro: operação já estornada ou inválida"]
    B6 -- "Não" --> B7{"Deixa a conta negativa?"}
    B7 -- "Sim" --> E4["Erro: saldo insuficiente; sugere ajuste a crédito"]
    B7 -- "Não" --> B8{"Valor acima do limite de aprovação?"}
    B8 -- "Não" --> C1["Efetiva: lançamento contrário e trilha"]
  end
  subgraph APR["Aprovador diretor operacional"]
    B8 -- "Sim" --> D1["Abre solicitação de aprovação"]
    D1 --> D2{"Aprovador é outra pessoa?"}
    D2 -- "Não" --> E5["Erro: não pode aprovar o próprio pedido"]
    D2 -- "Sim" --> D3{"Decisão"}
    D3 -- "Recusa" --> D4["Nada muda; motivo da recusa registrado"]
    D3 -- "Aprova" --> C1
  end
  C1 --> F1["Extrato e saldo do cliente atualizados"]
  F1 --> F2(["Fim: Estorno efetivado"])
  B5 --> F2
  D4 --> F3(["Fim: sem alteração"])
  E2 --> F3
  E3 --> F3
  E4 --> F3
  E5 --> F3
```

**Legenda:** retângulo = passo; losango = decisão; arredondado = início ou fim; raias = quem faz (operador, sistema, aprovador). Cobre o fluxo principal, A1 (aprovação), A3 (saldo), A4 (reautenticação), A5 (repetição) e os erros da tabela. **Origem:** H19.6 (E19), SDD-00 (R-05, R-10) e SDD-B3 (2.4, RT-05, DR-08). O limite de aprovação depende da dúvida D-06.2.

## 3. Potencial de negócio

### 3.1 Regras e normas oficiais (com fonte e data)

| #   | Regra                                                                                                                                                                                                                                                                                                                                  | Fonte                                                                                                                                                                                                                               | Consulta                                        |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| N1  | A instituição registra todas as operações (inclusive transferências e pagamentos) e guarda à disposição do Banco Central por **no mínimo 10 anos** o cadastro de clientes, contados do ano seguinte ao fim do relacionamento. Ajuste e estorno entram no registro da operação. Prazo exato para registros de operações: **verificar**. | Circular BCB 3.978/2020, arts. 28 e 67 ([texto](https://normativos.bcb.gov.br/Lists/Normativos/Attachments/50905/Circ_3978_v6_L.pdf)); Lei 9.613/1998, art. 10 ([texto](https://www.bcb.gov.br/pre/leisedecretos/Port/lei9613.pdf)) | 19/12/2026                                      |
| N2  | O BC já responsabilizou instituição por manter dossiês com prazo de 5 anos quando a Circular exige 10. Recomendação: guardar a trilha de ajuste por 10 anos.                                                                                                                                                                           | Processo sancionador do BC ([exemplo](https://www.bcb.gov.br/conteudo/decap/DecisoesColegiadas/PE%20224925%20-%20Invest%20Corretora.pdf))                                                                                           | 19/12/2026                                      |
| N3  | Conciliações contábeis devem ser feitas, mantidas atualizadas e arquivadas por pelo menos 1 ano; atraso pode gerar sanção. É a causa mais comum de ajuste. Artigo exato: **verificar**.                                                                                                                                                | [COSIF](https://www3.bcb.gov.br/aplica/cosif/completo)                                                                                                                                                                              | 19/12/2026                                      |
| N4  | Instituições de pagamento mantêm registros diários de fraudes e tentativas. Estorno por fraude deve alimentar esse registro. Artigos: **verificar**.                                                                                                                                                                                   | Resolução BCB 142/2021 e Res. BCB 501/2025 ([voto](https://bcb.gov.br/content/publicacoes/air/Res%20Conj%206%20-%20AIR%20Requisitos%20para%20Compart%20Dados%20e%20Inf%20Fraudes.pdf))                                              | 19/12/2026                                      |
| N5  | Devolução de Pix: até 90 dias da liquidação, com identificador próprio e motivo padronizado; MED para fraude. Estorno interno **não substitui** devolução Pix: dinheiro que já saiu para outro banco volta pelo Pix. Status: **verificar**.                                                                                            | Regulamento Pix (ver `regras/pix.md`, RN-PIX-70 a 74)                                                                                                                                                                               | 18/12/2026 (consulta registrada no repositório) |
| N6  | Ação sensível de operador exige autenticação forte e trilha. Qual norma vale (Res. CMN 4.893 ou Res. BCB 85) depende do tipo de instituição do parceiro: **verificar**.                                                                                                                                                                | Res. CMN 4.893/2021 e Res. BCB 85/2021 ([voto](https://normativos.bcb.gov.br/Votos/CMN/202323/Voto_do_CMN_23_2023.pdf))                                                                                                             | 19/12/2026                                      |
| N7  | Estorno de compensação de boleto exige conferir o status na Núclea (baixa e liquidação). Manual e versão: **verificar**.                                                                                                                                                                                                               | Núclea, Nova Plataforma de Cobrança (nuclea.com.br)                                                                                                                                                                                 | não consultado nesta rodada                     |

### 3.2 Riscos e como o fluxo os trata

| Risco                                                         | Tipo           | Tratamento                                                                                                                                                          |
| ------------------------------------------------------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Funcionário credita dinheiro na própria conta ou de conhecido | Fraude interna | Motivo obrigatório, reautenticação, aprovação acima do limite, quem pede não aprova, trilha imutável. A mais: bloquear ajuste em conta ligada ao operador (D-06.4). |
| Golpe por telefone: alguém finge ser o cliente e pede estorno | Fraude externa | Estorno só na Retaguarda, com motivo e chamado vinculado; sem pedido registrado, sem estorno.                                                                       |
| Ajuste cria dinheiro sem lastro                               | Contábil       | Partidas dobradas: todo ajuste tem contrapartida na conta interna de ajustes; soma dos saldos do parceiro = 0, conferível todo dia.                                 |
| Estorno duplicado por clique ou queda de rede                 | Operacional    | Chave de repetição; só um estorno por operação.                                                                                                                     |
| Estorno de operação que já saiu para outro banco              | Regulatório    | Devolução pelo canal certo (N5); estorno interno só para lançamentos internos (D-06.5).                                                                             |
| Ajuste vira atalho rotineiro em produção                      | Regulatório    | Painel de ajustes por operador e motivo, com alerta de volume (O3).                                                                                                 |
| Trilha guardada por prazo menor que o exigido                 | Regulatório    | Guarda de 10 anos (N1, N2).                                                                                                                                         |
| Cliente não entende o estorno                                 | Reputação      | Descrição clara no extrato e aviso ao cliente (O2).                                                                                                                 |

### 3.3 Exceções e casos de borda do dia a dia do cliente PJ

1. **Tarifa cobrada errada:** o PJ espera estorno só da tarifa, não da operação inteira. Hoje o estorno é da operação toda (D-06.3).
2. **Boleto compensado em duplicidade:** estorno da compensação e conferência na Núclea.
3. **Pix enviado ao CNPJ errado:** não é estorno interno; vai para devolução ou MED (N5). A Retaguarda orienta e acompanha.
4. **Pagamento em lote (folha, fornecedores) com um item errado:** o PJ espera estornar só o item.
5. **Estorno que negativaria a conta** porque o cliente já usou o dinheiro: precisa de regra de recomposição (A3).
6. **Operação antiga** (meses atrás, outro mês contábil): o lançamento entra na data de hoje, com referência à original; janela máxima em D-06.3.
7. **Conta com bloqueio judicial ou saldo bloqueado:** estorno a débito pode conflitar com o bloqueio.
8. **Operação já aprovada por duas pessoas da empresa no IB** e depois estornada: o histórico das aprovações do cliente fica preservado.
9. **Demonstração × produção:** ver D-06.1.

### 3.4 Oportunidades (o que bancos PJ oferecem e pode diferenciar o produto)

| #   | Oportunidade                                                                                                                             | Por que diferencia                                                                  | Fonte                                                                                                                                       |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| O1  | **Contestação pelo próprio cliente no IB**: abrir pedido, acompanhar prazo e status; alimenta o estorno na Retaguarda. Hoje não há tela. | Menos ligações e mais transparência. O Pix já tem fluxo oficial de devolução e MED. | Regulamento Pix, `regras/pix.md` RN-PIX-70 a 74; [BCB, Pix](https://www.bcb.gov.br/estabilidadefinanceira/pix) (**verificar** página exata) |
| O2  | **Aviso ao cliente** (notificação e e-mail) a cada estorno ou ajuste, com motivo em linguagem simples.                                   | Confiança; evita contestação por "sumiu dinheiro".                                  | Boa prática; sem norma localizada. **Verificar** referência de mercado antes de citar como padrão.                                          |
| O3  | **Painel de ajustes e estornos** por operador, motivo e valor, com alerta de volume fora do padrão e conferência diária da soma zero.    | Controle interno e prova pronta para auditoria do parceiro.                         | COSIF (N3) e Res. BCB 142 (N4)                                                                                                              |
| O4  | **Fila de aprovação com prazo (SLA)** e aprovador substituto, para estorno grande não travar o cliente.                                  | PJ não espera dias por R$ 20 mil.                                                   | Desenho interno: SDD-08 e SDD-B3 DR-08                                                                                                      |
| O5  | **Estorno ligado ao chamado de atendimento**, aberto direto da ficha do cliente.                                                         | Rastreio completo: pedido, decisão e lançamento.                                    | Desenho interno: SDD-B3 (motivo avulso) e SDD-10 (trilha)                                                                                   |
| O6  | **Estorno parcial e em lote** (um item da folha, parte de uma tarifa).                                                                   | Resolve os casos de borda 1 e 4 sem ajuste manual.                                  | Caso de borda; depende de D-06.3                                                                                                            |

> Pesquisa de mercado: não encontrei fonte pública confiável sobre como bancos PJ nomeados tratam estorno interno. As oportunidades partem do regulamento e dos nossos SDDs. Se o Tide quiser comparativo com bancos nomeados, abrir cartão de pesquisa.

## 4. Pontos em que as fontes divergem

| #         | Divergência                                                                                                                                                                                                               | Recomendação                                                                                                                  |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| **Div-1** | **E19, RN-19.23**: ajuste só em **demonstração**; em produção só estorno com aprovação. **SDD-B3** (2.4, TR-48) trata ajuste como ação normal da caixa `F`; **SDD-00 R-10** manda resolver saldo insuficiente com ajuste. | Permitir ajuste em produção como exceção auditada: caixa `F`, motivo, reautenticação e aprovação acima do limite.             |
| **Div-2** | **SDD-00 D-09** pede papel próprio ("operação financeira"); **SDD-B3** usa a caixa `F` dentro do papel Operador.                                                                                                          | Seguir o SDD-B3 (caixa `F`), modelo que o Tide já validou para o IB.                                                          |
| **Div-3** | **SDD-B3 DR-08** usa o tipo `conta.ajuste`, que o **SDD-08** ainda não tem.                                                                                                                                               | Incluir `conta.ajuste` no SDD-08 antes de liberar a aprovação; até lá, valor acima do limite é recusado. Cartão do arquiteto. |
| **Div-4** | **SDD-B3** lista `POST /estornos`, mas a H19.6 descreve só **ajuste**; não há história 3C de estorno.                                                                                                                     | PO abrir a história de estorno (H19.6b) a partir deste caso.                                                                  |

## 5. Dúvidas para o Tide (com recomendação)

| #          | Pergunta                                                      | Recomendação                                                                                                       |
| ---------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| **D-06.1** | Ajuste manual vale em produção? (Div-1)                       | Sim, como exceção, com aprovação acima do limite e relatório mensal.                                               |
| **D-06.2** | Qual o valor limite para exigir aprovação?                    | R$ 10.000,00, configurável por parceiro (DR-08).                                                                   |
| **D-06.3** | Pode estornar parcialmente? Até quantos dias depois?          | Parcial: sim para tarifa e item de lote, na v2. Prazo: 90 dias na v1, alinhado à devolução Pix (**verificar** N5). |
| **D-06.4** | Operador pode ajustar conta de empresa ligada a ele?          | Não. Bloquear quando o CPF do operador for sócio ou usuário da conta.                                              |
| **D-06.5** | O estorno interno vale para Pix e TED que já saíram do banco? | Não: orientar devolução Pix ou MED. Estorno interno só para tarifa, compensação de boleto e ajuste.                |
| **D-06.6** | O cliente é avisado do estorno?                               | Sim: notificação e linha no extrato com o motivo (O2).                                                             |

## 6. Dados de exemplo

- **Atlas Logística Ltda.**, conta com R$ 1.000,00. A operadora **Marina Duarte** credita R$ 500,00 com o motivo "diferença de conciliação de 18/12". O saldo vai a R$ 1.500,00 e o extrato mostra "Ajuste a crédito" com o motivo.
- **Nova Rota Transportes** teve uma tarifa de R$ 89,90 cobrada duas vezes: estorno da segunda cobrança, efetivado na hora (abaixo do limite).
- **Ateliê Verde** teve uma compensação de boleto de R$ 25.000,00 em duplicidade: acima do limite, abre solicitação; o diretor operacional aprova e o estorno é efetivado.

## 7. Cartões sugeridos

1. PO: história 3C de estorno (H19.6b) e respostas do Tide a D-06.1 a D-06.6.
2. Arquiteto: incluir `conta.ajuste` no SDD-08 (Div-3).
3. Back-end: estorno e ajuste no core e no BFF da Retaguarda (SDD-00, SDD-B3).
4. Front-web (Retaguarda): tela de estorno e ajuste em Gestão de contas, com reautenticação e fila de aprovação.
