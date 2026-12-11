# web-ib-whitelabel

Portal com a ideia de demonstração whitelabel para clientes.

## Stack

- Vite 8 + React 19 + TypeScript
- Tailwind CSS 4
- React Router
- Oxlint (lint) + Prettier (formatação)

## Como rodar

```bash
npm install
npm run dev
```

Outros comandos: `npm run build`, `npm run lint`, `npm run format`.

## Estrutura

```
src/
  app/          rotas, layout e providers
  components/   biblioteca de componentes (vinda do Figma)
  features/     épicos (landing, login, home, pix, extrato...)
  theme/        tokens e tema por marca
  mocks/        dados fictícios para a demo
public/brands/  logo e assets de cada marca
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
