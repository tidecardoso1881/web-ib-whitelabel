# QA · Matriz de cenários da primeira jornada PJ do Core

**Situação:** proposta do arquiteto, escrita **antes do código** · **Data:** 20/12/2026 · **Cartão:** P131-ARQ-QA-JORNADA-PJ · **Épico:** CORE-F · **Origem:** pedido 29 do Tide (primeira jornada PJ pelas APIs do Core).

Este documento só define a cobertura. Não tem código, teste, SDD nem a decisão entre os fluxos A e B.

## 0. Regras do jogo

1. **Escopo do pedido 29.** A jornada passa só pelas APIs do Core (`/core/v1`): sem tela, sem BFF, sem dinheiro real e sem deploy na `main`. Todo dado é fictício (CNPJ de teste, nomes inventados, valores em centavos).
2. **Banco.** Os testes **[PG]** usam só `CORE_TESTE_DATABASE_URL` (o Postgres descartável do CI). **Ninguém lê nem usa `CORE_DATABASE_URL`**, nem em teste nem em script.
3. **Teste pulado não aprova.** Teste pulado, marcado `skip`/`todo` ou só escrito **não conta** como aprovação. No CI (`CI=true`), um teste [PG] sem `CORE_TESTE_DATABASE_URL` deve **falhar**, não pular. Fora do CI ele pode pular, mas o resultado local não serve de prova.
4. **Cenário crítico.** Os cenários marcados **CRÍTICO** reprovam a entrega se falharem, **se forem pulados ou se não rodarem** no CI do SHA entregue. Não existe "aprovado com ressalva" para eles.
5. **Base reaproveitada.** P68 (fundação do razão, já na develop: transferência, idempotência, saldo, extrato, trilha) e P69 (repositório Postgres). Os cenários que o P68 já cobre em arquivo precisam rodar de novo **sobre o Postgres** para contar aqui.
6. **Real ou simulado.**
   - **Real:** passa pela API do Core de verdade e grava no Postgres de teste, sem dublê.
   - **Simulado:** um passo de fora do Core é representado por uma chamada fictícia. Exemplo: a validação da empresa (KYC) é só **registrada** pela rota `/verificacao` com um motivo fictício; o crédito inicial entra por ajuste da retaguarda, sem dinheiro real. O Core em si roda de verdade.

### Níveis

| Nível          | O que é                                                                                                    |
| -------------- | ---------------------------------------------------------------------------------------------------------- |
| **Unidade**    | Regra pura, sem HTTP nem banco (vitest, `apps/core`).                                                      |
| **Integração** | **[PG]**: o Core sobe em processo, fala HTTP de verdade e grava no Postgres de `CORE_TESTE_DATABASE_URL`.  |
| **Contrato**   | Resposta e erro validados pelos esquemas zod de `packages/contratos` (`rotasCoreV1`, `catalogoErrosCore`). |

### Cabeçalhos padrão (SDD-00, 4.1)

- **Retaguarda (R):** `Authorization: Bearer <CORE_TOKEN_RETAGUARDA de teste>`, `X-Parceiro: aurora-teste`, `X-Ator: operador:qa-ana`, `X-Motivo: Jornada%20PJ%20QA`, `X-Requisicao: j-NN.k`.
- **Cliente (C):** `Authorization: Bearer <CORE_TOKEN_BFF de teste>`, `X-Parceiro: aurora-teste`, `X-Ator: vinculo:<vínculo do Master>`, `X-Canal: web`, `X-Requisicao: j-NN.k`.
- **Toda escrita:** `Idempotency-Key: <chave do cenário>`.

Tokens de teste são gerados pelo próprio teste; nenhum segredo real entra no repositório nem no log.

### Massa fictícia

| Item              | Valor                                                                            |
| ----------------- | -------------------------------------------------------------------------------- |
| Parceiro ativo    | `aurora-teste` (situação `ativo`, produto `transferencias`)                      |
| Parceiro suspenso | `boreal-teste` (situação `suspenso`)                                             |
| Parceiro vizinho  | `cometa-teste` (ativo, com a própria empresa e conta)                            |
| Empresa 1         | "Padaria Fictícia Ltda", CNPJ de teste `11.222.333/0001-81`                      |
| Empresa 2         | "Oficina Fictícia ME", CNPJ de teste `44.555.666/0001-72` (para a transferência) |
| Crédito inicial   | `100000` centavos (R$ 1.000,00) na conta 1, por ajuste da retaguarda             |

## 1. Critérios de origem

> **Atenção:** o arquivo `gestao-projeto/backlog-ajustes-documentacao/29-primeira-jornada-pj-validacao-core.md` **não existe** nesta branch nem no histórico do repositório no dia desta matriz. Os critérios abaixo foram tirados do texto do cartão P131 e do pedido 29 resumido nele. Quando o arquivo chegar, o QA confere esta tabela e ajusta os ids `CA-29.n` (pergunta P-1 ao Tide, seção 6).

| Id       | Critério do pedido 29 (resumo)                                                           |
| -------- | ---------------------------------------------------------------------------------------- |
| CA-29.1  | Só parceiro habilitado (ativo) cadastra empresa e abre conta.                            |
| CA-29.2  | A empresa é cadastrada e só movimenta depois de validada.                                |
| CA-29.3  | Cada empresa tem **uma** conta para o modelo; repetir não duplica.                       |
| CA-29.4  | A conta não movimenta antes da liberação; a recusa não altera saldo nem razão.           |
| CA-29.5  | Depois da liberação, o crédito inicial fictício aparece no saldo, no extrato e no razão. |
| CA-29.6  | Transferência interna entre contas do mesmo parceiro gera **um débito e um crédito**.    |
| CA-29.7  | Repetir o mesmo pedido não duplica nada.                                                 |
| CA-29.8  | Saldo insuficiente é recusado sem efeito.                                                |
| CA-29.9  | Ninguém acessa dado de outro parceiro.                                                   |
| CA-29.10 | Os dados ficam no Postgres: reiniciar o Core mantém tudo, sem arquivo local.             |
| CA-29.11 | Só dados fictícios, sem dinheiro real e sem deploy na `main`.                            |

## 2. Cenários que **não** dependem do fluxo A/B

Os passos que abrem a conta aparecem como **"conta aberta (fluxo escolhido)"**: a forma de abrir é da seção 3. O que se testa aqui vale nos dois fluxos.

"Cartão" usa o id existente quando já há um (P68, P69). Os cartões novos do pedido 29 ainda não existem: aparecem como **BACK-J (a criar)** e o despachante troca pelo id quando criar.

| Id   | Crítico     | Critério | Passos pela API do Core (rota, cabeçalhos, corpo fictício)                                                                                                                                                                                                                                                                                              | Resultado esperado                                                                                                                                                                                                                                                                          | Nível                      | Cartão                 | Real/simulado                |
| ---- | ----------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- | ---------------------- | ---------------------------- |
| J-01 | **CRÍTICO** | CA-29.1  | `POST /core/v1/admin/parceiros/boreal-teste/empresas`, cabeçalhos R com `X-Parceiro: boreal-teste`, `Idempotency-Key: j01`, corpo `{ "cnpj": "11222333000181", "razaoSocial": "Padaria Fictícia Ltda" }`                                                                                                                                                | `404 parceiro_indisponivel`. Nenhuma empresa, conta, lançamento nem chave de idempotência gravada em `boreal-teste` (consulta direta no Postgres de teste).                                                                                                                                 | Integração [PG]            | BACK-J (a criar)       | real                         |
| J-02 | **CRÍTICO** | CA-29.2  | Empresa 1 cadastrada em `aurora-teste` (validação nasce `pendente`, T-50) e conta aberta (fluxo escolhido). Retaguarda pede a liberação: `POST /core/v1/admin/contas/{conta}/situacao`, R, `Idempotency-Key: j02`, corpo `{ "situacao": "ativa", "motivo": "Liberação QA" }`                                                                            | Recusa `422` (código da R-35; ver P-3). Conta segue `em_abertura`. Saldo `0`, nenhum lançamento, razão sem linha nova. Trilha registra a tentativa recusada.                                                                                                                                | Integração [PG]            | BACK-J (a criar)       | real                         |
| J-03 | **CRÍTICO** | CA-29.4  | Conta 1 `em_abertura` (empresa ainda não validada **ou** validada sem liberação). Retaguarda tenta o crédito: `POST /core/v1/admin/ajustes`, R, `Idempotency-Key: j03`, corpo `{ "conta": "<conta1>", "valorCentavos": 100000, "tipo": "credito", "motivo": "Crédito fictício QA" }`. Repetir com `POST /core/v1/transferencias` (C) saindo da conta 1. | Os dois: `422 conta_indisponivel` (C-33). `GET /core/v1/admin/contas/{conta1}` mostra saldo `0`; `GET .../extrato` vazio; contagem de linhas do razão para a conta igual antes e depois. Nenhuma chave de idempotência gravada como sucesso.                                                | Integração [PG]            | BACK-J (a criar)       | real                         |
| J-04 |             | CA-29.2  | Registrar a validação da empresa: `POST /core/v1/admin/empresas/{e1}/verificacao`, R, `Idempotency-Key: j04`, corpo `{ "resultado": "validada", "motivo": "KYC fictício QA" }`. Confirmar os poderes do Master: `POST /core/v1/admin/contas/{conta1}/usuarios/{v}/poderes`, R, `Idempotency-Key: j04b`.                                                 | `200`/`201`. Empresa `validada`; vínculo com poderes confirmados **nesta conta** (T-53). Trilha com ator e motivo.                                                                                                                                                                          | Integração [PG]            | BACK-J (a criar)       | simulado (KYC só registrado) |
| J-05 |             | CA-29.4  | Depois do J-04: `POST /core/v1/admin/contas/{conta1}/situacao`, R, `Idempotency-Key: j05`, corpo `{ "situacao": "ativa", "motivo": "Liberação QA" }`                                                                                                                                                                                                    | `200`. Conta `ativa`. Saldo ainda `0` (liberar não credita nada).                                                                                                                                                                                                                           | Integração [PG]            | BACK-J (a criar)       | real                         |
| J-06 |             | CA-29.5  | `POST /core/v1/admin/ajustes`, R, `Idempotency-Key: j06`, crédito de `100000` na conta 1. Depois `GET /core/v1/contas/{conta1}/saldo` e `GET .../extrato` (C).                                                                                                                                                                                          | `201`. Saldo `100000`. Extrato com **um** lançamento de crédito `100000`, `saldoApos: 100000`. Razão: a operação tem as duas pernas (conta 1 e a contrapartida da instituição) e soma zero.                                                                                                 | Integração [PG] + contrato | BACK-J (a criar) + P68 | simulado (dinheiro fictício) |
| J-07 | **CRÍTICO** | CA-29.6  | Empresa 2 com conta 2 aberta e liberada (mesmo roteiro J-04/J-05). `POST /core/v1/transferencias`, C, `Idempotency-Key: j07`, corpo `{ "origem": "<conta1>", "destino": "<conta2>", "valorCentavos": 25000, "descricao": "Transferência QA" }`                                                                                                          | `201` com comprovante (`comprovanteCoreSchema`). Saldos: conta 1 `75000`, conta 2 `25000`. Razão: **exatamente uma** operação com **exatamente dois** lançamentos (um débito de `25000` na conta 1, um crédito de `25000` na conta 2), soma zero. Extrato de cada conta com uma linha nova. | Integração [PG] + contrato | P68 + P69              | real                         |
| J-08 | **CRÍTICO** | CA-29.7  | Repetir o J-07 com a **mesma** `Idempotency-Key: j07` e o mesmo corpo. Depois repetir com a mesma chave e `valorCentavos: 30000`.                                                                                                                                                                                                                       | 1ª repetição: `201` igual ao original, cabeçalho `Idempotent-Replayed: true`, saldos e razão **iguais** aos do J-07 (nenhuma linha nova). 2ª: `409 chave_em_uso`, nada gravado.                                                                                                             | Integração [PG]            | P68 + P69              | real                         |
| J-09 | **CRÍTICO** | CA-29.8  | `POST /core/v1/transferencias`, C, `Idempotency-Key: j09`, da conta 2 (`25000`) para a conta 1, `valorCentavos: 25001`.                                                                                                                                                                                                                                 | `422 saldo_insuficiente`. Saldos `75000`/`25000` iguais; razão sem linha nova; trilha registra a recusa.                                                                                                                                                                                    | Integração [PG] + unidade  | P68 + P69              | real                         |
| J-10 | **CRÍTICO** | CA-29.9  | Com a conta 1 de `aurora-teste`: (a) `GET /core/v1/contas/{conta1}/saldo` com `X-Parceiro: cometa-teste`; (b) `POST /core/v1/transferencias` com `X-Parceiro: aurora-teste`, origem conta 1 e destino a conta de `cometa-teste`; (c) `GET /core/v1/admin/contas/{conta1}` com R de `cometa-teste`.                                                      | (a) e (c): `404 conta_inexistente` (não revela que a conta existe em outro parceiro). (b): `404 conta_inexistente` para o destino, nada gravado. Nenhum campo de `aurora-teste` aparece em resposta nem em log.                                                                             | Integração [PG]            | BACK-J (a criar) + P68 | real                         |
| J-11 | **CRÍTICO** | CA-29.10 | Depois do J-09: parar o processo do Core e subir de novo **apontando para o mesmo** `CORE_TESTE_DATABASE_URL`, sem pasta de dados. Ler `GET .../saldo`, `GET .../extrato` das contas 1 e 2 e repetir o J-07 com a chave `j07`.                                                                                                                          | Saldos, extratos, situação das contas e empresas iguais aos de antes do reinício. Repetição devolve `Idempotent-Replayed: true` (a chave também persistiu). Nenhum arquivo de estado criado no disco (o teste confere que o repositório de arquivo não foi carregado).                      | Integração [PG]            | P69 + BACK-J (a criar) | real                         |
| J-12 |             | CA-29.11 | Conferência estática no CI: o teste [PG] lê só `CORE_TESTE_DATABASE_URL`; `CI=true` sem a URL faz o teste falhar; nenhum workflow da jornada publica na `main`.                                                                                                                                                                                         | Busca no código sem `CORE_DATABASE_URL` nos testes da jornada. Execução sem a URL com `CI=true` termina com falha (não `skipped`).                                                                                                                                                          | Unidade                    | BACK-J (a criar)       | real                         |
| J-13 |             | contrato | Cada resposta e erro de J-01 a J-11 validado contra `rotasCoreV1` e `catalogoErrosCore`; rota nova da jornada entra em `rotasCoreV1` e no `openapi.json`.                                                                                                                                                                                               | Todo corpo passa no esquema zod da rota; todo erro tem `codigo` do catálogo e o status do catálogo.                                                                                                                                                                                         | Contrato                   | ARQ (contratos)        | real                         |

## 3. Cenários que **aguardam a decisão do Tide** (fluxo A ou fluxo B)

> **Aguarda decisão do Tide.** Estes cenários dependem de quando a conta ganha número (comparativo em `gestao-projeto/produto/comparativo-momento-criacao-conta-pj.md`). A matriz **não escolhe** um fluxo. Os dois lados ficam escritos; depois da decisão, o lado não escolhido sai e o escolhido vira obrigatório. Até lá, nenhum deles conta para aprovar ou reprovar a jornada.

| Id    | Crítico                               | Critério         | Fluxo | Passos pela API do Core                                                                                                                                                                                                        | Resultado esperado                                                                                                                                                                                                     | Nível           | Cartão           | Real/simulado                     |
| ----- | ------------------------------------- | ---------------- | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- | ---------------- | --------------------------------- |
| J-20A | aguarda decisão do Tide               | CA-29.3          | A     | Salvar a proposta: `POST /core/v1/admin/parceiros/aurora-teste/empresas` (`Idempotency-Key: K:empresa`) e `POST /core/v1/admin/empresas/{e1}/contas` (`Idempotency-Key: K:conta`), R, dados da empresa 1 e do Master fictício. | `201`. Empresa `pendente`; conta com **número** e situação `em_abertura`; tarifário padrão gravado (C-31); Master em `convite`.                                                                                        | Integração [PG] | BACK-J (a criar) | real                              |
| J-20B | aguarda decisão do Tide               | CA-29.3          | B     | Salvar o pedido de abertura no Cadastro (fora do Core Financeiro). Depois da aprovação, `POST /core/v1/admin/contas`, R, `Idempotency-Key: <número do pedido>`, corpo com `pedido` e a empresa 1.                              | Antes da aprovação: **nenhuma** conta no Core. Depois: `201`, conta `em_abertura`, tarifário com `desde` = data da criação (Q-2 do comparativo).                                                                       | Integração [PG] | BACK-J (a criar) | simulado (aprovação do pedido)    |
| J-21A | **CRÍTICO** · aguarda decisão do Tide | CA-29.3, CA-29.7 | A     | Repetir o J-20A com as **mesmas** `K:empresa` e `K:conta`. Depois, repetir só a conta com uma `K` **nova** para a mesma empresa e o mesmo modelo.                                                                              | Mesma `K`: mesma empresa e mesma conta, `Idempotent-Replayed: true`. `K` nova: **recusa** sem criar 2ª conta (hoje só o `409 numero_em_uso` barra, o que o comparativo chama de furo; o teste prova o que o Core faz). | Integração [PG] | BACK-J (a criar) | real                              |
| J-21B | **CRÍTICO** · aguarda decisão do Tide | CA-29.3, CA-29.7 | B     | Repetir `POST /core/v1/admin/contas` com o **mesmo** número de pedido e os mesmos dados; depois com o mesmo pedido e dados diferentes.                                                                                         | Mesmo pedido e dados: a mesma conta, sem nova linha. Dados diferentes: `409`, nada criado (ADR dois serviços, 6.2: uma conta por pedido e parceiro).                                                                   | Integração [PG] | BACK-J (a criar) | real                              |
| J-22A | aguarda decisão do Tide               | CA-29.3          | A     | Perda de resposta: o teste corta a resposta do `POST .../contas` depois do `COMMIT` e repete com a mesma `K:conta`.                                                                                                            | Devolve a conta já criada; só uma conta no Postgres.                                                                                                                                                                   | Integração [PG] | BACK-J (a criar) | simulado (falha de rede)          |
| J-22B | aguarda decisão do Tide               | CA-29.3          | B     | Perda de resposta: mesmo corte; a repetição vem da tarefa automática com o mesmo número de pedido.                                                                                                                             | Devolve a mesma conta; o pedido não vai a `concluido` sem a confirmação.                                                                                                                                               | Integração [PG] | BACK-J (a criar) | simulado (falha de rede e tarefa) |
| J-23  | aguarda decisão do Tide               | CA-29.4          | A e B | Q-1 do comparativo: a conta recém-criada (ou recém-aprovada, no B) recebe crédito antes da liberação.                                                                                                                          | Se o Tide mantiver "dois passos": `422 conta_indisponivel`, igual ao J-03. Se escolher "um passo" no B: este cenário muda e o J-03 precisa ser revisto.                                                                | Integração [PG] | BACK-J (a criar) | real                              |

**Observação:** o J-03 (movimentar antes da liberação) é crítico **nos dois fluxos** e fica na seção 2, porque a regra é do dinheiro, não do desenho (comparativo, seção 2). Ele só muda se o Tide decidir a Q-1 por "um passo".

## 4. Resumo dos críticos

| Cenário crítico do cartão                                           | Id                 | Regra                                                   |
| ------------------------------------------------------------------- | ------------------ | ------------------------------------------------------- |
| Parceiro não habilitado recusa                                      | J-01               | Pular ou não rodar no CI **reprova**                    |
| Empresa não validada recusa                                         | J-02               | Pular ou não rodar no CI **reprova**                    |
| Conta única sem duplicar                                            | J-21A **ou** J-21B | Aguarda decisão do Tide; depois dela, pular **reprova** |
| Movimentação antes da liberação recusada, sem alterar saldo e razão | J-03               | Pular ou não rodar no CI **reprova**                    |
| Transferência interna com um débito e um crédito                    | J-07               | Pular ou não rodar no CI **reprova**                    |
| Repetição do pedido sem duplicar                                    | J-08 (e J-21A/B)   | Pular ou não rodar no CI **reprova**                    |
| Saldo insuficiente                                                  | J-09               | Pular ou não rodar no CI **reprova**                    |
| Acesso fora do parceiro                                             | J-10               | Pular ou não rodar no CI **reprova**                    |
| Persistência após reiniciar o Core no mesmo Postgres, sem arquivo   | J-11               | Pular ou não rodar no CI **reprova**                    |

## 5. Lacunas que esta matriz encontrou (para os cartões de dev e de contrato)

- **L-1. Rotas que ainda não existem no Core.** Na develop, `rotasCoreV1` tem só a fundação (contas, lançamentos, transferências, estornos, ajustes, boletos, configuração, semente). Faltam, do SDD-01 e do SDD-03: `POST /core/v1/admin/parceiros/{p}/empresas`, `POST .../empresas/{e}/verificacao`, `POST .../empresas/{e}/contas` ou `POST /core/v1/admin/contas` (depende do fluxo), `POST .../contas/{c}/usuarios/{v}/poderes`, `POST .../contas/{c}/situacao` e `GET .../saldo`/`.../extrato`. Sem elas, J-01 a J-05, J-10 (c) e a seção 3 não rodam.
- **L-2. Código de erro da R-35.** O comparativo cita `422 ativacao_pendente`, que **não está** em `catalogoErrosCore`. O J-02 precisa desse código (ou de outro) no catálogo antes do teste. É mudança de contrato, do arquiteto.
- **L-3. Recusa de conta duplicada no fluxo A.** O `409 numero_em_uso` também não está no catálogo. Se o Tide escolher o A, o J-21A precisa dele (ou de outro código).
- **L-4. Corpo das rotas novas.** Os corpos das seções 2 e 3 para rotas que ainda não existem são ilustrativos. O esquema zod que vale é o do cartão de contrato; o teste usa o esquema, não este texto.

## 6. Relatório final (preencher depois da execução)

Uma linha por cenário. "Resultado" aceita só **passou**, **falhou** ou **não rodou**; "não rodou" e "pulado" valem como **falhou** para cenário crítico. Os cenários da seção 3 só entram depois da decisão do Tide; o lado não escolhido fica "fora (fluxo não escolhido)".

| Cenário | PR  | SHA testado | Link da execução do CI | Resultado |
| ------- | --- | ----------- | ---------------------- | --------- |
| J-01    |     |             |                        |           |
| J-02    |     |             |                        |           |
| J-03    |     |             |                        |           |
| J-04    |     |             |                        |           |
| J-05    |     |             |                        |           |
| J-06    |     |             |                        |           |
| J-07    |     |             |                        |           |
| J-08    |     |             |                        |           |
| J-09    |     |             |                        |           |
| J-10    |     |             |                        |           |
| J-11    |     |             |                        |           |
| J-12    |     |             |                        |           |
| J-13    |     |             |                        |           |
| J-20A   |     |             |                        |           |
| J-20B   |     |             |                        |           |
| J-21A   |     |             |                        |           |
| J-21B   |     |             |                        |           |
| J-22A   |     |             |                        |           |
| J-22B   |     |             |                        |           |
| J-23    |     |             |                        |           |

## 7. Perguntas ao Tide

- **P-1.** O arquivo do pedido 29 (`backlog-ajustes-documentacao/29-primeira-jornada-pj-validacao-core.md`) não está no repositório. Os critérios CA-29.1 a CA-29.11 foram tirados do cartão. Confirma esses critérios ou manda o arquivo para o QA conferir?
- **P-2.** Fluxo A ou B (comparativo, seção 5)? A seção 3 fica parada até essa decisão.
- **P-3.** Qual código de erro a liberação devolve quando a R-35 não está cumprida (`ativacao_pendente`, 422, como no comparativo)? Precisa entrar no catálogo antes do J-02.
