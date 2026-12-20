# E05 · Extrato e comprovantes

**Onda 2 · Tamanho M · SDD: [E05](../sdd/E05-extrato.md) · PO Pagamentos (P64) · Padrão: [README do backlog](../backlog/README.md)**

## Objetivo

Ver e entender as movimentações da conta e tirar comprovantes, o que todo cliente pergunta primeiro numa demo.

## Telas do Figma

Extrato e comprovantes (Últimas transações, Recebidos, Enviados, Agendados, consolidados).

## Situação (conferida em 19/12/2026)

O código do extrato existe em `apps/ib/src/features/extrato/` e o SDD lista os testes de navegador de H5.1 a H5.6. Por isso as seis histórias estão **em dev** (código entregue, falta o aceite do Tide). A **Confirmação** abaixo é a que o Tide confere na tela. Nenhuma pergunta aberta bloqueia o aceite; as perguntas abertas ao Tide estão marcadas **[aberto]** e ficam fora do aceite.

| #    | Feature                         | História | Situação |
| ---- | ------------------------------- | -------- | -------- |
| F5.1 | Últimas transações              | H5.1     | em dev   |
| F5.2 | Consolidado diário e mensal     | H5.2     | em dev   |
| F5.3 | Recebidos, enviados e agendados | H5.3     | em dev   |
| F5.4 | Filtros e busca                 | H5.4     | em dev   |
| F5.5 | Comprovante                     | H5.5     | em dev   |
| F5.6 | Exportar                        | H5.6     | em dev   |

## Regras que valem para o épico

- **RN-5.1** O extrato mostra a conta ativa da sessão (saldo atual, período e lançamentos), e só ela. Fonte: existente (SDD E05).
- **RN-5.2** Todo valor usa o controle global "Ocultar valores" (tela, gráfico, resumo compartilhado e exportação). Fonte: existente (E3, SDD E05).
- **RN-5.3** Pix gravados pelo portal, TED, TEF, boleto, convênio e cobrança aparecem no mesmo razão, sem lançamento repetido. Fonte: existente (SDD E05, E17 H17.12).
- **RN-5.4** Pix agendado ativo (único e cada envio das recorrências) aparece como lançamento **futuro**, separado dos realizados; cancelado sai. Fonte: Tide, 12/12/2026 (E6).
- **RN-5.5** Quem só tem a permissão Visualizar vê o extrato e baixa comprovantes, e não executa nada que mude o dinheiro (por exemplo, cancelar agendamento). Fonte: E14, RN-34 e H14.15.

## Histórias

### H5.1 Ver as movimentações do período

**Cartão.** Como usuário, quero ver as movimentações do período, por dia, com entradas e saídas, para conferir o caixa da empresa.

**Conversa.**

- **RN-5.6** Padrão de abertura: últimos 30 dias contando hoje, com o saldo atual no topo. Fonte: existente (SDD E05).
- **RN-5.7** Os lançamentos ficam agrupados por dia, do mais recente ao mais antigo; cada grupo mostra o **saldo do dia**, que parte do saldo atual e desconta os lançamentos efetivados em dias posteriores (inclusive os que o filtro esconde). Fonte: existente (SDD E05).
- **RN-5.8** Cada linha mostra hora, descrição, contraparte, canal (Pix, TED, TEF, Boleto, Convênio, Cobrança) e valor com sinal: entrada com "+" e saída com "−", além da cor, para quem não distingue cores. Fonte: existente e proposta do PO (acessibilidade).
- **RN-5.9** Lançamentos agendados ficam numa seção "Futuros", fora do saldo do dia. Fonte: RN-5.4.
- **RN-5.10** A lista carrega 50 registros por vez, com "Carregar mais". Fonte: existente (SDD E05).
- Fora: lançamento de outra conta do grupo (isso é a visão multicontas, E12 H12.10).

**Confirmação.**

- **a. Dado** que abro o Extrato, **quando** a tela carrega, **então** vejo o saldo atual, o período "últimos 30 dias" e os grupos por dia, do mais recente ao mais antigo, cada um com o saldo do dia. (RN-5.6, RN-5.7)
- **b. Dado** uma entrada de R$ 4.200,00 de "Nova Rota Ltda." por Pix e uma saída de R$ 380,00 para "Ateliê Verde", **quando** olho as linhas, **então** a entrada aparece com "+" e a saída com "−", com hora, descrição, contraparte e canal. (RN-5.8)
- **c. Dado** que acabei de enviar um Pix, **quando** volto ao Extrato, **então** ele já está na lista, uma única vez, e o saldo do dia mudou. (RN-5.3)
- **d. Dado** que tenho mais de 50 lançamentos no período, **quando** chego ao fim da lista e clico em "Carregar mais", **então** vêm os próximos 50 sem repetir nenhum. (RN-5.10)
- **e. Dado** um Pix agendado ativo, **quando** olho o extrato, **então** ele está em "Futuros", com data, para quem e valor, e não altera o saldo do dia. (RN-5.4, RN-5.9)
- **f. Dado** que ativei "Ocultar valores", **quando** abro o Extrato, **então** saldo, saldos do dia e valores das linhas aparecem como "R$ •••". (RN-5.2)
- **g. Dado** uma conta sem movimentação no período, **quando** abro o Extrato, **então** vejo "Nenhuma movimentação neste período" e a ação "Limpar filtros" ou "Ver 90 dias". (RN-5.6)
- **h. Dado** que o serviço de lançamentos falha, **quando** a tela carrega, **então** vejo "Não conseguimos carregar o extrato agora" com o botão "Tentar de novo", sem mostrar saldo errado. (RN-5.1)

**Situação:** em dev

### H5.2 Ver totais por dia e por mês

**Cartão.** Como usuário, quero ver os totais por dia e por mês, para acompanhar a evolução do saldo.

**Conversa.**

- **RN-5.11** A visão Consolidado tem duas escalas, diária e mensal, com entradas, saídas e saldo final de cada dia ou mês, e um gráfico em SVG. Fonte: existente (SDD E05).
- **RN-5.12** O consolidado soma só o que passa nos filtros, mas o saldo final é o **saldo real de fechamento**, não a soma filtrada. Fonte: existente (SDD E05).
- **RN-5.13** Agendados não entram nos totais do consolidado (ainda não aconteceram). Fonte: proposta do PO, coerente com RN-5.9.
- Saldo de fechamento é o saldo contábil da conta no fim do dia, em horário de Brasília.

**Confirmação.**

- **a. Dado** que estou em "Lista", **quando** troco para "Consolidado", **então** vejo uma linha por dia com entradas, saídas e saldo final, e o gráfico do período. (RN-5.11)
- **b. Dado** o Consolidado, **quando** escolho a escala mensal, **então** vejo uma linha por mês com os mesmos três valores. (RN-5.11)
- **c. Dado** que filtrei só "Pix", **quando** olho o Consolidado, **então** entradas e saídas somam só o Pix, e o saldo final continua sendo o saldo real da conta. (RN-5.12)
- **d. Dado** um Pix agendado para a semana que vem, **quando** olho o Consolidado de hoje, **então** ele não entra em entradas nem em saídas. (RN-5.13)
- **e. Dado** um período sem movimentação, **quando** abro o Consolidado, **então** vejo o estado vazio, sem gráfico quebrado. (RN-5.11)
- **f. Dado** o gráfico, **quando** uso leitor de tela, **então** ele tem descrição em texto com o período e os totais, e "Ocultar valores" esconde as linhas e os valores. (RN-5.2)

**Situação:** em dev

### H5.3 Filtrar por tipo de movimentação

**Cartão.** Como usuário, quero filtrar por tipo de movimentação, para achar rápido uma transação.

**Conversa.**

- **RN-5.14** Abas: **Tudo**, **Entradas**, **Saídas** e **Futuros**, cada uma com a contagem do período e dos filtros vigentes. Fonte: existente (SDD E05). O texto do cartão original ("recebidos, enviados e agendados") é o mesmo conteúdo com outros nomes; vale o nome da tela.
- **RN-5.15** Devolução de Pix recebido conta como **Saída**; devolução de Pix enviado que voltou conta como **Entrada**. Fonte: existente (SDD E06, Extrato Pix).
- **RN-5.16** Trocar de aba mantém período, busca e demais filtros. Fonte: proposta do PO.

**Confirmação.**

- **a. Dado** o Extrato com entradas, saídas e agendados, **quando** olho as abas, **então** vejo Tudo, Entradas, Saídas e Futuros, cada uma com a quantidade certa. (RN-5.14)
- **b. Dado** que clico em "Saídas", **quando** a lista muda, **então** só aparecem débitos, e o período e a busca continuam os mesmos. (RN-5.14, RN-5.16)
- **c. Dado** que devolvi um Pix recebido de R$ 100,00, **quando** abro "Saídas", **então** a devolução está lá. (RN-5.15)
- **d. Dado** uma aba sem itens (por exemplo, nenhum Futuro), **quando** a abro, **então** vejo "Nenhum lançamento futuro" e a contagem 0, sem erro. (RN-5.14)
- **e. Dado** que uso só o teclado, **quando** percorro as abas com as setas, **então** o foco é visível e o leitor de tela anuncia a aba selecionada e a contagem. (RN-5.14)

**Situação:** em dev

### H5.4 Filtrar por período, tipo e valor e buscar

**Cartão.** Como usuário, quero filtrar por período, tipo e valor e buscar por nome, para não rolar a lista inteira.

**Conversa.**

- **RN-5.17** Períodos rápidos: 7, 15, 30 e 90 dias; ou personalizado com duas datas. A data inicial não pode ser depois da final, e o intervalo vai **até um ano**. Fonte: existente (SDD E05).
- **RN-5.18** Canais com seleção múltipla; faixa de valor mínimo e máximo sobre o valor **absoluto** do lançamento; busca por nome, descrição ou identificador, sem diferenciar acento nem maiúscula. Fonte: existente (SDD E05).
- **RN-5.19** Os filtros ficam na URL (`de`, `ate`, `periodo`, `tipo`, `canal`, `min`, `max`, `q`), para voltar do comprovante com o mesmo filtro e poder copiar o link. Fonte: existente (SDD E05).
- **RN-5.20** Valor mínimo maior que o máximo é recusado com "O valor mínimo não pode ser maior que o máximo". Fonte: proposta do PO.
- **RN-5.21** Nos períodos rápidos, os próximos agendamentos aparecem em Futuros; no personalizado, as duas datas delimitam toda a lista, inclusive os futuros. Fonte: existente (SDD E05).

**Confirmação.**

- **a. Dado** o Extrato, **quando** escolho "90 dias", **então** a lista e as contagens das abas passam a cobrir os 90 dias e a URL leva `periodo=90`. (RN-5.17, RN-5.19)
- **b. Dado** o período personalizado, **quando** informo início depois do fim, ou intervalo maior que um ano, **então** o campo mostra o erro e a lista não muda. (RN-5.17)
- **c. Dado** que digito "atelie" na busca, **quando** existe "Ateliê Verde", **então** o lançamento aparece, sem diferenciar acento nem maiúscula. (RN-5.18)
- **d. Dado** a faixa de R$ 1.000,00 a R$ 5.000,00, **quando** aplico, **então** aparecem entradas e saídas nessa faixa (a saída de R$ 1.200,00 conta pelo valor 1.200,00). (RN-5.18)
- **e. Dado** mínimo R$ 5.000,00 e máximo R$ 1.000,00, **quando** aplico, **então** vejo "O valor mínimo não pode ser maior que o máximo". (RN-5.20)
- **f. Dado** filtros que não acham nada, **quando** a lista fica vazia, **então** vejo o estado vazio com "Limpar filtros", que volta aos 30 dias padrão. (RN-5.17)
- **g. Dado** que abri um comprovante e volto, **quando** a lista reaparece, **então** os filtros e a busca são os mesmos. (RN-5.19)

**Situação:** em dev

### H5.5 Abrir, baixar e compartilhar o comprovante

**Cartão.** Como usuário, quero abrir, baixar e compartilhar o comprovante de uma transação, para provar um pagamento.

**Conversa.**

- **RN-5.22** Clicar numa linha realizada abre `/banco/extrato/comprovante/:id`, com valor, origem, destino, data e hora (Brasília), canal, situação e identificador da operação, com botão copiar. Fonte: existente (SDD E05).
- **RN-5.23** O PDF baixado e o resumo compartilhado levam uma **autenticação fictícia** e a frase "Comprovante de demonstração, sem valor legal". Fonte: existente (SDD E05).
- **RN-5.24** Documentos do favorecido aparecem **mascarados** (CPF `***.123.456-**`, CNPJ com o miolo parcial). Fonte: proposta do PO; base: LGPD, Lei 13.709/2018, art. 6º, III (necessidade), consultada em 19/12/2026.
- **RN-5.25** Lançamento futuro abre o detalhe do agendamento, sem comprovante de pagamento, e leva à tela Pix agendado para cancelar quando for Pix e o usuário tiver Incluir, alterar e excluir. Fonte: existente (SDD E05) e E14 RN-34.
- **RN-5.26** O resumo compartilhado usa o compartilhamento do sistema quando o navegador oferece; senão, copia o texto e avisa "Resumo copiado". Fonte: proposta do PO (padrão do Pix, H6.6-f).
- **[aberto] Pergunta 1 ao Tide (fora do aceite de hoje).** O comprovante é de demonstração. No banco real ele precisa trazer os dados do arranjo (no Pix, o identificador de ponta a ponta, o `EndToEndId`; **verificar** o manual do Banco Central). Recomendação do PO: já mostrar o identificador completo no comprovante do Pix e deixar a autenticação real para o core (E17).

**Confirmação.**

- **a. Dado** uma linha realizada, **quando** clico nela, **então** abre o comprovante com valor, origem, destino, data e hora, canal, situação e identificador com copiar. (RN-5.22)
- **b. Dado** o comprovante, **quando** clico em "Baixar PDF", **então** baixo o PDF da demonstração com a autenticação fictícia e a frase de demonstração. (RN-5.23)
- **c. Dado** o comprovante, **quando** clico em "Compartilhar", **então** abre o compartilhamento do sistema, ou o resumo é copiado com o aviso "Resumo copiado". (RN-5.26)
- **d. Dado** o comprovante de uma TED para "Ateliê Verde Ltda.", **quando** olho o documento do favorecido, **então** ele aparece mascarado. (RN-5.24)
- **e. Dado** uma linha futura, **quando** clico, **então** vejo o agendamento (sem "Baixar PDF") e o link "Cancelar na tela Pix agendado"; para quem só tem Visualizar, o link não aparece. (RN-5.25, RN-5.5)
- **f. Dado** um identificador que não existe ou é de outra conta, **quando** abro o endereço, **então** vejo "Comprovante não encontrado" e o botão "Voltar ao extrato", sem dado de outra conta. (RN-5.1)
- **g. Dado** "Ocultar valores", **quando** abro, baixo e compartilho, **então** o valor sai como "R$ •••" nos três. (RN-5.2)

**Situação:** em dev

### H5.6 Exportar o extrato em PDF ou planilha

**Cartão.** Como usuário, quero exportar o extrato do período em PDF ou planilha, para mandar para a contabilidade.

**Conversa.**

- **RN-5.28** A exportação cobre **todas as páginas** do período e dos filtros vigentes, não só os 50 da tela, e nunca sai das datas do período. Fonte: existente (SDD E05).
- **RN-5.29** Planilha em CSV com BOM UTF-8, separador ponto e vírgula e decimais com vírgula, para abrir direto no Excel brasileiro. Fonte: existente (SDD E05).
- **RN-5.30** A exportação respeita "Ocultar valores". Fonte: existente (SDD E05).
- **RN-5.31** Exportar exige a permissão Visualizar do Extrato e fica no registro de auditoria (quem, quando, período, formato). Fonte: proposta do PO; coerente com E14 RN-26 (ações sensíveis) e H14.13.
- Fora: OFX e envio por e-mail.
- **[aberto] Pergunta 2 ao Tide (fora do aceite de hoje).** Qual o teto de linhas por exportação e por quantos anos o extrato fica disponível? Recomendação do PO: sem teto na demonstração; no banco real, 5 anos de consulta (**verificar** a norma de guarda de documentos; não consultada) e arquivo gerado em segundo plano acima de 10 mil linhas.

**Confirmação.**

- **a. Dado** um período de 90 dias com 180 lançamentos, **quando** exporto em CSV, **então** o arquivo traz os 180, entre as duas datas, e abre no Excel com acentos corretos. (RN-5.28, RN-5.29)
- **b. Dado** o CSV, **quando** o abro, **então** o separador é ponto e vírgula e um valor de R$ 1.234,56 sai como `1234,56`. (RN-5.29)
- **c. Dado** que filtrei só o canal Pix, **quando** exporto em PDF, **então** o documento traz só o Pix, com o período e o saldo de abertura e de fechamento. (RN-5.28)
- **d. Dado** "Ocultar valores" ligado, **quando** exporto, **então** os valores saem ocultos, e o arquivo diz isso no cabeçalho. (RN-5.30)
- **e. Dado** um período sem lançamentos, **quando** exporto, **então** o arquivo sai só com o cabeçalho e a nota "Sem movimentação no período", sem erro. (RN-5.28)
- **f. Dado** que a geração falha, **quando** clico em exportar, **então** vejo "Não conseguimos gerar o arquivo" e posso tentar de novo, sem arquivo pela metade. (RN-5.28)
- **g. Dado** um usuário sem permissão Visualizar no Extrato, **quando** tenta exportar pelo endereço, **então** o servidor recusa e o menu nem mostra o Extrato. (RN-5.31)

**Situação:** em dev
