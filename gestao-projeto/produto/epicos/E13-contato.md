# E13 · Contato

**Onda 1 · Tamanho P · PO: PO Conta · SDD: [E13](../sdd/E13-contato.md) · Situação: em dev (aguardando o aceite do Tide) · 3C completo em 19/12/2026**

Padrão de escrita: [backlog/README.md](../backlog/README.md). Visão geral: [índice](../backlog/indice.md).

## Objetivo

Transformar a visita em conversa: o visitante pede o próprio banco, e o pedido chega ao time do Tide com o link da marca que ele montou.

## Telas

Não há tela no Figma. Usa os componentes do catálogo (campos, botões, aviso, painel lateral).

## Features

| #     | Feature                   | Histórias | Situação |
| ----- | ------------------------- | --------- | -------- |
| F13.1 | Botão "Quero o meu banco" | H13.1     | em dev   |
| F13.2 | Formulário de contato     | H13.2     | em dev   |
| F13.3 | Confirmação e envio       | H13.3     | em dev   |

## Relação com outros épicos

- O pedido de contato **não** é o pedido do pacote de configuração do E15 (H15.7). O "Monte seu banco" continua como está (D5 do Tide, 18/12/2026): já manda CNPJ, telefone e CPF; esses dados pré-preenchem o cadastro do parceiro na retaguarda. Este épico só cobre **deixar o contato**.
- A proteção do envio no servidor (limite de pedidos, validação) é a **H20.2** do PM. A privacidade do pedido e o prazo de guarda são a **H15.35 e H15.36**. Aqui valem só os critérios de tela e as regras de dados do formulário.

## Perguntas em aberto ao Tide

- **Q13.1 [aberto]** O prazo "contato em até 1 dia útil" é compromisso real do time comercial? Recomendação: manter e, se o Tide quiser outro prazo, mudar o texto no CMS; o prazo prometido é conteúdo, não regra de código.
- **Q13.2 [aberto]** Por quanto tempo guardar o pedido de quem não virou cliente? Recomendação: 12 meses e depois apagar, ou antes, se a pessoa pedir. Base legal: Lei 13.709/2018 (LGPD), arts. 7º, I e 18; texto do artigo: **verificar** em planalto.gov.br (consulta pendente em 19/12/2026). Decisão final junto da H15.36 do PM.
- **Q13.3 [aberto]** O telefone aceita número do exterior? Recomendação: só números brasileiros (DDD mais 8 ou 9 dígitos) nesta entrega.

## Regras de negócio do épico

- **RN-13.1** O botão "Quero o meu banco" aparece no editor e em todas as telas do portal e **não cobre conteúdo**. Fonte: existente.
- **RN-13.2** O formulário abre num painel lateral, sem sair da tela em que a pessoa estava. Fonte: existente.
- **RN-13.3** Campos: nome, empresa, cargo, e-mail, telefone e mensagem. **Obrigatórios:** nome, empresa e e-mail. Fonte: existente.
- **RN-13.4** O e-mail precisa ter formato válido; o telefone, quando preenchido, também. A validação roda ao sair do campo e no "Enviar". Fonte: existente.
- **RN-13.5** Quem já montou uma marca vê que o **link do banco dele** vai junto no pedido. Quem não montou envia sem link. Fonte: existente.
- **RN-13.6** O envio exige a caixa "Aceito ser contatado" marcada (consentimento). Sem ela, não envia. Fonte: existente. Base legal: LGPD, Lei 13.709/2018, art. 7º, I e art. 8º (consentimento), **verificar** o texto.
- **RN-13.7** Se o envio falha, os dados continuam no formulário e a pessoa pode tentar de novo; **nunca** se perde o que ela digitou. Fonte: existente.
- **RN-13.8** O sucesso mostra "Recebemos seu pedido" e o próximo passo (contato em até 1 dia útil). Fonte: existente.
- **RN-13.9** Depois de enviado, o botão deixa claro que o pedido já foi enviado, mas a pessoa pode mandar outra mensagem. Fonte: existente.
- **RN-13.10** Tocar duas vezes em "Enviar" não gera dois pedidos. Fonte: proposta do PO (idempotência, como no SDD-00, seção 6.2).
- **RN-13.11** Os dados do formulário são usados só para contatar a pessoa sobre o banco (finalidade) e não aparecem em endereço, registro de erro nem teste. Fonte: LGPD, art. 6º, I e III, **verificar** o texto; proposta do PO.
- **RN-13.12** Os exemplos e a demonstração usam pessoas e empresas fictícias (Marina Duarte, Atlas Comércio). Fonte: existente.

## Histórias

### F13.1 · Botão "Quero o meu banco"

#### H13.1 Pedir o meu banco a qualquer momento

**Situação:** em dev.

**Cartão.** Como visitante, quero um jeito fácil de pedir o meu banco, para não perder o interesse no meio da demo.

**Conversa.**

- **RN-13.1 e RN-13.2** valem aqui.
- **Q13.4 [aberto]** O botão é da vitrine (demonstração). Ele aparece também num banco de parceiro de verdade? Recomendação: não; no banco do parceiro o botão não existe, porque o cliente do parceiro já tem banco. Decisão do PM junto das H20.x; vale a recomendação até lá.

**Confirmação.**

- **a. Dado** que estou no editor ou em qualquer tela do portal, **quando** olho a tela, **então** vejo o botão "Quero o meu banco", que não cobre conteúdo. (RN-13.1)
- **b. Dado** que clico no botão, **quando** ele abre, **então** vejo o formulário num painel lateral, sem sair da tela em que estava. (RN-13.2)
- **c. Dado** o painel aberto, **quando** aperto Esc ou clico em fechar, **então** ele fecha e volto à mesma tela, no mesmo ponto. (RN-13.2)
- **d. Dado** que só uso o teclado, **quando** o painel abre, **então** o foco vai para o primeiro campo, Tab não sai do painel e, ao fechar, o foco volta ao botão. (acessibilidade)
- **e. Dado** uma tela pequena, **quando** olho o botão, **então** ele continua visível e não tapa botões nem textos importantes. (RN-13.1)

### F13.2 · Formulário de contato

#### H13.2 Deixar o meu contato

**Situação:** em dev.

**Cartão.** Como visitante, quero deixar meu contato, para o time falar comigo.

**Conversa.**

- **RN-13.3 a RN-13.6 e RN-13.11** valem aqui.
- Tablet: o teclado certo aparece em cada campo (e-mail, telefone). Q13.3 trata do telefone do exterior.

**Confirmação.**

- **a. Dado** que o formulário abriu, **quando** olho os campos, **então** vejo nome, empresa, cargo, e-mail, telefone e mensagem; nome, empresa e e-mail estão marcados como obrigatórios. (RN-13.3)
- **b. Dado** que deixo um obrigatório vazio ou um e-mail inválido, **quando** clico em "Enviar", **então** o campo mostra o erro e o foco vai para ele. (RN-13.3, RN-13.4)
- **c. Dado** que montei uma marca, **quando** o formulário abre, **então** ele mostra que o link do meu banco vai junto. (RN-13.5)
- **d. Dado** que não montei marca, **quando** o formulário abre, **então** não aparece o aviso do link. (RN-13.5)
- **e. Dado** que não marquei "Aceito ser contatado", **quando** clico em "Enviar", **então** vejo o erro na caixa e nada é enviado. (RN-13.6)
- **f. Dado** que estou no tablet, **quando** abro o formulário, **então** o teclado certo aparece em cada campo (e-mail, telefone) e o botão "Enviar" continua visível. (RN-13.4)
- **g. Dado** um telefone preenchido com letras, **quando** saio do campo, **então** vejo o erro no campo. (RN-13.4)

### F13.3 · Confirmação e envio

#### H13.3 Saber que deu certo

**Situação:** em dev.

**Cartão.** Como visitante, quero saber que o pedido chegou, para ficar tranquilo.

**Conversa.**

- **RN-13.7 a RN-13.10** valem aqui. O limite de pedidos por visitante e a proteção contra abuso são da H20.2 do PM.

**Confirmação.**

- **a. Dado** que enviei, **quando** o envio dá certo, **então** vejo "Recebemos seu pedido" e o próximo passo (contato em até 1 dia útil). (RN-13.8)
- **b. Dado** que o envio falha, **quando** aparece o erro, **então** meus dados continuam no formulário e posso tentar de novo. (RN-13.7)
- **c. Dado** que já enviei, **quando** abro o botão de novo, **então** vejo que o pedido já foi enviado e posso mandar outra mensagem. (RN-13.9)
- **d. Dado** que toquei duas vezes em "Enviar", **quando** o envio termina, **então** só um pedido é registrado. (RN-13.10)
- **e. Dado** que o envio está em andamento, **quando** olho o botão, **então** ele mostra "Enviando" e fica desabilitado. (RN-13.10)
- **f. Dado** a mensagem de sucesso, **quando** um leitor de tela está ativo, **então** o resultado é anunciado sem eu precisar procurar. (acessibilidade)
