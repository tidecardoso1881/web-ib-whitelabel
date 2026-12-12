# SDD · E05 Extrato da conta

Épico [E05 · Extrato e comprovantes](../epicos/E05-extrato.md) · Cartão P01

## Rotas e dados

- `/banco/extrato` exibe o saldo atual, o período e as movimentações da conta selecionada. `/banco/extrato/comprovante/:id` exibe o detalhe e preserva os filtros no retorno.
- O guarda de rotas do P00b protege `extrato` e `extrato.comprovante`. O detalhe herda o bloqueio do Extrato e também pode ser bloqueado sozinho.
- `useConsulta` assina os lançamentos. O saldo e as movimentações vêm de `servicos.lancamentos`, incluindo Pix gravados pelo portal. A paginação usa 50 registros.
- O saldo do dia parte do saldo atual e desconta os lançamentos efetivados em dias posteriores. A consulta que calcula esse saldo inclui as movimentações que a busca e os filtros não exibem. O consolidado soma as entradas e saídas filtradas e usa o saldo real de fechamento.
- O contrato de `listar` mantém os filtros existentes e acrescenta `canais`, `movimento`, `min`, `max`, `q` e `incluirFuturosAposFim`. A busca normaliza acentos e caixa. A faixa monetária usa o valor absoluto do lançamento.
- `de`, `ate`, `periodo`, `tipo`, `canal` repetido, `min`, `max` e `q` registram os filtros na URL. Os 30 dias contando hoje são o padrão. Os períodos rápidos exibem também os próximos agendamentos. Com período personalizado, as duas datas delimitam toda a lista. Os arquivos exportados sempre ficam entre as datas do período.
- O catálogo fornece cabeçalho, barra de lista, abas, painel de filtros, campos, tabelas, valores e estado vazio. Como o catálogo oferece `DateField` para uma data, o filtro personalizado usa dois campos com validação de ordem e duração de até um ano.

## Critérios de aceite

| História | Comportamento                                                                                                                                                                                                                                                        | Teste de navegador                      |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| H5.1     | Saldo atual e período padrão. Grupos do dia mais recente para o mais antigo, com saldo do dia. Hora, descrição, contraparte, canal e valor com sinal nas linhas. Agendados em Futuros. A lista reflete um Pix novo, oculta valores e carrega mais após 50 registros. | `e2e/extrato/h5-1-lista.spec.ts`        |
| H5.2     | Lista e Consolidado. Visões diária e mensal com entradas, saídas, saldo final e gráfico em SVG.                                                                                                                                                                      | `e2e/extrato/h5-2-consolidado.spec.ts`  |
| H5.3     | Abas Tudo, Entradas, Saídas e Futuros exibem contagens para o período e os filtros vigentes.                                                                                                                                                                         | `e2e/extrato/h5-3-h5-4-filtros.spec.ts` |
| H5.4     | Períodos de 7, 15, 30 e 90 dias e datas personalizadas. Multisseleção de canais, faixa de valores e busca. Filtros persistem na URL. Limpar restaura o padrão inclusive no estado vazio.                                                                             | `e2e/extrato/h5-3-h5-4-filtros.spec.ts` |
| H5.5     | Detalhe com autenticação fictícia, download do PDF oficial da demonstração e compartilhamento de resumo. Futuro mostra o agendamento e leva à tela de Pix agendado para cancelamento quando aplicável.                                                               | `e2e/extrato/h5-5-comprovante.spec.ts`  |
| H5.6     | Exportação de todas as páginas do período filtrado para PDF e CSV com BOM, ponto e vírgula e decimais com vírgula.                                                                                                                                                   | `e2e/extrato/h5-6-exportar.spec.ts`     |

O controle global de privacidade oculta os valores no extrato, no gráfico e no resumo compartilhado. A exportação do extrato preserva essa preferência.
