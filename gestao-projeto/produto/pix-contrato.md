# Contrato do Pix · agentes 2 a 6

Base entregue pelo agente 1 (branch `feature/pix-base`). Leia antes de começar. Se algo aqui não servir, **não mude a base na sua branch**: avise na sua tarefa e a mudança entra numa branch própria (`feature/pix-base-ajuste`), uma de cada vez.

## 1. Quem faz o quê

| Agente | Feature            | História | Branch                 | Sua pasta                    | Página             |
| ------ | ------------------ | -------- | ---------------------- | ---------------------------- | ------------------ |
| 2      | Pagar com Pix      | H6.2     | `feature/pix-pagar`    | `src/features/pix/pagar/`    | `PagarPage.tsx`    |
| 3      | Ler QR Code        | H6.10    | `feature/pix-ler-qr`   | `src/features/pix/ler-qr/`   | `LerQrPage.tsx`    |
| 4      | Cobrar com QR Code | H6.5     | `feature/pix-cobrar`   | `src/features/pix/cobrar/`   | `CobrarPage.tsx`   |
| 5      | Minhas chaves      | H6.6     | `feature/pix-chaves`   | `src/features/pix/chaves/`   | `ChavesPage.tsx`   |
| 6      | Pix agendado       | H6.9     | `feature/pix-agendado` | `src/features/pix/agendado/` | `AgendadoPage.tsx` |

Critérios (Gherkin) de cada história: [epicos/E06-pix.md](epicos/E06-pix.md). Spec técnica: escreva a sua seção em [sdd/E06-pix.md](sdd/E06-pix.md).

## 2. Regras para não conflitar

1. Branch a partir de `develop` **depois** do merge da base; PR para `develop`.
2. **Só mexa na sua pasta**, no seu teste E2E e na sua seção do SDD. A página já está registrada na rota: troque o conteúdo do stub e mantenha o nome do componente exportado.
3. **Não edite** (são da base): `PixRoutes.tsx`, `PixLayout.tsx`, `routes.ts`, `usePixConta.ts`, `components/*`, `lib/*`, `src/demo/pix.ts`, `src/app/router.tsx`, `src/features/portal/*`, `package.json`, tokens e `theme.css`.
4. Precisa de algo novo só seu (componente, regra, tipo)? Crie dentro da sua pasta. Se for útil a outros, diga no relatório e a base absorve depois.
5. Os documentos de gestão (`01-roadmap.md`, `02-decisoes.md`, `03-changelog.md`) causam conflito se 5 agentes editarem juntos: **cada agente escreve no próprio relatório** (`gestao-projeto/entregas/relatorio-e06-<feature>.html`); o coordenador consolida roadmap e changelog no fim.
6. Cada agente na sua cópia do projeto (nuvem ou `git worktree`) e, se rodar o servidor, na sua porta (5174 a 5178).
7. Antes do PR: traga a `develop` mais recente para a sua branch, `npm run check`, `npm run build`, code review e security review.

## 2b. Onde a sua feature aparece

Atalhos da tela inicial (protótipo do Tide): Receber Pix → **Cobrar** (4); Enviar Pix → **Pagar** (2), que oferece o caminho para **Ler QR Code** (3); link "N Pix agendados" do bloco Resumo → **Pix agendado** (6); Minhas chaves → **Minhas chaves** (5). O bloco "Enviar" também leva a Pagar (por modo) e a Ler QR Code. A faixa de atalhos usa o `ShortcutStrip` padrão e o cabeçalho usa o `PageHeader` padrão (por dentro do `PixPageHeader`, que mantém a mesma API). Pix automático, Enviar por planilha e Favorecidos cadastrados abrem "Em breve" (`PIX_EXTRAS`: `/banco/pix/automatico`, `/banco/pix/planilha` e `/banco/pix/favorecidos`), fora desta rodada.

**Pix agendado ≠ Pix Automático (Tide, 12/12).** Pix Automático é o produto do Bacen (o cliente autoriza um recebedor a debitar valores periódicos) e fica para outra rodada. O Pix agendado (6) abre pelo link "N Pix agendados" do bloco Resumo das transações. Requisito para H6.7 e para o épico Extrato: todo agendamento ativo aparece como lançamento futuro no Extrato Pix e no Extrato da conta (ler de `dados.agendamentos` com `status: 'ativo'`).

## 3. Rotas (use as funções de `src/features/pix/routes.ts`)

| Endereço              | Tela               | Como chegar no código                     |
| --------------------- | ------------------ | ----------------------------------------- |
| `/banco/pix`          | Tela inicial       | `PIX_BASE`                                |
| `/banco/pix/pagar`    | Pagar com Pix      | `pagarPath({ modo?, contato?, codigo? })` |
| `/banco/pix/ler-qr`   | Ler QR Code        | `PIX_FEATURES['ler-qr'].path`             |
| `/banco/pix/cobrar`   | Cobrar com QR Code | `PIX_FEATURES.cobrar.path`                |
| `/banco/pix/chaves`   | Minhas chaves      | `PIX_FEATURES.chaves.path`                |
| `/banco/pix/agendado` | Pix agendado       | `PIX_FEATURES.agendado.path`              |

Parâmetros de Pagar (o agente 2 precisa ler; os outros podem mandar):

- `?modo=chave | agencia | copia-e-cola`: abre já nesse jeito de pagar (padrão: chave).
- `?contato=<id>`: contato de `dados.contatos` já escolhido (H6.2-f).
- `?codigo=<BR Code>`: copia e cola já colado. **Ler QR Code pode mandar a pessoa para cá** depois de ler, se o agente 3 preferir reaproveitar a confirmação do Pagar (combinem pelos relatórios; o padrão é cada um ter a sua confirmação com os componentes comuns).

Áreas de fora do Pix (`OUTRAS_AREAS`): Extrato Pix, Limites e Aprovações abrem o "Em breve" até os épicos chegarem.

## 4. Dados (`src/demo/pix.ts`)

```ts
const { account, dados } = usePixConta() // conta da sessão e PixDados, sempre atualizados
```

| Tipo             | Campos principais                                                                                                                                      | Quem grava (ação)                                                                      |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| `PixChave`       | `id, tipo, valor (com máscara), criadaEm, status: 'ativa' \| 'portabilidade'`                                                                          | Minhas chaves: `addChave`, `removeChave`                                               |
| `PixContato`     | `id, nome, documento (mascarado), chave \| null, bancario \| null, envios`                                                                             | — (fixo; `registrarEnvio` soma `envios`)                                               |
| `PixTransacao`   | `id, direcao, contraparte, valor, data, descricao?, endToEndId, status`                                                                                | Pagar e Ler QR: `registrarEnvio`                                                       |
| `PixAgendamento` | `id, contatoNome, chave \| null, bancario? (banco, agencia, conta, tipo), documento?, valor, data (aaaa-mm-dd), recorrencia, ate?, descricao?, status` | Agendado e Pagar com data: `agendarPix`, `atualizarAgendamento`, `cancelarAgendamento` |
| `PixCobranca`    | `id, valor \| null, descricao?, txid, payload (BR Code), criadaEm, status`                                                                             | Cobrar: `criarCobranca`                                                                |
| `limites`        | `periodo, faixa, pj/pf: { total, disponivel }`                                                                                                         | `registrarEnvio` desconta do PJ                                                        |

- Saldo da conta: `account.saldo` (o mesmo do topo). Na demonstração o saldo não diminui; o limite disponível sim.
- Pix por agência e conta: `PixDadosBancarios` = `{ banco (3 dígitos), agencia, conta, tipo?: 'corrente' | 'poupanca' | 'pagamento' }`. Use em `agendarPix({ ..., chave: null, bancario, documento })` e em `PixContato.bancario`. Pedido do agente 2.
- `atualizarAgendamento(conta, id, mudancas)`: edita um agendamento ativo (valor, data, recorrência, `ate`, descrição). Pular um envio = avançar `data`. Devolve o agendamento ou `null` (inexistente ou cancelado). Pedido do agente 6.
- Para voltar aos dados iniciais: `resetPix(accountId)`. Testes de unidade devem chamar no `afterEach`.
- Ações já validam o básico (arredondam valor, geram id e E2E). **As regras de tela** (chave repetida, valor acima do limite, data passada) ficam na feature.
- Precisa de uma ação nova? Escreva-a na sua pasta usando os dados lidos, ou peça a inclusão na base. Não edite `pix.ts` na sua branch.

## 5. Componentes e funções comuns

| O quê                      | Onde                           | Para quê                                                                                                                                   |
| -------------------------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `PixPageHeader`            | `components/PixPageHeader.tsx` | Trilha "Início › Pix › Tela" e título. Toda tela começa com ele: `<PixPageHeader title={PIX_FEATURES.x.title} />`                          |
| `PixCard`, `pixLinkButton` | `components/PixCard.tsx`       | Bloco com título (`h2`), descrição e ação; link com cara de botão                                                                          |
| `PixChaveLinha`            | `components/PixChave.tsx`      | Tipo + valor + copiar                                                                                                                      |
| `PixQrCode`                | `components/PixQrCode.tsx`     | Desenha o QR Code de um BR Code (SVG, legível nos dois temas)                                                                              |
| `PixReceipt`               | `components/PixReceipt.tsx`    | Comprovante: valor, linhas, identificador com copiar, botões                                                                               |
| `usePixAuthorize`          | `components/PixAuthorize.tsx`  | `auth.ask(() => enviar())` + `{auth.dialogs}`: senha e token                                                                               |
| `PixEmBreve`               | `components/PixEmBreve.tsx`    | O stub atual; sai quando a tela fica pronta                                                                                                |
| chaves                     | `lib/chave.ts`                 | `detectChaveTipo`, `isValidChave`, `formatChave`, `normalizeChave`, `maskCnpj`, `maskCelular`, `isValidCnpj`, `chaveResumo`, `CHAVE_LABEL` |
| BR Code                    | `lib/brcode.ts`                | `buildBrCode`, `parseBrCode` (null se inválido), `crc16`                                                                                   |
| ler imagem                 | `lib/qrImage.ts`               | `readQrFromImage(file)` → texto do QR ou null (até 10 MB, só imagem)                                                                       |

Do catálogo (`src/components/`), use antes de criar: `Button`, `ShortcutTile` (`shape="wide"` é o atalho do Pix), `TextField`, `Select`, `Combobox`, `DateField`, `RadioGroup`, `Tabs`, `ChipGroup`, `Money` (**todo valor em dinheiro**), `CopyButton`, `DataTable`, `EmptyState`, `Alert`, `ConfirmDialog`, `Modal`, `Sheet`, `FileDrop`, `useToast` (avisos).

## 6. Testes

**Unidade** (Vitest, junto do código): `src/features/pix/<pasta>/<feature>.test.tsx`; nome do teste começa com o critério (`H6.6-b ...`); `axeViolations` igual a `[]`. Monte a rota com `pixRoutes` de `PixRoutes.tsx` (veja `pix.test.tsx`).

**"Em breve" nos testes:** só as telas fora desta rodada (Enviar por planilha e Favorecidos cadastrados, e as áreas Extrato, Limites e Aprovações) são testadas como "Em breve", no teste de unidade da base (`pix.test.tsx`, H6.1-b) e no E2E `h6-1-tela-inicial`. As 5 features **não** precisam mexer nesses testes ao trocar o stub; o que a base confere nelas é só o título da tela (`<PixPageHeader title={PIX_FEATURES.x.title} />`). Se um teste da base quebrar por causa da sua tela, avise em vez de editá-lo.

**Navegador** (Playwright, convenção do QA em `e2e/README.md`):

1. Um arquivo por feature: `e2e/pix/h6-<n>-<feature>.spec.ts`: `h6-2-pagar`, `h6-10-ler-qr`, `h6-5-cobrar`, `h6-6-minhas-chaves`, `h6-9-agendado` (a tela inicial é `h6-1-tela-inicial`).
2. Um `test.describe` por história (`'H6.6 Minhas chaves'`) e **um teste por critério**, começando pelo código e a letra: `test('H6.6-b excluir uma chave pede confirmação', ...)`.
3. Importe sempre de `../support/fixtures` (não de `@playwright/test`); entre com `entrarDireto(page, '/banco/pix/...')`.
4. Seletores **por papel e nome acessível** (`getByRole`, `getByLabel`, `getByText`). Sem classe CSS; `data-testid` só em último caso, com o nome `pix-<coisa>`.
5. Sem `waitForTimeout`. Cada tela tem um teste de `violacoesDeAcessibilidade(page)` igual a `[]`.
6. Roda em computador e tablet (820 px), temas Escuro e Claro.
7. Critério sem Gherkin não vira teste: aponte a lacuna.

## 7. Pronto para o Tide

- Tela funcionando em computador e tablet, Escuro e Claro, com "Ocultar valores".
- Banco neutro até a marca do visitante; nada da marca original do Figma; sem cor fixa (`npm run lint`).
- Relatório `.html` com a lista numerada do que o Tide valida **na tela**. O Tide não lê PR nem código.
