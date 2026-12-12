# E3 · Estrutura do portal

**Onda 1 · Tamanho M · SDD: [E03](../sdd/E03-estrutura-do-portal.md)**

## Objetivo

A moldura de todas as telas: topo, menu lateral e rodapé. Precisa existir antes das telas, para cada épico novo só "encaixar" a sua área.

## Telas do Figma

Presente em todas as telas: topo com saldo e dados da conta, busca, tema, sino e avatar; menu lateral com os ícones dos épicos; rodapé com pesquisa de satisfação, fale conosco e dúvidas.

## Features

| #    | Feature                               | Histórias |
| ---- | ------------------------------------- | --------- |
| F3.1 | Topo com saldo e dados da conta       | H3.1      |
| F3.2 | Menu lateral e áreas "em breve"       | H3.2      |
| F3.3 | Ocultar valores                       | H3.3      |
| F3.4 | Tema claro e escuro                   | H3.4      |
| F3.5 | Rodapé                                | H3.5      |
| F3.6 | Quero o meu banco (atalho da vitrine) | ver E13   |
| F3.7 | Aviso de tela pequena                 | H3.6      |

## Histórias

### H3.1 Saber onde estou

**Como** usuário, **quero** ver saldo, banco, agência e conta no topo, **para** saber em que conta estou.

- **Dado** que entrei no portal, **quando** qualquer tela abre, **então** o topo mostra saldo disponível, razão social, banco, agência, conta, categoria e último acesso, como no Figma.
- **Dado** que clico no olho ao lado do saldo, **quando** o saldo some, **então** aparece "•••" no lugar e o olho muda de ícone.
- **Dado** que a tela é estreita, **quando** o topo não cabe, **então** os dados da conta ficam num menu, e o saldo continua visível.

### H3.2 Navegar pelo menu

**Como** usuário, **quero** navegar pelo menu lateral, **para** chegar a qualquer área.

- **Dado** que estou no portal, **quando** abro o menu, **então** vejo os nomes das áreas; recolhido, vejo só os ícones com o nome ao passar o mouse.
- **Dado** que estou numa área, **quando** olho o menu, **então** ela está destacada.
- **Dado** que clico numa área ainda não construída, **quando** ela abre, **então** vejo "Em breve nesta demonstração" e um atalho para "Quero o meu banco", sem erro.

- **Dado** que estou no tablet, **quando** abro o portal, **então** o menu lateral começa recolhido, só com ícones, e abre por cima da tela ao tocar no botão de menu.

### H3.3 Esconder todos os valores

**Como** usuário, **quero** esconder todos os valores de uma vez, **para** usar o banco em público.

- **Dado** que ativo "Ocultar valores", **quando** navego por qualquer tela, **então** todo valor em dinheiro aparece como "R$ •••".
- **Dado** que ocultei os valores, **quando** saio e entro de novo, **então** eles continuam ocultos.

### H3.4 Tema claro e escuro

**Como** usuário, **quero** trocar entre tema claro e escuro, **para** usar como prefiro.

- **Dado** que clico no botão de tema do topo, **quando** o tema troca, **então** o portal inteiro muda sem recarregar.
- **Dado** que troquei o tema, **quando** volto outro dia, **então** o tema escolhido continua.

### H3.5 Rodapé

**Como** usuário, **quero** ter à mão a pesquisa de satisfação, o fale conosco e a ajuda, **para** resolver dúvidas.

- **Dado** que rolo até o fim de qualquer tela, **quando** vejo o rodapé, **então** ele tem o logo da marca, a pesquisa de satisfação, "Fale conosco" e "Ficou com alguma dúvida?".
- **Dado** que respondo a pesquisa, **quando** escolho uma nota, **então** vejo "Obrigado pela sua opinião".

### H3.6 Aviso de tela pequena

**Como** visitante num celular ou numa janela estreita, **quero** saber por que o banco não aparece, **para** abrir no lugar certo.

- **Dado** que a tela tem menos de 768 px de largura, **quando** abro qualquer página da vitrine, **então** vejo o logo da marca e o aviso "Esta demonstração foi feita para computador e tablet", com a orientação de abrir numa tela maior ou diminuir o zoom do navegador.
- **Dado** que estou vendo o aviso, **quando** a janela fica mais larga (ou diminuo o zoom), **então** a página aparece na hora, sem recarregar e sem perder nada.
