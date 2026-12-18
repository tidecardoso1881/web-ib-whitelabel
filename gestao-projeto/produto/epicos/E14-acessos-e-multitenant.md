# E14 · Acessos e multi-tenant

**Épico estrutural · Tamanho M (6 features), com esforço alto: toca IB, app, retaguarda, CMS, BFF e core · Em definição**

Aprovado pelo Tide em 18/12/2026. Este documento é de definição: não há código nem tela nova aqui. As perguntas que ainda dependem do Tide estão em [02-decisoes.md](../../02-decisoes.md), seção "E14: perguntas ao Tide" (Q14.1 a Q14.12).

## Objetivo

Hoje o banco é uma conta de demonstração com perfis de enfeite. O E14 o transforma numa plataforma que atende vários parceiros ao mesmo tempo, com três mudanças:

1. **Hierarquia real.** A Sinergia vende a solução. Dentro dela ficam os parceiros; dentro de cada parceiro, as empresas e as contas; em cada conta, os usuários com seus perfis.
2. **Endereço e marca por parceiro.** Cada parceiro abre o banco pelo próprio subdomínio e vê a própria marca. Uma pessoa com várias contas escolhe a conta ao entrar.
3. **Permissão que vale de verdade.** Cada perfil diz, por funcionalidade, o que a pessoa pode fazer. Sem permissão de visualizar, o item some do menu e a rota é bloqueada, no IB web e no app.

## Por que agora

- **Valor.** Marca branca só é vendável a mais de um parceiro se a plataforma separar um do outro.
- **Risco.** Hoje um usuário "Consulta" chega a qualquer tela, porque menu e rotas ignoram o perfil. Num banco de verdade isso não passa.
- **Dependência.** Marca, contas, retaguarda e app precisam saber "de qual parceiro" e "o que esta pessoa pode". Quanto mais telas nascerem antes disso, mais retrabalho.

## Hierarquia

```text
Sinergia            vende a solução e é dona da retaguarda
└── Parceiro        quer virar banco; endereço próprio (parceiro.sinergia.com.br); marca no CMS
    └── Empresa     cliente PJ do parceiro
        └── Conta   conta bancária da empresa
            └── Usuário   pessoa, identificada pelo CPF, com acesso a esta conta
                └── Perfil    o que a pessoa vê e faz nesta conta, por funcionalidade
```

Um mesmo CPF aparece como usuário em várias contas, inclusive de parceiros diferentes. Em cada conta ele tem o seu perfil.

## Glossário

Os nomes abaixo valem em todo o épico. Neste épico "cliente" não é usado sozinho: nos documentos antigos ele ora é o parceiro (CMS, arquitetura), ora é a empresa. Os exemplos são fictícios.

- **Sinergia.** Empresa que vende a solução e é dona da retaguarda. Topo da hierarquia.
- **Parceiro.** Empresa que contrata a Sinergia para virar banco digital. Tem subdomínio e marca no CMS. É o "cliente" dos documentos de arquitetura e CMS. Exemplo: Banco Aurora, em `aurora.sinergia.com.br`.
- **Empresa.** Cliente PJ de um parceiro. Pertence a um só parceiro. Exemplo: Atlas Comércio.
- **Conta.** Conta bancária de uma empresa (agência e número). Uma empresa pode ter várias.
- **Usuário.** Pessoa com acesso a uma conta, identificada pelo CPF. A mesma pessoa pode ser usuária de várias contas, com perfil próprio em cada uma.
- **Perfil.** Conjunto de permissões, uma por funcionalidade, que a pessoa recebe numa conta. Hoje há 4 fixos: Administrador, Aprovador, Operador e Consulta.
- **Funcionalidade.** Parte do banco que pode ser liberada ou escondida de um perfil. Exemplos: Extrato, Pix, Cobrança, Gestão de acessos.
- **Permissão.** O nível que o perfil dá a uma funcionalidade (como visualizar, editar, somente leitura). **Os níveis exatos aguardam a captura do Figma e a Q14.3.**
- **Alçada.** Valor máximo, em reais, que a pessoa aprova sozinha. Onde ela mora (usuário ou perfil) é a Q14.4.
- **Operador.** Pessoa que trabalha na retaguarda. Não é o mesmo que o perfil "Operador" de uma conta.
- **Subdomínio.** Parte do endereço que identifica o parceiro. Exemplo: `aurora`.
- **Cadeado da vitrine.** Bloqueio de demonstração comercial ("Disponível na versão completa"). **Não é permissão**: é outro mecanismo (RN-22).

## Origem das regras

Cada regra RN-xx diz de onde vem:

- **Tide:** pedido do Tide em 18/12/2026.
- **Existente:** já vale no produto ou em decisão anterior.
- **Proposta:** proposta do PM. Vale como rascunho até o Tide responder; quando há pergunta ligada, ela vem citada.
- **Pendente:** depende de uma pergunta em aberto. A regra é só um marcador.

## O que já existe

- **Gestão de acessos no IB** (`apps/ib/src/features/conta/acessos/` e `packages/contratos/src/acessos.ts`): abas Usuários, Perfis e Histórico. Os 4 perfis são fixos e a matriz (consultar, incluir, aprovar, administrar, em 8 áreas) é só de leitura. Os dados são simulados. **Nada é bloqueado:** menu e rotas ignoram o perfil.
- **Cadeado da vitrine** (`apps/ib/src/config/recursos.ts`): registro das funcionalidades por rota, com pai e filhos. Põe cadeado nas telas da demonstração. Serve de ponto de partida para a lista de funcionalidades, mas é outro mecanismo.
- **Multicontas e troca de conta** (H2.3, H12.10, `apps/ib/src/features/multicontas/`): a lista de contas vem de uma sessão fixa de demonstração no BFF (`apps/bff/src/sessoes.ts`).
- **CMS** (`apps/cms/`): guarda marcas por identificador. Ainda não sabe o que é parceiro nem subdomínio.
- **Retaguarda** (`apps/retaguarda/`): abas Contas (ajuste de saldo) e Boletos (compensação). Não tem cadastro de parceiros, empresas, usuários nem operadores.
- **Alçada** já é usada em Aprovações (E9) e nas operações de Pix, TED e cobrança, guardada no usuário.

O E14 **evolui a H12.2** (Gestão de acessos do E12). A matriz só de leitura (H12.2.d) deixa de valer quando a F14.4 entrar. O E12 não é alterado neste cartão: o PO da conta atualiza a nota dele quando o E14 começar.

## Telas do Figma

Gestão de acessos (abas Usuários, Perfis e Histórico).

**A captura da tela "Gestão de acessos" está em andamento em outra frente.** Os tipos de permissão, os nomes dos níveis e as colunas da aba Perfis dependem dela e aparecem aqui como **(aguarda a captura do Figma)**. Não há tela no Figma para: cadastro de parceiros na retaguarda, editor de perfis, acesso negado e página de endereço desconhecido. Essas telas são do design.

## Features

- **F14.1 · Hierarquia e cadastro de parceiros na retaguarda** (H14.1 a H14.3)
  - PO responsável: po-retaguarda.
  - Canal: retaguarda web.
  - Depende de: arquiteto (modelo de dados); Q14.7 e Q14.11.
- **F14.2 · Subdomínio e marca por parceiro** (H14.4 e H14.5)
  - PO responsável: po-whitelabel.
  - Canal: IB web e CMS. O app depende da Q14.12.
  - Depende de: arquiteto (endereço e CMS); Q14.9.
- **F14.3 · Escolha de conta no login** (H14.6)
  - PO responsável: po-conta.
  - Canal: IB web e app.
  - Depende de: F14.1; Q14.5.
- **F14.4 · Perfis editáveis com permissão por funcionalidade** (H14.7 a H14.9)
  - PO responsável: po-conta.
  - Canal: IB web. O app lê o resultado.
  - Depende de: captura do Figma; Q14.1 a Q14.4.
- **F14.5 · Menu e rotas obedecem à permissão** (H14.10 a H14.12)
  - PO responsável: po-conta (regra e telas); po-seguranca (em espera) revisa.
  - Canal: IB web e app.
  - Depende de: F14.4; arquiteto (autorização no BFF); Q14.8 e Q14.10.
- **F14.6 · Auditoria** (H14.13 e H14.14)
  - PO responsável: po-seguranca (em espera, ativar com o E14) e po-retaguarda.
  - Canal: IB web e retaguarda.
  - Depende de: Q14.6.

PO do canal mobile (em espera): ativar quando o app entrar em fila. Até lá, os critérios do app ficam escritos (H14.12) e só são conferidos quando o app existir.

## Histórias

Cada história tem **Cartão** (quem quer o quê e para quê), **Conversa** (o que ainda precisa ser conversado) e **Confirmação** (critérios Dado / Quando / Então que o Tide confere na tela). As regras RN-xx estão na seção "Regras de negócio".

### F14.1 · Hierarquia e cadastro de parceiros

#### H14.1 Cadastrar e manter parceiros

**Cartão.** Como operador da Sinergia, quero cadastrar e manter parceiros na retaguarda, para colocar um novo banco no ar sem mexer em código.

**Conversa.**

- Campos mínimos propostos: nome de exibição, razão social, CNPJ, subdomínio e situação (Ativo ou Suspenso). A lista final é do design e do arquiteto.
- A marca (logo, cores, imagens e layout do login) fica no CMS. A retaguarda só liga o parceiro à marca dele.
- Quem opera a retaguarda e com quais permissões: Q14.7. O que a suspensão faz com quem já está dentro: Q14.11.

**Confirmação.**

- **a. Dado** um operador da Sinergia, **quando** abre "Parceiros" na retaguarda, **então** vê a lista com nome, subdomínio e situação de cada parceiro, e uma busca.
- **b. Dado** o formulário "Novo parceiro", **quando** informo nome, razão social, CNPJ válido e um subdomínio livre e confirmo, **então** o parceiro aparece na lista como "Ativo" e a tela mostra o endereço `subdomínio.sinergia.com.br`. (RN-03, RN-04)
- **c. Dado** um subdomínio já usado ou reservado, **quando** confirmo, **então** vejo o erro no campo e o parceiro não é criado. (RN-04)
- **d. Dado** um subdomínio com maiúscula, acento, espaço ou símbolo, **quando** saio do campo, **então** vejo o erro e a regra de escrita. (RN-04)
- **e. Dado** um parceiro cadastrado, **quando** edito o nome de exibição e confirmo, **então** a lista mostra o valor novo e a mudança vai para o histórico. (RN-25)
- **f. Dado** um parceiro, **quando** o suspendo ou reativo, com confirmação, **então** a situação muda na lista e vai para o histórico. **(aguarda Q14.11)** para o efeito sobre quem já está dentro.
- **g. Dado** uma pessoa que não é operador da Sinergia (só se a Q14.7 liberar operadores de parceiro), **quando** abre a retaguarda, **então** não vê "Parceiros" e a rota é bloqueada. (RN-03)

#### H14.2 Cadastrar empresas e contas dentro de um parceiro

**Cartão.** Como operador, quero cadastrar uma empresa e suas contas dentro de um parceiro, para que ela use o banco com a marca desse parceiro.

**Conversa.**

- Quem cadastra: hoje só a Sinergia, na retaguarda (Q14.7).
- Suposição S1: o mesmo CNPJ em dois parceiros são dois cadastros sem ligação entre eles.
- A lista de Contas da retaguarda (titular, agência, número, saldo) hoje não tem parceiro. Ela passa a ser filtrada por parceiro.
- O primeiro usuário da empresa é o administrador, criado pelo mesmo convite da H14.8.

**Confirmação.**

- **a. Dado** um parceiro, **quando** abro as empresas dele, **então** vejo só as empresas desse parceiro, com razão social, CNPJ mascarado e quantidade de contas. (RN-01, RN-05)
- **b. Dado** "Nova empresa" dentro de um parceiro, **quando** informo razão social e CNPJ válido e confirmo, **então** a empresa aparece nesse parceiro. (RN-01)
- **c. Dado** um CNPJ já cadastrado no mesmo parceiro, **quando** confirmo, **então** vejo o erro e nada é criado. (RN-02)
- **d. Dado** um CNPJ que já existe em outro parceiro, **quando** cadastro no parceiro atual, **então** o cadastro é aceito como empresa separada e nenhuma tela mostra a outra. (RN-02, RN-05)
- **e. Dado** uma empresa, **quando** adiciono uma conta com agência e número, **então** a conta aparece nessa empresa e só nela. (RN-01)
- **f. Dado** a empresa nova, **quando** informo nome, CPF válido e e-mail do administrador, **então** ele entra como "Convite enviado" com o perfil Administrador. (RN-01)
- **g. Dado** qualquer cadastro ou edição acima, **quando** concluo, **então** o histórico da retaguarda mostra quem fez, quando e o quê. (RN-25)

#### H14.3 Isolar os dados de cada parceiro

**Cartão.** Como parceiro, quero que minhas empresas, contas e usuários nunca apareçam para outro parceiro, para proteger os meus clientes.

**Conversa.**

- É a base de todo o épico: sem isso não existe multi-tenant.
- Para testar, os dados de desenvolvimento precisam ter pelo menos dois parceiros fictícios com empresas diferentes.
- Vale para IB, app, retaguarda e CMS. A exceção é a Sinergia (Q14.6).

**Confirmação.**

- **a. Dado** dois parceiros com empresas diferentes, **quando** uma pessoa entra pelo subdomínio do parceiro A, **então** nenhuma tela, lista, busca ou aviso mostra empresa, conta ou usuário do parceiro B. (RN-05)
- **b. Dado** uma conta do parceiro B, **quando** a pessoa logada pelo parceiro A tenta abri-la por endereço ou por pedido direto ao servidor, **então** é recusada e a resposta não diz se a conta existe. (RN-05)
- **c. Dado** os perfis, usuários e históricos de um parceiro, **quando** o outro parceiro abre as telas equivalentes, **então** vê só os dele. (RN-05)
- **d. Dado** um operador de parceiro (só se a Q14.7 liberar), **quando** abre a retaguarda, **então** enxerga só o parceiro dele. (RN-05)

### F14.2 · Subdomínio e marca por parceiro

#### H14.4 Entrar pelo subdomínio do parceiro

**Cartão.** Como pessoa de uma empresa, quero abrir o endereço do meu banco e ver a marca dele, para saber que estou no lugar certo.

**Conversa.**

- A marca vem do CMS (logo, nome, cores, imagens, layout do login). A decisão de 14/12 já diz que a marca nunca vem do navegador.
- Como o subdomínio vira o parceiro é decisão do arquiteto.
- Endereço próprio do parceiro (banco.parceiro.com.br): Q14.9.
- O item "Editar marca" do menu do avatar é da vitrine. Com marca por parceiro ele deixa de valer ou passa a levar ao CMS; o po-whitelabel decide.

**Confirmação.**

- **a. Dado** o parceiro Aurora com subdomínio `aurora`, **quando** abro `aurora.sinergia.com.br`, **então** o login mostra o logo, o nome, as cores, a imagem e o layout do Aurora, vindos do CMS. (RN-06)
- **b. Dado** dois parceiros com marcas diferentes, **quando** abro os dois endereços, **então** cada login mostra só a marca do seu parceiro, sem nada do outro. (RN-06, RN-05)
- **c. Dado** que entrei pelo subdomínio de um parceiro, **quando** uso o banco (menu, Home, comprovantes), **então** logo e cores são os desse parceiro em todas as telas. (RN-06)
- **d. Dado** que mudo a marca do parceiro no CMS, **quando** recarrego o login, **então** a marca nova aparece sem publicar o IB de novo. (RN-06)
- **e. Dado** uma marca sem algum item (por exemplo, sem logo), **quando** o login abre, **então** aparece o espaço neutro do logo, nunca um item de outro parceiro. (RN-06, RN-05)

#### H14.5 Endereço desconhecido ou parceiro suspenso

**Cartão.** Como pessoa que digitou o endereço errado, quero uma mensagem clara, para não achar que o banco quebrou.

**Conversa.**

- A página usa a marca neutra da Sinergia, nunca a de um parceiro.
- O texto e o que acontece com um parceiro suspenso dependem da Q14.11. O texto final é do design.

**Confirmação.**

- **a. Dado** um subdomínio que não existe, **quando** abro o endereço, **então** vejo uma página neutra dizendo que o endereço não foi encontrado, sem marca de parceiro, sem formulário de login e sem lista de parceiros. (RN-07)
- **b. Dado** essa página, **quando** leio o texto, **então** ele não revela quais parceiros existem. (RN-07, RN-05)
- **c. Dado** um parceiro suspenso, **quando** abro o subdomínio dele, **então** vejo o aviso definido na Q14.11. **(aguarda Q14.11)**

### F14.3 · Escolha de conta no login

#### H14.6 Escolher a conta ao entrar com um CPF de várias contas

**Cartão.** Como pessoa com acesso a mais de uma conta, quero escolher a conta ao entrar, para operar a empresa certa.

**Conversa.**

- Estende a H2.3 (lista de contas depois do token). Hoje a lista vem de uma sessão fixa de demonstração.
- **Escopo da lista (só as contas do parceiro do endereço, ou as de todos os parceiros) e senha e token por pessoa ou por parceiro: Q14.5.** Os critérios de a a f valem nas duas respostas.
- O design decide como mostrar o parceiro na lista, se for o caso.

**Confirmação.**

- **a. Dado** um CPF com acesso a uma única conta, **quando** passo pelo token, **então** entro direto na Home dela, sem lista. (RN-09)
- **b. Dado** um CPF com acesso a várias contas, **quando** passo pelo token, **então** vejo a lista com razão social, agência e conta de cada uma e escolho uma. (RN-08)
- **c. Dado** que escolho uma conta, **quando** entro, **então** o topo, o menu e as telas mostram os dados dela e obedecem ao meu perfil nela. (RN-10, RN-11)
- **d. Dado** que sou Administrador na conta 1 e Consulta na conta 2, **quando** entro na conta 2, **então** vejo só o que o perfil Consulta permite, e o que eu podia na conta 1 não vale aqui. (RN-10)
- **e. Dado** que estou no portal, **quando** uso "Trocar de conta" e escolho outra, **então** menu e rotas passam a seguir o perfil da conta nova, na hora, sem sair do banco. (RN-11)
- **f. Dado** que estou bloqueado em uma das contas, **quando** passo pelo token, **então** essa conta não pode ser escolhida e as outras continuam disponíveis. (RN-12)
- **g. Dado** um CPF com contas em dois parceiros, **quando** entro, **então** vejo o que a Q14.5 definir. **(aguarda Q14.5)** (RN-28)

### F14.4 · Perfis editáveis com permissão por funcionalidade

#### H14.7 Gerenciar perfis com permissão por funcionalidade

**Cartão.** Como administrador (quem for definido na Q14.1), quero criar e editar perfis dizendo, para cada funcionalidade, o nível de permissão, para que cada pessoa veja e faça só o que lhe cabe.

**Conversa.**

- Hoje: 4 perfis fixos, 4 ações e 8 áreas, só leitura. No E14 a matriz vira editável.
- **Os níveis exatos e a granularidade (por área ou por tela) são a Q14.3 e aguardam a captura do Figma.** Os critérios abaixo não citam nome de nível.
- Quem edita e os perfis de partida: Q14.1 e Q14.2.
- Não confundir com os "recursos da demonstração" (cadeado da vitrine).
- Não definido pelo Tide: o que fazer ao excluir um perfil em uso. O critério "e" propõe o mínimo seguro (RN-19).

**Confirmação.**

- **a. Dado** a aba Perfis, **quando** abro, **então** vejo os perfis da conta e, ao abrir um, a lista de funcionalidades com o nível de cada uma. **(aguarda a captura do Figma)** para rótulos e colunas.
- **b. Dado** que tenho permissão para administrar perfis, **quando** crio um perfil com nome e nível por funcionalidade e salvo, **então** ele passa a poder ser dado aos usuários da conta. (RN-13)
- **c. Dado** um perfil, **quando** mudo o nível de uma funcionalidade e confirmo com a segurança que o banco já usa em Gestão de acessos, **então** a mudança vale para todos os usuários desse perfil. (RN-18, RN-26)
- **d. Dado** um perfil, **quando** dou a uma funcionalidade um nível de ação (editar, aprovar ou administrar) sem o de visualizar, **então** o banco não deixa salvar e explica o motivo: não se age sobre o que não se vê. (RN-16)
- **e. Dado** um perfil em uso, **quando** tento excluí-lo, **então** o banco diz quantos usuários o usam e não exclui; ninguém fica sem perfil. (RN-19)
- **f. Dado** que não tenho permissão para administrar perfis, **quando** abro Gestão de acessos, **então** vejo só o que meu nível permite e nenhum botão de criar ou editar. (RN-14)
- **g. Dado** qualquer criação, edição ou exclusão de perfil, **quando** concluo, **então** o Histórico mostra quem, quando e o que mudou. (RN-25)
- **h. Dado** o perfil de Administrador de uma conta, **quando** o abro, **então** ele cobre todas as funcionalidades, como hoje. (RN-17)

#### H14.8 Dar um perfil ao usuário em cada conta

**Cartão.** Como administrador da conta, quero escolher o perfil de cada usuário, para controlar quem faz o quê nesta conta.

**Conversa.**

- Estende a H12.2.b e c (novo usuário e editar perfil).
- Se o CPF já é usuário de outra conta, o convite não revela nada sobre ele: só cria o acesso nesta conta (RN-05).
- Conta com um único administrador: Q14.8.

**Confirmação.**

- **a. Dado** "Novo usuário", **quando** informo nome, CPF, e-mail e escolho um dos perfis da conta e confirmo, **então** ele entra como "Convite enviado" com esse perfil. (RN-10)
- **b. Dado** um CPF que já é usuário de outra conta, **quando** o convido para esta, **então** ele passa a ter nesta conta o perfil que escolhi, sem alterar o perfil dele na outra. (RN-10)
- **c. Dado** um CPF que também é usuário em outro parceiro, **quando** o convido, **então** nenhuma tela mostra dado dele ou da outra conta. (RN-05)
- **d. Dado** um usuário, **quando** troco o perfil dele e confirmo, **então** a lista mostra o perfil novo e o menu e as rotas dele passam a seguir o perfil novo. (RN-18)
- **e. Dado** que sou o usuário logado, **quando** tento me bloquear, **então** a ação não é permitida. (RN-19; já vale na H12.2.f)
- **f. Dado** que sou o único administrador de acessos da conta, **quando** tento me tirar essa permissão ou mudar meu perfil, **então** vejo o aviso definido na Q14.8. **(aguarda Q14.8)**

#### H14.9 Definir a alçada de valor

**Cartão.** Como administrador, quero definir até quanto cada pessoa aprova sozinha, para manter o controle por alçadas do E9.

**Conversa.**

- Hoje a alçada é do usuário, em R$ (H12.2.b). A pergunta do Tide é se ela passa a ser do perfil: Q14.4.
- Os critérios de a a d valem em qualquer resposta.
- Como o perfil é por conta (RN-10), a alçada também.

**Confirmação.**

- **a. Dado** uma operação acima da alçada de quem a iniciou, **quando** ele confirma, **então** ela vai para Aprovações com o aviso "Enviado para aprovação". (RN-20)
- **b. Dado** um aprovador, **quando** abre a fila, **então** vê e aprova só o que cabe na alçada dele. (RN-20)
- **c. Dado** um perfil sem permissão de aprovar, **quando** a pessoa tem alçada maior que zero, **então** mesmo assim ela não aprova. (RN-20)
- **d. Dado** uma pessoa com alçadas diferentes em duas contas, **quando** uso cada conta, **então** vale a alçada da conta em uso. (RN-10)
- **e. Dado** o lugar onde a alçada é editada (usuário, perfil ou os dois), **quando** a tela abre, **então** ele segue o que a Q14.4 decidir. **(aguarda Q14.4)**

### F14.5 · Menu e rotas obedecem à permissão

#### H14.10 Esconder do menu o que a pessoa não pode ver

**Cartão.** Como pessoa com um perfil restrito, quero ver só as áreas a que tenho acesso, para não me perder em telas que não posso usar.

**Conversa.**

- Regra do Tide: sem permissão de visualizar, o item **some**. Não fica apagado nem com cadeado.
- "Some" vale em todo ponto de entrada da funcionalidade (suposição S3): menu lateral nos três modos, menu do avatar, atalhos, cartões da Home e a opção de organizá-los, busca, links, avisos com destino e tours.
- Itens que todos sempre têm (Início, Meu perfil, Segurança, Notificações, Ajuda, Trocar de conta e Encerrar sessão): Q14.8.
- O cadeado da vitrine continua existindo e é outra coisa (RN-22).

**Confirmação.**

- **a. Dado** um perfil sem permissão de visualizar Pix, **quando** entro, **então** o menu lateral não mostra Pix (nem apagado, nem com cadeado) e os outros itens continuam. (RN-14)
- **b. Dado** o mesmo perfil, **quando** olho a Home, **então** não há atalho nem cartão do Pix, e organizar a Home não oferece o cartão do Pix. (RN-23)
- **c. Dado** o mesmo perfil, **quando** uso a busca, abro um aviso ou sigo um link, **então** nada me leva ao Pix. (RN-23)
- **d. Dado** o mesmo perfil, **quando** olho o menu, **então** as telas filhas do Pix (Pagar, Cobrar, Ler QR Code, Chaves, Agendado, Extrato Pix e Devolver) também não aparecem. (RN-15)
- **e. Dado** um perfil sem permissão de visualizar Gestão de acessos, **quando** abro o menu do avatar, **então** "Gestão de acessos" não aparece. (RN-14, RN-23)
- **f. Dado** um perfil só com leitura em Cobrança, **quando** abro Cobrança, **então** vejo as telas, e as ações que criam, editam ou aprovam não estão disponíveis. (RN-13, RN-16) **(aguarda a captura do Figma)** para o nome do nível.
- **g. Dado** que troco para uma conta onde posso ver Pix, **quando** a Home carrega, **então** o Pix volta ao menu. (RN-11)
- **h. Dado** o perfil Administrador, **quando** entro, **então** o menu está completo, como hoje. (RN-17)
- **i. Dado** o menu completo, só com ícones ou em gaveta, **quando** o perfil não vê uma área, **então** ela falta nos três modos, sem buraco. (RN-14)
- **j. Dado** um item que a Q14.8 definir como mínimo de todos, **quando** o perfil não tem nenhuma permissão sobre ele, **então** ele continua visível. **(aguarda Q14.8)** (RN-24)

#### H14.11 Bloquear a rota e a operação sem permissão

**Cartão.** Como empresa, quero que quem não tem permissão não use a funcionalidade nem digitando o endereço, nem por fora da tela, para que a regra não seja só de enfeite.

**Conversa.**

- A tela de acesso negado é do design. Ela **não** reutiliza o "Disponível na versão completa" da vitrine (RN-22).
- A recusa no servidor é essencial (RN-21). O arquiteto define onde a autorização é conferida.
- Endereços salvos, histórico do navegador e botão voltar também precisam respeitar a regra.

**Confirmação.**

- **a. Dado** um perfil sem permissão de visualizar Pix, **quando** digito `/banco/pix` ou o de uma tela filha, ou abro um endereço salvo, **então** o conteúdo do Pix não aparece e vejo o aviso de que não tenho acesso, com caminho de volta ao Início. (RN-14, RN-15)
- **b. Dado** esse aviso, **quando** o leio, **então** ele diz que falta permissão, e não que a tela não existe nem que é versão completa. (RN-22)
- **c. Dado** um perfil sem permissão de visualizar Pix, **quando** um pedido de consulta ou operação do Pix chega ao servidor por fora da tela, **então** é recusado como "sem permissão" e nenhum dado do Pix volta. (RN-21)
- **d. Dado** um perfil só com leitura em Cobrança, **quando** um pedido para emitir boleto chega ao servidor, **então** é recusado e nada é gravado. (RN-21) **(aguarda a captura do Figma)** para o nome do nível.
- **e. Dado** uma pessoa dentro do banco, **quando** o perfil dela muda, **então** a próxima ação já segue o novo perfil, ou só o próximo login, conforme a Q14.10. **(aguarda Q14.10)**
- **f. Dado** um perfil sem permissão de visualizar Gestão de acessos, **quando** abro `/banco/conta/acessos`, **então** vejo o aviso de acesso negado. (RN-14)

#### H14.12 A mesma regra no app

**Cartão.** Como pessoa que usa o app do banco, quero que o app siga o meu perfil como o web, para ter a mesma experiência e a mesma segurança.

**Conversa.**

- O app ainda não existe (passo 7 da arquitetura). Os critérios ficam escritos e são conferidos quando ele existir.
- A regra e os dados de permissão vêm do mesmo servidor e do pacote de contratos. O app nunca decide sozinho.
- Como o app descobre o parceiro (ele não tem subdomínio): Q14.12.

**Confirmação.**

- **a. Dado** o mesmo perfil na mesma conta, **quando** abro o app e o IB web, **então** as mesmas funcionalidades aparecem e somem nos dois. (RN-14)
- **b. Dado** um perfil sem permissão de visualizar Pix, **quando** abro o app, **então** Pix não aparece na navegação e nenhum link profundo ou aviso me leva a ele. (RN-14, RN-23)
- **c. Dado** um perfil sem permissão, **quando** o app pede o dado ao servidor, **então** a recusa é a mesma do web. (RN-21)
- **d. Dado** que o perfil mudou, **quando** uso o app e o web, **então** os dois mudam juntos. (RN-18)

### F14.6 · Auditoria

#### H14.13 Registrar mudanças de perfis, permissões e usuários

**Cartão.** Como administrador, quero ver quem mudou o quê e quando, para saber a origem de qualquer mudança de acesso.

**Conversa.**

- Estende o Histórico (H12.2.e) para perfis e permissões, e leva as mudanças de parceiro, empresa e conta para o histórico da retaguarda.
- Por quanto tempo guardar os registros: não definido. Entra na SDD com o arquiteto.

**Confirmação.**

- **a. Dado** que crio, edito ou excluo um perfil, **quando** abro o Histórico, **então** o registro mostra quem, quando, qual perfil e o que mudou (de → para). (RN-25)
- **b. Dado** que convido, bloqueio ou troco o perfil de um usuário, **quando** abro o Histórico, **então** vejo o registro, do mais recente ao mais antigo. (RN-25)
- **c. Dado** qualquer registro, **quando** o olho, **então** não existe ação de editar nem de apagar. (RN-25)
- **d. Dado** uma conta, **quando** abro o Histórico dela, **então** vejo só registros dela. (RN-05)
- **e. Dado** que um operador cria, edita ou suspende parceiro, empresa ou conta, **quando** abro o histórico da retaguarda, **então** vejo o operador, a data e o que mudou. (RN-25)

#### H14.14 Registrar o acesso da Sinergia aos dados do parceiro

**Cartão.** Como parceiro, quero saber quando e por que alguém da Sinergia viu dados dos meus clientes, para confiar na plataforma.

**Conversa.**

- **Rascunho: depende por inteiro da Q14.6.** Os critérios abaixo valem se a resposta for a recomendada (leitura com motivo e trilha visível ao parceiro). Se for outra, a história é reescrita.

**Confirmação.**

- **a. Dado** um operador da Sinergia, **quando** abre uma empresa ou conta de um parceiro, **então** precisa informar o motivo antes de ver os dados. (RN-27)
- **b. Dado** esse acesso, **quando** o parceiro abre o histórico dele, **então** vê quem da Sinergia, quando, qual conta e o motivo. (RN-27)
- **c. Dado** um operador da Sinergia, **quando** tenta alterar dados de um parceiro, **então** o que é permitido segue a Q14.6. **(aguarda Q14.6)**

## Regras de negócio

Cada regra traz a origem (Tide, Existente, Proposta ou Pendente) e as histórias que a usam.

### Hierarquia, cadastro e isolamento

- **RN-01.** A hierarquia tem cinco níveis: Sinergia → parceiro → empresa → conta → usuário. Cada item pertence a um só item do nível acima. O usuário existe dentro de cada conta: a mesma pessoa tem um acesso e um perfil por conta. Origem: Tide. Histórias: H14.2.
- **RN-02.** Uma empresa pertence a um só parceiro. O mesmo CNPJ em dois parceiros são dois cadastros independentes, sem ligação entre eles. Dentro do mesmo parceiro, o CNPJ não se repete. Origem: Proposta (S1). Histórias: H14.2.
- **RN-03.** Só a Sinergia cadastra, edita e suspende parceiros, na retaguarda. Origem: Tide (a Sinergia é dona da retaguarda). Histórias: H14.1.
- **RN-04.** O subdomínio do parceiro é único em toda a plataforma, escrito só com letras minúsculas sem acento, números e hífen (nunca no começo nem no fim), e não pode ser nome reservado (por exemplo: retaguarda, cms, api, www). Origem: Proposta (a lista de reservados fica para a SDD). Histórias: H14.1.
- **RN-05.** Os dados de um parceiro (empresas, contas, usuários, perfis, históricos, marca) nunca aparecem para outro parceiro, nem em listas, buscas, avisos ou mensagens de erro. A recusa não revela se o item existe. A única exceção é a Sinergia (RN-27). Origem: Proposta (essencial no multi-tenant). Histórias: H14.2, H14.3, H14.4, H14.8, H14.13.

### Endereço e marca

- **RN-06.** O subdomínio identifica o parceiro e a marca dele (logo, nome, cores, imagens e layout do login) vem do CMS, nunca do navegador. Origem: Tide e Existente (decisão de 14/12). Histórias: H14.4.
- **RN-07.** Em endereço desconhecido ou de parceiro suspenso, aparece uma página neutra, sem marca de parceiro e sem login. Origem: Proposta (o texto do suspenso é a Q14.11). Histórias: H14.5.

### Entrada e contas

- **RN-08.** Um mesmo CPF pode ter acesso a várias contas, inclusive de parceiros diferentes, e escolhe a conta ao entrar. Origem: Tide. Histórias: H14.6.
- **RN-09.** O CPF com uma só conta entra direto, sem lista. Origem: Proposta. Histórias: H14.6.
- **RN-10.** Perfil e alçada valem por conta: a mesma pessoa pode ser Administrador numa conta e Consulta em outra. Origem: Proposta (S4; decorre da hierarquia). Histórias: H14.6, H14.8, H14.9.
- **RN-11.** Ao entrar ou trocar de conta, menu, rotas e permissões passam a seguir o perfil da conta escolhida, na hora. Origem: Proposta. Histórias: H14.6, H14.10.
- **RN-12.** Quem está bloqueado numa conta não pode escolher essa conta. As outras continuam disponíveis. Origem: Proposta (estende a H12.2.c). Histórias: H14.6.
- **RN-28.** O escopo da lista de contas de um CPF com vários parceiros, e se senha e token são da pessoa ou de cada parceiro, seguem a resposta da Q14.5. Origem: Pendente (Q14.5). Histórias: H14.6.

### Perfis e permissões

- **RN-13.** Cada perfil dá, por funcionalidade, um nível de permissão (como visualizar, editar e somente leitura). Os níveis exatos e a granularidade aguardam a captura do Figma e a Q14.3. Origem: Tide e Pendente. Histórias: H14.7, H14.10.
- **RN-14.** Sem permissão de visualizar uma funcionalidade, o item some do menu e a rota é bloqueada. Vale no IB web e no app. Origem: Tide. Histórias: H14.7, H14.10, H14.11, H14.12.
- **RN-15.** Funcionalidade com telas filhas: sem visualizar a funcionalidade, todas as filhas somem e ficam bloqueadas (Pix: Pagar, Cobrar, Ler QR Code, Chaves, Agendado, Extrato Pix e Devolver). Origem: Proposta (o registro da vitrine já liga filhos a pais). Histórias: H14.10, H14.11.
- **RN-16.** Não se age sobre o que não se vê: qualquer nível acima de visualizar inclui visualizar. Origem: Proposta. Histórias: H14.7, H14.10.
- **RN-17.** Hoje há 4 perfis fixos (Administrador, Aprovador, Operador, Consulta) e a matriz é só de leitura. No E14 os perfis passam a ser editáveis, e o Administrador cobre todas as funcionalidades. Quem edita: Q14.1. Perfis de partida: Q14.2. Origem: Existente, que muda no E14. Histórias: H14.7, H14.10.
- **RN-18.** Mudança de perfil, de permissão ou bloqueio vale para todas as sessões da pessoa e para o web e o app ao mesmo tempo. Quando passa a valer (próxima ação ou próximo login): Q14.10. Origem: Proposta. Histórias: H14.7, H14.8, H14.12.
- **RN-19.** Proteções: o usuário logado não bloqueia a si mesmo (Existente); um perfil em uso não é excluído, para ninguém ficar sem perfil (Proposta); a conta nunca fica sem quem administre acessos (Proposta, Q14.8). Origem: Existente e Proposta. Histórias: H14.7, H14.8.
- **RN-20.** Operação acima da alçada de quem a inicia vai para Aprovações, e quem opera não é quem aprova (Existente). A alçada só vale para quem tem permissão de aprovar (Proposta). Onde a alçada é editada: Q14.4. Origem: Existente e Proposta. Histórias: H14.9.
- **RN-24.** Existe um mínimo que toda pessoa mantém, qualquer perfil. A lista está na Q14.8. Origem: Pendente (Q14.8). Histórias: H14.10.

### Servidor, vitrine e pontos de entrada

- **RN-21.** Esconder o item e bloquear a rota na tela não bastam: o servidor também recusa toda consulta e operação da funcionalidade sem permissão, com a mesma resposta para web e app, e nada é gravado. Origem: Proposta (S5, essencial; o arquiteto confirma o desenho). Histórias: H14.11, H14.12.
- **RN-22.** O cadeado da vitrine ("Disponível na versão completa") é outro mecanismo e não substitui permissão. A permissão vem primeiro: sem permissão, o item some, sem cadeado; com permissão e recurso bloqueado na vitrine, continua o cadeado. Origem: Existente e Proposta (S2). Histórias: H14.10, H14.11.
- **RN-23.** "Some" vale em todo ponto de entrada da funcionalidade: menu lateral, menu do avatar, atalhos, cartões da Home e a opção de organizá-los, busca, links, avisos com destino e tours. Origem: Proposta (S3). Histórias: H14.10, H14.12.

### Auditoria e segurança

- **RN-25.** Toda criação, edição, exclusão e suspensão de parceiro, empresa, conta, usuário, perfil e permissão grava quem, quando e o quê (antes e depois). Registros não se editam nem se apagam, e cada conta vê só os seus. Origem: Existente (Histórico da H12.2.e) e Proposta. Histórias: H14.1, H14.2, H14.7, H14.13.
- **RN-26.** Mudar perfil ou permissão é operação sensível e continua pedindo a confirmação de segurança (senha ou token) que o banco já usa. Origem: Existente e Proposta. Histórias: H14.7.
- **RN-27.** O acesso da Sinergia aos dados dos parceiros, e a trilha dele, seguem a resposta da Q14.6. Origem: Pendente (Q14.6). Histórias: H14.14.

## Dependências com o arquiteto

O cartão seguinte é do arquiteto: modelo de dados e autorização técnica. O PM só pede, não desenha. O que o arquiteto precisa entregar para as histórias poderem ser construídas:

1. **Modelo da hierarquia** (parceiro, empresa, conta, usuário, perfil, permissão) e como o mesmo CPF liga a várias contas, com o isolamento por parceiro (RN-05).
2. **Do subdomínio ao parceiro:** como o endereço vira o parceiro no BFF e no CMS; nomes reservados; certificado e DNS (Q14.9).
3. **Autorização no BFF:** onde a permissão é conferida, o formato dela em `packages/contratos`, um só para web e app, e como a mudança chega às sessões abertas (RN-21, RN-18, Q14.10).
4. **Fonte única das funcionalidades:** hoje a lista está no registro da vitrine do IB. Decidir se ela passa a vir do contrato e como o app a usa.
5. **Sessão:** o que ela guarda (pessoa, parceiro, conta escolhida), a troca de conta e as credenciais (Q14.5).
6. **Auditoria:** onde grava e como garantir que o registro não se altera (RN-25).
7. **Retaguarda:** crachá e permissões dos operadores, BFF da retaguarda e visão por parceiro (Q14.7).
8. **Migração:** levar perfis, usuários e histórico, hoje simulados no IB, para o modelo novo sem quebrar os testes atuais da H12.2.
9. **CMS:** ligar cada marca ao parceiro, hoje por identificador solto.

## Fora do escopo

- Modelo de dados e autorização técnica (arquiteto), código e telas novas (design).
- Abertura de conta pelo próprio cliente (onboarding).
- Cobrança da Sinergia aos parceiros (faturamento da plataforma).
- Encerrar ou arquivar um parceiro (o E14 só suspende).
- Entrada com login corporativo (SSO).
- Domínio próprio do parceiro, enquanto a Q14.9 não decidir.

## Pontos de atenção

- **Testes e telas atuais da H12.2** (matriz só de leitura, 4 perfis fixos) mudam com a F14.4. O arquiteto e o po-conta planejam a migração.
- **"Editar marca"** no menu do avatar é da vitrine e conflita com marca por parceiro (H14.4).
- **Documento de arquitetura:** ainda lista a retaguarda, o core e o BFF como "não iniciados", embora já existam em `apps/`. O arquiteto atualiza quando entregar o cartão dele.
- **Suposições do PM** (S1 a S5) estão registradas em [02-decisoes.md](../../02-decisoes.md) e valem até o Tide corrigir.
