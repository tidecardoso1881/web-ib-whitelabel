# Regras de trabalho

## Comunicação

- Tudo em português.
- Antes de criar ou mudar arquivos, o Claude apresenta um plano do tamanho da tarefa e espera o "ok" do Tide.
- Nada é apagado sem perguntar.
- Uma fase por vez, com ok explícito para começar cada uma.

## Entregas

- Cada fase tem relatório em **.html**, salvo em `design-system/docs/` e copiado em `gestao-projeto/entregas/`.
- Toda entrega termina com uma **lista numerada do que o Tide valida na tela**: onde olhar, como é o resultado bom e a recomendação do Claude.
- **O Tide valida só a tela.** Ele é funcional e não olha Git, PR nem código. "Tela ok" é a aprovação da entrega: o Claude cuida do resto do Git sem pedir validação de PR. (Tide, 11/12/2026)
- A cada entrega, o Claude atualiza o `01-roadmap.md`, o `02-decisoes.md` e o `03-changelog.md`.

## Pull requests e Git

- O Claude cuida de todo o Git: branches, commits pequenos, PRs e merges, seguindo o Git Flow abaixo.
- Em todo PR: **code review** e **security review**, com os achados num comentário do PR, e bugs corrigidos antes da entrega.
- Quando o Tide aprova a tela, o Claude faz o merge (merge commit) e avisa em uma linha.
- **O Claude só faz merge com a pipeline verde** (GitHub Actions). O GitHub não bloqueia sozinho no plano gratuito, então essa regra é do Claude. Sem GitHub Pro. (Tide, 11/12/2026)
- Nunca: force-push na `main`, reescrever histórico ou apagar arquivos sem perguntar.
- Branches de feature já juntadas podem ser apagadas pelo Claude depois do merge. (Tide deixou a critério do Claude, 11/12/2026)
- Autor dos commits: `tidecardoso1881`.

## Git Flow (a partir da fase 3)

```
main ─────────●──────────────────────────●──────────  (versão de demonstração, sempre estável)
               \                        / release
develop ────────●────●─────●─────●─────●────────────  (integração)
                 \  /     /     /
feature/componentes-botoes      feature/componentes-campos   feature/login-layouts ...
```

| Branch                      | Para que serve                                                                    | Sai de    | Volta para           |
| --------------------------- | --------------------------------------------------------------------------------- | --------- | -------------------- |
| `main`                      | Versão estável para demonstração a clientes                                       | —         | —                    |
| `develop`                   | Onde as features prontas se juntam                                                | `main`    | `main`, numa release |
| `feature/<epico>-<feature>` | Uma feature por branch (ex.: `feature/componentes-botoes`, `feature/home-cartao`) | `develop` | `develop`, por PR    |
| `hotfix/<nome>`             | Correção urgente da demonstração                                                  | `main`    | `main` e `develop`   |

Como funciona:

1. **Uma feature = uma branch = um PR para `develop`.** O PR traz o relatório e a lista de validação. Com o ok do Tide, o Claude faz o merge em `develop`.
2. **Release:** quando uma fase ou épico fecha, o Claude abre o PR `develop → main` com o resumo do que entra. Com o ok do Tide, faz o merge, e a `main` vira a nova demonstração.
3. **Hotfix:** se a demonstração quebrar, a correção sai da `main`, volta para a `main` e também para a `develop`.
4. A `main` e a `develop` só mudam por PR. Nunca há commit direto, force-push ou histórico reescrito.
5. Branches de feature são apagadas pelo Claude depois do merge.

### Vários agentes ao mesmo tempo

Para 3 ou 4 agentes trabalharem em paralelo sem se atrapalhar:

- **Cada agente fica com uma feature**, ou seja, uma branch própria a partir da `develop`.
- **Cada agente usa sua própria pasta de trabalho** (`git worktree`), em `D:\06. Portal IB Whitelabel\.worktrees\<feature>`. Assim um não troca a branch do outro.
- **Cada agente usa sua própria porta** do servidor de teste: 5173 (principal), depois 5174, 5175, 5176.
- **Features não mexem nos mesmos arquivos.** Cada componente fica na sua pasta (`src/components/<grupo>/`) e se registra sozinho no catálogo. Não existe uma lista central que todo mundo precise editar.
- Arquivos compartilhados, como tokens, `theme.css`, rotas e `package.json`, só mudam numa feature própria (ex.: `feature/tokens-ajuste`), uma de cada vez.
- Antes do PR, cada feature traz a `develop` mais recente para dentro dela e resolve o que for preciso ali, nunca na `develop`.
- **Depois de trocar de branch, o servidor de teste é reiniciado.** Senão o Tailwind continua mostrando o estilo antigo.

## Repositório limpo (Tide, 12/12/2026)

O GitHub é vitrine: quem baixar o projeto vê só o produto. **Não entram no repositório:** a pasta de orquestração local (`_orquestra/`), cartões de tarefa, logs de agentes, pastas de trabalho (`.worktrees/`), rascunhos e anotações de agentes, prints soltos, `test-results/`, `playwright-report/`, caches (`.figma-cache/`) e arquivos de editor. O `.gitignore` cobre esses itens; mesmo assim, o Claude confere a lista de arquivos de cada PR antes do merge e devolve o que tiver arquivo de processo.

Entram: código, testes, design system e a documentação de produto e gestão em `gestao-projeto/` (visão, roadmap, decisões, changelog, regras, PRD, épicos, SDD, relatórios de entrega).

## Qualidade

- Nenhuma cor ou medida fixa no código das telas: `npm run lint` barra.
- Antes de cada PR: `npm run check` e `npm run build` passando, e conferência no navegador.
- **Pipeline (GitHub Actions)** em todo PR e envio para `develop` e `main`: formatação, lint, regra de cor, marca original (termos num segredo do repositório), testes, tipos e build.
- **Testes de navegador no CI** (Tide, 14/12): no PR, só a área alterada (`scripts/ci/escopo-e2e.mjs`); PR só de documentação não roda. O envio para `develop` e `main` roda sempre a bateria completa. O resultado sai num comentário curto no PR: leia ele antes de abrir o log.
- **Guarda do repositório limpo no CI** (`scripts/ci/repo-limpo.mjs`): PR com arquivo de processo fica vermelho.
- **Antes de cada envio**, o gancho `.githooks/pre-push` roda `npm run check`. Ele é ligado sozinho pelo `npm install`.
- Acessibilidade: contraste WCAG AA, foco visível e respeito a "reduzir movimento".

## Skills

Cada entrega diz quais skills foram usadas. Referência:

- Tokens e temas: design-system, senior-frontend.
- Componentes e telas: figma-design-to-code, ux-design-systems, web-accessibility.
- Todo PR: code-review, security-review.

## Marca e Figma

- Nenhuma referência à marca original do Figma no projeto. Marca padrão: Sinergia Soft.
- O Figma é lido pela API e guardado em `.figma-cache/`, fora do Git. O limite é de cerca de 20 chamadas por mês, então o trabalho é feito a partir do cache.
- O token do Figma fica numa variável de ambiente do Windows e nunca vai para arquivos.

## Ferramenta e internet banking são coisas diferentes

- **A ferramenta** que customiza o banco (página inicial, editor "Monte seu banco", aviso de tela pequena) é da Sinergia Soft e usa sempre as cores dela, fixas. Ela não muda com as escolhas do visitante.
- **O internet banking** (as prévias do Portal e do Login, e o próprio banco) nasce em preto, cinza e branco, sem logo, e só muda com o que o visitante escolhe.
- No código: `.ib-tool` (cores fixas em `src/theme/theme.css`) para a ferramenta e `.ib-brand` para o banco. O teste `scripts/tool-tokens.test.ts` confere que `.ib-tool` continua igual às cores da Sinergia.

## Status dos épicos sempre registrado

- O quadro de status dos 13 épicos fica em `01-roadmap.md` (Finalizado, Parcialmente aprovado, Em andamento, Não iniciado), com a pendência de cada um. Atualizar a cada entrega e a cada aprovação. (Tide, 12/12/2026: "importante registrar quais épicos estão sendo finalizados e quais estão sendo trabalhados")

## QA (a partir do épico Pix)

- Um agente de QA testa cada feature contra os critérios Dado / Quando / Então das histórias, com testes de navegador (Playwright), antes de a tela chegar ao Tide. (Tide, 12/12/2026)
- Os testes rodam no CI em computador e tablet, temas Escuro e Claro. Convenção em `e2e/README.md`.
- O QA comenta no PR o resultado (passou, ou falhou com passos para reproduzir) e não corrige código de feature: reporta ao agente da feature.
- História sem critério Dado / Quando / Então não vira teste: o QA aponta a lacuna, não inventa critério.

## Painel do projeto: descrição e % em todo cartão

- Todo cartão do painel abre com descrição: objetivo, o que o Tide vai ver na tela e o histórico de status. (Tide, 15/12/2026)
- Todo cartão em andamento mostra o % de entrega, atualizado a cada etapa. Os devs registram no log uma linha de progresso com o % a cada ciclo; o orquestrador copia esse % para o painel a cada passagem. (Tide, 15/12/2026)
