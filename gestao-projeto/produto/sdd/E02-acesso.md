# SDD · E2 Acesso

Épico: [E2](../epicos/E02-acesso.md) · Status: pronta para construir

## Decisões técnicas do épico

- **Sessão de demonstração:** `src/demo/session.ts` com `{ userId, accountId, startedAt }` em `sessionStorage` (`ib:session`). Nenhuma senha ou token é guardado, nem em memória depois de usado.
- **Rotas:** `/entrar` (login), `/entrar/token`, `/entrar/conta`, `/esqueci-a-senha`; o portal (`/banco/*`) fica atrás de `RequireSession`, que redireciona para `/entrar`.
- **Usuários e contas:** `src/demo/usuarios.ts` com 1 usuário e 3 contas fictícias (razões sociais inventadas, CNPJs gerados válidos e marcados como fictícios).

- **Moldura:** `AuthFrame.tsx` aplica os 3 layouts a login, escolha de conta e esqueci a senha; no tablet em pé a imagem vira faixa no topo. Até o E3, `/banco` mostra `PortalProvisorio` (conta, trocar, sair).

## H2.1 · Entrar

- **Arquivos:** `src/features/acesso/LoginScreen.tsx` com 3 layouts (`split-left`, `split-right`, `background-card`) lidos de `brand.login.layout`; campo CPF com máscara e validação de dígitos (`src/lib/cpf.ts`); senha pelo `PasswordDialog` do catálogo.
- **Comportamento:** CPF inválido → erro no blur e no envio; senha com 6 teclas → segue para token; dica com CPF de exemplo fictício.
- **Testes:** `acesso.test.tsx` · `H2.1-a segue o layout da marca` (3 casos), `H2.1-b CPF válido e senha seguem`, `H2.1-c CPF inválido`, `H2.1-d dica visível`, `cpf.test.ts` para a validação.

## H2.2 · Token

- **Comportamento:** `TokenDialog` do catálogo; `000000` → erro; outro código cria a sessão.
- **Testes:** `H2.2-a texto com o nome da marca`, `H2.2-b token válido entra`, `H2.2-c 000000 mostra erro`.

## H2.3 · Escolher a conta

- **Arquivos:** `AccountPicker.tsx` (uma linha clicável por empresa, a atual marcada com `aria-current`), reaproveitado no "Trocar de conta" do topo (E3).
- **Testes:** `H2.3-a lista as 3 contas`, `H2.3-b conta escolhida aparece no topo`, `H2.3-c trocar sem sair`.

## H2.4 · Esqueci a senha

- **Arquivos:** `ForgotPassword.tsx`: 3 passos (CPF, código de 6 números, nova senha digitada duas vezes) e sucesso.
- **Testes:** `H2.4-a percorre os 3 passos`, `H2.4-b termina em "Senha alterada" sem chamada externa` (garante que nenhum `fetch` acontece).

## H2.5 · Sair

- **Comportamento:** limpa `ib:session` e navega com `replace` para `/entrar`; `RequireSession` impede voltar pelo histórico; marca, tema e layout da Home (em `localStorage`) ficam.
- **Testes:** `H2.5-a sair volta ao login`, `H2.5-b voltar no histórico cai no login`, `H2.5-c preferências mantidas`.
