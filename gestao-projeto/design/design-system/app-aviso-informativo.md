# AvisoInformativo

**App · Design System · Especificado pelo Design em 18/12/2026 · Implementa: front-mobile, em cartão próprio**

**Origem:** `2 Transferir escolha e contatos.png` (aviso sobre contatos recorrentes), `comprovantes/png/Comprovante Pix.png` (banner "Pix realizado com sucesso"). **Hoje:** o app usa um `Text` com borda (`[s.detalhe, s.resumo]`) e `Text` com `accessibilityRole="alert"` para erros.

## Para que serve

Mensagem em bloco, com ícone, dentro da tela: explicar (informação), confirmar (sucesso) ou avisar de uma falha com ação (erro). Erro de um campo não usa este componente: usa a linha de erro do [Campo](app-campo-linha.md).

## Anatomia e medidas

- Bloco de largura total (margens de 20 dp), raio 8 dp, padding 12 dp na vertical e 16 dp na horizontal.
- Ícone de 24 dp à esquerda, alinhado ao topo do texto; 12 dp entre ícone e texto.
- Título opcional em `forte` 16 dp; texto em `detalhe` 14 dp (linha de 20 dp) na variante `info`, em `texto` 16 dp nas demais.
- Ação opcional: botão de texto ("Tentar de novo") alinhado à direita embaixo do texto, 44 dp de altura.

## Variantes

| Variante  | Fundo                                       | Ícone (cor)                                           | Texto             | Uso                                                                            |
| --------- | ------------------------------------------- | ----------------------------------------------------- | ----------------- | ------------------------------------------------------------------------------ |
| `info`    | `bg-surface` (claro), `bg-app-end` (escuro) | `informacao` (`content-secondary` ou `content-muted`) | `content-primary` | "Estes são os contatos para quem você faz transferências com mais frequência." |
| `sucesso` | `bg-success-subtle`                         | `sucesso` (`content-success`)                         | `content-primary` | "Pix realizado com sucesso" no comprovante.                                    |
| `erro`    | `bg-danger-subtle`                          | `informacao` (`content-danger`)                       | `content-primary` | "Não foi possível carregar o painel." com "Tentar de novo".                    |

O aviso informativo do protótipo é azul claro. Na marca neutra ele vira `bg-surface`: a marca do banco não pode puxar uma cor de estado. `sucesso` e `erro` dependem dos tokens novos de [app-tokens-pix.md](app-tokens-pix.md#4-tokens-de-cor-novos-a-pedir-ao-pacote-tema); até eles existirem, o front-mobile usa `bg-surface` com o ícone na cor do estado.

## Estados

| Estado      | Desenho                                                                                 |
| ----------- | --------------------------------------------------------------------------------------- |
| Normal      | Como acima.                                                                             |
| Com ação    | Botão de texto embaixo. Pressionado: opacidade 75%. Foco: anel de 2 dp em `line-focus`. |
| Carregando  | Não se aplica (o aviso aparece depois do resultado).                                    |
| Dispensável | Não existe nesta versão: o aviso some quando a causa some.                              |

## Tokens

`bg-surface`, `bg-app-end`, `bg-success-subtle`, `bg-danger-subtle`, `content-primary`, `content-secondary`/`content-muted`, `content-success`, `content-danger`, `line-focus`.

## Acessibilidade

- `info`: leitura normal, na ordem da tela.
- `sucesso`: região ativa educada (`accessibilityLiveRegion="polite"`), anunciada quando a tela de comprovante abre.
- `erro`: `accessibilityRole="alert"`, anunciada ao aparecer. Ação com `accessibilityLabel` completo ("Tentar carregar o painel de novo").
- O texto sempre diz o estado em palavras; o ícone e a cor são reforço.
- Contraste do texto sobre o fundo do aviso: 4,5:1 (`content-primary` sobre qualquer `bg-*` do aviso).

## Exemplo de uso

```tsx
<AvisoInformativo texto="Estes são os contatos para quem você faz transferências com mais frequência." />
<AvisoInformativo variante="sucesso" titulo="Pix realizado com sucesso" />
<AvisoInformativo variante="erro" texto="Não foi possível carregar o painel." acao={{ rotulo: 'Tentar de novo', aoTocar: recarregar }} />
```
