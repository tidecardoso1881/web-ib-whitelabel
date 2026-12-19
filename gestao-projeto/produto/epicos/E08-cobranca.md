# E08 · Cobrança

**Onda 3 · Tamanho G · SDD: [E08](../sdd/E08-cobranca.md) · PO Pagamentos (P64) · Padrão: [README do backlog](../backlog/README.md)**

## Objetivo

O diferencial do produto PJ: emitir e gerenciar cobranças de ponta a ponta.

## Telas do Figma

Painel de cobrança, Emissão, Gestão de boletos, Emissão por planilha, Pagadores e beneficiários, Link de pagamento, CNAB 240 e 400, Perfis de cobrança, Réguas de comunicação, DDA.

## Situação (conferida em 19/12/2026)

Existe código em `apps/ib/src/features/cobranca/` para **painel, emissão, gestão, instruções, pagadores, link de pagamento e DDA**; a rota `planilha` mostra "Em breve". **Não existe código** para CNAB, perfis de cobrança e réguas (só há o perfil padrão carregado na emissão). Por isso H8.1 a H8.4, H8.6, H8.7 e H8.11 estão **em dev** e H8.5, H8.8, H8.9 e H8.10 estão **em refinamento**, com pergunta aberta ao Tide.

| #     | Feature                       | História | Situação       |
| ----- | ----------------------------- | -------- | -------------- |
| F8.1  | Painel de cobrança            | H8.1     | em dev         |
| F8.2  | Emissão de boleto             | H8.2     | em dev         |
| F8.3  | Gestão de boletos             | H8.3     | em dev         |
| F8.4  | Instruções e troca de cedente | H8.4     | em dev         |
| F8.5  | Emissão por planilha          | H8.5     | em refinamento |
| F8.6  | Pagadores e beneficiários     | H8.6     | em dev         |
| F8.7  | Link de pagamento             | H8.7     | em dev         |
| F8.8  | CNAB 240 e 400                | H8.8     | em refinamento |
| F8.9  | Perfis de cobrança            | H8.9     | em refinamento |
| F8.10 | Réguas de comunicação         | H8.10    | em refinamento |
| F8.11 | DDA                           | H8.11    | em dev         |

## Regras do épico

Consulta em **19/12/2026**, por busca na web; os textos do Banco Central, da Núclea e da Febraban **não foram abertos na íntegra**, então o que depende deles vai marcado **verificar**. A demonstração usa o **banco fictício 999**, campo livre próprio e dígitos verificadores módulo 10 (linha) e módulo 11 (código de barras). O comprovante é de demonstração. Fonte: existente (SDD E08).

- **RN-8.1** Boleto registrado: todo boleto emitido é **registrado na plataforma de cobrança** antes de circular; no banco real, o registro, a baixa e a liquidação seguem a Nova Plataforma de Cobrança da Núclea e as regras do Banco Central para o arranjo do boleto (Resolução BCB nº 443/2024, apontada pela consulta, **verificar** número e artigos). Na demonstração o registro é simulado. Fonte: Núclea (manual **verificar**) e Banco Central.
- **RN-8.2** Vencimento **em dia útil** (segunda a sexta; feriados nacionais **verificar**, ver E7 RN-7.9). Fonte: existente (SDD E08).
- **RN-8.3** Cada conta tem a sua **sequência de nosso número por cedente**; emissão e liquidação usam identificadores estáveis, então repetir uma solicitação não duplica boleto nem crédito. Fonte: existente (SDD E08) e E17 H17.2.
- **RN-8.4** Liquidação (pagamento do boleto pelo pagador) credita a conta com um lançamento positivo do canal **Cobrança**, com origem no boleto; o status só muda depois da gravação no razão. Fonte: existente (SDD E08).
- **RN-8.5** Permissões: **Cobrança › Emissão** tem só **Incluir** (sem Visualizar separado); **Cobrança › Gestão** tem Visualizar, Incluir/alterar/excluir e **Aprovar**. Instrução de operador ou acima da alçada vai para Aprovações. Fonte: E14 RN-16, RN-35 e matriz de permissões.
- **RN-8.6** Todo valor usa "Ocultar valores"; documentos mascarados nas listas. Fonte: existente (E3); LGPD, Lei 13.709/2018, art. 6º, III (consulta de 19/12/2026).
- **RN-8.7** O boleto aceita juros, multa e desconto; o cálculo de atraso na demonstração é **proporcional aos dias, mês de 30 dias**. No banco real quem calcula é a plataforma, com os parâmetros registrados. Fonte: existente (SDD E08); Núclea (**verificar**).
- **RN-8.8** **Boleto híbrido** (boleto com QR Code Pix) está fora desta rodada. **Pergunta 13** ao Tide.

## Histórias

### H8.1 Ver a carteira por cedente, pagadores e grupos

**Cartão.** Como usuário, quero ver a carteira por cedente, pagadores e grupos, para saber quanto vou receber.

**Conversa.**

- **RN-8.9** O painel (`/banco/cobranca`) mostra **seis atalhos** e as quantidades e valores **a vencer**, **vencidos** e **pagos**. Fonte: existente (SDD E08).
- **RN-8.10** Filtros: **período** e **cedente**, que valem para a carteira e para o gráfico de recebimentos. Fonte: existente (SDD E08).
- **RN-8.11** Recebimentos usam a **data de pagamento**; a carteira aberta usa a **data de vencimento**. Em cada janela, vencidos e pagos olham para trás e os próximos vencimentos olham para frente, incluindo hoje. Período "Total" abrange toda a carteira. Fonte: existente (SDD E08).
- **RN-8.12** Os **cinco vencimentos mais próximos** e os **maiores pagadores em atraso** levam ao detalhe do boleto. Fonte: existente (SDD E08).
- **RN-8.13** A carteira por grupo de pagadores soma os pagadores de cada grupo (H8.6). Fonte: proposta do PO; base: H8.6.
- SDD: [E08](../sdd/E08-cobranca.md).

**Confirmação.**

- **a. Dado** que abro Cobrança, **quando** a tela carrega, **então** vejo seis atalhos e as quantidades e valores a vencer, vencidos e pagos. (RN-8.9)
- **b. Dado** que escolho "30 dias" e o cedente "Atlas Comércio Ltda.", **quando** a tela atualiza, **então** a carteira e o gráfico mostram só esse cedente e o período. (RN-8.10, RN-8.11)
- **c. Dado** um boleto pago ontem e vencido há 20 dias, **quando** olho "Pagos" e "Vencidos", **então** ele conta em "Pagos" pela data de pagamento e não conta em "Vencidos". (RN-8.11)
- **d. Dado** a lista dos cinco vencimentos mais próximos, **quando** clico num boleto, **então** abre o detalhe dele. (RN-8.12)
- **e. Dado** a lista dos maiores pagadores em atraso, **quando** clico num pagador, **então** vejo os boletos vencidos dele. (RN-8.12)
- **f. Dado** que escolho agrupar por grupo, **quando** a visão atualiza, **então** cada grupo mostra a soma dos seus pagadores. (RN-8.13)
- **g. Dado** "Ocultar valores", **quando** olho o painel, **então** valores e detalhes do gráfico ficam ocultos. (RN-8.6)
- **h. Dado** uma conta sem boletos, **quando** abro o painel, **então** vejo zero nos totais, "Você ainda não emitiu boletos" e o atalho "Emitir boleto". (RN-8.9)
- **i. Dado** que não tenho permissão em Gestão, **quando** abro o painel pelo endereço, **então** vejo o aviso de falta de permissão e o servidor recusa. (RN-8.5)

**Situação:** em dev

### H8.2 Emitir boleto simples, parcelado ou recorrente

**Cartão.** Como usuário, quero emitir boleto simples, parcelado ou recorrente em 4 etapas, para cobrar meus clientes.

**Conversa.**

- **RN-8.14** Quatro etapas: **pagador**, **cobrança** (cedente, tipo, valor e vencimento), **encargos** (juros, multa e desconto) e **revisão e confirmação**. O indicador de etapas fica visível e os dados se mantêm ao voltar. Fonte: existente (SDD E08).
- **RN-8.15** Pagador: busca um cadastrado ou valida CPF/CNPJ, e-mail e endereço com CEP de um novo, com opção de **salvá-lo**. Fonte: existente (SDD E08).
- **RN-8.16** Cobrança **simples** (uma parcela), **parcelada** (número de parcelas, com a previsão de cada uma) ou **recorrente** (periodicidade e fim). Valor maior que zero. Fonte: existente (SDD E08). **Limites** de parcelas e de meses da recorrência: **[aberto]** pergunta 14.
- **RN-8.17** Os encargos vêm do **perfil padrão** (H8.9) e podem ser mudados no boleto; juros, multa e desconto são validados (percentual ou valor; desconto não pode passar do valor do boleto). Fonte: existente (SDD E08).
- **RN-8.18** Só emite depois da **revisão** e da **confirmação por senha**. Fonte: existente (SDD E08).
- **RN-8.19** Resultado: comprovante, **linha digitável**, **código de barras**, **PDF**, envio ao pagador (simulado) e o novo boleto aparece na carteira. Fonte: existente (SDD E08).
- **RN-8.20** Emissão não passa por alçada (só Incluir), mas **respeita o limite** de Cobrança da conta se houver (E12 H12.1). Fonte: E14 RN-16 e proposta do PO. **Verificar** com o arquiteto.
- SDD: [E08](../sdd/E08-cobranca.md).

**Confirmação.**

- **a. Dado** que emito para um pagador novo, **quando** informo CPF ou CNPJ inválido, e-mail sem arroba ou CEP inexistente, **então** cada campo mostra o seu erro e não avanço. (RN-8.15)
- **b. Dado** que informo cedente, tipo "parcelado em 3x", valor de R$ 3.000,00 e vencimento num sábado, **quando** continuo, **então** vejo a recusa "O vencimento precisa ser em dia útil" e, com a data corrigida, a previsão das três parcelas de R$ 1.000,00. (RN-8.2, RN-8.16)
- **c. Dado** a etapa de encargos, **quando** ela abre, **então** juros, multa e desconto vêm do perfil padrão, e um desconto maior que o valor é recusado. (RN-8.17)
- **d. Dado** que volto de uma etapa, **quando** retorno, **então** os dados que preenchi continuam lá. (RN-8.14)
- **e. Dado** que chego à revisão, **quando** confirmo com senha, **então** o boleto é emitido; sem a senha, nada é emitido. (RN-8.18)
- **f. Dado** que emiti, **quando** vejo o resultado, **então** há o comprovante, a linha digitável, o código de barras, o PDF e a opção de enviar ao pagador, e o boleto aparece na carteira. (RN-8.19)
- **g. Dado** que repito a confirmação, **quando** o sistema recebe a mesma solicitação, **então** só um boleto é criado. (RN-8.3)
- **h. Dado** que escolho "recorrente mensal" com fim em 6 meses, **quando** emito, **então** vejo os 6 boletos previstos com datas e valores. (RN-8.16)
- **i. Dado** valor R$ 0,00, **quando** continuo, **então** vejo "Informe um valor maior que zero". (RN-8.16)
- **j. Dado** um usuário sem a permissão Incluir em Emissão, **quando** abre a emissão, **então** o menu não mostra e o endereço é recusado. (RN-8.5)

**Situação:** em dev

### H8.3 Gerir boletos com ações em lote

**Cartão.** Como usuário, quero ver todos, protestados, negativados, negociados e recorrências, com ações em lote, para agir sobre a carteira.

**Conversa.**

- **RN-8.21** `/banco/cobranca/gestao/:id?`: abas **Todos, Protestados, Negativados, Negociados e Recorrências**, cada uma com contagem, busca, período e ordenação. Fonte: existente (SDD E08).
- **RN-8.22** Ações em lote: **cancelar** (baixar), **prorrogar**, **enviar segunda via** e **exportar CSV**, com confirmação e resultado por boleto. Fonte: existente (SDD E08). Nem toda ação vale para todo status: não se cancela boleto pago; não se prorroga boleto protestado. Fonte: proposta do PO.
- **RN-8.23** O detalhe mostra o histórico (emissão, envio, pagamento, instruções) e as ações individuais. Fonte: existente (SDD E08).
- **RN-8.24** A **simulação de pagamento** (só na demonstração) credita a conta no razão e atualiza o painel e a gestão. Fonte: existente (SDD E08).
- **RN-8.25** Cancelar e prorrogar são **instruções** à plataforma de cobrança; acima da alçada ou feitas por operador, vão para Aprovações (H9.2). Fonte: existente (SDD E08); E14 H14.16.
- **RN-8.26** O CSV usa ponto e vírgula, BOM e decimais com vírgula (igual ao extrato). Fonte: proposta do PO, por coerência com E5 RN-5.29.
- SDD: [E08](../sdd/E08-cobranca.md).

**Confirmação.**

- **a. Dado** que abro Gestão, **quando** a tela carrega, **então** vejo as abas com contagens, a busca, o período e a ordenação. (RN-8.21)
- **b. Dado** que seleciono 5 boletos e escolho "Enviar segunda via", **quando** confirmo, **então** vejo o resultado de cada um (enviado ou o motivo da falha). (RN-8.22)
- **c. Dado** que seleciono boletos de status diferentes, **quando** escolho "Cancelar", **então** os pagos aparecem como "Não cancelado: já pago" e os demais são cancelados. (RN-8.22)
- **d. Dado** que escolho "Prorrogar" para uma data não útil ou anterior ao vencimento, **quando** confirmo, **então** o campo recusa com o motivo. (RN-8.2, RN-8.22)
- **e. Dado** que abro um boleto, **quando** vejo o detalhe, **então** há o histórico e as ações individuais. (RN-8.23)
- **f. Dado** que simulo o pagamento de um boleto de R$ 1.200,00, **quando** concluo, **então** o saldo e o extrato mostram o crédito e o boleto vira "Pago" no painel e na gestão. (RN-8.24)
- **g. Dado** um cancelamento acima da minha alçada, **quando** confirmo, **então** vejo "Enviado para aprovação" e o boleto continua como estava até a decisão. (RN-8.25)
- **h. Dado** que exporto o CSV, **quando** o abro no Excel, **então** vejo ponto e vírgula e acentos corretos. (RN-8.26)
- **i. Dado** que o filtro não acha nada, **quando** a lista fica vazia, **então** vejo o estado vazio com "Limpar filtros". (RN-8.21)

**Situação:** em dev

### H8.4 Incluir instruções, protestar, negativar e trocar cedente

**Cartão.** Como usuário, quero incluir instruções, protestar, negativar e trocar cedente, para recuperar o que está atrasado.

**Conversa.**

- **RN-8.27** Boleto **vencido** admite **protesto** (depois de **5 dias** do vencimento, regra da demonstração), **negativação**, **abatimento** e **alteração de vencimento**. Fonte: existente (SDD E08). **[aberto]** pergunta 15: o prazo de 5 dias é regra do produto ou do cartório?
- **RN-8.28** **Protesto** de título é feito em cartório, nos termos da **Lei 9.492/1997** (prazo e procedimento: art. **verificar**); o apontamento só ocorre depois de instrução do cedente. Fonte: Lei 9.492, de 10/09/1997 (consulta de 19/12/2026; artigos **verificar**).
- **RN-8.29** **Negativação** exige **comunicação prévia por escrito ao devedor** (CDC, Lei 8.078/1990, art. 43, § 2º; Súmula 359 do STJ) e a instrução só vale depois do **prazo** que o banco definir (**verificar**: o prazo de 10 dias é prática de mercado, não confirmado). Fonte: Lei 8.078/1990 e Súmula 359 STJ (consulta de 19/12/2026).
- **RN-8.30** A instrução vai para **Aprovações** quando feita por operador ou acima da alçada; aprovada, a cobrança aplica na próxima consulta da carteira; reprovada, descarta. Se o boleto mudou antes da decisão (por exemplo, foi pago), o histórico informa que a ação não pôde ser aplicada. Fonte: existente (SDD E08 e E09).
- **RN-8.31** **Troca de cedente**: aceita seleção múltipla e exige confirmação; também vai para Aprovações (H9.3). Fonte: existente (SDD E08).
- **RN-8.32** Instruir **pago**, **cancelado** ou **protestado de novo** é recusado com o motivo. Fonte: proposta do PO.
- **RN-8.33** Cada instrução gera um **registro de valor zero** em Aprovações, sem mexer no saldo. Fonte: existente (SDD E08).
- Fora: renegociação com cobrança parcelada (aba "Negociados" mostra os já negociados).
- SDD: [E08](../sdd/E08-cobranca.md).

**Confirmação.**

- **a. Dado** um boleto vencido há 7 dias, **quando** escolho "Protestar", **então** a instrução é aceita; vencido há 3 dias, a opção mostra "Disponível depois de 5 dias do vencimento". (RN-8.27)
- **b. Dado** um boleto vencido, **quando** escolho "Negativar", **então** vejo o aviso de que o devedor será comunicado antes e a instrução só vale após o prazo. (RN-8.29)
- **c. Dado** um boleto pago, **quando** abro as instruções, **então** as ações não aparecem e vejo "Este boleto já foi pago". (RN-8.32)
- **d. Dado** um abatimento maior que o valor do boleto, **quando** confirmo, **então** o campo recusa com o motivo. (RN-8.27)
- **e. Dado** que sou operador e peço "Protestar", **quando** confirmo, **então** vejo "Enviado para aprovação" e o boleto aparece em Aprovações. (RN-8.30)
- **f. Dado** que o aprovador reprova, **quando** a decisão sai, **então** o boleto fica como estava. (RN-8.30)
- **g. Dado** que o boleto foi pago antes da aprovação, **quando** o aprovador aprova, **então** o histórico diz "Instrução não aplicada: o boleto foi pago". (RN-8.30)
- **h. Dado** que seleciono 4 boletos para trocar de cedente, **quando** confirmo, **então** vejo o resumo da troca e só depois ela é enviada para aprovação. (RN-8.31)
- **i. Dado** um usuário sem Incluir em Gestão, **quando** abre as instruções, **então** o menu não mostra e o endereço é recusado. (RN-8.5)

**Situação:** em dev. **[aberto]** a pergunta 15 não bloqueia o aceite de hoje, porque o código usa 5 dias.

### H8.5 Emitir vários boletos de uma planilha

**Cartão.** Como usuário, quero emitir vários boletos de uma planilha, para cobrar muitos clientes de uma vez.

**Conversa.**

- Hoje a rota `/banco/cobranca/planilha` mostra "Em breve" (SDD E08). Esta história é para ser construída.
- **RN-8.34** Mesmo padrão da planilha de pagamentos (E7 H7.7): CSV, até **500 linhas**, UTF-8, vírgula ou ponto e vírgula, modelo e exemplo na tela, revisão com contagens, correção ou remoção das linhas inválidas, envio com confirmação por senha. Fonte: proposta do PO por coerência com E7 RN-7.45 e E7 RN-7.47.
- **RN-8.35** Colunas mínimas: cedente, CPF/CNPJ do pagador, nome, e-mail, valor, vencimento (dia útil), número do documento. Opcionais: juros, multa, desconto, mensagem. Linha sem opcionais usa o perfil padrão. Fonte: proposta do PO.
- **RN-8.36** Pagador que não existe é criado se a linha trouxer todos os dados exigidos em H8.6; caso contrário, erro na linha. Fonte: proposta do PO.
- **RN-8.37** Emissão idempotente: reenviar a mesma planilha não duplica boletos (chave: cedente, documento e vencimento). Fonte: proposta do PO; E17 H17.2.
- **RN-8.38** **Retorno:** CSV com a situação por linha (emitido com nosso número, ou erro). Fonte: proposta do PO.
- **[aberto]** Pergunta 16: o layout exato das colunas e o limite de 500 linhas valem também aqui?

**Confirmação.**

- **a. Dado** que abro Emissão por planilha, **quando** a tela carrega, **então** vejo o modelo para baixar, um exemplo e o campo para enviar o arquivo. (RN-8.34)
- **b. Dado** um arquivo com 20 linhas, 2 com erro, **quando** o envio, **então** vejo 20 no total, 18 válidas, 2 com erro e o total em reais das válidas. (RN-8.34, RN-8.35)
- **c. Dado** uma linha com vencimento num domingo, **quando** reviso, **então** ela aparece como erro "O vencimento precisa ser em dia útil". (RN-8.2)
- **d. Dado** que removo as linhas inválidas e confirmo com senha, **quando** a emissão termina, **então** os boletos válidos aparecem na carteira e o CSV de retorno traz a situação de cada linha. (RN-8.34, RN-8.38)
- **e. Dado** que reenvio a mesma planilha, **quando** confirmo, **então** nenhum boleto é duplicado. (RN-8.37)
- **f. Dado** 501 linhas, **quando** envio, **então** vejo "O arquivo passa de 500 linhas". (RN-8.34)
- **g. Dado** um pagador novo sem e-mail, **quando** reviso, **então** a linha dá erro com o campo que falta. (RN-8.36)
- **h. Dado** um usuário sem Incluir em Emissão, **quando** abre o endereço, **então** é recusado. (RN-8.5)

**Situação:** em refinamento (pergunta 16)

### H8.6 Cadastrar pagadores, grupos e beneficiários finais

**Cartão.** Como usuário, quero cadastrar pagadores, grupos e beneficiários finais, para organizar quem eu cobro.

**Conversa.**

- **RN-8.39** `/banco/cobranca/pagadores` lista os pagadores da **conta**, com busca e filtro por **grupo**. Fonte: existente (SDD E08).
- **RN-8.40** Cadastro e edição validam **CPF ou CNPJ**, **e-mail**, **telefone com DDD** e **CEP**. Registros antigos podem ficar sem telefone até a próxima edição. Fonte: existente (SDD E08).
- **RN-8.41** A tela cria **grupos** e atribui vários pagadores ao mesmo grupo. Cada pagador tem **um** grupo. Fonte: existente (SDD E08).
- **RN-8.42** **Beneficiário final** (quem de fato recebe quando o cedente cobra por conta de terceiros) fica como campo opcional do boleto, com CPF/CNPJ e nome. **Verificar** a exigência do beneficiário final e do sacador avalista no leiaute do boleto (Núclea e Febraban). **[aberto]** pergunta 17: o beneficiário final precisa de cadastro próprio ou basta o campo no boleto?
- **RN-8.43** A emissão (H8.2) e a planilha (H8.5) leem o mesmo cadastro. Fonte: existente (SDD E08).
- **RN-8.44** Pagador é dado pessoal: mascarado nas listas; só Incluir, alterar e excluir muda. Fonte: LGPD, Lei 13.709/2018, art. 6º (consulta de 19/12/2026); E14 RN-34.
- **RN-8.45** Excluir pagador com boletos em aberto é recusado: "Este pagador tem boletos em aberto". Fonte: proposta do PO.
- SDD: [E08 › H8.6](../sdd/E08-cobranca.md).

**Confirmação.**

- **a. Dado** que abro Pagadores, **quando** a tela carrega, **então** vejo a lista da conta, a busca e o filtro por grupo. (RN-8.39)
- **b. Dado** que cadastro "Nova Rota Transportes Ltda." com CNPJ, e-mail, telefone com DDD e CEP válidos, **quando** salvo, **então** ele aparece na lista e na Emissão. (RN-8.40, RN-8.43)
- **c. Dado** CNPJ, e-mail, telefone ou CEP inválidos, **quando** salvo, **então** cada campo mostra o seu erro. (RN-8.40)
- **d. Dado** que crio o grupo "Clientes do Sul" e atribuo 3 pagadores, **quando** filtro por esse grupo, **então** vejo os 3, e cada um está só nesse grupo. (RN-8.41)
- **e. Dado** um pagador antigo sem telefone, **quando** o abro, **então** vejo o aviso para completar o telefone, e só na edição ele é exigido. (RN-8.40)
- **f. Dado** um pagador com boletos em aberto, **quando** tento excluir, **então** vejo "Este pagador tem boletos em aberto". (RN-8.45)
- **g. Dado** uma lista vazia, **quando** abro, **então** vejo "Você ainda não cadastrou pagadores" e o botão para cadastrar. (RN-8.39)
- **h. Dado** um usuário só com Visualizar em Gestão, **quando** abre, **então** vê a lista e não vê criar nem editar. (RN-8.44)

**Situação:** em dev. **[aberto]** a pergunta 17 (beneficiário final) vira cartão novo, fora do aceite de hoje.

### H8.7 Criar link de pagamento (boleto, Pix ou cartão)

**Cartão.** Como usuário, quero criar um link que o cliente paga por boleto, PIX ou cartão, para vender sem sistema próprio.

**Conversa.**

- **RN-8.46** `/banco/cobranca/link-de-pagamento` cria **URLs fictícias** com **valor fixo ou aberto**, **validade** e a escolha dos meios: boleto, Pix e cartão. Copia a URL e abre o QR Code. Fonte: existente (SDD E08).
- **RN-8.47** A expiração é calculada pela **data de São Paulo**; o usuário pode **desativar** links ativos. O estado **Pago** aparece num exemplo da demonstração. Fonte: existente (SDD E08).
- **RN-8.48** Pagar o link por **cartão** depende de **adquirência** (bandeira e credenciadora), contratada à parte; na demonstração é só uma opção desenhada. Fonte: proposta do PO. **[aberto]** pergunta 18.
- **RN-8.49** Link pago por **Pix** segue as regras do E6 (QR dinâmico) e cai como crédito do canal Cobrança; por **boleto**, como em H8.2. Fonte: proposta do PO; E6 RN-6.27.
- **RN-8.50** Pelo menos **um** meio de pagamento deve estar marcado: "Escolha ao menos um meio de pagamento". Valor fixo maior que zero. Validade mínima de 1 dia e máxima de 90 dias (**proposta**). Fonte: proposta do PO.
- SDD: [E08 › H8.7](../sdd/E08-cobranca.md).

**Confirmação.**

- **a. Dado** que crio um link de R$ 250,00 com validade de 7 dias e meios Pix e boleto, **quando** salvo, **então** vejo a URL, o botão copiar e o QR Code. (RN-8.46)
- **b. Dado** que não marco nenhum meio de pagamento, **quando** salvo, **então** vejo "Escolha ao menos um meio de pagamento". (RN-8.50)
- **c. Dado** valor fixo R$ 0,00, **quando** salvo, **então** o campo mostra o erro. (RN-8.50)
- **d. Dado** um link ativo, **quando** o desativo, **então** ele aparece como "Desativado" e deixa de valer. (RN-8.47)
- **e. Dado** um link com validade vencida, **quando** abro a lista, **então** ele aparece como "Expirado", pela data de São Paulo. (RN-8.47)
- **f. Dado** o exemplo de link pago, **quando** olho a lista, **então** o estado é "Pago". (RN-8.47)
- **g. Dado** um usuário só com Visualizar, **quando** abre, **então** vê a lista e não cria nem desativa. (RN-8.5)

**Situação:** em dev

### H8.8 Importar remessas e baixar retornos e liquidações

**Cartão.** Como usuário, quero importar remessas e baixar retornos e liquidações, para integrar com meu ERP.

**Conversa.**

- Não existe código nem tela do protótipo no cache de hoje. A história descreve o que se quer; o detalhe técnico fica para o SDD.
- **RN-8.51** O arquivo **CNAB** traz a remessa (o ERP manda os boletos a emitir e as instruções) e o **retorno** (o banco devolve registro, liquidação, baixa, rejeição). Layouts **CNAB 240** (cobrança, padrão Febraban) e **CNAB 400**. Fonte: Febraban, padrões de cobrança (consulta de 19/12/2026 só por menção; **verificar** versão do leiaute e quais ocorrências o banco aceita). **[aberto]** pergunta 19.
- **RN-8.52** Importar valida o arquivo **inteiro** antes de registrar: cabeçalho, trailer, tamanho de linha (240 ou 400), soma de valores e quantidade de registros; arquivo com erro de estrutura é recusado **inteiro**, e erro de um registro rejeita só aquele registro, com o código da ocorrência no retorno. Fonte: proposta do PO; leiaute Febraban (**verificar**).
- **RN-8.53** Importar o mesmo arquivo duas vezes **não duplica** boletos (idempotência pelo nosso número e pelo número do documento). Fonte: proposta do PO; E17 H17.2.
- **RN-8.54** O retorno é gerado quando há movimento (registro, liquidação, baixa) e fica disponível para **baixar** por período e por cedente. Cada arquivo tem um número sequencial. Fonte: proposta do PO.
- **RN-8.55** Só quem tem Incluir, alterar e excluir em Cobrança › Gestão importa; quem tem Visualizar baixa retornos. Arquivo com dado pessoal fica em armazenamento protegido, com prazo de guarda (**verificar**). Fonte: E14 RN-34; LGPD, Lei 13.709/2018 (consulta de 19/12/2026).
- Fora: transmissão automática por **host to host** ou API com o ERP (outra feature).

**Confirmação.**

- **a. Dado** que abro CNAB, **quando** envio uma remessa 240 com 30 boletos válidos, **então** vejo o resumo (30 lidos, 30 aceitos) e os boletos aparecem na carteira. (RN-8.51, RN-8.52)
- **b. Dado** uma remessa com o trailer com a soma errada, **quando** envio, **então** o arquivo é recusado inteiro com "A soma do arquivo não confere". (RN-8.52)
- **c. Dado** uma remessa com 3 registros inválidos em 30, **quando** envio, **então** 27 são aceitos e os 3 voltam no retorno com o código de ocorrência. (RN-8.52, RN-8.54)
- **d. Dado** que importo o mesmo arquivo de novo, **quando** confirmo, **então** nenhum boleto é duplicado. (RN-8.53)
- **e. Dado** que há liquidações no dia, **quando** baixo o retorno, **então** o arquivo traz uma linha por liquidação e tem número sequencial. (RN-8.54)
- **f. Dado** um arquivo CNAB 400, **quando** envio, **então** o sistema reconhece o formato pelo tamanho da linha (400) e valida pelo leiaute. (RN-8.51)
- **g. Dado** um arquivo de outro tipo (por exemplo, `.pdf`), **quando** envio, **então** vejo "Envie um arquivo CNAB de remessa (.rem, .txt)". (RN-8.52)
- **h. Dado** um usuário só com Visualizar, **quando** abre CNAB, **então** baixa retornos e não importa. (RN-8.55)

**Situação:** em refinamento (pergunta 19)

### H8.9 Definir juros, multa, desconto e negativação padrão

**Cartão.** Como usuário, quero definir juros, multa, desconto e negativação padrão, para não configurar boleto a boleto.

**Conversa.**

- Hoje a emissão **carrega** um perfil padrão, mas não há tela para editá-lo (SDD E08). Esta história cria a tela de **Perfis de cobrança**.
- **RN-8.56** Perfil por cedente: **juros** (ao mês, percentual), **multa** (percentual ou valor), **desconto** (percentual ou valor, com data limite), **protesto** (automático ou não, e dias) e **negativação** (automática ou não, e dias). Fonte: proposta do PO; base: SDD E08.
- **RN-8.57** Limites de teto: **multa** de **2%** e **juros de mora** de **1% ao mês** são os valores usuais; o teto legal depende do tipo de contrato (por exemplo, a multa de 2% do **CDC, Lei 8.078/1990, art. 52, § 1º**, vale para consumidor). **Verificar** o teto antes de impedir valores acima. Fonte: Lei 8.078/1990 (consulta de 19/12/2026). **[aberto]** pergunta 20.
- **RN-8.58** Cada cedente tem **um** perfil padrão; pode haver outros perfis nomeados. O perfil muda **só os boletos novos**; boleto já emitido não é alterado. Fonte: proposta do PO.
- **RN-8.59** A emissão (H8.2) e a planilha (H8.5) usam o perfil do cedente, e a pessoa pode mudar no boleto. Fonte: existente (SDD E08).
- **RN-8.60** Protesto e negativação **automáticos** seguem RN-8.28 e RN-8.29 e exigem Aprovar se a alçada for passada, na criação do perfil. Fonte: proposta do PO; E14.
- **RN-8.61** Alterar um perfil fica na auditoria (quem, quando, valores antes e depois). Fonte: E14 H14.13 e proposta do PO.

**Confirmação.**

- **a. Dado** que abro Perfis de cobrança, **quando** a tela carrega, **então** vejo os perfis dos cedentes, com o padrão marcado. (RN-8.58)
- **b. Dado** que defino juros de 1% ao mês, multa de 2% e desconto de 5% até 5 dias antes do vencimento, **quando** salvo, **então** o perfil é gravado e a próxima emissão já vem com esses valores. (RN-8.56, RN-8.59)
- **c. Dado** que mudo o perfil, **quando** abro um boleto emitido antes, **então** ele continua com os valores antigos. (RN-8.58)
- **d. Dado** valores negativos, multa acima do teto definido ou dias de protesto menores que o mínimo, **quando** salvo, **então** vejo o erro no campo. (RN-8.56, RN-8.57)
- **e. Dado** que ligo "protestar automaticamente depois de 10 dias", **quando** salvo, **então** vejo o aviso sobre cartório e custos, e a instrução automática passa pelo caminho de Aprovações quando necessário. (RN-8.60)
- **f. Dado** que salvo qualquer mudança, **quando** consulto a auditoria, **então** vejo quem mudou, quando, e os valores antes e depois. (RN-8.61)
- **g. Dado** um usuário só com Visualizar, **quando** abre, **então** vê os perfis e não edita. (RN-8.5)

**Situação:** em refinamento (pergunta 20)

### H8.10 Programar lembretes antes e depois do vencimento

**Cartão.** Como usuário, quero programar lembretes antes e depois do vencimento, para reduzir a inadimplência.

**Conversa.**

- Não existe código nem tela de protótipo no cache de hoje. Esta história cria as **Réguas de comunicação**.
- **RN-8.62** Uma **régua** é uma sequência de lembretes ligados à data de vencimento: **antes** (D−5, D−1), **no dia** (D0) e **depois** (D+1, D+5, D+10), cada um com **canal** (e-mail; SMS **proposta**) e **mensagem** com variáveis (nome do pagador, valor, vencimento, linha digitável, link da segunda via). Fonte: proposta do PO.
- **RN-8.63** A régua vale por **cedente** ou por **grupo de pagadores** (H8.6) e só dispara para boletos **em aberto**; pago, cancelado ou baixado **interrompe** os próximos lembretes. Fonte: proposta do PO.
- **RN-8.64** Horário de envio configurável, padrão **9h** de Brasília, e **não envia** em domingo ou feriado nacional (anda para o próximo dia útil). Fonte: proposta do PO.
- **RN-8.65** Todo lembrete leva o **canal de descadastramento** e respeita o pedido de quem não quer receber (LGPD, Lei 13.709/2018, art. 18; consulta de 19/12/2026). A cobrança em si deve ter tom respeitoso; abordagem vexatória é vedada (CDC, Lei 8.078/1990, art. 42; consulta de 19/12/2026). **Verificar** limites de horário e de frequência com o jurídico. Fonte: LGPD e CDC.
- **RN-8.66** Cada lembrete enviado fica no **histórico do boleto** (data, canal, resultado). Fonte: proposta do PO; SDD E08 (histórico).
- **RN-8.67** O envio real depende de serviço de e-mail e SMS contratados. Na demonstração, o envio é **simulado**, como o envio da segunda via. Fonte: existente (SDD E08).
- **[aberto]** Pergunta 21: quais canais e que limites de frequência valem na primeira versão?

**Confirmação.**

- **a. Dado** que abro Réguas, **quando** a tela carrega, **então** vejo as réguas e o botão "Criar régua". (RN-8.62)
- **b. Dado** que crio a régua com D−3 por e-mail e D+2 por e-mail, **quando** salvo, **então** ela aparece na lista, ligada ao cedente. (RN-8.62, RN-8.63)
- **c. Dado** um lembrete D−3 que cai num domingo, **quando** a régua roda, **então** o envio vai para o próximo dia útil. (RN-8.64)
- **d. Dado** um boleto pago antes do D+2, **quando** a régua roda, **então** o lembrete não é enviado e o histórico diz "Interrompido: boleto pago". (RN-8.63, RN-8.66)
- **e. Dado** a mensagem com `{nome}` e `{valor}`, **quando** vejo a prévia, **então** as variáveis aparecem preenchidas com um exemplo (Marina Duarte, R$ 800,00). (RN-8.62)
- **f. Dado** uma mensagem sem o canal de descadastramento, **quando** salvo, **então** vejo o erro "Inclua o aviso de descadastramento". (RN-8.65)
- **g. Dado** um pagador que pediu para não receber, **quando** a régua roda, **então** ele fica de fora, com o registro do motivo. (RN-8.65)
- **h. Dado** um usuário só com Visualizar, **quando** abre, **então** vê as réguas e não cria nem edita. (RN-8.5)

**Situação:** em refinamento (pergunta 21)

### H8.11 Ver e pagar os boletos emitidos contra a minha empresa

**Cartão.** Como usuário, quero ver e pagar os boletos emitidos contra a minha empresa, para não perder vencimentos.

**Conversa.**

- **RN-8.68** O **DDA** (Débito Direto Autorizado) lista os boletos emitidos **contra** o CNPJ da empresa, pela plataforma de registro de boletos (Núclea). A empresa precisa estar **aderida** ao DDA. Fonte: Núclea e Febraban (consulta de 19/12/2026 só por menção; normativo, versão e regra de adesão **verificar**). **[aberto]** pergunta 22.
- **RN-8.69** `/banco/cobranca/dda` lista **oito boletos fictícios** com resumo por situação e filtros de situação e vencimento. Fonte: existente (SDD E08).
- **RN-8.70** A confirmação por **token** vale para os boletos **selecionados** e mostra o total. Fonte: existente (SDD E08).
- **RN-8.71** **Dentro** da alçada e do limite, cada boleto pago gera um **débito** e oferece o comprovante. **Acima**, a fila recebe **uma pendência por boleto**; a aprovação registra o débito; a **reprovação devolve o boleto** à situação definida pelo vencimento e permite nova tentativa. Fonte: existente (SDD E08).
- **RN-8.72** O pagamento segue as regras de boleto vencido do E7 (RN-7.29) e de agendamento (RN-7.30). Fonte: proposta do PO; E7.
- **RN-8.73** O serviço consulta Aprovações e o razão para mostrar o pagamento **mais recente** de cada boleto. Fonte: existente (SDD E08).
- SDD: [E08 › H8.11](../sdd/E08-cobranca.md).

**Confirmação.**

- **a. Dado** que abro DDA, **quando** a tela carrega, **então** vejo os boletos contra a empresa, o resumo por situação e os filtros de situação e vencimento. (RN-8.69)
- **b. Dado** que seleciono 3 boletos, **quando** abro a confirmação, **então** vejo o total da seleção antes do token. (RN-8.70)
- **c. Dado** boletos dentro da alçada e do limite, **quando** confirmo, **então** cada um vira um débito no extrato e tem comprovante. (RN-8.71)
- **d. Dado** um boleto acima da alçada, **quando** confirmo, **então** vira uma pendência em Aprovações (uma por boleto) e o boleto fica "Em aprovação". (RN-8.71)
- **e. Dado** que o aprovador reprova, **quando** a decisão sai, **então** o boleto volta à situação do vencimento (a vencer ou vencido) e posso tentar de novo. (RN-8.71)
- **f. Dado** saldo menor que o total da seleção, **quando** confirmo, **então** vejo "Saldo insuficiente" e nenhum boleto é pago. (RN-8.72)
- **g. Dado** que não há boletos, **quando** abro DDA, **então** vejo "Nenhum boleto contra a sua empresa" (e, se não houver adesão, o convite para aderir). (RN-8.68)
- **h. Dado** "Ocultar valores", **quando** olho a lista, **então** os valores ficam ocultos. (RN-8.6)
- **i. Dado** um usuário só com Visualizar, **quando** abre, **então** vê a lista e não paga. (RN-8.5)

**Situação:** em dev. **[aberto]** a pergunta 22 (adesão ao DDA) vale para o banco real, fora do aceite de hoje.
