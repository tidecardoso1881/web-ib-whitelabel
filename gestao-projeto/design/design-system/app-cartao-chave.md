# CartaoChave

**App · Design System · Especificado pelo Design em 18/12/2026 · Implementa: front-mobile, em cartão próprio**

**Origem:** `1 Painel Pix.png`, bloco "Minhas chaves". **Hoje:** o painel monta o cartão na própria tela (`LinhaLista`-like com borda), sem barra de acento e sem componente.

## Para que serve

Mostrar uma chave Pix da conta com o tipo e o valor, e dois botões: copiar e compartilhar. Aparece no painel e, depois, na tela Minhas chaves (F6.A10).

## Anatomia e medidas

- Cartão de largura total (margens de 20 dp), raio 8 dp, altura mínima 64 dp, padding 16 dp, 16 dp entre cartões.
- **Barra de acento:** 4 dp (`faixaAcento`) na borda esquerda, altura total do cartão, cor `brand-fill`, cantos esquerdos arredondados como o cartão.
- **Texto:** tipo da chave em `forte` ("CNPJ", "E-mail", "Celular", "Chave aleatória"), valor em `detalhe` logo abaixo. Valor formatado: CNPJ `00.000.000/0001-00`, celular `(11) 90000-0000`. Chave longa (aleatória): corta no meio com reticências ("a1b2c3…9f0e").
- **Botões:** dois círculos de 40 dp (`iconeRedondo`) à direita, 12 dp entre eles, fundo `bg-surface` (claro) ou `bg-app-end` (escuro), ícones `copiar` e `compartilhar` de 24 dp em `content-primary`. Cada botão tem **área de toque de 44 × 44 dp** (o círculo visual tem 40).
- Elevação: sombra no claro, borda `line-subtle` no escuro.

## Estados

| Estado                     | Desenho                                                                                                                                                                                                                     |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Normal                     | Como acima.                                                                                                                                                                                                                 |
| Pressionado                | Botão com opacidade 75%.                                                                                                                                                                                                    |
| Foco                       | Anel de 2 dp em `line-focus` em volta do botão focado.                                                                                                                                                                      |
| Copiado                    | O ícone `copiar` vira `aprovado` por 2 segundos e aparece o aviso "Chave copiada" (região ativa, não cobre o botão Início).                                                                                                 |
| Compartilhar indisponível  | Aparelho sem compartilhamento: o botão copia o texto pronto e mostra "Chave copiada". Nunca fica sem resposta.                                                                                                              |
| Portabilidade em andamento | Etiqueta de contorno "Portabilidade em andamento" sob o valor. As ações seguem a regra do PO para F6.A10.                                                                                                                   |
| Carregando                 | Três cartões de esqueleto (`bg-surface`), sem barra de acento.                                                                                                                                                              |
| Vazio (nenhuma chave)      | Em vez dos cartões: título "Você ainda não tem chave Pix", frase "Para receber por Pix, cadastre uma chave." e botão primário "Cadastrar chave" (em F6.A10) ou aviso informativo sem botão (no painel, até F6.A10 existir). |
| Erro                       | Aviso de erro "Não foi possível carregar as chaves." com botão "Tentar de novo".                                                                                                                                            |
| Valores ocultos            | Chave não é valor em reais: aparece sempre. (Regra de produto do PO; o web também mostra.)                                                                                                                                  |

## Tokens

`bg-app` (claro) ou `bg-app-end` (escuro) no fundo do cartão, `brand-fill` na barra, `line-subtle`, `bg-surface`, `content-primary`, `detalhe`, `line-focus`.

## Acessibilidade

- O cartão é um grupo com `accessibilityLabel="Chave CNPJ, 00.000.000/0001-00"`. Chave aleatória lê só o tipo e os quatro últimos caracteres.
- Botões: "Copiar chave CNPJ" e "Compartilhar chave CNPJ" (o tipo faz parte do nome, porque há vários cartões iguais).
- "Chave copiada" é anunciado por região ativa (`accessibilityLiveRegion="polite"`).
- Contraste: 4,5:1 nos textos, 3:1 nos ícones, nos dois temas; a barra de acento é decorativa.

## Exemplo de uso

```tsx
<CartaoChave
  tipo="CNPJ"
  valor="00.000.000/0001-00"
  aoCopiar={copiar}
  aoCompartilhar={compartilhar}
/>
```
