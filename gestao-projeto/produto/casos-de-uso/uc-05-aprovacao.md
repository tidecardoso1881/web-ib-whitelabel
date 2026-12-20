# UC-05 · Aprovar ou reprovar uma operação

**Para:** Tide · **Data:** 19/12/2026 · **Cartão:** P91-PM-UC-APROVACAO · **Situação:** proposta do PM, para conferência do Tide

Este documento descreve, em linguagem de negócio, **como uma operação que passa do limite de quem a pediu espera por quem pode aprová-la**, e o que acontece em cada resposta. Tem duas partes:

- **UC-05 (principal): aprovação dos clientes do banco** (Internet Banking e app): quem opera não é quem aprova.
- **UC-05b (complementar): aprovação das mudanças da Sinergia** (parceiro novo, configuração, marca e conteúdo): vários diretores aprovam em paralelo.

**Origem:** SDD-04 (Transferências e aprovações) e SDD-08 (Workflow de aprovação configurável); épico E09 (histórias H9.1 a H9.5) e E15 (H15.28). Textos entre aspas são os que o cliente vê.

---

## 1. UC-05 · Aprovação de operação do cliente

| Item               | Descrição                                                                                                                                                                                                                                       |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Código**         | UC-05                                                                                                                                                                                                                                           |
| **Ator principal** | **Aprovador**: usuário da empresa com a permissão **Aprovar** na área da operação e alçada que cobre o valor (o Master também)                                                                                                                  |
| **Outros atores**  | **Solicitante** (quem iniciou a operação); **Sistema** (executa, expira, registra); **Sinergia** (só configura as faixas de aprovação da conta, não aprova pelo cliente)                                                                        |
| **Objetivo**       | Garantir que uma operação acima da alçada de quem a iniciou só saia da conta depois de aprovada pelo número de pessoas que a conta exige, e que ninguém aprove o que ele mesmo iniciou                                                          |
| **Pré-condições**  | 1) A operação foi iniciada por alguém com valor acima da própria alçada (TED, TEF; pagamentos, Pix, lote e cobrança entram na mesma fila pelos outros SDDs). 2) O aprovador está com sessão válida e tem Aprovar na área. 3) A conta está ativa |
| **Pós-condições**  | A operação foi **efetivada** (ou agendada, se a data é futura), **reprovada**, **cancelada** ou **expirada**; cada voto ficou registrado com quem, quando e motivo, sem possibilidade de apagar                                                 |
| **História (3C)**  | H9.1 (aprovar ou reprovar), H9.4 (lote), H9.5 (histórico); H9.2 e H9.3 usam a mesma fila para cobrança. Regras: RN-9.1 a RN-9.10                                                                                                                |
| **SDD de origem**  | SDD-04 (seções 2.2, 5: R4-20 a R4-32b, 7); SDD-02 (permissão e alçada)                                                                                                                                                                          |

### 1.1 Fluxo principal (aprovação por um ou mais aprovadores)

1. O solicitante confirma uma operação (por exemplo, TED de R$ 80.000,00) com senha e token.
2. O sistema confere as regras que não dependem do dia (valor máximo, limite **por operação**, horário da TED, conta ativa).
3. O sistema compara o valor com a **alçada de quem iniciou**. Acima da alçada, a operação **não sai**: vai para Aprovações com a situação "aguardando aprovação". Nada é lançado, e o saldo não é reservado.
4. O sistema consulta a **faixa de valor da conta** e fotografa **quantas aprovações** a operação exige (1, 2, 3...). Mudar a faixa depois não altera o que já está na fila.
5. O aprovador abre Aprovações. Vê só o que **pode decidir**: tem Aprovar na área, o valor cabe na alçada dele e ele não iniciou a operação.
6. O aprovador abre os detalhes (origem, destino, valor, data, quem pediu, quantas aprovações já há).
7. O aprovador escolhe **Aprovar** e confirma com senha e token.
8. O sistema registra o voto (quem, quando). Se ainda faltam aprovações, mostra "aprovado por fulano, falta 1" e a operação continua na fila.
9. No voto que completa o número exigido, o sistema **executa a operação na hora**, conferindo de novo saldo, situação das contas, limite do período e horário da TED.
10. A operação é efetivada (data de hoje) ou agendada (data futura); sai da fila de pendências, entra no Histórico e o aprovador vê o link do comprovante.

### 1.2 Fluxos alternativos

| Código | Quando                                              | O que acontece                                                                                                                                                       | Mensagem ao cliente                              |
| ------ | --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| A1     | Operação dentro da alçada de quem iniciou (passo 3) | Não passa por aprovação: efetiva ou agenda direto                                                                                                                    | (sem aprovação; comprovante normal)              |
| A2     | O aprovador escolhe **Reprovar** (passo 7)          | Exige motivo de 1 a 140 caracteres. **Um único voto de reprovação encerra** a operação: reprovada, saldo intocado. Aprovações já dadas ficam no histórico            | "Reprovada." (o solicitante vê o motivo)         |
| A3     | **Aprovar ou reprovar vários de uma vez** (H9.4)    | Até 100 itens, uma senha e token para o lote. Cada item é decidido sozinho: os que passam são decididos, os que não passam voltam com o motivo, sem barrar os outros | "Escolha até 100 itens por vez" (acima de 100)   |
| A4     | O solicitante desiste enquanto está na fila         | Quem iniciou ou o Master cancela a pendência; a operação fica "cancelada"                                                                                            | "Pendência cancelada."                           |
| A5     | Operação **agendada** aprovada antes da data        | Fica "agendada"; o sistema executa no dia (três tentativas no dia)                                                                                                   | "Transferência agendada."                        |
| A6     | O prazo da pendência acaba sem decisão              | A operação **expira**: não é executada atrasada. TED imediata expira no fim do horário do dia; agendada, no fim da data; demais, em 30 dias                          | "Pendência expirada. Faça a operação novamente." |
| A7     | Quem iniciou e não pode aprovar quer acompanhar     | Vê a situação (aguardando, aprovado, reprovado) na própria tela da operação, sem botão de decidir (RN-9.9)                                                           | (acompanhamento, sem decidir)                    |
| A8     | Troca de conta                                      | A área recomeça na primeira aba e mostra só a fila da conta ativa (RN-9.4)                                                                                           | —                                                |

### 1.3 Erros e recusas

| Código | Quando                                                                            | O que acontece                                                  | Mensagem ao cliente                                                              |
| ------ | --------------------------------------------------------------------------------- | --------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| E1     | Quem iniciou tenta aprovar (inclusive o Master)                                   | Voto recusado; o item não aparece para ele como decidível       | "Você não pode aprovar o que iniciou."                                           |
| E2     | Valor acima da alçada do aprovador                                                | Voto recusado; o item nem aparece na fila dele                  | "Valor acima da sua alçada."                                                     |
| E3     | Usuário sem Aprovar na área                                                       | Menu e rota recusados                                           | "Você não tem permissão para esta operação."                                     |
| E4     | Senha ou token errado                                                             | Nada é aprovado; a pendência continua                           | "Senha ou token inválidos."                                                      |
| E5     | Motivo da reprovação vazio ou com mais de 140 caracteres                          | O campo mostra o erro; nada é decidido                          | Erro no campo do motivo                                                          |
| E6     | Saldo ficou insuficiente até a aprovação final                                    | O voto inteiro é desfeito; a pendência continua; nada é lançado | "Saldo insuficiente."                                                            |
| E7     | Limite do período estourado na execução                                           | Voto desfeito; pendência continua                               | "Valor acima do limite disponível."                                              |
| E8     | TED aprovada fora do horário (dia não útil ou fora da janela)                     | Voto desfeito; pendência continua                               | "TED disponível em dias úteis, das 6h30 às 17h. Agende para o próximo dia útil." |
| E9     | Conta de origem ou destino deixou de aceitar a operação                           | Voto desfeito; pendência continua                               | "Conta indisponível."                                                            |
| E10    | Duas pessoas decidem o mesmo item ao mesmo tempo, ou o mesmo usuário vota de novo | Só uma decisão vale; lançamento uma vez só                      | "Esta pendência já foi decidida." (H9.1.l); "Você já votou neste item."          |
| E11    | Item de outra conta ou de área sem Aprovar                                        | Não revela que existe                                           | "Item de aprovação não encontrado."                                              |

### 1.4 Regras aplicadas

| Regra  | Resumo                                                                                                | Fonte             |
| ------ | ----------------------------------------------------------------------------------------------------- | ----------------- |
| RN-9.1 | Quem opera não é quem aprova; o iniciador nunca aprova o que iniciou, nem o Master                    | E09, SDD-04 R4-24 |
| RN-9.2 | Só aprova quem tem Aprovar na área e alçada que cobre o valor; aprovar inclui reprovar                | E09, SDD-04 R4-24 |
| RN-9.3 | A alçada é por conta; a conta define quantas aprovações cada faixa de valor exige (Q14.4)             | E09, SDD-04 R4-26 |
| RN-9.5 | Todo voto é auditado: quem, quando, o que, valor, decisão e motivo; nada é apagado                    | E09, SDD-04 R4-27 |
| RN-9.6 | Decisão repetida não duplica o lançamento                                                             | E09, SDD-04 6     |
| RN-9.8 | O que mudou antes da decisão (saldo, conta) não é aplicado e mostra o motivo                          | E09, SDD-04 R4-30 |
| R4-20  | Acima da alçada de quem inicia vai para Aprovações, tenha ou não a caixa Aprovar; alçada 0 manda tudo | SDD-04            |
| R4-26  | O número de aprovações é fotografado na entrada; sem faixa gravada, vale 1                            | SDD-04            |
| R4-28  | Um voto de reprovação basta para encerrar                                                             | SDD-04            |
| R4-30  | A execução acontece no voto final; se falha por regra, o voto é desfeito                              | SDD-04            |
| R4-31  | Pendência expira (30 dias, ou fim do horário ou da data da operação)                                  | SDD-04            |
| R4-21  | Saldo não é reservado ao entrar na fila                                                               | SDD-04            |

### 1.5 Diagrama de atividade do UC-05

**Legenda:** cada raia é um ator (Solicitante, Sistema, Aprovador). Losangos são decisões (limite, alçada, número de aprovações, votos). Verde = operação executada; vermelho = operação não executada. **Origem:** SDD-04 (R4-20 a R4-32b) e história H9.1; H9.4 para o lote.

```mermaid
flowchart TB
  subgraph SOL["Solicitante"]
    S1([Inicia operação e confirma com senha e token])
    S9[Vê o resultado na própria área]
  end

  subgraph SIS["Sistema"]
    C1{Dentro do limite por operação, horário e conta ativa?}
    C2{Valor acima da alçada de quem iniciou?}
    C3[Fotografa quantas aprovações a faixa da conta exige]
    C4[Coloca na fila: aguardando aprovação, sem lançar nem reservar saldo]
    C5{Prazo da pendência acabou?}
    C6{Confirmação válida e aprovador pode decidir?}
    C7[Registra o voto]
    C8{Faltam aprovações?}
    C9{Saldo, limite e horário ainda permitem?}
    C10{Data da operação é hoje?}
    OK1[Efetiva e gera comprovante]
    OK2[Agenda para o dia]
    X1[Recusa na entrada com a mensagem do motivo]
    X2[Operação reprovada: saldo intocado]
    X3[Operação expirada]
    X4[Desfaz o voto; pendência continua]
    X5[Voto recusado com a mensagem]
    X6[Operação cancelada]
    A0[Executa direto, sem aprovação]
  end

  subgraph APR["Aprovador"]
    P1[Abre Aprovações: vê só o que pode decidir]
    P2[Abre os detalhes]
    P3{Decisão}
    P4[Aprova e confirma com senha e token]
    P5[Reprova com motivo de 1 a 140 caracteres]
    P6[Vê Aprovado por fulano, falta N]
  end

  S1 --> C1
  C1 -- não --> X1
  C1 -- sim --> C2
  C2 -- não --> A0
  A0 --> OK1
  C2 -- sim --> C3 --> C4 --> P1 --> P2 --> C5
  C5 -- sim --> X3
  C5 -- não --> P3
  P3 -- aprovar --> P4 --> C6
  P3 -- reprovar --> P5 --> C6
  P3 -- cancelar: quem iniciou ou Master --> X6
  C6 -- não: iniciou, acima da alçada, sem permissão, senha errada, já decidiu --> X5
  C6 -- sim e reprovação --> X2
  C6 -- sim e aprovação --> C7 --> C8
  C8 -- sim --> P6 --> P1
  C8 -- não --> C9
  C9 -- não --> X4
  C9 -- sim --> C10
  C10 -- sim --> OK1
  C10 -- não --> OK2
  OK1 --> S9
  OK2 --> S9
  X1 --> S9
  X2 --> S9
  X3 --> S9
  X6 --> S9
  X4 --> P1
  X5 --> P1

  classDef bom fill:#d9f2d9,stroke:#2e7d32
  classDef ruim fill:#f9d9d9,stroke:#c62828
  class OK1,OK2,A0 bom
  class X1,X2,X3,X4,X5,X6 ruim
```

---

## 2. UC-05b · Aprovação de mudança da Sinergia (workflow em paralelo)

| Item               | Descrição                                                                                                                                                                                                |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Código**         | UC-05b                                                                                                                                                                                                   |
| **Ator principal** | **Aprovador da Sinergia**: ocupa um papel de aprovação (diretor comercial, diretor operacional, CEO/COO)                                                                                                 |
| **Outros atores**  | **Solicitante** (gerente comercial, por padrão); **Sistema** (aplica a mudança quando o último aprova). Cliente e parceiro **nunca** acessam                                                             |
| **Objetivo**       | Garantir que nenhuma mudança governada (parceiro novo, cadastro, configuração, domínio, situação, marca e conteúdo) entre em vigor sem as aprovações exigidas, mesmo por chamada direta ao sistema       |
| **Pré-condições**  | 1) Solicitante tem o papel que pode abrir aquele tipo de mudança. 2) Cada papel de aprovação tem ao menos um membro ativo diferente do solicitante. 3) Não há outra solicitação aberta para o mesmo item |
| **Pós-condições**  | Solicitação **aprovada** (mudança aplicada na mesma hora), **reprovada**, **desatualizada**, ou **cancelada**; todas as rodadas, caixinhas e decisões ficam no histórico                                 |
| **História (3C)**  | H15.28 (aprovar ou rejeitar) e H14.16; regras RN-23 a RN-25 do E15; decisões D2 e resposta f do Tide (18/12)                                                                                             |
| **SDD de origem**  | SDD-08 (seções 2, 5: R-05 a R-14, 7, 11)                                                                                                                                                                 |

### 2.1 Fluxo principal

1. O gerente comercial abre uma solicitação (por exemplo, cadastrar parceiro novo) com uma nota explicando a mudança.
2. O sistema confere que ele tem o papel solicitante e que o conteúdo é válido. Mostra o "antes e depois".
3. O sistema cria as **caixinhas**, uma por papel exigido pelo fluxo do tipo: parceiro novo = diretor comercial, diretor operacional e CEO/COO; dia a dia = diretor comercial. A solicitação fica **Pendente**.
4. Cada aprovador vê na sua caixa de entrada o que espera por ele e quem já aprovou ("falta fulano").
5. Os aprovadores marcam suas caixinhas **em paralelo**, em qualquer ordem. Uma pessoa marca no máximo uma caixinha por solicitação.
6. Quando a **última** caixinha é aprovada, o sistema reconfere a versão do item e o aplica na mesma hora (por exemplo, o parceiro é criado).
7. A solicitação fica **Aprovada**; a mudança entra em vigor e o histórico guarda cada aprovador e a data.

### 2.2 Fluxos alternativos e erros

| Código | Quando                                                                  | O que acontece                                                                                                                             | Mensagem ao usuário                                                 |
| ------ | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------- |
| B1     | Um aprovador reprova (comentário obrigatório)                           | A solicitação vai **na hora** a "reprovada"; aprovações dadas não valem para a próxima rodada; volta ao solicitante e ao diretor comercial | (comentário do aprovador exibido ao solicitante)                    |
| B2     | Solicitante ou diretor comercial **reabre** a mesma solicitação         | Mesmo número, rodada seguinte, nota obrigatória, caixinhas novas todas em "falta"                                                          | —                                                                   |
| B3     | O item mudou ou deixou de ser possível aplicar (ex.: domínio já em uso) | A decisão fica gravada, a mudança **não** é aplicada, a solicitação vai a "desatualizada" e pode ser reaberta                              | "O domínio já está em uso." (exemplo do motivo)                     |
| B4     | Solicitante ou responsável pela reprovação desiste                      | Cancelada, com motivo                                                                                                                      | —                                                                   |
| E1     | O solicitante tenta aprovar a própria solicitação                       | Recusado, mesmo sendo membro do papel                                                                                                      | "Quem abriu a solicitação não pode aprová-la."                      |
| E2     | A mesma pessoa tenta marcar uma segunda caixinha                        | Recusado                                                                                                                                   | "Você já aprovou esta solicitação por outro papel."                 |
| E3     | Usuário sem o papel da caixinha                                         | Recusado e registrado                                                                                                                      | "Você não tem o papel exigido para esta ação."                      |
| E4     | Já existe solicitação aberta para o mesmo item                          | Recusado, informando o número                                                                                                              | "Já existe a solicitação {número} aberta para este item."           |
| E5     | O item mudou desde que o usuário abriu a tela                           | Recusado; recarregar e refazer                                                                                                             | "Este item mudou desde que você abriu a tela. Recarregue e refaça." |
| E6     | Um papel de aprovação não tem quem aprove                               | Não abre                                                                                                                                   | "Não há quem aprove pelo papel {papel}. Ajuste os membros antes."   |
| E7     | A solicitação foi reaberta enquanto o aprovador olhava a anterior       | Decisão recusada                                                                                                                           | "A solicitação foi reaberta. Recarregue para ver a versão atual."   |
| E8     | Alguém tenta decidir solicitação já encerrada                           | Recusado; corrigir uma mudança aprovada é uma nova solicitação                                                                             | "Esta solicitação não aceita esta ação na situação atual."          |

### 2.3 Regras aplicadas

| Regra | Resumo                                                                                              | Fonte              |
| ----- | --------------------------------------------------------------------------------------------------- | ------------------ |
| R-07  | Aprovações em paralelo; Pendente até a última caixinha                                              | SDD-08, D2         |
| R-08  | Quem pediu nunca aprova; uma pessoa marca no máximo uma caixinha (parceiro novo exige três pessoas) | SDD-08, RN-23      |
| R-11  | Reprovar exige comentário e reprova na hora                                                         | SDD-08, RN-25      |
| R-12  | Reprovação **reabre a mesma solicitação** (rodada nova); edição nunca aproveita aprovação antiga    | SDD-08, resposta f |
| R-14  | Aplicação automática pelo último aprovador, com conferência de versão; se falhar, "desatualizada"   | SDD-08             |
| R-15  | Não existe caminho que pule a aprovação                                                             | SDD-08, RN-24      |
| R-03  | Uma solicitação aberta por item                                                                     | SDD-08             |

### 2.4 Diagrama de atividade do UC-05b

**Legenda:** raias = Solicitante, Sistema e Aprovadores. Losangos = decisões. Verde = mudança aplicada; vermelho = não aplicada. **Origem:** SDD-08 (R-05 a R-14) e história H15.28.

```mermaid
flowchart TB
  subgraph SOL["Solicitante (gerente comercial)"]
    S1([Abre solicitação com nota])
    S2[Corrige e reabre a mesma solicitação]
    S3[Desiste e cancela]
  end

  subgraph SIS["Sistema"]
    C1{Papel solicitante, conteúdo válido, sem outra aberta no item, todos os papéis com membro?}
    C2[Cria caixinhas em paralelo: solicitação Pendente]
    C3{Aprovador pode marcar? Não é o solicitante, tem o papel, não marcou outra caixinha}
    C4[Registra a aprovação da caixinha]
    C5{Falta alguma caixinha?}
    C6{Item ainda pode ser aplicado? Versão igual, domínio livre}
    OK[Aplica a mudança: solicitação Aprovada]
    X1[Recusa com a mensagem]
    X2[Reprovada: rodada encerrada]
    X3[Desatualizada: decisão gravada, nada aplicado]
    X4[Cancelada]
  end

  subgraph APR["Aprovadores (diretores, CEO/COO)"]
    P1[Veem na caixa: falta fulano]
    P2{Decisão de cada um, em qualquer ordem}
    P3[Reprova com comentário]
  end

  S1 --> C1
  C1 -- não --> X1
  C1 -- sim --> C2 --> P1 --> P2
  P2 -- aprova --> C3
  P2 -- reprova --> P3 --> C3
  C3 -- não --> X1
  C3 -- sim, reprovação --> X2
  C3 -- sim, aprovação --> C4 --> C5
  C5 -- sim --> P1
  C5 -- não --> C6
  C6 -- sim --> OK
  C6 -- não --> X3
  X2 --> S2
  X3 --> S2
  S2 -- caixinhas novas, rodada seguinte --> C2
  X2 --> S3
  X3 --> S3
  S3 --> X4

  classDef bom fill:#d9f2d9,stroke:#2e7d32
  classDef ruim fill:#f9d9d9,stroke:#c62828
  class OK bom
  class X1,X2,X3,X4 ruim
```

---

## 3. Dúvidas: onde as fontes divergem

Cada ponto traz a recomendação do PM. Até o Tide responder, vale a recomendação.

| #      | Dúvida                                                                                                                                                                                             | Recomendação                                                                                                                                                                                                           |
| ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| UC5-1  | **Acima do limite: recusar ou ir para Aprovações?** O código de hoje manda TED e TEF acima do limite para Aprovações; o SDD-04 (D4-03) recusa, porque aprovar não aumenta limite. O E09 não trata. | **Recusar** ("Valor acima do limite disponível") e indicar Alterar de Limites ou pedido de aumento. Só a alçada manda para Aprovações.                                                                                 |
| UC5-2  | **Quantos aprovadores?** As histórias H9.1 contam uma aprovação; o SDD-04 (Q14.4) exige N pela faixa da conta (ex.: 1, 3, 3).                                                                      | Seguir o SDD-04; sem faixa gravada, vale 1, igual ao critério atual. H9.1 precisa ganhar o critério "falta N aprovações" (conferir com o PO Pagamentos).                                                               |
| UC5-3  | **Lote com saldo curto.** H9.4.d diz que, se o saldo é menor que o total, **nenhum** é aprovado. O SDD-04 (R4-30a) decide **cada item sozinho**: os que cabem passam, os outros voltam recusados.  | Seguir o SDD-04 (item a item, avisando quais falharam), por não travar o lote inteiro por causa de um item. Se o Tide preferir tudo-ou-nada, muda o SDD-04 e a mensagem "Saldo insuficiente para o total selecionado". |
| UC5-4  | **Quem iniciou vê o item?** H9.1.j diz que a operação "não aparece" para quem iniciou; RN-9.9 e SDD-04 (R4-32b) mostram ao solicitante, **sem botão de decidir**, para acompanhar.                 | Mostrar para acompanhar, sem botão (RN-9.9). Ajustar o texto de H9.1.j: "não aparece **para decidir**".                                                                                                                |
| UC5-5  | **O Master pode aprovar o que iniciou?** RN-9.1 marca "verificar" (Q14.16); SDD-04 diz que **não**.                                                                                                | Não pode, como o SDD-04: segregação de funções é padrão de mercado. Tide confirma.                                                                                                                                     |
| UC5-6  | **Expiração.** E09 (RN-9.10, pergunta 24): hoje a pendência não expira. SDD-04 (D4-11) propõe expirar, para não pagar depois da data que o cliente escolheu.                                       | Expirar, nos prazos da proposta (A6). Tide confirma os 30 dias.                                                                                                                                                        |
| UC5-7  | **Reservar saldo na fila?** Hoje não reserva; reservar trava o dinheiro do cliente por até 30 dias.                                                                                                | Não reservar (SDD-04 D4-13); o saldo é conferido na execução.                                                                                                                                                          |
| UC5-8  | **Reprovação final × reabertura.** No cliente, reprovar **encerra** (nova operação é outra). Na Sinergia, reprovar **reabre a mesma solicitação** (resposta f).                                    | Manter diferente: no cliente há dinheiro saindo e prazo de data; na Sinergia há histórico de revisão da mesma mudança. Confirmar com o Tide que a diferença é desejada.                                                |
| UC5-9  | **Quem cancela a pendência do cliente.** Nenhuma fonte antes do SDD-04.                                                                                                                            | Quem iniciou e o Master (SDD-04 D4-10).                                                                                                                                                                                |
| UC5-10 | **As mesmas faixas para Cobrança › Gestão?** A Q14.4 não separa as linhas.                                                                                                                         | Mesmas faixas para as duas áreas (SDD-04 D4-15).                                                                                                                                                                       |
| UC5-11 | **Urgência na Sinergia.** Suspender parceiro ou aviso urgente pode não esperar o diretor comercial (SDD-08 D-04).                                                                                  | Sem atalho na v1; o diretor comercial aprova pelo celular. Atalho, se vier, é um tipo próprio de fluxo, nunca um caminho que pule a aprovação.                                                                         |

---

## 4. Fontes

SDD-04 (transferências e aprovações), SDD-08 (workflow de aprovação), SDD-02 (permissões, alçada), épico E09 (histórias H9.1 a H9.5), épico E15 (H15.28) e `backlog/indice.md` (E9, F9.1 a F9.5). Data de conferência: 19/12/2026. Esta parte do SDD-04 (seção 7, mensagens) foi conferida; as demais mensagens do cliente vêm das histórias H9.1 e H9.4.
