# E09 · Aprovações

**Onda 3 · Tamanho M · SDD: [E09](../sdd/E09-aprovacoes.md) · PO Pagamentos (P64) · Padrão: [README do backlog](../backlog/README.md)**

## Objetivo

Mostrar o controle por alçadas que empresas exigem: quem opera não é quem aprova.

## Telas do Figma

Aprovações (Transferências e pagamentos, Instrução de cobrança, Troca de cedente, Histórico).

## Situação (conferida em 19/12/2026)

Existe código em `apps/ib/src/features/aprovacoes/` e o SDD E09 descreve as quatro abas, o lote, a decisão individual e o histórico. As cinco histórias estão **em dev**. As **perguntas abertas** (marcadas **[aberto]**) são evoluções ligadas ao E14 e não bloqueiam o aceite de hoje.

| #    | Feature                                   | História | Situação |
| ---- | ----------------------------------------- | -------- | -------- |
| F9.1 | Pendências de transferências e pagamentos | H9.1     | em dev   |
| F9.2 | Instruções de cobrança                    | H9.2     | em dev   |
| F9.3 | Troca de cedente                          | H9.3     | em dev   |
| F9.4 | Aprovar em lote com senha ou token        | H9.4     | em dev   |
| F9.5 | Histórico                                 | H9.5     | em dev   |

## Regras do épico

Esta área é regra **interna do produto** (controle por alçadas), não norma do Banco Central; por isso as fontes são o Tide, o E14 e o SDD. Onde uma regra do E14 ainda está em revisão do Tide, vai marcada.

- **RN-9.1** **Quem opera não é quem aprova.** Uma operação acima da alçada de quem a inicia vai para Aprovações; o **iniciador nunca aprova o que iniciou**, nem o Master. Fonte: E14 RN-20 (existente) e H14.16-e (Tide, Q14.16 em revisão: **verificar** se o Master pode aprovar o que iniciou).
- **RN-9.2** Só aprova quem tem a permissão **Aprovar** na linha da operação (Transacional ou Cobrança › Gestão) **e** alçada de valor que cobre a operação. "Aprovações" não é linha da matriz: o item de menu aparece para quem tem Aprovar em alguma linha. Aprovar inclui reprovar. Fonte: E14 RN-35 e H14.16.
- **RN-9.3** A alçada vale por **conta**: a mesma pessoa tem alçadas diferentes em contas diferentes e vale a da conta em uso. A conta define quantos aprovadores cada faixa de valor exige. Fonte: E14 RN-10 e RN-20 (Tide, Q14.4). Hoje, na demonstração, o limite de **R$ 50.000,00** é uma constante, só a cobrança lê a alçada do usuário. **[aberto]** pergunta 23.
- **RN-9.4** Ao trocar de conta, a área recomeça na aba Transferências e pagamentos, e mostra só a fila da conta ativa. Fonte: existente (SDD E09).
- **RN-9.5** Aprovar ou reprovar é **auditado**: quem, quando, o que, valor, decisão e motivo, imutável. Fonte: E14 H14.13 e E17 H17.4.
- **RN-9.6** **Decisão repetida não duplica:** aprovar duas vezes a mesma pendência (duas abas, duplo clique) lança uma só vez, com identificador estável. Fonte: existente (SDD E09) e E17 H17.2.
- **RN-9.7** Todo valor usa "Ocultar valores". Fonte: existente (E3).
- **RN-9.8** Pendência que mudou antes da decisão (saldo, boleto pago, destino suspenso) é mostrada com o motivo e **não é aplicada**. Fonte: existente (SDD E09) e E8 RN-8.30.
- **RN-9.9** Quem enviou e não tem Aprovar acompanha o **status** (aguardando, aprovado, reprovado) na tela da própria área, sem botão de decidir. Fonte: E14 RN-33 e H14.16-f.
- **RN-9.10** **Expiração:** hoje a pendência não expira. **[aberto]** pergunta 24.

## Histórias

### H9.1 Aprovar ou reprovar o que espera a minha alçada

**Cartão.** Como aprovador, quero ver e aprovar ou reprovar o que espera a minha alçada, para liberar pagamentos com segurança.

**Conversa.**

- **RN-9.11** A área abre em `/banco/aprovacoes`, com quatro abas na mesma rota: **Transferências e pagamentos**, **Instruções de cobrança**, **Troca de cedente** e **Histórico**. Fonte: existente (SDD E09).
- **RN-9.12** Os cartões de **TED, TEF, Boleto, Pix e Lote** mostram a quantidade e o valor das pendências por tipo; clicar filtra a tabela e **um segundo clique** remove o filtro. Sem filtro, a tabela inclui pendências de **Crédito**. Fonte: existente (SDD E09).
- **RN-9.13** A ação **Detalhes** abre um painel lateral com os dados da operação. Aprovar **um** item pede **token**; reprovar exige um **motivo** de até **140 caracteres**, e a reprovação **mantém o saldo**. Fonte: existente (SDD E09).
- **RN-9.14** A aprovação individual oferece o link do **comprovante** do lançamento. Sem pendências: "Nada esperando a sua aprovação". Fonte: existente (SDD E09).
- **RN-9.15** Efeitos da aprovação por tipo: **TEF do grupo** gera débito na origem e crédito no destino, uma vez em cada conta; **TED agendada** mantém o lançamento futuro até a data (e, se a TED era para hoje e cruzou o corte de 17h na confirmação, volta para revisão com a data do próximo dia útil); **devolução Pix** confere o disponível atual e registra a devolução; para pedido antigo sem vínculo com o recebimento, a tela orienta pedir de novo pelo Extrato Pix. Fonte: existente (SDD E09 e E6 H6.8).
- **RN-9.16** O aprovador **não vê** o que ele mesmo iniciou (RN-9.1) e só vê o que cabe na alçada dele e nas linhas em que tem Aprovar. Fonte: E14 H14.16-b, e.
- SDD: [E09](../sdd/E09-aprovacoes.md).

**Confirmação.**

- **a. Dado** que abro Aprovações, **quando** a tela carrega, **então** vejo as quatro abas e, na primeira, os cartões por tipo e a tabela de pendências. (RN-9.11, RN-9.12)
- **b. Dado** que clico no cartão "TED", **quando** a tabela atualiza, **então** só aparecem TEDs; **quando** clico de novo, **então** o filtro sai. (RN-9.12)
- **c. Dado** uma pendência de R$ 80.000,00 de "Atlas Comércio Ltda.", **quando** clico em Detalhes, **então** abre o painel com origem, destino, valor, data, quem pediu e o motivo da aprovação. (RN-9.13)
- **d. Dado** que aprovo com token válido, **quando** confirmo, **então** o lançamento é feito, a pendência sai da fila, aparece no Histórico e vejo o link do comprovante. (RN-9.13, RN-9.14)
- **e. Dado** que o token é recusado, **quando** confirmo, **então** vejo o erro, nada é lançado e a pendência continua. (RN-9.13)
- **f. Dado** que reprovo sem motivo ou com mais de 140 caracteres, **quando** confirmo, **então** o campo mostra o erro; com motivo válido, a pendência sai da fila e o saldo não muda. (RN-9.13)
- **g. Dado** uma TEF do grupo, **quando** aprovo, **então** a origem tem um débito e o destino um crédito, uma vez em cada. (RN-9.15)
- **h. Dado** uma pendência cujo saldo ficou insuficiente, **quando** aprovo, **então** vejo "Saldo insuficiente" e a pendência permanece. (RN-9.8)
- **i. Dado** a fila vazia, **quando** abro a tela, **então** vejo "Nada esperando a sua aprovação". (RN-9.14)
- **j. Dado** que fui eu que iniciei a operação, **quando** abro Aprovações, **então** ela não aparece para mim. (RN-9.1, RN-9.16)
- **k. Dado** uma operação acima da minha alçada, **quando** abro a fila, **então** ela não aparece para mim. (RN-9.2, RN-9.16)
- **l. Dado** que duas pessoas aprovam o mesmo item ao mesmo tempo, **quando** a segunda decisão chega, **então** o lançamento é uma só vez e a segunda pessoa vê "Esta pendência já foi decidida". (RN-9.6)
- **m. Dado** um operador sem Aprovar em nenhuma linha, **quando** olha o menu e tenta a rota, **então** Aprovações não aparece e o endereço é recusado. (RN-9.2)

**Situação:** em dev

### H9.2 Aprovar instruções incluídas pela equipe

**Cartão.** Como aprovador, quero aprovar instruções incluídas pela equipe, para controlar protestos e negativações.

**Conversa.**

- **RN-9.17** A aba **Instruções de cobrança** consulta a fila pelo tipo e usa o **mesmo fluxo de decisão individual** da H9.1 (Detalhes, token, reprovação com motivo). Cada aba tem seu estado vazio. Fonte: existente (SDD E09).
- **RN-9.18** Tipos de instrução: protesto, negativação, abatimento, alteração de vencimento, cancelamento e prorrogação. Fonte: E8 RN-8.22, RN-8.27.
- **RN-9.19** Aprovar aplica a instrução **na próxima consulta da carteira**; a base de Aprovações gera um **registro de valor zero**, sem mexer no saldo. Reprovar descarta. Fonte: existente (SDD E08).
- **RN-9.20** Só vê esta aba quem tem **Aprovar em Cobrança › Gestão**, dentro da alçada. Fonte: E14 RN-35 e H14.16-b, c.
- **RN-9.21** Se o boleto mudou antes da decisão (pago, cancelado), o histórico informa "Instrução não aplicada" com o motivo. Fonte: existente (SDD E08).
- **RN-9.22** Para protesto e negativação, o detalhe mostra os avisos legais (cartório, comunicação ao devedor, E8 RN-8.28 e RN-8.29). Fonte: proposta do PO; E8.
- SDD: [E09](../sdd/E09-aprovacoes.md).

**Confirmação.**

- **a. Dado** que abro a aba, **quando** há instruções pendentes, **então** vejo a tabela com tipo, boleto, pagador, valor e quem pediu. (RN-9.17)
- **b. Dado** um pedido de protesto, **quando** abro o detalhe, **então** vejo os dados do boleto e o aviso sobre cartório e custos. (RN-9.22)
- **c. Dado** que aprovo com token, **quando** confirmo, **então** a instrução some da fila, entra no Histórico e o boleto muda na próxima consulta da carteira, sem alterar o saldo. (RN-9.19)
- **d. Dado** que reprovo com motivo, **quando** confirmo, **então** o boleto fica como estava e o motivo aparece no Histórico. (RN-9.19)
- **e. Dado** que o boleto foi pago antes da decisão, **quando** aprovo, **então** o Histórico diz "Instrução não aplicada: o boleto foi pago". (RN-9.21)
- **f. Dado** que não há instruções, **quando** abro a aba, **então** vejo "Nenhuma instrução esperando aprovação". (RN-9.17)
- **g. Dado** um operador com Aprovar só em Transacional, **quando** abre Aprovações, **então** esta aba não aparece. (RN-9.20)

**Situação:** em dev

### H9.3 Aprovar envios e recebimentos de troca de cedente

**Cartão.** Como aprovador, quero aprovar envios e recebimentos de troca de cedente, para controlar a carteira.

**Conversa.**

- **RN-9.23** A aba **Troca de cedente** usa o mesmo fluxo individual e tem estado vazio próprio. Fonte: existente (SDD E09).
- **RN-9.24** "Envio" é quando **a minha empresa** manda boletos de um cedente para outro; "recebimento" é quando **recebe** boletos de outro cedente. A aba mostra os dois, com o sentido, o cedente de origem e o de destino e a quantidade de boletos. Fonte: proposta do PO a partir de E8 RN-8.31 (**verificar** o significado exato de "envio e recebimento" na tela do Figma).
- **RN-9.25** Aprovar muda o cedente dos boletos da troca; reprovar mantém. Se algum boleto foi pago ou cancelado antes da decisão, a troca vale **só para os demais** e o Histórico informa quais ficaram de fora. Fonte: proposta do PO; RN-9.8.
- **RN-9.26** Só vê esta aba quem tem Aprovar em Cobrança › Gestão, dentro da alçada. Fonte: RN-9.20.
- SDD: [E09](../sdd/E09-aprovacoes.md).

**Confirmação.**

- **a. Dado** que abro a aba, **quando** há trocas pendentes, **então** vejo sentido (envio ou recebimento), cedentes de origem e destino, quantidade de boletos e total. (RN-9.24)
- **b. Dado** uma troca de 4 boletos, **quando** aprovo com token, **então** os 4 passam para o novo cedente e a troca entra no Histórico. (RN-9.25)
- **c. Dado** que um dos boletos foi pago antes da decisão, **quando** aprovo, **então** os outros 3 trocam e o Histórico lista o boleto que ficou de fora. (RN-9.25)
- **d. Dado** que reprovo com motivo, **quando** confirmo, **então** os boletos ficam no cedente de origem. (RN-9.25)
- **e. Dado** que não há trocas, **quando** abro a aba, **então** vejo "Nenhuma troca de cedente esperando aprovação". (RN-9.23)
- **f. Dado** um operador sem Aprovar em Cobrança, **quando** abre Aprovações, **então** esta aba não aparece. (RN-9.26)

**Situação:** em dev. **[aberto]** a RN-9.24 precisa de conferência no protótipo do Figma (não consultado hoje).

### H9.4 Aprovar vários itens de uma vez

**Cartão.** Como aprovador, quero aprovar vários itens de uma vez, para ganhar tempo.

**Conversa.**

- **RN-9.27** Selecionar vários itens mostra a **quantidade** e o **total**. O lote aceita **até 100 itens** por decisão. Fonte: existente (SDD E09).
- **RN-9.28** Aprovar uma **seleção** é confirmado com a **senha eletrônica** (na demonstração, qualquer senha de 6 dígitos). A aprovação **individual** usa **token**. **[aberto]** pergunta 25: o lote deveria pedir token também? Fonte: existente (SDD E09).
- **RN-9.29** A aprovação do lote confere o **saldo pelo total** dos itens e é **tudo ou nada**: se algum item não puder ser aprovado, o lote **não é aprovado** e a tela diz qual item travou. Fonte: proposta do PO; coerente com E7 RN-7.48 (saldo pelo total). **[aberto]** pergunta 26: tudo ou nada, ou aprovar os que passam?
- **RN-9.30** A reprovação em lote usa **um motivo único** de até 140 caracteres para todos. Fonte: existente (SDD E09).
- **RN-9.31** O lote só junta itens que **o aprovador pode decidir** (RN-9.2); item fora da alçada não é selecionável. Fonte: proposta do PO; E14.
- SDD: [E09](../sdd/E09-aprovacoes.md).

**Confirmação.**

- **a. Dado** que marco 5 itens, **quando** olho a barra de seleção, **então** vejo "5 selecionados" e o total em reais. (RN-9.27)
- **b. Dado** que marco 101 itens, **quando** tento aprovar, **então** vejo "Escolha até 100 itens por vez" e nada é decidido. (RN-9.27)
- **c. Dado** a seleção de 5 itens, **quando** confirmo com a senha, **então** os 5 são aprovados, saem da fila e entram no Histórico. (RN-9.28)
- **d. Dado** saldo menor que o total dos 5 itens, **quando** confirmo, **então** vejo "Saldo insuficiente para o total selecionado" e nenhum é aprovado. (RN-9.29)
- **e. Dado** que reprovo a seleção com um motivo, **quando** confirmo, **então** todos saem da fila com o mesmo motivo e o saldo não muda. (RN-9.30)
- **f. Dado** a seleção sem nenhum item marcado, **quando** olho, **então** os botões de decidir em lote ficam desabilitados. (RN-9.27)
- **g. Dado** um item fora da minha alçada, **quando** olho a tabela, **então** ele não aparece e não pode ser marcado. (RN-9.31)
- **h. Dado** que a senha está errada, **quando** confirmo, **então** vejo o erro e nada é aprovado. (RN-9.28)

**Situação:** em dev. **[aberto]** as perguntas 25 e 26 vão para o SDD do banco real.

### H9.5 Ver quem aprovou o quê e quando

**Cartão.** Como aprovador, quero ver quem aprovou o quê e quando, para ter rastreabilidade.

**Conversa.**

- **RN-9.32** O **Histórico** mostra as decisões **mais recentes primeiro**. Cada linha traz: operação, valor, decisão (Aprovada ou Reprovada), responsável, data, hora e motivo. Fonte: existente (SDD E09).
- **RN-9.33** O filtro combina **período da decisão** e **situação** (Aprovada ou Reprovada). Fonte: existente (SDD E09).
- **RN-9.34** O histórico é **imutável**: nada se edita nem apaga; decisão repetida não cria linha nova. Fonte: proposta do PO; E17 H17.4.
- **RN-9.35** O histórico de lote mostra uma linha por item, com a identificação do lote. Fonte: proposta do PO.
- **RN-9.36** Quem vê: quem tem Aprovar ou Visualizar na área da operação; o iniciador vê a decisão sobre o que enviou (RN-9.9). **Verificar** com E14. Fonte: proposta do PO.
- SDD: [E09](../sdd/E09-aprovacoes.md).

**Confirmação.**

- **a. Dado** que abro o Histórico, **quando** a tela carrega, **então** vejo as decisões da mais recente para a mais antiga, com operação, valor, decisão, responsável, data, hora e motivo. (RN-9.32)
- **b. Dado** que filtro por "Reprovada" nos últimos 7 dias, **quando** aplico, **então** só aparecem as reprovações desse período. (RN-9.33)
- **c. Dado** um lote aprovado de 5 itens, **quando** olho o Histórico, **então** há 5 linhas com a mesma identificação de lote. (RN-9.35)
- **d. Dado** que reprovei com o motivo "Valor errado", **quando** olho a linha, **então** o motivo aparece. (RN-9.32)
- **e. Dado** que ninguém decidiu nada, **quando** abro o Histórico, **então** vejo "Nenhuma decisão ainda". (RN-9.32)
- **f. Dado** que o filtro não acha nada, **quando** a lista fica vazia, **então** vejo "Nenhuma decisão neste período" e "Limpar filtros". (RN-9.33)
- **g. Dado** o Histórico, **quando** tento editar ou apagar uma linha, **então** não existe essa ação. (RN-9.34)
- **h. Dado** "Ocultar valores", **quando** olho, **então** os valores ficam ocultos. (RN-9.7)

**Situação:** em dev
