# UC-03 · Pix (enviar, receber e devolver)

**Cartão P89-PO-UC-PIX · área transferências e pagamentos · autor: PO · data: 19/12/2026**
Visão de negócio do core, escrita para o Tide. Sem termo técnico: só quem faz o quê, em que ordem, o que o cliente vê quando dá errado e qual regra manda.

**Fontes lidas:** [SDD-05 · Pix](../../arquitetura/sdd/SDD-05-pix.md) (como o core faz), [regras/pix.md](../regras/pix.md) (RN-PIX-xx, regra de negócio do PO), [épico E06 · Pix](../epicos/E06-pix.md) e o [índice do backlog](../backlog/indice.md) (história H17.14 do core).
**Norma:** as regras de norma (Regulamento do Pix, Res. BCB 1/2020, e manuais) estão no `regras/pix.md` com a fonte e a data da consulta (18/12/2026). Onde lá está "verificar", aqui também. Nada foi inventado.

## Como ler

- **Legenda do que vale em todo o documento:** **RN-PIX-xx** = regra do PO. **R5-xx** = regra do SDD-05 que a aplica. **[dúvida]** = as fontes divergem ou a norma não foi conferida; vem sempre com recomendação.
- O cliente é sempre uma **empresa** (o titular da conta é PJ). Quem opera é um **usuário da empresa** (Operador ou Master) com permissão de Incluir. Quem só tem Visualizar não envia nem devolve.
- O Pix funciona **24 horas, todos os dias** (RN-PIX-01, R5-01). Nenhuma regra recusa Pix por hora ou dia. Só o **limite noturno** e o horário dos pedidos de **chave** (8h às 20h) mudam por hora.

## Visão geral dos três casos

| Código  | Caso         | Ator principal                            | Em uma frase                                                                |
| ------- | ------------ | ----------------------------------------- | --------------------------------------------------------------------------- |
| UC-03.1 | Enviar Pix   | Usuário da empresa (Operador ou Master)   | Paga por chave, dados bancários, QR Code ou Copia e Cola, agora ou agendado |
| UC-03.2 | Receber Pix  | Outro banco ou outra conta do mesmo banco | O dinheiro entra na conta da empresa na hora, ligado à cobrança se houver   |
| UC-03.3 | Devolver Pix | Usuário da empresa que recebeu o Pix      | Devolve tudo ou parte do que recebeu, em até 90 dias                        |

Histórias de origem: **H6.2** (pagar), **H6.10** (ler QR Code), **H6.9** (agendado), **H6.5** (cobrar com QR Code), **H6.7** (extrato Pix), **H6.8** (devolver) e **H17.14** (Pix enviado, recebido e devolvido no core). SDD de origem: **SDD-05**; alçada e fila de aprovação vêm do **SDD-04** (R4-xx) e da permissão do **SDD-02**.

---

## UC-03.1 · Enviar Pix

| Campo                | Conteúdo                                                                                                                                                      |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Código**           | UC-03.1                                                                                                                                                       |
| **Ator**             | Usuário da empresa com permissão de Incluir (Operador ou Master). Apoios: o aprovador (quando passa da alçada) e o sistema (agendados).                       |
| **Objetivo**         | Pagar alguém por Pix, com o valor saindo da conta na hora (ou na data escolhida) e um comprovante com identificador único.                                    |
| **Pré-condição**     | Conta ativa (não bloqueada nem encerrada); usuário com permissão de Incluir; saldo disponível; produto Pix ligado para o parceiro.                            |
| **Resultado**        | Pix liquidado e comprovante com identificador (EndToEndId); ou Pix na fila de aprovação; ou Pix agendado; ou recusa com motivo e **nenhum débito**.           |
| **Regras aplicadas** | RN-PIX-02, 03, 04, 05, 06, 07, 21, 30, 32, 33, 34, 35, 36, 37, 38, 40 a 44, 50 a 55, 60 a 66, 95 · R5-02, 05, 06, 20 a 28, 30 a 35, 40 a 43, 50 a 55, 60 a 66 |
| **História e SDD**   | H6.2, H6.10, H6.9, H17.14 · SDD-05 (seções 4.2, 5, 7); SDD-04 (limites, fila de aprovação, tarefa de agendados)                                               |

### Fluxo principal (envio imediato, dentro da alçada, liquidado)

1. O usuário abre **Pagar com Pix** e escolhe como informar o destino: chave, agência e conta, QR Code ou Copia e Cola (RN-PIX-30).
2. O sistema **consulta** o destino e mostra: nome do recebedor, documento (CPF mascarado, CNPJ completo), banco e, se houver, a tarifa (RN-PIX-21, 32; R5-32). A consulta vale por **15 minutos** para um único envio (R5-31).
3. O usuário informa o **valor** (se o QR não trouxer valor fixo) e, se quiser, uma **mensagem** de até 140 caracteres (RN-PIX-35, 44).
4. O sistema mostra o **limite disponível** do período (dia ou noite) antes de confirmar ("limite dentro do formulário", SDD-04).
5. O usuário confirma com **senha e token** (RN-PIX-33).
6. O sistema confere, nesta ordem: permissão, valor mínimo (R$ 0,01), destino consultado, valor do QR, **limite por operação**, **alçada**, conta ativa, **saldo**, **limite do período** (R5-21).
7. Tudo certo e destino no **mesmo banco**: o dinheiro sai e entra na hora, sem passar pelo SPI (liquidação interna, RN-PIX-36). Destino em **outro banco**: o valor é debitado e o pedido segue ao SPI, que responde em até 8 segundos (R5-23).
8. O SPI liquida. O sistema mostra **"Pix enviado"** e o comprovante com valor, data e hora, pagador, recebedor, banco, EndToEndId e mensagem (RN-PIX-04, 37).
9. O Pix aparece no extrato, com o identificador, e consome o limite do período (RN-PIX-66).

### Fluxos alternativos

| Código | Quando                                              | O que acontece                                                                                                                                                                                                                                                              |
| ------ | --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A1     | **Valor acima da alçada** do usuário (RN-PIX-33)    | O Pix vai para **Aprovações**. **Nada é debitado nem reservado** enquanto espera. Quem aprova não pode ser quem iniciou. Aprovado, o Pix segue o mesmo caminho do passo 6 em diante, já com a alçada conferida. Reprovado, cancelado ou vencido: não sai nada (R5-40 a 43). |
| A2     | **Agendar** (data a partir de amanhã, até 730 dias) | O sistema guarda o destino que foi consultado e **não reserva saldo** (RN-PIX-50, 54). Na data, executa como um Pix normal, inclusive sábado, domingo e feriado. Pode ser recorrente (semanal até anual, com data final ou número de ocorrências, RN-PIX-55).               |
| A3     | **Cancelar ou editar um agendado**                  | Cancela-se até **23h59 do dia anterior**; editar é cancelar e criar outro, sem tarifa (RN-PIX-53, R5-63, 64).                                                                                                                                                               |
| A4     | **QR Code com valor fixo**                          | O valor não pode ser alterado (RN-PIX-44). QR sem valor: o usuário digita.                                                                                                                                                                                                  |
| A5     | **QR dinâmico com vencimento (cobrança)**           | O valor final é o que o recebedor calcula **na data do pagamento** (juros, multa, desconto). O pagador não altera (RN-PIX-43).                                                                                                                                              |
| A6     | **Agendado cai no período noturno**                 | O limite noturno vale pela hora da **execução**, não da data em que foi agendado (RN-PIX-63).                                                                                                                                                                               |
| A7     | **Pix com SPI sem resposta**                        | O cliente vê **"Processando"**. O sistema pergunta de novo a cada 30 segundos. Depois de 30 minutos sem resposta, fica **"Em verificação"**: o dinheiro continua debitado e a retaguarda decide. **Não há segundo débito** (RN-PIX-04, 05; R5-24).                          |
| A8     | **Duplo clique ou repetição de rede**               | O mesmo pedido nunca debita duas vezes (RN-PIX-05).                                                                                                                                                                                                                         |

### Erros e a mensagem que o cliente vê

| Situação                                                              | Mensagem ao cliente                                                                                                    | Regra            |
| --------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | ---------------- |
| Valor zero ou negativo                                                | Informe um valor maior que zero.                                                                                       | RN-PIX-02        |
| Chave não existe                                                      | Chave Pix não encontrada.                                                                                              | RN-PIX-21        |
| Muitas consultas seguidas (proteção contra varredura)                 | Muitas consultas seguidas. Aguarde um minuto.                                                                          | RN-PIX-21, R5-30 |
| Consulta de chave fora do ar                                          | Não foi possível consultar a chave agora. Tente de novo em instantes.                                                  | R5-30            |
| Consulta vencida (mais de 15 minutos)                                 | Consulte a chave de novo.                                                                                              | R5-31            |
| Código Pix com erro                                                   | Código Pix inválido.                                                                                                   | RN-PIX-40        |
| QR de Pix Saque ou Pix Troco                                          | Este tipo de Pix não é aceito aqui.                                                                                    | RN-PIX-48        |
| Valor do QR alterado                                                  | O valor deste código não pode ser alterado.                                                                            | RN-PIX-44        |
| Cobrança dinâmica já paga                                             | Esta cobrança já foi paga.                                                                                             | RN-PIX-42        |
| Cobrança removida ou vencida                                          | Esta cobrança não está mais disponível.                                                                                | RN-PIX-42        |
| Conta de destino não encontrada (dados bancários)                     | Conta de destino não encontrada. Confira os dados.                                                                     | R5-35            |
| Conta bloqueada ou encerrada                                          | Esta conta está bloqueada para enviar Pix. Fale com o banco.                                                           | RN-PIX-06        |
| Sem saldo                                                             | Saldo insuficiente.                                                                                                    | RN-PIX-34        |
| Passou do limite noturno                                              | Este Pix passa do seu limite noturno. Disponível agora: R$ X. Você pode ajustar o limite em Limites da conta.          | RN-PIX-64        |
| Passou do limite diário                                               | Este Pix passa do seu limite diário. Disponível hoje: R$ X.                                                            | RN-PIX-64        |
| Senha ou token errados                                                | Senha ou token inválidos.                                                                                              | SDD-05 (erros)   |
| Sem permissão de Incluir                                              | Você não tem permissão para esta operação.                                                                             | SDD-05 (erros)   |
| Data de agendamento hoje ou passada                                   | Escolha uma data a partir de amanhã.                                                                                   | R5-60            |
| Banco do recebedor recusa (conta encerrada, titular não confere etc.) | Não foi possível concluir o Pix. O valor voltou para a sua conta. (a tela mostra também o motivo em linguagem simples) | RN-PIX-38, R5-23 |
| Chave do agendado mudou de dono                                       | O destino da chave mudou. O Pix agendado não foi enviado.                                                              | RN-PIX-52        |
| Agendado sem saldo na data                                            | Aviso de **"não realizado"** (tenta de novo no mesmo dia, depois desiste e avisa)                                      | RN-PIX-51, R5-65 |

### Diagrama de atividade · Enviar Pix

**Legenda:** retângulo = passo; losango = decisão; as raias são **Usuário**, **Sistema (core)**, **Aprovador / SPI** e **Sistema na data do agendado**. Verde = termina bem; vermelho = termina recusado, sem débito. O agendamento só confere permissão, limite por operação, alçada e conta ativa; **saldo e limite do período são conferidos na execução** (RN-PIX-54, R5-65). Na data, às 6h, o sistema consulta a chave de novo (RN-PIX-52), segue o envio imediato sem nova alçada e, se falhar, tenta às 12h; falhando de novo, avisa "não realizado" (RN-PIX-51). Origem: SDD-05 R5-21 a R5-26, R5-40 a R5-43, R5-60 a R5-65; regras RN-PIX-33 a 38 e 50 a 66; histórias H6.2, H6.9 e H17.14.

```mermaid
flowchart TD
  subgraph U["Usuário da empresa"]
    U1["Escolhe como pagar: chave, conta, QR ou Copia e Cola"]
    U2["Informa valor, mensagem e, se quiser, a data do agendamento"]
    U3["Confirma com senha e token"]
    U4["Vê Pix enviado e comprovante"]
  end
  subgraph S["Sistema (core)"]
    S1["Consulta o destino e mostra nome, banco e tarifa"]
    S2{"Consulta válida e código ok?"}
    S3{"Tem permissão de Incluir e senha e token certos?"}
    S4{"Valor dentro do limite por operação?"}
    S5{"Valor acima da alçada do usuário?"}
    S6{"Conta ativa?"}
    S7{"Saldo disponível cobre o valor?"}
    S8{"Cabe no limite do período dia ou noite?"}
    S9{"Foi pedido agendamento?"}
    S10["Guarda o destino e agenda, sem conferir saldo nem limite do período"]
    S11{"Destino no mesmo banco?"}
    S12["Liquida na hora entre as duas contas"]
    S13["Debita e envia ao SPI"]
    S14["Grava o lançamento e consome o limite"]
    S15["Estorna o débito e devolve o limite"]
    S16["Fica Em verificação e a retaguarda decide, sem novo débito"]
  end
  subgraph A["Aprovador e SPI"]
    A1["Fila de Aprovações, nada é debitado"]
    A2{"Outro usuário aprova?"}
    A3{"SPI responde em até 8 s?"}
    A4{"SPI liquidou?"}
  end
  subgraph X["Sistema na data do agendado"]
    X1["6h: consulta a chave de novo"]
    X2{"O dono da chave é o mesmo?"}
    X3{"Conta ativa, saldo e limite do período ok? Sem nova alçada"}
    X4["Espera e tenta de novo às 12h"]
    X5{"Segunda tentativa ok?"}
  end
  U1 --> S1 --> S2
  S2 -- "não" --> E1["Recusa: chave não encontrada, código inválido, consulta vencida"]
  S2 -- "sim" --> U2 --> U3
  U3 --> S3
  S3 -- "não" --> E2["Recusa: sem permissão ou senha e token inválidos"]
  S3 -- "sim" --> S4
  S4 -- "não" --> E3["Recusa: limite excedido, mostra o disponível"]
  S4 -- "sim" --> S5
  S5 -- "sim" --> A1 --> A2
  A2 -- "não: reprova, cancela ou vence" --> E4["Nada sai da conta"]
  A2 -- "sim" --> S6
  S5 -- "não" --> S6
  S6 -- "não" --> E5["Recusa: conta bloqueada para enviar Pix"]
  S6 -- "sim" --> S9
  S9 -- "sim" --> S10 --> F1["Agendado, executa na data"]
  S9 -- "não" --> S7
  F1 --> X1 --> X2
  X2 -- "não" --> E8["O destino da chave mudou. O Pix agendado não foi enviado."]
  X2 -- "sim" --> X3
  X3 -- "sim" --> S11
  X3 -- "não" --> X4 --> X5
  X5 -- "sim" --> S11
  X5 -- "não" --> E9["Aviso de não realizado"]
  S7 -- "não" --> E6["Recusa: Saldo insuficiente"]
  S7 -- "sim" --> S8
  S8 -- "não" --> E3
  S8 -- "sim" --> S11
  S11 -- "sim" --> S12 --> S14 --> U4
  S11 -- "não" --> S13 --> A3
  A3 -- "não, após 30 min" --> S16
  A3 -- "sim" --> A4
  A4 -- "sim" --> S14
  A4 -- "não, rejeitado" --> S15 --> E7["Não foi possível concluir o Pix. O valor voltou para a sua conta."]
  style U4 fill:#d9f2d9,stroke:#2b7a2b,color:#000
  style F1 fill:#d9f2d9,stroke:#2b7a2b,color:#000
  style E1 fill:#f9d6d6,stroke:#a02020,color:#000
  style E2 fill:#f9d6d6,stroke:#a02020,color:#000
  style E3 fill:#f9d6d6,stroke:#a02020,color:#000
  style E4 fill:#f9d6d6,stroke:#a02020,color:#000
  style E5 fill:#f9d6d6,stroke:#a02020,color:#000
  style E6 fill:#f9d6d6,stroke:#a02020,color:#000
  style E7 fill:#f9d6d6,stroke:#a02020,color:#000
  style E8 fill:#f9d6d6,stroke:#a02020,color:#000
  style E9 fill:#f9d6d6,stroke:#a02020,color:#000
```

---

## UC-03.2 · Receber Pix

| Campo                | Conteúdo                                                                                                                                                                    |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Código**           | UC-03.2                                                                                                                                                                     |
| **Ator**             | O **pagador** (outro banco ou outra conta do mesmo banco). O usuário da empresa participa antes, ao **cadastrar chave** e **gerar QR Code de cobrança**. O sistema credita. |
| **Objetivo**         | Creditar na hora o Pix que chega e ligá-lo à cobrança que o originou, quando houver.                                                                                        |
| **Pré-condição**     | A empresa tem ao menos uma chave ativa (ou passa agência e conta) e, se cobrou por QR, o QR está ativo.                                                                     |
| **Resultado**        | Valor creditado, lançamento "Pix recebido" no extrato, cobrança marcada como concluída (QR dinâmico); ou recebimento recusado com o motivo devolvido ao banco do pagador.   |
| **Regras aplicadas** | RN-PIX-10 a 22, 39, 41, 42, 45, 46, 97 · R5-10 a 19, 45 a 49, 70 a 72                                                                                                       |
| **História e SDD**   | H6.6 (minhas chaves), H6.5 (cobrar com QR Code), H6.7 (extrato Pix), H17.14 · SDD-05 (seções 3.8, 3.9, 5)                                                                   |

### Fluxo principal

1. A empresa tem uma **chave Pix ativa** (CNPJ, e-mail, celular ou aleatória). Pedidos de chave só entre **8h e 20h** (RN-PIX-18). Celular e e-mail pedem um **código de confirmação** enviado ao próprio número ou e-mail (RN-PIX-14).
2. Para cobrar, o usuário abre **Cobrar** e gera um **QR Code**: **estático** (reutilizável, valor opcional, sem validade) ou **dinâmico** (uma cobrança, um pagamento, validade de 24 h ajustável de 1 hora a 30 dias) (RN-PIX-41, 42, 46).
3. O pagador paga pela chave, pelo QR ou pelo Copia e Cola.
4. O Pix chega pelo SPI (ou direto, se o pagador é do mesmo banco).
5. O sistema acha a conta pela chave ou por agência e conta e confere que a conta pode receber (ativa ou bloqueada recebe; encerrada recusa) (R5-46).
6. O sistema **credita na hora** e grava o lançamento com identificador, valor, pagador e mensagem (RN-PIX-39).
7. Se o Pix traz o identificador de uma cobrança da empresa, o sistema o **liga à cobrança** (RN-PIX-45). QR dinâmico passa a **concluído** e não aceita novo pagamento.
8. O extrato mostra o Pix recebido; o comprovante traz o identificador (RN-PIX-37). **Receber não consome limite** (R5-47).

### Fluxos alternativos

| Código | Quando                                                  | O que acontece                                                                                                                                                                       |
| ------ | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| A1     | QR estático pago várias vezes                           | Cada pagamento é creditado e ligado ao mesmo QR (RN-PIX-41, R5-71).                                                                                                                  |
| A2     | Pix sem cobrança conhecida                              | Entra como **"recebimento sem identificação"** (RN-PIX-45).                                                                                                                          |
| A3     | Pix chega para QR dinâmico já pago, vencido ou removido | O dinheiro **é creditado** (é do cliente), sem ligar à cobrança, e vira aviso interno (R5-48).                                                                                       |
| A4     | O mesmo Pix chega duas vezes                            | Credita **uma só vez**; a repetição devolve o mesmo resultado (R5-49).                                                                                                               |
| A5     | Chave de outro dono (celular ou e-mail)                 | A empresa pode pedir **reivindicação** ou **portabilidade**; o dono atual tem 7 dias para responder e quem pede confirma até o 30º dia (RN-PIX-16, 17). **[dúvida D-A: ver abaixo]** |
| A6     | Outro banco pede uma chave desta conta                  | A chave continua funcionando, a empresa é avisada e um usuário com Incluir confirma ou recusa (R5-18).                                                                               |
| A7     | Banco do DICT fora do ar no cadastro                    | A chave fica **"Chave em registro"** e o sistema tenta de novo até 24 h (RN-PIX-15).                                                                                                 |
| A8     | Pix recebido entra em MED (contestação por fraude)      | Parte do valor pode ficar **bloqueada**; a empresa vê o valor, o motivo e o prazo e pode apresentar defesa (RN-PIX-82, 84). Ver "Dúvidas".                                           |

### Erros e a mensagem que o cliente vê

| Situação                                        | Mensagem ao cliente                                                             | Regra     |
| ----------------------------------------------- | ------------------------------------------------------------------------------- | --------- |
| Chave já está na conta                          | Esta chave já está cadastrada na sua conta.                                     | RN-PIX-13 |
| CNPJ da chave diferente do titular              | O CPF/CNPJ da chave precisa ser o do titular da conta.                          | RN-PIX-11 |
| Passou de 20 chaves                             | Você atingiu o limite de chaves desta conta.                                    | RN-PIX-12 |
| Código de confirmação errado ou vencido         | Código inválido ou expirado. Peça um novo.                                      | RN-PIX-14 |
| Pedido de chave fora das 8h às 20h              | Este pedido funciona das 8h às 20h. Tente de novo nesse horário.                | RN-PIX-18 |
| Chave aguardando registro                       | Chave em registro                                                               | RN-PIX-15 |
| Validade de QR fora de 1 hora a 30 dias         | Escolha uma validade entre 1 hora e 30 dias.                                    | R5-70     |
| Remover QR já pago                              | Este QR Code já foi pago.                                                       | R5-72     |
| Gerar QR com chave que não está ativa           | Escolha uma chave Pix ativa.                                                    | R5-70     |
| Conta encerrada recebendo Pix (lado do pagador) | O pagador vê: Não foi possível concluir o Pix. O valor voltou para a sua conta. | RN-PIX-38 |

### Diagrama de atividade · Receber Pix

**Legenda:** raias **Pagador**, **Banco central (SPI)** e **Core (nosso banco)**; losango = decisão. Verde = crédito feito; vermelho = recusado. Origem: SDD-05 R5-45 a R5-49, R5-70 a R5-72; regras RN-PIX-39, 41, 42, 45; histórias H6.5 e H17.14.

```mermaid
flowchart TD
  subgraph P["Pagador"]
    P1["Paga por chave, QR Code ou Copia e Cola"]
  end
  subgraph B["SPI ou liquidação interna"]
    B1["Entrega o Pix com identificador EndToEndId"]
  end
  subgraph C["Core (nosso banco)"]
    C1["Acha a conta pela chave ou por agência e conta"]
    C2{"Conta existe e não está encerrada?"}
    C3{"Esse EndToEndId já foi creditado?"}
    C4["Credita na hora e grava o lançamento Pix recebido"]
    C5{"Traz o identificador de uma cobrança da empresa?"}
    C6{"QR é dinâmico e ainda ativo?"}
    C7["Liga ao QR e marca como concluído"]
    C8["Liga ao QR estático, que continua valendo"]
    C9["Credita sem ligar e avisa internamente"]
    C10["Entra como recebimento sem identificação"]
    C11["Registra recusa e devolve a rejeição ao banco do pagador"]
    C12["Devolve o mesmo resultado sem novo crédito"]
    C13["Extrato mostra Pix recebido com comprovante"]
  end
  P1 --> B1 --> C1 --> C2
  C2 -- "não" --> C11
  C2 -- "sim" --> C3
  C3 -- "sim" --> C12
  C3 -- "não" --> C4 --> C5
  C5 -- "não" --> C10 --> C13
  C5 -- "sim" --> C6
  C6 -- "sim, dinâmico ativo" --> C7 --> C13
  C6 -- "estático" --> C8 --> C13
  C6 -- "dinâmico pago, vencido ou removido" --> C9 --> C13
  style C13 fill:#d9f2d9,stroke:#2b7a2b,color:#000
  style C11 fill:#f9d6d6,stroke:#a02020,color:#000
```

---

## UC-03.3 · Devolver Pix

| Campo                | Conteúdo                                                                                                                                                                                            |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Código**           | UC-03.3                                                                                                                                                                                             |
| **Ator**             | Usuário da empresa com permissão de Incluir (devolução comum). A **retaguarda da Sinergia** conduz a devolução por **MED** (fraude ou falha operacional). O aprovador entra quando passa da alçada. |
| **Objetivo**         | Devolver ao pagador, total ou parcialmente, um Pix que a empresa recebeu; ou devolver o que o MED determinar.                                                                                       |
| **Pré-condição**     | Pix recebido e creditado, que **não** seja ele mesmo uma devolução; dentro de **90 dias** da liquidação; ainda existe saldo devolvível; conta ativa; saldo e limite suficientes.                    |
| **Resultado**        | Nova transferência de volta ao pagador, com identificador próprio que começa com "D" e referência ao Pix original; o total devolvido nunca passa do valor recebido.                                 |
| **Regras aplicadas** | RN-PIX-70 a 74, 80 a 85, 66, 33 · R5-40 a 43, R5-55, R5-80 a 85, R5-90 a 94                                                                                                                         |
| **História e SDD**   | H6.8 (devolver Pix), H6.7 (extrato Pix), H17.14 · SDD-05 (seções 4.2, 5 "Devolução" e "MED", 7)                                                                                                     |

### Fluxo principal (devolução comum pelo recebedor)

1. No **Extrato Pix**, o usuário abre um Pix recebido e clica em **Devolver** (RN-PIX-70).
2. O sistema mostra **quanto ainda pode ser devolvido** (valor recebido menos o que já foi devolvido ou está na fila) e até que data (R5-81, 82).
3. O usuário informa o **valor** (total ou parcial) e escolhe o **motivo**: erro do pagador, erro do banco, pedido do recebedor ou outro, com texto de até 140 caracteres (RN-PIX-71).
4. O usuário confirma com **senha e token**.
5. O sistema confere: permissão, prazo de 90 dias, saldo devolvível, **alçada**, conta ativa, **saldo** e **limite** (R5-80 a 83).
6. A devolução sai como um **novo Pix** para os dados do pagador original (interna se o Pix original foi interno), com identificador que começa com "D" (RN-PIX-70).
7. O pagador recebe **em tempo real** (RN-PIX-74). O comprovante e o extrato mostram a devolução ligada ao Pix original.

### Fluxos alternativos

| Código | Quando                                                          | O que acontece                                                                                                                                                                                                                                      |
| ------ | --------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A1     | **Devolução parcial, em duas vezes**                            | Exemplo: Ateliê Verde recebe R$ 300,00 e devolve R$ 100,00 e depois R$ 200,00: aceito. Mais R$ 0,01: recusado (RN-PIX-70).                                                                                                                          |
| A2     | **Valor acima da alçada**                                       | A devolução vai para **Aprovações**; nada sai antes da aprovação. Devoluções na fila **contam** no saldo devolvível, para duas não passarem juntas do valor (R5-82). **[dúvida D-B: alçada na devolução]**                                          |
| A3     | **Pagador pede a devolução** (erro ou não reconhece)            | O pedido avisa o recebedor, que decide. Não é obrigatório fora do MED (RN-PIX-73, R5-90).                                                                                                                                                           |
| A4     | **MED: pagador foi vítima de fraude ou falha operacional**      | O banco do pagador registra e notifica; o banco do recebedor **bloqueia cautelarmente** o valor; a retaguarda decide: devolver total, devolver parcial, liberar ou recusar. A empresa vê valor, motivo e prazo e pode se defender (RN-PIX-80 a 85). |
| A5     | **Devolução pelo MED**                                          | Sai por ordem do banco: **sem alçada, limite nem senha do cliente**. A soma com as devoluções comuns **nunca** passa do valor original (RN-PIX-85, R5-93).                                                                                          |
| A6     | **Devolução recebida pela empresa** (ela enviou, outro devolve) | Entra na hora como "Devolução de Pix recebida", mesmo com a conta bloqueada, e **não devolve limite** (RN-PIX-66, R5-85).                                                                                                                           |
| A7     | **Devolução de Pix recusado ou devolvido na hora**              | Nesse caso o limite consumido **volta** (RN-PIX-66).                                                                                                                                                                                                |
| A8     | **Conta de destino encerrada**                                  | O valor fica com o banco e a retaguarda resolve (RN-PIX-72, R5-85). **[dúvida D-C]**                                                                                                                                                                |

### Erros e a mensagem que o cliente vê

| Situação                                                    | Mensagem ao cliente                                              | Regra          |
| ----------------------------------------------------------- | ---------------------------------------------------------------- | -------------- |
| Valor passa do que foi recebido (ou do que ainda resta)     | O valor devolvido passa do valor recebido.                       | RN-PIX-70      |
| Fora do prazo de 90 dias                                    | O prazo para devolver este Pix terminou.                         | R5-81          |
| Pix que não é devolvível (já é devolução, ou não creditado) | Este Pix não pode ser devolvido.                                 | R5-80          |
| Sem saldo                                                   | Saldo insuficiente.                                              | RN-PIX-34      |
| Passou do limite                                            | Este Pix passa do seu limite noturno / diário. Disponível: R$ X. | RN-PIX-64      |
| Conta bloqueada                                             | Esta conta está bloqueada para enviar Pix. Fale com o banco.     | RN-PIX-06      |
| Senha ou token errados                                      | Senha ou token inválidos.                                        | SDD-05 (erros) |
| Já existe contestação (MED) para este Pix                   | Já existe uma contestação para este Pix.                         | R5-90          |
| Fora do prazo para contestar                                | Este Pix não pode mais ser contestado.                           | R5-90          |

### Diagrama de atividade · Devolver Pix

**Legenda:** raias **Usuário**, **Core** e **Retaguarda (MED)**; losango = decisão. A parte de cima é a devolução comum; a de baixo é a devolução por MED. Verde = devolvido; vermelho = recusado. Origem: SDD-05 R5-40 a R5-43, R5-80 a R5-85, R5-90 a R5-94; regras RN-PIX-70 a 85; história H6.8.

```mermaid
flowchart TD
  subgraph U["Usuário da empresa"]
    U1["Abre o Pix recebido no extrato e clica em Devolver"]
    U2["Informa valor e motivo"]
    U3["Confirma com senha e token"]
    U4["Vê a devolução no extrato com o Pix original"]
  end
  subgraph C["Core (nosso banco)"]
    C1{"Pix recebido, creditado e não é devolução?"}
    C2{"Dentro de 90 dias?"}
    C3{"Valor cabe no saldo devolvível?"}
    C4{"Valor acima da alçada?"}
    C5{"Conta ativa, saldo e limite ok?"}
    C6["Envia novo Pix de volta com identificador D"]
    C7["Credita o pagador em tempo real"]
    C8["Libera o bloqueio e devolve sem alçada nem senha"]
    C9{"Soma das devoluções passa do valor original?"}
  end
  subgraph R["Retaguarda e aprovador"]
    R1["Fila de Aprovações, nada sai"]
    R2{"Outro usuário aprova?"}
    R3["MED: registra, notifica e bloqueia cautelarmente"]
    R4{"Decisão da retaguarda"}
  end
  U1 --> C1
  C1 -- "não" --> E1["Este Pix não pode ser devolvido."]
  C1 -- "sim" --> C2
  C2 -- "não" --> E2["O prazo para devolver este Pix terminou."]
  C2 -- "sim" --> U2 --> C3
  C3 -- "não" --> E3["O valor devolvido passa do valor recebido."]
  C3 -- "sim" --> U3 --> C4
  C4 -- "sim" --> R1 --> R2
  R2 -- "não" --> E4["Nada sai da conta"]
  R2 -- "sim" --> C5
  C4 -- "não" --> C5
  C5 -- "não" --> E5["Recusa: Saldo insuficiente, limite ou conta bloqueada"]
  C5 -- "sim" --> C6 --> C7 --> U4
  C0["Pagador relata fraude ou falha operacional, dentro de 90 dias"] --> R3 --> R4
  R4 -- "liberar ou recusar" --> F1["Valor liberado ao recebedor"]
  R4 -- "devolver total ou parcial" --> C9
  C9 -- "sim" --> E6["Recusa: valor acima do bloqueado ou do original"]
  C9 -- "não" --> C8 --> C7
  style U4 fill:#d9f2d9,stroke:#2b7a2b,color:#000
  style F1 fill:#fff3cd,stroke:#a08020,color:#000
  style E1 fill:#f9d6d6,stroke:#a02020,color:#000
  style E2 fill:#f9d6d6,stroke:#a02020,color:#000
  style E3 fill:#f9d6d6,stroke:#a02020,color:#000
  style E4 fill:#f9d6d6,stroke:#a02020,color:#000
  style E5 fill:#f9d6d6,stroke:#a02020,color:#000
  style E6 fill:#f9d6d6,stroke:#a02020,color:#000
```

---

## Exemplos (empresas e pessoas inventadas)

| Cenário           | Dados                                                                                                   |
| ----------------- | ------------------------------------------------------------------------------------------------------- |
| Envio imediato    | Atlas Comércio Ltda paga R$ 1.280,50 à Nova Rota às 14h20: liquidado, comprovante com identificador.    |
| Limite noturno    | Marina Duarte tenta enviar R$ 1.500,00 às 22h40 sem ter ajustado o limite: recusado. Às 7h10 passa.     |
| Agendado          | Nova Rota agenda R$ 850,00 para 05/01/2027; sem saldo na data: avisa "não realizado".                   |
| QR dinâmico       | Atlas cobra R$ 450,00 com validade de 24 h; pago uma vez; o segundo pagamento é recusado.               |
| Devolução parcial | Ateliê Verde recebe R$ 300,00 e devolve R$ 100,00 e depois R$ 200,00: aceito; R$ 0,01 a mais: recusado. |

## Dúvidas [aberto] (onde as fontes divergem, com recomendação)

Todas seguem o SDD-05 seção 11 e o `regras/pix.md` ("Dúvidas"). Até o Tide ou o PO decidir, vale a recomendação.

- **D-A · Quem entrega a regra da reivindicação de e-mail e o fim dos 7 dias.** O PO registrou um voto do Bacen de 2025 que pode restringir a reivindicação de e-mail e não confirmou o que acontece quando o dono atual não responde em 7 dias (RN-PIX-16, 17; PO D-05; SDD-05 D5-07). **Recomendação:** sem resposta, a reivindicação segue a favor de quem pede e a portabilidade de saída **expira** (a chave fica com o cliente); a reivindicação de e-mail fica ligada por configuração até o PO conferir a regra vigente.
- **D-B · Alçada em envio e devolução.** O levantamento de 18/12 mostra que hoje o envio de Pix **não passa** por alçada e a devolução usa **R$ 50.000,00 fixos**; o épico E14 e o SDD-05 (R5-40) mandam usar a **alçada de cada usuário** nas duas. **Recomendação:** seguir o SDD-05 (alçada do usuário, fila de Aprovações), que está de acordo com o E14.
- **D-C · Devolução para conta encerrada.** O PO diz que a devolução não pode ser recusada, mas o destino não existe mais (RN-PIX-72; PO D-11). O SDD-05 (D5-13) credita em conta interna do banco e deixa a retaguarda pagar por fora. **Recomendação:** adotar o SDD-05 e abrir o fluxo da retaguarda quando houver o encerramento com destino do saldo.
- **D-D · Início do período noturno.** O PO diz **20h às 6h** e o cliente pode ajustar (RN-PIX-62); o SDD-04 tinha padrão **19h**; o contrato permite 19h a 22h. A norma **não foi confirmada** (RN-PIX-62, 63: "verificar"). **Recomendação:** padrão do parceiro **20h**, mantendo as opções 19h a 22h, até o PO conferir a norma (SDD-05 D5-09 e).
- **D-E · Hora do Pix agendado.** O PO pede a "primeira hora do dia"; à 0h o Pix cairia no limite **noturno** e seria recusado (RN-PIX-51, 63). O SDD-05 propõe **6h** e nova tentativa às **12h** (D5-08). **Recomendação:** 6h e 12h; se o Tide preferir 0h, muda só a configuração.
- **D-F · Tarifa no saldo.** O PO escreve saldo ≥ valor **mais tarifa** (RN-PIX-34); o SDD-05 confere só o **valor** e cobra a tarifa depois (R5-25, D5-10). **Recomendação:** seguir o SDD-05, para não travar o cliente por uma tarifa que pode nem ser cobrada (gratuidade).
- **D-G · Devolução e limite.** O PO diz que Pix devolvido depois **não** devolve limite (RN-PIX-66) e não fala se a devolução **enviada** consome o limite; o SDD-05 mantém o comportamento de hoje: consome (R5-55, D5-09 d). **Recomendação:** manter; se a norma disser que não, é uma configuração.
- **D-H · Limite de chaves.** O PO fala em 5 chaves para pessoa física e **20** para pessoa jurídica (RN-PIX-12), mas a norma e o artigo **não foram confirmados**. O core só atende PJ, então vale 20. **Recomendação:** 20 em configuração do parceiro, a conferir.
- **D-I · Prazos do MED.** O PO cita 90 dias para abrir a contestação (o valor original foi 80), bloqueio de até 72 horas de análise e devolução em até 11 dias, **e escreve "não usar sem conferir"** (RN-PIX-80, 82; PO D-13). **Recomendação:** os números ficam em configuração com esse valor provisório até o PO conferir o Guia MED vigente; o core avisa, mas **não decide sozinho** no fim do prazo.
- **D-J · Quem atua no MED.** A decisão e o registro são de um papel novo da retaguarda ("segurança e fraude") (SDD-05 D5-11); o PO ainda não definiu a política de bloqueio por tipo (judicial, fraude, PLD). **Recomendação:** até lá, conta bloqueada **recebe** Pix e o MED é conduzido por esse papel, sem fluxo formal.
- **D-K · Participação no SPI e no DICT.** Se o parceiro (ou a Sinergia) é participante direto ou indireto muda quem faz o DICT, a liquidação e o MED (PO D-01; SDD-05 D5-01, D5-02). **Recomendação:** nesta versão o SPI e o DICT são **simulados**; a escolha vira um SDD de integração.
- **D-L · Regras marcadas "verificar" pelo PO.** Composição do identificador, limites de tamanho de chave e QR, prazos de portabilidade e reivindicação, códigos de rejeição e devolução, prazo de devolução de 90 dias, horário e valor do noturno, espera de 24 h no aumento de limite e prazos do MED (SDD-05 D5-15). **Recomendação:** o PO fecha a lista contra o Regulamento vigente antes de a produção abrir; não bloqueiam a construção.

## Potencial de negócio

**Fonte e data:** as normas abaixo vêm do `regras/pix.md` (consulta do PO em 18/12/2026, na fonte oficial do Banco Central: Resolução BCB nº 1/2020, que cria o Regulamento do Pix, e os manuais do Pix) e do SDD-05. Nesta rodada **não houve nova consulta na web**; o que está "verificar" no PO continua "verificar" aqui. Nada abaixo é número de mercado: onde falta fonte, está como **hipótese**.

### Regras e normas que mandam

| Tema                         | O que a regra pede                                                                               | Fonte e situação                                    |
| ---------------------------- | ------------------------------------------------------------------------------------------------ | --------------------------------------------------- |
| Funcionamento                | Pix 24 horas, todos os dias, liquidação em segundos                                              | Regulamento do Pix, via RN-PIX-01 (consulta 18/12)  |
| Limite noturno               | Limite próprio no período noturno, ajustável pelo cliente; horário e valor padrão a conferir     | RN-PIX-62, 63 (**verificar**; ver D-D)              |
| Chaves                       | Pedidos de chave 8h às 20h; limite de chaves por conta; reivindicação e portabilidade com prazos | RN-PIX-12, 16, 17, 18 (**verificar**; ver D-H, D-A) |
| Devolução                    | Em até 90 dias do Pix recebido, total ou parcial, nunca acima do original                        | RN-PIX-70 a 72 (prazo **verificar**)                |
| MED (contestação por fraude) | Bloqueio, análise e devolução com prazos próprios                                                | RN-PIX-80, 82 (**não usar sem conferir**; ver D-I)  |
| Agendado × Pix Automático    | São produtos diferentes (decisão do Tide em 12/12)                                               | RN-PIX-90                                           |
| Dados pessoais               | CPF mascarado na tela; consulta de chave com proteção contra varredura                           | RN-PIX-21, R5-30; LGPD a conferir pelo PO           |

### Riscos

- **Fraude e golpe:** Pix é irrevogável após liquidar; o principal risco é o cliente pagar a destino errado ou fraudulento. Mitigações já no caso: mostrar nome e banco antes de confirmar, senha e token, limite noturno, alçada e consulta nova da chave no agendado (RN-PIX-33, 52, 62).
- **Pix em "Em verificação":** dinheiro debitado sem resposta do SPI por mais de 30 minutos gera chamado e exige a retaguarda (A7). Risco de reclamação e de operação manual.
- **MED sem dono definido (D-J) e prazos não conferidos (D-I):** risco regulatório se o banco perder prazo. É o ponto mais sensível para produção.
- **Participação no SPI e no DICT (D-K):** enquanto simulados, nada disso vale em produção.
- **Alçada não aplicada hoje (D-B):** hoje o envio não passa por alçada; ligar a regra muda o comportamento para clientes atuais.

### Exceções a tratar

- Conta bloqueada recebe Pix, mas não envia; conta encerrada recusa e o pagador recebe o dinheiro de volta (RN-PIX-38).
- Devolução para conta encerrada não pode ser recusada (D-C).
- Agendado com chave que mudou de dono não é enviado (RN-PIX-52); agendado cai no limite noturno pela hora da execução (A6).
- Cobrança dinâmica paga, vencida ou removida: o dinheiro entra mesmo assim, sem ligar à cobrança (A3 do UC-03.2).

### Oportunidades (todas hipóteses para o Tide decidir; sem número de mercado)

- **Cobrança por QR dinâmico** (conciliação automática: cada Pix liga à cobrança) como argumento de venda para empresas que hoje conferem recebimento à mão (H6.5).
- **Pix agendado e recorrente** para pagamento de fornecedores e folha, reduzindo tarefa manual do financeiro (H6.9).
- **Tarifa de Pix** configurável por parceiro, com gratuidade (R5-25, D-F): fonte de receita ou de atração, a decidir pelo comercial.
- **Alçada e dupla aprovação** como diferencial de controle para empresas médias (E14, SDD-04).
- **Pix Automático** é uma oportunidade futura, hoje fora do escopo (RN-PIX-90); o PO deve conferir a norma e a data vigentes no Banco Central antes de planejar.

## O que ficou fora deste caso de uso

Pix Automático (decisão do Tide em 12/12: não é Pix agendado), Pix por aproximação, Pix Saque e Pix Troco, Pix Garantido, Pix Parcelado, rastreamento de cadeia do MED 2.0 e cobrança com vencimento gerada pelo cliente (só **pagar** uma cobrança com vencimento entra aqui).
