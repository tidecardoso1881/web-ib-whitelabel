# web-ib-whitelabel

Portal com a ideia de demonstração whitelabel para clientes.

## Stack

- Vite 8 + React 19 + TypeScript
- Tailwind CSS 4
- React Router
- Oxlint (lint) + Prettier (formatação)

## Como rodar

```bash
npm ci
npm run dev
```

Na raiz, rode também `npm run build`, `npm run check`, `npm test` e `npm run test:e2e`. O servidor de desenvolvimento do IB usa a porta 5173 por padrão.

## Estrutura

```
apps/ib/          workspace @ib/ib
  src/            rotas, componentes, funcionalidades e tema
  public/brands/  logo e assets de cada marca
  dist/           saída do build
e2e/              testes de navegador
scripts/          ferramentas do repositório
design-system/
  brands/       uma pasta por marca (logo SVG + brand.json); padrão: sinergia-soft
  tokens/       tokens genéricos extraídos do Figma
  docs/         inventário e relatórios das fases (.html)
  scripts/      scripts que leem a cópia local do Figma
```

Regra: nenhum arquivo versionado cita a marca original do Figma.

## Figma

A fonte da verdade é o arquivo "BG - IB Home" (página Internet Banking v5).
A cópia local baixada pela API fica em `.figma-cache/`, que não vai para o Git.

## Branches

`main` sempre pronta para demo. Trabalho em `feat/<nome>` com PR para `main`.
