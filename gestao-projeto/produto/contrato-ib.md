# Contrato do IB completo · pacotes P00 a P14

Base entregue pelo **P00** (branch `feature/ib-base`). Todo pacote lê isto antes de começar. Se algo aqui não servir, **não mude a base na sua branch**: escreva a dúvida no fim do seu cartão e mova-o para `9-bloqueado`.

## 1. Arquivos compartilhados

`src/app/router.tsx`, `src/config/*` (recursos bloqueáveis, P00b), `src/features/portal/*` (inclusive `areas.ts` e `PortalLayout.tsx`), `src/features/pix/PixRoutes.tsx`, `src/features/pix/routes.ts`, `src/demo/*`, `src/servicos/*`, `src/components/*`, `src/theme/*`, tokens, `theme.css`, `package.json`, `package-lock.json`, `playwright.config.ts`, `.github/*`.

Cada pacote pode criar os arquivos `src/servicos/contratos/<sua-area>.ts` e `src/servicos/simulado/<sua-area>.ts` e registrar o domínio em uma linha no `src/servicos/index.ts`.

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

## 3. Camada de serviços

Use `servicos.<dominio>` e os hooks de `src/servicos/react.ts`. Passe a conta selecionada quando a operação exigir `conta`. Os schemas Zod dos contratos definem os dados de entrada e de resposta. Os simulados usam dados fictícios e armazenamento versionado por conta ou usuário.

| Domínio        | Método                    | Rota REST                                                                        |
| -------------- | ------------------------- | -------------------------------------------------------------------------------- |
| `lancamentos`  | `listar`                  | `GET /contas/{conta}/lancamentos?de=&ate=&canal=&tipo=&status=&pagina=&tamanho=` |
| `lancamentos`  | `obter`                   | `GET /contas/{conta}/lancamentos/{id}`                                           |
| `lancamentos`  | `registrar`               | `POST /contas/{conta}/lancamentos`                                               |
| `lancamentos`  | `saldo`                   | `GET /contas/{conta}/saldo`                                                      |
| `aprovacoes`   | `listar`                  | `GET /contas/{conta}/aprovacoes?tipo=&status=&pagina=&tamanho=`                  |
| `aprovacoes`   | `enfileirar`              | `POST /contas/{conta}/aprovacoes`                                                |
| `aprovacoes`   | `aprovarEmLote`           | `POST /contas/{conta}/aprovacoes/aprovar`                                        |
| `aprovacoes`   | `reprovar`                | `POST /contas/{conta}/aprovacoes/reprovar`                                       |
| `limites`      | `listar`                  | `GET /contas/{conta}/limites`                                                    |
| `limites`      | `ajustar`                 | `PATCH /contas/{conta}/limites/{tipo}?pessoa=`                                   |
| `limites`      | `verificar`               | `GET /contas/{conta}/limites/{tipo}/verificacao?pessoa=&valor=`                  |
| `limites`      | `configuracao`            | `GET /contas/{conta}/limites/configuracao`                                       |
| `limites`      | `definirInicioNoturno`    | `PUT /contas/{conta}/limites/horarios/noturno`                                   |
| `limites`      | `solicitarAumento`        | `POST /contas/{conta}/limites/{tipo}/pedidos?pessoa=`                            |
| `tarifas`      | `obter`                   | `GET /contas/{conta}/tarifas`                                                    |
| `ajuda`        | `central`                 | `GET /ajuda`                                                                     |
| `ajuda`        | `avaliacoes`              | `GET /usuarios/{usuario}/ajuda/avaliacoes`                                       |
| `ajuda`        | `avaliar`                 | `PUT /usuarios/{usuario}/ajuda/avaliacoes/{pergunta}`                            |
| `favorecidos`  | `listar`                  | `GET /contas/{conta}/favorecidos?pagina=&tamanho=`                               |
| `favorecidos`  | `salvar`                  | `POST /contas/{conta}/favorecidos` ou `PUT /contas/{conta}/favorecidos/{id}`     |
| `favorecidos`  | `remover`                 | `DELETE /contas/{conta}/favorecidos/{id}`                                        |
| `pix`          | `listarChaves`            | `GET /contas/{conta}/pix/chaves`                                                 |
| `pix`          | `cadastrarChave`          | `POST /contas/{conta}/pix/chaves`                                                |
| `pix`          | `removerChave`            | `DELETE /contas/{conta}/pix/chaves/{chaveId}`                                    |
| `pix`          | `listarCobrancas`         | `GET /contas/{conta}/pix/cobrancas?status=&pagina=&tamanho=`                     |
| `pix`          | `cobrar`                  | `POST /contas/{conta}/pix/cobrancas`                                             |
| `pix`          | `pagar`                   | `POST /contas/{conta}/pix/pagamentos`                                            |
| `pix`          | `listarAgendados`         | `GET /contas/{conta}/pix/agendamentos?status=&pagina=&tamanho=`                  |
| `pix`          | `agendar`                 | `POST /contas/{conta}/pix/agendamentos`                                          |
| `pix`          | `atualizarAgendamento`    | `PATCH /contas/{conta}/pix/agendamentos/{agendamentoId}`                         |
| `pix`          | `cancelarAgendamento`     | `DELETE /contas/{conta}/pix/agendamentos/{agendamentoId}`                        |
| `pix`          | `disponivelParaDevolucao` | `GET /contas/{conta}/pix/transacoes/{transacaoId}/devolucoes/disponivel`         |
| `pix`          | `devolver`                | `POST /contas/{conta}/pix/transacoes/{transacaoId}/devolucoes`                   |
| `contas`       | `listar`                  | `GET /contas`                                                                    |
| `contas`       | `obter`                   | `GET /contas/{conta}`                                                            |
| `contas`       | `trocar`                  | `PUT /sessao/conta`                                                              |
| `contas`       | `saldo`                   | `GET /contas/{conta}/saldo`                                                      |
| `multicontas`  | `consolidado`             | `GET /usuarios/{usuario}/multicontas`                                            |
| `pagamentos`   | `consultarCodigo`         | `GET /contas/{conta}/pagamentos/codigo?codigo=`                                  |
| `pagamentos`   | `exemplos`                | `GET /contas/{conta}/pagamentos/exemplos?tipo=`                                  |
| `pagamentos`   | `calcularDarf`            | `POST /contas/{conta}/pagamentos/darf/calculo`                                   |
| `pagamentos`   | `confirmar`               | `POST /contas/{conta}/pagamentos`                                                |
| `usuario`      | `perfil`                  | `GET /usuarios/{usuario}/perfil`                                                 |
| `usuario`      | `dadosCadastrais`         | `GET /usuarios/{usuario}/dados-cadastrais?conta=`                                |
| `usuario`      | `seguranca`               | `GET /usuarios/{usuario}/seguranca`                                              |
| `usuario`      | `dispositivos`            | `GET /usuarios/{usuario}/dispositivos`                                           |
| `usuario`      | `atualizarPerfil`         | `PATCH /usuarios/{usuario}/perfil`                                               |
| `usuario`      | `solicitacoes`            | `GET /usuarios/{usuario}/solicitacoes-alteracao?conta=`                          |
| `usuario`      | `solicitarAlteracao`      | `POST /usuarios/{usuario}/solicitacoes-alteracao`                                |
| `usuario`      | `trocarSenha`             | `POST /usuarios/{usuario}/senha`                                                 |
| `usuario`      | `removerDispositivo`      | `DELETE /usuarios/{usuario}/dispositivos/{dispositivo}`                          |
| `usuario`      | `bloquearToken`           | `POST /usuarios/{usuario}/token/bloqueio`                                        |
| `usuario`      | `ativarNovoToken`         | `POST /usuarios/{usuario}/token/ativacao`                                        |
| `acessos`      | `listar`                  | `GET /contas/{conta}/usuarios?busca=&status=`                                    |
| `acessos`      | `criar`                   | `POST /contas/{conta}/usuarios`                                                  |
| `acessos`      | `atualizar`               | `PATCH /contas/{conta}/usuarios/{id}`                                            |
| `acessos`      | `bloquear`                | `POST /contas/{conta}/usuarios/{id}/bloqueio`                                    |
| `acessos`      | `perfis`                  | `GET /contas/{conta}/perfis`                                                     |
| `acessos`      | `historico`               | `GET /contas/{conta}/acessos/historico`                                          |
| `cartoes`      | `listar`                  | `GET /contas/{conta}/cartoes?busca=&situacao=`                                   |
| `cartoes`      | `obter`                   | `GET /contas/{conta}/cartoes/{id}`                                               |
| `cartoes`      | `compras`                 | `GET /contas/{conta}/cartoes/{id}/compras?periodo=&categoria=`                   |
| `cartoes`      | `bloquear`                | `POST /contas/{conta}/cartoes/{id}/bloqueio`                                     |
| `cartoes`      | `cancelar`                | `POST /contas/{conta}/cartoes/{id}/cancelamento`                                 |
| `cartoes`      | `pedirSegundaVia`         | `POST /contas/{conta}/cartoes/{id}/segunda-via`                                  |
| `cartoes`      | `ajustarLimite`           | `PATCH /contas/{conta}/cartoes/{id}/limite`                                      |
| `notificacoes` | `listar`                  | `GET /usuarios/{usuario}/notificacoes?pagina=&tamanho=&tipo=&naoLidas=`          |
| `notificacoes` | `marcarLidas`             | `PATCH /usuarios/{usuario}/notificacoes`                                         |
| `notificacoes` | `limpar`                  | `DELETE /usuarios/{usuario}/notificacoes`                                        |

Regras

1. **Um razão só.** Home, Extrato, saldo e comprovante usam lançamentos. Pix enviados entram no razão como efetivados e agendamentos ativos entram como futuros.
2. **Efetivar uma operação** passa pela confirmação por senha ou token. Consulte `servicos.limites.verificar`. Dentro do limite e da alçada, registre o lançamento. Fora do limite ou da alçada, enfileire a operação e informe o envio para aprovação.
3. A aprovação registra o lançamento uma vez. A reprovação altera a pendência.
4. O limite Pix disponível é calculado pelo domínio de limites a partir da configuração da conta e dos débitos Pix efetivados. Pagar, Home e verificações usam esse mesmo cálculo.
5. Cada domínio controla suas chaves de armazenamento e informa as alterações pela assinatura do simulado.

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
| `pagar.boleto`, `pagar.convenios`                                                                                        | `/banco/transferencias/pagar/boleto`, `convenios`                      | `pagar`          |

A área do usuário registra `conta.perfil`, `conta.dados`, `conta.seguranca`, `conta.acessos` e `conta.notificacoes` (pai `conta`, rotas em `/banco/conta/...`).

Pacote novo com rota própria acrescenta o id no registro (arquivo do P00/P00b) e diz isso na "Entrega" do cartão.
