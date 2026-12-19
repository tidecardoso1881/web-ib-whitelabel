# E12 · Conta e configurações

**Onda 4 · Tamanho G · PO: PO Conta · Situação: em refinamento (H12.6 sem código e com perguntas abertas; as demais em dev) · 3C completo em 19/12/2026**

Padrão de escrita: [backlog/README.md](../backlog/README.md). Visão geral: [índice](../backlog/indice.md).

## Objetivo

Tudo o que completa o banco: limites, pessoas e permissões, dados, segurança, notificações, tarifas e ajuda.

## Telas do Figma

Limites, Gestão de acessos, Perfil do usuário, Dados cadastrais, Segurança, Gestão de documentos, Notificações, Tarifas, Ajuda / FAQ, Multicontas.

## Features

| #      | Feature               | Histórias | Situação       |
| ------ | --------------------- | --------- | -------------- |
| F12.0  | Menu do usuário       | H12.0     | em dev         |
| F12.1  | Limites transacionais | H12.1     | em dev         |
| F12.2  | Gestão de acessos     | H12.2     | em dev         |
| F12.3  | Perfil do usuário     | H12.3     | em dev         |
| F12.4  | Dados cadastrais      | H12.4     | em dev         |
| F12.5  | Segurança             | H12.5     | em dev         |
| F12.6  | Gestão de documentos  | H12.6     | em refinamento |
| F12.7  | Notificações          | H12.7     | em dev         |
| F12.8  | Tarifas               | H12.8     | em dev         |
| F12.9  | Ajuda e FAQ           | H12.9     | em dev         |
| F12.10 | Visão multicontas     | H12.10    | em dev         |

## Como este épico se liga ao E14

O E14 (do PM, em revisão) **evolui a H12.2** e dá permissão real ao menu. Enquanto ele não entra, valem os critérios daqui. O que muda, com a regra do E14 que manda:

- **H12.2:** os 4 perfis fixos e a aba Perfis só de leitura saem; entram Master e Operador, matriz por usuário, senha e token nas ações sensíveis, novos status e campos do protótipo (RN-17, RN-29 a RN-31 e RN-26 do E14; divergências 1 a 3, 14, 15 e 16).
- **H12.0, H12.3, H12.4:** o mínimo de quem não tem permissão é Meu perfil, Dados cadastrais, Sair e o contato do Master (Q14.8, X7). Os demais itens somem sem permissão (RN-14, RN-32 do E14).
- **H12.1, H12.8:** têm linha na matriz (Limites: Visualizar e Alterar; Tarifas: só Visualizar). Cartões, Crédito, Multicontas e Documentos **não têm linha** e ficam do Master até a Q14.15 (RN-40 do E14).
- **"Editar marca"** do menu do avatar é da vitrine e conflita com marca por parceiro (H14.4). Decisão do PM e do po-whitelabel, não daqui.

## Perguntas em aberto ao Tide

- **Q12.1 [aberto]** No mínimo de todos (X7), "Dados cadastrais" é o **cadastro da própria pessoa** (H12.3) ou os **dados da empresa** (H12.4)? Recomendação: o mínimo é a H12.3 (Meu perfil, pessoa) e os dados da empresa são só do Master, como a matriz do E14 já propõe.
- **Q12.2 [aberto]** O Operador pode **editar** o próprio perfil (nome, e-mail, celular) ou só ver? Recomendação: pode editar e-mail e celular com senha e token; nome só pela Sinergia, porque vem do cadastro oficial.
- **Q12.3 [aberto]** Documentos: quais tipos a empresa envia, tamanho e formatos máximos, quem pode baixar, por quanto tempo guardar? Recomendação: PDF, PNG e JPG até 10 MB por arquivo; Master envia e baixa; guarda enquanto a conta existir, mais o prazo legal (**verificar** com o jurídico e a política de retenção da LGPD, Lei 13.709/2018).
- **Q12.4 [aberto]** Quantas senhas erradas bloqueiam o acesso e qual o prazo (ligada à Q2.1)? Recomendação em Q2.1.
- **Q12.5 [aberto]** A tela de Tarifas é só leitura. Quem altera o pacote do cliente? Recomendação: só a Sinergia, no tema Tarifário da Gestão de contas da retaguarda (X4 do E14).
- **Q12.6 [aberto]** O pedido de aumento de limite acima do máximo vai para a fila "Solicitações Gerais" da retaguarda (H19.14)? Recomendação: sim, com prazo de resposta definido pela Sinergia.

## Regras de negócio do épico

### Menu do usuário

- **RN-12.1** O menu do avatar mostra, nesta ordem: Meu perfil, Dados cadastrais, Segurança, Gestão de acessos, Editar marca, Trocar de conta e Encerrar sessão. Notificações ficam no sino. Fonte: existente (P13).
- **RN-12.2** Cada item abre a sua tela em `/banco/conta/...`. Fonte: existente (P13).
- **RN-12.3** "Encerrar sessão" pergunta "Deseja encerrar a sessão?" e só sai ao confirmar. Fonte: existente (P13).

### Limites

- **RN-12.4** Os tipos de limite são Pix, TED, TEF, Pagamentos, Saque e Compras, cada um com total, usado e disponível, separados em diurno e noturno. Fonte: existente (P11).
- **RN-12.5** O novo limite vale até o **máximo do pacote**, mostrado na tela; acima dele, o pedido vai para análise e o limite **não muda**. Fonte: existente (P11).
- **RN-12.6** Ajustar limite pede senha e token. Fonte: existente (P11) e RN-36 do E14.
- **RN-12.7** O início do período noturno pode ser 19h, 20h, 21h ou 22h. Fonte: existente (P11). Piso e regras do Pix à noite no Regulamento do Pix: **verificar** em bcb.gov.br (consulta pendente em 19/12/2026).
- **RN-12.8** Os valores da tela de Limites são os mesmos do card Limites da Home. Fonte: existente (P11).

### Gestão de acessos

- **RN-12.9** Os dados do usuário são nome, CPF (com dígito válido), e-mail, perfil e alçada em reais. Fonte: existente (P13); evolui no E14.
- **RN-12.10** Criar usuário pede token e o coloca como "Convite enviado". Fonte: existente (P13).
- **RN-12.11** Editar perfil ou alçada, bloquear e desbloquear pedem confirmação e vão para o Histórico. Fonte: existente (P13).
- **RN-12.12** O usuário logado **não pode bloquear a si mesmo**. Fonte: existente (P13) e RN-19 do E14.
- **RN-12.13** O Histórico mostra quem fez o quê e quando, do mais recente ao mais antigo, e nenhum registro se edita nem se apaga. Fonte: existente (P13) e RN-25 do E14.
- **RN-12.14** O CPF não se repete na mesma conta. Fonte: proposta do PO (evita convite duplicado).

### Perfil e dados cadastrais

- **RN-12.15** Meu perfil mostra avatar com iniciais, nome, cargo, e-mail, celular, CPF **mascarado**, perfil de acesso e último acesso. Fonte: existente (P13).
- **RN-12.16** Salvar dados pessoais pede senha e token; o nome novo muda as iniciais e o nome do avatar na hora. Fonte: existente (P13).
- **RN-12.17** Dados cadastrais mostra Empresa, Endereço, Contato, Representantes (tabela) e Conta, **só para leitura**. Mudança é por pedido: "Solicitar alteração" com motivo gera o protocolo `ALT-AAAAMMDD-NNN` e a situação "Em análise". Fonte: existente (P13).
- **RN-12.18** O CNPJ aparece mascarado fora da seção Empresa. Fonte: proposta do PO, no padrão da H12.10.
- **RN-12.19** Os dados pessoais seguem a LGPD (Lei 13.709/2018): a pessoa vê, corrige e pede a exclusão dos próprios dados (art. 18); texto do artigo: **verificar** em planalto.gov.br (consulta pendente em 19/12/2026). O canal para esses pedidos é "Solicitar alteração" e a Ajuda.

### Segurança

- **RN-12.20** Senha eletrônica nova: 8 dígitos, só números, sem sequência, sem todos iguais e diferente da atual; as regras ficam visíveis e marcadas em tempo real; a confirmação tem de bater. Fonte: existente (P13).
- **RN-12.21** Trocar a senha pede o token. A senha da demonstração continua aceita no login. Fonte: existente (P13).
- **RN-12.22** Dispositivos: lista com o atual marcado "Este computador"; remover outro pede confirmação; o atual não pode ser removido. Fonte: existente (P13).
- **RN-12.23** Token: status e série **mascarada**; "Bloquear token" pede confirmação; "Ativar novo token" tem passos com código fictício. Fonte: existente (P13).
- **RN-12.24** Histórico de acessos: os últimos 10 (data, hora, dispositivo e resultado). Fonte: existente (P13).
- **RN-12.25** Com a identidade única do E14, a tela de troca de senha avisa que a senha vale para todos os parceiros vinculados. Fonte: Tide, Q14.5 (RN-28 do E14).

### Documentos

- **RN-12.26** Proposta: a empresa envia e baixa documentos pela tela; cada arquivo mostra nome, tipo, data, quem enviou e situação (Enviado, Em análise, Aprovado, Recusado). Fonte: proposta do PO; formatos, tamanho e retenção dependem da Q12.3.
- **RN-12.27** Documento recusado diz o motivo e permite novo envio. Fonte: proposta do PO.

### Notificações

- **RN-12.28** O sino mostra o contador de não lidas; o painel traz as mais recentes e "Ver todas as notificações" leva a `/banco/conta/notificacoes`. Fonte: existente (P13).
- **RN-12.29** Tipos: Transações, Segurança, Aprovações e Avisos; filtros Todas e Não lidas. Fonte: existente (P13).
- **RN-12.30** Marcar como lida baixa o contador do sino na hora; "Limpar" pede confirmação e só tira as selecionadas. Fonte: existente (P13).
- **RN-12.31** Notificação com destino leva à tela certa, **se a pessoa tiver permissão**; sem permissão, o aviso não aparece (RN-23 do E14). Fonte: existente e E14.

### Tarifas

- **RN-12.32** Mostra o pacote atual (nome, mensalidade, o que inclui) e as tarifas avulsas (TED, boleto emitido, boleto pago, Pix PJ, saque e segunda via de cartão) com valor e quantidade gratuita. Fonte: existente (P11).
- **RN-12.33** "Cobradas neste mês" lista o que foi debitado no mês (do razão, canal Tarifa) com o total. Fonte: existente (P11).
- **RN-12.34** A tabela de tarifas precisa estar visível e clara ao cliente. Norma: Resolução CMN nº 3.919/2010 (tarifas de serviços bancários; as regras de serviços **prioritários** são para pessoa física); consulta em normativos.bcb.gov.br em 19/12/2026, só pela página de resultados. **Verificar** o que a norma exige para **pessoa jurídica** e a divulgação da tabela.

### Ajuda

- **RN-12.35** A Ajuda tem busca e as categorias Pix, Transferências, Cobrança, Cartões, Crédito e Acesso e segurança, cada uma com 4 perguntas em sanfona. Fonte: existente (P11).
- **RN-12.36** A busca mostra só as perguntas que contêm o termo, destacado; sem resultado, estado vazio com "Falar com o atendimento". Fonte: existente (P11).
- **RN-12.37** A avaliação "Ajudou" ou "Não ajudou" fica gravada e marcada, mesmo depois de recarregar. Fonte: existente (P11).
- **RN-12.38** O bloco de atendimento mostra telefones e horário fictícios e o botão de chat "Em breve". Fonte: existente (P11). O texto real vem do CMS (E15).

### Multicontas

- **RN-12.39** Mostra saldo total somado, quantidade de contas, total agendado e uma linha por conta (empresa, CNPJ mascarado, agência e conta, saldo, entradas e saídas do dia e agendado). Fonte: existente (P12).
- **RN-12.40** "Próximos 7 dias" soma as entradas e saídas previstas de todas as contas. Fonte: existente (P12).
- **RN-12.41** Só mostra contas **do parceiro do domínio** e às quais a pessoa tem acesso. Fonte: RN-05 e RN-28 do E14.
- **RN-12.42** "Ocultar valores" esconde todos os valores nas telas deste épico. Fonte: existente (H3.3).

## Histórias

### F12.0 · Menu do usuário

#### H12.0 Menu do usuário

**Situação:** em dev.

**Cartão.** Como usuário da empresa, quero um menu do avatar com tudo o que é meu e da conta, para achar perfil, segurança e acessos sem procurar.

**Conversa.**

- **RN-12.1, RN-12.2 e RN-12.3** valem aqui.
- Itens que a pessoa não pode ver somem (RN-14 do E14); "Editar marca" fica em revisão (E14, H14.4).

**Confirmação.**

- **a. Dado** o menu do avatar, **quando** escolho "Encerrar sessão", **então** o banco pergunta "Deseja encerrar a sessão?"; ao confirmar, volto ao login e a sessão some. (RN-12.3)
- **b. Dado** o menu do avatar, **quando** abro, **então** vejo, nesta ordem: Meu perfil, Dados cadastrais, Segurança, Gestão de acessos, Editar marca, Trocar de conta e Encerrar sessão; Notificações ficam no sino. (RN-12.1)
- **c. Dado** um item do menu, **quando** clico, **então** abre a tela dele em `/banco/conta/...`. (RN-12.2)
- **d. Dado** a janela "Deseja encerrar a sessão?", **quando** escolho cancelar, **então** continuo no portal. (RN-12.3)
- **e. Dado** que só uso o teclado, **quando** abro o menu com Enter e navego com as setas, **então** cada item é alcançável, Esc fecha o menu e o foco volta ao avatar. (acessibilidade)

### F12.1 · Limites transacionais

#### H12.1 Limites

**Situação:** em dev.

**Cartão.** Como Master da empresa, quero ver e ajustar os limites por tipo e horário, para equilibrar segurança e operação.

**Conversa.**

- **RN-12.4 a RN-12.8 e RN-12.42** valem aqui. No E14, Limites tem linha própria: Visualizar vê; **Alterar** ajusta (RN-36).
- Valor zero: limite R$ 0,00 **não** é aceito; para impedir o uso, a pessoa pede o bloqueio ao banco (Ajuda). Fonte: proposta do PO.
- Os limites reais do Pix à noite vêm do Regulamento do Pix (**verificar**, RN-12.7).

**Confirmação.**

- **a. Dado** que abri Limites, **quando** a tela carrega, **então** vejo por tipo (Pix, TED, TEF, Pagamentos, Saque e Compras) o total, o usado e o disponível, separados por diurno e noturno, com barra de uso; a trilha mostra "Início › Limites", e os valores batem com o card Limites da Home. (RN-12.4, RN-12.8)
- **b. Dado** "Ajustar" com valor até o máximo do pacote, **quando** confirmo com senha e token, **então** o novo limite aparece na hora e no card da Home. (RN-12.5, RN-12.6)
- **c. Dado** um pedido acima do máximo, **quando** confirmo, **então** vejo "Pedido de aumento enviado para análise", o limite não muda e o tipo fica com o selo "Em análise". (RN-12.5)
- **d. Dado** Horários, **quando** mudo o início do noturno para 19h, 20h, 21h ou 22h e confirmo, **então** as faixas diurna e noturna mudam. (RN-12.7)
- **e. Dado** "Ocultar valores", **quando** olho a tela, **então** todos os valores ficam escondidos. (RN-12.42)
- **f. Dado** o valor R$ 0,00, **quando** tento ajustar, **então** vejo o erro no campo e nada muda.
- **g. Dado** um Operador só com Visualizar, **quando** abro Limites, **então** vejo os limites e não vejo "Ajustar" nem a mudança de horário. (RN-36 do E14)

### F12.2 · Gestão de acessos

#### H12.2 Gestão de acessos

**Situação:** em dev (evolui no E14).

**Cartão.** Como Master da empresa, quero cadastrar usuários, perfis e alçadas e ver o histórico, para controlar quem faz o quê.

**Conversa.**

- **RN-12.9 a RN-12.14** valem aqui.
- **O que vale hoje:** perfis Administrador, Aprovador, Operador e Consulta; matriz só de leitura por área (consultar, incluir, aprovar, administrar).
- **O que o E14 troca** (não faz parte desta entrega): Master e Operador, matriz por usuário, novos status (Ativo, Inativo, Em análise, Aguardando biometria, Excluído, Cancelado, Reprovado), cadastro em 2 passos, senha e token em toda ação sensível e "Encerrar todas as sessões". O critério **d abaixo (aba Perfis só leitura) deixa de valer quando a F14.4 entrar**.

**Confirmação.**

- **a. Dado** que abri Gestão de acessos, **quando** a tela carrega, **então** vejo os usuários (nome, e-mail, perfil, alçada, status e ações) com busca e filtro por status. (RN-12.9)
- **b. Dado** "Novo usuário", **quando** informo nome, CPF com dígito válido, e-mail, perfil (Administrador, Aprovador, Operador ou Consulta) e alçada em R$ e confirmo com token, **então** ele entra na lista como "Convite enviado". (RN-12.9, RN-12.10)
- **c. Dado** um usuário, **quando** edito perfil ou alçada, ou bloqueio e desbloqueio (com confirmação), **então** a lista muda e o Histórico registra. (RN-12.11)
- **d. Dado** a aba Perfis, **quando** abro, **então** vejo a matriz de permissões (consultar, incluir, aprovar, administrar) por área, só leitura. (RN-12.9)
- **e. Dado** a aba Histórico, **quando** abro, **então** vejo quem fez o quê e quando, do mais recente ao mais antigo, sem ação de editar ou apagar. (RN-12.13)
- **f. Dado** que sou o usuário logado, **quando** tento me bloquear, **então** a ação não é permitida. (RN-12.12)
- **g. Dado** um CPF inválido ou já cadastrado na conta, **quando** confirmo o convite, **então** vejo o erro no campo e nada é criado. (RN-12.14)
- **h. Dado** uma busca sem resultado, **quando** a lista se ajusta, **então** vejo "Nenhum usuário encontrado". (RN-12.9)

### F12.3 · Perfil do usuário

#### H12.3 Meu perfil

**Situação:** em dev.

**Cartão.** Como usuário da empresa, quero ver e editar meus dados, para manter meu cadastro certo.

**Conversa.**

- **RN-12.15, RN-12.16 e RN-12.19** valem aqui. O que a pessoa pode editar: Q12.2.

**Confirmação.**

- **a. Dado** que abri Meu perfil, **quando** a tela carrega, **então** vejo avatar com iniciais, nome, cargo, e-mail, celular, CPF mascarado, perfil de acesso e último acesso. (RN-12.15)
- **b. Dado** um e-mail ou celular inválido, **quando** tento salvar, **então** vejo o erro no campo e nada é salvo. (RN-12.16)
- **c. Dado** dados válidos, **quando** confirmo com senha e token, **então** salva e avisa. (RN-12.16)
- **d. Dado** que mudei o nome, **quando** salvo, **então** as iniciais e o nome no avatar e no menu mudam na hora. (RN-12.16)
- **e. Dado** que o token é inválido, **quando** confirmo, **então** nada é salvo e os campos continuam preenchidos. (RN-12.16)

### F12.4 · Dados cadastrais

#### H12.4 Dados cadastrais

**Situação:** em dev.

**Cartão.** Como Master da empresa, quero ver os dados da empresa (PJ) ou da pessoa (PF), para conferir o cadastro e pedir correção.

**Conversa.**

- **RN-12.17, RN-12.18 e RN-12.19** valem aqui.
- Quem vê: Q12.1. A abertura de conta e o KYC são da retaguarda (E19) e fora daqui.
- Representantes e sócios mostram nome, CPF mascarado, cargo e poderes; a lista vem do cadastro, e o cliente **não edita**.

**Confirmação.**

- **a. Dado** que abri Dados cadastrais, **quando** a tela carrega, **então** vejo as seções Empresa, Endereço, Contato, Representantes (tabela) e Conta. (RN-12.17)
- **b. Dado** "Solicitar alteração", **quando** informo o motivo e confirmo, **então** recebo o protocolo `ALT-AAAAMMDD-NNN` e a solicitação aparece como "Em análise". (RN-12.17)
- **c. Dado** que deixei o motivo vazio, **quando** confirmo, **então** vejo "Informe o motivo" e nenhum protocolo é gerado. (RN-12.17)
- **d. Dado** a seção Representantes, **quando** olho os CPFs, **então** aparecem mascarados. (RN-12.18)
- **e. Dado** uma pessoa sem permissão para ver os dados da empresa, **quando** abro o menu, **então** o item não aparece e o endereço direto mostra acesso negado. (RN-14 do E14)

### F12.5 · Segurança

#### H12.5 Segurança

**Situação:** em dev.

**Cartão.** Como usuário da empresa, quero trocar a senha eletrônica e gerenciar dispositivos e token, para proteger a conta.

**Conversa.**

- **RN-12.20 a RN-12.25** valem aqui. Bloqueio por tentativas: Q12.4 (Q2.1).
- A regra do Banco Central sobre autenticação e segurança do cliente: **verificar** em bcb.gov.br (consulta pendente em 19/12/2026).

**Confirmação.**

- **a. Dado** "Trocar senha eletrônica", **quando** digito a nova senha, **então** vejo as regras (8 dígitos, só números, sem sequência, sem todos iguais, diferente da atual) marcadas em tempo real, e a confirmação precisa bater. (RN-12.20)
- **b. Dado** uma senha válida, **quando** confirmo com o token, **então** vejo o sucesso e a senha da demonstração continua aceita no login. (RN-12.21)
- **c. Dado** a senha `12345678` ou `11111111`, **quando** digito, **então** a regra de sequência ou de iguais fica reprovada e "Salvar" não avança. (RN-12.20)
- **d. Dado** a lista de dispositivos, **quando** olho, **então** o atual vem marcado "Este computador" e não tem "Remover"; remover outro pede confirmação. (RN-12.22)
- **e. Dado** o Token, **quando** abro, **então** vejo status e série mascarada; "Bloquear token" pede confirmação e "Ativar novo token" mostra os passos com código fictício. (RN-12.23)
- **f. Dado** o Histórico de acessos, **quando** abro, **então** vejo os últimos 10 (data, hora, dispositivo, resultado). (RN-12.24)
- **g. Dado** a identidade única entre parceiros (quando o E14 entrar), **quando** abro a troca de senha, **então** vejo o aviso de que vale para todos os parceiros vinculados. (RN-12.25)

### F12.6 · Gestão de documentos

#### H12.6 Enviar e baixar documentos da empresa

**Situação:** em refinamento (sem código; depende da Q12.3).

**Cartão.** Como Master da empresa, quero enviar e baixar os documentos da empresa, para resolver pendências sem papel.

**Conversa.**

- **RN-12.26 e RN-12.27** valem aqui. A rota `/banco/conta/documentos` ainda não existe no registro de funcionalidades (E14, seção "Dependências com o arquiteto").
- Quais documentos o banco pede (contrato social, comprovantes) é do KYC e da retaguarda: **fora desta história**, depende da Q14 sobre onboarding.
- Os arquivos contêm dado pessoal e financeiro: guarda segura e acesso registrado (LGPD, Lei 13.709/2018; **verificar** art. 46 e 37).
- Documento enviado **nunca** abre em outra conta nem em outro parceiro (RN-05 do E14).

**Confirmação.**

- **a. Dado** que abri Documentos, **quando** a tela carrega, **então** vejo a lista (nome, tipo, data, quem enviou e situação) e o botão "Enviar documento". (RN-12.26)
- **b. Dado** um arquivo de formato e tamanho aceitos, **quando** envio, **então** ele aparece na lista como "Enviado". (RN-12.26)
- **c. Dado** um arquivo de formato ou tamanho não aceitos, **quando** tento enviar, **então** vejo o erro com o formato e o tamanho permitidos e nada é guardado. (RN-12.26, Q12.3)
- **d. Dado** um documento da lista, **quando** clico em "Baixar", **então** o arquivo é baixado e o acesso fica registrado. (RN-12.26)
- **e. Dado** um documento "Recusado", **quando** abro a linha, **então** vejo o motivo e posso enviar de novo. (RN-12.27)
- **f. Dado** que ainda não enviei nada, **quando** abro Documentos, **então** vejo o estado vazio com a explicação e o botão de enviar. (RN-12.26)
- **g. Dado** uma pessoa sem permissão, **quando** abro o menu, **então** Documentos não aparece e o endereço direto mostra acesso negado. (RN-40 do E14)

### F12.7 · Notificações

#### H12.7 Notificações

**Situação:** em dev.

**Cartão.** Como usuário da empresa, quero ver, filtrar, marcar como lidas e limpar as notificações, para não perder avisos importantes.

**Conversa.**

- **RN-12.28 a RN-12.31** valem aqui. Notificação por e-mail e push estão fora do escopo.

**Confirmação.**

- **a. Dado** o sino, **quando** olho, **então** vejo o contador de não lidas; ao clicar, abre o painel com as mais recentes e "Ver todas as notificações" leva a `/banco/conta/notificacoes`. (RN-12.28)
- **b. Dado** a página, **quando** filtro por Todas, Não lidas e tipo (Transações, Segurança, Aprovações, Avisos), **então** a lista mostra só o que combina. (RN-12.29)
- **c. Dado** uma ou várias selecionadas ("Selecionar tudo"), **quando** clico em "Marcar como lidas", **então** o contador do sino diminui na hora. (RN-12.30)
- **d. Dado** as selecionadas, **quando** clico em "Limpar" e confirmo, **então** elas saem da lista; se a lista ficar vazia, vejo o estado vazio. (RN-12.30)
- **e. Dado** uma notificação com destino, **quando** clico, **então** abro a tela certa. (RN-12.31)
- **f. Dado** uma notificação cujo destino a pessoa não pode ver, **quando** a lista carrega, **então** ela não aparece. (RN-12.31)

### F12.8 · Tarifas

#### H12.8 Tarifas

**Situação:** em dev.

**Cartão.** Como Master da empresa, quero consultar as tarifas do pacote, para saber quanto pago.

**Conversa.**

- **RN-12.32, RN-12.33, RN-12.34 e RN-12.42** valem aqui. Quem altera o pacote: Q12.5.
- Em tarifas, nenhuma regra de cálculo mora na tela: valor e franquia vêm do servidor.

**Confirmação.**

- **a. Dado** que abri Tarifas, **quando** a tela carrega, **então** vejo o pacote atual (nome, mensalidade, o que inclui) e a tabela de avulsas (TED, boleto emitido, boleto pago, Pix PJ, saque e segunda via de cartão) com valor e quantidade gratuita. (RN-12.32)
- **b. Dado** a busca da tabela, **quando** digito um nome de serviço, **então** a tabela mostra só os que combinam. (RN-12.32)
- **c. Dado** o bloco "Cobradas neste mês", **quando** olho, **então** vejo as tarifas debitadas no mês (do razão, canal Tarifa) com o total. (RN-12.33)
- **d. Dado** que não houve tarifa no mês, **quando** olho "Cobradas neste mês", **então** vejo "Nenhuma tarifa cobrada neste mês" e total R$ 0,00. (RN-12.33)
- **e. Dado** um Operador, **quando** abro Tarifas, **então** só consulta, sem nenhuma ação de alterar. (RN-31 do E14)

### F12.9 · Ajuda e FAQ

#### H12.9 Ajuda

**Situação:** em dev.

**Cartão.** Como usuário da empresa, quero buscar respostas e avaliar se ajudaram, para resolver sozinho.

**Conversa.**

- **RN-12.35 a RN-12.38** valem aqui. O conteúdo real é editado no CMS (E15, H15.17); a demonstração traz textos de exemplo.

**Confirmação.**

- **a. Dado** que abri Ajuda, **quando** a tela carrega, **então** vejo a busca em destaque e as categorias (Pix, Transferências, Cobrança, Cartões, Crédito, Acesso e segurança), cada uma com 4 perguntas em sanfona. (RN-12.35)
- **b. Dado** a busca, **quando** digito um termo, **então** vejo só as perguntas que o contêm, com ele destacado; sem resultado, aparece o estado vazio com "Falar com o atendimento". (RN-12.36)
- **c. Dado** uma resposta aberta, **quando** clico em "Ajudou" ou "Não ajudou", **então** vejo "Obrigado pela avaliação" e a escolha fica marcada, inclusive depois de recarregar. (RN-12.37)
- **d. Dado** o bloco de atendimento, **quando** olho, **então** vejo telefones e horário fictícios e o botão de chat "Em breve". (RN-12.38)
- **e. Dado** que só uso o teclado, **quando** abro e fecho as perguntas com Enter, **então** o estado aberto é anunciado ao leitor de tela. (acessibilidade)

### F12.10 · Visão multicontas

#### H12.10 Multicontas

**Situação:** em dev.

**Cartão.** Como Master com várias empresas, quero ver o consolidado de todas as contas e trocar de conta, para gerir várias empresas.

**Conversa.**

- **RN-12.39 a RN-12.42** valem aqui. Sem permissão (Q14.15), a tela é só do Master.
- A troca de conta segue a H2.3 e a RN-11 do E14.

**Confirmação.**

- **a. Dado** que abri Multicontas, **quando** a tela carrega, **então** vejo o saldo total somado, a quantidade de contas e o total agendado, e uma linha por conta (empresa, CNPJ mascarado, agência e conta, saldo, entradas e saídas do dia e agendado). (RN-12.39)
- **b. Dado** "Próximos 7 dias", **quando** olho, **então** vejo entradas e saídas previstas por dia, somando todas as contas, em barras simples. (RN-12.40)
- **c. Dado** "Acessar esta conta", **quando** clico, **então** a sessão troca para aquela conta, vou à Home dela e o topo mostra a empresa nova. (RN-12.39)
- **d. Dado** a conta atual, **quando** olho a linha, **então** vem marcada "Conta atual" e sem o botão de acessar. (RN-12.39)
- **e. Dado** "Ocultar valores", **quando** olho a tela, **então** todos os valores ficam escondidos. (RN-12.42)
- **f. Dado** um CPF com contas em dois parceiros, **quando** abro Multicontas, **então** vejo só as contas do parceiro do domínio. (RN-12.41)
- **g. Dado** uma só conta, **quando** abro Multicontas, **então** vejo só a linha dela, marcada "Conta atual", e nenhum botão de acessar. (RN-12.39)
