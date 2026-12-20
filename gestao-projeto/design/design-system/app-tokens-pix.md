# Tokens do app para o Pix

**App · Design System · Especificado pelo Design em 18/12/2026 · Implementa: front-mobile (app) e dev do pacote `tema`, em cartão próprio**

Este arquivo diz o que o Pix do app usa de `@ib/tema` e de `apps/app/src/ui/tema.ts`, e o que falta. Nenhuma tela do Pix pode ter cor ou medida fora do que está aqui. Os componentes novos desta pasta só citam tokens listados neste arquivo.

## 1. Medidas que já existem

Valem para todo o app. Vêm de `apps/app/src/ui/tema.ts` (unidade `u` = 4 dp).

| Nome no tema         | Valor  | Uso                                                             |
| -------------------- | ------ | --------------------------------------------------------------- |
| `u`                  | 4 dp   | Grade. Toda medida é múltiplo de `u`.                           |
| `margem`             | 20 dp  | Margem lateral da tela e raio inferior do cabeçalho.            |
| `raio`               | 8 dp   | Campos, botões, cartões.                                        |
| `alvo`               | 44 dp  | Área de toque mínima e raio de pílula (chips, botão Início).    |
| `corpo`              | 16 dp  | Texto de corpo, rótulo de campo, valor.                         |
| `pequeno`            | 14 dp  | Texto de apoio (`detalhe`), linha de 20 dp.                     |
| `titulo`             | 20 dp  | Título de tela e de bloco, peso 600.                            |
| `saldo`              | 24 dp  | Saldo no cabeçalho e valor do comprovante, peso 700.            |
| `pagina`             | 560 dp | Largura máxima do conteúdo (centraliza em tela larga ou web).   |
| `grupo`              | 8 dp   | Espaço entre itens de um mesmo bloco.                           |
| `pagina.gap`         | 24 dp  | Espaço vertical entre blocos.                                   |
| `atalho` (cartão)    | 90 dp  | Cartão de atalho da Home.                                       |
| `flutuante` (pílula) | 104×64 | Botão fixo no rodapé, 16 dp acima da borda da tela.             |
| `areaComAtalhos`     | 88 dp  | Espaço no fim da rolagem para o botão fixo não cobrir conteúdo. |

## 2. Medidas novas

Os componentes do Pix precisam destas medidas. São múltiplos de `u`.

| Nome novo         | Valor  | Uso                                                            |
| ----------------- | ------ | -------------------------------------------------------------- |
| `raioPequeno`     | 4 dp   | Etiqueta de tipo (Pix, TEF, TED).                              |
| `iconeRedondo`    | 40 dp  | Botão ou ícone em círculo: copiar, compartilhar, seta, opção.  |
| `iconeAtalho`     | 60 dp  | Lado do cartão de atalho só com ícone (faixa do painel Pix).   |
| `passoAtalho`     | 88 dp  | Distância entre atalhos da faixa (cartão de 60 dp mais 28 dp). |
| `faixaAcento`     | 4 dp   | Barra vertical na borda esquerda do cartão de chave.           |
| `linhaPontilhada` | 1 dp   | Separador tracejado (4 dp traço, 4 dp vazio) entre opções.     |
| `alturaGrafico`   | 120 dp | Altura da área das linhas do gráfico do Fluxo de caixa.        |
| `espessuraLinha`  | 2 dp   | Linhas do gráfico e anel de foco.                              |
| `campoLinhaRecuo` | 16 dp  | Recuo do texto digitado no campo de linha inferior.            |

## 3. Cores: o que já existe e basta

Todas vêm de `deriveTokens(marca, modo)`. Nome do tema (token) e o papel no Pix:

| Token               | Papel no Pix                                                                              |
| ------------------- | ----------------------------------------------------------------------------------------- |
| `bg-app`            | Fundo de toda tela.                                                                       |
| `bg-app-end`        | Fundo de chip, botão desabilitado e etiqueta no tema escuro (já é a `superficie` do app). |
| `bg-surface`        | Fundo de cartão, busca, aviso neutro e chip no tema claro.                                |
| `brand-fill`        | Botão principal, chip ativo, etiqueta, botão Início, cabeçalho da conta.                  |
| `content-on-brand`  | Texto e ícone sobre `brand-fill`. AA garantido pelo tema.                                 |
| `brand-primary`     | Foco, interruptor ligado, dia selecionado do gráfico, borda de `brand-fill` no escuro.    |
| `brand-strong`      | Segunda linha do gráfico (Saídas).                                                        |
| `content-primary`   | Título, texto, primeira linha do gráfico.                                                 |
| `content-secondary` | Texto de apoio e rótulo do eixo no tema claro.                                            |
| `content-muted`     | Texto de apoio no tema escuro.                                                            |
| `content-danger`    | Texto de erro.                                                                            |
| `line-subtle`       | Separador, guia do gráfico, borda de cartão (decorativo).                                 |
| `line-focus`        | Anel de foco e borda de campo em foco.                                                    |

O app já escolhe `detalhe` (apoio) e `linha` por tema; os componentes novos usam as mesmas escolhas: `detalhe` = `content-secondary` (claro) e `content-muted` (escuro).

## 4. Tokens de cor novos a pedir ao pacote `tema`

O comprovante e os avisos precisam de cores de estado que `@ib/tema` ainda não tem. Quem implementa é o dev do pacote `tema`.

| Token novo          | Claro e escuro                                                                                                    | Critério de aceite (AA)                                                                        |
| ------------------- | ----------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `content-success`   | Verde de estado, não da marca. Semente sugerida: matiz 145 em OKLCH, ajustada como o `DANGER` (`ensureContrast`). | 4,5:1 sobre `bg-app`, `bg-surface`, `bg-app-end` e sobre `bg-success-subtle`, nos dois temas.  |
| `bg-success-subtle` | `content-success` a 12% (claro) ou 15% (escuro) sobre o fundo.                                                    | Texto `content-primary` sobre ele com 4,5:1 nos dois temas.                                    |
| `bg-danger-subtle`  | `content-danger` a 12% (claro) ou 15% (escuro) sobre o fundo.                                                     | `content-primary` sobre ele com 4,5:1 e `content-danger` (só o ícone) com 3:1, nos dois temas. |

Não pedimos cor de informação. O aviso informativo do protótipo é azul claro; na marca neutra ele vira `bg-surface` com texto `content-primary` (ver [AvisoInformativo](app-aviso-informativo.md)).

## 5. Regras de tema que os componentes seguem

1. **Sombra não existe no tema escuro.** Onde o protótipo usa sombra (cartão de atalho, cartão de chave, cartão de aprovações), o tema claro usa sombra (`u` de deslocamento, `3u` de desfoque, cor `brand-primary-subtle`) e o escuro usa borda de 1 dp hairline em `line-subtle`.
2. **`brand-fill` não é ajustado pelo tema** (é a cor exata que o banco escolheu). Com a marca neutra no tema escuro ele fica `#181818` sobre `bg-app` `#121212`, quase 1:1. Por isso, no tema escuro, todo elemento com `brand-fill` que precisa ser visto contra a página (botão principal, chip ativo, etiqueta, botão Início, cabeçalho) leva borda de 1 dp hairline em `brand-primary`.
3. **Estado que só a forma mostra usa `brand-primary`**, não `brand-fill`. É o caso do interruptor ligado: o tema garante 4,5:1 de `brand-primary` contra o fundo.
4. **`content-danger` só sobre `bg-app` ou sobre `bg-danger-subtle`.** No tema escuro, sobre `bg-app-end` ele cai para cerca de 3,9:1, abaixo do AA de texto normal.
5. **Cor nunca é a única informação.** Entradas e saídas têm seta (↙, ↗) e texto; estado de erro tem ícone e texto; item selecionado tem rótulo e peso.

## 6. Estilos de texto

| Estilo        | Tamanho e peso | Token de cor      | Onde                                                                           |
| ------------- | -------------- | ----------------- | ------------------------------------------------------------------------------ |
| `tituloTela`  | 20 dp, 600     | `content-primary` | "Pix", "Transferir" (título centralizado com ícone) e "Você também pode usar". |
| `titulo`      | 20 dp, 600     | `content-primary` | Título de bloco ("Enviar Pix", "Fluxo de caixa Pix").                          |
| `forte`       | 16 dp, 600     | `content-primary` | Rótulo de campo, nome do contato, tipo da chave.                               |
| `texto`       | 16 dp, 400     | `content-primary` | Corpo, valor digitado.                                                         |
| `detalhe`     | 14 dp, 400, 20 | `detalhe`         | Apoio, ajuda, rótulo do atalho, rótulo do eixo.                                |
| `valorGrande` | 24 dp, 700     | `content-primary` | Valor do comprovante. O saldo do cabeçalho usa `saldo`.                        |
| `erro`        | 14 dp, 400     | `content-danger`  | Mensagem de erro, sempre com ícone.                                            |

`tituloTela` e `titulo` têm o mesmo tamanho e a mesma cor; a diferença é o lugar (barra de título ou fim de bloco). O protótipo pinta o título de tela de azul-marinho, a cor da marca dele; no tema claro, `content-primary` já vem da cor secundária da marca, então o destaque continua sendo da marca do banco. Não se usa `brand-secondary` em texto: com a marca neutra, no tema escuro, ele vira o cinza `#959595` e deixaria o título mais fraco que o corpo do texto.

## 7. Valor oculto

- **Texto:** `R$ ••••••` (seis pontos médios), o que `apps/app/src/ui/valor.ts` já faz. O protótipo usa `R$ *****` e o web usa `R$ •••`: o asterisco é lido pelo leitor de tela como "asterisco", então não vale no app.
- **Leitor de tela:** o elemento lê "valor oculto", nunca os pontos.
- **Gráfico:** com valores ocultos, a área das linhas é trocada por uma mensagem ("Valores ocultos") da mesma altura, para a tela não pular.
- **Regra de produto:** o comprovante e o texto compartilhado seguem o que o PO decidir (pergunta em [pix-app.md](../pix-app.md#perguntas-ao-po-e-ao-pm)).

## 8. Contrastes da marca neutra do app

Marca `#181818` (primária e secundária), como em `apps/app/src/ui/tema.ts`. Cálculo manual a partir de `deriveTokens`; a fonte final é a ferramenta de contraste do pacote `tema`, e o QA confere no aparelho.

| Par (frente sobre fundo)                           | Claro     | Escuro | Exigência                             |
| -------------------------------------------------- | --------- | ------ | ------------------------------------- |
| `content-primary` sobre `bg-app`                   | 17,8:1    | 18,7:1 | 4,5:1 (texto)                         |
| `content-secondary` sobre `bg-app`                 | 7,1:1     | 10,7:1 | 4,5:1 (texto)                         |
| `content-muted` sobre `bg-app`                     | 5,5:1     | 6,2:1  | 4,5:1 (texto)                         |
| `content-muted` sobre `bg-surface` ou `bg-app-end` | 5,0:1     | 4,5:1  | 4,5:1 (texto)                         |
| `content-on-brand` sobre `brand-fill`              | 17,8:1    | 17,8:1 | 4,5:1 (texto)                         |
| `content-danger` sobre `bg-app`                    | AA (tema) | 5,4:1  | 4,5:1 (texto)                         |
| `content-danger` sobre `bg-app-end`                | AA (tema) | 3,9:1  | 4,5:1: não cumpre                     |
| `brand-primary` e `line-focus` sobre `bg-app`      | 17,8:1    | 6,2:1  | 3:1 (foco, controle)                  |
| `brand-strong` (linha Saídas) sobre `bg-app`       | 4,3:1     | 4,4:1  | 3:1 (gráfico)                         |
| `brand-strong` sobre `bg-surface` ou `bg-app-end`  | 3,9:1     | 3,2:1  | 3:1 (gráfico)                         |
| `brand-fill` sobre `bg-app`                        | 17,8:1    | 1,05:1 | 3:1: cumpre só com a borda da regra 2 |
| `line-subtle` sobre `bg-app`                       | 1,3:1     | 2,4:1  | decorativo, não carrega informação    |

Com outra marca, os pares `content-*`, `brand-primary` e `line-focus` continuam garantidos pelo tema. Os que dependem do `brand-fill` (cabeçalho, botão principal, chip ativo) devem ser conferidos no QA com cada marca de teste.
