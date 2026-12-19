# GraficoFluxo

**App · Design System · Especificado pelo Design em 18/12/2026 · Implementa: front-mobile, em cartão próprio (F6.A8)**

**Origem:** `1 Painel Pix.png`, bloco "Fluxo de caixa Pix". **Hoje:** o painel desenha barras simples dentro do `CartaoResumo` (sem linhas, sem eixo de dias, sem dia selecionado). A versão do protótipo é outra.

## Para que serve

Mostrar, num período, as entradas e as saídas de Pix por dia, com o total do período e o detalhe de um dia escolhido.

## O que o protótipo mostra

De cima para baixo, dentro do bloco:

1. Título "Fluxo de caixa Pix" à esquerda e o **saldo do período** à direita, com o ícone ⇅ (entradas menos saídas).
2. Chips de período: "Últimos 7 dias" (selecionado), 15, 30 e 60 (reaproveita `ChipsPeriodo`).
3. **Linha do dia selecionado:** "Entradas: ↙ R$ …" e "Saídas: ↗ R$ …" daquele dia.
4. **Eixo de dias** em cima do gráfico (dd/mm), um por coluna; o dia selecionado em negrito.
5. **Duas linhas suaves** (entradas e saídas) com **uma guia vertical tracejada** por dia. No dia selecionado a guia é mais forte e cada linha tem um ponto.
6. **Totais do período** embaixo: "Entrada total ↙ R$ …" e "Saída total ↗ R$ …".

Os números do protótipo fecham: 325.227,80 − 173.108,79 = 152.119,01 (o saldo do título).

## Anatomia e medidas

- Área das linhas: 120 dp de altura (`alturaGrafico`), largura do conteúdo (350 dp em 390 dp).
- Eixo de dias em `detalhe` 14 dp. Rótulos por período: 7 dias mostram todos; 15, 30 e 60 mostram no máximo 7 rótulos igualmente espaçados (primeiro e último sempre incluídos). Cada rótulo tem pelo menos 44 dp de coluna.
- Linhas de 2 dp (`espessuraLinha`), curva suave que **não passa de zero para baixo** (sem cauda negativa), mesma escala nas duas.
- Guias verticais de 1 dp tracejadas (4 dp de traço, 4 dp de vazio) em `line-subtle`; a do dia selecionado tem 2 dp em `brand-primary`.
- Ponto do dia selecionado: 8 dp, com anel de 2 dp na cor de `bg-app` para separar da linha.
- **Entradas:** linha sólida em `content-primary`, ponto redondo. **Saídas:** linha tracejada (6 dp de traço, 4 dp de vazio) em `brand-strong`, ponto quadrado. As duas se distinguem por tracejado e por forma do ponto, não só por cor (o protótipo usa azul-escuro e roxo, que não existem na marca neutra).
- Contraste das linhas contra o fundo: `content-primary` 17,8:1 (claro) e 18,7:1 (escuro); `brand-strong` 4,3:1 (claro) e 4,4:1 (escuro). Os dois passam dos 3:1 pedidos a elementos gráficos.
- Dia selecionado inicial: o **último dia** (hoje). O protótipo mostra o primeiro dia (21/10) selecionado; isso parece um estado de exemplo e vai como pergunta ao PO.

## Interação

- Tocar no gráfico (em qualquer ponto) ou no rótulo do dia seleciona o dia mais próximo. Arrastar o dedo percorre os dias.
- Trocar o período mantém o dia selecionado se ele ainda existe; senão volta ao último.
- Cada coluna de dia tem área de toque de pelo menos 44 dp de largura (por isso o limite de 7 rótulos).

## Estados

| Estado                  | Desenho                                                                                                                                            |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Normal                  | Como acima.                                                                                                                                        |
| Carregando              | Esqueleto: título, bloco de chips, retângulo de 120 dp em `bg-surface` e os dois totais como barras curtas. Sem linhas.                            |
| Vazio                   | Período sem movimentos: o retângulo de 120 dp mostra "Sem movimentações nos últimos N dias" em `detalhe`; totais `R$ 0,00`; sem linhas, sem ponto. |
| Erro                    | [AvisoInformativo](app-aviso-informativo.md) `erro`, "Não foi possível carregar o fluxo de caixa.", com "Tentar de novo". Os chips continuam.      |
| Valores ocultos         | O retângulo de 120 dp mostra "Valores ocultos" no lugar das linhas, e todos os valores viram `R$ ••••••`. O eixo de dias continua.                 |
| Um só dia com movimento | A linha vira um ponto isolado por série; não desenhar curva entre pontos que não existem.                                                          |
| Foco                    | Anel de 2 dp em `line-focus` em volta do gráfico quando ele recebe o foco do leitor de tela ou do teclado.                                         |

## Tokens

`content-primary`, `brand-strong`, `brand-primary`, `line-subtle`, `detalhe`, `bg-app`, `bg-surface`, `alturaGrafico`, `espessuraLinha`.

## Acessibilidade

- O gráfico não é lido ponto a ponto. Ele é um elemento **ajustável**: `accessibilityRole="adjustable"`, com o valor do dia selecionado como texto ("21 de outubro: entradas R$ 35.632,26, saídas R$ 27.257,63"). Deslizar para cima ou para baixo muda o dia (`accessibilityActions` incrementar e decrementar).
- O resumo do período vem antes: "Fluxo de caixa Pix, últimos 7 dias. Entrada total R$ 325.227,80, saída total R$ 173.108,79, saldo R$ 152.119,01."
- Com valores ocultos, o leitor lê "valores ocultos" e não os números.
- Entradas e saídas sempre têm o texto ao lado dos ícones ↙ e ↗.
- O dado do gráfico também existe como texto (linha do dia selecionado e totais): quem não vê o desenho tem a mesma informação.
- Movimento reduzido: sem animação de desenho das linhas.

## Dependência técnica

Desenhar linhas e curvas pede uma biblioteca de SVG no app. É decisão do dev, em cartão próprio (dependência nova não entra neste cartão).

## Exemplo de uso

```tsx
<GraficoFluxo
  dias={dias} // [{ data, entradas, saidas }]
  selecionado={diaSelecionado}
  aoSelecionar={setDiaSelecionado}
  oculto={oculto}
/>
```
