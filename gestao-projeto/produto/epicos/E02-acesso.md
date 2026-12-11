# E2 · Acesso

**Onda 1 · Tamanho M · SDD: [E02](../sdd/E02-acesso.md)**

## Objetivo

O login é a primeira tela do banco com a marca do visitante. Precisa ser bonito, seguro na aparência (senha e token) e não travar a demonstração: qualquer dado de teste válido entra.

## Telas do Figma

Login (3 layouts), Multicontas (escolha de conta), modais de senha e token (já no catálogo).

## Features

| #    | Feature                | Histórias |
| ---- | ---------------------- | --------- |
| F2.1 | Login nos 3 layouts    | H2.1      |
| F2.2 | Confirmação por token  | H2.2      |
| F2.3 | Escolha da conta       | H2.3      |
| F2.4 | Esqueci a senha (demo) | H2.4      |
| F2.5 | Sair                   | H2.5      |

## Histórias

### H2.1 Entrar no banco

**Como** usuário, **quero** entrar com CPF e senha, **para** acessar a conta da empresa.

- **Dado** que estou no login, **quando** a tela abre, **então** ela segue o layout, o fundo e o logo da marca escolhida.
- **Dado** que digito um CPF válido e qualquer senha de 6 dígitos no teclado virtual, **quando** clico em "Entrar", **então** sigo para o token.
- **Dado** que digito um CPF inválido, **quando** saio do campo, **então** vejo "CPF inválido" no próprio campo, e "Entrar" não avança.
- **Dado** que estou na demonstração, **quando** olho o login, **então** vejo uma dica com um CPF de exemplo para entrar.

- **Dado** que abro o login no tablet em pé, **quando** a tela carrega, **então** a imagem lateral vira faixa no topo e o formulário fica centralizado, legível e sem rolagem lateral.

### H2.2 Confirmar com token

**Como** usuário, **quero** confirmar a entrada com o token do app, **para** ter mais segurança.

- **Dado** que passei pela senha, **quando** a janela de token abre, **então** o texto cita o aplicativo com o nome da marca.
- **Dado** que digito qualquer token de 6 números diferente de 000000, **quando** clico em "Autenticar", **então** entro no portal.
- **Dado** que digito 000000, **quando** clico em "Autenticar", **então** vejo "Token inválido ou expirado" e continuo na janela.

### H2.3 Escolher a conta

**Como** usuário com mais de uma empresa, **quero** escolher a conta, **para** operar a certa.

- **Dado** que meu usuário tem 3 contas fictícias, **quando** passo pelo token, **então** vejo a lista com razão social, banco, agência e conta.
- **Dado** que escolho uma conta, **quando** entro no portal, **então** o topo mostra os dados dela.
- **Dado** que estou no portal, **quando** uso "Trocar de conta" no topo, **então** volto à lista sem sair do banco.

### H2.4 Esqueci a senha

**Como** usuário, **quero** recuperar a senha, **para** não ficar sem acesso.

- **Dado** que estou no login, **quando** clico em "Esqueci a senha", **então** abre um fluxo curto (CPF, código, nova senha) de demonstração.
- **Dado** que termino o fluxo, **quando** confirmo, **então** vejo "Senha alterada" e volto ao login, sem nada ser enviado.

### H2.5 Sair

**Como** usuário, **quero** sair com segurança, **para** ninguém usar a minha conta.

- **Dado** que estou no portal, **quando** clico em "Sair" no menu do avatar, **então** volto ao login.
- **Dado** que saí, **quando** tento voltar com o botão do navegador, **então** caio no login, não no portal.
- **Dado** que saí, **quando** entro de novo, **então** a marca, o tema e a Home organizada continuam como eu deixei.
