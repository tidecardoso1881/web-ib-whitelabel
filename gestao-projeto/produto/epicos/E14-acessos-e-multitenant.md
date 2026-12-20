# E14 · Acessos e multi-tenant

**Épico estrutural · Tamanho M (6 features), com esforço alto: toca IB, app, retaguarda, CMS, BFF e core · Em definição (decisões do Tide de 18/12/2026 registradas)**

Aprovado pelo Tide em 18/12/2026. Este documento é de definição: não há código nem tela nova aqui. As Q14.1 a Q14.12 foram **respondidas pelo Tide em 18/12/2026** (seção "Decisões do Tide de 18/12/2026" abaixo; registro em [02-decisoes.md](../../02-decisoes.md)). Seguem em aberto só as Q14.13 a Q14.16 e os itens marcados **[aberto]**.

**Atualizado em 18/12/2026 com o protótipo do Figma web ("Gestão de acessos") e as regras do Tide.** Onde o protótipo difere do que estava escrito aqui, vale o protótipo. A matriz completa, tela a tela, está em [matriz-de-permissoes.md](../conta/matriz-de-permissoes.md); as divergências com o código estão na seção "Divergências entre o código e o protótipo" deste documento.

## Objetivo

Hoje o banco é uma conta de demonstração com perfis de enfeite. O E14 o transforma numa plataforma que atende vários parceiros ao mesmo tempo, com três mudanças:

1. **Hierarquia real.** A Sinergia vende a solução. Dentro dela ficam os parceiros; dentro de cada parceiro, as empresas e as contas; em cada conta, os usuários com seus perfis.
2. **Endereço e marca por parceiro.** Cada parceiro abre o banco pelo próprio domínio (o domínio define o parceiro) e vê a própria marca. A pessoa tem uma identidade só (CPF, senha e token) com vínculos a vários parceiros; pelo domínio de um parceiro vê só as contas dele e escolhe a conta.
3. **Permissão que vale de verdade.** O perfil de acesso é **por usuário** (não existe conjunto de perfis da empresa). Cada usuário é Master (pode tudo) ou Operador (só o que estiver marcado numa matriz de quatro permissões: Visualizar, Incluir/alterar/excluir, Alterar e Aprovar). Sem acesso à área, o item some do menu, a rota é bloqueada e o servidor recusa, no IB web e no app. Só com Visualizar, a pessoa vê e não executa.

## Por que agora

- **Valor.** Marca branca só é vendável a mais de um parceiro se a plataforma separar um do outro.
- **Risco.** Hoje um usuário "Consulta" chega a qualquer tela e executa qualquer operação, porque menu, rotas e serviços ignoram o perfil. Num banco de verdade isso não passa.
- **Dependência.** Marca, contas, retaguarda e app precisam saber "de qual parceiro" e "o que esta pessoa pode". Quanto mais telas nascerem antes disso, mais retrabalho.

## Decisões do Tide de 18/12/2026

Fonte: ligação do Tide com o assistente (18h37 às 19h15) e o arquivo `handoff-retaguarda-E14-E15.md`, mais as respostas aos detalhes abertos às 19h40, que **valem sobre o arquivo**. As telas de Onboarding, Ficha cadastral, Download, Logs, Parametrizações, Solicitações Gerais e Ajuda da retaguarda são **prévia**: valem as regras, não o desenho.

Marcas de origem: **Tide** (decidido por ele), **aceito** (sugestão que ele aceitou na ligação), **proposta** (do PM ou do assistente, sem fala dele; ponto de partida, não decisão), **[aberto]** (falta resposta).

### Q14.1 a Q14.12

| #                                               | Decisão final                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Origem                                                                  |
| ----------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| Q14.1 Quem cria e edita acessos                 | Em camadas. A Sinergia cria o parceiro e abre as contas, na retaguarda. O **Master de cada conta** cria os usuários e dá as permissões no IB (Gestão de acessos).                                                                                                                                                                                                                                                                                                             | Tide                                                                    |
| Q14.2 Perfis padrão                             | **Sem perfis da empresa.** O perfil de acesso é **por usuário**; não há cópia de perfis por empresa nem "Reaplicar modelo" (na ligação o Tide chegou a escolher a cópia por empresa; a resposta a das 19h40 substitui).                                                                                                                                                                                                                                                       | Tide (19h40)                                                            |
| Q14.3 Níveis de permissão                       | Caixas por área do menu: Visualizar, Incluir/alterar/excluir (uma caixa só), Aprovar e, só em Limites, Alterar. Visualizar é a base. Regras na [matriz](../conta/matriz-de-permissoes.md) e na RN-16.                                                                                                                                                                                                                                                                         | Tide                                                                    |
| Q14.4 Alçada                                    | A **conta** define quantos aprovadores cada faixa de valor exige; **cada usuário** tem o seu valor de alçada na conta.                                                                                                                                                                                                                                                                                                                                                        | Tide (leitura em duas partes dita pelo assistente, sem objeção: aceito) |
| Q14.5 CPF em vários parceiros                   | **Identidade única** (CPF, senha e token) com **vínculos** a parceiros. O **domínio** define o parceiro; a pessoa vê só as contas do parceiro daquele domínio e nunca uma lista de parceiros. A tela de troca de senha avisa que vale para todos os parceiros vinculados.                                                                                                                                                                                                     | Tide; aviso na troca de senha: aceito                                   |
| Q14.6 Sinergia e dados dos clientes             | **Acesso total**, com **log** de todo acesso a dado de cliente (quem e por quê). **Motivo obrigatório** antes de abrir o dado. Dashboards agregados por parceiro livres. A Sinergia pode **editar permissões no lugar do Master**, com log. Se o log é visível ao parceiro: **[aberto]**.                                                                                                                                                                                     | Tide; log: aceito; motivo e edição: Tide (19h40, c e d)                 |
| Q14.7 Quem opera a retaguarda                   | Só a Sinergia na primeira entrega, retaguarda completa. A do parceiro será um recorte dela depois (por isso filtro e coluna de parceiro em tudo).                                                                                                                                                                                                                                                                                                                             | Tide                                                                    |
| Q14.8 Mínimo e conta sem administrador          | Conta sempre com **pelo menos um Master**; o IB impede remover ou bloquear o último. **A troca de Master é só pela Sinergia**, a pedido da empresa. Usuário sem permissão vê só Meu perfil, Dados cadastrais, Sair e o **contato do Master**.                                                                                                                                                                                                                                 | Tide                                                                    |
| Q14.9 Endereço do parceiro                      | Campo **domínio** no cadastro do parceiro (core); o parceiro é resolvido pelo host. Dev: `parceiroN.localhost`. Demo: subdomínio coringa da Sinergia. Produção: domínio próprio depois, só configuração.                                                                                                                                                                                                                                                                      | Tide; desenho: aceito                                                   |
| Q14.10 Mudança de permissão com a pessoa dentro | Vale no **próximo login**. Para o urgente, botão **"Encerrar todas as sessões"** na retaguarda (Usuários) e no IB (Gestão de acessos, para o Master).                                                                                                                                                                                                                                                                                                                         | Tide; botão: aceito                                                     |
| Q14.11 Parceiro ou empresa suspensos            | Ninguém entra; dado guardado no core e visível só na retaguarda. Parceiro suspenso: o domínio mostra a **página de indisponibilidade, sem login**, e todas as sessões caem. Empresa suspensa: bloqueio **depois do login** (o CPF pode ter conta em outra empresa ativa). A página **não tem nenhuma marca**, só um símbolo de indisponibilidade.                                                                                                                             | Tide; desenho: aceito; sem marca: Tide (19h40, e)                       |
| Q14.12 App                                      | **Um app por parceiro** nas lojas, **código único**, parceiro como configuração de build (ID do parceiro no build), pipeline que publica todos, conteúdo e configuração vindos do servidor e do CMS, publicação na conta de desenvolvedor de cada parceiro. Tecnologia **Expo**, com **atualização remota (EAS Update)** para mudanças pequenas. Mudança nativa, nova permissão ou biblioteca nativa exige versão nova nas lojas (nota técnica do arquivo, não fala do Tide). | Tide; Expo e EAS Update: Tide (19h40, h)                                |

### Respostas do Tide às 19h40 (valem sobre o arquivo)

| Item | Decisão                                                                                                                                                                                                                                                | Origem |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------ |
| a    | Perfil de acesso **por usuário**, não por empresa. Substitui a Q14.2 do arquivo.                                                                                                                                                                       | Tide   |
| b    | **Nenhuma caixa marca outra sozinha**, exceto a regra das áreas que têm Visualizar: marcar Incluir/alterar/excluir ou Aprovar marca Visualizar. Cobrança › Emissão tem só **Incluir**; Conta › Tarifas só **Visualizar**; nada mais nessas duas áreas. | Tide   |
| c    | A Sinergia tem acesso total, inclusive para editar permissões no lugar do Master (com log).                                                                                                                                                            | Tide   |
| d    | Motivo **obrigatório** antes de a Sinergia abrir dado de cliente.                                                                                                                                                                                      | Tide   |
| e    | Página de indisponibilidade **sem marca**, só com um símbolo.                                                                                                                                                                                          | Tide   |
| f    | Os aprovadores do workflow aprovam **em paralelo**; a reprovação **reabre a mesma solicitação**. Papéis (gerente comercial, diretores, CEO/COO) configuráveis.                                                                                         | Tide   |
| g    | Painel de publicação dos apps: cartão no Dashboard da retaguarda e aba "App nas lojas" no cadastro do parceiro.                                                                                                                                        | Tide   |
| h    | App continua em **Expo**, com atualização remota (EAS Update) para mudanças pequenas.                                                                                                                                                                  | Tide   |

### Decisões extras (X1 a X13)

| #   | Decisão                                                                                                                                                                                                                                                                        | Origem                                       |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------- |
| X1  | Cadastro do parceiro na retaguarda fica em **Parametrizações**                                                                                                                                                                                                                 | Tide                                         |
| X2  | Contas e usuários iniciais do parceiro entram pelo **Onboarding** da retaguarda                                                                                                                                                                                                | aceito                                       |
| X3  | Gestão de contas ganha **coluna e filtro de Parceiro**                                                                                                                                                                                                                         | Tide                                         |
| X4  | **Tarifário** fica dentro de Gestão de contas                                                                                                                                                                                                                                  | Tide                                         |
| X5  | A permissão **mora no core**; a tela de Permissões existe no IB e na retaguarda                                                                                                                                                                                                | Tide                                         |
| X6  | Retaguarda **sempre em tema claro**                                                                                                                                                                                                                                            | Tide                                         |
| X7  | Usuário sem permissão vê só Meu perfil, Dados cadastrais, Sair e o contato do Master                                                                                                                                                                                           | Tide                                         |
| X8  | Botão **Encerrar todas as sessões** (retaguarda > Usuários; IB > Gestão de acessos)                                                                                                                                                                                            | aceito                                       |
| X9  | **Workflow de aprovação configurável** por tipo de mudança, com caixinhas por aprovador. Parceiro novo: diretor comercial, diretor operacional e CEO/COO, em paralelo. Dia a dia: o gerente comercial faz e o diretor comercial aprova. Reprovação reabre a mesma solicitação. | Tide; paralelo e reabertura: Tide (19h40, f) |
| X10 | A retaguarda do parceiro (futura) é um **recorte** da retaguarda da Sinergia                                                                                                                                                                                                   | Tide                                         |
| X11 | **Cadastro único do parceiro** na retaguarda; o CMS lê e edita só marca e conteúdo desse registro (E15)                                                                                                                                                                        | Tide (19h20)                                 |
| X12 | App: o conjunto da Q14.12                                                                                                                                                                                                                                                      | Tide (19h25)                                 |
| X13 | **Painel de publicação do app por parceiro**: versão, loja, status, motivo de rejeição e alerta de rejeição no sino; cartão no Dashboard e aba "App nas lojas" no parceiro                                                                                                     | aceito (19h29); lugar: Tide (19h40, g)       |

As perguntas D1 a D5 (CMS) são do E15 e ficam no cartão P43.

### Ainda em aberto (E14)

- **[aberto]** Q14.13 (Transacional uma linha ou oito itens), Q14.14 (saldo), Q14.15 (Cartões, Crédito, Multicontas, Documentos) e Q14.16 (travas do Master). Valem as recomendações do PM em [02-decisoes.md](../../02-decisoes.md) até o Tide responder.
- **[aberto]** Se "Dados cadastrais" do mínimo da X7 é o cadastro da própria pessoa ou os dados da empresa (a matriz hoje põe os da empresa só com o Master).
- **[aberto]** Se o mínimo de todos inclui também Início, Segurança, Notificações, Ajuda e Trocar de conta (o Tide disse "e nada mais" depois de perfil, cadastro e sair).
- **[aberto]** Lista completa de áreas da matriz (o print está cortado) e se o "Alterar" de Limites também marca Visualizar (proposta: sim, pela regra geral).
- **[aberto]** Se o log de acesso da Sinergia é visível ao parceiro.
- **[aberto]** Onboarding (KYC e documentos, aprovação da abertura, o que a conta herda do parceiro), Gestão de contas (tema Boletos registrados, o que "Excluir" faz), telas em prévia da retaguarda, Figma da retaguarda (o assistente não teve acesso).

## Hierarquia

```text
Sinergia            vende a solução e é dona da retaguarda (acesso total, com log e motivo)
└── Parceiro        quer virar banco; identificado pelo DOMÍNIO; marca no CMS; cadastro único na retaguarda
    └── Empresa     cliente PJ do parceiro (cada conta tem pelo menos um Master)
        └── Conta   conta bancária da empresa
            └── Usuário   pessoa, identificada pelo CPF, com acesso a esta conta
                └── Tipo de acesso   Master (tudo) ou Operador (só o que a matriz marcar)
                    └── Matriz de permissões   por área: Visualizar, Incluir/alterar/excluir, Alterar, Aprovar
```

Um mesmo CPF é **uma identidade só** (CPF, senha e token) com **vínculos** a vários parceiros e contas. Em cada conta ele tem o seu tipo de acesso e a sua matriz: o perfil é por usuário, não por empresa. Pelo domínio de um parceiro a pessoa vê só as contas desse parceiro.

## Glossário

Os nomes abaixo valem em todo o épico. Neste épico "cliente" não é usado sozinho: nos documentos antigos ele ora é o parceiro (CMS, arquitetura), ora é a empresa. Os exemplos são fictícios.

- **Sinergia.** Empresa que vende a solução e é dona da retaguarda. Topo da hierarquia.
- **Parceiro.** Empresa que contrata a Sinergia para virar banco digital. Tem domínio e marca no CMS. É o "cliente" dos documentos de arquitetura e CMS. Exemplo: Banco Aurora, em `aurora.sinergia.com.br`.
- **Empresa.** Cliente PJ de um parceiro. Pertence a um só parceiro. Exemplo: Atlas Comércio.
- **Conta.** Conta bancária de uma empresa (agência e número). Uma empresa pode ter várias.
- **Usuário.** Pessoa com acesso a uma conta, identificada pelo CPF. A mesma pessoa pode ser usuária de várias contas, com tipo de acesso e matriz próprios em cada uma.
- **Tipo de acesso** (no código antigo, "perfil"). O que a pessoa é numa conta: **Master** ou **Operador**. É o que o protótipo chama de "Tipo de perfil".
- **Master.** Acesso completo a todas as funcionalidades, inclusive criar e editar usuários e aprovar. Não tem matriz. Segue a segregação de funções (RN-38).
- **Operador (de conta).** Só acessa o que estiver marcado na matriz dele. Não é o mesmo que o operador da Sinergia na retaguarda (veja abaixo).
- **Matriz de permissões.** Tabela do Operador, preenchida por usuário no cadastro: linhas são as áreas, colunas são as quatro permissões. Não há perfis nomeados reutilizáveis (RN-30).
- **Área.** Linha da matriz: Transacional (PIX, TED, TEF e pagamentos), Extrato, Limites, Cobrança › Emissão, Cobrança › Gestão e Conta › Tarifas. Cada tela do banco pertence a uma área (veja a matriz completa).
- **Permissão.** Uma das quatro: **Visualizar** (somente leitura), **Incluir, alterar e excluir**, **Alterar** (só em Limites) e **Aprovar**.
- **Funcionalidade.** Tela ou ação do banco, que pode ficar visível ou escondida. Exemplos: Pix, Pagar com Pix, Gestão de acessos. Cada funcionalidade é governada por uma área e uma permissão.
- **Alçada.** Valor máximo, em reais, que a pessoa aprova sozinha. Onde ela mora (usuário ou matriz) é a Q14.4.
- **Operador da Sinergia.** Pessoa que trabalha na retaguarda. Não é o "Operador" de uma conta.
- **Domínio (do parceiro).** Endereço de entrada que identifica o parceiro; campo do cadastro do parceiro no core. Dev: `parceiroN.localhost`; demo: subdomínio coringa da Sinergia; produção: domínio próprio depois. Exemplo: `aurora.sinergia.com.br`.
- **Vínculo.** Ligação de uma identidade (CPF) a um parceiro e a uma conta, com tipo de acesso e matriz próprios.
- **Cadeado da vitrine.** Bloqueio de demonstração comercial ("Disponível na versão completa"). **Não é permissão**: é outro mecanismo (RN-22).

## Origem das regras

Cada regra RN-xx diz de onde vem:

- **Tide:** pedido do Tide em 18/12/2026.
- **Existente:** já vale no produto ou em decisão anterior.
- **Proposta:** proposta do PM. Vale como rascunho até o Tide responder; quando há pergunta ligada, ela vem citada.
- **Pendente:** depende de uma pergunta em aberto. A regra é só um marcador.

## O que já existe

- **Gestão de acessos no IB** (`apps/ib/src/features/conta/acessos/` e `packages/contratos/src/acessos.ts`): abas Usuários, Perfis e Histórico. Os 4 perfis são fixos e a matriz (consultar, incluir, aprovar, administrar, em 8 áreas) é só de leitura. Os dados são simulados. **Nada é bloqueado:** menu e rotas ignoram o perfil, e nenhuma função de escrita dos serviços (Pix, TED, TEF, pagamentos, favorecidos, lotes) confere permissão. Hoje "o servidor recusa por falta de permissão" ainda não existe em lugar nenhum.
- **Cadeado da vitrine** (`apps/ib/src/config/recursos.ts`): registro das funcionalidades por rota, com pai e filhos. Põe cadeado nas telas da demonstração. Serve de ponto de partida para a lista de funcionalidades, mas é outro mecanismo.
- **Multicontas e troca de conta** (H2.3, H12.10, `apps/ib/src/features/multicontas/`): a lista de contas vem de uma sessão fixa de demonstração no BFF (`apps/bff/src/sessoes.ts`).
- **CMS** (`apps/cms/`): guarda marcas por identificador. Ainda não sabe o que é parceiro nem subdomínio.
- **Retaguarda** (`apps/retaguarda/`): abas Contas (ajuste de saldo) e Boletos (compensação). Não tem cadastro de parceiros, empresas, usuários nem operadores.
- **Alçada** já é usada em Aprovações (E9), mas só a cobrança lê a alçada do usuário. Em TED, TEF, pagamentos e devolução de Pix, o limite que manda para Aprovações é uma constante da demonstração (R$ 50.000,00, em `demo/limites.ts`); o envio de Pix não passa por alçada (levantamento de 18/12/2026, a conferir pelo arquiteto).

O E14 **evolui a H12.2** (Gestão de acessos do E12). A matriz só de leitura (H12.2.d) deixa de valer quando a F14.4 entrar. O E12 não é alterado neste cartão: o PO da conta atualiza a nota dele quando o E14 começar.

## Telas do Figma

Gestão de acessos, capturada em 18/12/2026 (Figma "BG - IB Home", seção "Gestão de acessos", 55 frames; resumo em `.figma-cache/web/gestao-acessos/PERMISSOES.md`). O protótipo mostra:

- Abas **Usuários** e **Histórico de acessos** (não há aba Perfis).
- Lista com Usuário, Tipo de acesso, E-mail, Celular, Data de vínculo, Último evento e Status, e os botões Novo usuário, Exportar relatório e Filtros.
- "Novo usuário" em 2 passos: Dados (CPF, nome, nascimento, e-mail, celular, mãe, pai e documento) e Permissões, com confirmação por senha ou token.
- Dois tipos de acesso (Master e Operador) e a matriz de quatro permissões do Operador, preenchida por usuário.

**Não há tela no Figma para:** cadastro de parceiros na retaguarda, acesso negado, página de endereço desconhecido e o menu escondendo itens. Essas telas são do design; a regra está nas RN-32 e RN-33 e na [matriz](../conta/matriz-de-permissoes.md).

## Features

- **F14.1 · Hierarquia e cadastro de parceiros na retaguarda** (H14.1 a H14.3)
  - PO responsável: po-retaguarda.
  - Canal: retaguarda web.
  - Depende de: arquiteto (modelo de dados). Q14.7 e Q14.11 respondidas em 18/12.
- **F14.2 · Subdomínio e marca por parceiro** (H14.4 e H14.5)
  - PO responsável: po-whitelabel.
  - Canal: IB web e CMS. App: um por parceiro, em Expo (Q14.12).
  - Depende de: arquiteto (domínio e CMS). Q14.9 respondida em 18/12.
- **F14.3 · Escolha de conta no login** (H14.6)
  - PO responsável: po-conta.
  - Canal: IB web e app.
  - Depende de: F14.1. Q14.5 respondida em 18/12.
- **F14.4 · Tipo de acesso e matriz de permissões por usuário** (H14.7 a H14.9)
  - PO responsável: po-conta.
  - Canal: IB web. O app lê o resultado.
  - Depende de: Q14.13 e Q14.16 (abertas). Q14.1 a Q14.4 respondidas em 18/12 (perfil por usuário, sem perfis da empresa).
- **F14.5 · Menu, rotas e servidor obedecem à permissão** (H14.10 a H14.12, H14.15 e H14.16)
  - PO responsável: po-conta (regra e telas); po-seguranca (em espera) revisa.
  - Canal: IB web e app.
  - Depende de: F14.4; arquiteto (autorização no BFF); Q14.14 e Q14.15 (abertas). Q14.8 e Q14.10 respondidas em 18/12.
- **F14.6 · Auditoria** (H14.13 e H14.14)
  - PO responsável: po-seguranca (em espera, ativar com o E14) e po-retaguarda.
  - Canal: IB web e retaguarda.
  - Depende de: Q14.6 (respondida em 18/12; se o parceiro vê o log é **[aberto]**).

PO do canal mobile (em espera): ativar quando o app entrar em fila. Até lá, os critérios do app ficam escritos (H14.12) e só são conferidos quando o app existir.

## Histórias

Cada história tem **Cartão** (quem quer o quê e para quê), **Conversa** (o que ainda precisa ser conversado) e **Confirmação** (critérios Dado / Quando / Então que o Tide confere na tela). As regras RN-xx estão na seção "Regras de negócio".

### F14.1 · Hierarquia e cadastro de parceiros

#### H14.1 Cadastrar e manter parceiros

**Cartão.** Como operador da Sinergia, quero cadastrar e manter parceiros na retaguarda, para colocar um novo banco no ar sem mexer em código.

**Conversa.**

- Campos mínimos propostos: nome de exibição, razão social, CNPJ, domínio e situação (Ativo ou Suspenso). A lista final é do design e do arquiteto.
- A marca (logo, cores, imagens e layout do login) fica no CMS. A retaguarda só liga o parceiro à marca dele.
- O parceiro nasce no **cadastro único** da retaguarda, em Parametrizações, com **domínio**, canais, produtos e status (X1, X11), e passa pelo workflow de aprovação (X9). Só a Sinergia opera a retaguarda na primeira entrega (Q14.7). Suspender: ninguém entra, a página de indisponibilidade sem marca assume o domínio e as sessões caem (Q14.11).
- **Ajuste 02 (pedido do Tide, 19/12/2026; cartão P102-PO-AJUSTE-02-CADASTRO-NAO-ATIVA): cadastrar não é ativar.** São três momentos diferentes, e **nenhum estado novo foi criado** e **nenhum aprovador mudou**:
  - **Solicitação:** confirmar o formulário só abre o pedido de cadastro (`parceiro.cadastrar`). Quem aprova e em que ordem está na X9 e no SDD-08, e o fluxo do cadastro está no SDD-09.
  - **Implantação:** com o pedido aprovado, o parceiro nasce "Em implantação" (H15.4) e recebe marca, domínio, canais e demais pendências. Nesta fase ele ainda não está no ar.
  - **Ativação:** é outro pedido, aprovado como o SDD-09 e o SDD-08 já definem, e só vale com as condições de implantação do SDD-09 cumpridas.
  - A H14.1 **não define** quem aprova nem as condições de ativação: ela remete aos SDDs, que continuam como estão.
- **Dúvida para o Tide (a evidência da decisão de risco):** a situação do parceiro logo depois da aprovação do cadastro já está registrada como ponto aberto no SDD-09, **D-01 [aberto]** ("Situação logo depois da aprovação do cadastro"). Há três fontes em conflito: (1) o handoff 4.8, passo 6, diz "Aprovado: parceiro ativo"; (2) o E15 (RN-42 e RN-45) diz "Em implantação"; (3) o texto antigo desta história (critério b) dizia "Ativo". O D-01 recomenda **"Em implantação" até a ativação**, porque, sem marca aprovada, o parceiro não deve ir ao ar. Corrigimos o critério b seguindo essa recomendação, mas **a decisão é sua**. Pergunta ao Tide: **fecha o D-01 como recomendado (Em implantação até a ativação)?** Se preferir "Ativo" logo após a aprovação, o SDD-09 e o E15 é que mudam, e esta história volta a ser revista.
- **Dúvida para o Tide (checklist final por tipo de entidade, segue aberto):** o que precisa estar pronto para ativar um parceiro, uma empresa e uma conta é diferente em cada caso (para a conta, ver a H19.3). Recomendação: manter os três checklists separados, cada um no seu documento de origem, e só juntar a lista final depois que o Tide aprovar cada um. Esta história **não está fechada**: o restante da H14.1 continua em conversa.
- **Ajuste 04 (pedido do Tide; cartão P104-PO-AJUSTE-04-FICHA-RISCO): ficha de revisão manual do parceiro.** Antes de pedir a ativação, a Sinergia preenche uma ficha que registra **o que foi validado, por quem e por quê**. Ela complementa o fluxo de aprovação que já existe (SDD-09 para o cadastro, SDD-08 para a aprovação, H15.4 para a implantação) e **não cria estado novo, aprovador novo nem etapa nova de aprovação**: as mudanças de estado seguem como no Ajuste 02, acima, sem repetir aqui.
  - **Escopo da v1:** a única retaguarda é a da Sinergia, que administra parceiros, empresas titulares, contas PJ e os cadastros e vínculos de pessoas. **Não há portal nem retaguarda do parceiro nesta versão, e não há compromisso de implementação futura.** A ficha é preenchida só pela Sinergia.
  - **Mínimo da ficha:**
    - **Quem é:** identificação da entidade (razão social, CNPJ, tipo de entidade).
    - **Quem responde por ela:** representantes e poderes.
    - **O que pretende fazer:** a operação pretendida com a plataforma.
    - **Para cada item conferido:** fonte ou referência da evidência (onde se viu), data da conferência, responsável pela conferência, divergências encontradas, e **decisão com motivo** (aprovado, reprovado ou pendente, e por quê).
  - **Verificações adicionais por tipo de entidade.** Alguns tipos pedem conferências a mais. Exemplos: **FIDC** (por exemplo, quem administra e quem gere o fundo, e como os poderes de movimentação estão definidos) e **securitizadora** (por exemplo, a natureza da operação e a origem dos recursos). Isto é **exemplo para a conversa, não uma exigência regulatória universal**, e a lista de documentos de cada tipo **não está fechada** aqui.
  - **Fora do escopo:** consultas automáticas (a ficha é preenchida por pessoa, na revisão manual). Não vale também confundir os dois cadastros: **aprovar o parceiro não aprova a empresa titular**; a empresa titular segue a análise e a aprovação dela, no onboarding (SDD-09 e SDD-08 tratam do cadastro e da aprovação, e a H15.4 da implantação).
  - **Regra de ativação:** com **pendência de validação na ficha, o parceiro não é ativado**. Um **CNPJ ativo na Receita, sozinho, não substitui a análise**: é só um dos itens a conferir.
- **Dúvida para o Tide (Ajuste 04, quem preenche e quem decide):** na v1 só a Sinergia atua. Recomendação: o operador que revisa preenche a ficha e **quem já aprova a ativação no SDD-08 enxerga a ficha antes de decidir**, sem trocar aprovador. Você confirma? Se preferir um revisor próprio para a ficha, o SDD-08 é que muda.
- **Dúvida para o Tide (Ajuste 04, listas por tipo de entidade):** o pedido manda **não fechar** a lista de documentos. Recomendação: começar só com o mínimo acima e, para FIDC e securitizadora, deixar as conferências extras como texto livre da ficha, até o jurídico e o compliance da Sinergia indicarem o que cada tipo exige. Quais outros tipos de entidade você quer ver já na lista de exemplos?
- **Dúvida para o Tide (Ajuste 04, onde fica registrado):** recomendação: a ficha fica anexada ao pedido de ativação e entra no histórico do parceiro (H14.13), para a auditoria saber depois o que foi validado. Confirma?
- **Ajuste 18 (pedido do Tide; cartão P118-PO-AJUSTE-18-CAMPOS-BASE): quais campos o cadastro do parceiro exige.** Esta lista **usa os campos que o dicionário do parceiro já tem** (SDD-09, 4.8.1 a 4.8.4); **não cria cadastro paralelo**, não muda quem aprova nem os estados, e nenhum dado real é coletado. O quadro completo, item por item, está no **SDD-09, 4.8.7**. Em resumo, por momento:
  - **Para enviar o cadastro (rascunho):** CNPJ, razão social e o contato responsável. Domínio, canais e produtos entram no envio, mas são **configuração operacional**: dizem como o parceiro funciona e **não provam idoneidade**.
  - **Para pedir a ativação:** tipo de entidade, endereço da sede, representantes com a prova dos poderes, finalidade da parceria, produtos e operação pretendida, volume esperado e a ficha de risco com evidência e resultado (já descrita no Ajuste 04, acima).
  - **Só em certos casos (condicional):** verificação de registro e papéis conforme o tipo e a atividade (por exemplo, administrador e gestor de um FIDC). **Não é campo para todo parceiro.**
  - **Gerado pelo sistema:** situação, pendências, datas, versões e quem registrou. Ninguém digita.
  - **Regra de produto ou exigência de norma:** tudo acima fica como **regra de produto da Sinergia** até o jurídico indicar, item por item, a norma aplicável, o trecho e a data da conferência. O parceiro **não é o titular** de conta: as resoluções de abertura de conta (CMN 4.753, conta de depósitos; BCB 96, conta de pagamento) tratam do titular, que é a empresa (H14.2 e H19.3). **Nenhum item foi declarado obrigatório por regulação.**
  - **Cuidado com o dado:** só se coleta o que está na lista; contrato social, procuração e documento de identidade **não entram** no cadastro, no histórico, no log nem nos exemplos, só a **referência** de onde está a prova.
  - **CNPJ:** o cadastro aceita o CNPJ só com números e o novo, com letras e números, que a Receita Federal começou a emitir em julho de 2026. Os dois convivem; o antigo não muda.
- **Dúvida para o Tide (Ajuste 18, onde ficam os campos novos):** endereço da sede, finalidade da parceria e volume esperado ainda não existem em lugar nenhum (SDD-09, D-19). **Recomendação:** endereço na identidade do parceiro; finalidade e volume (em faixas, não número exato) na ficha de risco, porque são do momento da avaliação; os três exigidos para a ativação, não para o envio. Confirma?
- **Dúvida para o Tide (Ajuste 18, quem é a instituição dona das contas e que norma vale):** sem saber quem provê a conta e se é conta de depósitos, de pagamento ou outro arranjo, **não dá para chamar nada de obrigatório por norma** (SDD-09, D-20; SDD-01, D-18). **Recomendação:** você indica a instituição e o tipo de conta; o jurídico confere as normas e devolve cada item como "obrigatório por norma" (com trecho e data) ou "regra de produto". Até lá, tudo é regra de produto. O que o jurídico deve conferir primeiro?
- **Dúvida para o Tide (Ajuste 18, tipos de entidade e conferências por tipo):** o pedido manda **não fechar** a lista. **Recomendação:** manter o texto livre da ficha para FIDC e securitizadora, como no Ajuste 04, e só transformar em campos depois do jurídico (SDD-09, D-16).
- **Ajuste 19 (cartão P119-PO-AJUSTE-19-DOCUMENTOS-ENTIDADE): documentos do parceiro e dos representantes.** Na ficha do parceiro, os documentos da entidade (ato constitutivo, alterações e atos de designação, conforme o caso) ficam separados dos de cada representante, e em cada representante a prova de identidade fica separada da prova de poderes (ato societário, nomeação ou procuração), ligada ao parceiro e ao vínculo de representação, com vigência e limites quando houver. **Ser Master do IB não faz da pessoa representante do parceiro.** Registro, acesso e trilha: RN-19.42 a RN-19.49 do E19 (H19.4) e SDD-B3, 4.5.3. Documento obrigatório pendente, recusado ou vencido **impede a ativação**, sem impedir salvar o rascunho. Não há lista única: a lista segue o arranjo e a instituição responsável.
- **Dúvida para o Tide (Ajuste 19, documentos por arranjo):** o pedido manda **não fechar** a lista. Recomendação: uma lista por tipo de parceiro, definida com o jurídico e a conformidade junto com a lista da Ajuste 04 acima, e guardada como parametrização versionada. Quem vê, quem confere e por quanto tempo se guarda: ver as dúvidas da H19.4 (E19).
- **Ajuste 16 (pedido do Tide; cartão P116-PO-AJUSTE-16-DICIONARIO-PARCEIRO): dicionário de campos do parceiro.** Os campos desta história agora têm um dicionário, que fica no **SDD-09, seção 4.8** (a fonte única; este épico **não copia** a tabela, só aponta para lá). Ele não muda código, API nem contrato: o formato exato de cada campo continua sendo o esquema proposto na 4.6 do SDD-09.
  - **Três grupos que não se misturam:** (1) **identidade** (identificador, CNPJ, razão social, nome fantasia, contatos); (2) **configuração operacional** (domínio, canais, produtos, banco, limites); (3) **ficha manual de risco** (tipo de entidade, representantes e poderes, operação pretendida, evidência, responsável, data e decisão, que é a do Ajuste 04 acima).
  - **O que o dicionário diz de cada campo:** significado, tipo e formato, de onde vem e quem informa, se é obrigatório em cada etapa (rascunho, envio e ativação), como é conferido, quem vê e se pode mudar. Ele separa o que a pessoa **digita** (entrada), o que o sistema **grava sozinho** e o que cada tela ou sistema **recebe** (saída). Traz também um exemplo pequeno e fictício de pedido de cadastro, marcado como **proposta** (SDD-09, 4.8.6).
  - **Situação não é campo do formulário.** "Em implantação", "Ativo", "Suspenso", "Encerrado" e "Excluído" são o **estado do cadastro**: o sistema calcula e só muda por solicitação aprovada (Ajuste 02, acima). Por isso a frase "situação (Ativo ou Suspenso)" nos campos mínimos propostos no começo desta conversa vale como **dado exibido**, nunca como campo que o operador escolhe ao cadastrar.
  - **Obrigatoriedade por etapa:** o formulário de cadastro (envio) pede id, CNPJ, razão social, nome fantasia, ao menos um contato (com um responsável pelo contrato), domínio e configuração. A **ficha de risco** só entra depois, com o parceiro "Em implantação", e é obrigatória para a **ativação**. Marca e conteúdo ficam fora: são do CMS.
  - **Quem vê o quê:** CNPJ, razão social, contatos e ficha ficam só na retaguarda da Sinergia. A ficha **nunca** chega ao CMS, ao pipeline dos apps nem ao cliente final.
- **Dúvida para o Tide (Ajuste 16, formato do CNPJ; SDD-09 D-14):** o pedido manda **não fixar** a regra antiga de CNPJ só numérico sem consultar a especificação vigente da Receita. Recomendação: o dicionário diz só "CNPJ válido, conforme a especificação vigente da Receita Federal" e a regra de formato e de dígito verificador fica em **verificar** até alguém conferir o ato atual na fonte oficial. Você confirma que ninguém escreve regra de formato antes dessa conferência?
- **Dúvida para o Tide (Ajuste 16, rascunho; SDD-09 D-17):** hoje o sistema não guarda um cadastro pela metade: o formulário só existe até o envio. Recomendação: **não guardar rascunho na v1** e deixar a coluna "rascunho" do dicionário como "não se aplica" até você pedir. Confirma, ou quer que o operador possa salvar e voltar depois?
- **Dúvida para o Tide (Ajuste 16, ficha de risco; SDD-09 D-15, D-16 e D-18):** o pedido manda **não fechar** a lista regulatória por tipo de entidade. Recomendação: manter os nomes dos campos da ficha como **sugestão**, os tipos de entidade como lista aberta e as conferências extras como texto livre. Para os representantes (nome, documento, poderes e evidência), recomendação: guardar só o que a conferência exige, com o cuidado de dado pessoal, e decidir o resto com o jurídico e o compliance da Sinergia. Você concorda em deixar tudo isso aberto até eles responderem?

**Confirmação.**

- **a. Dado** um operador da Sinergia, **quando** abre "Parceiros" na retaguarda, **então** vê a lista com nome, domínio e situação de cada parceiro, e uma busca.
- **b.** (Ajuste 02, cartão P102-PO-AJUSTE-02-CADASTRO-NAO-ATIVA; substitui o texto anterior, que dizia que confirmar o formulário deixava o parceiro "Ativo") **Dado** o formulário "Novo parceiro", **quando** informo nome, razão social, CNPJ válido e um domínio livre e confirmo, **então** a tela mostra que a **solicitação de cadastro foi enviada** para aprovação (X9; fluxo do SDD-09, com aprovação no SDD-08), e o parceiro **não fica ativo** nem no ar por isso: salvar ou enviar o cadastro não habilita o parceiro. Enquanto a solicitação não for aprovada, o parceiro não aparece na lista de parceiros (SDD-09, R-01: ele só passa a existir depois das aprovações) e o domínio não abre o login. Aprovada a solicitação, o parceiro passa a existir como "Em implantação" (H15.4, critério b), **seguindo a recomendação do SDD-09 D-01, ainda pendente da decisão do Tide** (ver a dúvida acima), com o endereço de entrada (na demo, no formato `nome.sinergia.com.br`). Só uma **solicitação de ativação** própria, também aprovada, o torna "Ativo". (RN-03, RN-04)
- **b1.** (Ajuste 02) **Dado** um parceiro "Em implantação", **quando** alguém tenta ativá-lo sem as condições de implantação previstas no SDD-09, **então** a ativação é recusada com a lista do que falta, e a situação não muda. As condições e quem aprova valem como estão no SDD-09 e no SDD-08; esta história não os altera.
- **b2.** (Ajuste 04, cartão P104-PO-AJUSTE-04-FICHA-RISCO) **Dado** um parceiro "Em implantação", **quando** o operador abre a ficha de revisão, **então** ela pede identificação da entidade, representantes e poderes e operação pretendida; e, para cada item conferido, a fonte ou referência da evidência, a data, o responsável, as divergências e a decisão com o motivo.
- **b3.** (Ajuste 04) **Dado** uma ficha com item pendente, sem decisão ou sem motivo, **quando** alguém pede a ativação, **então** ela é recusada com a lista do que falta, e a situação não muda. Não conta como análise ter só a informação de que o CNPJ está ativo.
- **b4.** (Ajuste 04) **Dado** uma ficha preenchida, **quando** a Sinergia consulta o histórico do parceiro, **então** vê o que foi validado, por quem, quando e por quê. O aprovador da ativação (SDD-08) vê a ficha antes de decidir, e o fluxo de aprovação segue como estava.
- **b5.** (Ajuste 04) **Dado** um parceiro cuja ficha foi aprovada, **quando** a Sinergia cadastra a empresa titular, **então** a empresa passa pela análise e aprovação próprias dela: a ficha do parceiro não vale como aprovação da empresa.
- **b6.** (Ajuste 04) **Dado** um parceiro de tipo que pede verificação adicional (por exemplo, FIDC ou securitizadora), **quando** a ficha é preenchida, **então** há espaço para registrar essas conferências com evidência, data, responsável, divergência e decisão. A lista de documentos de cada tipo **não é fixada** nesta história (ver a dúvida acima). Não há consulta automática: tudo é registrado por pessoa.
- **b7.** (Ajuste 18, cartão P118-PO-AJUSTE-18-CAMPOS-BASE) **Dado** o formulário "Novo parceiro", **quando** informo CNPJ, razão social e contato responsável, **então** o cadastro pode ser enviado sem endereço, finalidade, volume ou representantes; esses itens só são cobrados no pedido de ativação. (SDD-09, 4.8.7)
- **b8.** (Ajuste 18) **Dado** um parceiro "Em implantação" sem endereço da sede, representante com prova dos poderes, finalidade, volume esperado ou ficha com evidência e resultado, **quando** alguém pede a ativação, **então** ela é recusada com a lista do que falta e a situação não muda. Domínio, canais e produtos preenchidos **não suprem** nenhum desses itens.
- **b9.** (Ajuste 18) **Dado** um parceiro cujo tipo ou atividade não pede registro e papéis (por exemplo, não é FIDC), **quando** peço a ativação, **então** a verificação de registro e papéis **não é exigida**; para o tipo que a pede, ela aparece na ficha com evidência, data, responsável e decisão.
- **b10.** (Ajuste 18) **Dado** o CNPJ só com números ou com letras e números, **quando** informo e confirmo, **então** os dois são aceitos se o dígito verificador estiver certo; a lista mostra os dois com a máscara que esconde o meio. A regra exata do dígito com letras será conferida na norma da Receita antes de implementar (SDD-09, D-14).
- **b11.** (Ajuste 18) **Dado** qualquer item da lista, **quando** vejo a tela, o histórico ou um exemplo, **então** não há contrato social, procuração nem documento de identidade, só a referência de onde está a prova; e nenhum item aparece como "obrigatório por norma" sem o trecho da norma e a data da conferência.
- **b7.** (Ajuste 19, cartão P119-PO-AJUSTE-19-DOCUMENTOS-ENTIDADE) **Dado** a ficha do Banco Aurora, **quando** a Sinergia abre a aba Documentos, **então** vê os documentos do parceiro separados dos de cada representante e, em cada representante, identidade separada de poderes, com tipo, referência segura, versão, vigência, situação, responsável e data, sem arquivo, número completo nem link aberto.
- **b8.** (Ajuste 19) **Dado** um representante com poderes vencidos, ou um documento obrigatório faltando, **quando** alguém pede a ativação, **então** ela é recusada com a lista do que falta; **quando** salva a ficha, **então** ela grava como rascunho.
- **b9.** (Ajuste 19) **Dado** uma pessoa que é Master numa conta do parceiro e não tem prova de poderes para o parceiro, **quando** a ficha é conferida, **então** ela não conta como representante.
- **b7.** (Ajuste 16, cartão P116-PO-AJUSTE-16-DICIONARIO-PARCEIRO) **Dado** o dicionário de campos do parceiro (SDD-09, 4.8), **quando** o Tide o lê, **então** cada campo tem significado, tipo e formato, fonte e responsável, obrigatoriedade por etapa (rascunho, envio e ativação), validação, visibilidade e se pode mudar, separados em identidade, configuração operacional e ficha de risco, e em entrada, dado gerado pelo sistema e saída.
- **b8.** (Ajuste 16) **Dado** o formulário "Novo parceiro", **quando** o operador o preenche, **então** não existe campo para escolher a situação do parceiro: "Em implantação", "Ativo" e os demais são estado do cadastro, mudam só por solicitação aprovada e aparecem na tela só para leitura.
- **b9.** (Ajuste 16) **Dado** o exemplo de pedido de cadastro do dicionário, **quando** é lido, **então** está rotulado como **proposta**, tem só dados fictícios, não traz situação nem ficha de risco, e o CNPJ aparece como marcador enquanto o formato estiver em revisão (D-14).
- **b10.** (Ajuste 16) **Dado** um ponto sem decisão do dicionário (formato do CNPJ, rascunho, ficha de risco, tipos de entidade, dados dos representantes), **quando** o texto é lido, **então** ele está marcado como dúvida para o Tide, com recomendação, e nenhum valor ou lista regulatória foi fechado.
- **c. Dado** um domínio já usado ou reservado, **quando** confirmo, **então** vejo o erro no campo e o parceiro não é criado. (RN-04)
- **d. Dado** um domínio com maiúscula, acento, espaço ou símbolo, **quando** saio do campo, **então** vejo o erro e a regra de escrita. (RN-04)
- **e. Dado** um parceiro cadastrado, **quando** edito o nome de exibição e confirmo, **então** a lista mostra o valor novo e a mudança vai para o histórico. (RN-25)
- **f. Dado** um parceiro, **quando** o suspendo ou reativo, com confirmação, **então** a situação muda na lista e vai para o histórico; o domínio passa a mostrar a página de indisponibilidade sem login, todas as sessões caem e os dados ficam só na retaguarda (Q14.11).
- **g. Dado** uma pessoa que não é operador da Sinergia (só se a Q14.7 liberar operadores de parceiro), **quando** abre a retaguarda, **então** não vê "Parceiros" e a rota é bloqueada. (RN-03)

#### H14.2 Cadastrar empresas e contas dentro de um parceiro

**Cartão.** Como operador, quero cadastrar uma empresa e suas contas dentro de um parceiro, para que ela use o banco com a marca desse parceiro.

**Conversa.**

- Quem cadastra: hoje só a Sinergia, na retaguarda (Q14.7).
- Suposição S1: o mesmo CNPJ em dois parceiros são dois cadastros sem ligação entre eles.
- A lista de Contas da retaguarda (titular, agência, número, saldo) hoje não tem parceiro. Ela passa a ser filtrada por parceiro.
- O primeiro usuário da empresa é o Master, criado pelo mesmo convite da H14.8.
- **Ajuste 01 (decisão do Tide, 19/12/2026; cartão P101-PO-AJUSTE-01-ATIVACAO-CONTA):** cadastrar empresa e conta **não libera a conta para movimentar**. A conta nasce "Em abertura", pode ficar incompleta e só passa a "Ativa" com a validação da empresa concluída e os poderes de pelo menos um Master confirmados **para aquela conta**. Parceiro ativo não substitui a validação da empresa, e a validação de um parceiro não vale em outro (RN-02). As regras e as dúvidas para o Tide estão na **H19.3** (RN-19.39 a RN-19.41, E19); a pessoa que já existe é reaproveitada, os poderes não.
- **Ajuste 18 (cartão P118-PO-AJUSTE-18-CAMPOS-BASE): campos da empresa titular e da conta.** O **titular é a empresa**; o **Master é um vínculo** e **não se presume representante legal**. A lista completa por momento (rascunho, ativação, condicional, gerado) está na **H19.3 (RN-19.42 a RN-19.44)** e nos SDD-01 (3.3.1) e SDD-03 (C-36). Aqui, só o que muda no cadastro da empresa: o CNPJ aceita o formato só com números e o com letras e números (Receita, julho de 2026); a empresa pode ser salva só com CNPJ, razão social e contato autorizado; endereço, atividade, representantes com a prova dos poderes e a finalidade da conta são cobrados para a conta ficar "Ativa". Situação, validação e identificadores da conta **não são declarados livremente** pelo operador: seguem a regra do Core.
- **Ajuste 17 (cartão P117-PO-AJUSTE-17-DICIONARIO-EMPRESA-CONTA):** o cadastro grava **três registros separados**: empresa titular, conta e Master inicial (só a referência à pessoa e ao vínculo, sem copiar a pessoa). Cada campo, com significado, tipo, fonte, obrigatoriedade por etapa, validação, visibilidade e mudança, está no **SDD-01, 3.3.4** e no **SDD-03, seção 5**; as regras e as dúvidas para o Tide estão na **H19.3** (RN-19.42 a RN-19.44). Saldo, situação e protocolo não são informados no formulário. A lista da tela de contas de hoje (titular, agência, número, saldo) é de demonstração e **não** é a lista para abrir uma conta; por isso o item **e** abaixo (conta com agência e número digitados) fica **a conciliar** na dúvida de contratos da H19.3, sem mudança até a resposta.

**Confirmação.**

- **a. Dado** um parceiro, **quando** abro as empresas dele, **então** vejo só as empresas desse parceiro, com razão social, CNPJ mascarado e quantidade de contas. (RN-01, RN-05)
- **b. Dado** "Nova empresa" dentro de um parceiro, **quando** informo razão social e CNPJ válido e confirmo, **então** a empresa aparece nesse parceiro. (RN-01)
- **c. Dado** um CNPJ já cadastrado no mesmo parceiro, **quando** confirmo, **então** vejo o erro e nada é criado. (RN-02)
- **d. Dado** um CNPJ que já existe em outro parceiro, **quando** cadastro no parceiro atual, **então** o cadastro é aceito como empresa separada e nenhuma tela mostra a outra. (RN-02, RN-05)
- **e. Dado** uma empresa, **quando** adiciono uma conta com agência e número, **então** a conta aparece nessa empresa e só nela. (RN-01)
- **f. Dado** a empresa nova, **quando** informo nome, CPF válido e e-mail do Master, **então** ele entra como "Convite enviado" com o tipo de acesso Master. (RN-01, RN-29)
- **g. Dado** qualquer cadastro ou edição acima, **quando** concluo, **então** o histórico da retaguarda mostra quem fez, quando e o quê. (RN-25)
- **h.** (Ajuste 01) **Dado** a empresa e a conta recém-cadastradas, **quando** a Sinergia ainda não concluiu a validação da empresa ou não confirmou os poderes do Master, **então** a conta aparece como "Em abertura" e nenhuma movimentação é aceita. (H19.3, RN-19.39 e RN-19.40)
- **i.** (Ajuste 18, cartão P118-PO-AJUSTE-18-CAMPOS-BASE) **Dado** "Nova empresa", **quando** informo CNPJ só com números ou com letras e números, razão social e contato autorizado, **então** a empresa é salva nos dois formatos, e os campos que faltam para a conta ficar "Ativa" aparecem como pendência, sem impedir o salvamento. (H19.3, RN-19.42 e RN-19.43)
- **j.** (Ajuste 18) **Dado** uma empresa com Master indicado, **quando** os representantes e a prova dos poderes ainda não foram registrados, **então** o Master **não é tratado como representante legal** e a conta não ativa. (H19.3, RN-19.44)
- **i.** (Ajuste 17) **Dado** o cadastro de uma empresa e de uma conta, **quando** o operador tenta informar saldo, situação ou protocolo, **então** o pedido é recusado e nada é gravado; numa abertura válida, o saldo nasce 0 e a situação "Em abertura". (H19.3, RN-19.43)
- **j.** (Ajuste 17) **Dado** o Master indicado por um CPF que já existe, **quando** salvo, **então** vejo a referência à pessoa existente e nenhum dado dela é copiado para a conta. (RN-29, H19.3, RN-19.42)

#### H14.3 Isolar os dados de cada parceiro

**Cartão.** Como parceiro, quero que minhas empresas, contas e usuários nunca apareçam para outro parceiro, para proteger os meus clientes.

**Conversa.**

- É a base de todo o épico: sem isso não existe multi-tenant.
- Para testar, os dados de desenvolvimento precisam ter pelo menos dois parceiros fictícios com empresas diferentes.
- Vale para IB, app, retaguarda e CMS. A exceção é a Sinergia (Q14.6).

**Confirmação.**

- **a. Dado** dois parceiros com empresas diferentes, **quando** uma pessoa entra pelo domínio do parceiro A, **então** nenhuma tela, lista, busca ou aviso mostra empresa, conta ou usuário do parceiro B. (RN-05)
- **b. Dado** uma conta do parceiro B, **quando** a pessoa logada pelo parceiro A tenta abri-la por endereço ou por pedido direto ao servidor, **então** é recusada e a resposta não diz se a conta existe. (RN-05)
- **c. Dado** os perfis, usuários e históricos de um parceiro, **quando** o outro parceiro abre as telas equivalentes, **então** vê só os dele. (RN-05)
- **d. Dado** um operador de parceiro (só se a Q14.7 liberar), **quando** abre a retaguarda, **então** enxerga só o parceiro dele. (RN-05)

### F14.2 · Subdomínio e marca por parceiro

#### H14.4 Entrar pelo domínio do parceiro

**Cartão.** Como pessoa de uma empresa, quero abrir o endereço do meu banco e ver a marca dele, para saber que estou no lugar certo.

**Conversa.**

- A marca vem do CMS (logo, nome, cores, imagens, layout do login). A decisão de 14/12 já diz que a marca nunca vem do navegador.
- O domínio define o parceiro (Q14.9): campo no cadastro do parceiro; em dev `parceiroN.localhost`, na demo um subdomínio coringa da Sinergia, em produção o domínio próprio depois, só por configuração. Como o host vira o parceiro no BFF e no CMS é decisão do arquiteto.
- O item "Editar marca" do menu do avatar é da vitrine. Com marca por parceiro ele deixa de valer ou passa a levar ao CMS; o po-whitelabel decide.

**Confirmação.**

- **a. Dado** o parceiro Aurora com domínio `aurora.sinergia.com.br` (formato da demo), **quando** abro esse endereço, **então** o login mostra o logo, o nome, as cores, a imagem e o layout do Aurora, vindos do CMS. (RN-06)
- **b. Dado** dois parceiros com marcas diferentes, **quando** abro os dois endereços, **então** cada login mostra só a marca do seu parceiro, sem nada do outro. (RN-06, RN-05)
- **c. Dado** que entrei pelo domínio de um parceiro, **quando** uso o banco (menu, Home, comprovantes), **então** logo e cores são os desse parceiro em todas as telas. (RN-06)
- **d. Dado** que mudo a marca do parceiro no CMS, **quando** recarrego o login, **então** a marca nova aparece sem publicar o IB de novo. (RN-06)
- **e. Dado** uma marca sem algum item (por exemplo, sem logo), **quando** o login abre, **então** aparece o espaço neutro do logo, nunca um item de outro parceiro. (RN-06, RN-05)

#### H14.5 Endereço desconhecido ou parceiro suspenso

**Cartão.** Como pessoa que digitou o endereço errado, quero uma mensagem clara, para não achar que o banco quebrou.

**Conversa.**

- A página **não tem nenhuma marca** (nem de parceiro nem da Sinergia): só um símbolo de indisponibilidade (Q14.11, resposta e).
- Parceiro suspenso: o domínio mostra essa página, sem login. O texto final é do design.

**Confirmação.**

- **a. Dado** um domínio que não existe, **quando** abro o endereço, **então** vejo uma página de endereço não encontrado, sem login e sem lista de parceiros; que ela também seja sem marca e com o símbolo de indisponibilidade é **proposta** (a resposta e do Tide trata só da suspensão). (RN-07)
- **b. Dado** essa página, **quando** leio o texto, **então** ele não revela quais parceiros existem. (RN-07, RN-05)
- **c. Dado** um parceiro suspenso, **quando** abro o domínio dele, **então** vejo a mesma página de indisponibilidade, sem login e sem marca. (RN-07)

### F14.3 · Escolha de conta no login

#### H14.6 Escolher a conta ao entrar com um CPF de várias contas

**Cartão.** Como pessoa com acesso a mais de uma conta, quero escolher a conta ao entrar, para operar a empresa certa.

**Conversa.**

- Estende a H2.3 (lista de contas depois do token). Hoje a lista vem de uma sessão fixa de demonstração.
- **Decidido (Q14.5):** identidade única (CPF, senha e token) com vínculos a parceiros; o domínio define o parceiro; a lista traz **só as contas do parceiro do domínio**. Ninguém vê lista de parceiros.
- Trocar a senha vale para todos os parceiros vinculados; a tela de troca avisa.
- O design decide como mostrar o parceiro na lista, se for o caso.

**Confirmação.**

- **a. Dado** um CPF com acesso a uma única conta, **quando** passo pelo token, **então** entro direto na Home dela, sem lista. (RN-09)
- **b. Dado** um CPF com acesso a várias contas, **quando** passo pelo token, **então** vejo a lista com razão social, agência e conta de cada uma e escolho uma. (RN-08)
- **c. Dado** que escolho uma conta, **quando** entro, **então** o topo, o menu e as telas mostram os dados dela e obedecem ao meu tipo de acesso e à minha matriz nela. (RN-10, RN-11)
- **d. Dado** que sou Master na conta 1 e Operador só com Visualizar em Extrato na conta 2, **quando** entro na conta 2, **então** vejo só o Extrato, e o que eu podia na conta 1 não vale aqui. (RN-10)
- **e. Dado** que estou no portal, **quando** uso "Trocar de conta" e escolho outra, **então** menu e rotas passam a seguir o tipo de acesso e a matriz da conta nova, na hora, sem sair do banco. (RN-11)
- **f. Dado** que estou bloqueado em uma das contas, **quando** passo pelo token, **então** essa conta não pode ser escolhida e as outras continuam disponíveis. (RN-12)
- **g. Dado** um CPF com contas em dois parceiros, **quando** entro, **então** vejo só as contas do parceiro do domínio por onde entrei, nunca as do outro. (RN-28)

### F14.4 · Tipo de acesso e matriz de permissões por usuário

#### H14.7 Definir a matriz de permissões do Operador

**Cartão.** Como Master da conta, quero marcar, para cada Operador, o que ele pode ver e fazer em cada área, para que cada pessoa veja e faça só o que lhe cabe.

**Conversa.**

- Segue o protótipo do Figma (captura de 18/12/2026): dois tipos de acesso (Master e Operador) e uma matriz por usuário, preenchida no passo 2 do "Novo usuário" e editável depois. **Não há perfis nomeados reutilizáveis**; eles ficam como evolução (decisão registrada em 02-decisoes.md). Substitui os 4 perfis fixos e a aba Perfis só de leitura (H12.2.d). (RN-29, RN-30)
- As quatro permissões, as linhas da matriz e o que cada uma cobre, tela a tela, estão na [matriz de permissões](../conta/matriz-de-permissoes.md).
- Quem edita é o Master da conta. Quanto a editar a própria matriz: RN-38 e Q14.16.
- Granularidade da linha Transacional (uma linha ou oito itens): Q14.13.

**Confirmação.**

- **a. Dado** um Master, **quando** abro "Novo usuário" e chego ao passo 2, **então** escolho o tipo de acesso; para Operador vejo a matriz com as linhas e as quatro permissões, e para Master não vejo matriz. (RN-29, RN-30, RN-31)
- **b. Dado** um Operador, **quando** marco as permissões e confirmo com senha e token, **então** ele passa a ter só o que marquei, a mudança vale no próximo login (Q14.10) e o Histórico mostra quem, quando e o que mudou (de → para). (RN-30, RN-18, RN-25, RN-26)
- **c. Dado** a matriz, **quando** marco Incluir/alterar/excluir ou Aprovar numa linha sem Visualizar, **então** o banco marca Visualizar junto e avisa. Para o "Alterar" de Limites vale **[aberto]**, proposta: marca também. A exceção é Cobrança › Emissão, que só tem Incluir. (RN-16, RN-37)
- **d. Dado** a matriz, **quando** olho a coluna "Alterar", **então** ela existe só na linha Limites; nas outras linhas a célula é "não se aplica". (RN-36)
- **e. Dado** um Operador sem nenhuma permissão marcada, **quando** confirmo, **então** o banco avisa que ele terá só o mínimo de todos (Q14.8) e pede uma segunda confirmação. (RN-40)
- **f. Dado** um usuário Master, **quando** abro as permissões dele, **então** vejo "Acesso completo a todas as funcionalidades" e nenhuma matriz. (RN-29)
- **g. Dado** um Operador, **quando** abro Gestão de acessos, **então** não a vejo no menu e a rota está bloqueada: criar e editar usuários é só do Master. (RN-29, RN-40)
- **h. Dado** qualquer criação ou mudança de matriz, **quando** concluo, **então** o Histórico mostra quem, quando e o quê. (RN-25)

#### H14.8 Dar o tipo de acesso ao usuário em cada conta

**Cartão.** Como Master da conta, quero escolher o tipo de acesso de cada usuário, para controlar quem faz o quê nesta conta.

**Conversa.**

- Estende a H12.2.b e c (novo usuário e editar). O protótipo traz status de usuário diferentes dos de hoje (Ativo, Inativo, Em análise, Aguardando biometria, Excluído, Cancelado e Reprovado), menu de ações por status, horário de acesso e novos campos do cadastro. **Isso não é da matriz:** o po-conta atualiza a H12.2 com o protótipo.
- Se o CPF já é usuário de outra conta, o convite não revela nada sobre ele: só cria o acesso nesta conta (RN-05).
- Conta com um único Master: o IB não deixa remover, bloquear nem mudar o tipo dele; **a troca de Master é só pela Sinergia**, na retaguarda, a pedido da empresa (Q14.8).
- Ações sensíveis (novo usuário, ativar, inativar, excluir, cancelar e mudar a matriz) pedem senha eletrônica e token (RN-26).

**Confirmação.**

- **a. Dado** "Novo usuário", **quando** informo os dados do passo 1, escolho o tipo de acesso no passo 2 e confirmo com senha e token, **então** ele entra na lista com esse tipo e o status inicial que o protótipo definir. (RN-29)
- **b. Dado** um CPF que já é usuário de outra conta, **quando** o convido para esta, **então** ele passa a ter nesta conta o tipo e a matriz que escolhi, sem alterar os da outra. (RN-10)
- **c. Dado** um CPF que também é usuário em outro parceiro, **quando** o convido, **então** nenhuma tela mostra dado dele ou da outra conta. (RN-05)
- **d. Dado** um usuário, **quando** troco o tipo de acesso ou a matriz e confirmo, **então** a lista mostra o tipo novo e o menu, as rotas e o servidor dele passam a seguir o novo. (RN-18)
- **e. Dado** que sou o usuário logado, **quando** tento me inativar ou excluir, **então** a ação não é permitida. (RN-19; já vale na H12.2.f)
- **f. Dado** que sou o único Master da conta, **quando** tento tirar meu acesso ou mudar meu tipo, **então** o banco recusa e orienta a pedir a troca de Master à Sinergia. (RN-19)
- **g. Dado** que sou Master, **quando** tento mudar minha própria matriz, tipo ou alçada, **então** o resultado segue a recomendação da Q14.16 (não pode). **(Q14.16 aberta)** (RN-38)

#### H14.9 Definir a alçada de valor

**Cartão.** Como Master, quero definir até quanto cada pessoa aprova sozinha, para manter o controle por alçadas do E9.

**Conversa.**

- Decidido (Q14.4): a **conta** define quantos aprovadores cada faixa de valor exige; **cada usuário** tem o seu valor de alçada na conta. O protótipo de Gestão de acessos não mostra a alçada; o desenho é do design.
- Os critérios de a a d valem em qualquer resposta.
- Como o tipo de acesso e a matriz são por conta (RN-10), a alçada também.
- **Ponto de atenção:** hoje só a cobrança lê a alçada do usuário; TED, TEF, pagamentos e devolução de Pix usam uma constante da demonstração e o envio de Pix não passa por alçada. A alçada por usuário valendo para todas as operações da linha Transacional é pedido ao arquiteto (veja "Dependências com o arquiteto").

**Confirmação.**

- **a. Dado** uma operação acima da alçada de quem a iniciou, **quando** ele confirma, **então** ela vai para Aprovações com o aviso "Enviado para aprovação". (RN-20)
- **b. Dado** um Operador com Aprovar, **quando** abre a fila, **então** vê e aprova só o que cabe na alçada dele e só nas áreas em que tem Aprovar. (RN-20, RN-35)
- **c. Dado** um usuário sem Aprovar, **quando** tem alçada maior que zero, **então** mesmo assim ele não aprova. (RN-20)
- **d. Dado** uma pessoa com alçadas diferentes em duas contas, **quando** uso cada conta, **então** vale a alçada da conta em uso. (RN-10)
- **e. Dado** o lugar onde a alçada é editada (usuário, matriz ou os dois), **quando** a tela abre, **então** a alçada do usuário é editada na conta dele e as faixas de aprovadores são da conta. (RN-20)

### F14.5 · Menu, rotas e servidor obedecem à permissão

#### H14.10 Esconder do menu o que a pessoa não pode ver

**Cartão.** Como Operador, quero ver só as áreas a que tenho acesso, para não me perder em telas que não posso usar.

**Conversa.**

- Regra do Tide: sem acesso à área, o item **some**. Não fica apagado nem com cadeado.
- "Some" vale em todo ponto de entrada da funcionalidade (suposição S3): menu lateral nos três modos, menu do avatar, atalhos, cartões da Home e a opção de organizá-los, busca, links, avisos com destino e tours. A Home e os pontos de entrada, item a item, estão na matriz.
- Pix e Transferências e pagamentos são dois itens de menu da mesma linha da matriz (Transacional): somem juntos (Q14.13).
- Mínimo de todos (Q14.8, X7): Meu perfil, Dados cadastrais, Sair e o contato do Master. Se Início, Segurança, Notificações, Ajuda e Trocar de conta também entram: **[aberto]**.
- O cadeado da vitrine continua existindo e é outra coisa (RN-22).

**Confirmação.**

- **a. Dado** um Operador sem acesso a Transacional, **quando** entro, **então** o menu lateral não mostra Pix nem Transferências e pagamentos (nem apagados, nem com cadeado) e os outros itens continuam. (RN-32)
- **b. Dado** o mesmo Operador, **quando** olho a Home, **então** não há cartão de Pix, Pagar nem Transferir, e organizar a Home não os oferece. (RN-23, RN-32)
- **c. Dado** o mesmo Operador, **quando** uso a busca, abro um aviso ou sigo um link, **então** nada me leva ao Pix nem a Transferências e pagamentos. (RN-23)
- **d. Dado** o mesmo Operador, **quando** olho o menu, **então** as telas filhas do Pix (Pagar, Cobrar, Ler QR Code, Chaves, Agendado, Extrato Pix e Devolver) também não aparecem. (RN-15)
- **e. Dado** um Operador, **quando** abro o menu do avatar, **então** "Gestão de acessos" não aparece, porque é só do Master. (RN-29, RN-40)
- **f. Dado** que troco para uma conta onde posso ver Pix, **quando** a Home carrega, **então** o Pix volta ao menu. (RN-11)
- **g. Dado** um Master, **quando** entro, **então** o menu está completo, como hoje. (RN-29)
- **h. Dado** o menu completo, só com ícones ou em gaveta, **quando** o Operador não vê uma área, **então** ela falta nos três modos, sem buraco. (RN-14)
- **i. Dado** um item que a Q14.8 definir como mínimo de todos, **quando** o Operador não tem nenhuma permissão sobre ele, **então** ele continua visível (Meu perfil, Dados cadastrais, Sair e contato do Master). (RN-24)
- **j. Dado** um Operador sem acesso a Cobrança, **quando** entro, **então** Cobrança some do menu e da Home, nenhuma busca, aviso ou link leva a ela, e a rota e a API continuam bloqueadas (H14.11). (RN-32)
- **k. Dado** um Operador só com Incluir em Cobrança › Emissão, **quando** abro Cobrança, **então** vejo no menu só "Emitir boleto" e não vejo painel, gestão, instruções, pagadores nem link de pagamento. (RN-37)

#### H14.11 Bloquear a rota e a operação sem permissão

**Cartão.** Como empresa, quero que quem não tem permissão não use a funcionalidade nem digitando o endereço, nem por fora da tela, para que a regra não seja só de enfeite.

**Conversa.**

- A tela de acesso negado é do design. Ela **não** reutiliza o "Disponível na versão completa" da vitrine (RN-22).
- A recusa no servidor é essencial (RN-21, RN-39). O arquiteto define onde a autorização é conferida.
- Endereços salvos, histórico do navegador e botão voltar também precisam respeitar a regra.
- Rota de **leitura** exige Visualizar; rota de **ação** (por exemplo `/banco/pix/pagar`) exige Incluir, mesmo para quem tem Visualizar.

**Confirmação.**

- **a. Dado** um Operador sem acesso a Transacional, **quando** digito `/banco/pix` ou o de uma tela filha, ou abro um endereço salvo, **então** o conteúdo do Pix não aparece e vejo o aviso de que não tenho acesso, com caminho de volta ao Início. (RN-32, RN-15)
- **b. Dado** esse aviso, **quando** o leio, **então** ele diz que falta permissão, e não que a tela não existe nem que é versão completa. (RN-22)
- **c. Dado** o mesmo Operador, **quando** um pedido de consulta ou operação do Pix chega ao servidor por fora da tela, **então** é recusado como "sem permissão" e nenhum dado do Pix volta. (RN-21, RN-39)
- **d. Dado** um Operador só com Visualizar em Cobrança › Gestão, **quando** um pedido para emitir boleto ou criar uma instrução chega ao servidor, **então** é recusado e nada é gravado. (RN-39)
- **e. Dado** uma pessoa dentro do banco, **quando** a matriz ou o tipo dela muda, **então** a mudança só vale no **próximo login** (Q14.10); para valer na hora, o Master (ou a Sinergia) usa "Encerrar todas as sessões". (RN-18)
- **f. Dado** um Operador, **quando** abro `/banco/conta/acessos`, **então** vejo o aviso de acesso negado. (RN-29, RN-40)
- **g. Dado** um Operador sem acesso a Cobrança, **quando** um pedido de qualquer operação de cobrança chega ao servidor, **então** é recusado como "sem permissão". (RN-39)

#### H14.12 A mesma regra no app

**Cartão.** Como pessoa que usa o app do banco, quero que o app siga o meu tipo de acesso e a minha matriz como o web, para ter a mesma experiência e a mesma segurança.

**Conversa.**

- O app ainda não existe (passo 7 da arquitetura). Os critérios ficam escritos e são conferidos quando ele existir.
- A regra e os dados de permissão vêm do mesmo servidor e do pacote de contratos. O app nunca decide sozinho.
- Como o app descobre o parceiro (Q14.12, decidida): um app por parceiro nas lojas, com o ID do parceiro embutido no build; código único, em Expo, com atualização remota (EAS Update) para mudanças pequenas.

**Confirmação.**

- **a. Dado** o mesmo usuário na mesma conta, **quando** abro o app e o IB web, **então** as mesmas funcionalidades aparecem e somem nos dois. (RN-14)
- **b. Dado** um Operador sem acesso a Transacional, **quando** abro o app, **então** Pix não aparece na navegação e nenhum link profundo ou aviso me leva a ele. (RN-14, RN-23)
- **c. Dado** um Operador sem permissão, **quando** o app pede o dado ao servidor, **então** a recusa é a mesma do web. (RN-21)
- **d. Dado** que a matriz mudou, **quando** uso o app e o web, **então** os dois mudam juntos. (RN-18)

#### H14.15 Só Visualizar vê e não executa

**Cartão.** Como Operador com só Visualizar numa área, quero consultar tudo dela sem poder executar nada, para acompanhar a conta sem risco de mexer nela.

**Conversa.**

- Regra do Tide: com Visualizar a pessoa vê saldo, extrato e consultas, mas não executa. Exemplo: não envia Pix.
- Os botões de ação ficam **ocultos** (decisão do PM: o Tide aceitou "ocultos ou desabilitados"; ocultar é coerente com "o item some" e evita botão cinza sem explicação). Em campo de entrada de ação, como "Linha digitável" e "Valor" nos cartões Pagar e Transferir da Home, vale o mesmo.
- A lista de botões de cada tela, com o rótulo exato, está na [matriz](../conta/matriz-de-permissoes.md).
- Saldo no topo da tela: Q14.14.

**Confirmação.**

- **a. Dado** um Operador só com Visualizar em Transacional, **quando** abro o painel Pix, **então** vejo o painel, as chaves, os QR Codes gerados, os favorecidos e o Extrato Pix, e **nenhum** botão de envio ("Enviar Pix", "Pagar"), de gerar QR Code, de cadastrar ou excluir chave nem de devolver. (RN-33)
- **b. Dado** o mesmo Operador, **quando** um pedido de envio de Pix chega ao servidor, **então** é recusado como "sem permissão", o saldo não muda e nada é gravado. (RN-39)
- **c. Dado** o mesmo Operador, **quando** digito `/banco/pix/pagar`, **então** vejo o aviso de acesso negado, mesmo tendo Visualizar. (RN-33)
- **d. Dado** o mesmo Operador, **quando** olho a Home, **então** o cartão Pix mostra chaves e QR Codes, sem o atalho "Gerar QR code", e os cartões Pagar e Transferir mostram só a lista, sem campo nem botão de continuar. (RN-33)
- **e. Dado** um Operador com Visualizar e sem "Alterar" em Limites, **quando** abro Limites, **então** vejo os limites e não vejo a ação de alterar. (RN-36)
- **f. Dado** um Operador só com Visualizar em Extrato, **quando** abro o Extrato, **então** consulto, filtro, exporto e abro o comprovante, e nada mais é oferecido. (RN-33)
- **g. Dado** um Operador com Incluir, alterar e excluir em Transacional, **quando** envio um Pix, **então** a operação é feita, ou vai para Aprovações se passar da minha alçada. (RN-34, RN-20)

#### H14.16 Aprovar só com a permissão Aprovar

**Cartão.** Como empresa, quero que só aprove quem recebeu essa permissão, e só o que cabe nela, para manter o controle por alçadas.

**Conversa.**

- Aprovar existe nas linhas Transacional e Cobrança › Gestão. "Aprovações" não é uma linha da matriz: o item de menu aparece para quem tem Aprovar em alguma delas (RN-35).
- Aprovar inclui reprovar.
- Onde o Operador sem Aprovar acompanha o status do que enviou para aprovação: nas telas da própria área (Transferências e pagamentos, Cobrança); o design confirma o lugar.
- Pendências de Crédito (contratação acima da alçada) não têm linha na matriz: seguem a Q14.15.

**Confirmação.**

- **a. Dado** um Operador sem Aprovar em nenhuma linha, **quando** entro, **então** Aprovações não aparece no menu nem na Home, a rota é bloqueada e o servidor recusa aprovar e reprovar. (RN-35, RN-39)
- **b. Dado** um Operador com Aprovar só em Transacional, **quando** abro Aprovações, **então** vejo só transferências e pagamentos; instruções de cobrança e troca de cedente não aparecem. (RN-35)
- **c. Dado** um Operador com Aprovar em Cobrança › Gestão, **quando** abro Aprovações, **então** vejo instruções de boleto e troca de cedente dentro da minha alçada. (RN-35, RN-20)
- **d. Dado** uma operação que eu mesmo iniciei, **quando** abro Aprovações, **então** ela não aparece para eu aprovar. (RN-38)
- **e. Dado** um Master, **quando** abro Aprovações, **então** vejo o que cabe na minha alçada e não vejo o que eu mesmo iniciei. (RN-38)
- **f. Dado** um Operador sem Aprovar que enviou um item para aprovação, **quando** abro a tela da área, **então** vejo o status do item (aguardando, aprovado, reprovado), sem botão de aprovar. (RN-33)

### F14.6 · Auditoria

#### H14.13 Registrar mudanças de tipos de acesso, matrizes e usuários

**Cartão.** Como Master, quero ver quem mudou o quê e quando, para saber a origem de qualquer mudança de acesso.

**Conversa.**

- Estende o Histórico (H12.2.e) para perfis e permissões, e leva as mudanças de parceiro, empresa e conta para o histórico da retaguarda.
- Por quanto tempo guardar os registros: não definido. Entra na SDD com o arquiteto.

**Confirmação.**

- **a. Dado** que mudo a matriz ou o tipo de acesso de um usuário, **quando** abro o Histórico, **então** o registro mostra quem, quando, qual usuário e o que mudou (de → para). (RN-25)
- **b. Dado** que convido, inativo, excluo ou cancelo um usuário, **quando** abro o Histórico, **então** vejo o registro, do mais recente ao mais antigo. (RN-25)
- **c. Dado** qualquer registro, **quando** o olho, **então** não existe ação de editar nem de apagar. (RN-25)
- **d. Dado** uma conta, **quando** abro o Histórico dela, **então** vejo só registros dela. (RN-05)
- **e. Dado** que um operador cria, edita ou suspende parceiro, empresa ou conta, **quando** abro o histórico da retaguarda, **então** vejo o operador, a data e o que mudou. (RN-25)

#### H14.14 Registrar o acesso da Sinergia aos dados do parceiro

**Cartão.** Como parceiro, quero saber quando e por que alguém da Sinergia viu dados dos meus clientes, para confiar na plataforma.

**Conversa.**

- Decidido (Q14.6): a Sinergia tem **acesso total**, com **log** de todo acesso a dado de cliente e **motivo obrigatório** antes de abrir o dado; pode **editar permissões no lugar do Master**, com log. Dashboards agregados por parceiro são livres.
- **[aberto]** Se o parceiro vê esse log: o critério b abaixo era da opção B e o Tide não decidiu a visibilidade.

**Confirmação.**

- **a. Dado** um operador da Sinergia, **quando** abre uma empresa ou conta de um parceiro, **então** precisa informar o motivo (obrigatório) antes de ver os dados, e o acesso vai para Logs com quem, quando, qual conta e o motivo. (RN-27)
- **b. Dado** esse acesso, **quando** o parceiro abre o histórico dele, **então** vê quem da Sinergia, quando, qual conta e o motivo. **[aberto]** (RN-27)
- **c. Dado** um operador da Sinergia, **quando** tenta alterar dados de um parceiro, **então** pode, inclusive editar permissões no lugar do Master, e a ação vai para Logs com o motivo. (RN-27)

## Regras de negócio

Cada regra traz a origem (Tide, Existente, Proposta ou Pendente) e as histórias que a usam.

### Hierarquia, cadastro e isolamento

- **RN-01.** A hierarquia tem cinco níveis: Sinergia → parceiro → empresa → conta → usuário. Cada item pertence a um só item do nível acima. O usuário existe dentro de cada conta: a mesma pessoa tem um acesso, um tipo de acesso e uma matriz por conta. Origem: Tide. Histórias: H14.2.
- **RN-02.** Uma empresa pertence a um só parceiro. O mesmo CNPJ em dois parceiros são dois cadastros independentes, sem ligação entre eles. Dentro do mesmo parceiro, o CNPJ não se repete. Origem: Proposta (S1). Histórias: H14.2.
- **RN-03.** Só a Sinergia cadastra, edita e suspende parceiros, na retaguarda. Origem: Tide (a Sinergia é dona da retaguarda). Histórias: H14.1.
- **RN-04.** O domínio do parceiro (hoje um subdomínio da Sinergia; em dev, `*.localhost`) é único em toda a plataforma, escrito só com letras minúsculas sem acento, números e hífen (nunca no começo nem no fim), e não pode ser nome reservado (por exemplo: retaguarda, cms, api, www). Origem: Proposta (a lista de reservados fica para a SDD). Histórias: H14.1.
- **RN-05.** Os dados de um parceiro (empresas, contas, usuários, matrizes, históricos, marca) nunca aparecem para outro parceiro, nem em listas, buscas, avisos ou mensagens de erro. A recusa não revela se o item existe. A única exceção é a Sinergia (RN-27). Origem: Proposta (essencial no multi-tenant). Histórias: H14.2, H14.3, H14.4, H14.8, H14.13.

### Endereço e marca

- **RN-06.** O domínio identifica o parceiro e a marca dele (logo, nome, cores, imagens e layout do login) vem do CMS, nunca do navegador. Origem: Tide e Existente (decisão de 14/12). Histórias: H14.4.
- **RN-07.** Em endereço desconhecido ou de parceiro suspenso, aparece uma página **sem nenhuma marca** (só um símbolo de indisponibilidade) e sem login. Origem: Tide (Q14.11, resposta e). Histórias: H14.5.

### Entrada e contas

- **RN-08.** Um mesmo CPF é uma identidade só, com vínculos a vários parceiros e contas; pelo domínio de um parceiro escolhe entre as contas dele. Origem: Tide (Q14.5). Histórias: H14.6.
- **RN-09.** O CPF com uma só conta entra direto, sem lista. Origem: Proposta. Histórias: H14.6.
- **RN-10.** Tipo de acesso, matriz e alçada valem por conta: a mesma pessoa pode ser Master numa conta e Operador só com Visualizar em outra. Origem: Proposta (S4; decorre da hierarquia). Histórias: H14.6, H14.8, H14.9.
- **RN-11.** Ao entrar ou trocar de conta, menu, rotas e permissões passam a seguir o tipo de acesso e a matriz da conta escolhida, na hora. Origem: Proposta. Histórias: H14.6, H14.10.
- **RN-12.** Quem está bloqueado numa conta não pode escolher essa conta. As outras continuam disponíveis. Origem: Proposta (estende a H12.2.c). Histórias: H14.6.
- **RN-28.** Senha e token são **únicos por usuário** e valem em todos os parceiros vinculados (a tela de troca avisa). O domínio define o parceiro e a lista traz só as contas dele. Origem: Tide (Q14.5). Histórias: H14.6.

### Tipos de acesso e permissões

- **RN-13.** A matriz dá, por área, até quatro permissões: Visualizar, Incluir/alterar/excluir, Alterar (só em Limites) e Aprovar. As áreas e as telas de cada uma estão na matriz de permissões. Origem: Tide (protótipo; responde a Q14.3). Histórias: H14.7, H14.10.
- **RN-14.** Sem acesso a uma funcionalidade, o item some do menu e a rota é bloqueada; o servidor também recusa (RN-21). Vale no IB web e no app. Origem: Tide. Histórias: H14.7, H14.10, H14.11, H14.12.
- **RN-15.** Funcionalidade com telas filhas: sem acesso à funcionalidade, todas as filhas somem e ficam bloqueadas (Pix: Pagar, Cobrar, Ler QR Code, Chaves, Agendado, Extrato Pix e Devolver). Origem: Proposta (o registro da vitrine já liga filhos a pais). Histórias: H14.10, H14.11.
- **RN-16.** Não se age sobre o que não se vê: Incluir/alterar/excluir e Aprovar numa linha incluem Visualizar da mesma linha, e a matriz marca Visualizar junto. Se o "Alterar" de Limites também marca Visualizar está **[aberto]** (proposta: sim). Vale só nas áreas que têm Visualizar; Emissão (só Incluir) e Tarifas (só Visualizar) não marcam nada (RN-37). Desmarcar Visualizar desmarca o resto da área (proposta). Origem: Tide (resposta b) e Proposta. Histórias: H14.7, H14.10.
- **RN-17.** Os 4 perfis fixos (Administrador, Aprovador, Operador e Consulta) e a aba Perfis só de leitura saem. Ficam dois tipos de acesso (RN-29) e a matriz por usuário (RN-30). Na migração dos dados simulados, o Administrador vira Master e os outros viram Operador com a matriz equivalente à atual (`matrizDe`), conferida pelo po-conta. Origem: Existente, que muda no E14 (protótipo). Histórias: H14.7, H14.10.
- **RN-18.** Mudança de tipo de acesso, de matriz, de alçada ou bloqueio vale para todas as sessões da pessoa e para o web e o app ao mesmo tempo. Passa a valer no **próximo login**; o botão "Encerrar todas as sessões" (retaguarda e Gestão de acessos) cobre o urgente (Q14.10, X8). Origem: Tide. Histórias: H14.7, H14.8, H14.12.
- **RN-19.** Proteções: o usuário logado não bloqueia nem exclui a si mesmo (Existente); a conta tem sempre pelo menos um Master e a troca de Master é só pela Sinergia (Tide, Q14.8). Origem: Existente e Tide. Histórias: H14.7, H14.8.
- **RN-20.** Operação acima da alçada de quem a inicia vai para Aprovações, e quem opera não é quem aprova (Existente). A alçada só vale para quem tem Aprovar, e o Master também segue a alçada (Proposta, Q14.16). A conta define quantos aprovadores cada faixa de valor exige e cada usuário tem o seu valor de alçada (Tide, Q14.4). Origem: Existente, Tide e Proposta. Histórias: H14.9.
- **RN-24.** Existe um mínimo que toda pessoa mantém, qualquer tipo de acesso. Segundo o Tide (Q14.8, X7): Meu perfil, Dados cadastrais, Sair e o contato do Master; o resto do mínimo proposto pelo PM está **[aberto]**. Origem: Tide. Histórias: H14.10.
- **RN-29.** Em cada conta, cada usuário tem um de dois tipos de acesso. **Master:** acesso completo a todas as funcionalidades, inclusive criar e editar usuários e aprovar; não tem matriz; só ele acessa Gestão de acessos. **Operador:** só acessa o que estiver marcado na matriz dele. Origem: Tide. Histórias: H14.2, H14.7, H14.8, H14.10.
- **RN-30.** A matriz do Operador é por usuário e por conta: preenchida no passo 2 do "Novo usuário" e editável pelo Master, com senha e token. Não há perfis nomeados reutilizáveis na primeira entrega (evolução possível). Origem: Tide (protótipo). Histórias: H14.7, H14.8.
- **RN-31.** A matriz tem seis linhas e quatro permissões. Transacional (PIX, TED, TEF e pagamentos): Visualizar, Incluir/alterar/excluir e Aprovar. Extrato: Visualizar. Limites: Visualizar e Alterar. Cobrança › Emissão: **só Incluir**. Cobrança › Gestão: Visualizar, Incluir/alterar/excluir e Aprovar. Conta › Tarifas: **só Visualizar**. Nenhuma caixa marca outra sozinha, salvo a RN-16 nas áreas com Visualizar. Célula que o protótipo não tem é "não se aplica". Origem: Tide (protótipo e resposta b de 18/12). Histórias: H14.7.
- **RN-32.** Operador sem acesso a uma área não vê nada dela: o item some do menu (lateral, avatar, atalhos), dos cartões da Home e de todo ponto de entrada (RN-23); a rota é bloqueada com o aviso de acesso negado (RN-22); e o servidor recusa (RN-39). Origem: Tide. Histórias: H14.10, H14.11.
- **RN-33.** Com Visualizar e sem Incluir, o Operador vê a área (saldo, extrato e consultas, painéis, listas, comprovantes) e não executa: todo botão, campo ou atalho que cria, altera, exclui ou paga fica **oculto**, a rota de ação é bloqueada e o servidor recusa. Exportar, baixar, copiar e compartilhar o que ele já vê são leitura. Origem: Tide (regra) e Proposta (ocultar, e exportar como leitura). Histórias: H14.15.
- **RN-34.** Incluir, alterar e excluir permite executar tudo o que a linha cobre (criar, editar, excluir, pagar, transferir, emitir), inclusive cancelar agendamentos e devolver Pix. Operação acima da alçada vai para Aprovações (RN-20). Ações sensíveis continuam pedindo senha e token (RN-26). Origem: Tide. Histórias: H14.15.
- **RN-35.** Aprovar permite aprovar e reprovar o que exige alçada, só nas linhas em que a pessoa o tem (Transacional: transferências e pagamentos; Cobrança › Gestão: instruções de boleto e troca de cedente) e só dentro da alçada dela. "Aprovações" não é uma linha: o item aparece no menu e na Home só para quem tem Aprovar em alguma linha, e para o Master. Origem: Tide (protótipo) e Proposta. Histórias: H14.9, H14.16.
- **RN-36.** "Alterar" só existe em Limites. Com Visualizar o Operador vê os limites; com Alterar ele pede mudança de limite e muda o horário do período noturno, sempre com senha e token. Se Alterar marca Visualizar junto: **[aberto]**, proposta: sim. Origem: Tide. Histórias: H14.7, H14.15.
- **RN-37.** Cobrança tem duas linhas independentes. **Emissão** (só Incluir): quem a tem emite boleto e vê só o comprovante do que acabou de emitir, sem painel, boletos, protestos, pagadores nem links. **Gestão** (Visualizar, Incluir e Aprovar): quem só tem Visualizar consulta e não emite nem cria instruções. Origem: Tide (protótipo). Histórias: H14.10, H14.15.
- **RN-38.** Segregação de funções: ninguém aprova o que ele mesmo iniciou, nem o Master; ninguém altera a própria matriz, o próprio tipo de acesso nem a própria alçada; a conta nunca fica sem Master. Origem: Proposta (Q14.16). Histórias: H14.8, H14.16.
- **RN-40.** Funcionalidade sem linha na matriz (Gestão de acessos, Dados cadastrais, Cartões, Crédito, Multicontas, Documentos) é só do Master até a Q14.15 responder. Os itens do mínimo de todos (Q14.8) ficam fora da matriz e visíveis a todos. Origem: Proposta (decorre de "Operador só o que estiver marcado"; Q14.15 e Q14.8). Histórias: H14.7, H14.10.
- **RN-41.** O saldo no topo da tela e nos cartões da Home segue a Q14.14. Origem: Pendente (Q14.14). Histórias: H14.15.
- **RN-42.** PIX, TED, TEF, pagamentos, DDA, favorecidos, CNAB e planilhas ficam na linha Transacional, como na matriz principal do protótipo. Cada tela leva a etiqueta da subárea, para a Q14.13 poder dividir a linha depois sem refazer. Origem: Pendente (Q14.13); o PM adota a linha única enquanto o Tide não responde. Histórias: H14.7, H14.10.

### Servidor, vitrine e pontos de entrada

- **RN-21.** Esconder o item e bloquear a rota na tela não bastam: o servidor também recusa toda consulta e operação da funcionalidade sem permissão, com a mesma resposta para web e app, e nada é gravado. Origem: Proposta (S5, essencial; o arquiteto confirma o desenho). Histórias: H14.11, H14.12.
- **RN-39.** Cada operação do servidor é marcada com a linha da matriz e a permissão que exige: consulta pede Visualizar; criar, alterar, excluir e executar pedem Incluir (ou Alterar, em Limites); aprovar e reprovar pedem Aprovar. Sem a permissão, o servidor recusa como "sem permissão", com a mesma resposta no web e no app, não grava nada, não devolve dado da área e registra a tentativa (quem, quando, qual operação) no histórico de segurança da conta. Origem: Proposta (S5; o arquiteto confirma o desenho). Histórias: H14.11, H14.15, H14.16.
- **RN-22.** O cadeado da vitrine ("Disponível na versão completa") é outro mecanismo e não substitui permissão. A permissão vem primeiro: sem permissão, o item some, sem cadeado; com permissão e recurso bloqueado na vitrine, continua o cadeado. Origem: Existente e Proposta (S2). Histórias: H14.10, H14.11.
- **RN-23.** "Some" vale em todo ponto de entrada da funcionalidade: menu lateral, menu do avatar, atalhos, cartões da Home e a opção de organizá-los, busca, links, avisos com destino e tours. Origem: Proposta (S3). Histórias: H14.10, H14.12.

### Auditoria e segurança

- **RN-25.** Toda criação, edição, exclusão e suspensão de parceiro, empresa, conta, usuário, tipo de acesso e matriz grava quem, quando e o quê (antes e depois). Registros não se editam nem se apagam, e cada conta vê só os seus. Origem: Existente (Histórico da H12.2.e) e Proposta. Histórias: H14.1, H14.2, H14.7, H14.13.
- **RN-26.** Mudar tipo de acesso, matriz ou alçada, e as ações sensíveis de usuário (novo usuário, ativar, inativar, excluir e cancelar), são operações sensíveis e pedem senha eletrônica e token, como no protótipo. Hoje só o convite pede; mudar perfil, alçada e bloquear não pedem. Origem: Tide (protótipo) e Existente. Histórias: H14.7, H14.8.
- **RN-27.** O acesso da Sinergia aos dados dos parceiros, e a trilha dele, são: acesso total, com log e motivo obrigatório (Tide, Q14.6); se o parceiro vê o log é **[aberto]**. Origem: Tide. Histórias: H14.14.

## Divergências entre o código e o protótipo

Levantamento de 18/12/2026, comparando o código do IB (`apps/ib/src/`, `packages/contratos/src/acessos.ts`) com o protótipo do Figma web e as regras do Tide. **Em todas, a decisão é seguir o protótipo**, salvo onde a coluna "Decisão" disser outra coisa. Detalhe das telas na [matriz de permissões](../conta/matriz-de-permissoes.md).

| #   | Tema                         | Código hoje                                                                                                                                                                  | Protótipo                                                                                                                                                                                      | Decisão                                                                                                                                                                                              |
| --- | ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Tipos de acesso              | 4 perfis fixos: Administrador, Aprovador, Operador, Consulta                                                                                                                 | 2 tipos: Master e Operador                                                                                                                                                                     | Protótipo (RN-29). Administrador vira Master; os outros viram Operador com a matriz equivalente (RN-17)                                                                                              |
| 2   | Onde mora a matriz           | Por perfil, só leitura, na aba Perfis                                                                                                                                        | Por usuário, preenchida no cadastro; abas Usuários e Histórico de acessos (sem aba Perfis)                                                                                                     | Protótipo (RN-30). Perfis nomeados reutilizáveis ficam como evolução. **Confirmado pelo Tide em 18/12 (Q14.2, resposta a): perfil por usuário, sem perfis da empresa**                               |
| 3   | Permissões                   | Consultar, incluir, aprovar, administrar                                                                                                                                     | Visualizar; Incluir, alterar e excluir; Alterar (só Limites); Aprovar                                                                                                                          | Protótipo (RN-13, RN-31). "Administrar" some: gestão de acessos passa a ser exclusiva do Master. **Responde a Q14.3** (níveis do Figma, granularidade por área)                                      |
| 4   | Áreas da matriz              | 8: Extrato, Pix, Transferências e pagamentos, Cobrança, Aprovações, Cartões, Limites, Gestão de acessos                                                                      | 6 linhas: Transacional (PIX, TED, TEF e pagamentos), Extrato, Limites, Cobrança › Emissão, Cobrança › Gestão, Tarifas                                                                          | Protótipo. Pix e Transferências juntam-se; Cobrança se divide em duas; Aprovações vira a permissão Aprovar; Cartões e Gestão de acessos saem da matriz; Tarifas entra. O que ficou sem linha: Q14.15 |
| 5   | Cobrança › Emissão           | Não há distinção                                                                                                                                                             | Só "Incluir", sem Visualizar                                                                                                                                                                   | Protótipo; é a única exceção à RN-16 (RN-37)                                                                                                                                                         |
| 6   | DDA                          | Rota e recurso sob Cobrança (`cobranca.dda`, pai `cobranca`)                                                                                                                 | Na variante detalhada, DDA fica em Transferências e pagamentos                                                                                                                                 | Protótipo: a permissão do DDA é a de Transacional, mesmo com a rota sob Cobrança                                                                                                                     |
| 7   | Menu e rotas                 | Ignoram o perfil; o único bloqueio é o cadeado da vitrine                                                                                                                    | Sem acesso, o item some e a rota é bloqueada                                                                                                                                                   | Tide (RN-14, RN-32). Nada disso existe no código hoje                                                                                                                                                |
| 8   | Servidor                     | Nenhuma função de escrita confere permissão; o erro `nao-autorizado` existe e não é usado fora de "bloquear a si mesmo" e de instruções de cobrança                          | Servidor recusa                                                                                                                                                                                | RN-21, RN-39. Mapa de operações na seção 6 da matriz                                                                                                                                                 |
| 9   | Alçada                       | Constante da demonstração (R$ 50.000,00) em TED, TEF, pagamentos, DDA, crédito e devolução de Pix; só a cobrança lê a alçada do usuário; o envio de Pix não passa por alçada | Controle por alçadas (E9)                                                                                                                                                                      | RN-20. Pedido ao arquiteto e ao PO de Transferências e pagamentos: alçada por usuário em toda operação da linha Transacional                                                                         |
| 10  | Aprovações                   | Qualquer usuário da conta vê a fila toda; o serviço não confere perfil, alçada nem autoaprovação                                                                             | Aprovar por linha (Transacional e Cobrança › Gestão)                                                                                                                                           | RN-35, RN-38 (H14.16)                                                                                                                                                                                |
| 11  | Troca de cedente             | Aplicada direto no serviço, sem Aprovações                                                                                                                                   | "Aprovar em Cobrança: instruções de boleto e negociações (troca de cedente)"                                                                                                                   | Protótipo: passa por Aprovações                                                                                                                                                                      |
| 12  | Instruções de cobrança       | Perfil consulta recebe erro; perfil operador vai para Aprovações                                                                                                             | Incluir e Aprovar na linha Gestão                                                                                                                                                              | A regra por perfil é trocada pela matriz (RN-37)                                                                                                                                                     |
| 13  | Limites                      | Início do período noturno é aplicado sem senha nem token                                                                                                                     | "Alterar" em Limites, ação sensível                                                                                                                                                            | RN-36: pede senha e token                                                                                                                                                                            |
| 14  | Segurança dos usuários       | Só o convite pede senha e token; mudar perfil, alçada e bloquear não pedem                                                                                                   | Ativar, inativar, excluir, cancelar e novo usuário pedem senha e token                                                                                                                         | RN-26                                                                                                                                                                                                |
| 15  | Status de usuário            | Ativo, Bloqueado, Convite enviado                                                                                                                                            | Ativo, Inativo, Em análise, Aguardando biometria, Excluído, Cancelado, Reprovado                                                                                                               | Protótipo, **fora da matriz**: o po-conta atualiza a H12.2 (H14.8)                                                                                                                                   |
| 16  | Cadastro e lista de usuários | Nome, CPF, e-mail, perfil, alçada; lista com nome, e-mail, perfil, alçada, status e ações                                                                                    | Dados em 2 passos (CPF, nome, nascimento, e-mail, celular, mãe, pai, documento, e Permissões); lista com Tipo de acesso, celular, data de vínculo, último evento; Exportar relatório e Filtros | Protótipo, **fora da matriz**: po-conta                                                                                                                                                              |
| 17  | Horário de acesso            | Não existe                                                                                                                                                                   | Horário geral da conta e exceções por usuário                                                                                                                                                  | Fora do escopo da matriz; fica para o po-conta com o po-seguranca (em espera)                                                                                                                        |

## Dependências com o arquiteto

O cartão seguinte é do arquiteto: modelo de dados e autorização técnica. O PM só pede, não desenha. O que o arquiteto precisa entregar para as histórias poderem ser construídas:

1. **Modelo da hierarquia** (parceiro, empresa, conta, usuário, tipo de acesso, matriz) e como o mesmo CPF liga a várias contas, com o isolamento por parceiro (RN-05).
2. **Do subdomínio ao parceiro:** como o endereço vira o parceiro no BFF e no CMS; nomes reservados; certificado e DNS (Q14.9).
3. **Autorização no BFF:** onde a permissão é conferida, o formato dela em `packages/contratos`, um só para web e app, e como a mudança chega às sessões abertas (RN-21, RN-18, Q14.10). Cada operação do servidor leva a linha da matriz e a permissão que exige (RN-39; mapa na seção 6 da matriz). A mesma função que serve duas linhas (hoje `cobranca.acaoEmLote`, de Emissão e Gestão) confere pelo tipo de ação. A alçada por usuário vale para toda operação da linha Transacional, e Aprovações confere alçada e autoaprovação (divergências 9 e 10).
4. **Fonte única das funcionalidades:** hoje a lista está no registro da vitrine do IB (`recursos.ts`). Decidir se ela passa a vir do contrato e como o app a usa. Cada funcionalidade precisa carregar a linha da matriz, a subárea (PIX, TED, TEF, pagamentos, DDA, favorecidos, planilhas; Q14.13) e o tipo de tela (leitura, mista ou ação), como na matriz. Telas que o registro não tem hoje (`/banco/conta/documentos`, Pix em breve) entram nele.
5. **Sessão:** o que ela guarda (pessoa, parceiro, conta escolhida), a troca de conta e as credenciais (Q14.5).
6. **Auditoria:** onde grava e como garantir que o registro não se altera (RN-25).
7. **Retaguarda:** crachá e permissões dos operadores, BFF da retaguarda e visão por parceiro (Q14.7).
8. **Migração:** levar perfis, usuários e histórico, hoje simulados no IB, para o modelo novo (Master e Operador com matriz, RN-17) sem quebrar os testes atuais da H12.2. A aba Perfis sai.
9. **CMS:** ligar cada marca ao parceiro, hoje por identificador solto.

## Fora do escopo

- Modelo de dados e autorização técnica (arquiteto), código e telas novas (design).
- Abertura de conta pelo próprio cliente (onboarding).
- Cobrança da Sinergia aos parceiros (faturamento da plataforma).
- Encerrar ou arquivar um parceiro (o E14 só suspende).
- Entrada com login corporativo (SSO).
- Domínio próprio do parceiro em produção: decidido como evolução (Q14.9), só configuração depois; não entra na primeira entrega.
- Perfis nomeados reutilizáveis ("Financeiro", "Tesouraria"): o protótipo não os mostra; ficam como evolução depois da primeira entrega.
- Horário de acesso da conta e por usuário (divergência 17): é do po-conta com o po-seguranca, fora da matriz.
- Novo fluxo de status do usuário e novos campos do cadastro do protótipo (divergências 15 e 16): é do po-conta, na atualização da H12.2.

## Pontos de atenção

- **Testes e telas atuais da H12.2** (matriz só de leitura, 4 perfis fixos, aba Perfis) mudam com a F14.4. O arquiteto e o po-conta planejam a migração.
- **Hoje nada confere permissão no servidor.** A entrega da F14.5 só vale se o servidor recusar (RN-39); esconder o menu sem isso seria só enfeite.
- **Home com cartões que mudam por pessoa:** a arrumação salva no navegador (`ib:home-layout:<marca>:<usuário>`) precisa ignorar cartões que a pessoa deixou de poder ver, sem apagar a escolha dela.
- **Telas sem rótulo definido no protótipo:** acesso negado, Home sem nenhum cartão e comprovante de Emissão sem link para a Gestão são do design.
- **"Editar marca"** no menu do avatar é da vitrine e conflita com marca por parceiro (H14.4).
- **Documento de arquitetura:** ainda lista a retaguarda, o core e o BFF como "não iniciados", embora já existam em `apps/`. O arquiteto atualiza quando entregar o cartão dele.
- **Suposições do PM** (S1 a S5) estão registradas em [02-decisoes.md](../../02-decisoes.md) e valem até o Tide corrigir.
