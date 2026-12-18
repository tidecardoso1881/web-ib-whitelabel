# Etiqueta

**App · Design System · Especificado pelo Design em 18/12/2026 · Implementa: front-mobile, em cartão próprio**

**Origem:** `2 Transferir escolha e contatos.png` (etiquetas Pix, TEF e TED nos contatos recorrentes). **Hoje:** o app escreve o tipo como `subtitulo` de texto simples.

## Para que serve

Marcar o tipo de uma transferência (Pix, TEF, TED) ao lado do nome do contato e, depois, estados curtos como "Portabilidade em andamento". É informação, não botão.

## Anatomia e medidas

- Altura 24 dp, raio 4 dp (`raioPequeno`), padding horizontal 8 dp.
- Texto 14 dp, peso 600, uma linha, sem quebra.
- Ícone opcional de 16 dp antes do texto, 4 dp de distância.

## Variantes

| Variante      | Desenho                                                                          | Uso                                                  |
| ------------- | -------------------------------------------------------------------------------- | ---------------------------------------------------- |
| `preenchida`  | Fundo `brand-fill`, texto `content-on-brand`.                                    | Tipo da transferência: Pix, TEF, TED.                |
| `contorno`    | Fundo transparente, borda de 1 dp em `content-primary`, texto `content-primary`. | Estados: "Portabilidade em andamento", "Agendado".   |

Pix, TEF e TED usam a **mesma** cor: o texto é o que diferencia. Não existe cor por tipo.

## Estados

Etiqueta não tem pressionado, foco nem desabilitado. Quando a linha inteira é um botão, a etiqueta acompanha a linha. No tema escuro a `preenchida` leva a borda de 1 dp em `brand-primary` (regra 2 de [app-tokens-pix.md](app-tokens-pix.md#5-regras-de-tema-que-os-componentes-seguem)). Texto muito longo é cortado com reticências; as etiquetas do Pix cabem em 80 dp.

## Tokens

`brand-fill`, `content-on-brand`, `brand-primary` (borda no escuro), `content-primary`, `raioPequeno`.

## Acessibilidade

- Não é um elemento separado para o leitor de tela: o texto entra no nome da linha ("Larissa, Pix").
- Contraste do texto: 4,5:1 sobre o fundo da etiqueta (o tema garante `content-on-brand` sobre `brand-fill`).
- Tamanho de fonte do sistema em 200%: a etiqueta cresce na altura e continua em uma linha.

## Exemplo de uso

```tsx
<Etiqueta texto="Pix" />
<Etiqueta variante="contorno" texto="Portabilidade em andamento" />
```
