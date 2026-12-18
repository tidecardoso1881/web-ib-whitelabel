# Modelo de página

Esta pasta guarda os modelos das páginas da documentação, o estilo e a capa. Copie o modelo certo, troque o que está entre chaves (`{` e `}`) e apague as dicas.

- [`pagina-funcional.md`](pagina-funcional.md): o que uma área faz para o negócio. Jornadas, regras e telas.
- [`pagina-tecnica.md`](pagina-tecnica.md): como a área é construída. C4, contratos, fluxos de sequência e dados.

As seções são **fixas**: mantenha a ordem e os títulos, para o site e os PDFs saírem iguais em todas as páginas. Seção sem conteúdo continua na página, com "Não se aplica" e o motivo.

## Regras que valem para as duas

- **Origem.** Toda regra de negócio (`RN-xx`) termina com `_Origem: ..._`, citando a história (por exemplo `E06 H6.2-a`), a decisão (`02-decisoes.md`, data) ou o contrato.
- **Pendências.** Regra que falta, fonte contraditória e fonte desatualizada vão para "Pendências", no fim da página. Não invente para preencher.
- **Diagramas.** Mermaid dentro do Markdown. Use `flowchart` para C4 e jornadas, `sequenceDiagram` para fluxos, `erDiagram` para dados e `stateDiagram-v2` para ciclos de vida. Nos textos dos diagramas, evite `<` e `>`, que o GitHub trata como HTML; a exceção é `<br/>`, para quebrar linha.
- **Cabeçalho.** Todas as páginas começam com a lista do cabeçalho, logo abaixo do título.
- **Dados.** Nomes, documentos e valores fictícios. Nenhuma marca de terceiros.
- **Links relativos.** Para fontes, use o caminho relativo a partir da página, nunca endereço absoluto.
- **Listas no lugar de tabelas largas.** O Prettier alinha as colunas das tabelas, e uma tabela com frases longas fica ilegível no código. Use tabela só para matrizes curtas.

## Marca e estilo

A marca da Sinergia fica em [`packages/ui/design-system/brands/sinergia-soft/`](../../../packages/ui/design-system/brands/sinergia-soft/brand.json). Use sempre por caminho relativo; não copie para outra pasta.

- `logo.svg`: logo completo, para fundo claro.
- `logo-negativo.svg`: logo completo, para fundo escuro.
- `symbol.svg`: símbolo, para espaço pequeno (selo ou ícone da página).
- `brand.json`: paleta, fontes e temas.

Estilo:

- **Fontes:** Roboto no texto; Montserrat nos títulos de marca (`brand.json`, campo `fonts`).
- **Cores principais:** verde-água `#3CC8C1` sobre azul-marinho `#0B1220` no tema escuro; `#0B6B6E` e texto `#1B1B2F` no tema claro. Os valores vêm de `brand.json`; consulte o arquivo antes de usar.
- **Diagramas:** use as cores da paleta e sempre texto com contraste suficiente (AA). Diferencie por forma e rótulo, não só por cor.

## Capa

O site e os PDFs usam uma capa com:

1. o logo da Sinergia (`logo.svg` em fundo claro, `logo-negativo.svg` em fundo escuro);
2. o nome do produto e da área, por exemplo "Internet Banking · Pix";
3. o tipo da página (funcional ou técnica), o estado e a data de atualização;
4. a frase de marca do `brand.json` (`tagline`).

A capa é montada na geração do site e dos PDFs, fora do repositório. Aqui ficam só os dados dela, que vêm do cabeçalho de cada página.

## Cabeçalho da página

```markdown
# {Área} · {Produto} ({funcional | técnica})

- **Produto:** {Comercial | Internet Banking | Retaguarda | Core banking | Plataforma | Visão geral}
- **Área:** {por exemplo Pix}
- **Tipo:** {funcional | técnica}
- **Fontes:** {links para épicos, SDD, ADRs, decisões e contratos}
- **Estado:** {rascunho | em revisão | publicada}
- **Atualizada em:** {dd/mm/aaaa}
```
