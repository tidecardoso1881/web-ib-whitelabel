# E13 · Contato

**Onda 1 · Tamanho P · SDD: [E13](../sdd/E13-contato.md)**

## Objetivo

Transformar a visita em conversa: o visitante pede o próprio banco, e o pedido chega ao time do Tide com o link da marca que ele montou.

## Telas

Não há tela no Figma. Usa os componentes do catálogo (campos, botões, aviso, painel lateral).

## Features

| #     | Feature                   | Histórias |
| ----- | ------------------------- | --------- |
| F13.1 | Botão "Quero o meu banco" | H13.1     |
| F13.2 | Formulário de contato     | H13.2     |
| F13.3 | Confirmação e envio       | H13.3     |

## Histórias

### H13.1 Pedir o meu banco a qualquer momento

**Como** visitante, **quero** um jeito fácil de pedir o meu banco, **para** não perder o interesse no meio da demo.

- **Dado** que estou no editor ou em qualquer tela do portal, **quando** olho a tela, **então** vejo o botão "Quero o meu banco", que não cobre conteúdo.
- **Dado** que clico no botão, **quando** ele abre, **então** vejo o formulário num painel lateral, sem sair da tela em que estava.

### H13.2 Deixar o meu contato

**Como** visitante, **quero** deixar meu contato, **para** o time falar comigo.

- **Dado** que o formulário abriu, **quando** olho os campos, **então** vejo nome, empresa, cargo, e-mail, telefone e mensagem; nome, empresa e e-mail são obrigatórios.
- **Dado** que deixo um obrigatório vazio ou um e-mail inválido, **quando** clico em "Enviar", **então** o campo mostra o erro e o foco vai para ele.
- **Dado** que montei uma marca, **quando** o formulário abre, **então** ele mostra que o link do meu banco vai junto.
- **Dado** que preciso consentir com o uso dos dados, **quando** envio, **então** a caixa "Aceito ser contatado" precisa estar marcada (LGPD).

- **Dado** que estou no tablet, **quando** abro o formulário, **então** o teclado certo aparece em cada campo (e-mail, telefone) e o botão "Enviar" continua visível.

### H13.3 Saber que deu certo

**Como** visitante, **quero** saber que o pedido chegou, **para** ficar tranquilo.

- **Dado** que enviei, **quando** o envio dá certo, **então** vejo "Recebemos seu pedido" e o próximo passo (contato em até 1 dia útil).
- **Dado** que o envio falha, **quando** aparece o erro, **então** meus dados continuam no formulário e posso tentar de novo.
- **Dado** que já enviei, **quando** abro o botão de novo, **então** vejo que o pedido já foi enviado e posso mandar outra mensagem.
