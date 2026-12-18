# ADR-001 · Multi-tenant e autorização por permissão

**Situação:** proposta, aguarda o Tide · **Data:** 18/12/2026 · **Autor:** arquiteto · **Épico:** [E14](../produto/epicos/E14-acessos-e-multitenant.md)

Esta ADR responde às dependências que o E14 pede ao arquiteto (seção "Dependências com o arquiteto"). Não há código aqui: os formatos de contrato são proposta, e cada etapa da migração vira um cartão. As perguntas novas estão em [02-decisoes.md](../02-decisoes.md), seção "E14: perguntas do arquiteto ao Tide" (QA.1 a QA.8).

## Resumo em uma página

1. **Dados.** O core guarda a hierarquia Sinergia → parceiro → empresa → conta. A pessoa (CPF) é separada do **vínculo** pessoa-conta, e é o vínculo que carrega o tipo de perfil (Master ou Operador), as permissões e a alçada. Toda tabela de negócio tem a coluna `parceiro_id`.
2. **Isolamento.** Toda leitura e escrita no core passa por um repositório que exige o parceiro; sem parceiro, não há consulta. Quando o core for para o Supabase, as políticas de linha do Postgres entram como segunda trava (QA.1).
3. **Parceiro.** No web, o BFF descobre o parceiro pelo endereço (`aurora.sinergia.com.br`) e a sessão fica presa a ele. No app, o parceiro vem embutido no aplicativo e só vale junto com o login daquele parceiro.
4. **Autorização.** **O BFF decide** em toda rota, por uma tabela rota → (funcionalidade, ação), e **recusa o que não estiver na tabela**. O core confere de novo as escritas. O front recebe as permissões por `GET /api/sessao` e só esconde: **o servidor sempre recusa; esconder é conveniência.**
5. **Catálogo.** As funcionalidades e as ações seguem o protótipo do Figma (Master e Operador; Visualizar, Incluir/alterar/excluir, Alterar e Aprovar) e moram num contrato novo, `packages/contratos/src/permissoes.ts`, que web, app, BFF e core usam.
6. **Conta.** A sessão tem uma conta ativa por vez. Trocar de conta troca o vínculo, gera uma sessão nova e recarrega as permissões, sem novo login.
7. **Migração** em 8 etapas pequenas (M0 a M7), com os 4 perfis de hoje convertidos para Master e Operador sem quebrar os testes da H12.2 até a tela nova entrar.

## Contexto

O que existe hoje e importa para esta decisão:

| Peça                                | Situação                                                                                                                                                                      | Consequência                                                                                                                     |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `apps/core`                         | Guarda contas, lançamentos e boletos num arquivo JSON (`.dados/core.json`). Não sabe o que é parceiro, empresa ou usuário. API de administração (`/core/admin/*`) sem crachá. | O modelo novo nasce no core. O Supabase ainda não está ligado: o modelo vale para o arquivo de hoje e para o Postgres de amanhã. |
| `apps/bff`                          | Sessão fixa de demonstração (`sessoes.ts`): o cabeçalho `x-sessao` vira uma lista de contas. Confere só "a conta é da sessão".                                                | Não há login real, nem parceiro, nem permissão. A autorização nasce aqui.                                                        |
| `packages/contratos/src/acessos.ts` | 4 perfis fixos, 8 áreas, ações consultar/incluir/aprovar/administrar, matriz só de leitura. **`executadoPor` e `usuario` vêm do corpo do pedido.**                            | A identidade de quem age não pode vir do front (ver R5). O catálogo muda para o do Figma.                                        |
| `packages/contratos/src/sessao.ts`  | Sessão de demonstração no `sessionStorage` do navegador, com `userId` e `accountId`.                                                                                          | Passa a ser só um espelho do que o BFF diz; nunca a fonte.                                                                       |
| `apps/ib/src/config/recursos.ts`    | Registro de funcionalidades por rota, com pai e filho, para o **cadeado da vitrine**. Guarda `RecursoPorRota` no router.                                                      | Ponto de partida do mapeamento rota → funcionalidade. O cadeado continua sendo outro mecanismo (RN-22).                          |
| `apps/cms`                          | Marcas por identificador. **Sem autenticação**: qualquer um grava uma marca.                                                                                                  | A marca passa a ser ligada ao parceiro pelo core; a escrita no CMS precisa de crachá (R14).                                      |
| `apps/retaguarda`                   | Chama `/core/admin/*` direto, sem BFF e sem crachá.                                                                                                                           | Fica fora do E14 até a M6; o risco está anotado (R15).                                                                           |
| App de celular                      | Ainda não existe (passo 7 da arquitetura).                                                                                                                                    | O desenho do app fica escrito e é conferido quando ele existir.                                                                  |

O protótipo do Figma (captura de 18/12) **diverge do E14 e do código** em três pontos, e esta ADR segue o Figma, como pede o cartão:

- Não há perfis nomeados reutilizáveis ("Aprovador", "Consulta"). Há dois **tipos de perfil**: **Master** (tudo, inclusive criar usuários e aprovar, sem matriz) e **Operador** (só o que for marcado na matriz). A permissão é **por usuário**.
- As ações são **Visualizar**, **Incluir, alterar e excluir**, **Alterar** (só Limites) e **Aprovar**. Não existe "administrar": administrar acessos é só do Master.
- As áreas são Transacional (Pix, TED, TEF e pagamentos; Extrato; Limites), Cobrança (Emissão; Gestão) e Conta (Tarifas), com uma variante detalhada por item (Pix, TED, TEF, Pagamentos, DDA, CNAB, Planilhas, Favorecidos, Crédito).

As divergências e o efeito nas perguntas Q14.1 a Q14.3 estão registrados em `02-decisoes.md`.

---

## 1. Modelo de dados

### 1.1 Entidades

```mermaid
erDiagram
  PARCEIRO ||--o{ ENDERECO_PARCEIRO : "atende em"
  PARCEIRO ||--o{ EMPRESA : "tem"
  EMPRESA ||--o{ CONTA : "tem"
  PESSOA ||--o{ CREDENCIAL : "entra com"
  PARCEIRO ||--o{ CREDENCIAL : "emite"
  PESSOA ||--o{ VINCULO : "tem acesso por"
  CONTA ||--o{ VINCULO : "é acessada por"
  VINCULO ||--o{ PERMISSAO : "recebe"
  PARCEIRO ||--o{ TRILHA : "registra"
  OPERADOR ||--o{ TRILHA : "aparece em"
```

| Tabela              | Campos principais                                                                                                                                                                               | Regras                                                                                                                                                                  |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `parceiro`          | `id` (uuid), `nome_exibicao`, `razao_social`, `cnpj`, `subdominio`, `situacao` (ativo, suspenso), `marca_id`, `criado_em`                                                                       | `subdominio` único na plataforma, regra de escrita da RN-04 e lista de reservados. Só a Sinergia grava (RN-03).                                                         |
| `endereco_parceiro` | `host` (único), `parceiro_id`, `tipo` (subdominio, proprio), `verificado_em`                                                                                                                    | Já prepara o domínio próprio (Q14.9 B) sem mudar nada: hoje só existe a linha `aurora.sinergia.com.br`.                                                                 |
| `empresa`           | `id`, `parceiro_id`, `cnpj`, `razao_social`, `situacao`                                                                                                                                         | Único por (`parceiro_id`, `cnpj`): o mesmo CNPJ em dois parceiros são duas empresas (RN-02).                                                                            |
| `conta`             | `id`, `parceiro_id`, `empresa_id`, `agencia`, `numero`, `situacao`, saldo e o que já existe                                                                                                     | Chave estrangeira composta (`empresa_id`, `parceiro_id`) → `empresa(id, parceiro_id)`: a conta não pode apontar para empresa de outro parceiro.                         |
| `pessoa`            | `id`, `cpf_hash` (único), `cpf_cifrado`, `nome`, `email`, `celular`                                                                                                                             | **Identidade** separada do acesso. Nunca sai do core como lista; nenhum parceiro consulta esta tabela inteira.                                                          |
| `credencial`        | `pessoa_id`, `parceiro_id`, `senha_hash`, `token_semente_cifrada`, `situacao`, `tentativas`                                                                                                     | Uma por pessoa e parceiro (recomendação Q14.5 A). Se o Tide escolher Q14.5 B, vira uma por pessoa, sem mudar as outras tabelas.                                         |
| `vinculo`           | `id`, `parceiro_id`, `conta_id`, `pessoa_id`, `tipo_perfil` (master, operador), `situacao` (convite, ativo, inativo, bloqueado...), `alcada_centavos`, `versao_acesso`, `criado_em`             | Único por (`conta_id`, `pessoa_id`). É **aqui** que mora "o que esta pessoa é nesta conta" (RN-10). `versao_acesso` sobe a cada mudança de permissão, tipo ou situação. |
| `permissao`         | `vinculo_id`, `parceiro_id`, `funcionalidade`, `acao`                                                                                                                                           | Uma linha por permissão concedida. Só para `tipo_perfil = operador`: o Master não tem linhas, tem tudo. Valores conferidos contra o catálogo do contrato.               |
| `horario_acesso`    | `conta_id` ou `vinculo_id`, janelas                                                                                                                                                             | Do Figma (horário geral e exceções por usuário). Entra depois; anotado para não ficar sem lugar.                                                                        |
| `operador`          | `id`, `nivel` (sinergia, parceiro), `parceiro_id` (nulo para a Sinergia), `papeis`                                                                                                              | Retaguarda. Desenhado para Q14.7 B; na primeira entrega só existe `nivel = sinergia`.                                                                                   |
| `trilha`            | `id`, `parceiro_id`, `conta_id` (opcional), `ator_tipo` (vinculo, operador, sistema), `ator_id`, `acao`, `alvo_tipo`, `alvo_id`, `antes`, `depois`, `motivo`, `quando`, `hash_anterior`, `hash` | Só recebe inclusões. Ver 1.4.                                                                                                                                           |

Chaves: `uuid` gerado pelo core em todas as tabelas. Nenhum identificador sequencial aparece para fora (evita adivinhar o vizinho). Dinheiro em centavos inteiros, como já decidido.

### 1.2 Pessoa separada do vínculo

O mesmo CPF tem **uma** `pessoa` e **um** `vinculo` por conta, em qualquer parceiro. Assim:

- Administrador na conta 1 e operador só de leitura na conta 2 são dois vínculos, sem conflito (H14.6.d).
- Convidar um CPF que já existe cria só o vínculo novo; o core não devolve nada sobre os outros vínculos (H14.8.b e c).
- A alçada fica no vínculo, por conta (Q14.4 A). Se o Tide escolher teto por perfil depois, entra um campo no modelo de permissão (ver 1.3), sem mexer no vínculo.

Prós: um lugar só para a identidade (nome, contato, biometria futura), um lugar só para o acesso. Contras: a tabela `pessoa` cruza parceiros; por isso ela é só do core, o CPF é guardado com hash para busca e cifrado para exibição, e nenhuma rota lista pessoas.

### 1.3 Perfis: Master, Operador e modelos

Segue o Figma: o vínculo tem `tipo_perfil` e, se for Operador, as suas linhas de `permissao`. Não há perfil nomeado compartilhado.

O pedido do E14 por perfis de partida (Q14.2) cabe sem quebrar isso, mais tarde, como **modelo de permissão**: um conjunto nomeado que a tela usa para preencher a matriz de um usuário novo, **copiado** para o vínculo (sem ligação viva). Mudar o modelo não muda quem já recebeu. É a mesma ideia da recomendação Q14.2 B, aplicada por usuário.

### 1.4 Auditoria

- Toda criação, edição, exclusão e suspensão de parceiro, empresa, conta, vínculo e permissão grava uma linha em `trilha`, **na mesma transação** da mudança (se a mudança falha, o registro não existe, e o contrário também).
- `antes` e `depois` guardam só os campos que mudaram, nunca senha, token ou CPF aberto.
- **Ninguém edita nem apaga.** O repositório do core só tem "incluir" para a trilha. No Postgres, o papel do core recebe `INSERT` e `SELECT` nessa tabela, sem `UPDATE` nem `DELETE` (é permissão de acesso, não regra de negócio; ver QA.1).
- Cada linha guarda o `hash` da anterior do mesmo parceiro. Uma verificação periódica refaz a corrente e acusa qualquer buraco ou alteração.
- O histórico da conta (H14.13.d) filtra por `parceiro_id` e `conta_id`; o histórico do acesso da Sinergia (H14.14) é a mesma tabela com `ator_tipo = operador` e `motivo` obrigatório.
- Retenção: proposta de 5 anos, a confirmar com o jurídico (decisão de produto, fora desta ADR).

### 1.5 Isolamento por parceiro: opções

| Opção                                            | Como funciona                                                                                                                                                                                                                                                          | Prós                                                                                                                         | Contras                                                                                                                                                                                                                                         |
| ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **A. Coluna de parceiro e repositório escopado** | Toda tabela de negócio tem `parceiro_id`. O core só expõe um repositório criado com o parceiro (`repositorio.doParceiro(id)`), e todo método filtra por ele. Não existe método sem parceiro, exceto os da Sinergia, que pedem motivo e gravam trilha.                  | Simples; funciona hoje, com o arquivo JSON, e amanhã, no Postgres; respeita a decisão de 14/12 (sem regras dentro do banco). | Um filtro esquecido vaza. A defesa é o desenho (não há como consultar sem parceiro) e o teste de isolamento (R1).                                                                                                                               |
| **B. A + políticas de linha no Postgres (RLS)**  | Além de A, cada tabela tem uma política `parceiro_id = current_setting('app.parceiro_id')`. O core abre cada transação com `SET LOCAL app.parceiro_id`. O core usa um papel próprio **sem** `BYPASSRLS` (não a chave de serviço do Supabase, que ignora as políticas). | Segunda trava: mesmo com o filtro esquecido, o banco não devolve a linha do outro parceiro.                                  | É configuração dentro do banco, o que pede uma exceção à decisão de 14/12 (é controle de acesso, não regra de negócio). Exige transação em toda consulta (o pool do Supabase em modo transação aceita `SET LOCAL`). Mais uma coisa para testar. |
| **C. Um esquema ou um banco por parceiro**       | Cada parceiro tem o seu.                                                                                                                                                                                                                                               | Isolamento físico.                                                                                                           | Migração repetida N vezes, custo por parceiro e a `pessoa` com vários parceiros fica sem lugar natural. Exagero para o tamanho do produto.                                                                                                      |

**Recomendação: A agora; B quando o core passar para o Supabase** (é a opção B da QA.1). Hoje o core ainda é um arquivo, e A é o que dá para fazer e testar. B é barato de somar depois, desde que A já esteja certo.

---

## 2. Resolução do parceiro

### 2.1 Web: do endereço à marca

```mermaid
sequenceDiagram
  participant N as Navegador
  participant B as BFF
  participant C as Core
  participant M as CMS
  N->>B: GET /api/parceiro (Host: aurora.sinergia.com.br)
  B->>B: Host termina em .sinergia.com.br e não é reservado?
  B->>C: parceiro pelo host (cache curto)
  C-->>B: { id, nomeExibicao, situacao, marcaId }
  B->>M: marca marcaId
  M-->>B: logo, cores, imagens, layout do login
  B-->>N: { parceiro: { nome }, marca } (Vary: Host)
```

- **Quem decide é o BFF**, pelo cabeçalho `Host` que chega do proxy. O BFF só aceita hosts da lista de domínios conhecidos (`*.sinergia.com.br` e, no futuro, os `endereco_parceiro` verificados). Qualquer outro host recebe a resposta neutra.
- **Host desconhecido, reservado ou de parceiro suspenso** (Q14.11 A): `404 parceiro_indisponivel`, **sempre o mesmo corpo**, sem marca e sem lista de parceiros. O IB mostra a página neutra da Sinergia (H14.5). O corpo igual para os três casos evita descobrir quais subdomínios existem.
- **Marca:** o core guarda `parceiro.marca_id`; o CMS continua guardando marcas por identificador e não precisa saber de subdomínio. O front **nunca** diz qual marca quer: pede `/api/parceiro` e recebe a do seu endereço (RN-06). Marca sem logo vem sem logo; o IB mostra o espaço neutro (H14.4.e).
- **Cache:** a resposta varia por host (`Vary: Host`) e a chave de cache do BFF inclui o host. Mudança de marca no CMS aparece no próximo carregamento, sem publicar o IB (H14.4.d): o cache do BFF é curto (proposta: 60 s) e o CMS pode invalidá-lo depois.
- **Sessão presa ao parceiro:** o cookie da sessão é do host exato (sem o atributo `Domain`), então o navegador nunca manda a sessão do Aurora para o Boreal. E o BFF confere, em todo pedido, que o parceiro do host é o parceiro da sessão; se não for, `401`.
- **Desenvolvimento e testes:** `aurora.localhost:5290` e `boreal.localhost:5290` já apontam para a própria máquina nos navegadores atuais, então os testes de navegador simulam dois parceiros sem DNS. Não existe cabeçalho para "forçar parceiro" fora do modo de desenvolvimento.
- **Certificado e DNS** (Q14.9 A): um registro curinga `*.sinergia.com.br` e um certificado curinga. O domínio próprio (Q14.9 B) usa `endereco_parceiro` com verificação por DNS e certificado emitido por host; não muda o resto.

### 2.2 App: sem subdomínio

O app não tem endereço, então o parceiro precisa vir de outro lugar (Q14.12). O ponto de segurança é o mesmo nas três opções: **o parceiro que o app informa é só um pedido; quem prende a sessão ao parceiro é o login**, porque a credencial é do parceiro (Q14.5 A). Um app adulterado que diga "sou o Boreal" só consegue a tela de login do Boreal, e precisa da senha e do token do Boreal.

| Opção (Q14.12)                     | Como o app sabe o parceiro                                                                                               | Prós                                                                                    | Contras                                                                                             |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| A. Um app por parceiro             | O código do parceiro vai embutido na compilação (perfil de build do Expo por parceiro) e segue no cabeçalho `X-Parceiro` | Marca branca de verdade: app na loja com o nome do parceiro, marca já no primeiro abrir | Uma publicação por parceiro nas lojas                                                               |
| B. App único da Sinergia           | A pessoa informa o código do banco no primeiro acesso; o app guarda e envia em `X-Parceiro`                              | Uma publicação só                                                                       | O parceiro aparece dentro do app da Sinergia, o que enfraquece a marca branca                       |
| C. App único que descobre pelo CPF | O BFF devolve os parceiros do CPF                                                                                        | Sem passo extra                                                                         | Mostra a pessoa em vários bancos; só combina com Q14.5 B; facilita descobrir quem é cliente de quem |

**Recomendação técnica: A**, com o BFF pronto para B (o cabeçalho é o mesmo). O BFF trata `X-Parceiro` só em pedidos sem cabeçalho `Host` de navegador conhecido, resolve o código pelo core e aplica as mesmas respostas de 2.1. Decidir quando o app entrar em fila, como o PM propôs.

---

## 3. Autorização

### 3.1 Regra de ouro

**O servidor sempre recusa.** Esconder o item do menu, bloquear a rota na tela e desabilitar o botão são conveniência para a pessoa não se perder. A segurança está no BFF e no core. Um pedido feito por fora da tela (ferramenta, script, app adulterado) recebe a mesma recusa.

### 3.2 Catálogo de funcionalidades e ações (proposta de contrato)

Novo arquivo `packages/contratos/src/permissoes.ts`. É **dado puro** (serializável em JSON), para o core poder ler o mesmo catálogo se um dia for reescrito em outra linguagem (ver QA.8). Proposta de formato, não código final:

<!-- prettier-ignore -->
```ts
export const acaoSchema = z.enum(['visualizar', 'incluir', 'alterar', 'aprovar'])
// visualizar = "Visualizar" (somente leitura)
// incluir    = "Incluir, alterar e excluir"
// alterar    = "Alterar" (só Limites, no Figma)
// aprovar    = "Aprovar"

export const CATALOGO = [
  // grupo, área (linha da matriz do Figma) e item (variante detalhada)
  { id: 'pix',                grupo: 'transacional', area: 'pagamentos', acoes: ['visualizar', 'incluir', 'aprovar'] },
  { id: 'ted',                grupo: 'transacional', area: 'pagamentos', acoes: ['visualizar', 'incluir', 'aprovar'] },
  { id: 'tef',                grupo: 'transacional', area: 'pagamentos', acoes: ['visualizar', 'incluir', 'aprovar'] },
  { id: 'pagamentos',         grupo: 'transacional', area: 'pagamentos', acoes: ['visualizar', 'incluir', 'aprovar'] },
  { id: 'dda',                grupo: 'transacional', area: 'pagamentos', acoes: ['visualizar', 'incluir'] },
  { id: 'cnab',               grupo: 'transacional', area: 'pagamentos', acoes: ['visualizar'] },
  { id: 'planilhas',          grupo: 'transacional', area: 'pagamentos', acoes: ['visualizar'] },
  { id: 'favorecidos',        grupo: 'transacional', area: 'pagamentos', acoes: ['visualizar', 'incluir'] },
  { id: 'extrato',            grupo: 'transacional', area: 'extrato',    acoes: ['visualizar'] },
  { id: 'limites',            grupo: 'transacional', area: 'limites',    acoes: ['visualizar', 'alterar'] },
  { id: 'cobranca.emissao',   grupo: 'cobranca',     area: 'emissao',    acoes: ['visualizar', 'incluir'] },
  { id: 'cobranca.gestao',    grupo: 'cobranca',     area: 'gestao',     acoes: ['visualizar', 'incluir', 'aprovar'] },
  { id: 'tarifas',            grupo: 'conta',        area: 'tarifas',    acoes: ['visualizar'] },
  { id: 'credito',            grupo: 'credito',      area: 'credito',    acoes: ['visualizar', 'incluir'] },
] as const

/** Só o Master: não entra na matriz do Operador. */
export const EXCLUSIVO_MASTER = ['acessos'] as const

/** Mínimo de todos (Q14.8 B): fora do catálogo, nunca bloqueado. */
export const SEMPRE_PERMITIDO = ['home', 'conta.perfil', 'conta.seguranca', 'conta.notificacoes', 'ajuda', 'sessao'] as const

export const permissaoDaSessaoSchema = z.object({
  parceiro: z.object({ id: identificadorSchema, nome: textoSchema }),
  pessoa: z.object({ nome: textoSchema }),
  conta: contaBancariaSchema.nullable(),          // null antes de escolher a conta
  tipoPerfil: z.enum(['master', 'operador']).nullable(),
  permissoes: z.array(z.object({ funcionalidade: funcionalidadeSchema, acoes: z.array(acaoSchema) })),
  alcadaCentavos: z.number().int().nonnegative(),
  versaoAcesso: z.number().int().nonnegative(),
})

/** Função pura usada por web, app, BFF e core: a mesma resposta em todo lugar. */
export function pode(sessao: PermissaoDaSessao, funcionalidade: FuncionalidadeId, acao: Acao): boolean
```

Regras do catálogo, conferidas por `pode()` e pela validação do contrato:

- **Visualizar é a chave-mestra.** Qualquer ação acima de visualizar inclui visualizar; o contrato recusa salvar `incluir`, `alterar` ou `aprovar` sem `visualizar` (RN-16).
- **Master pode tudo**, inclusive `acessos`. Operador pode só o que está nas suas linhas. `acessos` (criar, editar, inativar usuários e mudar permissões) é só do Master, como no Figma.
- **Granularidade (QA.2):** guardar por **item** (Pix, TED, TEF...) e, na primeira tela, mostrar a matriz **por área**, como a tela principal do Figma: marcar "Visualizar" em "PIX, TED, TEF e pagamentos" grava `visualizar` em todos os itens da área. A tela detalhada pode vir depois sem migrar dados.
- **Funcionalidades fora do Figma** que o IB já tem (Aprovações, Cartões, Multicontas, Tours): Aprovações é a ação `aprovar` das outras funcionalidades (a fila mostra só o que a pessoa pode aprovar); Cartões e Crédito ficam como itens próprios; Multicontas e Tours ficam no mínimo de todos. A lista final fecha com o po-conta.
- **Telas filhas herdam o pai** (RN-15): o mapeamento de rota (3.4) aponta `pix.pagar`, `pix.chaves` e as outras para a funcionalidade `pix`.
- **Emissão de cobrança:** o Figma marca só "Incluir", sem "Visualizar". Pela RN-16, incluir sem ver não existe; a proposta é Emissão ter `visualizar` e `incluir`, com a divergência registrada (QA.7).

### 3.3 Onde a permissão é decidida

```mermaid
flowchart LR
  F["Front web ou app<br/>esconde e bloqueia<br/>(conveniência)"] -->|"cookie ou token opaco"| B
  subgraph B["BFF · ponto de decisão"]
    S["1 sessão válida<br/>e do parceiro do host"] --> R["2 rota está na tabela?<br/>senão: recusa"]
    R --> P["3 pode(sessão, funcionalidade, ação)?<br/>senão: 403 sem_permissao"]
    P --> X["4 recurso é da conta da sessão?<br/>senão: 404"]
  end
  X -->|"ator = vínculo da sessão"| C["Core<br/>confere de novo nas escritas<br/>grava trilha"]
```

- **BFF: decide em toda rota.** Cada rota do BFF declara `(funcionalidade, ação)` numa tabela única. **Rota fora da tabela é recusada** (negar por padrão), e um teste confere que toda rota do servidor está na tabela.
- **BFF: identidade vem só da sessão.** O BFF ignora qualquer `executadoPor`, `usuario` ou `perfil` que venha no corpo, na consulta ou no cabeçalho, e passa ao core o `vinculo_id` da sessão como ator.
- **Core: confere de novo as escritas** (transferir, aprovar, emitir, mudar usuário e permissão), recebendo o ator do BFF. É a segunda trava para o caso de um BFF com defeito, e o lugar natural da regra de negócio "quem opera não aprova" e da alçada. Leituras ficam só no BFF, para não dobrar o custo de toda consulta.
- **Ordem das respostas**, para não revelar o que existe:
  - sem sessão ou sessão de outro parceiro: `401 nao_autenticado`;
  - funcionalidade sem permissão: `403 sem_permissao` (a pessoa sabe que o Pix existe; não é segredo);
  - recurso de outra conta, empresa ou parceiro: `404 nao_encontrado`, **igual ao de um id que não existe** (RN-05, H14.3.b);
  - conta do caminho diferente da conta ativa: `409 conta_trocada` (ver 4.3).
- **Nada é gravado** num pedido recusado: a checagem vem antes de chamar o core.

### 3.4 Como a permissão chega ao front

**Opções:**

| Opção                                           | Prós                                                                                                                  | Contras                                                                                                                            |
| ----------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| A. Permissões dentro de um token assinado (JWT) | Sem chamada extra; o front lê o token                                                                                 | Permissão velha até o token vencer (fere Q14.10 A); revogar é difícil; token cresce com o catálogo; o token no navegador vira alvo |
| **B. Sessão opaca no BFF e `GET /api/sessao`**  | Sempre atual; revoga na hora; o segredo nunca chega ao JavaScript (cookie `HttpOnly`); o BFF já é "só sessão e cache" | Uma chamada a mais ao abrir e ao trocar de conta                                                                                   |

**Recomendação: B** (QA.4).

- **Web:** cookie `HttpOnly`, `Secure`, `SameSite=Lax`, do host exato. Pedidos que mudam algo exigem `Content-Type: application/json` (o BFF já exige), o que barra formulários de outros sites (CSRF).
- **App:** o mesmo identificador opaco, guardado no armazenamento seguro do aparelho (`expo-secure-store`) e enviado em `Authorization: Bearer`.
- **`GET /api/sessao`** devolve o `permissaoDaSessaoSchema` de 3.2. O `sessionStorage` do IB passa a guardar só uma cópia disso para desenhar a tela; nunca é consultado para decidir segurança.
- **Mudança de permissão com a pessoa dentro (Q14.10 A, "na próxima ação"):** o BFF pede ao core a permissão do vínculo **a cada pedido** na primeira versão (core local, volume de demonstração). Toda resposta leva o cabeçalho `X-Versao-Acesso`; se ele mudar, ou se vier um `403 sem_permissao`, o front recarrega `/api/sessao` e redesenha menu e rotas. Quando o volume pedir, o BFF guarda a permissão em cache e pergunta ao core só a `versao_acesso` (barato), recarregando quando ela sobe. Vale para web e app ao mesmo tempo (RN-18).

### 3.5 Menu, rotas e botões no IB web

- **Fonte:** um hook `usePermissao()` lê `/api/sessao` e expõe `pode(funcionalidade, ação)`, que é o mesmo `pode()` do contrato.
- **Mapeamento rota → funcionalidade:** `apps/ib/src/config/recursos.ts` ganha o campo `funcionalidade` em cada recurso (ou um mapa ao lado, `permissoesPorRecurso`). Filhos sem campo herdam do pai. Um teste confere que todo recurso com rota aponta para uma funcionalidade do catálogo ou para o mínimo de todos.
- **Menu (`packages/ui/src/components/navigation/SideNav.tsx`):** o pacote `ui` não conhece permissão (pacotes não dependem de regra do IB). Hoje o `SideNav` exporta a lista fixa `sideNavItems`; ele passa a receber os itens por propriedade, e o IB entrega a lista já filtrada. O item some nos três modos do menu, sem buraco (H14.10.i).
- **Outros pontos de entrada** (RN-23: menu do avatar, atalhos, cartões da Home e o organizar, busca, avisos com destino, tours): todos leem o mesmo filtro. Uma função única `itensVisiveis(lista, sessao)` evita que cada tela invente a sua.
- **Rotas:** um guarda `PermissaoPorRota` entra no `router.tsx` **antes** do `RecursoPorRota` (a permissão vem antes do cadeado da vitrine, RN-22). Sem visualizar: mostra a tela "Você não tem acesso a esta área", com caminho para o Início; não reaproveita "Disponível na versão completa". Vale para endereço digitado, salvo, histórico e botão voltar, porque o guarda roda em toda navegação.
- **Botões de ação:** com visualizar e sem incluir, os botões de criar, editar, excluir e aprovar **somem** (recomendação; a tela do design decide entre sumir e desabilitar). Um componente `<SePode funcionalidade acao>` envolve cada ação, para a regra ser uma só.
- **Gestão de acessos:** só aparece para o Master (H14.10.e).

### 3.6 Menu e rotas no app

- Mesma `GET /api/sessao`, mesmo `pode()` do contrato. O app nunca decide sozinho (H14.12).
- **Navegação (Expo Router):** as abas e a gaveta são montadas a partir do catálogo filtrado. O item sem visualizar não é desenhado.
- **Rotas e links profundos:** o `_layout` de cada grupo de telas confere `pode()` antes de montar a tela e redireciona para "sem acesso". Como o link profundo passa pelo mesmo `_layout`, ele também é barrado (H14.12.b).
- **Recusa do servidor** é a mesma do web: mesmo código, mesmo corpo (H14.12.c).

### 3.7 Fluxo do critério b: perfil sem visualizar Pix

```mermaid
sequenceDiagram
  participant U as Pessoa (Operador sem Pix)
  participant W as IB web ou app
  participant B as BFF
  participant C as Core
  U->>W: entra e escolhe a conta
  W->>B: GET /api/sessao
  B->>C: permissões do vínculo
  C-->>B: Operador, sem linha de pix
  B-->>W: permissoes sem pix
  W-->>U: menu, Home, atalhos e busca sem Pix
  U->>W: digita /banco/pix/chaves (ou link profundo no app)
  W-->>U: PermissaoPorRota: "Você não tem acesso", volta ao Início
  U->>B: GET /api/contas/{conta}/pix/chaves (por fora da tela)
  B->>B: tabela: (pix, visualizar); pode() = falso
  B-->>U: 403 sem_permissao, sem dado do Pix
  Note over B,C: o core nem é chamado; nada é gravado
```

---

## 4. Escolha e troca de conta

### 4.1 Estados da sessão

| Estado                | O que a sessão guarda (no BFF)                             | O que pode                                                                                   |
| --------------------- | ---------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Anônima               | `parceiro_id` (do host)                                    | Marca, login                                                                                 |
| Autenticada sem conta | `parceiro_id`, `pessoa_id`, quando entrou                  | `GET /api/contas` (só os vínculos ativos da pessoa **neste parceiro**), escolher conta, sair |
| Com conta             | os acima e `conta_id`, `vinculo_id`, `versao_acesso` vista | O que o vínculo permitir                                                                     |

### 4.2 Login e escolha

1. CPF, senha e token são conferidos contra a `credencial` da pessoa **neste parceiro**. Erro de login tem sempre a mesma mensagem, exista o CPF ou não, seja de outro parceiro ou não.
2. Ao passar o token, o BFF troca o identificador da sessão (evita fixação de sessão) e lista os vínculos ativos da pessoa no parceiro, com empresa e conta ativas.
3. Uma conta só: entra direto (RN-09). Várias: a lista (RN-08). Vínculo bloqueado não aparece como escolhível (RN-12).
4. `PUT /api/sessao/conta { conta }` (o mesmo caminho do contrato atual): o BFF confere que existe vínculo ativo da pessoa nessa conta, dentro do parceiro; grava `conta_id` e `vinculo_id` na sessão; responde com a sessão nova (o mesmo formato de `GET /api/sessao`).

### 4.3 Troca sem novo login

- O mesmo `PUT /api/sessao/conta`, a partir de "Trocar de conta" ou de Multicontas. O BFF refaz a conferência de 4.2.4, **troca o identificador da sessão** e devolve as permissões da conta nova. O front limpa o cache das consultas (as chaves já incluem a conta) e redesenha menu e rotas na hora (RN-11).
- **Uma conta ativa por sessão.** O caminho dos pedidos continua com a conta (`/api/contas/{conta}/...`), e o BFF exige que ela seja a conta ativa. Se outra aba trocou de conta, o pedido da aba antiga recebe `409 conta_trocada` e o front recarrega a sessão, em vez de operar na conta errada.
- **Multicontas (consolidado):** lê os vínculos da pessoa no mesmo parceiro e mostra só as contas em que ela pode `visualizar` `extrato`. O parâmetro `usuario` sai do contrato: o BFF usa a pessoa da sessão.
- **CPF em dois parceiros (Q14.5 A):** são duas sessões, em dois hosts, com dois cookies. Uma nunca vê a outra.

---

## 5. Migração em etapas

Os 4 perfis simulados de hoje viram o modelo novo assim (proposta; o po-conta confere):

| Perfil de hoje | Tipo novo | Permissões                                                                             |
| -------------- | --------- | -------------------------------------------------------------------------------------- |
| Administrador  | Master    | todas, inclusive Gestão de acessos                                                     |
| Aprovador      | Operador  | visualizar e aprovar em transacional e cobrança; visualizar extrato, limites e tarifas |
| Operador       | Operador  | visualizar e incluir em transacional e cobrança; visualizar extrato, limites e tarifas |
| Consulta       | Operador  | só visualizar, em tudo                                                                 |

Cada etapa é pequena, vai sozinha para a `develop` com os testes verdes e vira um cartão:

| Etapa  | O quê                                                                                                                                                                                                                                                                                                            | Quem            | Depende de       | Pronto quando                                                        |
| ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- | ---------------- | -------------------------------------------------------------------- |
| **M0** | Contrato `permissoes.ts` (catálogo, `acaoSchema`, `pode()`, `permissaoDaSessaoSchema`, erros `sem_permissao`, `conta_trocada`, `parceiro_indisponivel`) com testes. `acessos.ts` ganha a tabela de conversão de 5 e marca como obsoletos `perfilDeAcessoSchema`, `permissaoSchema` e `executadoPor`, sem apagar. | arquiteto       | QA.2, QA.3       | `npm run check` verde; nada quebra no IB                             |
| **M1** | Core: parceiro, endereço, empresa, `parceiro_id` em conta, pessoa, credencial, vínculo, permissão e trilha; repositório escopado; semente com **dois parceiros fictícios** (Banco Aurora e um segundo) e os usuários de hoje convertidos pela tabela acima.                                                      | backend-1       | M0, QA.1         | teste do core prova que nenhum método devolve dado de outro parceiro |
| **M2** | BFF: parceiro pelo host (`/api/parceiro`), sessão opaca com cookie, login simulado por parceiro, `GET /api/sessao`, `PUT /api/sessao/conta`, tabela de rotas com negar por padrão, ator só da sessão. `x-sessao` fixo sai.                                                                                       | backend-2       | M1               | testes do BFF de R1 a R8                                             |
| **M3** | BFF e core: Gestão de acessos de verdade (listar, convidar, editar tipo e matriz, inativar, histórico) gravando trilha; core confere escritas; nunca sem Master.                                                                                                                                                 | backend-3       | M2               | os testes da H12.2 passam com o serviço real                         |
| **M4** | IB web: `usePermissao`, `PermissaoPorRota`, menu e pontos de entrada filtrados, `<SePode>`, tela sem acesso, marca pelo host, página neutra. `SideNav` recebe itens por propriedade.                                                                                                                             | web             | M2               | critérios da H14.4, H14.5, H14.10 e H14.11                           |
| **M5** | IB web: Gestão de acessos nova, como o Figma (Master e Operador, matriz por área, passos do novo usuário). Aqui os testes da matriz só de leitura (H12.2.d) são trocados, junto com o po-conta.                                                                                                                  | web             | M3, design       | critérios da H14.7 a H14.9                                           |
| **M6** | Retaguarda: `apps/bff-retaguarda` com crachá de operador; cadastro de parceiros, empresas e contas; trilha; acesso da Sinergia com motivo. A retaguarda para de chamar `/core/admin` direto.                                                                                                                     | backend-1 e web | M1, Q14.6, Q14.7 | critérios da F14.1 e H14.14                                          |
| **M7** | App: sessão, `pode()`, navegação e links profundos filtrados, parceiro conforme Q14.12.                                                                                                                                                                                                                          | mobile          | M2, app em fila  | critérios da H14.12                                                  |

O CMS ganha crachá na escrita de marcas junto com a M6 (só operador da Sinergia, e depois o do próprio parceiro), porque hoje qualquer um grava uma marca (R14).

**Como voltar atrás:** até a M2, nada muda para quem usa o IB (o contrato novo convive com o antigo). Da M2 em diante, cada etapa fica atrás de uma chave de configuração do BFF (`AUTORIZACAO=demo|real`); desligar volta ao comportamento atual sem reverter dados. A semente do core guarda os dois formatos até a M5 entrar.

---

## 6. Riscos de segurança e testes do qa

Cada risco tem a mitigação e o teste. "Automático" é teste de unidade ou de integração no CI; "navegador" é Playwright.

| #   | Risco                                                                                                                              | Mitigação                                                                                         | Teste do qa                                                                                                                                                                                                                                       |
| --- | ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R1  | **Vazamento entre parceiros por id** (pedir a conta, o usuário ou o boleto do Boreal logado no Aurora)                             | Repositório escopado (1.5 A, depois B); 404 igual ao de id inexistente                            | Automático: com a semente de dois parceiros, para **cada rota** do BFF, chamar com ids do outro parceiro e conferir `404` com corpo idêntico ao de id inventado. A lista de rotas sai da tabela de rotas, então rota nova entra no teste sozinha. |
| R2  | **Sessão de um parceiro usada no outro**                                                                                           | Cookie do host exato; BFF compara parceiro do host com o da sessão                                | Automático: mandar o cookie do Aurora com `Host: boreal...` → `401`. Navegador: logar em `aurora.localhost`, abrir `boreal.localhost` → tela de login do Boreal.                                                                                  |
| R3  | **Host forjado** (`Host: qualquer.coisa`)                                                                                          | Só hosts da lista; resposta neutra                                                                | Automático: hosts desconhecido, reservado (`cms`, `api`), suspenso e de outro domínio → mesmo `404 parceiro_indisponivel`, mesmo corpo.                                                                                                           |
| R4  | **Escalada vertical** (Operador chama rotas de Gestão de acessos ou dá a si mesmo permissão; Master concede ação fora do catálogo) | `acessos` exclusivo do Master no BFF e no core; contrato recusa ação que a funcionalidade não tem | Automático: Operador chama cada rota de acessos → `403`; Master envia `{ funcionalidade: 'limites', acao: 'aprovar' }` → `400`; ação sem visualizar → `400`.                                                                                      |
| R5  | **Identidade forjada no corpo** (`executadoPor`, `usuario`, `perfil`)                                                              | BFF ignora esses campos e usa o vínculo da sessão                                                 | Automático: enviar `executadoPor` de outra pessoa → a trilha grava o ator da sessão; enviar `usuario` de outro CPF no consolidado → só as contas da sessão.                                                                                       |
| R6  | **Rota nova sem permissão declarada**                                                                                              | Negar por padrão                                                                                  | Automático: teste lista as rotas do servidor e falha se alguma não estiver na tabela; pedido a rota não mapeada → recusa.                                                                                                                         |
| R7  | **Sessão com a conta errada** (duas abas, troca no meio)                                                                           | Uma conta ativa; `409 conta_trocada`; troca de identificador ao trocar de conta                   | Automático: trocar para a conta 2 e pedir dado da conta 1 → `409`. Navegador: duas abas, trocar numa, operar na outra → aviso e recarga, nada gravado na conta errada.                                                                            |
| R8  | **Permissão tirada e a pessoa segue usando**                                                                                       | Permissão lida a cada pedido; `X-Versao-Acesso`                                                   | Automático: Master tira `pix` de um Operador; o próximo pedido do Operador ao Pix → `403`. Navegador: o menu perde o Pix após a próxima ação.                                                                                                     |
| R9  | **Vínculo bloqueado, empresa ou parceiro suspenso**                                                                                | Conferência na escolha e em todo pedido; Q14.11 A encerra sessões                                 | Automático: suspender o parceiro → sessões abertas recebem `401`; vínculo bloqueado não aparece em `/api/contas` e o `PUT /api/sessao/conta` com ele → `404`.                                                                                     |
| R10 | **Descobrir clientes e parceiros** (mensagem de login, página de endereço desconhecido, convite de CPF já existente)               | Mensagens iguais; convite não revela outros vínculos                                              | Automático: login com CPF inexistente e com CPF de outro parceiro → mesma resposta; convite de CPF já cadastrado em outro parceiro → resposta igual à de CPF novo.                                                                                |
| R11 | **Trilha adulterada**                                                                                                              | Só inclusão; sem `UPDATE`/`DELETE` no papel do core; corrente de hash                             | Automático: o repositório não tem método de alterar a trilha; verificador da corrente acusa uma linha alterada à mão.                                                                                                                             |
| R12 | **Operador da Sinergia vendo dados sem rastro**                                                                                    | Repositório da Sinergia exige motivo e grava trilha visível ao parceiro (Q14.6 B)                 | Automático: leitura pela retaguarda sem motivo → `400`; com motivo → linha na trilha do parceiro.                                                                                                                                                 |
| R13 | **Cache misturando parceiros** (marca ou dado de um servido a outro)                                                               | `Cache-Control: no-store` nos dados (já existe); `Vary: Host` e chave com host na marca           | Automático: pedir a marca por dois hosts em sequência → cada um recebe a sua.                                                                                                                                                                     |
| R14 | **CMS sem crachá** (qualquer um troca a marca de um parceiro)                                                                      | Crachá de operador na escrita (M6)                                                                | Automático: `PUT /api/cms/marcas/{id}` sem crachá → `401`.                                                                                                                                                                                        |
| R15 | **Retaguarda chama o core direto, sem crachá**                                                                                     | `bff-retaguarda` (M6); a API de administração do core só aceita o BFF da retaguarda               | Automático: chamar `/core/admin/*` sem a credencial do BFF da retaguarda → recusa.                                                                                                                                                                |

O po-seguranca, quando ativado, revisa esta tabela antes da M2.

---

## 7. Core em Node ou C# (pauta aberta)

| Critério            | Node com TypeScript                                                    | C# (.NET)                                                                 |
| ------------------- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Custo e contratação | Mesmo time e mesma linguagem do front, BFF e app                       | Segundo time ou segunda linguagem; bom mercado de C# em bancos            |
| Desempenho          | Suficiente para o volume de demonstração e de parceiros iniciais       | Melhor em cálculo pesado e em concorrência alta                           |
| Integração          | Usa `packages/contratos` (zod) direto, inclusive `pode()` e o catálogo | Precisa do contrato em OpenAPI e de uma segunda implementação de `pode()` |
| Dinheiro            | Exige disciplina (centavos inteiros, `bigint`), já escrita             | `decimal` nativo                                                          |
| Risco               | Baixo agora; o core já existe e roda                                   | Reescrever o que existe; dois ecossistemas no CI                          |

**Recomendação: Node agora**, mantendo a porta para C# aberta como já decidido em 14/12 (contrato do core em OpenAPI). **O que muda nesta ADR se o Tide escolher C#:** pouco, porque a decisão é no BFF (TypeScript). O core reescrito precisaria ler o catálogo e repetir `pode()` nas escritas; por isso o catálogo é dado puro em JSON, e o comportamento de `pode()` ganha casos de teste em tabela que as duas implementações rodam. Ver QA.8.

---

## Consequências

- **Boas:** um só lugar decide (BFF), com segunda trava no core; um só catálogo para web, app, BFF e core; o parceiro nunca vem do navegador; troca de conta sem login e sem sessão misturada; o modelo já aceita domínio próprio, operadores de parceiro, credencial única e modelos de permissão sem refazer tabelas.
- **Custos:** uma chamada ao core a cada pedido na primeira versão; o `SideNav` do pacote `ui` muda de API (recebe itens); os testes da H12.2 da matriz só de leitura são trocados na M5; o documento `arquitetura.md` precisa de uma seção "Multi-tenant e autorização" e de atualizar o estado dos passos 4 a 6 (cartão do arquiteto depois do aceite desta ADR).
- **Fica em aberto:** as perguntas QA.1 a QA.8 e as Q14.x do PM ainda sem resposta. Esta ADR segue as recomendações até o Tide responder.

## Como reverter

Até a M1, basta descartar o contrato novo. Da M2 em diante, a chave `AUTORIZACAO=demo` devolve o BFF ao comportamento atual. As tabelas novas não apagam dado antigo: a conta só ganha `parceiro_id`. Se a opção B de isolamento (RLS) for adotada e der problema, desligar as políticas não muda nenhum resultado, porque a opção A continua filtrando.
