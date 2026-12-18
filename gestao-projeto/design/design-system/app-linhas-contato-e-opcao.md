# LinhaContato e LinhaOpcao

**App · Design System · Especificado pelo Design em 18/12/2026 · Implementa: front-mobile, em cartão próprio**

**Origem:** `2 Transferir escolha e contatos.png` (contatos recorrentes) e `3 Transferencia Pix por chave.png` ("Você também pode usar"). **Hoje:** as duas telas usam a `LinhaLista` (título e subtítulo de texto, seta em caractere), que não tem etiqueta, círculo nem separador pontilhado.

## LinhaContato

Uma linha para cada contato recorrente: nome, tipo e uma seta para transferir de novo.

**Anatomia e medidas**

- Altura mínima 76 dp, padding vertical 12 dp, margens de 20 dp.
- Nome em `forte` 16 dp (até 2 linhas, depois reticências). Abaixo, 8 dp, a [Etiqueta](app-etiqueta.md) com o tipo (Pix, TEF ou TED).
- À direita, círculo de 40 dp (`iconeRedondo`), fundo `bg-surface` (claro) ou `bg-app-end` (escuro), com `seta-direita` de 24 dp. O círculo é decorativo.
- Separador de 1 dp em `line-subtle` embaixo, na largura do conteúdo; a última linha não tem separador.
- A linha inteira é o botão (área de toque de 76 dp de altura por largura total).

**Estados:** normal; pressionada (fundo `bg-surface`, opacidade 75%); foco (anel de 2 dp em `line-focus`, por dentro da linha); carregando (três linhas de esqueleto, com bloco de nome e bloco de etiqueta); vazio ("Você ainda não fez transferências." em `detalhe`, sem lista); erro ([AvisoInformativo](app-aviso-informativo.md) `erro` com "Tentar de novo").

**Acessibilidade:** `accessibilityRole="button"`, rótulo "Enviar Pix para Larissa" (para TEF: "Transferir por TEF para…", para TED: "Transferir por TED para…"), dica "Abre a transferência com este contato". Seta e etiqueta escondidas do leitor (o tipo já está no rótulo). A chave, a agência e a conta do contato **não** aparecem no protótipo; o web mostra a chave. Quem decide é o PO (pergunta em [pix-app.md](../pix-app.md#perguntas-ao-po-e-ao-pm)).

## LinhaOpcao

Uma linha para cada caminho alternativo de envio: "Pix copia e cola", "Ler QR Code", "Agência e conta".

**Anatomia e medidas**

- Altura 80 dp, margens de 20 dp.
- Círculo de 40 dp (`iconeRedondo`) à esquerda, fundo `brand-fill`, ícone de 24 dp em `content-on-brand`. No tema escuro, borda de 1 dp em `brand-primary` (regra 2 de [app-tokens-pix.md](app-tokens-pix.md#5-regras-de-tema-que-os-componentes-seguem)).
- Rótulo `texto` 16 dp, 16 dp à direita do círculo, centralizado na vertical.
- Separador pontilhado de 1 dp (`linhaPontilhada`, 4 dp de traço e 4 dp de vazio) em `line-subtle`, **depois de cada linha, inclusive a última**, como no protótipo.
- Não tem seta: o círculo à esquerda já indica a ação.
- Título do bloco acima: "Você também pode usar", em `tituloTela`.

**Estados:** normal; pressionada (opacidade 75%); foco (anel de 2 dp); desabilitada (opacidade 38%, quando o caminho não existe na demonstração, por exemplo "Ler QR Code" sem permissão de câmera é tratado na tela de leitura, não aqui).

**Acessibilidade:** `accessibilityRole="button"`, rótulo igual ao texto. O círculo e o ícone ficam escondidos do leitor.

## Tokens

`forte`, `texto`, `detalhe`, `bg-surface`, `bg-app-end`, `brand-fill`, `content-on-brand`, `brand-primary`, `line-subtle`, `line-focus`.

## Exemplo de uso

```tsx
<LinhaContato nome="Larissa" tipo="Pix" aoTocar={() => enviarPara(contato)} />
<LinhaOpcao icone={<Icone nome="qr-code" />} rotulo="Ler QR Code" aoTocar={abrirLeitor} />
```
