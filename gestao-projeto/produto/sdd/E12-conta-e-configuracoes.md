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

## P11 · Limites (H12.1), Tarifas (H12.8) e Ajuda (H12.9)

- **Pastas:** `src/features/limites/`, `src/features/tarifas/` e `src/features/ajuda/`; as rotas ficam em `*Routes.tsx` e o bloqueio da demonstração vem do `RecursoPorRota` (ids `limites`, `tarifas` e `ajuda`, que já existiam).
- **Telas só usam serviços:** `servicos.limites`, `servicos.tarifas`, `servicos.ajuda` e `servicos.lancamentos`, com `useConsulta`, `useMutacao` e `ConsultaEstado`; nenhuma importa `@/demo`.

### Limites (serviço `limites`, operações novas)

| Método                 | Rota REST                                             | Regra                                                                                                                   |
| ---------------------- | ----------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `configuracao`         | `GET /contas/{conta}/limites/configuracao`            | início do noturno, máximo do pacote por tipo e pessoa (o dobro do limite de abertura) e pedidos em análise              |
| `definirInicioNoturno` | `PUT /contas/{conta}/limites/horarios/noturno`        | 19h, 20h, 21h ou 22h; `listar` passa a devolver `periodo` e `horarios` com a faixa nova, então o card da Home acompanha |
| `solicitarAumento`     | `POST /contas/{conta}/limites/{tipo}/pedidos?pessoa=` | até o máximo, aplica na hora; acima, guarda um pedido "em análise" (um por tipo e pessoa) e o limite não muda           |

Os valores de `listar` são do período diurno (os mesmos do card da Home). O noturno não tem dado próprio: a tela mostra 20% do total diurno, com usado zero. O estado novo fica em `ib:limites-config:<conta>` (v1); os valores continuam em `ib:limites:<conta>`.

### Tarifas (serviço `tarifas`, novo)

| Método  | Rota REST                     | Regra                                                                                           |
| ------- | ----------------------------- | ----------------------------------------------------------------------------------------------- |
| `obter` | `GET /contas/{conta}/tarifas` | pacote (nome, mensalidade, o que inclui) e seis tarifas avulsas com valor e quantidade gratuita |

As tarifas já cobradas no mês saem do razão (`servicos.lancamentos.listar` com `canal: 'Tarifa'`), não de um dado novo.

### Ajuda (serviço `ajuda`, novo)

| Método       | Rota REST                                       | Regra                                                                                  |
| ------------ | ----------------------------------------------- | -------------------------------------------------------------------------------------- |
| `central`    | `GET /ajuda`                                    | 6 categorias com 4 perguntas cada e os dados de atendimento (telefones e horário)      |
| `avaliacoes` | `GET /usuarios/{usuario}/ajuda/avaliacoes`      | voto de cada pergunta já avaliada                                                      |
| `avaliar`    | `PUT /usuarios/{usuario}/ajuda/avaliacoes/{id}` | "ajudou" ou "não ajudou"; trocar o voto vale; pergunta inexistente dá `nao-encontrado` |

As avaliações ficam em `ib:ajuda:<usuario>` (v1).

## P12 · Multicontas (H12.10)

- **Pasta:** `src/features/multicontas/` (`MulticontasPage.tsx`, rota em `MulticontasRoutes.tsx`). O bloqueio da demonstração vem do `RecursoPorRota` (id `multicontas`, que já existia).
- **Serviço novo `multicontas`** (`src/servicos/contratos/multicontas.ts`, simulado em `src/servicos/simulado/multicontas.ts`, registrado com uma linha em `src/servicos/index.ts`). Rota REST: `GET /usuarios/{usuario}/multicontas`. Não grava nada: calcula a partir do razão e dos dados das contas do usuário.
- **Consolidado:** saldo total e total agendado são somas das contas; por conta, as entradas e saídas do dia saem dos lançamentos efetivados de hoje e o agendado, dos lançamentos futuros. O CNPJ chega mascarado do serviço (`11.***.***/****-81`).
- **Próximos 7 dias** (de amanhã em diante, todas as contas somadas): as saídas vêm dos lançamentos futuros (Pix agendados) e dos boletos a vencer (DDA); as entradas, das cobranças a vencer em 7 dias, que a demonstração espalha pelos dias com pesos fixos (1, 2, 3, 2, 1, 2, 1). É regra de demonstração, não previsão real. As barras são `span` com largura em porcentagem do maior valor da semana, sem biblioteca de gráfico.
- **Trocar de conta:** "Acessar esta conta" chama `servicos.contas.trocar` (a mesma ação do seletor de conta) e leva a `/banco`.
- **Atualização:** o serviço entra na lista de dependentes de `pix` e `lancamentos` em `assinaturas.ts`, então a tela se refaz quando um Pix ou lançamento muda.
- **Home:** o card Multicontas da Home usa números fixos próprios (saldo total e 12 contas) que não vêm das 3 contas do usuário demo; a tela de Multicontas soma as contas reais. Os dois não batem de propósito nesta entrega (a Home não foi alterada).
