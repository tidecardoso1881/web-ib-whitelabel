# Casos de uso do core · diagrama geral e índice

**Cartão P86 · PM · 19/12/2026.** Visão de negócio do que o core do banco faz, em casos de uso pequenos, um por arquivo. Escrito para o Tide: sem termo técnico. Fontes: [índice do backlog](../backlog/indice.md) (épicos E5 a E9 e E17), as regras em [`../regras/`](../regras/) e os SDDs em [`../../arquitetura/sdd/`](../../arquitetura/sdd/).

## Diagrama geral

```mermaid
flowchart LR
    subgraph Atores_do_banco["Quem usa o banco (IB web e app)"]
        MASTER(["Usuário Master"])
        OPER(["Operador"])
        APROV(["Aprovador"])
    end
    SIN(["Operador da Sinergia<br/>(retaguarda)"])
    subgraph Externos["Sistemas externos"]
        SPI(["Pix (Bacen)"])
        SPB(["TED e compensação"])
        BOL(["Boletos e DDA"])
    end

    subgraph Core["Core do banco"]
        UC01["UC-01 Ver saldo e extrato"]
        UC02["UC-02 Transferir<br/>(TED e TEF)"]
        UC03["UC-03 Pix"]
        UC04["UC-04 Pagar boleto"]
        UC05["UC-05 Aprovar operação"]
        UC06["UC-06 Ajuste e estorno"]
        UC07["UC-07 Cobrança<br/>(emitir e receber boletos)"]
    end

    MASTER --> UC01 & UC02 & UC03 & UC04 & UC07
    OPER --> UC01 & UC02 & UC03 & UC04 & UC07
    APROV --> UC05
    MASTER --> UC05
    SIN --> UC06
    SIN --> UC01

    UC02 -. "acima da alçada" .-> UC05
    UC03 -. "acima da alçada" .-> UC05
    UC04 -. "acima da alçada" .-> UC05
    UC06 -. "altera" .-> UC01
    UC02 -. "movimenta" .-> UC01
    UC03 -. "movimenta" .-> UC01
    UC04 -. "movimenta" .-> UC01
    UC07 -. "crédito do recebimento" .-> UC01

    UC02 --- SPB
    UC03 --- SPI
    UC04 --- BOL
    UC07 --- BOL
```

**Legenda.** Linha cheia: o ator inicia o caso. Linha pontilhada: um caso aciona ou altera outro. Linha sem seta com sistema externo: o caso depende dele para concluir.

- **Usuário Master:** representa a empresa; tem todas as permissões e também aprova.
- **Operador:** usa a conta dentro das permissões e da alçada que recebeu.
- **Aprovador:** quem pode liberar o que passou da alçada de quem pediu.
- **Operador da Sinergia:** equipe da retaguarda; é o único que faz ajuste e estorno, sempre com motivo.
- **Sistemas externos:** Pix (Bacen), TED e compensação, boletos e DDA. Hoje o core fala com versões simuladas deles (ver dúvida DV-6).

**Origem do diagrama:** E17 (core banking), histórias H17.9 a H17.14; [SDD-02](../../arquitetura/sdd/SDD-02-permissoes.md), [SDD-03](../../arquitetura/sdd/SDD-03-contas-extrato.md), [SDD-04](../../arquitetura/sdd/SDD-04-transferencias-aprovacoes.md), [SDD-05](../../arquitetura/sdd/SDD-05-pix.md), [SDD-06](../../arquitetura/sdd/SDD-06-boleto-dda.md), [SDD-07](../../arquitetura/sdd/SDD-07-cobranca.md) e [SDD-00](../../arquitetura/sdd/SDD-00-fundacao.md) (ajuste e estorno).

## Índice dos casos

| Caso  | O que resolve                                  | Arquivo                                            | Origem principal                   |
| ----- | ---------------------------------------------- | -------------------------------------------------- | ---------------------------------- |
| UC-01 | Ver saldo, bloqueios e extrato da conta        | [uc-01-saldo-extrato.md](uc-01-saldo-extrato.md)   | E5, H17.1, H17.11, H17.12 · SDD-03 |
| UC-02 | Transferir por TED ou TEF, agora ou agendado   | [uc-02-transferencia.md](uc-02-transferencia.md)   | E7, H17.13 · SDD-04                |
| UC-03 | Enviar, receber, agendar e devolver Pix        | [uc-03-pix.md](uc-03-pix.md)                       | E6, H17.14 · SDD-05                |
| UC-04 | Pagar boleto e aderir ao DDA                   | [uc-04-boleto.md](uc-04-boleto.md)                 | F7.4, F8.11 · SDD-06               |
| UC-05 | Aprovar operação que passou da alçada          | [uc-05-aprovacao.md](uc-05-aprovacao.md)           | E9, H17.10 · SDD-02, SDD-04        |
| UC-06 | Ajustar saldo e estornar operação (retaguarda) | [uc-06-ajuste-estorno.md](uc-06-ajuste-estorno.md) | SDD-00, SDD-03                     |
| UC-07 | Cobrança: emitir e receber boletos             | [uc-07-cobranca.md](uc-07-cobranca.md)             | E8 · SDD-07                        |

Os arquivos de cada caso são feitos por outros cartões; até chegarem, o link fica sem destino.

## Dúvidas em que as fontes divergem ou calam

Cada uma traz recomendação; enquanto o Tide não responder, vale a recomendação. As dúvidas completas ficam nos SDDs citados.

| Código | Dúvida                                                                                                                                     | Fontes                                      | Recomendação do PM                                                                                                 |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| DV-1   | **TED e TEF acima do limite:** recusar ou mandar para aprovação? O sistema simulado de hoje manda para aprovação; o SDD-04 propõe recusar. | SDD-04 D4-03                                | Recusar. Aprovar não aumenta o limite; o caminho é pedir aumento de limite.                                        |
| DV-2   | **Reservar saldo** enquanto a operação espera aprovação ou data agendada? Pix (regra) e SDD-04 tratam em separado.                         | regras/pix D-07, SDD-04 D4-13               | Não reservar; conferir o saldo na hora de executar. Vale para TED, TEF e Pix.                                      |
| DV-3   | **Ajuste e estorno passam por aprovação interna?** O SDD-08 deixa fora da v1; o SDD-03 pede segundo aprovador acima de um valor.           | SDD-08 D-09, SDD-03 D3-09                   | Na v1, só motivo obrigatório e registro. Segundo aprovador acima de um valor configurável entra em cartão próprio. |
| DV-4   | **Estorno devolve a tarifa?**                                                                                                              | SDD-03 D3-14                                | Não automaticamente; a retaguarda isenta, com motivo.                                                              |
| DV-5   | **Prazo máximo de agendamento:** Pix propõe 730 dias; transferência e boleto, 365.                                                         | regras/pix D-09, SDD-04 D4-09, SDD-06 D6-03 | Unificar em 365 dias. O limite do Pix precisa de **verificar** no regulamento do Pix.                              |
| DV-6   | **Sistemas externos reais:** o core entra direto no Pix e na TED ou usa um parceiro liquidante? Hoje tudo é simulado.                      | regras/pix D-01, SDD-04 D4-01               | Seguir simulado na v1; decisão do Tide sobre o parceiro antes da integração real.                                  |
| DV-7   | **Quem adere ao DDA:** só Master ou também Operador?                                                                                       | SDD-06 D6-06                                | Só Master.                                                                                                         |
| DV-8   | **Pendência de aprovação expira?** Hoje não expira.                                                                                        | SDD-04 D4-11                                | Expirar no fim da janela ou data escolhida, para não pagar depois sem o cliente saber.                             |

Observação de escopo, não é dúvida: o **UC-05** trata da aprovação **dentro do banco do cliente** (alçada por valor, Master e Operador; SDD-02 e SDD-04). A aprovação das mudanças feitas pela Sinergia (parceiro, marca, configuração) é outro fluxo, descrito no [SDD-08](../../arquitetura/sdd/SDD-08-workflow-aprovacao.md), e não está neste conjunto.
