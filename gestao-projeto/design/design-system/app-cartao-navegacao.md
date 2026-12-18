# CartaoNavegacao

**App · Design System · Especificado pelo Design em 18/12/2026 · Implementa: front-mobile, em cartão próprio**

**Origem:** `1 Painel Pix.png` (cartão "Aprovações") e `home/02-1-Home-Início-7001_7317.png` (cartões "Aprovações" e "Ajuda"). **Hoje:** o painel usa a `LinhaLista` dentro de uma caixa com borda, sem ícone, sem sombra e sem seta redonda.

## Para que serve

Cartão que resume uma área e leva a ela. No Pix: "Aprovações" (pendentes na categoria Pix). Na Home: "Aprovações" e "Ajuda". O mesmo componente serve aos dois.

## Anatomia e medidas

- Largura total (margens de 20 dp), altura mínima 72 dp, raio 8 dp, padding 16 dp, elevação (sombra no claro, borda `line-subtle` no escuro).
- Ícone de 24 dp à esquerda (`aprovado`, ou o ícone da área), 16 dp de distância do texto.
- Título em `forte` 16 dp e descrição em `detalhe` 14 dp (até 2 linhas).
- Seta: círculo de 40 dp (`iconeRedondo`) à direita, fundo `bg-surface` (claro) ou `bg-app-end` (escuro), `seta-direita` de 24 dp.
- O cartão inteiro é o botão (área de toque de 72 dp por largura total).

## Estados

| Estado         | Desenho                                                                                                         |
| -------------- | --------------------------------------------------------------------------------------------------------------- |
| Normal         | Como acima.                                                                                                     |
| Pressionado    | Opacidade 75%.                                                                                                  |
| Foco           | Anel de 2 dp em `line-focus`, por fora do cartão.                                                               |
| Singular e plural | "Você tem 1 aprovação pendente na categoria Pix" e "Você tem 16 aprovações pendentes na categoria Pix".      |
| Zero           | "Nenhuma aprovação pendente na categoria Pix". O cartão continua tocável. (Texto proposto; o PO confirma.)       |
| Carregando     | Esqueleto de título e descrição, sem ícone nem seta.                                                            |
| Erro           | Descrição "Não foi possível carregar as aprovações." e o cartão continua tocável.                               |
| Indisponível no app | "Em breve" na descrição, sem contagem, até a área de Aprovações existir no app (Q6 do E06).                |

## Tokens

`bg-app`, `bg-app-end`, `bg-surface`, `line-subtle`, `brand-primary-subtle` (sombra), `content-primary`, `detalhe`, `line-focus`.

## Acessibilidade

- `accessibilityRole="button"`, rótulo "Aprovações. Você tem 16 aprovações pendentes na categoria Pix." (título e descrição juntos).
- Ícone e círculo da seta escondidos do leitor de tela.
- O número é parte do texto; não depende de cor nem de ponto de contagem.
- Contraste: 4,5:1 nos textos e 3:1 nos ícones, nos dois temas.

## Exemplo de uso

```tsx
<CartaoNavegacao
  icone={<Icone nome="aprovado" />}
  titulo="Aprovações"
  descricao="Você tem 16 aprovações pendentes na categoria Pix"
  aoTocar={abrirAprovacoes}
/>
```
