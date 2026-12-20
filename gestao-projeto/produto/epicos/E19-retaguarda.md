# E19 · Retaguarda

**Canal retaguarda web · Tamanho G · PO: PM · Situação: em refinamento (hoje só Contas e Boletos em `apps/retaguarda`; telas de Onboarding, Ficha, Download, Logs, Parametrizações, Solicitações e Ajuda em prévia) · Escrito pelo PM em 18/12/2026**

Padrão de escrita: [backlog/README.md](../backlog/README.md). Visão geral: [índice](../backlog/indice.md).

## Objetivo

A retaguarda é a ferramenta **da Sinergia** para operar a plataforma: abrir parceiros, empresas e contas, cuidar dos usuários, ver o que está parado, investigar e provar o que aconteceu. Na primeira entrega **só a Sinergia opera** (Q14.7, Tide); a retaguarda do parceiro será um **recorte** dela depois (X10), por isso todo filtro e coluna já nasce com **parceiro**.

Fonte das decisões: o arquivo `handoff-retaguarda-E14-E15.md` (jornadas da retaguarda e decisões do Tide de 18/12/2026; cópia de leitura fora do repositório, citada abaixo como "handoff"), [E14](E14-acessos-e-multitenant.md) e [E15](E15-cms-administracao.md). **Onde uma tela está marcada "prévia", valem as regras, não o desenho** (decisão do Tide).

## O que já existe e o que este épico cobre

| Já existe (`apps/retaguarda`)                               | Onde fica neste épico        |
| ----------------------------------------------------------- | ---------------------------- |
| Aba Contas: consultar e ajustar saldo                       | H19.6                        |
| Aba Boletos: compensar boletos em aberto                    | H19.7                        |
| Cadastro de parceiros, empresas, usuários, operadores, logs | **não existe**; é este épico |

**Não duplicar:** o cadastro do parceiro, a empresa e a conta, e a importação do pacote do Comercial já têm histórias nos épicos de origem e **seguem lá**: **H14.1, H14.2, H14.3** (E14) e **H15.4 a H15.6, H15.10 a H15.12, H15.35 e H15.36** (E15). O índice mostra essas histórias também na feature F19.8, só para quem lê a retaguarda inteira.

## Telas e identidade

- Tema **sempre claro** (X6, Tide). Moldura comum: topo com nome da empresa do operador, tempo de sessão, IP, e-mail, sino e avatar; **abas de trabalho** como de navegador; menu lateral de 10 itens: Dashboard, Onboarding, Ficha cadastral, Gestão de contas, Usuários, Download, Logs, Parametrizações, Solicitações Gerais, Ajuda.
- O logo e o nome mostrados nos protótipos antigos **não são usados**: a identidade é a da Sinergia.

## Features

| #      | Feature                                | Histórias                                                |
| ------ | -------------------------------------- | -------------------------------------------------------- |
| F19.1  | Entrar e navegar                       | H19.1                                                    |
| F19.2  | Dashboard                              | H19.2                                                    |
| F19.3  | Onboarding de empresa e conta          | H19.3                                                    |
| F19.4  | Ficha cadastral                        | H19.4                                                    |
| F19.5  | Gestão de contas                       | H19.5                                                    |
| F19.6  | Operações de conta (existentes)        | H19.6, H19.7                                             |
| F19.7  | Usuários e acessos                     | H19.8, H19.9                                             |
| F19.8  | Parametrizações e cadastro do parceiro | H19.10 (e H14.1 a H14.3, H15.4 a H15.6, H15.10 a H15.12) |
| F19.9  | Painel de publicação dos apps          | H19.11                                                   |
| F19.10 | Download                               | H19.12                                                   |
| F19.11 | Logs e auditoria                       | H19.13                                                   |
| F19.12 | Solicitações gerais                    | H19.14                                                   |
| F19.13 | Ajuda                                  | H19.15                                                   |

## Regras de negócio do épico

- **RN-19.1** Só a Sinergia opera a retaguarda na primeira entrega; a do parceiro será um recorte, com filtro por parceiro em tudo. Fonte: Tide, Q14.7 e X10.
- **RN-19.2** Tema sempre claro. Fonte: Tide, X6.
- **RN-19.3** A Sinergia tem acesso total aos dados dos clientes, com **motivo obrigatório** antes de abrir o dado de cliente e **log** de todo acesso; pode editar permissões no lugar do Master, com log. Fonte: Tide, Q14.6 e respostas c e d (18/12/2026). Se o parceiro vê esse log: **[aberto]**.
- **RN-19.4** Todo botão respeita a permissão do operador: ver pede Visualizar; editar, editar em lote e excluir pedem Incluir, alterar e excluir; aprovar mudança pede Aprovar. Fonte: proposta do PM, coerente com RN-39 do E14.
- **RN-19.5** Mudança sensível (alçada, tarifa, parceiro novo, suspensão) passa pelo **workflow de aprovação** configurável (X9, D2). Fonte: Tide.
- **RN-19.6** Nenhum registro de log se edita ou apaga; guarda mínima **verificar** (E15, RN-47). Fonte: RN-25 do E14.
- **RN-19.7** A retaguarda não guarda nem exibe senha ou token de ninguém. Fonte: proposta do PM; LGPD art. 6º, necessidade (consulta do E15, 18/12/2026).

## Histórias

### F19.1 · Entrar e navegar

#### H19.1 Entrar na retaguarda e trabalhar em abas

**Cartão.** Como operador da Sinergia, quero entrar na retaguarda e abrir várias áreas em abas, para trabalhar em mais de um cliente sem perder o lugar.

**Conversa.**

- SDD: **SDD de BFF da retaguarda** (a escrever pelo arquiteto) e **SDD-02** (permissão do operador).
- **RN-19.8** O operador entra com senha e segundo fator; sessão parada expira. Tempos: proposta do PM (15 minutos, como no CMS, E15 RN-07).
- **RN-19.9** O menu mostra só as áreas em que o operador tem Visualizar. Fonte: RN-19.4.
- **RN-19.10** O topo mostra o tempo de sessão, o IP e o e-mail do operador. Fonte: protótipo do Tide (handoff, seção 4).

**Confirmação.**

- **a. Dado** um operador com acesso, **quando** entro, **então** vejo o Dashboard e o menu com as áreas que posso ver, em tema claro. (RN-19.2, RN-19.9)
- **b. Dado** que abri Gestão de contas e Usuários, **quando** clico em "+" e escolho outra área, **então** ela abre numa aba nova e as anteriores continuam como estavam. (handoff, moldura comum)
- **c. Dado** um operador sem acesso a Logs, **quando** olho o menu, **então** Logs não aparece e a rota é bloqueada. (RN-19.9)
- **d. Dado** que fiquei parado além do tempo, **quando** volto, **então** o login é pedido e o que eu digitava está salvo. (RN-19.8)

### F19.2 · Dashboard

#### H19.2 Ver o tamanho da operação e o que está parado

**Cartão.** Como operador da Sinergia, quero ver ao entrar quantas contas existem e o que espera por alguém, para saber onde agir primeiro.

**Conversa.**

- SDD: **SDD-00** (contagens do core) e SDD do BFF da retaguarda.
- **RN-19.11** Cartões: contas ativas, fichas cadastrais, operadores bloqueados, solicitações pendentes (Favorecidos, Limites, Tarifa de manutenção) e métricas. Cada cartão abre a área **já filtrada**. Fonte: protótipo do Tide (handoff, 4.1).
- **RN-19.12** Há um filtro de parceiro ("Todos" ou um); os cartões recalculam. Fonte: proposta do PM, coerente com Q14.6 (dashboard por parceiro) e Q14.7.
- **RN-19.13** Cartão de área sem Visualizar não aparece. Fonte: RN-19.4.
- **[aberto]** Quais métricas ficam e de onde vêm; se entra o gráfico de movimentação por dia por parceiro (citado pelo Tide).

**Confirmação.**

- **a. Dado** o Dashboard, **quando** escolho o parceiro Aurora no filtro, **então** todos os cartões mostram só números do Aurora. (RN-19.12)
- **b. Dado** o cartão "Operadores bloqueados", **quando** clico, **então** abre Usuários com o filtro "bloqueados" já aplicado, numa aba nova. (RN-19.11)
- **c. Dado** um operador sem acesso a Ficha cadastral, **quando** abro o Dashboard, **então** o cartão de fichas não aparece. (RN-19.13)

### F19.3 · Onboarding de empresa e conta

#### H19.3 Abrir a empresa, a conta e os usuários iniciais de um parceiro

**Cartão.** Como operador da Sinergia, quero abrir uma empresa, as contas dela e o Master de cada conta dentro de um parceiro ativo, para o cliente do parceiro entrar no banco. Posso **salvar a proposta incompleta**, mas a conta só movimenta dinheiro de verdade depois das validações da empresa e dos poderes de um Master (Ajuste 01, cartão P101-PO-AJUSTE-01-ATIVACAO-CONTA).

**Conversa.**

- SDD: **SDD-01** (empresa, conta, vínculo; R-35 a R-37), **SDD-03** (situação da conta; C-33 a C-35) e **SDD-00** (conta). Complementa a **H14.2** (E14).
- **Decisão do Tide (19/12/2026), Ajuste 01:** na v1 a Sinergia administra o fluxo no back-office. A proposta pode ficar incompleta, mas o Core **não libera movimentação real** enquanto não houver (1) as validações aplicáveis da empresa titular concluídas e (2) os poderes de **pelo menos um Master confirmados para aquela conta**. Parceiro ativo e habilitado **não substitui** a validação da empresa.
- Tela em **prévia**: valem as regras. Passos propostos: Parceiro, Empresa, Conta, Usuários e Master, Revisão.
- **RN-19.14** Só parceiro **ativo** aparece no passo 1. Fonte: handoff, 4.2.
- **RN-19.15** A conta não avança sem **ao menos um Master**. Se o CPF já existe, nasce só o vínculo novo, mantendo senha e token. Fonte: Tide, Q14.8 e Q14.5.
- **RN-19.16** Cadastro de cliente PJ exige identificação e qualificação, inclusive de beneficiário final, **antes** de iniciar o relacionamento. Fonte: Circular BCB nº 3.978/2020 (conforme E15, consulta de 18/12/2026): **verificar** o texto consolidado e **se e como se aplica ao parceiro**, que depende do enquadramento regulatório dele.
- **RN-19.39** (Ajuste 01) **Proposta incompleta pode ser salva.** A conta nasce **"Em abertura"**: aparece na retaguarda com o que falta, não aparece como conta utilizável no IB e não aceita nenhum lançamento. Cadastro completo **não é** validação: a empresa nasce com a validação "pendente". Fonte: decisão do Tide, 19/12/2026.
- **RN-19.40** (Ajuste 01) **Condições para movimentar.** A conta só passa a "Ativa" quando as duas condições valem ao mesmo tempo: validação da empresa titular **concluída** e **ao menos um Master com poderes confirmados nesta conta**. Faltando qualquer uma, a retaguarda vê a pendência e a conta continua sem movimentar. Master com poderes confirmados em outra conta, empresa ou parceiro **não vale** aqui (a pessoa é reaproveitada, os poderes não). A validação é da empresa **dentro daquele parceiro**: o mesmo CNPJ em outro parceiro não aproveita. Fonte: decisão do Tide, 19/12/2026.
- **RN-19.41** (Ajuste 01) **Demonstração não é prova.** Contas e marcações feitas com dados fictícios na demonstração não valem como validação real nem seguem para outro ambiente. Fonte: decisão do Tide, 19/12/2026.
- **RN-19.42** (Ajuste 18, cartão P118-PO-AJUSTE-18-CAMPOS-BASE) **Campos da empresa titular e da conta, por momento.** Quadro completo no SDD-01 (3.3.1) e no SDD-03 (C-36); não cria cadastro paralelo e não coleta dado real.
  - **Para salvar a proposta (rascunho):** CNPJ, razão social, contato autorizado (não precisa ser o Master e **não prova poderes**), empresa titular da conta, modelo da conta e a indicação do Master.
  - **Para a conta ficar "Ativa":** endereço da sede, atividade (de preferência copiada da consulta à Receita, com a data), representantes com identificação e a **referência** da prova dos poderes, finalidade da conta, as referências às validações e os poderes do Master confirmados nesta conta (RN-19.40).
  - **Só quando se aplicar (condicional):** controle e beneficiário final, e dados econômicos (em faixa, com data de referência). **Não são campos de toda empresa.** Quem define quando se aplicam é a dúvida abaixo.
  - **Gerado pelo Core (o operador não declara):** parceiro da empresa e da conta, nome do titular (cópia da razão social), número da conta, situação da conta, situação e validação da empresa (quem marcou e quando) e o **tarifário vigente**, que segue a regra do Core.
  - **Titular e Master:** o **titular é a empresa**. O **Master é um vínculo** de acesso e **não se presume representante legal** (RN-19.44).
  - Fonte: pedido do Tide (Ajuste 18). A natureza de cada item é **regra de produto** até a norma ser confirmada (RN-19.43).
- **RN-19.43** (Ajuste 18) **Regra de produto não é obrigação de norma.** Nenhum item da RN-19.42 aparece como "obrigatório por regulação" enquanto não estiver registrado: **quem provê a conta, o tipo da conta, a norma aplicável (com artigo), a evidência e a data da conferência**. Documento completo (contrato social, procuração, identidade) **não entra** no cadastro, no histórico, no log nem em exemplo: só a referência de onde a prova está. O CNPJ aceita o formato só com números e o com letras e números (a Receita Federal gerou o primeiro em julho de 2026); a conta do dígito verificador com letras será **conferida na norma da Receita** antes de implementar (SDD-09, D-14) e o formato antigo não é convertido. Fontes a conferir pelo jurídico: Resolução CMN 4.753/2019 (conta de depósitos), Resolução BCB 96/2021 (conta de pagamento) e a notícia da Receita sobre o CNPJ alfanumérico; **verificar** texto vigente e aplicabilidade, pois ninguém confirmou a norma que vale para este caso.
- **RN-19.44** (Ajuste 18) **Master não é representante legal por presunção.** Confirmar os poderes do Master é conferir que ele consta entre os representantes da empresa, ou que tem procuração destes, com a referência da prova. Sem isso, os poderes ficam "pendentes", mesmo com o Master convidado e com acesso criado. Fonte: pedido do Tide (Ajuste 18) e RN-19.40.
- **[dúvida para o Tide, Ajuste 18] Quem provê a conta e que tipo de conta é** (conta de depósitos, de pagamento ou outro arranjo; SDD-01, D-18). Sem a resposta, nenhum item vira "obrigatório por norma". **Recomendação:** você indica a instituição dona das contas e o tipo; o jurídico confere as normas e devolve cada item como "obrigatório por norma" (trecho e data) ou "regra de produto". Até lá, tudo é regra de produto e a conta não sai da demonstração com dado real.
- **[dúvida para o Tide, Ajuste 18] Onde entram os itens novos da empresa** (endereço, atividade, contato e representantes; SDD-01, D-19). **Recomendação:** colunas novas da empresa, só para a retaguarda; contato basta para salvar; endereço, atividade e representantes com prova são exigidos para a conta ficar "Ativa". Confirma?
- **[dúvida para o Tide, Ajuste 18] Beneficiário final e dados econômicos: quando exigir** (SDD-01, D-20). O pedido diz "quando aplicáveis" e **não manda fechar a regra**. **Recomendação:** não exigir de toda empresa; exigir quando a norma confirmada ou a política de prevenção à lavagem de dinheiro de quem provê a conta pedir, ou quando a avaliação de risco indicar; guardar só a referência e faixas. Quem define a regra: jurídico e conformidade?
- **[dúvida para o Tide, Ajuste 18] Nome do titular e número da conta digitados pelo operador** (SDD-03, D3-17). **Recomendação:** o nome vira cópia automática da razão social e o número é sempre gerado pelo Core; número vindo de banco liquidante entra por integração, com a origem registrada. Confirma?
- **[dúvida para o Tide, Ajuste 18] Finalidade da conta** (SDD-03, D3-18). **Recomendação:** lista curta (recebimentos de clientes, pagamentos a fornecedores, conta de garantia, outra, descrever), facultativa para salvar e exigida para a conta ficar "Ativa". Confirma a lista?
- **[aberto]** Documentos e checagens exigidos (KYC); se a abertura passa pelo workflow de aprovação; o que a conta herda do parceiro (perfil de tarifa, limite de aprovação, modelos de conta).
- **[dúvida para o Tide] O que precisa ser conferido para a empresa ficar validada** (lista de documentos e de verificações; SDD-01, D-14). O pedido manda não fechar, e o enquadramento regulatório do parceiro (RN-19.16) também não está fechado. **Recomendação:** a lista sai de uma conversa do Tide com o jurídico e a conformidade; a retaguarda guarda só "pendente" ou "concluída", com quem marcou e onde está a prova.
- **[dúvida para o Tide] Quem marca a empresa como validada, confirma os poderes do Master e libera a conta** (SDD-01, D-15). **Recomendação:** um operador da Sinergia marca e confirma; um segundo libera a conta, pelo workflow de aprovação, para a mesma pessoa não fazer tudo sozinha.
- **[dúvida para o Tide] Salvar a proposta sem nenhum Master?** (SDD-01, D-16). **Recomendação:** manter o Master obrigatório para gravar a conta (RN-19.15) e tratar validação e poderes como o que fica incompleto.
- **[dúvida para o Tide] Conta que já movimenta e perde a condição** (por exemplo, troca de Master) (SDD-01, D-17). **Recomendação:** continua movimentando, com aviso na retaguarda; a regra vale para a primeira liberação.

**Confirmação.**

- **a. Dado** um parceiro suspenso ou em implantação, **quando** abro o passo 1, **então** ele não aparece na lista. (RN-19.14)
- **b. Dado** uma empresa nova com CNPJ válido, **quando** avanço sem informar um Master, **então** vejo o erro e não consigo seguir. (RN-19.15)
- **c. Dado** um Master com CPF que já é usuário de outro parceiro, **quando** concluo, **então** nasce só o vínculo novo e nenhum dado do outro parceiro aparece. (RN-19.15)
- **d. Dado** a conta salva, **quando** abro Gestão de contas, **então** ela aparece com o parceiro e o Master recebe o convite no endereço do parceiro. (H14.2)
- **e.** (Ajuste 01) **Dado** uma proposta com a validação da empresa pendente e o Master sem poderes confirmados, **quando** salvo, **então** a conta fica "Em abertura", mostra o que falta e não aceita nenhum lançamento. (RN-19.39)
- **f.** (Ajuste 01) **Dado** uma conta "Em abertura" com a validação da empresa pendente, **quando** peço a ativação, **então** vejo "faltam validações" com a pendência e a conta continua sem movimentar. (RN-19.40)
- **g.** (Ajuste 01) **Dado** a empresa validada mas nenhum Master com poderes confirmados nesta conta, **quando** peço a ativação, **então** a recusa aponta os poderes do Master. (RN-19.40)
- **h.** (Ajuste 01) **Dado** o mesmo CNPJ validado em outro parceiro, **quando** cadastro a empresa neste parceiro, **então** a validação nasce pendente e nenhum dado do outro parceiro aparece. (RN-19.40)
- **i.** (Ajuste 01) **Dado** um parceiro ativo e habilitado, **quando** a empresa ainda não foi validada, **então** a conta não movimenta. (RN-19.40)
- **j.** (Ajuste 01) **Dado** uma conta da demonstração marcada com dados fictícios, **quando** a marcação é vista, **então** ela aparece como demonstração e não como validação real. (RN-19.41)
- **k.** (Ajuste 18, cartão P118-PO-AJUSTE-18-CAMPOS-BASE) **Dado** uma proposta com CNPJ, razão social e contato autorizado, **quando** salvo sem endereço, atividade, representantes ou finalidade, **então** a proposta é salva, a conta fica "Em abertura" e a tela lista o que falta para ativar. (RN-19.42)
- **l.** (Ajuste 18) **Dado** uma conta "Em abertura" sem endereço, atividade, representante com prova dos poderes ou finalidade, **quando** peço a ativação, **então** a recusa lista cada item que falta e a situação não muda. (RN-19.42)
- **m.** (Ajuste 18) **Dado** uma empresa sem controle ou beneficiário final e sem dados econômicos, **quando** peço a ativação e nenhuma regra os exige para ela, **então** a ativação não é recusada por isso; quando a regra aplicável os exige, a recusa aponta o item. (RN-19.42; regra de quando se aplica: dúvida acima)
- **n.** (Ajuste 18) **Dado** o Master convidado e com acesso, **quando** a prova dos poderes não está registrada, **então** os poderes aparecem "pendentes" e o Master não é mostrado como representante legal. (RN-19.44)
- **o.** (Ajuste 18) **Dado** o operador abrindo a conta, **quando** vejo os campos de nome do titular, número, situação, validação, parceiro e tarifário vigente, **então** são mostrados sem edição livre (a decisão final de nome e número depende da dúvida D3-17); só as ações da retaguarda com registro mudam esses valores. (RN-19.42)
- **p.** (Ajuste 18) **Dado** um CNPJ só com números ou com letras e números, **quando** informo na empresa, **então** os dois são aceitos com o dígito verificador certo, e o mesmo CNPJ em formato igual em outro parceiro segue como outra empresa. (RN-19.43; RN-02, E14)
- **q.** (Ajuste 18) **Dado** qualquer tela, histórico, log ou exemplo da abertura, **quando** os confiro, **então** não há contrato social, procuração nem documento de identidade completos, só a referência da prova, e nenhum item aparece como "obrigatório por norma" sem a norma, o artigo, a evidência e a data. (RN-19.43)

### F19.4 · Ficha cadastral

#### H19.4 Consultar e manter a ficha da empresa

**Cartão.** Como operador da Sinergia, quero buscar e corrigir os dados da empresa e das pessoas ligadas a ela, com motivo, para manter o cadastro certo e provar cada mudança.

**Conversa.**

- SDD: **SDD-01** (cadastro) e SDD do BFF da retaguarda. Tela em **prévia**.
- **RN-19.3** vale aqui: abrir a ficha de um cliente pede motivo e fica no log.
- **RN-19.17** Toda edição pede **motivo** e grava antes e depois nos Logs. Fonte: handoff, 4.3.
- **[aberto]** Campos e abas; quais mudanças exigem aprovação (por exemplo, representante legal); se a ficha é por CNPJ ou por conta.

**Confirmação.**

- **a. Dado** uma ficha, **quando** a abro, **então** preciso informar o motivo antes de ver os dados, e o acesso aparece nos Logs. (RN-19.3)
- **b. Dado** a edição de um telefone, **quando** salvo sem motivo, **então** o botão não deixa. (RN-19.17)
- **c. Dado** a edição salva, **quando** abro os Logs, **então** vejo quem, quando, o antes e o depois. (RN-19.17)

### F19.5 · Gestão de contas

#### H19.5 Achar contas, selecionar várias e gerir por tema

**Cartão.** Como operador da Sinergia, quero achar contas, selecionar uma ou várias e cuidar delas por tema (limite de aprovação, dados da conta, usuários, tarifário), para resolver em lote o que seria repetitivo.

**Conversa.**

- SDD: **SDD-03** (contas) e SDD do BFF da retaguarda.
- **RN-19.18** A lista tem **coluna e filtro de Parceiro** (X3) e busca por razão social, número, código de cedente e CPF/CNPJ. Fonte: Tide, X3; protótipo.
- **RN-19.19** O **Tarifário** fica dentro de Gestão de contas (X4). Fonte: Tide.
- **RN-19.20** Trocar de tema mantém a seleção; "Editar em lote" fica desabilitado sem seleção. Fonte: protótipo do Tide (handoff, 4.4).
- **RN-19.21** Mudança sensível de alçada ou tarifa vai para o workflow (RN-19.5). A conta define quantas aprovações cada faixa exige e cada usuário tem o seu valor de alçada. Fonte: Tide, Q14.4.
- **[aberto]** Colunas do tema "Boletos registrados"; lista completa de temas; o que "Excluir" faz (encerra ou apaga); quais edições em lote exigem aprovação.

**Confirmação.**

- **a. Dado** várias contas, **quando** filtro por Parceiro e seleciono todas do filtro, **então** o tema que escolho mostra só as contas desse parceiro, com a linha "Visualização referente às N contas selecionadas". (RN-19.18, RN-19.20)
- **b. Dado** a seleção feita, **quando** troco o tema pelo seletor, **então** a seleção continua. (RN-19.20)
- **c. Dado** nenhuma conta selecionada, **quando** olho o tema Limite de aprovação, **então** "Editar em lote" está desabilitado. (RN-19.20)
- **d. Dado** uma mudança de alçada em lote, **quando** confirmo, **então** ela fica pendente de aprovação e só vale depois da última aprovação. (RN-19.21, RN-19.5)

### F19.6 · Operações de conta (existentes)

#### H19.6 Ajustar o saldo de uma conta

**Cartão.** Como operador da Sinergia, quero consultar contas e ajustar saldo na demonstração, para preparar um cenário para o cliente ver.

**Conversa.**

- SDD: **SDD-00** (estorno e ajuste: "o estorno fica só na retaguarda na v1"). Já existe em `apps/retaguarda`.
- **RN-19.22** Todo ajuste vira lançamento em partidas dobradas, com motivo e ator; nunca altera saldo direto. Fonte: SDD-00, seções 3.3 e 9.2.
- **RN-19.23** O ajuste só existe em ambiente de **demonstração**; em produção é substituído por estorno com motivo e aprovação. Fonte: proposta do PM (**[aberto]** ao Tide).

**Confirmação.**

- **a. Dado** uma conta de R$ 1.000,00, **quando** o operador credita R$ 500,00 com motivo, **então** o saldo mostra R$ 1.500,00 e o extrato tem o lançamento de ajuste com o motivo. (RN-19.22)
- **b. Dado** um ajuste sem motivo, **quando** confirmo, **então** o sistema recusa. (RN-19.22)
- **c. Dado** o cliente no IB, **quando** abre o extrato, **então** vê o mesmo lançamento. (RN-19.22)

#### H19.7 Compensar boletos em aberto

**Cartão.** Como operador da Sinergia, quero conferir e compensar os boletos em aberto, para o cliente ver o dinheiro entrar na conta.

**Conversa.**

- SDD: **SDD-00** (lançamento único na conta). Já existe em `apps/retaguarda`. Regras de cobrança: **E8**.
- **RN-19.24** Compensar um boleto gera **um** crédito na conta do beneficiário; compensar de novo não duplica. Fonte: SDD-00, seção 6.2 (idempotência).

**Confirmação.**

- **a. Dado** um boleto em aberto, **quando** o operador o compensa, **então** a conta do beneficiário recebe **um** crédito e o boleto passa a "pago". (RN-19.24)
- **b. Dado** um boleto já compensado, **quando** o operador tenta compensar de novo, **então** nada muda e vê "Já compensado". (RN-19.24)

### F19.7 · Usuários e acessos

#### H19.8 Achar uma pessoa, ver os vínculos e resolver o acesso

**Cartão.** Como operador da Sinergia (suporte), quero achar uma pessoa, ver as contas e parceiros a que ela está ligada e bloquear, reenviar convite ou encerrar sessões, para resolver um problema de acesso na hora.

**Conversa.**

- SDD: **SDD-01** (identidade, sessão) e **SDD-02** (permissão). Telas do IB: **H14.6** a **H14.8**.
- **RN-19.25** "Encerrar todas as sessões" existe na retaguarda e no IB (para o Master). Fonte: Tide, Q14.10 e X8.
- **RN-19.26** A retaguarda mostra a tela de **Permissões** da pessoa por conta, só para conferir. Fonte: Tide, X5.
- **RN-19.27** Reiniciar senha ou token e demais ações de suporte: **[aberto]**.

**Confirmação.**

- **a. Dado** a busca por CPF, **quando** abro a pessoa, **então** vejo os parceiros e contas, o tipo de acesso em cada uma e o último acesso. (RN-19.26)
- **b. Dado** uma pessoa com sessão aberta, **quando** uso "Encerrar todas as sessões", **então** a próxima ação dela, no web e no app, leva ao login, e o ato vai para os Logs. (RN-19.25)
- **c. Dado** um usuário de outro parceiro, **quando** o operador do parceiro A (futuro recorte) o busca, **então** não encontra. (RN-19.1)

#### H19.9 Trocar o Master de uma conta

**Cartão.** Como operador da Sinergia, quero trocar o Master de uma conta a pedido da empresa, para a conta nunca ficar sem administrador.

**Conversa.**

- SDD: **SDD-02** (segregação) e **SDD-01**. Regras do E14: RN-19 (conta sempre com Master) e RN-38 (segregação de funções).
- **RN-19.28** A troca de Master é **só pela Sinergia**, a pedido da empresa; o sistema não deixa a conta sem Master. Fonte: Tide, Q14.8.
- **RN-19.29** O pedido da empresa fica registrado (quem pediu, como foi confirmado). Fonte: proposta do PM.

**Confirmação.**

- **a. Dado** uma conta com um Master, **quando** o operador dá o perfil Master a outra pessoa e cancela o anterior numa só operação, **então** a conta termina com exatamente um Master e o ato vai para os Logs. (RN-19.28)
- **b. Dado** a tentativa de cancelar o único Master sem indicar o novo, **quando** confirmo, **então** o sistema recusa. (RN-19.28)
- **c. Dado** a troca concluída, **quando** o Master antigo entra, **então** ele vê só o mínimo de todos. (RN-19.28)

### F19.8 · Parametrizações e cadastro do parceiro

#### H19.10 Configurar quem aprova cada tipo de mudança

**Cartão.** Como diretor da Sinergia, quero configurar quem aprova cada tipo de mudança, para o workflow valer sem mexer em código.

**Conversa.**

- SDD: **SDD-02** (workflow e segregação) e SDD do BFF da retaguarda. Cadastro do parceiro em si: **H14.1** (E14) e **H15.4** (E15).
- **RN-19.30** O workflow é **configurável por tipo de mudança**, com caixinha por aprovador. Parceiro novo: diretor comercial, diretor operacional e CEO/COO, **em paralelo**. Dia a dia: o gerente comercial faz e o diretor comercial aprova. Reprovação **reabre a mesma solicitação**. Papéis configuráveis. Fonte: Tide, D2 e resposta f (18/12/2026).
- **RN-19.31** Quem pediu nunca aprova a própria mudança. Fonte: RN-38 do E14; proposta de E15 RN-23.
- **[aberto]** Se o próprio workflow é configurado em Parametrizações (proposta do PM: sim; dúvida A1 do E15).

**Confirmação.**

- **a. Dado** um parceiro novo em aprovação, **quando** abro a solicitação, **então** vejo as três caixinhas (diretor comercial, diretor operacional, CEO/COO) e "falta fulano" em cada pendente. (RN-19.30)
- **b. Dado** que dois aprovaram e um reprovou, **quando** a reprovação é registrada, **então** a **mesma** solicitação reabre e volta ao diretor comercial. (RN-19.30)
- **c. Dado** a solicitação criada por mim, **quando** a abro como aprovador, **então** o botão Aprovar não aparece. (RN-19.31)
- **d. Dado** que mudei os papéis de um tipo de mudança, **quando** crio a próxima solicitação, **então** ela usa os papéis novos e as já abertas continuam com os antigos. (RN-19.30)

### F19.9 · Painel de publicação dos apps

#### H19.11 Acompanhar a publicação do app de cada parceiro nas lojas

**Cartão.** Como operador da Sinergia, quero ver a versão do app de cada parceiro em cada loja, com o status e o motivo de rejeição, para agir antes que o cliente do parceiro fique sem app.

**Conversa.**

- SDD: pipeline do app (a escrever pelo arquiteto). Decisão: **X13** e resposta g do E14. Lugar: cartão **"Apps nas lojas"** no Dashboard e aba **"App nas lojas"** no cadastro do parceiro.
- **RN-19.32** Cada versão mostra parceiro, loja, versão, status (em preparo, em revisão, publicada, rejeitada) e, na rejeição, o **motivo**. Rejeição gera alerta no sino. Fonte: Tide, X13 (aceito 18/12/2026).
- **RN-19.33** A aba traz o checklist das contas de desenvolvedor de cada parceiro (uma por loja de aplicativos) e os identificadores do app. Fonte: E14, Q14.12.

**Confirmação.**

- **a. Dado** uma versão rejeitada na loja, **quando** o status chega, **então** o sino alerta o operador e o cartão do Dashboard mostra o parceiro com a rejeição. (RN-19.32)
- **b. Dado** o cadastro do parceiro, **quando** abro a aba "App nas lojas", **então** vejo o checklist e o status de cada versão por loja, com o motivo da rejeição quando houver. (RN-19.32, RN-19.33)

### F19.10 · Download

#### H19.12 Baixar o que a retaguarda gerou

**Cartão.** Como operador da Sinergia, quero uma central dos arquivos que pedi (exportações e relatórios), para baixar quando ficarem prontos.

**Conversa.**

- SDD: SDD do BFF da retaguarda. Tela em **prévia**.
- **RN-19.34** Exportar gera o arquivo em segundo plano, avisa no sino e o arquivo fica na lista com situação (gerando, pronto, expirado) e validade. Baixar fica nos Logs. Fonte: proposta do PM (handoff, 4.6).
- **[aberto]** Validade, formatos (CSV, Excel, PDF) e se entram arquivos bancários.

**Confirmação.**

- **a. Dado** que pedi "Exportar" em Gestão de contas, **quando** o arquivo fica pronto, **então** recebo o aviso no sino e o arquivo aparece em Download como "pronto". (RN-19.34)
- **b. Dado** um arquivo pronto, **quando** baixo, **então** o download vai para os Logs com quem e quando. (RN-19.34, RN-19.6)

### F19.11 · Logs e auditoria

#### H19.13 Auditar quem fez o quê, quando e de onde

**Cartão.** Como operador da Sinergia (compliance), quero filtrar e exportar os registros de tudo o que acontece, para prestar contas a quem pedir.

**Conversa.**

- SDD: **SDD-00**, seção 9 (trilha). Tela em **prévia**.
- **RN-19.35** Registra **todo acesso da Sinergia a dado de cliente, com quem e por quê** (Tide, Q14.6), mais login, encerramento de sessões, mudança de permissão, troca de Master, edição de ficha, ações em lote, aprovações e reprovações do workflow, publicações do CMS e suspensões. Fonte: Tide, Q14.6; lista ampliada é proposta do PM.
- **RN-19.6** vale aqui.
- **[aberto]** Tempo de guarda (**verificar**); se ações dos clientes no IB entram aqui.

**Confirmação.**

- **a. Dado** os Logs, **quando** filtro por parceiro, conta, usuário, área e ação, **então** vejo data e hora, quem, IP, área, ação, antes e depois, e motivo. (RN-19.35)
- **b. Dado** qualquer registro, **quando** procuro editar ou apagar, **então** não existe a ação. (RN-19.6)
- **c. Dado** que exportei os Logs, **quando** abro os Logs, **então** a exportação também está registrada. (RN-19.35)

### F19.12 · Solicitações gerais

#### H19.14 Atender o que o cliente pediu no IB e depende da retaguarda

**Cartão.** Como operador da Sinergia, quero uma fila do que os clientes pediram (aumento de limite, favorecidos, tarifa de manutenção), para responder dentro do prazo.

**Conversa.**

- SDD: **SDD-02** (workflow) e SDD do BFF da retaguarda. Tela em **prévia**.
- **RN-19.36** O pedido do cliente que passa da regra (por exemplo, limite acima do máximo; no IB aparece "Pedido de aumento enviado para análise") entra na fila e soma no Dashboard. Fonte: handoff, 4.9; E12 (H12.1).
- **RN-19.37** Aprovar ou reprovar exige motivo e a permissão Aprovar; o cliente é avisado no IB e a mudança é aplicada e logada. Fonte: proposta do PM.
- **[aberto]** Lista fechada de tipos, prazos e se usa o mesmo workflow da D2.

**Confirmação.**

- **a. Dado** um pedido de aumento de limite no IB, **quando** o operador abre Solicitações, **então** o pedido está na fila com parceiro, conta, data e prazo. (RN-19.36)
- **b. Dado** o pedido aprovado, **quando** o operador confirma com motivo, **então** o limite da conta muda, o cliente vê o aviso no IB e o Log registra o ato. (RN-19.37)
- **c. Dado** um operador sem Aprovar, **quando** abro um pedido, **então** não vejo Aprovar nem Reprovar. (RN-19.4)

### F19.13 · Ajuda

#### H19.15 Achar ajuda para operar a retaguarda

**Cartão.** Como operador da Sinergia, quero buscar respostas sobre cada área da retaguarda, para não depender de quem me treinou.

**Conversa.**

- Tela em **prévia**; mesmo padrão da Ajuda do IB (**H12.9**). A Ajuda do **cliente** é conteúdo do parceiro, editado no CMS, não aqui (D4).
- **RN-19.38** A ajuda é organizada por categoria igual ao menu da retaguarda e tem "Ajudou / Não ajudou". Fonte: proposta do PM.

**Confirmação.**

- **a. Dado** a Ajuda, **quando** busco "troca de Master", **então** vejo a resposta com o termo destacado. (RN-19.38)
- **b. Dado** uma resposta, **quando** marco "Não ajudou", **então** o contato de suporte aparece. (RN-19.38)

## Fora do escopo

Retaguarda do parceiro (recorte futuro, Q14.7); CMS (E15); tarifas como regra de dinheiro (core); cobrança da Sinergia ao parceiro (faturamento da plataforma); entrada com login corporativo (SSO) além do botão para o CMS (D4).

## Perguntas ao Tide

As abertas estão marcadas **[aberto]** em cada história. As que travam mais de uma tela: KYC e documentos do Onboarding (H19.3), tempo de guarda dos Logs (H19.13) e se o parceiro vê o log de acesso da Sinergia (RN-19.3).
