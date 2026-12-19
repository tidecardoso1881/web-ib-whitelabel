# Registro de decisões

Mais recentes no topo. "Tide" = decidido pelo Tide; "proposta aceita" = recomendação aprovada pelo Tide.

## 18/12/2026

### E14: proposta do arquiteto (ADR-001, aguarda o Tide)

Proposta técnica completa em [ADR-001 · Multi-tenant e autorização](arquitetura/ADR-001-multitenant-e-autorizacao.md), revisada em 19/12 para seguir as decisões do Tide de 18/12. Em resumo:

- **Dados.** O core guarda parceiro → empresa → conta. A pessoa (CPF) fica separada do **vínculo** pessoa-conta; o vínculo carrega o tipo de perfil, as permissões e a alçada. A senha e o token são **um só por pessoa**, em todos os parceiros (Q14.5). Toda tabela tem a coluna do parceiro e toda consulta passa por um repositório que exige o parceiro; a migração versionada em `apps/core/migracoes/` descreve papéis, privilégios e políticas de linha por parceiro (regra de 19/12).
- **Parceiro.** No web, o BFF descobre o parceiro pelo endereço e prende a sessão a ele. No app, o ID do parceiro vem no build (um app por parceiro, Q14.12), e a sessão só abre se a pessoa tiver vínculo naquele parceiro.
- **Autorização.** O BFF decide em toda rota e recusa o que não estiver mapeado; o core confere de novo as escritas. O front recebe as permissões por `GET /api/sessao` e só esconde: **o servidor sempre recusa.** As permissões são copiadas para a sessão no login e valem até o próximo login (Q14.10); "Encerrar todas as sessões" derruba a pessoa no pedido seguinte.
- **Catálogo** com as seis áreas do protótipo, por área do menu (Q14.3 B), Emissão só com Incluir e Tarifas só com Visualizar (resposta b), mínimo de todos e conta sempre com Master (Q14.8). Vira o contrato `packages/contratos/src/permissoes.ts`, usado por web, app, BFF e core.
- **Migração** em 8 etapas (M0 a M7), cada uma um cartão, com os 4 perfis de hoje convertidos para Master e Operador.
- **Achados de segurança no código atual** (entram na migração): quem executa a ação vem do corpo do pedido em Gestão de acessos (`executadoPor`, `usuario`); o CMS grava marcas sem crachá; a retaguarda chama a administração do core direto, sem crachá.

### E14: divergências entre o Figma e o E14 (o arquiteto seguiu o Figma)

A captura do Figma de 18/12 (Gestão de acessos) chegou depois do E14. Onde os dois diferiam, a ADR seguiu o Figma, como pediu o cartão, e o Tide confirmou o Figma nas decisões de 18/12.

- **Perfis.** O E14 falava em perfis nomeados e editáveis (Administrador, Aprovador, Operador, Consulta). O Figma tem dois **tipos**, **Master** (tudo, sem matriz) e **Operador** (só o marcado na matriz), com permissão **por usuário**. **Fechado pelo Tide** (resposta a das 19h40): perfil por usuário, sem perfis da empresa e sem "Reaplicar modelo". A ADR tirou a ideia de "modelos de permissão" opcionais.
  - Divergência entre fontes: o `handoff-retaguarda-E14-E15.md` (Q14.2 e seção 4.2) ainda fala em perfis padrão do parceiro copiados para a conta, com "Reaplicar modelo", e a revisão de 19/12 pediu à ADR que seguisse isso. A ADR seguiu a resposta a, que o E14 e a matriz registram como posterior e substituta. Se o Tide quiser os perfis padrão de volta, eles entram como uma tabela de modelos copiados para o vínculo, sem mudar o resto.
- **Níveis.** O Figma tem **Visualizar** (é o somente leitura), **Incluir, alterar e excluir**, **Alterar** (só Limites) e **Aprovar**. Não há "administrar": Gestão de acessos é só do Master. **Fechado pelo Tide** (Q14.3 B): por área do menu.
- **Emissão de cobrança** tem só "Incluir" e Tarifas só "Visualizar". **Fechado pelo Tide** (resposta b): nenhuma caixa marca outra sozinha, salvo Incluir ou Aprovar marcarem Visualizar nas áreas que o têm. A antiga QA.7 (Emissão ganhar Visualizar) foi retirada.
- **O Figma mostra o que o E14 não tem:** mais situações de usuário (Em análise, Aguardando biometria, Excluído, Cancelado, Reprovado), novo usuário em 2 passos com documento e horário de acesso geral e por usuário. O modelo da ADR já reserva lugar para o horário; as situações ficam com o po-conta.

### E14: perguntas do arquiteto ao Tide

Revisadas em 19/12 com as decisões do Tide de 18/12 e a regra de banco de 19/12. **Seguem em aberto só a QA.4 e a QA.5.** Para aceitar as duas, responda "ok, recomendações do arquiteto". Para mudar uma, responda com o número e a letra (por exemplo, "QA.5 B"). A M0 (contrato) não depende delas; depende só da Q14.15 do PM (ou da recomendação dele).

Resumo:

- **QA.1 · Isolamento entre parceiros no banco.** **Fechada pela regra do Tide de 19/12:** B, filtro no core e políticas de linha por parceiro descritas na migração versionada desde a primeira.
- **QA.2 · Granularidade das permissões.** **Fechada pelo Tide (Q14.3 B):** por área do menu. Se Transacional vira oito itens fica para a Q14.13 do PM.
- **QA.3 · Seguir o Figma (Master e Operador, permissão por usuário)?** **Fechada pelo Tide (resposta a):** sim, perfil por usuário, sem perfis da empresa.
- **QA.4 · Como a permissão chega ao front.** Em aberto. Recomendação: B, sessão no servidor e `GET /api/sessao`.
- **QA.5 · Botão de ação sem permissão: some ou fica desabilitado?** Em aberto. Recomendação: A, some.
- **QA.6 · Funcionalidades que o Figma não lista.** **Substituída** pela Q14.15 do PM e pelo mínimo da Q14.8.
- **QA.7 · Emissão de cobrança com "Incluir" sem "Visualizar".** **Retirada:** o Tide decidiu Emissão só com Incluir (resposta b).
- **QA.8 · Core em Node ou C#.** **Fechada pelo Tide em 18/12:** Node com TypeScript.

#### QA.1 Isolamento entre parceiros no banco (fechada pela regra de 19/12)

- **A. Só no código do core.** Toda tabela tem a coluna do parceiro e o core só consulta por um repositório que exige o parceiro.
- **B. A e políticas de linha por parceiro no Postgres** como segunda trava, com a proibição de editar ou apagar a trilha nos privilégios do papel do core.
- **C. Um banco ou esquema por parceiro.**

**Fica B.** A regra do Tide de 19/12 pede que toda mudança de banco esteja numa migração versionada em `apps/core/migracoes/`, descrevendo papéis, privilégios e RLS por parceiro, e que aplicar no Supabase seja só com o ok dele. Então as políticas nascem na primeira migração do Postgres, não "depois". Enquanto o core guarda em arquivo, só A protege. C multiplica migração e custo e não combina com o mesmo CPF em vários parceiros.

#### QA.2 Granularidade das permissões (fechada: Q14.3 B)

Por área do menu, como a tela principal do Figma: Transacional (PIX, TED, TEF e pagamentos), Extrato, Limites, Cobrança › Emissão, Cobrança › Gestão e Tarifas. A recomendação anterior (guardar por item) foi retirada. Se a Q14.13 levar Transacional a oito itens, cada item vira uma linha do catálogo, sem mudar o formato do contrato.

#### QA.3 Perfis: seguir o Figma? (fechada: resposta a)

Cada usuário é Master ou Operador; o Operador tem a sua matriz. Não há perfis da empresa, perfis padrão copiados nem modelos de permissão. A conta tem sempre pelo menos um Master, e a troca de Master é só pela Sinergia (Q14.8).

#### QA.4 Como a permissão chega ao front

- **A. Dentro de um token assinado** que o front lê.
- **B. Sessão guardada no servidor** (cookie protegido no web, token opaco no app) e `GET /api/sessao` com as permissões.

**Recomendação: B.** A permissão nova vale no próximo login (Q14.10), o que um token também faria; o que decide é o botão "Encerrar todas as sessões", que com a sessão no servidor derruba a pessoa no pedido seguinte e com um token só derrubaria quando ele vencesse. O segredo também nunca fica legível pelo navegador. Custo: uma leitura da sessão por pedido e uma chamada a mais ao entrar e ao trocar de conta.

#### QA.5 Botão de ação sem permissão

- **A. Some**, como o item do menu.
- **B. Fica desabilitado**, com explicação ao passar o mouse.

**Recomendação: A.** Mesma regra do menu, menos texto para escrever e testar. O design pode pedir B em telas onde o botão sumido confunda.

#### QA.6 Funcionalidades que o Figma não lista (substituída)

A proposta anterior liberava Multicontas e Tours a todos e punha Cartões e Crédito na matriz. Fica substituída pelas decisões de 18/12 e pela pergunta do PM:

- **Mínimo de todos (Q14.8, Tide):** sem nenhuma permissão, só Meu perfil, Dados cadastrais, Sair e o contato do Master. Início, Ajuda, Segurança e Notificações para todos seguem como proposta [aberta] na matriz de permissões.
- **Cartões, Crédito, Multicontas e Documentos:** só Master, pela recomendação do PM na Q14.15, até o Tide responder.
- **Aprovações** continua não sendo área: aparece para quem tem Aprovar em Transacional ou em Cobrança › Gestão, e para o Master.
- **Tours** seguem a área de cada tour.

#### QA.7 Emissão de cobrança (retirada)

O Tide decidiu (resposta b): Emissão tem só **Incluir**, que vale sozinho, e nenhuma caixa marca outra, salvo Incluir ou Aprovar marcarem Visualizar nas áreas que têm Visualizar. A ADR segue isso.

#### QA.8 Core em Node ou C# (fechada)

**Decidido pelo Tide em 18/12:** core em Node com TypeScript, e um BFF só para o IB web e o app. O core usa o catálogo e a função de permissão do contrato direto; o catálogo segue como dado puro, com casos de teste em tabela.

### E14 Acessos e multi-tenant: o que o Tide decidiu (Tide)

Épico estrutural aprovado. Definição em [E14](produto/epicos/E14-acessos-e-multitenant.md); prioridade e etapas no [roadmap](01-roadmap.md).

- **Hierarquia.** A Sinergia vende a solução e é dona da retaguarda. Dentro dela ficam os **parceiros** (empresas que querem virar banco). Dentro de cada parceiro, as **empresas** com suas **contas**. Em cada conta, **usuários** com **perfis**.
- **Um mesmo CPF** pode acessar várias contas, inclusive em parceiros diferentes, e escolhe a conta ao entrar.
- **Cada parceiro é identificado pelo subdomínio** (parceiro.sinergia.com.br) e o CMS carrega a marca dele.
- **Permissão por funcionalidade.** Cada perfil tem, por funcionalidade, níveis como visualizar, editar e somente leitura. Se o perfil não pode visualizar, por exemplo, Pix, **o item some do menu e a rota é bloqueada**. Vale no IB web e no app.

### E14: suposições do PM (valem até o Tide corrigir)

São regras que o pedido do Tide não cobre e que o PM assumiu para poder escrever as histórias. Cada uma é fácil de reverter.

- **S1. Mesmo CNPJ em dois parceiros são dois cadastros independentes.** Por quê: as empresas ficam "dentro de cada parceiro" e um parceiro não pode ver o outro (RN-02, RN-05).
- **S2. A permissão vem antes do cadeado da vitrine.** Sem permissão, o item some, sem cadeado. Com permissão e recurso bloqueado na demonstração, continua o cadeado. Por quê: o cadeado é recurso de demonstração comercial, a permissão é regra do banco (RN-22).
- **S3. "Some do menu" vale em todos os pontos de entrada** da funcionalidade: menu lateral, menu do avatar, atalhos, cartões da Home, busca, links, avisos com destino e tours. Por quê: esconder só o menu deixaria o Pix aparecendo na Home (RN-23).
- **S4. Perfil e alçada valem por conta.** A mesma pessoa pode ser Administrador numa conta e Consulta em outra. Por quê: o usuário e o perfil ficam "em cada conta" (RN-10).
- **S5. O servidor também recusa.** Esconder o item e bloquear a rota na tela não bastam: o BFF recusa toda consulta e operação sem permissão, no web e no app. Por quê: um perfil só de tela é enfeite, e a regra pede que a rota seja bloqueada de verdade (RN-21). O arquiteto confirma o desenho.

### E14: perguntas ao Tide (em aberto)

Cada pergunta tem opções e a recomendação do PM. Para aceitar tudo, responda "ok, recomendações". Para mudar uma, responda com o número e a letra (por exemplo, "Q14.2 A"). Enquanto não houver resposta, a proposta do PM é o arquiteto desenhar pela recomendação, sem construir nada antes da sua resposta.

Resumo, com o que cada resposta destrava:

- **Q14.1 · Quem cria e edita perfis: Sinergia, parceiro ou empresa?** Recomendação: C, em camadas; a empresa edita os seus e o parceiro limita depois. Destrava: modelo do arquiteto e F14.4.
- **Q14.2 · Perfis padrão: por parceiro ou por empresa?** Recomendação: B, modelos copiados para cada empresa nova. Destrava: modelo do arquiteto, H14.2 e H14.7.
- **Q14.3 · Quais são os níveis de permissão e em que granularidade?** Recomendação: B com granularidade por área. **Só fecha depois da captura do Figma.** Destrava: F14.4 e F14.5.
- **Q14.4 · A alçada de valor é do perfil ou do usuário?** Recomendação: A, do usuário, por conta, como hoje. Destrava: H14.9.
- **Q14.5 · CPF em vários parceiros: o que vê ao entrar? Senha e token?** Recomendação: A, só as contas do parceiro do endereço, com credenciais por parceiro. Destrava: modelo do arquiteto e H14.6.
- **Q14.6 · A Sinergia acessa dados dos parceiros? Com que trilha?** Recomendação: B, leitura com motivo e trilha visível ao parceiro. Destrava: modelo do arquiteto e H14.14.
- **Q14.7 · Quem opera a retaguarda e quem cadastra empresas e contas?** Recomendação: A na primeira entrega, desenhado para B. Destrava: modelo do arquiteto e F14.1.
- **Q14.8 · Há acessos mínimos de todos? A conta pode ficar sem administrador?** Recomendação: B nas duas, mínimo fixo e nunca sem administrador. Destrava: H14.8 e H14.10.
- **Q14.9 · Endereço do parceiro: só subdomínio ou domínio próprio?** Recomendação: A agora, B depois. Destrava: DNS, certificado e F14.2.
- **Q14.10 · Mudança de permissão com a pessoa dentro: quando vale?** Recomendação: A, na próxima ação. Destrava: H14.11.
- **Q14.11 · Parceiro ou empresa suspensos: o que acontece?** Recomendação: A, ninguém entra e os dados ficam. Destrava: H14.1 e H14.5.
- **Q14.12 · Como o app identifica o parceiro?** Recomendação: decidir quando o app entrar em fila; tende a A. Não bloqueia o web. Destrava: H14.12.

#### Q14.1 Quem cria e edita perfis?

Hoje há 4 perfis fixos. O Tide quer permissão de verdade, o que pede perfis editáveis. A pergunta é quem muda.

- **A. Só a Sinergia.** Catálogo único de perfis, igual para todos os parceiros. Ninguém mais edita.
- **B. Sinergia e parceiro.** A Sinergia define as funcionalidades e os perfis-modelo; o parceiro ajusta os perfis que oferece às suas empresas; a empresa só escolhe entre eles.
- **C. Em camadas até a empresa.** A Sinergia define as funcionalidades e os modelos; o parceiro limita o que suas empresas podem receber; o administrador de cada empresa cria e edita os perfis da própria empresa dentro desse limite.

**Recomendação: C, em duas etapas.** Primeiro a empresa edita os seus perfis (é o que o dia a dia pede); o limite do parceiro entra depois. Quem conhece as funções do time é a empresa; o parceiro só precisa dizer o que vende; a Sinergia fica com o catálogo. Cada nível só concede o que recebeu do de cima.

#### Q14.2 Perfis padrão: por parceiro ou por empresa?

Toda empresa nova precisa nascer com perfis (hoje, Administrador, Aprovador, Operador e Consulta).

- **A. Por parceiro, compartilhados.** O parceiro mantém um conjunto; todas as suas empresas usam o mesmo, e mudar um perfil muda para todas.
- **B. Por empresa, por cópia.** Há perfis-modelo (da Sinergia e, se a Q14.1 permitir, do parceiro). Ao criar a empresa, o banco copia os modelos para ela; depois cada empresa edita só os seus. Mudar o modelo não altera empresas já criadas.
- **C. Sem perfis de partida.** A empresa começa vazia e monta os seus.

**Recomendação: B.** Cada empresa muda sem afetar as outras, e uma mudança no modelo não mexe nas permissões de empresas em produção sem aviso. Custo: corrigir um modelo não corrige quem já copiou.

#### Q14.3 Níveis de permissão e granularidade

O Tide citou "visualizar, editar e somente leitura" como exemplos. Hoje a matriz tem consultar, incluir, aprovar e administrar, em 8 áreas. "Visualizar" e "somente leitura" parecem se sobrepor. **A captura da tela "Gestão de acessos" do Figma deve confirmar os tipos; esta pergunta só fecha depois dela.**

Níveis:

- **A. Escala única por funcionalidade:** Sem acesso, Somente leitura, Editar. Aprovar e administrar viram funcionalidades próprias.
- **B. Ações independentes:** Visualizar é a chave-mestra (sem ela, o item some e a rota bloqueia); sobre ela vêm Editar ou incluir, Aprovar e Administrar. "Somente leitura" é ter só Visualizar.
- **C. Exatamente o que o Figma mostrar,** mesmo que difira de A e B.

Granularidade:

- **G1. Por área do menu** (Pix, Cobrança, Extrato...). As 8 de hoje, mais as que faltam na matriz (Crédito, Tarifas e Multicontas, por exemplo).
- **G2. Por tela dentro da área** (Pix › Pagar, Pix › Chaves).

**Recomendação: B com G1,** com as telas filhas herdando a área (RN-15). Preserva a matriz de hoje (consultar vira visualizar) e deixa G2 para onde fizer sentido. Reavaliar com a captura.

#### Q14.4 A alçada é do perfil ou do usuário?

Hoje a alçada é do usuário, em R$ (H12.2.b), e Aprovações e as filas já a usam.

- **A. No usuário.** Cada pessoa tem o seu valor, por conta. O perfil só diz se ela pode aprovar.
- **B. No perfil.** O perfil traz o teto ("Aprovador até R$ 10 mil"); todos do perfil têm o mesmo.
- **C. Nos dois.** O perfil traz um teto máximo e o usuário recebe um valor até esse teto.

**Recomendação: A.** É como o banco funciona hoje, evita criar um perfil para cada faixa de valor, e o teto por perfil (C) pode ser somado depois se algum parceiro pedir. Em qualquer opção, a alçada só vale para quem tem permissão de aprovar (RN-20).

#### Q14.5 CPF em vários parceiros: o que vê ao entrar?

O Tide disse que o mesmo CPF acessa contas de parceiros diferentes e escolhe a conta ao entrar. Falta dizer **por onde** entra e o que a lista mostra.

- **A. Por parceiro.** A pessoa entra pelo subdomínio de um parceiro e vê só as contas dele. Para as de outro parceiro, entra pelo subdomínio do outro.
- **B. Lista única.** Entra por qualquer subdomínio e vê as contas de todos os parceiros; ao escolher uma de outro parceiro, é levada ao subdomínio dele, com a marca dele.

E a segunda parte: **senha e token** são da pessoa (um CPF, um conjunto, vale em todos os parceiros) ou de cada parceiro?

**Recomendação: A, com senha e token por parceiro.** Um banco não deve mostrar, na sua marca, que a pessoa tem conta em outro banco (são concorrentes em potencial e é dado pessoal), e uma senha vazada ou trocada num parceiro não afeta o outro. A parte de credenciais é a recomendação de menor certeza: o po-seguranca deve opinar quando for ativado. Se o Tide quiser uma "central" com um único login para tudo, a resposta é B.

#### Q14.6 A Sinergia acessa dados dos parceiros? Com que trilha?

Hoje a retaguarda ajusta saldo e simula a compensação de boleto, mas só em dados simulados.

- **A. Não.** A Sinergia só cadastra o parceiro e vê números agregados; empresas, contas e usuários não ficam visíveis.
- **B. Só leitura, com motivo.** O operador abre a empresa ou conta de um parceiro em leitura, informando o motivo (por exemplo, um chamado). O registro (quem, quando, qual conta, motivo) fica visível ao parceiro.
- **C. Leitura e operação, com trilha.** Como B, e o operador também pode operar (ajustar saldo, simular eventos), tudo registrado.

**Recomendação: B para a plataforma real; C só no ambiente de demonstração,** que é onde a retaguarda de hoje opera. Por quê: sigilo bancário e LGPD (a validar com o jurídico), e o parceiro precisa poder mostrar ao seu cliente quem viu os dados.

#### Q14.7 Quem opera a retaguarda e quem cadastra empresas e contas?

O Tide disse que a Sinergia é dona da retaguarda. Falta saber se os parceiros também têm operadores.

- **A. Só a Sinergia opera,** para todos os parceiros e empresas.
- **B. Uma retaguarda, duas visões.** Operadores da Sinergia veem todos os parceiros; operadores do parceiro veem só o seu e cadastram as empresas, contas e usuários dele.
- **C. Uma retaguarda por parceiro.**

**Recomendação: A na primeira entrega, com o desenho já pronto para B** (cada operador pertence a um nível da hierarquia). C duplica sistema e manutenção. As permissões dos operadores ficam numa lista fixa e curta no começo; o editor de perfis serve a eles depois.

#### Q14.8 Acessos mínimos e conta sem administrador

Duas partes.

- **(a) Há funcionalidades que toda pessoa sempre tem, qualquer perfil?** A: nenhuma, tudo é configurável. B: um mínimo fixo (Início, Meu perfil, Segurança, Notificações, Ajuda, Trocar de conta e Encerrar sessão), o resto é configurável.
- **(b) A conta pode ficar sem ninguém que administre acessos?** A: pode (a retaguarda resolve). B: não; o banco recusa bloquear, trocar o perfil ou tirar a permissão do último administrador.

**Recomendação: B nas duas.** Sem o mínimo, a pessoa pode ficar presa, sem como sair ou trocar de conta. E (b) amplia a regra que já existe de que ninguém bloqueia a si mesmo (H12.2.f).

#### Q14.9 Endereço do parceiro

- **A. Só subdomínio da Sinergia** (parceiro.sinergia.com.br), com nomes reservados e fixo depois de publicado.
- **B. Subdomínio e, depois, domínio próprio opcional** (por exemplo, banco.parceiro.com.br).
- **C. Domínio próprio do parceiro desde o início.**

**Recomendação: A agora, B como evolução.** O arquiteto desenha a ligação parceiro e endereço já pensando em B. C exige certificado e DNS de cada parceiro antes do primeiro cliente.

#### Q14.10 Mudança de permissão com a pessoa dentro do banco

- **A. Na próxima ação.** Quem já está dentro passa a ter a permissão nova na próxima navegação ou operação, sem sair.
- **B. No próximo login.**
- **C. Imediato ao tirar, no próximo login ao dar.**

**Recomendação: A.** Tirar um acesso e a pessoa seguir usando até sair é um furo. O mesmo vale para bloquear um usuário.

#### Q14.11 Parceiro ou empresa suspensos

- **A. Ninguém entra.** Login recusado e sessões abertas encerradas; dados e contas mantidos; reativar devolve tudo.
- **B. Só leitura.** Entra e consulta, mas não opera.
- **C. Só impede novos logins,** sem encerrar sessões abertas.

**Recomendação: A,** para parceiro e para empresa. É o mais simples de explicar e testar. Encerrar ou arquivar um parceiro fica fora do E14.

#### Q14.12 Como o app identifica o parceiro?

O web identifica o parceiro pelo subdomínio; o app não tem endereço. **Não bloqueia o web.**

- **A. Um app por parceiro.** Cada banco publica o seu, com a marca e o parceiro embutidos.
- **B. Um app único da Sinergia.** A pessoa informa o banco (código ou nome) no primeiro acesso e o app carrega a marca do CMS.
- **C. Um app único que descobre o parceiro pelo CPF.** Só combina com a resposta B da Q14.5.

**Recomendação: decidir quando o app entrar em fila.** Para marca branca de verdade, A é o que o parceiro espera (app na loja com o nome dele), mas custa uma publicação por parceiro; B é mais barato de manter.

### E14: decisão do PM sobre a ordem de entrada (proposta)

- **Primeiro o parceiro, depois a pessoa, depois o que ela pode** (hierarquia e marca, escolha de conta, permissão no servidor, menu e rotas). Motivo, critérios e etapas no [roadmap](01-roadmap.md).
- **A regra no servidor entra antes de esconder o menu.** Esconder sem recusar no servidor seria só enfeite.

## 14/12/2026

### CI mais econômico: automações 1 a 4 (Tide)

- **PR só de documentação ou de testes unitários não roda testes de navegador.**
- **PR roda os testes de navegador só da área alterada** (e de quem usa o código dela, mais a varredura e a regressão). Mudança em arquivo comum roda tudo.
- **O envio para `develop` e `main` e os PRs para `main` rodam sempre a bateria completa.**
- **Guarda do repositório limpo no CI:** PR com arquivo de processo fica vermelho.
- **Resumo dos testes comentado no PR**, para o agente não ler o log inteiro.
- Detalhes e as outras 7 automações propostas: [licoes-aprendidas.md](licoes-aprendidas.md).

### Arquitetura atualizada: oito projetos (Tide)

- **Retaguarda com BFF próprio.** Novo projeto `apps/bff-retaguarda`: confere o crachá de operador e chama a API de administração do core. A retaguarda não fala direto com o core (substitui o item da decisão abaixo).
- **Core e BFFs em Node com TypeScript**, com contrato do core em OpenAPI e as regras de dinheiro (centavos inteiros, validação de entrada, transações, idempotência, lançamentos imutáveis).
- **Ferramentas confirmadas:** npm workspaces e app em React Native com Expo.
- Desenho e estado de cada passo: [arquitetura.md](arquitetura.md).

### Monorepo com sete projetos e pacotes compartilhados (Tide)

Desenho completo: artefato "Arquitetura do monorepo" (14/12). Começa só depois dos cartões em andamento (P18/P18b, P23/P23b e P23c).

- **Projetos em `apps/`.**
  - **comercial**: landing e Monte seu banco, com prévia própria.
  - **ib**: o Internet Banking.
  - **cms**: cadastro de cada cliente (logo, nome, cores, imagens, layout do login).
  - **bff**: porta única do IB e do app. Guarda só sessão e cache, nunca dados de negócio.
  - **core**: core bancário simulado, único dono do banco de dados. Contas, saldos e lançamentos; transferência debita uma conta e credita outra.
  - **retaguarda**: sistema dos operadores (clientes, contas, ajuste de saldo, simulação de eventos como compensação de boleto). Fala direto com o core por uma API de administração com permissão de operador, sem passar pelo BFF dos clientes.
  - **app**: aplicativo de celular.
- **Pacotes em `packages/`.** `ui` (design system, componentes e catálogo), `tema` (paleta, contraste, claro e escuro) e `contratos` (o que o BFF promete entregar). Pacotes só usam uns aos outros, nunca um projeto de `apps/`.
- **Fronteiras (checagem automática no CI a partir do passo 3).**
  - Comercial e IB não se usam em nenhum sentido.
  - A marca do cliente sempre vem do CMS.
  - Até o CMS, Comercial e IB rodam na mesma origem por encaminhamento do servidor do Comercial.
  - Só o BFF e a retaguarda falam com o core.
  - O app usa tema, contratos e BFF, não os componentes web.
- **A prévia do Comercial não carrega o IB (Tide).** O Comercial terá telas de prévia próprias, montadas com os componentes compartilhados e dados fictícios. Ele nunca embute nem carrega o IB. A prévia atual por iframe do portal (P18/P18b) é provisória e sai no passo 3.
- **Banco de dados (Tide).** Supabase (PostgreSQL), pertence ao core. Sem regras dentro do banco (nem funções nem gatilhos): as regras ficam no código do core. O acesso automático do navegador ao banco fica desligado e a chave fica só no core.
- **Ordem da migração.**
  1. Mover o projeto atual para `apps/ib` sem mudar nada; todos os testes verdes.
  2. Extrair `ui`, `tema` e `contratos` para `packages/`.
  3. Separar o Comercial do IB, com prévia própria, e ligar a checagem de fronteiras.
  4. Criar o CMS; a marca sai do navegador.
  5. Core simulado e BFF juntos (o core primeiro).
  6. Retaguarda.
  7. App.
- **Ferramentas (propostas).** npm workspaces (Turborepo só se os testes ficarem lentos); Node com TypeScript no BFF e no core; React Native com Expo no app.
- **Por quê.** Cada produto evolui e é publicado separado, e o IB pode um dia ser vendido sozinho (SaaS ou código) sem desmontar nada. Em aberto: SaaS ou entrega de código.

## 12/12/2026

### Identidade das páginas do design system (Tide)

- Componentes e Tokens e marca usam o logo, a paleta, a tipografia e a escala da Sinergia Soft. A personalização do banco fica em Monte seu banco.

### Novo modelo de trabalho até a demonstração de 14/12 (Tide: "Sim, pode começar")

- **Papéis.** O Claude (Opus) é PO, arquiteto, QA e orquestrador: escreve critérios e cartões de tarefa, revisa (code review e security review), testa e faz o merge na `develop`. Não coda funcionalidade. O desenvolvimento é do Codex (dev sênior, raciocínio médio; alto na base e na Cobrança) e do Claude Code (dev júnior, Sonnet), cada um num terminal no computador do Tide, como líder que abre subagentes paralelos (1 a 6 por cartão, cada um numa subpasta).
- **Pipeline local.** A comunicação é uma pasta de trabalho local, fora do Git, com Kanban, cartões e logs; cada dev roda um loop visível de 5 em 5 minutos e o Claude acompanha de 10 em 10. O Tide não acompanha a execução: vê o produto pronto e só é chamado para bloqueios.
- **Merge só neste fim de semana.** O código entra na `develop` pelo porteiro técnico do Claude (pipeline verde, revisões, testes de navegador), sem esperar a tela. No domingo o Tide valida na tela; a `main` só recebe o que ele aprovar.
- **Escopo.** Todo o código no sábado; domingo de refino; segunda a demonstração roda no computador do Tide. Plano: `entregas/plano-entrega-ib-completo.html`. Contrato da base: `produto/contrato-ib.md`.
- **Publicação e BFF ficam para depois.** Nada é publicado agora (Vercel ou Cloudflare, e um BFF com APIs simuladas, numa fase seguinte).
- **GitHub limpo e profissional** (Tide: "o GitHub tem que ter um trabalho muito bem estruturado"). O repositório pode ser baixado por quem for ver o produto, então nada do processo local entra nele: pasta de orquestração, cartões, logs, pastas de trabalho dos agentes, rascunhos, prints e resultados de teste. As regras de ignorar cobrem isso e o Claude confere em cada PR que só há código e documentação do produto.

### E6 Pix: finalizado (Tide: tela inicial, Receber, Enviar, Minhas chaves e Pix agendado "Aprovado"; Ler QR Code e área branca: "ok para as 2 perguntas")

- PRs 24, 27, 31, 30, 29, 28 e 36 juntados no develop. H6.7 Extrato Pix e H6.8 Devolver Pix ficam para a próxima rodada.
- O Ler QR Code passou a aceitar PNG, JPG, WEBP e GIF: a sigla de um formato de imagem coincidia com um termo proibido do projeto e foi retirada.

### E6 Pix em 6 agentes paralelos (Tide: "Pode seguir assim")

- Agente 1 entrega a base (tela inicial, rotas, dados, componentes comuns) e o contrato; depois os agentes 2 a 6 constroem Pagar, Ler QR Code, Cobrar, Minhas chaves e Pix agendado ao mesmo tempo, cada um na sua pasta e branch. Um agente de QA testa no navegador contra os critérios.
- Histórias reorganizadas pelas 6 features. Códigos antigos mantidos (H6.3 e H6.4 entraram em H6.2; Ler QR Code é H6.10). Extrato Pix (H6.7) e Devolver Pix (H6.8) ficam para a próxima rodada.
- Para não haver conflito, os agentes não editam roadmap, changelog e decisões: cada um escreve no próprio relatório e o coordenador consolida.
- **Pix agendado ≠ Pix Automático.** O atalho "Pix automático" (produto do Bacen, débito autorizado ao recebedor) mostra "Em breve"; o Pix agendado abre pelo link do Resumo das transações. Agendados ativos devem aparecer como lançamentos futuros no Extrato Pix e no Extrato da conta. (Tide, 12/12, revendo a decisão anterior)
- Dependências novas na base, para os agentes não mexerem no `package.json`: `qrcode` (desenhar o QR Code) e `jsqr` (ler QR Code de imagem). Tudo roda no navegador.

### E4 Home e padrões do benchmark: finalizados (Tide: "o restante aprovado", "Aprovado comprovante")

- Todos os itens validados na tela. O comprovante passou a abrir pelo nome de qualquer lançamento do Extrato.
- Próximo: "Baixar comprovante" gera um PDF de verdade a partir de um modelo com o logo e as cores da marca (Tide: "seria melhor montar um template que gere um pdf e não um print da Tela"), reaproveitado nos comprovantes do Pix.

### Padrões do benchmark aplicados no IB (Tide: "Aceito aplicar sua recomendação já")

- As 6 melhorias prioritárias do estudo de um IB PJ de mercado entram no banco: tipografia mais leve (títulos 24px, texto 16px, menu 16px regular com o ativo só pelo fundo), cabeçalho padrão com trilha em todas as telas (Tide: "importante implementar a trilha"), ocultar valores em tudo com teste, faixa de atalhos por área, molde de lista PJ e comprovante em página.
- Sem copiar marca, textos ou imagens do banco estudado. A ferramenta (Monte seu banco, catálogo) mantém os tamanhos de texto do Figma.
- Risco aceito: a tipografia do banco se afasta um pouco do Figma.
- Os outros padrões da seção "Componentes e padrões que valem aprender" (Tide gostou dela para a componentização) ficam no backlog, cada um ligado ao épico que vai usá-lo. Relatório: `entregas/padroes-benchmark.html`.

### E4: cards fiéis aos prints de 3 alturas (Tide)

- Cada card tem as 3 alturas do Figma, com o conteúdo crescendo por altura. Cartão da empresa e Aprovações têm um tamanho só. Todos começam pequenos (Tide: "como padrão todos iniciam com visão de 1x3"); o Resetar volta a isso.
- Controles do modo organizar na coluna à direita do card, como no Figma: tamanho, mover, lápis (largura em 1, 2 ou 3 colunas) e X. Card pequeno com 240px de altura.
- No notebook (card estreito), Extrato e Pix pequenos usam um arranjo compacto para caber.

### E4: grade da Home e dados fictícios (proposta)

- 3 colunas a partir de 1280px de largura (notebook com o menu aberto), 2 a partir de 768px e 1 abaixo. A largura salva não muda em telas menores.
- Dados de cada conta numa fonte só (`src/demo/conta.ts`), proporcionais ao saldo; a conta Ateliê Verde fica sem boletos nem aprovações para mostrar os cards vazios.
- Arrastar com a biblioteca dnd-kit (mouse, toque e teclado, avisos em português).

### E3 Estrutura do portal: finalizado (Tide: "seguir para o próximo épico")

- Aprovado depois dos ajustes: fundo da marca no banco, rodapé fino, balão de dúvidas compacto, avaliação com comentário opcional e Enviar, Editar marca voltando direto ao banco e menu por nível de zoom. Próximo: E4 Home e painel de widgets.

### Responsividade do portal por zoom (Tide: "pode seguir")

- O navegador não informa o zoom, só a largura útil; a regra usa larguras equivalentes a um notebook de 1440 px.
- Até ~125% (1150 px ou mais): menu lateral completo. De 125% a ~175% (820 a 1150 px): menu só com ícones, abrindo por cima. De 175% a 200% (720 a 820 px): menu escondido atrás do botão ☰ do topo, abrindo como gaveta. Acima de 200% (menos de 720 px): aviso de tela pequena, que cabe inteiro na tela, sem rolagem.
- Sem barra de menu embaixo: é padrão de celular, que a demonstração não atende, e não comporta 12 áreas.
- **Ressalva aceita para a demonstração:** a norma de acessibilidade WCAG 1.4.10 (reflow) pede que o site funcione até 400% de zoom. Um banco de verdade precisaria funcionar além de 200%.

### E2 Acesso: finalizado (Tide: "Testado e aprovado")

- Login nos 3 layouts, token, escolha da conta, esqueci a senha e sair aprovados na tela. Próximo: E3 Estrutura do portal.

### E1 Monte seu banco: parcialmente aprovado (Tide: "quero deixar essa parte parcialmente aprovada [...] Somente deixe registrado que não está 100% finalizado")

- **Situação:** E1 aprovado em parte para seguir com a onda 1 e ganhar mais insumo. **Não está 100% finalizado.**
- **Pendência:** os componentes da prévia do Portal (cartões, atalhos, gráfico, listas) ainda incomodam o Tide; voltam a ser revisados depois, com o que as próximas telas ensinarem.
- **Ajustes de 12/12 já feitos:** sem nome do banco em texto (só o logo ou o lugar dele); logo normal, negativo e símbolo em 3 quadrados; imagem do login em retângulo; tudo em Roboto (escolha de fonte vai para H1.8); tipos de degradê em miniaturas, sem Repetido; degradês suaves (curva suave em Oklab, alças a 20% no mínimo) e "Tamanho do centro" em radial, cônico e diamante; botão inverter cores; "Sugerir cores" pelo logo; sugestões de fundo e de degradê da paleta da marca; alerta de fundo parecido com a marca; cor do texto em tons claros no tema escuro; botão Compartilhar para o fim da jornada (H1.9).
- **Próximo:** E2 Acesso.

### Onda 1 (Tide: "Sim para as 2", "Importante que a página seja responsiva", depois "desktop e tablet, celular não")

- **D1:** a construção começa pela onda 1 (Monte seu banco, Acesso, Estrutura, Home, Contato).
- **D5:** os cards da Home mudam de altura **e de largura** (1, 2 ou 3 colunas), além do que o Figma mostra.
- **Telas suportadas:** desktop (1920/1440/1366) e tablet (768 px ou mais). Abaixo disso, inclusive celular, aparece um aviso com a marca pedindo tela maior ou menos zoom; não há layout de celular. (Tide corrigiu: "funcionar em desktop e tablet, celular não".)

### Ajustes da tela "Monte seu banco" (Tide, 11/12/2026)

- Página inicial: ilustração neutra (preto, cinza e branco) com "Logo do seu banco"; sem o bloco da marca no topo.
- **Tema claro e login (regra do Tide, 12/12/2026):** no tema claro o fundo do IB é sempre branco e a cor secundária vai para os textos; a cor principal continua como destaque. O fundo escolhido (sólido ou degradê) vale só no tema escuro. A tela de login é sempre branca (classe `.ib-brand-light`): muda só a imagem e, no layout com cartão, a transparência do cartão.
- **Ferramenta x internet banking (regra do Tide):** a ferramenta que customiza o banco (página inicial, editor e aviso de tela pequena) usa sempre as cores da Sinergia Soft, fixas (classe `.ib-tool`). O internet banking (prévias do Portal e do Login e o próprio banco) nasce em preto, cinza e branco e só muda com o que o visitante escolhe (classe `.ib-brand`, marca `neutralBrand`). Tema só Escuro e Claro.
- Editor: sem lista de marcas prontas, sem nome e slogan (ficam para depois, H1.7) e começando em preto, cinza e branco.

### Git Flow e fase 3

- **Fase 3 liberada:** biblioteca de componentes mostrada num catálogo visual, com troca de marca e tema ao vivo. (Tide)
- **Git Flow por feature:** `main` (demonstração), `develop` (integração), `feature/<epico>-<feature>` com PR para `develop` e `hotfix/<nome>`; release `develop → main` depois da validação. Pensado para 3 ou 4 agentes em paralelo, cada um com branch, pasta (worktree) e porta próprias. (Tide)

- **Plano da fase 3 aprovado** (Git Flow, catálogo, grupos e ordem, decisões A a E). **Sem agentes simultâneos por enquanto:** os grupos são feitos em sequência; o fluxo continua pronto para paralelo no futuro. (Tide)

### Gestão do projeto

- **Pasta `gestao-projeto/`** com visão, roadmap, decisões, changelog, regras de trabalho, produto e cópia dos relatórios .html de cada entrega. Atualizada a cada entrega. (Tide)

### Fase 2: tokens e white-label

- **Escopo da fase 2:** só fundação (tokens, temas claro e escuro, regra contra cor fixa, troca de marca, fundo e logo). Nenhuma tela. (Tide)
- **Marca editável ao vivo pelo visitante**, não só por arquivo, por causa do objetivo da vitrine. (Tide)
- **Logo do cartão da Home** acompanha o logo enviado pela pessoa, e as cores do cartão acompanham a marca. (Tide)
- **Login configurável por marca com 3 layouts:** imagem à esquerda, imagem à direita, ou imagem de fundo com cartão centralizado. (Tide)
- **Landing:** cada cliente tem a própria. A landing do Figma é só referência e aponta para o login. (Tide)
- Segunda marca de exemplo: **Banco Aurora** (fictícia). (Tide, item 9 da validação da fase 2)
- Imagem padrão do login: **ilustração abstrata em código** nas cores da marca. (Proposta aceita na validação da fase 2)
- Tema padrão **escuro**, e cada marca pode definir o seu. (Proposta aceita na validação da fase 2)
- **Link compartilhável sem servidor**: leva cores, textos e layout. Imagens enviadas ficam só no navegador do visitante. (Proposta aceita na validação da fase 2)
- Cor da marca em dois tokens: `brand-primary` (texto legível) e `brand-fill` (cor exata, para preenchimentos). (Técnica, fase 2)

### Normalização de componentes (11 itens aprovados: "tudo ok")

1. Cabeçalho de tabela na cor de destaque, 18px.
2. Ação por linha: seta para uma ação, três pontos para várias.
3. Paginação com o total ("1 - 25 de 120").
4. Filtros ativos: número no botão e chips removíveis.
5. Popups em 4 larguras (440, 520, 640, 960) e 3 estilos de título.
6. Lista do select branca sobre o tema escuro.
7. Campos em 2 alturas: 40 e 32 px.
8. Botão preenchido na ação principal, contorno nas secundárias.
9. Abas do DDA unificadas com as abas sublinhadas.
10. Toast com cor e ícone por tipo.
11. Estados de vazio, carregando e erro criados no código.

### Fase 1: identidade (7 itens aprovados: "tudo ok")

1. Logo da Sinergia Soft recriado em SVG.
2. Cor de destaque verde-água `#3CC8C1` sobre azul-marinho.
3. De-para das cores do Figma para os tokens.
4. Fontes: Roboto; Montserrat no logo e em títulos de marca.
5. Telas adaptadas para notebooks de 1366 a 1440 px (Figma em 1920).
6. Ícones: lucide-react (continuação do Feather do Figma).
7. 6 grupos e 36 componentes.

### Git e identidade

- **Claude cuida de todo o Git** (branches, commits, PRs, merges). Aprovar a lista de validação de um PR = autorização para o merge. Nunca reescrever o histórico da `main` nem apagar nada sem perguntar. (Tide)
- **Autor dos commits:** usuário `tidecardoso1881`, com o e-mail pessoal da conta do GitHub. O nome antigo deixou de ser usado; commits antigos ficam como estão. (Tide)

- **O Tide valida só a tela**; "tela ok" aprova a entrega e o Claude cuida de PRs e merges sem pedir validação de Git. (Tide, 11/12/2026)
- **Pipeline sem GitHub Pro:** o GitHub Actions confere todo PR, mas o bloqueio de merge é regra do Claude (só junta com tudo verde), porque o plano gratuito não tem proteção de branch em repositório privado. (Tide, 11/12/2026)

- **Documentação de produto em 4 níveis:** um PRD para o produto, histórias com critérios Dado/Quando/Então por feature (o Tide valida na tela), uma spec técnica (SDD) por história (o agente constrói e testa a partir dela) e o Figma com o catálogo como protótipo. (Tide, 11/12/2026)

### Marca e conteúdo

- **Nenhuma referência à marca original do Figma** em nome, logo, textos, fotos, cores ou nomes de token. Marca padrão: **Sinergia Soft**. (Tide)

### Abordagem

- **Camada de serviços com contrato de API e respostas simuladas (Tide, 12/12).** O web consome serviços assíncronos definidos por contratos Zod. O BFF vai implementar essas rotas quando as APIs reais estiverem disponíveis.
- **Computador e tablet no web (Tide, 12/12).** Em telas menores, o portal mantém a mensagem para usar uma tela maior. O app de celular será o segundo projeto, em React Native, e reaproveitará os contratos de serviço.

- **Fonte da verdade: Figma.** Primeiro a biblioteca de componentes, depois épico a épico. (Tide)
- **React + Tailwind com tokens em variáveis CSS**, para trocar fundo, cores e logo por cliente. (Tide)
- **Oxlint em vez de ESLint**, porque o typescript-eslint ainda não suporta TypeScript 7. (Técnica, fase 0)
- **Leitura do Figma pela API REST com cache local**, por causa do limite de chamadas do plano. (Técnica, fase 1)
- **Recursos bloqueáveis para a demonstração comercial (Tide, 12/12).** O IB completo segue sendo construído; na demonstração só os recursos mais atraentes ficam abertos e os demais aparecem com cadeado e a tela "Disponível na versão completa". O padrão é tudo liberado até o Tide fechar a lista. Controle de vitrine por registro (`src/config/recursos.ts`) e página de administração só no modo administrador; a proteção de verdade virá do BFF.
