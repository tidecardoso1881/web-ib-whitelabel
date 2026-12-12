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

Atualizado a cada entrega. Situações: **Finalizado** (tela ok do Tide), **Parcialmente aprovado** (o Tide liberou seguir, com pendência), **Em andamento**, **Não iniciado**.

| Onda | Épico                       | Situação              | Pendência / observação                                                                                                                                                                      |
| ---- | --------------------------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1    | E1 Monte seu banco          | Parcialmente aprovado | Revisar os componentes da prévia do Portal (cartões, atalhos, gráfico, listas). Backlog: H1.7 nome e slogan, H1.8 fonte, H1.9 compartilhar. [Relatório](entregas/relatorio-onda-1-e01.html) |
| 1    | E2 Acesso                   | Finalizado            | Aprovado na tela pelo Tide em 12/12 ("Testado e aprovado"). [Relatório](entregas/relatorio-onda-1-e02.html)                                                                                 |
| 1    | E3 Estrutura do portal      | Finalizado            | Aprovado pelo Tide em 12/12 ("seguir para o próximo épico"), com os ajustes de fundo, rodapé, avaliação e zoom. [Relatório](entregas/relatorio-onda-1-e03.html)                             |
| 1    | E4 Home e painel de widgets | Em andamento          | Pronto para validar na tela. [Relatório](entregas/relatorio-onda-1-e04.html)                                                                                                                |
| 1    | Padrões do benchmark        | Em andamento          | 6 melhorias do estudo de IB PJ aplicadas (trilha, atalhos, lista PJ, comprovante, tipografia, ocultar valores). Pronto para validar. [Relatório](entregas/padroes-benchmark.html)           |
| 1    | E13 Contato                 | Não iniciado          | Recebe o botão Compartilhar (H1.9) no fim da jornada.                                                                                                                                       |
| 2    | E5 Extrato e comprovantes   | Não iniciado          |                                                                                                                                                                                             |
| 2    | E6 Pix                      | Não iniciado          |                                                                                                                                                                                             |
| 2    | E7 Transferir e pagar       | Não iniciado          |                                                                                                                                                                                             |
| 3    | E8 Cobrança                 | Não iniciado          |                                                                                                                                                                                             |
| 3    | E9 Aprovações               | Não iniciado          |                                                                                                                                                                                             |
| 4    | E10 Cartões                 | Não iniciado          |                                                                                                                                                                                             |
| 4    | E11 Crédito                 | Não iniciado          |                                                                                                                                                                                             |
| 4    | E12 Conta e configurações   | Não iniciado          |                                                                                                                                                                                             |
