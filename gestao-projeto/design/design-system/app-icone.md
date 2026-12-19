# Icone

**App · Design System · Especificado pelo Design em 18/12/2026 · Implementa: front-mobile, em cartão próprio**

**Origem:** todos os PNG de `.figma-cache/app/pix/png/`. **Telas:** Painel, Transferir, Pix por chave, Copia e cola, comprovante.

## Para que serve

Hoje os ícones do app são caracteres de texto (`❖`, `⇄`, `▥`, `↗`, `⧉`, `☰`, `›`). Cada aparelho desenha o caractere de um jeito, o tamanho e a espessura não são controlados e o leitor de tela lê o nome do caractere ("estrela preta de quatro pontas"). O Pix usa os ícones da tabela abaixo; eles precisam de um componente único.

## Anatomia

- **Grade:** 24 × 24 dp, traço de 2 dp, pontas e cantos arredondados, sem preenchimento (exceto o símbolo do Pix e o ponto de notificação).
- **Tamanhos:** `16` (dentro de texto e de etiqueta), `20` (dentro de botão e de etiqueta com texto grande), `24` (padrão), `32` (atalho do painel dentro do cartão de 60 dp).
- **Cor:** herda do texto em que está. O componente recebe um token (`content-primary`, `content-on-brand`, `detalhe`, `brand-primary`), nunca um valor de cor.
- **Fonte dos desenhos:** SVG, um por ícone, na mesma grade. A biblioteca que desenha SVG no app é decisão do dev (dependência nova pede cartão).

## Ícones do Pix

| Nome                    | Onde aparece                                  | Observação                                                                                                                 |
| ----------------------- | --------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `voltar`                | Barra de título de todas as telas             | Seta para a esquerda.                                                                                                      |
| `seta-direita`          | Linhas, contatos, cartão de aprovações        | Dentro de círculo de 40 dp (`iconeRedondo`) quando é botão.                                                                |
| `enviar`                | Atalho Enviar; Saídas                         | Seta ↗.                                                                                                                    |
| `receber`               | Atalho Receber; Entradas                      | Seta ↙.                                                                                                                    |
| `pix-automatico`        | Atalho Pix automático                         | Duas setas em ciclo.                                                                                                       |
| `chave`                 | Atalho Chaves                                 | Chave.                                                                                                                     |
| `limites`               | Atalho Limites                                | Controles deslizantes.                                                                                                     |
| `pix`                   | Opção Pix; título "Pix"; comprovante          | Símbolo oficial do Pix. Usar o arquivo do manual de marca do Pix do Banco Central, sem redesenhar. Não é a marca do banco. |
| `transferir`            | Título "Transferir"; opção TEF                | Duas setas opostas ⇄.                                                                                                      |
| `banco`                 | Opção TED; "Agência e conta"                  | Fachada de banco.                                                                                                          |
| `busca`                 | Campo de busca                                | Lupa.                                                                                                                      |
| `limpar`                | Campo de busca preenchido                     | "X" simples.                                                                                                               |
| `copiar`                | Cartão de chave; identificador do comprovante | Dois retângulos.                                                                                                           |
| `compartilhar`          | Cartão de chave                               | Três pontos ligados.                                                                                                       |
| `informacao`            | Aviso informativo                             | "i" em círculo.                                                                                                            |
| `aprovado`              | Cartão de aprovações                          | Visto em círculo.                                                                                                          |
| `olho` e `olho-cortado` | Saldo do cabeçalho                            | Par: valor visível e valor oculto.                                                                                         |
| `calendario`            | Campo de data                                 | Calendário com argolas.                                                                                                    |
| `qr-code`               | "Ler QR Code"                                 | Quadrados de canto.                                                                                                        |
| `copia-e-cola`          | "Pix copia e cola"                            | Documento com dobra.                                                                                                       |
| `casa`                  | Botão Início                                  | Casa.                                                                                                                      |
| `sucesso`               | Banner de comprovante                         | Visto ou símbolo do Pix, conforme a decisão do PO.                                                                         |

O cabeçalho da conta usa também `sino` (com ponto de contagem) e `trocar-conta`. São da base do app, não do Pix, e entram no mesmo componente.

## Estados

Ícone não tem estado próprio. Ele acompanha o componente que o contém: desabilitado usa a cor de `detalhe`; erro troca por `informacao` na cor `content-danger`.

## Tokens

`content-primary`, `content-on-brand`, `content-secondary`/`content-muted` (`detalhe`), `brand-primary`, `content-danger`, `content-success`.

## Acessibilidade

- Ícone sozinho no botão: o botão tem `accessibilityLabel` (ver cada componente) e o ícone é escondido do leitor de tela.
- Ícone ao lado de texto: decorativo, escondido do leitor de tela.
- Ícone que muda o sentido (↙ Entradas, ↗ Saídas) sempre vem com o texto "Entradas" ou "Saídas".
- Área de toque: o ícone não define a área. O botão que o envolve tem 44 × 44 dp ou mais.

## Exemplo de uso

```tsx
<Icone nome="copiar" tamanho={24} cor="content-primary" />
```
