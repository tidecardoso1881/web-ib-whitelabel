# CampoBusca

**App · Design System · Especificado pelo Design em 18/12/2026 · Implementa: front-mobile, em cartão próprio**

**Origem:** `1 Painel Pix.png` ("Buscar favorecido") e `2 Transferir escolha e contatos.png` ("Favorecido (Nome, CPF/CNPJ, Chave Pix)"). **Hoje:** é o `Campo` com o estilo `chip`, sem lupa e com rótulo visível em cima.

## Para que serve

Busca de favorecido por nome, CPF/CNPJ ou chave Pix. Pílula preenchida com a lupa à direita, no painel e em Transferir.

## Anatomia e medidas

- Altura mínima 44 dp (`alvo`), raio de pílula (22 dp), padding horizontal 16 dp.
- Fundo `bg-surface` (claro) / `bg-app-end` (escuro).
- Borda hairline em `detalhe`. O protótipo não tem borda, mas o cinza claro sobre o branco tem contraste de cerca de 1,1:1 com a página e o campo precisaria ser reconhecido só pela lupa; a borda garante 3:1 para o limite do componente.
- Texto digitado `texto` 16 dp. Placeholder em `detalhe`.
- Lupa 24 dp à direita, 16 dp da borda. Vira botão "Limpar busca" (`limpar`, 24 dp) quando há texto, no mesmo lugar.
- Rótulo: **não** aparece como texto; fica no `accessibilityLabel` ("Buscar favorecido"). No painel, o título "Enviar Pix" acima do campo serve de rótulo visual.

## Variantes

| Variante   | Placeholder                                  | Onde        |
| ---------- | -------------------------------------------- | ----------- |
| `painel`   | "Buscar favorecido"                          | Painel Pix  |
| `completa` | "Favorecido (Nome, CPF/CNPJ, Chave Pix)"     | Transferir  |

O texto da variante `completa` é longo: em 360 dp ele corta no fim com reticências; o `accessibilityLabel` fica completo.

## Estados

| Estado        | Desenho                                                                                                            |
| ------------- | ------------------------------------------------------------------------------------------------------------------ |
| Normal        | Como acima.                                                                                                        |
| Foco          | Borda de 2 dp em `line-focus` (mesmo padrão de `Campo`).                                                           |
| Preenchido    | Lupa vira "Limpar busca". Com 2 letras ou mais aparece a lista de resultados logo abaixo.                          |
| Carregando    | Resultado ainda não chegou: três linhas de esqueleto (`bg-surface`) no lugar da lista.                             |
| Vazio         | Busca sem resultado: texto "Nenhum favorecido encontrado." em `detalhe`, sem ícone de erro.                        |
| Erro          | Busca falhou: aviso `erro` com "Não foi possível buscar. Tente de novo." e botão secundário "Tentar de novo".       |
| Desabilitado  | Não existe.                                                                                                        |

## Tokens

`bg-surface`, `bg-app-end`, `detalhe`, `content-primary`, `line-focus`, `content-danger`.

## Acessibilidade

- `accessibilityRole="search"`, `accessibilityLabel="Buscar favorecido"`.
- O resultado é anunciado por região ativa: "3 favorecidos encontrados" ou "Nenhum favorecido encontrado".
- Teclado: tipo `default`, retorno "Buscar". A lista não pode ficar atrás do teclado (a tela rola).
- Contraste do placeholder: 4,5:1 sobre o fundo do campo nos dois temas (`detalhe` garante).

## Exemplo de uso

```tsx
<CampoBusca variante="painel" valor={busca} aoMudar={setBusca} />
```
