# SDD · E12 Conta e configurações (área do usuário, P13)

Épico: [E12](../epicos/E12-conta-e-configuracoes.md) · Status: entregue (H12.0, H12.2, H12.3, H12.4, H12.5, H12.7). H12.1, H12.6, H12.8, H12.9 e H12.10 são de outros pacotes.

## Decisões técnicas do épico

- **Serviços (sem `@/demo` nas telas):** `servicos.usuario` (perfil, dados cadastrais, segurança, dispositivos e, agora, edição), `servicos.notificacoes` e o domínio novo `servicos.acessos`. As telas usam `useConsulta`, `useMutacao` e `ConsultaEstado`; os dados simulados vivem em `localStorage` (`ib:usuario:<usuario>`, `ib:acessos:<conta>`, `ib:notificacoes:<usuario>`, todos v1).
- **Recursos bloqueáveis:** `conta` (pai) e `conta.perfil`, `conta.dados`, `conta.seguranca`, `conta.acessos`, `conta.notificacoes` em `src/config/recursos.ts`. O `RecursoPorRota` do router já protege as rotas.
- **Confirmação:** `useAutorizar` (`src/features/conta/comum/`) pede senha eletrônica e token, como no Pix. O token `000000` é recusado de propósito.
- **Pastas:** `src/features/conta/{perfil,dados,seguranca,acessos,notificacoes}/`, comuns em `comum/` (`usePerfil`, `ContaPageHeader`, `useAutorizar`) e rotas em `ContaRoutes.tsx` e `rotas.ts`.

## Serviço de usuário (novas operações)

| Método               | Rota REST                                         | Regra                                                                            |
| -------------------- | ------------------------------------------------- | -------------------------------------------------------------------------------- |
| `atualizarPerfil`    | `PATCH /usuarios/{usuario}/perfil`                | nome 3 a 80, e-mail válido, celular `(11) 91234-5678`; recalcula as iniciais     |
| `solicitacoes`       | `GET /usuarios/{usuario}/solicitacoes-alteracao`  | por conta; mais recente primeiro                                                 |
| `solicitarAlteracao` | `POST /usuarios/{usuario}/solicitacoes-alteracao` | motivo de 10 a 500 caracteres; protocolo `ALT-AAAAMMDD-NNN`, status `em-analise` |
| `trocarSenha`        | `POST /usuarios/{usuario}/senha`                  | nova com 8 dígitos, sem sequência, sem todos iguais, diferente da atual          |
| `removerDispositivo` | `DELETE /usuarios/{usuario}/dispositivos/{id}`    | o dispositivo atual não sai (`nao-autorizado`)                                   |
| `bloquearToken`      | `POST /usuarios/{usuario}/token/bloqueio`         | status `bloqueado`                                                               |
| `ativarNovoToken`    | `POST /usuarios/{usuario}/token/ativacao`         | código de 6 dígitos; `000000` recusado; a série nova usa os 4 últimos dígitos    |

## Serviço de acessos (novo)

| Método      | Rota REST                                     | Regra                                                                                   |
| ----------- | --------------------------------------------- | --------------------------------------------------------------------------------------- |
| `listar`    | `GET /contas/{conta}/usuarios`                | busca por nome ou e-mail; filtro por status; `eu` marca a pessoa logada                 |
| `criar`     | `POST /contas/{conta}/usuarios`               | CPF com dígito válido; e-mail único; entra como `convite-enviado`; vai para o histórico |
| `atualizar` | `PATCH /contas/{conta}/usuarios/{id}`         | perfil e alçada; cada mudança vira um registro no histórico                             |
| `bloquear`  | `POST /contas/{conta}/usuarios/{id}/bloqueio` | ninguém bloqueia a si mesmo (`nao-autorizado`)                                          |
| `perfis`    | `GET /contas/{conta}/perfis`                  | matriz fixa de permissões por perfil e área, só leitura                                 |
| `historico` | `GET /contas/{conta}/acessos/historico`       | mais recente primeiro                                                                   |

## Telas

- **H12.3 Meu perfil:** dados em cartão e painel lateral de edição, validado com o mesmo schema do serviço; o Topbar assina o serviço de usuário, então nome e iniciais mudam sozinhos (H12.3-c).
- **H12.4 Dados cadastrais:** seções Empresa, Endereço, Contato, Conta, Representantes (tabela) e Solicitações de alteração (tabela com selo "Em análise").
- **H12.5 Segurança:** quatro seções na mesma página (trocar senha com regras ao vivo, dispositivos, token, histórico de acessos).
- **H12.2 Gestão de acessos:** abas Usuários, Perfis e Histórico; novo usuário e edição no painel lateral; bloqueio com confirmação.
- **H12.7 Notificações:** filtros por chips, seleção em lote, marcar como lidas, limpar com confirmação; o sino do topo lê o mesmo serviço (contador e painel).

## Menu do avatar e sino

Itens, em ordem: Meu perfil, Dados cadastrais, Segurança, Gestão de acessos, (Recursos da demonstração, só no modo administrador), Editar marca, Trocar de conta, Encerrar sessão (com confirmação). O sino mostra as notificações não lidas; o contador é o total delas.

## Riscos

- A edição de usuários não pede token (só a criação); se o Tide quiser, é uma linha.
- A troca de senha não confere a senha atual, só o formato; a conferência de verdade é do BFF.
