# QA · Cenários das transferências internas (TEF) do Core, CT-01 a CT-10

> **PLANEJADO, NÃO LIBERADO PARA IMPLEMENTAÇÃO.** Matriz de cobertura escrita **antes do código**, só em texto. Não abre cartão, não mexe no Program Board e não libera nada para a fila nem para a `main`.

**Cartão:** P169-ARQ-QA-CENARIOS-TRANSFERENCIAS-CORE · **Épico:** CORE-F · **Data:** 22/12/2026 · **Papel:** arquiteto · **Origem:** decisão 8 do Tide de 22/12/2026 (frente de transferências começa por texto e cenários de QA; código só depois dos cenários da própria entrega, decisão 5).

## 0. Base e regras do jogo

**Fonte das regras:** [histórias CT-01 a CT-10](../produto/rascunhos-core/historias-transferencias-core.md) (P155, já com as decisões do Tide de 22/12/2026). Os códigos de erro, rotas e cabeçalhos são **citados** do [SDD-04](sdd/SDD-04-transferencias-aprovacoes.md) (4.2, 4.3, 6.1, 6.2, 7), do [SDD-00](sdd/SDD-00-fundacao.md) (6.2, 7, 9) e do [SDD-03](sdd/SDD-03-contas-extrato.md) (rotas de conta e retaguarda). Nenhuma rota, campo ou código foi criado aqui; onde a fonte não diz, há pergunta na seção 15.

**Valem sem repetir** as regras 2 a 6 da [matriz da jornada PJ](qa-jornada-pj-core.md) (seção 0): Postgres só por `CORE_TESTE_DATABASE_URL`; teste pulado não aprova; cenário **CRÍTICO** reprova a entrega se falhar, se for pulado ou se não rodar no CI do SHA entregue; real × simulado.

**Escopo:** só o Core (regras, APIs, dados). Sem tela, BFF, web, mobile, TED, Pix, crédito ou cartões. A TED (destino de outro parceiro ou outro banco) é outro fluxo e fica fora (Tide, 22/12/2026).

**Normas.** Nenhuma norma nova é citada aqui. O que as histórias marcaram como **verificar** continua assim (bloqueio × PLD/FT, prazo de guarda da trilha, limite regulatório na TEF): esses pontos não viram cenário de aprovação até a fonte oficial ser conferida.

**Rota alvo.** Os cenários usam as rotas **propostas** do SDD-04 4.2 e 4.3 (`/core/v1/contas/{conta}/transferencias` e afins). Hoje o código tem só a rota antiga `POST /core/v1/transferencias` (SDD-00, P68), sem sessão, sem confirmação e sem limite: ela **não serve de prova** destes cenários (SDD-04 10.2). Os cenários ficam executáveis depois de T0 e T1 do SDD-04 (10.3); os marcados **[PG]** só depois de T2.

### 0.1 Níveis

| Nível          | O que é                                                                                                         |
| -------------- | --------------------------------------------------------------------------------------------------------------- |
| **API**        | Core em processo, HTTP de verdade, repositório em arquivo ou Postgres. Prova regra, não prova concorrência.     |
| **[PG]**       | Igual, mas obrigatoriamente sobre o Postgres de `CORE_TESTE_DATABASE_URL`. Única forma de provar corrida.       |
| **Integração** | Dentro do processo, com falha provocada por dublê de repositório (não há rota para "fazer falhar"). Só CT-01.f. |
| **Contrato**   | Resposta e erro validados por `erroCoreSchema` e pelos esquemas propostos de `core-transferencias.ts`.          |

### 0.2 Cabeçalhos

- **Cliente (C):** `Authorization: Bearer <CORE_TOKEN_BFF de teste>`, `X-Parceiro: aurora-teste`, `X-Sessao: <sessão do ator>`, `X-Canal: web`, `X-Requisicao: ct-NN.x`. O ator `vinculo:<id>` sai da sessão (SDD-04 4).
- **Retaguarda (R):** `Authorization: Bearer <CORE_TOKEN_RETAGUARDA de teste>`, `X-Parceiro: aurora-teste`, `X-Ator: operador:qa-ana`, `X-Motivo: QA%20transferencias`.
- **Toda escrita:** `Idempotency-Key: <chave do cenário>`. Tokens e sessões são gerados pelo teste; nenhum segredo real entra no repositório nem no log.

### 0.3 Corpo padrão da TEF

`POST /core/v1/contas/{A}/transferencias` (C), `novaTransferenciaCoreSchema` proposto (SDD-04 4.4):

```json
{
  "canal": "TEF",
  "destino": {
    "banco": "<banco.codigo do parceiro de teste>",
    "agencia": "<agência de B>",
    "numero": "<número de B>",
    "tipoConta": "corrente",
    "nome": "Oficina Fictícia ME",
    "documento": "44555666000172"
  },
  "valorCentavos": 25000,
  "data": "<hoje>",
  "finalidade": "QA CT",
  "confirmacao": "<id de POST /sessoes/atual/confirmacoes>"
}
```

Nos cenários, "TEF de X" = este corpo com `valorCentavos = X`; só o que muda é escrito.

## 1. Massa de teste (fictícia)

Reaproveita os parceiros e empresas da [matriz da jornada PJ](qa-jornada-pj-core.md) (massa fictícia). Saldo inicial sempre por `POST /core/v1/admin/ajustes` (R), crédito fictício, antes do cenário.

| Id   | Item                                   | Parceiro       | Situação / dado                                                                            | Como se prepara                                              |
| ---- | -------------------------------------- | -------------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------ |
| M-A  | Conta A · Padaria Fictícia Ltda        | `aurora-teste` | `ativa`, origem; CNPJ de teste `11.222.333/0001-81`                                        | abertura pelo fluxo B (P136) + ajuste                        |
| M-B  | Conta B · Oficina Fictícia ME          | `aurora-teste` | `ativa`, destino; CNPJ de teste `44.555.666/0001-72`                                       | idem                                                         |
| M-C  | Conta C (empresa do vizinho)           | `cometa-teste` | `ativa`, destino de **outro parceiro**                                                     | idem, no parceiro vizinho                                    |
| M-D  | Conta D                                | `aurora-teste` | `em_abertura` (pedido não aprovado)                                                        | pedido de abertura sem aprovação                             |
| M-E  | Conta E                                | `aurora-teste` | `encerrada`                                                                                | `POST /core/v1/admin/contas/{E}/encerramento` (R)            |
| M-X  | Agência e número inventados            | nenhum         | não existe em parceiro nenhum                                                              | só o par de números                                          |
| M-BL | Situação `bloqueada`                   | `aurora-teste` | aplicada em A ou B no cenário                                                              | `POST /core/v1/admin/contas/{conta}/situacao` (R)            |
| M-BJ | Valor bloqueado                        | `aurora-teste` | bloqueio de valor em A (disponível = saldo − bloqueado)                                    | `POST /core/v1/admin/contas/{conta}/bloqueios` (R)           |
| M-M1 | Marina Fictícia, Master de A           | `aurora-teste` | alçada R$ 50.000,00                                                                        | vínculo da abertura                                          |
| M-MB | Master de B                            | `aurora-teste` | Master de **outra** conta do mesmo parceiro (QA-02.c, TP-6)                                | vínculo da abertura de B                                     |
| M-MD | Master de D                            | `aurora-teste` | Master da conta `em_abertura` (existe antes da liberação; QA-03.d, TP-3)                   | vínculo do pedido de abertura de D                           |
| M-M2 | Segundo aprovador de A                 | `aurora-teste` | aprova em Transacional, alçada R$ 50.000,00                                                | ver pergunta P-3                                             |
| M-O1 | Operador de A                          | `aurora-teste` | `transacional.incluir`, alçada R$ 10.000,00                                                | SDD-02, ver pergunta P-3                                     |
| M-O2 | Operador de A só leitura               | `aurora-teste` | só `transacional.visualizar`                                                               | SDD-02, ver pergunta P-3                                     |
| M-O3 | Aprovador de A com alçada baixa        | `aurora-teste` | aprova, alçada R$ 5.000,00                                                                 | SDD-02, ver pergunta P-3                                     |
| M-LP | Parâmetros do parceiro `aurora-teste`  | `aurora-teste` | valor máximo por operação R$ 10.000,00 (CT-03.f) ou R$ 100.000,00 (demais); início noturno | configuração do parceiro (S00 R-20; S04 3.10)                |
| M-LA | Limites da conta A (TEF, PJ, cadastro) | `aurora-teste` | por operação diurno R$ 20.000,00; total diurno R$ 50.000,00 (salvo onde o cenário diz)     | `PUT /core/v1/admin/contas/{A}/limites` (R)                  |
| M-FX | Faixa de aprovação de A                | `aurora-teste` | 1 ou 2 aprovações, conforme o cenário                                                      | `PUT /core/v1/admin/contas/{A}/faixas-aprovacao` (R)         |
| M-CF | Confirmações                           | —              | uma por pedido, da sessão do ator                                                          | `POST /sessoes/atual/confirmacoes` (SDD-01), antes do pedido |

Valores dos cenários em reais por legibilidade; no pedido vão em **centavos inteiros** (S00 R-01).

## 2. Evidências padronizadas

Cada cenário aponta uma ou mais destas. "Antes" é a leitura feita logo antes do pedido; "depois", logo após a resposta.

| Código        | O que o QA confere                                                                                                                                                                                                                                                                                                                                                                                                            |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **EV-2L**     | **Extrato dos dois lados.** `GET /contas/{A}/extrato` tem **uma** saída do valor e `GET /contas/{B}/extrato` **uma** entrada do valor, as duas com o **mesmo id de operação** (`operacao` da resposta `efetivada`); `GET /saldo` de A caiu e o de B subiu exatamente o valor; soma dos saldos de A e B igual ao antes. [PG]: uma linha nova em `operacao` (tipo `tef`) com duas linhas em `lancamento` que somam zero (R-08). |
| **EV-ST**     | **Sem tarifa.** Entre o antes e o depois, os extratos de A e de B não têm lançamento além da saída e da entrada do valor; a operação da TEF tem **exatamente duas pernas**. [PG]: nenhuma operação nova além da TEF envolvendo A ou B. (RN-CT-01.8)                                                                                                                                                                           |
| **EV-NADA**   | **Nada gravado na recusa.** Saldo e extrato de A e de B iguais ao antes; `GET /contas/{A}/transferencias` sem item novo; `GET /contas/{A}/limites` com o mesmo uso; a confirmação usada continua válida quando a recusa é `422` de regra (R4-11). [PG]: contagem de `operacao`, `lancamento`, `transferencia` e consumo de limite igual ao antes.                                                                             |
| **EV-TRILHA** | Registro na trilha com ator, ação, momento e origem, sem senha, token ou documento completo do destino. Leitura pela rota de trilha da retaguarda (SDD-10, proposta) ou, enquanto ela não existir, [PG] direto na tabela `trilha`.                                                                                                                                                                                            |
| **EV-LIM**    | `GET /contas/{A}/limites`: uso do período subiu exatamente o valor efetivado (ou não mudou, na recusa).                                                                                                                                                                                                                                                                                                                       |
| **EV-INV**    | Invariantes no fim: R-07 (saldo = soma dos lançamentos) e R-08 (operação soma zero) do SDD-00; I4-01 a I4-03 do SDD-04. [PG] por consulta, ou pela tarefa de invariantes.                                                                                                                                                                                                                                                     |
| **EV-REP**    | Resposta repetida: mesmo status, mesmo corpo e `Idempotent-Replayed: true` (S00 6.2).                                                                                                                                                                                                                                                                                                                                         |

## 3. Colunas de dependência

- **Razão (SDD-00):** o que do razão precisa existir: `op` = operação e lançamentos em partidas dobradas (R-01, R-07, R-08); `idem` = idempotência (6.2); `trilha` = trilha (9); `trava` = trava de conta e Postgres (6.1, F2). "não" = o cenário não depende do razão além de ler saldo.
- **Limites (SDD-04):** `vmax` = valor máximo do parceiro (R4-02, S00 R-20); `lim` = limites versionados e consumo (3.4 a 3.6, R4-40 a R4-45); `not` = início do noturno do parceiro (R4-40, 3.10); `fila` = faixas e fila de aprovação (3.8, 3.9, R4-20 a R4-32); `agd` = agendamento e tarefa (R4-33 a R4-39). "não" = não depende.
- **Antes:** situação da conta (SDD-03 C-01, C-08), massa (seção 1) e outra peça necessária (SDD-01 confirmação, SDD-02 `pode()`).

---

## 4. CT-01 · Efetivar a TEF: débito, crédito, saldo, extrato, sem tarifa

| Id      | Crítico | CA  | Entrada                                                                                   | Resposta esperada                                                                       | Evidência                | Razão (SDD-00) | Limites (SDD-04) | Antes                                    | Nível      |
| ------- | ------- | --- | ----------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- | ------------------------ | -------------- | ---------------- | ---------------------------------------- | ---------- |
| QA-01.a | CRÍTICO | a   | A com R$ 1.000,00; TEF de 25000 para B, chave nova, confirmação válida                    | `201`, `resultado: efetivada`, `situacao: efetivada`; A = R$ 750,00, B = antes + R$ 250 | EV-2L, EV-LIM            | op, idem       | vmax, lim        | M-A, M-B ativas; M-M1; M-CF; SDD-03 C-08 | API        |
| QA-01.b | CRÍTICO | b   | extratos de A e B após QA-01.a                                                            | uma saída em A, uma entrada em B, mesmo id de operação; soma dos saldos igual           | EV-2L                    | op             | não              | QA-01.a feito; extrato SDD-03 C-10       | API        |
| QA-01.c |         | c   | relógio do Core em domingo 23h00; TEF de 10000                                            | `201 efetivada`, sem `fora_do_horario`                                                  | EV-2L                    | op             | not (noturno)    | M-A, M-B; relógio controlado (P-2)       | API        |
| QA-01.d |         | d   | corpo padrão + campo `"executadoPor": "x"`                                                | `400 entrada_invalida` (`strictObject`)                                                 | EV-NADA                  | não            | não              | M-A, M-B                                 | API        |
| QA-01.e |         | e   | três pedidos: `valorCentavos` `0`, `-100`, `100.5`                                        | `400 entrada_invalida` nos três                                                         | EV-NADA                  | não            | não              | M-A, M-B                                 | API        |
| QA-01.f |         | f   | TEF válida com dublê que falha ao gravar o consumo de limite; repetir com falha na trilha | erro interno (`5xx`); nada fica: nem operação, nem lançamento, nem transferência        | EV-NADA ([PG] contagens) | op, trilha     | lim              | M-A, M-B; dublê do repositório           | Integração |
| QA-01.g | CRÍTICO | g   | extratos de A e B antes e depois de QA-01.a                                               | nenhum lançamento de tarifa em A nem em B                                               | EV-ST                    | op             | não              | QA-01.a feito                            | API, [PG]  |

## 5. CT-02 · Repetir o pedido não movimenta duas vezes

| Id      | Crítico | CA  | Entrada                                                                                                                                                              | Resposta esperada                                                                      | Evidência                                | Razão (SDD-00) | Limites (SDD-04) | Antes                              | Nível |
| ------- | ------- | --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- | ---------------------------------------- | -------------- | ---------------- | ---------------------------------- | ----- |
| QA-02.a | CRÍTICO | a   | TEF de 30000 com chave K efetivada; reenviar o mesmo corpo com K                                                                                                     | mesmo `201` e mesmo corpo                                                              | EV-REP; EV-2L com **um** lançamento cada | op, idem       | lim              | M-A, M-B; M-CF                     | API   |
| QA-02.b | CRÍTICO | b   | K usada com 30000; novo pedido com K e 40000                                                                                                                         | `409 chave_em_uso`                                                                     | EV-NADA                                  | idem           | não              | QA-02.a feito                      | API   |
| QA-02.c |         | c   | K efetivada pela pessoa P1 (M-M1, Master de A); P2 (M-MB, Master de B, mesmo parceiro) envia com K, pela rota da própria conta B, uma TEF de B para A do mesmo valor | `409 chave_em_uso`; corpo **não** traz dado da resposta de P1                          | EV-NADA                                  | idem           | não              | M-M1, M-MB (TP-6)                  | API   |
| QA-02.d |         | d   | K efetivada; gerar segunda confirmação; reenviar com K e a segunda confirmação                                                                                       | resposta guardada (EV-REP); depois, a segunda confirmação ainda é aceita em outra TEF  | EV-REP; nova TEF com ela dá `201`        | idem           | não              | M-CF (duas confirmações)           | API   |
| QA-02.e |         | e   | A com R$ 100,00; TEF de 20000 com K → `422 saldo_insuficiente`; crédito de R$ 500 em A; reenviar com K                                                               | a mesma `422 saldo_insuficiente` (guardada, S00 6.2), mesmo com saldo agora suficiente | EV-REP; EV-NADA                          | idem           | não              | M-A; ajuste entre as duas chamadas | API   |

**Como o QA provoca a repetição pela API** (vale para CT-02 e QA-05.d):

1. **Repetição sequencial (clique duplo depois da resposta):** enviar, esperar a resposta, reenviar com a mesma `Idempotency-Key`, mesmo corpo e mesma sessão.
2. **Rede que caiu:** enviar e cortar a conexão do lado do cliente antes de ler a resposta (abortar a requisição); depois reenviar com a mesma chave. Esperado: se a primeira chegou a gravar, a segunda devolve EV-REP; se não chegou, a segunda executa. Em nenhum caso há dois pares de lançamentos.
3. **Repetição simultânea:** ver QA-05.d.

Resultado esperado em saldo e lançamentos, sempre: **um** par de lançamentos por chave, saldo de A caiu **uma** vez o valor, uso do limite subiu **uma** vez o valor.

## 6. CT-03 · Recusar sem lançamento: saldo, situação da conta, valor máximo

| Id       | Crítico | CA  | Entrada                                                                                                 | Resposta esperada                                                                                     | Evidência                               | Razão (SDD-00) | Limites (SDD-04) | Antes                      | Nível |
| -------- | ------- | --- | ------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | --------------------------------------- | -------------- | ---------------- | -------------------------- | ----- |
| QA-03.a  | CRÍTICO | a   | A com R$ 100,00; TEF de 10001                                                                           | `422 saldo_insuficiente`; A segue R$ 100,00                                                           | EV-NADA; EV-TRILHA (`operacao.recusar`) | op             | não              | M-A, M-B; SDD-03 C-08      | API   |
| QA-03.b  |         | b   | A com R$ 100.000,00 e R$ 99.900,00 bloqueado; TEF de 20000; depois TEF de 10000                         | 1ª: `422 saldo_insuficiente`, corpo **igual** ao de QA-03.a (sem citar bloqueio); 2ª: `201 efetivada` | 1ª EV-NADA; 2ª EV-2L                    | op             | não              | M-BJ em A; SDD-03 C-08     | API   |
| QA-03.c  | CRÍTICO | c   | A `bloqueada`; TEF de 10000 de A para B                                                                 | `422 conta_indisponivel`                                                                              | EV-NADA                                 | não            | não              | M-BL em A                  | API   |
| QA-03.d  |         | d   | D (`em_abertura`) como origem; `X-Ator: vinculo:<M-MD>` (Master de D); TEF de 10000 de D para B         | `422 conta_indisponivel`                                                                              | EV-NADA                                 | não            | não              | M-D, M-MD (TP-3; ver nota) | API   |
| QA-03.e  | CRÍTICO | e   | (1) B `bloqueada`, TEF de 10000 de A para B; (2) destino E (`encerrada`)                                | (1) `201 efetivada`, B recebe; (2) `404 destino_inexistente`                                          | (1) EV-2L; (2) EV-NADA                  | op             | não              | M-BL em B; M-E             | API   |
| QA-03.e2 |         | e   | destino D (`em_abertura`)                                                                               | recusa sem lançamento; código **a decidir** (P-1, recomendação `404 destino_inexistente`)             | EV-NADA                                 | não            | não              | M-D                        | API   |
| QA-03.f  |         | f   | valor máximo do parceiro R$ 10.000,00; TEF de 1000001                                                   | `422 valor_acima_do_limite`, antes de qualquer outro limite                                           | EV-NADA                                 | não            | vmax             | M-LP com R$ 10.000,00      | API   |
| QA-03.g  |         | g   | recusa `422 saldo_insuficiente` com confirmação C1 (chave K1); crédito em A; nova TEF com C1 e chave K2 | 2ª: `201 efetivada` (C1 não foi consumida pela recusa)                                                | EV-NADA na 1ª; EV-2L na 2ª              | op, idem       | não              | M-A; M-CF                  | API   |

**Nota QA-03.d.** Na rota nova, o ator é `X-Ator: vinculo:<pessoa>`, conferido contra `core.vinculo_master` com o poder `movimentar`, como no B-1 de Contas (TP-3, decisão técnica do orquestrador de 23/12/2026, reversível); o `X-Sessao` só entra com a confirmação (T-0c). O Master da conta em abertura já existe antes da liberação, então passa pela checagem do ator e a recusa vem da situação da conta: `422 conta_indisponivel`, como a CT-03.d diz. Isso fecha a pergunta P-4.

**Nota QA-03.e2.** O Tide decidiu em 22/12/2026 que conta em abertura **não recebe crédito** (decisões da primeira sprint do Core, item 4). Falta só o código da recusa (P-1).

## 7. CT-04 · Validar o destino sem expor outros parceiros

| Id      | Crítico | CA  | Entrada                                                                          | Resposta esperada                                                                                | Evidência                                                     | Razão (SDD-00) | Limites (SDD-04) | Antes                         | Nível |
| ------- | ------- | --- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------- | -------------- | ---------------- | ----------------------------- | ----- |
| QA-04.a |         | a   | TEF para B com `documento` = CNPJ de A                                           | `422 destino_invalido`, mensagem genérica (não diz qual campo)                                   | EV-NADA; EV-TRILHA (`operacao.recusar`)                       | não            | não              | M-A, M-B                      | API   |
| QA-04.b | CRÍTICO | b   | (1) TEF com agência e número de C (`cometa-teste`); (2) TEF com M-X              | `404 destino_inexistente` nas duas, **corpo byte a byte idêntico** exceto `X-Requisicao`         | EV-NADA; comparação dos dois corpos; C sem lançamento novo    | não            | não              | M-C, M-X                      | API   |
| QA-04.c |         | c   | TEF de A para A                                                                  | `422 destino_invalido`                                                                           | EV-NADA                                                       | não            | não              | M-A                           | API   |
| QA-04.d |         | d   | `canal: TEF` com `banco` diferente do `banco.codigo` do parceiro                 | `422 destino_invalido`                                                                           | EV-NADA                                                       | não            | não              | M-A                           | API   |
| QA-04.e |         | e   | `GET /contas/{A}/transferencias/titular?agencia&numero` de B; depois com os de C | B: `200`, nome e documento `44**********72`; C: `404 destino_inexistente`, corpo igual ao de M-X | resposta; log técnico com o resultado, sem agência nem número | não            | não              | M-B, M-C, M-X                 | API   |
| QA-04.f |         | f   | 31 consultas de titular no mesmo minuto, mesmo vínculo; esperar 60 s; mais uma   | 1ª a 30ª `200`/`404`; 31ª `429 muitas_consultas`; depois do minuto, volta a responder            | contagem de respostas                                         | não            | não              | M-B; relógio controlado (P-2) | API   |

## 8. CT-05 · Pedidos simultâneos não estouram o saldo

**Como o QA provoca a corrida pela API.** Só **[PG]**: o repositório em arquivo serializa tudo e não prova nada (S04 marca [PG]). O teste:

1. sobe o Core em processo sobre `CORE_TESTE_DATABASE_URL`;
2. prepara **antes** tudo o que cada pedido precisa (uma confirmação e uma chave por pedido, salvo QA-05.d);
3. monta os N pedidos e os solta **juntos** (disparo em paralelo atrás de uma barreira, sem esperar uma resposta para mandar a próxima);
4. espera todas as respostas e só então lê saldo, extrato, limites e invariantes;
5. repete a rodada **20 vezes** com massa nova, para que um acerto por sorte de ordem não passe como prova (recomendação de método, não regra de negócio).

| Id      | Crítico | CA  | Entrada                                                                         | Resposta esperada                                                                   | Evidência                                                       | Razão (SDD-00)  | Limites (SDD-04) | Antes                                                | Nível |
| ------- | ------- | --- | ------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | --------------------------------------------------------------- | --------------- | ---------------- | ---------------------------------------------------- | ----- |
| QA-05.a | CRÍTICO | a   | A com R$ 100,00; duas TEFs de 8000 de A para B, chaves diferentes, juntas       | exatamente um `201` e um `422 saldo_insuficiente`                                   | A = R$ 20,00; B + R$ 80,00; um par de lançamentos; EV-INV       | op, trava       | lim              | M-A, M-B; Postgres de teste                          | [PG]  |
| QA-05.b | CRÍTICO | b   | uso diurno livre de R$ 1.000,00; cinco TEFs de 30000, chaves diferentes, juntas | exatamente três `201` e dois `422 limite_excedido` (`limite_periodo`)               | uso = R$ 900,00 (EV-LIM); três pares de lançamentos; EV-INV     | op, trava       | lim              | M-LA total diurno R$ 1.000,00; saldo de A suficiente | [PG]  |
| QA-05.c | CRÍTICO | c   | 50 TEFs de A para B e 50 de B para A, valores pequenos, todas juntas            | nenhum `500`; cada resposta é `201` ou `422`/`503 tente_novamente` com corpo válido | EV-INV; soma dos saldos de A e B igual ao antes; nenhum impasse | op, trava       | lim              | M-A, M-B com saldo; limites altos                    | [PG]  |
| QA-05.d | CRÍTICO | d   | o mesmo pedido com a **mesma** chave K, duas vezes, juntos                      | as duas respostas com o mesmo status e corpo (uma com `Idempotent-Replayed: true`)  | uma operação; um par de lançamentos; A caiu uma vez o valor     | op, idem, trava | lim              | M-A, M-B; uma confirmação                            | [PG]  |

**Resultado esperado em saldo e lançamentos (todos):** saldo nunca negativo em nenhum ponto; número de pares de lançamentos = número de `201` distintos; uso de limite = soma dos valores efetivados; R-07, R-08, I4-01 a I4-03 valem no fim. `503 tente_novamente` é aceitável em QA-05.c (SDD-00 6.1) desde que nada tenha sido gravado para aquele pedido.

## 9. CT-06 · Limites e valor máximo valem na TEF

| Id       | Crítico | CA  | Entrada                                                                                                                                  | Resposta esperada                                                                           | Evidência                                     | Razão (SDD-00) | Limites (SDD-04) | Antes                                                                          | Nível |
| -------- | ------- | --- | ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | --------------------------------------------- | -------------- | ---------------- | ------------------------------------------------------------------------------ | ----- |
| QA-06.a  | CRÍTICO | a   | por operação diurno R$ 20.000,00; TEF de 2000001 no diurno                                                                               | `422 limite_excedido` com `limite_operacao`                                                 | EV-NADA                                       | não            | lim              | M-LA; relógio no diurno (P-2)                                                  | API   |
| QA-06.b  | CRÍTICO | b   | total diurno R$ 50.000,00 com R$ 45.000,00 usados; TEF de 600000; depois TEF de 500000                                                   | 1ª `422 limite_excedido` com `limite_periodo`; 2ª `201`                                     | 1ª EV-NADA; 2ª EV-2L e uso = R$ 50.000,00     | op             | lim              | M-LA; uso preparado por TEFs anteriores                                        | API   |
| QA-06.c  |         | c   | M-O1 (alçada R$ 10.000,00), por operação R$ 20.000,00; TEF de 2500000                                                                    | `422 limite_excedido`; **não** vira `aguardando_aprovacao`                                  | EV-NADA; `GET /aprovacoes` sem item novo      | não            | lim, fila        | M-O1 (P-3); M-LA                                                               | API   |
| QA-06.d  |         | d   | início noturno 20h; relógio às 03h00 do dia D; TEF de 10000                                                                              | `201`                                                                                       | consumo no **noturno** da janela D−1 (EV-LIM) | op             | lim, not         | M-LP; relógio (P-2)                                                            | API   |
| QA-06.e  |         | e   | valor máximo `aurora-teste` R$ 10.000,00 e `cometa-teste` R$ 100.000,00; TEF de 2000000 em cada parceiro                                 | `aurora-teste`: `422 valor_acima_do_limite`; `cometa-teste`: segue para os limites da conta | EV-NADA no primeiro                           | não            | vmax             | M-LP nos dois parceiros; contas nos dois                                       | API   |
| QA-06.e2 |         | e2  | início noturno 19h em `aurora-teste` e 21h em `cometa-teste`; TEF às 20h em cada; depois `aurora-teste` muda para 21h e faz outra às 20h | 1ª cai no noturno; 2ª no diurno; 3ª no diurno; consumo da 1ª continua no noturno            | EV-LIM nos dois parceiros                     | op             | lim, not         | M-LP; relógio (P-2); campo do parceiro (P-5)                                   | API   |
| QA-06.f  |         | f   | TEF efetivada de 10000; retaguarda estorna o lançamento                                                                                  | estorno aceito                                                                              | uso do limite **não** diminui (EV-LIM)        | op             | lim              | estorno por `POST /core/v1/admin/ajustes` (decisão estorno-ajuste-regra-unica) | API   |
| QA-06.g  |         | —   | TEF de 30000 para destino **não** cadastrado como favorecido, com sublimite de não cadastrados menor que o valor                         | depende de D4-04 (pergunta 2 das histórias)                                                 | EV-NADA se recusar                            | não            | lim              | bloqueado pela pergunta 2 das histórias                                        | API   |

## 10. CT-07 · Permissão e confirmação no Core

| Id      | Crítico | CA  | Entrada                                                                  | Resposta esperada                   | Evidência                               | Razão (SDD-00) | Limites (SDD-04) | Antes                                                  | Nível |
| ------- | ------- | --- | ------------------------------------------------------------------------ | ----------------------------------- | --------------------------------------- | -------------- | ---------------- | ------------------------------------------------------ | ----- |
| QA-07.a | CRÍTICO | a   | sessão de M-O2 (só visualizar); TEF válida direto no Core                | `403 sem_permissao`                 | EV-NADA; EV-TRILHA (`seguranca.recusa`) | trilha         | não              | M-O2 (P-3); SDD-02 `pode()`                            | API   |
| QA-07.b |         | b   | sessão de M-O2; corpo inválido (`valorCentavos: 0`)                      | `403 sem_permissao` (não `400`)     | EV-NADA                                 | trilha         | não              | M-O2 (P-3)                                             | API   |
| QA-07.c | CRÍTICO | c   | três pedidos: confirmação já usada, vencida e de outra sessão            | `422 confirmacao_invalida` nos três | EV-NADA                                 | não            | não              | M-CF; SDD-01 confirmação; relógio para "vencida" (P-2) | API   |
| QA-07.d |         | d   | TEF efetivada com C1 (chave K1); nova TEF com C1 e chave K2              | `422 confirmacao_invalida`          | EV-NADA na 2ª                           | idem           | não              | M-CF                                                   | API   |
| QA-07.e |         | e   | pedido sem `X-Sessao` (sem ator)                                         | `401`                               | EV-NADA                                 | não            | não              | —                                                      | API   |
| QA-07.f |         | f   | `CORE_TOKEN_BFF` chamando `GET /core/v1/admin/contas/{A}/transferencias` | `401`                               | EV-TRILHA (`seguranca.recusa`)          | trilha         | não              | —                                                      | API   |

## 11. CT-08 · Acima da alçada espera aprovação, sem lançar

Votos por `POST /core/v1/contas/{A}/aprovacoes/aprovar` e `/reprovar` (SDD-04 4.2). **Nota do arquiteto:** erro de voto por item (`acao_sobre_si`, `fora_da_alcada`) volta **dentro** de `recusadas`, numa resposta `200` (SDD-04 R4-30 e seção 7). As histórias escrevem "recusa `422 acao_sobre_si`"; o código segue o SDD-04, e o QA confere o item em `recusadas`.

| Id      | Crítico | CA  | Entrada                                                                            | Resposta esperada                                                                                                 | Evidência                                                            | Razão (SDD-00) | Limites (SDD-04) | Antes                        | Nível |
| ------- | ------- | --- | ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- | -------------- | ---------------- | ---------------------------- | ----- |
| QA-08.a | CRÍTICO | a   | M-O1 (alçada R$ 10.000,00) envia TEF de 1200000                                    | `201`, `resultado: aprovacao`, `situacao: aguardando_aprovacao`                                                   | saldos de A e B iguais; extratos sem lançamento; uso de limite igual | não            | lim, fila        | M-O1 (P-3); M-FX 1 aprovação | API   |
| QA-08.b |         | b   | M-O1 aprova a própria pendência de QA-08.a                                         | `200`, item em `recusadas` com `acao_sobre_si`                                                                    | item segue pendente; EV-NADA                                         | não            | fila             | QA-08.a                      | API   |
| QA-08.c |         | c   | faixa de 2 aprovações; M-M1 aprova                                                 | `200`, item em `decididas`, aprovação continua pendente                                                           | nenhum lançamento                                                    | não            | fila             | M-FX 2 aprovações; QA-08.a   | API   |
| QA-08.d | CRÍTICO | d   | M-M2 dá a última aprovação com saldo suficiente; repetir com a mesma chave do voto | 1ª: transferência `efetivada`; 2ª: EV-REP                                                                         | EV-2L **uma** vez; EV-LIM                                            | op, idem       | lim, fila        | QA-08.c; M-M2 (P-3)          | API   |
| QA-08.e |         | e   | antes da última aprovação, esvaziar A (TEF para B); M-M2 dá a última aprovação     | `200`, item em `recusadas` com `saldo_insuficiente`; aprovação segue `pendente`                                   | voto desfeito (contagem de votos igual); EV-NADA                     | op             | lim, fila        | QA-08.c; M-M2                | API   |
| QA-08.f |         | f   | M-O3 (alçada R$ 5.000,00) vota na pendência de R$ 12.000,00                        | `200`, item em `recusadas` com `fora_da_alcada`                                                                   | EV-NADA                                                              | não            | fila             | M-O3 (P-3)                   | API   |
| QA-08.g |         | g   | M-M1 reprova sem `motivo`; depois com motivo "Teste QA"                            | 1ª `400 entrada_invalida` (schema); 2ª `200`, aprovação e transferência `reprovada`, votos anteriores preservados | EV-NADA; votos de QA-08.c intactos                                   | não            | fila             | pendência aberta             | API   |

Expiração de pendência (RN-CT-08.8) fica **sem cenário** até a pergunta 7 das histórias (D4-11). Reserva na fila: pergunta 4 das histórias (D4-13); QA-08.a assume a recomendação "não reservar".

## 12. CT-09 · Agendar sem reservar saldo e executar na data

Execução da tarefa: `POST /core/v1/admin/agendados/executar` (R, só `CORE_AMBIENTE=demo`, SDD-04 4.3). Ela recebe só `data`; para rodar a 1ª, 2ª ou 3ª tentativa do dia o QA precisa controlar a hora (P-2).

| Id      | Crítico | CA  | Entrada                                                                                        | Resposta esperada                                                                                                    | Evidência                                                                                            | Razão (SDD-00)  | Limites (SDD-04) | Antes                                  | Nível |
| ------- | ------- | --- | ---------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | --------------- | ---------------- | -------------------------------------- | ----- |
| QA-09.a | CRÍTICO | a   | disponível R$ 800,00; TEF de 50000 com `data` = quinta futura                                  | `201`, `resultado: agendada`                                                                                         | `GET /saldo` com o mesmo disponível e o mesmo bloqueado; extrato sem lançamento; uso de limite igual | não             | agd              | M-A, M-B                               | API   |
| QA-09.b | CRÍTICO | b   | após QA-09.a, TEF imediata de 60000; na quinta, rodar a 1ª tentativa                           | tarefa sem lançamento; evento de tentativa `saldo_insuficiente`; agendada continua `agendada`                        | disponível de A = R$ 200,00; extrato só com a TEF imediata                                           | op              | lim, agd         | QA-09.a; relógio (P-2)                 | API   |
| QA-09.c |         | c   | saldo insuficiente nas três tentativas da quinta; rodar a tarefa na sexta                      | após a 3ª: `falhou`, motivo `saldo_insuficiente`; na sexta, a tarefa não a pega                                      | `GET /transferencias/{id}` com três eventos; nenhum lançamento                                       | op              | agd              | QA-09.b; relógio (P-2)                 | API   |
| QA-09.d |         | d   | insuficiente às 6h e 12h; crédito em A antes das 16h; rodar a 3ª                               | `efetivada` na 3ª                                                                                                    | dois eventos `saldo_insuficiente`; EV-2L **uma** vez                                                 | op, idem        | lim, agd         | relógio (P-2); ajuste entre tentativas | API   |
| QA-09.e | CRÍTICO | e   | duas chamadas de `/admin/agendados/executar` para a mesma data e hora, juntas                  | as duas `200`                                                                                                        | **uma** operação por agendamento (chave `agendado:{id}:{data}:{tentativa}`)                          | op, idem, trava | agd              | agendada para a data                   | [PG]  |
| QA-09.f | CRÍTICO | f   | disponível R$ 500,00; agendada de 50000 para hoje; a tarefa e uma TEF imediata de 50000 juntas | só uma debita; a outra: `422 saldo_insuficiente` (imediata) ou evento de tentativa com `saldo_insuficiente` (tarefa) | disponível nunca negativo; um par de lançamentos; EV-INV                                             | op, trava       | lim, agd         | Postgres; disparo como na seção 8      | [PG]  |
| QA-09.g |         | g   | `data` de ontem; `data` = hoje + 366 dias; controle: hoje + 365 dias                           | ontem e +366: `400 entrada_invalida`; +365: `201 agendada`                                                           | EV-NADA nos dois primeiros                                                                           | não             | agd              | relógio fixo (P-2)                     | API   |
| QA-09.h | CRÍTICO | h   | agendada para hoje; `POST /transferencias/{id}/cancelamento` e a tarefa, juntos                | ou `cancelada` e a tarefa ignora, ou `efetivada` e o cancelamento recebe `409 nao_cancelavel`; nunca as duas         | se `cancelada`: EV-NADA; se `efetivada`: EV-2L uma vez                                               | op, trava       | agd              | Postgres; disparo como na seção 8      | [PG]  |
| QA-09.i |         | i   | agendada já cancelada; cancelar de novo (chave nova)                                           | `409 nao_cancelavel`                                                                                                 | nada muda                                                                                            | não             | agd              | agendada cancelada                     | API   |

Agendar sem saldo hoje (D4-17) fica como na pergunta 5 das histórias; QA-09.a já cobre o caso "sem reserva", que não se reabre.

## 13. CT-10 · Trilha e consumo de limite

| Id      | Crítico | CA  | Entrada                                                                                                          | Resposta esperada                                              | Evidência                                              | Razão (SDD-00) | Limites (SDD-04) | Antes                           | Nível |
| ------- | ------- | --- | ---------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- | ------------------------------------------------------ | -------------- | ---------------- | ------------------------------- | ----- |
| QA-10.a |         | a   | trilha da conta A após QA-01.a                                                                                   | registro com ator, momento, valor e chave do pedido            | EV-TRILHA; documento do destino **não** aparece aberto | trilha         | não              | QA-01.a                         | API   |
| QA-10.b |         | b   | trilha após QA-03.a                                                                                              | recusa registrada com o motivo `saldo_insuficiente`            | EV-TRILHA; EV-NADA                                     | trilha         | não              | QA-03.a                         | API   |
| QA-10.c | CRÍTICO | c   | tentar alterar e apagar um registro da trilha pela API (não há rota de escrita) e pelo banco com o papel do Core | API: `404`/`405`; banco: comando recusado                      | registro igual ao antes                                | trilha         | não              | Postgres; papel do Core         | [PG]  |
| QA-10.d |         | d   | operador de `cometa-teste` lê a trilha de A                                                                      | nada encontrado (`404` ou lista vazia, sem revelar existência) | resposta                                               | trilha         | não              | M-C; leitura de trilha (SDD-10) | API   |
| QA-10.e |         | e   | `GET /core/v1/admin/contas/{A}/transferencias` sem `X-Motivo`; depois com                                        | 1ª `400 entrada_invalida` (C10); 2ª `200`                      | EV-TRILHA com `acesso_dado_cliente` só na 2ª           | trilha         | não              | M-A com transferências          | API   |
| QA-10.f |         | f   | varredura do log técnico após a suíte inteira                                                                    | nenhum documento, agência, número, valor ou corpo de pedido    | busca textual no log capturado                         | não            | não              | suíte completa                  | API   |
| QA-10.g |         | g   | tarefa de invariantes após QA-05.c                                                                               | I4-01 e I4-03 valem                                            | EV-INV                                                 | op             | lim              | QA-05.c                         | [PG]  |

## 14. Rastreio (critério de aceite → cenário)

| História | Critérios de aceite | Cenários                    | Sem cenário e por quê                                    |
| -------- | ------------------- | --------------------------- | -------------------------------------------------------- |
| CT-01    | a a g               | QA-01.a a QA-01.g           | —                                                        |
| CT-02    | a a e               | QA-02.a a QA-02.e           | —                                                        |
| CT-03    | a a g               | QA-03.a a QA-03.g, QA-03.e2 | —                                                        |
| CT-04    | a a f               | QA-04.a a QA-04.f           | favorecido (RN-CT-04.6): fora desta rodada nas histórias |
| CT-05    | a a d               | QA-05.a a QA-05.d           | —                                                        |
| CT-06    | a a f, e2           | QA-06.a a QA-06.f, QA-06.e2 | QA-06.g escrito, bloqueado pela pergunta 2 das histórias |
| CT-07    | a a f               | QA-07.a a QA-07.f           | —                                                        |
| CT-08    | a a g               | QA-08.a a QA-08.g           | expiração (RN-CT-08.8): pergunta 7 das histórias         |
| CT-09    | a a i               | QA-09.a a QA-09.i           | —                                                        |
| CT-10    | a a g               | QA-10.a a QA-10.g           | prazo de guarda: verificar (E15, E17)                    |

**Ordem sugerida de execução:** CT-01, CT-02, CT-03, CT-04 (precisam só de razão, situação e confirmação) → CT-06 e CT-10 (limites e trilha) → CT-05 e os [PG] de CT-09 (Postgres) → CT-07 e CT-08 (dependem de permissões detalhadas, P-3).

## 15. Perguntas ao Tide

Perguntas novas, cada uma com recomendação. As pendências 2 a 7 das histórias continuam valendo e não são repetidas.

- **P-1. Código da recusa para destino `em_abertura`.** O comportamento está decidido (não recebe crédito, 22/12/2026); o código não. _Recomendação:_ `404 destino_inexistente`, igual a conta inexistente, para não revelar existência. (QA-03.e2)
- **P-2. Relógio de teste.** Vários cenários exigem o Core numa hora certa (domingo 23h, 3h, 20h, as três tentativas do dia, confirmação vencida, janela de 1 minuto). O SDD-04 só dá `data` em `/admin/agendados/executar`, sem hora nem tentativa, e nenhum SDD descreve como fixar o relógio. _Recomendação:_ relógio injetável **só** em `CORE_AMBIENTE=demo` (ou no teste em processo), nunca por cabeçalho em produção; e `/admin/agendados/executar` aceitar o número da tentativa. É mudança de contrato do T0, que o arquiteto escreve depois do seu ok.
- **P-3. "Só o Master agora" × cenários com Operador.** A decisão 3 de 22/12/2026 deixa permissões detalhadas para depois, mas QA-02.c, QA-06.c, QA-07.a, QA-07.b e CT-08 inteiro precisam de outro vínculo (Operador, segundo aprovador, aprovador de alçada baixa). _Recomendação:_ na primeira sprint rodar só as variantes com Master e marcar esses cenários como "aguardam permissões detalhadas", sem contar como aprovados nem como reprovados. Confirmar também se uma conta pode ter **dois Masters** na massa (resolveria QA-02.c e QA-08.c/d sem permissões detalhadas). _Atualização (mapa P195, TP-6, 23/12/2026):_ o código aceita um Master só por conta (`409 conflito_versao`), então dois Masters na mesma conta, não. QA-02.c passa a usar o Master de **outra** conta do mesmo parceiro (M-MB), já que o ator entra no resumo da chave; QA-06.c, QA-07.a e b e CT-08 continuam aguardando as permissões detalhadas.
- **P-4. Origem `em_abertura` (QA-03.d).** Não está escrito se um vínculo de conta em abertura consegue sessão com conta (SDD-01). _Recomendação:_ aceitar qualquer recusa (`403`, `404` ou `422 conta_indisponivel`) desde que nada seja gravado, e fixar o código quando o SDD-01 disser. _Fechada (mapa P195, TP-3, decisão técnica do orquestrador de 23/12/2026, reversível):_ o ator da rota nova é `X-Ator: vinculo:<pessoa>`, e o Master de D recebe `422 conta_indisponivel` (nota QA-03.d).
- **P-5. Campo do início noturno do parceiro (QA-06.e2).** Decidido que é do parceiro, na retaguarda; a rota da retaguarda que grava esse campo não existe em nenhum SDD (o SDD-04 4.2 tem `PUT /limites/noturno` por conta, do cliente). _Recomendação:_ o arquiteto propõe a rota no T0; até lá, o QA usa a configuração do parceiro na semente de teste.

## 16. O que este documento não faz

Não altera histórias, SDDs, contratos, Program Board nem outros cartões. Não libera implementação. As divergências apontadas (código do voto por item, P-1 a P-5) ficam registradas aqui e dependem do Tide.
