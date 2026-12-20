# {Área} · {Produto} (técnica)

- **Produto:** {Comercial | Internet Banking | Retaguarda | Core banking | Plataforma | Visão geral}
- **Área:** {nome da área}
- **Tipo:** técnica
- **Fontes:** {links para a arquitetura, as ADRs, as decisões, os contratos e o SDD}
- **Estado:** {rascunho | em revisão | publicada}
- **Atualizada em:** {dd/mm/aaaa}

## 1. Visão geral e estado

{Para que serve a área e onde ela mora no código. Separe sempre **hoje** (o que o código faz) de **alvo** (o que a arquitetura decidiu).}

- **{Parte}.** Hoje: {hoje}. Alvo: {alvo}.

## 2. Contexto e contêineres

{Recorte do C4 (níveis 1 e 2) que interessa à área. O desenho completo fica em `visao-geral/arquitetura-c4.md`.}

```mermaid
flowchart LR
  A["Contêiner A"] -->|"o que passa"| B["Contêiner B"]
```

## 3. Componentes

{C4 nível 3 só se ajudar: os módulos da área e como se ligam.}

## 4. Contratos de API

{Uma entrada por operação, com a rota, a entrada e a saída, apontando para o arquivo em `packages/contratos/`. Cite regras de validação e códigos de erro.}

- **`{operação}`**, `{MÉTODO} {rota}`. Entrada: `{schema}`. Saída: `{tipo}`.

## 5. Fluxos principais

{Um diagrama de sequência por fluxo. Marque no texto o que é alvo e o que já existe.}

```mermaid
sequenceDiagram
  actor U as Usuário
  participant A as Contêiner A
  U->>A: ação do usuário
  A-->>U: resposta
```

## 6. Modelo de dados

{Diagrama ER (`erDiagram`) e, onde houver ciclo de vida, `stateDiagram-v2`. Diga onde os dados moram hoje e onde vão morar.}

## 7. Segurança e dinheiro

{Validação de entrada, autorização, idempotência, valores em centavos, auditoria.}

## 8. Decisões

{Links para as ADRs e decisões que sustentam o desenho.}

## 9. Pendências

{Lacunas técnicas, contradições entre fonte e código, decisões em aberto. Uma linha cada, dizendo quem decide.}

- {Pendência.} _Quem decide: {arquiteto | Tide}._

## 10. Referências

- {Link para a fonte.}
