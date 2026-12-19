# E07 · Transferir e pagar

**Onda 2 · Tamanho G · SDD: [E07](../sdd/E07-transferir-e-pagar.md) · PO Pagamentos (P64) · Padrão: [README do backlog](../backlog/README.md)**

## Objetivo

Cobrir TED, TEF, pagamento de boletos e convênios, favorecidos e pagamentos em lote por planilha.

## Telas do Figma

Transferências - Painel, Transferir, Pagar, Favorecidos, Transferir por planilha.

## Situação (conferida em 19/12/2026)

Existe código em `apps/ib/src/features/transferencias/` (painel, TED, TEF, pagar, favorecidos e planilha) e o SDD descreve o comportamento de H7.1 a H7.7. Por isso as sete histórias estão **em dev**. As **perguntas abertas** (marcadas **[aberto]**) são evoluções para o banco real e não bloqueiam o aceite de hoje.

| #    | Feature                               | História | Situação |
| ---- | ------------------------------------- | -------- | -------- |
| F7.1 | Painel de transferências e pagamentos | H7.1     | em dev   |
| F7.2 | TED                                   | H7.2     | em dev   |
| F7.3 | TEF                                   | H7.3     | em dev   |
| F7.4 | Pagar boleto                          | H7.4     | em dev   |
| F7.5 | Convênios                             | H7.5     | em dev   |
| F7.6 | Favorecidos                           | H7.6     | em dev   |
| F7.7 | Transferir por planilha               | H7.7     | em dev   |

## Regras do épico

Consulta às fontes oficiais em **19/12/2026**. A busca na web trouxe só fontes secundárias para horários e prazos; o que não foi confirmado no texto do ato vai marcado **verificar**.

- **RN-7.1** Toda operação que tira dinheiro da conta (TED, TEF, boleto, convênio, lote) pede **senha eletrônica ou token**, conforme o fluxo da história, e só vale depois da confirmação. Fonte: existente (SDD E07) e E14 RN-26.
- **RN-7.2** Três tetos, nesta ordem: **saldo** ("Saldo insuficiente"), **limite do canal** da conta (E12 H12.1) e **alçada**. Acima de **R$ 50.000,00** ou do limite, a operação gera uma **pendência em Aprovações** e só lança quando aprovada. O R$ 50.000,00 é uma constante da demonstração (`demo/limites.ts`); o desenho final é a alçada por usuário do E14 (RN-20). Fonte: existente (SDD E07) e E14.
- **RN-7.3** **Idempotência:** repetir a confirmação (duplo clique, rede lenta) não duplica a operação: o identificador da revisão acompanha a gravação. Fonte: existente (SDD E07) e E17 H17.2.
- **RN-7.4** Todo resultado de operação registrada oferece o **comprovante do razão** (E5 H5.5). Fonte: existente (SDD E07).
- **RN-7.5** Quem só tem Visualizar vê o painel, favorecidos e comprovantes, e não executa. Quem opera acima da própria alçada enxerga o status do que enviou (aguardando, aprovado, reprovado), sem botão de aprovar. Fonte: E14 RN-33, RN-34 e H14.16-f.
- **RN-7.6** Documentos (CPF/CNPJ) aparecem mascarados em listas e comprovantes; o dado completo só na tela de cadastro e no momento de digitar. Fonte: proposta do PO; LGPD, Lei 13.709/2018, art. 6º, III (consulta de 19/12/2026).
- **RN-7.7** Todo valor usa "Ocultar valores". Fonte: existente (E3).
- **RN-7.8** Valores sempre com centavos; cálculos em centavos inteiros. Fonte: padrão do projeto (E17 H17.1).
- **RN-7.9** Dia útil: segunda a sexta, exceto feriados nacionais. Hoje a demonstração considera só fim de semana; os **feriados nacionais** entram com o calendário oficial do core. Fonte: calendário de dias úteis do SPB, Banco Central (**verificar**). **[aberto]** pergunta 9.

## Histórias

### H7.1 Ver o que foi pago e o que está agendado

**Cartão.** Como usuário, quero ver o que foi pago e o que está agendado, para planejar os pagamentos da semana.

**Conversa.**

- **RN-7.10** `/banco/transferencias` reúne atalhos (TED, TEF, Pagar, Favorecidos, Planilha), resumo semanal e movimentações da conta ativa nos canais TED, TEF, Boleto e Convênio. Fonte: existente (SDD E07).
- **RN-7.11** Filtros: **efetivados**, **futuros** e **pendentes de aprovação** (as solicitações em aberto vêm de Aprovações). Fonte: existente (SDD E07).
- **RN-7.12** Lançamento efetivado abre o comprovante. Pendente mostra o status e leva ao detalhe. Fonte: existente (SDD E07).
- **RN-7.13** Resumo semanal: total a pagar nos próximos 7 dias (futuros e pendentes) e total pago nos últimos 7 dias. Fonte: proposta do PO (a "semana" do cartão).
- SDD: [E07 › H7.1](../sdd/E07-transferir-e-pagar.md).

**Confirmação.**

- **a. Dado** que abro Transferências e pagamentos, **quando** a tela carrega, **então** vejo os atalhos, o resumo da semana e as movimentações da conta ativa. (RN-7.10, RN-7.13)
- **b. Dado** que escolho "Futuros", **quando** a lista muda, **então** vejo os pagamentos agendados com data, favorecido, canal e valor. (RN-7.11)
- **c. Dado** que escolho "Pendentes", **quando** a lista muda, **então** vejo o que espera aprovação com o status e o motivo (acima de R$ 50.000,00 ou do limite). (RN-7.11, RN-7.2)
- **d. Dado** um lançamento efetivado, **quando** clico, **então** abre o comprovante. (RN-7.12)
- **e. Dado** que troco de conta, **quando** a tela recarrega, **então** só aparecem as movimentações da conta nova. (RN-7.10)
- **f. Dado** uma conta sem movimentações, **quando** abro o painel, **então** vejo "Nenhum pagamento por aqui ainda" e os atalhos para fazer o primeiro. (RN-7.10)
- **g. Dado** que "Ocultar valores" está ligado, **quando** olho o painel, **então** resumo e valores aparecem como "R$ •••". (RN-7.7)
- **h. Dado** o serviço indisponível, **quando** a tela carrega, **então** vejo "Não conseguimos carregar agora" com "Tentar de novo". (RN-7.10)

**Situação:** em dev

### H7.2 Transferir para outro banco por TED

**Cartão.** Como usuário, quero transferir para outro banco por TED, para pagar fornecedores.

**Conversa.**

- **RN-7.14** A TED aceita um favorecido cadastrado ou os dados de uma conta de outro banco: banco, agência, conta com dígito, tipo de conta, titular e CPF/CNPJ com dígitos verificadores válidos. Fonte: existente (SDD E07).
- **RN-7.15** A revisão mostra origem, destino, valor, data e finalidade **antes** do token. Fonte: existente (SDD E07).
- **RN-7.16** **Horário:** envio no dia até o corte de **17h** (Brasília), em dias úteis. Depois do corte, em fim de semana ou feriado, o envio passa para o **próximo dia útil** e a tela avisa a data. Agendamento aceita data futura de **segunda a sexta**. Fonte: existente (SDD E07); a janela do SPB (TED das 6h30 às 17h, dias úteis) vem de fontes secundárias, consulta de 19/12/2026; ato do Bacen e horário exato **verificar**. **[aberto]** pergunta 10.
- **RN-7.17** TED para hoje que cruza o corte durante a confirmação volta para revisão com a data do próximo dia útil. Fonte: existente (SDD E09).
- **RN-7.18** TED agendada dentro da alçada e do limite entra como lançamento futuro; acima, vai para Aprovações. Fonte: existente (SDD E07).
- **RN-7.19** A finalidade é obrigatória (lista: Pagamento de fornecedor, Pagamento de salário, Transferência entre contas de mesma titularidade, Outros). **Verificar** se a lista é obrigatória nos arranjos de TED (código de finalidade do SPB). Fonte: proposta do PO.
- **RN-7.20** Após a conclusão, a TED permite guardar o destino no cadastro de favorecidos (H7.6). Fonte: existente (SDD E07).
- SDD: [E07 › H7.2](../sdd/E07-transferir-e-pagar.md).

**Confirmação.**

- **a. Dado** que abro TED, **quando** escolho "Ateliê Verde Ltda." nos favorecidos, **então** os dados vêm preenchidos; ou, digitando banco, agência, conta, tipo e titular, os campos são validados. (RN-7.14)
- **b. Dado** CPF ou CNPJ com dígito errado, **quando** saio do campo, **então** vejo o erro naquele campo. (RN-7.14)
- **c. Dado** que preenchi os dados e o valor, **quando** clico em continuar, **então** vejo origem, destino, valor, data e finalidade, e só depois o token. (RN-7.15)
- **d. Dado** que são 16h40 de uma quarta, **quando** confirmo uma TED para hoje, **então** ela sai hoje; às 17h30, a tela diz "Sua TED sairá na quinta-feira" e grava a data certa. (RN-7.16)
- **e. Dado** sábado ou domingo, **quando** escolho "hoje", **então** a data vira a segunda-feira, e no agendamento um sábado ou domingo é recusado. (RN-7.16)
- **f. Dado** uma TED de R$ 80.000,00, **quando** confirmo, **então** vejo "Enviado para aprovação" e ela aparece como pendente, sem debitar. (RN-7.2, RN-7.18)
- **g. Dado** saldo menor que o valor, **quando** confirmo, **então** vejo "Saldo insuficiente" e nada é gravado. (RN-7.2)
- **h. Dado** que o token é recusado, **quando** confirmo, **então** vejo o erro e posso tentar de novo, sem duplicar. (RN-7.1, RN-7.3)
- **i. Dado** que a TED foi concluída, **quando** vejo o resultado, **então** há o link do comprovante e a opção "Guardar como favorecido". (RN-7.4, RN-7.20)
- **j. Dado** um usuário só com Visualizar, **quando** abre a TED pelo endereço, **então** vê o aviso de falta de permissão. (RN-7.5)

**Situação:** em dev

### H7.3 Transferir entre contas do mesmo banco

**Cartão.** Como usuário, quero transferir entre contas do mesmo banco, para mover dinheiro entre empresas do grupo.

**Conversa.**

- **RN-7.21** A TEF (transferência entre contas do mesmo banco) funciona em **qualquer horário e dia**, e é efetivada na hora, sem corte. Fonte: existente (SDD E07).
- **RN-7.22** A tela lista as demais contas da sessão (grupo) e permite achar o titular pelo par agência e conta (diretório simulado). Fonte: existente (SDD E07).
- **RN-7.23** A efetivação entre contas do grupo registra a **saída** na origem e a **entrada** no destino com o **mesmo identificador** da operação, uma vez em cada conta. Fonte: existente (SDD E07, E09).
- **RN-7.24** Acima de R$ 50.000,00 ou do limite, a TEF vira pendência na conta de origem; a aprovação gera o débito na origem e o crédito no destino. Fonte: existente (SDD E07 e E09).
- **RN-7.25** Conta de destino de outro cliente do **mesmo** parceiro é aceita; de **outro** parceiro não existe nesta tela (é TED). Os dados de um parceiro nunca aparecem a outro. Fonte: E14 H14.3 e E17 H17.6.
- **RN-7.26** Origem e destino não podem ser a mesma conta: "Escolha uma conta de destino diferente da origem". Fonte: proposta do PO.
- SDD: [E07 › H7.3](../sdd/E07-transferir-e-pagar.md).

**Confirmação.**

- **a. Dado** que abro TEF, **quando** a tela carrega, **então** vejo as outras contas do meu grupo para escolher. (RN-7.22)
- **b. Dado** agência e conta de um titular do mesmo banco, **quando** pesquiso, **então** vejo o nome e o documento mascarado do titular; conta que não existe mostra "Conta não encontrada neste banco". (RN-7.22, RN-7.6)
- **c. Dado** que confirmo R$ 1.500,00 entre duas contas do grupo no domingo à noite, **quando** concluo, **então** a transferência sai na hora, com saída na origem e entrada no destino com o mesmo identificador. (RN-7.21, RN-7.23)
- **d. Dado** que escolho a própria conta de origem como destino, **quando** continuo, **então** vejo "Escolha uma conta de destino diferente da origem". (RN-7.26)
- **e. Dado** uma TEF de R$ 60.000,00, **quando** confirmo, **então** ela vira pendente e, aprovada, debita a origem e credita o destino uma vez em cada. (RN-7.24)
- **f. Dado** saldo menor que o valor, **quando** confirmo, **então** vejo "Saldo insuficiente". (RN-7.2)
- **g. Dado** que repito a confirmação, **quando** o sistema recebe o mesmo identificador, **então** a TEF aparece uma só vez nas duas contas. (RN-7.3)
- **h. Dado** que o destino foi suspenso ou encerrado, **quando** confirmo, **então** vejo "A conta de destino não pode receber agora" e nada é gravado. (RN-7.23) _(depende de E17 H17.8)_

**Situação:** em dev

### H7.4 Pagar pela linha digitável ou código de barras

**Cartão.** Como usuário, quero pagar pela linha digitável ou código de barras, para quitar contas.

**Conversa.**

- **RN-7.27** A linha digitável de boleto tem **47 dígitos** (três campos com dígito verificador módulo 10, dígito geral módulo 11, fator de vencimento e valor). Erro de dígito: "Confira a linha digitável: o dígito verificador não confere". O código de barras tem 44 dígitos. Fonte: existente (SDD E07); leiaute do boleto de cobrança, Febraban/Banco Central (**verificar** versão atual e a Resolução BCB sobre o arranjo do boleto, que a consulta de 19/12/2026 apontou como Res. BCB nº 443/2024, sem abrir o texto).
- **RN-7.28** O código **consulta** o boleto (beneficiário, valor, vencimento). Na demonstração os boletos são fictícios; no banco real, a consulta vai à plataforma de registro de boletos (Núclea). Fonte: Nova Plataforma de Cobrança, Núclea (nuclea.com.br; manual e versão **verificar**; consulta de 19/12/2026 só por fontes secundárias).
- **RN-7.29** Boleto **vencido** soma **multa de 2%** e **juros de 1% ao mês, pro rata por dia**, e só pode ser pago **hoje**. Na demonstração esses são os parâmetros; no banco real, quem manda é o cálculo do beneficiário registrado na plataforma, não o do banco pagador. Fonte: existente (SDD E07); Nova Plataforma de Cobrança (**verificar**).
- **RN-7.30** Boleto **a vencer**: escolher entre **pagar hoje** e **agendar** até o vencimento (amanhã em diante). O agendamento vira lançamento futuro. Fonte: existente (SDD E07).
- **RN-7.31** Pagar hoje lança débito efetivado no canal Boleto, conferindo o saldo antes. Acima de R$ 50.000,00 ou do limite de Pagamentos, vira pendência do tipo Boleto, só lança quando aprovada. Fonte: existente (SDD E07).
- **RN-7.32** Horário: boleto pode ser pago em **qualquer dia e horário** pelo arranjo vigente; o agendamento do dia útil só vale para o **vencimento**. Fonte: **verificar** (a consulta de 19/12/2026 mostrou que a cartilha da Febraban de 2018 manteve os horários-limite; a mudança posterior para 24x7 não foi confirmada). **[aberto]** pergunta 10.
- **RN-7.33** Boleto de valor zero, já pago ou cancelado é recusado com "Este boleto não pode ser pago: já foi pago ou cancelado". Fonte: proposta do PO; Nova Plataforma de Cobrança (baixa; **verificar**).
- Os três boletos de exemplo ("Usar boleto de exemplo") nascem da data de hoje: a vencer em 12 dias, a vencer em 4 dias e vencido há 6 dias. Fonte: existente (SDD E07).
- SDD: [E07 › H7.4](../sdd/E07-transferir-e-pagar.md).

**Confirmação.**

- **a. Dado** que abro Pagar > Boleto, **quando** digito 47 dígitos válidos, **então** vejo beneficiário, valor e vencimento antes de confirmar. (RN-7.27, RN-7.28)
- **b. Dado** uma linha com dígito errado, **quando** saio do campo, **então** vejo "Confira a linha digitável: o dígito verificador não confere". (RN-7.27)
- **c. Dado** o boleto de exemplo vencido há 6 dias de R$ 1.000,00, **quando** o consulto, **então** vejo o valor com multa de 2% e juros de 1% ao mês por dia (R$ 1.000,00 + R$ 20,00 + R$ 2,00 = R$ 1.022,00) e só posso pagar hoje. (RN-7.29)
- **d. Dado** o boleto a vencer em 12 dias, **quando** escolho "Agendar" para daqui a 5 dias e confirmo com o token, **então** ele aparece como lançamento futuro. (RN-7.30)
- **e. Dado** que escolho "Pagar hoje" com saldo suficiente, **quando** confirmo, **então** o débito aparece no extrato no canal Boleto e vejo o comprovante. (RN-7.31, RN-7.4)
- **f. Dado** saldo menor que o valor, **quando** confirmo, **então** vejo "Saldo insuficiente". (RN-7.31)
- **g. Dado** um boleto de R$ 70.000,00, **quando** confirmo, **então** ele vira pendência do tipo Boleto e só lança depois da aprovação. (RN-7.31)
- **h. Dado** que repito a confirmação, **quando** o identificador é o mesmo, **então** o pagamento não duplica. (RN-7.3)
- **i. Dado** um boleto já pago, **quando** o consulto, **então** vejo a recusa da RN-7.33, sem opção de pagar. (RN-7.33)
- **j. Dado** um usuário só com Visualizar, **quando** abre Pagar, **então** vê o aviso de falta de permissão. (RN-7.5)

**Situação:** em dev

### H7.5 Pagar contas de consumo e tributos

**Cartão.** Como usuário, quero pagar contas de consumo e tributos, para manter as contas em dia.

**Conversa.**

- **RN-7.34** A aba **Convênios** aceita o código de **48 dígitos** (começa com 8): quatro blocos de 12 números, cada um com dígito verificador módulo 10, que trazem segmento, valor e vencimento. Segmentos de exemplo (empresas inventadas): Prefeitura, Água, Energia, Telefonia e DAS. Fonte: existente (SDD E07); leiaute do código de barras de arrecadação, Febraban (**verificar** versão).
- **RN-7.35** O pagamento segue o fluxo do boleto: pagar hoje ou agendar, token, saldo, limite e alçada. Fonte: existente (SDD E07).
- **RN-7.36** **Sem código de barras**, o formulário de **DARF** pede receita, período de apuração, CNPJ e valor principal; o serviço calcula vencimento, multa e juros. Na demonstração o vencimento é o **dia 20 do mês seguinte**, uma simplificação. Fonte: existente (SDD E07). No banco real, vencimento e acréscimos seguem a norma do tributo na Receita Federal (**verificar**); **[aberto]** pergunta 11.
- **RN-7.37** Fora: DARF com código de barras real, leitura por câmera e pagamento em lote. Fonte: existente (SDD E07).
- **RN-7.38** Código inválido, de segmento desconhecido ou vencido sem permissão de pagamento após o vencimento é recusado com o motivo. Fonte: proposta do PO.
- SDD: [E07 › H7.5](../sdd/E07-transferir-e-pagar.md).

**Confirmação.**

- **a. Dado** que abro Pagar > Convênios, **quando** digito 48 dígitos válidos, **então** vejo segmento, valor e vencimento. (RN-7.34)
- **b. Dado** um código com bloco de dígito errado, **quando** saio do campo, **então** vejo o erro naquele bloco. (RN-7.34)
- **c. Dado** um convênio de energia de R$ 842,15, **quando** pago hoje com o token, **então** o débito sai no canal Convênio e vejo o comprovante. (RN-7.35, RN-7.4)
- **d. Dado** que não tenho código de barras, **quando** preencho o DARF (receita, período, CNPJ e valor), **então** vejo vencimento, multa e juros calculados e posso pagar. (RN-7.36)
- **e. Dado** um CNPJ inválido no DARF, **quando** continuo, **então** o campo mostra o erro. (RN-7.36)
- **f. Dado** que quero pagar em lote ou ler por câmera, **quando** procuro, **então** não há essa opção. (RN-7.37)
- **g. Dado** um convênio acima de R$ 50.000,00, **quando** confirmo, **então** vira pendência em Aprovações. (RN-7.35, RN-7.2)
- **h. Dado** saldo insuficiente, **quando** confirmo, **então** vejo "Saldo insuficiente". (RN-7.35)

**Situação:** em dev

### H7.6 Cadastrar e editar favorecidos

**Cartão.** Como usuário, quero cadastrar e editar favorecidos, para não digitar os dados toda vez.

**Conversa.**

- **RN-7.39** `/banco/transferencias/favorecidos` lista os favorecidos da **conta ativa**, com pesquisa e ações de criar, editar, excluir e transferir. Fonte: existente (SDD E07).
- **RN-7.40** A ação "Transferir" leva só o **identificador** do favorecido no endereço; a tela de origem consulta o cadastro para preencher. Favorecido do banco da demonstração abre a **TEF**; os demais abrem **TED**. Fonte: existente (SDD E07).
- **RN-7.41** Campos: nome, CPF/CNPJ válido, banco, agência, conta, tipo de conta e, opcional, chave Pix. Documento duplicado na mesma conta é recusado: "Já existe um favorecido com este documento e esta conta". Fonte: proposta do PO.
- **RN-7.42** Excluir pede confirmação e **não** apaga os lançamentos antigos; o comprovante guarda os dados do momento. Fonte: proposta do PO.
- **RN-7.43** Favorecido é dado pessoal: aparece mascarado na lista, só quem tem Incluir, alterar e excluir cria, edita e exclui. Fonte: LGPD, Lei 13.709/2018, art. 6º (consulta de 19/12/2026) e E14 RN-34.
- **RN-7.44** O atalho "Favorecidos cadastrados" do Pix (H6.1) vai para esta tela quando ela estiver ligada ao Pix. Fonte: Tide, 12/12/2026 ("Em breve" até lá).
- SDD: [E07 › H7.6](../sdd/E07-transferir-e-pagar.md).

**Confirmação.**

- **a. Dado** que abro Favorecidos, **quando** a tela carrega, **então** vejo os favorecidos da conta ativa e a pesquisa por nome. (RN-7.39)
- **b. Dado** que crio "Ateliê Verde Ltda." com CNPJ válido e conta, **quando** salvo, **então** ele aparece na lista e fica disponível na TED. (RN-7.41)
- **c. Dado** um CNPJ inválido ou campo vazio, **quando** salvo, **então** o erro aparece no campo. (RN-7.41)
- **d. Dado** um documento e conta repetidos, **quando** salvo, **então** vejo a recusa da RN-7.41. (RN-7.41)
- **e. Dado** que edito o nome, **quando** salvo, **então** a lista mostra o novo nome e os comprovantes antigos continuam com o nome do momento. (RN-7.42)
- **f. Dado** que excluo, **quando** confirmo, **então** ele sai da lista e os lançamentos antigos continuam no extrato. (RN-7.42)
- **g. Dado** um favorecido do próprio banco, **quando** clico em "Transferir", **então** abre a TEF com ele; de outro banco, abre a TED. (RN-7.40)
- **h. Dado** uma lista vazia, **quando** abro, **então** vejo "Você ainda não cadastrou favorecidos" e o botão "Cadastrar favorecido". (RN-7.39)
- **i. Dado** um usuário só com Visualizar, **quando** abre, **então** vê a lista e não vê criar, editar nem excluir. (RN-7.43)

**Situação:** em dev

### H7.7 Importar planilha de pagamentos e aprovar de uma vez

**Cartão.** Como usuário, quero importar uma planilha com vários pagamentos e aprovar de uma vez, para pagar a folha ou fornecedores em lote.

**Conversa.**

- **RN-7.45** Arquivo **CSV**, até **500 linhas**, UTF-8 com ou sem BOM, campos entre aspas, separador vírgula ou ponto e vírgula. Valor com vírgula decimal (em CSV de vírgulas, entre aspas). Data nos formatos brasileiro e ISO. Fonte: existente (SDD E07).
- **RN-7.46** Cada linha é Pix (por chave ou por dados bancários), TED ou TEF; o modelo e um exemplo de 12 linhas (2 com erro) ficam na tela. Fonte: existente (SDD E07).
- **RN-7.47** A revisão mostra as **contagens** (total, válidas, com erro) e o **total das linhas válidas**; o usuário corrige uma linha ou **remove as inválidas** e envia o lote com **token**. Fonte: existente (SDD E07).
- **RN-7.48** O lote vira **uma pendência do tipo Lote** com os itens, em Aprovações (E9); a **aprovação** confere o saldo pelo total dos lotes selecionados e grava **uma saída por linha** com identificador estável. Data futura continua lançamento futuro. A reprovação registra o motivo e mantém o saldo. Fonte: existente (SDD E07 e E09).
- **RN-7.49** Enviar a mesma planilha duas vezes não duplica (solicitação idempotente). Fonte: existente (SDD E07).
- **RN-7.50** O **CSV de retorno** traz a situação por linha. Fonte: existente (SDD E07).
- **RN-7.51** Documentos mascarados no detalhe; "Ocultar valores" vale. Fonte: existente (SDD E07).
- **RN-7.52** Pagamento de **folha** (salário) por lote usa a finalidade "Pagamento de salário" e fica sujeito às regras do banco (**verificar**: portabilidade de salário, Resolução CMN, não consultada). **[aberto]** pergunta 12.
- **RN-7.53** O atalho "Enviar por planilha" do Pix (H6.1) leva a esta tela depois que o lote aceitar só Pix. Fonte: Tide, 12/12/2026 ("Em breve" até lá).
- SDD: [E07 › H7.7](../sdd/E07-transferir-e-pagar.md).

**Confirmação.**

- **a. Dado** o exemplo de 12 linhas, **quando** o importo, **então** vejo 12 no total, 10 válidas e 2 com erro, e o total em reais das 10 válidas. (RN-7.46, RN-7.47)
- **b. Dado** uma linha com CNPJ inválido, **quando** abro a revisão, **então** ela mostra o motivo e posso corrigi-la ou removê-la. (RN-7.47)
- **c. Dado** um arquivo de 501 linhas, **quando** envio, **então** vejo "O arquivo passa de 500 linhas" e nada é importado. (RN-7.45)
- **d. Dado** que mando o lote com token, **quando** concluo, **então** vejo o lote como pendência em Aprovações com os itens e o total. (RN-7.48)
- **e. Dado** que o aprovador aprova com saldo menor que o total dos lotes selecionados, **quando** confirma, **então** vê "Saldo insuficiente" e nada é lançado. (RN-7.48)
- **f. Dado** a aprovação, **quando** concluída, **então** o extrato mostra uma saída por linha, e o CSV de retorno traz a situação de cada uma. (RN-7.48, RN-7.50)
- **g. Dado** que reenvio o mesmo arquivo, **quando** confirmo, **então** o lote não duplica. (RN-7.49)
- **h. Dado** que reprovo o lote com motivo, **quando** confirmo, **então** o saldo não muda e o motivo fica no histórico. (RN-7.48)
- **i. Dado** um arquivo vazio, de outro formato ou sem cabeçalho, **quando** envio, **então** vejo "Não reconhecemos esta planilha. Use o modelo" e o link do modelo. (RN-7.45)
- **j. Dado** um usuário só com Visualizar, **quando** abre a tela, **então** não consegue importar. (RN-7.5)

**Situação:** em dev
