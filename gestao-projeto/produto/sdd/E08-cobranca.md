# E08 · Cobrança

## Escopo do P07

| História          | Critérios de aceite                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| H8.1 · Painel     | (a) Exibe seis atalhos e quantidade e valor a vencer, vencidos e pagos. (b) Período e cedente filtram a carteira e o gráfico de recebimentos. (c) Os cinco vencimentos mais próximos e os maiores pagadores em atraso levam ao detalhe do boleto. (d) O controle global oculta valores e detalhes do gráfico.                                                                                                                                                                                                   |
| H8.2 · Emissão    | (a) Busca pagador cadastrado ou valida CPF/CNPJ, e-mail e endereço com CEP de um novo pagador. Oferece salvá-lo. (b) Confere cedente, cobrança simples, parcelada ou recorrente, valor e vencimento em dia útil. Mostra a previsão das parcelas. (c) Carrega o perfil padrão e valida juros, multa e desconto. (d) Mantém os dados ao voltar de etapa e só emite após revisão e confirmação por senha. (e) Exibe comprovante, linha digitável, barras, PDF, envio simulado e o novo boleto aparece na carteira. |
| H8.3 · Gestão     | (a) Abas com contagens, busca, período e ordenação. (b) Lote para cancelar, prorrogar, enviar segunda via e exportar CSV, com confirmação e resultado. (c) Detalhe com histórico e ações individuais. (d) A simulação de pagamento credita a conta no razão e atualiza painel e gestão.                                                                                                                                                                                                                         |
| H8.4 · Instruções | (a) Boleto vencido admite protesto após cinco dias, negativação, abatimento e alteração de vencimento. Regra de perfil e alçada encaminha a instrução para Aprovações. (b) A troca de cedente aceita seleção múltipla e exige confirmação.                                                                                                                                                                                                                                                                      |

## Rotas e dados

O painel fica em `/banco/cobranca`. Emissão fica em `/banco/cobranca/emissao`, gestão e detalhe em `/banco/cobranca/gestao/:id?`, e instruções em `/banco/cobranca/instrucoes`. O registro de recursos aplica o bloqueio do pai e dos filhos. A emissão por planilha fica em breve.

Os contratos Zod definem o serviço REST de cobrança. O simulado inicializa 42 boletos, 3 cedentes e 15 pagadores por conta em `ib:cobranca:<conta>`, versão 1. Cada conta tem sua sequência por cedente. Emissão e liquidação usam identificadores estáveis para que repetir uma solicitação não duplique boletos ou créditos. As operações do mesmo domínio e conta são serializadas. Liquidação usa um lançamento positivo do canal Cobrança com origem no boleto e atualiza o status após a gravação no razão.

O painel considera a data de pagamento para os recebimentos e a data de vencimento para a carteira aberta. Em cada janela, os vencidos e pagos olham para trás e os próximos vencimentos olham para frente, incluindo hoje. Período total abrange toda a carteira. A simulação considera segunda a sexta como dias úteis e aplica juros proporcionais aos dias de atraso em um mês de 30 dias.

O código usa banco fictício 999, campo livre próprio e dígitos verificadores módulo 10 na linha e módulo 11 no código de barras. O comprovante é para demonstração. [Especificações de boleto do Banco do Brasil](https://www.bb.com.br/docs/pub/emp/empl/dwn/Doc5175Bloqueto.pdf#page=15). [Leiaute de cobrança da CAIXA](https://www.caixa.gov.br/Downloads/cobranca-caixa/ESP_COD_BARRAS_SIGCB_COBRANCA_CAIXA.pdf#page=35).

A emissão reutiliza o `PasswordDialog` do catálogo para confirmar a solicitação. O hook da base fica em `src/demo`, fora da fronteira de importação da área. O indicador de etapas fica no pacote de emissão até o catálogo ter um Stepper compartilhado.

Instruções de operador ou acima da alçada entram na fila da conta. Quando aprovadas, a cobrança aplica a instrução na próxima consulta da carteira. A base de Aprovações gera um registro de valor zero para a instrução, sem alterar o saldo. Reprovação descarta a alteração. Se o boleto mudou antes da decisão, o histórico informa quando a ação aprovada não puder ser aplicada.

## H8.6 · Pagadores

`/banco/cobranca/pagadores` lista os pagadores da conta com busca e filtro por grupo. O cadastro e a edição validam CPF ou CNPJ, e-mail, telefone com DDD e CEP. A tela cria grupos e permite atribuir vários pagadores ao mesmo grupo. Cada pagador tem um grupo. A Emissão lê o mesmo cadastro. Registros antigos podem ficar sem telefone até a próxima edição.

## H8.7 · Link de pagamento

`/banco/cobranca/link-de-pagamento` cria URLs fictícias com valor fixo ou aberto, validade e seleção de boleto, Pix e cartão. O usuário pode copiar a URL e abrir o QR Code. O serviço `linksPagamento` guarda os links por conta, calcula a expiração pela data de São Paulo e permite desativar links ativos. O estado Pago aparece em um exemplo da demonstração.

## H8.11 · DDA

`/banco/cobranca/dda` lista oito boletos fictícios contra a empresa, com resumo por situação e filtros de situação e vencimento. A confirmação por token vale para os boletos selecionados e mostra o total. Dentro da alçada e do limite, cada boleto pago gera um débito e oferece o comprovante do razão. Acima da alçada ou do limite, a fila recebe uma pendência por boleto da seleção. A aprovação registra o débito. A reprovação devolve o boleto à situação definida pelo vencimento e permite uma nova tentativa.

O serviço `dda` guarda a carteira por conta e consulta Aprovações e o razão para exibir o pagamento mais recente. O P04 ainda estava pendente na base do P08. O próprio simulado de DDA aplica o limite de Boleto e a alçada da demonstração.

## Verificação

Os testes de navegador da pasta `e2e/cobranca` cobrem cada critério nos quatro projetos. Os testes de unidade da área verificam validação de documento, calendário, cálculo dos encargos, código do boleto, idempotência e razão.
