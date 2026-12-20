# UC-04 · Pagar boleto e DDA

**Área:** pagamentos e boletos · **Cartão:** P90-PO-UC-BOLETO · **Data:** 19/12/2026 · **Épico:** E07 (transferir e pagar), com CORE-NEG · **Feature do backlog:** F7.4 (Pagar boleto) e F8.11 / H8.11 (DDA)
**Origem:** [SDD-06](../../arquitetura/sdd/SDD-06-boleto-dda.md) (arquiteto, 19/12/2026) e as [regras do PO](../regras/boleto-e-dda.md) (RN-BD-01 a RN-BD-40, 18/12/2026).
**Para quem:** o Tide. Texto sem termo técnico; os códigos RN e R6 aparecem só para quem quiser conferir a regra.

Como ler: **[firme]** = norma oficial lida; **[mercado, verificar]** = padrão do mercado ainda sem o manual oficial na mão; **[dúvida]** = depende de uma decisão do Tide, sempre com recomendação.

---

## 1. O caso de uso

| Item                       | Conteúdo                                                                                                                                                                                                                                                                                   |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Código**                 | UC-04                                                                                                                                                                                                                                                                                      |
| **Nome**                   | Pagar boleto de cobrança (digitando o código) e pagar boletos do DDA                                                                                                                                                                                                                       |
| **Ator principal**         | Operador ou Master da empresa cliente (PJ)                                                                                                                                                                                                                                                 |
| **Atores de apoio**        | Aprovador (outro usuário da empresa, quando passa pela fila de Aprovações); Master (adere e cancela o DDA); Sinergia (retaguarda: só lê com motivo e registra devolução); Sistema (pagamentos agendados, carga do DDA, liquidação); Base de boletos (Núclea) e banco que recebe (externos) |
| **Objetivo**               | Pagar um boleto com segurança: ninguém paga boleto que não existe, o valor debitado é o que a base de boletos disse no dia, o mesmo boleto não é pago duas vezes pela mesma conta, e tudo fica registrado                                                                                  |
| **Pré-condições**          | Usuário logado, com permissão de **pagar** (área Transacional); conta ativa; produto "Pagamentos" (e "DDA", se for o caso) ligado no banco do parceiro; para a lista do DDA, a empresa já aderiu                                                                                           |
| **Pós-condição (sucesso)** | Conta debitada pelo valor exato confirmado; comprovante com autenticação; pagamento segue para liquidação; DDA mostra o boleto como pago                                                                                                                                                   |
| **Pós-condição (falha)**   | Nada debitado; o cliente vê a mensagem do erro e sabe o que fazer                                                                                                                                                                                                                          |

### 1.1 Fluxo principal: pagar agora um boleto pelo código

1. O cliente abre **Pagar boleto** e digita, cola ou lê o código (linha digitável de 47 números ou código de barras de 44). Espaço, ponto e traço são ignorados.
2. O sistema confere os números do código (dígitos verificadores) **sem consultar ninguém**. Se o código passa, segue.
3. O sistema **consulta a base de boletos** e recebe: quem recebe, quem deve, vencimento, valor original, juros, multa, desconto, valor a pagar hoje e se aceita pagar parte do valor.
4. A tela mostra os dados do boleto (documentos de terceiros mascarados) e o **valor a pagar hoje, calculado pela base**. A consulta vale por **15 minutos** (recomendação, dúvida D1).
5. O cliente escolhe **Pagar agora** e confirma o valor.
6. O sistema confere: permissão, conta ativa, saldo disponível, limite de pagamentos e **alçada** do usuário. Tudo dentro: segue sozinho.
7. O cliente confirma com **senha e token**.
8. Antes de debitar, o sistema **consulta a base de novo**. O valor continua o mesmo e o boleto continua em aberto.
9. O sistema debita a conta e grava o pagamento. O comprovante aparece na hora, com número de autenticação.
10. O pagamento é entregue ao banco recebedor (boleto de R$ 250.000,00 ou mais: pelo STR em até 60 minutos; abaixo disso: por compensação). Quando o banco confirma, o pagamento passa a **liquidado**.

### 1.2 Fluxos alternativos

| Código | Quando                                                              | O que acontece                                                                                                                                                                                           |
| ------ | ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A1     | Cliente escolhe **agendar**                                         | Só dia útil, até o vencimento (ou data limite, o menor), e até 365 dias. Sem reservar saldo. No dia, o sistema reconsulta a base e paga; se algo mudou, **não paga e avisa** (RN-BD-24)                  |
| A2     | Valor acima da **alçada** do usuário ou do **limite** de pagamentos | O pedido vai para **Aprovações**. Quando o último aprovador aprova, o sistema reconsulta a base e debita. Quem iniciou ou o Master pode cancelar enquanto espera. Expira no fim do dia da data escolhida |
| A3     | Boleto **vencido**                                                  | A base devolve o valor com multa e juros; o cliente vê cada componente antes de confirmar                                                                                                                |
| A4     | Boleto com **desconto** por antecipação                             | A base devolve o valor com desconto, válido até a data limite do desconto                                                                                                                                |
| A5     | Boleto com **valor livre** ou **faixa** (mínimo e máximo)           | O cliente digita o valor, dentro da faixa que a base mandou                                                                                                                                              |
| A6     | Boleto que aceita **pagamento parcial**                             | O cliente paga menos que o total; o saldo continua devendo. Só se a base autorizar e ainda houver parciais disponíveis                                                                                   |
| A7     | **Pagar pelo DDA**                                                  | O cliente vê a lista de boletos contra o CNPJ da empresa, escolhe um e paga pelo mesmo caminho (consulta, valor, confirmação). O DDA só muda a forma de **chegar** ao boleto                             |
| A8     | **Pagar vários do DDA** (até 100)                                   | Cada boleto é decidido sozinho, com alçada e limite **por boleto**. Um recusado não derruba os outros; a tela mostra pagos e recusados com o motivo. Só pagamento imediato; para agendar, um a um        |
| A9     | **Aderir ao DDA**                                                   | O Master aceita o termo e confirma com senha e token. O banco informa a base; a lista chega nas cargas do dia (recomendação: também uma carga logo após a adesão, para a lista não nascer vazia)         |
| A10    | **Cancelar o DDA**                                                  | O Master cancela a qualquer momento. Os boletos somem da lista; os pagos continuam no histórico                                                                                                          |
| A11    | **Cancelar um pagamento**                                           | Só agendado ou em aprovação. Pagamento já debitado **não** se cancela pelo canal (RN-BD-29)                                                                                                              |
| A12    | Pagamento debitado e depois **devolvido** pelo banco recebedor      | A retaguarda registra a devolução (motivo e protocolo); o dinheiro volta para a conta e o limite consumido é devolvido                                                                                   |

### 1.3 Erros e mensagens que o cliente vê

| Código | Situação                                                                                           | Mensagem exata                                                                                        | Debita?                          |
| ------ | -------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | -------------------------------- |
| E1     | Números do código não conferem ou tamanho errado                                                   | "Código inválido. Confira os números e tente de novo."                                                | Não (e a base nem é consultada)  |
| E2     | Código de conta de consumo ou tributo (48 números, começa com 8)                                   | "Para contas de consumo e tributos, use Pagar contas e tributos."                                     | Não                              |
| E3     | Base não encontra o boleto                                                                         | "Não encontramos este boleto. Confira o código ou fale com quem o emitiu."                            | Não                              |
| E4     | Boleto já pago ou cancelado                                                                        | "Este boleto já foi pago ou cancelado."                                                               | Não                              |
| E5     | Base fora do ar ou lenta (mais de 5 segundos)                                                      | "Não foi possível consultar o boleto agora. Tente de novo em instantes."                              | Não. Nunca se paga "às cegas"    |
| E6     | Base recusa (ex.: valor zero depois do desconto)                                                   | A mensagem da base; se vier vazia: "Este boleto não pode ser pago. Fale com quem o emitiu."           | Não                              |
| E7     | Consulta venceu (passou de 15 min)                                                                 | "A consulta venceu. Consulte o boleto de novo."                                                       | Não                              |
| E8     | Valor mudou entre a tela e o débito                                                                | "O valor do boleto mudou. Confira o novo valor." (a tela mostra o novo valor e pede nova confirmação) | Não                              |
| E9     | Valor fora da faixa                                                                                | "O valor deve estar entre R$ <mínimo> e R$ <máximo>."                                                 | Não                              |
| E10    | Boleto que não aceita parcial                                                                      | "Este boleto só pode ser pago pelo valor total."                                                      | Não                              |
| E11    | Data de agendamento inválida (não útil, depois do vencimento, além de 365 dias, boleto já vencido) | A tela oferece **pagar hoje**                                                                         | Não                              |
| E12    | Saldo insuficiente                                                                                 | "Saldo insuficiente para este pagamento."                                                             | Não                              |
| E13    | Mesmo boleto já tem pagamento em andamento na conta                                                | "Este boleto já tem um pagamento em andamento nesta conta."                                           | Não                              |
| E14    | Senha ou token errados                                                                             | Mensagem padrão de confirmação inválida (SDD-01)                                                      | Não, e a confirmação não é gasta |
| E15    | Sem permissão                                                                                      | "Você não tem permissão para esta operação."                                                          | Não                              |
| E16    | Conta bloqueada ou encerrada                                                                       | Mensagem de conta indisponível (SDD-03)                                                               | Não                              |
| E17    | DDA sem adesão                                                                                     | "Ative o DDA para ver seus boletos."                                                                  | Não                              |
| E18    | DDA já ativo                                                                                       | "O DDA já está ativo para esta empresa."                                                              | Não                              |
| E19    | Boleto do DDA que não é da empresa                                                                 | "Este boleto não está disponível no DDA."                                                             | Não                              |
| E20    | Agendado falhou no dia (valor mudou, boleto pago, saldo, base fora)                                | Situação **Falhou** no painel e no DDA, com o motivo. Aviso ativo (e-mail, push) é de outro SDD       | Não                              |

### 1.4 Regras aplicadas

Código e consulta: RN-BD-01 a 10 (SDD-06 R6-01 a R6-11). Valor: RN-BD-11 a 17 (R6-12 e R6-13, R6-14 reconsulta). Horário e data: RN-BD-18 a 20 e 24 (R6-15 a R6-18, R6-30). Saldo, limite, alçada e fila: RN-BD-25 a 27 (R6-19 a R6-28). Liquidação e devolução: RN-BD-21, 22 e 29 (R6-31 a R6-33). Comprovante: RN-BD-28 (R6-34, R6-35). DDA: RN-BD-30 a 38 (R6-40 a R6-46). Auditoria e falha da base: RN-BD-39 e 40.

### 1.5 Origem

- **Histórias:** H8.11 (ver e pagar os boletos emitidos contra a minha empresa) e F7.4 (pagar boleto), em `backlog/indice.md`; épico [E07](../epicos/E07-transferir-e-pagar.md). Dentro da área de Aprovações: RN-BD-27 (épico E09).
- **SDD:** SDD-06 (boleto e DDA), que depende do SDD-00 (fundação), SDD-04 (fila de Aprovações, limites, agendados), SDD-01 (confirmação por senha e token), SDD-02 (permissões e alçada) e SDD-03 (conta e saldo).
- **Fora deste caso de uso:** contas de consumo e tributos (arrecadação, DARF), débito automático do DDA, pagamento em lote por planilha ou CNAB, boleto **emitido** pelo cliente (cobrança), integração real com a Núclea.

---

## 2. Diagrama de atividade

**Legenda:** losangos são decisões; retângulos arredondados são pontos de saída (o resultado para o cliente); as raias mostram quem faz cada passo. Fluxos A1 (agendar), A2 (aprovação) e A7 (DDA) aparecem como ramos. Origem: **SDD-06** (seções 5 e 6, regras R6-xx) e **RN-BD-xx** das regras do PO. As decisões de limite, alçada e aprovação seguem R6-23 a R6-26.

```mermaid
flowchart TD
  subgraph CLI["Cliente (Operador ou Master)"]
    A1["Escolhe origem: digitar o código<br/>ou lista do DDA"]
    A2["Informa o código<br/>ou escolhe boleto do DDA"]
    A3["Vê dados e valor do dia<br/>e escolhe valor e data"]
    A4["Confirma com senha e token"]
    A5["Vê o comprovante"]
  end
  subgraph SIS["Sistema (core)"]
    S1{"Código válido?<br/>dígitos e tamanho"}
    S1b{"Boleto de cobrança?<br/>não começa com 8"}
    S2{"Base respondeu<br/>e achou o boleto?"}
    S3{"Boleto em aberto?"}
    S4{"Valor e data<br/>aceitos pela base?"}
    S5{"Consulta ainda<br/>válida? 15 min"}
    S6{"Já há pagamento em<br/>andamento do boleto?"}
    S7{"Acima da alçada<br/>ou do limite?"}
    S8{"Data escolhida<br/>é hoje?"}
    S9["Grava pagamento agendado<br/>sem reservar saldo"]
    S10["Reconsulta a base<br/>antes de debitar"]
    S11{"Mesmo boleto, aberto<br/>e mesmo valor?"}
    S12{"Saldo disponível<br/>suficiente?"}
    S13["Debita a conta,<br/>grava comprovante e consome limite"]
    S14["Entrega ao banco recebedor<br/>STR se 250 mil ou mais"]
    S15["Liquidado"]
  end
  subgraph APR["Aprovações"]
    P1["Item entra na fila<br/>sem conferir saldo"]
    P2{"Todos aprovaram<br/>antes do fim do dia?"}
  end
  subgraph EXT["Base de boletos e banco recebedor"]
    X1["Consulta: valor, beneficiário,<br/>juros, multa, desconto, parcial"]
  end
  subgraph AGD["Sistema no dia agendado"]
    G1["Reconsulta a base<br/>6h, 12h e 16h"]
    G2{"Deu certo?"}
  end

  A1 --> A2 --> S1
  S1 -- "não" --> E1(["E1 Código inválido"])
  S1 -- "sim" --> S1b
  S1b -- "não" --> E2(["E2 Use Pagar contas e tributos"])
  S1b -- "sim, ou item do DDA" --> X1
  X1 --> S2
  S2 -- "base fora do ar" --> E5(["E5 Tente de novo em instantes"])
  S2 -- "não encontrou" --> E3(["E3 Boleto não encontrado"])
  S2 -- "sim" --> S3
  S3 -- "não, já pago ou cancelado" --> E4(["E4 Já foi pago ou cancelado"])
  S3 -- "sim" --> A3
  A3 --> S4
  S4 -- "fora da faixa, parcial negada<br/>ou data inválida" --> E9(["E9 a E11 Ajuste valor ou data"])
  S4 -- "sim" --> A4
  A4 --> S5
  S5 -- "venceu" --> E7(["E7 Consulte de novo"])
  S5 -- "sim" --> S6
  S6 -- "sim" --> E13(["E13 Pagamento em andamento"])
  S6 -- "não" --> S7
  S7 -- "sim" --> P1
  P1 --> P2
  P2 -- "reprovado, cancelado ou expirou" --> FIM1(["Não debita<br/>situação final registrada"])
  P2 -- "sim" --> S8
  S7 -- "não" --> S8
  S8 -- "não, data futura" --> S9
  S9 --> G1
  G1 --> G2
  G2 -- "valor mudou, boleto pago<br/>ou não encontrado" --> E20(["E20 Falhou na hora<br/>não paga e avisa"])
  G2 -- "saldo ou base fora,<br/>ainda há tentativa" --> G1
  G2 -- "sim" --> S12
  S8 -- "sim, hoje" --> S10
  S10 --> S11
  S11 -- "valor mudou" --> E8(["E8 Valor mudou<br/>confirme o novo valor"])
  S11 -- "já pago ou cancelado" --> E4
  S11 -- "base fora do ar" --> E5
  S11 -- "sim" --> S12
  S12 -- "não" --> E12(["E12 Saldo insuficiente"])
  S12 -- "sim" --> S13
  S13 --> A5
  S13 --> S14 --> S15
```

### 2.1 Diagrama do DDA (adesão, carga e pagamento)

**Legenda:** mostra a vida do DDA da empresa. Origem: **SDD-06**, R6-40 a R6-46, RN-BD-30 a RN-BD-38. O pagamento do boleto escolhido segue o diagrama da seção 2.

```mermaid
flowchart TD
  subgraph MST["Master da empresa"]
    M1["Lê o termo e adere ao DDA<br/>senha e token"]
    M2["Cancela a adesão<br/>senha e token"]
  end
  subgraph USR["Operador ou Master"]
    U1["Abre o DDA"]
    U2["Filtra, escolhe 1 a 100 boletos"]
    U3["Paga pelo fluxo do boleto<br/>consulta, valor, confirmação"]
    U4["Vê resultado por boleto<br/>pagos e recusados"]
  end
  subgraph SYS["Sistema"]
    D1{"Termo na versão vigente?"}
    D2{"Base aceitou a adesão?"}
    D3{"Já está ativo?"}
    D4["Cargas 7h, 12h e 18h<br/>novos e alterados"]
    D5{"Empresa aderida?"}
    D6["Mostra a lista: a vencer, vence hoje,<br/>vencido, em aprovação, agendado, pago"]
    D7["Cada boleto segue sozinho:<br/>alçada e limite por boleto"]
  end

  M1 --> D3
  D3 -- "sim" --> F1(["E18 DDA já ativo"])
  D3 -- "não" --> D1
  D1 -- "não" --> F2(["Recarrega o termo"])
  D1 -- "sim" --> D2
  D2 -- "recusou" --> F3(["Adesão recusada<br/>mensagem da base"])
  D2 -- "sim" --> D4
  U1 --> D5
  D5 -- "não" --> F4(["E17 Ative o DDA"])
  D5 -- "sim" --> D6 --> U2 --> U3 --> D7 --> U4
  M2 --> F5(["Boletos somem da lista<br/>pagos ficam no histórico"])
```

---

## 3. Potencial de negócio

### 3.1 Regras de negócio e normas oficiais

Consulta de 19/12/2026. Onde só li material secundário, está marcado **verificar**. Não há valor regulatório inventado.

| #   | Regra                                                                                                                                                                                                                                                                               | Fonte e data                                                                                                                                                                                          | Status                                                           |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| N1  | **Liquidação entre bancos**: boleto de **R$ 250.000,00 ou mais** é liquidado pelo STR no mesmo dia, em até **60 minutos** do pagamento (exceção só para apurar indício de irregularidade); abaixo, por compensação ou pelo mesmo procedimento do STR, a critério do banco recebedor | Res. BCB 443/2024, arts. 16 e 19; lida em cópia de terceiros em 18/12/2026; a busca de 19/12 achou a resolução (publicada em 12/12/2024, em vigor desde 03/02/2025) mas **não** reconfirmou o art. 16 | [firme], conferir em normativos.bcb.gov.br                       |
| N2  | **Devolução e acerto** usam o sistema da liquidação original: pelo STR até as 12h; por automação, até o dia útil seguinte                                                                                                                                                           | Res. BCB 443/2024, art. 18, §§1º e 2º (18/12/2026)                                                                                                                                                    | [firme]                                                          |
| N3  | **Alterações posteriores**: a Res. BCB 467 (30/04/2025) e a Res. BCB 515 (21/10/2025) alteraram a 443 (a 515 trata do boleto dinâmico). Preciso conferir se os arts. 16 a 19 mudaram                                                                                                | legisweb.com.br, busca de 19/12/2026                                                                                                                                                                  | **verificar** o texto consolidado                                |
| N4  | A norma **não fixa** valor mínimo, máximo, juros nem multa de boleto. Teto e piso são do banco; encargos são do beneficiário                                                                                                                                                        | Res. BCB 443/2024, lida na íntegra (18/12/2026)                                                                                                                                                       | [firme]                                                          |
| N5  | Todo boleto de cobrança tem registro na base centralizada (Núclea). Boleto não encontrado ou com dados diferentes do registro **não se paga**; é a defesa contra boleto falso                                                                                                       | Res. BCB 443, art. 3º, VIII e art. 12; cartilhas do Bradesco e do Itaú sobre a Nova Plataforma de Cobrança (busca de 19/12/2026, material secundário)                                                 | [firme no princípio], detalhe **verificar** no manual Núclea     |
| N6  | Boleto pode ser pago a qualquer hora e dia, inclusive fim de semana e feriado; a liquidação financeira é no dia útil                                                                                                                                                                | Convenção do boleto e NPC (Núclea). Res. 443, art. 20, III delega horários à convenção. A busca de 19/12 **não** confirmou o 24x7                                                                     | [mercado], **verificar** (manual Núclea)                         |
| N7  | Boleto vencido em dia não útil paga sem encargo no dia útil seguinte                                                                                                                                                                                                                | Prática Febraban e NPC (sem texto oficial lido)                                                                                                                                                       | [mercado], **verificar**                                         |
| N8  | Fator de vencimento reiniciou em 1000 em 22/02/2025; o vencimento que vale é o da base, não o do código                                                                                                                                                                             | Febraban, via material secundário (18/12/2026)                                                                                                                                                        | [mercado], **verificar** a janela                                |
| N9  | **DDA**: lista os boletos registrados contra o CNPJ; uma instituição por documento; adesão e cancelamento pelo cliente. Só funciona com boleto registrado                                                                                                                           | Manual DDA do Bradesco e cartilhas da NPC (busca de 19/12/2026, material secundário); a Res. 443 não menciona o DDA                                                                                   | [mercado], **verificar** no manual Núclea (exige credenciamento) |
| N10 | Multa moratória em contrato de consumo é limitada a 2%; contrato entre empresas segue o que foi contratado. Cabe ao beneficiário, não ao pagador                                                                                                                                    | Lei 8.078/1990, art. 52, §1º (18/12/2026)                                                                                                                                                             | informativo, **verificar** texto atual                           |
| N11 | Dados de terceiros no DDA (beneficiário, valores) pedem acesso auditado e retenção definida                                                                                                                                                                                         | Lei 13.709/2018 (LGPD)                                                                                                                                                                                | **verificar** prazo de retenção                                  |
| N12 | Limite noturno específico para boleto: **não confirmado**. Pista: Res. BCB 142/2021                                                                                                                                                                                                 | 18/12/2026, sem leitura do texto                                                                                                                                                                      | [dúvida] D3. Não aplicar até confirmar                           |

### 3.2 Riscos e como o fluxo os trata

| Risco                                                              | Tipo                         | Como o fluxo trata                                                                                                                                                                                                      |
| ------------------------------------------------------------------ | ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Boleto falso** ou adulterado (golpe do boleto)                   | Fraude                       | Todo pagamento passa pela consulta à base; sem registro, não paga (E3). Código com dígito errado nem chega à base (E1). A tela mostra beneficiário e documento mascarado para o cliente conferir **antes** de confirmar |
| **Boleto trocado**: o beneficiário real é outro que não o esperado | Fraude                       | Hoje o beneficiário sai do código sem registro, o que é um furo. Com a consulta, o nome vem da base. Oportunidade: lista de **beneficiários confiáveis** (ver O3)                                                       |
| **Valor mudou** (juros, desconto vencido) entre a tela e o débito  | Operacional                  | Reconsulta antes de debitar; se mudou, pede nova confirmação (E8). Agendado: não paga e avisa                                                                                                                           |
| **Pagar duas vezes** o mesmo boleto                                | Operacional                  | Um pagamento em andamento por boleto e conta; pedido repetido não debita de novo; base marca como pago. Duas contas diferentes pagando o mesmo boleto: a base decide e a duplicidade vira devolução                     |
| **Base (Núclea) fora do ar**                                       | Operacional                  | Não debita e informa (E5). Sem pagamento "às cegas"                                                                                                                                                                     |
| **Funcionário paga o que não devia**                               | Fraude interna               | Senha e token em todo pagamento; alçada por usuário; acima dela ou do limite vai para dupla aprovação; quem inicia não aprova o próprio pedido                                                                          |
| **Aprovador aprova um número e sai outro**                         | Fraude e risco de reclamação | O valor é reconsultado na aprovação final; se mudou, o voto cai e o item volta para refazer                                                                                                                             |
| **Prazo de 60 min do STR estourado**                               | Regulatório                  | O sistema registra o instante do débito e da liquidação e grava alerta se passar de 60 min para boleto de R$ 250.000,00 ou mais                                                                                         |
| **Devolução ou acerto fora do prazo**                              | Regulatório                  | Fluxo próprio da retaguarda, com motivo e protocolo; limite consumido volta                                                                                                                                             |
| **Vazamento de dado de terceiro** (DDA)                            | LGPD                         | Documentos mascarados; lista só da empresa titular; acesso da retaguarda só com motivo; auditoria do acesso (D6-17 do SDD)                                                                                              |
| **Parceiro enxergando dado de outro**                              | Segurança                    | Todo dado leva o parceiro e a empresa; nada cruza (ADR-001)                                                                                                                                                             |
| **Boleto pago por Pix com QR Code** no mesmo boleto                | Operacional                  | A Res. 443 permite QR Code no boleto para pagar por Pix (busca de 19/12/2026). O fluxo precisa tratar a baixa do boleto, qualquer que seja o caminho de pagamento. **Verificar** com a Núclea                           |

### 3.3 Exceções e casos de borda do dia a dia do cliente PJ

| #   | Situação                                                                       | Tratamento recomendado                                                                                                                  |
| --- | ------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| B1  | Financeiro **cola o código com espaços e pontos**, copiado de PDF ou e-mail    | Ignora espaço, ponto e traço                                                                                                            |
| B2  | Boleto **vence no sábado**; cliente paga na segunda                            | Sem multa até o dia útil seguinte (RN-BD-20), valor vem da base                                                                         |
| B3  | Boleto **vencido há muito tempo**                                              | Paga com encargos que a base calcular; a tela exibe juros e multa separados                                                             |
| B4  | Fornecedor deu **desconto se pagar até dia X**; cliente agenda depois do dia X | Para agendar, consulta o valor **da data escolhida**; se a base não souber calcular, avisa que o valor pode mudar no dia (SDD-06 R6-11) |
| B5  | **Valor livre**: boleto de doação ou parcela sem valor fixo                    | Cliente digita o valor, dentro da faixa da base                                                                                         |
| B6  | **Parcial**: cliente quer pagar parte                                          | Só se a base autorizar; o saldo continua devendo                                                                                        |
| B7  | **Pagamento de R$ 300.000,00**                                                 | Passa pelo limite e pela alçada; vai para Aprovações; liquida pelo STR em 60 min                                                        |
| B8  | O **aprovador demora** e o dia acaba                                           | Item expira no fim do dia da data escolhida; não é pago em data que o cliente não escolheu                                              |
| B9  | **Agendado e sem saldo** no dia                                                | Tenta às 6h, 12h e 16h; se continuar sem saldo, falha às 16h, na última tentativa, e avisa                                              |
| B10 | Cliente **agenda e depois paga no código** o mesmo boleto                      | Bloqueia com "já tem um pagamento em andamento" (E13)                                                                                   |
| B11 | Cliente **paga pelo código** um boleto que também está no DDA                  | O DDA mostra como pago (liga pelo número do boleto na base)                                                                             |
| B12 | **Pagou errado** (boleto errado, valor errado)                                 | Não há estorno pelo canal; atendimento abre devolução com o banco recebedor                                                             |
| B13 | **Boleto de outra empresa** do grupo                                           | Pode pagar com a conta que tem saldo; o comprovante mostra o pagador do boleto e quem pagou (RN-BD-09)                                  |
| B14 | **Boleto de conta de luz, água ou imposto** (48 números)                       | Redireciona para Pagar contas e tributos (E2)                                                                                           |
| B15 | **Contador ou assistente** só pode ver, não pagar                              | Vê a lista do DDA e o painel, sem botão de pagar (sem permissão, E15)                                                                   |
| B16 | **Troca de banco do DDA**: empresa ativa o DDA em outro banco                  | A base mantém uma instituição por CNPJ; o termo avisa que pode desativar a outra                                                        |
| B17 | **Fim de ano e feriados**: calendário de dias úteis desatualizado              | Calendário de feriados é cadastro do banco; falta de cadastro vira pagamento no dia errado (ver D6)                                     |
| B18 | **Lote do DDA** com 100 boletos, alguns acima da alçada                        | Cada um decide sozinho: alguns pagam na hora, outros vão para Aprovações                                                                |

### 3.4 Oportunidades de diferenciação

| #   | Oportunidade                                                                                                                                                     | O que os melhores bancos PJ fazem                                                                                                                                       | Fonte                                                                                                                                                                                                                                                        | Sugestão                                                                                                                                                                    |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| O1  | **Pagamento recorrente automático** de contas fixas (aluguel, assinaturas B2B), usando o **Pix Automático** no lugar do débito automático de boleto entre bancos | Pix Automático (lançado em 16/06/2025) substitui o débito automático de boleto entre bancos; Itaú PJ gerencia pagamentos agendados por boleto, débito automático ou Pix | [Cora](https://www.cora.com.br/blog/pix-debito-automatico/), [Itaú](https://blog.itau.com.br/empresas/pix-automatico), [C6](https://www.c6bank.com.br/blog/pix-automatico-empresas), consulta de 19/12/2026 (material de bancos, **verificar** regra no BCB) | Fica para outra fase do DDA automático (RN-BD-34). Preparar o cadastro de "autorização prévia"                                                                              |
| O2  | **Agenda de pagamentos** única: boletos agendados, em aprovação e DDA a vencer num só calendário, com saldo projetado                                            | Itaú PJ mostra agendados por boleto, débito automático e Pix num só lugar                                                                                               | [Itaú](https://blog.itau.com.br/empresas/pix-automatico), 19/12/2026                                                                                                                                                                                         | O DDA já traz "vence hoje, a vencer, vencido, agendado, em aprovação"; o diferencial é cruzar com o saldo e avisar de falta de saldo antes do dia. Baixo esforço de produto |
| O3  | **Beneficiários confiáveis**: lista de fornecedores recorrentes; boleto de beneficiário novo pede confirmação extra ou dupla aprovação                           | Prática de antifraude de boleto; o registro na base já dá o nome real do beneficiário (Res. 443, art. 12; cartilhas NPC do Bradesco e do Itaú, 19/12/2026)              | [Bradesco, cartilha NPC](https://banco.bradesco/assets/pessoajuridica/pdf/solucoes-integradas/recebimentos/Cartilha_Nova_Plataforma_Cobranca_Jan18.pdf)                                                                                                      | Alto valor contra o golpe do boleto, sem custo de integração                                                                                                                |
| O4  | **DDA com pagamento em lote e regras de alçada por boleto** (já no SDD) e **conciliação** do pago com o ERP                                                      | Bancos PJ oferecem DDA com seleção em lote e exportação; o contrato do repositório já aceita 100 boletos                                                                | [Manual DDA Bradesco](https://banco.bradesco/assets/common/pdf/Manual-DDA-Internet-Banking.pdf), 19/12/2026                                                                                                                                                  | Exportar tabela e comprovantes em lote (CSV, PDF) ajuda o contador                                                                                                          |
| O5  | **Consulta de status do boleto** pela Núclea (boleto pago, baixado) como serviço                                                                                 | A Núclea lançou consulta de status de boleto, noticiada em 24/09/2026 para seguradoras                                                                                  | [CQCS, 24/09/2026](https://cqcs.com.br/noticia/consulta-de-status-de-boleto-da-nuclea-agiliza-o-acompanhamento-de-pagamentos-pelas-seguradoras/)                                                                                                             | Verificar se o serviço serve ao pagador; reduz a chance de pagar boleto já baixado                                                                                          |
| O6  | **Pagar boleto por QR Code de Pix** (boleto com QR) e **boleto dinâmico** entre empresas                                                                         | A Res. 443 permite QR Code no boleto para pagar via Pix e criou o boleto dinâmico para negociar títulos entre empresas                                                  | [Agência Gov, 01/2025](https://agenciagov.ebc.com.br/noticias/202501/bc-moderniza-normas-para-boletos-e-autoriza-pagamento-por-pix), 19/12/2026                                                                                                              | Ler o QR Code na câmera do app e tratar os dois caminhos no mesmo comprovante. **Verificar** regras da 515/2025                                                             |

---

## 4. Dúvidas para o Tide (com recomendação)

| #   | Dúvida                                                                                                                                                            | Recomendação                                                                                                                    |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| D1  | **Validade da consulta e janela de agendamento** (RN-BD-08, RN-BD-24; D6-03)                                                                                      | 15 minutos e 365 dias, como configuração do parceiro                                                                            |
| D2  | **Horário de corte do dia** (RN-BD-19; D6-02): depois do corte, a data de pagamento do comprovante vira o dia útil seguinte                                       | 20:00, configurável por parceiro, até a operação dizer o corte oficial                                                          |
| D3  | **Limite noturno para boleto** (RN-BD-23; D6-05): as fontes divergem (um blog cita R$ 1.000 das 20h às 6h; a Res. 443 não diz isso; a Res. 142/2021 não foi lida) | Não aplicar regra de norma até o Compliance confirmar. O limite noturno de Pagamentos da conta já vale como limite do **banco** |
| D4  | **Quem adere ao DDA** (D6-06): a regra do PO diz "por quem tem poder"; a matriz não tem essa caixa                                                                | Só **Master**, com senha e token                                                                                                |
| D5  | **DDA automático** (D6-07, RN-BD-34): débito sem ação do usuário                                                                                                  | Fora desta fase; preparar a base para o Pix Automático (O1)                                                                     |
| D6  | **Alçada**: o SDD olha o valor de **cada boleto** e a alçada **do vínculo**; hoje o IB usa R$ 50.000,00 fixo e olha o **total do lote** no DDA                    | Por boleto, como o SDD. É regra mais justa e fácil de explicar; muda o comportamento da demonstração                            |
| D7  | **Confirmação**: a matriz diz só "Token"; o SDD pede senha **e** token (D4-12 do SDD-04)                                                                          | Senha e token, igual ao Pix e à TED                                                                                             |
| D8  | **Valor mudou na aprovação final** (D6-13): o voto cai e o item volta? Ou paga se o novo valor for menor?                                                         | Voto cai e refaz. Evita que o aprovador autorize um número e saia outro                                                         |
| D9  | **DDA de hoje paga só por lista de ids**, sem mostrar o valor do dia (D6-10): risco só em boleto vencido ou com desconto vencido                                  | Aceitar na transição e recusar itens cujo valor do dia difere do original, se o Tide não quiser o risco                         |
| D10 | **Boleto baixado no DDA** (D6-16): some da lista ou aparece como "cancelado"?                                                                                     | Sumir da lista                                                                                                                  |
| D11 | **Termo de adesão do DDA e retenção LGPD** (D6-08, D6-17): texto do jurídico                                                                                      | O jurídico escreve; o sistema guarda a versão aceita                                                                            |
| D12 | **Acesso aos manuais da Núclea**: o banco tem credenciamento para ler convenção, NPC e DDA? Quase todas as regras [mercado] dependem disso                        | Pedir o acesso agora, antes da integração real                                                                                  |
| D13 | **Contas de consumo e tributos (48 números)** e DARF: ficam em outro caso de uso                                                                                  | Abrir caso de uso próprio (D6-11)                                                                                               |
| D14 | **Res. 443 alterada pelas Res. 467 e 515**: o texto citado pode ter mudado                                                                                        | O PO confere a norma consolidada no site do BCB antes de fechar contrato                                                        |

**Divergências entre fontes encontradas:** (1) alçada por boleto (SDD-06) × total do lote (código de hoje) → D6; (2) "Token" (matriz) × senha e token (SDD) → D7; (3) o SDD-06 cita as regras como `boleto-e-dda.md`, o cartão cita `boleto-dda.md`; o arquivo real é `boleto-e-dda.md` (sem impacto); (4) limite noturno de boleto (blog × Res. 443) → D3.

---

## 5. Cartões sugeridos (visão de negócio)

Fatiamento sugerido para os devs, na ordem do SDD-06: leitura e consulta do boleto; pagamento imediato com comprovante; agendamento e tarefa do dia; pagamento pela fila de Aprovações; liquidação e devolução; DDA (adesão, carga, lista); pagar vários do DDA; painel de pagamentos e cancelamento; simulador da base para a demonstração.
