# Campo: variante `linha`, CampoMoeda e CampoData

**App · Design System · Especificado pelo Design em 18/12/2026 · Implementa: front-mobile, em cartão próprio**

**Origem:** `3 Transferencia Pix por chave.png` (Chave Pix, Nome/razão social) e `4 Pix QR code e copia e cola.png` (Código QR code, Data, Valor). **Estende:** `Campo` de `apps/app/src/ui/Campo.tsx`.

## Para que serve

O `Campo` do app tem caixa com borda (`campo`: borda hairline, raio 8). Todos os campos dos protótipos do Pix têm só a **linha inferior**. A variante `linha` troca a caixa pela linha, mantém a API e o rótulo em cima. Duas especializações cobrem o valor e a data.

## Anatomia e medidas (`linha`)

- Rótulo em cima: `forte` (16 dp, 600), 8 dp acima do texto.
- Texto digitado: `texto` 16 dp, **recuado 16 dp** (`campoLinhaRecuo`) em relação ao rótulo, como no protótipo. Altura mínima do campo 44 dp.
- Linha inferior: 1 dp em `detalhe` (4,5:1 contra o fundo; o protótipo usa um cinza mais claro).
- Ajuda ou erro: abaixo da linha, 4 dp de distância, `detalhe` ou `erro`.
- Espaço entre um campo e o próximo: 24 dp.
- Rótulo com "(opcional)" quando o campo não é obrigatório: "Nome/razão social (opcional)". Texto fixo, não só asterisco.
- Código copia e cola: `multiline`, até 6 linhas visíveis, depois rola dentro do campo. Texto em fonte monoespaçada do sistema, 14 dp, para o leitor reconhecer grupos de caracteres.

## Estados

| Estado          | Desenho                                                                                                                                                                                                                                  |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Normal          | Placeholder em `detalhe`.                                                                                                                                                                                                                |
| Foco            | Linha de 2 dp em `line-focus`; o rótulo não muda.                                                                                                                                                                                        |
| Preenchido      | Texto em `content-primary`.                                                                                                                                                                                                              |
| Erro            | Linha de 2 dp em `content-danger`; abaixo, ícone `informacao` 16 dp e mensagem `erro`. Ex.: "Chave Pix inválida".                                                                                                                        |
| Desabilitado    | Linha tracejada, texto em `detalhe`. Usado enquanto uma etapa anterior não terminou.                                                                                                                                                     |
| Somente leitura | Sem linha. Rótulo `forte` e valor `detalhe`, como a `LinhaLista` sem seta (ela precisa da opção `separador={false}`). É assim que o copia e cola mostra Beneficiário, Valor do título, Multa, Juros de mora, Abatimento e Valor a pagar. |
| Carregando      | Enquanto valida a chave: indicador de 16 dp à direita da linha e o texto "Consultando a chave…" abaixo.                                                                                                                                  |

A mensagem de erro aparece depois de o campo perder o foco ou ao tocar Continuar, nunca a cada tecla.

## CampoMoeda

- Prefixo "R$" fixo à esquerda do texto digitado, em `texto`.
- Teclado numérico. Digitar `1234` mostra `12,34` (os dígitos entram pela direita, em centavos). Máximo de 13 dígitos.
- Mostra o que o usuário digita mesmo com "Ocultar valores" ligado, como no web: a opção vale para o que a tela exibe (saldo, limite, extrato). A ajuda e o erro do campo não mostram número quando os valores estão ocultos.
- Ajuda opcional: "Disponível para Pix: R$ •••" (oculto) ou o valor (visível).
- Erros: "Informe um valor maior que zero.", "Valor acima do saldo.", "Valor acima do limite Pix disponível."
- `accessibilityLabel="Valor em reais"`; o leitor lê o valor por extenso ("mil e duzentos reais").
- No copia e cola com valor fixo no código, o campo fica **somente leitura**. Se o código permite alterar o valor (pergunta Q3 ao Tide), o campo é editável com a mesma aparência.

## CampoData

- Linha com a data (`dd/mm/aaaa`) à esquerda e o ícone `calendario` de 24 dp à direita; a linha toda é um botão de 44 dp ou mais.
- Tocar abre o seletor de data do sistema. Digitar a data não é permitido.
- Datas fora do intervalo aparecem desabilitadas no seletor. Intervalo no copia e cola: de hoje até o vencimento.
- Erro: "Escolha uma data entre hoje e o vencimento."
- `accessibilityRole="button"`, rótulo "Data de pagamento, 05/03/2026", dica "Abre o calendário".

## Tokens

`texto`, `forte`, `detalhe`, `erro`, `line-focus`, `content-danger`, `content-primary`, `u` (espaços).

## Acessibilidade

- O rótulo visível é também o `accessibilityLabel`; a mensagem de erro entra como `accessibilityHint` e é anunciada com `accessibilityRole="alert"` quando aparece.
- Ordem do teclado: segue a ordem da tela; o campo focado nunca fica atrás do teclado.
- Contraste: texto 4,5:1, linha 3:1 (`detalhe` e `line-focus` garantem), erro por texto e ícone, não só por cor.
- Texto aumentado em 200%: o rótulo quebra em linhas, a linha inferior desce junto.

## Exemplo de uso

```tsx
<Campo variante="linha" rotulo="Chave Pix" placeholder="CPF/CNPJ, celular, e-mail ou aleatória" ... />
<CampoMoeda rotulo="Valor" valor={centavos} aoMudar={setCentavos} erro={erroValor} />
<CampoData rotulo="Data de pagamento" valor={data} minima={hoje} maxima={vencimento} aoMudar={setData} />
```
