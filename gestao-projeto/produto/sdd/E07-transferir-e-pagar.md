# E07 · Transferir e pagar

## H7.1 · Painel

`/banco/transferencias` reúne atalhos, resumo semanal e movimentações da conta ativa. O painel
consulta o razão pelos canais TED, TEF, Boleto e Convênio, e consulta Aprovações para trazer as
solicitações em aberto. Os filtros apresentam lançamentos efetivados, futuros ou solicitações
pendentes. Um lançamento efetivado abre o comprovante do razão. Os valores usam `Money`.

## H7.2 · TED

`/banco/transferencias/ted` aceita um favorecido cadastrado ou os dados da conta de outro banco.
O formulário valida banco, agência, conta, tipo, titular e dígitos verificadores do CPF ou CNPJ.
A revisão exibe origem, destino, valor, data e finalidade antes do token.

Para envio no dia, o corte é 17h em São Paulo. Em dias úteis após o corte e em fins de semana, o
envio passa para o próximo dia útil. O agendamento aceita uma data futura de segunda a sexta-feira.
Uma TED agendada dentro da alçada e do limite entra como lançamento futuro.

## H7.3 · TEF

`/banco/transferencias/tef` lista as demais contas da sessão e pesquisa a titularidade pelo par
agência e conta no diretório simulado. A transferência fica disponível em qualquer horário. A
efetivação entre contas do grupo registra a saída na origem e a entrada no destino com o mesmo
identificador da operação.

### Confirmação e razão

TED e TEF usam o token do catálogo. A confirmação consulta o limite pelo canal e pelo documento do
destino. Acima de R$ 50 mil ou do limite, a operação gera uma pendência na conta de origem. O
identificador da revisão acompanha a gravação e permite repetir a confirmação sem duplicar uma
operação registrada. O resultado de uma operação registrada oferece acesso ao comprovante do
razão.

## H7.6 · Favorecidos

`/banco/transferencias/favorecidos` lista os registros da conta ativa, com pesquisa e ações de
criação, edição, exclusão e transferência. A ação de transferência envia apenas o identificador do
favorecido no endereço. A tela de origem consulta o cadastro da conta para preencher os dados.
Favorecidos do banco da demonstração abrem TEF. Os demais abrem TED. A conclusão da TED permite
guardar o destino no mesmo cadastro.

## H7.4 · Pagar boleto

`/banco/transferencias/pagar` tem duas abas, cada uma com a sua rota e o seu recurso bloqueável:
`/pagar/boleto` (`pagar.boleto`) e `/pagar/convenios` (`pagar.convenios`); o índice leva ao boleto.
A linha digitável tem 47 dígitos e é lida pelo serviço `pagamentos` (`consultarCodigo`): três campos
com dígito verificador módulo 10, dígito geral módulo 11 e, no fim, o fator de vencimento e o valor.
A tela só formata e mostra o erro do serviço ao sair do campo ("Confira a linha digitável: o dígito
verificador não confere"). Os códigos são fictícios: o fator de vencimento conta os dias a partir de
22/02/2025 e o beneficiário vem de uma lista de empresas inventadas. Boleto vencido soma multa de 2%
e juros de 1% ao mês, pro rata por dia, e só pode ser pago hoje.

Os três boletos de exemplo ("Usar boleto de exemplo") são gerados na hora a partir da data de hoje
(a vencer em 12 dias, a vencer em 4 dias e vencido há 6 dias).

### Pagamento e razão

O componente `RevisarEPagar` (em `pagar/comum/`) é comum às duas abas: mostra o resumo, deixa
escolher entre pagar hoje e agendar até o vencimento (amanhã em diante), pede o token e mostra o
resultado. Pagar hoje lança um débito efetivado no canal Boleto (ou Convênio), conferindo antes o
saldo ("Saldo insuficiente"). O agendamento vira um lançamento futuro. Acima de R$ 50 mil ou do limite
de Pagamentos, a operação vira uma pendência do tipo Boleto em Aprovações e só lança quando aprovada.
O identificador da revisão acompanha a gravação, como na TED, e repetir a confirmação não duplica.

## H7.5 · Contas e tributos

A aba `/pagar/convenios` aceita o código de convênio de 48 dígitos (começa com 8): quatro blocos de
12 números, cada um com dígito módulo 10, que trazem o segmento (Prefeitura, Água, Energia, Telefonia
ou DAS, todos inventados), o valor e o vencimento. O pagamento segue o mesmo fluxo do boleto. Sem
código de barras, o formulário de DARF pede a receita, o período de apuração, o CNPJ e o valor
principal; o serviço calcula o vencimento (dia 20 do mês seguinte), a multa e os juros
(`calcularDarf`). Ficam de fora o DARF com código de barras real, a leitura por câmera e o pagamento
em lote.

## H7.7 · Transferir por planilha

`/banco/transferencias/planilha` aceita CSV com até 500 linhas, BOM UTF-8, campos entre aspas e separador vírgula ou ponto e vírgula. A tela oferece um modelo e um exemplo com 12 linhas, duas com erro. O valor admite centavos com vírgula. Em um CSV separado por vírgulas, valores com vírgula ficam entre aspas. O Pix pode usar a chave ou dados bancários. A data aceita os formatos brasileiro e ISO.

A revisão exibe as contagens e o total das linhas válidas. O usuário pode corrigir uma linha ou remover as inválidas e enviar o lote após confirmar com token. A conta ativa recebe uma pendência de tipo Lote com os itens. O detalhe mostra os documentos mascarados e todos os valores usam a preferência Ocultar valores.

O serviço `lotes` usa uma solicitação idempotente e projeta o histórico a partir da fila de Aprovações. A aprovação verifica o saldo pelo total dos lotes selecionados e grava uma saída por linha no razão, com identificador estável. A data futura permanece como lançamento futuro. A reprovação registra o motivo e mantém o saldo. O CSV de retorno inclui a situação por linha.

## Serviços e testes

O pacote usa os serviços de contas, limites, razão, aprovações e favorecidos. O domínio
`transferencias` resolve titulares do mesmo banco e coordena a confirmação. O domínio `pagamentos` lê
os códigos de boleto e de convênio, calcula o DARF e confirma o pagamento. O dinheiro e as
pendências ficam nos seus armazenamentos de origem. Os testes do pacote ficam em
`e2e/transferencias/` e `e2e/aprovacoes/`, nos projetos de computador e tablet com os temas Escuro e Claro.
