# SDD-B3 · BFF da Retaguarda

**Situação:** proposta do arquiteto, para os devs de backend · **Data:** 19/12/2026 · **Cartão:** P60-SDD-B3 · **Depende de:** SDD-00 (fundação), SDD-01 (multi-tenant e identidade), SDD-02 (permissões), SDD-08 (workflow de aprovação), SDD-10 (logs e compliance). Usa também SDD-03 (contas), SDD-04 (transferências e limites), SDD-B1 (BFF do IB) e SDD-B2 (BFF do Comercial).

Este documento diz **como se constrói o BFF da retaguarda**: o login do operador da Sinergia, a matriz de permissões da retaguarda, as rotas que cada uma das 10 telas do menu chama, como o BFF fala com a API de administração do core, como ficam o encerrar sessões, a troca de Master e o motivo dos logs, e como a mesma peça vira, depois, a retaguarda de um parceiro (recorte). As regras de cada produto (parceiro, vínculo, matriz do IB, conta, tarifa, limite, workflow, trilha) **continuam nos SDDs de origem**; aqui só se diz como o BFF da retaguarda as chama e o que ele confere antes.

## Fontes e precedência

Vale a ordem do `LEIA-ME.md` dos anexos: decisões do Tide no handoff (com as respostas a–h de 19h40 registradas no E14 e no E15), depois E14, matriz e E15, depois ADR-001 e ADR-002. Os SDDs anteriores valem onde não contradizem essas fontes.

| Fonte                                                                                   | O que vale dela aqui                                                                                                                                                             |
| --------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tide, 18/12 (`LEIA-ME.md`)                                                              | Core em Node com TypeScript; **um BFF só para IB web e app**. O BFF da retaguarda é outra peça (não atende cliente).                                                             |
| `02-decisoes.md` (linha da decisão do projeto `apps/bff-retaguarda`) e `arquitetura.md` | Projeto próprio `apps/bff-retaguarda`; a retaguarda **nunca** chama o core direto; o BFF da retaguarda confere o crachá, não tem tela nem guarda dado de negócio                 |
| Handoff, seção 4 (Tide)                                                                 | Menu de 10 itens nesta ordem; retaguarda **sempre tema claro** (X6); moldura com tempo de sessão, IP, e-mail e sino                                                              |
| Q14.6 + respostas c e d (Tide, 19h40)                                                   | Sinergia com acesso total; **motivo obrigatório antes de abrir dado de cliente**; log de todo acesso; Sinergia pode **editar permissões no lugar do Master**                     |
| Q14.7 e X10 (Tide)                                                                      | Na 1ª entrega só a Sinergia opera; a retaguarda do parceiro será um **recorte** desta (por isso coluna e filtro de parceiro em tudo)                                             |
| Q14.8 (Tide)                                                                            | Conta sempre com ≥ 1 Master; **troca de Master só pela Sinergia**, a pedido da empresa                                                                                           |
| Q14.10 e X8 (Tide; botão: aceito)                                                       | Permissão vale no próximo login; botão **Encerrar todas as sessões** na retaguarda › Usuários                                                                                    |
| Q14.11 (Tide)                                                                           | Parceiro ou empresa suspensos: dado continua visível **só na retaguarda**                                                                                                        |
| D2 e resposta f (Tide)                                                                  | Workflow configurável, aprovadores em paralelo, reprovação reabre a mesma solicitação, papéis configuráveis                                                                      |
| D4 (Tide)                                                                               | CMS é sistema à parte; na retaguarda só um atalho com **login único (SSO)**; quem acessa o CMS não é necessariamente quem acessa a retaguarda                                    |
| X1, X2, X3, X4, X11 (Tide/aceito)                                                       | Parceiro nasce em Parametrizações (cadastro único); contas e usuários iniciais no Onboarding; coluna e filtro Parceiro em Gestão de contas; Tarifário dentro de Gestão de contas |
| SDD-00                                                                                  | Token `CORE_TOKEN_RETAGUARDA`; cabeçalhos `X-Ator`, `X-Motivo`, `Idempotency-Key`; formato de erro do core; `/core/v1/admin/*`                                                   |
| SDD-01, SDD-02, SDD-03, SDD-04, SDD-08, SDD-10, SDD-B2                                  | As rotas de administração do core que este BFF chama (seção 4.4)                                                                                                                 |

**Os SDDs anteriores deixaram para este documento** (citação resumida): login, crachá e SSO dos operadores (SDD-01 §1, SDD-08 §1, SDD-10 §1); matriz de permissões da retaguarda e papéis da Sinergia por ação (SDD-02 §1, SDD-08 §1 e 2.2, SDD-10 D-06, SDD-00 D-09, SDD-01 D-10); tela e orquestração do "Novo parceiro a partir do pedido" (SDD-B2 §1); entrega direta de arquivo exportado (SDD-10 §8.3).

**Divergências entre SDDs anteriores, resolvidas aqui para o BFF da retaguarda** (o core segue o SDD dono de cada rota; nada aqui muda o core):

| Tema                               | Divergência                                                                                              | Decisão deste SDD                                                                                                                                                                                                                                             |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Formato dos códigos de erro do BFF | B1 usava `kebab-case`; B2 e o core usam `snake_case` (alinhado em 19/12)                                 | **`snake_case`**, igual ao core: a retaguarda é ferramenta interna e repassa códigos do core sem tradução na maioria dos casos (seção 7). Ver DR-12.                                                                                                          |
| Falta de motivo                    | SDD-02 responde `400 motivo_obrigatorio`; SDD-10 responde `400 entrada_invalida` com `campo: 'X-Motivo'` | O BFF **confere antes** e responde sempre `400 motivo_obrigatorio`; se o core ainda recusar, as duas respostas do core viram `motivo_obrigatorio` (seção 7.3). Ver DR-13.                                                                                     |
| Quem gera a `Idempotency-Key`      | SDD-00 §6.2 e SDD-08 §10.3: "o BFF da retaguarda gera por envio"                                         | **O front da retaguarda gera** (UUID por intenção, como o IB) e o BFF só confere e repassa. Gerar no BFF a cada pedido HTTP não protege contra o clique duplo nem contra a repetição depois de queda de rede (o BFF não sabe que é o mesmo envio). Ver RT-20. |
| Mudança que passa por workflow     | SDD-03 §2: "o BFF chama o core depois da aprovação"; SDD-08: o core aplica sozinho na aprovação          | Segue o **SDD-08** (mais recente e dono do workflow): o BFF **abre a solicitação** e o core aplica ao aprovar. O BFF nunca guarda mudança pendente. Ver RT-24 e DR-09.                                                                                        |

---

## 1. Objetivo e escopo

### 1.1 Objetivo

Dar à retaguarda da Sinergia uma recepção única e segura para o core: **quem é o operador** (login com SSO e segundo fator), **o que ele pode** (matriz da retaguarda, gravada no core), **por que ele está vendo o dado do cliente** (motivo, SDD-10) e **o que ele mudou** (trilha), sem que a tela da retaguarda fale com o core e sem que o BFF guarde dado de negócio.

### 1.2 Entra

1. Projeto novo `apps/bff-retaguarda` (Node + TypeScript, mesmo estilo do `apps/bff`): servidor HTTP, cliente do core, conferências, tradução de erros, log técnico.
2. Login do operador da Sinergia por OIDC com a conta corporativa da Sinergia, com segundo fator; login de demonstração só em `dev`/`demo`; sessão do operador; sair; reautenticação para ações sensíveis.
3. Cadastro de operadores e a **matriz de permissões da retaguarda** (áreas × caixas), gravados no core (tabelas novas, seção 3), com a tela em Parametrizações › Operadores.
4. As rotas do BFF para as **10 telas do menu** (Dashboard, Onboarding, Ficha cadastral, Gestão de contas, Usuários, Download, Logs, Parametrizações, Solicitações Gerais, Ajuda), com a área e a caixa que libera cada uma.
5. **Encerrar todas as sessões** de um usuário do IB e de um operador.
6. **Troca de Master** (a pedido da empresa).
7. **Motivo e logs:** abertura de acesso com motivo antes de ficha, conta ou pessoa; repasse de `X-Acesso`/`X-Motivo`; tela Logs.
8. Ações em lote de Gestão de contas (até 200 contas), com resultado por conta.
9. Exportações entregues direto (CSV), sem guardar arquivo.
10. **Recorte por parceiro**: o desenho que deixa a mesma peça servir a um parceiro no futuro, desligado na v1.
11. Migração da retaguarda de hoje (que chama `/core/admin/*` direto pelo proxy) para o BFF.

### 1.3 Não entra (e onde fica)

| Assunto                                                                     | Onde                                                       |
| --------------------------------------------------------------------------- | ---------------------------------------------------------- |
| Telas (desenho, componentes, tema claro, abas de trabalho)                  | front da retaguarda, com o design (telas em **prévia**)    |
| Regras de parceiro, empresa, pessoa, vínculo, sessão do IB, troca de Master | SDD-01 (aqui só a chamada)                                 |
| Matriz do IB, alçada, edição de permissão no lugar do Master                | SDD-02                                                     |
| Conta, extrato, bloqueio, tarifa                                            | SDD-03                                                     |
| Faixas de aprovação da conta, limites e pedidos de limite                   | SDD-04                                                     |
| Workflow (papéis, fluxos, solicitações, caixinhas)                          | SDD-08                                                     |
| Trilha, acesso com motivo, conferência da trilha                            | SDD-10                                                     |
| Pedidos do Comercial e pacote                                               | SDD-B2                                                     |
| CMS (só o atalho com SSO sai daqui)                                         | E15, SDD próprio                                           |
| Painel de publicação do app (cartão e aba "App nas lojas")                  | SDD próprio do pipeline; aqui só o lugar do cartão (DR-10) |
| Central de Download com arquivos guardados                                  | prévia; v1 entrega direto (seção 4.5.6)                    |
| Código, migrações aplicadas, mudança em `packages/contratos`                | fora deste cartão                                          |

### 1.4 O que o BFF da retaguarda é e não é

- **É:** a única porta da retaguarda para o core; confere sessão, origem, permissão da área, motivo e chave de idempotência; junta chamadas para uma tela (agregação); troca ids de operador por nomes; entrega CSV.
- **Não é:** dono de dado. **Não tem banco** (como o BFF do IB, SDD-B1 §3.1): operadores, matrizes, sessões e tudo o mais ficam no core (Supabase, esquema `core`). Guarda só caches curtos em memória.
- **Não fala** com o BFF do IB, com o Comercial nem com o Supabase. Fala só com o core (e com o provedor de identidade, no login).
- **Não aplica** regra de negócio do core (saldo, último Master, alçada): confere só o que precisa para recusar cedo; o core confere de novo.

---

## 2. Atores e permissões

### 2.1 Atores

| Ator                                       | Como entra                                       | O que faz                                                                                                  |
| ------------------------------------------ | ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------- |
| **Operador da Sinergia**                   | SSO corporativo (OIDC) com segundo fator (RT-03) | Opera a retaguarda conforme a matriz dele (2.3)                                                            |
| **Administrador da retaguarda**            | idem                                             | Tipo de acesso que pode tudo, inclusive cadastrar operadores e mexer na matriz deles (como o Master no IB) |
| Membro de papel do workflow (SDD-08)       | é um operador                                    | Decide caixinhas das solicitações dos papéis em que é membro (`core.papel_membro`)                         |
| Operador de parceiro (**futuro**, recorte) | idem, com `organizacao = 'parceiro'`             | Só o universo do parceiro dele (seção 5.6); **desligado na v1**                                            |
| BFF da retaguarda                          | `CORE_TOKEN_RETAGUARDA` (SDD-00 §6.5)            | Chama o core em nome do operador (`X-Ator: operador:<id>`)                                                 |
| Core                                       | —                                                | Confere de novo a permissão nas escritas e nas leituras de dado de cliente; grava a trilha                 |

### 2.2 Tipos de acesso do operador

Segue o mesmo desenho que o Tide decidiu para o IB (Q14.3 e RN-29), aplicado à retaguarda. **[proposta do arquiteto]**: o Tide não falou de perfis da retaguarda; ver DR-01.

- **Administrador da retaguarda:** todas as áreas e caixas, inclusive Parametrizações › Operadores. Não tem matriz. A retaguarda tem sempre **pelo menos um Administrador ativo** (RT-09).
- **Operador:** só o que estiver marcado na matriz dele. Sem Visualizar numa área, o item some do menu e o servidor recusa.
- **Sem nenhuma caixa:** vê só Dashboard sem cartões, Ajuda e Sair (mínimo, coerente com a Q14.8 do IB).
- Mudança de matriz do operador vale **no próximo login** (mesma regra da Q14.10); para o urgente, "Encerrar sessões do operador" (4.5.8).
- Papéis do workflow (gerente comercial, diretores, CEO/COO) **não são caixas**: são do SDD-08 e dizem quem decide uma solicitação. Para decidir, o operador precisa também de Visualizar em Parametrizações (para ver a solicitação).

### 2.3 Matriz da retaguarda (áreas × caixas)

As caixas têm o mesmo significado do IB (resposta b do Tide): **V** Visualizar (base; sem ela a área some); **I** Incluir, alterar e excluir (uma caixa só; marca V junto); **P** Aprovar/decidir (marca V junto). Duas caixas novas, só na retaguarda: **E** Exportar (SDD-10 D-06) e **F** Operação financeira (SDD-00 D-09). "—" = a caixa não existe naquela área.

| Área (item do menu)                         | V   | I            | P   | E   | F   | Observação                                                                                 |
| ------------------------------------------- | --- | ------------ | --- | --- | --- | ------------------------------------------------------------------------------------------ |
| `dashboard` · Dashboard                     | sim | —            | —   | —   | —   | Cartão só aparece se o operador vê a área de destino                                       |
| `onboarding` · Onboarding                   | —   | só "Incluir" | —   | —   | —   | Como Cobrança › Emissão no IB: área de ação, sem Visualizar                                |
| `ficha` · Ficha cadastral                   | sim | sim          | —   | sim | —   |                                                                                            |
| `contas` · Gestão de contas                 | sim | sim          | —   | sim | sim | F: ajuste, estorno, bloqueio e liberação de saldo                                          |
| `usuarios` · Usuários                       | sim | sim          | —   | sim | —   | I: bloquear, desbloquear, encerrar sessões, troca de Master, permissões no lugar do Master |
| `download` · Download                       | sim | —            | —   | —   | —   | Prévia (4.5.6)                                                                             |
| `logs` · Logs                               | sim | —            | —   | sim | —   | E: exportar a trilha (SDD-10)                                                              |
| `parametrizacoes` · Parametrizações         | sim | sim          | —   | —   | —   | I: abrir solicitação de parceiro, domínio, situação, fluxo e papel (SDD-08)                |
| `operadores` · Parametrizações › Operadores | —   | —            | —   | —   | —   | **Só o Administrador da retaguarda** (fora da matriz)                                      |
| `solicitacoes` · Solicitações Gerais        | sim | —            | sim | sim | —   | P: decidir pedido de cliente (ex.: aumento de limite, SDD-04)                              |
| `ajuda` · Ajuda                             | —   | —            | —   | —   | —   | Mínimo de todos, fora da matriz                                                            |

Regras de marcação (iguais às do IB): marcar I, P, E ou F marca V da mesma área; desmarcar V desmarca a área inteira. Nenhuma outra caixa marca outra.

### 2.4 Operação → área e caixa (o que o BFF confere e o core confere de novo)

"Motivo" = exige acesso aberto (`X-Acesso`) ou motivo avulso (`X-Motivo` + `X-Categoria-Motivo`), SDD-10. "Reaut." = exige reautenticação recente (RT-05). "Workflow" = abre solicitação no SDD-08 em vez de mudar direto.

| Operação (rota do BFF, seção 4)                                          | Área › caixa                          | Motivo                                | Reaut.  | Workflow                |
| ------------------------------------------------------------------------ | ------------------------------------- | ------------------------------------- | ------- | ----------------------- |
| Ver cartões do Dashboard                                                 | dashboard › V                         | não (agregado, SDD-10 R-06)           | não     | —                       |
| Onboarding: empresa + conta + Master                                     | onboarding › I                        | sim (categoria `onboarding`)          | não     | não (DR-05)             |
| Buscar fichas (lista)                                                    | ficha › V                             | não (registra `acesso_lista_cliente`) | não     | —                       |
| Abrir ficha                                                              | ficha › V                             | sim                                   | não     | —                       |
| Editar ficha                                                             | ficha › I                             | sim (motivo da escrita)               | não     | não (DR-06)             |
| Listar contas, escolher tema                                             | contas › V                            | não (lista)                           | não     | —                       |
| Abrir conta, extrato, tema de uma conta                                  | contas › V                            | sim                                   | não     | —                       |
| Situação da conta, perfil de tarifa, faixas de aprovação, editar em lote | contas › I                            | sim                                   | não     | DR-09                   |
| Ajuste, estorno, bloqueio e liberação de saldo                           | contas › F                            | sim                                   | **sim** | acima do valor de DR-08 |
| Buscar usuários (lista)                                                  | usuarios › V                          | não (lista)                           | não     | —                       |
| Abrir usuário (vínculos, permissões, sessões)                            | usuarios › V                          | sim                                   | não     | —                       |
| Bloquear, desbloquear, alterar vínculo                                   | usuarios › I                          | sim                                   | não     | —                       |
| **Encerrar todas as sessões** de um usuário do IB                        | usuarios › I                          | sim                                   | não     | —                       |
| Editar permissões no lugar do Master                                     | usuarios › I                          | sim                                   | **sim** | —                       |
| **Troca de Master**                                                      | usuarios › I                          | sim                                   | **sim** | não (DR-04)             |
| Ver Logs                                                                 | logs › V                              | não (SDD-10)                          | não     | —                       |
| Exportar (qualquer área)                                                 | área › E                              | como a leitura de origem              | não     | —                       |
| Ver parceiros, solicitações, papéis e fluxos                             | parametrizacoes › V                   | não (dado da Sinergia, SDD-08 §4.2)   | não     | —                       |
| Cadastrar ou alterar parceiro, domínio, situação                         | parametrizacoes › I                   | não                                   | não     | **sim** (SDD-08)        |
| Decidir caixinha de solicitação                                          | parametrizacoes › V + membro do papel | não                                   | **sim** | é o próprio workflow    |
| Operadores: cadastrar, matriz, situação, encerrar sessões                | Administrador                         | não                                   | **sim** | não                     |
| Decidir pedido de cliente (Solicitações Gerais)                          | solicitacoes › P                      | sim                                   | não     | —                       |

O BFF recusa com `403 sem_permissao` antes de chamar o core. O core reconfere pela marcação da rota em `rotasCoreV1` (RT-14), porque a permissão mora no core (X5).

---

## 3. Modelo de dados no Supabase/PostgreSQL

### 3.1 O BFF não tem banco

O BFF da retaguarda **não conecta no Supabase**. As tabelas abaixo ficam no esquema `core`, com os princípios P1 a P8 do SDD-00 §3.1 (só o core grava; nada é apagado; `text` nos ids; `timestamptz` em UTC; RLS com a política `core_app_tudo` da P3a). Elas não têm `parceiro_id` obrigatório porque operador da Sinergia é dado da plataforma: o core as acessa pelo repositório da plataforma (`repositorio.daPlataforma()`, SDD-B2), como as tabelas do Comercial e do workflow.

Não há dinheiro nestas tabelas. Onde um valor aparece (DR-08), é `bigint` em centavos.

### 3.2 Tabelas

#### `core.operador`

| Coluna            | Tipo          | Regra                                                                             |
| ----------------- | ------------- | --------------------------------------------------------------------------------- |
| `id`              | `text`        | PK; `randomUUID()`; na semente de demo: `op-admin`, `op-suporte`, `op-consulta`   |
| `organizacao`     | `text`        | `NOT NULL`, `CHECK (organizacao IN ('sinergia','parceiro'))`                      |
| `parceiro_id`     | `text`        | FK → `parceiro(id)`; `CHECK ((organizacao = 'sinergia') = (parceiro_id IS NULL))` |
| `nome`            | `text`        | `NOT NULL`, 2 a 120 caracteres                                                    |
| `email`           | `text`        | `NOT NULL`; minúsculo; UQ                                                         |
| `idp_emissor`     | `text`        | nulo até o primeiro login; `iss` do provedor                                      |
| `idp_sujeito`     | `text`        | nulo até o primeiro login; `sub` do provedor. UQ (`idp_emissor`, `idp_sujeito`)   |
| `tipo_acesso`     | `text`        | `NOT NULL`, `CHECK (tipo_acesso IN ('administrador','operador'))`                 |
| `situacao`        | `text`        | `NOT NULL`, `CHECK (situacao IN ('ativo','bloqueado','desligado'))`               |
| `matriz_versao`   | `integer`     | `NOT NULL DEFAULT 0`; aponta a versão vigente em `operador_matriz_versao`         |
| `versao`          | `integer`     | `NOT NULL DEFAULT 0`; trava otimista                                              |
| `criado_em`       | `timestamptz` | `NOT NULL DEFAULT now()`                                                          |
| `criado_por`      | `text`        | `NOT NULL` (`operador:<id>` ou `sistema`)                                         |
| `ultimo_login_em` | `timestamptz` | nulo                                                                              |

Índices: (`situacao`); (`parceiro_id`) parcial onde não nulo. `desligado` é final (o operador saiu da Sinergia): não volta; recontratado ganha cadastro novo (nada é apagado). `UPDATE` só em `nome`, `idp_emissor`, `idp_sujeito`, `tipo_acesso`, `situacao`, `matriz_versao`, `versao`, `ultimo_login_em`, sempre com trilha.

Na v1 o core recusa `organizacao = 'parceiro'` (`422 recorte_indisponivel`, RT-30). A coluna existe para o recorte não exigir migração de dados depois.

#### `core.operador_matriz_versao` e `core.operador_caixa`

Mesmo desenho de `matriz_versao`/`matriz_caixa` do SDD-02 (versão nova a cada mudança; a anterior fica).

`core.operador_matriz_versao`

| Coluna        | Tipo          | Regra                                           |
| ------------- | ------------- | ----------------------------------------------- |
| `operador_id` | `text`        | FK → `operador(id)`                             |
| `versao`      | `integer`     | `NOT NULL`, `> 0`; PK (`operador_id`, `versao`) |
| `catalogo`    | `integer`     | `NOT NULL`; `CATALOGO_RETAGUARDA_VERSAO` usada  |
| `criado_por`  | `text`        | `NOT NULL`                                      |
| `motivo`      | `text`        | `NOT NULL`, 10 a 500 caracteres                 |
| `criado_em`   | `timestamptz` | `NOT NULL DEFAULT now()`                        |

`core.operador_caixa`

| Coluna        | Tipo      | Regra                                                                                     |
| ------------- | --------- | ----------------------------------------------------------------------------------------- |
| `operador_id` | `text`    | FK composta (`operador_id`, `versao`) → `operador_matriz_versao`                          |
| `versao`      | `integer` | `NOT NULL`                                                                                |
| `area`        | `text`    | `NOT NULL`; valores da tabela 2.3                                                         |
| `caixa`       | `text`    | `NOT NULL`, `CHECK (caixa IN ('visualizar','incluir','aprovar','exportar','financeiro'))` |

PK (`operador_id`, `versao`, `area`, `caixa`). Só `INSERT`. A combinação válida área × caixa é conferida pelo core contra o catálogo (proposta `CATALOGO_RETAGUARDA`, 4.6), não por `CHECK` (P1).

#### `core.sessao_operador`

| Coluna             | Tipo          | Regra                                                                                                                                       |
| ------------------ | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`               | `text`        | PK                                                                                                                                          |
| `token_hash`       | `text`        | `NOT NULL`, UQ; SHA-256 do segredo do cookie (o segredo nunca é gravado)                                                                    |
| `operador_id`      | `text`        | `NOT NULL`, FK                                                                                                                              |
| `fotografia`       | `jsonb`       | `NOT NULL`; tipo de acesso, matriz (área → caixas), `organizacao`, `parceiro_id`, papéis do workflow no login                               |
| `autenticado_em`   | `timestamptz` | `NOT NULL`; `auth_time` do provedor; renovado na reautenticação                                                                             |
| `segundo_fator`    | `boolean`     | `NOT NULL`; `true` só se o provedor informou segundo fator (`amr`)                                                                          |
| `ultimo_uso_em`    | `timestamptz` | `NOT NULL`; atualizado no máximo 1 vez por minuto                                                                                           |
| `expira_em`        | `timestamptz` | `NOT NULL`; criação + 8 h (absoluto)                                                                                                        |
| `encerrada_em`     | `timestamptz` | nulo                                                                                                                                        |
| `encerrada_motivo` | `text`        | `CHECK (encerrada_motivo IN ('sair','inatividade','prazo','encerrar_sessoes','operador_bloqueado','operador_desligado','matriz_alterada'))` |
| `encerrada_por`    | `text`        | nulo; `operador:<id>` ou `sistema`                                                                                                          |
| `ip`               | `text`        | `NOT NULL`                                                                                                                                  |
| `dispositivo`      | `text`        | user-agent resumido (até 200 caracteres)                                                                                                    |
| `criada_em`        | `timestamptz` | `NOT NULL DEFAULT now()`                                                                                                                    |

Índices: (`operador_id`) parcial onde `encerrada_em IS NULL`; (`expira_em`). `UPDATE` só em `ultimo_uso_em`, `autenticado_em`, `encerrada_em`, `encerrada_motivo`, `encerrada_por`. Linha nunca é apagada.

`matriz_alterada` existe só para o caso da DR-03 (se o Tide quiser que a mudança derrube a sessão); pela regra padrão (próximo login), não é usado.

#### `core.login_operador_tentativa`

| Coluna      | Tipo          | Regra                                                                                                                  |
| ----------- | ------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `id`        | `bigint`      | PK identity                                                                                                            |
| `email`     | `text`        | nulo (o provedor pode não devolver)                                                                                    |
| `resultado` | `text`        | `NOT NULL`: `ok`, `desconhecido`, `bloqueado`, `desligado`, `sem_segundo_fator`, `estado_invalido`, `provedor_recusou` |
| `ip`        | `text`        | `NOT NULL`                                                                                                             |
| `quando`    | `timestamptz` | `NOT NULL DEFAULT now()`                                                                                               |

Só `INSERT`. Serve ao alerta de força bruta e à tela Logs › Segurança. (A trilha também recebe `operador.sessao.falhar`; esta tabela existe porque a tentativa de quem **não é** operador não tem ator para a trilha.)

#### `core.grupo_contas` e `core.grupo_contas_versao` (Gestão de contas › Grupos de contas)

`core.grupo_contas`: `id text PK`, `nome text NOT NULL` (2 a 80), `parceiro_id text NULL` (grupo de um parceiro só, para o recorte), `criado_por text NOT NULL`, `criado_em timestamptz NOT NULL DEFAULT now()`, `situacao text NOT NULL CHECK (situacao IN ('ativo','arquivado'))`, `versao integer NOT NULL DEFAULT 0`.

`core.grupo_contas_versao`: `grupo_id text FK`, `versao integer`, `contas text[] NOT NULL` (até 2 000 ids), `filtro jsonb NULL` (grupo por filtro salvo, em vez de lista fixa), `criado_por text NOT NULL`, `criado_em timestamptz NOT NULL DEFAULT now()`. PK (`grupo_id`, `versao`). Só `INSERT`; a vigente é a maior versão. "Excluir grupo" = `situacao = 'arquivado'`.

Grupos de contas é um botão do print de Gestão de contas, sem regra do Tide: tabela **[proposta]**, ver DR-07.

### 3.3 Privilégios de `core_app` nas tabelas novas

| Tabela                                                                                        | `SELECT` | `INSERT` | `UPDATE`                     | `DELETE` |
| --------------------------------------------------------------------------------------------- | -------- | -------- | ---------------------------- | -------- |
| `operador`                                                                                    | sim      | sim      | colunas listadas em 3.2      | não      |
| `operador_matriz_versao`, `operador_caixa`, `login_operador_tentativa`, `grupo_contas_versao` | sim      | sim      | não                          | não      |
| `sessao_operador`                                                                             | sim      | sim      | colunas listadas em 3.2      | não      |
| `grupo_contas`                                                                                | sim      | sim      | `nome`, `situacao`, `versao` | não      |

### 3.4 Caches do BFF (memória)

| Cache                        | Chave                                        | Validade | Observação                                                                                        |
| ---------------------------- | -------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------- |
| Sessão do operador           | hash do segredo                              | 10 s     | Igual ao B1. Encerrar sessão de operador vale em até 10 s em outra instância; na própria, na hora |
| Chaves públicas do provedor  | `kid`                                        | 1 h      | Recarrega quando aparece `kid` desconhecido (no máximo 1 vez por minuto)                          |
| Nome do operador (para Logs) | `operador_id`                                | 5 min    | SDD-10 §4.7: o BFF troca o id pelo nome                                                           |
| Estado do login OIDC         | não é cache: cookie `rt_oidc` assinado (4.2) | 10 min   | O BFF não guarda estado de login em memória (funciona com várias instâncias)                      |

Máximo de 10 000 entradas por cache; o mais antigo sai.

---

## 4. API

### 4.1 Convenções do BFF da retaguarda

- **Projeto:** `apps/bff-retaguarda`. Porta `RETAGUARDA_BFF_PORT`, padrão porta base + 12 (a raiz usa base a base + 11). Escuta só em `127.0.0.1`; a retaguarda chega por proxy no **mesmo domínio** (`/retaguarda/api/*` → BFF), então não há CORS.
- **Prefixo:** `/api`. JSON UTF-8; corpo até 16 KB (lote: 64 KB). `Cache-Control: no-store` em tudo. `X-Requisicao` sempre na resposta.
- **Cabeçalhos que a tela manda:**

| Cabeçalho                         | Quando                                                  | Uso                                                                                    |
| --------------------------------- | ------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| cookie `__Host-rt_sessao`         | sempre, menos login                                     | sessão do operador                                                                     |
| `Idempotency-Key`                 | toda escrita (`POST`, `PUT`, `PATCH`)                   | UUID gerado pela tela por intenção (RT-20)                                             |
| `X-Acesso`                        | leitura ou escrita em dado de cliente com acesso aberto | id do acesso aberto (SDD-10)                                                           |
| `X-Motivo` + `X-Categoria-Motivo` | ação avulsa em dado de cliente sem acesso aberto        | motivo de 10 a 500 caracteres, codificado em URI; categoria de `categoriaMotivoSchema` |
| `X-Parceiro-Filtro`               | telas com filtro de parceiro                            | não é escopo: só filtro. O escopo vem da sessão (RT-29)                                |

- **O que o BFF manda ao core** (SDD-00 §4.1): `Authorization: Bearer ${CORE_TOKEN_RETAGUARDA}`; `X-Ator: operador:<id>`; `X-Sessao-Operador: <id da sessão>` (proposta, para o core conferir que a sessão está viva e reconferir a matriz, RT-14); `X-Parceiro` quando a rota é de um parceiro; `X-Acesso` ou `X-Motivo` + `X-Categoria-Motivo` repassados; `X-Requisicao`; `X-Ip-Origem` (IP do socket, ou o último de `X-Forwarded-For` se `RETAGUARDA_CONFIAR_PROXY=1`); `X-Dispositivo`; `Idempotency-Key` repassada. Sem `X-Canal` (não é canal de cliente).
- **Tempo limite:** 5 s por chamada ao core; 10 s por pedido; 60 s em lote e exportação. `redirect: 'error'`. Toda resposta do core é validada pelo schema; resposta fora do schema vira `502 indisponivel`.

### 4.2 Login, sessão e sair

**Provedor:** OIDC, fluxo Authorization Code com PKCE, o BFF como cliente confidencial, com a conta corporativa da Sinergia (Google Workspace ou Microsoft Entra: ver DR-02). O mesmo provedor dá o SSO do CMS (D4) sem nada a mais: o atalho da retaguarda é só um link para o CMS, que faz o próprio login no mesmo provedor e já encontra a sessão corporativa aberta.

| Rota do BFF                          | O que faz                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/sessao/entrar?volta=`      | Gera `state`, `nonce` e `code_verifier`; grava num cookie `rt_oidc` (HttpOnly, Secure, SameSite=Lax, Path=/retaguarda/api/sessao, 10 min, assinado com HMAC `RETAGUARDA_SEGREDO_COOKIE`); responde `302` para o provedor com `prompt=select_account`. `volta` só aceita caminho relativo que começa com `/retaguarda/` (senão vira `/retaguarda/`).                                                                               |
| `GET /api/sessao/retorno?code&state` | Confere `state` contra o cookie; troca o código; valida o `id_token` (assinatura pelas chaves do provedor, `iss`, `aud`, `exp`, `nonce`, `auth_time`); exige segundo fator (RT-03); chama o core `POST /core/v1/admin/operadores/sessoes` (proposta); grava `__Host-rt_sessao`; apaga `rt_oidc`; `302` para `volta`. Em qualquer falha: `302` para `/retaguarda/entrar?erro=<código>` com um dos códigos da seção 7, sem detalhe. |
| `POST /api/sessao/demo`              | Só com `RETAGUARDA_LOGIN=demo` **e** `CORE_AMBIENTE` `dev` ou `demo`; corpo `{ operador: 'op-admin' \| 'op-suporte' \| 'op-consulta' }`. Fora disso: `404 nao_encontrado` (a rota não existe). Cria sessão com `segundo_fator = true` e grava trilha com `dispositivo = 'login-demo'`.                                                                                                                                            |
| `GET /api/inicio`                    | Moldura: operador (nome, e-mail), tipo de acesso, **menu** (os 10 itens, só os visíveis, na ordem do Tide), `sessao.expiraEm`, `sessao.ociosaEm` (para o relógio do topo), IP visto pelo BFF, contagem do sino (4.5.11), `organizacao`.                                                                                                                                                                                           |
| `POST /api/sessao/reautenticar`      | Responde `200 { url }` com a URL do provedor com `prompt=login` e `max_age=0`; a volta passa por `/api/sessao/retorno`, que renova `autenticado_em` na **mesma** sessão (o core expõe `POST /core/v1/admin/operadores/sessoes/{id}/reautenticacao`, proposta).                                                                                                                                                                    |
| `POST /api/sessao/sair`              | Encerra no core (`sair`), apaga o cookie, `204`. Idempotente.                                                                                                                                                                                                                                                                                                                                                                     |

**Cookie da sessão:** `__Host-rt_sessao`, segredo de 32 bytes em base64url, `HttpOnly; Secure; SameSite=Strict; Path=/`, sem `Max-Age` (morre com o navegador). Em `dev`, `rt_sessao` sem `Secure` e sem o prefixo. Fora de `dev`, o BFF não sobe sem HTTPS na frente (`RETAGUARDA_URL_PUBLICA` com `https://`). `Strict` é possível porque ninguém entra na retaguarda vindo de outro site, e a volta do provedor usa o `rt_oidc` (Lax), não o cookie da sessão.

**Prazos [proposta]:** inatividade de **15 min**; prazo absoluto de **8 h**; reautenticação vale **10 min** para as ações sensíveis. Ver DR-11.

### 4.3 Menu (fonte única)

A lista dos 10 itens e da área que governa cada um mora no pacote (proposta `ITENS_MENU_RETAGUARDA`, 4.6), usada pelo BFF para montar `/api/inicio` e pela tela para desenhar. A ordem é a do Tide: Dashboard · Onboarding · Ficha cadastral · Gestão de contas · Usuários · Download · Logs · Parametrizações · Solicitações Gerais · Ajuda.

| Item                | Aparece quando                         |
| ------------------- | -------------------------------------- |
| Dashboard           | sempre (cartões filtrados pela matriz) |
| Onboarding          | `onboarding › I`                       |
| Ficha cadastral     | `ficha › V`                            |
| Gestão de contas    | `contas › V`                           |
| Usuários            | `usuarios › V`                         |
| Download            | `download › V`                         |
| Logs                | `logs › V`                             |
| Parametrizações     | `parametrizacoes › V` ou Administrador |
| Solicitações Gerais | `solicitacoes › V`                     |
| Ajuda               | sempre                                 |

### 4.4 Rotas do core que o BFF chama

**Existentes nos SDDs** (o BFF só repassa, com as conferências da seção 2.4). Schemas entre parênteses são propostas dos SDDs de origem.

| Tela                                  | Rotas do core (`/core/v1/admin/...`)                                                                                                                                                                                                                                                                                                                       | SDD de origem  |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- |
| Dashboard                             | `GET /solicitacoes/contagem` (`contagemSolicitacoesSchema`)                                                                                                                                                                                                                                                                                                | SDD-08         |
| Onboarding                            | `GET /parceiros?situacao=ativo`; `GET /parceiros/{p}/empresas?busca`; `POST /parceiros/{p}/empresas` (`novaEmpresaSchema`); `POST /empresas/{e}/contas` (`novaContaSchema`)                                                                                                                                                                                | SDD-01         |
| Ficha cadastral                       | `PATCH /empresas/{e}` (`alterarEmpresaSchema`); `POST /empresas/{e}/situacao`                                                                                                                                                                                                                                                                              | SDD-01         |
| Acesso com motivo                     | `POST /acessos` (`abrirAcessoSchema`); `GET /acessos/{id}`; `POST /acessos/{id}/encerrar`                                                                                                                                                                                                                                                                  | SDD-10         |
| Gestão de contas                      | `GET /contas` (`filtrosContasAdminSchema`); `GET /contas/{c}`; `GET /contas/{c}/extrato`; `POST /contas/{c}/situacao`; bloqueios e liberações; `GET /perfis-tarifa`; `POST /contas/{c}/perfil-tarifa`; `GET /contas/{c}/tarifas`; `POST /tarifas/{t}/isencao`                                                                                              | SDD-03         |
| Gestão de contas                      | `GET`/`PUT /contas/{c}/faixas-aprovacao`; `GET /contas/{c}/limites`; `PUT /contas/{c}/limites`                                                                                                                                                                                                                                                             | SDD-04         |
| Gestão de contas (F)                  | `POST /ajustes` (`ajusteCoreSchema`, existe hoje); `POST /estornos` (`estornoCoreSchema`)                                                                                                                                                                                                                                                                  | SDD-00         |
| Usuários                              | `GET /pessoas?cpf=` (`pessoaAdminSchema`); `GET /contas/{c}/usuarios` (`vinculoDaContaSchema[]`); `PATCH /contas/{c}/usuarios/{v}` (`alterarVinculoSchema`); `POST /contas/{c}/masters/trocar` (`trocarMasterSchema`); `POST /pessoas/{pessoa}/sessoes/encerrar`; `POST /pessoas/{pessoa}/credencial/desbloquear`                                          | SDD-01         |
| Usuários (permissões)                 | `GET`/`PUT /contas/{c}/usuarios/{v}/acesso` (`alterarAcessoSchema`); `GET /contas/{c}/usuarios/{v}/acesso/versoes`; `GET /contas/{c}/acessos/historico`                                                                                                                                                                                                    | SDD-02         |
| Logs                                  | `GET /trilha` (`consultaTrilhaSchema`); `GET /trilha/{id}`; `GET /trilha/exportar`; `GET /pessoas/{pessoa}/trilha`; `GET /contas/{c}/historico`; `GET /trilha/integridade`; `GET /acessos?...`                                                                                                                                                             | SDD-10         |
| Parametrizações                       | `GET /parceiros`; `GET /parceiros/{p}/configuracao`; `GET /aprovacao/tipos`, `/aprovacao/papeis`, `/aprovacao/fluxos/{tipo}/versoes`, `/aprovacao/meus-papeis`; `POST /solicitacoes` (`abrirSolicitacaoSchema`); `GET /solicitacoes`, `/solicitacoes/caixa`, `/solicitacoes/{id}`; `POST /solicitacoes/{id}/aprovar`, `/reprovar`, `/reabrir`, `/cancelar` | SDD-01, SDD-08 |
| Parametrizações (pedido do Comercial) | `GET /comercial/pedidos`; `GET /comercial/pedidos/{id}`; `GET /comercial/pedidos/{id}/pre-cadastro`; `GET /comercial/pedidos/{id}/pacote`; `POST /comercial/pedidos/{id}/situacao`                                                                                                                                                                         | SDD-B2         |
| Solicitações Gerais                   | `GET /limites/pedidos?situacao&parceiro`; `POST /limites/pedidos/{id}/decisao`                                                                                                                                                                                                                                                                             | SDD-04         |

**Propostas novas deste SDD** (o core implementa; schemas em 4.6):

| Método e rota do core                                                              | Pedido                                | Resposta 2xx                     | Erros                                                                                                          |
| ---------------------------------------------------------------------------------- | ------------------------------------- | -------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `POST /core/v1/admin/operadores/sessoes`                                           | `criarSessaoOperadorSchema`           | `201 sessaoOperadorCriadaSchema` | 401 `operador_desconhecido`, 403 `operador_bloqueado`, 403 `segundo_fator_ausente`, 422 `recorte_indisponivel` |
| `GET /core/v1/admin/operadores/sessoes/{id}`                                       | — (cabeçalho com o hash)              | `200 sessaoOperadorSchema`       | 401 `sessao_invalida`                                                                                          |
| `POST /core/v1/admin/operadores/sessoes/{id}/reautenticacao`                       | `reautenticarOperadorSchema`          | `200 sessaoOperadorSchema`       | 401 `sessao_invalida`, 403 `operador_diferente`                                                                |
| `POST /core/v1/admin/operadores/sessoes/{id}/encerrar`                             | `{ motivo: 'sair' \| 'inatividade' }` | `200 { encerrada: boolean }`     | 401                                                                                                            |
| `GET /core/v1/admin/operadores?busca&situacao&cursor`                              | —                                     | `200 paginaOperadoresSchema`     | 401, 403                                                                                                       |
| `POST /core/v1/admin/operadores`                                                   | `novoOperadorSchema`                  | `201 operadorSchema`             | 400, 403, 409 `email_em_uso`                                                                                   |
| `PATCH /core/v1/admin/operadores/{id}`                                             | `alterarOperadorSchema`               | `200 operadorSchema`             | 403, 404 `operador_inexistente`, 409 `conflito_versao`, 422 `ultimo_administrador`, 422 `acao_sobre_si`        |
| `PUT /core/v1/admin/operadores/{id}/acesso`                                        | `alterarAcessoOperadorSchema`         | `200 acessoOperadorSchema`       | 400 `matriz_invalida`, 403, 404, 409, 422 `acao_sobre_si`                                                      |
| `POST /core/v1/admin/operadores/{id}/sessoes/encerrar`                             | `{ motivo }`                          | `200 { encerradas: number }`     | 403, 404                                                                                                       |
| `GET /core/v1/admin/painel?parceiro`                                               | —                                     | `200 painelRetaguardaSchema`     | 401, 403                                                                                                       |
| `GET /core/v1/admin/empresas?busca&parceiro&cursor`                                | —                                     | `200 paginaFichasSchema`         | 400 (busca com menos de 3 caracteres)                                                                          |
| `GET /core/v1/admin/empresas/{e}`                                                  | — (exige acesso ou motivo)            | `200 fichaCadastralSchema`       | 404 `empresa_inexistente`                                                                                      |
| `GET /core/v1/admin/pessoas?busca&parceiro&situacao&cursor`                        | —                                     | `200 paginaPessoasAdminSchema`   | 400                                                                                                            |
| `GET /core/v1/admin/pessoas/{pessoa}/vinculos`                                     | — (exige acesso ou motivo)            | `200 vinculosDaPessoaSchema`     | 404 `pessoa_inexistente`                                                                                       |
| `GET/POST /core/v1/admin/grupos-contas`, `PATCH /core/v1/admin/grupos-contas/{id}` | `grupoContasSchema`                   | `200`/`201 grupoContasSchema`    | 404, 409 `conflito_versao`                                                                                     |

Por que `empresas` e `pessoas` de busca global: o SDD-01 só tem busca de empresa **por parceiro** e de pessoa **por CPF**; a Ficha cadastral e Usuários pedem busca por razão social, CNPJ, nome, CPF ou e-mail, com filtro de parceiro opcional (handoff 4.3 e 4.5). As listas devolvem só o mínimo (nome, CNPJ/CPF mascarado, parceiros, situação) e gravam `acesso_lista_cliente` (SDD-10 R-06).

`GET /admin/painel` é **agregado** (contagens, somas), sem dado de cliente; não exige motivo (Q14.6: dashboards agregados livres).

### 4.5 Rotas do BFF, tela a tela

Coluna "Exige": área › caixa (2.3); **M** = motivo (acesso aberto ou avulso); **R** = reautenticação recente; **K** = `Idempotency-Key`.

#### 4.5.1 Dashboard

| Rota do BFF                 | Exige         | Core                                                     | Resposta                                                        |
| --------------------------- | ------------- | -------------------------------------------------------- | --------------------------------------------------------------- |
| `GET /api/painel?parceiro=` | dashboard › V | `GET /admin/painel` + `GET /admin/solicitacoes/contagem` | `painelRetaguardaSchema` com os cartões que o operador pode ver |

Cartões (do print): Contas ativas (com variação do mês), Fichas cadastrais (novas hoje), Operadores bloqueados (= **usuários do IB** com credencial bloqueada; o nome vem do print), Solicitações pendentes por tipo (Favorecidos, Limites, Tarifa manutenção), Métricas (saldo médio/mês, YoY, ticket médio). O BFF tira do resultado o cartão cuja área de destino o operador não vê (handoff 4.1, regra de proposta). Filtro de parceiro: "Todos" ou um parceiro (proposta do handoff, coerente com Q14.6). Cartão "Apps nas lojas": lugar reservado, dado de outro SDD (DR-10). Métricas: ver DR-14.

#### 4.5.2 Onboarding

| Rota do BFF                                  | Exige                | Core                                                                                           |
| -------------------------------------------- | -------------------- | ---------------------------------------------------------------------------------------------- |
| `GET /api/onboarding/parceiros`              | onboarding › I       | `GET /admin/parceiros?situacao=ativo` (só ativos, handoff 4.2)                                 |
| `GET /api/onboarding/empresas?parceiro&cnpj` | onboarding › I       | `GET /admin/parceiros/{p}/empresas?busca=<cnpj>` (lista; reaproveita ficha existente)          |
| `POST /api/onboarding`                       | onboarding › I, M, K | `POST /admin/parceiros/{p}/empresas` (se a empresa é nova) e `POST /admin/empresas/{e}/contas` |

Pedido (proposta `onboardingSchema`): `{ parceiro, empresa: { existente: id } | { nova: novaEmpresaSchema }, conta: dados de `novaContaSchema` (modelo movimento/escrow, etc.), master: pessoa (CPF, nome, e-mail, celular), motivo, categoria: 'onboarding' }`. O Master é obrigatório (Q14.8; o schema recusa sem ele). CPF que já existe vira só vínculo novo, mantendo senha e token (Q14.5): quem decide é o core (SDD-01).

Orquestração: duas escritas no core, **sem transação entre elas**. Chaves derivadas da chave da tela `K`: `K:empresa` e `K:conta`. Se a segunda falhar, a tela mostra o erro e o operador repete com a **mesma** `K`: a empresa já criada volta pela idempotência e só a conta é tentada de novo (RT-21). Resposta: `201 { empresa, conta, master }`.

**Condições para a conta movimentar (Ajuste 01, decisão do Tide de 19/12/2026; cartão P101-PO-AJUSTE-01-ATIVACAO-CONTA; histórias H19.3 e H14.2).** Na v1, a Sinergia conduz o Onboarding aqui. O `POST /api/onboarding` **salva a proposta mesmo incompleta**: a conta volta `em_abertura` e **não movimenta** (SDD-03, C-33 e C-34). A tela mostra o que falta, e a conta só passa a movimentar quando as duas condições do SDD-01 (R-35) estão cumpridas e alguém da Sinergia pede a liberação:

| Rota do BFF                                           | Exige                | Core                                                                                                                                           |
| ----------------------------------------------------- | -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /api/onboarding/empresas/{e}/validacao`         | onboarding › I, M, K | `POST /admin/empresas/{e}/verificacao` (marca a validação da empresa titular)                                                                  |
| `POST /api/onboarding/contas/{c}/masters/{v}/poderes` | onboarding › I, M, K | `POST /admin/contas/{c}/usuarios/{v}/poderes` (poderes do Master **nesta conta**)                                                              |
| `POST /api/onboarding/contas/{c}/liberar`             | onboarding › I, M, K | `POST /admin/contas/{c}/situacao` com `ativa`, motivo e `referenciaEvidencias` (SDD-03, C-37); o core confere a R-35 (`422 ativacao_pendente`) |

Regras desta parte:

- Parceiro ativo (passo 1) **não** substitui a validação da empresa titular.
- CPF que já existe reaproveita a identidade (Q14.5), mas os poderes de Master são confirmados de novo **para esta conta**; confirmação de outra conta, empresa ou parceiro não conta.
- Nada de um parceiro aparece na proposta de outro (o mesmo CNPJ em dois parceiros são duas empresas, cada uma com a sua validação).
- Na demonstração (`CORE_AMBIENTE=demo`), as contas da semente já vêm liberadas com marcações de dados fictícios; a tela mostra o selo "demonstração", e isso **não é prova de validação real** (SDD-01, R-37).
- **Quem registra a ativação (Ajuste 05, decisão do Tide de 19/12/2026; cartão P105-PO-AJUSTE-05-OPERADOR-ATIVACAO; H19.3).** O **mesmo operador**, se autorizado, pode validar a empresa, confirmar os poderes do Master e liberar a conta. **Não há segunda aprovação obrigatória** no fluxo padrão da v1: a liberação não abre solicitação do SDD-08 e o BFF não exige outra pessoa. O pedido de liberação leva motivo e a **referência às evidências** conferidas; o core registra operador, data, decisão e referência na trilha (SDD-03, C-36 e C-37). Isso é decisão de produto e **não dispensa** exigência que se aplique à operação real (DR-20); também **não muda** o workflow de aprovação do parceiro (X9, SDD-08).
- A exigência da caixa (só "Incluir" de onboarding) é provisória: **qual** caixa torna o operador "autorizado" é dúvida para o Tide (DR-20).
- **Segunda aprovação parametrizável (Ajuste 06, decisão do Tide de 19/12/2026; cartão P106-PO-AJUSTE-06-SEGUNDA-APROVACAO; H19.3).** O modo de um operador acima é o **padrão**, não o único. Em Parametrizações, no contexto do parceiro, a Sinergia pode ligar "Exigir segunda aprovação na abertura da conta PJ" (desligada por padrão); a mudança é uma alteração de configuração e passa pelo workflow (SDD-08, `parceiro.configuracao.alterar`). Com a opção **ligada**, o `liberar` não ativa a conta: abre a solicitação `conta.ativar` (SDD-08, 3.11), e um **segundo** operador autorizado, diferente do primeiro, aprova pela rota abaixo. O BFF lê a opção só para escolher a chamada; quem decide é o core, que recusa a ativação direta (`422 segunda_aprovacao_exigida`) e a abertura com a opção desligada (`422 segunda_aprovacao_desligada`). Nenhum modo dispensa as validações acima, mudar a opção não libera solicitação que já aguarda aprovação, e isto **não** é a aprovação do parceiro novo nem a de transações do IB (SDD-03, C-39 a C-42; SDD-08, R-22 a R-26).

| Rota do BFF (Ajuste 06)                                     | Exige                | Core                                                                                                                         |
| ----------------------------------------------------------- | -------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `POST /api/onboarding/contas/{c}/liberar` (opção ligada)    | onboarding › I, M, K | `POST /admin/solicitacoes` com `conta.ativar`, motivo e `referenciaEvidencias`; a tela mostra "Aguardando segunda aprovação" |
| `POST /api/onboarding/ativacoes/{s}/aprovar` ou `/reprovar` | onboarding › I, M, K | `POST /admin/solicitacoes/{s}/aprovar` ou `/reprovar` (SDD-08 4.2); o core recusa quem abriu (`422 aprovar_propria`)         |

**Escrow v1: abrir com modelo fixo (Ajuste 08, decisão do Tide de 19/12/2026; cartão P108-PO-AJUSTE-08-ESCROW-ABERTURA; H19.3).** Na v1, além da conta PJ de movimento, a Sinergia abre aqui, na retaguarda (back-office único), a **conta escrow básica**. A tela é o mesmo Onboarding, com o modelo "Escrow" escolhido e um bloco a mais, o **acordo**, em campos próprios (SDD-03, 3.7 e C-47 a C-54):

| Campo do acordo                         | O que a tela pede                                                                  |
| --------------------------------------- | ---------------------------------------------------------------------------------- |
| Modelo                                  | fixo, "Condição única" (não há escolha nem editor de regras); a versão vem do core |
| Operação                                | referência (por exemplo, número do contrato) e descrição curta                     |
| Empresa titular e parceiro              | vêm da proposta; têm de ser distintos (o core recusa com `titular_igual_parceiro`) |
| Depositante                             | nome e CPF ou CNPJ                                                                 |
| Beneficiário                            | nome e CPF ou CNPJ, identificado já na abertura                                    |
| Valor                                   | em reais; o BFF converte para centavos (R-04 do SDD-00)                            |
| Prazo                                   | data limite, depois de hoje                                                        |
| Condição                                | uma só: o fato que precisa acontecer                                               |
| Responsável autorizado pela confirmação | papel (depositante, beneficiário ou terceiro), nome e CPF                          |
| Observação                              | texto livre opcional que só explica; não muda regra nenhuma                        |

| Rota do BFF (Ajuste 08)                        | Exige                | Core                                                                                               |
| ---------------------------------------------- | -------------------- | -------------------------------------------------------------------------------------------------- |
| `POST /api/onboarding` (modelo escrow)         | onboarding › I, M, K | o mesmo de hoje; o `POST .../contas` leva `acordoEscrow`, que pode estar incompleto (SDD-03, C-50) |
| `GET /api/onboarding/contas/{c}/acordo-escrow` | onboarding › I       | `GET /admin/contas/{c}/acordo-escrow` (dados, versão e o que falta)                                |
| `PUT /api/onboarding/contas/{c}/acordo-escrow` | onboarding › I, M, K | `PUT /admin/contas/{c}/acordo-escrow` com `versaoAtual` (só com a conta em abertura)               |

Regras desta parte:

- **Valem todas as regras de cima**: a conta escrow nasce em abertura, a validação da empresa e os poderes do Master são conferidos, o `liberar` segue o modo do parceiro (um operador ou segunda aprovação, Ajustes 05 e 06) e o tarifário padrão entra com versão (Ajuste 07). O escrow não cria outro caminho de aprovação.
- **Campos essenciais ausentes impedem concluir a abertura.** A proposta pode ser salva com o acordo incompleto, mas o `liberar` (e a aprovação da `conta.ativar`) recebe do core `422 ativacao_pendente` com `acordo_escrow` e a lista do que falta; a tela mostra essa lista junto com a das validações.
- **Versão registrada:** o acordo guarda a versão do modelo com que foi aberto; modelo novo não muda acordo já aberto. Cada correção em abertura vira versão nova do acordo, com motivo; depois que a conta é liberada, o acordo não muda (`409 acordo_fechado`).
- **Este ajuste não define a saída do dinheiro** (depósito, confirmação, liberação ao beneficiário, devolução): pedidos 09 e 10 (SDD-03, D3-20). Também não muda código nem libera produção (SDD-03, C-54). As dúvidas do acordo estão na D3-19 a D3-22 do SDD-03.

Não entram na v1: a **lista** de documentos e de verificações (o core guarda só o resultado; DR-20), usuários além do Master (handoff 4.2 [aberto]; ver DR-05).

**Campos do Onboarding e exemplo fictício (Ajuste 17, cartão P117-PO-AJUSTE-17-DICIONARIO-EMPRESA-CONTA; E14/H14.2, E19/H19.3).** Os campos da tela seguem os dicionários da **empresa titular** e do **Master inicial** (SDD-01, 3.3.4) e da **conta PJ** (SDD-03, 5, "Dicionário de campos da conta PJ"); para conta `escrow`, o dicionário do acordo do Ajuste 08. São três registros separados: a empresa, a conta que aponta para ela e o Master, que é um acesso de uma pessoa à conta, sem repetir os dados da pessoa. **Saldo, situação e protocolo não são campos do formulário**: o core gera. O exemplo abaixo usa só dados inventados, com o pedido e a resposta separados; os dois só ilustram e **não mudam** o `onboardingSchema` (4.6), que depende da conciliação dos contratos de abertura (SDD-01, D-A17.1).

Pedido (o que o operador envia), empresa nova:

```json
{
  "parceiro": "aurora",
  "empresa": {
    "nova": {
      "cnpj": "<CNPJ fictício, 14 posições>",
      "razaoSocial": "Padaria Exemplo Ltda",
      "nomeFantasia": "Pão Exemplo"
    }
  },
  "conta": { "modelo": "movimento", "categoria": "Conta PJ Empresarial" },
  "master": {
    "cpf": "<CPF fictício>",
    "nome": "Maria Exemplo",
    "email": "maria@exemplo.invalid",
    "celular": "(11) 90000-0000"
  },
  "motivo": "Abertura pedida pelo parceiro",
  "categoria": "onboarding"
}
```

Resposta (o que o core devolve; nada disso veio do formulário além do que já estava no pedido):

```json
{
  "empresa": {
    "id": "emp-exemplo-1",
    "cnpjMascarado": "<CNPJ mascarado>",
    "razaoSocial": "Padaria Exemplo Ltda",
    "situacao": "ativa",
    "verificacao": "pendente"
  },
  "conta": {
    "id": "cta-exemplo-1",
    "titular": "Padaria Exemplo Ltda",
    "agencia": "0001",
    "numero": "<gerado pelo core>",
    "modelo": "movimento",
    "situacao": "em_abertura",
    "abertaEm": "2026-12-20",
    "perfilTarifa": "padrao-aurora",
    "saldoCentavos": 0
  },
  "master": {
    "id": "vin-exemplo-1",
    "nome": "Maria Exemplo",
    "cpfMascarado": "***.000.000-**",
    "tipoAcesso": "master",
    "situacao": "convite",
    "poderesConfirmados": false
  }
}
```

Diferenças que importam: o pedido não traz `titular`, `numero`, `situacao`, saldo nem protocolo; a resposta traz o titular copiado da razão social, o número gerado, a conta `em_abertura` com saldo 0, a empresa com validação `pendente` e o Master em `convite`, sem poderes confirmados. Os nomes exatos dos campos da resposta saem do cartão de contratos.

#### 4.5.3 Ficha cadastral

| Rota do BFF                             | Exige             | Core                                                                         |
| --------------------------------------- | ----------------- | ---------------------------------------------------------------------------- |
| `GET /api/fichas?busca&parceiro&cursor` | ficha › V         | `GET /admin/empresas` (proposta, lista)                                      |
| `POST /api/acessos`                     | V da área do alvo | `POST /admin/acessos` (SDD-10; a tela abre o modal de motivo antes da ficha) |
| `POST /api/acessos/{id}/encerrar`       | —                 | `POST /admin/acessos/{id}/encerrar`                                          |
| `GET /api/fichas/{empresa}`             | ficha › V, M      | `GET /admin/empresas/{e}` (proposta)                                         |
| `PATCH /api/fichas/{empresa}`           | ficha › I, M, K   | `PATCH /admin/empresas/{e}` com `versaoAtual`                                |
| `GET /api/fichas/{empresa}/historico`   | ficha › V, M      | `GET /admin/trilha?alvoTipo=empresa&alvoId=`                                 |
| `GET /api/fichas/exportar?...`          | ficha › E         | lista paginada, CSV (4.5.6)                                                  |

Abas da ficha (Empresa, Endereço, Representantes e sócios, Documentos, Contas, Histórico) são **prévia** (handoff 4.3); a v1 entrega Empresa, Contas e Histórico, que já existem no core.

**Aba Documentos: documentos da entidade e dos representantes (Ajuste 19, cartão P119-PO-AJUSTE-19-DOCUMENTOS-ENTIDADE; E19/F19.4, H19.3; complementa os Ajustes 16 a 18).** Este trecho só descreve como a aba deve funcionar quando for construída. Não cria rota nem contrato e não muda o que a v1 entrega (a aba continua prévia, e a 4.5.2 continua sem a lista na v1). Vale para os dois cadastros que a Sinergia conduz: o do **parceiro** (H14.1) e o da **empresa titular** da conta PJ (4.5.2). Nos dois casos, "entidade" é a empresa cadastrada, sempre dentro de um único parceiro.

1. **Dois grupos separados.**
   - **Documentos da entidade:** ato constitutivo, alterações e atos de designação, conforme o caso. Ficam ligados à entidade, não a uma pessoa.
   - **Documentos de cada representante:** ficam ligados à pessoa **e** à entidade que ela representa. Cada representante tem duas provas diferentes, que não se substituem:
     - **prova de identidade:** mostra quem a pessoa é;
     - **prova de poderes:** mostra que ela pode agir pela entidade (ato societário, nomeação ou procuração, conforme o caso).
2. **A prova de poderes aponta para o vínculo certo.** Ela diz qual entidade a pessoa representa e, quando houver, até quando vale e quais são os limites (por exemplo: só assina em conjunto, só até um valor, só para abrir conta). Uma procuração para a empresa A não vale para a empresa B, mesmo com o mesmo CPF e o mesmo parceiro (mesma regra da 4.5.2).
3. **Ser Master não é ser representante.** Master é um tipo de acesso ao IB, não um poder sobre a empresa. A ficha não presume que todo Master representa a empresa: só conta como representante quem tem prova de poderes conferida para aquela entidade. A confirmação dos poderes do Master para a conta (4.5.2) usa essa prova; sem ela, a confirmação não é marcada.
4. **Sem lista única.** Os documentos exigidos dependem do arranjo (tipo de empresa, forma de representação, parceiro ou empresa titular) e da instituição responsável pela conta. A ficha confere contra a lista do arranjo, não contra uma lista igual para todos. Qual é essa lista é dúvida para o Tide (DR-21).
5. **O que se registra de cada documento:**

   | Informação              | O que é                                                                                                    |
   | ----------------------- | ---------------------------------------------------------------------------------------------------------- |
   | Tipo                    | Qual documento é (ato constitutivo, alteração, procuração, identidade etc.)                                |
   | Referência segura       | Um código interno que aponta para o arquivo guardado; nunca o arquivo, um link aberto ou o número completo |
   | Versão                  | Documento novo vira versão nova; a anterior fica guardada, não é apagada                                   |
   | Vigência                | Início e fim, quando o documento tem prazo (procuração, mandato)                                           |
   | Situação de conferência | Proposta: pendente, conferido, recusado (com motivo) ou vencido                                            |
   | Responsável e data      | Quem da Sinergia conferiu e quando                                                                         |

6. **Quem vê e o que fica registrado.** Ver e conferir documentos depende do papel do operador (matriz da 2.3). Toda abertura de documento pede motivo e fica no histórico de acessos (mesma regra da ficha, SDD-10), com quem, quando e qual documento. **Nunca aparecem** arquivo, número completo de documento ou link aberto em registros técnicos, exemplos de resposta ou documentação: os exemplos usam dados fictícios e números mascarados (8.2).
7. **Pendência impede ativar, não impede salvar.** Faltando documento obrigatório do arranjo, ou com documento obrigatório recusado ou vencido, a ficha **salva normalmente como rascunho**, mas não se marca a validação da entidade nem a confirmação dos poderes. Assim a conta não sai de "em abertura" (Ajuste 01, 4.5.2) e o parceiro não é ativado (H14.1). A tela mostra o que falta.
8. **Só documentação.** Este trecho não anexa dado real nem muda código. Rotas, contrato e tabela da aba entram num cartão próprio depois da resposta à DR-21.

#### 4.5.4 Gestão de contas

| Rota do BFF                                                                                  | Exige               | Core                                                                                                                                                                                     |
| -------------------------------------------------------------------------------------------- | ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/contas?busca&parceiro&situacao&modelo&gerente&aberturaDe&aberturaAte&grupo&cursor` | contas › V          | `GET /admin/contas` (SDD-03), com coluna e filtro **Parceiro** (X3)                                                                                                                      |
| `POST /api/contas/selecao`                                                                   | contas › V          | resolve "Selecionar todos que correspondem ao filtro" em ids, paginando; **máximo 200** (RT-25)                                                                                          |
| `GET /api/contas/temas`                                                                      | contas › V          | catálogo fixo no pacote: Limite de aprovação, Dados da conta, Usuários, Tarifário (Boletos registrados: DR-15)                                                                           |
| `POST /api/contas/temas/{tema}`                                                              | contas › V, M       | corpo `{ contas: id[] (1..200) }`; o BFF chama a leitura do tema por conta (4 em paralelo) e junta numa tabela                                                                           |
| `POST /api/contas/lote`                                                                      | contas › I, M, K    | `loteContasSchema` `{ tema, acao, contas[1..200], dados, versoes? }`; uma escrita no core por conta, chave `K:<conta>`; resposta `resultadoLoteSchema` com o resultado de **cada** conta |
| `POST /api/contas/{conta}/situacao`                                                          | contas › I, M, K    | `POST /admin/contas/{c}/situacao`                                                                                                                                                        |
| `POST /api/contas/{conta}/ajustes`                                                           | contas › F, M, R, K | `POST /admin/ajustes`                                                                                                                                                                    |
| `POST /api/contas/{conta}/estornos`                                                          | contas › F, M, R, K | `POST /admin/estornos`                                                                                                                                                                   |
| `POST /api/contas/{conta}/bloqueios`, `POST /api/bloqueios/{b}/liberacoes`                   | contas › F, M, R, K | SDD-03                                                                                                                                                                                   |
| `GET /api/contas/{conta}/extrato?de&ate`                                                     | contas › V, M       | `GET /admin/contas/{c}/extrato`                                                                                                                                                          |
| `GET /api/contas/exportar?...`, `POST /api/contas/temas/{tema}/exportar`                     | contas › E          | CSV (4.5.6)                                                                                                                                                                              |
| `GET/POST /api/grupos-contas`, `PATCH /api/grupos-contas/{id}`                               | contas › V / I, K   | proposta `grupos-contas`                                                                                                                                                                 |

Temas e o que cada um lê e escreve:

| Tema                 | Leitura por conta                                                                                         | Escrita (lote ou linha)                                    |
| -------------------- | --------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| Limite de aprovação  | `GET /admin/contas/{c}/faixas-aprovacao` (SDD-04) + aprovadores aptos de `GET /admin/contas/{c}/usuarios` | `PUT /admin/contas/{c}/faixas-aprovacao`                   |
| Dados da conta       | `GET /admin/contas/{c}` (SDD-03)                                                                          | `POST /admin/contas/{c}/situacao` (encerrar, bloquear)     |
| Usuários (por conta) | `GET /admin/contas/{c}/usuarios` (SDD-01)                                                                 | nenhuma em lote; por linha leva a Usuários                 |
| Tarifário            | `GET /admin/contas/{c}/tarifas` + perfil vigente (SDD-03)                                                 | `POST /admin/contas/{c}/perfil-tarifa`; isenção por tarifa |

"Excluir" no rodapé do print **não apaga**: na v1 o BFF não oferece rota de excluir conta; encerrar é `situacao` (SDD-03). Ver DR-15.

#### 4.5.5 Usuários

| Rota do BFF                                          | Exige                     | Core                                                                                                                           |
| ---------------------------------------------------- | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `GET /api/usuarios?busca&parceiro&situacao&cursor`   | usuarios › V              | `GET /admin/pessoas` (proposta, lista)                                                                                         |
| `GET /api/usuarios/{pessoa}`                         | usuarios › V, M           | `GET /admin/pessoas/{pessoa}/vinculos` (proposta): parceiro → contas, tipo de acesso, situação, último acesso, sessões abertas |
| `PATCH /api/contas/{conta}/usuarios/{vinculo}`       | usuarios › I, M, K        | `PATCH /admin/contas/{c}/usuarios/{v}` (bloquear, desbloquear, inativar)                                                       |
| `POST /api/usuarios/{pessoa}/credencial/desbloquear` | usuarios › I, M, K        | SDD-01                                                                                                                         |
| **`POST /api/usuarios/{pessoa}/sessoes/encerrar`**   | usuarios › I, M, K        | `POST /admin/pessoas/{pessoa}/sessoes/encerrar` com `{ parceiro? }`                                                            |
| `GET /api/contas/{conta}/usuarios/{vinculo}/acesso`  | usuarios › V, M           | SDD-02                                                                                                                         |
| `PUT /api/contas/{conta}/usuarios/{vinculo}/acesso`  | usuarios › I, M, **R**, K | SDD-02 (editar no lugar do Master, resposta c)                                                                                 |
| **`POST /api/contas/{conta}/masters/trocar`**        | usuarios › I, M, **R**, K | `POST /admin/contas/{c}/masters/trocar` (`trocarMasterSchema`)                                                                 |
| `GET /api/usuarios/exportar?...`                     | usuarios › E              | CSV                                                                                                                            |

**Encerrar todas as sessões** (Q14.10, X8): o pedido do BFF é `{ parceiro?: id }` com o motivo no cabeçalho. Sem `parceiro`, o core encerra a pessoa **em todos os parceiros** (SDD-01 R-21); com `parceiro`, só naquele. A tela mostra "N sessões encerradas" (`encerradas`, pode ser 0). A pessoa cai no próximo pedido ao BFF do IB, em até 10 s (cache de sessão do B1, D-B03).

**Troca de Master** (Q14.8): pedido = `trocarMasterSchema` do SDD-01 (`anterior`, `novo` = vínculo existente ou convite por CPF, `situacaoAnterior` = `cancelado` ou `operador`). O BFF exige reautenticação de até 10 min (RT-05) e motivo. O core faz tudo numa transação (SDD-01 R-25): promove o novo, rebaixa ou cancela o anterior, encerra as sessões do anterior **naquela conta**, e grava `master.trocar` com o mesmo `requisicao_id` (SDD-10 R-14). Conta que ficaria sem Master: `422 ultimo_master` (repassado). Sem workflow na v1 (DR-04).

#### 4.5.6 Download (prévia) e exportações

- Toda exportação na v1 é **entregue direto** na resposta (SDD-10 §8.3): `Content-Type: text/csv; charset=utf-8`, BOM, separador `;`, `Content-Disposition: attachment; filename="<area>-<aaaammdd-hhmm>.csv"`. Até 50 000 linhas (igual à trilha, SDD-10); acima disso `422 exportacao_grande_demais` e a tela pede um filtro menor.
- O BFF pagina o core e escreve a resposta em fluxo, sem montar o arquivo em memória.
- Cada exportação grava trilha `retaguarda.exportar` com área, filtro (sem dado pessoal) e quantidade de linhas (exportação da trilha usa a do SDD-10, `logs.exportar`).
- CPF sai mascarado em toda exportação (`cpf_meio`, SDD-01); CPF completo nunca é exportado.
- A tela **Download** existe no menu e, na v1, mostra só o texto de prévia ("as exportações são baixadas na hora"). Central com arquivos guardados, validade e aviso no sino é prévia do handoff (4.6) e fica para quando o Tide decidir (DR-16). Não há rota `/api/downloads` na v1.

#### 4.5.7 Logs

Rotas do SDD-10 §4.7, sem mudança: `GET /api/logs`, `GET /api/logs/{id}`, `GET /api/logs/exportar` (logs › E), `GET /api/logs/integridade`, mais `GET /api/logs/acessos` (lista de acessos com motivo, `GET /admin/acessos`). Exige logs › V. Logs **não exige motivo** (SDD-10: `logs.consultar` é exceção ao motivo), mas grava `logs.consultar`. O BFF troca `operador:<id>` pelo nome do operador (cache 5 min) e, para operador de parceiro (recorte futuro), devolve "Sinergia" no lugar do nome dos operadores da Sinergia (SDD-02 R-23).

Visão extra de segurança: `GET /api/logs/seguranca?de&ate` (logs › V) lista `login_operador_tentativa` e `seguranca.recusa` (SDD-02 D-13 recomenda uma visão de segurança na retaguarda).

#### 4.5.8 Parametrizações

**Parceiros** (cadastro único, X1 e X11):

| Rota do BFF                                                         | Exige                                        | Core                                                                                                 |
| ------------------------------------------------------------------- | -------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `GET /api/parceiros?busca&situacao`                                 | parametrizacoes › V                          | `GET /admin/parceiros`                                                                               |
| `GET /api/parceiros/{p}`                                            | parametrizacoes › V                          | `GET /admin/parceiros/{p}` + `GET /admin/parceiros/{p}/configuracao` + solicitação aberta no alvo    |
| `POST /api/parceiros`                                               | parametrizacoes › I, K                       | `POST /admin/solicitacoes` tipo `parceiro.cadastrar` (3 aprovadores em paralelo, D2)                 |
| `POST /api/parceiros/{p}/alteracoes`                                | parametrizacoes › I, K                       | `POST /admin/solicitacoes` tipo `parceiro.alterar` ou `parceiro.configuracao.alterar`                |
| `POST /api/parceiros/{p}/dominios`, `.../dominios/{host}/desativar` | parametrizacoes › I, K                       | solicitação `parceiro.dominio.incluir` / `.desativar`                                                |
| `POST /api/parceiros/{p}/situacao`                                  | parametrizacoes › I, K                       | solicitação `parceiro.situacao.alterar` (suspender derruba todas as sessões ao aplicar, SDD-01 R-06) |
| `GET /api/comercial/pedidos?...`, `GET /api/comercial/pedidos/{id}` | parametrizacoes › V (+ M no detalhe, SDD-B2) | SDD-B2                                                                                               |
| `GET /api/comercial/pedidos/{id}/pre-cadastro`                      | parametrizacoes › I, M                       | SDD-B2: dados que **pré-preenchem** o "Novo parceiro" (D5)                                           |
| `GET /api/cms/entrar?parceiro=`                                     | parametrizacoes › V                          | nenhum: `302` para `CMS_URL_PUBLICA` (o CMS faz o próprio login no mesmo provedor, D4)               |

"Novo parceiro a partir do pedido" (deixado pelo SDD-B2): a tela pede o pré-cadastro, o operador completa domínio, canais e produtos (D5) e envia; o BFF abre a solicitação `parceiro.cadastrar` com `origem = { pedidoComercial: id }`. Ao abrir, o BFF muda a situação do pedido para a que o SDD-B2 define para "virou parceiro" (`POST /admin/comercial/pedidos/{id}/situacao`), com a chave `K:pedido`.

**Aprovações** (SDD-08; caixa de entrada das caixinhas): `GET /api/solicitacoes?visao=para_decidir|minhas|para_resolver|decididas`, `GET /api/solicitacoes/{id}`, `POST /api/solicitacoes/{id}/aprovar` (**R**, K), `/reprovar` (R, K, motivo no corpo), `/reabrir` (K), `/cancelar` (K). Fluxos e papéis: `GET /api/aprovacao/tipos|papeis|fluxos/{tipo}`; mudar fluxo ou papel abre solicitação `aprovacao.fluxo.alterar` / `aprovacao.papel.alterar` (parametrizacoes › I). Quem decide cada caixinha é o core, pelo papel (SDD-08); o BFF só esconde o botão de quem não é membro (`/aprovacao/meus-papeis`).

**Operadores** (só Administrador):

| Rota do BFF                                  | Exige               | Core (proposta)                                               |
| -------------------------------------------- | ------------------- | ------------------------------------------------------------- |
| `GET /api/operadores?busca&situacao&cursor`  | Administrador       | `GET /admin/operadores`                                       |
| `POST /api/operadores`                       | Administrador, R, K | `POST /admin/operadores`                                      |
| `PATCH /api/operadores/{id}`                 | Administrador, R, K | `PATCH /admin/operadores/{id}` (nome, tipo, situação)         |
| `PUT /api/operadores/{id}/acesso`            | Administrador, R, K | `PUT /admin/operadores/{id}/acesso` (matriz, motivo no corpo) |
| `POST /api/operadores/{id}/sessoes/encerrar` | Administrador, K    | `POST /admin/operadores/{id}/sessoes/encerrar`                |

#### 4.5.9 Solicitações Gerais

Pedidos de **clientes do IB** que dependem da Sinergia (handoff 4.9). Na v1 só existe o tipo **Limites** (pedido de aumento acima do máximo, SDD-04); Favorecidos e Tarifa manutenção, que aparecem no print do Dashboard, não têm regra nem dado no core (DR-17).

| Rota do BFF                                                          | Exige                  | Core                                                             |
| -------------------------------------------------------------------- | ---------------------- | ---------------------------------------------------------------- |
| `GET /api/solicitacoes-gerais?tipo=limites&situacao&parceiro&cursor` | solicitacoes › V       | `GET /admin/limites/pedidos`                                     |
| `POST /api/solicitacoes-gerais/limites/{id}/decisao`                 | solicitacoes › P, M, K | `POST /admin/limites/pedidos/{id}/decisao` (reprovar com motivo) |
| `GET /api/solicitacoes-gerais/exportar?...`                          | solicitacoes › E       | CSV                                                              |

Não usa o workflow do SDD-08 (que é de mudanças da Sinergia); ver DR-17.

#### 4.5.10 Ajuda

Sem rota no BFF na v1: o conteúdo de ajuda da retaguarda é estático no front (prévia, handoff 4.10). A Ajuda que o cliente vê no IB é do CMS, não daqui.

#### 4.5.11 Sino

`GET /api/notificacoes` → `{ solicitacoesParaDecidir, solicitacoesParaResolver, pedidosLimitePendentes, alertas[] }`, a partir de `GET /admin/solicitacoes/contagem` (SDD-08) e `GET /admin/limites/pedidos?situacao=pendente` (só a contagem). Cada contagem só aparece se o operador vê a área. Alertas na v1: `acessos_em_excesso` do próprio operador (SDD-10). Atualização: a tela pede a cada 60 s (sem conexão aberta na v1).

### 4.6 Propostas de contrato (não editar o pacote neste cartão)

Arquivo novo proposto: `packages/contratos/src/retaguarda.ts`. Formato aproximado, para o cartão do arquiteto que vai criar o código. Reusa `identificadorSchema`, `textoSchema` (`comum.ts`), `motivoSchema` e `categoriaMotivoSchema` (`core-trilha.ts`, SDD-10), `parceiroIdSchema` e `cpfSchema` (`core-identidade.ts`, SDD-01), `alterarAcessoSchema` (`permissoes.ts`, SDD-02), `trocarMasterSchema` (SDD-01), `ajusteCoreSchema` (existe hoje em `core-contas.ts`).

```ts
export const CATALOGO_RETAGUARDA_VERSAO = 1

export const areaRetaguardaSchema = z.enum([
  'dashboard',
  'onboarding',
  'ficha',
  'contas',
  'usuarios',
  'download',
  'logs',
  'parametrizacoes',
  'solicitacoes',
])
export const caixaRetaguardaSchema = z.enum([
  'visualizar',
  'incluir',
  'aprovar',
  'exportar',
  'financeiro',
])

// Tabela 2.3: quais caixas existem em cada área. Fonte única do BFF, do core e da tela.
export const CATALOGO_RETAGUARDA: Record<AreaRetaguarda, readonly CaixaRetaguarda[]> = {
  dashboard: ['visualizar'],
  onboarding: ['incluir'],
  ficha: ['visualizar', 'incluir', 'exportar'],
  contas: ['visualizar', 'incluir', 'exportar', 'financeiro'],
  usuarios: ['visualizar', 'incluir', 'exportar'],
  download: ['visualizar'],
  logs: ['visualizar', 'exportar'],
  parametrizacoes: ['visualizar', 'incluir'],
  solicitacoes: ['visualizar', 'aprovar', 'exportar'],
}

export const matrizRetaguardaSchema = z
  .array(
    z.strictObject({ area: areaRetaguardaSchema, caixas: z.array(caixaRetaguardaSchema).min(1) }),
  )
  .superRefine(
    /* caixa existe na área (CATALOGO_RETAGUARDA); área sem repetição;
                  se a área tem 'visualizar', qualquer outra caixa exige 'visualizar' */
  )

export const tipoAcessoRetaguardaSchema = z.enum(['administrador', 'operador'])
export const situacaoOperadorSchema = z.enum(['ativo', 'bloqueado', 'desligado'])
export const organizacaoOperadorSchema = z.enum(['sinergia', 'parceiro'])

export const operadorSchema = z.object({
  id: identificadorSchema,
  nome: z.string().min(2).max(120),
  email: z.email(),
  organizacao: organizacaoOperadorSchema,
  parceiro: parceiroIdSchema.nullable(),
  tipoAcesso: tipoAcessoRetaguardaSchema,
  situacao: situacaoOperadorSchema,
  matriz: matrizRetaguardaSchema, // vazia para administrador
  ultimoLoginEm: z.iso.datetime({ offset: true }).nullable(),
  versao: z.int().nonnegative(),
})
export const novoOperadorSchema = z.strictObject({
  nome: z.string().trim().min(2).max(120),
  email: z.email().toLowerCase(),
  tipoAcesso: tipoAcessoRetaguardaSchema,
  matriz: matrizRetaguardaSchema,
  motivo: motivoSchema,
})
export const alterarOperadorSchema = z.strictObject({
  versaoAtual: z.int().nonnegative(),
  nome: z.string().trim().min(2).max(120).optional(),
  tipoAcesso: tipoAcessoRetaguardaSchema.optional(),
  situacao: situacaoOperadorSchema.optional(),
  motivo: motivoSchema,
})
export const alterarAcessoOperadorSchema = z.strictObject({
  versaoAtual: z.int().nonnegative(),
  matriz: matrizRetaguardaSchema,
  motivo: motivoSchema,
})

// Login (BFF → core). O BFF já validou o id_token; o core confere o operador.
export const criarSessaoOperadorSchema = z.strictObject({
  emissor: z.url(),
  sujeito: z.string().min(1).max(255),
  email: z.email().toLowerCase(),
  segundoFator: z.boolean(),
  autenticadoEm: z.iso.datetime({ offset: true }),
  tokenHash: z.string().regex(/^[0-9a-f]{64}$/), // SHA-256 do segredo do cookie
  ip: z.string().max(64),
  dispositivo: z.string().max(200),
})
export const sessaoOperadorSchema = z.object({
  id: identificadorSchema,
  operador: operadorSchema.pick({
    id: true,
    nome: true,
    email: true,
    organizacao: true,
    parceiro: true,
    tipoAcesso: true,
  }),
  matriz: matrizRetaguardaSchema,
  papeisAprovacao: z.array(z.string()), // papelAprovacaoIdSchema (SDD-08)
  autenticadoEm: z.iso.datetime({ offset: true }),
  ultimoUsoEm: z.iso.datetime({ offset: true }),
  expiraEm: z.iso.datetime({ offset: true }),
})

export const ITENS_MENU_RETAGUARDA = [
  { id: 'dashboard', rotulo: 'Dashboard', area: null },
  { id: 'onboarding', rotulo: 'Onboarding', area: ['onboarding', 'incluir'] },
  { id: 'ficha', rotulo: 'Ficha cadastral', area: ['ficha', 'visualizar'] },
  { id: 'contas', rotulo: 'Gestão de contas', area: ['contas', 'visualizar'] },
  { id: 'usuarios', rotulo: 'Usuários', area: ['usuarios', 'visualizar'] },
  { id: 'download', rotulo: 'Download', area: ['download', 'visualizar'] },
  { id: 'logs', rotulo: 'Logs', area: ['logs', 'visualizar'] },
  { id: 'parametrizacoes', rotulo: 'Parametrizações', area: ['parametrizacoes', 'visualizar'] },
  { id: 'solicitacoes', rotulo: 'Solicitações Gerais', area: ['solicitacoes', 'visualizar'] },
  { id: 'ajuda', rotulo: 'Ajuda', area: null },
] as const
export function podeRetaguarda(
  s: SessaoOperador,
  area: AreaRetaguarda,
  caixa: CaixaRetaguarda,
): boolean
export function menuRetaguarda(s: SessaoOperador): ItemMenuRetaguarda[]

export const inicioRetaguardaSchema = z.object({
  operador: sessaoOperadorSchema.shape.operador,
  menu: z.array(z.object({ id: z.string(), rotulo: z.string() })),
  sessao: z.object({
    expiraEm: z.iso.datetime({ offset: true }),
    ociosaEm: z.iso.datetime({ offset: true }),
  }),
  ip: z.string(),
  notificacoes: z.int().nonnegative(),
})

export const painelRetaguardaSchema = z.object({
  parceiro: parceiroIdSchema.nullable(), // null = todos
  geradoEm: z.iso.datetime({ offset: true }),
  cartoes: z.object({
    contasAtivas: z
      .object({ total: z.int(), variacaoMesPercentual: z.number().nullable() })
      .optional(),
    fichasCadastrais: z.object({ total: z.int(), novasHoje: z.int() }).optional(),
    usuariosBloqueados: z.object({ total: z.int(), novosHoje: z.int() }).optional(),
    solicitacoesPendentes: z.object({ porTipo: z.record(z.string(), z.int()) }).optional(),
    metricas: z
      .object({
        saldoMedioMesCentavos: z.int(),
        yoyPercentual: z.number().nullable(),
        ticketMedioPercentual: z.number().nullable(),
      })
      .optional(),
  }),
})

export const onboardingSchema = z.strictObject({
  parceiro: parceiroIdSchema,
  empresa: z.union([
    z.strictObject({ existente: identificadorSchema }),
    z.strictObject({ nova: novaEmpresaSchema }),
  ]),
  conta: novaContaSchema.omit({ master: true }),
  master: novaContaSchema.shape.master,
})

export const TEMAS_CONTAS = ['limite_aprovacao', 'dados_conta', 'usuarios', 'tarifario'] as const
export const loteContasSchema = z.strictObject({
  tema: z.enum(TEMAS_CONTAS),
  acao: z.string().min(1).max(60), // por tema: 'faixas.definir', 'situacao.alterar', 'perfil_tarifa.definir'...
  contas: z.array(identificadorSchema).min(1).max(200),
  dados: z.unknown(), // validado pelo schema da ação (tabela no código, um por ação)
})
export const resultadoLoteSchema = z.object({
  total: z.int(),
  ok: z.int(),
  falhas: z.int(),
  itens: z.array(
    z.object({
      conta: identificadorSchema,
      situacao: z.enum(['ok', 'falhou', 'solicitacao_aberta']),
      erro: z.string().optional(), // código do core
      mensagem: z.string().optional(),
    }),
  ),
})

export const encerrarSessoesPessoaSchema = z.strictObject({ parceiro: parceiroIdSchema.optional() })
export const grupoContasSchema = z.object({
  /* id, nome, parceiro, contas (até 2000) ou filtro, versao */
})

export const codigoErroRetaguardaSchema = z.enum([/* tabela 7.2 */])
export const erroRetaguardaSchema = z.object({
  erro: codigoErroRetaguardaSchema,
  mensagem: z.string(),
  requisicao: identificadorSchema,
  campos: z.array(z.object({ campo: z.string(), problema: z.string() })).optional(),
})
```

Também propostas para os schemas de leitura `paginaOperadoresSchema`, `acessoOperadorSchema`, `paginaFichasSchema`, `fichaCadastralSchema`, `paginaPessoasAdminSchema`, `vinculosDaPessoaSchema`, `sessaoOperadorCriadaSchema` (`sessaoOperadorSchema` + `id`), no mesmo arquivo, e as entradas correspondentes em `rotasCoreV1` (SDD-00 §4.3) com os campos novos `areaRetaguarda` e `caixaRetaguarda` (RT-14).

**Nada disso quebra quem já usa:** são arquivos e exportações novos. A tela de hoje (`apps/retaguarda/src/admin.ts`) continua usando `ajusteCoreSchema` e `boletoCoreSchema`, que não mudam.

---

## 5. Regras e invariantes

Numeração própria deste SDD: **RT-xx**. Regras de outros SDDs são citadas como "SDD-01 R-25".

### 5.1 Sessão e login

- **RT-01.** Toda rota do BFF exige sessão de operador válida, exceto `/api/sessao/entrar`, `/api/sessao/retorno`, `/api/sessao/demo` (só em dev/demo) e `GET /api/saude`. Negar por padrão: rota fora do registro `rotasRetaguarda` responde `404 nao_encontrado`.
- **RT-02.** Sessão válida = existe, não encerrada, `agora < expira_em` e `agora − ultimo_uso_em < 15 min`. Fora disso o BFF responde `401 sessao_encerrada`, encerra no core com `inatividade` ou `prazo` e apaga o cookie.
- **RT-03.** Login só com **segundo fator**: o `id_token` precisa trazer em `amr` um valor de segundo fator (`mfa`, `otp`, `hwk`, `swk`, `fido`; a lista fica em `RETAGUARDA_AMR_ACEITOS`). Sem isso: `sem_segundo_fator`, sem sessão. Em `demo`, o login de demonstração conta como segundo fator e só existe lá.
- **RT-04.** O operador é encontrado por (`idp_emissor`, `idp_sujeito`); no primeiro login, pelo `email` (minúsculo) de um operador ainda sem sujeito, e o core grava o sujeito. E-mail de outro domínio que não esteja em `RETAGUARDA_DOMINIOS_EMAIL` é recusado antes de chamar o core. Operador `bloqueado` ou `desligado`: sem sessão.
- **RT-05.** Ações marcadas **R** (2.4) exigem `agora − autenticado_em ≤ 10 min`. Fora disso: `401 reautenticacao_necessaria`; a tela chama `/api/sessao/reautenticar` e repete o envio **com a mesma `Idempotency-Key`**.
- **RT-06.** O segredo do cookie é gerado no BFF (32 bytes, `crypto.randomBytes`), só o SHA-256 vai ao core; um novo segredo a cada login. A reautenticação não troca o segredo (mesma sessão).
- **RT-07.** Mudança na matriz ou no tipo de acesso de um operador vale **no próximo login** (mesma regra da Q14.10). A sessão leva a `fotografia` do login. Bloquear ou desligar o operador **encerra todas as sessões dele na hora** (`operador_bloqueado`, `operador_desligado`).
- **RT-08.** "Sair" encerra só a sessão atual. "Encerrar sessões do operador" (Administrador) encerra todas as dele.

### 5.2 Operadores e matriz

- **RT-09.** Sempre existe **pelo menos um Administrador ativo**. Rebaixar, bloquear ou desligar o último: `422 ultimo_administrador`.
- **RT-10.** Ninguém altera o próprio tipo de acesso, a própria matriz nem a própria situação: `422 acao_sobre_si` (espelha a RN-38 do IB).
- **RT-11.** A matriz só aceita caixas do `CATALOGO_RETAGUARDA`; nas áreas com Visualizar, qualquer outra caixa exige Visualizar (resposta b do Tide, aplicada aqui). Fora disso: `400 matriz_invalida`. O BFF **não** marca caixas sozinho: a tela marca, o servidor confere.
- **RT-12.** Administrador não tem matriz gravada (lista vazia); `podeRetaguarda` devolve `true` para ele em tudo, inclusive `operadores`.
- **RT-13.** Operador sem nenhuma caixa vê só Dashboard (sem cartões), Ajuda e Sair.

### 5.3 Permissão e motivo

- **RT-14.** O BFF confere a área e a caixa (2.4) **antes** de chamar o core e recusa com `403 sem_permissao`, sem chamar o core e sem devolver dado. O core confere **de novo** pela marcação da rota em `rotasCoreV1` (`areaRetaguarda`, `caixaRetaguarda`) e pela sessão viva (`X-Sessao-Operador`), porque a permissão mora no core (X5, SDD-00 §2.2).
- **RT-15.** Toda leitura de **detalhe** de dado de cliente (ficha, conta, extrato, pessoa, vínculos, permissões do usuário) exige acesso aberto (`X-Acesso`) ou motivo avulso. Sem isso, o BFF responde `400 motivo_obrigatorio` **sem chamar o core** (resposta d do Tide: motivo antes de abrir). O motivo segue `motivoSchema` (10 a 500 caracteres; recusa CPF e CNPJ dentro do texto, SDD-10).
- **RT-16.** Toda **escrita** em dado de cliente leva motivo próprio, mesmo com acesso aberto (SDD-10 R-05). A tela pede o motivo no modal de confirmação.
- **RT-17.** Listas e buscas não exigem motivo, devolvem só o mínimo (nome, documento mascarado, parceiro, situação) e o core grava `acesso_lista_cliente` (SDD-10 R-06). Agregados (Dashboard) não exigem motivo nem gravam acesso.
- **RT-18.** Dado da Sinergia (parceiros, solicitações do workflow, operadores, papéis) não exige motivo (SDD-08 §4.2); a trilha registra as escritas.
- **RT-19.** O BFF não guarda o motivo em log técnico nem em cache. O `X-Acesso` vive só na memória da aba da tela (SDD-10 §4.7).

### 5.4 Escrita, idempotência e lote

- **RT-20.** Toda escrita do BFF exige `Idempotency-Key` gerada pela **tela** (UUID v4, uma por intenção, reenviada igual em toda nova tentativa). Sem ela: `400 idempotencia_ausente`. O BFF repassa sem trocar, exceto nas orquestrações (RT-21).
- **RT-21.** Quando uma ação da tela vira **várias** escritas no core (Onboarding, lote, "Novo parceiro a partir do pedido"), cada escrita usa a chave derivada `K:<parte>` (ex.: `K:empresa`, `K:conta`, `K:<id da conta>`). Repetir com a mesma `K` reexecuta só o que faltou; o que já foi feito volta pela idempotência do core.
- **RT-22.** Não há transação entre escritas diferentes no core. O BFF executa em ordem, para na primeira falha (Onboarding) ou segue conta a conta (lote), e sempre devolve o que foi feito e o que falhou. Nada fica "meio gravado" dentro de uma mesma escrita (SDD-00 R-16).
- **RT-23.** O BFF não repete sozinho uma escrita que deu `503 tente_novamente`; repassa `503` com `Retry-After` e a tela repete com a mesma chave (SDD-00 §10.3).
- **RT-24.** Mudança que o workflow exige (SDD-08: parceiro, domínio, situação do parceiro, configuração, fluxo, papel) **sempre** vira solicitação. O BFF nunca chama a rota direta dessas mudanças (que o SDD-08 R-15 tira do registro) e nunca guarda a mudança pendente.
- **RT-25.** Seleção e lote têm **no máximo 200 contas** (o print diz "Visualização referente as 200 contas selecionadas"). "Todos que correspondem ao filtro" com mais de 200: `422 selecao_grande_demais` e a tela pede um filtro menor. Ver DR-15.
- **RT-26.** No lote, o BFF executa no máximo 4 escritas em paralelo, cada uma com a mesma conferência de permissão e o mesmo motivo; a trilha de cada escrita recebe o mesmo `requisicao_id` e o BFF grava uma linha `contas.lote.executar` com tema, ação, total, ok e falhas.

### 5.5 Usuários do IB

- **RT-27.** **Encerrar todas as sessões** é idempotente: repetir com outra chave devolve `encerradas: 0` e grava a trilha de novo (é um fato: alguém pediu de novo). Não muda permissão, senha nem situação: só derruba as sessões.
- **RT-28.** **Troca de Master** só pelo BFF da retaguarda (Q14.8); o BFF do IB não tem essa rota. Exige usuarios › I, motivo e reautenticação. O BFF não decide nada da regra (último Master, convite, rebaixar ou cancelar o anterior): repassa ao core e traduz a resposta.

### 5.6 Recorte por parceiro (futuro, desligado na v1)

- **RT-29.** O **escopo** do operador vem da sessão, nunca do pedido: `organizacao = 'sinergia'` vê todos os parceiros; `organizacao = 'parceiro'` vê só `parceiro_id`. `X-Parceiro-Filtro` é só filtro da tela e, para operador de parceiro, é ignorado (o BFF força o parceiro da sessão em toda chamada).
- **RT-30.** Na v1, `RETAGUARDA_RECORTE=desligado`: o core recusa criar operador `parceiro` (`422 recorte_indisponivel`) e o BFF recusa sessão de operador `parceiro` (`403 sem_permissao`). Ligar o recorte é decisão do Tide (Q14.7: "se a gente conseguir vender, cria rápido").
- **RT-31.** Com o recorte ligado, o operador de parceiro **nunca** vê: Parametrizações (parceiros, workflow, operadores da Sinergia), pedidos do Comercial, atalho do CMS (D4: o parceiro nunca entra no CMS), dados de outro parceiro (resposta igual à de item inexistente, RN-05), nem o nome de operadores da Sinergia (aparece "Sinergia"). O catálogo dele é um subconjunto do `CATALOGO_RETAGUARDA` (proposta: Dashboard, Onboarding, Ficha cadastral, Gestão de contas, Usuários, Download, Logs só do parceiro, Solicitações Gerais, Ajuda).
- **RT-32.** O core confere o escopo de novo em toda rota `/admin` (pelo `X-Sessao-Operador`), sem confiar no `X-Parceiro` do BFF.

### 5.7 Fronteiras

- **RT-33.** A retaguarda (tela) só fala com o BFF da retaguarda. O BFF da retaguarda só fala com o core e com o provedor de identidade. O token `CORE_TOKEN_RETAGUARDA` nunca chega ao navegador.
- **RT-34.** Toda escrita confere a origem: `Origin` igual a `RETAGUARDA_URL_PUBLICA` e `Content-Type: application/json`; senão `403 origem_recusada`. Somado ao `SameSite=Strict`, é a defesa contra CSRF.
- **RT-35.** Limites de taxa (memória, por instância): login 20 por minuto por IP; escrita 60 por minuto por operador; exportação 5 por minuto por operador; abertura de acesso segue o alerta `acessos_em_excesso` do SDD-10. Acima: `429 muitas_tentativas` com `Retry-After`.

---

## 6. Concorrência e idempotência

### 6.1 O que é do core e o que é do BFF

- **Trava de conta, transação e repetição em conflito** são do core (SDD-00 §6.1). O BFF não trava nada.
- **Idempotência** é do core (SDD-00 §6.2). O BFF garante que a chave **chega** (RT-20) e que as orquestrações usam chaves derivadas estáveis (RT-21).
- **Trava otimista** nas edições de cadastro (`versaoAtual`): empresa (SDD-01), operador e matriz do operador (este SDD), grupo de contas, configuração do parceiro (SDD-00 §6.3), solicitação (`rodada`, SDD-08). A tela manda a versão que leu; outra versão no banco: `409 conflito_versao`, e a tela recarrega.

### 6.2 Escopos de idempotência novos no core

`admin.operadores.criar`, `admin.operadores.alterar`, `admin.operadores.acesso`, `admin.operadores.sessoes.encerrar`, `admin.grupos_contas.criar`, `admin.grupos_contas.alterar`. A criação de sessão de operador **não** usa chave (é login; cada login é uma sessão nova).

### 6.3 Corridas que importam

| Corrida                                                                                          | Resultado esperado                                                                                                                                                                         |
| ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Dois administradores tiram, ao mesmo tempo, o tipo Administrador dos dois únicos administradores | o core trava as linhas de `operador` com `tipo_acesso = 'administrador'` (`SELECT ... FOR UPDATE` em ordem de `id`) antes de contar; uma passa e a outra recebe `422 ultimo_administrador` |
| Duas trocas de Master na mesma conta ao mesmo tempo                                              | resolvido pelo core (SDD-01): uma passa, a outra recebe `409 conflito_versao` ou `422 ultimo_master`                                                                                       |
| Clique duplo em "Encerrar todas as sessões"                                                      | mesma chave: uma execução, a segunda recebe a mesma resposta (`Idempotent-Replayed`)                                                                                                       |
| Lote repetido depois de queda de rede                                                            | mesma `K`: cada conta já feita volta pela idempotência; só as que faltaram executam                                                                                                        |
| Sessão do operador encerrada enquanto um pedido dele está em curso                               | o pedido em curso termina (a escrita já começou no core); o próximo recebe `401 sessao_encerrada` (até 10 s em outra instância do BFF)                                                     |
| Matriz do operador muda durante a sessão                                                         | nada muda até o próximo login (RT-07); o core reconfere pela `fotografia` da sessão, não pela matriz nova                                                                                  |

---

## 7. Erros

### 7.1 Formato

Toda resposta de erro do BFF tem o corpo `erroRetaguardaSchema`: `{ erro, mensagem, requisicao, campos? }`. Códigos em `snake_case` (DR-12). `mensagem` em português, segura para mostrar ao operador; nunca SQL, pilha, nome de tabela nem dado de outro parceiro. `campos` só em `400 validacao`, com o caminho do campo, sem ecoar o valor.

### 7.2 Catálogo do BFF da retaguarda

| HTTP | `erro`                      | Mensagem                                                      | Quando                                                                                                                                                                                                                                                                                                               |
| ---- | --------------------------- | ------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 400  | `validacao`                 | Confira os dados enviados.                                    | schema recusou (BFF ou core `entrada_invalida`)                                                                                                                                                                                                                                                                      |
| 400  | `idempotencia_ausente`      | Falta a chave de idempotência.                                | RT-20                                                                                                                                                                                                                                                                                                                |
| 400  | `motivo_obrigatorio`        | Informe o motivo para continuar.                              | RT-15, RT-16                                                                                                                                                                                                                                                                                                         |
| 400  | `motivo_invalido`           | O motivo precisa ter de 10 a 500 caracteres, sem CPF ou CNPJ. | SDD-10                                                                                                                                                                                                                                                                                                               |
| 400  | `matriz_invalida`           | Combinação de permissões inválida.                            | RT-11                                                                                                                                                                                                                                                                                                                |
| 401  | `sessao_encerrada`          | Sua sessão terminou. Entre de novo.                           | RT-02, sessão encerrada por outro                                                                                                                                                                                                                                                                                    |
| 401  | `reautenticacao_necessaria` | Confirme sua identidade para continuar.                       | RT-05                                                                                                                                                                                                                                                                                                                |
| 401  | `sem_segundo_fator`         | Ative o segundo fator na sua conta corporativa.               | RT-03 (só na volta do login, como `?erro=`)                                                                                                                                                                                                                                                                          |
| 401  | `operador_desconhecido`     | Seu usuário não tem acesso à retaguarda.                      | RT-04 (mesma mensagem para e-mail de fora e operador inexistente)                                                                                                                                                                                                                                                    |
| 403  | `operador_bloqueado`        | Seu acesso à retaguarda está bloqueado.                       | RT-04                                                                                                                                                                                                                                                                                                                |
| 403  | `sem_permissao`             | Você não tem permissão para esta operação.                    | RT-14; core `sem_permissao`, `produto_indisponivel`                                                                                                                                                                                                                                                                  |
| 403  | `origem_recusada`           | Operação recusada.                                            | RT-34                                                                                                                                                                                                                                                                                                                |
| 403  | `acesso_fora_do_alcance`    | Abra o acesso a este cliente de novo.                         | SDD-10 (repassado; a tela reabre o modal)                                                                                                                                                                                                                                                                            |
| 404  | `nao_encontrado`            | Não encontrado.                                               | rota fora do registro; item inexistente ou de outro parceiro no recorte                                                                                                                                                                                                                                              |
| 404  | (repassados)                | mensagem do core                                              | `conta_inexistente`, `empresa_inexistente`, `pessoa_inexistente`, `usuario_inexistente`, `parceiro_inexistente`, `solicitacao_inexistente`, `pedido_inexistente`, `operador_inexistente`, `acesso_inexistente`, `acordo_inexistente` (Ajuste 08)                                                                     |
| 409  | `conflito_versao`           | Os dados mudaram. Recarregue e tente de novo.                 | 6.1                                                                                                                                                                                                                                                                                                                  |
| 409  | (repassados)                | mensagem do core                                              | `chave_em_uso`, `ja_estornada`, `cnpj_em_uso`, `usuario_ja_vinculado`, `email_em_uso`, `solicitacao_aberta_no_alvo`, `caixa_ja_decidida`, `rodada_desatualizada`, `situacao_invalida`, `acordo_fechado` (Ajuste 08)                                                                                                  |
| 422  | `ultimo_master`             | A conta precisa de pelo menos um Master.                      | SDD-01 R-24 (repassado)                                                                                                                                                                                                                                                                                              |
| 422  | `ultimo_administrador`      | A retaguarda precisa de pelo menos um Administrador ativo.    | RT-09                                                                                                                                                                                                                                                                                                                |
| 422  | `acao_sobre_si`             | Você não pode alterar o seu próprio acesso.                   | RT-10                                                                                                                                                                                                                                                                                                                |
| 422  | `selecao_grande_demais`     | Selecione até 200 contas.                                     | RT-25                                                                                                                                                                                                                                                                                                                |
| 422  | `exportacao_grande_demais`  | Use um filtro menor (até 50.000 linhas).                      | 4.5.6                                                                                                                                                                                                                                                                                                                |
| 422  | `acesso_vencido`            | O acesso a este cliente venceu. Informe o motivo de novo.     | SDD-10 (repassado)                                                                                                                                                                                                                                                                                                   |
| 422  | `recorte_indisponivel`      | Operador de parceiro ainda não está disponível.               | RT-30                                                                                                                                                                                                                                                                                                                |
| 422  | (repassados)                | mensagem do core                                              | `saldo_insuficiente`, `estorno_invalido`, `aprovar_propria`, `uma_caixa_por_pessoa`, `papel_nao_exigido`, `transicao_invalida`, `conta_indisponivel`, `valor_acima_do_limite`, `segunda_aprovacao_exigida` e `segunda_aprovacao_desligada` (Ajuste 06), `acordo_so_em_escrow` e `titular_igual_parceiro` (Ajuste 08) |
| 429  | `muitas_tentativas`         | Muitas tentativas. Aguarde um pouco.                          | RT-35                                                                                                                                                                                                                                                                                                                |
| 502  | `indisponivel`              | Serviço indisponível. Tente mais tarde.                       | core fora do ar, resposta fora do schema, `500`, `401 nao_autenticado`, `404 nao_encontrado` do core, `400 idempotencia_ausente` do core (defeito do BFF)                                                                                                                                                            |
| 503  | `tente_novamente`           | Serviço ocupado. Tente de novo em instantes.                  | core `503` (repassa `Retry-After`)                                                                                                                                                                                                                                                                                   |

### 7.3 Tradução dos erros do core (`traduzirErroRetaguarda`)

- Códigos do core que fazem sentido para o operador (os "repassados" da tabela) passam **com o mesmo código e a mesma mensagem**, e o mesmo HTTP.
- `entrada_invalida` → `400 validacao` (exceto quando `detalhes[].campo` é `X-Motivo` ou `X-Categoria-Motivo`: vira `400 motivo_obrigatorio`, DR-13). `motivo_obrigatorio` do core (SDD-02) → `400 motivo_obrigatorio`.
- `401 nao_autenticado`, `404 nao_encontrado`, `400 idempotencia_ausente` e `500 erro_interno` do core → `502 indisponivel`, com log `erro` no BFF (é defeito de integração, não do operador).
- Código do core que o BFF não conhece → `502 indisponivel` e log `erro` (força atualizar a tabela, em vez de mostrar um código cru).

---

## 8. Auditoria e log

### 8.1 Trilha (no core)

O BFF **não grava trilha direto**: toda linha nasce no core, na transação da mudança (SDD-00 R-16). O BFF garante que o core receba ator, sessão, motivo, IP, dispositivo e `X-Requisicao`.

Ações novas (`acao` em `core.trilha`), proposta para o catálogo do SDD-10 (`catalogoTrilha`):

| `acao`                                       | Área (SDD-10)     | Quando                                                                    | Motivo                                |
| -------------------------------------------- | ----------------- | ------------------------------------------------------------------------- | ------------------------------------- |
| `operador.sessao.entrar`                     | `sessoes`         | login do operador ok                                                      | não                                   |
| `operador.sessao.falhar`                     | `seguranca`       | login de operador conhecido recusado (bloqueado, sem segundo fator)       | não                                   |
| `operador.sessao.reautenticar`               | `sessoes`         | reautenticação ok                                                         | não                                   |
| `operador.sessao.encerrar`                   | `sessoes`         | sair, inatividade, prazo                                                  | não                                   |
| `operador.sessao.encerrar_todas`             | `sessoes`         | Administrador encerra as sessões de um operador; bloqueio ou desligamento | sim                                   |
| `operador.criar`                             | `cadastro`        | novo operador                                                             | sim                                   |
| `operador.alterar`                           | `cadastro`        | nome, tipo de acesso                                                      | sim                                   |
| `operador.situacao.alterar`                  | `cadastro`        | bloquear, desbloquear, desligar                                           | sim                                   |
| `operador.matriz.alterar`                    | `cadastro`        | nova versão da matriz (antes → depois)                                    | sim                                   |
| `grupo_contas.criar`, `grupo_contas.alterar` | `configuracao`    | grupos de contas                                                          | não                                   |
| `contas.lote.executar`                       | `operacoes`       | resumo do lote (RT-26)                                                    | sim (o do lote)                       |
| `retaguarda.exportar`                        | `acesso_sinergia` | exportação de ficha, contas, usuários, solicitações                       | não (a leitura de origem já registra) |

As exceções de motivo do `CHECK` da trilha (SDD-10) ganham `operador.sessao.entrar`, `operador.sessao.falhar`, `operador.sessao.reautenticar`, `operador.sessao.encerrar`, `grupo_contas.criar`, `grupo_contas.alterar` e `retaguarda.exportar`.

As ações dos SDDs de origem continuam como lá: `sessao.encerrar_todas` e `master.trocar` (SDD-01), `vinculo.matriz.alterar` (SDD-02), `acesso_cliente.abrir`, `acesso_lista_cliente`, `logs.consultar`, `logs.exportar` (SDD-10), `solicitacao.*` (SDD-08), `operacao.*` (SDD-00).

Para o cliente, no Histórico da conta, o ator de toda ação da retaguarda aparece como **"Sinergia"**, nunca o nome do operador (SDD-02 R-23, SDD-10 R-25).

### 8.2 Log técnico do BFF

- Uma linha JSON por pedido: `quando`, `nivel`, `requisicao`, `operador` (id), `metodo`, `rota` (padrão, sem ids), `status`, `ms`, `erro`, `chamadasCore` (quantidade).
- **Nunca grava:** cookie, `Authorization`, `id_token`, `code`, `state`, segredo da sessão, corpo do pedido, CPF, CNPJ, nome de cliente, `X-Motivo`, `X-Acesso`, `CORE_TOKEN_RETAGUARDA`, segredo do cliente OIDC.
- Nível `erro` para `5xx` e para código desconhecido do core; `aviso` para `401`, `403`, `429` e `503`.
- Guarda de 30 dias (igual ao SDD-00 §9.1).

---

## 9. Casos de teste

Formato **Dado / Quando / Então**. Numeração **TR-xx**. "[PG]" exige Postgres (repositório do core); "[BFF]" roda só no BFF com o core simulado; "[E2E]" é teste de navegador (Playwright) na retaguarda.

### Login e sessão

- **TR-01.** [BFF] **Dado** um `id_token` válido com `amr: ['pwd','mfa']` de um operador ativo, **quando** volta do provedor, **então** `302` para `/retaguarda/`, cookie `__Host-rt_sessao` com `HttpOnly; Secure; SameSite=Strict; Path=/`, sessão criada no core e trilha `operador.sessao.entrar`.
- **TR-02.** [BFF] **Dado** um `id_token` com `amr: ['pwd']`, **quando** volta, **então** `302` para `/retaguarda/entrar?erro=sem_segundo_fator`, sem cookie de sessão, e `login_operador_tentativa` com `sem_segundo_fator`.
- **TR-03.** [BFF] **Dado** `state` diferente do cookie `rt_oidc` (ou cookie ausente), **quando** volta, **então** `302` com `erro=sessao_encerrada` e nenhuma chamada ao core.
- **TR-04.** [BFF] **Dado** `id_token` com `aud` de outro cliente, `nonce` diferente ou assinatura inválida, **quando** volta, **então** recusa sem sessão.
- **TR-05.** [BFF] **Dado** e-mail `alguem@gmail.com` (fora de `RETAGUARDA_DOMINIOS_EMAIL`) e **dado** um e-mail da Sinergia sem cadastro de operador, **quando** voltam, **então** os dois recebem `operador_desconhecido`, com a mesma resposta.
- **TR-06.** [PG] **Dado** um operador `bloqueado`, **quando** faz login, **então** `operador_bloqueado`, sem sessão, trilha `operador.sessao.falhar`.
- **TR-07.** [BFF] **Dado** `volta=https://mal.example/`, **quando** entra, **então** depois do login vai para `/retaguarda/`.
- **TR-08.** [BFF] **Dado** `RETAGUARDA_LOGIN=demo` e `CORE_AMBIENTE=producao`, **quando** chama `POST /api/sessao/demo`, **então** `404 nao_encontrado`.
- **TR-09.** [BFF] **Dado** uma sessão sem uso há 15 min e 1 s, **quando** chega um pedido, **então** `401 sessao_encerrada`, cookie apagado e sessão encerrada com `inatividade`.
- **TR-10.** [BFF] **Dado** uma sessão criada há 8 h e 1 s, usada a cada minuto, **quando** chega um pedido, **então** `401 sessao_encerrada` com motivo `prazo`.
- **TR-11.** [BFF] **Dado** `autenticado_em` há 11 min, **quando** pede troca de Master, **então** `401 reautenticacao_necessaria` e nenhuma chamada ao core; **dado** que reautenticou, **quando** repete com a mesma chave, **então** `200`.
- **TR-12.** [BFF] **Dado** um pedido que manda o mesmo cookie de sessão de outro navegador, **quando** chega, **então** é atendido (o cookie é o portador) **e** a trilha mostra o IP novo (é a evidência de roubo de cookie); ver DR-11.

### Menu e permissão

- **TR-13.** [BFF] **Dado** um operador só com `ficha › V` e `logs › V`, **quando** pede `/api/inicio`, **então** o menu tem, nesta ordem: Dashboard, Ficha cadastral, Logs, Ajuda.
- **TR-14.** [BFF] **Dado** o mesmo operador, **quando** chama `POST /api/contas/lote`, **então** `403 sem_permissao`, nenhuma chamada ao core e linha `seguranca.recusa` pedida ao core.
- **TR-15.** [PG] **Dado** um pedido ao core com `CORE_TOKEN_RETAGUARDA` e `X-Ator` de um operador sem `contas › I` (simulando defeito do BFF), **quando** chama `POST /admin/contas/{c}/situacao`, **então** o core responde `403 sem_permissao` (RT-14).
- **TR-16.** [PG] **Dado** um operador cuja matriz perdeu `usuarios › I` depois do login, **quando** encerra sessões de um cliente na mesma sessão, **então** é atendido (vale no próximo login); **quando** sai e entra de novo, **então** `403 sem_permissao`.
- **TR-17.** [BFF] **Dado** um operador sem nenhuma caixa, **quando** pede `/api/painel`, **então** `200` com `cartoes` vazio; e o menu tem só Dashboard e Ajuda.
- **TR-18.** [BFF] **Dado** um operador com `dashboard › V` e sem `usuarios › V`, **quando** pede `/api/painel`, **então** o cartão "Operadores bloqueados" não vem.
- **TR-19.** [BFF] **Dado** uma rota que não está em `rotasRetaguarda`, **quando** chamada com sessão válida, **então** `404 nao_encontrado`; e um teste lista as rotas do servidor e falha se alguma não estiver no registro.

### Motivo e acesso

- **TR-20.** [BFF] **Dado** um operador com `ficha › V`, **quando** pede `GET /api/fichas/{e}` sem `X-Acesso` e sem `X-Motivo`, **então** `400 motivo_obrigatorio` e nenhuma chamada ao core.
- **TR-21.** [PG] **Dado** um acesso aberto com motivo "Atendimento do chamado 123 sobre tarifa", **quando** abre a ficha com `X-Acesso`, **então** `200` e a trilha tem `acesso_cliente.abrir` com o motivo e a leitura ligada ao acesso.
- **TR-22.** [BFF] **Dado** `X-Motivo` com "ver" (3 caracteres) ou com um CPF dentro do texto, **quando** chega, **então** `400 motivo_invalido`.
- **TR-23.** [BFF] **Dado** um acesso aberto, **quando** o operador bloqueia um usuário sem motivo próprio na escrita, **então** `400 motivo_obrigatorio` (RT-16).
- **TR-24.** [PG] **Dado** a busca `GET /api/usuarios?busca=maria`, **quando** responde, **então** só nome, CPF mascarado, parceiros e situação; trilha `acesso_lista_cliente`, sem motivo.
- **TR-25.** [BFF] **Dado** o log técnico de uma suíte inteira, **quando** procurado pelo texto do motivo, por `X-Acesso`, pelo cookie e por CPF, **então** não aparecem.

### Encerrar sessões

- **TR-26.** [PG] **Dado** uma pessoa com 2 sessões no parceiro A e 1 no parceiro B, **quando** o operador encerra todas sem `parceiro`, **então** `encerradas: 3`, as três com `encerrada_motivo = 'encerrar_sessoes'`, trilha `sessao.encerrar_todas` com o motivo e ator `operador:<id>`.
- **TR-27.** [PG] **Dado** o mesmo cenário, **quando** encerra com `parceiro: A`, **então** `encerradas: 2` e a sessão em B continua.
- **TR-28.** [PG] **Dado** uma pessoa sem sessões, **quando** encerra, **então** `200 { encerradas: 0 }` e a trilha registra o pedido.
- **TR-29.** [E2E] **Dado** o cliente logado no IB fazendo Pix, **quando** a Sinergia encerra as sessões dele, **então** em até 10 s o próximo pedido do IB recebe `401` e o IB volta para o login.
- **TR-30.** [BFF] **Dado** clique duplo (mesma `Idempotency-Key`), **quando** os dois chegam, **então** uma execução e duas respostas iguais.

### Troca de Master

- **TR-31.** [PG] **Dado** a conta X com Master M1 e operador O1 ativo, **quando** a Sinergia troca (novo = O1, anterior = M1, `situacaoAnterior: 'cancelado'`) com motivo e reautenticada, **então** O1 é Master, M1 cancelado, sessões de M1 na conta X encerradas, trilha `master.trocar` com o motivo e o mesmo `requisicao_id` em todas as linhas.
- **TR-32.** [PG] **Dado** a troca com novo = CPF que não existe, **quando** executa, **então** nasce a pessoa e o vínculo Master em `convite`; M1 só sai depois, conforme SDD-01 R-25 (o BFF não decide).
- **TR-33.** [PG] **Dado** uma troca que deixaria a conta sem Master válido, **quando** executa, **então** `422 ultimo_master` repassado e nada muda.
- **TR-34.** [BFF] **Dado** um operador com `usuarios › V` só, **quando** pede a troca, **então** `403 sem_permissao`.
- **TR-35.** [BFF] **Dado** o BFF do IB (SDD-B1), **quando** se procura uma rota de troca de Master no registro dele, **então** não existe (RT-28).

### Operadores

- **TR-36.** [PG] **Dado** um único Administrador ativo, **quando** ele tenta se rebaixar, **então** `422 acao_sobre_si`; **dado** dois Administradores A e B, **quando** A rebaixa B, **então** `200`; **quando** B, agora operador, tenta rebaixar A, **então** `403 sem_permissao` (Operadores é só do Administrador).
- **TR-37.** [PG] **Dado** dois Administradores, **quando** cada um tenta rebaixar o outro ao mesmo tempo, **então** um passa e o outro recebe `422 ultimo_administrador`.
- **TR-38.** [PG] **Dado** a matriz `[{ area: 'contas', caixas: ['financeiro'] }]` (sem Visualizar), **quando** enviada, **então** `400 matriz_invalida`; **dado** `[{ area: 'onboarding', caixas: ['visualizar'] }]`, **então** `400 matriz_invalida` (caixa que não existe na área).
- **TR-39.** [PG] **Dado** um operador com sessão aberta, **quando** é bloqueado, **então** todas as sessões dele são encerradas com `operador_bloqueado` e o próximo pedido dele recebe `401 sessao_encerrada`.
- **TR-40.** [PG] **Dado** uma nova matriz, **quando** grava, **então** nasce a versão N+1, a versão N continua igual e a trilha tem `operador.matriz.alterar` com antes e depois.
- **TR-41.** [PG] **Dado** `organizacao: 'parceiro'` com `RETAGUARDA_RECORTE=desligado`, **quando** cria o operador, **então** `422 recorte_indisponivel`.

### Onboarding, contas e lote

- **TR-42.** [BFF] **Dado** um Onboarding com empresa nova, **quando** a criação da conta falha com `503`, **então** a resposta é `503`, a empresa ficou criada, e **quando** a tela repete com a mesma `K`, **então** a empresa volta pela idempotência (`K:empresa`) e só a conta é criada.
- **TR-43.** [BFF] **Dado** um Onboarding sem Master, **quando** enviado, **então** `400 validacao` com `campos[0].campo = 'master'`.
- **TR-44.** [BFF] **Dado** um parceiro suspenso, **quando** a tela pede os parceiros do Onboarding, **então** ele não aparece; **quando** se força o id dele no pedido, **então** o core recusa e nada é criado.
- **TR-45.** [BFF] **Dado** um lote de 3 contas em que a 2ª está encerrada, **quando** executa "perfil de tarifa", **então** `200` com `ok: 2, falhas: 1`, o item 2 com o código do core, e uma linha `contas.lote.executar`.
- **TR-46.** [BFF] **Dado** "Selecionar todos que correspondem ao filtro" com 201 contas, **quando** pede a seleção, **então** `422 selecao_grande_demais`.
- **TR-47.** [BFF] **Dado** um lote repetido com a mesma `K` depois de o BFF cair no meio, **quando** executa, **então** nenhuma conta recebe a mudança duas vezes.
- **TR-48.** [PG] **Dado** um ajuste de saldo pela retaguarda com `contas › F`, motivo e reautenticação, **quando** executa, **então** `201`, partidas dobradas na conta interna de ajustes (SDD-00 T-09) e trilha com o motivo.
- **TR-49.** [BFF] **Dado** um operador com `contas › I` sem `F`, **quando** pede ajuste, **então** `403 sem_permissao`.
- **TR-70.** [BFF] **Dado** um Onboarding com modelo escrow e o acordo sem prazo, **quando** enviado, **então** `201` com a conta em abertura e o acordo salvo; **quando** o operador libera a conta, **então** o core recusa com `422 ativacao_pendente` contendo `acordo_escrow` e `prazo`, e a conta continua "Em abertura" (Ajuste 08, cartão P108-PO-AJUSTE-08-ESCROW-ABERTURA; SDD-03 C-50).
- **TR-71.** [BFF] **Dado** o valor do acordo em reais `1234.56` na tela, **quando** o BFF chama o core, **então** envia `valorCentavos = 123456`; e o log técnico não traz nome nem documento do depositante, do beneficiário ou do responsável (Ajuste 08).
- **TR-72.** [BFF] **Dado** a conta escrow já liberada, **quando** a tela tenta corrigir o acordo, **então** `409 acordo_fechado` repassado (Ajuste 08; SDD-03 C-51).

### Parametrizações e workflow

- **TR-50.** [PG] **Dado** um operador com `parametrizacoes › I`, **quando** cadastra um parceiro novo, **então** nasce uma solicitação `parceiro.cadastrar` pendente com três caixinhas e **nenhum** parceiro em `core.parceiro`.
- **TR-51.** [BFF] **Dado** o pedido do Comercial P, **quando** o operador cria o parceiro a partir dele, **então** a solicitação tem `origem.pedidoComercial = P` e a situação do pedido muda, com chaves `K` e `K:pedido`.
- **TR-52.** [PG] **Dado** o solicitante, **quando** tenta aprovar a própria solicitação, **então** `422 aprovar_propria` repassado.
- **TR-67.** [BFF] **Dado** o parceiro com a segunda aprovação desligada (padrão), **quando** o operador libera a conta com tudo conferido, **então** o BFF chama a ativação direta e a conta fica `ativa` (Ajuste 06, cartão P106-PO-AJUSTE-06-SEGUNDA-APROVACAO).
- **TR-68.** [PG] **Dado** a opção ligada, **quando** o operador A libera a conta, **então** nasce uma `conta.ativar` pendente e a conta continua "Em abertura"; **quando** A tenta aprovar, **então** `422 aprovar_propria` repassado; **quando** o operador B aprova, **então** a conta fica `ativa`.
- **TR-69.** [PG] **Dado** TR-68 antes da aprovação de B e a opção desligada depois, **quando** A libera de novo, **então** o core recusa (`409 solicitacao_aberta_no_alvo`) e a conta continua "Em abertura".
- **TR-53.** [BFF] **Dado** `GET /api/cms/entrar`, **quando** chamado, **então** `302` para `CMS_URL_PUBLICA` sem nenhum token na URL.

### Logs, exportação e erros

- **TR-54.** [BFF] **Dado** a trilha com ator `operador:op-suporte`, **quando** a tela pede `/api/logs`, **então** a linha traz o nome do operador, não só o id.
- **TR-55.** [BFF] **Dado** um operador com `contas › V` sem `E`, **quando** pede exportação, **então** `403 sem_permissao`; com `E`, CSV com BOM, `;`, CPF mascarado e trilha `retaguarda.exportar`.
- **TR-56.** [BFF] **Dado** uma exportação de 50 001 linhas, **quando** pedida, **então** `422 exportacao_grande_demais` antes de enviar qualquer linha.
- **TR-57.** [BFF] **Dado** o core respondendo `500`, **quando** qualquer rota chama, **então** `502 indisponivel` com `requisicao`, e log `erro` com o mesmo id.
- **TR-58.** [BFF] **Dado** o core respondendo um código que não está na tabela 7.3, **quando** chega, **então** `502 indisponivel` e log `erro` com o código.
- **TR-59.** [BFF] **Dado** uma escrita com `Origin: https://outro.example`, **quando** chega, **então** `403 origem_recusada`.
- **TR-60.** [BFF] **Dado** 61 escritas do mesmo operador em um minuto, **quando** chega a 61ª, **então** `429 muitas_tentativas` com `Retry-After`.

### Recorte (futuro; rodam com `RETAGUARDA_RECORTE=ligado` em teste)

- **TR-61.** [PG] **Dado** um operador do parceiro A, **quando** lista contas com `X-Parceiro-Filtro: B`, **então** vê só contas de A.
- **TR-62.** [PG] **Dado** o mesmo operador, **quando** abre a ficha de uma empresa de B pelo id, **então** `404`, igual a um id inventado.
- **TR-63.** [BFF] **Dado** o mesmo operador, **quando** pede `/api/inicio`, **então** o menu não tem Parametrizações e `/api/cms/entrar` responde `404`.
- **TR-64.** [BFF] **Dado** o mesmo operador, **quando** vê Logs, **então** atores da Sinergia aparecem como "Sinergia".

### Migração

- **TR-65.** [E2E] **Dado** a retaguarda depois da etapa M3 (10.2), **quando** o operador faz ajuste e compensa boleto, **então** o IB mostra o mesmo resultado de hoje (relatório P24-6c) e nenhuma chamada da tela vai a `/core/admin/*`.
- **TR-66.** [BFF] **Dado** `scripts/servir-apps.mjs` depois de M3, **quando** alguém chama `/core/admin/contas` pela porta da retaguarda, **então** `404` (o proxy direto saiu).

---

## 10. Migração do que existe hoje

### 10.1 O que existe e para onde vai

| Hoje                                                                                                                                                                                                                       | Vai para                                                                                                                                                                                     |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/retaguarda/src/admin.ts` chama `GET /core/admin/contas`, `GET /core/admin/boletos?status=aberto`, `POST /core/admin/boletos/:id/compensar`, `POST /core/admin/ajustes`, `POST /core/admin/semente` direto, sem token | chama o BFF: `GET /api/contas`, `GET /api/boletos?status=aberto` (só demo), `POST /api/boletos/{id}/compensar` (só demo), `POST /api/contas/{c}/ajustes`, `POST /api/demo/semente` (só demo) |
| Proxy `^/core/admin/` → core em `scripts/servir-apps.mjs` e `scripts/demo/iniciar.mjs`                                                                                                                                     | proxy `/retaguarda/api/` → `apps/bff-retaguarda`; o de `/core/admin/` sai (M3)                                                                                                               |
| Retaguarda sem login                                                                                                                                                                                                       | login de demonstração (M1) e OIDC (M4)                                                                                                                                                       |
| Duas abas: Contas (lista, ajuste, restaurar exemplo) e Boletos (compensar)                                                                                                                                                 | Contas vira Gestão de contas (tema Dados da conta) e ajuste vai para a ação F; Boletos e Restaurar ficam num item "Demonstração" fora do menu, só com `CORE_AMBIENTE=demo`                   |
| `SinergiaThemeControl` com escuro e claro                                                                                                                                                                                  | **só tema claro** (X6): trabalho do front, não do BFF; anotado aqui para não ser esquecido                                                                                                   |
| `ajustar` sem chave e sem ator no core                                                                                                                                                                                     | com chave (gerada pela tela), `X-Ator` e motivo (SDD-00 F1/F4)                                                                                                                               |
| Nenhum operador no core                                                                                                                                                                                                    | semente de demo cria `op-admin` (Administrador), `op-suporte` (Usuários V/I, Ficha V, Contas V, Logs V) e `op-consulta` (todas as áreas só V)                                                |

### 10.2 Etapas

Cada etapa é um cartão, entra sozinha na `develop` com `npm run check` verde e não muda o que o IB vê.

| Etapa  | O quê                                                                                                                                                                                                                                                                   | Quem                                              | Pronto quando                                                                                  |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| **M0** | Contratos da 4.6 (`retaguarda.ts`, `CATALOGO_RETAGUARDA`, `ITENS_MENU_RETAGUARDA`, `podeRetaguarda`, `menuRetaguarda`) com testes                                                                                                                                       | arquiteto                                         | testes do pacote verdes; nada mais muda                                                        |
| **M1** | `apps/bff-retaguarda` em pé: servidor, `rotasRetaguarda`, cliente do core com token e cabeçalhos, tradução de erros, log técnico, **login de demonstração** e sessão; rotas de hoje (contas, ajuste, boletos, semente)                                                  | backend                                           | testes [BFF] de sessão, permissão e erros verdes contra o core simulado                        |
| **M2** | Core: tabelas da seção 3 (migração `000N_retaguarda.sql`), rotas de operador e sessão de operador, semente de operadores, reconferência por `areaRetaguarda` (RT-14)                                                                                                    | backend                                           | testes [PG] de operadores e sessão verdes                                                      |
| **M3** | Tela da retaguarda passa a chamar só o BFF; sai o proxy `/core/admin/` dos dois scripts                                                                                                                                                                                 | front + backend                                   | TR-65 e TR-66 verdes; testes de navegador da retaguarda verdes                                 |
| **M4** | Login OIDC com segundo fator; reautenticação; `RETAGUARDA_LOGIN=oidc` fora de dev/demo                                                                                                                                                                                  | backend + Tide (provedor, DR-02)                  | TR-01 a TR-12 verdes com um provedor de teste                                                  |
| **M5** | Telas por ordem do handoff §6: Parametrizações (parceiro via workflow, operadores) → Onboarding → Gestão de contas (lista, temas, lote) → Usuários (vínculos, permissões, encerrar sessões, troca de Master) → Dashboard → Logs → Solicitações Gerais → Ficha cadastral | backend (rotas) + front (telas, depois do design) | cada tela com seus TR verdes; cada rota só entra quando a rota do core do SDD de origem existe |
| **M6** | Recorte por parceiro (RT-29 a RT-32), só quando o Tide pedir                                                                                                                                                                                                            | backend                                           | TR-61 a TR-64 verdes com o recorte ligado                                                      |

**Como voltar atrás:** até M3, a retaguarda antiga continua funcionando pelo proxy direto (o BFF é código novo ao lado). Em M3, voltar é restaurar a linha do proxy nos dois scripts e o `admin.ts` antigo (um commit). Da M4 em diante, `RETAGUARDA_LOGIN=demo` volta ao login de demonstração **só** em dev e demo.

### 10.3 Variáveis de ambiente novas (o valor é segredo onde indicado; nunca em log)

`RETAGUARDA_BFF_PORT`, `RETAGUARDA_URL_PUBLICA`, `RETAGUARDA_LOGIN` (`demo` | `oidc`), `RETAGUARDA_OIDC_EMISSOR`, `RETAGUARDA_OIDC_CLIENTE`, `RETAGUARDA_OIDC_SEGREDO` (segredo), `RETAGUARDA_SEGREDO_COOKIE` (segredo, 32 bytes), `RETAGUARDA_DOMINIOS_EMAIL`, `RETAGUARDA_AMR_ACEITOS`, `RETAGUARDA_CONFIAR_PROXY`, `RETAGUARDA_RECORTE` (`desligado` | `ligado`), `CMS_URL_PUBLICA`, e `CORE_TOKEN_RETAGUARDA` (segredo, SDD-00). Criar os segredos e o cliente no provedor é tarefa do Tide (os agentes não leem nem imprimem segredo).

### 10.4 Organização do código (proposta)

```
apps/bff-retaguarda/
  src/
    servidor.ts         roteia pelo rotasRetaguarda; sessão; origem; permissão; motivo; erro; log
    rotas.ts            registro rotasRetaguarda (rota → área, caixa, M, R, K, chamada ao core)
    oidc.ts             entrar, retorno, reautenticar; validação do id_token
    sessao.ts           cookie, cache, inatividade
    clienteCore.ts      fetch com token e cabeçalhos; validação da resposta
    erros.ts            traduzirErroRetaguarda (7.3)
    orquestracao.ts     Onboarding, lote, Novo parceiro a partir do pedido (RT-21, RT-22)
    exportar.ts         CSV em fluxo
    telas/              uma pasta por item do menu (painel, onboarding, fichas, contas, usuarios, logs, parametrizacoes, solicitacoes)
```

A validação do `id_token` precisa de uma biblioteca de JWT/JWKS (proposta: `jose`, sem dependências). Mexe em `package.json`: decisão do Tide (DR-02).

### 10.5 Impacto em quem consome

- **Front da retaguarda:** troca `admin.ts` pelo cliente do BFF; tela de entrar; gera `Idempotency-Key` por intenção; modal de motivo antes de ficha, conta e usuário; tema só claro; menu de `/api/inicio`. Telas em prévia esperam o design.
- **Front do IB e app:** nada. O efeito de "Encerrar todas as sessões" e da troca de Master já é tratado pelo BFF do IB (`401` e volta ao login).
- **BFF do IB:** nada novo; não ganha rota de troca de Master nem de operador.
- **Core:** tabelas e rotas da seção 3 e 4.4 (propostas), marcação `areaRetaguarda`/`caixaRetaguarda` em `rotasCoreV1`, `X-Sessao-Operador`.

---

## 11. Dúvidas em aberto

Nenhuma bloqueia M0 a M3. Cada uma traz a recomendação; até o Tide responder, os devs seguem a recomendação.

- **DR-01 [aberto] Perfis da retaguarda.** O Tide decidiu Master/Operador com caixas para o IB, não para a retaguarda. **Recomendação:** o mesmo desenho (Administrador sem matriz + Operador com a matriz da 2.3), por ser o modelo que o Tide já validou e por deixar o recorte por parceiro com a mesma tela. Alternativa: perfis fixos (Suporte, Comercial, Compliance, Financeiro), mais simples de operar e mais rígidos.
- **DR-02 [aberto] Provedor de identidade e biblioteca.** **Recomendação:** OIDC com o provedor corporativo que a Sinergia já usa (Google Workspace ou Microsoft Entra), com segundo fator obrigatório no próprio provedor; biblioteca `jose` para validar o `id_token`. Assim o SSO do CMS (D4) sai de graça e o desligamento de um funcionário na Sinergia corta a retaguarda junto. Alternativa sem provedor: senha + TOTP próprios no core (mais código, mais risco). Quem decide: Tide (provedor, cadastro do cliente OIDC e `package.json`).
- **DR-03 [aberto] Mudança de matriz do operador vale quando?** **Recomendação:** no próximo login (mesma regra do IB, Q14.10), com "Encerrar sessões do operador" para o urgente. Se o Tide preferir "na hora" para tirar acesso, o core encerra as sessões com `matriz_alterada` quando a nova matriz tira alguma caixa.
- **DR-04 [aberto] Troca de Master passa pelo workflow?** O Tide disse que a Sinergia "operacionaliza" a pedido da empresa, sem falar de aprovação. **Recomendação:** sem workflow na v1, com motivo obrigatório, reautenticação e trilha; se houver fraude por engenharia social (alguém ligando como a empresa), acrescentar um segundo aprovador pelo SDD-08 com um tipo novo `conta.master.trocar`.
- **DR-05 [aberto] Onboarding:** KYC e documentos; aprovação da abertura; usuários além do Master (handoff 4.2). **Recomendação:** v1 cria só empresa, conta e Master; o Master cria os demais no IB (Q14.1). KYC entra num SDD próprio. **Atualizado pelo Ajuste 01 (19/12, cartão P101-PO-AJUSTE-01-ATIVACAO-CONTA):** a conta criada fica em abertura e só movimenta depois da validação da empresa e da confirmação dos poderes de um Master (4.5.2); o que ainda está aberto disso é a DR-20.
- **DR-06 [aberto] Edições da ficha que pedem aprovação** (ex.: representante legal). **Recomendação:** nenhuma na v1, todas com motivo e trilha; quando o Tide listar, cada uma vira um tipo do SDD-08.
- **DR-07 [aberto] Grupos de contas.** Só aparece no print. **Recomendação:** o desenho da 3.2 (lista fixa ou filtro salvo, compartilhado por todos os operadores com `contas › V`), sem dono pessoal.
- **DR-08 [aberto] Ajuste e estorno acima de um valor passam por aprovação?** (SDD-00 D-09). **Recomendação:** caixa `F` para fazer; acima de R$ 10.000,00 (`1000000` centavos, configurável) abre solicitação num tipo novo do SDD-08 `conta.ajuste` com um aprovador do papel `diretor_operacional`.
- **DR-09 [aberto] Mudanças de Gestão de contas em lote pelo workflow** (handoff 4.4: "mudanças sensíveis (alçada, tarifa) passam pelo workflow [proposta]"). O SDD-08 não tem esses tipos. **Recomendação:** v1 sem workflow para faixas de aprovação e perfil de tarifa (com motivo e trilha); se o Tide quiser, criar tipos `conta.faixas.alterar` e `conta.tarifa.alterar` no SDD-08, e o lote passa a responder `solicitacao_aberta` por conta (já previsto em `resultadoLoteSchema`).
- **DR-10 [aberto] Cartão "Apps nas lojas" e aba "App nas lojas"** (resposta g). O lugar está decidido; o dado vem do pipeline. **Recomendação:** o SDD do pipeline cria a rota agregada `GET /core/v1/admin/apps/publicacoes`; este BFF só a junta ao `/api/painel` quando existir.
- **DR-11 [aberto] Prazos da sessão.** **Recomendação:** inatividade 15 min, absoluto 8 h, reautenticação 10 min para as ações R. Amarrar a sessão ao IP não é recomendado (rede corporativa e VPN trocam IP); o IP vai para a trilha e um alerta de troca de IP no meio da sessão fica para depois.
- **DR-12 [resolvido em 19/12: `snake_case` em tudo, SDD-00 7.3; o B1 já foi alinhado, salvo os cinco códigos legados que o IB consome] Formato dos códigos de erro.** B1 usa `kebab-case`; o core e o B2 usam `snake_case`. **Recomendação:** `snake_case` aqui (repasse direto dos códigos do core) e, num cartão do B1, alinhar o BFF do IB também; não bloqueia nada.
- **DR-13 [resolvido em 19/12: o core adota `400 motivo_obrigatorio` em todos os SDDs, SDD-00 7.2 e SDD-10 R-01; a tradução de `entrada_invalida` com campo `X-Motivo` fica só como compatibilidade até a L1] Código do core para falta de motivo.** SDD-02 (`400 motivo_obrigatorio`) e SDD-10 (`400 entrada_invalida` com `campo: 'X-Motivo'`) divergem. **Recomendação:** o core adota `motivo_obrigatorio` (mais claro para quem lê a trilha e o log); este BFF já trata os dois.
- **DR-14 [aberto] Métricas do Dashboard** (saldo médio/mês, YoY, ticket médio) e cartão de movimentação por dia por parceiro (handoff 4.1). **Recomendação:** v1 com Contas ativas, Fichas novas, Usuários bloqueados e Solicitações pendentes; métricas de movimentação num cartão do SDD de relatórios, calculadas por tarefa noturna (não em tempo real no `GET`).
- **DR-15 [aberto] Gestão de contas:** tema "Boletos registrados", lista completa de temas, significado da coluna "Aprovadores" e do botão "Excluir", limite de 200 contas. **Recomendação:** v1 com os 4 temas que têm print; "Aprovadores" = quantidade de vínculos com Aprovar ou Master; "Excluir" não existe (encerrar é situação da conta, nada se apaga); 200 por seleção, como no print.
- **DR-16 [aberto] Central de Download.** **Recomendação:** v1 entrega direto (4.5.6). Quando houver arquivo grande ou demorado, criar `core.arquivo_exportado` com arquivo no Storage do Supabase, validade de 7 dias e aviso no sino.
- **DR-17 [aberto] Solicitações Gerais:** tipos além de Limites (Favorecidos, Tarifa manutenção, do print), prazos e uso do workflow (SDD-08 D-08). **Recomendação:** v1 só com Limites (SDD-04); os outros entram com um SDD próprio de solicitações de cliente, fora do workflow da Sinergia.
- **DR-18 [aberto] O parceiro vê o log de acesso da Sinergia?** (Q14.6, SDD-01 D-12). Afeta o recorte. **Recomendação:** não na v1; com o recorte ligado, o operador do parceiro vê os acessos da Sinergia aos clientes dele com ator "Sinergia" e categoria, sem o texto do motivo.
- **DR-19 [aberto] Recorte por parceiro:** quando ligar e quais áreas o parceiro tem. **Recomendação:** as áreas da RT-31, o mesmo login OIDC (o parceiro com o próprio provedor ou convite por e-mail com segundo fator), e só depois da primeira venda (Q14.7).
- **DR-20 [aberto, dúvida para o Tide] O que falta decidir para liberar a conta PJ** (Ajuste 01, cartão P101-PO-AJUSTE-01-ATIVACAO-CONTA). O pedido do Tide manda **não fechar** três pontos: (1) a **lista de documentos** e de verificações da empresa e dos poderes do Master; (2) **quem aprova** a validação, a confirmação e a liberação da conta; (3) o **enquadramento regulatório** (RN-19.16: se e como a Circular BCB nº 3.978/2020 se aplica ao parceiro). **Recomendação:** (1) sai de uma conversa do Tide com o jurídico e a conformidade, e o core guarda só o resultado, sem mudar o modelo (SDD-01, D-14); (2) um operador da Sinergia marca e confirma, e a liberação passa pelo workflow (SDD-08) com um segundo operador, para ninguém liberar sozinho (SDD-01, D-15); (3) confirmar com o jurídico antes da primeira conta real. Até a resposta, nenhuma conta real é liberada para movimentar.
- **DR-21 [aberto, dúvida para o Tide] Documentos exigidos por arranjo** (Ajuste 19, cartão P119-PO-AJUSTE-19-DOCUMENTOS-ENTIDADE; aba Documentos da 4.5.3). O pedido manda **não fazer lista única**. Falta decidir: (1) a **lista de documentos** da entidade e de cada representante para cada arranjo (parceiro ou empresa titular, tipo de empresa, forma de representação) e para cada instituição responsável; (2) **quem pode ver** e **quem pode conferir** documentos; (3) **por quanto tempo** os arquivos ficam guardados depois de substituídos ou da conta encerrada. **Recomendação:** (1) o Tide fecha a lista com o jurídico e a conformidade junto com a DR-20 (1), uma lista por arranjo, guardada como parametrização versionada, e a ficha mostra qual versão foi usada na conferência; (2) ver documento com "Visualizar" da ficha e motivo; conferir com uma caixa própria, dada a poucos operadores; (3) seguir o prazo que o jurídico indicar para guarda de cadastro, sem apagar antes disso.
- **DR-20 [aberto, dúvida para o Tide] O que falta decidir para liberar a conta PJ** (Ajuste 01, cartão P101-PO-AJUSTE-01-ATIVACAO-CONTA). O pedido do Tide manda **não fechar** três pontos: (1) a **lista de documentos** e de verificações da empresa e dos poderes do Master; (2) **quem aprova** a validação, a confirmação e a liberação da conta; (3) o **enquadramento regulatório** (RN-19.16: se e como a Circular BCB nº 3.978/2020 se aplica ao parceiro). **Recomendação:** (1) sai de uma conversa do Tide com o jurídico e a conformidade, e o core guarda só o resultado, sem mudar o modelo (SDD-01, D-14); (2) ~~um operador da Sinergia marca e confirma, e a liberação passa pelo workflow (SDD-08) com um segundo operador~~ **decidido pelo Tide em 19/12 (Ajuste 05, cartão P105-PO-AJUSTE-05-OPERADOR-ATIVACAO; H19.3):** o mesmo operador, se autorizado, confere e registra a ativação, sem segunda aprovação obrigatória na v1 (4.5.2; SDD-03, C-36 a C-38). Continua aberto só **qual autorização** o operador precisa ter. **Complemento (Ajuste 06, cartão P106-PO-AJUSTE-06-SEGUNDA-APROVACAO):** o parceiro pode exigir segunda aprovação, desligada por padrão (4.5.2); a autorização do segundo operador é a mesma pergunta, tratada na D-13 do SDD-08. **Recomendação:** uma caixa própria de liberação (separada de "Incluir" de onboarding), dada a poucos operadores, para que quem só cadastra não libere conta; (3) confirmar com o jurídico antes da primeira conta real. A decisão do ponto (2) não responde (1) nem (3): até a resposta deles, nenhuma conta real é liberada para movimentar.
- **DR-21 [aberto, dúvida para o Tide] Escrow v1 na tela do Onboarding** (Ajuste 08, cartão P108-PO-AJUSTE-08-ESCROW-ABERTURA; H19.3). O pedido manda **não definir** a saída do dinheiro (pedidos 09 e 10) e deixa abertos os detalhes do acordo listados nas D3-19 a D3-22 do SDD-03. Para esta tela fica aberto também **qual caixa** permite corrigir o acordo. **Recomendação:** a mesma do Onboarding (I, M, K), como a liberação da conta, até a resposta da DR-20; e a tela de escrow não mostra nenhuma ação de liberar ou devolver dinheiro antes dos pedidos 09 e 10.
