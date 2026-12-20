# E16 · App da conta PJ

**Canal mobile · Tamanho G · PO: PO Conta · Situação do épico: em refinamento (a menos adiantada das histórias; Expo no repositório, versões de teste) · Escrito pelo PM em 18/12/2026 · 3C revisado pelo PO Conta em 19/12/2026 (situação por história abaixo)**

Padrão de escrita: [backlog/README.md](../backlog/README.md). Visão geral: [índice](../backlog/indice.md).

## Objetivo

Levar o essencial da conta da empresa para o celular: entrar, ver saldo e extrato, pagar Pix, transferir e aprovar. **Um app por parceiro nas lojas, com código único** (Q14.12, Tide, 18/12/2026): o ID do parceiro vai no build, a marca e o conteúdo vêm do servidor e do CMS, e mudança pequena chega por atualização remota (EAS Update). O app **não decide nada sozinho**: fala só com o BFF do IB (E18), que é o mesmo do web.

## Por que agora

- **Valor.** Parceiro que vende banco digital sem app perde a venda. O app é metade da proposta de marca branca.
- **Risco.** Se o app nascer com regra própria, web e app passam a divergir em permissão e valor. Por isso a regra é uma só, no servidor (E18, E17).
- **Dependência.** Login e escolha de conta dependem do E14 (identidade e domínio); permissão depende do E14 (F14.4 e F14.5).

## Telas

Protótipo do app do Tide (Figma, páginas de app, em `.figma-cache/`): Login, Home, Extrato, Pix (enviar, QR Code, chaves), Transferir e Aprovações. O que o protótipo ainda não mostra (acesso negado, aviso de versão, modo demonstração) é do design.

## Features

| #     | Feature                    | Histórias              |
| ----- | -------------------------- | ---------------------- |
| F16.1 | Entrar e escolher a conta  | H16.1, H16.2           |
| F16.2 | Início, saldo e extrato    | H16.3                  |
| F16.3 | Pix no celular             | H16.4, H16.5           |
| F16.4 | Transferir entre contas    | H16.6                  |
| F16.5 | Aprovar pelo celular       | H16.7                  |
| F16.6 | Segurança no aparelho      | H16.8, H16.9           |
| F16.7 | Aparência e marca          | H16.10                 |
| F16.8 | Distribuição e atualização | H16.11, H16.12, H16.13 |

**Permissão no app** não tem história própria aqui: é a **H14.12** (mesma regra do web). As histórias abaixo assumem que menu e telas seguem a matriz do usuário.

## Regras de negócio do épico

- **RN-16.1** Um app por parceiro, código único, ID do parceiro no build. Fonte: Tide, Q14.12 (18/12/2026).
- **RN-16.2** O app usa o **mesmo BFF** do web. A única diferença é o atributo `canal` (`app`) e a forma de enviar o parceiro e a sessão. Fonte: Tide (18/12/2026); SDD-B1, seção 1.4.
- **RN-16.3** O app nunca guarda saldo, permissão ou regra como verdade: tudo vem do servidor a cada abertura de tela. Fonte: proposta do PM, decorre da RN-16.2 e do SDD-B1.
- **RN-16.4** Senha, token e sessão vivem no armazenamento seguro do aparelho, nunca em texto aberto. Fonte: SDD-B1, seção 1.4 (`expo-secure-store`).
- **RN-16.5** Mudança nativa, nova permissão do aparelho ou biblioteca nativa exige versão nova nas lojas; só texto, imagem e lógica de tela vão por atualização remota. Fonte: Tide, resposta h (18/12/2026), e nota técnica do E14.

## Histórias

### F16.1 · Entrar e escolher a conta

#### H16.1 Entrar no app com CPF, senha e token

**Situação:** em dev.

**Cartão.** Como pessoa que usa o app do banco, quero entrar com CPF, senha e token, para acessar a conta da minha empresa pelo celular.

**Conversa.**

- SDD: **SDD-B1** (login, sessão e canal) e **SDD-01** (identidade e vínculo).
- **RN-16.6** O parceiro vem do build (`X-Parceiro`), não de um endereço digitado. A pessoa nunca vê lista de parceiros. Fonte: Tide, Q14.5 e Q14.12.
- **RN-16.7** Mesma identidade do web: CPF, senha e token valem nos dois canais. Fonte: Tide, Q14.5.
- **RN-16.8** Na demonstração, qualquer senha de 6 dígitos e qualquer token diferente de `000000` entram, como no web (H2.1 e H2.2). Fonte: existente.

**Confirmação.**

- **a. Dado** o app do parceiro Aurora (ID no build), **quando** abro o login, **então** vejo o logo, o nome e as cores do Aurora e nenhum campo de parceiro ou endereço. (RN-16.6)
- **b. Dado** um CPF válido e uma senha de 6 dígitos, **quando** confirmo, **então** o app pede o token e, aceito o token, abre a conta (ou a escolha de conta, H16.2). (RN-16.7, RN-16.8)
- **c. Dado** um CPF inválido, **quando** saio do campo, **então** vejo "CPF inválido" no campo e "Entrar" não avança.
- **d. Dado** o token `000000`, **quando** confirmo, **então** vejo o erro e posso tentar de novo, sem perder o CPF. (RN-16.8)

#### H16.2 Escolher e trocar a conta no app

**Situação:** pronto para dev (3C completo; depende da F14.3 do E14 e aguarda a revisão do PM).

**Cartão.** Como pessoa com acesso a mais de uma conta, quero escolher e trocar de conta no app, para operar a empresa certa.

**Conversa.**

- SDD: **SDD-B1** (escolha e troca de conta) e **SDD-01** (vínculos por parceiro).
- **RN-16.9** A lista traz só as contas do parceiro do app. Fonte: Tide, Q14.5 (RN-28 do E14).
- **RN-16.10** Ao trocar de conta, menu e telas passam a seguir o tipo de acesso e a matriz da conta nova, na hora. Fonte: RN-11 do E14.

**Confirmação.**

- **a. Dado** um CPF com uma só conta, **quando** passo pelo token, **então** entro direto no início, sem lista. (RN-09 do E14)
- **b. Dado** um CPF com várias contas do mesmo parceiro, **quando** passo pelo token, **então** vejo razão social, agência e conta de cada uma e escolho. (RN-16.9)
- **c. Dado** que estou no app, **quando** troco de conta, **então** saldo, extrato e menu passam a ser os da conta nova. (RN-16.10)
- **d. Dado** um CPF com contas em dois parceiros, **quando** entro pelo app de um deles, **então** não vejo as contas do outro. (RN-16.9)

### F16.2 · Início, saldo e extrato

#### H16.3 Ver saldo e extrato no celular

**Situação:** em dev.

**Cartão.** Como usuário no celular, quero ver o saldo e o extrato da conta, para conferir o caixa onde estiver.

**Conversa.**

- SDD: **SDD-B1** (agregação do início) e **SDD-03** (extrato, filtros e paginação).
- **RN-16.11** Valor em reais com duas casas; o app só formata, a conta é feita no servidor em centavos. Fonte: SDD-00, R-04.
- **RN-16.12** "Ocultar valores" vale em todo o app, como no web (H3.3). Fonte: existente.

**Confirmação.**

- **a. Dado** que entrei na conta, **quando** abro o início, **então** vejo o saldo e os últimos lançamentos, do mais recente ao mais antigo. (RN-16.11)
- **b. Dado** que ativei "Ocultar valores", **quando** olho início e extrato, **então** todo valor aparece como "R$ •••". (RN-16.12)
- **c. Dado** um extrato longo, **quando** rolo até o fim, **então** carregam mais lançamentos sem repetir nenhum.
- **d. Dado** que a rede caiu, **quando** abro o extrato, **então** vejo o aviso de falha com "Tentar de novo", sem tela em branco.

### F16.3 · Pix no celular

#### H16.4 Pagar Pix pelo celular (chave, copia e cola, QR Code pela câmera)

**Situação:** em dev (limite noturno e regras do arranjo seguem em **verificar**, no E6).

**Cartão.** Como usuário no celular, quero pagar um Pix por chave, por copia e cola ou apontando a câmera para o QR Code, para quitar uma cobrança sem digitar.

**Conversa.**

- SDD: **SDD-05** (Pix) e **SDD-B1** (rotas e permissão). Regras de tela herdam as da **H6.2** e da **H6.10** do E6.
- **RN-16.13** A câmera só é pedida na primeira leitura de QR Code. Sem permissão, a leitura por imagem e o copia e cola continuam disponíveis. Fonte: proposta do PM (espelha H6.10-c).
- **RN-16.14** Confirmação de pagamento pede senha e token (ou biometria, H16.8), como no web. Fonte: existente (H6.2-e).
- **RN-16.15** Pix acima do limite ou do saldo é recusado com o motivo; Pix acima da alçada vai para Aprovações. Fonte: SDD-00 (R-09, R-20), RN-20 do E14. Limite noturno e outras regras do arranjo: ver E6 e **verificar** no Regulamento Pix (consulta pendente em 18/12/2026).

**Confirmação.**

- **a. Dado** que abro Pagar com Pix, **quando** digito uma chave válida, **então** vejo nome e documento mascarado de quem recebe antes de confirmar. (RN-16.14)
- **b. Dado** que escolho QR Code, **quando** permito a câmera e aponto para um QR Code Pix, **então** vejo quem recebe, a cidade e o valor. (RN-16.13)
- **c. Dado** que neguei a câmera, **quando** abro a leitura de QR Code, **então** vejo como liberar nos ajustes e posso colar o código, sem erro. (RN-16.13)
- **d. Dado** um valor acima do saldo, **quando** confirmo, **então** o app mostra o motivo e nada é enviado. (RN-16.15)
- **e. Dado** que confirmei com senha e token, **quando** o Pix é feito, **então** vejo o comprovante com valor, favorecido, data e identificador. (RN-16.14)

#### H16.5 Receber Pix: cobrar com QR Code e minhas chaves

**Situação:** pronto para dev (3C completo; entra na segunda versão de loja se a Q16.1 seguir a recomendação; aguarda a revisão do PM).

**Cartão.** Como usuário no celular, quero gerar um QR Code de cobrança e ver minhas chaves Pix, para receber de um cliente na hora.

**Conversa.**

- SDD: **SDD-05** (Pix). Regras de tela herdam as da **H6.5** e da **H6.6**.
- **RN-16.16** Cobrar exige uma chave ativa da conta; sem chave, o app leva a cadastrar. Fonte: existente (H6.5-c).
- **RN-16.17** Cadastrar e excluir chave pede senha e token. Fonte: existente (H6.6).

**Confirmação.**

- **a. Dado** que tenho uma chave ativa, **quando** gero um QR Code com valor e descrição, **então** vejo a imagem e o código copia e cola, e posso compartilhar. (RN-16.16)
- **b. Dado** que não tenho chave, **quando** abro Cobrar, **então** vejo o aviso e o caminho para cadastrar uma chave. (RN-16.16)
- **c. Dado** que excluo uma chave, **quando** confirmo com senha e token, **então** ela some da lista. (RN-16.17)

### F16.4 · Transferir entre contas

#### H16.6 Transferir entre contas do mesmo banco (TEF)

**Situação:** pronto para dev (3C completo; depende do SDD-04 e aguarda a revisão do PM).

**Cartão.** Como usuário no celular, quero transferir para outra conta do mesmo banco, para mover dinheiro entre empresas do grupo sem abrir o computador.

**Conversa.**

- SDD: **SDD-04** (transferências e aprovações) e **SDD-00** (lançamento em partidas dobradas, idempotência).
- **RN-16.18** O envio é **idempotente**: tocar duas vezes em "Confirmar" ou perder a rede no meio não gera dois débitos. Fonte: SDD-00, seção 6.2.
- **RN-16.19** Conta destino de outro parceiro nunca é aceita nem revelada. Fonte: RN-05 do E14.

**Confirmação.**

- **a. Dado** saldo suficiente, **quando** informo conta de destino, valor e confirmo com senha e token, **então** vejo o comprovante e o saldo cai na hora. (RN-16.18)
- **b. Dado** que toquei duas vezes em "Confirmar", **quando** olho o extrato, **então** há **um** só débito. (RN-16.18)
- **c. Dado** uma conta de destino que não existe para o meu parceiro, **quando** confirmo, **então** vejo "Conta não encontrada", sem dizer se existe em outro parceiro. (RN-16.19)
- **d. Dado** um valor acima da minha alçada, **quando** confirmo, **então** vejo "Enviado para aprovação" e o saldo não muda. (RN-20 do E14)

### F16.5 · Aprovar pelo celular

#### H16.7 Aprovar ou reprovar uma operação pelo celular

**Situação:** em refinamento (as regras vêm do E9, que o PO Pagamentos ainda detalha no P64).

**Cartão.** Como aprovador, quero aprovar ou reprovar pelo celular o que espera a minha alçada, para liberar um pagamento sem esperar chegar ao escritório.

**Conversa.**

- SDD: **SDD-04** (Aprovações) e **SDD-02** (permissão Aprovar e alçada). Regras de negócio herdam as do **E9** e as **RN-20, RN-35 e RN-38 do E14**.
- **RN-16.20** Só vê Aprovações quem tem Aprovar em alguma linha da matriz (e o Master). Fonte: RN-35 do E14.
- **RN-16.21** Ninguém aprova o que ele mesmo iniciou. Fonte: RN-38 do E14.
- **RN-16.22** Aprovar e reprovar pedem senha e token ou biometria. Fonte: existente (E9).

**Confirmação.**

- **a. Dado** um aprovador com operações dentro da alçada, **quando** abro Aprovações, **então** vejo só o que cabe na minha alçada e não vejo o que eu iniciei. (RN-16.20, RN-16.21)
- **b. Dado** um operador sem Aprovar, **quando** abro o app, **então** Aprovações não aparece. (RN-16.20)
- **c. Dado** que aprovo com biometria, **quando** confirmo, **então** a operação segue e o histórico mostra quem aprovou e quando. (RN-16.22)
- **d. Dado** que reprovo, **quando** informo o motivo e confirmo, **então** a operação sai da fila e o autor é avisado. (RN-16.22)

### F16.6 · Segurança no aparelho

#### H16.8 Entrar e confirmar com biometria

**Situação:** em dev (RN-16.25 e a Q16.2 continuam abertas).

**Cartão.** Como usuário no celular, quero entrar e confirmar operações com a digital ou o rosto, para ser rápido sem enfraquecer a segurança.

**Conversa.**

- SDD: **SDD-B1** (sessão e confirmação sensível); a biometria é recurso do aparelho, e o servidor continua exigindo o segundo fator que o SDD definir.
- **RN-16.23** A biometria só **substitui a digitação** da senha no aparelho; ela não cria outro login. Se o aparelho perder o cadastro biométrico, volta a senha. Fonte: proposta do PM.
- **RN-16.24** Habilitar biometria exige entrar antes com senha e token. Fonte: proposta do PM.
- **RN-16.25** Regra do Banco Central sobre autenticação do cliente no mobile: **verificar** (consulta pendente em 18/12/2026).

**Confirmação.**

- **a. Dado** que ativei a biometria depois de entrar com senha e token, **quando** abro o app, **então** posso entrar com a digital ou o rosto. (RN-16.24)
- **b. Dado** que a biometria falhou três vezes, **quando** tento de novo, **então** o app pede a senha. (RN-16.23)
- **c. Dado** que removi a biometria do aparelho, **quando** abro o app, **então** vejo o login normal e a opção some. (RN-16.23)

#### H16.9 Sessão que expira e que a empresa pode encerrar

**Situação:** em refinamento (o tempo de expiração é decisão do SDD-B1; ver Q2.2 do E2).

**Cartão.** Como Master da conta, quero que a sessão do app acabe sozinha e que eu possa encerrar todas as sessões de um usuário, para limitar o estrago de um celular perdido.

**Conversa.**

- SDD: **SDD-B1** (sessão, expiração) e **SDD-01** (encerrar sessões).
- **RN-16.26** Sessão parada por 15 minutos pede login de novo. O valor é proposta do PM e o tempo final é decidido no SDD-B1. Fonte: proposta do PM.
- **RN-16.27** "Encerrar todas as sessões" (E14, X8) derruba também o app. Fonte: Tide, Q14.10 e X8.

**Confirmação.**

- **a. Dado** que deixei o app parado além do tempo, **quando** volto, **então** vejo o login e nenhuma tela mostra dado da conta. (RN-16.26)
- **b. Dado** que o Master encerrou todas as sessões do meu usuário, **quando** uso o app, **então** a próxima ação leva ao login. (RN-16.27)
- **c. Dado** que o app foi para segundo plano e voltei antes do tempo limite, **quando** abro de novo, **então** continuo na tela em que estava, sem pedir login. (RN-16.26)

### F16.7 · Aparência e marca

#### H16.10 Tema claro e escuro e marca do parceiro

**Situação:** em dev.

**Cartão.** Como usuário no celular, quero o app com a marca do meu banco e nos temas claro e escuro, para reconhecer o banco e ler bem em qualquer luz.

**Conversa.**

- SDD: **SDD-B1** (entrega da marca) e CMS (E15). Regras de tema herdam as da **H3.4**.
- **RN-16.28** No tema claro o fundo é branco e o cabeçalho segue o tema (não fica escuro). Fonte: regra de tema do Tide (H3.4 do E3) e correção do cartão P39 (cabeçalho do app no tema claro).
- **RN-16.29** A marca (logo, nome, cores) vem do servidor, nunca de arquivo do aparelho, salvo o ícone do app e a imagem de abertura. Fonte: Tide, Q14.12.

**Confirmação.**

- **a. Dado** o tema claro, **quando** abro qualquer tela, **então** fundo e cabeçalho são claros e o texto tem contraste legível. (RN-16.28)
- **b. Dado** que o parceiro mudou a cor no CMS e a publicou, **quando** reabro o app, **então** a cor nova aparece sem instalar versão nova. (RN-16.29)
- **c. Dado** dois apps de parceiros diferentes no mesmo aparelho, **quando** abro cada um, **então** cada um mostra só a marca do seu parceiro. (RN-16.1)

### F16.8 · Distribuição e atualização

#### H16.11 Abrir o app em modo demonstração

**Situação:** em dev.

**Cartão.** Como comercial da Sinergia, quero abrir o app sem servidor, com dados fictícios, para mostrar o app numa reunião sem depender de rede.

**Conversa.**

- SDD: nenhum (é recurso de demonstração). O modo demonstração **nunca** vai para a build de loja.
- **RN-16.30** O modo demonstração usa dados fictícios, tem faixa visível "Demonstração" e não fala com o core. Fonte: proposta do PM.
- **RN-16.31** Só entra em build de teste. Fonte: proposta do PM (evita o cliente de verdade ver conta de mentira).

**Confirmação.**

- **a. Dado** a build de demonstração, **quando** abro o app, **então** entro numa conta fictícia, com a faixa "Demonstração" em todas as telas. (RN-16.30)
- **b. Dado** a build de loja, **quando** procuro o modo demonstração, **então** ele não existe. (RN-16.31)
- **c. Dado** o modo demonstração, **quando** faço um Pix, **então** nada é enviado ao core e o comprovante diz que é de demonstração. (RN-16.30)

#### H16.12 Instalar a versão de teste no celular

**Situação:** em dev.

**Cartão.** Como Tide ou time da Sinergia, quero instalar uma versão de teste do app no celular, para conferir os critérios no aparelho de verdade.

**Conversa.**

- SDD: nenhum. Gerado pelo pipeline do app (EAS); publicação nas lojas é a H16.13 e o painel de publicação é a **H19.11**.
- **RN-16.32** A versão de teste identifica o parceiro e o ambiente na tela de configurações do app. Fonte: proposta do PM.

**Confirmação.**

- **a. Dado** o arquivo de teste gerado, **quando** instalo num celular Android, **então** o app abre e mostra a marca do parceiro escolhido no build. (RN-16.1)
- **b. Dado** o app instalado, **quando** abro Ajustes > Sobre, **então** vejo a versão, o parceiro e o ambiente. (RN-16.32)
- **c. Dado** o link de instalação de uma versão de teste, **quando** a abro num celular sem convite para o teste, **então** a instalação é recusada com uma mensagem clara e nenhum dado é exposto. (RN-16.31)

#### H16.13 Receber mudança pequena sem passar pela loja

**Situação:** em refinamento (falta o SDD do pipeline do app, do arquiteto).

**Cartão.** Como parceiro, quero que uma correção pequena chegue aos meus clientes sem esperar a aprovação da loja, para corrigir rápido um erro de tela.

**Conversa.**

- SDD: pipeline do app (a escrever pelo arquiteto) e CMS (E15) para conteúdo.
- **RN-16.5** vale aqui: só lógica de tela e conteúdo vão por atualização remota. Fonte: Tide, resposta h.
- **RN-16.33** Atualização remota **não pode** mudar regra de dinheiro nem permissão: isso é do servidor. Fonte: RN-16.3.

**Confirmação.**

- **a. Dado** uma correção de texto publicada por atualização remota, **quando** o cliente abre o app, **então** vê o texto novo sem baixar versão nova. (RN-16.5)
- **b. Dado** uma mudança que exige biblioteca nativa, **quando** tento publicá-la por atualização remota, **então** o pipeline recusa e pede versão nova da loja. (RN-16.5)
- **c. Dado** uma atualização remota que mudaria regra de dinheiro ou permissão, **quando** a revisão confere o pacote, **então** ela é recusada, porque essa regra é só do servidor. (RN-16.33)
- **d. Dado** uma atualização remota com defeito, **quando** o time a retira, **então** o app volta à versão anterior na próxima abertura. (RN-16.5; **verificar** no SDD do pipeline)

## Fora do escopo

Notificações push; cartões e crédito no app; cobrança no app; abertura de conta pelo app; app de retaguarda. Entram quando o Tide pedir, como novas features deste épico.

## Perguntas ao Tide

- **Q16.1.** Quais telas do app entram na primeira versão de loja além das desta lista? (Proposta do PM: as de F16.1 a F16.4 e F16.6; Aprovações e Receber Pix na segunda.)
- **Q16.2.** O app aceita biometria **como segundo fator** ou só como atalho de digitação? (Proposta do PM: só atalho, RN-16.23.)
