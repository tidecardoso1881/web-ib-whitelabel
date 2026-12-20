# BarraTitulo

**App · Design System · Especificado pelo Design em 18/12/2026 · Implementa: front-mobile, em cartão próprio**

**Origem:** os 4 PNG do Pix. Todos têm, logo abaixo do cabeçalho da conta, uma barra com a seta de voltar à esquerda e o título da tela ao centro, com ícone ("Pix", "Transferir"). **Hoje:** cada tela escreve um `Text` de título e não há seta de voltar no corpo da tela.

## Para que serve

Dizer onde o usuário está e permitir voltar um passo. Aparece em toda tela interna do Pix, abaixo do cabeçalho da conta.

## Anatomia e medidas

- Altura 56 dp, margens de 20 dp, 24 dp de espaço abaixo até o primeiro bloco.
- **Voltar:** botão de 44 × 44 dp à esquerda, com `voltar` de 24 dp em `content-primary`.
- **Título:** centralizado **na tela** (não no espaço que sobra ao lado do botão), `tituloTela` (20 dp, 600), uma linha, com o ícone da área (24 dp) 8 dp antes do texto. Título longo termina em reticências.
- O espaço à direita fica vazio (44 dp reservados para o título continuar centrado).

## Variantes

| Variante           | Uso                                                         |
| ------------------ | ----------------------------------------------------------- |
| Com ícone          | "Pix" e "Transferir", como nos protótipos.                  |
| Sem ícone          | Subtelas ("Comprovante de transferência", "Minhas chaves"). |
| Com ação à direita | Não existe nos protótipos. Fica para quando uma tela pedir. |

## Estados

| Estado                                | Desenho                                                                                        |
| ------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Normal                                | Como acima.                                                                                    |
| Voltar pressionado                    | Opacidade 75%.                                                                                 |
| Voltar com foco                       | Anel de 2 dp em `line-focus` em volta dos 44 × 44 dp.                                          |
| Sem histórico                         | Primeira tela da pilha (chegou por atalho): a seta leva à Home, não some.                      |
| Em operação (confirmando um envio)    | A seta continua ativa; sair pede confirmação só se a operação puder ser perdida (regra do PO). |
| Carregando, vazio, erro, desabilitado | Não se aplicam.                                                                                |

## Tokens

`tituloTela`, `content-primary`, `line-focus`, `alvo`, `margem`.

## Acessibilidade

- O título é um cabeçalho (`accessibilityRole="header"`) e é o primeiro elemento anunciado ao abrir a tela.
- Voltar: `accessibilityRole="button"`, `accessibilityLabel="Voltar"`.
- Gesto de voltar do sistema faz a mesma coisa que o botão.
- Contraste: `content-primary` sobre `bg-app` tem 4,5:1 nos dois temas (garantido pelo tema); ícone de voltar 3:1.

## Exemplo de uso

```tsx
<BarraTitulo
  titulo="Transferir"
  icone={<Icone nome="transferir" />}
  aoVoltar={() => router.back()}
/>
```
