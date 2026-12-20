# Documentação viva da plataforma

![Sinergia Soft](../../packages/ui/design-system/brands/sinergia-soft/logo.svg#gh-light-mode-only)
![Sinergia Soft](../../packages/ui/design-system/brands/sinergia-soft/logo-negativo.svg#gh-dark-mode-only)

Esta pasta explica cada produto da plataforma em dois níveis: o que ele faz para o negócio (**funcional**) e como ele é construído (**técnica**). Tudo é Markdown, com diagramas em Mermaid, e acompanha o código: quando o produto muda, a página muda.

Esta documentação **consolida** o que já está decidido em outros lugares. Ela não cria regra de negócio nem decide arquitetura. Quando falta regra ou duas fontes se contradizem, a página registra a dúvida em "Pendências" e não escolhe um lado.

## Os seis conjuntos

Um conjunto por produto. Cada um tem uma pasta com um README que diz o que entra ali.

- **[Visão geral](visao-geral/README.md)**: como os produtos se ligam. Arquitetura C4 (contexto e contêineres) e glossário. _Estado: C4 pronto; glossário a fazer._
- **[Comercial](comercial/README.md)**: landing, Monte seu banco, whitelabel e institucional, com páginas funcionais e técnicas. _Estado: a fazer._
- **[Internet Banking](internet-banking/README.md)**: o banco que o cliente usa, na web e no app. Telas, jornadas, regras de negócio e contratos, uma página por área. _Estado: Pix pronto; demais áreas a fazer._
- **[Retaguarda](retaguarda/README.md)**: o sistema dos operadores, que cadastram clientes e contas, ajustam saldos e simulam eventos. _Estado: a fazer._
- **[Core banking](core-banking/README.md)**: o core simulado, com documentação técnica completa: componentes, contratos e banco de dados (modelo ER, tabelas e migrações). _Estado: a fazer._
- **[Plataforma](plataforma/README.md)**: o que é de todos os produtos. BFF, CMS, contratos e pacotes compartilhados. _Estado: a fazer._

A pasta [`_modelo/`](_modelo/README.md) guarda o modelo de página (funcional e técnica), o estilo e a capa. Ela não é um produto.

## Quem escreve o quê

- **PO funcional** escreve os épicos, as histórias com critérios Dado/Quando/Então e as regras de negócio. Fonte: [`gestao-projeto/produto/`](../produto/epicos/README.md).
- **Arquiteto técnico** escreve a arquitetura, as decisões (ADRs), os contratos de API e as specs técnicas (SDD). Fonte: [`arquitetura.md`](../arquitetura.md), [`02-decisoes.md`](../02-decisoes.md), [`packages/contratos/`](../../packages/contratos/src) e [`produto/sdd/`](../produto/sdd/README.md).
- **Documentador (doc)** consolida as duas fontes em páginas legíveis, desenha os diagramas e publica no padrão da Sinergia. Escreve só nesta pasta, `gestao-projeto/documentacao/`.

O código serve apenas para conferir o que as fontes dizem.

## Como as páginas são atualizadas

1. **Gatilho.** Uma página muda quando muda a sua fonte: épico ou história, ADR ou decisão, contrato em `packages/contratos/`, ou um comportamento novo no código que as fontes ainda não descrevem.
2. **Quem pede.** O PO ou o arquiteto avisa o doc (no cartão da entrega) quando mexe numa fonte. O doc também confere as fontes ao abrir cada cartão da área.
3. **O que o doc faz.** Atualiza a página, ajusta o cabeçalho (fontes, estado e data) e revisa "Pendências": o que foi resolvido sai, o que apareceu entra.
4. **Regra sem origem não entra.** Toda regra de negócio (`RN-xx`) cita a história ou a decisão de onde veio. Se não há origem, vira pendência.
5. **Contradição não se resolve aqui.** Se a fonte e o código discordam, a página registra os dois lados em "Pendências" e quem é dono da fonte decide.
6. **Revisão.** O PO revisa a página funcional e o arquiteto revisa a técnica antes de ela passar de `rascunho` para `publicada`.

Cada página começa com um cabeçalho fixo (produto, área, tipo, fontes, estado e data), definido nos [modelos](_modelo/README.md).

## Padrões

- **Diagramas em Mermaid**, dentro do Markdown, para o GitHub desenhar sem ferramenta extra. Nada de imagem gerada no Git.
- **Dados fictícios.** Nomes, documentos e valores nos exemplos são inventados. Nenhuma marca de terceiros.
- **Marca da Sinergia** por caminho relativo, a partir de [`packages/ui/design-system/brands/sinergia-soft/`](../../packages/ui/design-system/brands/sinergia-soft/brand.json). Nada é copiado para outra pasta.
- **Textos em português do Brasil**, frases curtas, termos do produto como aparecem na tela.
- **Listas no lugar de tabelas largas.** Tabela só para matrizes curtas, porque o Prettier alinha as colunas e uma tabela larga fica ilegível no código.
- **Formatação** com Prettier nos arquivos `.md`.

## Site e PDFs

O site HTML e os PDFs são gerados a partir destes Markdown, **fora do repositório**. Nem HTML, nem PDF, nem imagem gerada entram no Git: o Markdown é a única fonte.

## O que já existe

- [Arquitetura C4](visao-geral/arquitetura-c4.md): técnica, rascunho.
- [Pix no Internet Banking, funcional](internet-banking/funcional/pix.md): rascunho.
- [Pix no Internet Banking, técnica](internet-banking/tecnica/pix.md): rascunho.
