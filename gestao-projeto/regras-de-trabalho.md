# Regras de trabalho

## Comunicação

- Tudo em português.
- Antes de criar ou mudar arquivos, o Claude apresenta um plano do tamanho da tarefa e espera o "ok" do Tide.
- Nada é apagado sem perguntar.
- Uma fase por vez, com ok explícito para começar cada uma.

## Entregas

- Cada fase tem relatório em **.html**, salvo em `design-system/docs/` e copiado em `gestao-projeto/entregas/`.
- Toda entrega termina com uma **lista numerada do que o Tide valida**: onde olhar, como é o resultado bom e a recomendação do Claude.
- A cada entrega, o Claude atualiza o `01-roadmap.md`, o `02-decisoes.md` e o `03-changelog.md`.

## Pull requests e Git

- O Claude cuida de todo o Git: uma branch por fase ou grupo (`feat/fase-N-...`), commits pequenos e PR.
- Em todo PR: **code review** e **security review**, com os achados num comentário do PR, e bugs corrigidos antes da entrega.
- Quando o Tide aprova a lista de validação, o Claude faz o merge (merge commit) e avisa em uma linha.
- Nunca: force-push na `main`, reescrever histórico ou apagar branches e arquivos sem perguntar.
- Autor dos commits: `tidecardoso1881`.

## Qualidade

- Nenhuma cor ou medida fixa no código das telas: `npm run lint` barra.
- Antes de cada PR: `npm run build`, `npm run lint`, `npm run format:check` e `npm test` passando, e conferência no navegador.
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
