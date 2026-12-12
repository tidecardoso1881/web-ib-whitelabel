# E1 · Monte seu banco

**Onda 1 · Tamanho M · SDD: [E01](../sdd/E01-monte-seu-banco.md)**

## Objetivo

O visitante cria a marca do próprio banco em poucos minutos e vê o resultado ao vivo. É a porta de entrada da vitrine e o momento "uau" da demonstração.

## Telas

Não há tela no Figma. A base é a página `/tema` da fase 2, que já troca marca, cores e tema ao vivo, e o painel usa os componentes do catálogo.

## Features

| #    | Feature                           | Histórias  |
| ---- | --------------------------------- | ---------- |
| F1.1 | Landing da vitrine                | H1.1       |
| F1.2 | Editor de identidade (nome, logo) | H1.2       |
| F1.3 | Cores e fonte                     | H1.3       |
| F1.4 | Login e fundo                     | H1.4       |
| F1.5 | Compartilhar e continuar          | H1.5, H1.6 |

## Histórias

### H1.1 Entender a vitrine

**Como** visitante, **quero** entender em poucos segundos o que é a vitrine, **para** decidir se vale testar.

- **Dado** que abro o endereço da vitrine, **quando** a página carrega, **então** vejo em uma frase que posso montar o meu internet banking e um botão "Monte seu banco".
- **Dado** que estou na landing, **quando** clico em "Monte seu banco", **então** abre o editor em preto, cinza e branco, sem logo e com o nome provisório "Seu banco", para a primeira cor que vejo ser a minha (ajuste do Tide).
- **Dado** que estou no editor, **quando** olho o painel, **então** não há lista de marcas prontas: eu monto a minha naquele momento (ajuste do Tide).
- **Dado** que estou no editor, **quando** troco as cores, **então** só as prévias do Portal e do Login mudam; o painel "Personalizar" e a página do editor ficam sempre em preto, cinza e branco (ajuste do Tide).
- **Dado** que estou no editor, **quando** escolho o tema, **então** as opções são só Escuro e Claro (ajuste do Tide).
- **Dado** que uso tema claro ou escuro no sistema, **quando** abro a landing, **então** ela segue esse tema.

### H1.2 Logo da minha empresa

**Como** visitante, **quero** colocar o logo da minha empresa, **para** ver o banco com a minha cara.

- **Dado** que estou no editor, **quando** envio um logo em PNG, JPG ou SVG de até 1 MB, **então** ele aparece no lugar de "Seu banco".
- **Dado** que envio um arquivo de outro tipo ou maior que 1 MB, **quando** o envio termina, **então** vejo um aviso dizendo o que aceitar, e o logo anterior continua.
- **Dado** que não enviei logo, **quando** vejo a pré-visualização, **então** aparece "Seu banco" no lugar do logo.

### H1.3 Cores e fonte

**Como** visitante, **quero** escolher as cores e a fonte, **para** chegar perto da minha identidade visual.

- **Dado** que estou no editor, **quando** escolho a cor principal, **então** botões, links, destaques e gráficos mudam na hora.
- **Dado** que escolho uma cor com pouco contraste, **quando** ela é aplicada, **então** os textos sobre ela continuam legíveis (a vitrine ajusta o tom) e aparece um aviso discreto.
- **Dado** que estou no editor, **quando** escolho outra fonte da lista, **então** todos os textos do portal mudam para ela.
- **Dado** que mexi em tudo, **quando** clico em "Resetar", **então** o editor volta ao preto, cinza e branco.

### H1.4 Login e fundo

**Como** visitante, **quero** escolher um dos 3 layouts de login e o fundo, **para** ver a primeira tela do meu banco.

- **Dado** que estou no editor, **quando** escolho um layout de login, **então** a pré-visualização mostra o login nesse layout.
- **Dado** que estou no editor, **quando** escolho fundo em degradê, cor sólida ou imagem enviada, **então** o fundo do portal e do login muda na hora.

### H1.5 Compartilhar o meu banco

**Como** visitante, **quero** um link do meu banco, **para** mostrar ao meu sócio.

- **Dado** que montei a marca, **quando** clico em "Compartilhar", **então** o link é copiado e aparece a confirmação "Link copiado".
- **Dado** que alguém abre o link, **quando** a página carrega, **então** vê a mesma marca, cores, fonte e layout, sem precisar montar nada.
- **Dado** que o logo foi enviado do meu computador, **quando** compartilho, **então** sou avisado se o logo não puder ir junto no link (ver decisão D4).

- **Dado** que abro o editor no tablet, **quando** a tela carrega, **então** o painel de opções fica acima e a pré-visualização abaixo, sem rolagem lateral.

### H1.6 Seguir para o banco e voltar ao editor

**Como** visitante, **quero** entrar no meu banco e voltar ao editor quando quiser, **para** ajustar a marca enquanto navego.

- **Dado** que terminei a marca, **quando** clico em "Ver meu banco", **então** vou para o login com a marca aplicada.
- **Dado** que estou em qualquer tela do portal, **quando** abro "Editar marca", **então** volto ao editor com tudo como deixei.
- **Dado** que fecho o navegador, **quando** volto à vitrine no mesmo computador, **então** a minha marca continua lá.

## Para depois (backlog)

- **H1.7 Nome e slogan do banco:** o visitante digita o nome e o slogan do banco e eles aparecem no topo, no login e no cartão. Tirado da primeira versão a pedido do Tide em 11/12/2026 ("isso pode ficar para um segundo momento"). Até lá o nome é "Seu banco". A página de teste `/tema` continua com os campos.
- **H1.8 Fonte dos títulos:** o visitante escolhe a fonte dos títulos entre uma lista curta testada. Tirado da primeira versão a pedido do Tide em 12/12/2026 ("é somente título e isso não muda muita coisa"). Até lá tudo fica em Roboto.
- **H1.9 Compartilhar no fim da jornada:** o botão "Compartilhar" (link da marca montada) sai do painel e volta no fim da jornada, depois de experimentar o IB, junto do formulário de contato. Tirado a pedido do Tide em 12/12/2026 ("esse botão não faz sentido aqui ainda"). O link continua funcionando no código e na página `/tema`.
