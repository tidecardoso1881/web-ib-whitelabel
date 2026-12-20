# SDD-B1 · BFF do IB (web e app)

**Situação:** proposta do arquiteto, para os devs de backend · **Data:** 18/12/2026 · **Cartão:** P58-SDD-B1 · **Depende de:** SDD-00 (fundação do core) · **Usa, quando existirem:** SDD-01 (multi-tenant e identidade), SDD-02 (permissões), SDD-03 (contas e extrato), SDD-04 (transferências e aprovações), SDD-05 (Pix).

Este documento diz **como o BFF dos clientes é construído**: um servidor só para o IB web e para o app, que resolve o parceiro, cuida do login por CPF e da sessão, confere a permissão em toda rota, monta o menu, junta as chamadas ao core que cada tela precisa, traduz erros e guarda cache curto. Regras de dinheiro, de conta e de permissão moram no core (SDD-00 a SDD-05); o BFF **aplica** e **repassa**, não inventa.

## Fontes e precedência

| Fonte                                                                      | O que vale dela aqui                                                                                                                                                                   |
| -------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tide, 18/12 (anexos, `LEIA-ME.md`)                                         | **Um BFF só** para IB web e app, com **no máximo um atributo** que diferencie os dois; core em Node com TypeScript                                                                     |
| `handoff-retaguarda-E14-E15.md` e E14 (respostas das 19h40)                | Identidade única por CPF (Q14.5); domínio define o parceiro (Q14.9); ID do parceiro no build do app (Q14.12); permissão vale no próximo login (Q14.10); encerrar sessões (X8)          |
| E14, RN-05, RN-07 a RN-12, RN-14, RN-18, RN-21, RN-24, RN-29 a RN-42       | Isolamento, página neutra, escolha de conta, menu que some, servidor que recusa, mínimo de todos, linhas da matriz                                                                     |
| `matriz-de-permissoes.md` (seções 3, 4 e 6)                                | Item de menu → linha e caixa; operação do servidor → caixa exigida                                                                                                                     |
| SDD-00                                                                     | Cabeçalhos do core (`X-Parceiro`, `X-Ator`, `X-Canal`, `Idempotency-Key`), token `CORE_TOKEN_BFF`, catálogo de erros do core, centavos só no core, conversão de reais só no BFF (R-04) |
| `gestao-projeto/arquitetura.md`                                            | BFF "só sessão e cache"; o front nunca fala com o core; o BFF não guarda dado de negócio                                                                                               |
| ADR-001 (anterior às decisões de 18/12; vale o épico onde houver conflito) | Sessão opaca, cookie do host exato, tabela rota → permissão com negar por padrão, ordem 401/403/404/409, testes R1 a R13                                                               |

Onde a ADR-001 diverge do E14, este SDD segue o E14, e fica anotado para não reaparecer:

| Assunto                          | ADR-001                                 | Aqui (E14)                                                                                                       |
| -------------------------------- | --------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Credencial                       | uma por pessoa **e parceiro** (Q14.5 A) | **uma por pessoa** (CPF, senha e token únicos); o parceiro vem do domínio ou do build (Q14.5, RN-28)             |
| Mudança de permissão             | "na próxima ação", lida a cada pedido   | **no próximo login** (Q14.10, RN-18); a sessão guarda uma fotografia das permissões; "Encerrar todas as sessões" |
| Perfis                           | modelos de permissão copiados           | **perfil por usuário**, sem perfis nomeados (Q14.2, resposta a)                                                  |
| Cobrança › Emissão               | `visualizar` e `incluir`                | **só Incluir** (resposta b, RN-37)                                                                               |
| Troca do identificador da sessão | no login **e** na troca de conta        | **só no login** (ver B-14 e D-B12)                                                                               |

---

## 1. Objetivo e escopo

### 1.1 Objetivo

Dar ao IB web e ao app **uma porta só**, que garanta: a pessoa só entra pelo parceiro certo, só vê as contas dela naquele parceiro, só faz o que a permissão deixa, e o mesmo pedido recebe a mesma resposta no web e no app.

### 1.2 Entra

1. Resolução do parceiro: pelo **domínio** no web (Q14.9), pelo **ID no build** no app (Q14.12), e a página neutra (RN-07).
2. Login por **CPF, senha e token** (Q14.5), sessão opaca, escolha e troca de conta (H14.6), saída.
3. Autorização em toda rota: tabela rota → (linha da matriz, caixa), negar por padrão (RN-21, RN-39).
4. Montagem do **menu** pela permissão e pelos produtos do parceiro, igual para web e app (RN-14, RN-32, H14.12.a).
5. Agregação das rotas do core por tela.
6. Conversão de reais ↔ centavos na borda (SDD-00, R-04).
7. Erros: catálogo do BFF e tradução dos erros do core.
8. Cache: o que pode, por quanto tempo, com qual chave.
9. Log técnico do BFF e eventos que ele manda gravar na trilha do core.
10. Migração do BFF de hoje (`apps/bff`) e o que entra a cada SDD do core.

### 1.3 Não entra (e onde fica)

| Assunto                                                                     | Onde                                       |
| --------------------------------------------------------------------------- | ------------------------------------------ |
| Tabelas de parceiro, empresa, pessoa, credencial, vínculo e sessão no banco | SDD-01 (aqui só o que o BFF precisa delas) |
| Catálogo de permissões, `pode()`, alçada, segregação de funções             | SDD-02 (aqui só o uso)                     |
| Filtros e paginação do extrato no core, estados da conta, saldo visível     | SDD-03                                     |
| Regras de transferência, agendamento, Aprovações                            | SDD-04                                     |
| Pix                                                                         | SDD-05                                     |
| BFF da retaguarda, CMS por dentro, Gestão de acessos (telas e regras)       | SDDs próprios                              |
| Telas, código, migrações aplicadas, mudança em `packages/contratos`         | fora deste cartão                          |

### 1.4 Um BFF, dois canais: o único atributo

Decisão do Tide de 18/12: um BFF só, com no máximo um atributo que diferencie web e app. Esse atributo é **`canal`** (`web` ou `app`). Ele é decidido **uma vez**, na entrada, e gravado na sessão.

| Como o pedido chega                               | `canal` |
| ------------------------------------------------- | ------- |
| Cabeçalho `X-Canal: app`                          | `app`   |
| Qualquer outro (sem `X-Canal`, ou `X-Canal: web`) | `web`   |

O canal muda **só duas coisas**, e as duas são de transporte, não de regra:

| O quê                                | `web`                             | `app`                                                      |
| ------------------------------------ | --------------------------------- | ---------------------------------------------------------- |
| De onde vem o parceiro               | cabeçalho `Host` (domínio, Q14.9) | cabeçalho `X-Parceiro`, com o ID gravado no build (Q14.12) |
| Como o identificador da sessão viaja | cookie `HttpOnly` do host exato   | `Authorization: Bearer`, guardado no `expo-secure-store`   |

Todo o resto é igual: rotas, corpos, permissões, menu, erros, tempos de sessão, limites de tentativa. O canal segue para o core em `X-Canal` (SDD-00, 2.1), que só o grava. **Nenhuma regra do BFF muda por canal** além das duas linhas acima (B-02).

### 1.5 O que o BFF é e o que ele não é

- **É:** sessão, autorização, agregação, tradução (reais ↔ centavos, erro do core → erro da tela), cache curto, limite de tentativas.
- **Não é:** dono de dado de negócio. Não fala com o Supabase, não guarda saldo, lançamento, vínculo nem permissão (só a fotografia da sessão). Não decide regra de dinheiro: saldo insuficiente, alçada e limite são do core.

---

## 2. Atores e permissões

### 2.1 Atores

| Ator                 | Quem é                                             | O que o BFF deixa                                                   |
| -------------------- | -------------------------------------------------- | ------------------------------------------------------------------- |
| Visitante            | navegador ou app, sem sessão, num parceiro ativo   | `GET /api/parceiro`, login                                          |
| Pessoa em login      | passou CPF e senha, falta o token (desafio aberto) | `POST /api/sessao/token`, `DELETE /api/sessao`                      |
| Pessoa sem conta     | passou o token, ainda não escolheu conta           | `GET /api/sessao`, `GET /api/contas`, `PUT /api/sessao/conta`, sair |
| Vínculo **Master**   | pessoa com conta ativa e tipo Master (RN-29)       | tudo o que o parceiro tem habilitado                                |
| Vínculo **Operador** | pessoa com conta ativa e tipo Operador             | o mínimo de todos + o que a matriz dele marcar (RN-30, RN-31)       |
| BFF → core           | o próprio BFF, com `CORE_TOKEN_BFF` (SDD-00, 6.5)  | `/core/v1/*`, menos `/core/v1/admin/*`                              |
| BFF → CMS            | o próprio BFF, só leitura de marca                 | `GET` da marca do parceiro                                          |

A Sinergia **não** entra por este BFF; ela usa a retaguarda e o BFF da retaguarda (Q14.7).

### 2.2 Linhas e caixas da matriz que o BFF confere

As seis linhas da RN-31, com os identificadores que o contrato vai usar (proposta, 4.6; o catálogo final é do SDD-02):

| Linha (RN-31)                             | `area`             | Caixas que existem                 |
| ----------------------------------------- | ------------------ | ---------------------------------- |
| Transacional (PIX, TED, TEF e pagamentos) | `transacional`     | `visualizar`, `incluir`, `aprovar` |
| Extrato                                   | `extrato`          | `visualizar`                       |
| Limites                                   | `limites`          | `visualizar`, `alterar`            |
| Cobrança › Emissão                        | `cobranca.emissao` | `incluir`                          |
| Cobrança › Gestão                         | `cobranca.gestao`  | `visualizar`, `incluir`, `aprovar` |
| Conta › Tarifas                           | `tarifas`          | `visualizar`                       |

Mais duas marcas que não são linha da matriz:

- **`master`**: funcionalidade só do Master (Gestão de acessos, Cartões, Crédito, Multicontas, Documentos; RN-29, RN-40, Q14.15 aberta).
- **`minimo`**: sempre permitido a quem tem conta ativa (Meu perfil, Dados cadastrais, Sair, contato do Master; Q14.8, X7). O resto do mínimo está [aberto] no E14 (D-B10).

Se a Q14.13 dividir a linha Transacional em itens, muda só a coluna `area` da tabela de rotas (4.2); nada mais.

### 2.3 Rota do BFF → linha e caixa

Rotas que existem ou entram neste SDD. As rotas das áreas que chegam com os SDDs do core seguem o mapa da seção 6 da matriz (lista em 4.5).

| Rota do BFF                                | Exige                                                                 | Origem                 |
| ------------------------------------------ | --------------------------------------------------------------------- | ---------------------- |
| `GET /api/parceiro`                        | nada (parceiro ativo e canal habilitado)                              | Q14.9, Q14.11, RN-07   |
| `POST /api/sessao/login`                   | nada (parceiro ativo)                                                 | Q14.5                  |
| `POST /api/sessao/token`                   | desafio de login aberto                                               | Q14.5                  |
| `GET /api/sessao`                          | sessão (com ou sem conta)                                             | ADR-001, 3.4           |
| `DELETE /api/sessao`                       | nada (sem sessão responde `204` igual)                                | —                      |
| `GET /api/contas`                          | sessão                                                                | H14.6, RN-08, RN-12    |
| `PUT /api/sessao/conta`                    | sessão e vínculo ativo na conta pedida                                | H14.6, RN-11           |
| `GET /api/contas/{conta}`                  | `minimo` (topo da tela); o campo `saldo` segue D-08                   | X7, Q14.14             |
| `GET /api/contas/{conta}/inicio` (nova)    | `minimo`; cada bloco só com a caixa dele (2.5)                        | matriz, seção 4        |
| `GET /api/contas/{conta}/saldo`            | `extrato` › `visualizar`                                              | matriz, seção 6; D-08  |
| `GET /api/contas/{conta}/lancamentos`      | `extrato` › `visualizar` (ou `transacional` › `visualizar`, ver B-21) | matriz, seção 6        |
| `GET /api/contas/{conta}/lancamentos/{id}` | idem                                                                  | matriz, seção 6        |
| `POST /api/contas/{conta}/transferencias`  | `transacional` › `incluir`                                            | matriz, seção 6; RN-34 |

O Master passa em toda conferência de linha e de `master`. O Operador passa só onde a fotografia da sessão tiver a caixa.

### 2.4 Ordem das conferências

Em todo pedido, nesta ordem. A primeira que falha responde e **nada mais acontece** (o core nem é chamado):

1. **Parceiro.** Resolve o parceiro pelo canal (1.4). Desconhecido, reservado, suspenso ou sem o canal habilitado: `404 parceiro_indisponivel`, sempre o mesmo corpo (RN-07).
2. **Rota.** A rota está na tabela? Senão: `404 nao-encontrado` (negar por padrão; B-05).
3. **Sessão** (se a rota exige). Existe, não venceu, não foi encerrada, é **deste parceiro** e **deste canal**? Senão: `401 sessao_encerrada`, mesmo corpo para todos os casos.
4. **Origem** (só web e só escrita). `Origin` igual a `https://{Host}`? Senão: `403 sem_permissao` (B-16).
5. **Produto.** A área da rota está entre os `produtos` do parceiro (SDD-00, 8)? Senão: `403 sem_permissao`.
6. **Permissão.** `pode(fotografia, area, caixa)`? Senão: `403 sem_permissao` e evento `seguranca.recusa` (8.2).
7. **Conta.** A `{conta}` do caminho é a conta ativa da sessão? Se é outra conta em que a pessoa tem vínculo neste parceiro: `409 conta_trocada`. Se não é: `404 nao-encontrado`, igual ao de conta inventada (RN-05).
8. **Corpo e consulta.** Valida com o schema da rota: `400 validacao`.
9. **Core.** Chama o core com os cabeçalhos de 4.3.

Por que o produto vem antes da permissão: produto desligado é do parceiro, não da pessoa; não gera evento de segurança.

### 2.5 Menu pela permissão

O BFF devolve, em `GET /api/sessao`, a lista de **identificadores** visíveis. O texto, o ícone e o lugar na tela são do front (web) e do app; cada um desenha só os identificadores que conhece. Assim o web e o app mostram as mesmas funcionalidades (H14.12.a) sem o BFF saber nada de tela.

Regra de visibilidade de cada item: **produto habilitado no parceiro** e **regra da tabela abaixo** (matriz, seções 3 e 4). `M` = Master.

**Menu lateral**

| `id`             | Produto do parceiro | Aparece quando                                                                                                               |
| ---------------- | ------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `inicio`         | —                   | sempre (mínimo, proposta; D-B10)                                                                                             |
| `pix`            | `pix`               | M ou `transacional` › `visualizar`                                                                                           |
| `transferencias` | `transferencias`    | M ou `transacional` › `visualizar`                                                                                           |
| `cobranca`       | `cobranca`          | M ou `cobranca.gestao` › `visualizar` ou `cobranca.emissao` › `incluir`; com `modo: 'emissao'` quando só tem Emissão (RN-37) |
| `extrato`        | `extrato`           | M ou `extrato` › `visualizar`                                                                                                |
| `aprovacoes`     | —                   | M ou `aprovar` em `transacional` ou em `cobranca.gestao` (RN-35)                                                             |
| `cartoes`        | `cartoes`           | só M (Q14.15)                                                                                                                |
| `limites`        | —                   | M ou `limites` › `visualizar` ou `limites` › `alterar`                                                                       |
| `multicontas`    | —                   | só M (Q14.15)                                                                                                                |
| `tarifas`        | —                   | M ou `tarifas` › `visualizar`                                                                                                |
| `credito`        | `credito`           | só M (Q14.15)                                                                                                                |
| `ajuda`          | —                   | sempre                                                                                                                       |

**Menu do avatar**

| `id`               | Aparece quando                                                      |
| ------------------ | ------------------------------------------------------------------- |
| `perfil`           | sempre (X7)                                                         |
| `dados-cadastrais` | sempre (X7; se é da pessoa ou da empresa: [aberto] no E14)          |
| `sair`             | sempre (X7)                                                         |
| `contato-master`   | só Operador (X7); o conteúdo vem em `sessao.contatoMaster` (D-B11)  |
| `seguranca`        | sempre (proposta do PM; D-B10)                                      |
| `notificacoes`     | sempre (proposta do PM; D-B10)                                      |
| `trocar-conta`     | sempre que a pessoa tem mais de uma conta disponível neste parceiro |
| `acessos`          | só M (RN-29)                                                        |

**Cartões da Home**

| `id`          | Aparece quando                                               |
| ------------- | ------------------------------------------------------------ |
| `extrato`     | M ou `extrato` › `visualizar`                                |
| `pagar`       | M ou `transacional` › `visualizar`                           |
| `transferir`  | M ou `transacional` › `visualizar`                           |
| `pix`         | M ou `transacional` › `visualizar` (e produto `pix`)         |
| `cobranca`    | M ou `cobranca.gestao` › `visualizar` (só Emissão não basta) |
| `limites`     | M ou `limites` › `visualizar`                                |
| `aprovacoes`  | igual ao item lateral                                        |
| `multicontas` | só M                                                         |
| `empresa`     | só M                                                         |

Os botões dentro de cada tela (ocultar "Enviar Pix" para quem só tem Visualizar, RN-33) usam `pode()` sobre `sessao.permissoes`, a mesma função do contrato no front, no app e no BFF. O menu é conveniência; quem garante é a conferência 6 de 2.4.

O cadeado da vitrine ("Disponível na versão completa", RN-22) **não** passa pelo BFF: continua no front, depois da permissão.

---

## 3. Modelo de dados

### 3.1 O BFF não tem banco

O BFF não conecta no Supabase (`gestao-projeto/arquitetura.md`: o Supabase pertence ao core). Tudo o que precisa durar mais que um processo fica **no core**, atrás de rotas. Em memória, o BFF guarda só caches (3.4) e contadores de tentativa (3.5).

### 3.2 Tabelas que o BFF precisa no core (proposta para o SDD-01)

O SDD-01 é o dono destas tabelas e pode mudar nomes; o BFF depende só do **comportamento** descrito. Tudo no esquema `core`, com os princípios P1 a P8 do SDD-00 (texto como id, `timestamptz` em UTC, sem `DELETE`).

#### `core.sessao`

| Coluna             | Tipo          | Regra                                                                                                                            |
| ------------------ | ------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `id`               | `text`        | PK; `randomUUID()`; é o id que aparece na trilha (nunca o segredo)                                                               |
| `segredo_hash`     | `text`        | `NOT NULL`, UQ; SHA-256 em hex do identificador opaco que o cliente guarda. O segredo nunca é gravado                            |
| `parceiro_id`      | `text`        | `NOT NULL`, FK → `parceiro(id)`                                                                                                  |
| `pessoa_id`        | `text`        | `NOT NULL`, FK → `pessoa(id)` (SDD-01)                                                                                           |
| `canal`            | `text`        | `NOT NULL`, `CHECK (canal IN ('web','app'))`                                                                                     |
| `conta_id`         | `text`        | nulo até escolher a conta                                                                                                        |
| `vinculo_id`       | `text`        | nulo até escolher a conta; FK → `vinculo(id)`                                                                                    |
| `fotografia`       | `jsonb`       | nulo até escolher a conta; tipo de acesso, permissões e alçada **no momento da escolha** (Q14.10)                                |
| `versao_acesso`    | `bigint`      | nulo até escolher; a `vinculo.versao_acesso` lida junto com a fotografia                                                         |
| `ip`               | `text`        | IP de origem no login                                                                                                            |
| `agente`           | `text`        | `User-Agent` cortado em 200 caracteres (para "Dispositivos" em Segurança)                                                        |
| `criada_em`        | `timestamptz` | `NOT NULL DEFAULT now()`                                                                                                         |
| `ultimo_uso_em`    | `timestamptz` | `NOT NULL`; o BFF atualiza no máximo uma vez por minuto por sessão                                                               |
| `expira_em`        | `timestamptz` | `NOT NULL`; `criada_em` + tempo absoluto (D-B01)                                                                                 |
| `encerrada_em`     | `timestamptz` | nulo; preenchida ao sair, ao vencer, ao "Encerrar todas as sessões" ou ao suspender o parceiro                                   |
| `encerrada_motivo` | `text`        | nulo; `saida`, `inatividade`, `expirada`, `encerrada_por_master`, `encerrada_pela_sinergia`, `parceiro_suspenso`, `nova_conta`\* |

\* `nova_conta` não é usado na v1 (D-B12).

Índices: UQ (`segredo_hash`); (`pessoa_id`, `parceiro_id`) onde `encerrada_em` é nulo; (`vinculo_id`) onde `encerrada_em` é nulo; (`parceiro_id`) onde `encerrada_em` é nulo.

`core_app` pode `UPDATE` só em `conta_id`, `vinculo_id`, `fotografia`, `versao_acesso`, `ultimo_uso_em`, `encerrada_em`, `encerrada_motivo` (mesma ideia do `GRANT UPDATE (coluna)` do SDD-00, 3.4). Nenhuma linha é apagada: sessão encerrada fica como registro. Cada troca de conta e cada encerramento grava trilha (8.2).

#### `core.desafio_login`

Liga o passo "CPF e senha" ao passo "token".

| Coluna         | Tipo          | Regra                                                       |
| -------------- | ------------- | ----------------------------------------------------------- |
| `id`           | `text`        | PK                                                          |
| `segredo_hash` | `text`        | `NOT NULL`, UQ; SHA-256 do identificador opaco do desafio   |
| `parceiro_id`  | `text`        | `NOT NULL`                                                  |
| `pessoa_id`    | `text`        | `NOT NULL`                                                  |
| `canal`        | `text`        | `NOT NULL`                                                  |
| `erros_token`  | `smallint`    | `NOT NULL DEFAULT 0`; `CHECK (erros_token BETWEEN 0 AND 3)` |
| `criado_em`    | `timestamptz` | `NOT NULL DEFAULT now()`                                    |
| `expira_em`    | `timestamptz` | `NOT NULL`; `criado_em` + 5 minutos                         |
| `consumido_em` | `timestamptz` | nulo; preenchido quando vira sessão ou quando é invalidado  |

`UPDATE` só em `erros_token` e `consumido_em`.

#### `core.tentativa_login`

Registro de toda tentativa, para limite e para a trilha. Só `INSERT`.

| Coluna        | Tipo          | Regra                                                                                          |
| ------------- | ------------- | ---------------------------------------------------------------------------------------------- |
| `seq`         | `bigint`      | PK, `GENERATED ALWAYS AS IDENTITY`                                                             |
| `parceiro_id` | `text`        | `NOT NULL`                                                                                     |
| `cpf_hash`    | `text`        | `NOT NULL`; HMAC-SHA-256 do CPF só com dígitos (a chave é segredo do core). Nunca o CPF aberto |
| `pessoa_id`   | `text`        | nulo quando o CPF não existe                                                                   |
| `etapa`       | `text`        | `NOT NULL`: `senha` ou `token`                                                                 |
| `resultado`   | `text`        | `NOT NULL`: `ok`, `recusada`, `limitada`                                                       |
| `canal`       | `text`        | `NOT NULL`                                                                                     |
| `ip`          | `text`        | `NOT NULL`                                                                                     |
| `quando`      | `timestamptz` | `NOT NULL DEFAULT now()`                                                                       |

Índices: (`parceiro_id`, `cpf_hash`, `quando` desc); (`ip`, `quando` desc).

### 3.3 A fotografia da sessão

É o que o BFF usa para decidir, sem perguntar ao core a cada pedido. Formato (proposta de contrato, 4.6):

```json
{
  "tipoAcesso": "operador",
  "permissoes": [
    { "area": "transacional", "caixas": ["visualizar", "incluir"] },
    { "area": "extrato", "caixas": ["visualizar"] }
  ],
  "alcadaCentavos": 5000000,
  "versaoAcesso": 7
}
```

- Lida **do core** ao escolher a conta (login com uma conta só, ou `PUT /api/sessao/conta`). Não muda depois disso, mesmo que o Master mude a matriz: vale no próximo login (Q14.10, RN-18).
- Trocar de conta lê a fotografia **da conta nova**, na hora (RN-11). Não é "mudança de permissão": é outra conta.
- Para o urgente: "Encerrar todas as sessões" (X8) encerra as sessões e a pessoa entra de novo com a fotografia nova.

### 3.4 Caches em memória do BFF

| Cache                        | Chave                                  | Validade | Limpa quando                                                 |
| ---------------------------- | -------------------------------------- | -------- | ------------------------------------------------------------ |
| Parceiro por endereço        | `host` normalizado (web) ou `id` (app) | 60 s     | o core responde `404 parceiro_indisponivel` em qualquer rota |
| Endereço desconhecido        | `host` normalizado                     | 10 s     | vence                                                        |
| Configuração do parceiro     | `parceiro_id`                          | 30 s     | vence (mesma validade do core, SDD-00, 8)                    |
| Marca do parceiro (do CMS)   | `parceiro_id` + `marca_id`             | 60 s     | vence                                                        |
| Sessão (segredo → sessão)    | `segredo_hash`                         | 10 s     | o próprio BFF troca a conta, sai ou encerra sessões          |
| Lista de contas da pessoa    | **não guarda**                         | —        | —                                                            |
| Saldo, extrato, comprovantes | **não guarda**                         | —        | —                                                            |

- Toda chave de cache tem o parceiro (ou o host, que leva a ele): nada de um parceiro serve outro (ADR-001, R13).
- Limite de 10.000 entradas por cache; ao passar, sai a mais antiga.
- Com mais de uma instância do BFF, cada uma tem o seu cache; por isso as validades são curtas. O pior caso de "encerrar sessões" é 10 s (D-B03).

### 3.5 Contadores de tentativa (em memória)

| Contador                  | Limite                         | Resposta quando passa                                             |
| ------------------------- | ------------------------------ | ----------------------------------------------------------------- |
| Login por IP              | 20 pedidos de login por minuto | `429 muitas_tentativas`, `Retry-After: 60`                        |
| Login por (parceiro, CPF) | 5 senhas erradas em 15 minutos | `429 muitas_tentativas`, `Retry-After` até o fim da janela        |
| Token por desafio         | 3 códigos errados              | o desafio é invalidado; `401 credenciais_invalidas`; volta ao CPF |

O contador por CPF usa o mesmo HMAC da 3.2, nunca o CPF aberto. O bloqueio **definitivo** da credencial (muitas senhas erradas seguidas, em qualquer canal) é regra da identidade, no core (SDD-01, D-B09); o contador do BFF é a primeira barreira, barata.

### 3.6 Dinheiro no BFF

- O core fala **centavos inteiros** (SDD-00, R-01). As telas de hoje falam **reais** em `number` (`contaBancariaSchema.saldo`, `lancamentoSchema.valor`, `confirmarTransferenciaSchema.valor`).
- **Saída** (centavos → reais): só divide por 100 na hora de montar a resposta da tela (`emReais` de hoje). Somas (entradas e saídas do extrato) são feitas **em centavos** e divididas no fim, como `extrato.ts` já faz.
- **Entrada** (reais → centavos): só pela função `centavos()` de hoje (`apps/bff/src/transferencia.ts`), que recusa valor com mais de duas casas ou fora do inteiro seguro (`400 validacao`). Nunca `Math.round` calado.
- O BFF nunca compara saldo para decidir: quem diz "saldo insuficiente" é o core.

---

## 4. API

### 4.1 Convenções do BFF

- **Prefixo:** `/api`. O IB web chega pelo proxy da mesma origem (hoje `scripts/servir-apps.mjs`, que preserva o `Host`); o app chega pela URL pública do BFF (`EXPO_PUBLIC_BFF_URL`).
- **Formato:** JSON UTF-8; corpo até 16 KB; `Content-Type: application/json` obrigatório em corpo não vazio (como hoje).
- **Resposta:** `Cache-Control: no-store` em tudo, **menos** `GET /api/parceiro` (`private, max-age=60` e `Vary: Host, X-Parceiro, X-Canal`).
- **Cabeçalhos de entrada:**

| Cabeçalho         | Canal | Obrigatório                     | Uso                                                  |
| ----------------- | ----- | ------------------------------- | ---------------------------------------------------- |
| `Host`            | web   | sempre                          | resolve o parceiro (4.2.1)                           |
| `Cookie`          | web   | rotas com sessão                | `__Host-ib_sessao` (ou `ib_desafio` durante o login) |
| `Origin`          | web   | toda escrita                    | conferência 4 de 2.4                                 |
| `X-Canal`         | app   | sempre (`app`)                  | escolhe o canal (1.4)                                |
| `X-Parceiro`      | app   | sempre                          | ID do parceiro gravado no build (Q14.12)             |
| `Authorization`   | app   | rotas com sessão                | `Bearer <identificador da sessão ou do desafio>`     |
| `Idempotency-Key` | ambos | toda escrita de dinheiro (B-26) | repassado ao core sem trocar                         |
| `X-Requisicao`    | ambos | não                             | correlação; o BFF gera se faltar e repassa ao core   |

- **Cabeçalhos de saída:** `X-Requisicao` sempre; `Retry-After` em `429` e `503`.
- **Web com `Authorization`, ou app com cookie de sessão:** `400 validacao` (um pedido usa um transporte só).

### 4.2 Rotas do BFF

"Pedido" e "Resposta" citam schemas que já existem em `packages/contratos` ou propostas da 4.6 (marcadas **proposta**).

| Método e rota                              | Pedido                                     | Resposta 2xx                                                                  | Erros (seção 7)                                                    | Hoje                                      |
| ------------------------------------------ | ------------------------------------------ | ----------------------------------------------------------------------------- | ------------------------------------------------------------------ | ----------------------------------------- |
| `GET /api/parceiro`                        | —                                          | `200` proposta `parceiroPublicoSchema`                                        | 404 `parceiro_indisponivel`, 502                                   | não existe (marca vem do CMS direto)      |
| `POST /api/sessao/login`                   | proposta `entrarSchema` (`cpf`, `senha`)   | `200` proposta `etapaLoginSchema` (`{ etapa: 'token' }`)                      | 400, 401 `credenciais_invalidas`, 404 `parceiro_indisponivel`, 429 | não existe (login simulado no front)      |
| `POST /api/sessao/token`                   | proposta `confirmarTokenSchema` (`codigo`) | `200` proposta `sessaoSchema`                                                 | 400, 401 `credenciais_invalidas`, 429                              | não existe                                |
| `GET /api/sessao`                          | —                                          | `200` proposta `sessaoSchema`                                                 | 401 `sessao_encerrada`                                             | não existe                                |
| `DELETE /api/sessao`                       | —                                          | `204`                                                                         | —                                                                  | não existe                                |
| `GET /api/contas`                          | `listarContasSchema` (`{}`)                | `200` `listaContasSchema`                                                     | 401, 502                                                           | existe, com sessão fixa                   |
| `PUT /api/sessao/conta`                    | `contaSchema` (`{ conta }`)                | `200` proposta `sessaoSchema`                                                 | 400, 401, 404 `nao-encontrado`                                     | não existe (`ContasServico.trocar` prevê) |
| `GET /api/contas/{conta}`                  | caminho: `contaSchema`                     | `200` `contaBancariaSchema`                                                   | 401, 404, 409 `conta_trocada`, 502                                 | existe                                    |
| `GET /api/contas/{conta}/inicio`           | caminho: `contaSchema`                     | `200` proposta `inicioSchema`                                                 | 401, 404, 409, 502                                                 | não existe                                |
| `GET /api/contas/{conta}/saldo`            | caminho: `contaSchema`                     | `200` `saldoSchema`                                                           | 401, 403, 404, 409, 502                                            | existe                                    |
| `GET /api/contas/{conta}/lancamentos`      | consulta: `listarLancamentosSchema`        | `200` `paginaLancamentosSchema`                                               | 400, 401, 403, 404, 409, 502                                       | existe                                    |
| `GET /api/contas/{conta}/lancamentos/{id}` | caminho: `obterLancamentoSchema`           | `200` `lancamentoSchema`                                                      | 401, 403, 404, 409, 502                                            | existe                                    |
| `POST /api/contas/{conta}/transferencias`  | `confirmarTransferenciaSchema`             | `200` `resultadoTransferenciaSchema`; `501` se TED ou agendada (até o SDD-04) | 400, 401, 403, 404, 409, 422 `limite`, 502, 503                    | existe (só TEF imediata)                  |

Rota fora desta tabela (e da 4.5, quando cada SDD entrar): `404 nao-encontrado`. Hoje o BFF responde `501 nao_implementado` para rota que não conhece e o IB cai no simulado; isso continua **só** para as rotas listadas em 4.5 que ainda não têm core (B-06).

#### 4.2.1 `GET /api/parceiro`

Web:

1. Normaliza o `Host`: minúsculas, sem porta, sem ponto final.
2. Confere o sufixo contra `BFF_DOMINIOS` (lista separada por vírgula; dev: `.localhost`; demo: o subdomínio coringa da Sinergia). Fora da lista: indisponível.
3. Pega o primeiro rótulo (`aurora` em `aurora.localhost`). Reservado (`www`, `api`, `cms`, `retaguarda`, `admin`, `app`, `static`, `assets`, `status`; RN-04, lista final no SDD-01): indisponível, **sem chamar o core**.
4. Pergunta ao core o parceiro desse endereço (4.3). O core devolve `404 parceiro_indisponivel` para desconhecido e suspenso (SDD-00, R-22).
5. Confere `canais` da configuração: sem `web`, indisponível.
6. Pega a marca no CMS e responde.

App: igual, mas o passo 1 a 4 é "pergunta ao core o parceiro com o id de `X-Parceiro`" e o passo 5 confere `app`.

`X-Forwarded-Host` só é lido com `BFF_CONFIAR_PROXY=1` (quando houver proxy na frente, D-10 do SDD-00). Sem isso, é ignorado.

Corpo de sucesso (proposta `parceiroPublicoSchema`): `{ parceiro: { nome }, marca: <o que o CMS devolve hoje> }`. **Não** devolve o `id` do parceiro, CNPJ nem situação.

Corpo de indisponível: `{ "erro": "parceiro_indisponivel", "mensagem": "Endereço indisponível." }`, **idêntico** para desconhecido, reservado, suspenso e canal desligado (RN-07, H14.5.b).

#### 4.2.2 Login: `POST /api/sessao/login` e `POST /api/sessao/token`

```
Front                          BFF                                  Core (SDD-01)
CPF (confere formato no front)
senha (teclado virtual) ─────▶ POST /api/sessao/login {cpf, senha}
                               1. parceiro (2.4, passo 1)
                               2. limites (3.5)
                               3. ─────────────────────────────────▶ POST /core/v1/autenticacao/senha
                                                                     {cpf, senha} + X-Parceiro, X-Canal
                               ◀──────────────────── 201 {desafio, segredo} ou 401 credenciais_invalidas
                               4. web: Set-Cookie ib_desafio
                                  app: devolve o segredo no corpo
◀──────────────────────────── 200 {etapa: 'token'} (app: + desafio)
token ───────────────────────▶ POST /api/sessao/token {codigo}
                               5. ─────────────────────────────────▶ POST /core/v1/autenticacao/token
                                                                     {desafio, codigo}
                               ◀──────────── 201 {sessao, segredo, contas} ou 401
                               6. web: apaga ib_desafio, Set-Cookie __Host-ib_sessao (segredo novo)
                                  app: devolve o segredo novo no corpo
                               7. uma conta só: escolhe sozinho (RN-09)
◀──────────────────────────── 200 sessaoSchema
```

- O CPF **não** vai sozinho ao servidor: o passo do CPF é só no front (formato). Mandar CPF e senha juntos evita que alguém descubra quem é cliente testando CPFs (R10 da ADR-001).
- **Qualquer** falha de senha (CPF inexistente, senha errada, pessoa sem vínculo ativo **neste** parceiro, credencial bloqueada) responde o mesmo `401 credenciais_invalidas` com o mesmo corpo e tempo parecido (o core sempre calcula o hash da senha, mesmo sem pessoa; SDD-01).
- O segredo da sessão é **novo** no passo 6 (contra fixação de sessão); o do desafio morre.
- **Corpo para o app** (proposta): `etapaLoginSchema` ganha `desafio` (string opaca) só quando `canal = app`; `sessaoSchema` ganha `segredo` só quando `canal = app`. No web, os segredos vão só no cookie e nunca no corpo.

Cookie web:

| Cookie             | Atributos                                                                     | Validade                                                                    |
| ------------------ | ----------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| `ib_desafio`       | `HttpOnly; Secure; SameSite=Strict; Path=/api/sessao` (sem `Domain`)          | 5 min                                                                       |
| `__Host-ib_sessao` | `HttpOnly; Secure; SameSite=Lax; Path=/` (sem `Domain`, exigido pelo prefixo) | sem `Max-Age` (cookie de sessão do navegador); o servidor manda na validade |

Em desenvolvimento (`BFF_AMBIENTE=dev`, `http://*.localhost`), os nomes são `ib_desafio` e `ib_sessao`, sem `Secure` e sem o prefixo `__Host-`. Fora de `dev`, o BFF recusa iniciar sem HTTPS na frente (`BFF_CONFIAR_PROXY=1`) ou com `BFF_AMBIENTE=dev`.

#### 4.2.3 `GET /api/sessao` e `PUT /api/sessao/conta`

`sessaoSchema` (proposta, 4.6):

```json
{
  "pessoa": { "nome": "Ana Souza", "cpfMascarado": "***.456.789-**" },
  "conta": {
    "id": "atlas",
    "razaoSocial": "Atlas Comércio",
    "agencia": "0001",
    "conta": "12345-6"
  },
  "contasDisponiveis": 3,
  "tipoAcesso": "operador",
  "permissoes": [{ "area": "extrato", "caixas": ["visualizar"] }],
  "alcadaCentavos": 0,
  "menu": {
    "lateral": [{ "id": "inicio" }, { "id": "extrato" }, { "id": "ajuda" }],
    "avatar": [
      { "id": "perfil" },
      { "id": "dados-cadastrais" },
      { "id": "contato-master" },
      { "id": "sair" }
    ],
    "home": [{ "id": "extrato" }]
  },
  "contatoMaster": [{ "nome": "Bruno Lima", "email": "bruno@atlas.example" }],
  "expiraPorInatividadeEm": "2026-12-18T22:40:00Z"
}
```

- Sem conta escolhida: `conta`, `tipoAcesso`, `permissoes`, `alcadaCentavos`, `menu` e `contatoMaster` vêm `null`.
- `PUT /api/sessao/conta`: confere no core que existe vínculo **ativo** da pessoa nessa conta, **neste** parceiro, com empresa ativa; lê a fotografia; grava na sessão; responde a sessão nova. Conta sem vínculo, de outro parceiro, bloqueada ou de empresa suspensa: `404 nao-encontrado`, igual ao de conta inventada.
- O `sessionStorage` do IB (`ib:session`, `packages/contratos/src/sessao.ts`) passa a ser só uma cópia para desenhar; nunca decide.

#### 4.2.4 `GET /api/contas`

Lista as contas **disponíveis** da pessoa no parceiro da sessão: vínculo ativo, conta ativa, empresa ativa (RN-08, RN-12, Q14.11). Conta bloqueada ou de empresa suspensa **não aparece** (ADR-001, R9). Se nenhuma sobra, `itens: []` e o front mostra o aviso do design (D-B08).

O campo `saldo` de `contaBancariaSchema` hoje é obrigatório. Para quem não pode ver o saldo da conta (D-08 do SDD-00, Q14.14), a proposta é `saldo` virar `number | null` (4.6). Devolver `0` no lugar de `null` mentiria para a tela; por isso o corte do saldo (etapa B4, seção 10) só entra **depois** da mudança do contrato. Até lá, o saldo sai para todos, como hoje.

### 4.3 O que o BFF manda ao core

Toda chamada leva (SDD-00, 4.1):

| Cabeçalho         | Valor                                                                                           |
| ----------------- | ----------------------------------------------------------------------------------------------- |
| `Authorization`   | `Bearer ${CORE_TOKEN_BFF}`                                                                      |
| `X-Parceiro`      | o parceiro resolvido (nunca o que o cliente mandou sem conferir)                                |
| `X-Canal`         | o `canal` da sessão (ou do pedido, antes do login)                                              |
| `X-Ator`          | `vinculo:<vinculo_id>` com conta escolhida; `pessoa:<pessoa_id>` sem conta (proposta ao SDD-01) |
| `X-Sessao`        | `sessao.id` (proposta ao SDD-01 e SDD-02; ver B-12)                                             |
| `X-Requisicao`    | o mesmo da entrada                                                                              |
| `X-Ip-Origem`     | IP do cliente (só do socket, ou de `X-Forwarded-For` com `BFF_CONFIAR_PROXY=1`)                 |
| `Idempotency-Key` | o do front, sem trocar (escritas)                                                               |

Tempo limite: 5 s por chamada (como hoje). `redirect: 'error'` (como hoje). Toda resposta do core é validada com o schema do contrato antes de usar; se não passa, `502 indisponivel` (como hoje, `contaCoreSchema.parse`).

Rotas do core que o BFF usa, por SDD:

| Rota do core                                                | De qual SDD | Hoje                                | Para quê                                                                        |
| ----------------------------------------------------------- | ----------- | ----------------------------------- | ------------------------------------------------------------------------------- |
| `GET /core/v1/contas/{conta}`                               | SDD-00      | `GET /core/contas/{id}`             | dados e saldo da conta                                                          |
| `GET /core/v1/contas/{conta}/lancamentos?de&ate`            | SDD-00      | `GET /core/contas/{id}/lancamentos` | extrato                                                                         |
| `POST /core/v1/transferencias`                              | SDD-00      | `POST /core/transferencias`         | TEF                                                                             |
| `GET /core/v1/parceiros/por-endereco?host=`                 | SDD-01      | não existe                          | parceiro do web, com configuração e `marcaId`                                   |
| `GET /core/v1/parceiros/{id}/publico`                       | SDD-01      | não existe                          | parceiro do app, idem                                                           |
| `POST /core/v1/autenticacao/senha`                          | SDD-01      | não existe                          | passo 1 do login                                                                |
| `POST /core/v1/autenticacao/token`                          | SDD-01      | não existe                          | passo 2 do login; cria a sessão                                                 |
| `GET /core/v1/sessoes/atual`                                | SDD-01      | não existe                          | sessão pelo segredo (`Authorization` do cliente vai em `X-Sessao-Segredo-Hash`) |
| `PUT /core/v1/sessoes/{id}/conta`                           | SDD-01/02   | não existe                          | escolher conta e gravar a fotografia                                            |
| `POST /core/v1/sessoes/{id}/encerrar`                       | SDD-01      | não existe                          | sair                                                                            |
| `PATCH /core/v1/sessoes/{id}/uso`                           | SDD-01      | não existe                          | `ultimo_uso_em` (no máximo 1 por minuto)                                        |
| `GET /core/v1/pessoas/{pessoa}/contas`                      | SDD-01      | não existe                          | contas disponíveis no parceiro                                                  |
| `GET /core/v1/vinculos/{vinculo}/contato-master`            | SDD-02      | não existe                          | contato do Master (X7)                                                          |
| `POST /core/v1/eventos-seguranca`                           | SDD-02      | não existe                          | registrar a recusa do BFF (RN-39)                                               |
| `GET /core/v1/contas/{conta}/lancamentos?...&cursor&limite` | SDD-03      | não existe                          | filtros e paginação no core                                                     |
| `GET /core/v1/contas/{conta}/lancamentos/{id}`              | SDD-03      | não existe                          | detalhe sem buscar a lista inteira                                              |
| `GET /core/v1/contas?agencia&numero`                        | SDD-04      | não existe                          | destino da TEF fora das contas da sessão                                        |

A sessão vem do core porque o "Encerrar todas as sessões" nasce na retaguarda (X8) e a suspensão do parceiro derruba todas (Q14.11): os dois acontecem fora do BFF. O BFF guarda a sessão por até 10 s (3.4).

### 4.4 Agregação por tela

O BFF junta, numa resposta, o que a tela precisa. Chamadas independentes vão **em paralelo**, no máximo 5 ao mesmo tempo por pedido; a mesma chamada ao core feita duas vezes no mesmo pedido é feita uma vez só (memória do pedido, descartada ao responder).

| Tela (web e app)          | Rota do BFF                                | Chamadas ao core (hoje → com os SDDs)                                                                                                                                                                          |
| ------------------------- | ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Login: marca              | `GET /api/parceiro`                        | parceiro por endereço + marca no CMS                                                                                                                                                                           |
| Login: senha e token      | `POST /api/sessao/login`, `/token`         | autenticação (SDD-01)                                                                                                                                                                                          |
| Escolha de conta          | `GET /api/contas`                          | hoje: N × `GET /contas/{id}`. SDD-01: `GET /pessoas/{p}/contas` (uma chamada, já com titular e CNPJ)                                                                                                           |
| Topo da tela              | `GET /api/sessao`                          | só a sessão (cache)                                                                                                                                                                                            |
| Início (Home)             | `GET /api/contas/{conta}/inicio`           | `GET /contas/{c}` ‖ `GET /contas/{c}/lancamentos` (últimos 30 dias, BFF corta 5; SDD-03: `limite=5`)                                                                                                           |
| Extrato                   | `GET /api/contas/{conta}/lancamentos`      | hoje: lista do período e o BFF filtra e pagina. SDD-03: o core filtra e pagina                                                                                                                                 |
| Comprovante de lançamento | `GET /api/contas/{conta}/lancamentos/{id}` | hoje: lista inteira e busca. SDD-03: `GET /contas/{c}/lancamentos/{id}`                                                                                                                                        |
| Transferir (TEF)          | `POST /api/contas/{conta}/transferencias`  | hoje: N × `GET /contas` + `POST /transferencias` + lista do extrato. SDD-00 F1: o comprovante traz a operação com os lançamentos, e a lista do extrato sai. SDD-04: `GET /contas?agencia&numero` em vez de N × |
| Multicontas (consolidado) | (SDD-03)                                   | `GET /pessoas/{p}/contas` + saldo de cada uma em que a pessoa pode ver o extrato                                                                                                                               |

`inicioSchema` (proposta): `{ conta: contaBancariaSchema, saldo: number | null, ultimos: lancamentoSchema[] | null }`. `saldo` e `ultimos` vêm `null` sem `extrato` › `visualizar`. O app troca as duas chamadas que faz hoje (`entrar` + `movimentos(resumo)`) por esta.

### 4.5 O que entra a cada SDD do core

| SDD do core | O que o BFF ganha                                                                                                                | Rotas novas no BFF                                                                                                     |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| **SDD-00**  | `/core/v1`, tokens e cabeçalhos (F4), formato de erro novo, `201` nas escritas, comprovante com a operação                       | nenhuma; `traduzirErro()` ganha os códigos novos                                                                       |
| **SDD-01**  | parceiro por domínio e por id, login por CPF, sessões no core, contas da pessoa, empresa (CNPJ e categoria saem de `sessoes.ts`) | `/api/parceiro`, `/api/sessao/*`, `PUT /api/sessao/conta`                                                              |
| **SDD-02**  | fotografia de permissões, contato do Master, eventos de segurança, segunda trava nas escritas                                    | menu em `/api/sessao`; Gestão de acessos (`/api/contas/{c}/usuarios...`, contrato `AcessosServico` sem `executadoPor`) |
| **SDD-03**  | estados da conta, filtros e paginação no core, detalhe de lançamento, regra do saldo visível                                     | `/api/contas/{c}/inicio` completo; Multicontas (`/api/multicontas`, sem `usuario` no contrato)                         |
| **SDD-04**  | TED, agendamento, alçada e Aprovações; destino por agência e número                                                              | TED e agendada saem do `501`; `/api/contas/{c}/aprovacoes...`; favorecidos, pagamentos, lotes, DDA                     |
| **SDD-05**  | Pix                                                                                                                              | `/api/contas/{c}/pix/...` (painel, pagar, agendar, cobrar, chaves, devolver)                                           |
| Cobrança    | boletos, links, pagadores                                                                                                        | `/api/contas/{c}/cobranca/...`, com Emissão e Gestão conferidas pelo **tipo de ação** (matriz, seção 6)                |

Cada rota nova entra na tabela de rotas com a linha e a caixa da seção 6 da matriz. Enquanto a rota não existe no BFF, o IB continua no simulado (`escolherImplementacao` em `apps/ib/src/servicos/index.ts`).

### 4.6 Propostas de contrato (não editar o pacote neste cartão)

Arquivo novo proposto: `packages/contratos/src/sessao-bff.ts`. Formato aproximado:

```ts
export const canalSchema = z.enum(['web', 'app'])
export const areaSchema = z.enum([
  'transacional',
  'extrato',
  'limites',
  'cobranca.emissao',
  'cobranca.gestao',
  'tarifas',
]) // dono final: SDD-02
export const caixaSchema = z.enum(['visualizar', 'incluir', 'alterar', 'aprovar'])

export const parceiroPublicoSchema = z.object({
  parceiro: z.object({ nome: textoSchema }),
  marca: marcaSalvaSchema, // packages/contratos/src/marcas.ts
})

export const entrarSchema = z.strictObject({
  cpf: z.string().refine(isValidCpf), // packages/contratos/src/cpf.ts
  senha: z.string().regex(/^\d{8}$/), // regrasDaSenha: 8 dígitos
})
export const etapaLoginSchema = z.object({
  etapa: z.literal('token'),
  desafio: z.string().min(43).optional(), // só no app
})
export const confirmarTokenSchema = z.strictObject({ codigo: z.string().regex(/^\d{6}$/) })

export const itemMenuSchema = z.object({
  id: identificadorSchema,
  modo: z.enum(['emissao']).optional(),
})
export const sessaoSchema = z.object({
  pessoa: z.object({ nome: textoSchema, cpfMascarado: perfilSchema.shape.cpfMascarado }),
  conta: contaBancariaSchema.omit({ saldo: true }).nullable(),
  contasDisponiveis: z.int().nonnegative(),
  tipoAcesso: z.enum(['master', 'operador']).nullable(),
  permissoes: z.array(z.object({ area: areaSchema, caixas: z.array(caixaSchema) })).nullable(),
  alcadaCentavos: centavosSchema.nonnegative().nullable(), // core-fundacao.ts (SDD-00)
  menu: z
    .object({
      lateral: z.array(itemMenuSchema),
      avatar: z.array(itemMenuSchema),
      home: z.array(itemMenuSchema),
    })
    .nullable(),
  contatoMaster: z.array(z.object({ nome: textoSchema, email: z.email() })).nullable(),
  expiraPorInatividadeEm: z.iso.datetime(),
  segredo: z.string().min(43).optional(), // só no app, só na resposta do token
})

export const inicioSchema = z.object({
  conta: contaBancariaSchema,
  saldo: z.number().nullable(),
  ultimos: z.array(lancamentoSchema).max(5).nullable(),
})

export const codigoErroBffSchema = z.enum([
  // os cinco primeiros são os que o IB já consome: lista fechada, sem código novo (SDD-00 7.3)
  'validacao',
  'nao-encontrado',
  'nao-autorizado', // legado: sai quando o IB parar de esperar (B5)
  'limite',
  'indisponivel',
  'sessao_encerrada',
  'credenciais_invalidas',
  'sem_permissao',
  'conta_trocada',
  'parceiro_indisponivel',
  'muitas_tentativas',
  'tente_novamente',
  'idempotencia_ausente', // 19/12
])
export const erroBffSchema = z.object({
  erro: codigoErroBffSchema,
  mensagem: z.string(),
  requisicao: identificadorSchema,
})

/** Função pura, a mesma no BFF, no IB e no app (o catálogo final é do SDD-02). */
export function pode(sessao: Sessao, area: Area, caixa: Caixa): boolean
/** Menu a partir da fotografia e dos produtos do parceiro (tabelas da 2.5). */
export function montarMenu(fotografia: Fotografia, produtos: Produto[]): Menu
```

`pode()` e `montarMenu()` ficam no contrato, e não no BFF, para o web e o app poderem usar a mesma regra para esconder botões (RN-33) sem chamar o servidor.

Mudanças propostas em schemas que **já existem**:

| Schema                                                            | Mudança                                       | Quebra?                                                                                                                                                  |
| ----------------------------------------------------------------- | --------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `contaBancariaSchema.saldo`                                       | `z.number()` → `z.number().nullable()`        | **sim** para quem lê `saldo` como número (IB: topo, Multicontas; app: Início). Plano: o front trata `null` ("—") antes de o BFF mandar `null` (etapa B4) |
| `listarContasSchema` e `ContasServico.trocar`                     | nenhuma: `PUT /sessao/conta` já está previsto | não                                                                                                                                                      |
| `usuarioSchema`, `executorSchema`, `listarUsuariosSchema.usuario` | marcados como obsoletos; o BFF ignora (B-11)  | não (some quando o SDD-02 entrar)                                                                                                                        |
| `DemoSession` (`sessao.ts`)                                       | vira cópia de `sessaoSchema` no navegador     | não; o IB troca a leitura na etapa B3                                                                                                                    |
| `falhaSchema` do IB (`apps/ib/src/servicos/api/bff.ts`)           | passa a usar `erroBffSchema`                  | não, se o IB mudar **antes** do BFF mandar código novo (etapa B1)                                                                                        |

---

## 5. Regras e invariantes

**Canal e parceiro**

- **B-01.** O parceiro de todo pedido vem **só** do `Host` (web) ou do `X-Parceiro` (app). Nunca do corpo, da consulta, nem de cookie (RN-06).
- **B-02.** Nenhuma regra muda por canal, além de 1.4. Mesmo pedido, mesma sessão, mesmo resultado no web e no app (RN-14, RN-21, H14.12.c).
- **B-03.** Endereço desconhecido, reservado, parceiro suspenso e canal desligado dão a **mesma** resposta (`404 parceiro_indisponivel`, mesmo corpo), sem marca e sem lista de parceiros (RN-07).
- **B-04.** A sessão está presa ao parceiro e ao canal em que nasceu. Pedido com sessão de outro parceiro ou de outro canal: `401 sessao_encerrada`, como se não houvesse sessão (ADR-001, R2).

**Rotas e permissão**

- **B-05.** Toda rota do BFF está declarada numa tabela única (`rotasBff`): método, caminho, se exige sessão, se exige conta, linha e caixa (ou `minimo`, `master`, `sessao`, `publico`), produto do parceiro, schema do pedido e da resposta, se é escrita. Rota fora da tabela: `404`. Um teste lista as rotas do servidor e falha se alguma não estiver na tabela.
- **B-06.** `501 nao_implementado` existe só para rotas da tabela marcadas `simulada: true` (as que ainda não têm core). Nenhuma rota de leitura ou escrita com core responde `501`.
- **B-07.** A permissão é conferida **antes** de chamar o core. Pedido recusado não chama o core (a não ser para gravar o evento de segurança) e não devolve dado da área (RN-39).
- **B-08.** A decisão usa a fotografia da sessão (3.3), lida ao escolher a conta. Mudança de matriz, tipo, alçada ou bloqueio vale no próximo login (Q14.10, RN-18).
- **B-09.** Rota de leitura pede `visualizar`; rota que cria, altera, exclui, paga, transfere ou emite pede `incluir` (ou `alterar`, em Limites); aprovar e reprovar pedem `aprovar` (RN-39).
- **B-10.** Funcionalidade fora da matriz é só do Master (RN-40). Itens do mínimo valem para todos com conta ativa (Q14.8).
- **B-11.** A identidade vem **só** da sessão. O BFF descarta `executadoPor`, `usuario` e `perfil` do corpo e da consulta antes de validar, e nunca os repassa ao core (ADR-001, R5; SDD-00, R-18).
- **B-12.** Toda chamada ao core leva o ator da sessão e o id da sessão (4.3). Proposta ao SDD-02: o core reconfere as escritas contra a **fotografia da mesma sessão**, e não contra a permissão atual do vínculo, para a segunda trava não contradizer a Q14.10 (D-B04).

**Sessão**

- **B-13.** O identificador de sessão é aleatório, com 32 bytes (`randomBytes(32)`, em base64url), e só o SHA-256 dele é gravado (3.2). Ele nunca aparece em log, URL, corpo de erro, nem no corpo de resposta do web.
- **B-14.** O identificador muda no login (passo do token). Na troca de conta ele **não** muda (D-B12): não há ganho de privilégio de anônimo para autenticado, e trocar o segredo do app no meio do uso cria corrida entre telas.
- **B-15.** Sessão vence por inatividade e por tempo absoluto (D-B01). Vencida, responde `401 sessao_encerrada`. Os tempos são os mesmos nos dois canais.
- **B-16.** No web, toda escrita (`POST`, `PUT`, `PATCH`, `DELETE`) exige `Origin` igual a `https://{Host}` (em `dev`, `http://{Host}`) e `Content-Type: application/json`. Com `SameSite=Lax`, isso barra formulário e `fetch` de outro site (CSRF).
- **B-17.** "Sair" encerra a sessão no core e apaga o cookie (web) ou o segredo guardado (app). Pedido de saída sem sessão responde `204` igual.
- **B-18.** Uma conta ativa por sessão. Pedido para outra conta da mesma pessoa: `409 conta_trocada` (o front recarrega a sessão). Conta que não é da pessoa ou é de outro parceiro: `404 nao-encontrado`, mesmo corpo de conta inventada (RN-05, H14.3.b).
- **B-19.** A lista de contas e a escolha só mostram contas com vínculo ativo, conta ativa e empresa ativa, **do parceiro da sessão** (RN-08, RN-12, RN-28, Q14.11).
- **B-20.** Uma conta disponível só: o BFF escolhe sozinho ao passar o token (RN-09).

**Dados e dinheiro**

- **B-21.** O extrato pede `extrato` › `visualizar`. Quem só tem `transacional` › `visualizar` (painel de Transferências e pagamentos mostra as saídas) recebe o extrato **filtrado** pelo BFF nos canais `Pix`, `TED`, `TEF`, `Boleto`, `Convênio`, sem saldo (matriz, seção 6; D-B07).
- **B-22.** Centavos → reais só na montagem da resposta; reais → centavos só por `centavos()` (3.6).
- **B-23.** O BFF valida **toda** resposta do core com o schema do contrato. Resposta fora do schema, ou lançamento de outra conta na lista, vira `502 indisponivel` e log `erro` (como hoje em `clienteCore.ts`).
- **B-24.** O BFF não guarda saldo, extrato nem comprovante em cache (3.4). `Cache-Control: no-store` em tudo que tem dado de conta.
- **B-25.** A partir da etapa B4, o saldo de uma conta só sai para quem pode vê-lo naquela conta (D-08 do SDD-00 enquanto a Q14.14 não fecha: Master ou `extrato` › `visualizar`); os outros recebem `saldo: null`.

**Escritas**

- **B-26.** Toda escrita leva uma chave de idempotência gerada **pela tela**, uma por intenção ("Confirmar"), e reenviada igual em toda nova tentativa (regra única do SDD-00 6.2; o core exige chave em **toda** escrita, não só nas de dinheiro). Na transferência, a chave é o `id` de `confirmarTransferenciaSchema` (como hoje); nas outras, o cabeçalho `Idempotency-Key`. O BFF repassa sem trocar; sem chave, `400 idempotencia_ausente` (alinhamento de 19/12).
- **B-27.** O BFF **nunca repete sozinho** uma escrita. Tempo esgotado ou `503` do core numa escrita: `503 tente_novamente`; o front repete com a **mesma** chave (SDD-00, 10.3).
- **B-28.** Ações sensíveis que pedem senha e token (RN-26) mandam senha e código junto do pedido; o BFF repassa ao core, que confere (SDD-01/02). O BFF não guarda nem registra os dois.

---

## 6. Concorrência e idempotência

### 6.1 O que o BFF trava

O BFF **não trava conta**: a trava é do core (SDD-00, 6.1). O BFF só garante que não cria corrida própria:

| Situação                                                       | Como o BFF trata                                                                                                                                        |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dois "Confirmar" iguais (clique duplo, rede lenta)             | mesma chave → o core devolve a mesma resposta (`Idempotent-Replayed: true`); o BFF repassa igual                                                        |
| Duas abas, uma troca de conta e a outra transfere              | a aba antiga manda a conta velha no caminho → `409 conta_trocada`; nada é gravado                                                                       |
| Dois `PUT /api/sessao/conta` ao mesmo tempo (duas abas)        | o core grava em ordem; vale o último; o cache de sessão do BFF é limpo nos dois; a outra aba recebe `409` no próximo pedido                             |
| Token confirmado duas vezes (duplo clique no token)            | o desafio é de uso único (`consumido_em`); o segundo recebe `401 credenciais_invalidas`, e o front já tem a sessão do primeiro                          |
| Três códigos errados em paralelo                               | o core soma `erros_token` com `UPDATE ... SET erros_token = erros_token + 1 ... RETURNING`; ao chegar a 3, `consumido_em` é preenchido; vale para todos |
| Sessão encerrada na retaguarda enquanto um pedido está no meio | o pedido que já passou da conferência termina; os seguintes, em até 10 s, recebem `401`                                                                 |
| Transferência e "Encerrar todas as sessões" ao mesmo tempo     | se a conferência veio antes, a transferência termina (é uma operação legítima daquele instante); a trilha mostra as duas na ordem                       |

### 6.2 Chave de idempotência no BFF

- **Onde nasce:** no front, em UUID, ao abrir a confirmação. Hoje o IB já manda o `id` na transferência.
- **Escopo:** é o do core (`parceiro`, `escopo`, `chave`; SDD-00, 6.2). O BFF não guarda chaves.
- **Repetição do front:** com `503 tente_novamente` ou falha de rede, o front repete **a mesma** chave até 3 vezes, com espera de 1 s, 2 s e 4 s; depois mostra o erro. Com `409 validacao` ("Identificador já usado"), o front **não** repete: é outro pedido com a chave velha (defeito do front).
- **Leitura:** `GET` não leva chave. O BFF não repete leitura sozinho; o front repete se quiser.

### 6.3 Tempos limite

| Trecho                 | Limite | Ao passar                                                        |
| ---------------------- | ------ | ---------------------------------------------------------------- |
| Pedido inteiro no BFF  | 10 s   | `503 tente_novamente` (escrita) ou `502 indisponivel` (leitura)  |
| Cada chamada ao core   | 5 s    | idem                                                             |
| Chamada ao CMS (marca) | 3 s    | responde o parceiro com a marca do cache, se houver; senão `502` |

---

## 7. Erros

### 7.1 Formato

Todo erro do BFF tem o corpo `erroBffSchema` (4.6): `{ erro, mensagem, requisicao, campos? }` (`campos` em lista `[{ campo, problema }]` no `400 validacao`, regra comum dos BFFs no SDD-00 7.3). **Caixa (alinhamento de 19/12):** todo código novo é `snake_case`, como no core e nos outros BFFs; só os códigos que o IB já consome hoje (`validacao`, `nao-encontrado`, `nao-autorizado`, `limite`, `indisponivel`) ficam como estão na v1, numa lista fechada. A troca de `nao-encontrado` para `nao_encontrado` fica para um cartão do front-web junto com o BFF (muda o enum de `apps/ib/src/servicos/api/bff.ts` e as telas que comparam o código). Os nomes `erro` e `mensagem` são os de hoje (`apps/bff/src/servidor.ts`), então o IB atual continua lendo. A mensagem é em português, segura para mostrar, e nunca traz SQL, pilha, nome de tabela, id de outro parceiro, CPF, nem o valor recebido.

### 7.2 Catálogo do BFF

| HTTP | `erro`                  | Mensagem                                                                 | Quando                                                                  | O que o front faz                                     |
| ---- | ----------------------- | ------------------------------------------------------------------------ | ----------------------------------------------------------------------- | ----------------------------------------------------- |
| 400  | `validacao`             | Confira os dados enviados.                                               | schema recusou; corpo grande; tipo de conteúdo errado; dois transportes | mostra no formulário                                  |
| 400  | `idempotencia_ausente`  | Falta a chave de idempotência.                                           | escrita sem chave (B-26; defeito da tela)                               | erro genérico; não repete                             |
| 401  | `credenciais_invalidas` | CPF, senha ou token não conferem.                                        | qualquer falha de login (4.2.2)                                         | fica no login                                         |
| 401  | `sessao_encerrada`      | Sua sessão terminou. Entre de novo.                                      | sem sessão, vencida, encerrada, de outro parceiro ou canal              | vai para o login do mesmo endereço                    |
| 403  | `sem_permissao`         | Você não tem permissão para esta operação.                               | 2.4, passos 4, 5 e 6                                                    | tela de acesso negado (H14.11.b), com volta ao Início |
| 404  | `nao-encontrado`        | Não encontrado.                                                          | rota fora da tabela; conta, lançamento ou recurso que não é da sessão   | aviso; não diz se existe                              |
| 404  | `parceiro_indisponivel` | Endereço indisponível.                                                   | B-03                                                                    | página neutra, sem marca (RN-07)                      |
| 409  | `conta_trocada`         | Você trocou de conta em outra janela. Vamos recarregar.                  | B-18                                                                    | recarrega `/api/sessao` e a tela                      |
| 409  | `validacao`             | Identificador já usado em outra transferência.                           | core `chave_em_uso` (hoje)                                              | mostra o erro; não repete                             |
| 422  | `limite`                | Saldo insuficiente. / Saldo acima do limite. / Valor acima do permitido. | core `saldo_insuficiente`, `saldo_invalido`, `valor_acima_do_limite`    | mostra o erro                                         |
| 429  | `muitas_tentativas`     | Muitas tentativas. Aguarde alguns minutos.                               | 3.5                                                                     | bloqueia o botão até o `Retry-After`                  |
| 501  | `nao_implementado`      | —                                                                        | rota `simulada: true` (B-06); legado, sem `mensagem`                    | usa o simulado (como hoje)                            |
| 502  | `indisponivel`          | O serviço está indisponível no momento.                                  | core ou CMS fora, resposta fora do schema, erro inesperado              | aviso genérico                                        |
| 503  | `tente_novamente`       | Serviço ocupado. Tente de novo em instantes.                             | core `503 tente_novamente`; tempo esgotado em escrita                   | repete com a mesma chave (6.2)                        |

O `401`/`403` de hoje com `erro: 'nao-autorizado'` muda para `sessao_encerrada` e `sem_permissao` na etapa B5, depois de o IB aceitar os dois (etapa B1).

### 7.3 Do core para o BFF (`traduzirErro`)

| Core (SDD-00, 7.2)                                                                        | BFF                                                     |
| ----------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| `400 entrada_invalida`                                                                    | `400 validacao`                                         |
| `400 idempotencia_ausente`, `401 nao_autenticado`                                         | `502 indisponivel` + log `erro` (defeito do BFF)        |
| `403 sem_permissao`                                                                       | `403 sem_permissao` (a segunda trava recusou)           |
| `403 produto_indisponivel`                                                                | `403 sem_permissao`                                     |
| `404 conta_inexistente`, `operacao_inexistente`                                           | `404 nao-encontrado`                                    |
| `404 parceiro_indisponivel`                                                               | `404 parceiro_indisponivel` e limpa o cache do parceiro |
| `404 nao_encontrado`                                                                      | `502 indisponivel` + log `erro`                         |
| `409 chave_em_uso`                                                                        | `409 validacao` (hoje)                                  |
| `422 saldo_insuficiente`, `saldo_invalido`, `valor_acima_do_limite`, `conta_indisponivel` | `422 limite` com a mensagem de cada um                  |
| `500 erro_interno`, qualquer outro, rede, tempo em leitura                                | `502 indisponivel`                                      |
| `503 tente_novamente`, tempo em escrita                                                   | `503 tente_novamente`, `Retry-After` do core            |

---

## 8. Auditoria e log

### 8.1 Log técnico do BFF

- Uma linha JSON por pedido: `quando`, `nivel`, `requisicao`, `canal`, `parceiro` (id), `sessao` (id, nunca o segredo), `metodo`, `rota` (o padrão, sem ids: `/api/contas/:conta/lancamentos`), `status`, `ms`, `erro`, `core_ms`.
- **Nunca grava:** `Cookie`, `Authorization`, segredo de sessão ou desafio, CPF (nem com máscara), senha, código do token, corpo do pedido, corpo da resposta, `X-Parceiro` cru do app quando não resolve (vai só `parceiro: null`).
- Nível `erro` para todo `5xx` e para resposta do core fora do schema; `aviso` para `429` e `503`.
- Guardado por 30 dias (SDD-00, 9.1).

### 8.2 O que o BFF manda gravar na trilha do core

O BFF não tem trilha própria. Os eventos abaixo são gravados **pelo core**, na tabela `core.trilha` do SDD-00, ou porque o core já participa da ação, ou porque o BFF chama `POST /core/v1/eventos-seguranca` (proposta ao SDD-02).

| `acao`                   | Quem grava                                      | Quando                                                                                          |
| ------------------------ | ----------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `sessao.login`           | core, no passo do token                         | login com sucesso (`canal`, `ip`)                                                               |
| `sessao.login_recusado`  | core, nos dois passos                           | senha ou token errados (sem CPF aberto; `alvo` = `pessoa_id` se existir)                        |
| `sessao.conta_escolhida` | core, no `PUT /sessoes/{id}/conta`              | escolha e troca de conta                                                                        |
| `sessao.encerrar`        | core                                            | saída, vencimento, "Encerrar todas as sessões", parceiro suspenso                               |
| `seguranca.recusa`       | core, chamado pelo BFF (sem esperar a resposta) | `403 sem_permissao` do passo 6 de 2.4, em **qualquer** rota (RN-39 pede "registra a tentativa") |

- O evento de recusa leva: sessão, vínculo, conta, rota (padrão), linha e caixa exigidas. Nunca o corpo.
- A chamada do evento **não atrasa** a resposta: o BFF responde o `403` e manda o evento em seguida, com até 2 tentativas. Se falhar, log `erro` com a `requisicao`.
- Para não inundar a trilha (um app com defeito pedindo a mesma rota em laço), no máximo 1 evento por (sessão, rota) por minuto; os outros só no log técnico.
- Leitura do cliente (ver extrato) **não** vai para a trilha, só para o log técnico (SDD-00, 9.2 e D-04).

---

## 9. Casos de teste

Formato **Dado / Quando / Então**. Os testes do BFF rodam com um core falso (o `ClienteCore` de hoje já permite) e, na etapa de integração, contra o core em arquivo do SDD-00. "[nav]" = teste de navegador (Playwright), com `PW_PORT`. A semente de teste tem **dois parceiros** (`aurora` e `boreal`) e uma pessoa com vínculo nos dois.

### Parceiro e canal

- **T-B01.** **Dado** `Host: aurora.localhost:5250`, **quando** `GET /api/parceiro`, **então** `200` com o nome e a marca do Aurora, `Vary` com `Host`, e sem `id`, CNPJ nem situação no corpo.
- **T-B02.** **Dado** os hosts `naoexiste.localhost`, `api.localhost`, o de um parceiro suspenso e `aurora.outrodominio.com`, **quando** `GET /api/parceiro`, **então** os quatro respondem `404 parceiro_indisponivel` com corpo byte a byte igual (fora `requisicao`).
- **T-B03.** **Dado** `Host: AURORA.localhost.` (maiúscula e ponto final), **quando** `GET /api/parceiro`, **então** responde o Aurora.
- **T-B04.** **Dado** `X-Forwarded-Host: boreal.localhost` com `Host: aurora.localhost` e sem `BFF_CONFIAR_PROXY`, **quando** pede, **então** vale o Aurora.
- **T-B05.** **Dado** `X-Canal: app` e `X-Parceiro: boreal`, **quando** `GET /api/parceiro`, **então** responde o Boreal, qualquer que seja o `Host`.
- **T-B06.** **Dado** o Aurora com `canais: ['web']`, **quando** o app pede com `X-Parceiro: aurora`, **então** `404 parceiro_indisponivel` igual ao de T-B02.
- **T-B07.** **Dado** o cache do Aurora preenchido e o Aurora suspenso no core, **quando** um pedido com sessão chega e o core responde `404 parceiro_indisponivel`, **então** o BFF responde `404 parceiro_indisponivel` e o próximo `GET /api/parceiro` já não usa o cache.
- **T-B08.** **Dado** `GET /api/parceiro` em `aurora` e em seguida em `boreal`, **quando** os dois respondem, **então** cada um tem a sua marca (cache com chave por host; R13).

### Login

- **T-B09.** **Dado** CPF e senha certos no Aurora, **quando** `POST /api/sessao/login`, **então** `200 { etapa: 'token' }`, cookie `ib_desafio` com `HttpOnly`, `SameSite=Strict`, `Path=/api/sessao` e sem `Domain`; nenhum segredo no corpo.
- **T-B10.** **Dado** quatro pedidos de login (CPF inexistente; senha errada; CPF com vínculo só no Boreal; credencial bloqueada), **quando** feitos no Aurora, **então** os quatro respondem `401 credenciais_invalidas` com o mesmo corpo.
- **T-B11.** **Dado** CPF com dígito verificador errado ou senha com 7 dígitos, **quando** login, **então** `400 validacao` e o core não é chamado.
- **T-B12.** **Dado** um desafio aberto, **quando** `POST /api/sessao/token` com o código certo, **então** `200 sessaoSchema`, cookie `__Host-ib_sessao` novo com `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/` e sem `Domain`; `ib_desafio` apagado; o segredo da sessão é diferente do do desafio.
- **T-B13.** **Dado** um desafio, **quando** três códigos errados chegam, **então** o terceiro e qualquer código depois (mesmo o certo) recebem `401 credenciais_invalidas`.
- **T-B14.** **Dado** um desafio criado há 5 min e 1 s, **quando** o código certo chega, **então** `401 credenciais_invalidas`.
- **T-B15.** **Dado** um desafio, **quando** o código certo chega duas vezes ao mesmo tempo, **então** só uma sessão é criada.
- **T-B16.** **Dado** 5 senhas erradas para o mesmo CPF no Aurora em 15 min, **quando** chega a sexta (mesmo certa), **então** `429 muitas_tentativas` com `Retry-After`, e o core não é chamado.
- **T-B17.** **Dado** 21 logins do mesmo IP em 1 minuto, **quando** chega o 21º, **então** `429`.
- **T-B18.** **Dado** o app (`X-Canal: app`), **quando** faz login e token, **então** o desafio e o segredo vêm no corpo, nenhum `Set-Cookie` é enviado, e os pedidos seguintes com `Authorization: Bearer` funcionam.
- **T-B19.** **Dado** o log técnico de toda a suíte de login, **quando** procurado pelo CPF (com e sem máscara), pela senha, pelo código e pelos segredos, **então** nada aparece.

### Sessão

- **T-B20.** **Dado** uma sessão do Aurora, **quando** o mesmo cookie é mandado com `Host: boreal.localhost`, **então** `401 sessao_encerrada` (R2).
- **T-B21.** **Dado** uma sessão do app, **quando** o segredo dela vai num cookie com `X-Canal` ausente, **então** `401 sessao_encerrada`.
- **T-B22.** **Dado** um pedido com cookie de sessão **e** `Authorization`, **quando** chega, **então** `400 validacao`.
- **T-B23.** **Dado** uma sessão parada além do tempo de inatividade, **quando** pede, **então** `401 sessao_encerrada`; e a trilha tem `sessao.encerrar` com motivo `inatividade`.
- **T-B24.** **Dado** uma sessão, **quando** `DELETE /api/sessao`, **então** `204`, o cookie volta apagado e o mesmo segredo depois recebe `401`. Sem sessão, `DELETE` também dá `204`.
- **T-B25.** **Dado** uma sessão do Operador, **quando** a retaguarda encerra as sessões dele, **então** em até 10 s os pedidos recebem `401`.
- **T-B26.** **Dado** escrita no web com `Origin: https://malicioso.example`, **quando** chega, **então** `403 sem_permissao` e o core não é chamado. Sem `Origin`, também `403`.

### Contas

- **T-B27.** **Dado** uma pessoa com uma conta só no Aurora, **quando** passa o token, **então** a sessão já vem com a conta escolhida e o menu.
- **T-B28.** **Dado** uma pessoa com três contas no Aurora (uma bloqueada) e duas no Boreal, **quando** `GET /api/contas` no Aurora, **então** vêm só as duas disponíveis do Aurora (RN-12, RN-28; H14.6.g).
- **T-B29.** **Dado** a conta bloqueada, uma conta do Boreal e uma conta inventada, **quando** `PUT /api/sessao/conta` com cada uma, **então** as três respondem `404 nao-encontrado` com o mesmo corpo.
- **T-B30.** **Dado** a sessão na conta 1, **quando** `GET /api/contas/conta-2/lancamentos` (conta 2 é da pessoa), **então** `409 conta_trocada`; com uma conta de outra pessoa, `404 nao-encontrado` igual ao de conta inventada (R1, R7).
- **T-B31.** **Dado** Master na conta 1 e Operador só com Extrato na conta 2, **quando** troca para a conta 2, **então** a sessão nova tem o menu só com `inicio`, `extrato`, `ajuda` e os itens do avatar do mínimo, sem precisar de novo login (RN-11, H14.6.d).
- **T-B32.** **Dado** uma empresa suspensa com a única conta da pessoa, **quando** a pessoa passa o token, **então** a sessão vem sem conta e `GET /api/contas` traz `itens: []`.

### Permissão e menu

- **T-B33.** **Dado** um Operador sem `transacional`, **quando** `POST /api/contas/{c}/transferencias`, **então** `403 sem_permissao`, o core de transferência não é chamado, e um evento `seguranca.recusa` é mandado (RN-39; H14.11.c).
- **T-B34.** **Dado** um Operador só com `transacional` › `visualizar`, **quando** transfere, **então** `403 sem_permissao` e nada é gravado (H14.15.b).
- **T-B35.** **Dado** o mesmo Operador, **quando** `GET /api/contas/{c}/lancamentos`, **então** `200` só com lançamentos de `Pix`, `TED`, `TEF`, `Boleto` e `Convênio` (B-21), e `GET /saldo` dá `403`.
- **T-B36.** **Dado** um Master, **quando** a sessão é montada, **então** o menu tem todos os itens dos produtos do parceiro, e `cartoes`, `multicontas`, `credito` e `acessos` aparecem.
- **T-B37.** **Dado** um Operador só com `cobranca.emissao` › `incluir`, **quando** a sessão é montada, **então** `cobranca` aparece no lateral com `modo: 'emissao'` e não aparece nos cartões da Home (RN-37).
- **T-B38.** **Dado** um Operador com `aprovar` em `transacional`, **quando** a sessão é montada, **então** `aprovacoes` aparece; sem `aprovar` em nenhuma linha, não aparece (RN-35).
- **T-B39.** **Dado** o parceiro sem o produto `pix`, **quando** um Master monta a sessão, **então** `pix` não aparece; e um pedido a uma rota de Pix recebe `403 sem_permissao` **sem** evento de segurança.
- **T-B40.** **Dado** um Operador logado com `transacional` › `incluir`, **quando** o Master tira essa caixa, **então** a sessão atual continua transferindo (Q14.10) até sair; no próximo login, `403`.
- **T-B41.** **Dado** a mesma pessoa, conta e fotografia, **quando** a mesma lista de pedidos é feita pelo web e pelo app, **então** status e corpos são iguais, fora `requisicao` (B-02; H14.12.a e c).
- **T-B42.** **Dado** um corpo de transferência com `executadoPor: 'outra-pessoa'`, **quando** chega, **então** o core recebe `X-Ator` da sessão e o corpo repassado não tem `executadoPor` (R5).
- **T-B43.** **Dado** o servidor do BFF, **quando** o teste lista as rotas atendidas, **então** todas estão em `rotasBff`; e um pedido a `/api/qualquer-coisa` dá `404` (B-05, R6).
- **T-B44.** **Dado** `menu` gerado pelo BFF e `montarMenu()` do contrato rodando no front com a mesma fotografia, **quando** comparados, **então** são iguais.

### Dinheiro, escritas e erros

- **T-B45.** **Dado** `valor: 0.29` na transferência, **quando** chega, **então** o core recebe `valorCentavos: 29`. **Dado** `valor: 10.555`, **então** `400 validacao` e o core não é chamado.
- **T-B46.** **Dado** um extrato com lançamentos de `+10,10` e `+20,20`, **quando** o BFF soma, **então** `entradas` é `30.3` exato (soma em centavos).
- **T-B47.** **Dado** uma transferência com chave K que o core já efetivou, **quando** o mesmo pedido chega com K, **então** o BFF devolve o mesmo resultado e o core recebeu K nas duas vezes.
- **T-B48.** **Dado** o core sem responder por 5 s numa transferência, **quando** o tempo esgota, **então** `503 tente_novamente`, e o BFF chamou o core **uma** vez só.
- **T-B49.** **Dado** o core respondendo `503 tente_novamente` com `Retry-After: 1`, **quando** o BFF traduz, **então** `503 tente_novamente` com `Retry-After: 1`.
- **T-B50.** **Dado** o core respondendo `500` com pilha no corpo, ou uma conta fora do `contaCoreSchema`, **quando** o BFF traduz, **então** `502 indisponivel` sem nada do corpo do core, e log `erro` com a `requisicao`.
- **T-B51.** **Dado** cada código do core da tabela 7.3, **quando** traduzido, **então** sai o código do BFF da tabela, e todo corpo de erro passa em `erroBffSchema`.
- **T-B52.** **Dado** qualquer resposta com dado de conta, **quando** sai, **então** tem `Cache-Control: no-store`.
- **T-B53.** **Dado** uma rota `simulada: true`, **quando** chamada, **então** `501` (o IB cai no simulado); **dado** uma rota com core, **então** nunca `501`.

### Navegador

- **T-B54.** [nav] **Dado** `aurora.localhost:5250` e `boreal.localhost:5250`, **quando** entro no Aurora e abro o Boreal na mesma janela, **então** o Boreal mostra o login dele, sem a sessão do Aurora.
- **T-B55.** [nav] **Dado** duas abas na mesma sessão, **quando** troco de conta numa e transfiro na outra, **então** a outra mostra o aviso de conta trocada, recarrega, e nada é gravado na conta errada.
- **T-B56.** [nav] **Dado** `naoexiste.localhost:5250`, **quando** abro, **então** vejo a página sem marca e sem login.

---

## 10. Migração do BFF de hoje (`apps/bff`)

### 10.1 O que existe e para onde vai

| Hoje (`apps/bff/src`)                                                               | Vai para                                                                                                                |
| ----------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `sessoes.ts`: mapa fixo `usuario-demo` / `usuario-atlas` lido de `x-sessao`         | sessão no core (SDD-01). Até lá, fica atrás de `BFF_SESSAO=demo` (só `dev` e testes); fora disso, `x-sessao` é ignorado |
| `sessoes.ts`: `cadastro` com CNPJ e categoria fixos                                 | empresa e conta no core (SDD-01, SDD-03)                                                                                |
| `autorizar()`: conta fora da sessão → `403 nao-autorizado`                          | conferência 7 de 2.4: `409 conta_trocada` ou `404 nao-encontrado`                                                       |
| `servidor.ts`: roteamento por `if` e regex; rota desconhecida → `501`               | tabela `rotasBff` (B-05); `501` só para `simulada: true` (B-06)                                                         |
| `clienteCore.ts`: `/core/...` sem versão, sem cabeçalhos                            | `/core/v1/...` com os cabeçalhos de 4.3 (F4 do SDD-00)                                                                  |
| `erros.ts`: `traduzirErro()` com 5 códigos                                          | tabela 7.3                                                                                                              |
| `transferencia.ts`: destino só entre contas da sessão; CNPJ do mapa; relê o extrato | SDD-00 F1: lançamento vem no comprovante. SDD-04: destino por agência e número no core                                  |
| `extrato.ts`: filtra e pagina em memória                                            | continua até o SDD-03; depois repassa filtros ao core                                                                   |
| `GET /api/contas/{c}/lancamentos/{id}` lê a lista inteira                           | SDD-03: rota de detalhe no core                                                                                         |
| sem log técnico                                                                     | 8.1                                                                                                                     |
| IB: login simulado no front; `chamar()` manda `X-Sessao: userId`                    | IB: login pelo BFF; cookie; sem `X-Sessao`                                                                              |
| App: `X-Sessao: usuario-demo` fixo; sem login                                       | App: login, `X-Canal: app`, `X-Parceiro` do build, `Authorization: Bearer`                                              |

### 10.2 Etapas

Cada etapa é um cartão, entra sozinha na `develop` com `npm run check` verde e não quebra o IB nem o app.

| Etapa  | O quê                                                                                                                                                  | Quem                       | Depende de                    | Pronto quando                                                                                                   |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------- | ----------------------------- | --------------------------------------------------------------------------------------------------------------- |
| **B0** | Contratos da 4.6 (`sessao-bff.ts`, `erroBffSchema`, `pode()`, `montarMenu()`), com testes                                                              | arquiteto                  | SDD-00 F0; catálogo do SDD-02 | testes do pacote verdes; nada muda no IB                                                                        |
| **B1** | IB e app aceitam os códigos novos de erro (`falhaSchema` → `erroBffSchema`), tratam `409 conta_trocada`, `429`, `503` (repetir com a mesma chave)      | front-web, mobile          | B0                            | testes do IB e do app verdes; sem mudança visível                                                               |
| **B2** | BFF: `rotasBff`, pipeline de 2.4 (com a sessão fixa ainda), `X-Requisicao`, log técnico, tradução 7.3, cabeçalhos do core (F4 do SDD-00), `inicio`     | backend                    | B0; SDD-00 F1                 | `apps/bff/src/servidor.test.ts` verde sem mudar asserções, salvo `403`→`404`/`409` (10.3); T-B43, T-B45 a T-B53 |
| **B3** | Parceiro por endereço (`/api/parceiro`), login, sessões, cookie e bearer, conta ativa; `BFF_SESSAO=demo` só em `dev`                                   | backend                    | SDD-01 no core                | T-B01 a T-B32; [nav] T-B54 a T-B56                                                                              |
| **B4** | Fotografia de permissões, menu, `sem_permissao`, eventos de segurança, contato do Master; `saldo` nulo depois de o front tratar                        | backend                    | SDD-02; contrato `saldo` nulo | T-B33 a T-B44                                                                                                   |
| **B5** | IB: login pelo BFF, `usePermissao`/menu por `sessao.menu`, tela de acesso negado; App: login e menu. BFF tira o `nao-autorizado` legado e o `X-Sessao` | front-web, mobile, backend | B3, B4                        | critérios H14.4, H14.5, H14.6, H14.10 a H14.12, H14.15 no navegador                                             |
| **B6** | Extrato e detalhe pelo core; Multicontas                                                                                                               | backend                    | SDD-03                        | mesmos testes do extrato de hoje, com o filtro no core                                                          |
| **B7** | TED, agendamento, Aprovações, favorecidos, pagamentos; depois Pix e cobrança. Cada rota sai do simulado quando ganha core                              | backend                    | SDD-04, SDD-05, cobrança      | nenhuma rota `simulada: true` das áreas entregues                                                               |

**Como voltar atrás:** B2 não muda contrato. B3 e B4 ficam atrás de `BFF_SESSAO=demo|core`: com `demo`, o BFF volta à sessão fixa (só em `dev`). B5 é a única etapa visível; volta com o mesmo interruptor no front (`VITE_SERVICOS`).

### 10.3 O que quebra e como migrar

- **`403 nao-autorizado` → `404`/`409`.** Hoje, pedir uma conta fora da sessão dá `403`. Passa a dar `404 nao-encontrado` (conta que não é da pessoa) ou `409 conta_trocada` (conta da pessoa que não é a ativa). Os testes do BFF que conferem `403` mudam na B2, com esta seção como justificativa.
- **`401` sem `X-Sessao`.** Continua `401` (código `sessao_encerrada` a partir da B5; `nao-autorizado` até lá).
- **`contaBancariaSchema.saldo` nulo.** Quebra quem lê como número. O IB e o app tratam `null` na B1, antes de o BFF mandar `null` na B4.
- **App.** Hoje consulta `/contas` com `X-Sessao: usuario-demo`. Até a B5, o BFF em `dev` aceita isso; o app ganha login na B5.

---

## 11. Dúvidas em aberto

Nenhuma bloqueia B0 a B2. Cada uma traz a recomendação; até o Tide responder, os devs seguem a recomendação.

- **D-B01 [aberto] Tempo da sessão.** Nem o E14 nem o handoff dizem. **Recomendação:** 10 minutos sem uso e 8 horas no total, iguais no web e no app; o topo mostra o tempo restante (`expiraPorInatividadeEm`). Desbloqueio por biometria no app fica para depois e não muda o BFF.
- **D-B02 [aberto] Onde a sessão mora.** **Recomendação:** no core (`core.sessao`, 3.2), porque o "Encerrar todas as sessões" nasce na retaguarda (X8) e a suspensão do parceiro derruba todas (Q14.11). Alternativa: um Redis só do BFF; é mais rápido, mas a retaguarda teria de falar com o BFF dos clientes, o que fere a fronteira (`arquitetura.md`).
- **D-B03 [aberto] Demora para "Encerrar todas as sessões" valer.** Com o cache de 10 s (3.4), a pessoa pode fazer pedidos por até 10 s depois do clique na retaguarda. **Recomendação:** aceitar 10 s. Se o Tide quiser "na hora" de verdade, o BFF pergunta ao core em toda escrita (mais uma chamada por escrita).
- **D-B04 [aberto] Segunda trava do core e a Q14.10.** O SDD-00 diz que o core reconfere as escritas; se ele usar a permissão **atual**, o "próximo login" vira "próxima escrita". **Recomendação:** o core reconfere contra a fotografia da sessão (B-12), seguindo a Q14.10. Se o Tide preferir que **tirar** permissão valha na hora para escrita (a opção C da Q14.10), basta o core usar a permissão atual.
- **D-B05 [aberto] Bloquear um usuário derruba as sessões dele?** A RN-18 põe o bloqueio junto da mudança de permissão (próximo login). **Recomendação:** bloquear um vínculo encerra na hora as sessões **com aquela conta ativa** (é o caso do funcionário demitido citado na ligação); mudar matriz, tipo ou alçada segue o próximo login.
- **D-B06 [aberto] Saldo visível (Q14.14).** Mesmo ponto da D-08 do SDD-00. **Recomendação:** Master ou `extrato` › `visualizar` vê o saldo; os outros recebem `saldo: null` (B-25). Precisa da mudança do contrato (4.6).
- **D-B07 [aberto] Extrato para quem só tem Transacional.** A matriz põe `lancamentos.listar` em Transacional › Visualizar e em Extrato › Visualizar. **Recomendação:** B-21 (filtrado pelos canais transacionais, sem saldo). Alternativa: o painel de Transferências ganha rota própria no SDD-04.
- **D-B08 [aberto] Login de quem não tem nenhuma conta disponível** (todas bloqueadas ou de empresa suspensa). **Recomendação:** o login passa e a tela mostra "Nenhuma conta disponível neste banco. Fale com o Master da sua empresa." (texto do design). Alternativa: recusar o login com a mensagem genérica, o que esconde o motivo da própria pessoa.
- **D-B09 [aberto] Bloqueio definitivo da credencial.** **Recomendação:** 5 senhas erradas **seguidas**, em qualquer parceiro e canal, bloqueiam a credencial até a pessoa redefinir (fluxo de "esqueci a senha", fora deste SDD) ou a Sinergia desbloquear. É regra da identidade (SDD-01); o BFF só tem o limite curto da 3.5.
- **D-B10 [aberto] Mínimo de todos.** O Tide disse "perfil, cadastro, sair e nada mais"; o PM propôs também Início, Segurança, Notificações, Ajuda e Trocar de conta. **Recomendação:** a proposta do PM (2.5), porque sem Segurança a pessoa não troca a própria senha e sem Início não há tela de chegada.
- **D-B11 [aberto] O que é o "contato do Master".** **Recomendação:** nome e e-mail de cada Master da conta, sem celular; só para o Operador. O Master pode escolher esconder o e-mail depois (evolução).
- **D-B12 [aberto] Trocar o identificador na troca de conta.** A ADR-001 pedia; este SDD não troca (B-14). **Recomendação:** não trocar. Se a revisão de segurança pedir, a troca entra sem mudar o contrato do web (cookie) e com `segredo` novo no corpo do app.
- **D-B13 [aberto] Lista de domínios aceitos e nomes reservados.** **Recomendação:** `BFF_DOMINIOS=.localhost` em dev e o subdomínio coringa da Sinergia na demo; reservados: `www`, `api`, `cms`, `retaguarda`, `admin`, `app`, `static`, `assets`, `status`. A lista final é do SDD-01 (RN-04).
- **D-B14 [aberto] Granularidade da linha Transacional (Q14.13).** **Recomendação:** uma linha só, como a RN-42 adota; se dividir, muda a coluna `area` da tabela de rotas e o `areaSchema`, sem mexer no resto do BFF.
- **D-B15 [aberto] Primeiro acesso e "esqueci a senha".** O Onboarding manda o convite ao Master no domínio do parceiro (handoff 4.2, passo 8), mas ninguém descreveu a criação da senha e do token. **Recomendação:** SDD próprio de identidade (junto do SDD-01), com rotas `/api/primeiro-acesso/*` neste BFF, no mesmo padrão de desafio da 4.2.2.
