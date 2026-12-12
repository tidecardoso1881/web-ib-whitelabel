# Modelo de spec (SDD)

Copie a seção abaixo para cada história. Mantenha curto: o que não muda a implementação não entra.

---

## H<épico>.<n> · <título da história>

**História:** [link para a história no épico]  
**Status:** rascunho | pronta | em construção | entregue

### Escopo

- Entra: <o que esta história constrói>
- Não entra: <o que fica para outra história>

### Arquivos

| Arquivo   | O que muda                |
| --------- | ------------------------- |
| `src/...` | novo / alterado: <resumo> |

### Dados e estado

- Tipos (TypeScript) e de onde vêm os dados (`src/demo/...`).
- Estado: local, contexto ou `localStorage` (chave `ib:...`, versão).

### Comportamento

Regras em linguagem direta, uma por linha. Inclui erros, vazios e limites.

### Acessibilidade

Papéis, nomes, foco, teclado e avisos para leitor de tela.

### Critérios → testes

| Critério | Teste (arquivo · nome)                |
| -------- | ------------------------------------- |
| a        | `....test.tsx` · `H<n>-a <descrição>` |

### Riscos e decisões

- <dependência, decisão em aberto ou risco técnico>
