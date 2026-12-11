# Changelog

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
