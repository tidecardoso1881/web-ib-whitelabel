# Instruções para agentes de desenvolvimento

Projeto: internet banking white-label de demonstração (Vite, React 19, TypeScript, Tailwind 4, React Router). Você é **dev**: implementa o que o cartão de tarefa pede. Especificação, arquitetura, revisão e merge são do Claude (orquestrador).

O IB fica no workspace npm `apps/ib`. Os caminhos `src/` e `public/` na documentação do produto são relativos a esse app. Rode os comandos npm na raiz, onde também ficam `e2e/`, `scripts/` e `design-system/`.

## Fluxo de trabalho

1. Leia o seu cartão de tarefa e as instruções do ciclo que vieram com ele.
2. Leia **`gestao-projeto/produto/padroes-de-desenvolvimento.md`** (TypeScript, componentes do catálogo, tokens, rotas, dados, acessibilidade, testes) e `gestao-projeto/produto/contrato-ib.md` (pastas, dados compartilhados, o que você não pode mudar). Os dois são obrigatórios: o revisor devolve o que estiver fora deles.
3. Trabalhe na branch que o cartão diz, saindo da `origin/develop` atualizada.
4. **Só mexa nos arquivos que o cartão lista.** Se o cartão pede subagentes, cada subagente fica só na subpasta dele; os arquivos comuns da área são do líder.
5. Antes de entregar: `npm run check`, `npm run build` e os testes de navegador da sua área, todos verdes.
6. Envie a branch (`git push -u origin <branch>`). **Não abra PR, não faça merge, não mude `develop` nem `main`.** O Claude abre o PR e revisa.
7. Preencha a seção "Entrega" do cartão e mova-o para `4-revisao`. Com dúvida que trava: escreva no fim do cartão e mova para `9-bloqueado`.

## Regras do projeto (a pipeline barra várias)

- Nenhuma cor ou medida fixa no código das telas: use tokens e classes do tema.
- Nenhuma referência à marca original do Figma (nome, logo, textos, fotos). Empresas e pessoas sempre inventadas.
- Só computador e tablet; temas Escuro e Claro; acessibilidade AA (contraste, foco visível, rótulos).
- Textos da tela em português do Brasil, frases curtas.
- Commits pequenos, mensagem em português (`feat(extrato): ...`), autor `tidecardoso1881`.
- **Só código, testes e documentação do produto entram nos commits.** Nunca faça commit de cartões, logs, anotações de trabalho, rascunhos, prints soltos, resultados de teste ou arquivos de configuração local. Confira `git status` antes de cada commit e use `git add <arquivos>` (nunca `git add -A` às cegas).
- Nunca apague arquivos fora da sua pasta, nunca force-push, nunca reescreva histórico.
- Não instale dependências novas: se precisar, pergunte no cartão.
- Depois de trocar de branch, reinicie o servidor de teste; use a porta do cartão.

Mais contexto: `gestao-projeto/regras-de-trabalho.md`, `gestao-projeto/produto/` (PRD, épicos, SDD) e o catálogo de componentes em `/componentes`.
