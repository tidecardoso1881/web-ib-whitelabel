# BotaoInicio

**App · Design System · Especificado pelo Design em 18/12/2026 · Implementa: front-mobile, em cartão próprio**

**Origem:** o botão fixo que aparece no rodapé dos 4 PNG do Pix ("Início", com casa e seta). **Estende:** `BotaoAtalhos` de `apps/app/src/ui/BotaoAtalhos.tsx` (o botão "Atalhos" da Home).

## Para que serve

Voltar à Home de qualquer tela do Pix com um toque. É a mesma pílula flutuante da Home, que lá se chama "Atalhos". A família passa a ter duas variantes do mesmo componente.

| Variante              | Onde                | Conteúdo                                                |
| --------------------- | ------------------- | ------------------------------------------------------- |
| `atalhos` (já existe) | Home                | Ícone de menu e "Atalhos".                              |
| `inicio` (nova)       | Telas internas, Pix | Ícone `casa`, "Início" e seta `seta-direita` à direita. |

## Anatomia e medidas

- Pílula centralizada na horizontal, mínimo 104 × 64 dp, raio de pílula (`alvo`), fundo `brand-fill`.
- Ícone `casa` de 24 dp em cima e o texto "Início" (`detalhe`, 14 dp) embaixo, empilhados; seta de 24 dp à direita. Cor `content-on-brand`.
- Distância da borda inferior: 16 dp, **mais** a área segura do aparelho (a barra de gestos). O código atual usa 16 dp fixos.
- A tela reserva 88 dp no fim da rolagem (`areaComAtalhos`) para o botão não cobrir o último conteúdo. Quando o botão de ação da tela (por exemplo "Continuar") é o último item, ele fica acima do botão Início, como no PNG de copia e cola.
- Com o teclado aberto, o botão **some**, para não cobrir o campo; volta ao fechar o teclado.

## Estados

| Estado                          | Desenho                                                                                                                                                                                                            |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Normal                          | Como acima.                                                                                                                                                                                                        |
| Pressionado                     | Opacidade 75%.                                                                                                                                                                                                     |
| Foco                            | Anel de 2 dp em `line-focus`, a 2 dp da pílula.                                                                                                                                                                    |
| Tema escuro                     | Borda de 1 dp em `brand-primary` (regra 2 de [app-tokens-pix.md](app-tokens-pix.md#5-regras-de-tema-que-os-componentes-seguem)); sem a borda, a pílula `#181818` some contra o fundo `#121212` com a marca neutra. |
| Desabilitado, carregando, vazio | Não se aplicam. Durante uma confirmação em andamento ele continua ativo; o botão de ação da tela é que fica ocupado.                                                                                               |

## Tokens

`brand-fill`, `content-on-brand`, `brand-primary`, `line-focus`, `alvo`.

## Acessibilidade

- `accessibilityRole="button"`, `accessibilityLabel="Ir para o início"`.
- Último elemento na ordem de leitura, depois do conteúdo.
- Contraste: 4,5:1 do texto e dos ícones sobre `brand-fill` (garantido pelo tema); 3:1 do contorno contra o fundo no tema escuro (garantido pela borda).
- Área de toque: 104 × 64 dp, acima do mínimo.

## Exemplo de uso

```tsx
<BotaoAtalhos variante="inicio" aoTocar={() => router.dismissTo('/inicio')} />
```
