# E2 · Acesso

**Onda 1 · Tamanho M · PO: PO Conta · SDD: [E02](../sdd/E02-acesso.md) · Situação: em dev (aguardando o aceite do Tide) · 3C completo em 19/12/2026**

Padrão de escrita: [backlog/README.md](../backlog/README.md). Visão geral: [índice](../backlog/indice.md).

## Objetivo

O login é a primeira tela do banco com a marca do visitante. Precisa ser bonito, seguro na aparência (senha e token) e não travar a demonstração: qualquer dado de teste válido entra.

## Telas do Figma

Login (3 layouts), Multicontas (escolha de conta), modais de senha e token (já no catálogo).

## Features

| #    | Feature                | Histórias | Situação |
| ---- | ---------------------- | --------- | -------- |
| F2.1 | Login nos 3 layouts    | H2.1      | em dev   |
| F2.2 | Confirmação por token  | H2.2      | em dev   |
| F2.3 | Escolha da conta       | H2.3      | em dev   |
| F2.4 | Esqueci a senha (demo) | H2.4      | em dev   |
| F2.5 | Sair                   | H2.5      | em dev   |

## Como este épico se liga ao E14

Este épico descreve o acesso **da demonstração**, que já está no código. O E14 (do PM, em revisão) troca os dados simulados por identidade única, vínculo por parceiro e permissão por usuário. Onde o E14 muda uma regra daqui, a história cita a regra dele (RN-08 a RN-12 e RN-28 do E14) e **o critério daqui continua valendo na demonstração** até a F14.3 entrar. Nada do E14 foi alterado neste cartão.

## Perguntas em aberto ao Tide (não travam a demonstração)

- **Q2.1 [aberto]** Quantas senhas erradas bloqueiam o acesso, por quanto tempo e como a pessoa desbloqueia? Recomendação: 5 tentativas, bloqueio de 30 minutos e desbloqueio pelo "Esqueci a senha" ou pelo Master. Sem fonte de norma; vale como proposta até o Tide decidir.
- **Q2.2 [aberto]** Quanto tempo de inatividade derruba a sessão do web? Recomendação: 15 minutos, o mesmo valor proposto para o app (RN-16.26 do E16), a fechar no SDD-B1.
- **Q2.3 [aberto]** No produto real, o "Esqueci a senha" valida a pessoa por quê (código por e-mail, por SMS ou token)? Recomendação: código por e-mail e celular cadastrados, mais o token. Regra do Banco Central sobre autenticação do cliente: **verificar** em bcb.gov.br (consulta pendente em 19/12/2026).

## Regras de negócio do épico

- **RN-2.1** Na demonstração, qualquer CPF válido e qualquer senha de 6 dígitos entram. Fonte: existente (H2.1).
- **RN-2.2** O CPF só é válido se o dígito verificador bater; o erro aparece ao sair do campo. Fonte: existente.
- **RN-2.3** A senha é digitada num teclado virtual de números; o campo nunca mostra a senha em texto. Fonte: existente.
- **RN-2.4** Na demonstração, qualquer token de 6 números diferente de `000000` vale; `000000` é o caso de erro. Fonte: existente (H2.2).
- **RN-2.5** O fluxo é sempre CPF e senha, depois token, depois (se houver mais de uma conta) escolha da conta. Fonte: existente.
- **RN-2.6** O login mostra a marca (logo, nome, cores, fundo e layout) do parceiro e nunca um dado de outro parceiro. Fonte: existente (H1.4) e RN-06 do E14.
- **RN-2.7** Senha, token e CPF nunca ficam gravados em texto aberto no navegador, e nada deles vai para registro de erro. Fonte: proposta do PO, decorre de boa prática de segurança; o SDD-B1 confirma o desenho.
- **RN-2.8** Sair encerra a sessão e apaga os dados da conta da memória da tela; a marca, o tema e a Home organizada são preferências da pessoa e **não** são apagadas. Fonte: existente (H2.5).
- **RN-2.9** Dados pessoais do login (CPF) seguem a LGPD (Lei 13.709/2018): uso só para autenticar. Fonte: Lei 13.709/2018, art. 6º, incisos I e III (finalidade e necessidade); **verificar** o texto na consulta do Planalto, pendente em 19/12/2026.

## Histórias

### F2.1 · Login nos 3 layouts

#### H2.1 Entrar no banco

**Situação:** em dev.

**Cartão.** Como usuário da empresa, quero entrar com CPF e senha, para acessar a conta da empresa.

**Conversa.**

- **RN-2.1, RN-2.2, RN-2.3 e RN-2.6** valem aqui.
- A demonstração mostra uma dica com um CPF de exemplo (Marina Duarte, CPF de teste). Essa dica **nunca** aparece na build de produção.
- Fora do escopo desta história: bloqueio por tentativas (Q2.1) e recuperação de senha (H2.4).

**Confirmação.**

- **a. Dado** que estou no login, **quando** a tela abre, **então** ela segue o layout, o fundo e o logo da marca escolhida. (RN-2.6)
- **b. Dado** um CPF válido e qualquer senha de 6 dígitos no teclado virtual, **quando** clico em "Entrar", **então** sigo para o token. (RN-2.1, RN-2.5)
- **c. Dado** um CPF inválido, **quando** saio do campo, **então** vejo "CPF inválido" no próprio campo, e "Entrar" não avança. (RN-2.2)
- **d. Dado** a senha com menos de 6 dígitos, **quando** olho o botão "Entrar", **então** ele continua desabilitado e nenhum valor da senha aparece na tela. (RN-2.3)
- **e. Dado** que estou na demonstração, **quando** olho o login, **então** vejo uma dica com um CPF de exemplo para entrar. (RN-2.1)
- **f. Dado** que abro o login no tablet em pé, **quando** a tela carrega, **então** a imagem lateral vira faixa no topo e o formulário fica centralizado, legível e sem rolagem lateral. (RN-2.6)
- **g. Dado** que só uso o teclado, **quando** percorro a tela com Tab, **então** o foco passa por CPF, teclado virtual, "Esqueci a senha" e "Entrar" nessa ordem, sempre visível. (acessibilidade)

### F2.2 · Confirmação por token

#### H2.2 Confirmar com token

**Situação:** em dev.

**Cartão.** Como usuário da empresa, quero confirmar a entrada com o token do app, para ter mais segurança.

**Conversa.**

- **RN-2.4 e RN-2.5** valem aqui.
- O texto da janela cita o aplicativo **com o nome da marca** do parceiro, nunca um nome fixo.
- O token real (geração, validade, quantas tentativas) é do SDD-B1 e do SDD-01. Fora desta entrega.

**Confirmação.**

- **a. Dado** que passei pela senha, **quando** a janela de token abre, **então** o texto cita o aplicativo com o nome da marca. (RN-2.4)
- **b. Dado** que digito qualquer token de 6 números diferente de 000000, **quando** clico em "Autenticar", **então** entro no portal. (RN-2.4)
- **c. Dado** que digito 000000, **quando** clico em "Autenticar", **então** vejo "Token inválido ou expirado" e continuo na janela, com o CPF preservado. (RN-2.4)
- **d. Dado** que digito menos de 6 números, **quando** olho "Autenticar", **então** ele fica desabilitado. (RN-2.4)
- **e. Dado** que fecho a janela do token sem autenticar, **quando** tento abrir o portal pelo endereço, **então** caio no login. (RN-2.5)

### F2.3 · Escolha da conta

#### H2.3 Escolher a conta

**Situação:** em dev. Evolui na F14.3 (H14.6) do E14.

**Cartão.** Como usuário com mais de uma empresa, quero escolher a conta, para operar a certa.

**Conversa.**

- **RN-2.10** Quem tem uma só conta entra direto, sem lista. Fonte: proposta do PM, RN-09 do E14.
- **RN-2.11** A lista mostra razão social, banco, agência e conta de cada uma; não mostra saldo nem CNPJ completo. Fonte: existente.
- **RN-2.12** "Trocar de conta" volta à lista sem sair do banco e, ao escolher outra, o topo, o menu e as telas passam a ser os dela. Fonte: existente e RN-11 do E14.
- Na demonstração, a lista vem de uma sessão fixa de 3 contas fictícias (Atlas Comércio, Nova Rota Transportes e Ateliê Verde). Com o E14, a lista traz só as contas do parceiro do domínio (RN-28 do E14).

**Confirmação.**

- **a. Dado** que meu usuário tem 3 contas fictícias, **quando** passo pelo token, **então** vejo a lista com razão social, banco, agência e conta. (RN-2.11)
- **b. Dado** que escolho uma conta, **quando** entro no portal, **então** o topo mostra os dados dela. (RN-2.12)
- **c. Dado** que estou no portal, **quando** uso "Trocar de conta" no topo, **então** volto à lista sem sair do banco. (RN-2.12)
- **d. Dado** um usuário com uma só conta, **quando** passo pelo token, **então** entro direto, sem lista. (RN-2.10)
- **e. Dado** que troquei de conta, **quando** abro o extrato, **então** vejo os lançamentos da conta nova e nenhum da anterior. (RN-2.12)

### F2.4 · Esqueci a senha (demo)

#### H2.4 Esqueci a senha

**Situação:** em dev (só demonstração; o fluxo real depende da Q2.3).

**Cartão.** Como usuário da empresa, quero recuperar a senha, para não ficar sem acesso.

**Conversa.**

- **RN-2.13** O fluxo tem três passos: CPF, código e nova senha. Na demonstração, o código aceito é qualquer um de 6 números e **nada é enviado**. Fonte: existente.
- **RN-2.14** A nova senha tem 6 dígitos no login e segue as regras visíveis da H12.5 (RN-12.20) quando a senha eletrônica de 8 dígitos entrar. **Hoje há dois formatos (6 no login da demonstração, 8 na troca de Segurança): o PO pede ao Tide que escolha um (Q2.4).**
- **RN-2.15** Quando a identidade for única entre parceiros (E14), recuperar a senha vale para todos os parceiros vinculados, e a tela avisa. Fonte: RN-28 do E14.
- **Q2.4 [aberto]** A senha de entrada tem 6 ou 8 dígitos no produto real? Recomendação: 8 dígitos, como na tela de Segurança, e o login da demonstração continua aceitando 6 só em modo demonstração.

**Confirmação.**

- **a. Dado** que estou no login, **quando** clico em "Esqueci a senha", **então** abre um fluxo curto (CPF, código, nova senha) de demonstração. (RN-2.13)
- **b. Dado** que termino o fluxo, **quando** confirmo, **então** vejo "Senha alterada" e volto ao login, sem nada ser enviado. (RN-2.13)
- **c. Dado** um CPF inválido no primeiro passo, **quando** tento avançar, **então** vejo "CPF inválido" e não passo. (RN-2.2)
- **d. Dado** que a nova senha e a confirmação diferem, **quando** confirmo, **então** vejo o erro no campo e a senha não muda. (RN-2.14)
- **e. Dado** que abandono o fluxo no meio, **quando** volto ao login, **então** nenhuma senha foi alterada. (RN-2.13)

### F2.5 · Sair

#### H2.5 Sair

**Situação:** em dev.

**Cartão.** Como usuário da empresa, quero sair com segurança, para ninguém usar a minha conta.

**Conversa.**

- **RN-2.8** vale aqui. O texto da confirmação é "Deseja encerrar a sessão?" (definido na H12.0).
- Sessão que expira sozinha e "Encerrar todas as sessões" são do E14 (X8) e da Q2.2.

**Confirmação.**

- **a. Dado** que estou no portal, **quando** clico em "Encerrar sessão" no menu do avatar e confirmo, **então** volto ao login. (RN-2.8)
- **b. Dado** que saí, **quando** tento voltar com o botão do navegador, **então** caio no login, não no portal. (RN-2.8)
- **c. Dado** que saí, **quando** entro de novo, **então** a marca, o tema e a Home organizada continuam como eu deixei. (RN-2.8)
- **d. Dado** que a janela "Deseja encerrar a sessão?" abriu, **quando** escolho "Cancelar", **então** continuo no portal. (RN-2.8)
- **e. Dado** que saí, **quando** abro um endereço salvo de `/banco/...`, **então** vejo o login e nenhum dado da conta. (RN-2.5, RN-2.8)
