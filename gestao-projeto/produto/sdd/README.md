# SDD · Specs técnicas por história

**SDD (spec-driven development):** cada história de usuário ganha uma spec técnica curta antes do código. O agente constrói a partir da spec, e os testes automáticos saem dos critérios de aceite dela. O Tide **não precisa ler** estes arquivos: ele valida a história na tela.

## Como funciona

1. A história nasce no épico (`../epicos/`), com critérios **Dado / Quando / Então**.
2. Antes de construir, a spec da história é escrita aqui, a partir do [modelo](_modelo.md).
3. Cada critério de aceite vira **pelo menos um teste** (Vitest + Testing Library + axe). O nome do teste cita o id do critério, ex.: `H4.5-a`.
4. O código só entra no `develop` com a pipeline verde e o ok do Tide na tela.
5. Se o comportamento mudar, a spec muda **no mesmo PR** que o código.

## Regras que valem para toda spec

- **Componentes:** só os do catálogo (`src/components/`). Se faltar um, ele entra no catálogo primeiro.
- **Cores e medidas:** só tokens; `npm run lint` barra valor fixo.
- **Marca:** nada da marca original do Figma; textos usam `brand.name`.
- **Dados:** fictícios, numa camada única `src/demo/` (dados, regras e atraso simulado). Trocar por API real depois mexe só nela.
- **Guardar no navegador:** `localStorage` com chaves prefixadas `ib:` e versão no valor; dado inválido ou de versão antiga é descartado sem erro.
- **Acessibilidade:** WCAG AA, teclado em tudo, axe sem violações.
- **Rotas:** cada épico tem a sua pasta em `src/features/<epico>/` e registra as próprias rotas.

## Specs

| Épico                       | Arquivo                                                        | Histórias                           |
| --------------------------- | -------------------------------------------------------------- | ----------------------------------- |
| E1 Monte seu banco          | [E01-monte-seu-banco.md](E01-monte-seu-banco.md)               | H1.1 a H1.6                         |
| E2 Acesso                   | [E02-acesso.md](E02-acesso.md)                                 | H2.1 a H2.5                         |
| E3 Estrutura do portal      | [E03-estrutura-do-portal.md](E03-estrutura-do-portal.md)       | H3.1 a H3.5                         |
| E4 Home e painel de widgets | [E04-home-painel-de-widgets.md](E04-home-painel-de-widgets.md) | H4.1 a H4.9                         |
| E6 Pix                      | [E06-pix.md](E06-pix.md)                                       | H6.1, H6.2, H6.5, H6.6, H6.9, H6.10 |
| E13 Contato                 | [E13-contato.md](E13-contato.md)                               | H13.1 a H13.3                       |

Uma spec por história, agrupadas num arquivo por épico para ficar fácil de achar. Ondas 2 a 4: as specs são escritas quando o épico começar.
