# Roadmap

Uma fase por vez, cada uma com plano aprovado antes, PR, revisão e validação do Tide antes do merge.

| Fase | Entrega                                                                                 | Status                 | PR                                                                                                                                      | Relatório                                                                                        |
| ---- | --------------------------------------------------------------------------------------- | ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| 0    | Setup: Vite, React, TypeScript, Tailwind, React Router, Oxlint, Prettier                | Concluída (11/12/2026) | commit `a836917`                                                                                                                        | —                                                                                                |
| 1    | Inventário do design system, marca Sinergia Soft, de-para de cores                      | Concluída (11/12/2026) | [#1](https://github.com/tidecardoso1881/web-ib-whitelabel/pull/1)                                                                       | [relatorio-fase-1](entregas/relatorio-fase-1.html)                                               |
| 1b   | Análise de normalização de componentes                                                  | Concluída (11/12/2026) | [#1](https://github.com/tidecardoso1881/web-ib-whitelabel/pull/1)                                                                       | [normalizacao-componentes](entregas/normalizacao-componentes.html)                               |
| 2    | Tokens, temas claro/escuro, troca de marca ao vivo, regra contra cor fixa, página /tema | Concluída (11/12/2026) | [#2](https://github.com/tidecardoso1881/web-ib-whitelabel/pull/2)                                                                       | [plano](entregas/plano-fase-2.html) · [relatório](entregas/relatorio-fase-2.html)                |
| 3    | Biblioteca de componentes, um PR por grupo, com catálogo /componentes                   | Concluída (11/12/2026) | [#3](https://github.com/tidecardoso1881/web-ib-whitelabel/pull/3) a [#12](https://github.com/tidecardoso1881/web-ib-whitelabel/pull/12) | [plano](entregas/plano-fase-3.html) · [validação geral](entregas/validacao-geral-fases-0-3.html) |
| 4    | Épicos de telas                                                                         | Plano em revisão       | —                                                                                                                                       | —                                                                                                |

## Fase 3: grupos de componentes

| Passo | Grupo                 | Entregue                                                                                     | PR                            | Status             |
| ----- | --------------------- | -------------------------------------------------------------------------------------------- | ----------------------------- | ------------------ |
| 0     | Catálogo /componentes | Página do catálogo, fundamentos, navegação                                                   | #4                            | No develop         |
| 1     | Ações                 | Button, IconButton, ToggleButton, ShortcutTile                                               | #5                            | No develop         |
| 2     | Campos                | TextField, SearchField, Select, Combobox, MultiSelect, FileDrop                              | #6                            | No develop         |
| 3     | Controles             | Checkbox, RadioGroup, Switch, Tabs, ChipGroup, Sanfona (accordion)                           | #7 (sanfona no #10)           | No develop (11/12) |
| 4     | Feedback              | Toast, Badge, Alert, Highlight, HelpCard                                                     | #8                            | No develop (11/12) |
| 5     | Sobreposições         | Confirmação, Modal, Painel lateral (shelf), Menu de ações, Popup, Tooltip, Painel de filtros | #9 (painel de filtros no #10) | No develop (11/12) |
| 6     | Dados                 | DataTable, CopyButton, Pagination, Calendar, DateField, PeriodFilter                         | #10                           | No develop (11/12) |
| 7     | Estados e segurança   | Sino de notificações, estado vazio/erro, esqueleto de carregamento, janela de token/senha    | #12                           | No develop (11/12) |

## Fase 4: épicos (onda 1 em construção)

Plano completo: [plano-fase-4](entregas/plano-fase-4.html). Documentação de produto (PRD, épicos, histórias e SDD): [produto/](produto/README.md) e o resumo [produto-fase-4](entregas/produto-fase-4.html). Telas: computador e tablet; em tela menor, aviso.

### Quadro de status dos épicos

Atualizado a cada entrega. Situações: **Finalizado** (tela ok do Tide), **Parcialmente aprovado** (o Tide liberou seguir, com pendência), **Em validação** (em develop, aguardando a tela do Tide), **Em andamento**, **Não iniciado**.

| Onda | Épico                       | Situação              | Pendência / observação                                                                                                                                                                                      |
| ---- | --------------------------- | --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1    | E1 Monte seu banco          | Parcialmente aprovado | Revisar os componentes da prévia do Portal (cartões, atalhos, gráfico, listas). Backlog: H1.7 nome e slogan, H1.8 fonte, H1.9 compartilhar. [Relatório](entregas/relatorio-onda-1-e01.html)                 |
| 1    | E2 Acesso                   | Finalizado            | Aprovado na tela pelo Tide em 12/12 ("Testado e aprovado"). [Relatório](entregas/relatorio-onda-1-e02.html)                                                                                                 |
| 1    | E3 Estrutura do portal      | Finalizado            | Aprovado pelo Tide em 12/12 ("seguir para o próximo épico"), com os ajustes de fundo, rodapé, avaliação e zoom. [Relatório](entregas/relatorio-onda-1-e03.html)                                             |
| 1    | E4 Home e painel de widgets | Finalizado            | Aprovado pelo Tide em 12/12 na tela. [Relatório](entregas/relatorio-onda-1-e04.html)                                                                                                                        |
| 1    | Padrões do benchmark        | Finalizado            | Aprovado pelo Tide em 12/12 (comprovante: "Aprovado comprovante"). Próximo: comprovante em PDF por modelo. [Relatório](entregas/padroes-benchmark.html)                                                     |
| 1    | E13 Contato                 | Finalizado            | Aprovado na tela pelo Tide em 12/12 (P14), com os ajustes do P00d. [Relatório](entregas/relatorio-p14-contato.html)                                                                                         |
| 2    | E5 Extrato e comprovantes   | Parcialmente aprovado | Extrato (P01) e Extrato Pix (P02) aprovados parcialmente em 12/12; P02b aprovado em 14/12. Pendente: ícone de comprovante nos pagamentos Pix (P02c). [Relatório](entregas/relatorio-p01-extrato.html)       |
| 2    | E6 Pix                      | Finalizado            | Aprovado pelo Tide em 12/12 na tela: tela inicial, Receber (Cobrar), Enviar (Pagar), Ler QR Code, Minhas chaves e Pix agendado. Próxima rodada: H6.7 Extrato Pix e H6.8 Devolver Pix.                       |
| 2    | E7 Transferir e pagar       | Finalizado            | TED/TEF e favorecidos (P03), Pagar boleto e convênios (P04, P04b) e Transferir por planilha (P05) aprovados na tela pelo Tide em 14/12. [Relatório](entregas/relatorio-p03-transferir.html)                 |
| 3    | E8 Cobrança                 | Finalizado            | Emissão e gestão (P07, P07b) e DDA, pagadores e link (P08, P08b) aprovados na tela pelo Tide em 14/12. [Relatório](entregas/relatorio-p07-cobranca.html)                                                    |
| 3    | E9 Aprovações               | Finalizado            | Fila de aprovações (P06) aprovada na tela pelo Tide em 14/12. Próximo: forma de simular as aprovações na demo (P06b). [Relatório](entregas/relatorio-p06-aprovacoes.html)                                   |
| 4    | E10 Cartões                 | Finalizado            | Cartões (P09, P09b) aprovados na tela pelo Tide em 14/12. [Relatório](entregas/relatorio-p09-cartoes.html)                                                                                                  |
| 4    | E11 Crédito                 | Finalizado            | Crédito (P10, P10b, P10c, P10d) aprovados na tela pelo Tide em 14/12. [Relatório](entregas/relatorio-p10-credito.html)                                                                                      |
| 4    | E12 Conta e configurações   | Finalizado            | Área do usuário (P13), Limites, tarifas e ajuda (P11, P11b) e Multicontas (P12, P12b) aprovados na tela pelo Tide em 14/12. [Relatório](entregas/relatorio-p13-area-do-usuario.html)                        |
| 2    | Base do IB completo         | Finalizado            | Base (P00), recursos bloqueáveis (P00b), camada de serviços (P00c) e organizar atalhos (P00e) aprovados pelo Tide em 12/12. [Relatório](entregas/relatorio-p00b-recursos.html)                              |
| 2    | Design system Sinergia      | Finalizado            | Páginas Componentes e Tokens e marca sempre na identidade Sinergia (P15). [Relatório](entregas/relatorio-p15-paginas-sinergia.html) Aprovado na tela pelo Tide em 14/12.                                    |
| 4    | Tours guiados               | Finalizado            | Botão Demonstração com tours de Pix, Cobrança e Extrato (P16, P16b). Varredura de navegação da demo (P17) sem defeitos. [Relatório](entregas/relatorio-p16-tours.html) Aprovado na tela pelo Tide em 14/12. |
