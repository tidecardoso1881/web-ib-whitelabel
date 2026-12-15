# Changelog

## 2026-12-14 · CI mais econômico

- PR só de documentação ou de testes unitários não roda os testes de navegador; PR de uma tela roda só a área dela; `develop` e `main` continuam com a bateria completa.
- O CI barra PR com arquivo de processo (repositório limpo) e comenta no PR um resumo curto dos testes de navegador.

## 2026-12-14 · Lições aprendidas e economia de tokens

- Novo [licoes-aprendidas.md](licoes-aprendidas.md): o que funcionou e o que custou caro de 11 a 14/12, guia de economia de tokens para o orquestrador e os devs, e 11 automações propostas com esforço e economia estimada (aguardam o ok do Tide).

## 2026-12-14 · Arquitetura do monorepo documentada

- README da raiz reescrito: estrutura `apps/` e `packages/`, o que cada projeto faz e em que passo está, como rodar, regras de fronteira e fluxo de branches (main, develop, feature).
- Novo [arquitetura.md](arquitetura.md) com os diagramas (quem usa o quê, caminho dos dados), a ordem da migração e as decisões.

## 2026-12-14 · Release: IB completo aprovado

- O Tide aprovou na tela todas as telas de P03 a P16 (e as correções b, c e d). Tudo foi para a main (PR 76).
- Retornos para a próxima rodada: ícone de comprovante nos pagamentos do Extrato Pix (P02c) e forma de simular as aprovações (P06b).

## 2026-12-13 · Pacotes finais do IB completo (em validação)

- Pagar boleto e contas e tributos (P04): leitura da linha digitável, boletos de exemplo, pagar hoje ou agendar. Pagar abre na primeira aba liberada, e a aba Boleto recusa código de conta ou tributo (P04b).
- Transferir por planilha (P05): CSV de até 500 linhas, revisão com correção de linhas, um lote único na fila de Aprovações e um lançamento por linha depois de aprovado.
- Cobrança extra (P08): DDA, pagadores e grupos, link de pagamento. O DDA recusa pagamento acima do saldo (P08b).
- Tours guiados (P16): botão Demonstração com tours de Pix, Cobrança e Extrato (Driver.js, licença MIT). Os botões do balão usam as cores do tema.
- Varredura da demonstração (P17): teste de navegador que abre todas as áreas do menu, todos os atalhos e o menu do usuário, sem erro de tela nem de console.
- Testes: com a cota do CI do GitHub esgotada, a bateria completa (1608 testes nos 4 modos) passou a rodar localmente antes de cada merge.

## 2026-12-12 · P15 · Design system Sinergia

- Componentes e Tokens e marca exibem a identidade Sinergia Soft nos temas Escuro e Claro. O menu do avatar oferece atalhos para as duas páginas no modo administrador.

## 2026-12-12 · Onda 2 · E6 Pix finalizado

- Tela inicial do Pix, Receber (Cobrar com QR Code), Enviar (Pagar com Pix, inclusive recorrente), Ler QR Code, Minhas chaves e Pix agendado, aprovados na tela pelo Tide.
- Coluna de ações das tabelas sem fundo branco: só fica fixa, com fundo, quando a tabela rola de lado.

## 2026-12-12 · Onda 2 · E6 Pix: base e tela inicial (para validar)

- Tela inicial do Pix em `/banco/pix` (Figma "PIX - Painel"): atalhos, Enviar com busca de favorecido e 4 jeitos de enviar, Minhas chaves, Contatos recorrentes, Fluxo de caixa Pix (1D a 1A), Resumo das transações, Aprovações e Limites.
- Pix passa a abrir pelo menu. As 5 telas internas (Pagar, Ler QR Code, Cobrar, Minhas chaves, Agendado) já têm endereço e mostram "Em breve" até os agentes 2 a 6 entregarem.
- Base comum: dados fictícios do Pix guardados no navegador, leitura e geração de código Pix (BR Code) e QR Code, confirmação com senha e token, comprovante e cabeçalho com trilha.
- O atalho "Pix automático" passa a mostrar "Em breve", porque é outro produto do Bacen; o Pix agendado abre pelo link do Resumo.
- Épico E6 reorganizado nas 6 features do Tide, com critérios Dado/Quando/Então; contrato para os agentes em `produto/pix-contrato.md`.

## 2026-12-12 · Comprovante em PDF (em validação)

- "Baixar comprovante" gera um arquivo .pdf a partir de um modelo, sem menu nem rodapé: logo e cores da marca, conta de origem, status, dados da transação, código de autenticação, valor e data e hora de emissão.
- Modelo único em `src/features/comprovante/receiptPdf.ts`, para os comprovantes do Pix usarem também.

## 2026-12-12 · Padrões do benchmark no IB finalizado

- Banco com tipografia mais leve, cabeçalho padrão com trilha em todas as telas, ocultar valores também nas notificações, faixa de atalhos com "Novidade" e "Organizar atalhos" em cada área e comprovante em página aberto pelo Extrato.
- Catálogo: Cabeçalho de página e trilha, Faixa de atalhos da área e Molde de lista PJ; selo de status com ícone; ações da tabela fixas ao rolar de lado.
- Padrões restantes do estudo registrados no backlog dos épicos. Relatório: `entregas/padroes-benchmark.html`.

## 2026-12-12 · Onda 1 · E4 Home e painel de widgets finalizado

- Home do banco com 9 cards: Extrato, Pagar, cartão da marca, Cobrança, Multicontas, Limites, Transferir, Pix e Aprovações. Saldo igual ao do topo.
- "Organizar tela": mover (mouse, toque e teclado), altura em 3 tamanhos, largura de 1 a 3 colunas, tirar e colocar pela galeria, Salvar, Cancelar e Resetar.
- Arrumação guardada por marca e por usuário; pergunta antes de sair sem salvar.
- Carregando e versões vazias por card. Relatório: `entregas/relatorio-onda-1-e04.html`.

## 2026-12-12 · QA · Testes de navegador (E2E) no CI

- Playwright testa o banco num navegador de verdade em 4 combinações: computador e tablet, temas Escuro e Claro.
- Regressão dos épicos entregues: E2 Acesso, E3 Estrutura e a Home atual (58 testes), com checagem de acessibilidade nos dois temas.
- Novo job no CI: "Testes de navegador (E2E)". Convenção dos testes por feature em `e2e/README.md`.
- Achado de acessibilidade aberto: o botão do avatar mostra "MD" mas se chama "Menu de Marina Duarte" (WCAG 2.5.3).

## 2026-12-12 · Onda 1 · E3 Estrutura do portal finalizado

- Banco em `/banco` com menu lateral, topo (saldo, ocultar valores, dados da conta, busca, tema, sino, menu do usuário) e rodapé fino (avaliação com comentário opcional, Fale conosco, dúvidas num balão).
- Áreas ainda não construídas mostram "Em breve nesta demonstração".
- Menu por nível de zoom: completo, só ícones, gaveta pelo ☰; aviso de tela pequena a partir de 200%.
- Componente "Valor em dinheiro" no catálogo; sanfona ganhou o tamanho compacto.
- Aprovado pelo Tide. Relatório: `entregas/relatorio-onda-1-e03.html`.

## 2026-12-12 · Onda 1 · E2 Acesso finalizado

- Aprovado na tela pelo Tide ("Testado e aprovado"). Próximo: E3 Estrutura do portal.

## 2026-12-12 · Onda 1 · E1 Monte seu banco parcialmente aprovado

- **Parcialmente aprovado pelo Tide, não 100% finalizado:** os componentes da prévia do Portal ainda serão revisados.
- Logos (normal, negativo e símbolo) e imagem do login em quadros com miniatura ou X; nome do banco nunca em texto.
- Fundo: degradês suaves (linear, radial, cônico, diamante e malha) com régua de limites e "Tamanho do centro", inverter cores, sugestões da paleta da marca e alerta de fundo parecido com a marca.
- Cores: "Sugerir cores" a partir do logo (monocromática, análoga, complementar e tríade, com teste de contraste); cor do texto em tons claros no tema escuro.
- Tema claro: fundo sempre branco, texto na cor secundária e blocos em cinza bem claro; login sempre branco.
- Saíram do painel: fonte dos títulos (H1.8), seção Login (fica acima da prévia) e Compartilhar (H1.9).

## 2026-12-11 · Onda 1 · E1 Monte seu banco

- Página inicial da vitrine (`/`) e editor "Monte seu banco" (`/montar`) com prévia ao vivo do portal e do login.
- Logo SVG com código embutido é recusado; aviso de contraste baixo; aviso de imagens que não vão no link.
- Link compartilhado aceito na vitrine (`/`, `/montar`, `/entrar`); marca gravada na hora ao fechar a aba.
- Regra de telas: computador e tablet; abaixo de 768 px aparece o aviso de tela pequena (H3.6).
- Decisões D1 (onda 1 primeiro) e D5 (cards da Home mudam de largura) registradas.
- Relatório: `entregas/relatorio-onda-1-e01.html`.

## 2026-12-11 · Documentação de produto da fase 4

- `produto/prd.md`: PRD único da vitrine (problema, público, jornada, objetivos, métricas, fora do escopo, decisões).
- `produto/epicos/`: 13 épicos, 85 features e 86 histórias; 83 critérios Dado/Quando/Então na onda 1, com o painel de widgets da Home.
- `produto/sdd/`: modelo de spec e specs técnicas das histórias da onda 1.
- Resumo: `entregas/produto-fase-4.html`.

## 2026-12-11 · Fase 3 concluída e plano da fase 4

- Passo 7 (Estados e segurança) aprovado na tela e juntado ao `develop`; fase 3 concluída e levada ao `main`.
- Branches de feature já juntadas foram apagadas.
- Plano da fase 4: 13 épicos em 4 ondas, cerca de 75 features e as histórias da onda 1, para revisão.
- Plano da fase 4 revisado: a Home ganhou o painel de widgets (organizar, mover, mudar o tamanho, tirar e colocar, layout guardado por usuário e marca).

## 2026-12-11 · Fase 3, passo 7: Estados e segurança

- Sino de notificações, estados vazio e de erro, esqueleto de carregamento, senha com teclado virtual e token.
- Novo grupo "Estados e segurança" no catálogo.

## 2026-12-11 · Pipeline de testes

- Grupos Controles, Feedback, Sobreposições e Dados juntados ao `develop` (PRs 7 a 10).
- Pipeline no GitHub Actions em todo PR e envio para `develop` e `main`, checagem da marca original e gancho antes de cada envio.
- Regras: o Tide valida só a tela; o Claude só faz merge com a pipeline verde e apaga branches já juntadas.

## 2026-12-11 · Validação geral das fases 0 a 3

- Sanfona (accordion) e painel de filtros adicionados ao PR 10.
- Relatório de validação com achados por gravidade, Git Flow atual e proposta de pipeline (aguardando ok).
- Roadmap atualizado com o status de cada grupo da fase 3.

## 2026-12-11 · Fase 3, passo 6: Dados

- Tabela (seleção, ordenação, ações em lote, linhas que abrem), Copiar na célula, Paginação, Calendário, Campo de data e Filtro de período.
- Todos os grupos do catálogo prontos.

## 2026-12-11 · Fase 3, passo 5: Sobreposições

- Confirmação, Janela (modal), Painel lateral, Menu de ações, Popup de escolha e Dica (tooltip).
- O foco volta para quem abriu a janela.

## 2026-12-11 · Fase 3, passo 4: Feedback

- Aviso rápido (toast), Selo de status, Aviso na tela, Dica de destaque e Ajuda da tela.

## 2026-12-11 · Fase 3, passo 3: Controles

- PR 6 (Campos) juntado ao develop.
- Caixa de marcação, Opção única, Chave liga e desliga, Abas e Chips, a partir do Figma.
- Variante `light:` no tema.

## 2026-12-11 · Fase 3, passo 2: Campos

- PR 5 (Ações) juntado ao develop.
- Campo de texto, Busca, Seleção, Busca com sugestões, Seleção múltipla e Enviar arquivo, a partir do "Select" e das buscas do Figma.

## 2026-12-11 · Fase 3, passo 1: Ações

- PR 4 (catálogo, passo 0) juntado ao develop.
- Botão (Principal, Secundário, Texto; 40 e 32 px), Botão de ícone (Contorno, Redondo, Só ícone), Botão liga e desliga e Atalho em bloco, a partir dos componentes do Figma.
- Cores novas da marca: brand-action e on-action, para o degradê do botão com texto sempre legível.

## 2026-12-11 · Fase 3, passo 0 (ajustes da validação)

- Menu lateral (SideNav, SideNavItem, SideNavToggle) com os 6 estados dos componentes "Menu - <épico>" do Figma, abrir e fechar.
- Ícone de Crédito com desenho próprio (mão com cifrão), como no Figma.
- Catálogo redesenhado: seções compactas, demonstrações em duas colunas, referência do Figma em miniatura.
- Carregando com exemplos de uso real (botão Salvar e área que atualiza).

## Fase 3, passo 0: catálogo /componentes (PR para develop, aguardando validação)

- Página `/componentes` com troca de marca, cor e tema, menu por grupo e registro automático dos componentes (`*.catalog.tsx`).
- Referência do Figma ao lado, servida só no computador local a partir do cache; o servidor de teste bloqueia o cache bruto.
- Fundamentos: ícones (lucide-react) e Spinner.
- Bibliotecas da fase 3 instaladas e testes de componente com Testing Library e axe.

## Fase 3: plano e Git Flow (PR #3, mergeado na develop em 11/12/2026)

- Git Flow por feature e plano da biblioteca de componentes.

## PR #2: Fase 2, tokens, temas e troca de marca (mergeado em 11/12/2026, 9 itens validados)

- Tokens do design system no Tailwind (`@theme inline` sobre variáveis `--ib-*`), com a paleta padrão do Tailwind desligada.
- Temas escuro e claro calculados em OKLCH a partir de 1 ou 2 cores, com contraste WCAG AA garantido.
- Marca validada (zod): logo normal, negativo e símbolo; cores; fundo; imagem e layout do login; fonte; textos; tema padrão.
- `BrandProvider`: troca ao vivo, salva no navegador, sem piscar ao abrir, link compartilhável `#marca=` (só em `/tema`).
- Componentes de marca: `BrandLogo`, `AppBackground`, `BrandArt`, `BrandCard` (cartão do destaque da Home).
- Marcas prontas: Sinergia Soft e Banco Aurora.
- Fontes Roboto e Montserrat servidas pelo projeto.
- Regra contra cor ou medida fixa dentro de `npm run lint`.
- Página de teste `/tema`.
- 51 testes (Vitest). Code review: 10 pontos corrigidos. Security review: nenhum achado.
- Pasta `gestao-projeto/`.

## PR #1: Fase 1, inventário e normalização (mergeado em 11/12/2026)

- Inventário do Figma (cores, tipografia, espaços, componentes, telas) e relatório.
- Marca Sinergia Soft recriada (logo, negativo, símbolo, `brand.json`).
- `tokens.json` com tokens semânticos e, depois, o grupo `size` com as medidas aprovadas.
- Análise de normalização de componentes, com 11 decisões.
- Scripts de leitura do cache do Figma.

## Fase 0: setup (commit direto na main, 11/12/2026)

- Vite 8, React 19, TypeScript 7, Tailwind 4, React Router 8, Oxlint, Prettier, alias `@`.
