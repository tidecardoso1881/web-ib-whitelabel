# E15 · Administração do CMS

**Plataforma · Tamanho G · Situação: D1 a D5 e o workflow de aprovação decididos pelo Tide em 18/12/2026 (seção "Decisões do Tide"); resta 1 ponto em aberto do workflow e os reflexos listados em "Dúvidas em aberto" · Próximo passo: protótipo do design e revisão do arquiteto (ADR)**

## Em um minuto

- **O que é.** O sistema **à parte, da Sinergia**, onde a equipe comercial da Sinergia cuida da marca e do conteúdo do banco de cada parceiro (web e app). **O parceiro nunca entra** (D4). Nada vai ao ar direto: o caminho é **rascunho → pré-visualização → aprovação no workflow → publicação**, com versões, histórico e desfazer.
- **Quem usa.** A equipe da Sinergia: o **gerente comercial** faz; o **diretor comercial** (dia a dia) ou o **diretor comercial, o diretor operacional e o CEO/COO** (parceiro novo) aprovam. Quem acessa o CMS não é necessariamente quem acessa a retaguarda. Os perfis de parceiro da seção "Quem usa" estão **suspensos** pela D4.
- **Regra de ouro.** Ninguém publica sem ver a prévia; toda mudança passa pelo workflow de aprovação (D2); tudo fica no histórico e na auditoria.
- **Como o parceiro nasce.** Na **Retaguarda**, que gera o ID e cria o parceiro no core. O CMS só referencia esse ID. O visitante do Comercial monta a marca, preenche o formulário e clica em **Enviar**: sai um **pacote de configuração** (arquivo JSON) por e-mail. O operador baixa o pacote e **importa** na Retaguarda, que cria o parceiro e entrega a marca ao CMS como rascunho. No teste, o e-mail cai numa **caixa simulada** local.
- **Navegação decidida.** **Parceiro primeiro**: "Novo parceiro" (passos travados) e "Base de parceiros" (abas editáveis com prévia pequena). Ver D1.
- **Cadastro único.** O parceiro nasce e é mantido na retaguarda > Parametrizações; o CMS só edita marca e conteúdo desse mesmo registro (X11).
- **O que ainda falta do Tide.** Só o que está em "Dúvidas em aberto". As decisões estão no [registro de decisões](../../02-decisoes.md).

## Decisões do Tide (18/12/2026)

Fonte: ligação do Tide de 18h37 às 19h15 (handoff `handoff-retaguarda-E14-E15.md`, seções 1.3, 2 e 5) e respostas dele às 19h40 sobre os detalhes abertos (**vale a resposta sobre o arquivo**). Origem de cada item: **Tide** (decidiu), **aceito** (sugestão do assistente que o Tide aceitou na ligação) ou **proposta** (sugestão sem fala do Tide: ponto de partida, não decisão). A fala do Tide é transcrição de voz e pode ter erro de reconhecimento.

| #   | Decisão                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Origem                                                                                                                                                                                                         |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D1  | **Parceiro primeiro.** Duas entradas no CMS. **Novo parceiro:** assistente em passos **travados** (não se segue sem terminar o anterior), na primeira configuração. **Base de parceiros:** lista dos existentes; ao abrir um, **abas editáveis** (cada passo vira uma aba) com **prévia pequena do fundo**. O CMS não precisa de telas de prévia grandes: cor e marca já são editadas ali.                                                                                                                                                                                                                              | Tide (parceiro primeiro; passo a passo travado). Aceito: abas editáveis com prévia pequena e os nomes "Novo parceiro" e "Base de parceiros". Parceiro novo parte de um botão próprio; existente parte da base. |
| D2  | **Workflow de aprovação configurável por tipo de mudança, no core.** **Parceiro novo:** o gerente comercial cadastra; aprovam o **diretor comercial, o diretor operacional e o CEO/COO**, **em paralelo**. **Dia a dia** (CMS e cadastro): o gerente comercial faz e o **diretor comercial** aprova. A tela mostra **caixinhas por aprovador** ("falta fulano"); o item fica **Pendente** até o último aprovar. **Reprovação reabre a mesma solicitação** (não cria outra) e volta ao diretor comercial, que resolve com o gerente comercial. **Papéis** (gerente comercial, diretores, CEO/COO) são **configuráveis**. | Tide (workflow, papéis, aprovadores, caixinhas, pendência, volta ao diretor comercial). Tide, resposta f de 18/12: paralelo, reabre a mesma solicitação, papéis configuráveis.                                 |
| D3  | **Domínio igual à Q14.9.** Campo **domínio** no cadastro do parceiro (core); o sistema acha o parceiro pelo host. Dev: `parceiroN.localhost`. Demo: subdomínio coringa da Sinergia. Produção futura: domínio próprio (só configuração). O parceiro nasce com subdomínio da Sinergia.                                                                                                                                                                                                                                                                                                                                    | Tide (Q14.9 e D3 "o domínio a gente já fechou"). Aceito: `*.localhost` e coringa.                                                                                                                              |
| D4  | **CMS é um sistema à parte, da Sinergia**, com caminho e controle de acesso próprios. Na retaguarda há só um botão/link com **SSO** para quem tem os dois acessos. **O parceiro nunca acessa.** Motivo: quem acessa o CMS não é necessariamente quem acessa a retaguarda (dado sensível do parceiro).                                                                                                                                                                                                                                                                                                                   | Tide                                                                                                                                                                                                           |
| D5  | **Monte seu banco sem mudança** (já envia CNPJ, telefone, CPF e outros contatos). **Subdomínio, canais (web, app) e produtos** são preenchidos no **cadastro do parceiro novo**, na retaguarda > Parametrizações. O pedido do Monte seu banco **pré-preenche** esse cadastro.                                                                                                                                                                                                                                                                                                                                           | Tide (sem mudança no formulário; dados vão para o cadastro do parceiro). Proposta: pré-preenchimento.                                                                                                          |
| X11 | **Cadastro único do parceiro** na retaguarda > Parametrizações (dado do core). O CMS **não cria registro próprio**: lê e edita esse registro **só nos campos de marca e conteúdo** (cores, logo, textos, fundo, contatos exibidos no banco). Dados cadastrais e sensíveis ficam só na retaguarda.                                                                                                                                                                                                                                                                                                                       | Tide (19h20)                                                                                                                                                                                                   |
| —   | **Ordem:** o parceiro é cadastrado e aprovado em Parametrizações; só então aparece no CMS, em "Novo parceiro" e depois em "Base de parceiros".                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | Proposta                                                                                                                                                                                                       |

**Decisões vizinhas que tocam o CMS** (donos em outros épicos): o app é um por parceiro nas lojas, com código único e **conteúdo e configuração vindos do servidor e do CMS** (Q14.12, Tide); o app segue em **Expo**, com atualização remota (EAS Update) para mudanças pequenas (resposta h, Tide); parceiro suspenso mostra página de indisponibilidade **sem marca**, só um símbolo (resposta e, Tide); o painel de publicação dos apps fica num cartão do Dashboard e na aba "App nas lojas" do cadastro do parceiro, ambos na retaguarda (resposta g, Tide).

**O que estas decisões mudam no texto deste épico** (o PO e o design devem ler as seções abaixo com estas trocas):

- **Perfis do parceiro** (Administrador, Editor e Consulta do parceiro) e tudo que dependia deles (equipe do parceiro, convite, auditoria do parceiro, H15.20 "o parceiro oculta", propostas do parceiro nos textos legais) **ficam suspensos**: o parceiro não entra (D4). Quem editava como "admin do parceiro" passa a ser o **gerente comercial** da Sinergia. A reescrita das histórias é dos POs. **[aberto]**: se o parceiro terá algum dia acesso (hoje: nunca).
- **Aprovação:** a divisão "sensível exige segunda pessoa; comum publica direto" (RN-21 a RN-23) é **substituída** pelo workflow da D2: no dia a dia **qualquer troca** passa pelo diretor comercial, e o parceiro novo pelos três aprovadores. **[aberto]**: se o aviso urgente (RN-26, publicação sem revisão) continua como exceção.
- **Reprovação:** RN-25 e H15.28 passam a "reabre a mesma solicitação" (não "devolve ao rascunho" como outra).
- **Onde o parceiro nasce:** o cadastro (e o "Novo parceiro" da retaguarda, H15.4 e H15.5) fica em **Parametrizações**; o pacote importado pré-preenche esse cadastro.
- **Navegação:** a opção A com C da seção "Navegação da tela" vale, com os nomes "Novo parceiro" e "Base de parceiros". Não há lista de parceiros para o admin do parceiro (H15.2 c cai).
- **Identidade da tela:** continua sempre Sinergia Soft (RN-05); a retaguarda, e as telas de cadastro dela, são sempre em tema claro (X6).

## Objetivo e valor

Dar à Sinergia um jeito seguro e rápido de **colocar um parceiro no ar com a marca dele** e de mantê-lo, sem mexer em código e sem depender de um desenvolvedor. Para o parceiro, é autonomia para cuidar da própria cara. Para o Tide, é o que transforma a vitrine em produto vendável como marca branca.

Valor para o negócio:

- Do pedido do visitante ao parceiro no ar com poucos passos e sem retrabalho de digitação (o pacote leva o que o cliente definiu).
- Menos risco: prévia obrigatória, segunda pessoa nos itens sensíveis, desfazer em um clique e trilha de auditoria.
- Escala: dezenas de parceiros com o mesmo console, cada um isolado dos outros.

## Contexto: o que existe hoje

| Peça                  | Hoje                                                                                                                                                                                | Lacuna para o E15                                                                           |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| CMS (`apps/cms`)      | Só API, com 3 chamadas: criar, ler e atualizar uma marca. Grava num arquivo local. Valida imagem (PNG, JPEG, WebP ou SVG seguro, até 2 MB) e limita o corpo a 8 MB.                 | Sem tela, sem login, sem parceiro, sem rascunho, sem versões, sem aprovação, sem auditoria. |
| Monte seu banco       | Editor do visitante anônimo. Cria a marca no CMS na primeira vez e atualiza nas seguintes (o identificador fica na sessão da aba).                                                  | Não tem dono, não tem versões e não vira pedido.                                            |
| Formulário de contato | E13: nome, empresa, cargo, e-mail, telefone, mensagem, link da marca e um consentimento. O envio de demonstração guarda o pedido na sessão do navegador e não manda nada para fora. | Sem e-mail real, sem pacote, sem CNPJ, sem página institucional do parceiro.                |
| Recursos bloqueáveis  | Registro com 48 recursos em árvore e dois perfis ("completo" e "comercial"), ligados por uma variável de build: vale para todos igual.                                              | Não é por parceiro nem por canal.                                                           |
| Retaguarda            | Ajuste de saldo e compensação de boletos.                                                                                                                                           | Sem cadastro de parceiro.                                                                   |
| Core                  | Contas com titular, saldos e lançamentos.                                                                                                                                           | Sem a entidade parceiro nem a hierarquia.                                                   |

A marca hoje tem: nome, slogan, três logos (normal, negativo, símbolo), cores (principal, secundária, fundo, texto), fundo (sólido, degradê, imagem), login (3 layouts, imagem, transparência do cartão), fonte e tema padrão. O E15 parte disso.

## Vocabulário e hierarquia

```mermaid
flowchart TB
  SIN["Sinergia<br/>(dona da plataforma)"] --> PAR["Parceiro<br/>marca, produtos, domínio, canais"]
  PAR --> EMP["Empresa<br/>cliente PJ do parceiro"]
  EMP --> CON["Conta"]
```

O CMS configura o nível do **parceiro**. Empresa e conta **herdam** marca e produtos do parceiro e não têm configuração própria. Cada parceiro tem o seu subdomínio. (O épico E14, de acessos, ainda não existe nesta base; quando chegar, ele e o E15 devem usar esta mesma hierarquia.)

| Termo                | Significa                                                                                                                |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Parceiro             | O banco ou a fintech que contrata a plataforma como marca branca. Exemplo fictício: Banco Aurora.                        |
| Operador da Sinergia | Pessoa do time da Sinergia que atende todos os parceiros.                                                                |
| Admin do parceiro    | Pessoa do parceiro que cuida só do parceiro dela.                                                                        |
| Pacote               | Arquivo JSON que sai do Comercial com o pedido, a marca e as escolhas do visitante.                                      |
| Rascunho             | Conjunto de mudanças em preparo. Não aparece para ninguém fora do console.                                               |
| Versão               | Foto imutável do que foi publicado (v1, v2, …). A **versão ativa** é a que está no ar.                                   |
| Item sensível        | Item que exige a aprovação de outra pessoa: nome do banco, domínio, canais, produtos, textos legais e contatos oficiais. |

## O que o mercado faz

Pesquisa feita em **18/12/2026**, nas páginas de documentação oficial de cada fornecedor e nas normas. Os nomes de fornecedores aparecem **só como fonte**: nenhum deles entra em tela, texto ou dado do produto. Nós construímos o nosso console; as práticas abaixo são o padrão que seguimos.

| #   | Prática de mercado                                                                                                                                                 | Fonte (consultada em 18/12/2026)                                                                                                                                                                                                        | Como entra no E15                                         |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| 1   | Rascunho e publicado ficam separados; um documento tem no máximo um rascunho; dá para ver o rascunho "como se estivesse publicado". O histórico acompanha a visão. | Sanity: [Drafts and versions](https://www.sanity.io/docs/content-lake/drafts-and-versions) e [Perspectives](https://www.sanity.io/docs/content-lake/perspectives)                                                                       | RN-10 a RN-12, RN-17                                      |
| 2   | Agrupar mudanças num conjunto que se pré-visualiza, valida, agenda e publica como unidade.                                                                         | Sanity: [Content Releases](https://www.sanity.io/docs/studio/content-releases). Contentful: [app Launch](https://www.contentful.com/marketplace/launch). O plano que inclui o recurso varia entre as páginas: não dependemos de nenhum. | RN-10, RN-27                                              |
| 3   | Pré-visualização dentro do site real, com conteúdo em rascunho, em vários tamanhos de tela e com um endereço de prévia por ambiente.                               | Storyblok: [Visual Editor](https://www.storyblok.com/docs/concepts/visual-editor.md)                                                                                                                                                    | RN-17, RN-18                                              |
| 4   | Fluxo de revisão em etapas, com responsável por etapa e permissões por etapa e por tipo de conteúdo.                                                               | Strapi: [Review workflows](https://docs.strapi.io/cms/features/review-workflows). Contentful: [Workflows app](https://www.contentful.com/marketplace/app/workflows-app)                                                                 | RN-21 a RN-25                                             |
| 5   | A aprovação não pode ser só visual: o guia do próprio fornecedor recomenda reforçar por código a regra "não publica sem passar pela etapa".                        | Strapi: [governança de conteúdo](https://strapi.io/blog/content-governance-headless-cms-roles-workflows-audit-trails)                                                                                                                   | RN-24 (a regra vale no servidor)                          |
| 6   | Permissões por tipo de conteúdo e por ação (criar, ler, editar, apagar, publicar).                                                                                 | Strapi: mesma página da linha 5                                                                                                                                                                                                         | Matriz de permissões                                      |
| 7   | Cada espaço tem seus papéis; a mesma pessoa pode ter papéis diferentes em espaços diferentes.                                                                      | Storyblok: [Roles](https://www.storyblok.com/docs/concepts/roles)                                                                                                                                                                       | Escopo por parceiro (RN-03)                               |
| 8   | Auditoria de publicar, revisar e atribuir. A retenção padrão do fornecedor é de **90 dias**, configurável.                                                         | Strapi: [Audit logs](https://docs.strapi.io/cms/features/audit-logs). Lição: 90 dias é pouco para um banco.                                                                                                                             | RN-47 (guarda mínima de 5 anos, a verificar)              |
| 9   | Uma versão ativa que é só um ponteiro: promover e desfazer sem mexer no conteúdo. Quem edita trabalha sempre sobre o ponteiro principal.                           | Contentful: [Environments and aliases, best practices](https://contentful.com/developers/docs/concepts/environments-and-environment-aliases-best-practices). Lá o ponteiro é do modelo de conteúdo; copiamos a ideia.                   | RN-14                                                     |
| 10  | Marca por organização no login (logo, cor principal, fundo). Limites: login por provedor externo pula a tela; só um domínio próprio por tenant.                    | Auth0: [Branding por organização](https://auth0.com/docs/get-started/architecture-scenarios/multiple-organization-architecture/single-identity-provider-organizations/branding)                                                         | O parceiro é identificado pelo subdomínio, antes do login |
| 11  | A marca da plataforma é copiada para contas **novas**; contas existentes não mudam sozinhas. Marca por conta via API.                                              | Stripe Connect: [Express Dashboard](https://docs.stripe.com/connect/customize-express-dashboard) e [Branding](https://docs.stripe.com/get-started/account/branding)                                                                     | RN-04 (mudar o padrão não altera parceiros)               |
| 12  | Domínio do cliente de um SaaS: prova de posse por HTTP, TXT ou e-mail, certificado emitido pela plataforma, e limites com CDN de terceiros.                        | Cloudflare for SaaS: [validação de hostname](https://developers.cloudflare.com/cloudflare-for-platforms/cloudflare-for-saas/domain-support/hostname-validation/)                                                                        | RN-34 (domínio próprio, fase 3)                           |
| 13  | Em BaaS, o banco parceiro aprova a estrutura do programa e **mudanças de recursos e limites**; há painel para gerir clientes e componentes de marca branca.        | Unit: [compromisso com bancos](https://unit.co/blog/deepening-our-commitment-to-banks) e [recursos](https://www.unit.co/features)                                                                                                       | RN-21, RN-29 (produtos são sensíveis)                     |
| 14  | Upload seguro: lista de tipos aceitos, conferir o conteúdo (não o tipo informado), limite de tamanho, guardar fora da área pública.                                | OWASP: [File Upload Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html)                                                                                                                           | RN-35 (importação do pacote)                              |
| 15  | Versão do formato no padrão X.Y.Z, com regra de compatibilidade.                                                                                                   | [Semantic Versioning 2.0.0](https://semver.org/)                                                                                                                                                                                        | RN-36                                                     |
| 16  | Caixa de e-mail local que captura as mensagens e mostra numa tela, sem entregar a ninguém.                                                                         | Mailpit: [repositório](https://github.com/axllent/mailpit). É só exemplo do padrão; a ferramenta é escolha do SDD.                                                                                                                      | RN-55 (caixa simulada)                                    |

**Normas consultadas em 18/12/2026** (as marcas "verificar" exigem conferência no texto consolidado antes de virar compromisso):

| Norma                                                                                                                       | Para que serve aqui                                                                                                                                      | Situação                                                                                                                                                         |
| --------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Lei 13.709/2018 (LGPD), texto compilado](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709compilado.htm) | Finalidade, necessidade, consentimento, eliminação, direitos do titular, segurança. Arts. 6º, 7º, 8º, 9º, 15 a 19, 33, 37, 46 e 48.                      | Arts. 6º, 8º e 15 conferidos na consulta; os demais números ficam como **verificar** na redação consolidada.                                                     |
| [Resolução CMN 4.893/2021](https://www.bcb.gov.br/content/about/legislation_norms_docs/CMN_Resolution_No_4,893_2021.pdf)    | Política de segurança cibernética e contratação de processamento e armazenamento de dados em nuvem, para instituições financeiras.                       | Não se aplica a instituições de pagamento (têm norma própria do BCB: **verificar**). Há proposta de alteração (Voto CMN 88/2025): **verificar** se foi aprovada. |
| [Circular BCB 3.978/2020](https://normativos.bcb.gov.br/Lists/Normativos/Attachments/50905/Circ_3978_v6_L.pdf)              | Prevenção à lavagem de dinheiro: identificar e qualificar cliente, inclusive o beneficiário final de pessoa jurídica, antes de iniciar o relacionamento. | Já alterada mais de uma vez: **verificar** o texto consolidado e **se e como se aplica ao parceiro** (depende do enquadramento regulatório dele).                |

**O que aprendemos com os limites:**

- Fluxo de aprovação que só existe na tela não é controle: o servidor precisa barrar (linha 5).
- Retenção padrão de auditoria de mercado (90 dias) não serve para banco (linha 8).
- Mudar a marca-padrão não pode reescrever parceiros já no ar (linha 11).
- Login com marca por parceiro precisa saber **quem é o parceiro antes** de o cliente entrar; por isso o subdomínio (linha 10).
- Recursos como Content Releases e Review Workflows aparecem em planos diferentes conforme a página. Como não vamos comprar nenhum, isso só importa se o Tide quiser trocar o CMS por um de mercado um dia.

**Limites desta pesquisa:** feita por busca na web em 18/12/2026, a partir da documentação pública; planos e recursos dos fornecedores mudam. Nada aqui compromete o produto com um fornecedor.

## Quem usa

> **Superado em parte pela D4 e pela D2 (18/12/2026).** O parceiro não acessa o CMS: as linhas e colunas "parceiro" abaixo ficam **suspensas**. Os aprovadores são os papéis do workflow (diretor comercial, diretor operacional, CEO/COO) e quem faz é o gerente comercial. A tabela é a proposta anterior do PM; os POs a reescrevem.

| Perfil                        | Escopo             | Para que serve                                                                                             | Fase |
| ----------------------------- | ------------------ | ---------------------------------------------------------------------------------------------------------- | ---- |
| Administrador Sinergia        | Todos os parceiros | Tudo do operador, mais gerir usuários da Sinergia, encerrar parceiro e reativar.                           | 1    |
| **Operador Sinergia**         | Todos os parceiros | Cadastrar e importar parceiros, configurar, aprovar itens sensíveis, publicar e desfazer.                  | 1    |
| Consulta Sinergia             | Todos os parceiros | Ver tudo e a auditoria (suporte, compliance). Não altera nada.                                             | 1    |
| **Administrador do parceiro** | Só o parceiro dele | Editar marca e textos, pedir revisão, publicar itens comuns, ocultar funcionalidades, gerir a equipe dele. | 1    |
| Editor do parceiro            | Só o parceiro dele | Editar o rascunho e pedir revisão. Não publica.                                                            | 2    |
| Consulta do parceiro          | Só o parceiro dele | Ver o que está no ar, o histórico e a auditoria do parceiro dele.                                          | 1    |

**O que cada perfil pode** (✔ pode · P propõe, a Sinergia aprova · — não pode):

| Ação                                             | Adm. Sinergia | Operador Sinergia | Consulta Sinergia |     Adm. parceiro      | Editor parceiro | Consulta parceiro |
| ------------------------------------------------ | :-----------: | :---------------: | :---------------: | :--------------------: | :-------------: | :---------------: |
| Ver parceiros e versões                          |    ✔ todos    |      ✔ todos      |      ✔ todos      |        ✔ o dele        |    ✔ o dele     |     ✔ o dele      |
| Cadastrar ou importar parceiro (Retaguarda)      |       ✔       |         ✔         |         —         |           —            |        —        |         —         |
| Editar dados cadastrais do parceiro              |       ✔       |         ✔         |         —         |      só contatos       |        —        |         —         |
| Encerrar ou excluir parceiro                     | ✔ (2ª pessoa) |         —         |         —         |           —            |        —        |         —         |
| Editar o rascunho (marca, textos, avisos, ajuda) |       ✔       |         ✔         |         —         |           ✔            |        ✔        |         —         |
| Propor nome do banco, textos legais e contatos   |       ✔       |         ✔         |         —         |           P            |        P        |         —         |
| Definir domínio, canais e produtos contratados   |       ✔       |         ✔         |         —         |           —            |        —        |         —         |
| Ocultar funcionalidades já liberadas             |       ✔       |         ✔         |         —         |           ✔            |        —        |         —         |
| Pedir revisão                                    |       ✔       |         ✔         |         —         |           ✔            |        ✔        |         —         |
| Aprovar item comum                               |       ✔       |         ✔         |         —         |     ✔ (não o seu)      |        —        |         —         |
| Aprovar item sensível                            | ✔ (não o seu) |   ✔ (não o seu)   |         —         |           —            |        —        |         —         |
| Publicar                                         |       ✔       |         ✔         |         —         | ✔ comum ou já aprovado |        —        |         —         |
| Desfazer (voltar a uma versão)                   |  ✔ imediato   |    ✔ imediato     |         —         |     como rascunho      |        —        |         —         |
| Ver a auditoria                                  |    ✔ todos    |      ✔ todos      |      ✔ todos      |        ✔ o dele        |        —        |     ✔ o dele      |
| Exportar a auditoria                             |       ✔       |         —         |         ✔         |        ✔ o dele        |        —        |         —         |
| Gerir usuários                                   |    ✔ todos    |  ✔ de parceiros   |         —         |        ✔ o dele        |        —        |         —         |
| Ver dados pessoais do pedido e abrir o pacote    |       ✔       |         ✔         |         —         |           —            |        —        |         —         |

## O que se configura

| Área                           | O que entra                                                                                                                                                          | Quem edita                            | Sensível?              | Canal     | Fase                 |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- | ---------------------- | --------- | -------------------- |
| **Marca**                      | Nome, slogan, três logos, cores, fundo, tela de login (layout, imagem, transparência), fonte, tema padrão. Novos: favicon, ícone do app e imagem de abertura do app. | Operador e admin do parceiro          | Só o **nome do banco** | Web e app | 1 (favicon e app: 2) |
| **Institucional**              | Página do parceiro (título, subtítulo, benefícios, seções, rodapé), com o botão "Entrar" levando ao login.                                                           | Operador e admin do parceiro          | Não                    | Web       | 2                    |
| **Avisos**                     | Comunicados ao cliente final (informação ou atenção), com período e lugar (login ou portal). Atalho de publicação rápida para urgência.                              | Operador e admin do parceiro          | Não                    | Web e app | 2                    |
| **Ajuda**                      | Categorias, perguntas e respostas, canais de suporte.                                                                                                                | Operador e admin do parceiro          | Não                    | Web e app | 2                    |
| **Textos legais e contatos**   | Termos de uso, política de privacidade, SAC e ouvidoria, com "vigente desde".                                                                                        | Propõe o parceiro; a Sinergia aprova  | **Sim**                | Web e app | 2                    |
| **Produtos e funcionalidades** | Cada recurso em árvore (Pix, Cobrança, Cartões, Crédito…) como Liberado, Cadeado ou Oculto, por canal. Perfis prontos como ponto de partida.                         | Sinergia define; o parceiro só oculta | **Sim**                | Web e app | 2                    |
| **Domínio**                    | Subdomínio do parceiro. Domínio próprio na fase 3.                                                                                                                   | Só a Sinergia                         | **Sim**                | Web       | 1 (próprio: 3)       |
| **Canais**                     | Web ligado; app "em preparação" até o app existir.                                                                                                                   | Só a Sinergia                         | **Sim**                | Web e app | 2                    |

**Fica de fora do CMS:** limites, tarifas e regras de dinheiro (core e Retaguarda); usuários e perfis das empresas do parceiro (E12 e E14); notificações push e modelos de e-mail (candidatos à fase 3); traduções (a plataforma é só em português do Brasil); a página institucional em si (o E15 só edita o conteúdo dela; a página é do épico Comercial e Institucional).

## Fluxo editorial

```mermaid
flowchart LR
  R["Rascunho<br/>editar e salvar"] --> P["Pré-visualização<br/>web e app · Claro e Escuro"]
  P --> V["Verificação<br/>automática"]
  V --> E["Em revisão<br/>itens sensíveis: outra pessoa aprova"]
  E -- "rejeitar, com comentário" --> R
  E -- aprovar --> A["Aprovada"]
  A --> PUB["Publicada<br/>vira a versão ativa (vN)"]
  PUB -. "desfazer" .-> R
```

Em palavras:

1. **Rascunho.** Há um só por parceiro e ele reúne todas as áreas. Salva sozinho. Não muda o que está no ar.
2. **Pré-visualização.** A mesma lógica do portal, com dados fictícios, em web (desktop e tablet) e app (moldura de celular), nos temas Claro e Escuro. É possível comparar "Publicado × Rascunho".
3. **Verificação automática.** Erros bloqueiam (logo obrigatório faltando, imagem fora do padrão, campo obrigatório vazio). Avisos não bloqueiam (contraste ajustado, texto longo).
4. **Revisão.** Quem pede escreve uma **nota de mudança**. Em itens sensíveis, **outra pessoa** aprova e ela vê o antes e o depois. Em itens comuns, quem tem permissão publica direto depois de abrir a prévia.
5. **Publicação.** Nasce uma **versão imutável** (v1, v2…) com quem editou, quem pediu, **quem aprovou** e quando. A mudança chega ao portal e ao app em até 1 minuto, sem derrubar quem está logado. Agendar a publicação entra na fase 2.
6. **Desfazer.** Duas formas: restaurar uma versão antiga **como rascunho** (segue o fluxo), ou, para o operador da Sinergia em emergência e com justificativa, **voltar a versão ativa na hora**. Nenhuma versão é apagada.

**O que é sensível** (exige segunda pessoa): nome do banco, domínio e subdomínio, canais, produtos e funcionalidades, textos legais e contatos oficiais. **Comum:** cores, logos, imagens, textos institucionais, avisos e ajuda. Se o Tide preferir outra linha, é a dúvida D2.

## Navegação da tela

> **Decidido (D1, 18/12/2026):** parceiro primeiro, com "Novo parceiro" (passos travados) e "Base de parceiros" (abas editáveis com prévia pequena). O texto abaixo é o histórico da comparação.

Estas eram as opções de estrutura, com a comparação e a recomendação.

### Opção A · Por parceiro primeiro

O operador escolhe o parceiro numa lista e entra no "espaço" dele. Dentro, o menu é por tipo: **Visão geral · Marca · Conteúdos · Produtos e canais · Domínio · Publicações (rascunho, revisão, histórico) · Equipe · Auditoria**. O admin do parceiro já abre dentro do espaço dele, sem lista.

- **Prós:** espelha a hierarquia (Sinergia → parceiro); uma só tela serve aos dois perfis (o operador tem a lista a mais); o escopo de permissão é natural; fica claro em qual parceiro se está (barra fixa com nome e logo).
- **Contras:** trabalho que atravessa parceiros (um texto para todos, liberar um produto para 10 parceiros) fica repetitivo; exige cuidado para não editar o parceiro errado.

### Opção B · Por tipo de conteúdo primeiro

O menu principal é por tipo (**Marca · Conteúdos · Produtos · Domínios · Publicações · Auditoria**) e o parceiro é uma coluna ou um filtro em cada tela.

- **Prós:** ótima para comparar e agir em lote ("quais parceiros têm Cobrança liberada?"); boa para quem opera muitos parceiros.
- **Contras:** fácil errar de parceiro; o admin do parceiro vê uma tabela de uma linha só, o que é estranho; é difícil entender "como está o parceiro X"; permissões ficam espalhadas.

### Opção C · Assistente em passos, como o "Monte seu banco"

Uma trilha: **Identidade → Cores e fonte → Login e fundo → Conteúdos → Produtos e canais → Domínio → Revisar e publicar**.

- **Prós:** ideal para quem nunca usou um CMS (caso do Tide) e para o parceiro novo; reaproveita a lógica e o jeito do Monte seu banco; ninguém esquece um passo.
- **Contras:** ruim para o dia a dia (trocar um texto obriga a percorrer passos); ordem rígida; pesado para o operador experiente.

### Comparação

| Critério                          | A · Por parceiro | B · Por tipo | C · Assistente |
| --------------------------------- | :--------------: | :----------: | :------------: |
| Espelha a hierarquia              |       ●●●        |     ●○○      |      ●●○       |
| Evita editar o parceiro errado    |       ●●○        |     ●○○      |      ●●●       |
| Fácil para quem nunca usou um CMS |       ●●○        |     ●○○      |      ●●●       |
| Manutenção do dia a dia           |       ●●●        |     ●●○      |      ●○○       |
| Ação em lote entre parceiros      |       ●○○        |     ●●●      |      ●○○       |
| Serve ao admin do parceiro        |       ●●●        |     ●○○      |      ●●○       |
| Custo de desenho e de construção  |       ●●○        |     ●●○      |      ●●○       |

### Recomendação do PM: **A como estrutura, com C só na primeira configuração**

- A estrutura do console é **por parceiro** (opção A).
- Quando o parceiro é novo (acabou de ser importado ou cadastrado), a **Visão geral** oferece o **assistente em passos** (opção C) para a primeira marca e a primeira publicação. Depois disso, o dia a dia usa o menu da opção A.
- A opção B entra só como **visões de leitura e comparação** na fase 3 (ex.: "Quais parceiros têm Pix agendado ligado?"), sem virar o menu principal.
- Por quê: o Tide nunca montou um CMS e o assistente tira o medo da primeira vez; a estrutura por parceiro é a que mais protege contra erro e a que melhor serve ao admin do parceiro, que é metade do público.

## Onboarding do parceiro e pacote de configuração

Pedido do Tide (18/12): o parceiro tem **entrada, manutenção e exclusão**; **nasce na Retaguarda**, que gera o ID e cria o parceiro no core; o CMS referencia esse ID. No Comercial, o "Monte seu banco" mais o formulário geram, ao **Enviar**, um **pacote de configuração** que vai **por e-mail**; o operador baixa e **importa**. Hoje não há e-mail real nem página institucional: no teste, o envio cai numa **caixa simulada** local.

### O caminho de ponta a ponta

```mermaid
sequenceDiagram
  participant V as Visitante
  participant C as Comercial
  participant M as Caixa de e-mail (simulada no teste)
  participant O as Operador
  participant R as Retaguarda
  participant K as Core
  participant S as CMS
  V->>C: monta a marca, preenche o formulário, aceita os consentimentos
  C->>S: salva a marca da vitrine (como hoje)
  V->>C: Enviar
  C->>C: gera o pacote (versão, identificador, resumo, marca, escolhas)
  C->>M: e-mail para a caixa do time, com o pacote
  O->>M: abre o e-mail e baixa o pacote
  O->>R: Novo parceiro, Importar pacote
  R->>R: valida o pacote (nada é criado ainda)
  O->>R: confere o resumo e confirma
  R->>K: cria o parceiro e recebe o ID
  R->>S: cria o rascunho da marca ligado ao ID
  O->>S: revisa, pré-visualiza, aprova e publica
```

O parceiro também pode ser cadastrado **à mão** na Retaguarda, sem pacote (contrato fechado por outro caminho). O resto é igual.

### O que o pacote leva

| Bloco          | Campos                                                                                                                             | Obrigatório                                |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| Cabeçalho      | Versão do pacote (X.Y.Z), identificador único do pedido, gerado em (data, hora e fuso), origem ("comercial"), idioma               | Sim                                        |
| Integridade    | Resumo (hash) do conteúdo. Em produção, também a assinatura da origem                                                              | Resumo: sim. Assinatura: em produção       |
| Solicitante    | Nome, cargo, e-mail, telefone                                                                                                      | Nome e e-mail                              |
| Empresa        | Nome do banco ou da empresa, CNPJ, razão social (se informada), subdomínio sugerido                                                | Nome e CNPJ                                |
| Escolhas       | Canais (web, app), produtos de interesse (identificadores do registro de recursos), mensagem livre (até 500 caracteres)            | Pelo menos um canal (web, se não escolher) |
| Marca          | A marca completa no mesmo formato do CMS (nome, logos, cores, fundo, login, fonte, tema), mais o identificador da marca da vitrine | Não (sem marca vale o padrão da Sinergia)  |
| Consentimentos | Para cada um: finalidade, versão do texto aceito, data e hora                                                                      | Sim, os dois                               |

A marca vai **dentro** do pacote (e não só o identificador da vitrine), porque o arquivo é importado em outro lugar e precisa ficar completo sozinho.

### Regras de validação

As regras numeradas estão nas **RN-35 a RN-46**. Em resumo: só JSON até 8 MB, imagens como hoje; versão maior diferente é recusada; o resumo precisa bater; todos os campos obrigatórios; marca pelo mesmo validador do CMS; produtos desconhecidos e pacote velho viram aviso; **importar nunca publica**.

### Se o parceiro já existe

| Situação                                              | O que acontece                                                                                                                                                                                                                      |
| ----------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| O mesmo pacote já foi importado                       | Mostra quando e por quem. Nada muda.                                                                                                                                                                                                |
| CNPJ de parceiro Em implantação ou Ativo              | **Não cria outro.** Oferece "Atualizar este parceiro com o pacote", mostra as diferenças (antes × depois) nos dados e na marca. A marca vira um **novo rascunho**; os dados cadastrais só mudam **campo a campo**, com confirmação. |
| O mesmo caso, mas já há rascunho aberto               | O operador escolhe: **substituir** o rascunho (a cópia anterior fica no histórico) ou **cancelar**.                                                                                                                                 |
| CNPJ de parceiro Encerrado                            | Bloqueia. Só um Administrador Sinergia reativa pelo cadastro.                                                                                                                                                                       |
| CNPJ novo, mas subdomínio pedido ocupado ou reservado | Mostra alternativas; o operador escolhe outro antes de criar.                                                                                                                                                                       |
| Mesmo e-mail de contato em outro CNPJ                 | Permitido, com aviso (uma pessoa pode representar mais de uma empresa).                                                                                                                                                             |
| O core criou o parceiro e o CMS falhou                | Fica "Implantação incompleta" com "Tentar de novo", que não duplica.                                                                                                                                                                |

### Privacidade (LGPD) dos dados do formulário e do pacote

O pacote leva dados de **pessoa natural** (quem preencheu o formulário): nome, cargo, e-mail, telefone. Por isso:

| Tema                 | Regra                                                                                                                                                                                                         | Base (ver "verificar")                               |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| Só o necessário      | O pacote tem contato, empresa e CNPJ. Nunca senha, documento ou dado de cliente final. Campos novos do formulário só entram se forem necessários para criar o parceiro.                                       | LGPD art. 6º: finalidade, adequação, necessidade     |
| Consentimento        | **Dois consentimentos separados e sem caixa pré-marcada:** (a) contato comercial; (b) compartilhar o pedido e a marca com o time para a implantação. Cada um guarda finalidade, versão do texto, data e hora. | LGPD arts. 7º e 8º; o ônus da prova é de quem coleta |
| Transparência        | O formulário diz quem recebe, para quê e por quanto tempo, com link para a política de privacidade (texto a revisar pelo jurídico, como já consta no E13).                                                    | LGPD art. 9º                                         |
| Segurança do e-mail  | O corpo do e-mail leva só o nome da empresa e o número do pedido. Em produção, o pacote vai por **link seguro com validade de 7 dias**, não como anexo. No teste, vai anexo na caixa simulada.                | LGPD art. 46                                         |
| Quem acessa          | Só operador e administrador da Sinergia abrem o pacote. Abrir, baixar e importar ficam na auditoria.                                                                                                          | LGPD arts. 37 e 46                                   |
| Prazo                | Pedido que **não vira parceiro** é eliminado ou anonimizado em **12 meses** (proposta do PM). Quem vira parceiro mantém só o necessário ao contrato.                                                          | LGPD arts. 15 e 16                                   |
| Direitos do titular  | O operador consegue localizar, exportar, corrigir e eliminar o pedido de uma pessoa, com registro. Revogar o consentimento (b) encerra o contato e guarda a revogação.                                        | LGPD arts. 8º §5º e 18 e 19                          |
| Servidor no exterior | Se o serviço de e-mail ou de armazenamento ficar fora do Brasil, o jurídico precisa avaliar a transferência internacional antes da produção.                                                                  | LGPD art. 33: **verificar**                          |
| Incidente            | Vazamento de pacote segue o plano de resposta a incidentes da Sinergia.                                                                                                                                       | LGPD art. 48: **verificar**                          |

Quem é controlador de quê (a Sinergia, no pedido; o parceiro, nos dados dos clientes dele) e a base legal exata de cada tratamento são decisão do jurídico: **verificar** antes da produção.

### Caixa de e-mail simulada (ambiente de teste)

Uma caixa local, sem internet e sem custo, onde o Tide abre o e-mail, baixa o pacote e o importa. O e-mail e o anexo são **iguais aos reais**; só o destino muda. A tela traz a faixa **"Caixa simulada · nada é enviado de verdade"**. O e-mail `falha@teste.com` continua simulando a falha de envio (E13). A ferramenta que faz isso é escolha do SDD (linha 16 da pesquisa mostra o padrão); não pode instalar nada sem cartão.

## Relação com o "Monte seu banco"

O Monte seu banco e o console de marca fazem a **mesma tarefa de desenho** (marca, cores, login, prévia), para públicos diferentes.

| Ponto               | Monte seu banco (vitrine)               | Console do CMS                                                           |
| ------------------- | --------------------------------------- | ------------------------------------------------------------------------ |
| Quem                | Visitante anônimo                       | Operador e admin do parceiro, com login e segundo fator                  |
| Objetivo            | Encantar e converter                    | Manter a marca com segurança                                             |
| Versões e aprovação | Não tem                                 | Rascunho, revisão, versões, desfazer                                     |
| Resultado           | Marca da vitrine + pacote               | Marca do parceiro, versionada e auditada                                 |
| Identidade da tela  | Sempre Sinergia Soft (decisão de 11/12) | Sempre Sinergia Soft; a marca do parceiro só aparece nas prévias (RN-05) |

**Recomendação: reaproveitar o editor, não duplicar.** Os campos, as regras de contraste, as imagens obrigatórias e as telas de prévia (login e portal) são **uma coisa só**, usada pelos dois. O console envolve esse editor com a camada editorial (rascunho, revisão, versões). A vitrine continua simples e anônima.

- **Por quê:** uma regra de cor ou de imagem corrigida vale para os dois; o visitante vê, na vitrine, exatamente o que o operador vai ver no console; evita dois editores que se afastam com o tempo.
- **O que isso exige (para a arquitetura):** hoje o editor e as prévias moram dentro do Comercial, e Comercial e CMS **não se usam** (decisão de 14/12). Reaproveitar significa que o editor e as prévias passam para os pacotes compartilhados. O desenho técnico é do SDD; o requisito de produto é "uma só fonte".
- **Marcas da vitrine** sem parceiro e sem acesso por 90 dias podem ser eliminadas (RN-46). Quando um pedido vira parceiro, a marca é **copiada** para o rascunho do parceiro; a da vitrine não é reaproveitada como se fosse a dele.

## Regras de negócio

### Hierarquia, escopo e console

| RN    | Regra                                                                                                                                                                        |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| RN-01 | Hierarquia: Sinergia → parceiro → empresa → conta. O CMS configura o nível do parceiro. Empresa e conta herdam marca e produtos do parceiro e não têm configuração própria.  |
| RN-02 | O ID do parceiro nasce no core, gerado pela Retaguarda. O CMS só o referencia: não cria parceiro nem ID. A marca da vitrine (anônima) não tem parceiro.                      |
| RN-03 | Todo dado do CMS pertence a um único parceiro. Quem é de um parceiro nunca vê, lista nem descobre outro: pedir outro parceiro responde "não encontrado".                     |
| RN-04 | Os padrões da Sinergia (marca neutra, textos-modelo, perfil de produtos) são **copiados** na criação do parceiro. Mudar o padrão depois **não altera** parceiros existentes. |
| RN-05 | O console usa sempre a identidade da Sinergia Soft, como a ferramenta Monte seu banco. A marca do parceiro só aparece nas prévias.                                           |
| RN-06 | Toda tela de um parceiro mostra uma barra fixa com nome, logo, status e versão ativa. A confirmação de publicar repete o nome do parceiro. (Evita editar o parceiro errado.) |
| RN-07 | Segundo fator obrigatório. Sessão expira após 15 minutos parada (proposta). 5 senhas erradas seguidas bloqueiam por 15 minutos. O rascunho salvo não se perde.               |
| RN-08 | Perfis e permissões seguem a matriz. O servidor confere em toda chamada, não só a tela.                                                                                      |
| RN-09 | Todo parceiro ativo tem pelo menos um administrador; o último não pode ser removido nem rebaixado. Convite vale por 7 dias; revogar vale na hora.                            |

### Rascunho, versões e publicação

| RN    | Regra                                                                                                                                                          |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| RN-10 | No máximo um rascunho aberto por parceiro. Ele reúne todas as áreas e é publicado **inteiro ou não é publicado**.                                              |
| RN-11 | Salva sozinho. Se duas pessoas editam, quem salva depois vê "X alterou este rascunho" e escolhe recarregar; nada é sobrescrito sem aviso.                      |
| RN-12 | Editar o rascunho nunca muda o que está no ar.                                                                                                                 |
| RN-13 | Cada publicação cria uma **versão imutável** (v1, v2…), com nota de mudança obrigatória (10 a 200 caracteres), quem editou, quem pediu, quem aprovou e quando. |
| RN-14 | Existe uma versão ativa por parceiro. Desfazer move a versão ativa para outra, registra o evento "revertida" e **nunca apaga** versões.                        |
| RN-15 | O histórico de versões fica enquanto o parceiro existir e, depois do encerramento, pelo prazo da auditoria (RN-47).                                            |
| RN-16 | A mudança publicada chega ao portal e ao app em até 1 minuto (meta de negócio), sem derrubar quem está logado.                                                 |

### Prévia e verificação

| RN    | Regra                                                                                                                                                                                                                                                      |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| RN-17 | A prévia usa a **mesma lógica de desenho** do portal publicado, com dados fictícios. Nada de "parecido".                                                                                                                                                   |
| RN-18 | Prévia web (desktop e tablet) e app (moldura de celular, enquanto o app não existir), em Claro e Escuro, nas telas: login, início, um fluxo (Pix), institucional e aviso. Respeita as regras de tema: no Claro o fundo é branco e o login é sempre branco. |
| RN-19 | Verificação antes de pedir revisão. **Erros bloqueiam:** imagem obrigatória faltando, formato ou tamanho fora do padrão, campo obrigatório vazio, subdomínio inválido, link quebrado. **Avisos não bloqueiam:** contraste ajustado, texto longo.           |
| RN-20 | O link de prévia só abre com login e com acesso ao parceiro. Expira quando o rascunho é publicado ou descartado.                                                                                                                                           |

### Revisão e aprovação

| RN    | Regra                                                                                                                                                                          |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| RN-21 | **Itens sensíveis:** nome do banco, domínio e subdomínio, canais, produtos e funcionalidades, textos legais e contatos oficiais. Exigem aprovação de **outra pessoa**.         |
| RN-22 | **Itens comuns:** cores, logos, imagens, textos institucionais, avisos e ajuda. Publica quem tem permissão, depois de abrir a prévia.                                          |
| RN-23 | Quem pediu a revisão nunca aprova a própria mudança. Sensível vindo do parceiro: aprova sempre a Sinergia. Sensível vindo de operador: aprova outro operador ou administrador. |
| RN-24 | A regra vale **no servidor**: publicação sem a etapa exigida é recusada mesmo por chamada direta.                                                                              |
| RN-25 | Rejeitar exige comentário e devolve ao rascunho. Qualquer edição depois da aprovação anula a aprovação.                                                                        |
| RN-26 | **Aviso urgente** (ex.: instabilidade) é item comum com atalho de publicação rápida (prévia e um clique), sem revisão.                                                         |
| RN-27 | Agendar publicação (fase 2): data e hora no fuso de Brasília; se a aprovação cair, o agendamento é cancelado e quem agendou é avisado.                                         |

### Produtos, canais e domínio

| RN    | Regra                                                                                                                                                                                                                                                       |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| RN-28 | Produtos e funcionalidades vêm do registro de recursos do IB, em árvore: bloquear o pai bloqueia os filhos.                                                                                                                                                 |
| RN-29 | Dois níveis. A Sinergia define cada recurso como **Liberado**, **Cadeado** ("Disponível na versão completa") ou **Oculto**. O parceiro só pode **reduzir** (ocultar o que está liberado), nunca ampliar.                                                    |
| RN-30 | O CMS decide **o que aparece**. Limites, tarifas e regras de dinheiro continuam no core e na Retaguarda. A proteção real de um recurso bloqueado fica no BFF (decisão de 12/12).                                                                            |
| RN-31 | Cada recurso tem estado por canal (web e app). O app só publica quando existir; antes disso o canal fica "Em preparação".                                                                                                                                   |
| RN-32 | Subdomínio: 3 a 30 caracteres, letras minúsculas, números e hífen (não nas pontas), único e fora da lista de reservados (ex.: www, api, admin, app, cms, retaguarda, login, suporte). O operador confere semelhança com bancos conhecidos (risco de golpe). |
| RN-33 | Trocar o subdomínio publicado é sensível; o antigo redireciona por 90 dias. Subdomínio de parceiro encerrado fica reservado por 90 dias.                                                                                                                    |
| RN-34 | Domínio próprio (fase 3): só ativa depois de provar a posse por registro de DNS e de emitir o certificado; se falhar, o subdomínio continua no ar.                                                                                                          |

### Pacote e onboarding

| RN    | Regra                                                                                                                                                                                                                                                                                                                                                                                             |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| RN-35 | Pacote: arquivo JSON em UTF-8 de até **8 MB** (o mesmo limite do CMS hoje). Imagens: PNG, JPEG, WebP ou SVG seguro, até 2 MB cada. Vale o conteúdo, não a extensão nem o tipo informado.                                                                                                                                                                                                          |
| RN-36 | Versão do pacote no formato X.Y.Z. Versão maior diferente da suportada: recusa. Menor ou correção mais nova: aceita e avisa o que ignorou. Mais antiga: completa com os padrões.                                                                                                                                                                                                                  |
| RN-37 | Integridade: o resumo (hash) tem de bater com o conteúdo, senão o pacote é recusado ("alterado ou corrompido"). Em produção, também a assinatura da origem.                                                                                                                                                                                                                                       |
| RN-38 | Cada pedido tem identificador único. Importar o mesmo pacote duas vezes não duplica nada.                                                                                                                                                                                                                                                                                                         |
| RN-39 | Obrigatórios: cabeçalho, solicitante (nome e e-mail), empresa (nome e CNPJ com dígito válido), pelo menos um canal (o Comercial usa web quando o visitante não escolhe) e os dois consentimentos. A recusa lista **todos** os problemas de uma vez, em português e com o nome do campo.                                                                                                           |
| RN-40 | A marca do pacote passa pelo **mesmo validador do CMS** (uma só regra para vitrine, pacote e console). Sem marca, vale o padrão da Sinergia.                                                                                                                                                                                                                                                      |
| RN-41 | Produto desconhecido, pacote com mais de 30 dias e e-mail repetido em outro CNPJ geram **aviso**, não recusa. Subdomínio ocupado exige escolha de outro antes de criar.                                                                                                                                                                                                                           |
| RN-42 | **Importar nunca publica.** Cria o parceiro "Em implantação" no core e um rascunho no CMS ligado ao ID.                                                                                                                                                                                                                                                                                           |
| RN-43 | Parceiro que já existe: nunca cria duplicado e nunca sobrescreve em silêncio (casos na seção "Se o parceiro já existe").                                                                                                                                                                                                                                                                          |
| RN-44 | Falha no meio (o core criou, o CMS não): parceiro "Implantação incompleta", com "Tentar de novo" que não duplica.                                                                                                                                                                                                                                                                                 |
| RN-45 | Estados do parceiro: **Em implantação, Ativo, Suspenso, Encerrado**. Excluir de vez só vale para parceiro Em implantação, sem empresa nem conta e nunca publicado; os demais são **encerrados**, não excluídos. Encerrar pede a aprovação de outro Administrador Sinergia. Suspenso: o console do parceiro fica só leitura; o efeito sobre os clientes finais é do E14 e do core (**verificar**). |
| RN-46 | Marcas da vitrine sem parceiro e sem acesso por 90 dias podem ser eliminadas (não têm dado pessoal).                                                                                                                                                                                                                                                                                              |

### Auditoria e privacidade

| RN    | Regra                                                                                                                                                                                                                                             |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| RN-47 | O registro de auditoria **só acrescenta**: quem, o quê, quando, de onde (IP e aparelho), antes e depois, motivo. Ninguém edita ou apaga, nem a Sinergia. Guarda mínima de **5 anos** (**verificar** no ato normativo aplicável e com o jurídico). |
| RN-48 | O parceiro vê só a auditoria dele. Exportar também é registrado.                                                                                                                                                                                  |
| RN-49 | Dados pessoais do pedido: só o necessário (contato, empresa, CNPJ). Nunca senha, documento ou dado de cliente final.                                                                                                                              |
| RN-50 | Dois consentimentos, separados e sem caixa pré-marcada: (a) contato comercial; (b) compartilhar o pedido e a marca com o time para implantação. Cada um registra finalidade, versão do texto, data e hora.                                        |
| RN-51 | Pedido que não vira parceiro é eliminado ou anonimizado em 12 meses (proposta); o operador vê o vencimento. Quem vira parceiro mantém só o necessário ao contrato (**verificar**).                                                                |
| RN-52 | Direitos do titular: o operador localiza, exporta, corrige e elimina o pedido de uma pessoa, com registro. A resposta sai no prazo da lei (**verificar** o prazo).                                                                                |
| RN-53 | E-mail do pedido: no corpo, só o nome da empresa e o número do pedido. Em produção, o pacote vai por link seguro que expira em 7 dias, não como anexo. No teste, vai anexo na caixa simulada.                                                     |
| RN-54 | Abrir, baixar ou importar um pacote com dado pessoal fica registrado na auditoria.                                                                                                                                                                |
| RN-55 | Caixa simulada (só em teste): nada sai da máquina; mostra a faixa "Caixa simulada · nada é enviado de verdade"; mantém e-mail e anexo iguais aos reais; o e-mail `falha@teste.com` continua simulando falha.                                      |

## Features

Prioridade: **M** deve ter · **S** deveria ter · **C** pode esperar. A coluna "Quem escreve" sugere o PO de cada parte.

| #      | Feature                                            | Histórias       | Prioridade | Quem escreve                                       |
| ------ | -------------------------------------------------- | --------------- | ---------- | -------------------------------------------------- |
| F15.1  | Acesso e navegação do console                      | H15.1 a H15.3   | M          | Plataforma (a ativar)                              |
| F15.2  | Onboarding do parceiro na Retaguarda               | H15.4 a H15.6   | M          | Retaguarda                                         |
| F15.3  | Pacote de configuração: gerar e enviar (Comercial) | H15.7 a H15.9   | M          | Whitelabel, Comercial e Institucional              |
| F15.4  | Importar o pacote (Retaguarda)                     | H15.10 a H15.12 | M          | Retaguarda                                         |
| F15.5  | Marca                                              | H15.13, H15.14  | M e S      | Plataforma (a ativar)                              |
| F15.6  | Textos e conteúdos                                 | H15.15 a H15.18 | S          | Whitelabel, Comercial e Institucional              |
| F15.7  | Produtos, funcionalidades e canais                 | H15.19 a H15.21 | S          | Plataforma (a ativar)                              |
| F15.8  | Domínio e subdomínio                               | H15.22, H15.23  | M e C      | Plataforma (a ativar)                              |
| F15.9  | Rascunho e pré-visualização                        | H15.24 a H15.26 | M          | Plataforma (a ativar)                              |
| F15.10 | Revisão, aprovação e publicação                    | H15.27 a H15.30 | M e S      | Plataforma (a ativar)                              |
| F15.11 | Versões, histórico e desfazer                      | H15.31, H15.32  | M          | Plataforma (a ativar)                              |
| F15.12 | Equipe, permissões e auditoria                     | H15.33, H15.34  | M          | Plataforma (a ativar) e Segurança e Identidade     |
| F15.13 | Privacidade (LGPD) do pedido e do pacote           | H15.35, H15.36  | M          | Retaguarda e Whitelabel, Comercial e Institucional |

## Histórias

Cada história segue o **3C**: **Cartão** (quem, o quê, por quê), **Conversa** (o que ficou combinado e os limites, quando há) e **Confirmação** (Dado / Quando / Então que o Tide confere na tela). "RN-xx" aponta para as regras acima.

### F15.1 · Acesso e navegação do console

#### H15.1 Entrar com segurança · M

**Cartão.** Como operador da Sinergia ou admin do parceiro, quero entrar com senha e segundo fator, para que só quem é autorizado mexa na marca.

- **a. Dado** e-mail e senha certos, **quando** confirmo o segundo fator, **então** entro e vejo só o que o meu perfil permite (RN-07, RN-08).
- **b. Dado** que fiquei 15 minutos parado, **quando** volto, **então** o login é pedido de novo e o rascunho continua salvo.
- **c. Dado** 5 senhas erradas seguidas, **quando** erro a quinta, **então** o acesso bloqueia por 15 minutos e o evento vai para a auditoria (RN-07).

#### H15.2 Achar o parceiro e saber onde estou · M

**Cartão.** Como operador, quero uma lista de parceiros e a certeza de qual estou editando, para não mexer no banco errado.

- **a. Dado** que sou operador, **quando** abro o console, **então** vejo a lista com nome, subdomínio, status, versão ativa e se há rascunho aberto, com busca e filtro por status.
- **b. Dado** que entrei num parceiro, **quando** navego por qualquer tela, **então** a barra fixa mostra nome, logo, status e versão (RN-06).
- **c. Dado** que sou admin de um parceiro, **quando** entro, **então** abro direto no meu parceiro, sem lista e sem seletor (RN-03).

#### H15.3 Visão geral e primeira configuração · M

**Cartão.** Como operador ou admin, quero um resumo do parceiro e um passo a passo na primeira vez, para saber o que falta e não esquecer nada.

**Conversa.** O passo a passo reaproveita a lógica do Monte seu banco e vale só para a primeira publicação. Depois, o dia a dia usa o menu da estrutura por parceiro (recomendação A mais C).

- **a. Dado** um parceiro com rascunho aberto, **quando** abro a Visão geral, **então** vejo o que mudou, quem editou por último, as pendências de aprovação e o botão "Continuar".
- **b. Dado** um parceiro "Em implantação" com marca importada, **quando** abro o assistente, **então** cada passo já vem preenchido com o que o cliente escolheu e marcado "Conferir".
- **c. Dado** que cheguei ao último passo, **quando** abro "Revisar e enviar", **então** vejo a verificação automática e o botão "Enviar para revisão" (RN-19).
- **d. Dado** que saí no meio, **quando** volto, **então** continuo do passo em que parei.

### F15.2 · Onboarding do parceiro na Retaguarda

#### H15.4 Cadastrar o parceiro · M

**Cartão.** Como operador, quero cadastrar um parceiro novo na Retaguarda, para que ele nasça no core com um ID.

- **a. Dado** "Novo parceiro > Cadastrar", **quando** preencho razão social, nome fantasia, CNPJ, contato principal (nome, e-mail, telefone) e subdomínio, **então** CNPJ inválido ou repetido e e-mail inválido mostram erro no campo e nada é criado (RN-39).
- **b. Dado** dados válidos, **quando** salvo, **então** o parceiro é criado no core, recebe o ID, aparece na lista como "Em implantação" e o botão "Configurar marca" abre o CMS nesse parceiro (RN-02).
- **c. Dado** subdomínio ocupado ou reservado, **quando** salvo, **então** o campo mostra o motivo e sugere alternativas (RN-32).
- **d.** (Ajuste 16, cartão P116-PO-AJUSTE-16-DICIONARIO-PARCEIRO) **Dado** o formulário "Novo parceiro", **quando** o operador o preenche, **então** os campos, o que é obrigatório em cada etapa e a validação seguem o **dicionário do SDD-09, seção 4.8** (identidade e configuração operacional), que é a fonte única e não é copiado aqui. O formulário **não tem campo de situação**: o parceiro nasce "Em implantação" pelo sistema, e a ficha manual de risco (H14.1, Ajuste 04) é outro passo, depois do cadastro, só na retaguarda da Sinergia.
- **Dúvida para o Tide (Ajuste 16, contatos):** o critério **a** pede "contato principal" (nome, e-mail e telefone), e o dicionário propõe uma **lista de contatos** com um papel cada (SDD-09, 4.8.1), com um só "responsável pelo contrato". Recomendação: o formulário pede esse contato principal como o responsável pelo contrato e deixa os demais contatos para depois, sem mudar o critério a. Você aceita? Os pontos de CNPJ (formato em revisão, D-14) e de rascunho (D-17) estão nas dúvidas da H14.1 e valem aqui também.

#### H15.5 Manter dados e status · M

**Cartão.** Como operador, quero corrigir os dados do parceiro e mudar o status dele, para manter o cadastro certo.

- **a. Dado** um parceiro, **quando** altero razão social, nome fantasia ou contato, **então** salvo com o motivo e a mudança aparece na auditoria; o CNPJ e o ID não mudam.
- **b. Dado** um parceiro Ativo, **quando** suspendo ou reativo (digitando o nome para confirmar), **então** o status muda, o console do parceiro fica só leitura enquanto suspenso e o evento vai para a auditoria (RN-45).

#### H15.6 Encerrar ou excluir o parceiro · S

**Cartão.** Como administrador da Sinergia, quero encerrar ou excluir um parceiro, para tirar do ar quem saiu e apagar o que foi cadastrado por engano.

- **a. Dado** um parceiro Em implantação, sem empresas, sem contas e nunca publicado, **quando** excluo (digitando o nome), **então** ele sai da lista e fica só na auditoria.
- **b. Dado** um parceiro com empresas, contas ou já publicado, **quando** tento excluir, **então** o sistema recusa e oferece "Encerrar".
- **c. Dado** que peço o encerramento, **quando** outro Administrador Sinergia aprova, **então** o parceiro vira Encerrado, o console fica só leitura e o subdomínio fica reservado por 90 dias (RN-33, RN-45).

### F15.3 · Pacote de configuração: gerar e enviar (Comercial)

#### H15.7 Enviar o meu pedido com a minha marca · M

**Cartão.** Como visitante, quero preencher o formulário e enviar, para que o time receba a minha marca e as minhas escolhas.

**Conversa.** Parte do formulário do E13. Campos novos: CNPJ (obrigatório); subdomínio sugerido, canais e produtos de interesse (opcionais). Ver dúvida D5.

- **a. Dado** o formulário aberto, **quando** deixo nome, empresa, e-mail, CNPJ ou consentimento vazio ou inválido e clico em "Enviar", **então** o campo mostra o erro e o foco vai para ele (RN-39).
- **b. Dado** que abri o formulário, **quando** vejo os consentimentos, **então** nenhum vem marcado e cada um diz a finalidade, com link para a política (RN-50).
- **c. Dado** um envio que deu certo, **quando** termina, **então** vejo "Recebemos seu pedido" e o próximo passo (E13, H13.3).
- **d. Dado** que não montei marca, **quando** envio, **então** o pedido segue sem marca e o time usa o padrão da Sinergia (RN-40).

#### H15.8 Gerar o pacote e mandar por e-mail · M

**Cartão.** Como time da Sinergia, quero receber o pedido num pacote por e-mail, para importar sem digitar de novo.

- **a. Dado** um envio válido, **quando** o Comercial processa, **então** gera o pacote (versão, identificador, resumo, marca e escolhas) e o manda para a caixa do time, com assunto "Pedido nº … · nome da empresa" (RN-36, RN-37, RN-38, RN-53).
- **b. Dado** uma falha no envio, **quando** o erro aparece, **então** os dados continuam no formulário e tentar de novo não cria pedido duplicado.
- **c. Dado** que já enviei, **quando** reabro o formulário, **então** vejo que o pedido foi enviado e posso mandar outro, que recebe outro número.

#### H15.9 Caixa de e-mail simulada · M

**Cartão.** Como Tide ou operador em teste, quero abrir uma caixa local de e-mails, para ver a mensagem e baixar o pacote sem internet e sem custo.

- **a. Dado** o ambiente de teste, **quando** o visitante envia, **então** o e-mail aparece na caixa simulada com remetente, assunto, texto e o pacote anexo, e nada sai da máquina (RN-55).
- **b. Dado** que abri a caixa, **quando** olho a tela, **então** vejo a faixa "Caixa simulada · nada é enviado de verdade".
- **c. Dado** que baixei o anexo, **quando** importo na Retaguarda, **então** o resumo (hash) confere: é o mesmo arquivo que saiu do Comercial.

### F15.4 · Importar o pacote (Retaguarda)

#### H15.10 Importar e conferir · M

**Cartão.** Como operador, quero importar o pacote e ver o que ele traz antes de criar qualquer coisa, para não cadastrar errado.

- **a. Dado** "Novo parceiro > Importar pacote", **quando** escolho um arquivo válido, **então** vejo um resumo (empresa, CNPJ, contato, subdomínio pedido, canais, produtos e miniatura da marca) e os avisos, e nada foi criado (RN-42).
- **b. Dado** um arquivo que não é JSON, é grande demais, foi alterado, tem versão incompatível ou falta campo obrigatório, **quando** envio, **então** vejo todos os motivos de uma vez, em português, e nada é criado (RN-35 a RN-40).
- **c. Dado** um pacote com produto desconhecido ou com mais de 30 dias, **quando** valido, **então** vejo o aviso e posso seguir (RN-41).

#### H15.11 Criar o parceiro e ligar a marca · M

**Cartão.** Como operador, quero confirmar o resumo e ter o parceiro criado com a marca já no CMS, para começar a configurar sem retrabalho.

- **a. Dado** o resumo conferido, **quando** confirmo, **então** o parceiro é criado no core com ID, a marca vira rascunho no CMS ligado a esse ID e abro o assistente de primeira configuração; nada é publicado (RN-02, RN-42).
- **b. Dado** que o CMS falhou depois de o core criar, **quando** o erro aparece, **então** o parceiro fica "Implantação incompleta" e "Tentar de novo" completa sem duplicar (RN-44).
- **c. Dado** subdomínio pedido ocupado, **quando** confirmo, **então** preciso escolher outro antes de criar (RN-41).

#### H15.12 Se o parceiro já existe · M

**Cartão.** Como operador, quero que um pacote de parceiro existente não crie duplicado nem apague o que já está feito, para atualizar com segurança.

- **a. Dado** um pacote com identificador já importado, **quando** valido, **então** vejo quando e por quem foi importado e nada muda (RN-38).
- **b. Dado** um pacote com CNPJ de parceiro Em implantação ou Ativo, **quando** valido, **então** nenhum parceiro novo é criado; vejo as diferenças (antes × depois) nos dados e na marca e escolho "Atualizar este parceiro com o pacote" ou "Cancelar" (RN-43).
- **c. Dado** que atualizo, **quando** confirmo, **então** a marca do pacote vira novo rascunho (se já há um aberto, escolho substituir, com a cópia no histórico, ou cancelar) e os dados cadastrais só mudam campo a campo, com a minha confirmação.
- **d. Dado** um CNPJ de parceiro Encerrado, **quando** valido, **então** a importação é bloqueada, com a explicação de que só um Administrador Sinergia reativa.

### F15.5 · Marca

#### H15.13 Editar a marca · M

**Cartão.** Como operador ou admin do parceiro, quero editar a marca no console, para manter o banco com a cara certa.

**Conversa.** Mesmos campos do Monte seu banco: nome, slogan, três logos, cores, fundo, login (3 layouts, imagem, transparência do cartão), fonte e tema padrão. O editor é o mesmo da vitrine (ver "Relação com o Monte seu banco").

- **a. Dado** o rascunho, **quando** mudo a cor principal, **então** a prévia muda na hora e, se o contraste ficar baixo, o tom é ajustado e aparece um aviso discreto (E1, H1.3).
- **b. Dado** uma imagem de tipo ou tamanho não aceito, ou um SVG inseguro, **quando** envio, **então** recebo o motivo e a imagem anterior continua (RN-35).
- **c. Dado** que salvo, **quando** olho o portal publicado, **então** nada mudou: a alteração está só no rascunho (RN-12).

#### H15.14 Favicon, ícone e imagem de abertura do app · S

**Cartão.** Como operador ou admin do parceiro, quero enviar favicon, ícone do app e imagem de abertura, para a marca aparecer na aba do navegador e no celular.

- **a. Dado** o canal app, **quando** envio o ícone e a imagem de abertura, **então** vejo cada um na moldura de celular da prévia, com aviso se o tamanho ou o formato não servir.
- **b. Dado** o favicon enviado, **quando** abro a prévia web, **então** vejo o favicon na aba simulada.

### F15.6 · Textos e conteúdos

#### H15.15 Página institucional · S

**Cartão.** Como admin do parceiro, quero editar os textos e as imagens da página institucional, para apresentar o meu banco.

**Conversa.** A página em si é do épico Comercial e Institucional (hoje não existe). Aqui só se edita o conteúdo. O botão "Entrar" leva ao login do parceiro (decisão de 12/12: a landing aponta para o login).

- **a. Dado** "Conteúdos > Institucional", **quando** edito título, subtítulo, benefícios, seções e rodapé, **então** vejo a prévia em Claro e Escuro.
- **b. Dado** um limite de caracteres, **quando** passo dele, **então** vejo o contador e o campo bloqueia; só formatação simples (negrito, lista, link), nenhum código.

#### H15.16 Avisos aos clientes · S

**Cartão.** Como admin do parceiro, quero publicar avisos ao cliente final, para comunicar manutenção ou novidade.

- **a. Dado** "Avisos", **quando** crio um aviso (texto, tipo informação ou atenção, início e fim, lugar: login ou portal, canal), **então** vejo a prévia e publico pelo fluxo comum (RN-22).
- **b. Dado** um aviso urgente, **quando** uso "Publicar agora", **então** ele publica depois da prévia, com um clique e sem revisão (RN-26).
- **c. Dado** que o período acabou, **quando** chega a data fim, **então** o aviso sai do ar sozinho.

#### H15.17 Ajuda · S

**Cartão.** Como admin do parceiro, quero organizar a ajuda do meu banco, para o cliente resolver sozinho.

- **a. Dado** "Ajuda", **quando** organizo categorias, perguntas, respostas e canais de suporte, **então** vejo a prévia da Ajuda do portal.

#### H15.18 Textos legais e contatos oficiais · S

**Cartão.** Como admin do parceiro, quero propor os textos legais e os contatos oficiais, para o banco estar em dia, com a Sinergia conferindo.

- **a. Dado** termos de uso, política de privacidade, SAC e ouvidoria, **quando** altero e peço revisão, **então** o pedido exige a aprovação da Sinergia (RN-21, RN-23).
- **b. Dado** uma nova versão publicada, **quando** consulto, **então** vejo "vigente desde" a data e as versões antigas continuam consultáveis pela data.

### F15.7 · Produtos, funcionalidades e canais

#### H15.19 Liberar produtos e funcionalidades por parceiro · S

**Cartão.** Como operador, quero decidir o que cada parceiro enxerga, para vender cada banco com os produtos que ele contratou.

- **a. Dado** "Produtos", **quando** abro, **então** vejo os recursos em árvore (Pix, Cobrança, Cartões, Crédito…) com o estado por canal: Liberado, Cadeado ou Oculto (RN-29, RN-31).
- **b. Dado** um perfil pronto ("Completo" ou "Comercial"), **quando** aplico, **então** ele serve de ponto de partida e posso ajustar item a item.
- **c. Dado** que bloqueio um recurso pai, **quando** salvo, **então** os filhos aparecem bloqueados e sou avisado (RN-28).
- **d. Dado** qualquer mudança aqui, **quando** peço revisão, **então** ela é tratada como sensível e vai para aprovação (RN-21).

#### H15.20 O parceiro oculta o que não quer mostrar · S

**Cartão.** Como admin do parceiro, quero esconder uma funcionalidade que não uso, para o meu cliente ver só o que importa.

- **a. Dado** "Produtos", **quando** abro, **então** vejo o que a Sinergia liberou e posso ocultar; não consigo liberar nada além (RN-29).

#### H15.21 Canais web e app · S

**Cartão.** Como operador, quero ligar os canais do parceiro, para preparar o app antes de ele existir.

- **a. Dado** o canal App, **quando** o ligo antes de o app existir, **então** ele fica "Em preparação": posso configurar marca e produtos do app, e a publicação do app só abre quando o app existir (RN-31).

### F15.8 · Domínio e subdomínio

#### H15.22 Subdomínio do parceiro · M

**Cartão.** Como operador, quero definir o endereço do parceiro, para cada banco ter a sua porta de entrada.

- **a. Dado** o campo de subdomínio, **quando** digito "aurora", **então** vejo o endereço final de exemplo e, na hora, se está livre, ocupado ou reservado (RN-32).
- **b. Dado** um subdomínio publicado, **quando** quero trocá-lo, **então** a troca é tratada como sensível e o endereço antigo redireciona por 90 dias (RN-33).

#### H15.23 Domínio próprio · C

**Cartão.** Como admin do parceiro, quero usar o domínio do meu banco, para o cliente nunca ver o da Sinergia.

- **a. Dado** um domínio próprio, **quando** o informo, **então** recebo as instruções de DNS e vejo o status: Aguardando, Validado ou Com erro (RN-34).
- **b. Dado** um erro na validação, **quando** olho o portal, **então** o subdomínio continua no ar.

### F15.9 · Rascunho e pré-visualização

#### H15.24 Trabalhar num rascunho · M

**Cartão.** Como operador ou admin, quero editar sem medo de afetar o que está no ar, para testar até acertar.

- **a. Dado** que edito, **quando** passa um instante, **então** salva sozinho, vejo "Rascunho · editado por X às Y" e o publicado não muda (RN-11, RN-12).
- **b. Dado** dois editores no mesmo rascunho, **quando** o segundo salva, **então** recebe o aviso "X alterou este rascunho" e escolhe recarregar (RN-11).
- **c. Dado** "Descartar rascunho", **quando** confirmo, **então** volto ao publicado e o descarte fica na auditoria.

#### H15.25 Pré-visualizar web e app, Claro e Escuro · M

**Cartão.** Como operador ou admin, quero ver como o banco vai ficar na web e no app, nos dois temas, para só publicar o que conferi.

- **a. Dado** o rascunho, **quando** abro a Prévia, **então** escolho o canal (web desktop, web tablet ou app), o tema (Claro ou Escuro) e a tela (login, início, Pix, institucional ou aviso) e vejo o rascunho com dados fictícios (RN-17, RN-18).
- **b. Dado** que quero comparar, **quando** ativo "Publicado × Rascunho", **então** vejo os dois lado a lado.
- **c. Dado** "Link de prévia", **quando** copio e abro, **então** ele só abre com login e acesso ao parceiro (RN-20).

#### H15.26 Verificação antes de enviar · M

**Cartão.** Como operador ou admin, quero que o sistema aponte o que está errado antes da revisão, para não perder tempo com devolução.

- **a. Dado** um logo obrigatório faltando ou uma imagem fora do padrão, **quando** peço revisão, **então** o pedido é recusado com a lista do que corrigir e um atalho para cada campo (RN-19).
- **b. Dado** um contraste ajustado ou um texto longo, **quando** peço revisão, **então** vejo aviso, mas posso seguir.

### F15.10 · Revisão, aprovação e publicação

#### H15.27 Pedir revisão · M

**Cartão.** Como operador ou admin, quero pedir a revisão com uma nota, para quem aprova entender o que mudou e por quê.

- **a. Dado** um rascunho verificado, **quando** peço revisão, **então** escrevo a nota de mudança (obrigatória) e vejo quais itens são sensíveis e quem vai aprovar (RN-13, RN-21).
- **b. Dado** só itens comuns e permissão de publicar, **quando** abro a prévia, **então** posso publicar direto, sem revisão (RN-22).

#### H15.28 Aprovar ou rejeitar · M

**Cartão.** Como aprovador, quero ver o antes e o depois e decidir, para só entrar no ar o que está certo.

- **a. Dado** um pedido de revisão, **quando** abro, **então** vejo o que mudou (antes × depois) e a prévia, e posso aprovar ou rejeitar (RN-23).
- **b. Dado** que fui eu quem pediu, **quando** abro, **então** o botão Aprovar fica desabilitado com o motivo (RN-23).
- **c. Dado** que rejeito, **quando** confirmo, **então** o comentário é obrigatório e o rascunho volta ao autor; se alguém editar depois de aprovado, a aprovação cai (RN-25).

#### H15.29 Publicar · M

**Cartão.** Como quem tem permissão, quero publicar, para a mudança chegar ao cliente.

- **a. Dado** um rascunho aprovado (ou só com itens comuns), **quando** clico em "Publicar" e confirmo o nome do parceiro e a nota, **então** nasce a versão vN, ela vira a ativa e vejo "Publicado" com o horário (RN-13, RN-14).
- **b. Dado** a publicação feita, **quando** olho o portal e o app, **então** a mudança aparece em até 1 minuto e quem está logado não é derrubado (RN-16).
- **c. Dado** um item sensível sem aprovação, **quando** abro Publicar, **então** o botão fica desabilitado com o motivo (RN-24).

#### H15.30 Agendar a publicação · S (fase 2)

**Cartão.** Como quem publica, quero escolher dia e hora, para lançar uma campanha no momento certo.

- **a. Dado** um rascunho aprovado, **quando** escolho data e hora (fuso de Brasília), **então** ele fica "Agendado" e posso cancelar até 5 minutos antes.
- **b. Dado** que a aprovação caiu, **quando** isso acontece, **então** o agendamento é cancelado e quem agendou é avisado (RN-27).

### F15.11 · Versões, histórico e desfazer

#### H15.31 Histórico e comparação · M

**Cartão.** Como operador ou admin, quero ver todas as versões e compará-las, para saber o que mudou e quem aprovou.

- **a. Dado** "Publicações > Histórico", **quando** abro, **então** vejo v1, v2… com data, quem editou, quem pediu, quem aprovou, a nota e a marca "Ativa" (RN-13).
- **b. Dado** duas versões, **quando** comparo, **então** vejo antes × depois por área (marca, textos, produtos, domínio) e a prévia de cada uma.

#### H15.32 Desfazer · M

**Cartão.** Como operador ou admin, quero voltar a uma versão anterior, para corrigir rápido um erro que foi ao ar.

- **a. Dado** uma versão anterior, **quando** uso "Restaurar como rascunho", **então** nasce um rascunho com o conteúdo daquela versão, que segue o fluxo normal.
- **b. Dado** um operador da Sinergia numa emergência, **quando** uso "Voltar para esta versão" com justificativa, **então** a versão ativa muda na hora e o evento "revertida" aparece no histórico e na auditoria (RN-14).
- **c. Dado** qualquer desfazer, **quando** olho o histórico, **então** nenhuma versão foi apagada.

### F15.12 · Equipe, permissões e auditoria

#### H15.33 Convidar e gerir usuários · M

**Cartão.** Como admin do parceiro, quero convidar e remover pessoas da minha equipe, para controlar quem mexe na marca.

- **a. Dado** o admin do parceiro, **quando** convido por e-mail com um perfil, **então** o convite vale por 7 dias e só dá acesso ao meu parceiro (RN-09).
- **b. Dado** o último administrador, **quando** tento removê-lo ou rebaixá-lo, **então** o sistema recusa e mostra o motivo.
- **c. Dado** "Perfis", **quando** abro, **então** vejo a matriz do que cada perfil pode, só leitura.

#### H15.34 Consultar a auditoria · M

**Cartão.** Como operador, admin ou consulta, quero ver quem fez o quê e quando, para prestar contas e achar a origem de um problema.

- **a. Dado** "Auditoria", **quando** filtro por período, pessoa, ação e (para a Sinergia) parceiro, **então** vejo a lista do mais recente ao mais antigo, com o detalhe antes × depois (RN-47).
- **b. Dado** que sou do parceiro, **quando** abro a auditoria, **então** vejo só a do meu parceiro (RN-48).
- **c. Dado** que exporto, **quando** o arquivo sai, **então** a exportação também fica registrada (RN-48).

### F15.13 · Privacidade (LGPD) do pedido e do pacote

#### H15.35 Proteger o pedido · M

**Cartão.** Como Sinergia, quero tratar os dados do pedido com o mínimo necessário e com acesso controlado, para cumprir a LGPD.

- **a. Dado** um pacote com dado pessoal, **quando** alguém o abre, baixa ou importa, **então** a auditoria registra quem fez (RN-54).
- **b. Dado** o e-mail do pedido, **quando** leio o corpo, **então** vejo só o nome da empresa e o número do pedido (RN-53).
- **c. Dado** um pacote, **quando** examino o conteúdo, **então** não há senha, documento ou dado de cliente final (RN-49).

#### H15.36 Prazo e direitos do titular · M

**Cartão.** Como Sinergia, quero eliminar pedidos no prazo e atender o titular que pedir, para não guardar dado sem finalidade.

- **a. Dado** um pedido que não virou parceiro, **quando** completa 12 meses, **então** ele é eliminado ou anonimizado; antes disso o operador vê "vence em …" (RN-51).
- **b. Dado** o pedido de uma pessoa (acesso, correção ou eliminação), **quando** o operador busca pelo e-mail, **então** localiza, exporta, corrige ou elimina o pedido, com registro (RN-52).
- **c. Dado** um consentimento revogado, **quando** o operador registra, **então** o contato comercial cessa e a revogação fica guardada (RN-50).

## Prioridade e fases

Critério: **valor** para vender e operar o banco, **risco** se faltar, **dependência** de outras peças e **esforço** estimado (A alto, M médio, B baixo).

| Feature | Valor | Risco se faltar                                      | Depende de                                             | Esforço | Fase                       |
| ------- | ----- | ---------------------------------------------------- | ------------------------------------------------------ | ------- | -------------------------- |
| F15.3   | A     | Sem pacote não há onboarding digital                 | Formulário do E13; caixa simulada                      | M       | 1a                         |
| F15.4   | A     | Sem importação o pacote não serve                    | F15.3; core com a entidade parceiro; API da Retaguarda | A       | 1a                         |
| F15.2   | A     | Sem cadastro não há ID                               | Core com a entidade parceiro                           | M       | 1a                         |
| F15.13  | A     | Risco de LGPD já no primeiro pedido real             | F15.3 e F15.4                                          | M       | 1a                         |
| F15.1   | A     | Sem acesso seguro não há console                     | Login e segundo fator do console; perfis               | A       | 1b                         |
| F15.5   | A     | É o motivo de existir o console                      | Editor e prévias em pacotes compartilhados             | A       | 1b                         |
| F15.9   | A     | Sem prévia, a publicação é às cegas                  | F15.5                                                  | A       | 1b                         |
| F15.10  | A     | Sem revisão não há controle                          | F15.9; perfis                                          | M       | 1b                         |
| F15.11  | A     | Sem versões não há desfazer                          | F15.10                                                 | M       | 1b                         |
| F15.12  | A     | Sem auditoria o banco não passa em revisão           | F15.1                                                  | M       | 1b (convite completo na 2) |
| F15.8   | A     | Sem subdomínio o parceiro não tem endereço           | IB resolver o parceiro pelo endereço                   | M       | 1b (próprio: 3)            |
| F15.7   | M     | Sem isso toda a marca branca mostra o mesmo catálogo | F15.10; BFF barrar recurso bloqueado                   | A       | 2                          |
| F15.6   | M     | O parceiro fica sem conteúdo próprio                 | Página institucional do parceiro                       | M       | 2                          |

**Fases:**

- **Fase 1a · O pedido vira parceiro.** Formulário com consentimentos, pacote, caixa simulada, importação, parceiro criado no core com ID, marca como rascunho no CMS, privacidade do pedido. Já dá uma demonstração ponta a ponta.
- **Fase 1b · A marca vai ao ar.** Console com acesso seguro, marca, prévia web e app em Claro e Escuro, revisão, publicação, versões, desfazer, subdomínio e auditoria.
- **Fase 2.** Textos e conteúdos, produtos e canais por parceiro, favicon e ícone do app, agendamento, equipe completa e encerramento de parceiro.
- **Fase 3.** Domínio próprio, e-mail real em produção, visões de comparação entre parceiros.

Próximos passos: o **design** prototipa o console (a navegação recomendada) e a caixa simulada; depois os POs escrevem as histórias detalhadas de cada parte (o PO de Plataforma está em espera e precisa ser ativado para as features dele) e o PM valida antes do desenvolvimento.

## Dependências, riscos e fora do escopo

**Dependências**

- **Core:** a entidade parceiro, o ID e a hierarquia parceiro → empresa → conta (hoje não existem; é a base do E14).
- **Retaguarda e BFF da retaguarda:** API para criar e manter parceiro e para importar o pacote.
- **CMS:** hoje guarda um arquivo local e não tem parceiro, versões, usuários nem auditoria. Persistência e modelo são do SDD.
- **Editor e prévias** hoje dentro do Comercial: precisam ir para os pacotes compartilhados.
- **IB e BFF:** resolver o parceiro pelo subdomínio e buscar a marca e os produtos publicados dele.
- **Caixa de e-mail simulada:** ferramenta a escolher no SDD; nada é instalado sem cartão.
- **App de celular:** a prévia usa uma moldura enquanto o app não existir.

**Riscos**

| Risco                                    | Como reduzimos                                                                        |
| ---------------------------------------- | ------------------------------------------------------------------------------------- |
| Editar ou publicar no parceiro errado    | Barra fixa com o parceiro; confirmação com o nome (RN-06)                             |
| Prévia diferente do que vai ao ar        | Mesma lógica de desenho (RN-17)                                                       |
| Pacote falso ou alterado                 | Resumo, validação e rascunho que nunca publica; assinatura em produção (RN-37, RN-42) |
| Dado pessoal solto em e-mail             | Minimização, link com validade em produção, acesso registrado (RN-53, RN-54)          |
| Subdomínio que imita outro banco (golpe) | Aprovação, lista de reservados e conferência do operador (RN-32)                      |
| Aprovação burlada por chamada direta     | Regra no servidor (RN-24)                                                             |
| O escopo crescer sem fim                 | Fases com corte claro                                                                 |

**Fora do escopo do E15:** telas (são do design); código; modelo técnico; limites, tarifas e regras de dinheiro; usuários e perfis das empresas dos parceiros (E12 e E14); notificações push e modelos de e-mail; traduções; cobrança do parceiro pela Sinergia; análises de uso; verificação cadastral do parceiro (processo da Retaguarda, **verificar** enquadramento e a Circular BCB 3.978/2020).

**A verificar antes da produção:** enquadramento regulatório do parceiro (instituição autorizada, correspondente ou outra) e suas obrigações; guarda mínima da auditoria; textos de consentimento e política de privacidade; prazo de resposta ao titular; transferência internacional; status da alteração da Resolução CMN 4.893.

## Dúvidas em aberto

D1 a D5 estão **decididas** (seção "Decisões do Tide", 18/12/2026; registro em [02-decisoes.md](../../02-decisoes.md)). Em aberto:

| #   | Ponto                                                                                                                                                           | Origem                                                 |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| A1  | **Onde se configura o workflow** (quem aprova cada tipo de mudança): em Parametrizações? (proposta do PM: sim.)                                                 | Handoff, seção 5 item 6, o que a resposta f não fechou |
| A2  | O **aviso urgente** (RN-26) continua publicando sem revisão, ou também passa pelo diretor comercial?                                                            | Levantado pelo PM ao aplicar a D2                      |
| A3  | Com o parceiro fora do CMS (D4), **quem edita Institucional, Ajuda e textos legais** do parceiro: só o gerente comercial? E o parceiro só pede por outro canal? | Levantado pelo PM ao aplicar a D4                      |
| A4  | **Quais mudanças do dia a dia** vão ao workflow: toda troca (leitura literal da fala do Tide) ou há mudanças de rotina isentas?                                 | Levantado pelo PM ao aplicar a D2                      |

Regras de negócio que ainda são **proposta do PM** (não foram ditas pelo Tide): sessão de 15 minutos, bloqueio após 5 senhas erradas, guarda da auditoria de 5 anos (**verificar**), eliminação do pedido em 12 meses, e os demais números das RN.

## Como o Tide confere este épico

- **a. Dado** o E15, **quando** o Tide lê "Decisões do Tide", **então** vê D1 a D5, o workflow e o cadastro único como decididos, cada um com a origem (Tide, aceito ou proposta).
- **a2. Dado** o E15, **quando** o Tide lê "Em um minuto", "O que se configura" e "Fluxo editorial", **então** entende quem usa, o que se configura e o caminho rascunho → pré-visualização → publicação, lendo com as trocas listadas em "Decisões do Tide".
- **b. Dado** a seção "Navegação da tela", **quando** compara as opções A, B e C, **então** cada uma tem prós e contras, há a tabela de comparação e a recomendação (A com o assistente C na primeira vez).
- **c. Dado** qualquer prática de mercado ou norma citada, **quando** o Tide confere, **então** encontra a fonte com o link e a data da consulta (18/12/2026) nas tabelas "O que o mercado faz" e "Normas consultadas"; o que não foi confirmado está marcado **verificar**.
