# CartaoAtalho: variantes `icone` e `opcao`

**App · Design System · Especificado pelo Design em 18/12/2026 · Implementa: front-mobile, em cartão próprio**

**Origem:** `1 Painel Pix.png` (faixa de atalhos) e `2 Transferir escolha e contatos.png` (Pix, TEF, TED). **Estende:** `CartaoAtalho` e `FaixaAtalhos` de `apps/app/src/ui/CartaoAtalho.tsx`.

## Para que serve

O cartão de atalho que existe no app é o da Home (ícone no alto, rótulo embaixo, dentro de um cartão de 90 dp). O Pix usa mais dois desenhos do mesmo conceito. Em vez de componentes novos, o `CartaoAtalho` ganha a propriedade `variante`.

| Variante             | Onde                                | Desenho                                                                                                               |
| -------------------- | ----------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `cartao` (já existe) | Home                                | Cartão 90 × 90 dp, ícone no alto à esquerda, rótulo embaixo à esquerda, dentro do cartão.                             |
| `icone` (nova)       | Faixa do painel Pix                 | Cartão de 60 × 60 dp só com o ícone (32 dp) centralizado. O rótulo fica **fora**, abaixo, centralizado, até 2 linhas. |
| `opcao` (nova)       | Escolha Pix, TEF, TED em Transferir | Cartão de largura igual (3 colunas, sem rolagem), 88 dp de altura, ícone (24 dp) e rótulo centralizados dentro.       |

## Anatomia e medidas

**`icone`**

- Cartão: 60 × 60 dp (`iconeAtalho`), raio 8 dp, fundo `bg-app` no claro e `bg-app-end` no escuro, elevação (regra 1 de [app-tokens-pix.md](app-tokens-pix.md#5-regras-de-tema-que-os-componentes-seguem)).
- Rótulo: `detalhe`, 14 dp, centralizado, 4 dp abaixo do cartão, largura máxima 80 dp, até 2 linhas (por exemplo "Pix automático").
- Passo na faixa: 88 dp (`passoAtalho`). Margem inicial 20 dp.
- A faixa rola na horizontal. O último atalho visível fica **cortado na borda direita** de propósito: é a dica de que há mais. Com 5 atalhos em 390 dp o quinto aparece cortado, como no protótipo.
- A coluna inteira (cartão mais rótulo) é o alvo de toque: 88 × cerca de 90 dp.

**`opcao`**

- Três cartões na mesma linha, `flex: 1`, espaço de 24 dp entre eles, margem lateral 20 dp. Em 402 dp (largura do protótipo) cada cartão tem cerca de 105 dp; em 360 dp, cerca de 90 dp.
- Ícone 24 dp em `content-primary`; rótulo `detalhe` 14 dp, 8 dp abaixo.

## Estados

| Estado             | Desenho                                                                       |
| ------------------ | ----------------------------------------------------------------------------- |
| Normal             | Como acima.                                                                   |
| Pressionado        | Opacidade 75% (já é o padrão do app).                                         |
| Foco               | Anel de 2 dp em `line-focus`, a 2 dp do cartão (teclado externo e navegador). |
| Desabilitado       | Não existe. Atalho indisponível mostra "Em breve" ao tocar (ver Q6 no E06).   |
| Carregando e vazio | Não se aplicam: os atalhos são fixos.                                         |

## Tokens

Cartão `bg-app` (claro) / `bg-app-end` (escuro); borda hairline `line-subtle` (escuro) ou sombra `brand-primary-subtle` (claro); ícone e rótulo `content-primary` e `detalhe`.

## Acessibilidade

- `accessibilityRole="button"` e `accessibilityLabel` com o rótulo completo ("Pix automático"), nunca só o ícone.
- Na faixa, o leitor de tela anuncia "N de 5" (posição) e o fim da lista é navegável por deslize.
- Ordem de leitura: da esquerda para a direita.
- Área de toque ≥ 44 dp nos dois lados.

## Exemplo de uso

```tsx
<FaixaAtalhos>
  <CartaoAtalho variante="icone" icone={<Icone nome="enviar" />} rotulo="Enviar" aoTocar={...} />
  <CartaoAtalho variante="icone" icone={<Icone nome="pix-automatico" />} rotulo="Pix automático" aoTocar={...} />
</FaixaAtalhos>

<CartaoAtalho variante="opcao" icone={<Icone nome="pix" />} rotulo="Pix" aoTocar={...} />
```
