# Contrato do IB completo · pacotes P00 a P14

Base entregue pelo **P00** (branch `feature/ib-base`). Todo pacote lê isto antes de começar. Se algo aqui não servir, **não mude a base na sua branch**: escreva a dúvida no fim do seu cartão e mova-o para `9-bloqueado`.

## 1. Arquivos compartilhados (só o P00 muda)

`src/app/router.tsx`, `src/config/*` (recursos bloqueáveis, P00b), `src/features/portal/*` (inclusive `areas.ts` e `PortalLayout.tsx`), `src/features/pix/PixRoutes.tsx`, `src/features/pix/routes.ts`, `src/demo/*`, `src/components/*`, `src/theme/*`, tokens, `theme.css`, `package.json`, `package-lock.json`, `playwright.config.ts`, `.github/*`.

Precisa de componente novo? Crie dentro da sua pasta. Se servir a outros, diga na seção "Entrega" do cartão; o Claude decide se vira componente do catálogo depois.

## 2. Áreas e pastas

| Área (id do menu) | Pasta                                        | Rotas (já registradas pelo P00)                 | Pacotes       |
| ----------------- | -------------------------------------------- | ----------------------------------------------- | ------------- |
| `extrato`         | `src/features/extrato/`                      | `/banco/extrato`                                | P01           |
| `transferencias`  | `src/features/transferencias/`               | `/banco/transferencias/*`                       | P03, P04, P05 |
| `cobranca`        | `src/features/cobranca/`                     | `/banco/cobranca/*`                             | P07, P08      |
| `aprovacoes`      | `src/features/aprovacoes/`                   | `/banco/aprovacoes/*`                           | P06           |
| `cartoes`         | `src/features/cartoes/`                      | `/banco/cartoes/*`                              | P09           |
| `credito`         | `src/features/credito/`                      | `/banco/credito/*`                              | P10           |
| `limites`         | `src/features/limites/`                      | `/banco/limites`                                | P11           |
| `tarifas`         | `src/features/tarifas/`                      | `/banco/tarifas`                                | P11           |
| `ajuda`           | `src/features/ajuda/`                        | `/banco/ajuda`                                  | P11           |
| `multicontas`     | `src/features/multicontas/`                  | `/banco/multicontas`                            | P12           |
| menu do usuário   | `src/features/conta/`                        | `/banco/conta/*`                                | P13           |
| Pix (resto)       | `src/features/pix/extrato/`, `pix/devolver/` | `/banco/pix/extrato`, `/banco/pix/devolver/:id` | P02           |
| Contato           | `src/features/contato/`                      | (painel lateral, sem rota)                      | P14           |

Cada área tem `<Area>Routes.tsx` (do P00) com as páginas-esqueleto registradas. **O pacote troca o conteúdo das páginas e mantém o nome do componente exportado.** Precisa de uma rota nova dentro da sua área? Ela entra no `<Area>Routes.tsx` da sua área, que é do líder do pacote (nunca de um subagente).

## 3. Dados de demonstração (`src/demo/`, do P00)

Tudo fictício, por conta (`accountId` da sessão), em `localStorage` com versão. Nomes de empresas e pessoas sempre inventados.

| Módulo           | Para quê                                                        | Funções principais (o P00 define a assinatura final)                                                  |
| ---------------- | --------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `lancamentos.ts` | Razão único da conta: tudo que entra e sai, efetivado ou futuro | `useLancamentos(conta)`, `registrarLancamento(conta, l)`, `saldoAtual(conta)`                         |
| `aprovacoes.ts`  | Fila de pendências por alçada                                   | `useAprovacoes(conta)`, `enfileirar(conta, p)`, `aprovar(conta, ids)`, `reprovar(conta, ids, motivo)` |
| `favorecidos.ts` | Favorecidos de TED/TEF/boleto                                   | `useFavorecidos(conta)`, `salvarFavorecido`, `removerFavorecido`                                      |
| `limites.ts`     | Limites por tipo e horário (lê os dados que a Home já usa)      | `useLimites(conta)`, `cabeNoLimite(conta, tipo, valor)`, `ajustarLimite`                              |

Regras:

1. **Um razão só.** Home (saldo e últimas transações), Extrato e comprovante leem de `lancamentos`. Os movimentos fixos de `conta.ts` viram a carga inicial do razão; Pix enviados e agendados de `pix.ts` aparecem no razão (agendado ativo = lançamento futuro).
2. **Efetivar uma operação** = `confirmarOperacao()` (senha ou token) → `cabeNoLimite`? sim: `registrarLancamento` e comprovante; não, ou acima da alçada: `enfileirar` e mensagem "Enviado para aprovação".
3. Aprovar em Aprovações chama `registrarLancamento`; reprovar só muda a pendência.
4. Ninguém escreve direto no `localStorage` de outro módulo.

## 4. Peças prontas para usar

- `confirmarOperacao({ titulo, resumo })` → `Promise<boolean>` (do P00, usa `PasswordDialog`/`TokenDialog`).
- Comprovante: rota `/banco/comprovante/:id` (`TransactionDetail`, lê do razão) e `downloadReceiptPdf`.
- Cabeçalho de área: `AreaLayout` (do P00) = `PageHeader` com trilha + `ShortcutStrip` + "Em breve" interno (`<EmBreveInterno feature="..."/>`) para funções desejáveis.
- Catálogo `/componentes`: `DataTable`, `ListToolbar`, `FilterSheet`, `PeriodFilter`, `Money`, `Badge`, `EmptyState`, `Sheet`, `Modal`, `ConfirmDialog`, `Tabs`, `ChipGroup`, campos e o ocultar valores (`hideValues`).

## 5. Regras de tela

- Computador (1920, 1440, 1366) e tablet (a partir de 768 px), sem rolagem lateral. Abaixo disso o portal já mostra o aviso.
- IB neutro: preto, cinza e branco; só a marca do visitante muda as cores. **Nenhuma cor ou medida fixa** (`npm run lint` barra).
- Temas Escuro e Claro. Textos em português, sem referência à marca original do Figma.
- Toda área usa a trilha "Início › Área › Tela" e o padrão de lista do benchmark (ações à direita, coluna de ações fixa).

## 6. Testes

- Unitários com Vitest na sua pasta.
- Navegador (Playwright): `e2e/<area>/h<épico>-<n>-<nome>.spec.ts`, **um teste por critério**, com o id no título (`H7.2-a ...`). Convenção em `e2e/README.md`.
- Antes de entregar: `npm run check` e `npm run build` verdes; `npx playwright test e2e/<area>` verde.

## 7. Recursos bloqueáveis (P00b)

Registro em `src/config/recursos.ts`. Um id por área e por tela com rota própria; filho herda o bloqueio do pai.

| Id                                                                                                                       | Rota                                                                   | Pai              |
| ------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------- | ---------------- |
| `home`, `extrato`, `cobranca`, `aprovacoes`, `cartoes`, `credito`, `limites`, `tarifas`, `ajuda`, `multicontas`, `conta` | `/banco`, `/banco/<id>` (conta: `/banco/conta`)                        |                  |
| `pix`                                                                                                                    | `/banco/pix`                                                           |                  |
| `pix.pagar`, `pix.cobrar`, `pix.ler-qr`, `pix.chaves`, `pix.agendado`, `pix.extrato`, `pix.devolver`                     | `/banco/pix/<feature>`                                                 | `pix`            |
| `transferencias`                                                                                                         | `/banco/transferencias`                                                |                  |
| `transferencias.ted`, `transferencias.tef`, `transferencias.favorecidos`, `pagar`, `transferencias.planilha`             | `/banco/transferencias/ted`, `tef`, `favorecidos`, `pagar`, `planilha` | `transferencias` |

Pacote novo com rota própria acrescenta o id no registro (arquivo do P00/P00b) e diz isso na "Entrega" do cartão.
