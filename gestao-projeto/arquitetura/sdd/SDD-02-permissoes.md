# SDD-02 · Permissões

**Situação:** proposta do arquiteto, para os devs de backend · **Data:** 18/12/2026 · **Cartão:** P46-SDD-02 · **Depende de:** [SDD-00](SDD-00-fundacao.md), [SDD-01](SDD-01-multitenant-identidade.md) · **Próximos:** SDD-03 (contas e extrato), SDD-04 (transferências e aprovações).

Este documento diz **o que cada pessoa pode fazer numa conta**: o tipo de acesso (Master ou Operador), o **catálogo** de áreas e caixas da matriz, como a matriz e a alçada são **gravadas no core**, como o **BFF avalia** a regra em toda rota (e o core confere de novo), como o **menu some** sem Visualizar, por que a mudança vale **no próximo login**, e como a **Sinergia edita no lugar do Master**, com log e motivo. Usa a fundação do SDD-00 (repositório escopado, trilha, idempotência, erros) e a identidade do SDD-01 (vínculo, sessão, fotografia do acesso, confirmação por senha e token) e não as repete.

## Fontes e precedência

| Fonte                                                        | O que vale dela aqui                                                                                                                                                                                                                    |
| ------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tide, 18/12 (`LEIA-ME.md` dos anexos)                        | Core em Node com TypeScript; um BFF só para IB web e app, com no máximo um atributo que os diferencie                                                                                                                                   |
| E14, respostas do Tide às 19h40 (**a**, **b**, **c**, **d**) | **a:** perfil por usuário, sem perfis da empresa. **b:** nenhuma caixa marca outra sozinha, salvo Visualizar; Emissão só Incluir; Tarifas só Visualizar. **c:** a Sinergia edita no lugar do Master, com log. **d:** motivo obrigatório |
| E14, Q14.3, Q14.4, Q14.6, Q14.8, Q14.10; X5, X7, X8          | Caixas por área, alçada por usuário, Sinergia com log, mínimo de todos, próximo login, permissão no core, encerrar sessões                                                                                                              |
| E14, RN-13 a RN-42                                           | Regras da matriz, do menu, das rotas e do servidor                                                                                                                                                                                      |
| `matriz-de-permissoes.md` (seções 1 a 6)                     | Linhas, caixas, menu, cartões da Home, tela a tela e o mapa "operação × caixa" (seção 6)                                                                                                                                                |
| `handoff-retaguarda-E14-E15.md`, seção 3                     | Regras 1 a 8 do modelo de permissões                                                                                                                                                                                                    |
| ADR-001, seções 3.2 a 3.4 (anterior a 18/12)                 | Catálogo como dado puro, `pode()` único em web, app, BFF e core, tabela de rotas que nega por padrão, ordem 401 → 403 → 404                                                                                                             |
| SDD-00 e SDD-01                                              | `rotasCoreV1`, trilha, `seguranca.recusa`, `X-Sessao`, `sessao.fotografia_acesso`, `vinculo.versao_acesso`, `confirmacao`, R-23 a R-30 do SDD-01                                                                                        |

**Onde a ADR-001 diverge do E14, vale o E14** (regra do `LEIA-ME.md`):

| Assunto                  | ADR-001                                                | Este SDD (E14)                                                                                         |
| ------------------------ | ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------ |
| Cobrança › Emissão       | `visualizar` e `incluir` (QA.7)                        | **só Incluir**; não existe Visualizar em Emissão (resposta b, RN-31, RN-37)                            |
| Granularidade            | guardar por item (Pix, TED, TEF...) e mostrar por área | guardar **por linha da matriz** (6 linhas); a subárea é só etiqueta da operação (RN-42, Q14.13 aberta) |
| Quando a mudança vale    | na próxima ação (sessão sempre atual)                  | no **próximo login** (Q14.10, RN-18): vale a fotografia da sessão                                      |
| Perfis padrão            | modelos de permissão possíveis                         | **sem perfis**; matriz por usuário (resposta a, RN-30)                                                 |
| Crédito e Cartões        | itens próprios do catálogo                             | fora da matriz, **só Master** (RN-40, até a Q14.15)                                                    |
| Core confere só escritas | leituras só no BFF                                     | o core confere **toda** rota do BFF dos clientes (decisão deste SDD, seção 2.4)                        |

---

## 1. Objetivo e escopo

### Objetivo

Fazer com que **a mesma regra**, gravada uma vez no core, decida em todo lugar (IB web, app, BFF e core) o que a pessoa vê e faz numa conta, de modo que: sem Visualizar a área **some** (RN-32); só com Visualizar a pessoa **vê e não executa** (RN-33); o servidor **recusa** o que a tela esconde (RN-21, RN-39); e nenhuma caixa se marca sozinha, salvo a regra de Visualizar (resposta b).

### Entra

1. **Tipo de acesso** por vínculo (Master ou Operador): o dado já existe no SDD-01 (`vinculo.tipo_acesso`); aqui entram o que ele libera e as regras de mudança.
2. **Catálogo** de áreas e caixas (as 6 linhas e as 4 caixas da matriz), como dado puro no contrato e como tabela de referência no banco.
3. **Matriz do Operador** por vínculo, gravada só por inclusão (cada mudança é uma versão nova).
4. **Alçada** por vínculo, em centavos (Q14.4: o valor é da pessoa na conta).
5. A função **`pode()`** e a **tabela de rotas** do BFF e do core, que negam por padrão.
6. **Menu, Home e pontos de entrada** derivados da matriz (o front desenha; a regra é do contrato).
7. **Mínimo de todos** (Q14.8, X7) e o **contato do Master**.
8. **Fotografia** da matriz e da alçada na sessão (amplia a R-20 do SDD-01): mudança vale no próximo login.
9. **Edição pela Sinergia** no lugar do Master, com motivo (resposta c, d).
10. **Histórico de acessos** da conta e registro das recusas por falta de permissão (RN-25, RN-39).
11. Tabela de **casos de `pode()`** que qualquer implementação roda (Node hoje; outra linguagem, se um dia vier).

### Não entra (e onde fica)

| Assunto                                                                                                                                  | Onde                                                                       |
| ---------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Vínculo, situação, convite, troca de Master, sessão, confirmação por senha e token                                                       | SDD-01 (este SDD só acrescenta campos)                                     |
| **Faixas de aprovadores da conta** (Q14.4: quantos aprovadores por faixa de valor), fila de Aprovações, "quem inicia vai para aprovação" | SDD-04 (usa `dentroDaAlcada()` e `podeAprovar()` daqui)                    |
| Regras de cada operação (saldo, limite, Pix, boleto)                                                                                     | SDD-03 em diante; cada SDD declara a caixa da sua rota pelo catálogo daqui |
| Papéis da Sinergia na retaguarda (gerente comercial, diretores, suporte) e o workflow (X9)                                               | SDD do BFF da retaguarda                                                   |
| Cadeado da vitrine ("Disponível na versão completa")                                                                                     | outro mecanismo (RN-22); não é permissão e não passa por aqui              |
| Perfis nomeados reutilizáveis, "Reaplicar modelo"                                                                                        | **não existem** (resposta a); evolução futura                              |
| Telas (Gestão de acessos, Permissões, acesso negado), código, migrações aplicadas, `packages/contratos`                                  | fora deste cartão                                                          |

---

## 2. Atores e permissões

### 2.1 Atores

| Ator                 | O que pode                                                                                                                                  | Origem                 |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- |
| **Master**           | Tudo na conta, inclusive Gestão de acessos e aprovar. **Não tem matriz.** Segue a segregação de funções (R-14) e a própria alçada (R-12).   | RN-29, Q14.8, RN-38    |
| **Operador**         | Só as caixas marcadas na matriz dele, nesta conta. O que não está marcado ele não vê.                                                       | RN-29, RN-30           |
| **Qualquer vínculo** | O mínimo de todos (2.3), mesmo com a matriz vazia                                                                                           | Q14.8, X7, RN-24       |
| **Sinergia**         | Pela retaguarda: lê e edita tipo, matriz e alçada de qualquer vínculo, **com motivo obrigatório**, sem senha e token do cliente, com trilha | Q14.6, respostas c e d |
| **Sistema**          | Grava matrizes na migração e na semente (ator `sistema`)                                                                                    | SDD-00                 |

### 2.2 Catálogo: as 6 linhas e as 4 caixas

Siglas da matriz: **V** Visualizar, **I** Incluir/alterar/excluir (uma caixa só, Q14.3), **A** Alterar (só Limites), **P** Aprovar.

| Grupo        | Área (`id`)        | Rótulo na tela                            |  V  |  I  |  A  |  P  | Origem            |
| ------------ | ------------------ | ----------------------------------------- | :-: | :-: | :-: | :-: | ----------------- |
| Transacional | `transacional`     | Transacional (PIX, TED, TEF e pagamentos) | sim | sim |  —  | sim | RN-31             |
| Transacional | `extrato`          | Extrato                                   | sim |  —  |  —  |  —  | RN-31             |
| Transacional | `limites`          | Limites                                   | sim |  —  | sim |  —  | RN-31, RN-36      |
| Cobrança     | `cobranca.emissao` | Cobrança › Emissão                        |  —  | sim |  —  |  —  | resposta b, RN-37 |
| Cobrança     | `cobranca.gestao`  | Cobrança › Gestão                         | sim | sim |  —  | sim | RN-31             |
| Conta        | `tarifas`          | Tarifas                                   | sim |  —  |  —  |  —  | resposta b        |

"—" é "não se aplica": a caixa não existe e o core recusa gravá-la (R-03). Os ids das caixas no contrato: `visualizar`, `incluir`, `alterar`, `aprovar`.

**Marcação (resposta b):** nas áreas que têm V, ter I, P (ou A, ver D-01) **exige** ter V na mesma área. Emissão e Tarifas não marcam nada. Nenhuma outra caixa puxa outra: I não puxa P, P não puxa I (handoff, regra 3).

### 2.3 Fora da matriz

| Funcionalidade                                                                               | Quem                                   | Origem                     |
| -------------------------------------------------------------------------------------------- | -------------------------------------- | -------------------------- |
| Gestão de acessos (usuários, matriz, alçada, histórico, encerrar sessões)                    | **só Master**                          | RN-29, SDD-01 R-23         |
| Cartões, Crédito, Multicontas, Documentos, dados cadastrais **da empresa**                   | **só Master**                          | RN-40, até a Q14.15 (D-05) |
| Aprovações (item de menu e fila)                                                             | quem tem P em alguma linha, e o Master | RN-35                      |
| **Mínimo de todos:** Meu perfil, Dados cadastrais (da pessoa, D-08), Sair, contato do Master | todos                                  | Q14.8, X7                  |
| Mínimo proposto: Início, Segurança, Notificações, Ajuda, Trocar de conta                     | todos (proposta)                       | D-07 [aberto]              |
| Login, escolha de conta, sessão, confirmação                                                 | pessoa autenticada                     | SDD-01                     |

### 2.4 Onde a regra é gravada e onde é avaliada

```mermaid
flowchart LR
  F["Front web ou app<br/>esconde e bloqueia<br/>(conveniência)"] -->|cookie ou Bearer| B
  subgraph B["BFF · avalia em toda rota"]
    S["1 sessão (cache da fotografia)"] --> T["2 rota na tabela?<br/>senão 404"]
    T --> P["3 pode(fotografia, exige)?<br/>senão 403 sem_permissao"]
  end
  P -->|"X-Sessao"| C
  subgraph C["Core · grava e confere de novo"]
    V["sessão válida (SDD-01 R-13)"] --> Q["pode(fotografia, exige)<br/>senão 403 + trilha"]
    Q --> N["regras de negócio<br/>(alçada, segregação)"]
  end
```

- **Gravada no core** (X5): tipo, matriz e alçada moram nas tabelas da seção 3. A tela de Permissões do IB e a da retaguarda gravam pelas rotas da seção 4; nenhuma outra fonte existe.
- **Avaliada no BFF** em toda rota, pela tabela `rotasBff` (cada rota declara o que exige; rota fora da tabela é recusada). O BFF recebe a fotografia da sessão do core (`GET /sessoes/atual`) e a guarda em memória **pelo id da sessão** até a sessão expirar: como a fotografia nunca muda durante a sessão (SDD-01, 3.8 e R-20), esse cache **não fica velho**. A validade da sessão continua sendo conferida pelo core em toda chamada (`X-Sessao`), então "Encerrar todas as sessões" vale no pedido seguinte.
- **Conferida de novo no core**, em **toda** rota do BFF dos clientes, leitura e escrita, com a mesma `pode()` e a mesma fotografia. A ADR-001 deixava as leituras só no BFF "para não dobrar o custo"; com o SDD-01 o core já lê a linha da sessão em todo pedido (R-13), então conferir é uma busca em memória, sem custo de banco. Ganho: um BFF com defeito não vaza dado de área (RN-39).
- **No front**, a mesma `pode()` esconde menu, cartões, botões e rotas (conveniência; quem garante é o servidor).

### 2.5 Operação × caixa (o mapa da matriz, seção 6)

Cada SDD de domínio declara a caixa das suas rotas com este mapa. Nomes à esquerda são os do serviço simulado de hoje (matriz, seção 6); a rota do core é a do SDD indicado.

| Operação (hoje)                                                                                                                                                                                                                                                                                                                                                                                                      | Exige                                                                                                                               | SDD          |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| `lancamentos.saldo`, `GET /core/v1/contas/{conta}` (saldo)                                                                                                                                                                                                                                                                                                                                                           | `extrato.visualizar` (Q14.14, D-04)                                                                                                 | SDD-03       |
| `lancamentos.listar`, `GET /core/v1/contas/{conta}/lancamentos`                                                                                                                                                                                                                                                                                                                                                      | `extrato.visualizar` **ou** `transacional.visualizar` (só com a segunda, o core filtra os lançamentos de origem transacional: R-09) | SDD-03       |
| Comprovante                                                                                                                                                                                                                                                                                                                                                                                                          | V na linha de origem da operação **ou** `extrato.visualizar` (matriz 5.2)                                                           | SDD-03       |
| `pix.painel`, `favorecidos.listar`, `dda.listar`, `lotes.listar`, contagem de pendências da própria área                                                                                                                                                                                                                                                                                                             | `transacional.visualizar`                                                                                                           | SDD-04/05    |
| `pix.pagar`, `pix.agendar`, `pix.atualizarAgendamento`, `pix.cancelarAgendamento`, `pix.cobrar`, `pix.cadastrarChave`, `pix.removerChave`, `pix.devolver`, `transferencias.confirmar` (`POST /core/v1/transferencias`), `transferencias.consultarTitular`, `pagamentos.consultarCodigo`, `pagamentos.calcularDarf`, `pagamentos.confirmar`, `lotes.enviar`, `favorecidos.salvar`, `favorecidos.remover`, `dda.pagar` | `transacional.incluir`                                                                                                              | SDD-04/05    |
| Aprovar e reprovar transferências e pagamentos                                                                                                                                                                                                                                                                                                                                                                       | `transacional.aprovar` + alçada + não ser quem iniciou (R-12, R-14)                                                                 | SDD-04       |
| Consulta de limites                                                                                                                                                                                                                                                                                                                                                                                                  | `limites.visualizar`                                                                                                                | SDD-03       |
| `limites.solicitarAumento`, `limites.definirInicioNoturno`                                                                                                                                                                                                                                                                                                                                                           | `limites.alterar`                                                                                                                   | SDD-03       |
| `cobranca.emitir`; "Enviar por e-mail" do boleto **recém-emitido**                                                                                                                                                                                                                                                                                                                                                   | `cobranca.emissao.incluir`                                                                                                          | cobrança     |
| Consultas de cobrança (painel, boletos, pagadores, links)                                                                                                                                                                                                                                                                                                                                                            | `cobranca.gestao.visualizar`                                                                                                        | cobrança     |
| `cobranca.salvarPagador`, `cobranca.criarGrupoPagadores`, `cobranca.adicionarPagadoresAoGrupo`, `linksPagamento.criar`, `linksPagamento.desativar`, ações de boleto (baixar, prorrogar, 2ª via, instruções, troca de cedente)                                                                                                                                                                                        | `cobranca.gestao.incluir`                                                                                                           | cobrança     |
| Aprovar e reprovar instruções e troca de cedente                                                                                                                                                                                                                                                                                                                                                                     | `cobranca.gestao.aprovar` + alçada + não ser quem iniciou                                                                           | SDD-04       |
| `tarifas.obter`                                                                                                                                                                                                                                                                                                                                                                                                      | `tarifas.visualizar`                                                                                                                | SDD-03       |
| `aprovacoes.listar` (a fila)                                                                                                                                                                                                                                                                                                                                                                                         | P em alguma linha (ou Master); o core filtra por linha (R-11)                                                                       | SDD-04       |
| Cartões, crédito, multicontas, documentos, dados da empresa                                                                                                                                                                                                                                                                                                                                                          | `master`                                                                                                                            | —            |
| Rotas de usuários, matriz, alçada, histórico de acessos (seção 4)                                                                                                                                                                                                                                                                                                                                                    | `master`                                                                                                                            | este         |
| Contato do Master, Meu perfil, dados da própria pessoa                                                                                                                                                                                                                                                                                                                                                               | `minimo`                                                                                                                            | este, SDD-01 |

`cobranca.acaoEmLote` de hoje atende Emissão e Gestão: **na API nova são rotas separadas** (emitir é uma rota; as ações sobre boletos existentes, outra), para que cada rota tenha **uma** exigência fixa e a tabela continue verificável por teste (R-07). Enquanto o BFF atender o formato antigo, ele escolhe a exigência pelo tipo de ação do corpo já validado (matriz, "Ponto para o arquiteto").

---

## 3. Modelo de dados no Supabase/PostgreSQL

Valem os princípios P1 a P8 do SDD-00: esquema `core`, papel `core_app` sem `DELETE`, ids `text`, `timestamptz` em UTC, dinheiro em `bigint` centavos, nada é apagado. A matriz é **só inclusão**: mudar é gravar uma versão nova.

```mermaid
erDiagram
  VINCULO ||--o{ MATRIZ_VERSAO : "tem versões"
  MATRIZ_VERSAO ||--o{ MATRIZ_CAIXA : "marca"
  CATALOGO_CAIXA ||--o{ MATRIZ_CAIXA : "valida"
  SESSAO }o--|| VINCULO : "fotografa"
```

### 3.1 `core.catalogo_caixa` (referência; muda só por migração)

| Coluna             | Tipo       | Regra                                                                                              |
| ------------------ | ---------- | -------------------------------------------------------------------------------------------------- |
| `area`             | `text`     | PK parte 1; `transacional`, `extrato`, `limites`, `cobranca.emissao`, `cobranca.gestao`, `tarifas` |
| `caixa`            | `text`     | PK parte 2; `CHECK (caixa IN ('visualizar','incluir','alterar','aprovar'))`                        |
| `grupo`            | `text`     | `NOT NULL`; `transacional`, `cobranca`, `conta`                                                    |
| `ordem`            | `smallint` | `NOT NULL`; ordem na tela                                                                          |
| `exige_visualizar` | `boolean`  | `NOT NULL`; `true` para I e P em áreas com V; para A de Limites, ver D-01                          |
| `ativa`            | `boolean`  | `NOT NULL DEFAULT true`; caixa retirada do catálogo vira `false`, nunca sai (P4)                   |

Linhas da semente (migração `0003_permissoes.sql`): as 10 caixas da tabela 2.2. É **dado de referência**, igual ao `CATALOGO` do contrato (4.4): um teste confere que os dois são iguais (T-60). Privilégios de `core_app`: só `SELECT`.

### 3.2 `core.vinculo` (colunas novas; amplia o SDD-01, 3.7)

| Coluna            | Tipo      | Regra                                                                                                                        |
| ----------------- | --------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `alcada_centavos` | `bigint`  | `NOT NULL DEFAULT 0`, `CHECK (alcada_centavos >= 0)`; valor da pessoa **nesta conta** (Q14.4, RN-10)                         |
| `matriz_versao`   | `integer` | `NOT NULL DEFAULT 0`; versão vigente em `matriz_versao`; `0` = nenhuma matriz gravada (Master, ou Operador ainda sem matriz) |

`UPDATE` de `core_app` ampliado para essas duas colunas. `versao_acesso` (SDD-01) **sobe em 1** a cada mudança de alçada ou de matriz, como já sobe em tipo e situação (SDD-01 R-30). O histórico da alçada fica na trilha (`vinculo.alcada.alterar`, de → para), como o resto do estado do vínculo no SDD-01.

### 3.3 `core.matriz_versao` (só inclusão)

| Coluna        | Tipo          | Regra                                                                               |
| ------------- | ------------- | ----------------------------------------------------------------------------------- |
| `vinculo_id`  | `text`        | PK parte 1; FK composta (`vinculo_id`, `parceiro_id`) → `vinculo(id, parceiro_id)`  |
| `versao`      | `integer`     | PK parte 2; começa em 1 e sobe de 1 em 1 por vínculo                                |
| `parceiro_id` | `text`        | `NOT NULL` (P5)                                                                     |
| `conta_id`    | `text`        | `NOT NULL`; cópia do vínculo, para o Histórico da conta e para o RLS (SDD-01, 3.10) |
| `origem`      | `text`        | `NOT NULL`, `CHECK (origem IN ('ib','retaguarda','migracao','semente'))`            |
| `criado_por`  | `text`        | `NOT NULL`; ator (`vinculo:`, `operador:`, `sistema`)                               |
| `motivo`      | `text`        | nulo; obrigatório quando `origem = 'retaguarda'` (Q14.6 d) e `'migracao'`           |
| `criado_em`   | `timestamptz` | `NOT NULL DEFAULT now()`                                                            |

`vinculo` ganha UQ (`id`, `parceiro_id`) para a FK composta. Índice: (`conta_id`, `criado_em` desc). Privilégios: `SELECT` e `INSERT`. Uma versão **sem nenhuma caixa** é válida: é o Operador só com o mínimo de todos (H14.7.e).

### 3.4 `core.matriz_caixa` (só inclusão)

| Coluna        | Tipo      | Regra                                                                                                     |
| ------------- | --------- | --------------------------------------------------------------------------------------------------------- |
| `vinculo_id`  | `text`    | PK parte 1                                                                                                |
| `versao`      | `integer` | PK parte 2; FK (`vinculo_id`, `versao`) → `matriz_versao`                                                 |
| `area`        | `text`    | PK parte 3                                                                                                |
| `caixa`       | `text`    | PK parte 4; FK (`area`, `caixa`) → `catalogo_caixa` (impede caixa inexistente, como Emissão › Visualizar) |
| `parceiro_id` | `text`    | `NOT NULL`                                                                                                |

Privilégios: `SELECT` e `INSERT`. A FK para o catálogo é restrição de integridade (cabe em P1); a regra "I exige V" é do core (R-03), não do banco.

**Leitura da matriz vigente:** `matriz_caixa` com (`vinculo_id`, `versao = vinculo.matriz_versao`). Nunca existe `UPDATE` nem `DELETE` nessas tabelas: corrigir uma matriz é gravar a versão seguinte.

### 3.5 `core.sessao.fotografia_acesso` (amplia o SDD-01, R-20)

Ao entrar numa conta, o core grava, **uma vez**, o JSON abaixo (validado por `fotografiaAcessoSchema`, 4.4):

```json
{
  "tipoAcesso": "operador",
  "versaoAcesso": 7,
  "catalogoVersao": 1,
  "alcadaCentavos": 2500000,
  "permissoes": { "transacional": ["visualizar", "incluir"], "extrato": ["visualizar"] }
}
```

Master grava `permissoes: {}` (o tipo basta). Áreas sem caixa não aparecem. A fotografia é a **única** fonte de `pode()` durante a sessão (R-05).

### 3.6 `core.parceiro_configuracao` (campo novo, SDD-00 seção 8)

| Campo                          | Tipo e padrão                                                                  | Uso                                                         |
| ------------------------------ | ------------------------------------------------------------------------------ | ----------------------------------------------------------- |
| `acessos.alcadaMaximaCentavos` | inteiro; padrão `10000000000` (R$ 100.000.000,00, o teto de `acessos.ts` hoje) | teto da alçada de qualquer vínculo do parceiro (R-12, D-10) |

### 3.7 Privilégios (amplia a tabela 3.4 do SDD-00)

| Tabela                          | `SELECT` | `INSERT` | `UPDATE`                                               | `DELETE` |
| ------------------------------- | -------- | -------- | ------------------------------------------------------ | -------- |
| `catalogo_caixa`                | sim      | não      | não                                                    | não      |
| `matriz_versao`, `matriz_caixa` | sim      | sim      | **não**                                                | **não**  |
| `vinculo`                       | sim      | sim      | amplia o SDD-01 com `alcada_centavos`, `matriz_versao` | **não**  |

RLS: `matriz_versao` e `matriz_caixa` têm `parceiro_id` e entram na política do SDD-01 (3.10) quando a D-02 do SDD-00 for aprovada.

---

## 4. API do core

Convenções do SDD-00 (4.1) e do SDD-01 (4.2): prefixo `/core/v1`, `X-Parceiro`, `X-Canal`, `X-Sessao`, `Idempotency-Key` em toda escrita, erro no `erroCoreSchema`.

### 4.1 Schemas que já existem e são usados

| Schema (arquivo)                                                                                                                      | Uso aqui                                                                              |
| ------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `identificadorSchema`, `textoSchema`, `contaSchema` (`comum.ts`)                                                                      | ids e textos                                                                          |
| `registroSchema` (`acessos.ts`)                                                                                                       | base do item do Histórico de acessos (ganha campos, 4.4)                              |
| `areaDePermissaoSchema`, `permissaoSchema`, `matrizDoPerfilSchema`, `perfilDeAcessoSchema` (`acessos.ts`)                             | **substituídos** por `permissoes.ts` (4.4); ficam até a tela nova, marcados obsoletos |
| `usuarioDaContaSchema.alcada` (`acessos.ts`, em **reais**)                                                                            | substituído por `alcadaCentavos` (inteiro); conversão ×100 em 10.2                    |
| Propostas do SDD-01: `vinculoDaContaSchema`, `convidarUsuarioSchema`, `alterarVinculoSchema`, `sessaoCoreSchema`, `confirmacaoSchema` | ganham os campos de 4.4                                                               |

### 4.2 Rotas para o BFF dos clientes (`CORE_TOKEN_BFF`, `X-Sessao`)

| Método e rota                                                  | Exige    | Pedido                                   | Resposta 2xx                                         | Erros (seção 7)                                                                                                                                                                                                     |
| -------------------------------------------------------------- | -------- | ---------------------------------------- | ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /core/v1/sessoes/atual` (SDD-01)                          | sessão   | —                                        | `200` `sessaoCoreSchema` **com `acesso`** (4.4)      | SDD-01                                                                                                                                                                                                              |
| `GET /core/v1/permissoes/catalogo`                             | sessão   | —                                        | `200` `catalogoPermissoesSchema`                     | 401                                                                                                                                                                                                                 |
| `GET /core/v1/contas/{conta}/masters/contato`                  | `minimo` | —                                        | `200` `contatoMasterSchema[]`                        | 401, 409 `conta_trocada`                                                                                                                                                                                            |
| `GET /core/v1/contas/{conta}/usuarios/{vinculo}/acesso`        | `master` | —                                        | `200` `acessoDoVinculoSchema`                        | 401, 403 `sem_permissao`, 404 `usuario_inexistente`, 409 `conta_trocada`                                                                                                                                            |
| `PUT /core/v1/contas/{conta}/usuarios/{vinculo}/acesso`        | `master` | `alterarAcessoSchema`                    | `200` `acessoDoVinculoSchema`                        | 400 `entrada_invalida`, 400 `matriz_invalida`, 400 `alcada_invalida`, 401, 403, 404, 409 `conflito_versao`, 422 `acao_sobre_si`, 422 `ultimo_master`, 422 `matriz_vazia_nao_confirmada`, 422 `confirmacao_invalida` |
| `POST /core/v1/contas/{conta}/usuarios` (SDD-01)               | `master` | `convidarUsuarioSchema` **com `acesso`** | `201` `vinculoDaContaSchema`                         | SDD-01 + 400 `matriz_invalida`, 400 `alcada_invalida`, 422 `matriz_vazia_nao_confirmada`                                                                                                                            |
| `GET /core/v1/contas/{conta}/acessos/historico?antesDe&limite` | `master` | consulta                                 | `200` `{ itens: registroDeAcessoSchema[], proximo }` | 401, 403, 409                                                                                                                                                                                                       |

- O **tipo de acesso** passa a mudar pela rota `PUT .../acesso`, junto com matriz e alçada, numa operação só (uma confirmação, uma versão). O `PATCH .../usuarios/{vinculo}` do SDD-01 continua para **situação** e recusa `tipoAcesso` com `400 entrada_invalida` (evita dois caminhos para a mesma regra).
- `{conta}` tem de ser a conta da sessão (`409 conta_trocada`, SDD-01 R-16).
- `GET .../usuarios` (SDD-01) **não** traz a matriz (a lista fica leve); traz `alcadaCentavos` e um resumo `areasComAcesso: number`.

### 4.3 Rotas para o BFF da retaguarda (`CORE_TOKEN_RETAGUARDA`, `X-Ator: operador:`, `X-Motivo` obrigatório)

| Método e rota                                               | Pedido                                      | Resposta 2xx                                                            | Erros                                                                                                                                                      |
| ----------------------------------------------------------- | ------------------------------------------- | ----------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /core/v1/admin/contas/{c}/usuarios/{v}/acesso`         | —                                           | `200` `acessoDoVinculoSchema`                                           | 400 `motivo_obrigatorio`, 404                                                                                                                              |
| `PUT /core/v1/admin/contas/{c}/usuarios/{v}/acesso`         | `alterarAcessoSchema` **sem** `confirmacao` | `200` `acessoDoVinculoSchema`                                           | 400 `matriz_invalida`, 400 `alcada_invalida`, 400 `motivo_obrigatorio`, 404, 409 `conflito_versao`, 422 `ultimo_master`, 422 `matriz_vazia_nao_confirmada` |
| `GET /core/v1/admin/contas/{c}/acessos/historico`           | consulta                                    | `200` igual à rota do IB                                                | 400 `motivo_obrigatorio`, 404                                                                                                                              |
| `GET /core/v1/admin/contas/{c}/usuarios/{v}/acesso/versoes` | —                                           | `200` `{ itens: acessoDoVinculoSchema[] }` (todas as versões da matriz) | 400, 404                                                                                                                                                   |

A Sinergia edita **no lugar do Master** (resposta c): mesmas regras do IB (R-02 a R-04, R-12, R-13), menos senha e token do cliente e menos `acao_sobre_si` (o operador da Sinergia não tem vínculo). A troca do **único** Master continua só pela rota de troca do SDD-01 (R-25 de lá).

### 4.4 Propostas de contrato (não editar o pacote neste cartão)

Arquivo novo proposto: `packages/contratos/src/permissoes.ts`. É **dado puro** e funções puras, sem dependência de servidor, para web, app, BFF e core usarem o mesmo código (ADR-001, 3.2).

```ts
export const CATALOGO_VERSAO = 1

export const caixaSchema = z.enum(['visualizar', 'incluir', 'alterar', 'aprovar'])
export const areaSchema = z.enum([
  'transacional',
  'extrato',
  'limites',
  'cobranca.emissao',
  'cobranca.gestao',
  'tarifas',
])

/** Igual à tabela core.catalogo_caixa (T-60 confere). */
export const CATALOGO = [
  {
    area: 'transacional',
    grupo: 'transacional',
    rotulo: 'Transacional (PIX, TED, TEF e pagamentos)',
    caixas: ['visualizar', 'incluir', 'aprovar'],
  },
  { area: 'extrato', grupo: 'transacional', rotulo: 'Extrato', caixas: ['visualizar'] },
  { area: 'limites', grupo: 'transacional', rotulo: 'Limites', caixas: ['visualizar', 'alterar'] },
  { area: 'cobranca.emissao', grupo: 'cobranca', rotulo: 'Emissão', caixas: ['incluir'] },
  {
    area: 'cobranca.gestao',
    grupo: 'cobranca',
    rotulo: 'Gestão de cobrança',
    caixas: ['visualizar', 'incluir', 'aprovar'],
  },
  { area: 'tarifas', grupo: 'conta', rotulo: 'Tarifas', caixas: ['visualizar'] },
] as const

/** Caixas que exigem Visualizar na mesma área (resposta b). 'alterar' depende da D-01. */
export const EXIGE_VISUALIZAR: readonly Caixa[] = ['incluir', 'aprovar', 'alterar']

/** Matriz do Operador: só áreas com pelo menos uma caixa; caixas sem repetição. */
export const matrizSchema = z
  .record(areaSchema, z.array(caixaSchema).min(1))
  .superRefine(validarMatriz) // R-03: caixa do catálogo, sem repetir, V quando exigido

export const alcadaCentavosSchema = z.int().nonnegative() // teto: configuração do parceiro (R-12)

export const fotografiaAcessoSchema = z.object({
  tipoAcesso: z.enum(['master', 'operador']),
  versaoAcesso: z.int().positive(),
  catalogoVersao: z.int().positive(),
  alcadaCentavos: alcadaCentavosSchema,
  permissoes: matrizSchema, // {} para o Master
})

/** O que uma rota exige. Uma rota declara exatamente um. */
export type Exigencia =
  | { tipo: 'anonimo' }
  | { tipo: 'sessao' } // pessoa autenticada, sem conta (login, escolher conta)
  | { tipo: 'minimo' } // qualquer vínculo com conta
  | { tipo: 'master' }
  | { tipo: 'caixa'; area: Area; caixa: Caixa }
  | { tipo: 'alguma'; opcoes: { area: Area; caixa: Caixa }[] } // ex.: lançamentos, comprovante
  | { tipo: 'aprovarAlguma' } // P em alguma linha, ou Master (Aprovações)

/** A mesma resposta em web, app, BFF e core. */
export function pode(f: FotografiaAcesso | null, e: Exigencia): boolean

/** Aprovar um item: P na linha do item, valor dentro da alçada, não ser quem iniciou (R-12, R-14). */
export function podeAprovar(
  f: FotografiaAcesso,
  item: {
    area: 'transacional' | 'cobranca.gestao'
    valorCentavos: bigint | number
    iniciadoPor: string
  },
  eu: string, // vinculo id
): boolean
export function dentroDaAlcada(f: FotografiaAcesso, valorCentavos: bigint | number): boolean

/** Itens de menu, cartões da Home e tours visíveis (seção 5, R-16 a R-19). */
export const ITENS_DE_NAVEGACAO: readonly { id: string; exige: Exigencia }[]
export function navegacaoVisivel(f: FotografiaAcesso | null): string[]

export const MINIMO_DE_TODOS = [
  'conta.perfil',
  'conta.dados-pessoais',
  'sair',
  'contato-master',
] as const
export const MINIMO_PROPOSTO = [
  'inicio',
  'conta.seguranca',
  'conta.notificacoes',
  'ajuda',
  'trocar-conta',
] as const // D-07

export const acessoDoVinculoSchema = z.object({
  vinculo: identificadorSchema,
  tipoAcesso: z.enum(['master', 'operador']),
  alcadaCentavos: alcadaCentavosSchema,
  permissoes: matrizSchema, // {} para Master
  matrizVersao: z.int().nonnegative(),
  versao: z.int().positive(), // = vinculo.versao_acesso; vai como versaoAtual no PUT
  alteradoEm: z.iso.datetime({ offset: true }).nullable(),
  alteradoPor: z.enum(['master', 'sinergia', 'sistema']).nullable(), // nunca o nome do operador da Sinergia
})

export const alterarAcessoSchema = z.strictObject({
  versaoAtual: z.int().positive(),
  tipoAcesso: z.enum(['master', 'operador']),
  alcadaCentavos: alcadaCentavosSchema,
  permissoes: matrizSchema, // deve ser {} quando tipoAcesso = 'master'
  confirmarSemPermissoes: z.boolean().default(false), // H14.7.e: Operador com matriz vazia
  confirmacao: identificadorSchema.optional(), // obrigatória no IB (RN-26), ausente na retaguarda
})

export const catalogoPermissoesSchema = z.object({
  versao: z.int().positive(),
  areas: z.array(
    z.object({
      area: areaSchema,
      grupo: z.string(),
      rotulo: z.string(),
      caixas: z.array(caixaSchema),
    }),
  ),
})

export const contatoMasterSchema = z.object({
  nome: textoSchema,
  email: z.email().nullable(),
  celular: z.string().nullable(),
}) // D-12

export const registroDeAcessoSchema = registroSchema.extend({
  tipo: z.enum(['tipo', 'matriz', 'alcada', 'situacao', 'convite', 'master', 'sessoes']),
  de: z.string().nullable(), // texto pronto para a tela: "Transacional: Visualizar"
  para: z.string().nullable(),
  porSinergia: z.boolean(), // o nome do operador não sai para o cliente
})
```

Mudanças propostas em schemas que **já existem** ou foram propostos:

| Schema                                                                                                                                            | Mudança                                                                                                                              | Quebra?                                                  |
| ------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------- |
| `sessaoCoreSchema` (SDD-01)                                                                                                                       | `vinculo` ganha `acesso: fotografiaAcessoSchema`                                                                                     | não (campo novo; o SDD-01 ainda não foi implementado)    |
| `convidarUsuarioSchema` (SDD-01)                                                                                                                  | ganha `acesso: alterarAcessoSchema.pick({ alcadaCentavos, permissoes, confirmarSemPermissoes })` (o tipo continua no próprio schema) | não                                                      |
| `alterarVinculoSchema` (SDD-01)                                                                                                                   | **perde** `tipoAcesso` (vai para `PUT .../acesso`)                                                                                   | não: o SDD-01 ainda não foi implementado                 |
| `vinculoDaContaSchema` (SDD-01)                                                                                                                   | ganha `alcadaCentavos` e `areasComAcesso`                                                                                            | não                                                      |
| `acessos.ts`: `areaDePermissaoSchema`, `permissaoSchema`, `matrizDoPerfilSchema`, `perfilDeAcessoSchema`, `PERFIL_LABEL`, `AcessosServico.perfis` | marcados `@deprecated`; saem quando a tela nova (I5 do SDD-01) entrar                                                                | não agora; na saída, o IB já usa `permissoes.ts`         |
| `acessos.ts`: `usuarioDaContaSchema.alcada`, `novoUsuarioSchema.alcada`, `atualizarUsuarioSchema.alcada` (reais)                                  | obsoletos; a rota nova usa `alcadaCentavos`                                                                                          | não                                                      |
| `rotasCoreV1` (SDD-00, 4.3)                                                                                                                       | cada rota ganha `exige: Exigencia` obrigatório                                                                                       | não para quem chama; o teste T-61 passa a exigir o campo |

### 4.5 O que o BFF expõe ao front

| Rota do BFF                                        | Chama no core              | Observação                                                                                                                               |
| -------------------------------------------------- | -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/sessao` (SDD-01)                         | `GET /sessoes/atual`       | devolve também `acesso` (fotografia) e `navegacao: navegacaoVisivel(acesso)`, para o front e o app desenharem o menu sem repetir a regra |
| `GET /api/permissoes/catalogo`                     | `GET /permissoes/catalogo` | rótulos e caixas para a tela de Permissões; o app não precisa de versão nova de loja se o catálogo mudar                                 |
| `GET /api/contas/{conta}/masters/contato`          | idem                       | mínimo de todos (X7)                                                                                                                     |
| `GET/PUT /api/contas/{conta}/usuarios/{id}/acesso` | rotas de 4.2               | tela de Permissões do IB (só Master)                                                                                                     |
| `GET /api/contas/{conta}/acessos/historico`        | idem                       | aba Histórico de acessos                                                                                                                 |

- **Tabela `rotasBff`**: cada rota do BFF declara a sua `Exigencia`. O BFF confere **antes** de chamar o core. Rota que não está na tabela: `404` (nega por padrão). Teste T-62 percorre o servidor e falha se alguma rota não tiver exigência.
- **Web e app iguais** (H14.12): `X-Canal` não muda nenhuma regra; a mesma recusa, o mesmo corpo.
- O front web usa `pode()` e `navegacaoVisivel()` do contrato via um `usePermissao()` que lê `/api/sessao` (ADR-001, 3.4). O app faz o mesmo no `_layout` de cada grupo de telas, o que também barra links profundos.

---

## 5. Regras e invariantes

**Tipo e matriz**

- **R-01.** Cada vínculo tem um tipo: `master` ou `operador` (RN-29). Master não tem matriz: ao virar Master, grava-se uma versão de matriz **vazia** (a anterior fica no histórico); ao virar Operador, o pedido traz a matriz que vale a partir dali.
- **R-02.** A matriz é **por vínculo** (pessoa nesta conta), sem perfis nomeados nem cópia de perfis da empresa (resposta a, RN-30). A mesma pessoa pode ser Master numa conta e Operador só com Visualizar em outra (RN-10).
- **R-03.** **Validação da matriz** (gravar pelo IB, pela retaguarda, pela migração ou pela semente), com `400 matriz_invalida` e `detalhes` apontando a área:
  1. área e caixa existem e estão `ativa` no catálogo (Emissão › Visualizar, Extrato › Incluir, qualquer › Alterar fora de Limites: recusados);
  2. sem caixa repetida;
  3. nas áreas que têm Visualizar, toda caixa de `EXIGE_VISUALIZAR` vem **com** Visualizar (RN-16);
  4. Master com matriz não vazia: recusado.
- **R-04.** **O servidor nunca marca nada sozinho** (resposta b). Quem marca Visualizar junto é a tela (H14.7.c); o core só aceita ou recusa. Assim o que está gravado é exatamente o que o Master viu e confirmou.
- **R-05.** **Próximo login** (Q14.10, RN-18). Ao entrar numa conta, a sessão fotografa tipo, matriz e alçada (3.5). Durante a sessão, BFF e core usam **só a fotografia**; nenhuma leitura de `matriz_caixa` acontece no caminho de um pedido do cliente. Mudança vale quando a pessoa entra de novo ou troca de conta (SDD-01 R-15, R-20). Para valer na hora, o Master usa "Encerrar sessões" (X8; SDD-01 R-21).
- **R-06.** Toda mudança de tipo, matriz ou alçada sobe `vinculo.versao_acesso` em 1, numa transação só, mesmo que mude as três coisas juntas (uma versão por confirmação). Pedido idêntico ao estado atual: `200` sem versão nova e sem trilha.

**Avaliação**

- **R-07.** **Negar por padrão.** Toda rota do core (`rotasCoreV1`) e do BFF (`rotasBff`) declara uma `Exigencia`. Rota sem declaração não sobe (teste T-61, T-62).
- **R-08.** **`pode(f, e)`**, a mesma função em todo lugar:
  - `anonimo`: sempre verdadeiro; `sessao`: há pessoa autenticada; `f = null` (sem conta) e qualquer outra exigência: falso;
  - `minimo`: verdadeiro para qualquer vínculo com conta;
  - `master`: `f.tipoAcesso === 'master'`;
  - `caixa`: Master → verdadeiro se o par existe no catálogo; Operador → a caixa está em `f.permissoes[area]`;
  - `alguma`: alguma das opções passa;
  - `aprovarAlguma`: Master, ou `aprovar` em alguma área.
  - Par que não existe no catálogo (ex.: `cobranca.emissao`, `visualizar`): **falso até para o Master** (protege contra rota declarada errada; T-61 também pega).
  - Fotografia com `catalogoVersao` diferente da atual: áreas ou caixas que não existem mais são ignoradas; não há promoção automática.
- **R-09.** **Leitura parcial por linha.** Onde uma rota aceita `alguma` (lançamentos, comprovante), o core devolve só o que a caixa que passou cobre: só com `transacional.visualizar`, os lançamentos e comprovantes de origem transacional (Pix, TED, TEF, pagamentos); com `extrato.visualizar`, todos. A etiqueta de origem já vem da operação (`operacao.tipo`, SDD-00).
- **R-10.** **Ordem das respostas** (não revelar o que existe; ADR-001, 3.3): sessão inválida `401` → conta do caminho diferente da sessão `409 conta_trocada` → exigência da rota `403 sem_permissao` → recurso de outra conta ou parceiro `404` (igual a id inexistente) → regras de negócio (`422`). O `403` vem antes do `404` para não deixar sondar ids sem permissão.
- **R-11.** **Aprovações.** O item de menu e a fila aparecem com `aprovarAlguma` (RN-35). A fila devolve só itens de áreas em que a pessoa tem `aprovar` (Master: todas), dentro da alçada dela e que ela não iniciou (H14.16.b a e). As abas de cobrança somem sem `cobranca.gestao.aprovar`. O motor da fila é do SDD-04; o filtro usa `podeAprovar()` daqui.
- **R-12.** **Alçada** (Q14.4, RN-20). Valor em centavos por vínculo, `0 ≤ alcada ≤ acessos.alcadaMaximaCentavos` do parceiro (`400 alcada_invalida`). `dentroDaAlcada(f, v)` = `v ≤ f.alcadaCentavos`. Aprovar exige `aprovar` na linha **e** valor dentro da alçada: alçada maior que zero sem Aprovar não aprova (H14.9.c). O Master também segue a alçada (RN-20, Q14.16 aberta). Quanto ao **início** da operação, ver D-09.
- **R-13.** **Mínimo de um Master** (SDD-01 R-24) vale também em `PUT .../acesso`: mudar o último Master válido para Operador dá `422 ultimo_master`, no IB e na retaguarda.
- **R-14.** **Segregação de funções** (RN-38): ninguém aprova o que iniciou, nem o Master; ninguém altera o próprio tipo, a própria matriz ou a própria alçada pelo IB (`422 acao_sobre_si`, mesmo havendo outro Master). A Sinergia pode alterar o acesso de qualquer vínculo, com motivo. Q14.16 está aberta; vale a recomendação do PM (D-06).
- **R-15.** **Operador sem nenhuma caixa** (H14.7.e, RN-40): gravar matriz vazia para Operador exige `confirmarSemPermissoes: true`, senão `422 matriz_vazia_nao_confirmada` (a tela pede a segunda confirmação). Ele fica só com o mínimo de todos.

**Navegação (o que some)**

- **R-16.** **Sem Visualizar, some** (RN-32, RN-23): menu lateral, menu do avatar, atalhos, cartões da Home e a opção de organizá-los, busca, avisos com destino, tours e links profundos do app usam `navegacaoVisivel()`. Um item some nos três modos do menu (completo, ícones, gaveta). A rota bloqueada mostra "acesso negado", nunca o cadeado da vitrine (RN-22).
- **R-17.** **Tabela de navegação** (`ITENS_DE_NAVEGACAO`), da matriz seções 3 e 4:

| Item                                                                           | Exige                                                                                                                       |
| ------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------- |
| Pix, Transferências e pagamentos, DDA                                          | `transacional.visualizar` (DDA fica em Transacional mesmo com a rota sob Cobrança, divergência 6)                           |
| Cobrança                                                                       | `alguma`: `cobranca.gestao.visualizar` ou `cobranca.emissao.incluir`; só com Emissão abre direto em "Emitir boleto" (RN-37) |
| Extrato                                                                        | `extrato.visualizar`                                                                                                        |
| Limites                                                                        | `limites.visualizar`                                                                                                        |
| Tarifas                                                                        | `tarifas.visualizar`                                                                                                        |
| Aprovações                                                                     | `aprovarAlguma`                                                                                                             |
| Cartões, Crédito, Multicontas, Documentos                                      | `master` (D-05)                                                                                                             |
| Gestão de acessos                                                              | `master`                                                                                                                    |
| Meu perfil, Dados cadastrais (da pessoa), Sair, contato do Master              | `minimo`                                                                                                                    |
| Início, Segurança, Notificações, Ajuda, Trocar de conta                        | `minimo` (proposta, D-07)                                                                                                   |
| Cartões da Home Extrato, Pagar, Transferir, Pix, Cobrança, Limites, Aprovações | os do item de menu correspondente; Cobrança na Home só com `cobranca.gestao.visualizar` (matriz, seção 4)                   |

- **R-18.** **Só Visualizar não executa** (RN-33): botão, campo e atalho de ação ficam **ocultos** sem a caixa de execução (`incluir`; `alterar` em Limites; `aprovar` na fila). Exportar, baixar, copiar e compartilhar o que já se vê são leitura.
- **R-19.** Notificação e resultado de busca com destino numa área sem Visualizar não aparecem (RN-23). Quem monta essas listas (BFF ou core) filtra com `pode()` e a exigência do destino.

**Gravação e auditoria**

- **R-20.** Mudança de acesso pelo IB exige uma `confirmacao` válida (senha e token, uso único, SDD-01 R-29; RN-26). Pela retaguarda, exige `X-Motivo` não vazio (Q14.6 d, resposta d); sem ele, `400 motivo_obrigatorio`, antes de qualquer leitura.
- **R-21.** Toda mudança grava, na mesma transação, a versão nova da matriz (se mudou), o `UPDATE` do vínculo, a linha de idempotência e a trilha (SDD-00 R-16). Falhou uma, nada fica.
- **R-22.** **Recusa registrada** (RN-39): todo `403 sem_permissao` do BFF dos clientes, leitura ou escrita, grava trilha `seguranca.recusa` com vínculo, rota (o padrão, sem ids) e a exigência. Para não inundar, no máximo uma linha por (vínculo, rota) por minuto; as demais somam um contador no log técnico (D-13). A recusa não grava nada do pedido e não devolve dado da área.
- **R-23.** A tela de Histórico de acessos do cliente mostra "Sinergia" quando a mudança veio da retaguarda, sem o nome do operador; o nome e o motivo ficam na trilha, visíveis na retaguarda. Se o parceiro ou o cliente veem o motivo é [aberto] (SDD-01 D-12).

---

## 6. Concorrência e idempotência

### 6.1 Travas

| Operação                                    | Trava                                                                                                                        | Por quê                                                                                               |
| ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `PUT .../acesso` (IB e retaguarda), convite | trava de conta (`core.conta ... FOR UPDATE`, SDD-00), depois `core.vinculo ... WHERE conta_id = $c FOR UPDATE` (SDD-01, 6.1) | dois Masters rebaixando um ao outro: o segundo vê o primeiro já Operador e recebe `422 ultimo_master` |
| Trava otimista                              | `versaoAtual` do pedido = `vinculo.versao_acesso` lida **depois** da trava; diferente → `409 conflito_versao`                | o Master editou uma tela antiga, ou a Sinergia mudou no meio                                          |
| Número da versão da matriz                  | `matriz_versao = vinculo.matriz_versao + 1`, lido sob a trava; a PK (`vinculo_id`, `versao`) impede duas iguais              | corrida entre IB e retaguarda                                                                         |
| Avaliar `pode()` (todo pedido)              | nenhuma; lê a fotografia da sessão                                                                                           | caminho quente; a fotografia não muda                                                                 |

Ordem das travas: parceiro → empresa → conta → vínculo (SDD-01, 6.1). Espera, impasse e `503 tente_novamente`: SDD-00, 6.1.

### 6.2 Idempotência

- `PUT .../acesso` e `POST .../usuarios` usam `Idempotency-Key` (SDD-00, 6.2), escopos `usuarios.acesso.alterar` e `usuarios.convidar`. O resumo do pedido inclui o corpo inteiro **sem** o id da `confirmacao` (o front gera confirmação nova a cada tentativa; a mesma intenção é o mesmo resumo).
- Repetir com a mesma chave devolve a mesma resposta, `Idempotent-Replayed: true`, sem versão nova e **sem** consumir outra confirmação.
- `409 conflito_versao` e `422` (`ultimo_master`, `acao_sobre_si`, `matriz_vazia_nao_confirmada`) são guardados e devolvidos iguais (regra do SDD-00); `400` e `403` não.
- Rotas de leitura não usam chave.

---

## 7. Erros

Formato `erroCoreSchema` (SDD-00, 7.1). Códigos novos ou com uso novo:

| HTTP | `erro`                        | Mensagem                                                                | Quando                                                                | O BFF traduz para                    |
| ---- | ----------------------------- | ----------------------------------------------------------------------- | --------------------------------------------------------------------- | ------------------------------------ |
| 400  | `matriz_invalida`             | Permissões inválidas. Confira as caixas marcadas.                       | R-03 (`detalhes`: área e problema, sem ecoar valor)                   | igual                                |
| 400  | `alcada_invalida`             | Alçada fora do permitido.                                               | R-12                                                                  | igual                                |
| 400  | `motivo_obrigatorio`          | Informe o motivo.                                                       | retaguarda sem `X-Motivo` (R-20)                                      | — (só retaguarda)                    |
| 400  | `entrada_invalida`            | Confira os dados enviados.                                              | `PATCH .../usuarios` com `tipoAcesso` (4.2) e schema recusado         | `400 validacao`                      |
| 403  | `sem_permissao`               | Você não tem permissão para esta operação.                              | `pode()` falso (R-08); **mesmo corpo** em web e app, sem dado da área | `403 sem_permissao`                  |
| 404  | `usuario_inexistente`         | Usuário não encontrado.                                                 | vínculo de outra conta ou parceiro (SDD-01)                           | `404 nao-encontrado`                 |
| 409  | `conflito_versao`             | Os dados mudaram. Recarregue e tente de novo.                           | 6.1                                                                   | igual                                |
| 409  | `conta_trocada`               | Você trocou de conta em outra aba. Recarregue.                          | SDD-01 R-16                                                           | igual                                |
| 422  | `acao_sobre_si`               | Você não pode alterar o seu próprio acesso.                             | R-14                                                                  | igual                                |
| 422  | `ultimo_master`               | A conta precisa de pelo menos um Master. Peça a troca à Sinergia.       | R-13                                                                  | igual                                |
| 422  | `matriz_vazia_nao_confirmada` | Este usuário ficará sem acesso a nenhuma área. Confirme para continuar. | R-15                                                                  | igual (a tela pede a 2ª confirmação) |
| 422  | `confirmacao_invalida`        | Senha ou token inválidos.                                               | R-20                                                                  | igual                                |

O IB mostra, numa rota bloqueada, o aviso de **acesso negado** (falta permissão), nunca "não existe" nem "versão completa" (H14.11.b, RN-22).

---

## 8. Auditoria e log

### 8.1 Ações novas da trilha

| `acao`                         | Alvo    | `antes` / `depois`                                                                    |
| ------------------------------ | ------- | ------------------------------------------------------------------------------------- |
| `vinculo.tipo.alterar`         | vínculo | tipo (já no SDD-01; agora vem de `PUT .../acesso`)                                    |
| `vinculo.matriz.alterar`       | vínculo | lista ordenada de `area.caixa` antes e depois, e `matrizVersao` (H14.13.a: de → para) |
| `vinculo.alcada.alterar`       | vínculo | `alcadaCentavos` antes e depois                                                       |
| `vinculo.criar` (SDD-01)       | vínculo | ganha a matriz e a alçada iniciais em `depois`                                        |
| `seguranca.recusa` (SDD-00)    | vínculo | `depois`: `{ rota, exige, canal }` (R-22)                                             |
| `acesso_dado_cliente` (SDD-00) | vínculo | leitura da matriz pela retaguarda, com motivo                                         |

- Uma confirmação que muda tipo, matriz e alçada grava **uma linha por coisa que mudou**, com o mesmo `requisicao_id` (o Histórico mostra três linhas legíveis).
- Mudança pela retaguarda: `ator_tipo = 'operador'`, `motivo` preenchido (Q14.6 d), `conta_id` da conta (o Histórico da conta a mostra como "Sinergia", R-23).
- `parceiro_id` e `conta_id` sempre preenchidos: o Histórico de cada conta mostra só os seus (RN-25).

### 8.2 Histórico de acessos (aba do protótipo)

`GET .../acessos/historico` lê a trilha com `conta_id` da conta e `acao` em `vinculo.*`, `master.trocar`, `sessao.encerrar_todas` (SDD-01, 8.1) e as deste SDD, do mais recente ao mais antigo, paginado por `seq` (`antesDe`). Não existe rota de editar nem de apagar (H14.13.c). `seguranca.recusa` **não** entra nesta aba (é histórico de segurança da retaguarda); ver D-13.

### 8.3 Log técnico

Segue o SDD-00 (9.4). Pode: vínculo, rota, exigência, resultado (`permitido`, `negado`). Nunca: o corpo com a matriz, `X-Motivo`, confirmação. Alerta (nível `aviso`) quando um vínculo soma mais de 20 `403` em 5 minutos (sinal de sondagem ou de tela que mostra o que não deveria).

---

## 9. Casos de teste

"[PG]" exige Postgres; os outros rodam também no repositório em arquivo. Semente: parceiro `aurora`, conta **A1** com Masters **M1** e **M2**, Operadores **O1**..**O4**; conta **A2** onde **O1** é Master; parceiro `boreal` com conta **B1**.

### 9.1 Tabela de `pode()` (qualquer implementação roda)

Arquivo proposto: `packages/contratos/src/permissoes.casos.json`, lido pelo teste do contrato e, se um dia houver core em outra linguagem, pelo teste dele. Matriz em notação curta: `tr` transacional, `ex` extrato, `li` limites, `em` cobranca.emissao, `ge` cobranca.gestao, `ta` tarifas; caixas `V I A P`.

| #   | Tipo        | Matriz                                                              | Exigência                                      | Esperado                         |
| --- | ----------- | ------------------------------------------------------------------- | ---------------------------------------------- | -------------------------------- |
| P01 | master      | —                                                                   | `tr.I`                                         | sim                              |
| P02 | master      | —                                                                   | `master`                                       | sim                              |
| P03 | master      | —                                                                   | `em.V` (não existe)                            | **não**                          |
| P04 | master      | —                                                                   | `aprovarAlguma`                                | sim                              |
| P05 | operador    | `{}`                                                                | `minimo`                                       | sim                              |
| P06 | operador    | `{}`                                                                | `tr.V`                                         | não                              |
| P07 | operador    | `{}`                                                                | `master`                                       | não                              |
| P08 | operador    | `tr:V`                                                              | `tr.V`                                         | sim                              |
| P09 | operador    | `tr:V`                                                              | `tr.I`                                         | não                              |
| P10 | operador    | `tr:V,I`                                                            | `tr.P`                                         | não                              |
| P11 | operador    | `tr:V,P`                                                            | `tr.I`                                         | não                              |
| P12 | operador    | `tr:V,P`                                                            | `aprovarAlguma`                                | sim                              |
| P13 | operador    | `ge:V,P`                                                            | `aprovarAlguma`                                | sim                              |
| P14 | operador    | `tr:V,I ge:V,I`                                                     | `aprovarAlguma`                                | não                              |
| P15 | operador    | `em:I`                                                              | `em.I`                                         | sim                              |
| P16 | operador    | `em:I`                                                              | `ge.V`                                         | não                              |
| P17 | operador    | `em:I`                                                              | `alguma(ge.V, em.I)` (menu Cobrança)           | sim                              |
| P18 | operador    | `ge:V`                                                              | `em.I`                                         | não                              |
| P19 | operador    | `ge:V`                                                              | `ge.I`                                         | não                              |
| P20 | operador    | `li:V`                                                              | `li.A`                                         | não                              |
| P21 | operador    | `li:V,A`                                                            | `li.A`                                         | sim                              |
| P22 | operador    | `ta:V`                                                              | `ta.V`                                         | sim                              |
| P23 | operador    | `ex:V`                                                              | `alguma(ex.V, tr.V)` (lançamentos)             | sim                              |
| P24 | operador    | `tr:V`                                                              | `alguma(ex.V, tr.V)`                           | sim (só transacionais, R-09)     |
| P25 | operador    | `tr:V,I`                                                            | `master` (Cartões, Crédito, Gestão de acessos) | não                              |
| P26 | (sem conta) | —                                                                   | `minimo`                                       | não                              |
| P27 | (sem conta) | —                                                                   | `sessao`                                       | sim                              |
| P28 | operador    | `tr:V` com `catalogoVersao` antigo e área `pix` que não existe mais | `tr.V`                                         | sim (área desconhecida ignorada) |

### 9.2 Validação da matriz (R-03, R-15)

| #   | Pedido                                                  | Esperado                                                          |
| --- | ------------------------------------------------------- | ----------------------------------------------------------------- |
| V01 | operador `tr:I`                                         | `400 matriz_invalida` (falta V)                                   |
| V02 | operador `tr:P`                                         | `400 matriz_invalida`                                             |
| V03 | operador `ge:I,P`                                       | `400 matriz_invalida`                                             |
| V04 | operador `em:V,I`                                       | `400 matriz_invalida` (Emissão não tem V)                         |
| V05 | operador `em:I`                                         | `200`                                                             |
| V06 | operador `ta:V,I`                                       | `400 matriz_invalida`                                             |
| V07 | operador `ex:A`                                         | `400 matriz_invalida`                                             |
| V08 | operador `li:A`                                         | `400 matriz_invalida` (com a D-01 = sim); `200` se a D-01 for não |
| V09 | operador `tr:V,V`                                       | `400 matriz_invalida`                                             |
| V10 | operador `cartoes:V`                                    | `400 matriz_invalida` (área fora do catálogo)                     |
| V11 | master `tr:V`                                           | `400 matriz_invalida`                                             |
| V12 | operador `{}` sem `confirmarSemPermissoes`              | `422 matriz_vazia_nao_confirmada`                                 |
| V13 | operador `{}` com `confirmarSemPermissoes: true`        | `200`; só o mínimo de todos                                       |
| V14 | operador `tr:V,I,P ge:V em:I li:V,A ex:V ta:V` (tudo)   | `200`                                                             |
| V15 | `alcadaCentavos: -1`, `1.5` e acima do teto do parceiro | `400 alcada_invalida` (ou `entrada_invalida` para o não inteiro)  |

### 9.3 Gravação e regras

- **T-01.** **Dado** M1 com confirmação válida, **quando** grava `tr:V` para O1 com alçada 2.500.000, **então** `200`, `matriz_versao` de O1 sobe em 1, `versao_acesso` sobe em 1, há uma linha nova em `matriz_versao` e duas na trilha (`vinculo.matriz.alterar`, `vinculo.alcada.alterar`) com o mesmo `requisicao_id`.
- **T-02.** **Dado** a mudança de T-01, **quando** se procura `UPDATE` ou `DELETE` em `matriz_caixa`, **então** não houve: a versão anterior continua lá, intacta. [PG] `core_app` com `UPDATE` ou `DELETE` em `matriz_caixa` dá `permission denied`.
- **T-03.** **Dado** o mesmo pedido de T-01 com a mesma `Idempotency-Key` e outra confirmação, **quando** repetido, **então** a mesma resposta, `Idempotent-Replayed: true`, nenhuma versão nova.
- **T-04.** **Dado** O1 com `tr:V`, **quando** M1 grava de novo `tr:V` com a mesma alçada e chave nova, **então** `200` sem versão nova e sem trilha (R-06).
- **T-05.** **Dado** M1, **quando** tenta mudar a própria matriz, alçada ou tipo pelo IB, **então** `422 acao_sobre_si`, mesmo com M2 existindo (R-14).
- **T-06.** **Dado** A1 só com M1, **quando** a Sinergia muda M1 para Operador, **então** `422 ultimo_master` (R-13).
- **T-07.** **Dado** M1 e M2, **quando** dois pedidos simultâneos mudam M2 e M1 para Operador (M1 e M2 pelo IB, se a D-14 permitir; senão, dois operadores da Sinergia), **então** exatamente um dá `200` e o outro `422 ultimo_master`. [PG] com duas conexões; em arquivo, com `Promise.all`.
- **T-08.** **Dado** M1 abriu a tela com `versao = 5` e a Sinergia mudou O1 para a versão 6, **quando** M1 salva com `versaoAtual = 5`, **então** `409 conflito_versao` e nada gravado.
- **T-09.** **Dado** um pedido sem `confirmacao` pelo IB, ou com confirmação vencida, usada ou de outra sessão, **quando** enviado, **então** `422 confirmacao_invalida` e nada gravado.
- **T-10.** **Dado** o operador da Sinergia sem `X-Motivo`, **quando** lê ou grava o acesso de O1, **então** `400 motivo_obrigatorio` antes de qualquer leitura; com motivo, `200`, trilha com `ator_tipo = 'operador'` e o motivo, e o Histórico de A1 mostra "Sinergia" sem o nome do operador (R-23).
- **T-11.** **Dado** o Master de B1 (`boreal`), **quando** chama `GET` ou `PUT .../usuarios/{O1}/acesso` com o id de O1 (`aurora`), **então** `404 usuario_inexistente` com o mesmo corpo de um id inventado.
- **T-12.** **Dado** O1 Operador em A1, **quando** chama qualquer rota de 4.2 marcada `master`, **então** `403 sem_permissao`, nada gravado e uma linha `seguranca.recusa`.
- **T-13.** **Dado** o convite de um CPF novo com `acesso: { permissoes: { 'cobranca.emissao': ['incluir'] }, alcadaCentavos: 0 }`, **quando** confirmado, **então** o vínculo nasce com `matriz_versao = 1` e essa caixa só.

### 9.4 Próximo login (fotografia)

- **T-20.** **Dado** O1 logado em A1 com `tr:V`, **quando** M1 grava `tr:V,I` para O1, **então** O1 continua sem conseguir enviar Pix (`403`) e `GET /api/sessao` mostra `acessoDesatualizado: true`; **quando** O1 sai e entra de novo, **então** envia (Q14.10).
- **T-21.** **Dado** O1 logado com `tr:V,I`, **quando** M1 tira `I`, **então** O1 ainda envia até sair (decisão do Tide, Q14.10); **quando** M1 usa "Encerrar sessões" de O1, **então** o pedido seguinte de O1 dá `401`, e ao entrar de novo ele já não envia.
- **T-22.** **Dado** O1 Master em A2 e Operador em A1, **quando** troca de A1 para A2, **então** a fotografia é a de A2 (Master) e o menu fica completo; **quando** volta para A1, **então** é Operador de novo (RN-10, RN-11).
- **T-23.** **Dado** o BFF com a fotografia de O1 em cache, **quando** a Sinergia encerra todas as sessões de O1, **então** o pedido seguinte de O1 dá `401` (o core confere a sessão; o cache só guarda a fotografia).

### 9.5 Servidor recusa (BFF e core)

- **T-30.** **Dado** O2 só com `tr:V`, **quando** `POST /api/transferencias` (e `POST /core/v1/transferencias` direto, com a sessão de O2), **então** `403 sem_permissao` nos dois, o saldo não muda, nenhuma `operacao` gravada, uma `seguranca.recusa` (matriz, seção 7, primeiro exemplo).
- **T-31.** **Dado** O3 sem nenhuma caixa de cobrança, **quando** chama cada rota de cobrança (consulta e escrita), **então** todas `403` com corpo igual, sem dado de boleto (H14.11.g).
- **T-32.** **Dado** O4 só com `ge:V`, **quando** pede emitir boleto ou criar instrução, **então** `403` e nada gravado (H14.11.d).
- **T-33.** **Dado** O4 só com `em:I`, **quando** emite, **então** `201` com o comprovante do boleto recém-emitido; **quando** pede a lista de boletos ou pagadores, **então** `403` (RN-37).
- **T-34.** **Dado** O2 só com `tr:V`, **quando** lista lançamentos, **então** `200` só com lançamentos de origem transacional; com `ex:V`, todos (R-09).
- **T-35.** **Dado** O1 com `tr:V,I` e sem `ex:V`, **quando** pede o saldo, **então** `403` (D-04, recomendação).
- **T-36.** **Dado** O2 com `li:V`, **quando** pede aumento de limite ou muda o início do noturno, **então** `403`; com `li:V,A`, `200` (RN-36).
- **T-37.** **Dado** O1 com `tr:V,I`, **quando** abre Cartões, Crédito, Multicontas ou Gestão de acessos pela API, **então** `403` (RN-40).
- **T-38.** **Dado** o mesmo pedido de T-30 pelo canal `app` e pelo `web`, **quando** recusado, **então** o corpo e o status são idênticos (H14.12.c).
- **T-39.** **Dado** O1 sem permissão e um id de transferência de outra conta, **quando** pede o comprovante, **então** `403` (não `404`): a exigência vem antes da busca (R-10).
- **T-40.** **Dado** um defeito simulado no BFF que deixa passar a rota de envio de Pix sem conferir, **quando** O2 (`tr:V`) envia, **então** o core recusa com `403` e grava `seguranca.recusa` (segunda trava, 2.4).
- **T-41.** **Dado** O2 com 30 recusas na mesma rota em 1 minuto, **quando** se lê a trilha, **então** há 1 linha `seguranca.recusa` para esse minuto e o contador no log técnico (R-22).

### 9.6 Aprovação e alçada (o filtro; o motor é do SDD-04)

- **T-50.** **Dado** O1 com `tr:V,P` e alçada R$ 10.000,00, **quando** `podeAprovar` um TED de R$ 10.000,00 iniciado por O2, **então** sim; de R$ 10.000,01, não.
- **T-51.** **Dado** O1 com `tr:V,I` (sem P) e alçada R$ 1.000.000,00, **quando** `podeAprovar` qualquer item, **então** não (H14.9.c).
- **T-52.** **Dado** M1 com alçada R$ 50.000,00, **quando** `podeAprovar` um item que ele mesmo iniciou, **então** não (RN-38); um item de R$ 60.000,00 de outro, não (Master segue a alçada, RN-20).
- **T-53.** **Dado** O1 com `tr:V,P` e sem `ge:P`, **quando** lista a fila, **então** não vê instruções de cobrança nem troca de cedente (H14.16.b).
- **T-54.** **Dado** O1 com `ge:V,P`, **quando** `podeAprovar` uma troca de cedente, **então** sim, dentro da alçada (H14.16.c).

### 9.7 Navegação

- **T-55.** **Dado** O3 sem nenhuma caixa, **quando** pede `/api/sessao`, **então** `navegacao` traz só o mínimo de todos (e o mínimo proposto, se a D-07 for aceita); nenhum item de área.
- **T-56.** **Dado** O4 só com `em:I`, **quando** pede `/api/sessao`, **então** `navegacao` traz Cobrança (abrindo em Emitir boleto) e **não** traz o cartão Cobrança da Home (matriz, seção 4).
- **T-57.** **Dado** O1 com `tr:V,P`, **quando** pede `/api/sessao`, **então** `navegacao` traz Pix, Transferências e pagamentos e Aprovações; com `tr:V` só, não traz Aprovações.
- **T-58.** **Dado** um Operador qualquer, **quando** pede `/api/sessao`, **então** `navegacao` nunca traz Gestão de acessos, Cartões, Crédito nem Multicontas (RN-40).
- **T-59.** **Dado** o web e o app com o mesmo vínculo, **quando** pedem `/api/sessao`, **então** `navegacao` é idêntica (H14.12.a).

### 9.8 Contrato e catálogo

- **T-60.** **Dado** o `CATALOGO` do contrato e a tabela `core.catalogo_caixa`, **quando** comparados, **então** são iguais (área, caixa, `exige_visualizar`).
- **T-61.** **Dado** `rotasCoreV1`, **quando** o teste percorre o registro, **então** toda rota tem `exige`, e toda `caixa` declarada existe no catálogo.
- **T-62.** **Dado** o servidor do BFF, **quando** o teste lista as rotas atendidas, **então** toda rota está em `rotasBff` com `exige`; uma rota nova sem declaração faz o teste falhar.
- **T-63.** **Dado** a semente convertida de `matrizDe` (10.2), **quando** carregada, **então** passa na validação R-03 sem nenhum ajuste.
- **T-64.** **Dado** qualquer teste desta suíte, **quando** a trilha e o log técnico são varridos, **então** não há corpo de pedido, confirmação nem `X-Motivo` no log técnico.

---

## 10. Migração do que o core simulado já faz

### 10.1 Hoje

| Peça                                                             | O que faz hoje                                                                                                                             | Vai para                                                            |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------- |
| `apps/core/src/servidor.ts`                                      | nenhuma rota confere permissão; não há vínculo                                                                                             | `exige` em cada rota de `rotasCoreV1`, `pode()` com a fotografia    |
| `apps/bff/src/servidor.ts`, `sessoes.ts`                         | `autorizar()` confere só "a conta é da sessão"                                                                                             | tabela `rotasBff` (R-07), `pode()` antes de chamar o core           |
| `apps/ib/src/servicos/simulado/acessos.ts`                       | 4 perfis fixos; `matrizDe(perfil)` só de leitura; alçada em reais; dados no navegador                                                      | rotas de 4.2; matriz por usuário; alçada em centavos                |
| `packages/contratos/src/acessos.ts`                              | 8 áreas, ações `consultar/incluir/aprovar/administrar`                                                                                     | `permissoes.ts` (4.4); os antigos obsoletos                         |
| `apps/ib/src/servicos/simulado/cobranca.ts`, `transferencias.ts` | só a cobrança lê a alçada do usuário; TED, TEF, pagamentos e devolução usam R$ 50.000,00 fixos; o Pix não passa por alçada (divergência 9) | `dentroDaAlcada()` com a alçada da fotografia (aplicação no SDD-04) |
| Menu e rotas do IB                                               | ignoram o perfil; só o cadeado da vitrine (divergência 7)                                                                                  | `navegacaoVisivel()` e `pode()` no `usePermissao()`                 |

### 10.2 Conversão dos perfis simulados (RN-17; conferir com o po-conta)

A partir de `matrizDe()` de hoje. Cartões e Gestão de acessos saem da matriz (só Master). Tarifas não existia: entra com V para quem tinha "consultar" em tudo (proposta). Limites › Alterar só o Administrador tinha (como Master).

| Perfil hoje   | Tipo novo  | Matriz nova                                   | Perde (avisar o po-conta) |
| ------------- | ---------- | --------------------------------------------- | ------------------------- |
| Administrador | `master`   | —                                             | nada                      |
| Aprovador     | `operador` | `tr:V,P` `ex:V` `li:V` `ge:V,P` `ta:V`        | ver Cartões               |
| Operador      | `operador` | `tr:V,I` `ex:V` `li:V` `em:I` `ge:V,I` `ta:V` | ver e incluir em Cartões  |
| Consulta      | `operador` | `tr:V` `ex:V` `li:V` `ge:V` `ta:V`            | ver Cartões               |

- Alçada: `alcada` (reais) × 100 → `alcada_centavos` (Marina R$ 500.000,00 → `50000000`).
- Situação "bloqueado" → `inativo` (SDD-01 D-05).
- A migração grava `matriz_versao` com `origem = 'migracao'`, ator `sistema` e motivo "Conversão dos perfis do E12 (RN-17)".
- Semente nova (`CORE_AMBIENTE=demo`): os usuários de hoje de `acessos.ts` (Marina, Rafael, Luciana, Paulo, Helena) entram como vínculos de `atlas` com a conversão acima; em `aurora`, um Operador para cada exemplo da matriz (só V em Transacional; só Emissão; sem nada), para os testes de navegador.

### 10.3 Etapas

Cada etapa é um cartão e entra sozinha na `develop` com `npm run check` verde. Vêm **depois** de I0 e I1 do SDD-01.

| Etapa  | O quê                                                                                                                                                                                                  | Quem          | Pronto quando                                                  |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------- | -------------------------------------------------------------- |
| **Q0** | Contrato `permissoes.ts` (catálogo, `pode()`, `podeAprovar()`, `dentroDaAlcada()`, `navegacaoVisivel()`, schemas de 4.4), `permissoes.casos.json`, `exige` em `rotasCoreV1`, obsoletos em `acessos.ts` | arquiteto     | P01 a P28 e V01 a V15 verdes no pacote; nada muda no IB        |
| **Q1** | Core: tabelas de 3.1 a 3.7 (migração `0003_permissoes.sql`), conversão 10.2 na semente, fotografia ampliada, rotas de 4.2 e 4.3, `pode()` em toda rota                                                 | backend       | T-01 a T-13, T-20 a T-23, T-30 a T-41, T-60, T-61, T-63 verdes |
| **Q2** | BFF: `rotasBff` com `exige`, cache da fotografia por sessão, `navegacao` no `/api/sessao`, rotas de 4.5. Atrás da chave do SDD-01 (`BFF_SESSAO=demo\|real`)                                            | backend       | T-38, T-55 a T-59, T-62 verdes nos dois modos                  |
| **Q3** | IB: `usePermissao()`, menu, Home, busca, avisos, tours e rotas pela `navegacao`; tela de acesso negado; Gestão de acessos e tela de Permissões nas rotas reais (com a I5 do SDD-01)                    | web           | critérios da H14.7, H14.10, H14.11, H14.15, H14.16 (front)     |
| **Q4** | Aplicação da alçada e da fila filtrada                                                                                                                                                                 | backend       | no SDD-04                                                      |
| **Q5** | Retaguarda: tela de Permissões da Sinergia, com motivo                                                                                                                                                 | backend e web | critérios da H14.14.c                                          |
| **Q6** | App: `navegacao` e `pode()` no `_layout`                                                                                                                                                               | mobile        | critérios da H14.12                                            |

**Como voltar atrás:** Q0 e Q1 só acrescentam. Em Q2, se um defeito de exigência travar o uso, a chave `BFF_PERMISSOES=registrar` (proposta) faz o BFF **só registrar** o que recusaria, sem recusar, por no máximo uma semana na demonstração; o core continua recusando as escritas. Em produção, a chave não existe.

### 10.4 O que cada um muda

- **Backend:** Q1, Q2, Q4 e a parte de core da Q5.
- **Front web:** Q3 e a tela da Q5. Deixa de usar `perfilDeAcessoSchema`, `matrizDoPerfilSchema` e a aba Perfis (RN-17).
- **Front mobile:** Q6; o app lê o catálogo de `/api/permissoes/catalogo`, então mudança de rótulo ou de caixa não exige versão de loja.
- **Os SDDs seguintes:** cada rota nova declara `exige` com o catálogo daqui (2.5).

---

## 11. Dúvidas em aberto

Nenhuma bloqueia Q0 e Q1. Até o Tide responder, os devs seguem a recomendação; cada uma muda **dado** (`CATALOGO`, `ITENS_DE_NAVEGACAO`, `MINIMO_PROPOSTO`) ou uma regra isolada, sem refazer tabela.

- **D-01 [aberto] O "Alterar" de Limites marca Visualizar?** A matriz e o E14 deixam aberto; a RN-36 já diz "Alterar inclui Visualizar". **Recomendação:** sim, pela regra geral da resposta b (`exige_visualizar = true` para `limites.alterar`). Se o Tide disser não, muda só essa linha do catálogo.
- **D-02 [aberto] Desmarcar Visualizar desmarca o resto da área?** Proposta do PM (RN-16). **Recomendação:** sim, **na tela**; o servidor já recusa I ou P sem V (R-03), então a tela tem de desmarcar junto. Nada muda no core.
- **D-03 [aberto] Q14.13, Transacional é uma linha ou oito itens?** **Recomendação:** uma linha agora (RN-42), com a subárea como etiqueta de cada operação. Se virar oito, a migração grava uma versão nova de cada matriz copiando as caixas de `transacional` para cada item (correção por novo registro), e o catálogo ganha as áreas novas.
- **D-04 [aberto] Q14.14, o saldo é parte do Extrato?** **Recomendação:** sim, saldo exige `extrato.visualizar` (topo e cartões da Home). As telas de pagar e transferir mostram o **limite disponível** a quem tem `transacional.incluir` (matriz 5.2), sem mostrar o saldo. O SDD-03 confirma.
- **D-05 [aberto] Q14.15, Cartões, Crédito, Multicontas, Documentos e dados da empresa.** **Recomendação:** só Master até o Tide decidir (RN-40). Se entrarem na matriz, viram áreas novas do catálogo (`cartoes`, `credito`), sem migração de dados.
- **D-06 [aberto] Q14.16, travas do Master.** **Recomendação:** a do PM: o Master não aprova o que iniciou, não altera a própria matriz, tipo ou alçada, e segue a alçada (R-12, R-14). Se o Tide liberar, cai uma condição de `podeAprovar()` ou da R-14.
- **D-07 [aberto] O mínimo de todos inclui Início, Segurança, Notificações, Ajuda e Trocar de conta?** O Tide disse "perfil, cadastro, sair e contato do Master, e nada mais". **Recomendação:** incluir os cinco (`MINIMO_PROPOSTO`): sem Segurança a pessoa não troca a própria senha; sem Trocar de conta quem tem várias contas fica preso; Início vazio mostra a mensagem de "sem acesso" (matriz, seção 4).
- **D-08 [aberto] "Dados cadastrais" do mínimo é o cadastro da pessoa ou os dados da empresa?** **Recomendação:** o da **pessoa** ("o cadastro dele", fala do Tide na Q14.8); os dados da empresa ficam só com o Master (RN-40).
- **D-09 [aberto] A alçada vale para quem **inicia** sem ter Aprovar?** A RN-20 diz "a alçada só vale para quem tem Aprovar", e a H14.9.a diz "operação acima da alçada de quem a iniciou vai para Aprovações". **Recomendação:** a alçada é "até quanto a pessoa faz sozinha": quem inicia acima da própria alçada manda para Aprovações, tenha P ou não; para **aprovar**, precisa de P **e** alçada. Operador sem P com alçada 0 manda tudo para Aprovações. Aplicação no SDD-04.
- **D-10 [aberto] Teto da alçada.** Nenhuma fonte diz. **Recomendação:** `acessos.alcadaMaximaCentavos` na configuração do parceiro, padrão R$ 100.000.000,00 (o teto de `acessos.ts` hoje).
- **D-11 [aberto] Onde a alçada é editada na tela.** O protótipo de Gestão de acessos não mostra a alçada (H14.9). **Recomendação:** no passo 2 do "Novo usuário" e na tela de Permissões, abaixo da matriz, para Master e Operador; a API já recebe tudo num `PUT` só.
- **D-12 [aberto] Que contato do Master o Operador vê.** **Recomendação:** nome, e-mail e celular **de contato do vínculo** (`vinculo.email_contato`, SDD-01), e o e-mail da pessoa só se o do vínculo estiver vazio; nunca o CPF. Todos os Masters válidos da conta, em ordem de nome.
- **D-13 [aberto] Recusas de leitura vão para a trilha?** A RN-39 manda registrar a tentativa; o SDD-00 registrava só as de escrita. **Recomendação:** registrar leitura e escrita, com o limite de 1 por (vínculo, rota, minuto) da R-22, numa visão de segurança da retaguarda, fora do Histórico de acessos do cliente.
- **D-14 [aberto] O Master do IB pode dar o tipo Master a outro usuário?** É a D-06 do SDD-01 (print com o rádio Master desabilitado). **Recomendação:** a de lá: só a Sinergia dá ou tira o tipo Master; então `PUT .../acesso` pelo IB recusa `tipoAcesso: 'master'` para quem é Operador, e vice-versa, com `403 sem_permissao`. O core fica pronto para os dois casos (uma checagem a mais).
