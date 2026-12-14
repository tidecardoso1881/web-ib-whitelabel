# E12 · Conta e configurações

**Onda 4 · Tamanho G**

## Objetivo

Tudo o que completa o banco: limites, pessoas e permissões, dados, segurança, notificações, tarifas e ajuda.

## Telas do Figma

Limites, Gestão de acessos, Perfil do usuário, Dados cadastrais, Segurança, Gestão de documentos, Notificações, Tarifas, Ajuda / FAQ, Multicontas.

## Features e histórias

Os critérios de aceite (Dado / Quando / Então) e a spec técnica (SDD) de cada história são escritos quando este épico começar, com o Tide decidindo o detalhe na revisão.

| #      | Feature               | História                                                                                                                 |
| ------ | --------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| F12.1  | Limites transacionais | **H12.1** Como usuário, quero ver e ajustar limites por tipo e horário, para equilibrar segurança e operação.            |
| F12.2  | Gestão de acessos     | **H12.2** Como usuário, quero cadastrar usuários, perfis e alçadas, e ver o histórico, para controlar quem faz o quê.    |
| F12.3  | Perfil do usuário     | **H12.3** Como usuário, quero ver e editar meus dados, para manter meu cadastro certo.                                   |
| F12.4  | Dados cadastrais      | **H12.4** Como usuário, quero ver os dados da empresa PJ ou PF, para conferir o cadastro.                                |
| F12.5  | Segurança             | **H12.5** Como usuário, quero trocar senha eletrônica, gerenciar dispositivos e token, para proteger a conta.            |
| F12.6  | Gestão de documentos  | **H12.6** Como usuário, quero enviar e baixar documentos da empresa, para resolver pendências sem papel.                 |
| F12.7  | Notificações          | **H12.7** Como usuário, quero ver, filtrar, marcar como lidas e limpar notificações, para não perder avisos importantes. |
| F12.8  | Tarifas               | **H12.8** Como usuário, quero consultar as tarifas do pacote, para saber quanto pago.                                    |
| F12.9  | Ajuda e FAQ           | **H12.9** Como usuário, quero buscar respostas e avaliar se ajudaram, para resolver sozinho.                             |
| F12.10 | Visão multicontas     | **H12.10** Como usuário, quero ver o consolidado de todas as contas e trocar de conta, para gerir várias empresas.       |

## Critérios de aceite da área do usuário (P13)

### H12.0 Menu do usuário

- **a. Dado** o menu do avatar, **quando** escolho "Encerrar sessão", **então** o banco pergunta "Deseja encerrar a sessão?"; ao confirmar, volto ao login e a sessão some.
- **b. Dado** o menu do avatar, **quando** abro, **então** vejo, nesta ordem: Meu perfil, Dados cadastrais, Segurança, Gestão de acessos, Editar marca, Trocar de conta e Encerrar sessão. Notificações ficam no sino.
- **c. Dado** um item do menu, **quando** clico, **então** abre a tela dele em `/banco/conta/...`.

### H12.2 Gestão de acessos

- **a.** Vejo os usuários (nome, e-mail, perfil, alçada, status, ações) com busca e filtro por status.
- **b.** "Novo usuário" pede nome, CPF (com dígito), e-mail, perfil (Administrador, Aprovador, Operador, Consulta) e alçada em R$; com token, ele entra como "Convite enviado".
- **c.** Editar perfil ou alçada, e bloquear ou desbloquear (com confirmação), muda a lista e vai para o histórico.
- **d.** A aba Perfis mostra a matriz de permissões (consultar, incluir, aprovar, administrar) por área, só leitura.
- **e.** A aba Histórico mostra quem fez o quê e quando, do mais recente ao mais antigo.
- **f.** O usuário logado não pode bloquear a si mesmo.

### H12.3 Meu perfil

- **a.** Vejo avatar com iniciais, nome, cargo, e-mail, celular, CPF mascarado, perfil de acesso e último acesso.
- **b.** Ao editar nome, e-mail ou celular, dado inválido mostra erro no campo; dado válido, com senha e token, salva e avisa.
- **c.** Mudar o nome muda as iniciais e o nome no avatar e no menu na hora.

### H12.4 Dados cadastrais

- **a.** Vejo as seções Empresa, Endereço, Contato, Representantes (tabela) e Conta.
- **b.** "Solicitar alteração" com o motivo gera um protocolo fictício (ALT-AAAAMMDD-NNN) e a solicitação aparece como "Em análise".

### H12.5 Segurança

- **a.** Trocar a senha eletrônica: a nova segue regras visíveis (8 dígitos, só números, sem sequência, sem todos iguais, diferente da atual), marcadas em tempo real; a confirmação precisa bater.
- **b.** Com a senha válida e o token, vejo o sucesso (a senha da demonstração continua aceita no login).
- **c.** Dispositivos: lista com o atual marcado "Este computador"; remover outro pede confirmação; o atual não pode ser removido.
- **d.** Token: status e série mascarada; "Bloquear token" (com confirmação) e "Ativar novo token" (passos com código fictício).
- **e.** Histórico de acessos: os últimos 10 (data, hora, dispositivo, resultado).

### H12.7 Notificações

- **a.** O sino mostra o contador de não lidas; ao clicar, abre o painel com as mais recentes e "Ver todas as notificações" leva a `/banco/conta/notificacoes`.
- **b.** A página filtra por Todas, Não lidas e tipo (Transações, Segurança, Aprovações, Avisos).
- **c.** Marcar uma, ou "Selecionar tudo" e "Marcar como lidas", diminui o contador do sino na hora.
- **d.** "Limpar" (com confirmação) tira as selecionadas; lista vazia mostra o estado vazio.
- **e.** Notificação com destino leva à tela certa.

## Critérios de aceite de Limites, Tarifas e Ajuda (P11)

### H12.1 Limites

- **a.** Ao abrir Limites, vejo por tipo (Pix, TED, TEF, Pagamentos, Saque e Compras) o total, o usado e o disponível, separados por diurno e noturno, com barra de uso; trilha "Início › Limites". Os valores batem com o card Limites da Home.
- **b.** "Ajustar" pede o novo valor (até o máximo do pacote, mostrado na tela) e a confirmação com token; o novo limite aparece na hora e no card da Home.
- **c.** Um pedido acima do máximo mostra "Pedido de aumento enviado para análise" e o limite não muda; o tipo fica com o selo "Em análise".
- **d.** Em Horários, vejo as faixas diurno e noturno e posso mudar o início do noturno (19h, 20h, 21h ou 22h).
- **e.** "Ocultar valores" esconde todos os valores.

### H12.8 Tarifas

- **a.** Ao abrir Tarifas, vejo o pacote atual (nome, mensalidade, o que inclui) e a tabela de tarifas avulsas (TED, boleto emitido, boleto pago, Pix PJ, saque e segunda via de cartão) com valor e quantidade gratuita.
- **b.** A busca da tabela filtra pelo nome do serviço.
- **c.** O bloco "Cobradas neste mês" mostra as tarifas debitadas no mês (do razão, canal Tarifa) com o total.

### H12.9 Ajuda

- **a.** Ao abrir Ajuda, vejo a busca em destaque e as categorias (Pix, Transferências, Cobrança, Cartões, Crédito, Acesso e segurança), cada uma com 4 perguntas em sanfona.
- **b.** Digitar na busca mostra só as perguntas que contêm o termo, com ele destacado; sem resultado, aparece o estado vazio com "Falar com o atendimento".
- **c.** Numa resposta aberta, "Ajudou" ou "Não ajudou" mostra "Obrigado pela avaliação" e a escolha fica marcada, inclusive depois de recarregar.
- **d.** O bloco de atendimento mostra telefones e horário fictícios e o botão de chat "Em breve".

## Critérios de aceite de Multicontas (P12)

### H12.10 Multicontas

- **a.** Ao abrir Multicontas, vejo o saldo total somado, a quantidade de contas e o total agendado, e uma linha por conta (empresa, CNPJ mascarado, agência e conta, saldo, entradas e saídas do dia e agendado).
- **b.** A seção "Próximos 7 dias" mostra entradas e saídas previstas por dia, somando todas as contas, em barras simples.
- **c.** "Acessar esta conta" troca a sessão para aquela conta e leva à Home dela; o topo mostra a empresa nova.
- **d.** A conta atual vem marcada como "Conta atual" e sem o botão de acessar.
- **e.** "Ocultar valores" esconde todos os valores.
