# SDD · E6 Pix

Épico: [E6](../epicos/E06-pix.md) · Contrato entre os agentes: [pix-contrato.md](../pix-contrato.md) · Status: base pronta (H6.1); demais em construção pelos agentes 2 a 6

## Decisões técnicas do épico

- **Pasta:** `src/features/pix/`, uma subpasta por feature (`inicio/`, `pagar/`, `ler-qr/`, `cobrar/`, `chaves/`, `agendado/`). Cada agente mexe só na sua subpasta (mais testes e a sua spec abaixo).
- **Rotas:** `src/features/pix/PixRoutes.tsx` registra `/banco/pix` e as 5 filhas de uma vez, já apontando para a página de cada subpasta. Os agentes não tocam no router.
- **Dados:** `src/demo/pix.ts`, uma loja por conta em `localStorage` (`ib:pix:<conta>`, versão 1) com `useSyncExternalStore`: o que uma tela grava aparece nas outras na hora. Ações prontas: `addChave`, `removeChave`, `registrarEnvio`, `agendarPix`, `cancelarAgendamento`, `criarCobranca`.
- **BR Code:** `lib/brcode.ts` monta e lê o código EMV do Banco Central com CRC16. Cobrar gera; Pagar (copia e cola) e Ler QR Code leem. Assim, um QR Code gerado em Cobrar é lido em Ler QR Code.
- **QR Code:** `components/PixQrCode.tsx` desenha em SVG com a biblioteca `qrcode` (sem HTML injetado); `lib/qrImage.ts` lê imagem com `jsqr`, no navegador.
- **Confirmação:** `usePixAuthorize()` encadeia `PasswordDialog` e `TokenDialog` (token 000000 é recusado, como no login).
- **Cabeçalho:** `PixPageHeader` (trilha + título), provisório até o PageHeader/Breadcrumb do benchmark entrar no catálogo; aí ele passa a usá-los por dentro.
- **Avisos (toast):** `PixLayout` usa o `Toaster` do portal quando existe; senão traz o seu.

## H6.1 · Tela inicial do Pix

- **Arquivos:** `inicio/PixHomePage.tsx` (atalhos e grade), `inicio/EnviarCards.tsx` (Enviar com busca, Minhas chaves, Contatos recorrentes), `inicio/FluxoCard.tsx` (gráfico de linhas suaves em SVG, como o protótipo do Tide de 12/12: eixo em R$ abreviado, guias tracejadas, dia escolhido em destaque com pontos; dias são botões com `aria-pressed` e os valores no nome), `inicio/ResumoCards.tsx` (Resumo, Aprovações, Limites).
- **Layout:** duas colunas (7:5) a partir de `xl` (1280 px); abaixo, uma coluna. Atalhos em `ShortcutTile` quadrado; jeitos de enviar em `ShortcutTile` largo numa grade que se ajusta.
- **Dados:** `usePixConta()` → conta da sessão e `PixDados`. Consultas `contatosRecorrentes`, `resumoPix`, `fluxoPix`.
- **Acessibilidade:** `nav` "Atalhos do Pix"; cada bloco é `section` com título `h2`; tabela com cabeçalhos; links de enviar com nome "Enviar Pix para <nome>"; gráfico `role="img"` com descrição, e totais em texto.
- **Testes:** `src/features/pix/pix.test.tsx` · `H6.1-a` a `H6.1-g` (unidade) e `lib/pix-lib.test.ts` (chaves e BR Code). E2E pelo QA em `e2e/pix/h6-1-tela-inicial.spec.ts`.

## H6.2 · Pagar com Pix · H6.10 · Ler QR Code · H6.5 · Cobrar · H6.6 · Minhas chaves · H6.9 · Pix agendado

Cada agente escreve aqui a spec da sua história, a partir do [modelo](_modelo.md), no mesmo PR do código. Para não haver conflito no arquivo, cada um escreve **só a sua seção** abaixo.

### H6.2 · Pagar com Pix

_(agente 2)_

### H6.10 · Ler QR Code

_(agente 3)_

### H6.5 · Cobrar com QR Code

_(agente 4)_

### H6.6 · Minhas chaves

_(agente 5)_

### H6.9 · Pix agendado

**História:** [H6.9](../epicos/E06-pix.md#h69-pix-agendado) · **Agente:** 6 · **Status:** entregue (aguardando a tela do Tide)

#### Escopo

- Entra: lista de agendamentos ativos (ordem de data) e cancelados (abas), resumo (ativos, recorrências e total dos próximos 30 dias), agendar (contato ou chave, valor, data a partir de amanhã, única/semanal/mensal com data final opcional, descrição), revisão, senha e token, detalhes com próximos envios, editar, cancelar só o próximo envio e cancelar a recorrência inteira.
- Não entra: Pix Automático do Banco Central (autorização de débito pedida pelo recebedor; conceito diferente do agendado, feature futura); envio por agência e conta agendado; execução real dos envios na data (é demonstração: o agendamento não "sai").

#### Arquivos

| Arquivo                                             | O que muda                                                                                              |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `src/features/pix/agendado/AgendadoPage.tsx`        | novo: tela (resumo, abas, tabela, ações)                                                                |
| `src/features/pix/agendado/AgendamentoForm.tsx`     | novo: painel Agendar / Editar com validação e revisão                                                   |
| `src/features/pix/agendado/AgendamentoDetalhes.tsx` | novo: painel de detalhes e confirmações de cancelamento                                                 |
| `src/features/pix/agendado/agenda.ts`               | novo: datas, próximos envios, total do período, máscara de valor, `atualizarAgendamento` e `pularEnvio` |
| `src/features/pix/agendado/agendado.test.tsx`       | novo: unidade (regras e H6.9-a a f)                                                                     |
| `e2e/pix/h6-9-agendado.spec.ts`                     | novo: navegador (H6.9-a a f e acessibilidade)                                                           |

#### Dados e estado

- `PixAgendamento` de `src/demo/pix.ts`; grava com `agendarPix` e `cancelarAgendamento` da base.
- **Editar e pular envio** usam `atualizarAgendamento` da base (entrou na base em 12/12); `agenda.ts` só normaliza os campos (apaga data final e descrição vazias) e guarda `diaDoMes` para o mensal.
- Datas `aaaa-mm-dd` lidas no fuso local (`parseDia`), para não "voltar um dia" no Brasil.

#### Comportamento

- Lista: só ativos, da data mais próxima à mais distante; colunas Para quem (com a chave), Data, Recorrência (com "até dd/mm/aaaa" ou "até cancelar"), Valor; 10 por página.
- Total do período: soma cada envio dos próximos 30 dias (uma recorrência semanal conta 4 ou 5 vezes), respeitando a data final.
- Agendar: contato (só os que têm chave) ou chave digitada (tipo reconhecido sozinho; fora dos contatos, nome fictício fixo para a chave). Valor maior que zero e até o limite total PJ. Data a partir de amanhã (hoje ou passada é recusada). Data final ≥ primeiro envio. Descrição até 140 caracteres.
- Mensal no dia 31 vira o último dia dos meses curtos (`addMonths`).
- Cancelar este envio: recorrente pula para a próxima data; se não houver próxima (passou da data final) ou for Pix único, cancela o agendamento.
- Cancelar recorrência: status `cancelado`, vai para a aba Cancelados.
- Todo valor usa `Money` ("Ocultar valores").

#### Acessibilidade

- Tabela com legenda; botão "Ver detalhes do Pix para <nome> em <data>" (no tablet só o ícone, com o mesmo nome).
- Painéis são diálogos com título; cancelamentos usam `ConfirmDialog` (alertdialog). Erros ficam no campo (`aria-invalid` e descrição).

#### Critérios → testes

| Critério | Unidade (`agendado.test.tsx`)                                         | Navegador (`e2e/pix/h6-9-agendado.spec.ts`)                         |
| -------- | --------------------------------------------------------------------- | ------------------------------------------------------------------- |
| a        | `H6.9-a lista os ativos…`                                             | `H6.9-a lista…` e `H6.9-a "Pix agendados" no resumo…`               |
| b        | `H6.9-b agenda um Pix mensal…`, `H6.9-b data de hoje…`                | `H6.9-b agenda um Pix por chave…`, `H6.9-b data de hoje é recusada` |
| c        | `H6.9-c cancela só o próximo envio…`, `H6.9-c cancela a recorrência…` | `H6.9-c nos detalhes…`, `H6.9-c cancela a recorrência…`             |
| d        | `H6.9-d sem agendamentos…`                                            | `H6.9-d sem agendamentos…`                                          |
| e        | `H6.9-c … vai para Cancelados (H6.9-e)`                               | `H6.9-e as abas…`                                                   |
| f        | `H6.9-f edita um agendamento…`                                        | `H6.9-f edita o valor…`                                             |

#### Riscos e decisões

- Pix agendado ≠ Pix Automático (Tide, 12/12): esta tela é só o agendado; o Pix Automático do BC é feature futura. O atalho da tela inicial é da base.
- **Requisito para H6.7 Extrato Pix e E05 Extrato:** os agendamentos ativos (Pix único e cada envio das recorrências, via `enviosDe`) entram no extrato Pix e no da conta como lançamentos futuros/programados, separados dos realizados; cancelados não entram.
- O resumo "Pix agendados" da tela inicial soma só o próximo envio de cada agendamento; esta tela soma todos os envios de 30 dias. São números diferentes de propósito (nomes diferentes na tela).
