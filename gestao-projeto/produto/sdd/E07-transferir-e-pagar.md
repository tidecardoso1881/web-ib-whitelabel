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

## Serviços e testes

O pacote usa os serviços de contas, limites, razão, aprovações e favorecidos. O domínio
`transferencias` resolve titulares do mesmo banco e coordena a confirmação. O dinheiro e as
pendências ficam nos seus armazenamentos de origem. Os testes do pacote ficam em
`e2e/transferencias/`, nos projetos de computador e tablet com os temas Escuro e Claro.
