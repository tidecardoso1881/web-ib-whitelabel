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
| F19.5  | Gestão de contas                       | H19.5, H19.16, H19.17                                    |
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
- **Segunda aprovação parametrizável (Ajuste 06, cartão P106-PO-AJUSTE-06-SEGUNDA-APROVACAO; decisão do Tide de 19/12/2026).** A ativação da conta PJ tem dois modos, e o de um operador continua sendo o padrão da v1. SDD: **SDD-08** (3.11, R-22 a R-26, D-15), **SDD-03** (C-36 a C-42) e **SDD-B3** (4.5.2).
  - **RN-19.39** A Sinergia pode exigir **segunda aprovação** para ativar a conta PJ desde a v1. A opção fica na configuração de cada parceiro, é mudada **só na retaguarda da Sinergia**, no contexto do parceiro, por operador autorizado, e **vem desligada**. Não é aprovação de parceiro novo nem de transações do IB. Fonte: decisão do Tide, 19/12/2026.
  - **RN-19.40** **Desligada:** um operador autorizado conclui a ativação, depois das validações. **Ligada:** o primeiro operador autorizado pede a ativação e um **segundo operador autorizado, diferente do primeiro**, aprova; só então a conta é ativada. Usa o workflow de aprovação já previsto (SDD-08), sem segundo motor.
  - **RN-19.41** **Nenhum modo dispensa as validações** (empresa validada e Master com poderes confirmados para a conta, Ajuste 01). Até a ativação a conta fica "em abertura", sem movimentar.
  - **RN-19.42** A solicitação **guarda a política** com que foi aberta (modo e versão da configuração). Mudar a opção depois **não libera** nenhuma solicitação que já aguarda aprovação: ela continua pedindo o segundo operador até ser aprovada, reprovada ou cancelada com motivo.
  - **RN-19.43** Com a opção ligada, a mesma pessoa não aprova duas vezes e ninguém antecipa a ativação por outro caminho. O sistema recusa a aprovação de quem abriu o pedido e a ativação direta enquanto houver pedido aberto.
- **[aberto]** Documentos e checagens exigidos (KYC); o que a conta herda do parceiro (perfil de tarifa, limite de aprovação, modelos de conta). A abertura passa pelo workflow de aprovação **só** no modo de segunda aprovação (RN-19.40).
- **[aberto, dúvida para o Tide] O segundo operador pode ser quem validou a empresa ou confirmou o Master?** A decisão exige só que seja diferente de quem pediu a ativação. **Recomendação:** na v1, exigir apenas isso, e a tela mostra ao segundo operador quem validou e quem confirmou. Se o Tide quiser separar também essas etapas, o sistema passa a recusar a aprovação de quem fez a validação (SDD-08, D-15).
- **[aberto, dúvida para o Tide] O que fazer com os pedidos já abertos quando a opção é desligada?** Pelo pedido, eles não são liberados sozinhos. **Recomendação:** deixá-los seguir até o fim (aprovar, reprovar ou cancelar com motivo), sem anulação automática, e avisar o operador na tela (SDD-08, R-24).
- **RN-19.39** _(P107-PO-AJUSTE-07-TARIFARIO-PADRAO; decisão do Tide em 19/12/2026)_ Ao abrir a conta PJ, ela recebe o **tarifário padrão vigente do parceiro** naquele momento, e o sistema **registra a versão aplicada** (ex.: V1). Fonte: Tide.
- **RN-19.40** Mudar o tarifário padrão do parceiro (publicar V2) **não altera** o tarifário das contas já abertas: elas seguem na versão que receberam. Só as contas abertas **a partir da vigência** da nova versão recebem V2. Fonte: Tide.
- **RN-19.41** Alterar o tarifário de uma conta existente é sempre **ação explícita**, pelo fluxo já previsto de mudança de tarifa (RN-19.5, RN-19.21), com vigência e histórico: fica registrado quem mudou, de qual versão para qual, quando passa a valer e o motivo. Fonte: Tide.
- **RN-19.42** Permissões e alçadas do usuário continuam no **vínculo** dele com a conta; **não** são herdadas com o tarifário. Fonte: Tide.
- **RN-19.43** Esta história não define valores de tarifa nem altera o tarifário de nenhuma conta real. Fonte: Tide.
- **[aberto]** Documentos e checagens exigidos (KYC); se a abertura passa pelo workflow de aprovação; o que a conta herda do parceiro além do tarifário: **limite de aprovação e modelos de conta** (o item tarifário está fechado pelas RN-19.39 a RN-19.43; os demais seguem em aberto e não foram decididos neste ajuste).
- **[dúvida para o Tide]** Se o parceiro ainda não tiver tarifário padrão vigente no dia da abertura, a conta deve ficar sem tarifário (e a abertura seguir) ou a abertura deve ser **barrada** até o parceiro publicar um padrão? **Recomendação:** barrar a abertura com aviso claro, para nenhuma conta nascer sem tarifa registrada.
- **RN-19.39** (ajuste 05, cartão P105-PO-AJUSTE-05-OPERADOR-ATIVACAO; decisão de produto do Tide, 19/12/2026) **Quem registra a ativação na v1.** Na retaguarda da Sinergia, o **mesmo operador**, se estiver autorizado, pode conferir o cadastro e **registrar a ativação** da conta PJ. **Não há segunda aprovação obrigatória** no fluxo padrão da v1. Ao registrar, o sistema guarda **operador, data, decisão e referência às evidências**. Isso **não muda** o workflow de aprovação do parceiro (X9 / SDD-08).
- **RN-19.40** (mesmo ajuste) **Salvar não é ativar.** Cadastro incompleto pode ficar salvo. Com validação aplicável pendente, ou com os poderes do Master não confirmados, a conta **não libera movimentação** (condições do pedido 01 / H19.3, cartão P101-PO-AJUSTE-01-ATIVACAO-CONTA). Estando tudo conferido, o operador autorizado registra a ativação **sem segunda pessoa**.
- **RN-19.41** (mesmo ajuste) Esta é uma decisão de **produto da v1**. **Não** deve ser apresentada como dispensa de exigência que possa se aplicar à operação real (regulatória ou do parceiro). Este texto também **não define documentos obrigatórios**.
- **[aberto]** Documentos e checagens exigidos (KYC); (a RN-19.39 já decidiu que, na v1, a abertura não passa por segunda aprovação, e isso não muda o workflow de aprovação do parceiro); o que a conta herda do parceiro (perfil de tarifa, limite de aprovação, modelos de conta).
- **Dúvida para o Tide (ajuste 05):** (1) Quais documentos e checagens tornam a conferência "completa"? **Recomendação:** o jurídico e o compliance do parceiro definem a lista, e a Sinergia só a configura. (2) Convém ter, desde já, um perfil de operador "autorizado a ativar" separado do operador comum? **Recomendação:** sim, como permissão própria, para saber quem pode registrar. (3) Quando a operação real ou o parceiro exigir segunda pessoa, a segunda aprovação deve ser opcional por parceiro? **Recomendação:** deixar para depois da v1, ligada ao workflow X9 / SDD-08, sem alterá-lo agora.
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
- **RN-19.42** (Ajuste 17, cartão P117-PO-AJUSTE-17-DICIONARIO-EMPRESA-CONTA) **Três registros separados.** A abertura grava a **empresa titular** (CNPJ, razão social, endereço, representantes e poderes, contatos autorizados, referências de validação), a **conta** (empresa e parceiro, modelo movimento ou escrow, parâmetros aplicáveis, agência e número, tarifário e versão, situação, data de abertura) e o **Master inicial** (só a referência à pessoa e ao vínculo; a pessoa não é copiada). O significado, o tipo, a fonte, a obrigatoriedade por etapa (salvar a proposta ou ativar), a validação, quem vê e se pode mudar de cada campo estão no **SDD-01, 3.3.4** (empresa e Master) e no **SDD-03, seção 5** (conta). Conta escrow: os campos do acordo estão no dicionário do Ajuste 08 e não se repetem aqui. Fonte: pedido do Tide (Ajuste 17).
- **RN-19.43** (Ajuste 17) **O que o operador não informa.** Saldo, situação e protocolo não são campos livres do formulário: o saldo nasce 0 e só muda por lançamento; a situação nasce "Em abertura" e só muda pelas RN-19.39 e RN-19.40; o protocolo, quando houver solicitação de aprovação, é gerado pelo sistema. Se vierem no pedido, são recusados. O titular no extrato é cópia da razão social no dia da abertura, e agência e número são gerados pelo sistema (regra de geração: ver dúvida abaixo). Fonte: pedido do Tide (Ajuste 17).
- **RN-19.44** (Ajuste 17) **Conta de demonstração não é a lista de abertura.** O que a tela de contas de hoje mostra (código, agência, número, titular e saldo) descreve uma conta da demonstração que já existe; **não é** a lista de dados para abrir uma conta. Para abrir valem os dicionários citados na RN-19.42. Fonte: pedido do Tide (Ajuste 17).
- **[dúvida para o Tide] Dois contratos para abrir a mesma conta** (Ajuste 17; SDD-01, D-A17.1). Hoje o SDD-01 e o SDD-03 descrevem a abertura de jeitos diferentes (rota, origem do titular, Master no mesmo pedido ou não, nome do erro de número repetido). **Recomendação:** ficar com uma só rota, a da empresa (Master no mesmo pedido), com a entrada montada a partir dos dicionários: sem titular digitado, sem número, sem saldo nem situação. Nada muda no código até a resposta. Confirma?
- **[dúvida para o Tide] Campos exigidos por lei e política de numeração** (Ajuste 17; SDD-01, D-18 a D-20; SDD-03, D3-11 e D3-17, ainda abertas: "agência e número gerados" é só a proposta do dicionário). O pedido manda não decidir quais campos a lei exige nem como agência e número são numerados. **Recomendação:** o jurídico e a conformidade fecham a lista legal junto com a de KYC abaixo, e a numeração segue a regra que o Tide aprovar para cada parceiro.
- **[dúvida para o Tide] O que a conta herda do parceiro** (Ajuste 17; SDD-03, D3-A17.1). **Recomendação:** o que identifica a conta ou foi contratado na abertura (agência, número, perfil e versão de tarifa) fica gravado nela e não muda sozinho; a regra de operação do parceiro (dia da mensalidade, horários, limites gerais) segue o parceiro, salvo valor próprio registrado pela retaguarda. O Tide confirma item por item.
- **[aberto]** Documentos e checagens exigidos (KYC); se a abertura passa pelo workflow de aprovação; o que a conta herda do parceiro (perfil de tarifa, limite de aprovação, modelos de conta).
- **Escrow v1: abrir com modelo fixo** (Ajuste 08 do Tide, 19/12/2026; cartão **P108-PO-AJUSTE-08-ESCROW-ABERTURA**; SDD-03, seção 3.7 e C-47 a C-54; SDD-B3, seção do Onboarding). Na v1, além da conta PJ de movimento, a Sinergia abre no back-office único a **conta escrow básica**: o mesmo Onboarding, com o modelo "Escrow" escolhido e um bloco a mais, o **acordo**. Este ajuste trata **só da abertura**.
- **RN-19.39** O único modelo de acordo é **"Condição única"**: uma operação, um depositante, um beneficiário, um valor, um prazo, **uma** condição e um responsável pela confirmação. Não há editor de regras, nem mais de uma condição, nem modelo criado pela tela. Fonte: Tide, Ajuste 08; SDD-03, C-48.
- **RN-19.40** O acordo é preenchido em **campos próprios**: referência e descrição da operação; nome e CPF ou CNPJ do depositante; nome e CPF ou CNPJ do beneficiário, **identificado já na abertura**; valor em reais; prazo (data); a condição (o fato que precisa acontecer); e o responsável autorizado a confirmar (papel: depositante, beneficiário ou terceiro; nome e CPF). A **observação** é texto livre opcional que **só explica**: não muda regra nenhuma. Fonte: Tide, Ajuste 08; SDD-03, 3.7 e C-48.
- **RN-19.41** A **empresa titular** e o **parceiro** são **distintos**: o CNPJ da empresa titular não pode ser o do parceiro. Fonte: Tide, Ajuste 08; SDD-03, C-47.
- **RN-19.42** **Campos essenciais ausentes impedem concluir a abertura.** Com a conta "Em abertura", o operador pode salvar o acordo incompleto, mas não consegue liberar a conta (nem aprovar a ativação) enquanto faltar campo obrigatório ou o prazo não for **depois de hoje**; a tela lista o que falta, junto com as pendências da conta PJ. A observação não é obrigatória. Fonte: Tide, Ajuste 08; SDD-03, C-50.
- **RN-19.43** O acordo guarda a **versão do modelo** com que foi aberto. Modelo novo ou versão nova **não mudam acordos já abertos**. Enquanto a conta está em abertura, cada correção grava uma **versão nova do acordo**, com motivo e autor, e a anterior fica no histórico. Depois que a conta é liberada, o acordo não muda na v1. Fonte: Tide, Ajuste 08; SDD-03, C-49 e C-51.
- **RN-19.44** A conta escrow passa por **tudo** o que já vale para a conta PJ: validação da empresa e dos poderes do Master, quem libera (um operador ou segunda aprovação, conforme o parceiro) e tarifário padrão com versão. Registrar o acordo **não abre aprovação nova**. Fonte: Tide, Ajuste 08; SDD-03, C-47 e C-52.
- **RN-19.45** Esta história **não define a saída de dinheiro** (depósito, confirmação da condição, liberação ao beneficiário, devolução, fim do prazo), que é dos pedidos 09 e 10 do Tide, **nem libera produção**. Fonte: Tide, Ajuste 08; SDD-03, C-53 e C-54.
- **[aberto, dúvida para o Tide]** (SDD-03, D3-19 a D3-22; cartão P108-PO-AJUSTE-08-ESCROW-ABERTURA). (a) Salvar o acordo incompleto na abertura? **Recomendação:** sim, como na proposta de conta PJ; a falta só impede concluir. (b) Depositante e beneficiário podem ser a mesma pessoa, ou ser o parceiro? **Recomendação:** pessoas diferentes; o parceiro não pode ser nenhum dos dois; a empresa titular pode ser o depositante. Até a resposta, o sistema só confere a RN-19.41. (c) Quem pode ser o responsável pela confirmação? **Recomendação:** uma pessoa com CPF, que pode ser o depositante, o beneficiário ou um terceiro; como ela confirma fica nos pedidos 09 e 10. (d) Uma conta escrow, um acordo? **Recomendação:** sim na v1. (e) O cliente vê o acordo no IB? **Recomendação:** não na v1. (f) Mudar acordo de conta já ativa? **Recomendação:** não na v1; se preciso, solicitação nova com segunda aprovação, decidida com 09 e 10. (g) Enquadramento regulatório do escrow (guarda dinheiro de terceiros). **Recomendação:** confirmar com jurídico e conformidade antes da primeira conta escrow real. (h) Dinheiro do escrow: quem deposita, como a condição é confirmada, para onde vai o valor, o que ocorre no prazo vencido, tarifa. **Recomendação:** decidir nos pedidos 09 e 10, sem mudar acordo aberto.
- **[dúvida para o Tide] O que precisa ser conferido para a empresa ficar validada** (lista de documentos e de verificações; SDD-01, D-14). O pedido manda não fechar, e o enquadramento regulatório do parceiro (RN-19.16) também não está fechado. **Recomendação:** a lista sai de uma conversa do Tide com o jurídico e a conformidade; a retaguarda guarda só "pendente" ou "concluída", com quem marcou e onde está a prova.
- **Documentos na abertura (Ajuste 19, cartão P119-PO-AJUSTE-19-DOCUMENTOS-ENTIDADE).** A validação da empresa e a confirmação dos poderes do Master usam a aba Documentos da H19.4 (RN-19.42 a RN-19.49): documentos da empresa separados dos do representante, prova de poderes distinta da identidade, nada presumido só porque a pessoa é Master. Pendência obrigatória impede a ativação, não o rascunho.
- **[dúvida para o Tide] Quem marca a empresa como validada, confirma os poderes do Master e libera a conta** (SDD-01, D-15). **Recomendação:** um operador da Sinergia marca e confirma; um segundo libera a conta, pelo workflow de aprovação, para a mesma pessoa não fazer tudo sozinha.
- **[dúvida para o Tide] Salvar a proposta sem nenhum Master?** (SDD-01, D-16). **Recomendação:** manter o Master obrigatório para gravar a conta (RN-19.15) e tratar validação e poderes como o que fica incompleto.
- **[dúvida para o Tide] Conta que já movimenta e perde a condição** (por exemplo, troca de Master) (SDD-01, D-17). **Recomendação:** continua movimentando, com aviso na retaguarda; a regra vale para a primeira liberação.

**Confirmação.**

- **a. Dado** um parceiro suspenso ou em implantação, **quando** abro o passo 1, **então** ele não aparece na lista. (RN-19.14)
- **b. Dado** uma empresa nova com CNPJ válido, **quando** avanço sem informar um Master, **então** vejo o erro e não consigo seguir. (RN-19.15)
- **c. Dado** um Master com CPF que já é usuário de outro parceiro, **quando** concluo, **então** nasce só o vínculo novo e nenhum dado do outro parceiro aparece. (RN-19.15)
- **d. Dado** a conta concluída, **quando** abro Gestão de contas, **então** ela aparece com o parceiro, e o Master recebe o convite no endereço do parceiro. (H14.2)
- **e. Dado** a segunda aprovação **desligada** e as validações cumpridas, **quando** um operador autorizado ativa a conta, **então** ela passa a "ativa" sem pedir outra pessoa. (RN-19.40)
- **f. Dado** a opção desligada e uma validação pendente, **quando** o operador tenta ativar, **então** vê o motivo, a conta continua "em abertura" e nada é gravado. (RN-19.41)
- **g. Dado** a opção **ligada**, **quando** o primeiro operador pede a ativação, **então** a conta continua "em abertura" e o pedido espera um segundo operador autorizado. (RN-19.40)
- **h. Dado** a opção ligada, **quando** o mesmo operador tenta aprovar o próprio pedido ou ativar a conta direto, **então** o sistema recusa e a conta não é ativada. (RN-19.43)
- **i. Dado** a opção ligada e um segundo operador autorizado e diferente, **quando** ele aprova, **então** a conta é ativada e o registro mostra quem pediu, quem aprovou e a política aplicada. (RN-19.40, RN-19.42)
- **j. Dado** um pedido que aguarda o segundo operador, **quando** a opção é desligada, **então** o pedido continua aguardando e nada é ativado sozinho. (RN-19.42)
- **k. Dado** um operador sem a permissão de alterar parâmetros do parceiro, **quando** abro a configuração, **então** não consigo ligar nem desligar a opção. (RN-19.39, RN-19.4)
- **e. Dado** o parceiro com tarifário padrão V1 vigente, **quando** abro a conta A, **então** A fica associada a V1 e a versão V1 aparece registrada na conta. (RN-19.39)
- **f. Dado** a conta A em V1 e a publicação de V2 pelo parceiro, **quando** consulto A depois da vigência de V2, **então** A continua em V1, sem nenhuma mudança automática. (RN-19.40)
- **g. Dado** V2 já vigente, **quando** abro a conta B, **então** B recebe V2 e a versão V2 fica registrada. (RN-19.39, RN-19.40)
- **h. Dado** a conta A em V1, **quando** o operador quer passá-la para V2, **então** só consegue pelo fluxo de mudança de tarifa, com vigência, motivo e histórico mostrando V1 → V2 e quem fez. (RN-19.41)
- **i. Dado** um usuário com alçada na conta, **quando** o tarifário da conta é associado ou alterado, **então** as permissões e a alçada dele não mudam. (RN-19.42)
- **e. Dado** o Onboarding com o modelo "Escrow" e o acordo completo (por exemplo, empresa Atlas Logística, depositante Nova Rota Ltda., beneficiário Ateliê Verde Ltda., R$ 50.000,00, condição "entrega do lote 14", responsável Marina Duarte), **quando** envio, **então** a conta nasce "Em abertura" com o acordo na versão 1 do modelo "Condição única". (RN-19.39, RN-19.40, RN-19.43; P108-PO-AJUSTE-08-ESCROW-ABERTURA)
- **f. Dado** o acordo sem prazo (ou sem beneficiário, valor, condição ou responsável), **quando** o operador tenta liberar a conta, **então** a conta continua "Em abertura" e a tela lista o campo que falta. (RN-19.42)
- **g. Dado** um prazo de hoje ou de data passada, **quando** tento liberar, **então** a tela recusa e pede uma data depois de hoje. (RN-19.42)
- **h. Dado** a empresa titular com o CNPJ do próprio parceiro, **quando** envio, **então** a tela recusa e explica que titular e parceiro precisam ser distintos. (RN-19.41)
- **i. Dado** o acordo preenchido só na observação ("entregar até sexta, R$ 10 mil"), **quando** tento liberar, **então** os campos próprios continuam exigidos e a observação não os substitui. (RN-19.40)
- **j. Dado** um acordo em abertura, **quando** corrijo o valor e informo o motivo, **então** nasce a versão 2 do acordo e a versão 1 fica no histórico. (RN-19.43)
- **k. Dado** a conta já liberada, **quando** tento mudar o acordo, **então** a tela recusa: o acordo está fechado. (RN-19.43)
- **l. Dado** um modelo novo publicado depois, **quando** abro um acordo antigo, **então** ele continua na versão com que foi aberto. (RN-19.43)
- **m. Dado** um parceiro com segunda aprovação ligada, **quando** libero uma conta escrow, **então** ela segue o mesmo caminho da conta PJ, sem aprovação extra pelo acordo. (RN-19.44)
- **n. Dado** o operador sem permissão de Onboarding, **quando** tenta abrir uma conta escrow, **então** a opção não aparece. (RN-19.44)
- **o. Dado** uma conta escrow aberta, **quando** procuro depósito, confirmação ou saída do dinheiro, **então** não existem nesta versão. (RN-19.45)
- **p. Dado** o bloco do acordo, **quando** navego pelo teclado ou leitor de tela, **então** cada campo tem rótulo e a lista do que falta é lida como erro. (RN-19.42)
- **e. Dado** um cadastro incompleto, **quando** salvo, **então** ele fica salvo, mas a conta não libera movimentação. (RN-19.40)
- **f. Dado** uma validação aplicável pendente ou os poderes do Master não confirmados, **quando** tento registrar a ativação, **então** o sistema não deixa e mostra o que falta. (RN-19.40)
- **g. Dado** tudo conferido e um operador autorizado, **quando** registro a ativação, **então** ela vale sem segunda pessoa e fica guardado o operador, a data, a decisão e a referência às evidências. (RN-19.39)
- **h. Dado** um operador sem a autorização para ativar, **quando** abro a conta, **então** consigo conferir, mas não vejo a ação de registrar a ativação. (RN-19.39)
- **i. Dado** a tela de ativação, **quando** a leio, **então** não há texto que diga que isso dispensa exigência da operação real. (RN-19.41)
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
- **k.** (Ajuste 17) **Dado** a abertura da Atlas Comércio Ltda. (dados inventados) com razão social, CNPJ, endereço e um contato autorizado, **quando** salvo a proposta, **então** a retaguarda mostra três blocos separados (empresa, conta e Master) e, por etapa, o que falta para ativar. (RN-19.42)
- **l.** (Ajuste 17) **Dado** o formulário de abertura, **quando** o pedido traz saldo, situação ou protocolo, **então** ele é recusado e nada é gravado. (RN-19.43)
- **m.** (Ajuste 17) **Dado** o Master indicado por um CPF que já existe, **quando** salvo, **então** ele aparece como referência à pessoa existente, sem copiar os dados dela, e os poderes aparecem como "a confirmar" para esta conta. (RN-19.42, RN-19.15)
- **n.** (Ajuste 17) **Dado** uma conta aberta, **quando** vejo titular, agência e número, **então** o titular é a razão social do dia da abertura e agência e número foram gerados, sem edição manual. (RN-19.43)
- **o.** (Ajuste 17) **Dado** uma conta escrow, **quando** vejo os campos, **então** os do acordo seguem o dicionário do Ajuste 08, sem repetição neste cadastro. (RN-19.42)
- **p.** (Ajuste 17) **Dado** um usuário da empresa no IB, **quando** vê a conta, **então** o CNPJ aparece mascarado; na retaguarda aparece inteiro (SDD-01 3.3.4). (RN-19.42)

**Exemplo fictício de solicitação (Ajuste 17), distinto da resposta.** A **solicitação** traz só o que o operador informa: parceiro Banco Aurora (inventado); empresa Atlas Comércio Ltda., CNPJ de exemplo, endereço de São Paulo, um contato autorizado (Marina Duarte, e-mail e telefone de exemplo); conta de modelo movimento; Master: Marina Duarte, CPF de exemplo. A **resposta** é outra coisa e traz o que o sistema gera: código da empresa e da conta, titular copiado da razão social, agência e número, perfil de tarifa e versão, situação "Em abertura", data de abertura e saldo 0. O exemplo completo, com campos, está no SDD-B3, 4.5.2.

- **k.** (Ajuste 19, cartão P119-PO-AJUSTE-19-DOCUMENTOS-ENTIDADE) **Dado** uma empresa com documento obrigatório pendente, **quando** salvo a proposta, **então** ela salva em rascunho, mas a validação da empresa e os poderes do Master não podem ser marcados, e a conta segue "Em abertura". (RN-19.49, RN-19.40)

### F19.4 · Ficha cadastral

#### H19.4 Consultar e manter a ficha da empresa

**Cartão.** Como operador da Sinergia, quero buscar e corrigir os dados da empresa e das pessoas ligadas a ela, com motivo, para manter o cadastro certo e provar cada mudança.

**Conversa.**

- SDD: **SDD-01** (cadastro) e SDD do BFF da retaguarda. Tela em **prévia**.
- **RN-19.3** vale aqui: abrir a ficha de um cliente pede motivo e fica no log.
- **RN-19.17** Toda edição pede **motivo** e grava antes e depois nos Logs. Fonte: handoff, 4.3.
- **[aberto]** Campos e abas; quais mudanças exigem aprovação (por exemplo, representante legal); se a ficha é por CNPJ ou por conta.
- **Aba Documentos (Ajuste 19, cartão P119-PO-AJUSTE-19-DOCUMENTOS-ENTIDADE; complementa os Ajustes 16 a 18).** Desenho no SDD-B3, 4.5.3. Vale para a ficha do **parceiro** (H14.1) e da **empresa titular** (H19.3). Só documentação: não anexa dado real e não muda código.
  - **RN-19.42** **Dois grupos separados.** Documentos da **entidade** (ato constitutivo, alterações e atos de designação, conforme o caso) ficam ligados à entidade. Documentos de **cada representante** ficam ligados à pessoa **e** à entidade que ela representa.
  - **RN-19.43** **Identidade não prova poderes.** Cada representante tem **prova de identidade** e **prova de poderes** (ato societário, nomeação ou procuração, conforme o caso). Uma não substitui a outra.
  - **RN-19.44** **Vínculo certo.** A prova de poderes aponta para a entidade e o vínculo de representação, com **vigência e limites** quando houver (por exemplo, só em conjunto, só até um valor). Vale só para aquela entidade: a procuração da empresa A não vale para a B, mesmo com o mesmo CPF.
  - **RN-19.45** **Master não é, por si, representante.** A ficha não presume que todo Master representa a empresa: só conta como representante quem tem prova de poderes conferida para aquela entidade. Sem ela, a confirmação dos poderes do Master (RN-19.40) não é marcada.
  - **RN-19.46** **Sem checklist universal.** Os documentos exigidos dependem do arranjo (tipo de empresa, forma de representação, parceiro ou empresa titular) e da instituição responsável pela conta. A ficha confere contra a lista do arranjo.
  - **RN-19.47** **O que se registra de cada documento:** tipo, referência segura, versão (documento novo vira versão nova; a anterior fica guardada), vigência quando houver, situação de conferência (proposta: pendente, conferido, recusado com motivo ou vencido), responsável e data.
  - **RN-19.48** **Acesso e rastro.** Ver e conferir documento depende do papel do operador. Toda abertura pede motivo e fica nos Logs (quem, quando, qual documento). **Nunca aparecem** arquivo, número completo ou link aberto em logs, exemplos de resposta ou documentação; os exemplos usam dados fictícios e números mascarados.
  - **RN-19.49** **Pendência impede ativar, não salvar.** Com documento obrigatório faltando, recusado ou vencido, a ficha salva como rascunho, mas não se marca a validação da empresa nem a confirmação dos poderes. A conta segue "Em abertura" (RN-19.40) e o parceiro não é ativado (H14.1). A tela mostra o que falta.
- **[dúvida para o Tide] Documentos exigidos por arranjo** (SDD-B3, DR-21). O pedido manda não fazer lista única. **Recomendação:** o Tide fecha a lista com o jurídico e a conformidade, uma por arranjo, guardada como parametrização versionada; a ficha mostra qual versão foi usada na conferência.
- **[dúvida para o Tide] Quem vê e quem confere documento.** **Recomendação:** ver com "Visualizar" da ficha e motivo; conferir com uma permissão própria, dada a poucos operadores.
- **[dúvida para o Tide] Por quanto tempo guardar** os arquivos depois de substituídos ou da conta encerrada. **Recomendação:** seguir o prazo que o jurídico indicar para guarda de cadastro, sem apagar antes disso.

**Confirmação.**

- **a. Dado** uma ficha, **quando** a abro, **então** preciso informar o motivo antes de ver os dados, e o acesso aparece nos Logs. (RN-19.3)
- **b. Dado** a edição de um telefone, **quando** salvo sem motivo, **então** o botão não deixa. (RN-19.17)
- **c. Dado** a edição salva, **quando** abro os Logs, **então** vejo quem, quando, o antes e o depois. (RN-19.17)
- **d.** (Ajuste 19) **Dado** a aba Documentos da empresa Atlas, **quando** a abro, **então** vejo dois grupos separados: documentos da empresa e, por representante (por exemplo, Marina Duarte), identidade e poderes em linhas distintas. (RN-19.42, RN-19.43)
- **e.** (Ajuste 19) **Dado** um representante com identidade conferida e sem prova de poderes, **quando** peço a confirmação dos poderes, **então** ela é recusada apontando a prova de poderes que falta. (RN-19.43, RN-19.45)
- **f.** (Ajuste 19) **Dado** uma procuração conferida para a empresa Atlas, **quando** olho a empresa Nova Rota com a mesma pessoa, **então** a procuração não aparece como prova dela. (RN-19.44)
- **g.** (Ajuste 19) **Dado** um Master sem prova de poderes para a empresa, **quando** vejo a ficha, **então** ele aparece como usuário, não como representante. (RN-19.45)
- **h.** (Ajuste 19) **Dado** dois arranjos diferentes, **quando** abro a ficha de cada um, **então** a lista conferida é a do arranjo, com a versão da lista usada. (RN-19.46)
- **i.** (Ajuste 19) **Dado** um documento conferido, **quando** vejo o registro, **então** aparecem tipo, referência segura, versão, vigência (se houver), situação, responsável e data. Ao subir um novo, a versão anterior continua guardada. (RN-19.47)
- **j.** (Ajuste 19) **Dado** um operador sem a permissão, **quando** tenta abrir ou conferir um documento, **então** o servidor recusa e o botão não aparece. Com a permissão, **quando** abre sem motivo, **então** o botão não deixa; com motivo, o acesso fica nos Logs sem mostrar arquivo nem link aberto. (RN-19.48)
- **k.** (Ajuste 19) **Dado** uma procuração vencida e obrigatória, **quando** salvo a ficha, **então** ela salva como rascunho, mas a validação da empresa e a confirmação dos poderes não podem ser marcadas, e a tela mostra a pendência. (RN-19.49)
- **l.** (Ajuste 19) **Dado** uma ficha sem nenhum documento, **quando** abro a aba, **então** vejo o estado vazio "Nenhum documento registrado" e a lista do que o arranjo exige. A lista de documentos é navegável por teclado e a situação aparece em texto, não só em cor. (RN-19.46)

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

#### H19.16 Registrar o pedido de encerramento de uma conta PJ, mesmo com pendências

_Ajuste 13 do Tide, decisão de 19/12/2026. Cartão de execução: P113-PO-AJUSTE-13-ENCERRAMENTO (regras no SDD-03, seção 3.10, C-79 a C-87)._

**Cartão.** Como operador da Sinergia com permissão de operação financeira, quero registrar que o cliente pediu para encerrar a conta, mesmo que ainda haja saldo, dinheiro retido ou operação sem fim, e ver o que falta resolver, para acompanhar o caso e só encerrar a conta quando nada mais estiver pendente.

**Conversa.**

- SDD: **SDD-03** (contas), seção 3.10, e SDD do BFF da retaguarda. Parte de F19.5 (Gestão de contas).
- **RN-19.46** **Pedir encerramento não é encerrar.** A Sinergia pode **registrar o pedido** com a conta ainda com pendência; o pedido fica **aberto** e a conta continua na situação em que estava (ativa ou bloqueada). Só passa a **encerrada** quando alguém conclui e, conferido tudo de novo naquela hora, nada está pendente. Fonte: Tide, Ajuste 13 (19/12/2026); SDD-03, C-79 e C-81.
- **RN-19.47** **O que impede encerrar** (a regra C-03 de sempre, mais duas): saldo diferente de zero (inclui o dinheiro retido de conta escrow); bloqueio; tarifa pendente; agendamento futuro; **operação financeira em andamento sem resultado final** (por exemplo, um Pix esperando resposta ou uma devolução em análise); e **acordo escrow não liquidado**, só em conta escrow. Pendência impede encerrar, **não impede registrar o pedido**. Fonte: Tide, Ajuste 13; SDD-03, C-03 e C-80.
- **RN-19.48** **O motivo fica visível.** O operador autorizado vê o pedido aberto e, para cada pendência, o que a causa (tarifa, bloqueio, agendamento, operação ou acordo) e os valores, conferidos na hora em que abre a tela. Como todo dado de cliente, pede o motivo de acesso e fica nos Logs (RN-19.3). O cliente não vê o pedido no IB nesta versão. Fonte: Tide, Ajuste 13; SDD-03, C-83.
- **RN-19.49** **Conferir de novo ao concluir.** Ao concluir, o sistema não usa a lista de quando o pedido foi registrado: confere tudo outra vez. Se algo ainda estiver pendente, a conta não muda e o pedido continua aberto. Fonte: Tide, Ajuste 13; SDD-03, C-82.
- **RN-19.50** **Nada é zerado sozinho.** O pedido e a conclusão não fazem estorno, transferência, baixa, isenção de tarifa, liberação de bloqueio, cancelamento de agendamento nem liquidação de acordo escrow. Cada pendência sai pelo seu caminho normal, com as regras e a trilha dele. Fonte: Tide, Ajuste 13; SDD-03, C-84.
- **RN-19.51** **Trilha e histórico preservados.** Registrar, concluir e cancelar ficam nos Logs; o pedido concluído ou cancelado continua legível, com motivo, quem registrou, as pendências do registro e como terminou. Fonte: Tide, Ajuste 13; SDD-03, C-85.
- **RN-19.52** Uma conta tem no máximo **um pedido aberto**. Conta em abertura (a desistência já encerra) e conta já encerrada não aceitam pedido. Fonte: SDD-03, C-79 (proposta do PM).
- **Fora do escopo:** prazos e exigências regulatórias do encerramento; mexer em código.
- **[aberto, dúvida para o Tide]** (SDD-03, D3-26; cartão P113-PO-AJUSTE-13-ENCERRAMENTO). (a) **O pedido aberto muda o que a conta pode fazer (receber, pagar, transferir)?** O pedido manda não decidir aqui. **Recomendação:** não muda; o cliente pode precisar justamente tirar o saldo para conseguir encerrar. Se a Sinergia quiser segurar saídas, usa o bloqueio que já existe, à parte. (b) **Encerrar sem pedido registrado continua possível?** Recomendação: sim, quando nada está pendente. (c) **Cancelar o pedido** (cliente desistiu). Recomendação: o operador cancela com motivo, sem mudar a conta. (d) **Quem registra, conclui e cancela.** Recomendação: papel "operação financeira", sem segunda pessoa para registrar e cancelar; a conclusão segue a regra de aprovação já definida. (e) **Conta escrow com acordo sem dinheiro recebido** é pendência até o acordo ter um fim registrado? Recomendação: sim. (f) **O cliente vê o pedido no IB?** Recomendação: não na v1; a Sinergia avisa pelo atendimento. (g) **Para onde vai o saldo.** Recomendação: o próprio cliente transfere antes da conclusão; se não puder (conta bloqueada por fraude), a Sinergia decide fora do sistema e faz uma saída normal. (h) **Prazos e exigências regulatórias** (prazo para concluir, aviso ao cliente, comunicação ao Banco Central, guarda de documentos). O pedido manda não definir. Recomendação: levantar com o jurídico e a conformidade antes da primeira conta real encerrada por este caminho.

**Confirmação.**

- **a. Dado** a conta da empresa Atlas Logística com saldo de R$ 1.200,00, **quando** o operador registra o pedido com motivo "Cliente encerrou o contrato", **então** o pedido fica aberto, a conta continua ativa e a tela mostra "Saldo: falta zerar". (RN-19.46, RN-19.47)
- **b. Dado** a conta da Nova Rota com bloqueio, tarifa pendente e um Pix esperando resposta, **quando** registro o pedido, **então** ele é aceito e a tela lista as três pendências, cada uma com o item que a causa e o valor. (RN-19.47, RN-19.48)
- **c. Dado** uma conta escrow do Ateliê Verde com acordo ainda não liquidado, **quando** registro o pedido, **então** ele é aceito e a pendência "Acordo escrow não liquidado" aparece; numa conta de movimento essa pendência não existe. (RN-19.47)
- **d. Dado** um pedido aberto, **quando** peço para concluir e ainda há pendência, **então** a conta continua como estava, o pedido continua aberto e vejo o que falta. (RN-19.49)
- **e. Dado** um pedido registrado com saldo, **quando** o saldo é zerado pelo caminho normal e peço para concluir, **então** o sistema confere de novo e, sem nenhuma pendência, a conta fica encerrada e o pedido, concluído. (RN-19.49)
- **f. Dado** um pedido aberto, **quando** olho extrato e saldo, **então** não houve estorno, transferência, baixa nem lançamento por causa do pedido. (RN-19.50)
- **g. Dado** um pedido concluído ou cancelado, **quando** abro os Logs, **então** vejo quem registrou, o motivo, as pendências do registro e como terminou. (RN-19.51)
- **h. Dado** um pedido já aberto, **quando** tento registrar outro, **então** a tela recusa e leva ao pedido aberto; **dado** uma conta já encerrada, **então** a tela não oferece o pedido. (RN-19.52)
- **i. Dado** um operador sem permissão de operação financeira, **quando** abre a conta, **então** não vê o botão de pedir encerramento. Sem pedido na conta, a tela diz "Esta conta não tem pedido de encerramento." (RN-19.4)
- **j. Dado** a tela do pedido, **quando** navego só pelo teclado ou leitor de tela, **então** cada pendência é lida com nome, item e valor, e o estado (aberto, concluído, cancelado) não depende só de cor.

#### H19.17 Acompanhar o comprovante do encerramento e reenviar quando a entrega falha

_Ajuste 15 do Tide, decisão de 19/12/2026. Cartão de execução: P115-PO-AJUSTE-15-COMPROVANTE-ENCERRAMENTO (regras no SDD-03, seção 3.11, C-93 a C-100; dúvidas na D3-28)._

**Cartão.** Como operador da Sinergia com permissão de operação financeira, quero ver o comprovante de uma conta PJ que acabou de ser encerrada, saber se ele chegou à empresa titular e reenviar o mesmo comprovante quando a entrega falha, para que a empresa tenha a prova do encerramento sem eu reabrir a conta nem emitir outro documento.

**Conversa.**

- SDD: **SDD-03** (contas), seção 3.11, e SDD do BFF da retaguarda. Parte de F19.5 (Gestão de contas). Segue a H19.16 (pedido de encerramento).
- **RN-19.53** **Só o encerramento efetivo gera comprovante.** O comprovante nasce junto com o encerramento, quando o sistema confirma que a conta passou a **encerrada** (RN-19.49), com ou sem pedido aberto. **Não geram comprovante:** registrar o pedido, consultar o pedido, concluir com pendência (a conta não muda), cancelar o pedido, nem a desistência de conta ainda em abertura. Conta encerrada antes deste ajuste não ganha comprovante. Fonte: Tide, Ajuste 15; SDD-03, C-93.
- **RN-19.54** **Protocolo do pedido não é comprovante.** O protocolo do pedido (H19.16) só prova que a empresa pediu para encerrar. O comprovante tem **protocolo próprio**, e nenhuma tela chama o protocolo do pedido de comprovante. A Sinergia confere um protocolo apresentado pela empresa e vê a que conta e a que data ele corresponde; protocolo que não existe dá "Comprovante não encontrado". Fonte: Tide, Ajuste 15; SDD-03, C-94.
- **RN-19.55** **Conteúdo mínimo.** Instituição responsável, empresa titular (razão social e CNPJ), identificação **protegida** da conta (parte dos dígitos escondida, nunca o número inteiro), data efetiva do encerramento e protocolo verificável. **Não traz** motivo, pendências, operador, saldo nem dado de pessoa. Os dados são copiados na emissão e não mudam depois. Fonte: Tide, Ajuste 15; SDD-03, C-95.
- **RN-19.56** **Cópia e histórico preservados.** A cópia do comprovante e o histórico de todos os envios (quando, por qual canal, entregue ou falhou, motivo da falha, quem pediu o reenvio) ficam na retaguarda e nada se apaga. Ler pede o motivo de acesso e fica nos Logs (RN-19.3). Fonte: Tide, Ajuste 15; SDD-03, C-95 e C-98.
- **RN-19.57** **Só a empresa titular recebe.** O envio vai ao **contato autorizado da empresa titular** (pessoa com poder de representar a empresa, conferido na hora de cada envio), em canal seguro. **Nunca** vai ao parceiro nem a usuário vinculado sem autorização para representar a empresa. Sem contato autorizado, o envio não sai e fica como falha "sem contato autorizado". Fonte: Tide, Ajuste 15; SDD-03, C-96.
- **RN-19.58** **Falha vira pendência de reenvio, com o mesmo comprovante.** O comprovante cujo último envio falhou aparece como **pendência de reenvio**. O reenvio, pedido pelo operador com motivo, usa o **mesmo** comprovante e o mesmo protocolo: não reabre a conta, não emite outro comprovante, não encerra de novo e não mexe em saldo ou extrato. Com um envio em andamento, outro pedido de reenvio é recusado. Reenviar depois de entregue (a empresa perdeu o arquivo) também é permitido, com motivo. Fonte: Tide, Ajuste 15; SDD-03, C-97.
- **RN-19.59** **Status de entrega rastreável.** A tela mostra o comprovante e todas as tentativas em ordem, com a situação de cada uma (em andamento, entregue, falhou). O destino aparece só como referência à pessoa, sem endereço completo. Fonte: Tide, Ajuste 15; SDD-03, C-98.
- **RN-19.60** **O cliente não vê o comprovante no IB**, porque a conta encerrada sai do IB; ele chega só pelo envio. Fonte: SDD-03, C-96 (proposta do PM).
- **Fora do escopo:** emitir documento real, enviar a alguém, definir canal, prazo legal ou emissor, mexer em código (SDD-03, C-100).
- **[aberto, dúvida para o Tide]** (SDD-03, D3-28; cartão P115-PO-AJUSTE-15-COMPROVANTE-ENCERRAMENTO). O pedido manda **não fixar canal, prazo legal nem identidade do emissor** sem validar o arranjo de produção. Até a resposta, os devs seguem as recomendações e nada real é emitido. (a) **Canal e formato.** Por onde chega (e-mail, área segura, correio) e em que formato. Recomendação: canal em que só o destinatário abre o documento, em PDF montado a partir dos dados guardados; escolher com segurança e jurídico. (b) **Quem é o contato autorizado e quem opera.** Recomendação: quem tem poder de representar a empresa no cadastro (representante legal, ou o Master com esse poder), nunca o parceiro; ler e reenviar fica com "operação financeira". (c) **Quem é a instituição responsável (o emissor).** Sinergia, banco liquidante ou parceiro de marca. Recomendação: a que de fato mantém a conta no arranjo de produção, lida da configuração do parceiro; confirmar com o jurídico antes da primeira conta real. (d) **Formato do protocolo e da identificação protegida, e quem pode conferir.** Recomendação: código único e não sequencial; agência inteira e só os últimos dígitos da conta; na v1 só a Sinergia confere. (e) **Desistência de conta em abertura e contas já encerradas.** Recomendação: sem comprovante na v1; a retaguarda atende por fora se pedirem. (f) **Prazo de entrega, reenvio automático e limite de tentativas.** Recomendação: sem prazo fixado aqui; reenvio só a pedido do operador, sem limite, com a fila de pendências visível; prazo e aviso obrigatórios, levantar com jurídico e conformidade junto com a dúvida (h) da H19.16.

**Confirmação.**

- **a. Dado** um pedido de encerramento ainda aberto, ou a conclusão recusada por pendência, **quando** abro a conta, **então** não existe comprovante e a tela diz "Esta conta ainda não tem comprovante de encerramento." (RN-19.53)
- **b. Dado** a conta da Atlas Logística, **quando** a conclusão é confirmada e a conta fica encerrada, **então** nasce um único comprovante, ligado ao protocolo do encerramento, e um primeiro envio fica registrado para o contato autorizado, com situação rastreável. (RN-19.53, RN-19.57, RN-19.59)
- **c. Dado** o comprovante da Atlas, **quando** o leio, **então** vejo instituição responsável, empresa titular, conta com dígitos escondidos, data efetiva e protocolo, e não vejo motivo, pendências, operador nem saldo. (RN-19.55)
- **d. Dado** um protocolo do pedido (H19.16), **quando** o procuro como comprovante, **então** a tela diz "Comprovante não encontrado". (RN-19.54)
- **e. Dado** a Nova Rota sem nenhuma pessoa com poder de representar a empresa, **quando** o envio é tentado, **então** ele fica como falha "sem contato autorizado", o comprovante aparece como pendência de reenvio e o parceiro não recebe nada. (RN-19.57, RN-19.58)
- **f. Dado** uma pendência de reenvio, **quando** peço o reenvio com motivo, **então** sai o mesmo comprovante, com o mesmo protocolo, como nova tentativa; a conta continua encerrada e não há lançamento novo. (RN-19.58)
- **g. Dado** um envio em andamento, **quando** peço outro reenvio, **então** a tela recusa com "Já há um envio em andamento". (RN-19.58)
- **h. Dado** o histórico, **quando** abro os Logs, **então** vejo a cópia, todas as tentativas e quem pediu cada reenvio, sem endereço completo do destino. (RN-19.56, RN-19.59)
- **i. Dado** um operador sem permissão de operação financeira, **quando** abre a conta encerrada, **então** não vê o comprovante nem o botão de reenviar. (RN-19.4)
- **j. Dado** a tela do comprovante, **quando** navego só pelo teclado ou leitor de tela, **então** cada tentativa é lida com número, canal e situação, e a situação (em andamento, entregue, falhou) não depende só de cor.

#### H19.5b Bloquear a conta por suspeita de fraude: só as saídas param

_(Ajuste 12, decisão do Tide de 19/12/2026; cartão de execução P112-PO-AJUSTE-12-BLOQUEIO-FRAUDE; só documentação, nenhum bloqueio real é feito.)_

**Cartão.** Como operador autorizado da Sinergia, quero bloquear uma conta PJ de movimento sob suspeita de fraude e depois desbloqueá-la, deixando registrado quem fez, quando, por quê e a mudança de situação, para que nada novo saia da conta enquanto a suspeita é analisada, sem barrar o dinheiro que ela receberia normalmente.

**Conversa.**

- SDD: **SDD-03** (estados da conta e bloqueios; regras C-71 a C-78, já escritas pelo cartão P112-PO-AJUSTE-12-BLOQUEIO-FRAUDE). Esta história só traz a regra para o lado do produto e da retaguarda.
- **RN-19.46** **O que o bloqueio faz.** Na conta PJ de movimento ativa, o bloqueio operacional por suspeita de fraude impede **saídas novas** e **não** impede recebimentos normais, isto é, os créditos que seriam aceitos se a conta não estivesse bloqueada. Crédito que já seria recusado por outro motivo continua recusado. Fonte: Tide, Ajuste 12; SDD-03, C-73 e C-74.
- **RN-19.47** **Evidência auditável.** O bloqueio e o desbloqueio registram, na retaguarda, **motivo (obrigatório), operador, data e hora e a mudança de situação** (de ativa para bloqueada, e de bloqueada para ativa). A linha do bloqueio nunca é apagada (RN-19.6). Fonte: Tide, Ajuste 12; SDD-03, C-72 e C-75.
- **RN-19.48** **Não se confunde com outras travas.** O bloqueio por fraude é diferente de (1) ordem judicial, que trava um valor do saldo; (2) retenção do escrow, que segura o dinheiro até a liberação do acordo; e (3) revogação de vínculo do usuário, que tira o acesso da pessoa e não mexe na conta. Uma não substitui a outra. **Desbloquear a conta por fraude não elimina nenhuma delas** nem qualquer outra restrição vigente. Fonte: Tide, Ajuste 12; SDD-03, quadro de mecanismos e C-75.
- **RN-19.49** **Limites do ajuste.** Não vale para ordens e devoluções obrigatórias (por exemplo, devolução de Pix por fraude ou erro e cumprimento de ordem judicial): este ajuste não diz que elas passam nem que são barradas. Não desfaz nem estorna pagamento já liquidado. Fonte: Tide, Ajuste 12; SDD-03, C-73 e C-76.
- **RN-19.50** **Saída já em andamento: lacuna, sem cancelamento.** A documentação **não assume** que o bloqueio cancela uma saída que já começou. O que se sabe hoje: a que já debitou segue o fluxo normal; a pedida antes mas que só debitaria depois (agendamento, transferência esperando aprovação) é recusada na hora do débito, porque a conta já estava bloqueada. O que fazer além disso está em aberto (dúvida 5 abaixo). Fonte: SDD-03, C-76.
- **RN-19.51** O cliente não vê a suspeita: vê só a recusa "Conta indisponível para movimentação.", igual a qualquer conta bloqueada. Motivo e evidências ficam só na retaguarda. Fonte: SDD-03, C-77.
- **[dúvidas para o Tide]** O pedido não fechou estes pontos; até a resposta, vale a recomendação.
  1. **Outras causas de bloqueio e conta já bloqueada por outro motivo.** Recomendação: na v1, uma causa por vez; se a conta já estiver bloqueada sem causa, a retaguarda desbloqueia e bloqueia de novo com a causa, e as duas mudanças ficam registradas.
  2. **Quem bloqueia e quem desbloqueia.** Recomendação: operação financeira bloqueia sozinha (é urgente); o desbloqueio por fraude passa a pedir uma segunda pessoa quando existir o papel de segurança e fraude.
  3. **Referência às evidências obrigatória?** Recomendação: opcional no bloqueio, obrigatória no desbloqueio.
  4. **Ordens e devoluções obrigatórias com a conta bloqueada.** Recomendação: decidir com risco e jurídico, caso a caso; até lá nada muda.
  5. **Saída em andamento.** Recomendação: não cancelar nada automaticamente; segurar também o que já debitou pede um ajuste próprio.
  6. **O que o cliente vê e se há aviso obrigatório.** Recomendação: só "conta indisponível" e o caminho para falar com o banco, sem citar fraude; confirmar com jurídico e conformidade.
  7. **Regras da operação real** (quem pode suspeitar, prazo máximo do bloqueio, comunicação a órgãos). Recomendação: tratar antes de qualquer uso em produção; marcar **verificar** na norma aplicável.

**Confirmação.**

- **a. Dado** uma conta PJ de movimento ativa com R$ 1.000,00 e um operador autorizado, **quando** ele bloqueia com motivo, **então** a conta fica bloqueada e a retaguarda registra motivo, operador, data e hora e "ativa → bloqueada". (RN-19.47)
- **b. Dado** o bloqueio sem motivo, **quando** o operador confirma, **então** o sistema recusa. (RN-19.47)
- **c. Dado** a conta bloqueada, **quando** chega um Pix ou transferência que seria aceito normalmente, **então** o crédito entra. (RN-19.46)
- **d. Dado** a conta bloqueada, **quando** o cliente ou a retaguarda pede uma nova saída, **então** o Core recusa com "Conta indisponível para movimentação.", sem débito: saldo e extrato iguais aos de antes. (RN-19.46, RN-19.51)
- **e. Dado** um crédito que seria recusado por outro motivo, **quando** a conta está bloqueada por fraude, **então** ele continua recusado, e o bloqueio não cria recusa nova de crédito. (RN-19.46)
- **f. Dado** a conta bloqueada que também tem bloqueio judicial de valor, **quando** o operador a desbloqueia por fraude, **então** a conta volta a ativa, o bloqueio judicial continua e o disponível segue descontado; o desbloqueio registra motivo, operador, data e hora e "bloqueada → ativa". (RN-19.47, RN-19.48)
- **g. Dado** um pagamento já liquidado antes do bloqueio, **quando** a conta é bloqueada, **então** ele continua liquidado, sem estorno. (RN-19.49)
- **h. Dado** um agendamento feito antes do bloqueio, **quando** chega a hora do débito com a conta bloqueada, **então** ele é recusado; e a documentação deixa a lacuna de outros casos em andamento como dúvida em aberto, sem prometer cancelamento. (RN-19.50)
- **i. Dado** um operador sem permissão, **quando** abre a conta, **então** o botão de bloquear não está disponível. (RN-19.4)
- **j. Dado** o Logs aberto, **quando** consulto a conta, **então** vejo as linhas de bloqueio e de desbloqueio, sem edição e sem exclusão. (RN-19.6, RN-19.47)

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

As abertas estão marcadas **[aberto]** em cada história. As que travam mais de uma tela: KYC e documentos do Onboarding (H19.3), tempo de guarda dos Logs (H19.13) e se o parceiro vê o log de acesso da Sinergia (RN-19.3). Do Ajuste 06 (P106-PO-AJUSTE-06-SEGUNDA-APROVACAO), na H19.3: se o segundo operador pode ser quem validou a empresa ou confirmou o Master, e o destino dos pedidos já abertos quando a opção é desligada.
As abertas estão marcadas **[aberto]** em cada história. As que travam mais de uma tela: KYC e documentos do Onboarding e as dúvidas do escrow v1 (H19.3, RN-19.45), tempo de guarda dos Logs (H19.13) e se o parceiro vê o log de acesso da Sinergia (RN-19.3).
