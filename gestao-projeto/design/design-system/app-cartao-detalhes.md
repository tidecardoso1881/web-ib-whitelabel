# CartaoDetalhes e LinhaDetalhe (comprovante)

**App · Design System · Especificado pelo Design em 18/12/2026 · Implementa: front-mobile, em cartão próprio (F6.A4)**

**Origem:** `comprovantes/png/Comprovante Pix.png` (tela cheia) e `extrato/png/Comprovante de transferencia (sheet).png` (folha de baixo). O E06 do PM diz que nenhuma tela mostra o comprovante; esses dois PNG já o mostram. O Pix usa a versão em tela cheia, logo depois de enviar. A folha de baixo é a do Extrato (E05).

## Para que serve

Mostrar os dados de uma operação concluída, em grupos (Recebedor, Pagador, identificadores), de um jeito que dê para copiar, compartilhar e guardar.

## O que o PNG mostra (tela cheia)

1. Barra de título com `voltar` e "Comprovante de transferência".
2. Banner de sucesso ([AvisoInformativo](app-aviso-informativo.md) `sucesso`): "Pix realizado com sucesso".
3. "Valor R$ …" em `valorGrande` e "Realizado em dd/mm/aaaa, às hh:mm:ss".
4. **Cartão cinza** com dois grupos, **Recebedor** e **Pagador**, separados por linha pontilhada. Cada grupo: nome, documento, instituição, agência e conta.
5. No fim do cartão: Identificador, Número de controle, ID da transação (com `copiar`) e a data e hora de autenticação.
6. "Comentário" com a mensagem do Pix.
7. Rodapé com a marca do banco, a razão social e o CNPJ da instituição.
8. Botões: "Compartilhar" (principal), "Fazer novo Pix" (secundário, contorno) e "Fechar" (botão de texto sublinhado). O PNG diz "Fazer novo TED" porque foi tirado de um TED: no Pix é **"Fazer novo Pix"**.

## Anatomia e medidas

**CartaoDetalhes**

- Fundo `bg-surface` (claro) ou `bg-app-end` (escuro), raio 16 dp, padding 16 dp, largura total (margens 20 dp).
- Grupos separados por `linhaPontilhada` (1 dp, 4 dp de traço e 4 dp de vazio) em `line-subtle`, 16 dp de espaço antes e depois.
- Título do grupo ("Recebedor", "Pagador") em `forte` 16 dp na cor `content-primary`.

**LinhaDetalhe**

- Variante `empilhada` (tela cheia): valor em `forte` 16 dp; as linhas de identificação ("CNPJ 00.000.000/0001-00", "Agência 0001 Conta 12345-0") são uma linha só, rótulo em 600 e valor em 400.
- Variante `lado-a-lado` (folha do Extrato): rótulo à esquerda em `forte`, valor à direita em `texto`, alinhado à direita, 12 dp entre linhas.
- Identificadores técnicos em `detalhe` 14 dp, com ação `copiar` (44 dp de área de toque) só no ID da transação.

**Rodapé da marca:** a marca do banco vem do CMS (logo e nome); razão social e CNPJ são fictícios. Sem logo cadastrado, aparece o `marca.name` em texto. Sempre com a frase "Demonstração sem movimentação de saldo", como já faz o app.

**Botões:** os dois de baixo usam `BotaoPrimario` e `BotaoSecundario`; "Fechar" é um botão de texto de 44 dp de altura. Largura total, 12 dp entre eles.

## Estados

| Estado                  | Desenho                                                                                                                      |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Sucesso (normal)        | Como acima.                                                                                                                  |
| Agendado                | Banner `sucesso` com "Pix agendado" e "Agendado para dd/mm/aaaa" no lugar de "Realizado em" (F6.A9).                         |
| Em aprovação            | Banner `info` com "Enviado para aprovação". Não é um comprovante de pagamento.                                                |
| Copiado                 | `copiar` vira `aprovado` por 2 segundos e "ID copiado" é anunciado.                                                           |
| Compartilhar com falha  | [AvisoInformativo](app-aviso-informativo.md) `erro` acima dos botões: "Não foi possível compartilhar neste dispositivo."       |
| Sem comentário          | O bloco "Comentário" não aparece na tela cheia. Na folha do Extrato aparece com "—".                                          |
| Valores ocultos         | O valor da tela vira `R$ ••••••` e o leitor diz "valor oculto". Se o texto compartilhado leva o valor real é pergunta ao PO.   |
| Carregando              | Não se aplica: o comprovante abre com o resultado já conhecido. Se faltar dado, esqueleto nos grupos e botões desabilitados.   |
| Tema escuro             | Cartão `bg-app-end`, banner com `bg-success-subtle` e texto `content-primary`.                                                |

## Tokens

`valorGrande`, `forte`, `texto`, `detalhe`, `content-primary`, `bg-surface`, `bg-app-end`, `line-subtle`, `bg-success-subtle`, `content-success`.

## Acessibilidade

- Título da tela como cabeçalho (`accessibilityRole="header"`) e o banner de sucesso anunciado ao abrir.
- Cada grupo (Recebedor, Pagador) é lido como um bloco, na ordem do protótipo, com o título primeiro.
- "Copiar ID da transação" como rótulo do botão; "ID copiado" por região ativa.
- A ordem de leitura termina em Compartilhar, Fazer novo Pix, Fechar e Início.
- Contraste: 4,5:1 em todos os textos sobre `bg-surface` e `bg-app-end`.

## Exemplo de uso

```tsx
<CartaoDetalhes>
  <GrupoDetalhe titulo="Recebedor">
    <LinhaDetalhe valor="Ateliê Verde Ltda." />
    <LinhaDetalhe rotulo="CNPJ" valor="00.000.000/0001-00" />
  </GrupoDetalhe>
  <GrupoDetalhe titulo="Pagador">...</GrupoDetalhe>
</CartaoDetalhes>
```
