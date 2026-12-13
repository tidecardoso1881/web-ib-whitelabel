# E09 · Aprovações

[Histórias do épico E09](../epicos/E09-aprovacoes.md)

A área abre em `/banco/aprovacoes` e usa a conta ativa. As quatro abas compartilham a mesma rota, protegida pelo recurso `aprovacoes` no portal. Ao trocar de conta, a área reinicia na aba Transferências e pagamentos.

## H9.1 e H9.4 · Transferências e pagamentos

Os cartões de TED, TEF, Boleto, Pix e Lote exibem a quantidade e o valor das pendências por tipo. Selecionar um cartão filtra a tabela. Um segundo clique remove o filtro. A tabela inclui pendências de Crédito quando nenhum tipo está filtrado.

A ação Detalhes abre um painel lateral com os dados da operação. Para aprovar um item, confirme com token. Para aprovar uma seleção, confirme com a senha eletrônica da demonstração. O lote aceita até 100 itens em uma decisão. A reprovação exige um motivo único de até 140 caracteres e mantém o saldo.

A seleção mostra a quantidade e o total. A aprovação individual oferece um link para o comprovante do lançamento. Sem pendências, a área exibe “Nada esperando a sua aprovação”. Os valores seguem a preferência Ocultar valores.

## H9.2 e H9.3 · Cobrança

As abas Instruções de cobrança e Troca de cedente consultam a fila pelo tipo e usam o mesmo fluxo de decisão individual. Cada aba tem um estado vazio próprio.

## H9.5 · Histórico

O Histórico mostra as decisões mais recentes primeiro. Cada linha inclui operação, valor, decisão, responsável, data, hora e motivo. O filtro combina um período de decisão e a situação Aprovada ou Reprovada.

## Dados e integração

As abas leem `servicos.aprovacoes` por `useConsulta` e enviam decisões por `useMutacao`. O simulado grava a fila versionada em `ib:aprovacoes:<conta>`. Uma decisão atualiza os assinantes da fila e os lançamentos das contas envolvidas.

- TEF do grupo: a fila guarda a conta de destino. A aprovação gera um débito na origem e um crédito no destino, uma vez em cada conta.
- TED agendada: a fila guarda a data solicitada e o agendamento. Uma aprovação antes dessa data mantém o lançamento futuro. Uma TED para hoje que cruza o horário-limite durante a confirmação volta para revisão com a data do próximo dia útil.
- Devolução Pix: a fila guarda o identificador do recebimento e o motivo. A aprovação confere o disponível atual e registra a devolução no Pix. A mesma devolução atualiza o Extrato e o saldo, com identificador estável para reenvios. Para um pedido antigo sem vínculo com o recebimento, a área orienta solicitar a devolução novamente pelo Extrato Pix.

## Acessibilidade e testes

As abas usam navegação por teclado, foco visível e estados selecionados anunciados. O detalhe e a confirmação usam as sobreposições do catálogo. A tabela mantém as ações à direita, inclusive quando há rolagem dentro da tabela.

Os arquivos em `e2e/aprovacoes/` cobrem os critérios de H9.1 a H9.5, o recurso bloqueado, a TEF do grupo e o horário-limite da TED nos quatro projetos de navegador. Os testes do serviço cobrem saldo, agendamento, devolução Pix e reenvios de aprovação.
