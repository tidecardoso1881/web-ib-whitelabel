# Testes de navegador (E2E)

Abrem o banco num navegador de verdade e conferem os critérios de aceite das histórias
(Dado / Quando / Então) de `gestao-projeto/produto/epicos/`. Rodam no CI em todo PR, no job
**Testes de navegador (E2E)**. Quem cuida é o agente de QA.

## Onde cada teste roda

Todo teste roda em 4 combinações (projetos do `playwright.config.ts`):

| Projeto             | Tela                          | Tema   |
| ------------------- | ----------------------------- | ------ |
| `computador-escuro` | 1440 × 900                    | Escuro |
| `computador-claro`  | 1440 × 900                    | Claro  |
| `tablet-escuro`     | 820 × 1180 (em pé, com toque) | Escuro |
| `tablet-claro`      | 820 × 1180 (em pé, com toque) | Claro  |

Um critério que só vale num dispositivo usa `test.skip(dispositivo !== 'tablet', 'motivo')`.

## Pastas

```
e2e/
  support/fixtures.ts   test, expect e ajudantes (entrar no banco, acessibilidade, sem rolagem lateral)
  regressao/            épicos já entregues (E2 Acesso, E3 Estrutura, E4 Home)
  pix/                  épico E6, um arquivo por feature
```

## Convenção (vale para todo épico novo)

1. **Um arquivo por feature:** `e2e/<epico>/<historia>-<feature>.spec.ts`.
   Exemplos do Pix: `e2e/pix/h6-1-tela-inicial.spec.ts`, `e2e/pix/h6-6-minhas-chaves.spec.ts`.
2. **Um `test.describe` por história**, com o código e o nome dela: `'H6.6 Minhas chaves'`.
3. **Um teste por critério**, começando pelo código da história e a letra do critério na ordem do
   épico (a = primeiro "Dado"): `test('H6.6-b excluir uma chave pede confirmação', ...)`.
   Um teste pode cobrir mais de um critério (`H6.6-a/b`). Assim, o relatório mostra direto qual
   critério falhou.
4. **Importe sempre de `../support/fixtures`**, não de `@playwright/test`: é o que aplica o tema
   do projeto.
5. **Entrar no banco:** `entrarDireto(page, '/banco/pix')` quando o teste não é sobre o login
   (rápido); `entrarPelaTela(page)` quando é.
6. **Ache os elementos como o usuário vê:** `getByRole`, `getByLabel`, `getByText`. Nada de classe
   CSS. Se um botão não tem nome acessível, isso já é um defeito a reportar. `data-testid` só em
   último caso (ex.: gráfico), com o nome `pix-<coisa>`.
7. **Sem esperas fixas** (`waitForTimeout`): use `expect(...).toBeVisible()`, que já espera.
8. **Acessibilidade:** cada tela nova tem um teste com `violacoesDeAcessibilidade(page)` igual a
   `[]` nos dois temas. Ignorar uma regra só para problema já reportado, com comentário.
9. **Dados fictícios:** só os de `src/demo/` (Marina Duarte, contas Atlas, Nova Rota, Ateliê
   Verde). Nunca dados ou marcas reais.
10. **Critério sem Gherkin não vira teste.** O QA aponta a lacuna; não inventamos critério.

## Rodar

```bash
npm run test:e2e              # tudo (faz o build e sobe o preview na porta 4173)
npm run test:e2e:pix          # só o Pix
npx playwright test --project computador-claro -g "H6.6"   # um projeto e uma história
npx playwright show-report    # relatório com fotos e trace do que falhou
```

Primeira vez na máquina: `npx playwright install chromium`. Se já houver um Chromium
instalado, aponte para ele com `PW_CHROMIUM_PATH=/caminho/do/chromium`.

## Quando um teste falha no PR de uma feature

O QA comenta no PR: critério, combinação (ex.: `tablet-claro`), passos para reproduzir e o que
aconteceu × o esperado. O QA **não corrige o código da feature**; quem corrige é o agente dela.
No CI, o relatório com fotos fica no artefato `relatorio-e2e` da execução.
