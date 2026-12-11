# Roadmap

Uma fase por vez, cada uma com plano aprovado antes, PR, revisão e validação do Tide antes do merge.

| Fase | Entrega                                                                                 | Status                                   | PR                                                                                                                                      | Relatório                                                                                        |
| ---- | --------------------------------------------------------------------------------------- | ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| 0    | Setup: Vite, React, TypeScript, Tailwind, React Router, Oxlint, Prettier                | Concluída (11/12/2026)                   | commit `a836917`                                                                                                                        | —                                                                                                |
| 1    | Inventário do design system, marca Sinergia Soft, de-para de cores                      | Concluída (11/12/2026)                   | [#1](https://github.com/tidecardoso1881/web-ib-whitelabel/pull/1)                                                                       | [relatorio-fase-1](entregas/relatorio-fase-1.html)                                               |
| 1b   | Análise de normalização de componentes                                                  | Concluída (11/12/2026)                   | [#1](https://github.com/tidecardoso1881/web-ib-whitelabel/pull/1)                                                                       | [normalizacao-componentes](entregas/normalizacao-componentes.html)                               |
| 2    | Tokens, temas claro/escuro, troca de marca ao vivo, regra contra cor fixa, página /tema | Concluída (11/12/2026)                   | [#2](https://github.com/tidecardoso1881/web-ib-whitelabel/pull/2)                                                                       | [plano](entregas/plano-fase-2.html) · [relatório](entregas/relatorio-fase-2.html)                |
| 3    | Biblioteca de componentes, um PR por grupo, com catálogo /componentes                   | Em validação: PRs 7 a 10 aguardam o Tide | [#3](https://github.com/tidecardoso1881/web-ib-whitelabel/pull/3) a [#10](https://github.com/tidecardoso1881/web-ib-whitelabel/pull/10) | [plano](entregas/plano-fase-3.html) · [validação geral](entregas/validacao-geral-fases-0-3.html) |
| 4    | Épicos de telas                                                                         | Depois da fase 3                         | —                                                                                                                                       | —                                                                                                |

## Fase 3: grupos de componentes

| Passo | Grupo                             | Entregue                                                                                     | PR                            | Status               |
| ----- | --------------------------------- | -------------------------------------------------------------------------------------------- | ----------------------------- | -------------------- |
| 0     | Catálogo /componentes             | Página do catálogo, fundamentos, navegação                                                   | #4                            | No develop           |
| 1     | Ações                             | Button, IconButton, ToggleButton, ShortcutTile                                               | #5                            | No develop           |
| 2     | Campos                            | TextField, SearchField, Select, Combobox, MultiSelect, FileDrop                              | #6                            | No develop           |
| 3     | Controles                         | Checkbox, RadioGroup, Switch, Tabs, ChipGroup, Sanfona (accordion)                           | #7 (sanfona no #10)           | Aguardando validação |
| 4     | Feedback                          | Toast, Badge, Alert, Highlight, HelpCard                                                     | #8                            | Aguardando validação |
| 5     | Sobreposições                     | Confirmação, Modal, Painel lateral (shelf), Menu de ações, Popup, Tooltip, Painel de filtros | #9 (painel de filtros no #10) | Aguardando validação |
| 6     | Dados                             | DataTable, CopyButton, Pagination, Calendar, DateField, PeriodFilter                         | #10                           | Aguardando validação |
| 7     | Estados e autenticação (proposto) | Sino de notificações, estado vazio/erro, esqueleto de carregamento, janela de token/senha    | —                             | Aguardando ok        |

## Fase 4: épicos (ordem a confirmar)

- **Monte seu banco** (editor de marca da vitrine e compartilhamento)
- **Login**, com os 3 layouts
- **Home**, incluindo o cartão da marca no destaque
- Extrato · PIX · Transferir/Pagar · Cobrança · Aprovações · Cartões · Limites · Multicontas · Tarifas
- **Formulário de contato** (lead para o time do Tide)
