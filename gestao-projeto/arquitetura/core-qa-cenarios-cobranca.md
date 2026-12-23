# Core · cenários de QA da cobrança (CC-01 a CC-19 e complemento P167), com o mock da Núclea

**Situação: planejado, não liberado para implementação.** Arquiteto · **Data:** 22/12/2026 · **Cartão:** P168-ARQ-QA-CENARIOS-COBRANCA-CORE · **Épico:** CORE-F · **Depende de:** P167.

**Ajuste T-C2 (23/12/2026, cartão P209):** cenários alinhados ao mapa de aderência da cobrança ([core-mapa-aderencia-cobranca.md](core-mapa-aderencia-cobranca.md), P196, decisões D1, D6, D7, D14 e D15) e ao SDD-07 ajustado (seção 0 dele). Cada cenário mudado traz "(T-C2)". A massa é a da [MASSA 5.1](core-massa-de-teste.md), com contas próprias de cobrança.

Este arquivo só descreve cenários de QA. Não muda contrato, código, SDD, ADR, história nem Program Board, e não cria cartão. Escopo: só o Core (regras, APIs e dados). Sem tela, BFF, web, mobile, crédito ou cartões. Todos os dados são fictícios.

## 0. Como ler

### 0.1 Fontes

| Sigla  | Onde (a partir de `gestao-projeto/`)                                                                                                      | O que é                                                                     |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| P156   | [produto/rascunhos-core/historias-cobranca-core.md](../produto/rascunhos-core/historias-cobranca-core.md)                                 | CC-01 a CC-19, regras RN-CCnn-nn, perguntas 1 a 14                          |
| P167   | [produto/rascunhos-core/historias-cobranca-complemento-core.md](../produto/rascunhos-core/historias-cobranca-complemento-core.md)         | CX-01 a CX-06, critérios faltantes C3-01 a C3-11, perguntas 1 a 11          |
| P163   | [produto/rascunhos-core/mock-nuclea-core.md](../produto/rascunhos-core/mock-nuclea-core.md)                                               | mock da Núclea: comportamentos M1 a M10, cenários 1 a 15, regras RN-M-nn    |
| SDD-07 | [arquitetura/sdd/SDD-07-cobranca.md](sdd/SDD-07-cobranca.md)                                                                              | rotas (4.2 a 4.4), porta `Registradora` (4.6), casos de teste TC-01 a TC-75 |
| Código | `apps/core/src/razao.ts` (`efetivar`, `estornar`), `efeitos.ts` (`valor_acima_do_limite`, R-20), `semente.ts` (parceiros fictícios, P149) | o que já existe hoje do razão, do limite do parceiro e da massa do QA       |
| Tide   | `C:\orquestracao-agentes\comunicacao\24`, `25` e `26-decisoes-tide-sprint1-core-22-12.md`                                                 | PI Planning e decisões da sprint 1 do Core                                  |
| P196   | [arquitetura/core-mapa-aderencia-cobranca.md](core-mapa-aderencia-cobranca.md)                                                            | mapa de aderência: D1 a D15, itens COB-*, Q-C1 a Q-C6 (ajuste T-C2)         |
| MASSA  | [arquitetura/core-massa-de-teste.md](core-massa-de-teste.md), seção 5.1                                                                   | massa de cobrança (COB-M1, COB-M2), com contas próprias                     |

**Decisões do Tide de 22/12 que mudam o QA** (arquivo 26, não se reabrem): **D3** "só o Master agora; permissões detalhadas depois" (os cenários com usuário só de Emissão, só de visualizar ou Operador esperam; ver `PERM`); **D5** entrega de código só depois dos cenários de QA da própria entrega (este arquivo cumpre isso para a cobrança); **D6** massa fictícia, carga sem aprovador em `homologacao-qa`; **D7** cobrança em paralelo com Contas, começando por texto e cenários.

**Como o mapa P196 aplica essas e outras decisões aqui (T-C2; os rótulos D1 a D15 são os da tabela do mapa):**

- **D1, só o Master.** As rotas `IB` recebem o `X-Ator` do **Master vinculado à conta**, sem `X-Sessao`. Master de outra conta: `404 conta_inexistente`; não existe `409 conta_trocada` (QA-CC07-6). Todo cenário `PERM` sai do aceite desta fase; QA-CC12-1 é refeito com o Master (QA-CC12-1m).
- **D6, sem tarifa.** O Core não tem tarifário: nenhuma tarifa nas ondas 1 e 2. QA-CC05-1b, a parte de tarifa do QA-CC05-4b, QA-CC13-7 e QA-CC13-8 ficam para depois do tarifário (marca `TARIFA`); QA-CC13-1 espera **nenhuma** linha de tarifa.
- **D7, `entrada_invalida`.** Sem `X-Motivo` na retaguarda: `400 entrada_invalida` (QA-CC14-6, QA-CC18-4).
- **D14, dia não útil.** Vencimento em sábado, domingo ou feriado nacional é **aceito** e pago no próximo dia útil sem encargo; feriado local não bloqueia (QA-CC03-4, QA-CC09-2, QA-CC03-4b).
- **D15, CNAB só 240.** O 400 fica de fora; CX-01 e CX-02 seguem `ARQ` até o SDD de arquivos (A-18).
- **Confirmação (senha e token).** As rotas de cobrança saem sem confirmação até a T-S1 e não vão ao BFF nem a uso real antes dela (decisão do orquestrador, 23/12). Nenhum cenário aqui testa confirmação.

**Normas.** Este arquivo **não cita norma nova**. As normas das histórias estão em P156 (quadro 0.3, consulta de 22/12/2026) e P167 (5.1, consulta de 22/12/2026); o que lá está "verificar" continua "verificar" aqui. Nenhum prazo, código ou valor regulatório foi acrescentado.

### 0.2 Abreviações das chamadas

- `IB` = `/core/v1/contas/{conta}/cobranca` (token do BFF e, na fase 1, `X-Ator: vinculo:<id>` do Master vinculado à conta, sem `X-Sessao`; SDD-07 2 e 4.2, T-C2). `ADM` = `/core/v1/admin` (retaguarda, `X-Ator: operador:<id>`, `X-Motivo` quando lê dado de cliente, SDD-07 4.4). `PUB` = `/core/v1/publico/links/{id}` (sem login, SDD-07 4.3).
- Rotas, campos e códigos de erro são **proposta do SDD-07, não contrato fechado**; quando o contrato for publicado em `packages/contratos`, o QA confere os nomes contra ele.
- **Massa (fictícia; T-C2):** a da MASSA 5.1 (cartões COB-M1 e COB-M2), nos parceiros `aurora-teste` e `cometa-teste` (dois parceiros para isolamento; decisão técnica do orquestrador de 23/12, reversível), em **contas próprias de cobrança**, nunca nas contas que o plano do QA independente cria nem nas da massa de Contas e Transferências (`l-01`, `l-02` e demais), para a liquidação não mexer em saldo esperado de outra frente. Beneficiária "Atlas Comércio Fictícia Ltda" (cedentes "Faturamento Principal Fictício" e "Loja Filial Fictícia"); pagadoras "Nova Rota Transportes Fictícia Ltda" (PJ, contato "Marina Duarte Fictícia"), "Ateliê Verde Fictício ME" (PJ) e "Helena Prado Fictícia" (PF). Documentos dos pagadores: Q-C3 do mapa (ainda com o Tide); **nunca** um CPF ou CNPJ real. Abaixo, os nomes curtos (Atlas, Nova Rota, Ateliê Verde, Helena Prado) são esses.
- **Usuário:** "Master" é o único papel da sprint 1 (D3; D1 do mapa): faz todas as ações de cobrança.

### 0.3 Coluna de dependência (critério b)

Cada cenário diz **Dep.**, uma de quatro combinações. Todo cenário roda com o mock ligado (a porta `Registradora` é ele; sem comando, aceita, RN-M-04).

| Dep.                 | Precisa de                                                                                                                                                                                                                                                                                                                                                       |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `MOCK`               | Só o Core de cobrança e o mock da Núclea. **Não** precisa do razão nem de limites. Roda assim que CC-01 a CC-05 e o mock existirem.                                                                                                                                                                                                                              |
| `MOCK+RAZÃO`         | Também o razão: partidas dobradas, conta interna de cobrança, lançamento de crédito e tarifa, extrato (SDD-00, SDD-03 cobrador de tarifas). O `efetivar` de `razao.ts` existe e o `compensar` de hoje (`efeitoCompensar`) já lança em partidas dobradas contra `interna:{p}:cobranca` (SDD-07 10.1, corrigido no T-C2); falta `receberBaixa`. Tarifa: fora (D6). |
| `MOCK+LIMITES`       | Também limites e alçadas: limite de valor do parceiro (RN-CC03-01) ou alçada da instrução (RN-CC11-01). Hoje só existe `valorMaximoOperacaoCentavos`, usado em transferência (`efeitos.ts`, R-20).                                                                                                                                                               |
| `MOCK+RAZÃO+LIMITES` | Os dois.                                                                                                                                                                                                                                                                                                                                                         |

A coluna **Também** lista o que mais trava o cenário, fora razão e limites:

| Marca      | Significado                                                                                                                                           |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PERM`     | Usuário com permissão parcial (só Emissão, só visualizar, Operador). Adiado pela D3; **fora do aceite desta fase** (D1 do mapa, T-C2).                |
| `TARIFA`   | Tarifa de emissão ou de liquidação. **Fora das ondas 1 e 2**: o Core não tem tarifário (D6 do mapa, T-C2; Q-C5).                                      |
| `APROV`    | Motor de aprovações (SDD-04) ou a fila mínima atrás da mesma interface (SDD-07 10.2).                                                                 |
| `RELÓGIO`  | Data contábil controlada no teste (boleto vencido há N dias, datas fixas de 2027). Forma não escrita; pergunta 1.                                     |
| `GATILHO`  | Disparar no teste uma tarefa (registrador, conciliação, apuração da régua) ou um comando do mock (baixa, lista, modo). Forma não escrita; pergunta 1. |
| `DEMO`     | `CORE_AMBIENTE=demo` (CB-48, R-23).                                                                                                                   |
| `CONTA`    | Conta bloqueada ou encerrada, vinda da frente de Contas.                                                                                              |
| `MASSA`    | Estado preparado na semente (ex.: cedente com nosso número esgotado). Pergunta 9.                                                                     |
| `NOTIF`    | Porta do módulo de notificações (fora do Core de cobrança).                                                                                           |
| `ARQ`      | SDD de arquivos e layout CNAB (P167 pergunta 2).                                                                                                      |
| `CONTRATO` | Rota ou código de erro ainda não definido em nenhuma fonte; o cenário não fecha a resposta exata.                                                     |
| `BACK`     | A evidência não se obtém pela API: fica com a suíte do backend e o QA anexa o relatório (pergunta 6).                                                 |
| `DECISÃO`  | A resposta esperada muda conforme uma pergunta aberta ao Tide (indicada).                                                                             |

### 0.4 Códigos de teste do mock (critério c)

Recusa e indisponibilidade usam **só** o que o P163 define, **nunca código real da Núclea** (RN-M-05; códigos reais: A-05, "verificar"):

- **Recusa de registro (M2):** código de teste `MOCK-PAGADOR-IRREGULAR`, o único nomeado no P163, comandado para o documento da pagadora Nova Rota.
- **Indisponibilidade (M3):** modo "indisponível por N minutos" ou "sem resposta"; não tem código.
- **Recusa de alteração (M4), de baixa operacional (M5), de protesto ou negativação (M10):** o P163 define o **modo**, mas não nomeia código. Aqui aparecem como "modo M4/M5/M10, motivo de teste", sem inventar código. Catálogo: pergunta 2.
- **Baixas (M6, M8) e lista (M9):** comandos de cenário do mock; a forma do comando é a pergunta B do P163 (aqui, pergunta 1).

### 0.5 Evidência do QA

Em todo cenário o QA guarda: o pedido (sem documento em claro), o **status HTTP e o corpo** da resposta, e o que a coluna Evidência pede a mais:

- **hist**: `GET IB/boletos/{id}` com situação, status, eventos (quem, quando, canal);
- **lista**: `GET IB/boletos` e `GET IB/resumo` com contagens;
- **pend**: `GET ADM/cobranca/pendencias` (com `X-Motivo`);
- **razão**: lançamentos da conta e da conta interna de cobrança (extrato do SDD-03);
- **mock**: o que o mock recebeu (pedidos por id de envio), sem documento em claro;
- **trilha**: registro da tentativa negada (E14 RN-38). Como ler a trilha pela API está na pergunta 6.

---

## 1. Cenários por história (P156)

### CC-01 · Cedentes e nosso número

| ID        | Entrada                                                                                                                                           | Esperado                                                                        | Evidência                    | Dep.   | Também  |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- | ---------------------------- | ------ | ------- |
| QA-CC01-1 | Master da Atlas, cedente "Faturamento principal" ativo; `POST IB/boletos` duas vezes                                                              | `201` nas duas; nosso número com 10 dígitos, o segundo é o seguinte ao primeiro | corpo; hist                  | `MOCK` |         |
| QA-CC01-2 | Boleto com nosso número 0000000007 cancelado (`POST IB/instrucoes`, cancelar; mock aceita M5); nova emissão                                       | `201`; nosso número diferente de 0000000007 (TC-18: 0000000008)                 | corpo; hist do cancelado     | `MOCK` |         |
| QA-CC01-3 | `PATCH ADM/contas/{conta}/cedentes/{id}/situacao` → `inativo`; `POST IB/boletos` nesse cedente                                                    | `422 cedente_inativo`, "Este cedente não está ativo."; nada gravado             | corpo; lista sem boleto novo | `MOCK` |         |
| QA-CC01-4 | `POST IB/boletos` com cedente de outra conta, de `cometa-teste` e com id inventado                                                                | `404 cedente_inexistente` nos três, com corpos idênticos                        | os três corpos lado a lado   | `MOCK` |         |
| QA-CC01-5 | Cedente com último nosso número 9999999999; `POST IB/boletos`                                                                                     | `422 nosso_numero_esgotado`; nada gravado                                       | corpo; lista                 | `MOCK` | `MASSA` |
| QA-CC01-6 | `POST ADM/contas/{conta}/cedentes` com código já usado no parceiro                                                                                | `409 codigo_cedente_em_uso`                                                     | corpo                        | `MOCK` |         |
| QA-CC01-7 | Aceite: duas emissões simultâneas no mesmo cedente (TC-19)                                                                                        | nossos números distintos e consecutivos                                         | relatório da suíte [PG]      | `MOCK` | `BACK`  |
| QA-C3-09  | Usuário do IB sem papel de Operador Sinergia (RN-CC01-05); `POST ADM/contas/{conta}/cedentes` e `PATCH ADM/contas/{conta}/cedentes/{id}/situacao` | `403 sem_permissao` nos dois; tentativa registrada; nada gravado                | corpos; trilha               | `MOCK` | `PERM`  |

### CC-02 · Pagadores e grupos

| ID        | Entrada                                                                             | Esperado                                                              | Evidência                                 | Dep.   | Também |
| --------- | ----------------------------------------------------------------------------------- | --------------------------------------------------------------------- | ----------------------------------------- | ------ | ------ |
| QA-CC02-1 | Master; `POST IB/pagadores` Nova Rota (CNPJ fictício válido, e-mail, CEP, endereço) | `201`, versão 1                                                       | corpo                                     | `MOCK` |        |
| QA-CC02-2 | Boleto emitido para Nova Rota; `PUT IB/pagadores/{id}` com endereço novo            | pagador na versão 2; o boleto mantém o endereço antigo (TC-14)        | corpo; hist do boleto                     | `MOCK` |        |
| QA-CC02-3 | `POST IB/pagadores` com CNPJ de dígito inválido                                     | `400 entrada_invalida`, `detalhes` com o campo, **sem** eco do número | corpo (conferir que o número não aparece) | `MOCK` |        |
| QA-CC02-4 | `POST IB/grupos-de-pagadores` "Clientes SP" duas vezes                              | segunda: `409 grupo_existente`                                        | corpo                                     | `MOCK` |        |
| QA-CC02-5 | Usuário só com Emissão; `POST IB/pagadores`                                         | `403 sem_permissao`                                                   | corpo; trilha                             | `MOCK` | `PERM` |
| QA-CC02-6 | `GET` e `PUT IB/pagadores/{id}` com pagador de outra conta                          | `404 pagador_inexistente`                                             | corpo                                     | `MOCK` |        |

### CC-03 · Emitir boletos (com C3-01 e C3-02 do P167)

| ID         | Entrada                                                                                                                     | Esperado                                                                                        | Evidência                        | Dep.           | Também     |
| ---------- | --------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | -------------------------------- | -------------- | ---------- |
| QA-CC03-1  | Atlas, pagador Nova Rota, `125000`, vencimento em dia útil futuro, juros 1%, multa 2%; `POST IB/boletos`                    | `201`, 1 boleto de `125000`, nosso número, linha de 47 e código de 44 dígitos                   | corpo; hist                      | `MOCK`         |            |
| QA-CC03-2  | Parcelado do Ateliê Verde, 3 × `40000` em datas úteis distintas                                                             | `201`, 3 boletos 1/3, 2/3, 3/3, nosso número próprio em cada um                                 | corpo                            | `MOCK`         |            |
| QA-CC03-3  | Repetir o pedido do QA-CC03-1 com o mesmo `solicitacaoId`                                                                   | mesmos ids e nossos números, marcado como repetição; nenhum número novo gasto                   | os dois corpos; QA-CC01-1 depois | `MOCK`         |            |
| QA-CC03-4  | (T-C2) Vencimento num sábado; e num feriado nacional da tabela                                                              | `201`; vencimento guardado como informado; `vencimentoEfetivo` no próximo dia útil (D14, CB-06) | corpo; hist                      | `MOCK`         |            |
| QA-CC03-4b | (T-C2) Boleto do QA-CC03-4 lido e pago no dia útil seguinte ao sábado                                                       | `status = a-vencer` até esse dia; `valorAtualCentavos` sem multa nem juros                      | corpo                            | `MOCK`         | `RELÓGIO`  |
| QA-CC03-5  | Desconto 5% sem data; e com data depois do vencimento                                                                       | `422 desconto_invalido` nos dois                                                                | corpos                           | `MOCK`         |            |
| QA-CC03-6  | Parcelado com dois vencimentos iguais; 121 boletos; simples com 2                                                           | `422 serie_invalida`; nada gravado (para 121, TC-11 diz `400 entrada_invalida`: ver pergunta 5) | corpos; lista                    | `MOCK`         |            |
| QA-CC03-7  | Pedido com 3 boletos, o 2º de `50`                                                                                          | pedido todo recusado, erro aponta o 2º; nenhum nosso número consumido                           | corpo; emissão seguinte          | `MOCK`         |            |
| QA-CC03-8  | Conta bloqueada; e conta encerrada (T-C2: até existir conta bloqueada, roda com a conta de cobrança `em_abertura` da massa) | `422 conta_indisponivel`                                                                        | corpos                           | `MOCK`         | `CONTA`    |
| QA-CC03-9  | `solicitacaoId` diferente da `Idempotency-Key`                                                                              | `400 entrada_invalida`                                                                          | corpo                            | `MOCK`         |            |
| QA-CC03-10 | Usuário sem `cobranca.emissao.incluir`                                                                                      | `403 sem_permissao`; tentativa registrada                                                       | corpo; trilha                    | `MOCK`         | `PERM`     |
| QA-C3-01   | Vencimento = ontem                                                                                                          | `422 vencimento_invalido` (mensagem: SDD-07 CB-07, a confirmar pelo PO); nada gravado           | corpo                            | `MOCK`         |            |
| QA-C3-02   | Limite do parceiro em `5000000`; emitir `6000000`; e emitir `10000000000`                                                   | os dois recusados, nada gravado, nenhum número gasto (código de erro: pergunta 5)               | corpos                           | `MOCK+LIMITES` | `CONTRATO` |

### CC-04 · Linha digitável e código de barras

| ID        | Entrada                                                              | Esperado                                                                   | Evidência                                          | Dep.   | Também |
| --------- | -------------------------------------------------------------------- | -------------------------------------------------------------------------- | -------------------------------------------------- | ------ | ------ |
| QA-CC04-1 | Boleto do QA-CC03-1; `GET IB/boletos/{id}`                           | linha com 47 dígitos, código com 44, e a linha corresponde ao código       | corpo; conferência dos DVs (módulo 10 e 11, TC-21) | `MOCK` |        |
| QA-CC04-2 | Mesmos dados de um boleto do gerador do portal (`gerarCodigoBoleto`) | linha e código idênticos aos esperados                                     | tabela de esperados anexada (TC-21)                | `MOCK` |        |
| QA-CC04-3 | Vencimentos 21/02/2025, 22/02/2025 e uma data de 2027                | fator conforme TC-22 (CB-04); regra de reinício "verificar" (RC-11)        | corpos                                             | `MOCK` |        |
| QA-CC04-4 | Valor `10000000000` (acima de 9.999.999.999 centavos)                | recusado na emissão, nunca código truncado (TC-04: `400 entrada_invalida`) | corpo                                              | `MOCK` |        |

### CC-05 · Registrar o boleto (mock da Núclea)

| ID         | Entrada                                                                                       | Esperado                                                                                                                                 | Evidência                           | Dep.           | Também                                     |
| ---------- | --------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- | -------------- | ------------------------------------------ |
| QA-CC05-1a | Mock em "aceitar" (M1); emissão de `125000`                                                   | situação `aberto`, evento `registrado`                                                                                                   | hist; mock                          | `MOCK`         |                                            |
| QA-CC05-1b | Mesmo cenário                                                                                 | tarifa de emissão lançada uma vez (RN-CC05-03)                                                                                           | razão                               | `MOCK+RAZÃO`   | `TARIFA` (T-C2)                            |
| QA-CC05-2  | Mock em M2 com `MOCK-PAGADOR-IRREGULAR` para o documento da Nova Rota; emissão para Nova Rota | `201` com `situacao = recusado` e `motivoRecusa` (não é erro HTTP); sem tarifa; nosso número gasto; fora da lista padrão e das contagens | corpo; lista; razão sem tarifa      | `MOCK`         | `DECISÃO` (P156 q.7)                       |
| QA-CC05-3  | Boleto `recusado` do QA-CC05-2: (a) `POST IB/instrucoes`; (b) mock envia baixa dele (M8)      | (a) `422 acao_indisponivel`; (b) sem crédito, pendência `baixa_sem_boleto`                                                               | corpo; pend                         | `MOCK`         | `GATILHO`                                  |
| QA-CC05-4  | Mock em M3 "sem resposta"; emissão; avançar 24 h                                              | continua `em_registro`; uma pendência `registro_sem_resposta` (uma só, TC-27); o registrador segue tentando                              | hist; pend; mock (novas tentativas) | `MOCK`         | `RELÓGIO`, `GATILHO`                       |
| QA-CC05-4b | Mock em M3 e depois volta a "aceitar" (P163 cenário 3, TC-24)                                 | `201` com `em-registro`; depois `aberto` (T-C2: a parte "tarifa lançada uma vez só" fica para depois do tarifário)                       | hist; razão                         | `MOCK+RAZÃO`   | `GATILHO`, `TARIFA` (só a parte da tarifa) |
| QA-CC05-5  | Envio interrompido no meio e retomado                                                         | o mock recebe o mesmo id de envio e registra uma vez                                                                                     | mock                                | `MOCK`         | `BACK`                                     |
| QA-CC05-6  | Boleto aberto; mock em M4 (motivo de teste); `POST IB/instrucoes` prorrogar                   | volta à versão anterior; evento `instrucao_falhou` com o motivo                                                                          | hist                                | `MOCK+LIMITES` |                                            |

### CC-06 · Calcular o valor a pagar

Boleto do exemplo do PO: `100000`, vencimento 15/01/2027, juros 1% a.m., multa 2%, desconto 5% até 08/01/2027. Base de 30 dias: P156 pergunta 5.

| ID        | Entrada                                                                    | Esperado                          | Evidência | Dep.   | Também                          |
| --------- | -------------------------------------------------------------------------- | --------------------------------- | --------- | ------ | ------------------------------- |
| QA-CC06-1 | Data contábil 08/01/2027; `GET IB/boletos/{id}`                            | `valorAtualCentavos = 95000`      | corpo     | `MOCK` | `RELÓGIO`                       |
| QA-CC06-2 | Data contábil 15/01/2027                                                   | `100000`                          | corpo     | `MOCK` | `RELÓGIO`                       |
| QA-CC06-3 | Data contábil 25/01/2027                                                   | `102333` (100000 + 2000 + 333)    | corpo     | `MOCK` | `RELÓGIO`, `DECISÃO` (P156 q.5) |
| QA-CC06-4 | Boleto sem desconto, lido antes do vencimento                              | valor cheio                       | corpo     | `MOCK` |                                 |
| QA-CC06-5 | Emissão com juros 1,5% a.m.; e com multa 3%                                | recusado na validação de encargos | corpos    | `MOCK` |                                 |
| QA-CC06-6 | Vencimento que vira feriado depois da emissão; lido no dia útil seguinte   | sem multa nem juros (TC-31)       | corpo     | `MOCK` | `RELÓGIO`, `MASSA`              |
| QA-CC06-7 | Aceite: bordas de TC-28 a TC-30 (arredondamento por encargo, meio centavo) | valores de TC-28 a TC-30          | corpos    | `MOCK` | `RELÓGIO`                       |

### CC-07 · Acompanhar a carteira (com C3-03)

| ID        | Entrada                                                                                                              | Esperado                                                                                               | Evidência      | Dep.           | Também               |
| --------- | -------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | -------------- | -------------- | -------------------- |
| QA-CC07-1 | Boleto aberto, vencimento 15/01/2027; ler em 10/01 e em 20/01/2027                                                   | `a-vencer` e depois `vencido`                                                                          | corpos         | `MOCK`         | `RELÓGIO`            |
| QA-CC07-2 | Boleto vencido e protestado (pagadora PF Helena Prado)                                                               | status `protestado` com indicador de vencido verdadeiro                                                | corpo          | `MOCK+LIMITES` | `RELÓGIO`            |
| QA-CC07-3 | 3 boletos `aberto` e 1 `recusado` (`MOCK-PAGADOR-IRREGULAR`); listar sem filtro e com filtro `recusado`              | sem filtro: 3, contagens somam 3; com filtro: 1                                                        | lista          | `MOCK`         | `DECISÃO` (P156 q.7) |
| QA-CC07-4 | Usuário só com Emissão; `GET IB/boletos` e `GET IB/boletos/{id}`                                                     | `403 sem_permissao`                                                                                    | corpos; trilha | `MOCK`         | `PERM`               |
| QA-CC07-5 | `GET IB/boletos/{id}` de outra conta e com id inventado                                                              | `404 boleto_inexistente`, corpos idênticos                                                             | corpos         | `MOCK`         |                      |
| QA-CC07-6 | (T-C2) `X-Ator` do Master da conta A e `{conta}` = B na rota; e um vínculo inventado                                 | `404 conta_inexistente` nos dois, corpo igual ao de conta inventada (D1; sem `409 conta_trocada`)      | corpos         | `MOCK`         |                      |
| QA-CC07-7 | Conta sem boletos; lista e resumo                                                                                    | lista vazia, contagens zeradas, sem erro                                                               | lista          | `MOCK`         |                      |
| QA-C3-03  | 2 cedentes com boletos em dois meses; filtrar cedente A e um mês; pedir `tamanho=101`                                | só os de A no mês, contagens batendo; `tamanho=101` dá `400 entrada_invalida`                          | lista; corpo   | `MOCK`         |                      |
| QA-CC07-8 | Aceite: ordem 401 → 403 → 404 → 422 (SDD-02 R-10 sem o `409`, fase 1; T-C2), com um pedido que tenha vários defeitos | a resposta é a do primeiro defeito na ordem; o 403 é `produto_indisponivel`, que não depende de `PERM` | corpos         | `MOCK`         |                      |

### CC-08 · Cancelar boleto (com C3-10)

| ID        | Entrada                                                                | Esperado                                                                                                                | Evidência                | Dep.         | Também                  |
| --------- | ---------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | ------------------------ | ------------ | ----------------------- |
| QA-CC08-1 | Boleto `aberto` da Atlas; Master pede cancelar; mock aceita (M5)       | `200`, `cancelado`, evento com quem pediu                                                                               | corpo; hist; mock        | `MOCK`       |                         |
| QA-CC08-2 | Lote de 3 em que o 2º está `pago`                                      | `422 acao_indisponivel`, "A ação só pode ser feita em boletos em aberto.", `detalhes` aponta `ids[1]`, nenhum cancelado | corpo; hist dos 3        | `MOCK+RAZÃO` | `GATILHO` (pagar o 2º)  |
| QA-CC08-3 | Boleto `cancelado`; cancelar de novo                                   | `422 acao_indisponivel`                                                                                                 | corpo                    | `MOCK`       |                         |
| QA-CC08-4 | 121 ids                                                                | `400 entrada_invalida`                                                                                                  | corpo                    | `MOCK`       |                         |
| QA-CC08-5 | Lote com um boleto de outra conta                                      | `404 boleto_inexistente` para o pedido inteiro                                                                          | corpo; hist              | `MOCK`       |                         |
| QA-CC08-6 | Usuário só com Emissão pede cancelar                                   | `403 sem_permissao`; tentativa registrada                                                                               | corpo; trilha            | `MOCK`       | `PERM`                  |
| QA-CC08-7 | Repetir o QA-CC08-1 com o mesmo `solicitacaoId`                        | mesma resposta, sem novo evento                                                                                         | corpos; hist             | `MOCK`       |                         |
| QA-CC08-8 | P163 cenário 11: mock recusa a baixa operacional (M5, motivo de teste) | boleto continua `aberto`, histórico com o motivo (regra só no P163; ver pergunta 7)                                     | corpo; hist              | `MOCK`       | `DECISÃO` (q.7)         |
| QA-C3-10  | Boleto `cancelado`; `POST IB/boletos/{id}/simulacao-pagamento`         | `422 acao_indisponivel`, sem baixa (conflito com `409 boleto_cancelado` da rota ADM: pergunta 4)                        | corpo; razão sem crédito | `MOCK`       | `DEMO`, `DECISÃO` (q.4) |

### CC-09 · Alterar boleto (com C3-04 e C3-05)

Toda instrução desta seção, exceto cancelar, passa pela regra de alçada (RN-CC11-01): por isso `LIMITES`. Master com alçada suficiente, sem aprovação.

| ID        | Entrada                                                                           | Esperado                                                                                       | Evidência              | Dep.           | Também    |
| --------- | --------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | ---------------------- | -------------- | --------- |
| QA-CC09-1 | Boleto `100000` vencido em 15/01/2027, hoje 18/01/2027; prorrogar para 22/01/2027 | vencimento 22/01, versão de registro nova, mesmo nosso número, histórico                       | corpo; hist; mock      | `MOCK+LIMITES` | `RELÓGIO` |
| QA-CC09-2 | (T-C2) Prorrogar para 14/01/2027; e para o sábado 23/01/2027                      | `422 prorrogacao_invalida`; o sábado é aceito, com `vencimentoEfetivo` 25/01/2027 (CB-06, D14) | corpos; hist           | `MOCK+LIMITES` | `RELÓGIO` |
| QA-CC09-3 | Boleto vencido de `100000`; abater `20000`                                        | valor-base `80000`, `negociado = true`, versão nova                                            | corpo; hist            | `MOCK+LIMITES` | `RELÓGIO` |
| QA-CC09-4 | Boleto vencido de `100000`; abater `99950`                                        | `422 abatimento_invalido`                                                                      | corpo                  | `MOCK+LIMITES` | `RELÓGIO` |
| QA-CC09-5 | Boleto a vencer; abater                                                           | `422 abatimento_invalido`                                                                      | corpo                  | `MOCK+LIMITES` |           |
| QA-CC09-6 | Trocar para cedente desativado; e para cedente de outra conta                     | `422 cedente_inativo`; `404 cedente_inexistente`                                               | corpos                 | `MOCK+LIMITES` |           |
| QA-CC09-7 | Boleto protestado (PF); prorrogar e trocar cedente                                | `422 acao_indisponivel` nos dois                                                               | corpos                 | `MOCK+LIMITES` | `RELÓGIO` |
| QA-CC09-8 | Mock em M4 (motivo de teste) numa prorrogação                                     | volta à versão anterior; histórico com o motivo (= QA-CC05-6)                                  | hist                   | `MOCK+LIMITES` |           |
| QA-C3-04  | Usuário só com Emissão; prorrogar, abater e trocar cedente                        | `403 sem_permissao`; tentativa registrada                                                      | corpos; trilha         | `MOCK`         | `PERM`    |
| QA-C3-05  | Boleto no cedente A; trocar para A                                                | `200`, sem versão nova e sem nosso número gasto                                                | corpo; mock sem pedido | `MOCK+LIMITES` |           |

### CC-10 · Protestar e negativar

Prazo mínimo de protesto: o da configuração do parceiro (hoje 5 no portal; P156 pergunta 9). Mock em "aceitar" (M10) salvo indicação.

| ID         | Entrada                                                           | Esperado                                                                             | Evidência         | Dep.                 | Também                       |
| ---------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------ | ----------------- | -------------------- | ---------------------------- |
| QA-CC10-1  | Boleto de Helena Prado (PF) vencido há 7 dias, prazo 5; protestar | instrução aplicada; indicador `protestado` após o aceite; evento                     | corpo; hist; mock | `MOCK+LIMITES`       | `RELÓGIO`                    |
| QA-CC10-2  | Vencido há 3 dias; protestar                                      | `422 protesto_antecipado`, "O protesto está disponível após 5 dias de atraso."       | corpo             | `MOCK+LIMITES`       | `RELÓGIO`                    |
| QA-CC10-2b | Aceite: exatamente 5 e 4 dias de atraso (TC-41)                   | 5 aceita; 4 recusa                                                                   | corpos            | `MOCK+LIMITES`       | `RELÓGIO`                    |
| QA-CC10-3  | Negativar boleto a vencer; e boleto já negativado                 | `422 negativacao_invalida`                                                           | corpos            | `MOCK+LIMITES`       | `RELÓGIO`                    |
| QA-CC10-4  | Boleto vencido e negativado; mock envia baixa (M6)                | boleto `pago` (liquidação de CC-13)                                                  | hist; razão       | `MOCK+RAZÃO+LIMITES` | `RELÓGIO`, `GATILHO`         |
| QA-CC10-5  | Boleto `cancelado`; e boleto `pago`; protestar                    | `422 acao_indisponivel`                                                              | corpos            | `MOCK+LIMITES`       | (pago: `MOCK+RAZÃO+LIMITES`) |
| QA-CC10-6  | Usuário sem `cobranca.gestao.incluir`; protestar                  | `403 sem_permissao`                                                                  | corpo; trilha     | `MOCK`               | `PERM`                       |
| QA-CC10-7  | Helena Prado (PF), vencido há 7 dias; protestar e negativar       | como QA-CC10-1 e QA-CC10-3                                                           | corpos; hist      | `MOCK+LIMITES`       | `RELÓGIO`                    |
| QA-CC10-8  | Nova Rota (PJ), vencido há 7 dias; protestar e negativar          | `422 acao_indisponivel`; boleto sem mudança; tentativa no histórico; sem eco do CNPJ | corpos; hist      | `MOCK+LIMITES`       | `RELÓGIO`                    |
| QA-CC10-9  | Mock recusa o protesto (M10, motivo de teste)                     | indicador não muda; histórico com o motivo (efeito não escrito em CC-10: pergunta 7) | hist              | `MOCK+LIMITES`       | `RELÓGIO`, `DECISÃO` (q.7)   |

### CC-11 · Instruções sujeitas a aprovação

Com a D3 (só Master), a aprovação só acontece com **Master acima da alçada** e um **segundo Master** com alçada para aprovar. O Operador (RN-CC11-01) espera `PERM`.

| ID        | Entrada                                                                | Esperado                                                                                                        | Evidência         | Dep.                 | Também                          |
| --------- | ---------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | ----------------- | -------------------- | ------------------------------- |
| QA-CC11-1 | Master acima da alçada pede abater boleto vencido                      | `202` com `aprovacaoId`; boleto sem mudança; evento `instrucao_pendente`; repetir a chave devolve o mesmo `202` | corpos; hist      | `MOCK+LIMITES`       | `APROV`, `RELÓGIO`              |
| QA-CC11-2 | Segundo Master com alçada aprova                                       | o Core reconfere e aplica; instrução `aplicada`                                                                 | corpo; hist; mock | `MOCK+LIMITES`       | `APROV`                         |
| QA-CC11-3 | O mesmo Master que pediu tenta aprovar                                 | recusado; tentativa registrada                                                                                  | corpo; trilha     | `MOCK+LIMITES`       | `APROV`                         |
| QA-CC11-4 | Boleto com instrução pendente; nova instrução                          | `409 instrucao_pendente`, "Este boleto já tem uma instrução aguardando aprovação."                              | corpo             | `MOCK+LIMITES`       | `APROV`                         |
| QA-CC11-5 | Reprovar a pendente                                                    | boleto intacto; evento `instrucao_reprovada`                                                                    | hist              | `MOCK+LIMITES`       | `APROV`                         |
| QA-CC11-6 | Pendente; mock envia baixa (M6) e o boleto fica `pago`; depois aprovar | item `falhou`; pagamento mantido; histórico "Instrução aprovada. Boleto indisponível para a ação."              | hist; razão       | `MOCK+RAZÃO+LIMITES` | `APROV`, `GATILHO`              |
| QA-CC11-7 | Aprovador sem `cobranca.gestao.aprovar`, ou fora da alçada             | `403 sem_permissao`                                                                                             | corpo; trilha     | `MOCK+LIMITES`       | `APROV` (sem permissão: `PERM`) |

### CC-12 · Registrar o envio por e-mail

| ID         | Entrada                                                                        | Esperado                                                            | Evidência     | Dep.   | Também          |
| ---------- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------- | ------------- | ------ | --------------- |
| QA-CC12-1  | Usuária só com Emissão emitiu 2 boletos nesta sessão; `POST IB/boletos/envios` | `200`, `enviados: 2`, eventos `enviado`                             | corpo; hist   | `MOCK` | `PERM`, `NOTIF` |
| QA-CC12-1m | (T-C2) Master emitiu 2 boletos; `POST IB/boletos/envios` com os 2              | `200`, `enviados: 2`, eventos `enviado` (sem a regra de sessão, D1) | corpo; hist   | `MOCK` | `NOTIF`         |
| QA-CC12-2  | A mesma usuária envia boleto de outra pessoa ou de outra sessão                | `403 sem_permissao`                                                 | corpo; trilha | `MOCK` | `PERM`          |
| QA-CC12-3  | Master; 2 abertos e 1 `recusado` (`MOCK-PAGADOR-IRREGULAR`)                    | `enviados: 2`                                                       | corpo; hist   | `MOCK` | `NOTIF`         |
| QA-CC12-4  | Id inventado e id de outra conta                                               | `404 boleto_inexistente`                                            | corpos        | `MOCK` |                 |
| QA-CC12-5  | Lista vazia; 121 ids                                                           | `400 entrada_invalida`                                              | corpos        | `MOCK` |                 |

### CC-13 · Baixa efetiva e liquidação

A baixa chega pelo mock (M6), que só **informa**; crédito, tarifa e `pago` são do Core (RN-M-03).

| ID        | Entrada                                                                                                             | Esperado                                                                                                                          | Evidência           | Dep.                 | Também                     |
| --------- | ------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ------------------- | -------------------- | -------------------------- |
| QA-CC13-1 | Boleto aberto esperado em `102333` (exemplo, pago em 25/01/2027); mock envia baixa de `102333` com id externo único | Atlas creditada em `102333`; conta interna debitada no mesmo valor; `pago`; evento `pago`; **nenhuma** linha de tarifa (T-C2, D6) | razão; hist         | `MOCK+RAZÃO`         | `RELÓGIO`, `GATILHO`       |
| QA-CC13-2 | Mock reenvia a mesma baixa (mesmo id externo)                                                                       | nenhum crédito novo, nenhum erro, nenhuma pendência                                                                               | razão; pend         | `MOCK+RAZÃO`         | `GATILHO`                  |
| QA-CC13-3 | Boleto prorrogado; mock envia baixa pela linha anterior                                                             | vale como pagamento, contra o valor da versão vigente                                                                             | razão; hist         | `MOCK+RAZÃO+LIMITES` | `GATILHO`                  |
| QA-CC13-4 | Mock envia baixa (M8) de boleto `em_registro` (mock em M3), de `recusado` e de nosso número inexistente             | sem crédito; pendência `baixa_sem_boleto` em cada um                                                                              | razão; pend         | `MOCK`               | `GATILHO`                  |
| QA-CC13-5 | Mock envia baixa com valor acima do inteiro seguro                                                                  | `422 saldo_invalido` e pendência; sem crédito                                                                                     | pend; razão         | `MOCK+RAZÃO`         | `GATILHO`                  |
| QA-CC13-6 | Falha injetada entre o crédito e o `pago`                                                                           | tudo ou nada                                                                                                                      | relatório da suíte  | `MOCK+RAZÃO`         | `BACK`                     |
| QA-CC13-7 | Tarifa de liquidação do parceiro acima do piso; liquidar                                                            | tarifa lançada = a do parceiro, em linha separada                                                                                 | razão               | `MOCK+RAZÃO`         | `CONTRATO` (q.8), `TARIFA` |
| QA-CC13-8 | Parceiro configura tarifa abaixo do piso                                                                            | recusado; tarifa vigente intacta (rota e código: pergunta 8)                                                                      | corpo; configuração | `MOCK`               | `CONTRATO` (q.8), `TARIFA` |
| QA-CC13-9 | Aceite: duas baixas simultâneas do mesmo boleto (TC-56/TC-57)                                                       | um crédito só; saldo bate                                                                                                         | relatório [PG]      | `MOCK+RAZÃO`         | `BACK`                     |

### CC-14 · Pagamentos fora do esperado e pendências

| ID        | Entrada (mock M8)                                                                            | Esperado                                                                                   | Evidência         | Dep.         | Também               |
| --------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ----------------- | ------------ | -------------------- |
| QA-CC14-1 | Esperado `102333`, mock envia `100000`                                                       | crédito de `100000`; `valor_divergente` com os dois valores; evento `pagamento_divergente` | razão; pend; hist | `MOCK+RAZÃO` | `RELÓGIO`, `GATILHO` |
| QA-CC14-2 | Boleto `pago`; mock envia outra baixa com outro id externo                                   | sem crédito; `pagamento_duplicado`                                                         | razão; pend       | `MOCK+RAZÃO` | `GATILHO`            |
| QA-CC14-3 | Boleto cancelado; mock envia baixa                                                           | crédito; continua `cancelado`; `pago_apos_baixa`                                           | razão; pend; hist | `MOCK+RAZÃO` | `GATILHO`            |
| QA-CC14-4 | Mock envia baixa de nosso número inexistente                                                 | sem crédito; `baixa_sem_boleto`                                                            | pend              | `MOCK`       | `GATILHO`            |
| QA-CC14-5 | Resolver a pendência do QA-CC14-4 duas vezes (`POST ADM/cobranca/pendencias/{id}/resolucao`) | segunda: `409 pendencia_resolvida`; nenhuma movimentação                                   | corpos; razão     | `MOCK`       | `GATILHO`            |
| QA-CC14-6 | `GET ADM/cobranca/pendencias` sem `X-Motivo`; e com token do IB                              | `400 entrada_invalida` (T-C2, D7); `401` ou `403`                                          | corpos            | `MOCK`       |                      |
| QA-CC14-7 | Resolver pendência de id inventado                                                           | `404 pendencia_inexistente`                                                                | corpo             | `MOCK`       |                      |

### CC-15 · Conciliação diária

A lista "da Núclea" vem do mock (M9). Disparar a tarefa no teste: pergunta 1.

| ID        | Entrada                                                                                                                   | Esperado                                                                                                                                        | Evidência         | Dep.         | Também                                     |
| --------- | ------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ----------------- | ------------ | ------------------------------------------ |
| QA-CC15-1 | Lista do mock igual ao lado interno, com boletos pagos e créditos                                                         | nenhuma pendência nova                                                                                                                          | pend              | `MOCK+RAZÃO` | `GATILHO`                                  |
| QA-CC15-2 | Boleto `pago` sem operação de compensação, ou operação sem boleto                                                         | pendência `conciliacao` descrevendo a diferença; saldo e boleto intactos                                                                        | pend; razão; hist | `MOCK+RAZÃO` | `GATILHO`, `BACK` (preparar a divergência) |
| QA-CC15-3 | Mock lista baixa de boleto que o Core mantém `aberto`                                                                     | pendência `conciliacao`; nada muda (P163 cenário 12)                                                                                            | pend; hist        | `MOCK`       | `GATILHO`                                  |
| QA-CC15-4 | Segunda instância da tarefa enquanto a primeira roda                                                                      | a segunda não executa                                                                                                                           | relatório [PG]    | `MOCK`       | `BACK`                                     |
| QA-CC15-5 | (T-C2) Rodar a tarefa de novo com a diferença do QA-CC15-3 ainda aberta; depois resolver a pendência e rodar mais uma vez | nenhuma pendência duplicada enquanto a primeira está aberta; resolvida, a mesma diferença abre uma nova (SDD-07 CB-49a; pergunta 10 respondida) | pend              | `MOCK`       | `GATILHO`                                  |

### CC-16 · Simular pagamento (só demonstração)

| ID        | Entrada                                                                     | Esperado                                                                                                   | Evidência          | Dep.         | Também         |
| --------- | --------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | ------------------ | ------------ | -------------- |
| QA-CC16-1 | `demo`; boleto aberto; `POST IB/boletos/{id}/simulacao-pagamento` sem valor | liquida pelo valor atual do dia, igual ao QA-CC13-1                                                        | corpo; razão; hist | `MOCK+RAZÃO` | `DEMO`         |
| QA-CC16-2 | Ambiente que não é `demo`; a mesma rota e `ADM/boletos/{id}/compensar`      | `404 nao_encontrado` (TC-58); sem efeito                                                                   | corpos; razão      | `MOCK`       |                |
| QA-CC16-3 | `demo`; boleto `em_registro` (mock em M3)                                   | `422 acao_indisponivel`, "A ação só pode ser feita em boletos em aberto."; sem baixa, pendência ou crédito | corpo; pend; razão | `MOCK`       | `DEMO`         |
| QA-CC16-4 | `demo`; boleto `pago`                                                       | `200` com o boleto como está; nenhum crédito novo                                                          | corpo; razão       | `MOCK+RAZÃO` | `DEMO`         |
| QA-CC16-5 | `demo`; usuário sem permissão                                               | `403 sem_permissao`                                                                                        | corpo; trilha      | `MOCK`       | `DEMO`, `PERM` |

### CC-17 · Link de pagamento (com C3-06 a C3-08)

| ID         | Entrada                                                                                     | Esperado                                                                                          | Evidência                 | Dep.         | Também    |
| ---------- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | ------------------------- | ------------ | --------- |
| QA-CC17-1  | Master da Atlas; `POST IB/links` "Mensalidade de janeiro", `40000`, validade futura, boleto | `201`, link ativo, id aleatório                                                                   | corpo                     | `MOCK`       |           |
| QA-CC17-2  | Link ativo; `POST PUB/cobrancas` com nome, documento e e-mail fictícios                     | `201`, um boleto simples do cedente do link; o pagador **não** aparece em `GET IB/pagadores`      | corpo; `GET IB/pagadores` | `MOCK`       |           |
| QA-CC17-3a | Link desativado; gerar cobrança                                                             | `404 link_inexistente`                                                                            | corpo                     | `MOCK`       |           |
| QA-CC17-3b | Link vencido; gerar cobrança                                                                | `422 link_indisponivel`, "Este link não aceita mais pagamentos."                                  | corpo                     | `MOCK`       | `RELÓGIO` |
| QA-CC17-3c | Link pago; gerar cobrança                                                                   | `422 link_indisponivel`                                                                           | corpo                     | `MOCK+RAZÃO` | `GATILHO` |
| QA-CC17-4  | Criar link com meio `cartao` (e `pix`)                                                      | `422 meio_indisponivel`, "Este meio de pagamento não está disponível."                            | corpos                    | `MOCK`       |           |
| QA-CC17-5  | Validade no passado                                                                         | `422 validade_invalida`                                                                           | corpo                     | `MOCK`       |           |
| QA-CC17-6  | Link de valor aberto; pagador informa `50`                                                  | `422 valor_invalido`                                                                              | corpo                     | `MOCK`       |           |
| QA-CC17-7  | Dois boletos do mesmo link; mock envia baixa de um                                          | link `pago`; o outro recebe baixa operacional (ator `sistema`)                                    | hist; corpo do link       | `MOCK+RAZÃO` | `GATILHO` |
| QA-CC17-8  | `GET PUB` com link de `cometa-teste` e com id inventado                                     | `404 link_inexistente`, corpos idênticos                                                          | corpos                    | `MOCK`       |           |
| QA-CC17-9  | Repetir a geração com a mesma chave; e a mesma chave com outro pagador                      | mesma cobrança; `409 chave_em_uso`                                                                | corpos                    | `MOCK`       |           |
| QA-C3-06   | Link ativo com um boleto aberto; `PATCH IB/links/{id}/desativacao` duas vezes               | link desativado; boleto continua aberto; a segunda devolve como está                              | corpos; hist              | `MOCK`       |           |
| QA-C3-07   | Usuário só com visualizar; `POST IB/links`                                                  | `403 sem_permissao`; tentativa registrada                                                         | corpo; trilha             | `MOCK`       | `PERM`    |
| QA-C3-08   | Link ativo; `GET PUB`                                                                       | só descrição, valor, validade, meios, situação e nome do cedente; sem conta nem documento (TC-65) | corpo (chaves)            | `MOCK`       |           |

### CC-18 · Isolamento, permissão e auditoria

| ID        | Entrada                                                                                    | Esperado                                              | Evidência                                       | Dep.   | Também |
| --------- | ------------------------------------------------------------------------------------------ | ----------------------------------------------------- | ----------------------------------------------- | ------ | ------ |
| QA-CC18-1 | Master emite e cancela                                                                     | eventos com ator, data e canal                        | hist                                            | `MOCK` |        |
| QA-CC18-2 | Usuário sem a permissão da ação força a chamada                                            | `403 sem_permissao`; tentativa registrada             | corpo; trilha                                   | `MOCK` | `PERM` |
| QA-CC18-3 | Boleto, pagador, cedente e link de `aurora-teste` pedidos por `cometa-teste` (TC-67)       | `404` em todos, idêntico ao de id inventado           | corpos                                          | `MOCK` |        |
| QA-CC18-4 | `GET ADM/boletos` sem `X-Motivo`                                                           | `400 entrada_invalida` (T-C2, D7); com motivo, `200`  | corpos                                          | `MOCK` |        |
| QA-CC18-5 | Emissão com pagador; buscar o documento em trilha, log técnico e resposta guardada (TC-68) | não aparece em claro; na resposta guardada, mascarado | respostas da API; relatório da suíte para o log | `MOCK` | `BACK` |
| QA-CC18-6 | Produto `cobranca` desligado na configuração do parceiro; qualquer rota `IB`               | `403 produto_indisponivel`                            | corpos                                          | `MOCK` |        |

### CC-19 · Integração real com a Núclea (pendente)

Os critérios 1 a 3 de CC-19 **não rodam com o mock**: só valem contra a homologação da Núclea, depois de liberada (critério de troca do P163, seção 7: os cenários 1 a 13 do P163, aqui QA-CC05-1a a QA-CC15-3, repetidos contra a homologação).

| ID        | Entrada                                                     | Esperado                                                                  | Evidência                       | Dep.                | Também                      |
| --------- | ----------------------------------------------------------- | ------------------------------------------------------------------------- | ------------------------------- | ------------------- | --------------------------- |
| QA-CC19-1 | Homologação da Núclea; registro real                        | só então `aberto`                                                         | hist                            | não roda com o mock | homologação Núclea          |
| QA-CC19-2 | Recusa com código real                                      | `recusado` com motivo traduzido (A-05, "verificar")                       | hist                            | não roda com o mock | homologação Núclea          |
| QA-CC19-3 | Baixa real                                                  | liquidação sem mudar o contrato; conciliação com a lista real             | razão; pend                     | não roda com o mock | homologação Núclea, `RAZÃO` |
| QA-CC19-4 | Sem acesso à Núclea; alguém tenta ligar a registradora real | continua a do mock ou a simulada                                          | configuração ativa (pergunta 6) | `MOCK`              | `BACK`                      |
| QA-M-14   | P163 cenário 14: ligar o mock fora de teste ou demonstração | o Core recusa subir com ele (RN-M-01; regra de ambiente: P163 pergunta C) | relatório de subida             | `MOCK`              | `BACK`, `DECISÃO` (P163 C)  |
| QA-M-15   | P163 cenário 15: emissão; examinar log e arquivos do mock   | documento do pagador não aparece em claro                                 | relatório                       | `MOCK`              | `BACK`                      |

---

## 2. Cenários do complemento (P167)

### CX-01 · Carga CNAB (remessa)

Nenhum cenário roda antes do SDD de arquivos (A-18): **todos `ARQ`** e `CONTRATO` (rota proposta só em texto). Layout decidido (T-C2, D15): **só CNAB 240** da Febraban; o 400 fica de fora e não tem cenário; versão aceita pelo banco: verificar. Vencimento em dia não útil na remessa: aceito e prorrogado, como na emissão (D14). Os boletos gerados vão ao mock como os de CC-03. O mock **não simula CNAB** (P163 seção 3).

| ID        | Entrada                                       | Esperado                                                                      | Evidência     | Dep.   | Também                                  |
| --------- | --------------------------------------------- | ----------------------------------------------------------------------------- | ------------- | ------ | --------------------------------------- |
| QA-CX01-1 | Remessa 240 com 30 registros válidos da Atlas | 30 lidos, 30 aceitos, 30 boletos `em_registro` pela função de CC-03           | corpo; lista  | `MOCK` | `ARQ`, `CONTRATO`                       |
| QA-CX01-2 | 30 registros, 3 com valor menor que `100`     | 27 aceitos; 3 rejeitados com ocorrência e motivo; nenhum número gasto pelos 3 | corpo; lista  | `MOCK` | `ARQ`, `CONTRATO`                       |
| QA-CX01-3 | Trailer com soma diferente                    | arquivo recusado inteiro; nenhum boleto                                       | corpo; lista  | `MOCK` | `ARQ`, `CONTRATO`                       |
| QA-CX01-4 | Arquivo `.pdf`                                | recusado como tipo não aceito, sem ler o conteúdo                             | corpo         | `MOCK` | `ARQ`, `CONTRATO`                       |
| QA-CX01-5 | Reenviar o arquivo do QA-CX01-1               | nenhum boleto novo, nenhum número gasto; aponta o processamento anterior      | corpo; lista  | `MOCK` | `ARQ`, `CONTRATO`, `DECISÃO` (P167 q.3) |
| QA-CX01-6 | Cedente de outra conta; cedente desativado    | `404` igual a id inventado; `422 cedente_inativo`; nada gravado               | corpos        | `MOCK` | `ARQ`, `CONTRATO`                       |
| QA-CX01-7 | Usuário só com visualizar envia remessa       | `403 sem_permissao`; tentativa registrada                                     | corpo; trilha | `MOCK` | `ARQ`, `PERM`                           |
| QA-CX01-8 | Linhas de 241 posições                        | estrutura inválida, indicando a linha                                         | corpo         | `MOCK` | `ARQ`, `CONTRATO`                       |
| QA-CX01-9 | Conta bloqueada ou encerrada                  | `conta_indisponivel`; nada gravado                                            | corpo         | `MOCK` | `ARQ`, `CONTA`                          |

### CX-02 · Retorno CNAB

| ID        | Entrada                                      | Esperado                                                                   | Evidência | Dep.         | Também                      |
| --------- | -------------------------------------------- | -------------------------------------------------------------------------- | --------- | ------------ | --------------------------- |
| QA-CX02-1 | Carga do QA-CX01-2; baixar o retorno         | 30 linhas: 27 de registro aceito, 3 de rejeição com ocorrência e motivo    | arquivo   | `MOCK`       | `ARQ`, `CONTRATO`           |
| QA-CX02-2 | Dois boletos liquidados no dia (mock M6)     | uma linha de liquidação por boleto, valor em centavos, sequencial seguinte | arquivo   | `MOCK+RAZÃO` | `ARQ`, `GATILHO`            |
| QA-CX02-3 | Dia sem movimento                            | lista vazia; sequencial não avança                                         | corpo     | `MOCK`       | `ARQ`, `CONTRATO`           |
| QA-CX02-4 | Período acima do limite, ou datas invertidas | `400 entrada_invalida` (limite: P167 pergunta 3)                           | corpo     | `MOCK`       | `ARQ`, `DECISÃO` (P167 q.3) |
| QA-CX02-5 | Cedente de outra conta                       | `404`, igual a id inventado                                                | corpo     | `MOCK`       | `ARQ`                       |
| QA-CX02-6 | Usuário sem visualizar em Gestão             | `403 sem_permissao`                                                        | corpo     | `MOCK`       | `ARQ`, `PERM`               |
| QA-CX02-7 | Baixa repetida (QA-CC13-2); baixar o retorno | uma só linha de liquidação                                                 | arquivo   | `MOCK+RAZÃO` | `ARQ`, `GATILHO`            |

### CX-03 · Perfis de cobrança

Rota e códigos não existem em nenhuma fonte (P167: "nomes ilustrativos"): todos `CONTRATO`.

| ID         | Entrada                                                                         | Esperado                                                      | Evidência     | Dep.   | Também                           |
| ---------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------- | ------------- | ------ | -------------------------------- |
| QA-CX03-1  | Cedente sem perfil; criar padrão (juros 1%, multa 2%, desconto 5%) com vigência | `201`, perfil padrão com vigência                             | corpo         | `MOCK` | `CONTRATO`                       |
| QA-CX03-2  | Perfil vigente; emitir sem encargos                                             | boleto com os encargos do perfil e o perfil aplicado guardado | corpo; hist   | `MOCK` | `CONTRATO`                       |
| QA-CX03-3  | Perfil vigente; emitir com multa 1%                                             | multa 1%; juros e desconto do perfil                          | corpo         | `MOCK` | `CONTRATO`                       |
| QA-CX03-4  | Boleto com perfil A; criar B como padrão a partir de amanhã; emitir depois      | o antigo mantém A; o novo usa B                               | corpos        | `MOCK` | `CONTRATO`, `RELÓGIO`            |
| QA-CX03-5  | Multa 3%, juros 1,5% a.m. ou valor negativo                                     | `422` de parâmetro, apontando o campo; nada gravado           | corpos        | `MOCK` | `CONTRATO`, `DECISÃO` (P167 q.5) |
| QA-CX03-6  | Fim antes do início; padrão sobreposto                                          | `422` de vigência; nada gravado                               | corpos        | `MOCK` | `CONTRATO`                       |
| QA-CX03-7  | Cedente desativado; cedente de outra conta                                      | `422 cedente_inativo`; `404 cedente_inexistente`              | corpos        | `MOCK` | `CONTRATO`                       |
| QA-CX03-8  | Usuário só com visualizar altera                                                | `403 sem_permissao`; tentativa registrada                     | corpo; trilha | `MOCK` | `CONTRATO`, `PERM`               |
| QA-CX03-9  | Alterar multa de 2% para 1%; ler a trilha                                       | ator, data, antes e depois                                    | trilha        | `MOCK` | `CONTRATO`                       |
| QA-CX03-10 | Cedente sem perfil; emitir sem encargos                                         | boleto sem encargos, sem erro                                 | corpo         | `MOCK` | `CONTRATO`                       |

### CX-04 · Régua de comunicação

Todos dependem da apuração diária disparada no teste e da porta de notificações: `GATILHO`, `NOTIF`, `CONTRATO`.

| ID         | Entrada                                                                         | Esperado                                                         | Evidência                    | Dep.         | Também                                    |
| ---------- | ------------------------------------------------------------------------------- | ---------------------------------------------------------------- | ---------------------------- | ------------ | ----------------------------------------- |
| QA-CX04-1  | Régua D−3 e D+2; boleto vencendo em 15/01/2027; apuração em 12/01/2027          | um pedido de envio; evento "enviado" com data, canal e resultado | hist; notificações simuladas | `MOCK`       | `GATILHO`, `NOTIF`, `CONTRATO`, `RELÓGIO` |
| QA-CX04-2  | Passos D−3 caindo em segunda, sexta e sábado                                    | o do sábado vai na segunda seguinte; os outros na própria data   | hist                         | `MOCK`       | `GATILHO`, `NOTIF`, `RELÓGIO`             |
| QA-CX04-3  | Boleto pago; apuração do passo D+2                                              | sem envio; "Interrompido: boleto pago"                           | hist                         | `MOCK+RAZÃO` | `GATILHO`, `NOTIF`, `RELÓGIO`             |
| QA-CX04-4  | Apuração duas vezes no mesmo dia                                                | um envio só                                                      | hist                         | `MOCK`       | `GATILHO`, `NOTIF`                        |
| QA-CX04-5  | Pagadora com marca "não receber"                                                | sem envio; "Ignorado" com o motivo                               | hist                         | `MOCK`       | `GATILHO`, `NOTIF`, `DECISÃO` (P167 q.9)  |
| QA-CX04-6  | Modelo sem aviso de descadastramento                                            | `422` apontando o campo                                          | corpo                        | `MOCK`       | `CONTRATO`                                |
| QA-CX04-7  | Dois D+2; deslocamento fora do permitido                                        | `422` de passo inválido                                          | corpo                        | `MOCK`       | `CONTRATO`, `DECISÃO` (P167 q.8)          |
| QA-CX04-8  | Boleto `recusado` (`MOCK-PAGADOR-IRREGULAR`), `em_registro` (M3) ou `cancelado` | nenhum lembrete, sem erro                                        | hist                         | `MOCK`       | `GATILHO`, `NOTIF`                        |
| QA-CX04-9  | Usuário só com visualizar cria régua                                            | `403 sem_permissao`                                              | corpo; trilha                | `MOCK`       | `PERM`, `CONTRATO`                        |
| QA-CX04-10 | Régua de outra conta                                                            | `404`, igual a id inventado                                      | corpo                        | `MOCK`       | `CONTRATO`                                |
| QA-CX04-11 | Régua desativada; ou conta sem boleto aberto                                    | nenhum envio, sem erro                                           | hist                         | `MOCK`       | `GATILHO`, `NOTIF`                        |

### CX-05 · Troca de cedente "no envio" (antes do pagamento)

| ID        | Entrada                                                                      | Esperado                                                                          | Evidência         | Dep.                 | Também                                 |
| --------- | ---------------------------------------------------------------------------- | --------------------------------------------------------------------------------- | ----------------- | -------------------- | -------------------------------------- |
| QA-CX05-1 | Boleto aberto `125000` em "Faturamento principal"; trocar para "Loja filial" | versão nova; nosso número novo no destino; antigo guardado; histórico com os dois | corpo; hist; mock | `MOCK+LIMITES`       | `DECISÃO` (P156 q.8)                   |
| QA-CX05-2 | Mock envia baixa pela linha antiga                                           | vale como pagamento, contra a versão vigente                                      | razão; hist       | `MOCK+RAZÃO+LIMITES` | `GATILHO`                              |
| QA-CX05-3 | Repetir com o mesmo `solicitacaoId`                                          | mesmo resultado; nenhum número novo                                               | corpos            | `MOCK+LIMITES`       |                                        |
| QA-CX05-4 | Destino = origem                                                             | `200`; sem versão nova (= QA-C3-05)                                               | corpo             | `MOCK+LIMITES`       |                                        |
| QA-CX05-5 | Destino desativado; destino de outra conta                                   | `422 cedente_inativo`; `404 cedente_inexistente`                                  | corpos            | `MOCK+LIMITES`       |                                        |
| QA-CX05-6 | Boleto `pago`, `cancelado`, `recusado`, `em_registro` ou protestado          | `422 acao_indisponivel`                                                           | corpos            | `MOCK+LIMITES`       | (pago: `RAZÃO`; protestado: `RELÓGIO`) |
| QA-CX05-7 | Mock em M4 (motivo de teste)                                                 | volta à versão anterior; `instrucao_falhou` com motivo                            | hist              | `MOCK+LIMITES`       |                                        |
| QA-CX05-8 | Troca pendente; o mesmo Master tenta aprovar                                 | recusado; tentativa registrada                                                    | corpo; trilha     | `MOCK+LIMITES`       | `APROV`                                |
| QA-CX05-9 | Usuário só com Emissão troca                                                 | `403 sem_permissao`                                                               | corpo; trilha     | `MOCK`               | `PERM`                                 |

### CX-06 · Troca de cedente "no recebimento"

**Não executável.** Os 5 critérios de CX-06 são condicionais à P167 pergunta 1 e não têm contrato. Ficam registrados só como lista, sem resposta esperada fechada: QA-CX06-1 (reatribuir boleto `pago`, sem mudar crédito, valor pago e tarifa; `MOCK+RAZÃO`), QA-CX06-2 (estado errado, `422 acao_indisponivel`; `MOCK`), QA-CX06-3 (outra conta, `404`; `MOCK`), QA-CX06-4 (tentar mudar dinheiro, recusado; `MOCK+RAZÃO`), QA-CX06-5 (sem permissão ou alçada, `403`; `MOCK+LIMITES`, `PERM`). Se a resposta for "trocar quem recebe o crédito", todos passam a `MOCK+RAZÃO` e voltam ao arquiteto.

**C3-11** (CC-12): o P167 diz "nada a acrescentar"; sem cenário novo.

---

## 3. Resumo: o que roda só com o mock

**Rodam já com `MOCK` e Master, sem outra marca** (primeira leva do QA, assim que CC-01 a CC-05 e o mock existirem): QA-CC01-1 a 4 e 6; QA-CC02-1 a 4 e 6; QA-CC03-1 a 7 e 9 (o 4 entrou com a D14, T-C2), QA-C3-01; QA-CC04-1 a 4; QA-CC05-1a; QA-CC06-4 e 5; QA-CC07-5 a 8, QA-C3-03; QA-CC08-1, 3 a 5 e 7; QA-CC12-4 e 5; QA-CC14-6 e 7; QA-CC16-2; QA-CC17-1, 2, 3a, 4 a 6, 8, 9, QA-C3-06, QA-C3-08; QA-CC18-1, 3, 4 e 6.

**Esperam o tarifário** (`TARIFA`, D6; fora das ondas 1 e 2; T-C2): QA-CC05-1b, a parte de tarifa do QA-CC05-4b, QA-CC13-7 e QA-CC13-8.

**Fora do aceite desta fase** (`PERM`, D1; T-C2): todo cenário com a marca `PERM`; QA-CC12-1 é coberto pelo QA-CC12-1m.

**Esperam o razão** (`RAZÃO`): o aceite do registro (QA-CC05-4b, sem a tarifa), liquidação e tudo que nasce de um boleto `pago` (CC-13, QA-CC14-1 a 3, CC-15 1 e 2, QA-CC16-1 e 4, QA-CC17-3c e 7, QA-CC08-2, QA-CC10-4, QA-CC11-6, QA-CX02-2 e 7, QA-CX04-3, QA-CX05-2).

**Esperam limites e alçadas** (`LIMITES`): QA-C3-02 (limite do parceiro) e toda instrução que não é cancelar: CC-09, CC-10, CC-11, CX-05, QA-CC05-6, QA-CC07-2, QA-CC13-3.

**Esperam outra coisa:** `RELÓGIO`/`GATILHO` (pergunta 1) travam CC-06, os vencidos, a baixa pelo mock, conciliação e régua; `PERM` (D3) trava todo cenário de usuário parcial; `ARQ` trava CX-01 e CX-02; `CONTRATO` trava CX-03, CX-04 e a tarifa (QA-CC13-7 e 8); CC-19 1 a 3 e CX-06 não rodam nesta fase.

**Mapa P163 → QA:** cenário 1 → QA-CC05-1a/1b; 2 → QA-CC05-2; 3 → QA-CC05-4b; 4 → QA-CC05-4; 5 → QA-CC05-5; 6 → QA-CC05-6; 7 → QA-CC13-1; 8 → QA-CC13-2; 9 → QA-CC13-3; 10 → QA-CC14-1 a 4; 11 → QA-CC08-1 e 8; 12 → QA-CC15-3; 13 → QA-CC15-1; 14 → QA-M-14; 15 → QA-M-15.

**Decididas depois da primeira versão (T-C2):** P156 pergunta 4 (dia não útil: aceita e prorroga, D14; QA-CC03-4, QA-CC03-4b, QA-CC09-2, CX-01); P167 pergunta 2 (só CNAB 240, D15); pergunta 10 deste arquivo (pendência única, respondida pelo arquiteto; QA-CC15-5).

**Respostas esperadas que mudam com decisão pendente do Tide** (já marcadas `DECISÃO`): P156 pergunta 5 (base de juros: QA-CC06-3), 7 (recusado guardado: QA-CC05-2, QA-CC07-3), 8 (nosso número na troca: QA-CX05-1); P167 perguntas 1, 3, 5, 8 e 9.

## 4. Perguntas ao Tide (cada uma com recomendação)

**1. Gatilhos de teste.** Para o QA usar só as APIs, ele precisa fixar a data contábil, disparar o registrador, a conciliação e a apuração da régua, e comandar o mock (modo M2 a M5 e M10, enviar baixa M6/M8, lista M9). Nenhuma fonte define a forma (P163 pergunta B; SDD-07 só cita `recusarSe(pedido)`). _Recomendo_ rotas de teste sob `/core/v1/teste/...`, ligadas só com `CORE_AMBIENTE` de demonstração ou teste (mesma trava de CB-48, 404 fora dela), com contrato em `packages/contratos` feito pelo arquiteto em cartão próprio; nunca em produção. _Situação (T-C2):_ segue aberta. Nos testes do backend, o comando é a função injetada e o relógio do repositório (SDD-07 4.6, resposta B); se as rotas forem aceitas, o relógio de teste pela API só liga em `demo` (decisão técnica do orquestrador, 23/12, reversível).

**2. Catálogo de códigos de teste do mock.** O P163 nomeia só `MOCK-PAGADOR-IRREGULAR`; recusa de alteração, de baixa operacional e de protesto não têm código. _Recomendo_ um catálogo fechado com prefixo `MOCK-`, escrito pelo PO de cobrança com o arquiteto antes do cartão do mock; até lá os cenários usam "motivo de teste" e não inventam código.

**3. Permissões na sprint 1 (D3, só Master).** 19 cenários (e o condicional QA-CX06-5) dependem de usuário parcial (`PERM`) e o mapeamento dos poderes do Master (`consultar`, `movimentar`, `aprovar`, `gerir_acessos`) para as permissões de cobrança (Emissão, Gestão visualizar, incluir, aprovar) não está escrito. _Recomendo_ Master = todas as permissões de cobrança; os cenários `PERM` ficam fora do aceite da sprint 1 e entram quando as permissões detalhadas forem liberadas. _Situação (T-C2):_ coberta pela D1 do mapa (decisão 26/3 do Tide): é o que vale nesta fase; o mapeamento fino dos poderes fica para as permissões detalhadas.

**4. Simular pagamento de boleto cancelado.** C3-10 (P167) espera `422 acao_indisponivel`; a rota `ADM/boletos/{id}/compensar` do SDD-07 lista `409 boleto_cancelado`. _Recomendo_ `422 acao_indisponivel` em `IB/.../simulacao-pagamento` (regra de CC-16) e manter `409` só na rota `ADM` de hoje, por compatibilidade (TC-73).

**5. Códigos de erro de valor.** C3-02 diz "erro de valor" sem código; TC-04 usa `400 entrada_invalida` acima do teto; o limite do parceiro em transferência usa `valor_acima_do_limite` (`efeitos.ts`). Também QA-CC03-6: 121 boletos é `422 serie_invalida` (CC-03) ou `400 entrada_invalida` (TC-11)? _Recomendo_ `400 entrada_invalida` para teto fixo e tamanho de lista (validação de schema) e `422 valor_acima_do_limite` para o limite do parceiro, igual à transferência; registrar no SDD-07.

**6. Evidência fora da API.** Reprocesso após queda, falha no meio da transação, concorrência [PG], log técnico e trilha não se veem pela API (`BACK`). _Recomendo_ que esses fiquem na suíte do backend (TC-19, TC-26, TC-56, TC-57, TC-68, TC-69, TC-71) e o QA anexe o relatório como evidência; a trilha de tentativa negada passa a ser lida por rota `ADM` com `X-Motivo`, se o SDD-10 a tiver.

**7. Recusa do mock em baixa operacional e em protesto.** O P163 (cenário 11) diz que, recusada a baixa operacional, o boleto continua `aberto`; CC-08 e CC-10 não dizem se a resposta espera a registradora. _Recomendo_ o mesmo modelo de RN-CC05-07: a instrução só vale com o aceite, e a recusa gera `instrucao_falhou` com o motivo; registrar em CC-08, CC-10 e SDD-07.

**8. Configuração da tarifa de cobrança (CC-13 critérios 7 e 8).** Rota, código de erro e valor do piso não estão escritos (P156 pergunta 10). _Recomendo_ que a tarifa por serviço fique na configuração versionada do parceiro que já existe (P148), com a recusa abaixo do piso como validação dela; nome do erro definido no contrato, não aqui.

**9. Massa de cobrança.** Cenários `MASSA` pedem cedente com nosso número esgotado, feriado incluído depois da emissão e pagadora PF. _Recomendo_ estender a semente de QA (P149) com a massa fictícia de cobrança, carregada sem aprovador em `homologacao-qa` (D6). _Situação (T-C2):_ a massa está desenhada na MASSA 5.1 (COB-M1 e COB-M2, contas próprias de cobrança). Seguem abertos com o Tide: o documento dos pagadores (Q-C3 do mapa) e a convivência com o plano do QA independente (MASSA 9, P8).

**10. Conciliação sem pendência duplicada** (P156 pergunta 14, endereçada ao arquiteto). _Recomendo_ chave única de pendência aberta por (tipo `conciliacao`, boleto ou operação, natureza da diferença), e a tarefa não abre outra enquanto a anterior estiver aberta; registrar no SDD-07 em cartão próprio (este cartão só pode mudar este arquivo). _Situação (T-C2):_ **respondida pelo arquiteto** e registrada no SDD-07 (3.13, CB-49a, D7-21); QA-CC15-5 já espera essa regra.

---

_Fim. Planejado, não liberado para implementação. Nenhum código, contrato, tela, cartão ou dado real foi criado ou alterado._
