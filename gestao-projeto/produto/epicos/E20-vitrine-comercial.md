# E20 · Vitrine Comercial e página institucional

**Canal vitrine · Tamanho M · PO: PM · Situação: em dev (vitrine no ar em `apps/comercial`; BFF do Comercial, página institucional e envio real de e-mail ainda por fazer) · Escrito pelo PM em 18/12/2026**

Padrão de escrita: [backlog/README.md](../backlog/README.md). Visão geral: [índice](../backlog/indice.md).

## Objetivo

A vitrine é o produto **de venda** da Sinergia: o visitante monta a marca do próprio banco (E1), vê o banco funcionando com ela (E2 a E12) e pede o dele (E13). Este épico cobre o que **sustenta** essa experiência e que não pertence a um desses épicos: o servidor do Comercial (BFF), o caminho do pedido até a caixa de e-mail, a página institucional e a apresentação ao vivo.

**Divisão com os outros épicos (para não duplicar):**

| Assunto                                                        | Onde está                               |
| -------------------------------------------------------------- | --------------------------------------- |
| Editor da marca, cores, logo, login, compartilhar              | **E1** (H1.1 a H1.6)                    |
| Botão "Quero o meu banco", formulário de contato, confirmação  | **E13** (H13.1 a H13.3)                 |
| Pacote de configuração, e-mail, caixa simulada, LGPD do pedido | **E15** (H15.7 a H15.9, H15.35, H15.36) |
| Console do CMS, marca por parceiro                             | **E15** e **E14**                       |
| BFF do Comercial, institucional, apresentação ao vivo          | **este épico**                          |

## Por que agora

- **Valor.** É a porta de entrada de todo parceiro novo.
- **Risco.** Hoje o Comercial fala direto com o CMS e não tem servidor próprio: sem limite de pedidos, sem validação do pedido do lado do servidor e sem rastro. A vitrine é aberta ao público e precisa se defender.
- **Dependência.** E15 (pacote) e E19 (importação na retaguarda) usam o que sai daqui.

## Features

| #     | Feature                                | SDD / Épico            | Histórias    |
| ----- | -------------------------------------- | ---------------------- | ------------ |
| F20.1 | Servidor da vitrine (BFF do Comercial) | SDD-B2                 | H20.1, H20.2 |
| F20.2 | Página institucional                   | E15 (conteúdo), SDD-B2 | H20.3, H20.4 |
| F20.3 | Apresentar ao vivo                     | —                      | H20.5, H20.6 |

## Regras de negócio do épico

- **RN-20.1** A vitrine é anônima (sem login) e **sempre na identidade da Sinergia**; a marca do visitante só aparece na prévia do banco dele. Fonte: Tide (decisão de 11/12/2026, citada no E15, RN-05).
- **RN-20.2** O BFF do Comercial é **separado** do BFF do IB (E18): serve só a vitrine pública e **não** acessa o core. Fonte: Tide (18/12/2026, dois BFFs); SDD-B2 (em escrita, P59).
- **RN-20.3** Vitrine pública precisa de limite de pedidos por origem e validação no servidor, porque qualquer um pode chamá-la. Fonte: proposta do PM; o SDD-B2 define os números.
- **RN-20.4** Nenhum dado de cliente final passa pela vitrine; só dado do solicitante (nome, cargo, e-mail, telefone), da empresa e a marca. Fonte: E15, RN-49; LGPD art. 6º, necessidade (consulta de 18/12/2026 feita no E15).
- **RN-20.5** A vitrine nunca mostra marca, empresa ou dado real de terceiros: tudo de exemplo é fictício. Fonte: Tide (regra do projeto).

## Histórias

### F20.1 · Servidor da vitrine (BFF do Comercial)

#### H20.1 Guardar a minha marca e abrir o banco com ela

**Cartão.** Como visitante, quero que a marca que montei fique guardada e que o banco abra com ela, para ver o meu banco funcionando e voltar depois pelo link.

**Conversa.**

- SDD: **SDD-B2** (BFF do Comercial) e CMS (E15). Telas: **H1.5** e **H1.6** (E1).
- **RN-20.6** A marca é salva no CMS **antes** de abrir o banco; o link leva o identificador da marca, nunca a marca inteira. Fonte: existente (cartões P20 e CMS); decisão de 14/12/2026 (marca não vem do navegador).
- **RN-20.7** Marca da vitrine **sem parceiro** e sem acesso por 90 dias pode ser eliminada. Fonte: E15, RN-46.
- **RN-20.8** Imagem aceita só PNG, JPEG, WebP ou SVG seguro, até 2 MB; o corpo do pedido tem teto de 8 MB. Vale o conteúdo, não a extensão. Fonte: E15, RN-35; CMS hoje.

**Confirmação.**

- **a. Dado** uma marca montada, **quando** clico em "Seguir para o banco", **então** a marca é salva e o banco abre com ela; se eu reabrir o link, ela continua. (RN-20.6)
- **b. Dado** uma imagem de tipo não aceito ou com SVG inseguro, **quando** envio, **então** o servidor recusa e a imagem anterior continua. (RN-20.8)
- **c. Dado** que o CMS está fora do ar, **quando** clico em seguir, **então** vejo "Não foi possível guardar sua marca. Tente de novo", e o que montei continua na tela. (RN-20.6)

#### H20.2 O pedido do visitante chega ao servidor com proteção

**Cartão.** Como time da Sinergia, quero que o pedido do formulário seja validado e limitado no servidor, para a vitrine pública não virar caixa de spam nem porta de abuso.

**Conversa.**

- SDD: **SDD-B2**. Telas: **H13.2** e **H15.7**.
- **RN-20.9** O servidor valida de novo tudo o que a tela valida (CPF/CNPJ com dígito, e-mail, consentimentos). A tela não é confiável. Fonte: proposta do PM.
- **RN-20.10** Limite de pedidos por origem e por e-mail num intervalo; passou do limite, o pedido é recusado com mensagem clara e **não** gera e-mail. Números: **SDD-B2**.
- **RN-20.11** Repetir o mesmo envio não duplica o pedido (identificador do pedido). Fonte: E15, RN-38.

**Confirmação.**

- **a. Dado** um pedido com CNPJ de dígito inválido enviado direto ao servidor (sem passar pela tela), **quando** chega, **então** o servidor recusa e lista o campo com erro. (RN-20.9)
- **b. Dado** vários pedidos seguidos da mesma origem, **quando** passam do limite, **então** os seguintes são recusados com "Muitas tentativas. Tente mais tarde" e nenhum e-mail sai. (RN-20.10)
- **c. Dado** que o mesmo pedido foi reenviado por duplo clique, **quando** os dois chegam, **então** só um pedido é registrado. (RN-20.11)

### F20.2 · Página institucional

#### H20.3 Ver a página institucional do banco de um parceiro e entrar

**Cartão.** Como pessoa que ainda não é cliente, quero ver a página do banco do parceiro, com a marca dele, e chegar ao login, para conhecer o banco antes de entrar.

**Conversa.**

- SDD: **SDD-B2** (entrega pública) e **SDD-01** (domínio do parceiro). Conteúdo: **H15.15** (E15). Esta história é a **página**; o E15 só edita o conteúdo.
- **RN-20.12** A página usa a marca e o conteúdo **publicados** do parceiro (nunca o rascunho) e o botão "Entrar" leva ao login do parceiro. Fonte: Tide (decisão de 12/12/2026: a landing aponta para o login); E15, RN-12.
- **RN-20.13** Parceiro suspenso ou endereço desconhecido: a página neutra sem marca (H14.5), sem institucional. Fonte: Tide, Q14.11.

**Confirmação.**

- **a. Dado** o parceiro Aurora com conteúdo publicado, **quando** abro o endereço institucional dele, **então** vejo título, benefícios e rodapé do Aurora com a marca dele, e "Entrar" leva ao login do Aurora. (RN-20.12)
- **b. Dado** um rascunho não publicado, **quando** abro a página, **então** não vejo nada do rascunho. (RN-20.12)
- **c. Dado** um parceiro suspenso, **quando** abro o endereço, **então** vejo a página neutra de indisponibilidade. (RN-20.13)
- **d. Dado** o tablet, **quando** abro a página, **então** ela cabe sem rolagem lateral. (regra de telas do README dos épicos)

#### H20.4 Ver a página da Sinergia e chegar ao "Monte seu banco"

**Cartão.** Como visitante, quero entender em poucos segundos o que a Sinergia oferece e começar a montar o meu banco, para decidir se vale a conversa.

**Conversa.**

- Telas: **H1.1** (E1, "Entender a vitrine"). Esta história cobre o **texto institucional da própria Sinergia**; a landing técnica é do E1.
- **RN-20.14** Toda chamada para ação leva ao editor (H1.2) ou ao formulário (H13.1). Fonte: proposta do PM.
- **RN-20.5** vale aqui.

**Confirmação.**

- **a. Dado** a página inicial, **quando** a abro, **então** vejo o que é a plataforma, para quem serve e um botão "Montar meu banco". (RN-20.14)
- **b. Dado** o botão "Quero o meu banco", **quando** clico, **então** o formulário abre sem sair da página. (H13.1)
- **c. Dado** qualquer exemplo na página, **quando** o leio, **então** a empresa e os dados são fictícios e nenhuma marca real aparece. (RN-20.5)

### F20.3 · Apresentar ao vivo

#### H20.5 Apresentar a vitrine numa reunião sem passar vergonha

**Cartão.** Como comercial da Sinergia, quero abrir a demonstração num parceiro de exemplo, com dados fictícios e atalhos prontos, para apresentar ao vivo sem depender de preparo.

**Conversa.**

- SDD: nenhum (recurso de demonstração). Existe: parceiro de demonstração "Sinergia" e atalhos de teste.
- **RN-20.15** A demonstração sempre usa dados fictícios e o parceiro de exemplo. Fonte: Tide (regra do projeto).
- **RN-20.16** Na demonstração, qualquer senha de 6 dígitos e qualquer token diferente de `000000` entram (H2.1 e H2.2). Fonte: existente.
- **RN-20.17** O que ainda não existe mostra "Em breve nesta demonstração", sem erro. Fonte: existente (H6.1-b).

**Confirmação.**

- **a. Dado** o atalho de demonstração, **quando** abro, **então** o banco abre no parceiro de exemplo, já logado numa conta fictícia, com saldo e extrato. (RN-20.15)
- **b. Dado** uma área que ainda não existe, **quando** clico, **então** vejo "Em breve nesta demonstração" e posso voltar. (RN-20.17)
- **c. Dado** a demonstração na tela cheia do tablet, **quando** apresento Home, Pix e Extrato, **então** nada exige rolagem lateral. (regra de telas)

#### H20.6 Mostrar o que é da versão completa com o cadeado

**Cartão.** Como comercial da Sinergia, quero que as áreas não liberadas na demonstração mostrem "Disponível na versão completa", para o visitante saber que existem e querer contratar.

**Conversa.**

- SDD: nenhum. Existe o registro de recursos bloqueáveis do IB; por parceiro, em **H15.19** (E15).
- **RN-20.18** O cadeado é **vitrine**, não permissão: com permissão e recurso bloqueado, o cadeado aparece; sem permissão, o item some (RN-22 do E14). Fonte: RN-22 do E14.
- **RN-20.19** Bloquear o pai bloqueia os filhos. Fonte: E15, RN-28.

**Confirmação.**

- **a. Dado** um recurso bloqueado, **quando** clico, **então** vejo "Disponível na versão completa" e o botão "Quero o meu banco". (RN-20.18)
- **b. Dado** um recurso pai bloqueado, **quando** olho os filhos, **então** todos aparecem bloqueados. (RN-20.19)

## Fora do escopo

Editor de marca (E1); formulário (E13); pacote e caixa de e-mail (E15); e-mail real em produção (fase 3 do E15); análises de uso e rastreamento de campanha; blog e conteúdo de marketing.

## Perguntas ao Tide

- **Q20.1.** A página institucional **da Sinergia** (H20.4) é só uma tela ou um site com várias seções? (Proposta do PM: uma página só, até o Tide pedir mais.)
