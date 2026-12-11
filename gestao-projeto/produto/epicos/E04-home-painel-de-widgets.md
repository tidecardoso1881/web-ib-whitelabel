# E4 · Home e painel de widgets

**Onda 1 · Tamanho G · SDD: [E04](../sdd/E04-home-painel-de-widgets.md)**

## Objetivo

A Home é um **painel** que cada usuário monta: cards (widgets) que ele move, muda de tamanho, tira e coloca, e que ficam guardados do jeito dele. É a tela mais vista da demonstração e mostra que o banco é moderno.

## Telas do Figma

- **Home:** grade de 3 colunas com os widgets e o banner do cartão.
- **Home - Edição:** no modo de organizar, cada card ganha no canto os controles de tamanho (3 tracinhos), mover, editar e remover; na lateral ficam "Organizar tela" e "Salvar".
- **Home - Widgets:** cada widget em 3 alturas (1, 2 ou 3 linhas da grade) e numa versão vazia.
- **Home - Valores escondidos** e **Home - Loading**.

Widgets: Extrato, Pagar, Cobrança, Multicontas, Limites, Transferir, PIX, Aprovações e o banner do cartão da marca.

## Features

| #    | Feature                   | Histórias  |
| ---- | ------------------------- | ---------- |
| F4.1 | Widgets da Home           | H4.1, H4.2 |
| F4.2 | Modo "Organizar tela"     | H4.3       |
| F4.3 | Mover cards               | H4.4       |
| F4.4 | Mudar o tamanho dos cards | H4.5       |
| F4.5 | Tirar e colocar widgets   | H4.6       |
| F4.6 | Guardar o layout          | H4.7       |
| F4.7 | Home em telas menores     | H4.8       |
| F4.8 | Carregando e vazio        | H4.9       |

## Histórias

### H4.1 Resumo da conta

**Como** usuário, **quero** ver um resumo da conta na Home, **para** entender o dia em segundos.

- **Dado** que entro no portal, **quando** a Home abre, **então** vejo os widgets do Figma com dados fictícios coerentes entre si (o saldo do topo bate com o Extrato).
- **Dado** que clico na seta de um widget, **quando** a área correspondente existe, **então** vou para ela; se não existe, vejo "Em breve".
- **Dado** que um widget tem filtro (ex.: "Últimos 7 dias"), **quando** troco o filtro, **então** os números do widget mudam.

### H4.2 Cartão da marca

**Como** usuário, **quero** ver o cartão da empresa em destaque, **para** conhecer o produto do meu banco.

- **Dado** que a Home abre, **quando** vejo o banner do cartão, **então** o cartão usa as cores e o logo da marca escolhida no editor.

### H4.3 Organizar a tela

**Como** usuário, **quero** entrar no modo "Organizar tela", **para** mexer na Home sem medo de estragar.

- **Dado** que estou na Home, **quando** clico em "Organizar tela", **então** cada card mostra os controles de tamanho, mover e remover, e aparecem "Salvar", "Cancelar" e "Adicionar widget".
- **Dado** que não estou no modo de organizar, **quando** clico ou arrasto um card, **então** nada muda de lugar.
- **Dado** que estou organizando, **quando** saio da Home sem salvar, **então** sou perguntado se quero salvar.

### H4.4 Mover os cards

**Como** usuário, **quero** arrastar os cards para outro lugar, **para** deixar perto o que uso mais.

- **Dado** que estou organizando, **quando** arrasto um card pelo ícone de mover, **então** vejo onde ele vai cair e os outros cards abrem espaço.
- **Dado** que solto o card, **quando** ele encaixa, **então** fica alinhado à grade, sem sobrepor outro card nem deixar buraco no meio.
- **Dado** que uso só o teclado, **quando** foco o ícone de mover e aperto Espaço, setas e Espaço de novo, **então** o card muda de lugar, e o leitor de tela diz a nova posição.
- **Dado** que uso tela de toque, **quando** seguro e arrasto o ícone de mover, **então** o card também muda de lugar.

### H4.5 Mudar o tamanho dos cards

**Como** usuário, **quero** mudar o tamanho de cada card, **para** ver mais ou menos detalhe conforme a minha visão.

- **Dado** que estou organizando, **quando** escolho nos 3 tracinhos a altura pequena, média ou grande, **então** o card muda de altura e mostra mais ou menos conteúdo, como no Figma (pequena: resumo; média: com a lista do dia; grande: com a lista de dois dias).
- **Dado** que um card cresce, **quando** ele precisa de espaço, **então** os cards de baixo descem sozinhos.
- **Dado** que estou organizando, **quando** arrasto a borda lateral de um card (ou uso as setas do teclado nela), **então** ele ocupa 1, 2 ou 3 colunas (decisão D5, aprovada).
- **Dado** que um card está no menor tamanho, **quando** tento diminuir mais, **então** nada acontece (há um limite por widget).

### H4.6 Tirar e colocar widgets

**Como** usuário, **quero** tirar e colocar widgets, **para** a Home mostrar só o que importa para mim.

- **Dado** que estou organizando, **quando** clico no X de um card, **então** ele sai da Home e volta para a galeria.
- **Dado** que clico em "Adicionar widget", **quando** a galeria abre, **então** vejo só os widgets que estão fora, com uma miniatura de cada.
- **Dado** que escolho um widget na galeria, **quando** confirmo, **então** ele entra no fim da grade, no tamanho padrão.
- **Dado** que todos os widgets estão na Home, **quando** abro a galeria, **então** vejo "Todos os widgets já estão na sua Home".

### H4.7 Guardar a minha Home

**Como** usuário, **quero** que a minha arrumação fique guardada, **para** encontrar a Home igual amanhã.

- **Dado** que organizei a Home, **quando** clico em "Salvar", **então** vejo "Home salva" e os controles somem.
- **Dado** que salvei, **quando** saio e entro de novo, **então** a Home está como eu deixei.
- **Dado** que mexi e clico em "Cancelar", **quando** o modo fecha, **então** tudo volta como estava antes de eu mexer.
- **Dado** que clico em "Voltar ao padrão", **quando** confirmo, **então** a Home volta à arrumação original do Figma.
- **Dado** que existem duas marcas ou dois usuários de demonstração, **quando** cada um organiza a sua Home, **então** um não vê a arrumação do outro.

### H4.8 Home em telas menores

**Como** usuário no notebook ou no celular, **quero** que a Home continue legível, **para** usar em qualquer tela.

- **Dado** que a tela é média, **quando** a Home abre, **então** os cards ficam em 2 colunas, na mesma ordem salva.
- **Dado** que a tela é de celular, **quando** a Home abre, **então** os cards ficam em 1 coluna, e mover funciona pela ordem (para cima e para baixo).

### H4.9 Carregando e vazio

**Como** usuário, **quero** ver que a tela está carregando ou vazia, **para** não achar que travou.

- **Dado** que entro na Home, **quando** os dados ainda não chegaram, **então** vejo o esqueleto de carregamento no formato dos cards.
- **Dado** que um widget não tem dados, **quando** ele aparece, **então** mostra a versão vazia do Figma com uma frase do que fazer.
