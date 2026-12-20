# SDD-01 · Multi-tenant e identidade

**Situação:** proposta do arquiteto, para os devs de backend · **Data:** 18/12/2026 · **Cartão:** P45-SDD-01 · **Depende de:** [SDD-00](SDD-00-fundacao.md) · **Próximos:** SDD-02 (permissões), SDD-03 (contas e extrato).

Este documento diz como o core guarda **quem é o parceiro, a empresa, a conta e a pessoa**, como a pessoa **entra** (CPF, senha e token), como o **domínio** vira o parceiro, como a **sessão** nasce, troca de conta e morre, e o que acontece quando um **parceiro ou uma empresa é suspenso**. Usa a fundação do SDD-00 (repositório escopado, trilha, idempotência, trava de conta, erros) e não a repete.

## Fontes e precedência

| Fonte                                                       | O que vale dela aqui                                                                                                       |
| ----------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Tide, 18/12 (`LEIA-ME.md` dos anexos)                       | Core em Node com TypeScript; **um BFF só** para IB web e app, com no máximo um atributo que os diferencie                  |
| `handoff-retaguarda-E14-E15.md` e E14 (respostas das 19h40) | Q14.1, Q14.5, Q14.6, Q14.8 a Q14.12; X1, X2, X5, X8, X11                                                                   |
| E14, RN-01 a RN-12, RN-18, RN-19, RN-25 a RN-29, RN-38      | Hierarquia, isolamento, entrada e escolha de conta, sessões, Master, auditoria                                             |
| `matriz-de-permissoes.md`                                   | Gestão de acessos é só do Master; mudança vale no próximo login                                                            |
| ADR-001 (anterior a 18/12)                                  | Pessoa separada do vínculo, domínio na tabela própria, sessão opaca no servidor, cookie do host exato, 404 igual para tudo |
| SDD-00                                                      | Esquema `core`, papel `core_app`, `text` como id, `bigint` em centavos, `X-Parceiro`, `X-Ator`, `X-Canal`, trilha, erros   |

**Onde a ADR-001 diverge do E14, vale o E14** (regra do `LEIA-ME.md`):

| Assunto                                  | ADR-001                                    | Este SDD (E14)                                                                                        |
| ---------------------------------------- | ------------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| Senha e token                            | uma `credencial` por pessoa **e parceiro** | **uma credencial por pessoa**, válida em todos os parceiros vinculados (Q14.5, RN-28)                 |
| Mudança de permissão com a pessoa dentro | vale na próxima ação                       | vale no **próximo login**; o urgente usa "Encerrar todas as sessões" (Q14.10, RN-18, X8)              |
| App                                      | três opções, recomendação A                | **um app por parceiro**, ID do parceiro no build (Q14.12, decidida)                                   |
| Página de endereço desconhecido          | "página neutra da Sinergia"                | página **sem nenhuma marca**, nem da Sinergia, só o símbolo de indisponibilidade (Q14.11, resposta e) |
| Log do acesso da Sinergia                | visível ao parceiro (Q14.6 B)              | log obrigatório com motivo; **se o parceiro vê é [aberto]** (Q14.6)                                   |

---

## 1. Objetivo e escopo

### Objetivo

Fazer o core saber, em todo pedido, **de qual parceiro** ele é e **quem** o faz, sem que um parceiro jamais veja dado de outro (RN-05), com uma identidade única por CPF (Q14.5) e sessões que a empresa e a Sinergia conseguem derrubar na hora (Q14.10, Q14.11).

### Entra

1. Cadastro completo do **parceiro** (amplia o `core.parceiro` mínimo do SDD-00): dados, situação ativo/suspenso, marca no CMS.
2. **Domínios** do parceiro e a **resolução do parceiro pelo host** (`*.localhost` em dev, subdomínio coringa na demo, domínio próprio depois).
3. **Empresa** e a ligação conta → empresa.
4. **Pessoa** (identidade por CPF) e **credencial** única (senha e token).
5. **Vínculo** pessoa ↔ conta (e, por ela, ↔ parceiro), com tipo de acesso (Master ou Operador) e situação.
6. **Sessão**: login em dois passos, escolha e troca de conta, saída, expiração, "Encerrar todas as sessões".
7. **Mínimo de um Master por conta** e **troca de Master só pela Sinergia**.
8. **Suspensão de parceiro** (página sem marca, sessões caem) e **de empresa** (bloqueio depois do login).
9. Confirmação por senha e token para ações sensíveis (serviço usado pelos SDDs seguintes).

### Não entra (e onde fica)

| Assunto                                                                     | Onde                                                                                                                                                                                                           |
| --------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Matriz de permissões, catálogo, `pode()`, alçada, mínimo de todos           | SDD-02 (este SDD só guarda o **tipo** Master/Operador)                                                                                                                                                         |
| Estados da conta (bloqueio judicial, encerramento), saldo, extrato          | SDD-03                                                                                                                                                                                                         |
| Workflow de aprovação da retaguarda (X9)                                    | SDD-08; o aplicador, dentro do core, grava só o aprovado                                                                                                                                                       |
| Onboarding (KYC, documentos, aprovação da abertura)                         | [aberto] no E14; o core oferece as rotas de cadastro e guarda **só o resultado**: empresa validada e poderes do Master confirmados (3.3, 3.7, R-35; Ajuste 01). Lista de documentos e quem aprova: D-14 e D-15 |
| Marca (logo, cores, layout): conteúdo                                       | CMS (X11, E15), dono do conteúdo; o parceiro guarda só `marca_id`; o dado do CMS fica em tabelas `cms_*` do core (SDD-B4; SDD-00 8 e D-14)                                                                     |
| Esqueci a senha, ativação e troca de token, dispositivos, horário de acesso | SDD de segurança da pessoa (fora da fila); ver D-07                                                                                                                                                            |
| Operadores da retaguarda (crachá, papéis)                                   | SDD do BFF da retaguarda; aqui só o `X-Ator: operador:`                                                                                                                                                        |
| Telas, código, migrações aplicadas, mudança em `packages/contratos`         | fora deste cartão                                                                                                                                                                                              |

---

## 2. Atores e permissões

### 2.1 Atores

| Ator                         | Quem é                                         | Como chega ao core                                              |
| ---------------------------- | ---------------------------------------------- | --------------------------------------------------------------- |
| Anônimo                      | quem abre o domínio, ainda sem login           | BFF, só `X-Parceiro` (do host ou do build do app)               |
| Pessoa                       | CPF autenticado, ainda **sem conta escolhida** | BFF, `X-Sessao`; ator `pessoa:<id>` (novo, ver 3.3)             |
| Vínculo (Master ou Operador) | pessoa com conta escolhida                     | BFF, `X-Sessao`; ator `vinculo:<id>` (SDD-00)                   |
| Operador da Sinergia         | pessoa da Sinergia na retaguarda               | BFF da retaguarda, `X-Ator: operador:<id>` e `X-Motivo` (Q14.6) |
| Sistema                      | tarefas do core (expirar sessões)              | sem HTTP                                                        |

### 2.2 Operação × quem pode

Áreas e caixas da matriz (RN-31) **não cobrem** identidade: Gestão de acessos é **só do Master** (RN-29, matriz linha "Gestão de acessos") e o login, a sessão e o próprio perfil são do mínimo de todos (Q14.8, X7). O detalhe do mínimo é do SDD-02.

| Operação                                          | IB (área e caixa)                                           | Retaguarda (Sinergia)                        |
| ------------------------------------------------- | ----------------------------------------------------------- | -------------------------------------------- |
| Resolver parceiro pelo host ou pelo ID do app     | anônimo                                                     | —                                            |
| Login (senha, token), sair, ver a própria sessão  | mínimo de todos                                             | —                                            |
| Listar as próprias contas e escolher ou trocar    | mínimo de todos (Trocar de conta: ver [aberto] E14)         | —                                            |
| Trocar a própria senha                            | mínimo de todos (Segurança; ver [aberto] E14)               | —                                            |
| Listar usuários da conta                          | **só Master** (Gestão de acessos)                           | sim, com motivo                              |
| Convidar usuário (novo vínculo)                   | **só Master**, com senha e token (RN-26)                    | sim, com motivo (Onboarding, X2)             |
| Mudar tipo de acesso ou situação de um vínculo    | **só Master**, com senha e token; nunca de si mesmo (RN-38) | sim, com motivo (Q14.6 c)                    |
| Encerrar as sessões de um usuário **nesta conta** | **só Master** (X8)                                          | —                                            |
| Encerrar **todas** as sessões de uma pessoa       | —                                                           | sim, com motivo (X8)                         |
| Trocar o Master                                   | **nunca** (Q14.8)                                           | **só aqui**, a pedido da empresa, com motivo |
| Cadastrar, editar, suspender ou reativar parceiro | —                                                           | sim (RN-03, X1), depois do workflow (X9)     |
| Incluir ou desativar domínio do parceiro          | —                                                           | sim (Q14.9), depois do workflow              |
| Cadastrar, editar, suspender ou reativar empresa  | —                                                           | sim (H14.2)                                  |
| Abrir conta numa empresa                          | —                                                           | sim (Onboarding, X2)                         |
| Buscar pessoa por CPF                             | —                                                           | sim, com motivo (dado de cliente, Q14.6 d)   |

Os papéis da Sinergia que liberam cada linha (gerente comercial, diretor, suporte) são [aberto] (D-09 do SDD-00 e D-10 aqui). Até lá, o core aceita qualquer `operador:` com motivo.

---

## 3. Modelo de dados no Supabase/PostgreSQL

Valem os princípios P1 a P8 do SDD-00: esquema `core`, papel `core_app` sem `DELETE`, ids `text`, `timestamptz` em UTC, nada é apagado. Neste SDD não há dinheiro, exceto onde dito.

```mermaid
erDiagram
  PARCEIRO ||--o{ PARCEIRO_DOMINIO : "atende em"
  PARCEIRO ||--o{ EMPRESA : "tem"
  EMPRESA ||--o{ CONTA : "tem"
  PESSOA ||--|| CREDENCIAL : "entra com"
  PESSOA ||--o{ VINCULO : "tem acesso por"
  CONTA ||--o{ VINCULO : "é acessada por"
  PESSOA ||--o{ SESSAO : "abre"
  PARCEIRO ||--o{ SESSAO : "prende"
  VINCULO ||--o{ SESSAO : "conta ativa"
```

### 3.1 `core.parceiro` (amplia o SDD-00)

| Coluna          | Tipo          | Regra                                                                                                                |
| --------------- | ------------- | -------------------------------------------------------------------------------------------------------------------- |
| `id`            | `text`        | PK; legível e estável (`aurora`, `boreal`, `demo`), regex `^[a-z0-9-]{2,40}$`                                        |
| `nome`          | `text`        | `NOT NULL` (nome de exibição; o SDD-00 já tem esta coluna)                                                           |
| `razao_social`  | `text`        | `NOT NULL`                                                                                                           |
| `cnpj`          | `text`        | `NOT NULL`, 14 posições sem máscara, `CHECK (cnpj ~ '^[0-9A-Z]{12}[0-9]{2}$')`; UQ (numérico ou alfanumérico, 3.3.2) |
| `situacao`      | `text`        | `NOT NULL`, `ativo` ou `suspenso` (SDD-00)                                                                           |
| `marca_id`      | `text`        | nulo; id da marca no CMS (`marcaIdSchema`)                                                                           |
| `contato`       | `jsonb`       | `NOT NULL DEFAULT '{}'`; e-mail, telefone e responsável, validados pelo core                                         |
| `versao`        | `integer`     | `NOT NULL DEFAULT 1`; trava otimista das edições                                                                     |
| `criado_em`     | `timestamptz` | `NOT NULL DEFAULT now()`                                                                                             |
| `atualizado_em` | `timestamptz` | `NOT NULL DEFAULT now()`                                                                                             |
| `suspenso_em`   | `timestamptz` | nulo; preenchido ao suspender, limpo ao reativar                                                                     |

`UPDATE` permitido em `nome`, `razao_social`, `marca_id`, `contato`, `situacao`, `suspenso_em`, `versao`, `atualizado_em` (amplia a tabela 3.4 do SDD-00). `cnpj` e `id` não mudam. Canais e produtos ficam em `parceiro_configuracao` (SDD-00, seção 8). Encerrar parceiro está fora do E14.

### 3.2 `core.parceiro_dominio`

| Coluna          | Tipo          | Regra                                                                              |
| --------------- | ------------- | ---------------------------------------------------------------------------------- |
| `host`          | `text`        | PK; host normalizado (R-04): minúsculo, sem porta, sem ponto final                 |
| `parceiro_id`   | `text`        | `NOT NULL`, FK → `parceiro(id)`                                                    |
| `tipo`          | `text`        | `NOT NULL`, `CHECK (tipo IN ('dev','demo','proprio'))`                             |
| `ativo`         | `boolean`     | `NOT NULL DEFAULT true`                                                            |
| `verificado_em` | `timestamptz` | nulo; obrigatório para `proprio` antes de `ativo = true` (domínio próprio, futuro) |
| `criado_em`     | `timestamptz` | `NOT NULL DEFAULT now()`                                                           |
| `desativado_em` | `timestamptz` | nulo                                                                               |

Índice: (`parceiro_id`). Um host nunca é reaproveitado por outro parceiro: a PK impede e a linha nunca sai (P4). Desativar é `UPDATE ativo = false`. O campo "domínio" do cadastro (Q14.9) é a linha `tipo = 'demo'` (na demonstração) ou `'proprio'` (produção, depois).

### 3.3 `core.empresa`

| Coluna          | Tipo          | Regra                                                     |
| --------------- | ------------- | --------------------------------------------------------- |
| `id`            | `text`        | PK                                                        |
| `parceiro_id`   | `text`        | `NOT NULL`, FK → `parceiro(id)`                           |
| `cnpj`          | `text`        | `NOT NULL`, 14 posições, numérico ou alfanumérico (3.3.2) |
| `razao_social`  | `text`        | `NOT NULL`                                                |
| `nome_fantasia` | `text`        | nulo                                                      |
| `situacao`      | `text`        | `NOT NULL`, `CHECK (situacao IN ('ativa','suspensa'))`    |
| `versao`        | `integer`     | `NOT NULL DEFAULT 1`                                      |
| `criado_em`     | `timestamptz` | `NOT NULL DEFAULT now()`                                  |
| `atualizado_em` | `timestamptz` | `NOT NULL DEFAULT now()`                                  |

UQ (`parceiro_id`, `cnpj`): o mesmo CNPJ em dois parceiros são duas empresas (RN-02, S1). UQ (`id`, `parceiro_id`) para FK composta.

**Validação da empresa (Ajuste 01, decisão do Tide de 19/12/2026; cartão P101-PO-AJUSTE-01-ATIVACAO-CONTA).** Colunas novas, para saber se a empresa titular já passou pelas validações que se aplicam a ela:

| Coluna                      | Tipo          | Regra                                                                                                                  |
| --------------------------- | ------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `verificacao`               | `text`        | `NOT NULL DEFAULT 'pendente'`, `CHECK (verificacao IN ('pendente','concluida'))`                                       |
| `verificacao_concluida_em`  | `timestamptz` | nulo; `CHECK ((verificacao = 'concluida') = (verificacao_concluida_em IS NOT NULL))`                                   |
| `verificacao_concluida_por` | `text`        | nulo; sempre um `operador:` (nunca `sistema`, salvo na semente de demonstração, 10.2)                                  |
| `verificacao_referencia`    | `text`        | nulo; onde está a prova da validação (número do processo interno, pasta de documentos). Nunca o documento em si (R-09) |

A empresa nasce `pendente`, mesmo quando todos os campos do cadastro estão preenchidos: **cadastro completo não é validação**. O que precisa ser conferido para passar a `concluida` (lista de documentos) e quem pode marcar são **dúvidas para o Tide** (D-14 e D-15); o core guarda só o resultado, com quem marcou e a referência. A validação é da **empresa daquele parceiro**: o mesmo CNPJ em outro parceiro é outra empresa (RN-02) e não aproveita a validação, e o parceiro estar ativo e habilitado **não substitui** a validação da empresa titular (R-35).

#### 3.3.1 Lista base da empresa titular (Ajuste 18, cartão P118-PO-AJUSTE-18-CAMPOS-BASE)

**Para que serve.** Diz o que se exige da **empresa titular** e de quem age por ela, em que momento, e se é regra da Sinergia ou obrigação de norma. Complementa o dicionário do parceiro (SDD-09, 4.8.7) e a lista da conta (SDD-03, C-36). **Não cria cadastro paralelo:** o que já existe aponta para a coluna; o que é "novo" é proposta até o Tide responder (D-19, D-20). Nenhum dado real é coletado para montar este quadro.

**Quem é quem.** O **titular é a empresa**. O **Master é um vínculo** de uma pessoa com a conta (3.7): ele administra os acessos no IB, mas **não se presume representante legal** da empresa. Para ser tratado como quem pode agir pela empresa naquela conta, os poderes dele precisam ser confirmados (3.7, R-35) com base nos representantes e na prova dos poderes da empresa.

**Classes:** **Rascunho** = necessário para salvar a proposta (empresa gravada, conta em abertura, R-36); **Ativação** = necessário para a conta movimentar (R-35; SDD-03, C-33); **Condicional** = só quando a norma aplicável ou o perfil da empresa pedir; **Gerado** = o core grava ou decide pela regra, ninguém declara livremente. **Natureza:** "produto" = regra da Sinergia; "norma a conferir" = pode ser obrigação legal, mas a norma ainda não foi confirmada (3.3.3).

| Item do pedido                                      | Onde fica                                                                                 | Classe      | Natureza         | Observação                                                                                                                  |
| --------------------------------------------------- | ----------------------------------------------------------------------------------------- | ----------- | ---------------- | --------------------------------------------------------------------------------------------------------------------------- |
| CNPJ                                                | `empresa.cnpj`                                                                            | Rascunho    | norma a conferir | numérico ou alfanumérico (3.3.2); o mesmo CNPJ em outro parceiro é outra empresa (RN-02)                                    |
| Razão social                                        | `empresa.razao_social`                                                                    | Rascunho    | norma a conferir | a conta copia para `titular` na abertura (3.4; SDD-03, C-36)                                                                |
| Endereço                                            | **novo**: proposta `empresa.endereco`                                                     | Ativação    | norma a conferir | endereço da sede; só retaguarda (D-19)                                                                                      |
| Atividade                                           | **novo**: proposta `empresa.atividade` (atividade principal, código da Receita)           | Ativação    | norma a conferir | de preferência copiada de consulta à Receita, com a data da consulta, e não digitada livremente (D-19)                      |
| Contato autorizado                                  | **novo**: proposta `empresa.contato` (nome, e-mail, telefone)                             | Rascunho    | produto          | com quem a Sinergia fala sobre a empresa; pode ser o Master, mas não precisa ser; **não prova poderes**                     |
| Representantes, identificação e prova dos poderes   | **novo**: proposta lista `empresa.representantes` (nome, CPF, papel, referência da prova) | Ativação    | norma a conferir | quem responde pela empresa; CPF com o mesmo cuidado da R-09; a prova é guardada como **referência**, não o documento (D-19) |
| Controle e beneficiário final                       | **novo**: proposta `empresa.beneficiariosFinais` (referência da conferência)              | Condicional | norma a conferir | quando a norma aplicável exigir, por exemplo quando o controle não é evidente pelo quadro de sócios (D-20)                  |
| Dados econômicos (faturamento, patrimônio)          | **novo**: proposta `empresa.dadosEconomicos` (faixa e data de referência)                 | Condicional | norma a conferir | só se a norma ou a avaliação de risco pedir; faixa, não valor exato (D-20)                                                  |
| Referências às validações                           | `empresa.verificacao_referencia` (3.3) e `vinculo.poderes_referencia` (3.7)               | Ativação    | produto          | onde está a prova; nunca o documento (R-09)                                                                                 |
| Indicação do Master                                 | vínculo `master` criado na abertura (3.7, R-24)                                           | Rascunho    | produto          | é vínculo, não representante (acima); proposta sem Master é a D-16                                                          |
| Poderes do Master confirmados                       | `vinculo.poderes_confirmados_*` (3.7)                                                     | Ativação    | produto          | confirmados **por conta** (R-35)                                                                                            |
| Contexto do parceiro                                | `empresa.parceiro_id`                                                                     | Gerado      | —                | vem do parceiro em que a empresa é cadastrada; o operador não escolhe livremente outro                                      |
| Situação, validação concluída, quem marcou e quando | `empresa.situacao`, `empresa.verificacao*`                                                | Gerado      | —                | muda só por ação registrada da retaguarda, com ator e trilha (R-37), nunca por campo livre                                  |

Os itens da conta (finalidade, modelo, tarifário, situação, identificadores) estão no SDD-03, C-36.

**Cuidados com o dado.** Coletar só o que está no quadro. Contrato social, procuração e documento de identidade **não entram** no core, na trilha, no log técnico nem em exemplo: o core guarda a referência de onde a prova está. CPF de representante segue a R-09. Exemplos e sementes usam só dado inventado (10.2).

#### 3.3.2 Formato do CNPJ (Ajuste 18, cartão P118-PO-AJUSTE-18-CAMPOS-BASE)

O desenho aceita os dois formatos que a Receita Federal emite: o antigo, só com números, e o novo, com **letras maiúsculas ou números nas 12 primeiras posições** e **2 dígitos verificadores numéricos** no fim (a Receita informou a geração do primeiro CNPJ com letras em julho de 2026). Vale para parceiro (3.1) e empresa (3.3): guardado sem máscara, em maiúsculas, 14 posições; os dois formatos convivem e o antigo não é convertido. A máscara da lista (`cnpjMascarado`) esconde as mesmas posições nos dois formatos. A conta exata do dígito verificador com letras será conferida na norma da Receita antes de implementar (SDD-09, D-14).

#### 3.3.3 Regra de produto ou obrigação de norma (Ajuste 18, cartão P118-PO-AJUSTE-18-CAMPOS-BASE)

Antes de chamar qualquer item de "obrigatório por regulação", é preciso responder, nesta ordem:

1. **Quem provê a conta:** qual instituição autorizada pelo Banco Central é a dona da conta da empresa (o banco que liquida, uma instituição de pagamento ou outro arranjo). Hoje não está definido (enquadramento regulatório em aberto, RN-19.16).
2. **Que tipo de conta é:** conta de depósitos, conta de pagamento ou outro arranjo (por exemplo, conta de garantia, que o core chama de `escrow`).
3. **Qual norma se aplica**, com o trecho que serve de **evidência**, a **data** da conferência e **quem** conferiu. Até lá, o item fica como "norma a conferir" e a exigência vale como regra de produto.

| Se a conta for…                                         | Norma a conferir (fonte oficial indicada pelo Tide)                                  | Situação                         |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------ | -------------------------------- |
| conta de depósitos                                      | Resolução CMN 4.753/2019 (abertura, manutenção e encerramento de conta de depósitos) | **pendente de validação** (D-18) |
| conta de pagamento                                      | Resolução BCB 96/2021 (abertura, manutenção e encerramento de conta de pagamento)    | **pendente de validação** (D-18) |
| outro arranjo                                           | a definir com o jurídico                                                             | **pendente de validação** (D-18) |
| em qualquer caso, beneficiário final e dados econômicos | regras de prevenção à lavagem de dinheiro de quem provê a conta (a identificar)      | **pendente de validação** (D-20) |

Este SDD **não afirma** o que cada norma exige: a tabela só diz onde procurar. O jurídico e quem cuida da conformidade preenchem a evidência; o modelo de dados não muda quando a resposta chegar, só a classe de cada item.

#### 3.3.4 Dicionário de campos da empresa titular e do Master inicial (Ajuste 17, cartão P117-PO-AJUSTE-17-DICIONARIO-EMPRESA-CONTA; E14/H14.2, E19/H19.3)

**Para que serve.** Junta, num lugar só, o que cada campo da **empresa titular** e do **Master inicial** significa, de onde vem, quando é exigido, como é conferido, quem vê e quem pode mudar. Usa só o que já está nos SDDs (3.3, 3.3.1, 3.7; SDD-B3, 4.5.2 e 4.5.3) e **não muda código nem API**. A conta tem o seu dicionário à parte (SDD-03, 5, "Dicionário de campos da conta PJ"): são **três registros separados**, ligados por referência, e nenhum copia o outro.

| Registro        | O que é                                                    | Onde fica                  | Liga-se a                                      |
| --------------- | ---------------------------------------------------------- | -------------------------- | ---------------------------------------------- |
| Empresa titular | a pessoa jurídica dona da conta, dentro de **um** parceiro | `core.empresa` (3.3)       | parceiro (`parceiro_id`)                       |
| Conta PJ        | a conta aberta para a empresa                              | `core.conta` (SDD-03, 3.1) | empresa (`empresa_id`) e parceiro              |
| Master inicial  | o acesso de uma pessoa à conta, com tipo Master            | `core.vinculo` (3.7)       | pessoa (`pessoa_id`, 3.5) e conta (`conta_id`) |

**Como ler as colunas.** **Etapa:** **R** = exigido para salvar a proposta (rascunho, R-36); **A** = exigido para a conta movimentar (R-35; SDD-03, C-33); **C** = só quando aplicável; **G** = gerado pelo core, ninguém informa; "—" = facultativo. **Fonte:** quem traz o dado (operador na retaguarda, consulta externa, core). **Quem vê:** **Ret** = retaguarda, conforme o papel (matriz do SDD-B3, 2.3) e com motivo (SDD-10); **IB** = Master e Operadores da conta. **Mudança:** **fixo** = não muda depois de gravado; **edita** = a retaguarda altera com versão e trilha (R-34); **ação** = muda só por uma ação própria registrada, nunca por edição livre. "Proposta" = campo que ainda não existe e depende da resposta indicada.

**Empresa titular**

| Campo                                  | Significado                                   | Tipo                                                | Fonte                                             | Etapa | Validação                                                                   | Quem vê                       | Mudança                                    |
| -------------------------------------- | --------------------------------------------- | --------------------------------------------------- | ------------------------------------------------- | ----- | --------------------------------------------------------------------------- | ----------------------------- | ------------------------------------------ |
| `id`                                   | código interno da empresa                     | texto                                               | core                                              | G     | —                                                                           | Ret                           | fixo                                       |
| `parceiro_id`                          | parceiro em que a empresa foi cadastrada      | texto (id do parceiro)                              | core, a partir do parceiro escolhido na tela      | G     | parceiro existe e está ativo (SDD-B3, 4.5.2, passo 1)                       | Ret                           | fixo                                       |
| `cnpj`                                 | inscrição da empresa na Receita               | texto, 14 posições, sem máscara                     | operador                                          | R     | formato numérico ou com letras (3.3.2); único **dentro do parceiro**        | Ret (inteiro); IB (mascarado) | fixo                                       |
| `razao_social`                         | nome jurídico da empresa                      | texto                                               | operador (de preferência, conferido na Receita)   | R     | não vazio                                                                   | Ret; IB                       | edita (a conta guarda a cópia da abertura) |
| `nome_fantasia`                        | nome comercial                                | texto                                               | operador                                          | —     | —                                                                           | Ret; IB                       | edita                                      |
| Endereço (proposta)                    | endereço da sede                              | estrutura (logradouro, número, cidade, UF, CEP)     | operador                                          | A     | CEP e UF válidos                                                            | Ret                           | edita                                      |
| Atividade (proposta)                   | atividade principal, código da Receita        | texto e data da consulta                            | consulta à Receita                                | A     | código existente; data da consulta registrada                               | Ret                           | edita (nova consulta)                      |
| Contato autorizado (proposta)          | com quem a Sinergia fala sobre a empresa      | nome, e-mail, telefone                              | operador                                          | R     | e-mail e telefone válidos; **não prova poderes**                            | Ret                           | edita                                      |
| Representantes e poderes (proposta)    | quem pode agir pela empresa e com que limites | lista: pessoa, papel, referência da prova, vigência | operador, a partir dos documentos (SDD-B3, 4.5.3) | A     | CPF com o cuidado da R-09; prova de poderes conferida para **esta** empresa | Ret                           | edita (versão nova a cada mudança)         |
| Beneficiário final (proposta)          | quem controla a empresa de fato               | referência da conferência                           | operador                                          | C     | quando aplicável (D-20)                                                     | Ret                           | edita                                      |
| Dados econômicos (proposta)            | porte da empresa                              | faixa e data de referência                          | operador                                          | C     | faixa, nunca valor exato (D-20)                                             | Ret                           | edita                                      |
| `verificacao`                          | se a empresa já passou pela validação         | `pendente` ou `concluida`                           | core, por ação do operador                        | A     | só `operador:` marca (R-37)                                                 | Ret                           | ação (`/verificacao`)                      |
| `verificacao_concluida_em`, `_por`     | quando e quem marcou                          | data e hora; ator                                   | core                                              | G     | —                                                                           | Ret                           | ação                                       |
| `verificacao_referencia`               | onde está a prova da validação                | texto (código interno)                              | operador, junto com a marcação                    | A     | nunca o documento nem link aberto (R-09; SDD-B3, 4.5.3)                     | Ret                           | ação                                       |
| `situacao`                             | se a empresa pode operar                      | `ativa` ou `suspensa`                               | core, por ação do operador                        | G     | transição registrada com motivo                                             | Ret; IB (efeito no login)     | ação (`/situacao`)                         |
| `versao`, `criado_em`, `atualizado_em` | controle de edição                            | número; datas                                       | core                                              | G     | —                                                                           | Ret                           | core                                       |

**Master inicial**

O Master inicial **não duplica a pessoa**: o pedido traz só o que serve para achar ou criar a identidade (3.5), e o registro do Master é o **vínculo** (3.7). CPF que já existe reaproveita a pessoa, com a senha e o token dela (Q14.5); os poderes são confirmados de novo **para esta conta** (R-35).

| Campo                                                  | Significado                                                    | Tipo                            | Fonte                                | Etapa    | Validação                                                             | Quem vê                             | Mudança                                       |
| ------------------------------------------------------ | -------------------------------------------------------------- | ------------------------------- | ------------------------------------ | -------- | --------------------------------------------------------------------- | ----------------------------------- | --------------------------------------------- |
| Pessoa (`vinculo.pessoa_id`)                           | referência à identidade de quem será Master                    | id da pessoa                    | core, achada ou criada pelo CPF      | R (D-16) | CPF válido; uma pessoa por CPF (3.5)                                  | Ret                                 | fixo                                          |
| CPF, nome, e-mail, celular (no pedido)                 | dados para achar ou criar a pessoa                             | como em `convidarUsuarioSchema` | operador                             | R        | CPF válido; e-mail válido; ficam na **pessoa**, não no vínculo        | Ret (CPF mascarado); IB (o próprio) | na pessoa, não aqui                           |
| Conta (`vinculo.conta_id`)                             | conta a que o acesso se refere                                 | id da conta                     | core, a conta aberta no mesmo pedido | G        | conta do mesmo parceiro (FK composta)                                 | Ret                                 | fixo                                          |
| `tipo_acesso`                                          | tipo do acesso                                                 | `master`                        | core                                 | G        | mínimo de um Master (R-24)                                            | Ret; IB (Gestão de acessos)         | ação (troca de Master só pela Sinergia, R-25) |
| `situacao`                                             | onde está o acesso                                             | situações de 3.7.1              | core                                 | G        | nasce `convite`                                                       | Ret; IB                             | ação                                          |
| `email_contato`, `celular_contato`                     | contato da pessoa **para esta conta**                          | e-mail; celular                 | operador                             | —        | formato                                                               | Ret; IB                             | edita                                         |
| `poderes_confirmados_em`, `_por`, `poderes_referencia` | confirmação de que o Master pode agir pela empresa nesta conta | data; ator; código interno      | core, por ação do operador           | A        | prova de poderes conferida (SDD-B3, 4.5.3, item 3); nunca o documento | Ret                                 | ação (`/poderes`)                             |

**Exemplo fictício.** O pedido e a resposta da abertura, com dados inventados, estão no SDD-B3, 4.5.2, separados: o que o operador envia e o que o core devolve não são a mesma coisa.

**O que fica em aberto.** Este dicionário **não decide** quais campos são exigidos por lei (D-18 a D-20), nem a política de numeração da conta (SDD-03, D3-11), nem o que a conta herda do parceiro (SDD-03, D3-A17.1). A conciliação dos contratos de abertura entre este SDD e o SDD-03 é a D-A17.1.

### 3.4 `core.conta` (colunas novas)

| Coluna       | Tipo   | Regra                                                                                                                               |
| ------------ | ------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| `empresa_id` | `text` | `NOT NULL` para `natureza = 'cliente'`, nulo para `interna`; FK composta (`empresa_id`, `parceiro_id`) → `empresa(id, parceiro_id)` |

`CHECK ((natureza = 'cliente') = (empresa_id IS NOT NULL))`. `titular` (SDD-00) continua como cópia da razão social no momento da abertura, para o extrato não mudar se a empresa trocar de nome. A conta não pode apontar para empresa de outro parceiro (FK composta, ADR-001 1.1). `categoria` ("Conta PJ Empresarial") e os estados da conta são do SDD-03. A conta aberta pelo Onboarding nasce **em abertura** e só passa a movimentar quando a R-35 for cumprida (SDD-03, C-33; Ajuste 01, cartão P101-PO-AJUSTE-01-ATIVACAO-CONTA).

### 3.5 `core.pessoa` (identidade; **sem** `parceiro_id`)

| Coluna          | Tipo          | Regra                                                                                |
| --------------- | ------------- | ------------------------------------------------------------------------------------ |
| `id`            | `text`        | PK (`randomUUID()`)                                                                  |
| `cpf_hmac`      | `text`        | `NOT NULL`, UQ; HMAC-SHA-256 do CPF (11 dígitos) com a chave `CORE_CPF_CHAVE` (R-09) |
| `cpf_cifrado`   | `text`        | `NOT NULL`; AES-256-GCM com `CORE_CPF_CIFRA`, para a retaguarda exibir com motivo    |
| `cpf_meio`      | `text`        | `NOT NULL`; os 6 dígitos do meio, para a máscara `***.456.789-**` sem decifrar       |
| `nome`          | `text`        | `NOT NULL`                                                                           |
| `nascimento`    | `date`        | nulo (campo do protótipo)                                                            |
| `nome_mae`      | `text`        | nulo                                                                                 |
| `nome_pai`      | `text`        | nulo                                                                                 |
| `documento`     | `jsonb`       | nulo; tipo, número e órgão do documento do protótipo                                 |
| `email`         | `text`        | `NOT NULL`; contato principal da pessoa                                              |
| `celular`       | `text`        | nulo; formato `celularSchema`                                                        |
| `versao`        | `integer`     | `NOT NULL DEFAULT 1`                                                                 |
| `criado_em`     | `timestamptz` | `NOT NULL DEFAULT now()`                                                             |
| `atualizado_em` | `timestamptz` | `NOT NULL DEFAULT now()`                                                             |

A pessoa **cruza parceiros** (Q14.5). Por isso: nenhuma rota do BFF dos clientes lista pessoas; a busca por CPF é só da retaguarda, com motivo; o repositório escopado só chega à pessoa **por um vínculo do parceiro** (R-07).

### 3.6 `core.credencial` (uma por pessoa)

| Coluna                  | Tipo          | Regra                                                                                                                        |
| ----------------------- | ------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `pessoa_id`             | `text`        | PK, FK → `pessoa(id)`                                                                                                        |
| `situacao`              | `text`        | `NOT NULL`, `CHECK (situacao IN ('pendente','ativa','bloqueada'))`; `pendente` = sem senha ainda (convite)                   |
| `senha_hash`            | `text`        | nulo enquanto `pendente`; `scrypt` do `node:crypto` com sal próprio e pimenta `CORE_SENHA_PIMENTA` (R-10)                    |
| `senha_alterada_em`     | `timestamptz` | nulo                                                                                                                         |
| `tentativas_senha`      | `smallint`    | `NOT NULL DEFAULT 0`                                                                                                         |
| `token_semente_cifrada` | `text`        | nulo; semente TOTP (RFC 6238) cifrada com `CORE_TOKEN_CIFRA`                                                                 |
| `token_situacao`        | `text`        | `NOT NULL DEFAULT 'pendente'`, `CHECK (token_situacao IN ('pendente','ativo','bloqueado'))` (`segurancaSchema.token.status`) |
| `token_ultimo_passo`    | `bigint`      | nulo; último passo TOTP aceito (impede reuso do mesmo código)                                                                |
| `tentativas_token`      | `smallint`    | `NOT NULL DEFAULT 0`                                                                                                         |
| `bloqueada_em`          | `timestamptz` | nulo                                                                                                                         |
| `versao`                | `integer`     | `NOT NULL DEFAULT 1`                                                                                                         |

Senha e token **únicos por pessoa**, valendo em todos os parceiros vinculados (Q14.5, RN-28). `UPDATE` permitido em todas as colunas menos `pessoa_id` (é estado, não registro; o histórico vai para a trilha, sem os valores).

### 3.7 `core.vinculo`

| Coluna             | Tipo          | Regra                                                                                                     |
| ------------------ | ------------- | --------------------------------------------------------------------------------------------------------- |
| `id`               | `text`        | PK                                                                                                        |
| `parceiro_id`      | `text`        | `NOT NULL`                                                                                                |
| `conta_id`         | `text`        | `NOT NULL`; FK composta (`conta_id`, `parceiro_id`) → `conta(id, parceiro_id)`                            |
| `pessoa_id`        | `text`        | `NOT NULL`, FK → `pessoa(id)`                                                                             |
| `tipo_acesso`      | `text`        | `NOT NULL`, `CHECK (tipo_acesso IN ('master','operador'))` (RN-29)                                        |
| `situacao`         | `text`        | `NOT NULL`, ver 3.7.1                                                                                     |
| `email_contato`    | `text`        | nulo; e-mail informado pelo Master para esta conta (D-04)                                                 |
| `celular_contato`  | `text`        | nulo; idem                                                                                                |
| `versao_acesso`    | `bigint`      | `NOT NULL DEFAULT 1`; sobe a cada mudança de tipo, situação ou permissões (SDD-02)                        |
| `criado_em`        | `timestamptz` | `NOT NULL DEFAULT now()` ("Data de vínculo" da lista do protótipo)                                        |
| `criado_por`       | `text`        | `NOT NULL`; ator (`vinculo:`, `operador:`, `sistema`)                                                     |
| `atualizado_em`    | `timestamptz` | `NOT NULL DEFAULT now()`                                                                                  |
| `ultimo_evento_em` | `timestamptz` | nulo; último login ou ação na conta ("Último evento" do protótipo), atualizado no máximo 1 vez por minuto |

**Poderes do Master confirmados (Ajuste 01, cartão P101-PO-AJUSTE-01-ATIVACAO-CONTA).** Colunas novas, que só fazem sentido no vínculo Master:

| Coluna                    | Tipo          | Regra                                                                                               |
| ------------------------- | ------------- | --------------------------------------------------------------------------------------------------- |
| `poderes_confirmados_em`  | `timestamptz` | nulo; preenchido quando a Sinergia confirma que a pessoa pode representar a empresa **nesta conta** |
| `poderes_confirmados_por` | `text`        | nulo; sempre um `operador:` (nunca `sistema`, salvo na semente de demonstração, 10.2)               |
| `poderes_referencia`      | `text`        | nulo; onde está a prova (por exemplo, o documento que dá os poderes), sem o documento em si         |

`CHECK (poderes_confirmados_em IS NULL OR tipo_acesso = 'master')`. "Master válido" (3.7.1) e "Master com poderes confirmados" são coisas diferentes: o primeiro garante que a conta sempre tem alguém responsável (R-24); o segundo é uma das condições para a conta movimentar (R-35). Os poderes são confirmados **por vínculo**, isto é, por conta: a mesma pessoa ser Master com poderes confirmados em outra conta, outra empresa ou outro parceiro não vale aqui (a identidade é reaproveitada, Q14.5; os poderes não).

UQ (`conta_id`, `pessoa_id`): uma pessoa tem **um** vínculo por conta (RN-10). Reconvidar quem foi excluído reaproveita a mesma linha (volta a `convite`), com trilha. Índices: (`pessoa_id`, `parceiro_id`) para a lista de contas no login; (`conta_id`, `tipo_acesso`, `situacao`) para a contagem de Masters. Alçada e matriz são do SDD-02 (colunas e tabela novas lá).

#### 3.7.1 Situações do vínculo

Seguem os status do protótipo (divergência 15 do E14). As transições de tela são do po-conta (H12.2); o core garante só o que está abaixo.

| `situacao`             | Rótulo               | Entra no IB? | Conta para o mínimo de Master? |
| ---------------------- | -------------------- | ------------ | ------------------------------ |
| `convite`              | Convite enviado      | não          | **sim**                        |
| `em_analise`           | Em análise           | não          | sim                            |
| `aguardando_biometria` | Aguardando biometria | não          | sim                            |
| `ativo`                | Ativo                | **sim**      | sim                            |
| `inativo`              | Inativo              | não          | **não**                        |
| `excluido`             | Excluído             | não          | não                            |
| `cancelado`            | Cancelado            | não          | não                            |
| `reprovado`            | Reprovado            | não          | não                            |

"Bloqueado" do código de hoje vira `inativo` (D-05). "Master válido" = `tipo_acesso = 'master'` e situação em (`convite`, `em_analise`, `aguardando_biometria`, `ativo`): a conta recém-aberta pelo Onboarding nasce com o Master em `convite` e já cumpre a regra. Cumprir a R-24 **não** libera a conta para movimentar: para isso vale a R-35 (Ajuste 01, cartão P101-PO-AJUSTE-01-ATIVACAO-CONTA).

### 3.8 `core.sessao`

| Coluna              | Tipo          | Regra                                                                                                                                              |
| ------------------- | ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`                | `text`        | PK (`randomUUID()`); aparece na trilha, **nunca** serve como credencial                                                                            |
| `token_hash`        | `text`        | `NOT NULL`, UQ; SHA-256 do token opaco (32 bytes aleatórios, base64url). O token em si nunca é gravado                                             |
| `parceiro_id`       | `text`        | `NOT NULL`, FK → `parceiro(id)`                                                                                                                    |
| `pessoa_id`         | `text`        | `NOT NULL`, FK → `pessoa(id)`                                                                                                                      |
| `canal`             | `text`        | `NOT NULL`, `web` ou `app` (`X-Canal`)                                                                                                             |
| `estado`            | `text`        | `NOT NULL`, `CHECK (estado IN ('aguardando_token','autenticada','com_conta','encerrada'))`                                                         |
| `conta_id`          | `text`        | nulo; FK composta (`conta_id`, `parceiro_id`) → `conta`                                                                                            |
| `vinculo_id`        | `text`        | nulo; FK → `vinculo(id)`; preenchido junto com `conta_id`                                                                                          |
| `fotografia_acesso` | `jsonb`       | nulo; tipo de acesso e `versao_acesso` lidos ao entrar na conta (o SDD-02 acrescenta a matriz e a alçada)                                          |
| `origem_id`         | `text`        | nulo; FK → `sessao(id)`; sessão que esta substituiu (troca de token, R-15)                                                                         |
| `criada_em`         | `timestamptz` | `NOT NULL DEFAULT now()`                                                                                                                           |
| `ultimo_uso_em`     | `timestamptz` | `NOT NULL DEFAULT now()`; atualizado no máximo 1 vez a cada 60 s                                                                                   |
| `expira_em`         | `timestamptz` | `NOT NULL`; prazo absoluto (R-17)                                                                                                                  |
| `encerrada_em`      | `timestamptz` | nulo                                                                                                                                               |
| `encerrada_motivo`  | `text`        | nulo; `sair`, `inatividade`, `prazo`, `substituida`, `encerrar_sessoes`, `parceiro_suspenso`, `empresa_suspensa`, `senha_alterada`, `token_falhou` |
| `encerrada_por`     | `text`        | nulo; ator que encerrou                                                                                                                            |
| `ip`                | `text`        | nulo; `X-Ip-Origem`                                                                                                                                |
| `dispositivo`       | `text`        | nulo; resumo do agente do navegador ou do app (até 200 caracteres)                                                                                 |

Índices: (`pessoa_id`, `estado`); (`parceiro_id`, `estado`); (`conta_id`, `estado`). `UPDATE` permitido só em `estado`, `ultimo_uso_em`, `encerrada_*`; `conta_id`, `vinculo_id` e `fotografia_acesso` são gravados **uma vez** (escolher conta cria uma sessão nova, R-15). Nenhuma sessão é apagada (P4).

### 3.9 Mudanças na fundação (SDD-00)

| Onde                                               | Mudança                                                            | Por quê                                     |
| -------------------------------------------------- | ------------------------------------------------------------------ | ------------------------------------------- |
| `trilha.ator_tipo`, `operacao.ator_tipo`, `X-Ator` | aceitar `pessoa` além de `vinculo`, `operador`, `sistema`          | login, saída e troca de senha não têm conta |
| Tabela 3.4 (privilégios)                           | `parceiro`: `UPDATE` nas colunas de 3.1; tabelas novas como abaixo | —                                           |
| Cabeçalhos (4.1)                                   | novo `X-Sessao` (token da sessão do cliente, R-13)                 | o core confere a sessão, não só o ator      |

Privilégios de `core_app` nas tabelas novas: `parceiro_dominio`, `empresa`, `pessoa`, `credencial`, `vinculo`, `sessao` com `SELECT`, `INSERT` e `UPDATE` só nas colunas citadas em cada tabela; **nenhum `DELETE`**.

### 3.10 Políticas de linha (RLS)

O SDD-00 (P3a, D-02) deixou a troca da política `core_app_tudo` para este SDD. **Se o Tide aprovar a D-02 do SDD-00:** nas tabelas com `parceiro_id` (`parceiro_dominio`, `empresa`, `conta`, `vinculo`, `sessao` e as do SDD-00), a política passa a `USING (parceiro_id = current_setting('app.parceiro_id', true))`, com `SET LOCAL app.parceiro_id` aberto pelo repositório escopado em cada transação. `pessoa` e `credencial` não têm parceiro: continuam com `core_app_tudo` e só são lidas pelo módulo de identidade (R-07). A resolução por host (4.2) e as rotas `/admin` rodam com `app.parceiro_id = '*'` e uma política extra `OR current_setting('app.parceiro_id', true) = '*'`, aberta só pelo repositório da plataforma. **Até a aprovação**, vale só o repositório escopado (opção A).

---

## 4. API do core

Convenções do SDD-00 (4.1): prefixo `/core/v1`, `Authorization` de serviço, `X-Parceiro`, `X-Canal`, `X-Requisicao`, `Idempotency-Key` em toda escrita (com as exceções de R-14), erro no `erroCoreSchema`. Novo cabeçalho de entrada: **`X-Sessao`**, o token opaco da sessão, que o BFF recebe do cookie ou do `Authorization` do app e repassa.

### 4.1 Schemas que já existem e são usados

| Schema (arquivo)                                                                           | Uso aqui                                                |
| ------------------------------------------------------------------------------------------ | ------------------------------------------------------- |
| `identificadorSchema`, `textoSchema`, `contaSchema` (`comum.ts`)                           | ids e textos                                            |
| `isValidCpf`, `onlyDigits`, `maskCpf` (`cpf.ts`)                                           | validação do CPF                                        |
| `mascararCpf` (`acessos.ts`)                                                               | `***.456.789-**` nas listas                             |
| `contaBancariaSchema`, `listaContasSchema` (`contas.ts`)                                   | base da lista de contas do login (ganha campos, 4.4)    |
| `trocarSenhaSchema`, `senhaTrocadaSchema`, `celularSchema`, `regrasDaSenha` (`usuario.ts`) | troca de senha (sem o campo `usuario`, 4.4)             |
| `marcaIdSchema` (`marcas.ts`)                                                              | `marca_id` do parceiro                                  |
| `usuarioDaContaSchema`, `statusUsuarioSchema` (`acessos.ts`)                               | substituídos pela proposta `vinculoDaContaSchema` (4.4) |

### 4.2 Rotas para o BFF dos clientes (`CORE_TOKEN_BFF`)

| Método e rota                                                      | Cabeçalhos                    | Pedido                              | Resposta 2xx                                                                     | Erros (seção 7)                                                                                                                       |
| ------------------------------------------------------------------ | ----------------------------- | ----------------------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /core/v1/parceiros/por-host/{host}`                           | sem `X-Parceiro`              | caminho: host bruto                 | `200` `parceiroPublicoSchema`                                                    | 404 `parceiro_indisponivel`                                                                                                           |
| `GET /core/v1/parceiros/{id}/publico`                              | sem `X-Parceiro` (app)        | caminho: `parceiroIdSchema`         | `200` `parceiroPublicoSchema`                                                    | 404 `parceiro_indisponivel`                                                                                                           |
| `POST /core/v1/sessoes`                                            | `X-Parceiro`, `X-Canal`       | `loginSenhaSchema`                  | `201` `sessaoCriadaSchema` (estado `aguardando_token`)                           | 400, 401 `credenciais_invalidas`, 404 `parceiro_indisponivel`, 503                                                                    |
| `POST /core/v1/sessoes/atual/token`                                | `X-Sessao`                    | `loginTokenSchema`                  | `200` `sessaoCriadaSchema` (estado `autenticada` ou `com_conta`, **token novo**) | 401 `token_invalido`, 401 `sessao_invalida`                                                                                           |
| `GET /core/v1/sessoes/atual`                                       | `X-Sessao`                    | —                                   | `200` `sessaoCoreSchema`                                                         | 401 `sessao_invalida`, 404 `parceiro_indisponivel`                                                                                    |
| `GET /core/v1/sessoes/atual/contas`                                | `X-Sessao`                    | —                                   | `200` `contasDaPessoaSchema`                                                     | 401                                                                                                                                   |
| `PUT /core/v1/sessoes/atual/conta`                                 | `X-Sessao`                    | `contaSchema`                       | `200` `sessaoCriadaSchema` (`com_conta`, **token novo**)                         | 401, 404 `conta_inexistente`, 422 `conta_indisponivel`                                                                                |
| `DELETE /core/v1/sessoes/atual`                                    | `X-Sessao`                    | —                                   | `204`                                                                            | — (sempre `204`, mesmo já encerrada)                                                                                                  |
| `POST /core/v1/sessoes/atual/confirmacoes`                         | `X-Sessao`                    | `confirmacaoSchema` (senha e token) | `201` `{ confirmacao, expiraEm }`                                                | 401 `sessao_invalida`, 422 `confirmacao_invalida`                                                                                     |
| `POST /core/v1/pessoas/eu/senha`                                   | `X-Sessao`                    | `trocarSenhaCoreSchema`             | `200` `senhaTrocadaSchema`                                                       | 400, 401, 422 `senha_fraca`, 422 `confirmacao_invalida`                                                                               |
| `GET /core/v1/contas/{conta}/usuarios?busca&situacao`              | `X-Sessao`                    | consulta                            | `200` `vinculoDaContaSchema[]`                                                   | 401, 403 `sem_permissao`, 404 `conta_inexistente`, 409 `conta_trocada`                                                                |
| `POST /core/v1/contas/{conta}/usuarios`                            | `X-Sessao`, `Idempotency-Key` | `convidarUsuarioSchema`             | `201` `vinculoDaContaSchema`                                                     | 400, 401, 403, 409 `usuario_ja_vinculado`, 422 `confirmacao_invalida`                                                                 |
| `PATCH /core/v1/contas/{conta}/usuarios/{vinculo}`                 | `X-Sessao`, `Idempotency-Key` | `alterarVinculoSchema`              | `200` `vinculoDaContaSchema`                                                     | 400, 401, 403, 404 `usuario_inexistente`, 409 `conflito_versao`, 422 `ultimo_master`, 422 `acao_sobre_si`, 422 `confirmacao_invalida` |
| `POST /core/v1/contas/{conta}/usuarios/{vinculo}/sessoes/encerrar` | `X-Sessao`, `Idempotency-Key` | `{}`                                | `200` `{ encerradas: number }`                                                   | 401, 403, 404 `usuario_inexistente`                                                                                                   |

`{conta}` no caminho tem de ser a conta da sessão (`409 conta_trocada`, ADR-001 4.3). "Sem permissão" nas rotas de usuários = a sessão não é de um Master (R-23); o resto da matriz é do SDD-02.

### 4.3 Rotas para o BFF da retaguarda (`CORE_TOKEN_RETAGUARDA`, `X-Ator: operador:`, `X-Motivo`)

| Método e rota                                                 | Pedido                                      | Resposta 2xx                                              | Erros                                                                                 |
| ------------------------------------------------------------- | ------------------------------------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `GET /core/v1/admin/parceiros?busca&situacao`                 | consulta                                    | `200` `parceiroAdminSchema[]`                             | 401                                                                                   |
| `POST /core/v1/admin/parceiros`                               | `novoParceiroSchema`                        | `201` `parceiroAdminSchema`                               | 400, 409 `parceiro_em_uso` (id ou CNPJ), 409 `dominio_em_uso`, 400 `dominio_invalido` |
| `PATCH /core/v1/admin/parceiros/{p}`                          | `alterarParceiroSchema`                     | `200` `parceiroAdminSchema`                               | 400, 404 `parceiro_inexistente`, 409 `conflito_versao`                                |
| `POST /core/v1/admin/parceiros/{p}/situacao`                  | `{ situacao, versaoAtual }`                 | `200` `parceiroAdminSchema`                               | 404, 409 `conflito_versao`                                                            |
| `POST /core/v1/admin/parceiros/{p}/dominios`                  | `{ host, tipo }`                            | `201` `dominioSchema`                                     | 400 `dominio_invalido`, 409 `dominio_em_uso`                                          |
| `POST /core/v1/admin/parceiros/{p}/dominios/{host}/desativar` | `{}`                                        | `200` `dominioSchema`                                     | 404                                                                                   |
| `GET /core/v1/admin/parceiros/{p}/empresas?busca`             | consulta                                    | `200` `empresaSchema[]`                                   | 404 `parceiro_inexistente`                                                            |
| `POST /core/v1/admin/parceiros/{p}/empresas`                  | `novaEmpresaSchema`                         | `201` `empresaSchema`                                     | 400, 409 `cnpj_em_uso`                                                                |
| `PATCH /core/v1/admin/empresas/{e}`                           | `alterarEmpresaSchema`                      | `200` `empresaSchema`                                     | 404 `empresa_inexistente`, 409 `conflito_versao`                                      |
| `POST /core/v1/admin/empresas/{e}/situacao`                   | `{ situacao, versaoAtual }`                 | `200` `empresaSchema`                                     | 404, 409                                                                              |
| `POST /core/v1/admin/empresas/{e}/verificacao`                | `{ situacao, referencia?, versaoAtual }`    | `200` `empresaSchema`                                     | 400, 404, 409 `conflito_versao`                                                       |
| `POST /core/v1/admin/empresas/{e}/contas`                     | `novaContaSchema` (com o Master inicial)    | `201` `{ conta, master: vinculoDaContaSchema }`           | 400, 409 `conta_em_uso` (agência e número)                                            |
| `POST /core/v1/admin/contas/{c}/usuarios/{v}/poderes`         | `{ confirmados, referencia?, versaoAtual }` | `200` `vinculoDaContaSchema`                              | 400, 404, 409 `conflito_versao`, 422 `nao_e_master`                                   |
| `GET /core/v1/admin/pessoas?cpf=`                             | consulta (CPF)                              | `200` `pessoaAdminSchema` (vínculos por parceiro e conta) | 404 `pessoa_inexistente`                                                              |
| `GET /core/v1/admin/contas/{c}/usuarios`                      | —                                           | `200` `vinculoDaContaSchema[]`                            | 404                                                                                   |
| `PATCH /core/v1/admin/contas/{c}/usuarios/{v}`                | `alterarVinculoSchema` (sem confirmação)    | `200` `vinculoDaContaSchema`                              | 404, 409, 422 `ultimo_master`                                                         |
| `POST /core/v1/admin/contas/{c}/masters/trocar`               | `trocarMasterSchema`                        | `200` `{ novo, anterior }` (`vinculoDaContaSchema`)       | 404, 409 `conflito_versao`, 422 `ultimo_master`                                       |
| `POST /core/v1/admin/pessoas/{pessoa}/sessoes/encerrar`       | `{ parceiro?: id }`                         | `200` `{ encerradas: number }`                            | 404                                                                                   |
| `POST /core/v1/admin/pessoas/{pessoa}/credencial/desbloquear` | `{}`                                        | `200` `{ situacao }`                                      | 404                                                                                   |

As rotas `/verificacao` e `/poderes` vêm do Ajuste 01 (cartão P101-PO-AJUSTE-01-ATIVACAO-CONTA): registram o **resultado** da validação da empresa e da confirmação dos poderes do Master (R-35). Se essas marcações passam pelo workflow de aprovação (X9) e qual papel da Sinergia pode fazê-las fica para o Tide (D-15); até lá, o core aceita qualquer `operador:` com motivo, como as outras linhas.

Toda rota `/admin` grava trilha com o motivo (R-17 do SDD-00). Cadastro e mudança de parceiro chegam **já aprovados** pelo workflow da retaguarda (X9), como a configuração no SDD-00.

**Alinhamento de 19/12 (SDD-00, 13.1, linha 1):** as cinco escritas de parceiro acima (`POST /admin/parceiros`, `PATCH /admin/parceiros/{p}`, `/situacao`, `/dominios` e `/dominios/{host}/desativar`) **não entram no `rotasCoreV1`**: são os serviços que o aplicador do SDD-08 chama para os tipos `parceiro.cadastrar`, `parceiro.alterar`, `parceiro.situacao.alterar` e `parceiro.dominio.*`. Pedido, resposta, erros e regras desta tabela continuam valendo para esses serviços; o BFF da retaguarda abre uma solicitação (`POST /core/v1/admin/solicitacoes`) em vez de chamá-las. As leituras e as rotas de empresa, conta, vínculo e pessoa continuam chamáveis.

### 4.4 Propostas de contrato (não editar o pacote neste cartão)

Arquivo novo proposto: `packages/contratos/src/core-identidade.ts`. Formato aproximado:

```ts
export const parceiroIdSchema = z.string().regex(/^[a-z0-9-]{2,40}$/)
// Ajuste 18 (P118-PO-AJUSTE-18-CAMPOS-BASE): aceita o CNPJ só com números e o com letras e números (3.3.2).
export const cnpjSchema = z
  .string()
  .transform((v) => v.replace(/[.\/-]/g, '').toUpperCase()) // tira a máscara; letras em maiúsculas
  .pipe(z.string().regex(/^[0-9A-Z]{12}\d{2}$/)) // + dígito verificador (conta da Receita, a conferir: SDD-09 D-14)
export const cpfSchema = z.string().refine(isValidCpf, 'CPF inválido').transform(onlyDigits)
export const senhaEletronicaSchema = z.string().regex(/^\d{8}$/) // igual a trocarSenhaSchema.nova
export const codigoTokenSchema = z.string().regex(/^\d{6}$/)

/** Rótulo de domínio (RN-04): minúsculas, números e hífen, nunca na ponta. */
export const rotuloDominioSchema = z.string().regex(/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/)
export const DOMINIOS_RESERVADOS = [
  'www',
  'api',
  'app',
  'bff',
  'core',
  'cms',
  'retaguarda',
  'admin',
  'painel',
  'login',
  'entrar',
  'auth',
  'sso',
  'conta',
  'contas',
  'static',
  'assets',
  'cdn',
  'img',
  'mail',
  'smtp',
  'email',
  'ftp',
  'status',
  'suporte',
  'ajuda',
  'docs',
  'blog',
  'sinergia',
  'localhost',
  'teste',
  'dev',
  'demo',
  'homolog',
  'staging',
  'producao',
] as const // proposta; a lista final é D-02

export const parceiroPublicoSchema = z.object({
  id: parceiroIdSchema,
  nome: textoSchema,
  marcaId: marcaIdSchema.nullable(),
}) // nunca leva CNPJ, situação, contato nem lista de domínios

export const loginSenhaSchema = z.strictObject({
  cpf: cpfSchema,
  senha: z.string().regex(/^\d{6,8}$/),
})
export const loginTokenSchema = z.strictObject({ codigo: codigoTokenSchema })
export const sessaoCriadaSchema = z.object({
  token: z.string().min(43), // só nesta resposta; o BFF põe no cookie e não repassa ao front web
  estado: z.enum(['aguardando_token', 'autenticada', 'com_conta']),
  expiraEm: z.iso.datetime({ offset: true }),
})
export const sessaoCoreSchema = z.object({
  id: identificadorSchema,
  estado: z.enum(['autenticada', 'com_conta']),
  parceiro: parceiroPublicoSchema,
  pessoa: z.object({ id: identificadorSchema, nome: textoSchema }),
  conta: z
    .object({
      id: identificadorSchema,
      empresa: textoSchema,
      agencia: z.string(),
      numero: z.string(),
    })
    .nullable(),
  vinculo: z
    .object({
      id: identificadorSchema,
      tipoAcesso: z.enum(['master', 'operador']),
      versaoAcesso: z.int(),
    })
    .nullable(),
  acessoDesatualizado: z.boolean(), // versao_acesso atual > a da fotografia (R-20)
  expiraEm: z.iso.datetime({ offset: true }),
}) // o SDD-02 estende com permissões e alçada

export const contaDaPessoaSchema = contaBancariaSchema
  .pick({ id: true, razaoSocial: true, agencia: true, conta: true })
  .extend({
    cnpjMascarado: z.string(),
    tipoAcesso: z.enum(['master', 'operador']),
    disponivel: z.boolean(),
    motivo: z.enum(['acesso_inativo', 'empresa_suspensa', 'conta_indisponivel']).nullable(),
  })
export const contasDaPessoaSchema = z.object({ itens: z.array(contaDaPessoaSchema) })

export const confirmacaoSchema = z.strictObject({
  senha: senhaEletronicaSchema,
  codigo: codigoTokenSchema,
})

export const situacaoVinculoSchema = z.enum([
  'convite',
  'em_analise',
  'aguardando_biometria',
  'ativo',
  'inativo',
  'excluido',
  'cancelado',
  'reprovado',
])
export const vinculoDaContaSchema = z.object({
  id: identificadorSchema,
  nome: textoSchema,
  cpfMascarado: z.string().regex(/^\*{3}\.\d{3}\.\d{3}-\*{2}$/),
  email: z.email().nullable(),
  celular: z.string().nullable(),
  tipoAcesso: z.enum(['master', 'operador']),
  situacao: situacaoVinculoSchema,
  vinculadoEm: z.iso.datetime({ offset: true }),
  ultimoEventoEm: z.iso.datetime({ offset: true }).nullable(),
  eu: z.boolean(),
  versao: z.int().positive(),
})
export const convidarUsuarioSchema = z.strictObject({
  cpf: cpfSchema,
  nome: z.string().trim().min(3).max(80),
  nascimento: z.iso.date().optional(),
  nomeMae: z.string().trim().max(120).optional(),
  nomePai: z.string().trim().max(120).optional(),
  email: z.email().max(120),
  celular: celularSchema.optional(),
  tipoAcesso: z.enum(['master', 'operador']),
  confirmacao: identificadorSchema, // da rota /confirmacoes (RN-26)
  // o SDD-02 acrescenta: permissoes, alcadaCentavos
})
export const alterarVinculoSchema = z.strictObject({
  versaoAtual: z.int().positive(),
  tipoAcesso: z.enum(['master', 'operador']).optional(),
  situacao: situacaoVinculoSchema.optional(),
  confirmacao: identificadorSchema.optional(), // obrigatória no IB, ausente na retaguarda
})
export const trocarMasterSchema = z.strictObject({
  anterior: identificadorSchema, // vínculo Master que sai
  novo: z.union([
    z.strictObject({ vinculo: identificadorSchema }),
    convidarUsuarioSchema.omit({ tipoAcesso: true, confirmacao: true }),
  ]),
  situacaoAnterior: z.enum(['cancelado', 'operador']), // cancelar ou rebaixar a Operador (D-06)
})
export const trocarSenhaCoreSchema = trocarSenhaSchema
  .omit({ usuario: true })
  .extend({ codigo: codigoTokenSchema })
```

Mudanças propostas em schemas que **já existem**:

| Schema                                                                              | Mudança                                                                                       | Quebra?                                      |
| ----------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | -------------------------------------------- |
| `usuarioSchema` e todo `...extend` de `usuario.ts`, `multicontas.ts`                | o campo `usuario` passa a **opcional e ignorado**; o BFF usa a pessoa da sessão (SDD-00 R-18) | não para quem envia; sai na v2               |
| `acessos.ts`: `executorSchema` (`executadoPor`), `listarUsuariosSchema.usuario`     | marcados obsoletos; o core recusa (`400`) se vierem na rota nova                              | não: a rota nova usa `convidarUsuarioSchema` |
| `acessos.ts`: `perfilDeAcessoSchema`, `statusUsuarioSchema`, `usuarioDaContaSchema` | ficam até a tela nova (M5 da ADR-001); tabela de conversão em 10.2                            | não                                          |
| `listaContasSchema`                                                                 | itens ganham `disponivel` e `motivo` **opcionais**                                            | não                                          |
| `sessao.ts` (`DemoSession`)                                                         | vira só espelho do `GET /api/sessao`; `userId` passa a ser o `pessoa.id`                      | não na F de migração I3; ver 10              |

### 4.5 O que o BFF expõe ao front (para os devs do BFF e do front)

O BFF é o único que fala com o core. Rotas novas ou mudadas:

| Rota do BFF                       | Chama no core                                   | Observação                                                                          |
| --------------------------------- | ----------------------------------------------- | ----------------------------------------------------------------------------------- |
| `GET /api/parceiro`               | `por-host/{host}` (web) ou `{id}/publico` (app) | devolve `{ parceiro: { nome }, marca }` (marca do CMS pelo `marcaId`); `Vary: Host` |
| `POST /api/sessao`                | `POST /sessoes`                                 | grava o cookie (web) ou devolve o token (app)                                       |
| `POST /api/sessao/token`          | `POST /sessoes/atual/token`                     | troca o cookie pelo token novo                                                      |
| `GET /api/sessao`                 | `GET /sessoes/atual`                            | o IB desenha topo e menu a partir dela                                              |
| `GET /api/contas`                 | `GET /sessoes/atual/contas`                     | mantém `listaContasSchema` (com `disponivel`, `motivo`)                             |
| `PUT /api/sessao/conta`           | `PUT /sessoes/atual/conta`                      | mesmo caminho do contrato atual (`ContasServico.trocar`); troca o cookie            |
| `DELETE /api/sessao`              | `DELETE /sessoes/atual`                         | apaga o cookie                                                                      |
| `POST /api/confirmacoes`          | `POST /sessoes/atual/confirmacoes`              | senha e token antes de ação sensível                                                |
| `POST /api/usuarios/eu/senha`     | `POST /pessoas/eu/senha`                        | hoje `POST /usuarios/{usuario}/senha`; o `{usuario}` do caminho é ignorado até sair |
| `/api/contas/{conta}/usuarios...` | rotas de 4.2                                    | substitui o `AcessosServico` simulado                                               |

- **Web:** cookie `__Host-ib_sessao`, `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/`, sem `Domain` (fica preso ao host exato: a sessão do Aurora nunca vai ao Boreal). Em dev (`http://*.localhost`), o nome é `ib_sessao` sem `Secure` quando `BFF_AMBIENTE=dev`.
- **App:** o mesmo token, guardado no armazenamento seguro do aparelho, enviado em `Authorization: Bearer`; o parceiro vem do build em `X-App-Parceiro` e o canal em `X-Canal: app` (o único atributo que diferencia web e app, decisão de 18/12).
- **Host:** o BFF lê `Host`; aceita `X-Forwarded-Host` só se `BFF_PROXY_CONFIAVEL=1` (o proxy da hospedagem). O proxy do Vite em dev tem de **preservar o Host** (sem `changeOrigin`).

---

## 5. Regras e invariantes

**Parceiro e domínio**

- **R-01.** Todo pedido do BFF dos clientes tem um parceiro, e um só: no web, o do **host** (Q14.9); no app, o do **ID do build** (Q14.12). O front nunca escolhe o parceiro por parâmetro, corpo ou cabeçalho próprio (RN-06).
- **R-02.** Host desconhecido, desativado, reservado, de formato inválido, de parceiro **suspenso**, de parceiro sem configuração vigente (SDD-00, seção 8) ou ID de app inexistente: `404 parceiro_indisponivel`, **sempre o mesmo corpo e o mesmo tempo de resposta aproximado**. O BFF responde ao front `404` com esse corpo, e o IB mostra a página **sem nenhuma marca**, só com o símbolo de indisponibilidade e sem login (Q14.11, resposta e; RN-07; H14.5).
- **R-03.** Domínio único em toda a plataforma (PK de `parceiro_dominio`); nunca é reaproveitado por outro parceiro, nem depois de desativado.
- **R-04.** Normalização do host antes de qualquer busca: minúsculas, sem porta, sem ponto final. Cada rótulo segue `rotuloDominioSchema` (RN-04); rótulo com `xn--` (acento) é inválido. O primeiro rótulo não pode estar em `DOMINIOS_RESERVADOS`. Domínios-base aceitos vêm do ambiente: `BFF_DOMINIOS_BASE` (dev: `localhost`; demo: o coringa da Sinergia). O host sem subdomínio `localhost` só existe na semente de dev (parceiro `demo`, seção 10).
- **R-05.** A marca vem do CMS pelo `parceiro.marca_id` (RN-06). Parceiro sem `marca_id` recebe marca vazia, e o IB mostra o espaço neutro; nunca a marca de outro parceiro (H14.4.e).
- **R-06.** Ao **suspender** um parceiro, na mesma transação: `situacao = 'suspenso'`, **todas** as sessões não encerradas do parceiro passam a `encerrada` com motivo `parceiro_suspenso`, e a trilha registra a quantidade (Q14.11). Reativar não revive sessões. Os dados continuam no core e visíveis só na retaguarda (SDD-00 R-22).

**Identidade**

- **R-07.** Uma pessoa por CPF (Q14.5). O módulo de identidade é o único que lê `pessoa` e `credencial`; o repositório escopado do parceiro só chega à pessoa por um vínculo dele. Nenhuma resposta ao BFF dos clientes diz se o CPF tem vínculo em outro parceiro, em outra empresa ou outra conta (RN-05, H14.8.c).
- **R-08.** Senha e token são da pessoa e valem em todos os parceiros vinculados (RN-28). A troca de senha muda para todos; a tela avisa com texto fixo, **sem** dizer quantos nem quais parceiros (Q14.5).
- **R-09.** O CPF nunca é gravado aberto fora de `cpf_cifrado`. Busca por CPF usa `cpf_hmac` (HMAC, não hash simples, porque CPFs são poucos e um hash puro se quebra por força bruta). CPF não aparece em trilha, log técnico, `operacao.pedido` nem erro (SDD-00 R-15).
- **R-10.** Senha guardada com `scrypt` (sal por pessoa e pimenta de ambiente), comparação em tempo constante. A semente do token é cifrada. Nada disso sai do core.
- **R-11.** Login em dois passos: senha, depois token. CPF inexistente, CPF **sem vínculo neste parceiro**, senha errada e credencial bloqueada dão a **mesma** resposta (`401 credenciais_invalidas`, mesmo corpo), e o core faz o cálculo do `scrypt` mesmo quando o CPF não existe, para o tempo não denunciar (RN-05, ADR-001 R10).
- **R-12.** Tentativas: cada senha errada soma 1 em `tentativas_senha`; cada token errado soma 1 em `tentativas_token`. No limite (`identidade.tentativasMaximas`, padrão proposto 5, D-03), a credencial vai para `bloqueada` e **todas** as sessões da pessoa são encerradas. Acerto zera o contador do passo. Desbloqueio só pela retaguarda ou pelo fluxo de Esqueci a senha (fora deste SDD). Como a identidade é única, o bloqueio vale em todos os parceiros (consequência aceita do Q14.5).

**Sessão**

- **R-13.** O token da sessão é opaco (32 bytes aleatórios), entregue **uma vez** e guardado só como hash. Todo pedido do BFF em nome do cliente leva `X-Sessao`. O core confere: sessão existe, não encerrada, não expirada, do mesmo `X-Parceiro`, parceiro ativo, credencial não bloqueada. Falhou qualquer uma: `401 sessao_invalida`, mesmo corpo. O ator da trilha é derivado da sessão (`pessoa:` ou `vinculo:`); se o BFF mandar `X-Ator` diferente, `401` e trilha `seguranca.recusa`.
- **R-14.** Estados: `aguardando_token` → `autenticada` → `com_conta`, e de qualquer um para `encerrada`. Sessão `aguardando_token` vale 5 minutos e só aceita a rota do token; 3 tokens errados na mesma sessão a encerram (`token_falhou`), além do contador da R-12.
- **R-15.** O token muda (sessão nova, a anterior `encerrada` com motivo `substituida` e `origem_id` ligando as duas) ao passar o token e ao escolher ou trocar de conta. Evita fixação de sessão (ADR-001 4.2).
- **R-16.** Uma conta ativa por sessão. Pedido com `{conta}` diferente da conta da sessão: `409 conta_trocada` (ADR-001 4.3), sem executar nada.
- **R-17.** Expiração: por **inatividade** (`sessao.inatividadeMinutos`, padrão proposto 10) e por **prazo absoluto** (`sessao.prazoHoras`, padrão proposto 8), ambos na configuração do parceiro (D-01). Sessão vencida é encerrada na primeira vez que for vista (`inatividade` ou `prazo`) e por uma tarefa do core a cada 5 minutos.
- **R-18.** Escolher conta: a conta precisa ter vínculo da pessoa **neste parceiro**; sem vínculo, `404 conta_inexistente` (igual a conta que não existe). Com vínculo mas indisponível (vínculo não `ativo`, empresa suspensa, conta não ativa), `422 conta_indisponivel` (RN-12, Q14.11).
- **R-19.** Lista de contas no login: todos os vínculos da pessoa **neste parceiro** em situação `ativo` ou `inativo`, com `disponivel` e `motivo`; os outros estados (convite, excluído, cancelado...) não aparecem. Uma só conta disponível: o BFF escolhe sozinho e o IB entra direto (RN-09). Nenhuma disponível: a sessão fica `autenticada`, o IB mostra a lista sem opção de entrar (empresa suspensa: "bloqueio depois do login", Q14.11). Nunca há lista de parceiros (Q14.5).
- **R-20.** **Fotografia do acesso.** Ao entrar numa conta, o core grava em `sessao.fotografia_acesso` o tipo de acesso e a `versao_acesso` do vínculo naquele momento; o SDD-02 acrescenta matriz e alçada. Durante a sessão, **vale a fotografia**: mudança de tipo, situação ou permissões vale no **próximo login** (Q14.10, RN-18). `GET /sessoes/atual` devolve `acessoDesatualizado: true` quando a versão do vínculo subiu, só para o IB poder avisar. Trocar de conta tira uma fotografia nova da conta escolhida.
- **R-21.** **Encerrar todas as sessões** (X8):
  - pelo **Master no IB**: encerra as sessões da pessoa daquele vínculo cuja conta ativa é **esta conta**. Não alcança sessões em outra conta, empresa ou parceiro (RN-05: o Master de uma empresa não interfere no acesso da pessoa a outra). Proposta do arquiteto; ver D-08;
  - pela **Sinergia na retaguarda**: encerra todas as sessões da pessoa, em todos os parceiros, ou só num parceiro, se informado.
  - Encerrar é idempotente: repetir devolve `encerradas: 0`.
- **R-22.** Trocar a senha encerra as **outras** sessões da pessoa, em todos os parceiros (motivo `senha_alterada`); a sessão atual continua. Proposta; ver D-07.

**Vínculo e Master**

- **R-23.** As rotas de usuários do IB (4.2) exigem sessão `com_conta` cuja fotografia diga `master` (RN-29, Gestão de acessos só do Master). Operador: `403 sem_permissao`. A Sinergia faz o mesmo pela retaguarda, com motivo (Q14.6 c).
- **R-24.** **Mínimo de um Master.** Em toda conta de cliente que não esteja encerrada, existe pelo menos um vínculo "Master válido" (3.7.1). Toda mudança que tiraria o último (mudar tipo para Operador, mudar situação para `inativo`, `excluido`, `cancelado` ou `reprovado`) é recusada com `422 ultimo_master`, no IB e na retaguarda (Q14.8, RN-19). A abertura de conta exige o Master inicial no mesmo pedido (handoff, Onboarding passo 4).
- **R-25.** **Troca de Master só pela Sinergia** (Q14.8): a rota `/admin/contas/{c}/masters/trocar` faz, **numa transação**, a promoção do novo (vínculo existente vira Master, ou CPF novo vira vínculo Master em `convite`), a saída do anterior (`cancelado` ou rebaixado a Operador, D-06) e o encerramento das sessões do anterior nesta conta. A R-24 é conferida no fim da transação.
- **R-26.** Ninguém altera o próprio vínculo pelo IB (tipo, situação; matriz e alçada no SDD-02): `422 acao_sobre_si` (RN-38, H14.8.e e f; Q14.16 segue a recomendação do PM até o Tide responder).
- **R-27.** O IB pode dar o tipo Master a um usuário (H14.8.a: o Master escolhe o tipo no passo 2), mas a regra R-24 vale sempre e a troca do **único** Master só passa pela Sinergia. Ver D-06 sobre o print com o rádio Master desabilitado.
- **R-28.** Convidar um CPF: se a pessoa não existe, o core cria `pessoa` e `credencial` `pendente` e o vínculo em `convite`. Se existe, cria **só o vínculo**; os dados da pessoa **não mudam** (o Master de um parceiro não edita a identidade usada em outro); `email`/`celular` informados ficam no vínculo (`*_contato`). A resposta e a trilha visível à conta são iguais nos dois casos (RN-05, ADR-001 R10). CPF já vinculado **a esta conta**: `409 usuario_ja_vinculado` (é dado da própria conta).
- **R-29.** Ações sensíveis do IB (convidar, mudar tipo ou situação) exigem uma `confirmacao` válida: criada por `POST /sessoes/atual/confirmacoes` com senha e token certos, de uso único, válida por 5 minutos, presa à sessão (RN-26). Errar a senha ou o token aqui soma nas tentativas da R-12.
- **R-30.** Toda mudança de tipo ou situação sobe `vinculo.versao_acesso` em 1 (o SDD-02 faz o mesmo para matriz e alçada).

**Empresa**

- **R-31.** Empresa pertence a um só parceiro; CNPJ não se repete dentro do parceiro e pode se repetir entre parceiros, sem ligação (RN-02).
- **R-32.** **Suspender empresa** (Q14.11): `situacao = 'suspensa'`; as contas dela deixam de ser escolhíveis (R-18, R-19); as sessões com conta ativa numa conta dela são encerradas (motivo `empresa_suspensa`), na mesma transação. O login da pessoa continua valendo para outras empresas. Toda chamada do BFF dos clientes a uma conta de empresa suspensa responde `422 conta_indisponivel`. Encerrar as sessões é proposta do arquiteto (D-09).
- **R-33.** A retaguarda continua lendo tudo de parceiro e empresa suspensos, com motivo (Q14.11, SDD-00 R-22).

**Plataforma**

- **R-34.** Todo cadastro e mudança de parceiro, domínio, empresa, conta, pessoa, credencial, vínculo e sessão grava trilha na mesma transação (RN-25; SDD-00 R-16), sem senha, token, semente nem CPF aberto.

**Condições para a conta PJ movimentar (Ajuste 01, decisão do Tide de 19/12/2026; cartão P101-PO-AJUSTE-01-ATIVACAO-CONTA; histórias H19.3 e H14.2)**

Na v1, quem conduz o Onboarding é a Sinergia, na retaguarda.

- **R-35.** Uma conta de cliente só pode passar a movimentar dinheiro de verdade (SDD-03, C-33) quando as duas condições abaixo forem verdadeiras ao mesmo tempo:
  1. a **empresa titular** está com a validação `concluida` (3.3);
  2. a conta tem **pelo menos um Master** "válido" (3.7.1) **com poderes confirmados para esta conta** (3.7).

  O parceiro estar ativo e habilitado não conta como validação da empresa. A identidade da pessoa é reaproveitada (Q14.5), mas a confirmação de poderes feita em outra conta, empresa ou parceiro não vale aqui. O que entra na validação e quem aprova não são decididos neste SDD (D-14, D-15).

- **R-36.** **Proposta incompleta pode ser salva.** A Sinergia pode gravar a empresa e a conta com a validação pendente e com o Master sem poderes confirmados: a conta fica **em abertura** (SDD-03, C-01), sem movimentar, e a retaguarda mostra o que falta. Continua valendo a R-24: a abertura já leva o Master inicial. Se a proposta pode ser salva antes até de ter um Master, é dúvida (D-16).
- **R-37.** **Demonstração não é prova.** Em `CORE_AMBIENTE=demo`, a semente pode marcar empresas como validadas e Masters com poderes confirmados, para a demonstração funcionar (10.2). Essas marcações têm ator `sistema` e referência fixa "demonstração com dados fictícios"; **não valem como validação real**, não são copiadas por nenhum importador para outro ambiente, e fora de `demo` o core recusa marcação feita por `sistema` (`403 sem_permissao`).

---

## 6. Concorrência e idempotência

### 6.1 Travas

| Operação                                                   | Trava                                                                                                                                                                         | Por quê                                                                                                               |
| ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Mudar tipo ou situação de vínculo, convidar, trocar Master | `SELECT ... FROM core.conta WHERE parceiro_id = $p AND id = $c FOR UPDATE` (a trava de conta do SDD-00), depois `SELECT ... FROM core.vinculo WHERE conta_id = $c FOR UPDATE` | dois Masters rebaixando um ao outro ao mesmo tempo: o segundo vê o primeiro já rebaixado e recebe `422 ultimo_master` |
| Suspender parceiro                                         | `SELECT ... FROM core.parceiro WHERE id = $p FOR UPDATE`; depois `UPDATE core.sessao ... WHERE parceiro_id = $p AND estado <> 'encerrada'`                                    | login concorrente: a criação da sessão relê a situação do parceiro dentro da transação e recusa                       |
| Suspender empresa                                          | `FOR UPDATE` na empresa; `UPDATE` das sessões das contas dela                                                                                                                 | idem para escolher conta                                                                                              |
| Login, token, tentativas                                   | `SELECT ... FROM core.credencial WHERE pessoa_id = $x FOR UPDATE`                                                                                                             | contador de tentativas certo sob tentativas em paralelo (força bruta)                                                 |
| Editar parceiro, empresa, pessoa                           | trava otimista por `versao` (`versaoAtual` no pedido); outra versão: `409 conflito_versao`                                                                                    | edição de formulário na retaguarda                                                                                    |
| Validar sessão (todo pedido)                               | sem trava; leitura simples por `token_hash`                                                                                                                                   | caminho quente; a suspensão e o encerramento valem no pedido seguinte                                                 |

A ordem das travas, quando há mais de uma, é sempre: parceiro → empresa → conta → vínculo → credencial → sessão. Tempo de espera, repetição em impasse e `503 tente_novamente`: SDD-00, 6.1.

### 6.2 Idempotência

- Rotas de cadastro e de vínculo (`POST` e `PATCH` de 4.2 e 4.3) seguem a SDD-00, 6.2: `Idempotency-Key` obrigatório, escopos `usuarios.convidar`, `usuarios.alterar`, `usuarios.sessoes.encerrar`, `admin.parceiros.criar`, `admin.empresas.criar`, `admin.contas.abrir`, `admin.masters.trocar` etc.
- **Exceção às rotas de sessão e de credencial** (`POST /sessoes`, `/sessoes/atual/token`, `PUT /sessoes/atual/conta`, `DELETE /sessoes/atual`, `/confirmacoes`, `/pessoas/eu/senha`): **não** usam a tabela `idempotencia`, porque a resposta leva um token, e a SDD-00 R-15 proíbe guardar segredo. Repetir um login cria outra sessão (a sobra expira em 5 minutos); repetir sair ou encerrar não muda nada. A troca de senha repetida com a mesma senha atual falha (a atual já mudou), o que é o comportamento certo.

---

## 7. Erros

Formato `erroCoreSchema` (SDD-00, 7.1). Códigos novos ou com uso novo:

| HTTP | `erro`                  | Mensagem                                                          | Quando                                                     | O BFF traduz para                              |
| ---- | ----------------------- | ----------------------------------------------------------------- | ---------------------------------------------------------- | ---------------------------------------------- |
| 400  | `entrada_invalida`      | Confira os dados enviados.                                        | schema recusou                                             | `400 validacao`                                |
| 400  | `dominio_invalido`      | Use só letras minúsculas, números e hífen.                        | R-04 (só na retaguarda)                                    | igual                                          |
| 401  | `credenciais_invalidas` | CPF ou senha inválidos.                                           | R-11 (qualquer motivo do passo da senha)                   | `401 credenciais_invalidas`                    |
| 401  | `token_invalido`        | Token inválido ou expirado. Gere um novo código no aplicativo.    | token errado ou repetido (texto de hoje do IB)             | igual                                          |
| 401  | `sessao_invalida`       | Sua sessão terminou. Entre de novo.                               | R-13 (inexistente, encerrada, expirada, de outro parceiro) | `401 nao_autenticado`                          |
| 403  | `sem_permissao`         | Você não tem permissão para esta operação.                        | Operador em rota de Master (R-23)                          | igual                                          |
| 404  | `parceiro_indisponivel` | Serviço indisponível.                                             | R-02                                                       | `404 parceiro_indisponivel` (página sem marca) |
| 404  | `parceiro_inexistente`  | Parceiro não encontrado.                                          | só `/admin`                                                | —                                              |
| 404  | `empresa_inexistente`   | Empresa não encontrada.                                           | só `/admin`                                                | —                                              |
| 404  | `conta_inexistente`     | Conta não encontrada.                                             | R-18, e conta de outro parceiro                            | `404 nao-encontrado`                           |
| 404  | `usuario_inexistente`   | Usuário não encontrado.                                           | vínculo que não é desta conta                              | `404 nao-encontrado`                           |
| 404  | `pessoa_inexistente`    | Pessoa não encontrada.                                            | só `/admin`                                                | —                                              |
| 409  | `conta_trocada`         | Você trocou de conta em outra aba. Recarregue.                    | R-16                                                       | igual                                          |
| 409  | `usuario_ja_vinculado`  | Este CPF já é usuário desta conta.                                | R-28                                                       | igual                                          |
| 409  | `parceiro_em_uso`       | Já existe parceiro com este identificador ou CNPJ.                | `/admin`                                                   | —                                              |
| 409  | `dominio_em_uso`        | Este endereço já está em uso.                                     | R-03                                                       | —                                              |
| 409  | `cnpj_em_uso`           | Este CNPJ já está cadastrado neste parceiro.                      | R-31                                                       | —                                              |
| 409  | `conta_em_uso`          | Agência e conta já existem.                                       | UQ de `conta`                                              | —                                              |
| 409  | `conflito_versao`       | Os dados mudaram. Recarregue e tente de novo.                     | 6.1                                                        | igual                                          |
| 422  | `ultimo_master`         | A conta precisa de pelo menos um Master. Peça a troca à Sinergia. | R-24                                                       | igual                                          |
| 422  | `acao_sobre_si`         | Você não pode alterar o seu próprio acesso.                       | R-26                                                       | igual                                          |
| 422  | `confirmacao_invalida`  | Senha ou token inválidos.                                         | R-29 (confirmação errada, vencida ou já usada)             | igual                                          |
| 422  | `senha_fraca`           | A nova senha não segue as regras.                                 | `regrasDaSenha` com algum item falso                       | igual                                          |
| 422  | `conta_indisponivel`    | Conta indisponível. Fale com o Master ou com o banco.             | R-18, R-32                                                 | igual                                          |

`ErroCore` e `traduzirErro()` do BFF ganham esses códigos na etapa I2 (seção 10).

---

## 8. Auditoria e log

### 8.1 Ações novas da trilha

| `acao`                                             | Alvo     | `antes` / `depois` (só o que mudou)                 |
| -------------------------------------------------- | -------- | --------------------------------------------------- |
| `parceiro.criar`, `parceiro.alterar`               | parceiro | campos do cadastro (CNPJ só mascarado)              |
| `parceiro.situacao.alterar`                        | parceiro | situação; `depois.sessoesEncerradas` (R-06)         |
| `parceiro.dominio.incluir`, `.desativar`           | domínio  | host, tipo, ativo                                   |
| `empresa.criar`, `.alterar`, `.situacao.alterar`   | empresa  | campos; `sessoesEncerradas` na suspensão            |
| `conta.abrir`                                      | conta    | agência, número, empresa                            |
| `pessoa.criar`, `pessoa.alterar`                   | pessoa   | nome, contato; **nunca o CPF**                      |
| `credencial.senha.alterar`                         | pessoa   | só `alteradaEm`                                     |
| `credencial.bloquear`, `.desbloquear`              | pessoa   | situação, motivo (`tentativas` ou operador)         |
| `vinculo.criar`                                    | vínculo  | tipo, situação                                      |
| `vinculo.tipo.alterar`, `vinculo.situacao.alterar` | vínculo  | de → para (H14.13.a)                                |
| `master.trocar`                                    | conta    | vínculo anterior e novo                             |
| `sessao.entrar`                                    | sessão   | canal, IP, dispositivo                              |
| `sessao.falhar`                                    | pessoa   | passo (`senha` ou `token`); só quando o CPF existe  |
| `sessao.conta.escolher`                            | sessão   | conta                                               |
| `sessao.encerrar`                                  | sessão   | motivo                                              |
| `sessao.encerrar_todas`                            | pessoa   | quem pediu, alcance (conta ou parceiro), quantidade |

- `parceiro_id` da linha: o do parceiro onde o fato ocorreu (para `sessao.*`, o do domínio). `conta_id`: preenchido nas ações de vínculo e de sessão com conta, para o Histórico da conta (H14.13.d) achar só as suas.
- Login falho com CPF que não existe: **não** vai para a trilha (não há alvo e não se grava CPF); vai para o log técnico com `parceiro` e contagem.
- Acesso da Sinergia: toda rota `/admin` de leitura grava `acesso_dado_cliente` com motivo (SDD-00). Se o parceiro vê esse registro é [aberto] (Q14.6); o desenho já permite, porque a linha tem `parceiro_id`.
- O Histórico de acessos da conta (aba do protótipo) lê `vinculo.*`, `master.trocar` e `sessao.encerrar_todas` com aquele `conta_id`, do mais recente ao mais antigo.

### 8.2 Log técnico

Segue a SDD-00, 9.4. Proibido no log: CPF, senha, código de token, token de sessão, `X-Sessao`, cookie, `Authorization`, semente, `CORE_CPF_*`, `CORE_SENHA_PIMENTA`. Pode: `sessao.id`, `pessoa.id`, `parceiro`, resultado do login (`ok`, `falha_senha`, `falha_token`, `bloqueio`). Alerta (nível `aviso`) quando um IP passa de 20 falhas de login em 10 minutos (sinal de força bruta).

---

## 9. Casos de teste

"[PG]" exige Postgres; os outros rodam também no repositório em arquivo. A semente de teste tem dois parceiros, `aurora` (`aurora.localhost`) e `boreal` (`boreal.localhost`), e a pessoa **P** (CPF válido fictício) com vínculos nos dois.

### Parceiro e domínio

- **T-01.** **Dado** o host `aurora.localhost:5250`, **quando** o BFF resolve, **então** `200` com `{ id: 'aurora', nome, marcaId }` e nada mais (sem CNPJ, situação ou contato).
- **T-02.** **Dado** os hosts `naoexiste.localhost`, `api.localhost`, `Aurora .localhost`, `xn--aurra-pta.localhost`, um host de parceiro suspenso e um de parceiro sem configuração, **quando** resolvidos, **então** todos dão `404 parceiro_indisponivel` com corpo idêntico (byte a byte, menos `requisicao`).
- **T-03.** **Dado** `AURORA.localhost.` (maiúsculas e ponto final), **quando** resolvido, **então** acha `aurora` (R-04).
- **T-04.** **Dado** o domínio `aurora.localhost` desativado, **quando** a retaguarda tenta incluí-lo no `boreal`, **então** `409 dominio_em_uso`.
- **T-05.** **Dado** o app com `X-App-Parceiro: boreal`, **quando** pede `/api/parceiro`, **então** recebe o Boreal; com `X-App-Parceiro: inexistente`, `404 parceiro_indisponivel` igual ao do web.
- **T-06.** **Dado** o parceiro `aurora` sem `marca_id`, **quando** o IB pede a marca, **então** recebe marca vazia, nunca a do Boreal.
- **T-07.** **Dado** um pedido ao BFF com `Host: boreal.localhost` e `X-Forwarded-Host: aurora.localhost` sem `BFF_PROXY_CONFIAVEL`, **quando** resolve, **então** vale o Boreal.

### Login e identidade

- **T-08.** **Dado** P com senha certa em `aurora`, **quando** `POST /sessoes`, **então** `201` com estado `aguardando_token`; **quando** manda o token certo, **então** estado `autenticada`, token novo, e o token antigo dá `401 sessao_invalida`.
- **T-09.** **Dado** quatro pedidos de login em `aurora`: CPF inexistente, CPF que só tem vínculo no `boreal`, senha errada de P e P com credencial bloqueada, **quando** feitos, **então** os quatro dão `401 credenciais_invalidas` com o mesmo corpo, e a diferença de tempo entre eles fica abaixo de 50 ms na mediana de 20 repetições.
- **T-10.** **Dado** P, **quando** erra a senha 5 vezes (em `aurora` e `boreal` alternados), **então** a credencial fica `bloqueada`, as sessões abertas de P nos dois parceiros caem e a 6ª tentativa com a senha certa dá `401 credenciais_invalidas`.
- **T-11.** **Dado** P com 3 erros de senha, **quando** acerta, **então** `tentativas_senha` volta a 0.
- **T-12.** **Dado** uma sessão `aguardando_token`, **quando** erra o token 3 vezes, **então** a sessão é encerrada (`token_falhou`); **quando** passam 5 minutos sem token, **então** `401 sessao_invalida`.
- **T-13.** **Dado** um código TOTP aceito, **quando** reenviado no mesmo passo de 30 s, **então** `401 token_invalido` (`token_ultimo_passo`).
- **T-14.** **Dado** P troca a senha logada em `aurora`, **quando** tenta entrar em `boreal` com a senha antiga, **então** `401`; com a nova, entra (RN-28). **E** a sessão de P em `boreal` aberta antes cai (`senha_alterada`), a de `aurora` continua.
- **T-15.** **Dado** a troca de senha, **quando** a resposta volta, **então** não contém quantidade nem nome de parceiros.
- **T-16.** **Dado** qualquer teste desta suíte, **quando** a trilha, o log técnico, `operacao.pedido` e as respostas são varridos pelo CPF de P (com e sem máscara de 11 dígitos), pela senha e pelos tokens, **então** nada aparece, salvo `cpf_meio` dentro da máscara.

### Conta e sessão

- **T-17.** **Dado** P com uma conta disponível em `boreal`, **quando** passa o token, **então** a sessão já volta `com_conta` (RN-09).
- **T-18.** **Dado** P com três vínculos em `aurora` (um `ativo`, um `inativo`, um `convite`), **quando** lista as contas, **então** vê dois itens: o ativo `disponivel: true` e o inativo `disponivel: false, motivo: 'acesso_inativo'`; o convite não aparece; nenhuma conta do `boreal` aparece (RN-28, H14.6.g).
- **T-19.** **Dado** P em `aurora`, **quando** `PUT /sessoes/atual/conta` com uma conta do `boreal` e com um id inventado, **então** os dois dão `404 conta_inexistente` com o mesmo corpo.
- **T-20.** **Dado** P escolheu a conta A1, **quando** troca para A2, **então** token novo, a sessão anterior `substituida`, a fotografia é a de A2, e um pedido com `{conta} = A1` dá `409 conta_trocada`.
- **T-21.** **Dado** o cookie de `aurora`, **quando** enviado ao BFF com `Host: boreal.localhost`, **então** `401` (sessão de outro parceiro). Navegador: logar em `aurora.localhost`, abrir `boreal.localhost` → tela de login do Boreal.
- **T-22.** **Dado** uma sessão parada por 11 minutos (com `inatividadeMinutos = 10`), **quando** usada, **então** `401 sessao_invalida` e a sessão fica `encerrada` com motivo `inatividade`; **dado** uma sessão ativa há 8 h 1 min, **então** `prazo`.
- **T-23.** **Dado** `DELETE /sessoes/atual` duas vezes, **quando** feito, **então** `204` nas duas e o token não vale mais.
- **T-24.** **Dado** o BFF manda `X-Sessao` de P e `X-Ator: vinculo:<de outra pessoa>`, **quando** chega ao core, **então** `401` e trilha `seguranca.recusa`.

### Fotografia e encerrar sessões

- **T-25.** **Dado** P Operador em A1 com sessão aberta, **quando** o Master o torna Master, **então** a sessão de P continua como Operador e `GET /sessoes/atual` mostra `acessoDesatualizado: true`; **quando** P entra de novo, **então** é Master (Q14.10).
- **T-26.** **Dado** P inativado por um Master com sessão de P aberta em A1, **quando** P faz o próximo pedido, **então** a sessão segue a fotografia (Q14.10, RN-18); **quando** o Master usa "Encerrar sessões", **então** o próximo pedido de P dá `401` e P não consegue escolher A1 de novo (`422 conta_indisponivel`).
- **T-27.** **Dado** P com sessões em A1 (`aurora`), A2 (`aurora`) e B1 (`boreal`), **quando** o Master de A1 encerra as sessões de P, **então** só a de A1 cai; **quando** a Sinergia encerra todas, **então** as três caem.
- **T-28.** **Dado** um Operador, **quando** chama qualquer rota de usuários (listar, convidar, alterar, encerrar), **então** `403 sem_permissao` e nada gravado.

### Master

- **T-29.** **Dado** a conta com um só Master M, **quando** M (ou a Sinergia) muda M para Operador, inativa ou exclui M, **então** `422 ultimo_master` e nada muda.
- **T-30.** **Dado** M1 e M2 Masters, **quando** M1 rebaixa M2 e M2 rebaixa M1 **ao mesmo tempo**, **então** exatamente um dá `200` e o outro `422 ultimo_master` (R-24). [PG] com duas conexões; em arquivo, com `Promise.all`.
- **T-31.** **Dado** M, **quando** tenta mudar o próprio tipo ou se inativar pelo IB, **então** `422 acao_sobre_si` (mesmo havendo outro Master).
- **T-32.** **Dado** a conta com M único, **quando** a Sinergia troca para o CPF novo N com motivo, **então** N vira vínculo Master em `convite`, M fica `cancelado`, as sessões de M nesta conta caem, e há uma linha `master.trocar` com o motivo.
- **T-33.** **Dado** a troca de Master com a criação de N falhando (CPF inválido), **quando** roda, **então** M continua Master (tudo ou nada).
- **T-34.** **Dado** a abertura de conta sem Master inicial, **quando** enviada, **então** `400 entrada_invalida`.

### Convite

- **T-35.** **Dado** o Master de A1 (`aurora`) convida o CPF de P, que já tem vínculo no `boreal` com outro nome e e-mail, **quando** confirma, **então** a resposta tem a mesma forma de um CPF novo, o vínculo novo existe, `pessoa.nome` e `pessoa.email` de P não mudam, e o e-mail informado fica em `vinculo.email_contato` (R-28).
- **T-36.** **Dado** o CPF já vinculado a A1, **quando** convidado de novo para A1, **então** `409 usuario_ja_vinculado`.
- **T-37.** **Dado** um convite sem `confirmacao`, com confirmação vencida, já usada ou de outra sessão, **quando** enviado, **então** `422 confirmacao_invalida` e nada gravado.
- **T-38.** **Dado** o mesmo convite com a mesma `Idempotency-Key` duas vezes, **quando** enviado, **então** um só vínculo e a mesma resposta (`Idempotent-Replayed: true`).

### Suspensões

- **T-39.** **Dado** `aurora` com 3 sessões abertas, **quando** a Sinergia suspende, **então** as 3 ficam `encerrada` com `parceiro_suspenso`, o próximo pedido delas dá `401`, `aurora.localhost` resolve `404 parceiro_indisponivel` e o login dá `404 parceiro_indisponivel`. **Quando** reativa, **então** as sessões continuam encerradas e o login volta.
- **T-40.** **Dado** um login de `aurora` em andamento (senha passou), **quando** o parceiro é suspenso antes do token, **então** o token dá `401 sessao_invalida`. [PG] com a suspensão em outra conexão.
- **T-41.** **Dado** P com contas nas empresas E1 (suspensa) e E2 (ativa) do mesmo parceiro, **quando** entra, **então** o login passa, E1 aparece `disponivel: false, motivo: 'empresa_suspensa'` e E2 pode ser escolhida (Q14.11).
- **T-42.** **Dado** P com sessão em conta de E1, **quando** E1 é suspensa, **então** essa sessão cai (`empresa_suspensa`) e uma sessão de P em E2 continua.
- **T-43.** **Dado** E1 suspensa, **quando** a retaguarda lê suas contas com motivo, **então** `200` e trilha `acesso_dado_cliente`.

### Isolamento e cadastro

- **T-44.** **Dado** a semente de dois parceiros, **quando** cada rota de 4.2 é chamada com sessão de `aurora` e ids (conta, vínculo) do `boreal`, **então** todas respondem igual a um id inventado (`404` com o mesmo corpo). A lista de rotas sai do registro `rotasCoreV1` (SDD-00, 4.3), então rota nova entra sozinha.
- **T-45.** **Dado** o CNPJ X na empresa de `aurora`, **quando** a retaguarda cadastra X em `boreal`, **então** `201` (empresa separada); **quando** cadastra X de novo em `aurora`, **então** `409 cnpj_em_uso`.
- **T-46.** **Dado** uma conta, **quando** a retaguarda tenta ligá-la a empresa de outro parceiro, **então** `404 empresa_inexistente` (e a FK composta recusa no [PG]).
- **T-47.** [PG] **Dado** o papel `core_app`, **quando** tenta `DELETE` em `pessoa`, `vinculo` ou `sessao`, ou `UPDATE` em `sessao.conta_id`, **então** `permission denied`.
- **T-48.** **Dado** a edição de parceiro com `versaoAtual` antiga, **quando** enviada, **então** `409 conflito_versao`.
- **T-49.** **Dado** qualquer mudança de 8.1, **quando** a gravação da trilha falha (simulada), **então** a mudança inteira é desfeita.

### Condições para movimentar (Ajuste 01, cartão P101-PO-AJUSTE-01-ATIVACAO-CONTA)

- **T-50.** **Dado** uma empresa nova com todos os campos preenchidos, **quando** a retaguarda a cadastra, **então** ela nasce com a validação `pendente` (R-35).
- **T-51.** **Dado** uma conta aberta pelo Onboarding com a empresa pendente e o Master sem poderes confirmados, **quando** a retaguarda salva, **então** `201`, a conta fica em abertura e nenhuma movimentação é aceita (R-36; SDD-03, TC-66).
- **T-52.** **Dado** o mesmo CNPJ validado em `aurora`, **quando** a mesma empresa é cadastrada em `boreal`, **então** ela nasce `pendente` em `boreal` (R-35).
- **T-53.** **Dado** uma pessoa Master com poderes confirmados na conta A, **quando** ela vira Master da conta B, **então** o vínculo em B nasce sem poderes confirmados (R-35).
- **T-54.** **Dado** um vínculo Operador, **quando** a retaguarda tenta confirmar poderes nele, **então** `422 nao_e_master`.
- **T-55.** **Dado** `CORE_AMBIENTE` diferente de `demo`, **quando** uma marcação de validação ou de poderes chega com ator `sistema`, **então** `403 sem_permissao` e nada muda (R-37).

---

## 10. Migração do que o core simulado já faz

### 10.1 Hoje

| Peça                                                           | O que faz hoje                                                                                                                      | Vai para                                                                                                 |
| -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `apps/core/src/semente.ts`                                     | três contas (`atlas`, `nova-rota`, `atelie-verde`) sem parceiro, empresa nem usuário                                                | ganham o parceiro `demo`, uma empresa cada (CNPJs de `apps/bff/src/sessoes.ts`) e vínculos               |
| `apps/bff/src/sessoes.ts`                                      | `Map` fixo: cabeçalho `x-sessao` (`usuario-demo`, `usuario-atlas`) → lista de contas; CNPJ e categoria fixos                        | sai na I4; a lista vem de `GET /sessoes/atual/contas`; CNPJ vem da empresa; categoria do SDD-03          |
| `apps/bff/src/servidor.ts`                                     | `autorizar()` confere só "a conta é da sessão"                                                                                      | sessão real (R-13), `409 conta_trocada` (R-16)                                                           |
| `apps/ib/src/features/acesso/LoginScreen.tsx`                  | aceita o CPF `123.456.789-09`, qualquer senha de 6 dígitos e qualquer token menos `000000`; grava `DemoSession` no `sessionStorage` | chama `POST /api/sessao` e `/api/sessao/token`; o texto de demonstração continua em `CORE_AMBIENTE=demo` |
| `packages/contratos/src/acessos.ts` e o serviço simulado do IB | 4 perfis, `executadoPor` no corpo, dados no navegador                                                                               | rotas de 4.2; perfis convertidos (10.2); a tela nova é a M5 da ADR-001                                   |
| `packages/contratos/src/usuario.ts`                            | `usuario` em todo pedido                                                                                                            | ignorado; pessoa da sessão                                                                               |

### 10.2 Semente nova (só `CORE_AMBIENTE=demo`)

- Parceiro `demo`, domínio `localhost` (tipo `dev`): as três contas de hoje, para o IB em `http://localhost:<porta>` e os testes de navegador atuais continuarem iguais.
- Parceiros `aurora` (`aurora.localhost`) e `boreal` (`boreal.localhost`), cada um com duas empresas fictícias e uma conta por empresa, um com `marca_id` e outro sem.
- Pessoa "Marina Duarte", CPF `123.456.789-09` (o `demoUser` de hoje), id `usuario-demo`: Master nas três contas do `demo`, Operador numa conta do `aurora`; pessoa `usuario-atlas`: Master só em `atlas`. Assim um CPF já tem vínculos em dois parceiros.
- Conversão dos perfis simulados (ADR-001, seção 5; RN-17): Administrador → `master`; Aprovador, Operador e Consulta → `operador` (a matriz equivalente é do SDD-02).
- Token em `demo`: para as pessoas da semente, o core aceita qualquer código de 6 dígitos menos `000000` (comportamento de hoje); fora de `demo`, e para qualquer outra pessoa, só TOTP.
- Validação e poderes em `demo` (Ajuste 01, cartão P101-PO-AJUSTE-01-ATIVACAO-CONTA): as empresas da semente nascem com a validação `concluida` e os Masters com poderes confirmados, com ator `sistema` e referência "demonstração com dados fictícios", para as contas da demonstração movimentarem. Isso **não é evidência de validação real** (R-37).
- Senha em `demo`: a semente grava o `scrypt` de uma senha comum; para as pessoas da semente, o login aceita **qualquer** senha de 6 a 8 dígitos (comportamento de hoje do IB). As outras pessoas e os testes T-08 a T-16 usam a regra real (R-11, R-12).

### 10.3 Etapas

Cada etapa é um cartão, entra sozinha na `develop` com `npm run check` verde. As etapas vêm **depois** da F1 do SDD-00 (e da F2, para as marcadas [PG]).

| Etapa  | O quê                                                                                                                                                                                                                               | Quem                                                    | Pronto quando                                                                                      |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| **I0** | Contratos de 4.4 (`core-identidade.ts`, mudanças compatíveis, rotas no `rotasCoreV1`) com testes                                                                                                                                    | arquiteto                                               | testes do pacote verdes; OpenAPI regenerado; nada muda no IB                                       |
| **I1** | Core: tabelas de 3.1 a 3.8 no repositório em arquivo e no Postgres (migração `0002_identidade.sql`), semente nova, módulo de identidade (hash, HMAC, cifra, TOTP), rotas de 4.2 e 4.3                                               | backend                                                 | T-01 a T-49 verdes (os [PG] na suíte com Postgres); testes atuais do core intactos                 |
| **I2** | BFF: rotas de 4.5, cookie e `Authorization`, resolução por host e por `X-App-Parceiro`, `X-Sessao` em toda chamada ao core, `traduzirErro()` novo. Atrás da chave `BFF_SESSAO=demo                                                  | real`(padrão`demo`: o `x-sessao` fixo de hoje continua) | backend                                                                                            | testes do BFF verdes nos dois modos |
| **I3** | IB: login real (`/api/sessao`, `/api/sessao/token`), escolha de conta pelo BFF, página de indisponibilidade **sem marca**, marca por `/api/parceiro`, aviso de troca de senha; `DemoSession` vira espelho; Vite com Host preservado | web                                                     | testes de navegador atuais verdes em `localhost`; novos em `aurora.localhost` e `boreal.localhost` |
| **I4** | Ligar `BFF_SESSAO=real` na demonstração; apagar o `Map` de `apps/bff/src/sessoes.ts`                                                                                                                                                | backend                                                 | nenhum pedido com `x-sessao` no log por uma semana                                                 |
| **I5** | IB: Gestão de acessos nas rotas reais (com a M5 da ADR-001 e o SDD-02), botão "Encerrar sessões"                                                                                                                                    | web                                                     | critérios da H14.7, H14.8 e X8                                                                     |
| **I6** | Retaguarda (com o BFF da retaguarda): Parametrizações › Parceiro, Onboarding, Usuários (vínculos, encerrar sessões, troca de Master)                                                                                                | backend e web                                           | critérios da F14.1 e da H14.14                                                                     |

**Como voltar atrás:** I0 e I1 só acrescentam. De I2 a I4, `BFF_SESSAO=demo` devolve o comportamento atual sem mexer nos dados. As tabelas novas não alteram nenhum dado antigo: a conta só ganha `empresa_id`.

### 10.4 O que cada um muda

- **Backend:** I1, I2, I4 e a parte de core da I6.
- **Front web:** I3, I5 e as telas da I6. O IB deixa de mandar `usuario` e `executadoPor`.
- **Front mobile:** quando o app entrar em fila: `X-App-Parceiro` do build, `X-Canal: app`, token no armazenamento seguro, as mesmas rotas de 4.5.
- **CMS:** nada no core; o BFF lê a marca pelo `marcaId`. A escrita sem crachá no CMS segue como risco R14 da ADR-001.

---

## 11. Dúvidas em aberto

Nenhuma bloqueia I0 e I1. Até o Tide responder, os devs seguem a recomendação.

- **D-01 [aberto] Prazos da sessão.** Nem o E14 nem o handoff dizem. **Recomendação:** 10 minutos de inatividade e 8 horas de prazo absoluto, os dois na configuração do parceiro (`sessao.inatividadeMinutos`, `sessao.prazoHoras`), com aviso no IB 1 minuto antes de cair. É o padrão de internet banking PJ.
- **D-02 [aberto] Lista de domínios reservados.** O E14 (RN-04) deixou a lista para a SDD. **Recomendação:** a de 4.4 (`DOMINIOS_RESERVADOS`), revista pelo po-whitelabel.
- **D-03 [aberto] Tentativas até bloquear.** **Recomendação:** 5 erros de senha ou 5 de token, contados juntos por pessoa em todos os parceiros; desbloqueio pela retaguarda ou por Esqueci a senha. Consequência da identidade única: quem errar 5 vezes no parceiro A bloqueia a pessoa também no B.
- **D-04 [aberto] Dados do convite de um CPF que já existe.** O protótipo pede nome, nascimento, mãe, pai, documento, e-mail e celular. Se o CPF já existe, o Master de outra empresa não pode mudar a identidade da pessoa. **Recomendação:** R-28 (identidade intacta; e-mail e celular de contato por vínculo). Ponto a decidir com o po-conta: a lista mostra o nome real da pessoa, que pode diferir do digitado.
- **D-05 [aberto] Situações do vínculo e transições.** O protótipo traz 7 status (divergência 15). **Recomendação:** o enum de 3.7.1 já no core; "Bloqueado" de hoje vira `inativo`; as transições de tela ficam com o po-conta na atualização da H12.2.
- **D-06 [aberto] O Master do IB pode criar ou promover outro Master?** O E14 (H14.8.a) diz que o Master escolhe o tipo no passo 2; o print do handoff mostrava o rádio "Master" desabilitado. E na troca de Master pela Sinergia, o anterior é cancelado (fala do Tide) ou pode virar Operador? **Recomendação:** no IB, só a Sinergia dá ou tira o tipo Master (alinha com "troca de Master só pela Sinergia" e com o print); na troca, o padrão é `cancelado`, com opção de rebaixar a Operador. O core já está pronto para os dois casos (R-27 vira uma checagem a mais).
- **D-07 [aberto] Troca de senha derruba as outras sessões?** **Recomendação:** sim, em todos os parceiros (R-22), porque quem troca a senha pode estar reagindo a um vazamento. O fluxo de Esqueci a senha e o de ativação do token (convite) pedem um SDD de segurança da pessoa: código de primeiro acesso de uso único, válido 72 h, enviado ao e-mail, usado no domínio do parceiro que convidou.
- **D-08 [aberto] Alcance do "Encerrar todas as sessões" do Master.** O E14 não diz. **Recomendação:** R-21 (só as sessões na conta do Master), porque derrubar a pessoa em outra empresa ou parceiro feriria o isolamento (RN-05). A retaguarda alcança tudo.
- **D-09 [aberto] Suspensão de empresa derruba sessões?** O Q14.11 diz "bloqueio depois do login" e "ninguém entra". **Recomendação:** derrubar as sessões com conta ativa na empresa (R-32), como na suspensão de parceiro; o login continua para as outras empresas.
- **D-10 [aberto] Papéis da Sinergia por operação de 2.2** (quem suspende parceiro, quem troca Master, quem desbloqueia credencial). **Recomendação:** suspender parceiro e criar parceiro passam pelo workflow (X9); trocar Master e desbloquear credencial são do papel "suporte"; tudo com motivo. Liga-se à D-09 do SDD-00.
- **D-11 [aberto] Inativar um usuário derruba as sessões dele na hora?** O E14 (RN-18, Q14.10) diz que bloqueio também vale no próximo login, e o urgente usa o botão. **Recomendação:** manter o E14 como está (R-20) e, na tela de inativar, o IB oferecer "Encerrar as sessões também" já marcado. Assim o Master não esquece, e a regra do Tide continua valendo.
- **D-12 [aberto] Log do acesso da Sinergia visível ao parceiro** (Q14.6, aberto no E14). O modelo já suporta; a decisão é só de tela.
- **D-13 [aberto] Chaves de cifra e HMAC.** `CORE_CPF_CHAVE`, `CORE_CPF_CIFRA`, `CORE_SENHA_PIMENTA` e `CORE_TOKEN_CIFRA` são segredos novos. **Recomendação:** variáveis de ambiente do core (como `CORE_DATABASE_URL`), com versão no valor guardado (`v1:...`) para poder trocar a chave depois sem perder dados. Onde guardá-las em produção liga-se à D-10 do SDD-00 (hospedagem).
- **D-14 [aberto, dúvida para o Tide] O que precisa ser conferido para a empresa ficar validada** (lista de documentos e de verificações; Ajuste 01). O pedido do Tide manda não fechar aqui, e o enquadramento regulatório do parceiro também não está fechado (RN-19.16). **Recomendação:** o core guarda só "pendente" ou "concluída", com quem marcou e onde está a prova (3.3); a lista sai de uma conversa do Tide com o jurídico e com quem cuida da conformidade, e entra depois sem mudar o modelo.
- **D-15 [aberto, dúvida para o Tide] Quem pode marcar a empresa como validada, confirmar os poderes do Master e liberar a conta** (Ajuste 01). **Recomendação:** marcar e confirmar por um operador da Sinergia; liberar a conta para movimentar com um segundo operador, pelo workflow de aprovação (X9), para que a mesma pessoa não faça tudo sozinha. Quem são essas pessoas liga-se à D-10.
- **D-16 [aberto, dúvida para o Tide] A proposta pode ser salva sem nenhum Master?** A decisão de 19/12 permite salvar a proposta incompleta; a RN-19.15 e a R-24 exigem o Master já na abertura. **Recomendação:** manter o Master obrigatório para gravar a conta (ele é o contato da empresa) e tratar como "incompleto" o resto (validação e poderes). Se o Tide quiser salvar sem Master, entra um rascunho de proposta antes da conta, sem mudar a R-24.
- **D-17 [aberto, dúvida para o Tide] Conta já movimentando que perde a condição** (por exemplo, troca de Master pela R-25, com o novo ainda sem poderes confirmados). **Recomendação:** a conta continua movimentando e a retaguarda vê o aviso "Master sem poderes confirmados"; bloquear é decisão da Sinergia, pelo caminho normal (SDD-03, C-02). A regra da R-35 vale para a **primeira** liberação.

Dúvidas da lista base da empresa titular (3.3.1 a 3.3.3; Ajuste 18, cartão P118-PO-AJUSTE-18-CAMPOS-BASE). São **dúvidas para o Tide**; até a resposta, nada muda nos esquemas e nenhum item é declarado obrigatório por norma.

- **D-18 [aberto, dúvida para o Tide] Quem provê a conta da empresa e que tipo de conta ela é.** Sem isso não dá para dizer qual norma se aplica (3.3.3). **Recomendação:** o Tide indica a instituição que será dona das contas (banco que liquida, instituição de pagamento ou outro arranjo) e o tipo de conta; com isso, o jurídico confere a Resolução CMN 4.753 ou a Resolução BCB 96 (ou a norma do arranjo) e devolve, item por item de 3.3.1, "obrigatório por norma" com o trecho e a data, ou "regra de produto". Até lá, tudo vale como regra de produto e a conta não sai da demonstração com dado real.
- **D-19 [aberto, dúvida para o Tide] Itens novos da empresa: endereço, atividade, contato e representantes.** Nenhum existe hoje na tabela `empresa`. **Recomendação:** endereço, atividade, contato e a lista de representantes entram como colunas novas da empresa, só para a retaguarda; contato basta para salvar a proposta; endereço, atividade e representantes com a referência da prova são exigidos para a conta movimentar, junto com a validação (R-35). A atividade vem de consulta à Receita, com a data, e não digitada livremente. Os representantes são da **empresa** e ficam separados do Master: confirmar os poderes do Master (3.7) passa a ser conferir que ele é um dos representantes, ou que tem procuração deles. Confirma?
- **D-20 [aberto, dúvida para o Tide] Beneficiário final e dados econômicos: quando exigir.** O pedido diz "quando aplicáveis". **Recomendação:** não exigir de toda empresa. Exigir quando a norma confirmada na D-18 ou a política de prevenção à lavagem de dinheiro de quem provê a conta pedir, ou quando a avaliação de risco da empresa indicar; guardar a **referência** da conferência e faixas (não valores exatos nem documentos). A regra de quando é "aplicável" sai do jurídico e de quem cuida da conformidade. Quem define essa regra?

Dúvida do dicionário da empresa titular e da conta PJ (3.3.4; Ajuste 17, cartão P117-PO-AJUSTE-17-DICIONARIO-EMPRESA-CONTA). O número leva o ajuste para não colidir com dúvidas de outros ajustes.

- **D-A17.1 [aberto, dúvida para o Tide] Dois contratos para abrir a mesma conta.** Este SDD (4.3) abre a conta por `POST /admin/empresas/{e}/contas`, com `novaContaSchema` e o Master inicial; o SDD-03 (4.2) abre por `POST /admin/contas`, com `aberturaContaCoreSchema`, sem Master e com o nome do titular digitado. Os dois esquemas de entrada citados aqui (`novaEmpresaSchema`, `novaContaSchema`) não estão escritos em lugar nenhum, e o SDD-B3 (4.5.2) usa a rota deste SDD. O detalhe está no SDD-03, 5, "Conciliação dos contratos de abertura". **Recomendação:** ficar com **uma** rota, a deste SDD (empresa no caminho, Master no mesmo pedido, o que garante a R-24), com a entrada montada a partir dos dicionários (3.3.4 e SDD-03): sem `titular`, sem `numero` e sem saldo ou situação; e um só nome de erro para número repetido. A mudança no pacote de contratos fica para um cartão de contratos depois da resposta. Confirma?
