# SDD · E3 Estrutura do portal

Épico: [E3](../epicos/E03-estrutura-do-portal.md) · Status: pronta para construir (depende de E2 para a sessão)

## Decisões técnicas do épico

- **Layout:** `src/features/portal/PortalLayout.tsx` com `Topbar`, `SideNav` (já no catálogo), `<Outlet />` e `Footer`, na rota `/banco`.
- **Áreas:** `src/features/portal/areas.ts` lista as áreas do menu (id, nome, ícone, rota, `pronta: boolean`). Cada épico novo só muda `pronta` e registra a sua rota.
- **Preferências:** `src/features/portal/preferences.ts` com `hideValues` (`ib:hide-values`) e o tema (já em `storage.ts`).
- **Valor em dinheiro:** componente `Money` (`src/components/data/Money.tsx`) formata BRL e respeita `hideValues`; **toda tela usa `Money`**, o que garante H3.3 sem esforço em cada épico. Entra no catálogo.

## H3.1 · Topo

- **Arquivos:** `Topbar.tsx`: saldo (`Money`) com botão olho (`aria-pressed`), dados da conta da sessão, busca (placeholder até E12), tema, `NotificationBell`, avatar com menu (Editar marca, Trocar de conta, Sair).
- **Responsivo:** abaixo de `lg`, os dados da conta vão para um `Popover` "Dados da conta".
- **Testes:** `portal.test.tsx` · `H3.1-a mostra dados da conta`, `H3.1-b olho esconde o saldo`, `H3.1-c dados em menu na tela estreita`.

## H3.2 · Menu

- **Comportamento:** `SideNav` com as áreas de `areas.ts`; área atual por `NavLink` (`aria-current="page"`); área não pronta → rota `/banco/em-breve/:area` com `EmptyState` e atalho "Quero o meu banco".
- **Testes:** `H3.2-a nomes e recolher`, `H3.2-b área atual destacada`, `H3.2-c área em breve sem erro`.

## H3.3 · Ocultar valores

- **Comportamento:** contexto `PreferencesContext`; `Money` mostra `R$ •••` com `aria-label="Valor oculto"`.
- **Testes:** `H3.3-a todos os Money ocultos`, `H3.3-b persiste após recarregar`.

## H3.4 · Tema

- **Comportamento:** usa `BrandProvider` (`setTheme`) e `saveThemePreference`.
- **Testes:** `H3.4-a troca sem recarregar`, `H3.4-b persiste`.

## H3.5 · Rodapé

- **Arquivos:** `Footer.tsx`: logo da marca, pesquisa de 1 a 5 (`ToggleButton` em grupo), "Fale conosco" e "Ficou com alguma dúvida?" (`Accordion` do catálogo).
- **Testes:** `H3.5-a conteúdo do rodapé`, `H3.5-b nota mostra agradecimento`, axe na página.

## H3.6 · Aviso de tela pequena

- **Arquivos:** `src/app/ScreenSizeGuard.tsx` no `RootLayout`, valendo para todas as páginas.
- **Comportamento:** `matchMedia('(min-width: 768px)')` com escuta de mudança; abaixo disso renderiza só o aviso (logo da marca, título, texto) no lugar da página, sem desmontar o estado guardado (marca e preferências ficam no navegador). Sem `matchMedia` (ambiente de teste), considera tela larga.
- **Testes:** `screen-size.test.tsx` · `H3.6-a tela estreita mostra o aviso`, `H3.6-b alargar mostra a página`, axe no aviso.

## Como ficou (12/12/2026)

- Rotas: `/banco` (Início provisória até o E4), `/banco/em-breve/:area`. `PortalLayout` com `Topbar`, `SideNav`, `<Outlet />` e `Footer`.
- `Money` e `hideValues` ficaram em `src/components/data/` (componente e preferência juntos, sem depender de `features`). Chave `ib:hide-values` no `localStorage`.
- Topo: sem o nome do banco (regra: nome do banco nunca em texto). Dados da conta em linha a partir de `xl`; abaixo, no popover "Dados da conta". Último acesso fictício (um dia antes de entrar).
- Menu: aberto a partir de 1024 px; no tablet só ícones, abrindo por cima com fundo escuro. `useMediaQuery` em `src/lib/`.
- "Quero o meu banco" aponta para `/` até o E13 Contato.
- Testes: `src/features/portal/portal.test.tsx` (6).
- Ajustes do Tide (12/12): o portal usa o fundo escolhido no editor (`BrandBackdrop`, no tema escuro); rodapé numa faixa fina, com as dúvidas num balão; no editor, quem já entrou vê "Voltar ao meu banco" (direto a `/banco`) e "Ver o login".
- Responsividade por zoom (12/12): menu completo ≥ 1150 px, ícones ≥ 820 px, gaveta pelo ☰ ≥ 720 px; abaixo de 720 px o aviso (antes 768 px). Ver `02-decisoes.md`.
