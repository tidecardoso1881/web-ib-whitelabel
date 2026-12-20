# Plataforma

O que é de todos os produtos: BFF, CMS, contratos e pacotes compartilhados.

## O que entra aqui

- **BFF dos clientes** (`apps/bff`): o que ele faz (confere a sessão, busca a marca no CMS, pede operações ao core), quais rotas existem, erros e sessão. Só sessão e cache, nunca dados de negócio.
- **BFF da retaguarda** (`apps/bff-retaguarda`, ainda não existe): confere o crachá de operador e chama a API de administração do core.
- **CMS** (`apps/cms`): o cadastro da marca de cada cliente (logo, nome, cores, imagens, layout do login) e a API `/api/cms/marcas`.
- **Contratos** (`packages/contratos`): o formato dos dados que as telas pedem e o que o BFF promete entregar (Zod), e os contratos do core. Como um contrato novo nasce e como é versionado.
- **Pacotes compartilhados**: `packages/ui` (design system, componentes e catálogo `/componentes`) e `packages/tema` (paleta, contraste, temas Escuro e Claro). As marcas ficam em `packages/ui/design-system/brands/`.
- **Fronteiras e checagens**: quem pode usar quem e a checagem automática (`npm run check:fronteiras`).

## Quem escreve

Esta pasta é quase toda técnica: o arquiteto escreve a fonte e o doc consolida. O catálogo de componentes e os tokens têm documentação própria no código (`/componentes`); esta pasta liga a ela e não a repete.

## Fontes

- [`arquitetura.md`](../../arquitetura.md) e [`02-decisoes.md`](../../02-decisoes.md)
- [`produto/contrato-ib.md`](../../produto/contrato-ib.md) e [`produto/padroes-de-desenvolvimento.md`](../../produto/padroes-de-desenvolvimento.md)
- Código: `apps/bff`, `apps/cms`, `packages/contratos`, `packages/ui`, `packages/tema`

## Estado

A fazer. Ainda não há páginas nesta pasta.
