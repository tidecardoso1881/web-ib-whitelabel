# E18 · BFF do IB (web e app)

**Plataforma · Tamanho M · PO: PM · Situação: em refinamento (SDD-B1 em revisão; BFF simulado de hoje em `apps/bff`) · Escrito pelo PM em 18/12/2026**

Padrão de escrita: [backlog/README.md](../backlog/README.md). Visão geral: [índice](../backlog/indice.md).

## Objetivo

O BFF é a **porta única** do IB web e do app para o core. Dá a eles uma só resposta para o mesmo pedido, confere a permissão em toda rota e traduz o que o core devolve para o que a tela precisa. **Decisão do Tide (18/12/2026): um BFF só, com no máximo um atributo que diferencie web e app** (o `canal`; SDD-B1, seção 1.4).

O épico descreve o BFF do ponto de vista de quem usa: a pessoa que entra pelo banco do parceiro (no web ou no app), o Master que dá permissões, o operador que investiga um problema e o parceiro que precisa saber que um cliente dele nunca vê outro parceiro. Como o BFF é feito está no **SDD-B1**. O BFF do Comercial (vitrine) é outro: ver **E20** e **SDD-B2**.

## Por que agora

- **Valor.** Web e app com o mesmo comportamento, sem escrever regra duas vezes.
- **Risco.** Hoje o BFF simulado ignora permissão e usa uma sessão fixa de demonstração. Sem o BFF novo, o E14 vira enfeite de tela.
- **Dependência.** Usa o core (E17) e atende o IB (todos os épicos de tela) e o app (E16).

## Features

| #     | Feature                         | SDD (seção)          | Histórias                  |
| ----- | ------------------------------- | -------------------- | -------------------------- |
| F18.1 | Entrar pelo parceiro certo      | SDD-B1 (1.2, 1.4, 4) | H18.1, H18.2, H18.3        |
| F18.2 | Permissão em toda rota          | SDD-B1 (2, 5)        | H18.4, H18.5               |
| F18.3 | Mesma resposta no web e no app  | SDD-B1 (1.4, 4, 7)   | H18.6, H18.7, H18.8, H18.9 |
| F18.4 | Segurança e rastro do BFF       | SDD-B1 (8)           | H18.10                     |
| F18.5 | Troca do BFF simulado pelo novo | SDD-B1 (10)          | H18.11                     |

## Regras de negócio do épico

- **RN-18.1** Um BFF só para IB web e app. O único atributo que o diferencia é o `canal` (`web` ou `app`), decidido uma vez na entrada e gravado na sessão. Fonte: Tide (18/12/2026); SDD-B1, seção 1.4.
- **RN-18.2** O canal muda **só duas coisas**, de transporte: de onde vem o parceiro (endereço no web, ID do build no app) e como a sessão viaja (cookie no web, `Authorization: Bearer` no app). Nenhuma regra muda por canal. Fonte: SDD-B1, seção 1.4 (B-02).
- **RN-18.3** O BFF **não guarda dado de negócio** (saldo, lançamento, permissão): só a fotografia da sessão. Fonte: SDD-B1, seção 1.5.
- **RN-18.4** Toda rota tem uma linha da matriz e uma caixa que ela exige; rota sem entrada na tabela é **negada**. Fonte: RN-21 e RN-39 do E14; SDD-B1, seção 1.2 item 3.
- **RN-18.5** Dinheiro entra e sai do BFF em reais para a tela e em centavos para o core; a conversão é feita **só** na borda do BFF. Fonte: SDD-00, R-04; SDD-B1, seção 1.2 item 6.
- **RN-18.6** Mudança de permissão vale no **próximo login** (e na hora, se o Master usar "Encerrar todas as sessões"). Fonte: Tide, Q14.10.

## Histórias

### F18.1 · Entrar pelo parceiro certo

#### H18.1 Abrir o endereço do meu banco e ver a marca certa

**Cartão.** Como pessoa de uma empresa cliente, quero abrir o endereço do meu banco e ver a marca dele, e como quem digitou errado quero uma página neutra que não revele quais bancos existem, para saber que estou no lugar certo.

**Conversa.**

- SDD: **SDD-B1**, seções 1.2 item 1 e 4 (resolução do parceiro); **SDD-01** (domínio no cadastro do parceiro). Telas: **H14.4** e **H14.5** (E14).
- **RN-18.7** No web o domínio define o parceiro; no app, o ID do build. Fonte: Tide, Q14.9 e Q14.12.
- **RN-18.8** Endereço desconhecido ou parceiro suspenso: página **sem marca**, só com o símbolo de indisponibilidade, sem login e sem lista de parceiros. Fonte: Tide, Q14.11, resposta e.

**Confirmação.**

- **a. Dado** o parceiro Aurora com domínio `aurora`, **quando** abro `aurora.sinergia.com.br`, **então** o BFF devolve a marca do Aurora e o login mostra só ela. (RN-18.7)
- **b. Dado** um endereço que não existe, **quando** abro, **então** vejo a página neutra e nenhum texto diz quais parceiros existem. (RN-18.8)
- **c. Dado** um parceiro suspenso, **quando** abro o endereço dele, **então** vejo a mesma página neutra, sem login. (RN-18.8)
- **d. Dado** o app do parceiro, **quando** abro o login, **então** o BFF usa o ID do build, e nada do navegador ou do aparelho muda o parceiro. (RN-18.7)

#### H18.2 Entrar com CPF, senha e token e manter a sessão segura

**Cartão.** Como pessoa que usa o banco, quero entrar com CPF, senha e token e ficar logada com segurança, para operar sem que ninguém use a minha sessão.

**Conversa.**

- SDD: **SDD-B1**, seção 1.2 item 2 e seção 5 (sessão opaca, expiração); **SDD-01** (credencial).
- **RN-18.9** A sessão é um identificador **opaco** (não carrega dado nem permissão); o BFF guarda a fotografia dela. Fonte: SDD-B1, seção 1.2 item 2.
- **RN-18.10** No web o identificador vai em cookie `HttpOnly` do host exato; no app, em `Authorization: Bearer`. Fonte: SDD-B1, seção 1.4.
- **RN-18.11** Tempo de sessão parada e limite de tentativas erradas: definidos no SDD-B1 (proposta do PM: 15 minutos e 5 tentativas, bloqueio de 15 minutos, como no CMS, E15 RN-07). Fonte: proposta do PM.

**Confirmação.**

- **a. Dado** CPF, senha e token válidos, **quando** confirmo, **então** entro e a sessão vale só para o parceiro do endereço (ou do app). (RN-18.9)
- **b. Dado** o web, **quando** olho o que o navegador guarda, **então** o identificador está em cookie que o código da página não consegue ler. (RN-18.10)
- **c. Dado** cinco senhas erradas seguidas, **quando** erro a quinta, **então** o acesso bloqueia pelo tempo definido e o evento vai para a trilha. (RN-18.11)
- **d. Dado** sessão parada além do tempo, **quando** volto, **então** vejo o login de novo. (RN-18.11)

#### H18.3 Escolher e trocar a conta

**Cartão.** Como pessoa com acesso a mais de uma conta, quero escolher e trocar de conta sem sair do banco, para operar a empresa certa.

**Conversa.**

- SDD: **SDD-B1** (escolha e troca de conta); **SDD-01** (vínculos). Telas: **H2.3**, **H12.10** e **H14.6**.
- **RN-18.12** A lista traz só as contas do parceiro do endereço (ou do app) e só as não bloqueadas. Fonte: RN-28 e RN-12 do E14.
- **RN-18.13** Trocar de conta troca a fotografia de permissão da sessão **na hora**. Fonte: RN-11 do E14.

**Confirmação.**

- **a. Dado** um CPF com contas em dois parceiros, **quando** escolho conta pelo parceiro A, **então** não vejo as do B. (RN-18.12)
- **b. Dado** que sou Master na conta 1 e só Visualizar em Extrato na conta 2, **quando** troco da 1 para a 2, **então** o menu passa a mostrar só Extrato, sem sair do banco. (RN-18.13)
- **c. Dado** uma conta bloqueada, **quando** abro a lista, **então** ela não pode ser escolhida e as outras sim. (RN-18.12)

### F18.2 · Permissão em toda rota

#### H18.4 Quem não tem permissão não executa, nem digitando o endereço

**Cartão.** Como empresa, quero que cada operação do banco confira a permissão da pessoa no servidor, para que esconder um botão não seja o único controle.

**Conversa.**

- SDD: **SDD-B1**, seção 2 (rota → linha e caixa; negar por padrão); **SDD-02** (catálogo). Telas: **H14.11**, **H14.15** e **H14.16**.
- **RN-18.4** vale aqui.
- **RN-18.14** Sem permissão a resposta é `sem permissão`, **igual no web e no app**, não grava nada e não devolve dado da área; a tentativa fica registrada. Fonte: RN-39 do E14.

**Confirmação.**

- **a. Dado** um Operador só com Visualizar em Transacional, **quando** um pedido de envio de Pix chega ao BFF, **então** a resposta é "sem permissão" e o core nem é chamado. (RN-18.14)
- **b. Dado** uma rota nova sem linha na tabela de permissões, **quando** alguém a chama, **então** é negada. (RN-18.4)
- **c. Dado** o mesmo pedido pelo app e pelo web, **quando** comparo as respostas, **então** são idênticas. (RN-18.2)
- **d. Dado** a recusa, **quando** abro a trilha de segurança da conta, **então** vejo quem, quando e qual operação. (RN-18.14)

#### H18.5 O menu é o mesmo no web e no app

**Cartão.** Como pessoa que usa web e app, quero ver as mesmas áreas nos dois, e só as que posso usar, para não me perder em telas sem acesso.

**Conversa.**

- SDD: **SDD-B1**, seção 1.2 item 4 (montagem do menu). Telas: **H14.10** e **H14.12**.
- **RN-18.15** O BFF monta o menu pela **permissão** da pessoa na conta **e** pelos **produtos** que o parceiro liberou. Sem acesso, o item **some** (não fica apagado nem com cadeado). Fonte: RN-14 e RN-32 do E14.

**Confirmação.**

- **a. Dado** um Operador sem acesso a Cobrança, **quando** o BFF monta o menu, **então** Cobrança não vem, no web e no app. (RN-18.15)
- **b. Dado** um parceiro sem o produto Crédito, **quando** o Master abre o menu, **então** Crédito não aparece. (RN-18.15)
- **c. Dado** que o Master mudou a matriz, **quando** a pessoa entra de novo, **então** o menu muda; antes disso não. (RN-18.6)

### F18.3 · Mesma resposta no web e no app

#### H18.6 Uma resposta só para os dois canais

**Cartão.** Como parceiro, quero que web e app se comportem igual, para o cliente não ter surpresa ao trocar de canal.

**Conversa.**

- SDD: **SDD-B1**, seção 1.4.
- **RN-18.1** e **RN-18.2** valem aqui.

**Confirmação.**

- **a. Dado** o mesmo usuário e o mesmo pedido, **quando** faço no web e no app, **então** corpo, erros e resultado são iguais; só mudam o cookie ou o `Bearer`. (RN-18.2)
- **b. Dado** um pedido sem `X-Canal`, **quando** chega, **então** é tratado como web. (RN-18.1)
- **c. Dado** um pedido de app com o ID de outro parceiro, **quando** a sessão é de um parceiro diferente, **então** o BFF recusa. (RN-18.7)

#### H18.7 Valores certos na tela

**Cartão.** Como usuário, quero que o valor que vejo seja o mesmo que o core guardou, para conferir o extrato sem diferença de centavo.

**Conversa.**

- SDD: **SDD-B1**, seção 1.2 item 6; **SDD-00**, R-04.
- **RN-18.5** vale aqui.

**Confirmação.**

- **a. Dado** um lançamento de 123.456 centavos no core, **quando** abro o extrato, **então** vejo "R$ 1.234,56". (RN-18.5)
- **b. Dado** que digito "R$ 1.234,56" numa transferência, **quando** confirmo, **então** o core recebe 123456 centavos. (RN-18.5)
- **c. Dado** um valor com mais de duas casas, **quando** confirmo, **então** o BFF recusa em vez de arredondar. (RN-18.5)

#### H18.8 Erro que a pessoa entende

**Cartão.** Como usuário, quero mensagens claras quando algo falha, para saber o que fazer.

**Conversa.**

- SDD: **SDD-B1**, seção 7 (catálogo de erros do BFF e tradução dos erros do core); **SDD-00**, seção 7.
- **RN-18.16** Erro do core vira mensagem em português e ação sugerida; nenhum texto técnico, pilha ou nome de tabela chega à tela. Fonte: SDD-B1, seção 7.

**Confirmação.**

- **a. Dado** saldo insuficiente no core, **quando** a pessoa confirma, **então** vê "Saldo insuficiente", sem código técnico. (RN-18.16)
- **b. Dado** uma falha inesperada, **quando** acontece, **então** a tela mostra "Algo deu errado. Tente de novo" e um número de protocolo que o operador acha no log. (RN-18.16)

#### H18.9 Tela rápida, sem dado velho

**Cartão.** Como usuário, quero telas que abrem rápido sem mostrar saldo desatualizado, para confiar no que vejo.

**Conversa.**

- SDD: **SDD-B1**, seção 1.2 item 8 (cache: o que pode, por quanto tempo, com qual chave).
- **RN-18.17** Saldo e extrato **nunca** vêm de cache longo; marca, produtos e textos podem (curto). A chave do cache inclui o parceiro. Fonte: proposta do PM; o SDD-B1 define os tempos.
- **RN-18.18** Cache **nunca** é compartilhado entre parceiros. Fonte: RN-05 do E14.

**Confirmação.**

- **a. Dado** que acabei de transferir, **quando** abro o início, **então** o saldo já mostra o valor novo. (RN-18.17)
- **b. Dado** dois parceiros com marcas diferentes, **quando** cada um abre o login, **então** nenhum recebe a marca do outro. (RN-18.18)

### F18.4 · Segurança e rastro do BFF

#### H18.10 Rastro do que o BFF recusou ou bloqueou

**Cartão.** Como operador da retaguarda, quero achar o que aconteceu num login bloqueado ou numa operação recusada, para atender o cliente com prova.

**Conversa.**

- SDD: **SDD-B1**, seção 8 (log técnico do BFF e eventos que ele manda gravar na trilha do core); **SDD-00**, seção 9.
- **RN-18.19** Login, bloqueio por tentativas, recusa por permissão e encerramento de sessões entram na **trilha** (não só no log técnico). Fonte: RN-39 do E14; SDD-B1, seção 8.
- **RN-18.20** Nada de senha, token ou documento completo no log. Fonte: SDD-00, seção 9.2; LGPD art. 6º, necessidade (consulta feita no E15).

**Confirmação.**

- **a. Dado** um bloqueio por tentativas, **quando** o operador busca o CPF na retaguarda, **então** vê o bloqueio com data, hora e canal. (RN-18.19)
- **b. Dado** o log técnico de um erro, **quando** o leio, **então** não há senha, token nem CPF completo. (RN-18.20)

### F18.5 · Troca do BFF simulado pelo novo

#### H18.11 O banco continua funcionando enquanto o BFF muda

**Cartão.** Como Tide, quero que o IB e o app continuem funcionando a cada passo da troca do BFF simulado pelo definitivo, para validar sem parar a demonstração.

**Conversa.**

- SDD: **SDD-B1**, seção 10 (migração do BFF de hoje e o que entra a cada SDD do core).
- Hoje: contas, extrato e TEF pelo BFF (cartões já entregues: IB usa BFF, ponta a ponta).
- **RN-18.21** Cada passo da migração é entregue **sem quebrar** os testes e a jornada de demonstração que já passam. Fonte: SDD-B1, seção 10; proposta do PM.

**Confirmação.**

- **a. Dado** o BFF novo no lugar do simulado, **quando** rodo a jornada ponta a ponta (retaguarda credita, IB mostra saldo e extrato, TEF), **então** o resultado é o mesmo de antes. (RN-18.21)
- **b. Dado** a sessão fixa de demonstração, **quando** o login real entra, **então** a demonstração continua entrando pelo parceiro de demonstração. (RN-18.21)

## Fora do escopo

Telas; BFF do Comercial (E20, SDD-B2); BFF da retaguarda (E19); regras de dinheiro (E17); CMS por dentro (E15).

## Perguntas ao Tide

Nenhuma nova. Os tempos de sessão e de bloqueio (RN-18.11) são propostas do PM até o SDD-B1 fechar.
