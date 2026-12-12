# Padrões de desenvolvimento

Como o código deste projeto é escrito. Vale para qualquer pessoa ou agente que desenvolve aqui. O revisor devolve o PR que não seguir estes padrões.

## 1. Stack

Vite 8, React 19, TypeScript 7, Tailwind 4, React Router 8, Vitest + Testing Library + axe-core, Playwright, Oxlint, Prettier. Bibliotecas já disponíveis: `radix-ui` (primitivos acessíveis), `@tanstack/react-table` (tabelas), `react-day-picker` e `date-fns` (datas), `zod` (validação), `lucide-react` (ícones), `@dnd-kit` (arrastar), `jspdf` (PDF), `qrcode` e `jsqr`. **Não adicione dependência** sem pedir: o `package.json` só muda no pacote de base.

## 2. TypeScript

- Modo estrito (padrão do TypeScript 7 neste projeto) com `noUnusedLocals`, `noUnusedParameters`, `verbatimModuleSyntax` e `erasableSyntaxOnly`.
- **Proibido:** `any`, `as any`, `@ts-ignore`, `@ts-expect-error` sem justificativa, `!` (non-null) para calar o compilador, `enum` e `namespace` (use uniões de literais: `type Canal = 'Pix' | 'TED'`).
- Tipos de importação com `import type { ... }`.
- Props de componente em `interface <Nome>Props`, documentadas com `/** */` quando o significado não é óbvio. Estenda os atributos HTML quando o componente embrulha um elemento (`extends ButtonHTMLAttributes<HTMLButtonElement>`).
- Tipos de domínio (lançamento, pendência, favorecido...) são inferidos dos contratos Zod em `src/servicos/contratos/`.
- Funções puras de regra (cálculo, validação, formatação) ficam em arquivos `.ts` separados da tela, com teste unitário.
- Imports pelo atalho `@/` (`@/components/actions/Button`), nunca `../../..` entre áreas.

## 3. Componentes e telas

- **Use o catálogo primeiro.** Antes de criar qualquer elemento visual, procure em `src/components/` e no catálogo `/componentes` (botões, campos, controles, feedback, sobreposições, dados, segurança, navegação). Botão é `Button`, campo é `TextField`/`Select`/`Combobox`, tabela é `DataTable` com `ListToolbar`, valor em dinheiro é `Money`, data é `DateField`/`PeriodFilter`, vazio é `EmptyState`, confirmação é `ConfirmDialog`, painel lateral é `Sheet`, senha e token são `PasswordDialog`/`TokenDialog`, cabeçalho é `PageHeader` com trilha, atalhos são `ShortcutStrip`.
- Componente novo que só a sua área usa: dentro da pasta da área (`src/features/<area>/components/`). Se servir a outras áreas, diga na entrega; ele só vai para `src/components/` (com arquivo `*.catalog.tsx` ao lado, que o catálogo encontra sozinho) por decisão do revisor.
- Componentes de função, **export nomeado** (`export function ExtratoPage()`), um componente principal por arquivo, nome do arquivo igual ao do componente em PascalCase. Hooks em `useAlgo.ts`. Arquivos de regra em camelCase.
- Estado local (`useState`) por padrão. Para dados da conta, use as consultas e mutações de `src/servicos/react.ts`.
- Classes com `cn()` de `@/lib/cn` (não use tailwind-merge).
- Textos da tela em português do Brasil, curtos, sem jargão; números e datas no formato brasileiro (`Money`, `toLocaleDateString('pt-BR')`, `date-fns` com `ptBR`).

## 4. Tema, marca e layout

- **Nenhuma cor ou medida fixa** nas telas: nada de `#hex`, `rgb()`, `oklch()` nem `px` solto; use as classes dos tokens (`bg-surface`, `text-content`, `text-brand-primary`, `border-line`, `h-control-md`, `text-title`...). `npm run lint` barra. Exceção só com `// tokens-ignore` e justificativa no PR.
- O IB nasce neutro (preto, cinza, branco) e só muda com a marca do visitante; nunca use as cores da ferramenta (Sinergia) dentro do portal.
- Temas Escuro e Claro: confira os dois.
- Computador (1920, 1440, 1366) e tablet (a partir de 768 px), sem rolagem lateral; abaixo disso o portal já mostra o aviso. Grades com `minmax(0,1fr)`, textos que quebram linha.
- Toda tela do portal: `PageHeader` com trilha "Início › Área › Tela"; listas no molde do benchmark (busca e filtros no topo, ações à direita, coluna de ações fixa); "Ocultar valores" respeitado em todo valor (use `Money`, que já respeita).
- Nenhuma referência à marca original do Figma: nome, logo, textos, fotos. Empresas e pessoas sempre inventadas.

## 5. Rotas e pastas

- Cada área tem a sua pasta `src/features/<area>/` e o seu `<Area>Routes.tsx`, registrado uma vez no router pela base. Telas novas da área entram no `<Area>Routes.tsx` da área, não no router.
- Endereços em português, minúsculos, com hífen: `/banco/transferencias/ted`, `/banco/pix/extrato`.
- Ligações entre áreas usam as funções de rota exportadas pela área (como `pagarPath()` do Pix), nunca texto de endereço repetido.

## 6. Camada de serviços

- A tela usa `useConsulta` para ler ou `useMutacao` para gravar por meio de `servicos.<dominio>`. O índice seleciona a implementação simulada ou a API conforme `VITE_SERVICOS`.
- Crie contratos em `src/servicos/contratos` e implementações em `src/servicos/simulado`. Defina entradas, respostas e tipos inferidos no contrato Zod. Documente a rota REST de cada método no JSDoc. Registre o domínio em `src/servicos/index.ts`.
- Em features, importe a interface pública de `@/servicos` e os hooks de `@/servicos/react`. Os imports de `@/demo` ainda existentes em Home e Pix são exceções temporárias. O [contrato do IB](contrato-ib.md) lista os serviços e seus métodos.
- Rejeite falhas com `ErroServico`. Use `ConsultaEstado` para exibir o Skeleton durante o carregamento, o Alert com “Tentar de novo” em caso de erro e o EmptyState quando não houver resultados.
- Para movimentar dinheiro, confirme a operação, consulte o limite e decida entre registrar no razão ou enfileirar para aprovação.
- Os dados fictícios são versionados por conta ou usuário. A implementação web injeta o armazenamento do navegador. O domínio dono grava seus dados e notifica assinantes após alterações; `useConsulta` refaz a leitura quando recebe a notificação.

## 7. Acessibilidade (WCAG AA)

- Todo controle com nome acessível (rótulo visível ou `aria-label`); ícone sozinho é `IconButton` com `label`.
- Foco visível, ordem de tabulação lógica, `Esc` fecha sobreposições e o foco volta ao botão que abriu (os componentes do catálogo já fazem).
- Erro de campo ligado ao campo (`aria-describedby`, já no `TextField`) e foco no primeiro inválido.
- Respeite "reduzir movimento". Não use só cor para dar sentido (status com texto ou ícone).

## 7b. Segurança

- Nada de `dangerouslySetInnerHTML`, `eval`, `new Function` ou HTML montado com texto do usuário.
- Entrada do usuário validada com `zod` e com limite de tamanho.
- Nenhum segredo, chave ou endereço de serviço no código: endereços vêm de `import.meta.env.VITE_*`.
- Links externos com `rel="noopener noreferrer"`.

## 8. Testes

- **Unitários** (Vitest) ao lado do código: regras puras e comportamento dos componentes, com `renderWithBrand` e `axeViolations` de `src/test/render.tsx` (zero violações).
- **Navegador** (Playwright): `e2e/<area>/h<épico>-<n>-<nome>.spec.ts`, **um teste por critério de aceite**, com o id no título (`test('H7.2-c confirma com token e mostra o comprovante', ...)`). Os quatro projetos rodam: computador e tablet, Escuro e Claro. Convenções e fixtures em `e2e/README.md` e `e2e/support/fixtures.ts`.
- Não desligue, pule nem enfraqueça teste para passar.

## 9. Git e entrega

- Uma branch por pacote, saindo da `develop` atualizada: `feature/<area>-<feature>`.
- Commits pequenos em português no formato `tipo(area): o que mudou` (`feat`, `fix`, `test`, `docs`, `refactor`).
- Só arquivos do produto no commit (código, testes, documentação de produto). Nada de cartões, logs, rascunhos, prints soltos ou resultados de teste. Use `git add <arquivos>` conferindo o `git status`.
- Antes de entregar: `npm run check` (formatação, lint, regra de cor, marca, tipos, testes), `npm run build` e os testes de navegador da área, todos verdes.
- Relatório da entrega em `gestao-projeto/entregas/relatorio-<pacote>.html`, com a lista numerada do que o Tide confere na tela.

## 10. O que o revisor devolve

Qualquer item acima fora do padrão, e em especial: elemento visual recriado quando já existe no catálogo; `any` ou supressão de tipo; cor ou medida fixa; arquivo fora da pasta do pacote; critério de aceite sem teste de navegador; texto em inglês ou com jargão na tela; tela que quebra no tablet ou num dos temas; arquivo de processo no commit.

## 11. Recursos liberados e bloqueados

Na demonstração comercial só alguns recursos ficam abertos; os outros continuam no menu, com cadeado (P00b).

- Toda funcionalidade nova com rota própria registra o id em `src/config/recursos.ts` (um id por área e por tela com rota própria) e ganha o nome e a rota ali. O `RecursoPorRota` do router já protege o endereço e os filhos dele; não é preciso envolver a rota à mão.
- Menu, atalhos e qualquer botão que leva a um recurso leem **só** `useRecurso(id)` (ou `useRotaLiberada(endereço)`). Nunca escreva lista de bloqueados fora do registro.
- Atalho novo: use `ShortcutStrip` ou `ShortcutTileDaRota`; o cadeado aparece sozinho.
- O padrão é tudo liberado (perfil `completo`). Quem decide o que fica bloqueado é o Tide, pela página de administração ou pelo perfil.
