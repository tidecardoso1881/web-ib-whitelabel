# ADR-001 · Multi-tenant e autorização por permissão

**Situação:** proposta, aguarda o Tide · **Data:** 18/12/2026, revisada em 19/12/2026 · **Autor:** arquiteto · **Épico:** [E14](../produto/epicos/E14-acessos-e-multitenant.md)

Esta ADR responde às dependências que o E14 pede ao arquiteto (seção "Dependências com o arquiteto"). Não há código aqui: os formatos de contrato são proposta, e cada etapa da migração vira um cartão. As perguntas que seguem abertas estão em [02-decisoes.md](../02-decisoes.md), seção "E14: perguntas do arquiteto ao Tide".

**Revisão de 19/12.** A primeira versão foi escrita antes das decisões do Tide de 18/12 (ligação e respostas a–h das 19h40, registradas no E14 e no `handoff-retaguarda-E14-E15.md`). Esta versão segue essas decisões: permissão nova vale no próximo login, com "Encerrar todas as sessões" (Q14.10); senha e token únicos por pessoa (Q14.5); matriz por área do menu (Q14.3); Emissão só com Incluir e Tarifas só com Visualizar (resposta b); mínimo de todos e conta sempre com Master (Q14.8); perfil por usuário, sem perfis da empresa (Q14.2, resposta a); um app por parceiro (Q14.12); core em Node (QA.8). Toda mudança de banco entra por migração versionada (regra de 19/12).

## Resumo em uma página

1. **Dados.** O core guarda a hierarquia Sinergia → parceiro → empresa → conta. A pessoa (CPF) é separada do **vínculo** pessoa-conta, e é o vínculo que carrega o tipo de perfil (Master ou Operador), as permissões e a alçada. Toda tabela de negócio tem a coluna `parceiro_id`.
2. **Isolamento.** Toda leitura e escrita no core passa por um repositório que exige o parceiro; sem parceiro, não há consulta. No Postgres, as políticas de linha por parceiro são a segunda trava, descritas na migração versionada desde a primeira (QA.1).
3. **Parceiro.** No web, o BFF descobre o parceiro pelo endereço (`aurora.sinergia.com.br`) e a sessão fica presa a ele. No app, o ID do parceiro vem embutido no build (um app por parceiro, Q14.12), e a sessão só abre se a pessoa tiver vínculo naquele parceiro.
4. **Autorização.** **O BFF decide** em toda rota, por uma tabela rota → (área, ação), e **recusa o que não estiver na tabela**. O core confere de novo as escritas. O front recebe as permissões por `GET /api/sessao` e só esconde: **o servidor sempre recusa; esconder é conveniência.** As permissões são lidas no login e valem até o próximo login (Q14.10); "Encerrar todas as sessões" derruba a pessoa na hora.
5. **Catálogo.** As seis áreas e as ações seguem o protótipo do Figma e as decisões do Tide (Master e Operador; Visualizar, Incluir/alterar/excluir, Alterar e Aprovar, por área do menu) e moram num contrato novo, `packages/contratos/src/permissoes.ts`, que web, app, BFF e core usam.
6. **Conta.** A sessão tem uma conta ativa por vez. Trocar de conta troca o vínculo, gera uma sessão nova e carrega as permissões daquela conta, sem novo login.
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

O Tide confirmou o Figma em 18/12: perfil por usuário, sem perfis da empresa (resposta a, que substitui a cópia de perfis da Q14.2 na ligação), e detalhe por área do menu (Q14.3 B). As divergências estão registradas em `02-decisoes.md`.

---

## 1. Modelo de dados

### 1.1 Entidades

```mermaid
erDiagram
  PARCEIRO ||--o{ ENDERECO_PARCEIRO : "atende em"
  PARCEIRO ||--o{ EMPRESA : "tem"
  EMPRESA ||--o{ CONTA : "tem"
  PESSOA ||--|| CREDENCIAL : "entra com"
  PESSOA ||--o{ VINCULO : "tem acesso por"
  CONTA ||--o{ VINCULO : "é acessada por"
  VINCULO ||--o{ PERMISSAO : "recebe"
  PESSOA ||--o{ SESSAO : "abre"
  PARCEIRO ||--o{ SESSAO : "presa a"
  PARCEIRO ||--o{ TRILHA : "registra"
  OPERADOR ||--o{ TRILHA : "aparece em"
```

| Tabela              | Campos principais                                                                                                                                                                               | Regras                                                                                                                                                                                            |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `parceiro`          | `id` (uuid), `nome_exibicao`, `razao_social`, `cnpj`, `subdominio`, `situacao` (ativo, suspenso), `marca_id`, `criado_em`                                                                       | `subdominio` único na plataforma, regra de escrita da RN-04 e lista de reservados. Só a Sinergia grava (RN-03).                                                                                   |
| `endereco_parceiro` | `host` (único), `parceiro_id`, `tipo` (subdominio, proprio), `verificado_em`                                                                                                                    | Já prepara o domínio próprio (Q14.9 B) sem mudar nada: hoje só existe a linha `aurora.sinergia.com.br`.                                                                                           |
| `empresa`           | `id`, `parceiro_id`, `cnpj`, `razao_social`, `situacao`                                                                                                                                         | Único por (`parceiro_id`, `cnpj`): o mesmo CNPJ em dois parceiros são duas empresas (RN-02).                                                                                                      |
| `conta`             | `id`, `parceiro_id`, `empresa_id`, `agencia`, `numero`, `situacao`, saldo e o que já existe                                                                                                     | Chave estrangeira composta (`empresa_id`, `parceiro_id`) → `empresa(id, parceiro_id)`: a conta não pode apontar para empresa de outro parceiro.                                                   |
| `pessoa`            | `id`, `cpf_hash` (único), `cpf_cifrado`, `nome`, `email`, `celular`                                                                                                                             | **Identidade** separada do acesso. Nunca sai do core como lista; nenhum parceiro consulta esta tabela inteira.                                                                                    |
| `credencial`        | `pessoa_id` (único), `senha_hash`, `token_semente_cifrada`, `situacao`, `tentativas`                                                                                                            | **Uma por pessoa**, a mesma em todos os parceiros (Q14.5, Tide). Trocar a senha ou o token vale para todos os vínculos; a tela de troca avisa isso. O bloqueio por tentativas também é da pessoa. |
| `vinculo`           | `id`, `parceiro_id`, `conta_id`, `pessoa_id`, `tipo_perfil` (master, operador), `situacao` (convite, ativo, inativo, bloqueado...), `alcada_centavos`, `criado_em`                              | Único por (`conta_id`, `pessoa_id`). É **aqui** que mora "o que esta pessoa é nesta conta" (RN-10). Toda conta tem **pelo menos um vínculo Master ativo** (Q14.8, ver 1.3).                       |
| `permissao`         | `vinculo_id`, `parceiro_id`, `area`, `acao`                                                                                                                                                     | Uma linha por permissão concedida, **por área do menu** (Q14.3 B). Só para `tipo_perfil = operador`: o Master não tem linhas, tem tudo. Valores conferidos contra o catálogo do contrato.         |
| `sessao`            | `id_hash`, `pessoa_id`, `parceiro_id`, `vinculo_id` (nulo antes de escolher a conta), `permissoes` (cópia lida no login ou na troca de conta), `criada_em`, `expira_em`, `encerrada_em`         | A cópia das permissões é o que vale até o próximo login (Q14.10). "Encerrar todas as sessões" grava `encerrada_em`; a sessão encerrada é recusada no pedido seguinte. Ver 3.4.                    |
| `horario_acesso`    | `conta_id` ou `vinculo_id`, janelas                                                                                                                                                             | Do Figma (horário geral e exceções por usuário). Entra depois; anotado para não ficar sem lugar.                                                                                                  |
| `operador`          | `id`, `nivel` (sinergia, parceiro), `parceiro_id` (nulo para a Sinergia), `papeis`                                                                                                              | Retaguarda. Desenhado para Q14.7 B; na primeira entrega só existe `nivel = sinergia`.                                                                                                             |
| `trilha`            | `id`, `parceiro_id`, `conta_id` (opcional), `ator_tipo` (vinculo, operador, sistema), `ator_id`, `acao`, `alvo_tipo`, `alvo_id`, `antes`, `depois`, `motivo`, `quando`, `hash_anterior`, `hash` | Só recebe inclusões. Ver 1.4.                                                                                                                                                                     |

Chaves: `uuid` gerado pelo core em todas as tabelas. Nenhum identificador sequencial aparece para fora (evita adivinhar o vizinho). Dinheiro em centavos inteiros, como já decidido.

### 1.2 Pessoa separada do vínculo

O mesmo CPF tem **uma** `pessoa` e **um** `vinculo` por conta, em qualquer parceiro. Assim:

- Administrador na conta 1 e operador só de leitura na conta 2 são dois vínculos, sem conflito (H14.6.d).
- Convidar um CPF que já existe cria só o vínculo novo; o core não devolve nada sobre os outros vínculos (H14.8.b e c).
- A alçada fica no vínculo, por conta (Q14.4 A). A conta define quantos aprovadores cada faixa de valor exige; cada vínculo tem o seu valor de alçada (Q14.4, Tide).

Prós: um lugar só para a identidade (nome, contato, biometria futura), um lugar só para o acesso. Contras: a tabela `pessoa` cruza parceiros; por isso ela é só do core, o CPF é guardado com hash para busca e cifrado para exibição, e nenhuma rota lista pessoas.

### 1.3 Perfis: Master e Operador

Segue o Figma e a resposta a do Tide (18/12, 19h40): o vínculo tem `tipo_perfil` e, se for Operador, as suas linhas de `permissao`. O perfil é **por usuário**: não há perfil nomeado compartilhado, nem perfis padrão do parceiro copiados para a conta, nem "Reaplicar modelo" (a resposta a substitui a cópia por empresa que o Tide escolheu na ligação).

Regras do Master (Q14.8), conferidas pelo core em toda escrita de vínculo, na mesma transação:

- **A conta tem sempre pelo menos um Master ativo.** O core recusa remover, inativar, bloquear ou rebaixar para Operador o último Master da conta (`409 ultimo_master`), venha o pedido do IB ou da retaguarda. A abertura da conta (Onboarding) não termina sem um Master.
- **A troca de Master é só pela Sinergia**, na retaguarda, a pedido da empresa: dar Master a outra pessoa e cancelar o anterior é uma operação só, gravada na trilha com o motivo. Proposta, coerente com o rádio "Master" desabilitado no print: no IB, a Gestão de acessos cria e edita só **Operadores**; nenhum vínculo vira Master nem deixa de ser Master por ali.

### 1.4 Auditoria

- Toda criação, edição, exclusão e suspensão de parceiro, empresa, conta, vínculo e permissão grava uma linha em `trilha`, **na mesma transação** da mudança (se a mudança falha, o registro não existe, e o contrário também).
- `antes` e `depois` guardam só os campos que mudaram, nunca senha, token ou CPF aberto.
- **Ninguém edita nem apaga.** O repositório do core só tem "incluir" para a trilha. No Postgres, o papel do core recebe `INSERT` e `SELECT` nessa tabela, sem `UPDATE` nem `DELETE` (é permissão de acesso, não regra de negócio; ver QA.1).
- **Tudo isso entra por migração versionada** em `apps/core/migracoes/` (regra do Tide de 19/12): tabelas, papel do core, privilégios (inclusive o "só inclusão" da trilha) e as políticas de linha por parceiro (1.5). Nada é criado à mão no Supabase, e nenhum código, script ou teste aplica a migração: aplicar é só com o ok do Tide.
- Cada linha guarda o `hash` da anterior do mesmo parceiro. Uma verificação periódica refaz a corrente e acusa qualquer buraco ou alteração.
- O histórico da conta (H14.13.d) filtra por `parceiro_id` e `conta_id`; o histórico do acesso da Sinergia (H14.14) é a mesma tabela com `ator_tipo = operador` e `motivo` obrigatório.
- Retenção: proposta de 5 anos, a confirmar com o jurídico (decisão de produto, fora desta ADR).

### 1.5 Isolamento por parceiro: opções

| Opção                                            | Como funciona                                                                                                                                                                                                                                                          | Prós                                                                                                                         | Contras                                                                                                                                                                                                                                         |
| ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **A. Coluna de parceiro e repositório escopado** | Toda tabela de negócio tem `parceiro_id`. O core só expõe um repositório criado com o parceiro (`repositorio.doParceiro(id)`), e todo método filtra por ele. Não existe método sem parceiro, exceto os da Sinergia, que pedem motivo e gravam trilha.                  | Simples; funciona hoje, com o arquivo JSON, e amanhã, no Postgres; respeita a decisão de 14/12 (sem regras dentro do banco). | Um filtro esquecido vaza. A defesa é o desenho (não há como consultar sem parceiro) e o teste de isolamento (R1).                                                                                                                               |
| **B. A + políticas de linha no Postgres (RLS)**  | Além de A, cada tabela tem uma política `parceiro_id = current_setting('app.parceiro_id')`. O core abre cada transação com `SET LOCAL app.parceiro_id`. O core usa um papel próprio **sem** `BYPASSRLS` (não a chave de serviço do Supabase, que ignora as políticas). | Segunda trava: mesmo com o filtro esquecido, o banco não devolve a linha do outro parceiro.                                  | É configuração dentro do banco, o que pede uma exceção à decisão de 14/12 (é controle de acesso, não regra de negócio). Exige transação em toda consulta (o pool do Supabase em modo transação aceita `SET LOCAL`). Mais uma coisa para testar. |
| **C. Um esquema ou um banco por parceiro**       | Cada parceiro tem o seu.                                                                                                                                                                                                                                               | Isolamento físico.                                                                                                           | Migração repetida N vezes, custo por parceiro e a `pessoa` com vários parceiros fica sem lugar natural. Exagero para o tamanho do produto.                                                                                                      |

**Recomendação: B, com A no código e as políticas de linha na migração** (QA.1). A regra de 19/12 pede que a migração versionada do core descreva papéis, privilégios e RLS por parceiro; então as políticas nascem na **primeira** migração do Postgres em `apps/core/migracoes/`, e não depois. Enquanto o core guarda em arquivo, só A protege, e é A que os testes de isolamento (R1) cobrem; a migração com as políticas fica escrita e só é aplicada com o ok do Tide.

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
- **Host desconhecido, reservado ou de parceiro suspenso** (Q14.11 A): `404 parceiro_indisponivel`, **sempre o mesmo corpo**, sem marca e sem lista de parceiros. O IB mostra a página de indisponibilidade, sem nenhuma marca, só com um símbolo (Q14.11, resposta e). O corpo igual para os três casos evita descobrir quais subdomínios existem.
- **Marca:** o core guarda `parceiro.marca_id`; o CMS continua guardando marcas por identificador e não precisa saber de subdomínio. O front **nunca** diz qual marca quer: pede `/api/parceiro` e recebe a do seu endereço (RN-06). Marca sem logo vem sem logo; o IB mostra o espaço neutro (H14.4.e).
- **Cache:** a resposta varia por host (`Vary: Host`) e a chave de cache do BFF inclui o host. Mudança de marca no CMS aparece no próximo carregamento, sem publicar o IB (H14.4.d): o cache do BFF é curto (proposta: 60 s) e o CMS pode invalidá-lo depois.
- **Sessão presa ao parceiro:** o cookie da sessão é do host exato (sem o atributo `Domain`), então o navegador nunca manda a sessão do Aurora para o Boreal. E o BFF confere, em todo pedido, que o parceiro do host é o parceiro da sessão; se não for, `401`.
- **Desenvolvimento e testes:** `aurora.localhost:5290` e `boreal.localhost:5290` já apontam para a própria máquina nos navegadores atuais, então os testes de navegador simulam dois parceiros sem DNS. Não existe cabeçalho para "forçar parceiro" fora do modo de desenvolvimento.
- **Certificado e DNS** (Q14.9 A): um registro curinga `*.sinergia.com.br` e um certificado curinga. O domínio próprio (Q14.9 B) usa `endereco_parceiro` com verificação por DNS e certificado emitido por host; não muda o resto.

### 2.2 App: sem subdomínio

O app não tem endereço. **Decidido pelo Tide (Q14.12):** um app por parceiro nas lojas, código único em Expo, e o **ID do parceiro embutido no build** (perfil de build por parceiro), com conteúdo e marca vindos do servidor e do CMS e atualização remota (EAS Update) para mudanças pequenas.

- O app envia o ID do parceiro no cabeçalho `X-Parceiro`. O BFF só aceita esse cabeçalho em pedidos sem `Host` de navegador conhecido, resolve o ID pelo core e aplica as mesmas respostas de 2.1 (parceiro desconhecido ou suspenso: o mesmo `404 parceiro_indisponivel`).
- **O cabeçalho é só um pedido; quem prende a sessão ao parceiro é o login.** Como a senha e o token são da pessoa e valem em todos os parceiros (Q14.5), o BFF só abre a sessão se a pessoa tiver vínculo ativo **no parceiro pedido**, e a sessão fica presa a ele. Um app adulterado que diga "sou o Boreal" só alcança as contas Boreal da própria pessoa, que ela já acessaria pelo app do Boreal; nunca as de outra pessoa.
- Opções descartadas, registradas para referência: app único da Sinergia com código do banco digitado (enfraquece a marca branca) e app único que descobre os parceiros pelo CPF (mostraria a pessoa em vários bancos, contra a Q14.5).

---

## 3. Autorização

### 3.1 Regra de ouro

**O servidor sempre recusa.** Esconder o item do menu, bloquear a rota na tela e desabilitar o botão são conveniência para a pessoa não se perder. A segurança está no BFF e no core. Um pedido feito por fora da tela (ferramenta, script, app adulterado) recebe a mesma recusa.

### 3.2 Catálogo de áreas e ações (proposta de contrato)

Novo arquivo `packages/contratos/src/permissoes.ts`. É **dado puro** (serializável em JSON), para qualquer implementação ler o mesmo catálogo. Proposta de formato, não código final. As seis áreas são as linhas da matriz do protótipo, **por área do menu** (Q14.3 B), com as caixas que o Tide fechou (resposta b):

<!-- prettier-ignore -->
```ts
export const acaoSchema = z.enum(['visualizar', 'incluir', 'alterar', 'aprovar'])
// visualizar = "Visualizar" (somente leitura)
// incluir    = "Incluir, alterar e excluir" (uma caixa só); em Emissão, "Incluir"
// alterar    = "Alterar" (só Limites)
// aprovar    = "Aprovar"

export const CATALOGO = [
  { id: 'transacional',     grupo: 'transacional', acoes: ['visualizar', 'incluir', 'aprovar'] }, // PIX, TED, TEF e pagamentos
  { id: 'extrato',          grupo: 'transacional', acoes: ['visualizar'] },
  { id: 'limites',          grupo: 'transacional', acoes: ['visualizar', 'alterar'] },
  { id: 'cobranca.emissao', grupo: 'cobranca',     acoes: ['incluir'] },                          // só Incluir
  { id: 'cobranca.gestao',  grupo: 'cobranca',     acoes: ['visualizar', 'incluir', 'aprovar'] },
  { id: 'tarifas',          grupo: 'conta',        acoes: ['visualizar'] },                       // só Visualizar
] as const

/** Só o Master: fora da matriz do Operador (Q14.15, recomendação do PM até o Tide responder). */
export const EXCLUSIVO_MASTER = ['acessos', 'cartoes', 'credito', 'multicontas', 'conta.documentos'] as const

/** Mínimo de todos (Q14.8, Tide): fora do catálogo, nunca bloqueado. */
export const SEMPRE_PERMITIDO = ['conta.perfil', 'conta.dados', 'sessao.sair', 'contato-master'] as const

export const permissaoDaSessaoSchema = z.object({
  parceiro: z.object({ id: identificadorSchema, nome: textoSchema }),
  pessoa: z.object({ nome: textoSchema }),
  conta: contaBancariaSchema.nullable(),          // null antes de escolher a conta
  tipoPerfil: z.enum(['master', 'operador']).nullable(),
  permissoes: z.array(z.object({ area: areaSchema, acoes: z.array(acaoSchema) })),
  alcadaCentavos: z.number().int().nonnegative(),
  contatoMaster: z.object({ nome: textoSchema, email: textoSchema }).nullable(), // para o Operador chamar o Master
})

/** Função pura usada por web, app, BFF e core: a mesma resposta em todo lugar. */
export function pode(sessao: PermissaoDaSessao, area: AreaId, acao: Acao): boolean
```

Regras do catálogo, conferidas por `pode()` e pela validação do contrato:

- **Cada área só aceita as caixas que tem.** O contrato recusa gravar uma ação que a área não lista (por exemplo, `aprovar` em Limites ou `visualizar` em Emissão).
- **Visualizar é a base, só nas áreas que o têm** (RN-16, resposta b): nelas, `incluir`, `alterar` ou `aprovar` exigem `visualizar`, e o contrato recusa gravá-los sem ele. **Nenhuma caixa marca outra sozinha** fora disso. Emissão tem só `incluir`, que vale sozinho; Tarifas tem só `visualizar`. Se o Alterar de Limites também puxa Visualizar segue [aberto] no E14; o formato acima já trata como sim (proposta do PM).
- **Master pode tudo**, inclusive as áreas de `EXCLUSIVO_MASTER`. Operador pode só o que está nas suas linhas. `acessos` (criar, editar, inativar Operadores e mudar permissões) é só do Master, como no Figma.
- **Aprovações** não é área: o item aparece para quem tem `aprovar` em Transacional ou em Cobrança › Gestão (e para o Master), e a fila mostra só o que a pessoa pode aprovar (matriz, seção 5.7).
- **Fora da matriz** (Cartões, Crédito, Multicontas, Documentos): só Master, pela recomendação do PM na Q14.15, até o Tide responder. Se alguma entrar na matriz, vira uma linha a mais no `CATALOGO`, sem mudar o formato.
- **Mínimo de todos** (Q14.8): sem nenhuma permissão, a pessoa vê só Meu perfil, Dados cadastrais, Sair e o contato do Master. Início, Ajuda, Segurança, Notificações e Trocar de conta para todos são proposta do PM ainda [aberta] na matriz; entram em `SEMPRE_PERMITIDO` só se o Tide aceitar.
- **Telas filhas herdam a área** (RN-15): o mapeamento de rota (3.5) aponta `pix.pagar`, `pix.chaves`, TED, TEF, pagamentos e DDA para `transacional`.
- **Q14.13 em aberto** (Transacional em uma linha ou em oito itens): se o Tide escolher itens, cada item vira uma linha do `CATALOGO` e as permissões passam a ser gravadas por item; o formato e `pode()` não mudam.

### 3.3 Onde a permissão é decidida

```mermaid
flowchart LR
  F["Front web ou app<br/>esconde e bloqueia<br/>(conveniência)"] -->|"cookie ou token opaco"| B
  subgraph B["BFF · ponto de decisão"]
    S["1 sessão válida, não encerrada<br/>e do parceiro do host"] --> R["2 rota está na tabela?<br/>senão: recusa"]
    R --> P["3 pode(sessão, área, ação)?<br/>senão: 403 sem_permissao"]
    P --> X["4 recurso é da conta da sessão?<br/>senão: 404"]
  end
  X -->|"ator = vínculo da sessão"| C["Core<br/>confere de novo nas escritas<br/>grava trilha"]
```

- **BFF: decide em toda rota.** Cada rota do BFF declara `(área, ação)` numa tabela única (a seção 6 da matriz de permissões dá o mapa operação → permissão; `cobranca.acaoEmLote` é conferida pelo tipo de ação: emitir pede Emissão, o resto pede Gestão). **Rota fora da tabela é recusada** (negar por padrão), e um teste confere que toda rota do servidor está na tabela.
- **BFF: identidade vem só da sessão.** O BFF ignora qualquer `executadoPor`, `usuario` ou `perfil` que venha no corpo, na consulta ou no cabeçalho, e passa ao core o `vinculo_id` da sessão como ator.
- **Core: confere de novo as escritas** (transferir, aprovar, emitir, mudar usuário e permissão), recebendo do BFF o identificador da sessão e lendo ele mesmo, na tabela `sessao`, o vínculo e a cópia das permissões (o BFF não consegue inventar permissão). É a segunda trava para o caso de um BFF com defeito, e o lugar natural da regra de negócio "quem opera não aprova" e da alçada. Leituras ficam só no BFF, para não dobrar o custo de toda consulta.
- **Ordem das respostas**, para não revelar o que existe:
  - sem sessão ou sessão de outro parceiro: `401 nao_autenticado`;
  - área sem permissão: `403 sem_permissao` (a pessoa sabe que o Pix existe; não é segredo);
  - recurso de outra conta, empresa ou parceiro: `404 nao_encontrado`, **igual ao de um id que não existe** (RN-05, H14.3.b);
  - conta do caminho diferente da conta ativa: `409 conta_trocada` (ver 4.3).
- **Nada é gravado** num pedido recusado: a checagem vem antes de chamar o core.

### 3.4 Como a permissão chega ao front

**Opções:**

| Opção                                               | Prós                                                                                                                              | Contras                                                                                                                                                                                          |
| --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| A. Permissões dentro de um token assinado (JWT)     | Sem chamada extra; o front lê o token; a permissão "congelada até o próximo login" (Q14.10) sai de graça                          | **"Encerrar todas as sessões" não funciona na hora**: o token segue válido até vencer, a menos que se crie uma lista de revogados; o token cresce com o catálogo; o token no navegador vira alvo |
| **B. Sessão opaca no servidor e `GET /api/sessao`** | Encerrar sessões vale no pedido seguinte; o segredo nunca chega ao JavaScript (cookie `HttpOnly`); o BFF já é "só sessão e cache" | Uma chamada a mais ao abrir e ao trocar de conta; uma consulta à sessão por pedido                                                                                                               |

**Recomendação: B** (QA.4). A decisão da Q14.10 (próximo login) não muda a escolha: o que pesa é o botão "Encerrar todas as sessões", que precisa derrubar a pessoa na hora.

- **Web:** cookie `HttpOnly`, `Secure`, `SameSite=Lax`, do host exato. Pedidos que mudam algo exigem `Content-Type: application/json` (o BFF já exige), o que barra formulários de outros sites (CSRF).
- **App:** o mesmo identificador opaco, guardado no armazenamento seguro do aparelho (`expo-secure-store`) e enviado em `Authorization: Bearer`.
- **`GET /api/sessao`** devolve o `permissaoDaSessaoSchema` de 3.2. O `sessionStorage` do IB passa a guardar só uma cópia disso para desenhar a tela; nunca é consultado para decidir segurança.
- **Mudança de permissão com a pessoa dentro (Q14.10, Tide: "no próximo login"):** no login e na troca de conta, o core copia as permissões do vínculo para a `sessao`. Essa cópia vale até a sessão acabar: o Master muda a matriz, e a pessoa logada segue com a anterior até sair e entrar de novo. A Gestão de acessos avisa isso ao salvar e oferece o botão de encerrar sessões.
- **"Encerrar todas as sessões"** (Tide, X8): o Master, na Gestão de acessos do IB, encerra as sessões da pessoa **naquela conta** (sessões com o `vinculo_id` dela); a Sinergia, na retaguarda (Usuários), encerra **todas** as sessões da pessoa, em qualquer parceiro, com motivo na trilha. O core grava `encerrada_em`; o BFF lê a sessão a cada pedido (uma consulta pela chave, sem recalcular permissão) e responde `401 sessao_encerrada` a partir do pedido seguinte, no web e no app ao mesmo tempo. O front leva a pessoa ao login. Proposta: inativar ou bloquear um usuário e suspender empresa ou parceiro (Q14.11) também encerram as sessões, pelo mesmo caminho.

### 3.5 Menu, rotas e botões no IB web

- **Fonte:** um hook `usePermissao()` lê `/api/sessao` e expõe `pode(área, ação)`, que é o mesmo `pode()` do contrato.
- **Mapeamento rota → área:** `apps/ib/src/config/recursos.ts` ganha o campo `area` em cada recurso (ou um mapa ao lado, `permissoesPorRecurso`). Filhos sem campo herdam do pai. Um teste confere que todo recurso com rota aponta para uma área do catálogo, para `EXCLUSIVO_MASTER` ou para o mínimo de todos.
- **Sem nenhuma permissão** (Q14.8): o menu mostra só Meu perfil, Dados cadastrais e Sair, e a tela inicial mostra o contato do Master (`contatoMaster` da sessão) para a pessoa pedir acesso.
- **Menu (`packages/ui/src/components/navigation/SideNav.tsx`):** o pacote `ui` não conhece permissão (pacotes não dependem de regra do IB). Hoje o `SideNav` exporta a lista fixa `sideNavItems`; ele passa a receber os itens por propriedade, e o IB entrega a lista já filtrada. O item some nos três modos do menu, sem buraco (H14.10.i).
- **Outros pontos de entrada** (RN-23: menu do avatar, atalhos, cartões da Home e o organizar, busca, avisos com destino, tours): todos leem o mesmo filtro. Uma função única `itensVisiveis(lista, sessao)` evita que cada tela invente a sua.
- **Rotas:** um guarda `PermissaoPorRota` entra no `router.tsx` **antes** do `RecursoPorRota` (a permissão vem antes do cadeado da vitrine, RN-22). Sem visualizar: mostra a tela "Você não tem acesso a esta área", com caminho para o Início; não reaproveita "Disponível na versão completa". Vale para endereço digitado, salvo, histórico e botão voltar, porque o guarda roda em toda navegação.
- **Botões de ação:** com visualizar e sem incluir, os botões de criar, editar, excluir e aprovar **somem** (recomendação; a tela do design decide entre sumir e desabilitar). Um componente `<SePode area acao>` envolve cada ação, para a regra ser uma só.
- **Gestão de acessos:** só aparece para o Master (H14.10.e), com o botão "Encerrar todas as sessões" por usuário (Q14.10).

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
  C-->>B: Operador, sem visualizar em transacional
  B-->>W: permissoes sem transacional
  W-->>U: menu, Home, atalhos e busca sem Pix
  U->>W: digita /banco/pix/chaves (ou link profundo no app)
  W-->>U: PermissaoPorRota: "Você não tem acesso", volta ao Início
  U->>B: GET /api/contas/{conta}/pix/chaves (por fora da tela)
  B->>B: tabela: (transacional, visualizar); pode() = falso
  B-->>U: 403 sem_permissao, sem dado do Pix
  Note over B,C: o core nem é chamado; nada é gravado
```

---

## 4. Escolha e troca de conta

### 4.1 Estados da sessão

| Estado                | O que a sessão guarda (no BFF)                               | O que pode                                                                                   |
| --------------------- | ------------------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| Anônima               | `parceiro_id` (do host)                                      | Marca, login                                                                                 |
| Autenticada sem conta | `parceiro_id`, `pessoa_id`, quando entrou                    | `GET /api/contas` (só os vínculos ativos da pessoa **neste parceiro**), escolher conta, sair |
| Com conta             | os acima e `conta_id`, `vinculo_id` e a cópia das permissões | O que a cópia permitir, até o próximo login ou o encerramento da sessão                      |

### 4.2 Login e escolha

1. CPF, senha e token são conferidos contra a `credencial` **única** da pessoa (Q14.5), e o login só passa se ela tiver pelo menos um vínculo ativo **no parceiro do host** (ou do `X-Parceiro` no app). Erro de login tem sempre a mesma mensagem, exista o CPF ou não, tenha vínculo em outro parceiro ou não.
2. Ao passar o token, o BFF troca o identificador da sessão (evita fixação de sessão) e lista os vínculos ativos da pessoa no parceiro, com empresa e conta ativas.
3. Uma conta só: entra direto (RN-09). Várias: a lista (RN-08). Vínculo bloqueado não aparece como escolhível (RN-12).
4. `PUT /api/sessao/conta { conta }` (o mesmo caminho do contrato atual): o BFF confere que existe vínculo ativo da pessoa nessa conta, dentro do parceiro; grava `conta_id` e `vinculo_id` na sessão; responde com a sessão nova (o mesmo formato de `GET /api/sessao`).

### 4.3 Troca sem novo login

- O mesmo `PUT /api/sessao/conta`, a partir de "Trocar de conta" ou de Multicontas. O BFF refaz a conferência de 4.2.4, **troca o identificador da sessão** e devolve as permissões da conta nova, copiadas do vínculo nesse momento (trocar de conta conta como entrar na conta, para a Q14.10). O front limpa o cache das consultas (as chaves já incluem a conta) e redesenha menu e rotas na hora (RN-11).
- **Uma conta ativa por sessão.** O caminho dos pedidos continua com a conta (`/api/contas/{conta}/...`), e o BFF exige que ela seja a conta ativa. Se outra aba trocou de conta, o pedido da aba antiga recebe `409 conta_trocada` e o front recarrega a sessão, em vez de operar na conta errada.
- **Multicontas (consolidado):** só para o Master (Q14.15, recomendação do PM). Lê os vínculos da pessoa no mesmo parceiro e lista só as contas em que ela tem acesso; o saldo de cada uma segue a Q14.14. O parâmetro `usuario` sai do contrato: o BFF usa a pessoa da sessão.
- **CPF em dois parceiros (Q14.5):** a mesma senha e o mesmo token, mas duas sessões, em dois hosts (ou dois apps), com dois cookies. Uma nunca vê a outra, e a pessoa nunca vê uma lista de parceiros.

---

## 5. Migração em etapas

Os 4 perfis simulados de hoje viram o modelo novo assim (proposta; o po-conta confere):

| Perfil de hoje | Tipo novo | Permissões                                                                                                                     |
| -------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Administrador  | Master    | todas, inclusive Gestão de acessos e as áreas só do Master                                                                     |
| Aprovador      | Operador  | visualizar e aprovar em transacional e cobrança › gestão; visualizar extrato, limites e tarifas                                |
| Operador       | Operador  | visualizar e incluir em transacional e cobrança › gestão; incluir em cobrança › emissão; visualizar extrato, limites e tarifas |
| Consulta       | Operador  | visualizar em todas as áreas que têm Visualizar (Emissão fica sem nada)                                                        |

Quem hoje não é Administrador perde Cartões, Crédito e Multicontas, que passam a ser só do Master (Q14.15).

Cada etapa é pequena, vai sozinha para a `develop` com os testes verdes e vira um cartão:

| Etapa  | O quê                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Quem            | Depende de                       | Pronto quando                                                                                                             |
| ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| **M0** | Contrato `permissoes.ts` (catálogo, `acaoSchema`, `pode()`, `permissaoDaSessaoSchema`, erros `sem_permissao`, `conta_trocada`, `parceiro_indisponivel`) com testes. `acessos.ts` ganha a tabela de conversão da seção 5 e marca como obsoletos `perfilDeAcessoSchema`, `permissaoSchema` e `executadoPor`, sem apagar.                                                                                                                                                                                                                   | arquiteto       | Q14.15 (ou a recomendação do PM) | `npm run check` verde; nada quebra no IB                                                                                  |
| **M1** | Core: parceiro, endereço, empresa, `parceiro_id` em conta, pessoa, credencial única, vínculo, permissão, sessão e trilha; repositório escopado; regra "sempre um Master"; semente com **dois parceiros fictícios** (Banco Aurora e um segundo) e os usuários de hoje convertidos pela tabela acima. **Migração versionada** em `apps/core/migracoes/` com as tabelas, o papel do core, os privilégios (trilha só com inclusão) e as políticas de linha por parceiro (1.4 e 1.5), sem aplicar no Supabase: aplicar é só com o ok do Tide. | backend-1       | M0, QA.1                         | teste do core prova que nenhum método devolve dado de outro parceiro; a migração existe e nenhum código ou teste a aplica |
| **M2** | BFF: parceiro pelo host (`/api/parceiro`), sessão opaca com cookie, login simulado com credencial única, `GET /api/sessao`, `PUT /api/sessao/conta`, permissões copiadas no login, sessão encerrada recusada, tabela de rotas com negar por padrão, ator só da sessão. `x-sessao` fixo sai.                                                                                                                                                                                                                                              | backend-2       | M1                               | testes do BFF de R1 a R8                                                                                                  |
| **M3** | BFF e core: Gestão de acessos de verdade (listar, convidar, editar Operador e matriz, inativar, encerrar sessões, histórico) gravando trilha; core confere escritas; nunca sem Master.                                                                                                                                                                                                                                                                                                                                                   | backend-3       | M2                               | os testes da H12.2 passam com o serviço real; R16 verde                                                                   |
| **M4** | IB web: `usePermissao`, `PermissaoPorRota`, menu e pontos de entrada filtrados, `<SePode>`, tela sem acesso, marca pelo host, página neutra. `SideNav` recebe itens por propriedade.                                                                                                                                                                                                                                                                                                                                                     | web             | M2                               | critérios da H14.4, H14.5, H14.10 e H14.11                                                                                |
| **M5** | IB web: Gestão de acessos nova, como o Figma (Master e Operador, matriz por área, passos do novo usuário). Aqui os testes da matriz só de leitura (H12.2.d) são trocados, junto com o po-conta.                                                                                                                                                                                                                                                                                                                                          | web             | M3, design                       | critérios da H14.7 a H14.9                                                                                                |
| **M6** | Retaguarda: `apps/bff-retaguarda` com crachá de operador; cadastro de parceiros, empresas e contas; trilha; acesso da Sinergia com motivo obrigatório; troca de Master; encerrar todas as sessões. A retaguarda para de chamar `/core/admin` direto.                                                                                                                                                                                                                                                                                     | backend-1 e web | M1                               | critérios da F14.1 e H14.14                                                                                               |
| **M7** | App: sessão, `pode()`, navegação e links profundos filtrados, ID do parceiro no build (Q14.12).                                                                                                                                                                                                                                                                                                                                                                                                                                          | mobile          | M2, app em fila                  | critérios da H14.12                                                                                                       |

O CMS ganha crachá na escrita de marcas junto com a M6 (só operador da Sinergia, e depois o do próprio parceiro), porque hoje qualquer um grava uma marca (R14).

**Como voltar atrás:** até a M2, nada muda para quem usa o IB (o contrato novo convive com o antigo). Da M2 em diante, cada etapa fica atrás de uma chave de configuração do BFF (`AUTORIZACAO=demo|real`); desligar volta ao comportamento atual sem reverter dados. A semente do core guarda os dois formatos até a M5 entrar.

---

## 6. Riscos de segurança e testes do qa

Cada risco tem a mitigação e o teste. "Automático" é teste de unidade ou de integração no CI; "navegador" é Playwright.

| #   | Risco                                                                                                                                          | Mitigação                                                                                                                     | Teste do qa                                                                                                                                                                                                                                                                                                                                                                                              |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R1  | **Vazamento entre parceiros por id** (pedir a conta, o usuário ou o boleto do Boreal logado no Aurora)                                         | Repositório escopado (1.5 A, depois B); 404 igual ao de id inexistente                                                        | Automático: com a semente de dois parceiros, para **cada rota** do BFF, chamar com ids do outro parceiro e conferir `404` com corpo idêntico ao de id inventado. A lista de rotas sai da tabela de rotas, então rota nova entra no teste sozinha.                                                                                                                                                        |
| R2  | **Sessão de um parceiro usada no outro**                                                                                                       | Cookie do host exato; BFF compara parceiro do host com o da sessão                                                            | Automático: mandar o cookie do Aurora com `Host: boreal...` → `401`. Navegador: logar em `aurora.localhost`, abrir `boreal.localhost` → tela de login do Boreal.                                                                                                                                                                                                                                         |
| R3  | **Host forjado** (`Host: qualquer.coisa`)                                                                                                      | Só hosts da lista; resposta neutra                                                                                            | Automático: hosts desconhecido, reservado (`cms`, `api`), suspenso e de outro domínio → mesmo `404 parceiro_indisponivel`, mesmo corpo.                                                                                                                                                                                                                                                                  |
| R4  | **Escalada vertical** (Operador chama rotas de Gestão de acessos ou dá a si mesmo permissão; Master concede ação fora do catálogo)             | `acessos` exclusivo do Master no BFF e no core; contrato recusa ação que a área não tem                                       | Automático: Operador chama cada rota de acessos → `403`; Master envia `{ area: 'limites', acao: 'aprovar' }` → `400`; `incluir` em transacional sem `visualizar` → `400`; `incluir` sozinho em Emissão → aceito.                                                                                                                                                                                         |
| R5  | **Identidade forjada no corpo** (`executadoPor`, `usuario`, `perfil`)                                                                          | BFF ignora esses campos e usa o vínculo da sessão                                                                             | Automático: enviar `executadoPor` de outra pessoa → a trilha grava o ator da sessão; enviar `usuario` de outro CPF no consolidado → só as contas da sessão.                                                                                                                                                                                                                                              |
| R6  | **Rota nova sem permissão declarada**                                                                                                          | Negar por padrão                                                                                                              | Automático: teste lista as rotas do servidor e falha se alguma não estiver na tabela; pedido a rota não mapeada → recusa.                                                                                                                                                                                                                                                                                |
| R7  | **Sessão com a conta errada** (duas abas, troca no meio)                                                                                       | Uma conta ativa; `409 conta_trocada`; troca de identificador ao trocar de conta                                               | Automático: trocar para a conta 2 e pedir dado da conta 1 → `409`. Navegador: duas abas, trocar numa, operar na outra → aviso e recarga, nada gravado na conta errada.                                                                                                                                                                                                                                   |
| R8  | **Permissão tirada e a pessoa segue usando** (por decisão, a mudança vale no próximo login, Q14.10; o risco é o caso urgente, como o demitido) | "Encerrar todas as sessões" (Master na conta, Sinergia em tudo); sessão lida a cada pedido; core confere escritas pela sessão | Automático: Master tira `transacional` de um Operador logado → o Operador segue com a cópia até sair (comportamento decidido); depois do novo login → `403`. Master encerra as sessões dele → próximo pedido, no web e no app, → `401 sessao_encerrada`, nada gravado. Encerrar pelo Master da conta 1 não derruba a sessão da mesma pessoa na conta 2. Navegador: após encerrar, a tela volta ao login. |
| R9  | **Vínculo bloqueado, empresa ou parceiro suspenso**                                                                                            | Conferência na escolha e em todo pedido; Q14.11 A encerra sessões                                                             | Automático: suspender o parceiro → sessões abertas recebem `401`; vínculo bloqueado não aparece em `/api/contas` e o `PUT /api/sessao/conta` com ele → `404`.                                                                                                                                                                                                                                            |
| R10 | **Descobrir clientes e parceiros** (mensagem de login, página de endereço desconhecido, convite de CPF já existente)                           | Mensagens iguais; convite não revela outros vínculos; bloqueio por tentativas é da pessoa (a credencial é única, Q14.5)       | Automático: login com CPF inexistente e com CPF com senha certa mas sem vínculo neste parceiro → mesma resposta; convite de CPF já cadastrado em outro parceiro → resposta igual à de CPF novo; tentativas erradas em dois parceiros somam no mesmo contador.                                                                                                                                            |
| R11 | **Trilha adulterada**                                                                                                                          | Só inclusão; sem `UPDATE`/`DELETE` no papel do core; corrente de hash                                                         | Automático: o repositório não tem método de alterar a trilha; verificador da corrente acusa uma linha alterada à mão.                                                                                                                                                                                                                                                                                    |
| R12 | **Operador da Sinergia vendo dados sem rastro**                                                                                                | Repositório da Sinergia exige motivo antes de abrir o dado e grava trilha (Q14.6 C com log; motivo obrigatório, resposta d)   | Automático: leitura pela retaguarda sem motivo → `400`; com motivo → linha na trilha com quem e por quê.                                                                                                                                                                                                                                                                                                 |
| R13 | **Cache misturando parceiros** (marca ou dado de um servido a outro)                                                                           | `Cache-Control: no-store` nos dados (já existe); `Vary: Host` e chave com host na marca                                       | Automático: pedir a marca por dois hosts em sequência → cada um recebe a sua.                                                                                                                                                                                                                                                                                                                            |
| R14 | **CMS sem crachá** (qualquer um troca a marca de um parceiro)                                                                                  | Crachá de operador na escrita (M6)                                                                                            | Automático: `PUT /api/cms/marcas/{id}` sem crachá → `401`.                                                                                                                                                                                                                                                                                                                                               |
| R15 | **Retaguarda chama o core direto, sem crachá**                                                                                                 | `bff-retaguarda` (M6); a API de administração do core só aceita o BFF da retaguarda                                           | Automático: chamar `/core/admin/*` sem a credencial do BFF da retaguarda → recusa.                                                                                                                                                                                                                                                                                                                       |
| R16 | **Conta sem Master ou Master criado por fora** (Master remove o último Master; Operador ou Master do IB promove alguém a Master)               | Core recusa tirar o último Master (`409 ultimo_master`); troca de Master só pela retaguarda (1.3)                             | Automático: inativar, bloquear ou rebaixar o único Master, pelo IB e pela retaguarda → `409`, nada gravado; pedido do IB com `tipoPerfil: 'master'` → `403`; troca de Master pela retaguarda → novo Master ativo, anterior cancelado, linha na trilha com motivo.                                                                                                                                        |

O po-seguranca, quando ativado, revisa esta tabela antes da M2.

---

## 7. Core em Node ou C# (decidido: Node)

**Decidido pelo Tide em 18/12:** core em Node com TypeScript (QA.8 fechada), e um BFF só para o IB web e o app. A comparação abaixo fica como registro.

| Critério            | Node com TypeScript                                                    | C# (.NET)                                                                 |
| ------------------- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Custo e contratação | Mesmo time e mesma linguagem do front, BFF e app                       | Segundo time ou segunda linguagem; bom mercado de C# em bancos            |
| Desempenho          | Suficiente para o volume de demonstração e de parceiros iniciais       | Melhor em cálculo pesado e em concorrência alta                           |
| Integração          | Usa `packages/contratos` (zod) direto, inclusive `pode()` e o catálogo | Precisa do contrato em OpenAPI e de uma segunda implementação de `pode()` |
| Dinheiro            | Exige disciplina (centavos inteiros, `bigint`), já escrita             | `decimal` nativo                                                          |
| Risco               | Baixo agora; o core já existe e roda                                   | Reescrever o que existe; dois ecossistemas no CI                          |

**Efeito nesta ADR:** o core usa o catálogo e `pode()` de `packages/contratos` direto, sem segunda implementação. O catálogo continua dado puro e `pode()` ganha casos de teste em tabela, o que mantém aberta uma troca futura sem custo hoje.

---

## Consequências

- **Boas:** um só lugar decide (BFF), com segunda trava no core; um só catálogo para web, app, BFF e core; o parceiro nunca vem do navegador; troca de conta sem login e sem sessão misturada; o modelo já aceita domínio próprio, operadores de parceiro e Transacional por item (Q14.13) sem refazer tabelas.
- **Custos:** uma leitura da sessão a cada pedido (para "Encerrar todas as sessões" valer na hora); a mudança de permissão só vale no próximo login, por decisão do Tide; o `SideNav` do pacote `ui` muda de API (recebe itens); os testes da H12.2 da matriz só de leitura são trocados na M5; o documento `arquitetura.md` precisa de uma seção "Multi-tenant e autorização" e de atualizar o estado dos passos 4 a 6 (cartão do arquiteto depois do aceite desta ADR).
- **Fica em aberto:** as perguntas QA.4 e QA.5 e as Q14.13 a Q14.16 do PM. Esta ADR segue as recomendações até o Tide responder.

## Como reverter

Até a M1, basta descartar o contrato novo. Da M2 em diante, a chave `AUTORIZACAO=demo` devolve o BFF ao comportamento atual. As tabelas novas não apagam dado antigo: a conta só ganha `parceiro_id`. Se a opção B de isolamento (RLS) for adotada e der problema, desligar as políticas não muda nenhum resultado, porque a opção A continua filtrando.
