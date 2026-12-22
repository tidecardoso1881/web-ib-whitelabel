# SDD-03 · Contas e extrato

**Situação:** proposta do arquiteto, para os devs de backend · **Data:** 18/12/2026 · **Cartão:** P47-SDD-03 · **Depende de:** SDD-00 (fundação) · **Usa de:** SDD-01 (parceiro, empresa, pessoa, vínculo) e SDD-02 (`pode()`) · **Alimenta:** SDD-04 (transferências e agendamentos), SDD-05 (Pix), SDD de cobrança.

Este documento diz **o que é uma conta no core e como o cliente vê o dinheiro dela**: situação da conta, saldo, saldo bloqueado e disponível, lançamentos, extrato com filtros e paginação, tarifário e cobrança de tarifas, e a visão de várias contas da mesma pessoa dentro do parceiro. Tudo o que a fundação já define (centavos, lançamento imutável, partidas dobradas, idempotência, trava de conta, formato de erro, trilha, OpenAPI) **vale aqui e não é repetido**; este SDD cita a seção do SDD-00 quando usa.

## Fontes e precedência

Segue a ordem do `LEIA-ME.md` dos anexos: decisões do Tide no handoff e no E14/E15, depois a matriz, depois as ADRs. Onde a ADR-001 diverge do E14, vale o E14 (já anotado no SDD-00).

| Fonte                                                                                     | O que vale dela aqui                                                                                                                                                                                                                                            |
| ----------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tide, 18/12 (`LEIA-ME.md`)                                                                | Core em Node com TypeScript; um BFF só para IB web e app (o atributo de canal é `X-Canal`, SDD-00 2.1)                                                                                                                                                          |
| E14, RN-31 e resposta b de 18/12                                                          | Transacional › Extrato: **só Visualizar**; Conta › Tarifas: **só Visualizar**                                                                                                                                                                                   |
| E14, RN-33 e conversa da H14.12                                                           | Com Visualizar a pessoa "vê saldo, extrato e consultas, mas não executa"                                                                                                                                                                                        |
| E14, RN-40 e Q14.15 [aberto]                                                              | Multicontas fica fora da matriz: **só Master** até a Q14.15 responder                                                                                                                                                                                           |
| E14, RN-41 e Q14.14 [aberto]                                                              | Saldo no topo e nos cartões segue a Q14.14; até lá vale a D-08 do SDD-00                                                                                                                                                                                        |
| E14, Q14.5                                                                                | Identidade única por CPF; a pessoa vê **só as contas do parceiro do domínio**                                                                                                                                                                                   |
| E14, Q14.6 (c, d) e RN-27                                                                 | Sinergia com acesso total, **motivo obrigatório** e trilha em toda leitura de dado de cliente                                                                                                                                                                   |
| E14, Q14.11                                                                               | Empresa suspensa: bloqueio depois do login; dado continua guardado e visível só na retaguarda                                                                                                                                                                   |
| E14, RN-05 e RN-25                                                                        | Nada de um parceiro aparece para outro; registros não se editam nem se apagam                                                                                                                                                                                   |
| Handoff, X2, X3, X4, X9                                                                   | Contas abertas pelo Onboarding da retaguarda; Gestão de contas com coluna Parceiro; **Tarifário dentro de Gestão de contas**; workflow de aprovação                                                                                                             |
| Handoff 4.4, passo 7 [proposta] e passo 6 do Onboarding                                   | Mudança de tarifa passa pelo workflow (X9); a conta nova recebe o perfil de tarifa padrão do parceiro, **na versão vigente na abertura** (Ajuste 07)                                                                                                            |
| ADR-001, 4.3 (multicontas)                                                                | O consolidado lê os vínculos da pessoa no mesmo parceiro e mostra **só as contas em que ela pode visualizar extrato**; o `usuario` sai do contrato                                                                                                              |
| Matriz de permissões, 5.3, 5.8 e 6                                                        | Extrato: `lancamentos.listar`, `lancamentos.saldo`, comprovante; Tarifas: `tarifas.obter`, sem ação nem exportar                                                                                                                                                |
| SDD-00                                                                                    | Tudo de base: P1 a P8, R-01 a R-23, roteiro 6.1, idempotência 6.2, erros 7, trilha 9, etapas F0 a F6                                                                                                                                                            |
| Tide, Ajuste 08 de 19/12 (E19/H19.3)                                                      | Escrow v1: só a **abertura**, com um modelo fixo de condição única, administrada pela Sinergia na retaguarda (C-47 a C-54; P108-PO-AJUSTE-08-ESCROW-ABERTURA)                                                                                                   |
| Tide, Ajuste 09 de 20/12 (E19/H19.3)                                                      | Escrow v1: o dinheiro recebido fica **retido** e sai **uma única vez** para o beneficiário registrado, depois da condição confirmada (C-55 a C-63; P109-PO-AJUSTE-09-ESCROW-LIBERACAO)                                                                          |
| Tide, Ajuste 10 de 20/12 (E19/H19.3)                                                      | Escrow v1: prazo vencido sem confirmação ou contestação **vão para análise manual** na retaguarda da Sinergia, sem pagamento nem devolução automática (C-64 a C-70; P110-PO-AJUSTE-10-ESCROW-VENCIMENTO)                                                        |
| Tide, decisão de 20/12 (pedido 10, D3-24)                                                 | Escrow v1: destino do dinheiro depois da análise: só **A** (devolver ao depositante) e **B** (liberar ao beneficiário), por operação manual da Sinergia com dupla aprovação e evidência por saída; C e D fora da v1 (3.9; P141-PM-DECISAO-ESCROW-DESTINO)       |
| Tide, Ajuste 12 de 19/12 (SDD-03, E19/F19.5)                                              | Conta PJ de movimento: o **bloqueio operacional por suspeita de fraude** impede saídas e não impede recebimentos normais (C-71 a C-78; P112-PO-AJUSTE-12-BLOQUEIO-FRAUDE)                                                                                       |
| Tide, Ajuste 13 de 19/12 (SDD-03 C-02 a C-04, E19/F19.5)                                  | Conta PJ: a Sinergia **registra o pedido de encerramento mesmo com pendências**, mas a conta só é encerrada quando saldo, retenções e operações pendentes estiverem resolvidos (C-79 a C-87; P113-PO-AJUSTE-13-ENCERRAMENTO)                                    |
| Tide, Ajuste 14 de 20/12 (SDD-03 C-01/C-19, D3-02/D3-04)                                  | **Matriz mínima de bloqueios e restrições**: quatro famílias (conta, valor, escrow, acesso) numa tabela só, com referências; as restrições convivem e liberar uma não tira as outras (C-88 a C-92; P114-PO-AJUSTE-14-MATRIZ-RESTRICOES)                         |
| Tide, Ajuste 15 de 19/12 (SDD-03 C-03/C-04, E19/F19.5)                                    | Conta PJ: **comprovante só depois do encerramento efetivo**, entregue à empresa titular pelo contato autorizado, com cópia e histórico de envio na retaguarda; protocolo do pedido não é comprovante (C-93 a C-100; P115-PO-AJUSTE-15-COMPROVANTE-ENCERRAMENTO) |
| Tide, decisão de 20/12 (fluxo B, `02-decisoes.md`)                                        | Conta PJ: nasce o **pedido** durável; a conta nasce na **aprovação**, em abertura; movimenta só depois da **liberação** (C-31a, C-34a, C-36a, C-36b; ajuste T-2, P191)                                                                                          |
| Tide, 22/12 (aceite das recomendações P-1 a P-14 do mapa `core-mapa-aderencia-contas.md`) | Falta de validação ou de Master: `422 ativacao_pendente` (P-1); corte `ateVersao` na paginação do extrato (P-10, C-14a); demais respostas aplicadas em C-31a a C-36b (ajuste T-2, P191)                                                                         |

---

## 1. Objetivo e escopo

### Objetivo

Que o cliente (IB web e app) e a Sinergia (retaguarda) vejam **o mesmo saldo e o mesmo extrato**, calculados num lugar só (o core), com filtro e paginação feitos no banco e não na memória do BFF; que o saldo que pode ser gasto (**disponível**) respeite os bloqueios; e que toda tarifa cobrada tenha origem, regra e prova.

### Entra

1. A tabela `core.conta` completa: empresa, modelo, situação (em abertura, ativa, bloqueada, encerrada), abertura e encerramento. "Em abertura" vem do Ajuste 01 (cartão P101-PO-AJUSTE-01-ATIVACAO-CONTA).
2. Saldo contábil, saldo bloqueado e saldo disponível; saldo numa data.
3. Lançamentos: leitura de um e lista; o formato do lançamento no extrato.
4. Extrato com filtros (período, canais, tipo, entradas e saídas, valor mínimo e máximo, busca) e paginação, com totais e saldo inicial e final do período.
5. Bloqueio e liberação de saldo (bloqueio judicial, administrativo ou de garantia), total ou parcial.
6. Tarifário: perfis de tarifa versionados, perfil vigente por conta, catálogo de serviços tarifáveis, contagem de gratuidades, cobrança de tarifa avulsa e de mensalidade, tarifa pendente e isenção.
7. Multicontas: consolidado das contas da mesma pessoa no mesmo parceiro.
8. Abertura, bloqueio, desbloqueio e encerramento da conta pela retaguarda (só a parte do core; o Onboarding completo é do SDD-01).
9. **Escrow v1, só a abertura** (Ajuste 08, cartão P108-PO-AJUSTE-08-ESCROW-ABERTURA; H19.3): conta de modelo `escrow` com um **acordo** de modelo fixo e condição única, guardado em campos estruturados e com versão (3.7, C-47 a C-54).
10. **Escrow v1, retenção e liberação única** (Ajuste 09, cartão P109-PO-AJUSTE-09-ESCROW-LIBERACAO; H19.3, que já traz a abertura): o dinheiro que entra na conta escrow fica retido; a confirmação da condição e o pagamento ao beneficiário são dois registros separados, e o pagamento acontece uma vez só (3.8, C-55 a C-63).
11. **Escrow v1, vencimento e contestação** (Ajuste 10, cartão P110-PO-AJUSTE-10-ESCROW-VENCIMENTO; H19.3): a saída segura do caminho normal. Prazo vencido sem a condição confirmada, ou contestação de uma das partes, encaminha o acordo para **análise manual** na retaguarda da Sinergia; o dinheiro continua retido e nada sai sozinho (3.9, C-64 a C-70). O destino do dinheiro foi decidido pelo Tide em 20/12/2026 (D3-24): na v1, só devolver ao depositante (A) ou liberar ao beneficiário (B), por operação manual com dupla aprovação; as rotas entram num ajuste próprio, e dividir (C) e ordem externa (D) ficam fora da v1.
12. **Bloqueio operacional por suspeita de fraude** (Ajuste 12, cartão P112-PO-AJUSTE-12-BLOQUEIO-FRAUDE; E19/F19.5, Gestão de contas): na conta PJ de movimento, a Sinergia bloqueia a conta na retaguarda; o core recusa toda saída nova pedida depois do bloqueio e continua aceitando os recebimentos normais; o bloqueio e o desbloqueio ficam registrados com motivo, operador, data e mudança de situação (3.1, C-71 a C-78). Só documentação: nenhum bloqueio real é feito por este ajuste.
13. **Pedido de encerramento com pendências** (Ajuste 13, cartão P113-PO-AJUSTE-13-ENCERRAMENTO; E19/F19.5, Gestão de contas): a Sinergia registra o pedido de encerramento da conta PJ mesmo com saldo, retenção ou operação pendente; o pedido fica aberto, com o motivo de não encerrar visível ao operador autorizado, e a conta só passa a `encerrada` quando, conferido de novo na hora, nada mais estiver pendente (3.10, C-79 a C-87). Nada é estornado, transferido ou baixado sozinho para zerar a conta.
14. **Matriz mínima de bloqueios e restrições** (Ajuste 14, cartão P114-PO-AJUSTE-14-MATRIZ-RESTRICOES): uma tabela única, na seção 5, que junta as quatro famílias de trava (conta por suspeita de fraude, valor, escrow e acesso) com escopo, efeito, autoridade, evidência e condição de liberação de cada uma, apontando para as regras que já existem, sem repeti-las (C-88 a C-92). Só documentação: nenhuma regra de movimentação muda.
15. **Comprovante do encerramento efetivo** (Ajuste 15, cartão P115-PO-AJUSTE-15-COMPROVANTE-ENCERRAMENTO; E19/F19.5, Gestão de contas): quando o core confirma que a conta PJ foi encerrada (C-82), emite **um** comprovante, ligado a um protocolo próprio do encerramento, e o encaminha só ao contato autorizado da empresa titular, por canal seguro; a retaguarda autorizada guarda a cópia e o histórico de cada envio; falha de entrega vira pendência de reenvio do **mesmo** comprovante (3.11, C-93 a C-100). Pedido aberto não gera comprovante. Só documentação: nenhum documento real é emitido.

### Não entra (e onde fica)

| Assunto                                                                                               | Onde                                                                                                                                                                                                                                                      |
| ----------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Empresa, pessoa, vínculo, sessão, troca de conta (`PUT /api/sessao/conta`), lista de contas da sessão | SDD-01                                                                                                                                                                                                                                                    |
| Catálogo de permissões, `pode()`, Master e Operador, alçada                                           | SDD-02                                                                                                                                                                                                                                                    |
| Lançamentos futuros (agendamentos), "agendado" no Multicontas, status `futuro` e `cancelado`          | SDD-04                                                                                                                                                                                                                                                    |
| Transferência, Pix e boleto (quem **registra o uso** de um serviço tarifável)                         | SDD-04, SDD-05 e SDD de cobrança                                                                                                                                                                                                                          |
| Limite de cheque especial (R-09 do SDD-00 continua: conta de cliente nunca fica negativa)             | fora desta versão                                                                                                                                                                                                                                         |
| Transferência judicial do valor bloqueado para conta do juízo                                         | [aberto] D3-05                                                                                                                                                                                                                                            |
| Exportação em CSV e PDF (montada no BFF ou no front a partir das páginas)                             | front e BFF                                                                                                                                                                                                                                               |
| Workflow de aprovação (quem aprova a mudança de tarifário)                                            | SDD da retaguarda (X9); o core grava só o que já foi aprovado                                                                                                                                                                                             |
| Telas, código, migrações aplicadas, mudança em `packages/contratos`                                   | fora deste cartão                                                                                                                                                                                                                                         |
| Escrow: devolução ao depositante, fim do prazo sem confirmação, disputa entre as partes               | pedido 10 do Tide (D3-20); a retenção e a liberação são do Ajuste 09 (3.8). Ajuste 10: o fim do prazo e a disputa **só encaminham para análise manual** (3.9); devolver, pagar ou dividir depois da análise segue fora, como pendência de produto (D3-24) |
| Escrow: editor de regras, mais de uma condição, modelos criados pela tela                             | fora da v1 (C-48)                                                                                                                                                                                                                                         |

---

## 2. Atores e permissões

Quem chama o core é sempre um dos dois BFFs (SDD-00 2.1). O BFF confere a permissão em toda rota; o core confere de novo nas escritas (SDD-00 2.2). Nas leituras do IB, o core confere só que a conta pertence ao parceiro (`X-Parceiro`) e que o ator tem vínculo com a conta (C-22).

### 2.1 IB web e app (token `CORE_TOKEN_BFF`)

| Operação                                    | Rota do core (seção 4)                                      | Área e caixa da matriz                                                                               | Origem                              |
| ------------------------------------------- | ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | ----------------------------------- |
| Ver dados da conta                          | `GET /core/v1/contas/{conta}`                               | Qualquer caixa em qualquer área da conta (é o cabeçalho da tela)                                     | Q14.8 (mínimo de todos) e SDD-01    |
| Ver saldo (contábil, bloqueado, disponível) | `GET /core/v1/contas/{conta}/saldo`                         | Transacional › Extrato › Visualizar; saldo no topo: Q14.14                                           | RN-31, RN-33, RN-41; D-08 do SDD-00 |
| Ver extrato e lançamento (comprovante)      | `GET /core/v1/contas/{conta}/extrato` e `/lancamentos/{id}` | Transacional › Extrato › Visualizar                                                                  | RN-31; matriz 5.3                   |
| Ver tarifário da conta e tarifas cobradas   | `GET /core/v1/contas/{conta}/tarifas`                       | Conta › Tarifas › Visualizar (única caixa da área)                                                   | RN-31, resposta b; matriz 5.8       |
| Ver consolidado (Multicontas)               | `GET /core/v1/consolidado`                                  | Fora da matriz: **só Master** na conta da sessão; cada conta listada exige Extrato › Visualizar nela | RN-40, Q14.15 [aberto]; ADR-001 4.3 |

O Master (RN-29) tem todas as caixas. O BFF corta o campo de saldo se a Q14.14 decidir que o saldo tem caixa própria, sem mudar o core (D-08 do SDD-00).

### 2.2 Retaguarda (token `CORE_TOKEN_RETAGUARDA`, sempre com `X-Ator: operador:<id>`)

Toda leitura de dado de cliente exige `X-Motivo` e grava trilha `acesso_dado_cliente` (Q14.6 d, R-17). O papel de cada operador é do SDD da retaguarda; aqui está o papel recomendado.

| Operação                                                       | Rota do core                                                                                    | Papel recomendado                                      | Passa por workflow (X9)?                          |
| -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------ | ------------------------------------------------- |
| Listar e ver contas, saldo, extrato, tarifas                   | `GET /core/v1/admin/contas...`                                                                  | Operador Sinergia                                      | não                                               |
| Abrir conta                                                    | `POST /core/v1/admin/contas`                                                                    | Operador Sinergia (Onboarding, X2)                     | conforme o SDD-01                                 |
| Registrar e corrigir o acordo escrow (só em abertura)          | `GET` e `PUT /core/v1/admin/contas/{conta}/acordo-escrow`                                       | Operador Sinergia (Onboarding, X2)                     | não; a ativação segue C-36 a C-42 (C-52)          |
| Registrar a condição confirmada e pagar o escrow (Ajuste 09)   | `POST /core/v1/admin/contas/{conta}/acordo-escrow/confirmacao` e `/liberacao`                   | papel "operação financeira" (D-09) [D3-23 c]           | não [recomendação, D3-23 c]                       |
| Registrar a contestação do escrow (Ajuste 10)                  | `POST /core/v1/admin/contas/{conta}/acordo-escrow/contestacao`                                  | papel "operação financeira" (D-09) [D3-24 f]           | não (só encaminha; não move dinheiro)             |
| Ver a fila de acordos em análise (Ajuste 10)                   | `GET /core/v1/admin/acordos-escrow?situacao=em_analise`                                         | papel "operação financeira" (D-09)                     | não                                               |
| Bloquear, desbloquear ou encerrar a conta                      | `POST /core/v1/admin/contas/{conta}/situacao`                                                   | papel "operação financeira" (D-09 do SDD-00)           | encerrar: sim [recomendação, D3-10]               |
| Registrar, ver e cancelar o pedido de encerramento (Ajuste 13) | `POST` e `GET /core/v1/admin/contas/{conta}/encerramento`, `POST .../encerramento/cancelamento` | papel "operação financeira" (D-09) [D3-26 d]           | não (só registra; quem encerra é a linha de cima) |
| Bloquear e liberar saldo                                       | `POST /core/v1/admin/contas/{conta}/bloqueios` e `/admin/bloqueios/{id}/liberacoes`             | papel "operação financeira" (D-09)                     | não (ordem judicial tem prazo) [D3-04]            |
| Criar perfil de tarifa e nova versão                           | `POST /core/v1/admin/perfis-tarifa...`                                                          | Operador Sinergia em Gestão de contas › Tarifário (X4) | **sim** (handoff 4.4, passo 7)                    |
| Trocar o perfil de tarifa de uma conta                         | `POST /core/v1/admin/contas/{conta}/perfil-tarifa`                                              | idem                                                   | **sim** (idem)                                    |
| Isentar tarifa pendente ou cobrada                             | `POST /core/v1/admin/tarifas/{id}/isencao`                                                      | papel "operação financeira" (D-09)                     | [aberto] D3-09                                    |

"Passa por workflow" quer dizer (alinhamento de 19/12, regra do SDD-08): o BFF da retaguarda **abre uma solicitação** no core, e quem grava, depois da aprovação, é o **aplicador** do SDD-08, dentro do core, com o ator que aprovou por último e o motivo "Solicitação {numero}". A rota de escrita correspondente **sai do `rotasCoreV1`** e vira o serviço que o aplicador chama (como a configuração do parceiro, SDD-00 seção 8). Os tipos de solicitação que faltam no catálogo do SDD-08 (3.3) para as linhas "sim" acima (`tarifa.perfil.alterar`, `conta.perfil_tarifa.trocar`, `conta.encerrar`) entram lá no cartão de contratos deste SDD (E0); até entrarem, essas três escritas não têm rota (ver SDD-B3 DR-09).

---

## 3. Modelo de dados no Supabase/PostgreSQL

Valem os princípios P1 a P8 do SDD-00 (esquema `core`, papel `core_app`, política `core_app_tudo` por tabela, nada apagado, `parceiro_id` em tudo, dinheiro em `bigint` de centavos, `timestamptz` em UTC, data contábil `date` no fuso do parceiro, ids `text`). As tabelas novas entram na migração `0004_contas_extrato` (as `0001` a `0003` são da fundação, do SDD-01 e do SDD-02).

### 3.1 `core.conta` (completa a da fundação)

Colunas que **já existem** no SDD-00: `id`, `parceiro_id`, `natureza`, `agencia`, `numero`, `titular`, `situacao`, `saldo_centavos`, `versao`, `criado_em`. Este SDD acrescenta e fecha:

| Coluna               | Tipo          | Regra                                                                                                                                                                                             |
| -------------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `empresa_id`         | `text`        | nulo só quando `natureza = 'interna'`; FK composta (`empresa_id`, `parceiro_id`) → `empresa(id, parceiro_id)` (SDD-01); `CHECK (natureza = 'interna' OR empresa_id IS NOT NULL)`                  |
| `modelo`             | `text`        | `NOT NULL DEFAULT 'movimento'`, `CHECK (modelo IN ('movimento','escrow'))` (prints de Gestão de contas, handoff 4.4)                                                                              |
| `categoria`          | `text`        | nulo; nome comercial mostrado no IB (hoje "Conta PJ Empresarial", em `apps/bff/src/sessoes.ts`). Ver D3-12                                                                                        |
| `situacao`           | `text`        | `NOT NULL DEFAULT 'em_abertura'`, `CHECK (situacao IN ('em_abertura','ativa','bloqueada','encerrada'))` (fecha o "até lá: `ativa`" do SDD-00; `em_abertura` e o padrão vêm do Ajuste 01, C-33)    |
| `situacao_desde`     | `timestamptz` | `NOT NULL DEFAULT now()`                                                                                                                                                                          |
| `situacao_causa`     | `text`        | nulo; `CHECK (situacao_causa IS NULL OR (situacao = 'bloqueada' AND situacao_causa IN ('suspeita_fraude')))`; diz por que a conta está bloqueada (Ajuste 12, C-72); a lista de causas é a D3-25 a |
| `bloqueado_centavos` | `bigint`      | `NOT NULL DEFAULT 0`; `CHECK (bloqueado_centavos >= 0)`; `CHECK (natureza = 'interna' OR bloqueado_centavos <= saldo_centavos)`                                                                   |
| `aberta_em`          | `date`        | `NOT NULL`; data contábil da abertura                                                                                                                                                             |
| `encerrada_em`       | `date`        | nulo; `CHECK ((situacao = 'encerrada') = (encerrada_em IS NOT NULL))`                                                                                                                             |

Índices novos: (`parceiro_id`, `empresa_id`); (`parceiro_id`, `situacao`). A UQ (`parceiro_id`, `agencia`, `numero`) do SDD-00 continua.

**Saldos de uma conta** (nomes usados no resto do documento):

| Nome                | Como se obtém                                                                         | Quem usa                                    |
| ------------------- | ------------------------------------------------------------------------------------- | ------------------------------------------- |
| saldo (contábil)    | `conta.saldo_centavos`                                                                | extrato, R-07 do SDD-00, conferência diária |
| bloqueado           | `conta.bloqueado_centavos`                                                            | tela de saldo; retaguarda                   |
| **disponível**      | `saldo_centavos − bloqueado_centavos` (calculado, não gravado)                        | todo débito (C-08)                          |
| saldo numa data `d` | `saldo_apos_centavos` do último lançamento com `data_contabil <= d` (0 se não houver) | extrato: saldo inicial e final              |

### 3.2 `core.bloqueio`

Uma linha por ordem de bloqueio. Só `INSERT`.

| Coluna                      | Tipo          | Regra                                                                                                                                                      |
| --------------------------- | ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`                        | `text`        | PK                                                                                                                                                         |
| `parceiro_id`               | `text`        | `NOT NULL`                                                                                                                                                 |
| `conta_id`                  | `text`        | `NOT NULL`; FK composta (`conta_id`, `parceiro_id`) → `conta(id, parceiro_id)`                                                                             |
| `tipo`                      | `text`        | `NOT NULL`, `CHECK (tipo IN ('judicial','administrativo','garantia','cautelar_pix'))` (D3-04; `cautelar_pix` do SDD-05, alinhamento de 19/12)              |
| `pix_med_id`                | `text`        | nulo; FK → `pix_med(id)` (SDD-05); `CHECK ((tipo = 'cautelar_pix') = (pix_med_id IS NOT NULL))`; a coluna e a FK entram na migração do SDD-05 (`0006_pix`) |
| `valor_solicitado_centavos` | `bigint`      | `NOT NULL`, `CHECK (> 0)`                                                                                                                                  |
| `valor_bloqueado_centavos`  | `bigint`      | `NOT NULL`, `CHECK (valor_bloqueado_centavos >= 0 AND valor_bloqueado_centavos <= valor_solicitado_centavos)`                                              |
| `referencia`                | `text`        | nulo; número do processo, ofício ou contrato, até 150 caracteres                                                                                           |
| `motivo`                    | `text`        | `NOT NULL`                                                                                                                                                 |
| `ator_id`                   | `text`        | `NOT NULL` (operador)                                                                                                                                      |
| `requisicao_id`             | `text`        | `NOT NULL`                                                                                                                                                 |
| `criado_em`                 | `timestamptz` | `NOT NULL DEFAULT now()`                                                                                                                                   |

Índice: (`conta_id`, `criado_em` desc).

### 3.3 `core.bloqueio_liberacao`

Liberação total ou parcial de um bloqueio. Só `INSERT`.

| Coluna           | Tipo          | Regra                                    |
| ---------------- | ------------- | ---------------------------------------- |
| `id`             | `text`        | PK                                       |
| `parceiro_id`    | `text`        | `NOT NULL`                               |
| `bloqueio_id`    | `text`        | `NOT NULL`, FK → `bloqueio(id)`          |
| `valor_centavos` | `bigint`      | `NOT NULL`, `CHECK (valor_centavos > 0)` |
| `motivo`         | `text`        | `NOT NULL`                               |
| `ator_id`        | `text`        | `NOT NULL`                               |
| `requisicao_id`  | `text`        | `NOT NULL`                               |
| `criado_em`      | `timestamptz` | `NOT NULL DEFAULT now()`                 |

Índice: (`bloqueio_id`). **Restante de um bloqueio** = `valor_bloqueado_centavos − soma(liberações)`; um bloqueio com restante 0 está **encerrado** (derivado, não gravado).

Bloqueio **não é lançamento**: não move dinheiro, não entra em partida dobrada, não muda `saldo_centavos` nem `versao`. Só muda `conta.bloqueado_centavos`, sob a trava da conta (6.1).

### 3.4 Tarifário

#### `core.servico_tarifavel` (catálogo da plataforma, igual para todos os parceiros)

| Coluna    | Tipo   | Regra                                                                                            |
| --------- | ------ | ------------------------------------------------------------------------------------------------ |
| `codigo`  | `text` | PK; `CHECK (codigo ~ '^[a-z0-9-]{1,50}$')`                                                       |
| `nome`    | `text` | `NOT NULL` (o `servico` do contrato: "TED", "Boleto emitido"...)                                 |
| `unidade` | `text` | `NOT NULL`, `CHECK (unidade IN ('uso','mes'))`                                                   |
| `emissor` | `text` | `NOT NULL`; módulo que registra o uso (`transferencias`, `pix`, `cobranca`, `cartoes`, `contas`) |

Carga inicial pela migração (os códigos de hoje em `apps/ib/src/servicos/simulado/tarifas.ts`, mais a mensalidade):

| `codigo`             | `nome`                 | `unidade` | `emissor`                                     |
| -------------------- | ---------------------- | --------- | --------------------------------------------- |
| `mensalidade`        | Mensalidade do pacote  | `mes`     | `contas`                                      |
| `ted`                | TED                    | `uso`     | `transferencias`                              |
| `pix-pj`             | Pix pessoa jurídica    | `uso`     | `pix`                                         |
| `boleto-emitido`     | Boleto emitido         | `uso`     | `cobranca`                                    |
| `boleto-pago`        | Boleto pago (recebido) | `uso`     | `cobranca`                                    |
| `saque`              | Saque                  | `uso`     | `contas` (sem emissor hoje; fica no catálogo) |
| `segunda-via-cartao` | Segunda via de cartão  | `uso`     | `cartoes`                                     |

O catálogo é dado de plataforma (sem `parceiro_id`): só migração inclui serviço; `core_app` tem só `SELECT`.

#### `core.perfil_tarifa`

| Coluna        | Tipo          | Regra                                  |
| ------------- | ------------- | -------------------------------------- |
| `id`          | `text`        | PK                                     |
| `parceiro_id` | `text`        | `NOT NULL`, FK → `parceiro(id)`        |
| `nome`        | `text`        | `NOT NULL`; UQ (`parceiro_id`, `nome`) |
| `criado_em`   | `timestamptz` | `NOT NULL DEFAULT now()`               |

UQ (`id`, `parceiro_id`). Só `INSERT`. É o "Perfil de tarifa" da coluna do Tarifário (handoff 4.4).

#### `core.perfil_tarifa_versao`

| Coluna                 | Tipo          | Regra                                                                       |
| ---------------------- | ------------- | --------------------------------------------------------------------------- |
| `perfil_id`            | `text`        | FK composta (`perfil_id`, `parceiro_id`) → `perfil_tarifa(id, parceiro_id)` |
| `parceiro_id`          | `text`        | `NOT NULL`                                                                  |
| `versao`               | `integer`     | `NOT NULL`, `CHECK (versao > 0)`                                            |
| `pacote_nome`          | `text`        | `NOT NULL` (o `pacote.nome` do contrato)                                    |
| `mensalidade_centavos` | `bigint`      | `NOT NULL`, `CHECK (mensalidade_centavos >= 0)`                             |
| `inclui`               | `jsonb`       | `NOT NULL`; lista de textos, validada pelo core (`pacote.inclui`)           |
| `vigente_desde`        | `date`        | `NOT NULL`; data contábil a partir da qual vale (C-15)                      |
| `criado_por`           | `text`        | `NOT NULL`                                                                  |
| `motivo`               | `text`        | `NOT NULL`                                                                  |
| `criado_em`            | `timestamptz` | `NOT NULL DEFAULT now()`                                                    |

PK (`perfil_id`, `versao`). Só `INSERT`. A versão vigente numa data `d` é a de maior `versao` com `vigente_desde <= d`.

#### `core.perfil_tarifa_item`

| Coluna           | Tipo      | Regra                                                              |
| ---------------- | --------- | ------------------------------------------------------------------ |
| `perfil_id`      | `text`    | parte da PK                                                        |
| `versao`         | `integer` | parte da PK; FK (`perfil_id`, `versao`) → `perfil_tarifa_versao`   |
| `servico`        | `text`    | parte da PK; FK → `servico_tarifavel(codigo)`; nunca `mensalidade` |
| `valor_centavos` | `bigint`  | `NOT NULL`, `CHECK (valor_centavos >= 0)`                          |
| `gratuitas_mes`  | `integer` | `NOT NULL`, `CHECK (gratuitas_mes >= 0)` (0 = sempre cobrado)      |

Só `INSERT`. Serviço que não está na versão **não é cobrado** (C-17).

#### `core.conta_perfil_tarifa`

Histórico de qual perfil vale para a conta. Só `INSERT`.

| Coluna          | Tipo          | Regra                                                                                                                                |
| --------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `conta_id`      | `text`        | FK composta (`conta_id`, `parceiro_id`) → `conta(id, parceiro_id)`                                                                   |
| `parceiro_id`   | `text`        | `NOT NULL`                                                                                                                           |
| `desde`         | `date`        | `NOT NULL`                                                                                                                           |
| `perfil_id`     | `text`        | `NOT NULL`; FK composta (`perfil_id`, `parceiro_id`) → `perfil_tarifa`                                                               |
| `perfil_versao` | `integer`     | `NOT NULL`; FK (`perfil_id`, `perfil_versao`) → `perfil_tarifa_versao(perfil_id, versao)`; versão aplicada à conta (Ajuste 07, C-43) |
| `ator_id`       | `text`        | `NOT NULL`                                                                                                                           |
| `motivo`        | `text`        | `NOT NULL`                                                                                                                           |
| `criado_em`     | `timestamptz` | `NOT NULL DEFAULT now()`                                                                                                             |

PK (`conta_id`, `desde`). O perfil vigente da conta numa data `d` é o de maior `desde <= d`, **com a versão gravada nessa linha** (Ajuste 07, cartão P107-PO-AJUSTE-07-TARIFARIO-PADRAO): versão nova do perfil não entra sozinha na conta (C-44). A troca no mesmo dia é recusada pela PK (`409 conflito_versao`): troca-se uma vez por dia.

#### `core.tarifa`

Uma linha por **uso de serviço tarifável** ou por **mensalidade devida**, inclusive os gratuitos (eles contam a cota). Só `INSERT`.

| Coluna               | Tipo          | Regra                                                                                                                                                                                                                                                         |
| -------------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`                 | `text`        | PK                                                                                                                                                                                                                                                            |
| `parceiro_id`        | `text`        | `NOT NULL`                                                                                                                                                                                                                                                    |
| `conta_id`           | `text`        | `NOT NULL`; FK composta → `conta`                                                                                                                                                                                                                             |
| `servico`            | `text`        | `NOT NULL`, FK → `servico_tarifavel(codigo)`                                                                                                                                                                                                                  |
| `competencia`        | `date`        | `NOT NULL`; primeiro dia do mês (`CHECK (extract(day from competencia) = 1)`)                                                                                                                                                                                 |
| `ordem_no_mes`       | `integer`     | `NOT NULL`, `CHECK (> 0)`; 1 para o primeiro uso do serviço na competência                                                                                                                                                                                    |
| `gratuita`           | `boolean`     | `NOT NULL`                                                                                                                                                                                                                                                    |
| `valor_centavos`     | `bigint`      | `NOT NULL`, `CHECK (valor_centavos >= 0)`; `CHECK (gratuita = (valor_centavos = 0))`                                                                                                                                                                          |
| `perfil_id`          | `text`        | `NOT NULL`                                                                                                                                                                                                                                                    |
| `perfil_versao`      | `integer`     | `NOT NULL`; versão usada no cálculo (prova da regra aplicada)                                                                                                                                                                                                 |
| `origem_operacao_id` | `text`        | FK → `operacao(id)`; nulo só para `mensalidade` ou quando `origem_boleto_id` está preenchido                                                                                                                                                                  |
| `origem_boleto_id`   | `text`        | nulo; boleto emitido que gerou a tarifa (SDD-07, `boleto-emitido` não tem operação de dinheiro); `CHECK (origem_operacao_id IS NOT NULL OR servico = 'mensalidade' OR origem_boleto_id IS NOT NULL)`; coluna criada pela migração do SDD-07 (`0007_cobranca`) |
| `data_contabil`      | `date`        | `NOT NULL`                                                                                                                                                                                                                                                    |
| `criada_em`          | `timestamptz` | `NOT NULL DEFAULT now()`                                                                                                                                                                                                                                      |

UQ (`conta_id`, `servico`, `competencia`, `ordem_no_mes`): rede de segurança da contagem de gratuidades e garantia de **uma mensalidade por competência**. Índices: (`parceiro_id`, `criada_em`); (`conta_id`, `competencia`); (`origem_operacao_id`).

#### `core.tarifa_baixa`

O que aconteceu com uma tarifa de valor maior que zero. Só `INSERT`.

| Coluna        | Tipo          | Regra                                                                                            |
| ------------- | ------------- | ------------------------------------------------------------------------------------------------ |
| `tarifa_id`   | `text`        | PK, FK → `tarifa(id)` (uma baixa por tarifa)                                                     |
| `parceiro_id` | `text`        | `NOT NULL`                                                                                       |
| `tipo`        | `text`        | `NOT NULL`, `CHECK (tipo IN ('cobrada','isentada'))`                                             |
| `operacao_id` | `text`        | FK → `operacao(id)`; `CHECK ((tipo = 'cobrada') = (operacao_id IS NOT NULL))`                    |
| `motivo`      | `text`        | `CHECK (tipo = 'cobrada' OR motivo IS NOT NULL)`                                                 |
| `ator_tipo`   | `text`        | `NOT NULL` (`sistema` na cobrança e na isenção automática da C-20; `operador` na isenção manual) |
| `ator_id`     | `text`        | `NOT NULL`                                                                                       |
| `quando`      | `timestamptz` | `NOT NULL DEFAULT now()`                                                                         |

**Situação de uma tarifa** (derivada): `gratuita` se `valor_centavos = 0`; `pendente` se valor > 0 e sem baixa; `cobrada` ou `isentada` conforme a baixa. "Tarifas pendentes" da tela do Tarifário (handoff 4.4) é a contagem das pendentes.

Isentar uma tarifa **já cobrada** não apaga a baixa: o core grava uma operação `tarifa_devolucao` (crédito na conta, débito na interna) e trilha; a linha de `tarifa_baixa` continua `cobrada` (C-20).

### 3.5 Contas internas novas e tipos de operação

Seguindo as partidas dobradas do SDD-00 (3.3), cada parceiro ganha a conta interna `interna:{parceiro}:tarifas` (contrapartida de toda cobrança e devolução de tarifa). O `operacao.tipo` ganha `tarifa` e `tarifa_devolucao`. Os lançamentos de tarifa usam `canal = 'Tarifa'` (já existe em `canalLancamentoSchema`).

### 3.6 Privilégios do papel `core_app` (acrescenta à tabela 3.4 do SDD-00)

| Tabela                                                                                                                                                                                                                                       | `SELECT` | `INSERT` | `UPDATE`                                                                                          | `DELETE` |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | -------- | ------------------------------------------------------------------------------------------------- | -------- |
| `bloqueio`, `bloqueio_liberacao`, `perfil_tarifa`, `perfil_tarifa_versao`, `perfil_tarifa_item`, `conta_perfil_tarifa`, `tarifa`, `tarifa_baixa`, `escrow_confirmacao` e `escrow_liberacao` (Ajuste 09), `escrow_encaminhamento` (Ajuste 10) | sim      | sim      | **não**                                                                                           | **não**  |
| `servico_tarifavel`, `modelo_acordo_escrow` (Ajuste 08)                                                                                                                                                                                      | sim      | não      | não                                                                                               | não      |
| `acordo_escrow`, `acordo_escrow_versao` (Ajuste 08)                                                                                                                                                                                          | sim      | sim      | só `versao` de `acordo_escrow`                                                                    | **não**  |
| `conta_encerramento_pedido` (Ajuste 13)                                                                                                                                                                                                      | sim      | sim      | só `situacao`, `fechado_em`, `fechamento_motivo` (3.10)                                           | **não**  |
| `conta_encerramento_comprovante` (Ajuste 15)                                                                                                                                                                                                 | sim      | sim      | **não** (o comprovante nunca muda, C-95)                                                          | **não**  |
| `conta_encerramento_envio` (Ajuste 15)                                                                                                                                                                                                       | sim      | sim      | só `situacao`, `concluido_em`, `falha_motivo`, e só enquanto `pendente` (3.11)                    | **não**  |
| `conta`                                                                                                                                                                                                                                      | sim      | sim      | só `saldo_centavos`, `versao`, `situacao`, `situacao_desde`, `bloqueado_centavos`, `encerrada_em` | **não**  |

Cada tabela nova recebe a política `core_app_tudo` (P3a do SDD-00) até o SDD-01 trocá-la pela de `parceiro_id`.

### 3.7 Escrow v1: o acordo da abertura (Ajuste 08, decisão do Tide de 19/12/2026; cartão P108-PO-AJUSTE-08-ESCROW-ABERTURA; história H19.3)

**Em palavras simples:** a conta escrow guarda dinheiro de uma operação (por exemplo, uma compra) até que uma condição combinada aconteça. Na v1 só se **abre** a conta escrow, com um único modelo de acordo, fixo: **uma condição**, ligada a **uma operação**, com quem deposita, quem recebe, quanto, até quando e quem confirma. Tudo em campos próprios; a observação livre só explica. A conta escrow é uma conta PJ comum na abertura (mesmas validações e mesmo workflow) com o acordo junto. O que acontece com o dinheiro depois (entrada, confirmação, saída) é dos pedidos 09 e 10: o caminho normal (reter e pagar uma vez) está na 3.8 (Ajuste 09).

#### `core.modelo_acordo_escrow` (catálogo da plataforma, igual para todos os parceiros)

Lista fechada, gravada pela migração; não há tela nem rota para criar ou mudar modelo (sem editor de regras, C-48).

| Coluna          | Tipo    | Regra                                                                                                       |
| --------------- | ------- | ----------------------------------------------------------------------------------------------------------- |
| `codigo`        | `text`  | PK parte 1; na v1 só `condicao_unica`                                                                       |
| `versao`        | `int`   | PK parte 2; na v1 só `1`                                                                                    |
| `campos`        | `jsonb` | lista dos campos obrigatórios desta versão (C-50); serve para a tela mostrar o que falta, não executa regra |
| `vigente_desde` | `date`  | `NOT NULL`; o acordo novo usa a versão mais nova com `vigente_desde <= hoje`                                |

Modelo ou versão nova entra **só por migração** (cartão próprio, decisão do Tide) e vale para acordos registrados depois; acordo que já existe guarda a versão com que foi registrado (C-49).

#### `core.acordo_escrow`

Um por conta escrow (UQ `conta_id`). Cabeçalho; os dados ficam nas versões.

| Coluna          | Tipo          | Regra                                                                                                            |
| --------------- | ------------- | ---------------------------------------------------------------------------------------------------------------- |
| `id`            | `text`        | PK                                                                                                               |
| `parceiro_id`   | `text`        | `NOT NULL`                                                                                                       |
| `conta_id`      | `text`        | `NOT NULL`, UQ; FK composta (`conta_id`, `parceiro_id`) → `conta`; a conta tem de ter `modelo = 'escrow'` (C-47) |
| `modelo`        | `text`        | `NOT NULL`; FK (`modelo`, `modelo_versao`) → `modelo_acordo_escrow`                                              |
| `modelo_versao` | `int`         | `NOT NULL`; gravada no registro e **nunca muda** (C-49)                                                          |
| `versao`        | `int`         | `NOT NULL DEFAULT 1`; trava otimista (SDD-00 6.3); sobe a cada correção (C-51)                                   |
| `criado_em`     | `timestamptz` | `NOT NULL DEFAULT now()`                                                                                         |

UQ (`id`, `parceiro_id`), exigida pela FK composta de `acordo_escrow_versao` (mesmo padrão de `perfil_tarifa`).

#### `core.acordo_escrow_versao`

Só `INSERT`: cada correção feita enquanto a conta está em abertura grava uma linha nova; a anterior fica como histórico (P4). PK (`acordo_id`, `versao`). Os campos podem ficar vazios enquanto a proposta não termina (C-34); a ativação confere todos (C-50).

| Coluna                   | Tipo          | O que é                                                                                               |
| ------------------------ | ------------- | ----------------------------------------------------------------------------------------------------- |
| `acordo_id`              | `text`        | FK composta (`acordo_id`, `parceiro_id`) → `acordo_escrow(id, parceiro_id)`                           |
| `parceiro_id`            | `text`        | `NOT NULL`; isola as linhas por parceiro na RLS (aqui ficam nomes, CPF e CNPJ)                        |
| `versao`                 | `int`         | `NOT NULL`, `CHECK (versao > 0)`; igual a `acordo_escrow.versao` quando gravada                       |
| `operacao_referencia`    | `text`        | identificação da operação a que o acordo se liga (por exemplo, número do contrato), até 60 caracteres |
| `operacao_descricao`     | `text`        | o que é a operação, em uma frase                                                                      |
| `depositante_nome`       | `text`        | quem deposita                                                                                         |
| `depositante_documento`  | `text`        | CPF (11 dígitos) ou CNPJ (14), só dígitos, com dígito verificador conferido                           |
| `beneficiario_nome`      | `text`        | quem recebe, identificado **antes** da abertura                                                       |
| `beneficiario_documento` | `text`        | CPF ou CNPJ, como acima                                                                               |
| `valor_centavos`         | `bigint`      | `CHECK (valor_centavos > 0)`; valor combinado do acordo                                               |
| `prazo`                  | `date`        | data limite para a condição acontecer (data contábil do parceiro)                                     |
| `condicao_evento`        | `text`        | a condição única: o fato que tem de acontecer (por exemplo, "entrega das chaves"), até 200 caracteres |
| `responsavel_papel`      | `text`        | `CHECK (responsavel_papel IN ('depositante','beneficiario','terceiro'))`                              |
| `responsavel_nome`       | `text`        | pessoa autorizada a confirmar que a condição aconteceu                                                |
| `responsavel_cpf`        | `text`        | CPF dessa pessoa, 11 dígitos                                                                          |
| `observacao`             | `text`        | nulo; texto livre de até 1000 caracteres que **só explica**: nenhuma regra lê este campo (C-48)       |
| `ator`, `motivo`         | `text`        | `NOT NULL`; quem gravou esta versão e por quê                                                         |
| `criado_em`              | `timestamptz` | `NOT NULL DEFAULT now()`                                                                              |

A empresa titular é a da conta (`conta.empresa_id`) e o parceiro é o da conta (`conta.parceiro_id`); o acordo não repete esses dados. Índice: (`parceiro_id`, `conta_id`).

### 3.8 Escrow v1: reter e liberar uma única vez (Ajuste 09, decisão do Tide de 20/12/2026; cartão P109-PO-AJUSTE-09-ESCROW-LIBERACAO; história H19.3)

**Em palavras simples:** o dinheiro que chega à conta escrow fica **guardado**: não serve para pagar, transferir nem cobrar nada do dia a dia. Quando a condição do acordo acontece, uma pessoa autorizada registra a **confirmação**. Com a confirmação registrada e o dinheiro suficiente na conta, o core faz **um único pagamento**, do valor do acordo, para o beneficiário que ficou registrado na abertura. "Condição confirmada" e "pagamento feito" são dois registros diferentes: pode haver confirmação sem pagamento ainda (por exemplo, falta dinheiro), mas nunca pagamento sem confirmação, e nunca dois pagamentos. Esta seção trata só do caminho normal; prazo vencido, devolução e disputa são do pedido 10.

**Situação financeira do acordo** (derivada, não gravada; aparece em `acordoEscrowCoreSchema`, 4.3):

| Situação              | Quando                                                   | O que o dinheiro pode fazer                                             |
| --------------------- | -------------------------------------------------------- | ----------------------------------------------------------------------- |
| `aguardando_condicao` | conta escrow `ativa` e sem linha em `escrow_confirmacao` | entrar; sair, não (C-55, C-56)                                          |
| `condicao_confirmada` | há confirmação e não há liberação                        | entrar; sair só pela liberação (C-58)                                   |
| `liberado`            | há liberação (com a operação no razão)                   | o pagamento está feito; nenhuma outra liberação é possível (C-59, C-60) |

#### `core.escrow_confirmacao`

Uma linha, no máximo, por acordo (UQ `acordo_id`). Só `INSERT`.

| Coluna                  | Tipo          | Regra                                                                                                                     |
| ----------------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `id`                    | `text`        | PK                                                                                                                        |
| `parceiro_id`           | `text`        | `NOT NULL`                                                                                                                |
| `acordo_id`             | `text`        | `NOT NULL`, **UQ**; FK composta (`acordo_id`, `parceiro_id`) → `acordo_escrow(id, parceiro_id)`                           |
| `acordo_versao`         | `int`         | `NOT NULL`; a versão do acordo em vigor na confirmação (a última da abertura, C-51)                                       |
| `responsavel_cpf`       | `text`        | `NOT NULL`; CPF de quem confirmou, igual ao `responsavel_cpf` dessa versão (C-57)                                         |
| `referencia_evidencias` | `text`        | `NOT NULL`, até 500 caracteres; onde está a prova da confirmação (mesmo formato da D3-17), sem documento nem dado pessoal |
| `ator_id`               | `text`        | `NOT NULL` (operador que registrou)                                                                                       |
| `motivo`                | `text`        | `NOT NULL`                                                                                                                |
| `requisicao_id`         | `text`        | `NOT NULL`                                                                                                                |
| `criado_em`             | `timestamptz` | `NOT NULL DEFAULT now()`                                                                                                  |

#### `core.escrow_liberacao`

O pagamento ao beneficiário. Uma linha, no máximo, por acordo (UQ `acordo_id`): é a garantia, no banco, de que não há segundo pagamento (C-60). Só `INSERT`.

| Coluna             | Tipo          | Regra                                                                                                                 |
| ------------------ | ------------- | --------------------------------------------------------------------------------------------------------------------- |
| `id`               | `text`        | PK                                                                                                                    |
| `parceiro_id`      | `text`        | `NOT NULL`                                                                                                            |
| `acordo_id`        | `text`        | `NOT NULL`, **UQ**; FK composta → `acordo_escrow(id, parceiro_id)`                                                    |
| `confirmacao_id`   | `text`        | `NOT NULL`, UQ; FK → `escrow_confirmacao(id)` (sem confirmação não há linha aqui)                                     |
| `operacao_id`      | `text`        | `NOT NULL`, UQ; FK → `operacao(id)` (SDD-00): a operação `escrow_liberacao` no razão                                  |
| `conta_destino_id` | `text`        | `NOT NULL`; FK composta (`conta_destino_id`, `parceiro_id`) → `conta`; titular com o documento do beneficiário (C-58) |
| `valor_centavos`   | `bigint`      | `NOT NULL`, `CHECK (valor_centavos > 0)`; igual ao `valor_centavos` da versão do acordo confirmada                    |
| `ator_id`          | `text`        | `NOT NULL`                                                                                                            |
| `motivo`           | `text`        | `NOT NULL`                                                                                                            |
| `requisicao_id`    | `text`        | `NOT NULL`                                                                                                            |
| `criado_em`        | `timestamptz` | `NOT NULL DEFAULT now()`                                                                                              |

**Operação no razão:** o `operacao.tipo` ganha `escrow_liberacao` (partida dobrada do SDD-00: −valor na conta escrow, +valor na conta de destino, soma zero), com `canal = 'TEF'` (já existe em `canalLancamentoSchema`), `tipo` do lançamento "Liberação escrow" e `pedido` com `acordo`, `acordoVersao`, `confirmacao` e `operacaoReferencia` (a referência da operação do acordo, 3.7). Rede de segurança extra: UQ parcial em `operacao` sobre `pedido->>'acordo'` onde `tipo = 'escrow_liberacao'` (mesmo padrão da devolução de tarifa, C-20).

### 3.9 Escrow v1: prazo vencido e contestação vão para análise manual (Ajuste 10, decisão do Tide de 20/12/2026; cartão P110-PO-AJUSTE-10-ESCROW-VENCIMENTO; história H19.3)

**Em palavras simples:** quando o caminho normal da 3.8 não acontece, o core **para e chama uma pessoa**. Isso vale em dois casos: o prazo do acordo passou sem a condição confirmada, ou uma das partes contestou. Nos dois, o acordo fica "em análise" na retaguarda da Sinergia, o dinheiro continua guardado (não serve para pagar, transferir nem cobrar, C-55) e **o core não paga nem devolve nada sozinho**. Fica registrado por que foi para análise, quem registrou e onde estão as provas. Para onde o dinheiro vai depois da análise o Tide decidiu em 20/12/2026 (D3-24, logo abaixo): na v1, só devolver ao depositante ou liberar ao beneficiário, sempre por decisão de pessoas da Sinergia e com duas aprovações. As rotas dessas saídas ainda não existem: entram num ajuste próprio. Até lá vale a C-68: nenhuma rota nem tarefa tira o dinheiro de um acordo em análise.

**Destino do dinheiro depois da análise (decisão do Tide de 20/12/2026; `gestao-projeto/02-decisoes.md`, "Destino do dinheiro de um escrow vencido ou contestado"; cartão P141-PM-DECISAO-ESCROW-DESTINO; D3-24).** O que o ajuste que criar as rotas tem de seguir. Nada aqui muda as C-55 a C-70.

| Saída                          | Na v1?  | Quando vale                                                               | Evidência obrigatória (referência no formato da D3-17)                                                                                  |
| ------------------------------ | ------- | ------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| **A. Devolver ao depositante** | sim     | o prazo venceu sem a condição e ninguém contestou                         | pedido do depositante; prova de que a condição não foi cumprida no prazo; nota da análise manual; aprovação de duas pessoas da Sinergia |
| **B. Liberar ao beneficiário** | sim     | só com a condição comprovada                                              | prova do cumprimento; aceite do depositante ou decisão formal; nota da análise manual; aprovação de duas pessoas da Sinergia            |
| **C. Dividir entre as partes** | **não** | (exigiria acordo escrito das duas partes, com os valores exatos)          | fora da v1                                                                                                                              |
| **D. Cumprir ordem externa**   | **não** | (exigiria documento oficial com número do processo e parecer do jurídico) | fora da v1                                                                                                                              |

Regras da decisão, para o ajuste das rotas:

1. **Só operação manual da Sinergia.** Toda saída é proposta por uma pessoa e aprovada por outra (dupla aprovação, com um tipo de solicitação novo no SDD-08, X9). Quem propõe (papel "operação financeira", D-09) **nunca** é quem aprova. Vencimento, contestação, fim de prazo da análise ou qualquer tarefa do core **não** disparam saída (C-68 continua valendo).
2. **Evidência por saída.** Cada saída exige as evidências da linha dela na tabela acima, guardadas fora do core, com a referência gravada; o core confere que a referência existe, mas não decide olhando motivo, nota ou observação (C-48).
3. **Trilha.** Motivo, quem propôs, quem aprovou e a referência às evidências vão para a trilha, na mesma transação da saída.
4. **Contestação segura o dinheiro.** Acordo com qualquer contestação (`origem = 'contestacao'`) não sai nem por A nem por B na v1: A exige que ninguém tenha contestado, e B, sem C nem D, não resolve uma disputa. O dinheiro fica retido até C ou D entrarem num ajuste próprio.
5. **Forma de cada saída.** Uma rota por saída, com o valor conferido pelo core e uma única execução, como a liberação (C-58 a C-60). O `operacao.tipo` novo e o fim da análise (`em_analise` deixar de valer) entram nesse mesmo ajuste, não neste.

**Situação financeira do acordo:** a tabela da 3.8 ganha uma linha (continua derivada, não gravada).

| Situação     | Quando                                                                       | O que o dinheiro pode fazer                                                                                     |
| ------------ | ---------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `em_analise` | há pelo menos uma linha em `escrow_encaminhamento` e não há liberação (C-64) | entrar; sair, não: nem pelo fluxo comum (C-55) nem pela liberação (C-67); sem rota de saída nesta versão (C-68) |

Ordem de leitura, da mais forte para a mais fraca: `liberado`, `em_analise`, `condicao_confirmada`, `aguardando_condicao`. `liberado` e `em_analise` não convivem (C-65 e C-66 não encaminham acordo já pago).

#### `core.escrow_encaminhamento`

Cada motivo que levou o acordo para análise. Só `INSERT`: nada se apaga nem se encerra nesta versão (o fim da análise é D3-24).

| Coluna                  | Tipo          | Regra                                                                                                                                     |
| ----------------------- | ------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `id`                    | `text`        | PK                                                                                                                                        |
| `parceiro_id`           | `text`        | `NOT NULL`                                                                                                                                |
| `acordo_id`             | `text`        | `NOT NULL`; FK composta (`acordo_id`, `parceiro_id`) → `acordo_escrow(id, parceiro_id)`                                                   |
| `acordo_versao`         | `int`         | `NOT NULL`; a versão do acordo em vigor (a última da abertura, C-51)                                                                      |
| `origem`                | `text`        | `NOT NULL`, `CHECK (origem IN ('prazo_vencido','contestacao'))`                                                                           |
| `prazo`                 | `date`        | nulo; em `prazo_vencido`, o prazo da versão do acordo que venceu                                                                          |
| `contestante_papel`     | `text`        | nulo; em `contestacao`, `NOT NULL` e `CHECK (contestante_papel IN ('depositante','beneficiario','responsavel','terceiro'))`               |
| `contestante_nome`      | `text`        | nulo; em `contestacao`, quem contestou, até 120 caracteres                                                                                |
| `referencia_evidencias` | `text`        | `NOT NULL`, até 500 caracteres; onde está a prova (formato da D3-17). No vencimento, o core escreve o prazo, a versão e "sem confirmação" |
| `ator_tipo`, `ator_id`  | `text`        | `NOT NULL`; quem registrou: `operador:<id>` na contestação, `sistema:escrow-vencimento` no vencimento                                     |
| `motivo`                | `text`        | `NOT NULL`; na contestação, o que a parte alega (sem CPF nem CNPJ, R-08 do SDD-10); no vencimento, texto fixo do core                     |
| `requisicao_id`         | `text`        | `NOT NULL`                                                                                                                                |
| `criado_em`             | `timestamptz` | `NOT NULL DEFAULT now()`                                                                                                                  |

`CHECK` de forma: `origem = 'prazo_vencido'` exige `prazo` e proíbe os campos de contestante; `origem = 'contestacao'` exige os dois campos de contestante. **UQ parcial** (`acordo_id`) onde `origem = 'prazo_vencido'`: um acordo vence uma vez só, mesmo que a tarefa rode de novo. Contestações podem ser várias (cada parte pode contestar). Índice: (`parceiro_id`, `criado_em`) para a fila da retaguarda.

**Nenhuma operação no razão.** Encaminhar para análise **não** grava `operacao` nem lançamento; o `operacao.tipo` não ganha tipo novo neste ajuste.

### 3.10 Pedido de encerramento da conta (Ajuste 13, decisão do Tide de 19/12/2026; cartão P113-PO-AJUSTE-13-ENCERRAMENTO; E19/F19.5)

**Em palavras simples:** pedir para encerrar e encerrar são duas coisas. O **pedido** é registrado pela Sinergia mesmo que a conta ainda tenha saldo, dinheiro preso ou operação sem fim; ele fica **aberto** e mostra ao operador o que ainda impede o encerramento. A conta só fica **encerrada** quando alguém conclui o pedido e, conferido tudo de novo naquela hora, nada mais estiver pendente. Até lá a conta continua na situação em que estava (C-81).

#### `core.conta_encerramento_pedido`

| Coluna                   | Tipo          | Regra                                                                                                                                                                                  |
| ------------------------ | ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`                     | `text`        | PK                                                                                                                                                                                     |
| `parceiro_id`            | `text`        | `NOT NULL`                                                                                                                                                                             |
| `conta_id`               | `text`        | `NOT NULL`; FK composta (`conta_id`, `parceiro_id`) → `conta(id, parceiro_id)`                                                                                                         |
| `situacao`               | `text`        | `NOT NULL DEFAULT 'aberto'`, `CHECK (situacao IN ('aberto','concluido','cancelado'))`                                                                                                  |
| `motivo`                 | `text`        | `NOT NULL`; por que se pede o encerramento (sem CPF nem CNPJ, R-08 do SDD-10)                                                                                                          |
| `referencia_pedido`      | `text`        | nulo, até 500 caracteres; onde está o pedido do cliente (protocolo do atendimento, formato da D3-17)                                                                                   |
| `ator_tipo`, `ator_id`   | `text`        | `NOT NULL`; quem registrou (`operador:<id>`)                                                                                                                                           |
| `requisicao_id`          | `text`        | `NOT NULL`                                                                                                                                                                             |
| `criado_em`              | `timestamptz` | `NOT NULL DEFAULT now()`                                                                                                                                                               |
| `pendencias_no_registro` | `text[]`      | `NOT NULL`; o que impedia o encerramento **na hora do registro** (códigos da C-80; vazio se nada impedia). É só histórico: a situação de agora é sempre conferida de novo (C-82, C-83) |
| `fechado_em`             | `timestamptz` | nulo; `CHECK ((situacao = 'aberto') = (fechado_em IS NULL))`                                                                                                                           |
| `fechamento_motivo`      | `text`        | nulo; em `cancelado`, `NOT NULL` (o motivo do cancelamento)                                                                                                                            |

**UQ parcial** (`conta_id`) onde `situacao = 'aberto'`: um pedido aberto por conta. Índice (`parceiro_id`, `situacao`, `criado_em`) para a lista da retaguarda. Só `situacao`, `fechado_em` e `fechamento_motivo` mudam, e só enquanto o pedido está `aberto`; pedido `concluido` ou `cancelado` não muda mais (o histórico fica, P4). Cada mudança tem trilha (8.1).

**Nenhuma operação no razão.** Registrar, consultar, concluir ou cancelar o pedido **não** grava `operacao` nem lançamento; o `operacao.tipo` não ganha tipo novo neste ajuste (C-85).

### 3.11 Comprovante do encerramento efetivo (Ajuste 15, decisão do Tide de 19/12/2026; cartão P115-PO-AJUSTE-15-COMPROVANTE-ENCERRAMENTO; E19/F19.5)

**Em palavras simples:** o **protocolo do pedido** (3.10) só prova que a empresa pediu para encerrar. O **comprovante** prova que a conta **foi** encerrada, e por isso só nasce quando o core confirma o encerramento (C-82). Ele é emitido uma vez, guardado como foi emitido e enviado só para quem pode representar a empresa. Se o envio falhar, a Sinergia reenvia o **mesmo** comprovante; a conta não é reaberta nem encerrada de novo.

#### `core.conta_encerramento_comprovante`

| Coluna                    | Tipo          | Regra                                                                                                                                                                  |
| ------------------------- | ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`                      | `text`        | PK                                                                                                                                                                     |
| `parceiro_id`             | `text`        | `NOT NULL`                                                                                                                                                             |
| `conta_id`                | `text`        | `NOT NULL`, **UQ** (um comprovante por conta: o encerramento é final, C-02); FK composta (`conta_id`, `parceiro_id`) → `conta(id, parceiro_id)`                        |
| `pedido_id`               | `text`        | nulo; o pedido de encerramento concluído junto (3.10), se havia um aberto (C-82)                                                                                       |
| `protocolo`               | `text`        | `NOT NULL`, **UQ**; o protocolo do encerramento, impresso no comprovante; **não** é o id do pedido nem a `referencia_pedido` do atendimento (C-94; formato na D3-28 d) |
| `instituicao_responsavel` | `text`        | `NOT NULL`; nome da instituição que responde pela conta, copiado da configuração do parceiro na hora da emissão (quem é: D3-28 c)                                      |
| `empresa_id`              | `text`        | `NOT NULL`; a empresa titular da conta (SDD-01)                                                                                                                        |
| `empresa_nome`            | `text`        | `NOT NULL`; razão social da titular, copiada na emissão                                                                                                                |
| `empresa_documento`       | `text`        | `NOT NULL`; CNPJ da titular, copiado na emissão (dado sensível, 8.2)                                                                                                   |
| `conta_identificacao`     | `text`        | `NOT NULL`; identificação **protegida** da conta: agência e número com parte dos dígitos escondida (formato na D3-28 d); nunca o número completo                       |
| `encerrada_em`            | `timestamptz` | `NOT NULL`; igual a `conta.encerrada_em` (a data efetiva, C-02)                                                                                                        |
| `emitido_em`              | `timestamptz` | `NOT NULL DEFAULT now()`                                                                                                                                               |
| `ator_tipo`, `ator_id`    | `text`        | `NOT NULL`; quem concluiu o encerramento (`operador:<id>`), o mesmo da trilha `conta.situacao.alterar`                                                                 |

Só `INSERT`: nenhuma coluna muda depois da emissão (C-95). A "cópia" guardada **é** esta linha; o arquivo que vai ao cliente, se houver, é sempre montado a partir dela, por isso o reenvio tem o mesmo conteúdo (o formato do arquivo é a D3-28 a).

#### `core.conta_encerramento_envio`

| Coluna                 | Tipo          | Regra                                                                                                                                         |
| ---------------------- | ------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`                   | `text`        | PK                                                                                                                                            |
| `comprovante_id`       | `text`        | `NOT NULL`; FK → `conta_encerramento_comprovante(id)`                                                                                         |
| `parceiro_id`          | `text`        | `NOT NULL`                                                                                                                                    |
| `tentativa`            | `int`         | `NOT NULL`; 1 na emissão, +1 a cada reenvio; UQ (`comprovante_id`, `tentativa`)                                                               |
| `origem`               | `text`        | `NOT NULL`, `CHECK (origem IN ('emissao','reenvio'))`                                                                                         |
| `destino_pessoa_id`    | `text`        | nulo; a pessoa da empresa titular a quem se envia, conferida na hora como contato autorizado (C-96); nulo quando não havia contato autorizado |
| `canal`                | `text`        | nulo; o canal usado (a lista é a D3-28 a; até a resposta, nenhum valor é fixado)                                                              |
| `situacao`             | `text`        | `NOT NULL DEFAULT 'pendente'`, `CHECK (situacao IN ('pendente','entregue','falhou'))`                                                         |
| `falha_motivo`         | `text`        | nulo; em `falhou`, `NOT NULL` (por exemplo, `sem_contato_autorizado`, `destino_recusou`), sem dado pessoal                                    |
| `ator_tipo`, `ator_id` | `text`        | `NOT NULL`; na emissão, o mesmo do comprovante; no reenvio, o operador que pediu                                                              |
| `motivo`               | `text`        | nulo na emissão; no reenvio, `NOT NULL` (por que se reenvia)                                                                                  |
| `criado_em`            | `timestamptz` | `NOT NULL DEFAULT now()`                                                                                                                      |
| `concluido_em`         | `timestamptz` | nulo; `CHECK ((situacao = 'pendente') = (concluido_em IS NULL))`                                                                              |

**UQ parcial** (`comprovante_id`) onde `situacao = 'pendente'`: um envio em andamento por comprovante. Só `situacao`, `concluido_em` e `falha_motivo` mudam, e só de `pendente` para `entregue` ou `falhou`; envio terminado não muda mais (o histórico fica, P4). **Pendência de reenvio** é o comprovante cujo envio mais recente está `falhou` (C-97). Índice (`parceiro_id`, `situacao`, `criado_em`) para a lista da retaguarda.

**Nenhuma operação no razão.** Emitir, enviar ou reenviar o comprovante **não** grava `operacao` nem lançamento e não muda a situação da conta (C-97).

---

## 4. API do core

Valem as convenções 4.1 do SDD-00: prefixo `/core/v1`, cabeçalhos (`Authorization`, `X-Parceiro`, `X-Ator`, `X-Motivo`, `X-Canal`, `X-Requisicao`, `Idempotency-Key`), corpo até 16 KB, `Cache-Control: no-store`, dinheiro em centavos inteiros, erro em `erroCoreSchema`, toda rota declarada em `rotasCoreV1` e no OpenAPI gerado.

### 4.1 Rotas do IB (token `CORE_TOKEN_BFF`)

Toda rota com `{conta}` confere, nesta ordem: conta existe **no parceiro do `X-Parceiro`** e é `natureza = 'cliente'` (senão `404 conta_inexistente`, R-11); o `X-Ator` é um vínculo ativo dessa conta (C-22, senão o mesmo `404`). Conta `encerrada` só é lida pela retaguarda; no IB devolve o mesmo `404` (C-04).

| Método e rota                                    | Pedido                                        | Resposta 2xx                                           | Erros (seção 7)                                            | Hoje                                                                     |
| ------------------------------------------------ | --------------------------------------------- | ------------------------------------------------------ | ---------------------------------------------------------- | ------------------------------------------------------------------------ |
| `GET /core/v1/contas/{conta}`                    | caminho: `identificadorSchema`                | `200` `contaCoreSchema` + campos novos opcionais (4.3) | 401, 404 `conta_inexistente`                               | `GET /core/contas/{id}`                                                  |
| `GET /core/v1/contas/{conta}/saldo`              | consulta opcional `em` (`z.iso.date()`)       | `200` proposta `saldoCoreSchema`                       | 400, 401, 404                                              | não existe (o BFF tira o saldo de `GET /contas/{id}`)                    |
| `GET /core/v1/contas/{conta}/extrato`            | consulta: proposta `filtrosExtratoCoreSchema` | `200` proposta `paginaExtratoCoreSchema`               | 400 `entrada_invalida`, 401, 404                           | não existe (o BFF filtra e pagina em memória, `apps/bff/src/extrato.ts`) |
| `GET /core/v1/contas/{conta}/lancamentos?de&ate` | consulta: `periodoCoreSchema`                 | `200` `lancamentoCoreSchema[]`                         | 400, 401, 404                                              | existe; **fica só por compatibilidade** até a etapa E3 (10)              |
| `GET /core/v1/contas/{conta}/lancamentos/{id}`   | caminho: `identificadorSchema` duas vezes     | `200` proposta `lancamentoExtratoCoreSchema`           | 401, 404 `conta_inexistente`, 404 `lancamento_inexistente` | não existe (o BFF baixa a lista inteira e procura)                       |
| `GET /core/v1/contas/{conta}/tarifas`            | consulta opcional `competencia` (`aaaa-mm`)   | `200` proposta `tarifasContaCoreSchema`                | 400, 401, 404                                              | não existe (o IB usa dado fixo em `servicos/simulado/tarifas.ts`)        |
| `GET /core/v1/consolidado`                       | nenhum; a pessoa sai do `X-Ator` (C-23)       | `200` proposta `consolidadoCoreSchema`                 | 401                                                        | não existe (o IB usa dado simulado)                                      |

Não há escrita do IB neste SDD: o cliente só **lê** conta, saldo, extrato e tarifas. Débitos e créditos chegam por SDD-04, SDD-05 e cobrança.

### 4.2 Rotas da retaguarda (token `CORE_TOKEN_RETAGUARDA`)

Leitura exige `X-Acesso` ou `X-Motivo` (senão `400 motivo_obrigatorio`; regras do SDD-10) e grava trilha `acesso_dado_cliente` (R-17). Escrita exige `Idempotency-Key` e `X-Ator: operador:<id>` (R-14).

| Método e rota                                                         | Pedido                                                                                          | Resposta 2xx                                                                                                                                 | Erros                                                                                                                                                                                                                                      | Hoje                                                |
| --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------- |
| `GET /core/v1/admin/contas`                                           | consulta: proposta `filtrosContasAdminSchema`                                                   | `200` proposta `paginaContasAdminSchema`                                                                                                     | 400, 401                                                                                                                                                                                                                                   | `GET /core/admin/contas` (sem filtro, devolve tudo) |
| `GET /core/v1/admin/contas/{conta}`                                   | —                                                                                               | `200` proposta `contaAdminSchema`                                                                                                            | 401, 404                                                                                                                                                                                                                                   | não existe                                          |
| `GET /core/v1/admin/contas/{conta}/extrato`                           | igual à rota do IB                                                                              | igual à rota do IB                                                                                                                           | igual                                                                                                                                                                                                                                      | não existe                                          |
| `POST /core/v1/admin/contas`                                          | proposta `aberturaContaCoreSchema`                                                              | `201` proposta `contaAdminSchema`                                                                                                            | 400, 401, 404 `empresa_inexistente`, 404 `perfil_tarifa_inexistente`, 409 `numero_em_uso`, 409 `chave_em_uso`, 422 `acordo_so_em_escrow` e 422 `titular_igual_parceiro` (C-47; Ajuste 08)                                                  | não existe (só semente)                             |
| `GET /core/v1/admin/contas/{conta}/acordo-escrow`                     | —                                                                                               | `200` proposta `acordoEscrowCoreSchema` (versão atual e o que falta, C-50)                                                                   | 401, 404 `conta_inexistente`, 404 `acordo_inexistente`                                                                                                                                                                                     | não existe (Ajuste 08)                              |
| `PUT /core/v1/admin/contas/{conta}/acordo-escrow`                     | proposta `registroAcordoEscrowCoreSchema` (`versaoAtual` ausente só no primeiro registro)       | `200` proposta `acordoEscrowCoreSchema`                                                                                                      | 400, 401, 404, 409 `conflito_versao`, 409 `acordo_fechado` (C-51), 422 `acordo_so_em_escrow`, 422 `titular_igual_parceiro`                                                                                                                 | não existe (Ajuste 08)                              |
| `POST /core/v1/admin/contas/{conta}/acordo-escrow/confirmacao`        | proposta `confirmacaoEscrowCoreSchema`                                                          | `201` proposta `acordoEscrowCoreSchema` (situação `condicao_confirmada`)                                                                     | 400, 401, 404 `conta_inexistente`, 404 `acordo_inexistente`, 409 `condicao_ja_confirmada`, 422 `conta_indisponivel`, 422 `responsavel_divergente` (C-57; Ajuste 09); 422 `prazo_vencido` e 422 `acordo_em_analise` (C-65, C-67; Ajuste 10) | não existe (Ajuste 09)                              |
| `POST /core/v1/admin/contas/{conta}/acordo-escrow/liberacao`          | proposta `liberacaoEscrowCoreSchema`                                                            | `201` proposta `acordoEscrowCoreSchema` (situação `liberado`, com a operação)                                                                | 400, 401, 404, 409 `liberacao_ja_concluida`, 422 `condicao_nao_confirmada`, 422 `saldo_insuficiente`, 422 `conta_indisponivel`, 422 `beneficiario_divergente` (C-58 a C-60; Ajuste 09); 422 `acordo_em_analise` (C-67; Ajuste 10)          | não existe (Ajuste 09)                              |
| `POST /core/v1/admin/contas/{conta}/acordo-escrow/contestacao`        | proposta `contestacaoEscrowCoreSchema`                                                          | `201` proposta `acordoEscrowCoreSchema` (situação `em_analise`)                                                                              | 400, 401, 404 `conta_inexistente`, 404 `acordo_inexistente`, 409 `liberacao_ja_concluida`, 422 `conta_indisponivel` (C-66; Ajuste 10)                                                                                                      | não existe (Ajuste 10)                              |
| `GET /core/v1/admin/acordos-escrow`                                   | consulta: `situacao=em_analise` (único valor aceito na v1), `cursor`, `tamanho` (até 100)       | `200` proposta `paginaAcordosEmAnaliseCoreSchema` (só ids, origem e datas; sem nome nem documento)                                           | 400, 401                                                                                                                                                                                                                                   | não existe (Ajuste 10)                              |
| `POST /core/v1/admin/contas/{conta}/situacao`                         | proposta `situacaoContaCoreSchema`                                                              | `200` proposta `contaAdminSchema`                                                                                                            | 400, 401, 404, 409 `situacao_invalida`, 422 `conta_com_pendencias`, 422 `ativacao_pendente` (C-33), 422 `segunda_aprovacao_exigida` e 409 `solicitacao_aberta_no_alvo` (C-39, C-42; Ajuste 06)                                             | não existe                                          |
| `POST /core/v1/admin/contas/{conta}/encerramento`                     | proposta `pedidoEncerramentoCoreSchema` (`motivo`, `referenciaPedido` opcional) (Ajuste 13)     | `201` proposta `encerramentoContaCoreSchema` (pedido e pendências conferidas no registro, C-79, C-83)                                        | 400, 401, 404, 409 `pedido_encerramento_aberto` (C-79), 422 `conta_indisponivel` (conta `em_abertura` ou `encerrada`, C-79). **Nunca** `422 conta_com_pendencias`: pendência não impede registrar                                          | não existe (Ajuste 13)                              |
| `GET /core/v1/admin/contas/{conta}/encerramento`                      | —                                                                                               | `200` proposta `encerramentoContaCoreSchema` (pedido aberto, ou o último, e as pendências **conferidas agora**, C-83)                        | 401, 404 `conta_inexistente`, 404 `pedido_encerramento_inexistente`                                                                                                                                                                        | não existe (Ajuste 13)                              |
| `POST /core/v1/admin/contas/{conta}/encerramento/cancelamento`        | proposta `cancelamentoEncerramentoCoreSchema` (`motivo`) (Ajuste 13)                            | `200` proposta `encerramentoContaCoreSchema` (situação `cancelado`)                                                                          | 400, 401, 404 `pedido_encerramento_inexistente` (não há pedido aberto) (C-86; D3-26 c)                                                                                                                                                     | não existe (Ajuste 13)                              |
| `GET /core/v1/admin/contas/{conta}/encerramento/comprovante`          | —                                                                                               | `200` proposta `comprovanteEncerramentoCoreSchema` (o comprovante como foi emitido e todos os envios, com a situação de cada um, C-95, C-97) | 401, 404 `conta_inexistente`, 404 `comprovante_inexistente` (conta não encerrada, ou encerrada antes deste ajuste, C-93)                                                                                                                   | não existe (Ajuste 15)                              |
| `POST /core/v1/admin/contas/{conta}/encerramento/comprovante/reenvio` | proposta `reenvioComprovanteCoreSchema` (`motivo`) (Ajuste 15)                                  | `201` proposta `comprovanteEncerramentoCoreSchema` (com o envio novo `pendente`)                                                             | 400, 401, 404 `comprovante_inexistente`, 409 `envio_em_andamento` (já há envio `pendente`, C-97)                                                                                                                                           | não existe (Ajuste 15)                              |
| `GET /core/v1/admin/comprovantes-encerramento/{protocolo}`            | caminho: o protocolo (C-94)                                                                     | `200` conta, data efetiva e situação do último envio, para conferir um protocolo apresentado (C-94)                                          | 401, 404 `comprovante_inexistente` (protocolo de outro parceiro também dá `404`, R-11)                                                                                                                                                     | não existe (Ajuste 15)                              |
| `GET /core/v1/admin/contas/{conta}/bloqueios`                         | consulta opcional `abertos=true`                                                                | `200` proposta `bloqueioCoreSchema[]`                                                                                                        | 401, 404                                                                                                                                                                                                                                   | não existe                                          |
| `POST /core/v1/admin/contas/{conta}/bloqueios`                        | proposta `novoBloqueioCoreSchema`                                                               | `201` proposta `bloqueioCoreSchema`                                                                                                          | 400, 401, 404, 409 `chave_em_uso`, 422 `conta_indisponivel`                                                                                                                                                                                | não existe                                          |
| `POST /core/v1/admin/bloqueios/{bloqueio}/liberacoes`                 | proposta `liberacaoBloqueioCoreSchema`                                                          | `201` proposta `bloqueioCoreSchema`                                                                                                          | 400, 401, 404 `bloqueio_inexistente`, 409 `bloqueio_encerrado`, 422 `valor_acima_do_bloqueado`                                                                                                                                             | não existe                                          |
| `GET /core/v1/admin/perfis-tarifa`                                    | —                                                                                               | `200` proposta `perfilTarifaCoreSchema[]` (versão vigente e próxima, se houver)                                                              | 401                                                                                                                                                                                                                                        | não existe                                          |
| `POST /core/v1/admin/perfis-tarifa`                                   | proposta `novoPerfilTarifaCoreSchema` (nome + primeira versão)                                  | `201` proposta `perfilTarifaCoreSchema`                                                                                                      | 400, 401, 409 `nome_em_uso`                                                                                                                                                                                                                | não existe                                          |
| `POST /core/v1/admin/perfis-tarifa/{perfil}/versoes`                  | proposta `novaVersaoPerfilTarifaCoreSchema`                                                     | `201` proposta `perfilTarifaCoreSchema`                                                                                                      | 400, 401, 404, 409 `conflito_versao`, 422 `vigencia_invalida`                                                                                                                                                                              | não existe                                          |
| `POST /core/v1/admin/contas/{conta}/perfil-tarifa`                    | proposta `trocaPerfilTarifaCoreSchema`                                                          | `200` proposta `contaAdminSchema`                                                                                                            | 400, 401, 404, 409 `conflito_versao`, 422 `vigencia_invalida`, 422 `conta_indisponivel`                                                                                                                                                    | não existe                                          |
| `GET /core/v1/admin/contas/{conta}/tarifas`                           | consulta: `situacao` (`pendente`, `cobrada`, `isentada`, `gratuita`) e `competencia`, opcionais | `200` proposta `tarifaCoreSchema[]`                                                                                                          | 400, 401, 404                                                                                                                                                                                                                              | não existe                                          |
| `POST /core/v1/admin/tarifas/{tarifa}/isencao`                        | proposta `isencaoTarifaCoreSchema`                                                              | `201` proposta `tarifaCoreSchema`                                                                                                            | 400, 401, 404 `tarifa_inexistente`, 409 `tarifa_ja_isentada`, 422 `tarifa_gratuita`                                                                                                                                                        | não existe                                          |

O ajuste de saldo (`POST /core/v1/admin/ajustes`) e o estorno continuam como no SDD-00, com uma diferença: débito respeita o **disponível** (C-08).

### 4.3 Propostas de contrato (não editar o pacote neste cartão)

Arquivo novo proposto: `packages/contratos/src/core-extrato.ts` (o arquiteto cria num cartão próprio, como a F0 do SDD-00). Usa `centavosSchema`, `centavosPositivosSchema`, `chaveIdempotenciaSchema` e `operacaoCoreSchema` propostos no SDD-00 4.3.

```ts
// Situação e modelo da conta (3.1).
// 'em_abertura': Ajuste 01 (P101-PO-AJUSTE-01-ATIVACAO-CONTA), regra C-33.
export const situacaoContaSchema = z.enum(['em_abertura', 'ativa', 'bloqueada', 'encerrada'])
export const modeloContaSchema = z.enum(['movimento', 'escrow'])

// Saldo (3.1). disponivelCentavos = saldoCentavos - bloqueadoCentavos.
export const saldoCoreSchema = z.object({
  conta: identificadorSchema,
  saldoCentavos: centavosSchema.nonnegative(),
  bloqueadoCentavos: centavosSchema.nonnegative(),
  disponivelCentavos: centavosSchema.nonnegative(),
  em: z.iso.date().nullable(), // null = agora; data = saldoCentavos no fim daquele dia; bloqueado e disponível são sempre os de agora (C-07)
  versao: z.int().nonnegative(), // conta.versao no momento da leitura
})

// Lançamento como aparece no extrato: o lancamentoCoreSchema de hoje + os opcionais
// que o SDD-00 propôs, aqui obrigatórios.
export const lancamentoExtratoCoreSchema = lancamentoCoreSchema.extend({
  operacao: identificadorSchema,
  dataContabil: z.iso.date(),
  saldoAposCentavos: centavosSchema.nonnegative(),
  efetivadoEm: z.iso.datetime({ offset: true }),
})

// Filtros do extrato (o que o BFF recebe em listarLancamentosSchema, já em centavos).
export const filtrosExtratoCoreSchema = z
  .strictObject({
    de: z.iso.date().optional(),
    ate: z.iso.date().optional(),
    canais: z.array(canalLancamentoSchema).max(canalLancamentoSchema.options.length).optional(),
    tipo: textoSchema.optional(),
    movimento: z.enum(['tudo', 'entradas', 'saidas']).optional(),
    minCentavos: centavosSchema.nonnegative().optional(),
    maxCentavos: centavosSchema.nonnegative().optional(),
    q: z.string().trim().min(1).max(100).optional(),
    pagina: z.int().positive().optional(),
    tamanho: z.int().positive().max(100).optional(),
  })
  .refine(({ de, ate }) => !de || !ate || de <= ate, { path: ['ate'] })
  .refine(
    ({ minCentavos, maxCentavos }) =>
      minCentavos === undefined || maxCentavos === undefined || minCentavos <= maxCentavos,
    { path: ['maxCentavos'] },
  )
// Período máximo e padrão: C-11 e D3-07.

export const paginaExtratoCoreSchema = z.object({
  itens: z.array(lancamentoExtratoCoreSchema),
  total: z.int().nonnegative(),
  pagina: z.int().positive(),
  tamanho: z.int().positive(),
  de: z.iso.date(), // período efetivo (com o padrão aplicado)
  ate: z.iso.date(),
  entradasCentavos: centavosSchema.nonnegative(), // soma do conjunto filtrado inteiro, não só da página
  saidasCentavos: centavosSchema.nonnegative(),
  saldoInicialCentavos: centavosSchema.nonnegative(), // saldo no fim do dia anterior a `de`
  saldoFinalCentavos: centavosSchema.nonnegative(), // saldo no fim do dia `ate`
})

// Bloqueio (3.2 e 3.3).
export const tipoBloqueioSchema = z.enum(['judicial', 'administrativo', 'garantia', 'cautelar_pix']) // cautelar_pix: SDD-05, só o core cria (MED)
export const novoBloqueioCoreSchema = z.strictObject({
  tipo: tipoBloqueioSchema,
  valorCentavos: centavosPositivosSchema,
  referencia: identificadorSchema.optional(),
  motivo: textoSchema,
})
export const liberacaoBloqueioCoreSchema = z.strictObject({
  valorCentavos: centavosPositivosSchema.optional(), // ausente = libera todo o restante
  motivo: textoSchema,
})
export const bloqueioCoreSchema = z.object({
  id: identificadorSchema,
  conta: identificadorSchema,
  tipo: tipoBloqueioSchema,
  valorSolicitadoCentavos: centavosPositivosSchema,
  valorBloqueadoCentavos: centavosSchema.nonnegative(),
  restanteCentavos: centavosSchema.nonnegative(),
  referencia: identificadorSchema.nullable(),
  criadoEm: z.iso.datetime({ offset: true }),
  liberacoes: z.array(
    z.object({
      valorCentavos: centavosPositivosSchema,
      motivo: textoSchema,
      criadoEm: z.iso.datetime({ offset: true }),
    }),
  ),
})

// Conta na retaguarda e mudanças de situação.
export const contaAdminSchema = contaCoreSchema.extend({
  parceiro: identificadorSchema,
  empresa: identificadorSchema,
  modelo: modeloContaSchema,
  categoria: textoSchema.nullable(),
  situacao: situacaoContaSchema,
  situacaoDesde: z.iso.datetime({ offset: true }),
  // Ajuste 12 (P112-PO-AJUSTE-12-BLOQUEIO-FRAUDE), C-72: só na retaguarda; nunca vai para o IB (C-77).
  situacaoCausa: causaBloqueioContaSchema.nullable(),
  bloqueadoCentavos: centavosSchema.nonnegative(),
  abertaEm: z.iso.date(),
  encerradaEm: z.iso.date().nullable(),
  perfilTarifa: identificadorSchema,
  perfilTarifaVersao: z.int().positive(), // Ajuste 07 (P107-PO-AJUSTE-07-TARIFARIO-PADRAO), C-43
  tarifasPendentes: z.int().nonnegative(),
})
export const aberturaContaCoreSchema = z.strictObject({
  empresa: identificadorSchema,
  titular: textoSchema,
  modelo: modeloContaSchema.default('movimento'),
  categoria: textoSchema.optional(),
  perfilTarifa: identificadorSchema.optional(), // ausente = tarifas.perfilPadrao da configuração do parceiro
  agencia: identificadorSchema.optional(), // ausente = banco.agenciaPadrao
  numero: identificadorSchema.optional(), // ausente = o core gera (D3-11)
  // Ajuste 08 (P108-PO-AJUSTE-08-ESCROW-ABERTURA), C-47: só com modelo 'escrow'; pode vir incompleto (C-50).
  acordoEscrow: dadosAcordoEscrowRascunhoSchema.optional(),
})
export const situacaoContaCoreSchema = z.strictObject({
  situacao: situacaoContaSchema,
  motivo: textoSchema,
  // Ajuste 05 (P105-PO-AJUSTE-05-OPERADOR-ATIVACAO), C-37: obrigatório só em em_abertura → ativa.
  referenciaEvidencias: textoSchema.optional(),
  // Ajuste 06 (P106-PO-AJUSTE-06-SEGUNDA-APROVACAO), C-39: sem campo novo; com a segunda aprovação
  // ligada, esta rota recusa a ativação e ela vira a solicitação `conta.ativar` do SDD-08.
  // Ajuste 12 (P112-PO-AJUSTE-12-BLOQUEIO-FRAUDE), C-72: só em ativa → bloqueada; 'suspeita_fraude'
  // marca o bloqueio operacional por fraude; ausente = bloqueio sem causa registrada, como hoje.
  // Em outra transição: 400 entrada_invalida. Lista de causas: D3-25 a.
  causa: causaBloqueioContaSchema.optional(),
})
// Ajuste 12: declarado antes de contaAdminSchema no arquivo real.
export const causaBloqueioContaSchema = z.enum(['suspeita_fraude'])
export const filtrosContasAdminSchema = z.strictObject({
  parceiro: identificadorSchema.optional(), // X3: coluna e filtro de Parceiro
  situacao: situacaoContaSchema.optional(),
  modelo: modeloContaSchema.optional(),
  busca: z.string().trim().min(1).max(100).optional(), // titular, número
  pagina: z.int().positive().optional(),
  tamanho: z.int().positive().max(200).optional(),
})
export const paginaContasAdminSchema = paginaSchema(contaAdminSchema)

// Escrow v1 (3.7). Ajuste 08 (P108-PO-AJUSTE-08-ESCROW-ABERTURA), C-47 a C-54.
// Declarado antes de aberturaContaCoreSchema no arquivo real.
export const modeloAcordoEscrowSchema = z.enum(['condicao_unica']) // lista fechada; sem editor (C-48)
const documentoSchema = z.string().regex(/^(\d{11}|\d{14})$/) // CPF ou CNPJ, só dígitos; DV conferido no core
export const dadosAcordoEscrowSchema = z.strictObject({
  operacao: z.strictObject({
    referencia: z.string().trim().min(1).max(60),
    descricao: textoSchema,
  }),
  depositante: z.strictObject({ nome: textoSchema, documento: documentoSchema }),
  beneficiario: z.strictObject({ nome: textoSchema, documento: documentoSchema }),
  valorCentavos: centavosPositivosSchema,
  prazo: z.iso.date(),
  condicao: z.strictObject({ evento: z.string().trim().min(1).max(200) }), // uma só condição
  responsavel: z.strictObject({
    papel: z.enum(['depositante', 'beneficiario', 'terceiro']),
    nome: textoSchema,
    cpf: z.string().regex(/^\d{11}$/),
  }),
  observacao: z.string().trim().max(1000).optional(), // só explica; nenhuma regra lê (C-48)
})
// Rascunho: a proposta em abertura pode ser salva sem todos os campos (C-34, C-50).
// O zod 4 não tem deepPartial: o cartão E0 escreve à mão a versão com cada campo e subcampo opcional.
export const dadosAcordoEscrowRascunhoSchema = dadosAcordoEscrowSchema.partial()
export const registroAcordoEscrowCoreSchema = z.strictObject({
  versaoAtual: z.int().positive().optional(), // trava otimista; ausente só no primeiro registro
  dados: dadosAcordoEscrowRascunhoSchema,
  motivo: textoSchema,
})
export const acordoEscrowCoreSchema = z.object({
  id: identificadorSchema,
  conta: identificadorSchema,
  empresa: identificadorSchema, // titular: a empresa da conta
  parceiro: identificadorSchema,
  modelo: modeloAcordoEscrowSchema,
  modeloVersao: z.int().positive(), // gravada no registro; não muda (C-49)
  versao: z.int().positive(),
  dados: dadosAcordoEscrowRascunhoSchema,
  faltando: z.array(z.string()), // caminhos dos campos obrigatórios vazios (C-50); [] = completo
  fechado: z.boolean(), // true depois que a conta sai de em_abertura (C-51)
  atualizadoEm: z.iso.datetime({ offset: true }),
  // Ajuste 09 (P109-PO-AJUSTE-09-ESCROW-LIBERACAO), 3.8: campos opcionais, não quebram quem já lê.
  // Ajuste 10 (P110-PO-AJUSTE-10-ESCROW-VENCIMENTO), 3.9: acrescenta 'em_analise'.
  situacaoFinanceira: z
    .enum(['aguardando_condicao', 'condicao_confirmada', 'em_analise', 'liberado'])
    .optional(),
  confirmacao: z
    .object({
      id: identificadorSchema,
      acordoVersao: z.int().positive(),
      confirmadaEm: z.iso.datetime({ offset: true }),
    })
    .nullable()
    .optional(),
  liberacao: z
    .object({
      id: identificadorSchema,
      operacao: identificadorSchema, // a operação escrow_liberacao no razão
      contaDestino: identificadorSchema,
      valorCentavos: centavosPositivosSchema,
      liberadaEm: z.iso.datetime({ offset: true }),
    })
    .nullable()
    .optional(),
  // Ajuste 10, C-64: os motivos que levaram à análise, do mais antigo ao mais novo. Opcional, não quebra quem já lê.
  encaminhamentos: z
    .array(
      z.object({
        id: identificadorSchema,
        origem: z.enum(['prazo_vencido', 'contestacao']),
        acordoVersao: z.int().positive(),
        registradoEm: z.iso.datetime({ offset: true }),
      }),
    )
    .optional(),
})
// Ajuste 09 (P109-PO-AJUSTE-09-ESCROW-LIBERACAO), C-57: registra a condição confirmada; não move dinheiro.
export const confirmacaoEscrowCoreSchema = z.strictObject({
  responsavelCpf: z.string().regex(/^\d{11}$/), // tem de ser o responsável da versão do acordo
  referenciaEvidencias: z.string().trim().min(1).max(500), // D3-17
  motivo: textoSchema,
})
// Ajuste 09, C-58 a C-60: o pagamento único. Sem campo de valor: o valor é sempre o do acordo.
export const liberacaoEscrowCoreSchema = z.strictObject({
  contaDestino: identificadorSchema, // conta do mesmo parceiro cujo titular tem o documento do beneficiário (D3-23 b)
  motivo: textoSchema,
})
// Ajuste 10 (P110-PO-AJUSTE-10-ESCROW-VENCIMENTO), C-66: registra a contestação e encaminha para análise.
// Não move dinheiro e não traz destino, valor nem conta: o destino é D3-24.
export const contestacaoEscrowCoreSchema = z.strictObject({
  contestantePapel: z.enum(['depositante', 'beneficiario', 'responsavel', 'terceiro']),
  contestanteNome: z.string().trim().min(1).max(120),
  referenciaEvidencias: z.string().trim().min(1).max(500), // D3-17
  motivo: textoSchema, // o que a parte alega; sem CPF nem CNPJ (R-08 do SDD-10)
})
// Ajuste 10, fila da retaguarda: sem nome nem documento das partes.
export const paginaAcordosEmAnaliseCoreSchema = z.object({
  itens: z.array(
    z.object({
      acordo: identificadorSchema,
      conta: identificadorSchema,
      parceiro: identificadorSchema,
      origens: z.array(z.enum(['prazo_vencido', 'contestacao'])).min(1),
      emAnaliseDesde: z.iso.datetime({ offset: true }), // o encaminhamento mais antigo
    }),
  ),
  proximoCursor: z.string().nullable(),
})

// Tarifário (3.4).
export const itemTarifaCoreSchema = z.strictObject({
  servico: z.string().regex(/^[a-z0-9-]{1,50}$/),
  valorCentavos: centavosSchema.nonnegative(),
  gratuitasMes: z.int().nonnegative(),
})
export const versaoPerfilTarifaSchema = z.strictObject({
  pacoteNome: textoSchema,
  mensalidadeCentavos: centavosSchema.nonnegative(),
  inclui: z.array(textoSchema).max(30),
  itens: z.array(itemTarifaCoreSchema).max(100), // sem serviço repetido (refine)
  vigenteDesde: z.iso.date(),
})
export const novoPerfilTarifaCoreSchema = z.strictObject({
  nome: textoSchema,
  versao: versaoPerfilTarifaSchema,
  motivo: textoSchema,
})
export const novaVersaoPerfilTarifaCoreSchema = z.strictObject({
  versaoAtual: z.int().positive(), // trava otimista (SDD-00 6.3)
  versao: versaoPerfilTarifaSchema,
  motivo: textoSchema,
})
export const perfilTarifaCoreSchema = z.object({
  id: identificadorSchema,
  nome: textoSchema,
  versaoVigente: versaoPerfilTarifaSchema.extend({ versao: z.int().positive() }),
  proximaVersao: versaoPerfilTarifaSchema.extend({ versao: z.int().positive() }).nullable(),
})
export const trocaPerfilTarifaCoreSchema = z.strictObject({
  perfil: identificadorSchema,
  versao: z.int().positive().optional(), // Ajuste 07, C-45: ausente = versão do perfil vigente em `desde`
  desde: z.iso.date(), // C-16
  motivo: textoSchema,
})
export const situacaoTarifaSchema = z.enum(['gratuita', 'pendente', 'cobrada', 'isentada'])
export const tarifaCoreSchema = z.object({
  id: identificadorSchema,
  conta: identificadorSchema,
  servico: identificadorSchema,
  nomeServico: textoSchema,
  competencia: z.string().regex(/^\d{4}-\d{2}$/),
  ordemNoMes: z.int().positive(),
  valorCentavos: centavosSchema.nonnegative(),
  situacao: situacaoTarifaSchema,
  dataContabil: z.iso.date(),
  operacaoOrigem: identificadorSchema.nullable(),
  operacaoCobranca: identificadorSchema.nullable(),
})
export const isencaoTarifaCoreSchema = z.strictObject({ motivo: textoSchema })

// O que o IB lê em Tarifas (o BFF converte para tarifasContaSchema, em reais).
export const tarifasContaCoreSchema = z.object({
  perfil: identificadorSchema,
  versao: z.int().positive(), // Ajuste 07, C-43: a versão aplicada à conta, não a mais nova do perfil
  pacote: z.object({
    nome: textoSchema,
    mensalidadeCentavos: centavosSchema.nonnegative(),
    inclui: z.array(textoSchema),
  }),
  avulsas: z.array(
    z.object({
      id: identificadorSchema, // o codigo do serviço
      servico: textoSchema,
      valorCentavos: centavosSchema.nonnegative(),
      gratuitas: z.int().nonnegative(),
      usadasNoMes: z.int().nonnegative(),
    }),
  ),
  competencia: z.string().regex(/^\d{4}-\d{2}$/),
  cobradasNoMesCentavos: centavosSchema.nonnegative(),
  pendentesCentavos: centavosSchema.nonnegative(),
})

// Multicontas (C-23 a C-25). A pessoa sai do X-Ator; nada de usuario no pedido.
export const consolidadoCoreSchema = z.object({
  dataContabil: z.iso.date(),
  contas: z.array(
    z.object({
      conta: identificadorSchema,
      agencia: identificadorSchema,
      numero: identificadorSchema,
      titular: textoSchema,
      cnpjMascarado: z.string().regex(/^\d{2}\.\*{3}\.\*{3}\/\*{4}-\d{2}$/),
      situacao: situacaoContaSchema,
      saldoCentavos: centavosSchema.nonnegative(),
      bloqueadoCentavos: centavosSchema.nonnegative(),
      disponivelCentavos: centavosSchema.nonnegative(),
      entradasDiaCentavos: centavosSchema.nonnegative(),
      saidasDiaCentavos: centavosSchema.nonnegative(),
    }),
  ),
})
```

Mudanças propostas em schemas que **já existem**:

| Schema                                    | Mudança                                                                                                                                                                                                     | Quebra?                                                                                                          |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `contaCoreSchema`                         | campos opcionais `situacao`, `bloqueadoCentavos`, `disponivelCentavos`, `categoria`                                                                                                                         | não (opcionais)                                                                                                  |
| `configuracaoParceiroSchema` (SDD-00 4.3) | campo `tarifas: { perfilPadrao: identificadorSchema, diaCobrancaMensalidade: z.int().min(1).max(28) }` com padrão. `produtos` não ganha `tarifas`: a tela de Tarifas é só leitura e existe em todo parceiro | não (campo novo com padrão; versão do schema sobe, SDD-00 seção 8)                                               |
| `operacaoCoreSchema.tipo` (SDD-00 4.3)    | acrescenta `tarifa`, `tarifa_devolucao` e `escrow_liberacao` (Ajuste 09, 3.8)                                                                                                                               | não para quem envia; quem faz `switch` exaustivo no tipo precisa tratar os dois                                  |
| `tarifasContaSchema` (IB)                 | campos opcionais `competencia`, `cobradasNoMes`, `pendentes` (reais) e, em cada avulsa, `usadasNoMes`                                                                                                       | não (opcionais)                                                                                                  |
| `contaConsolidadaSchema` (IB)             | campo opcional `bloqueado` (reais)                                                                                                                                                                          | não                                                                                                              |
| `MulticontasServico.consolidado` (IB)     | o parâmetro `usuario` sai: o BFF usa a pessoa da sessão (ADR-001 4.3)                                                                                                                                       | **sim** para o front: a assinatura muda. Plano: o BFF aceita e ignora `usuario` na E3; o front tira depois da E3 |
| `lancamentoSchema` (IB)                   | campos opcionais `saldoApos` e `operacao`                                                                                                                                                                   | não                                                                                                              |
| `paginaLancamentosSchema` (IB)            | campos opcionais `saldoInicial` e `saldoFinal`                                                                                                                                                              | não                                                                                                              |

---

## 5. Regras e invariantes

Numeradas como **C-NN** (contas) para não colidir com R-01 a R-23 do SDD-00, que continuam valendo.

**Situação da conta**

- **C-01.** Situações: `em_abertura` (proposta salva pela Sinergia, ainda **sem movimentação real**: não aceita lançamento nenhum, nem crédito nem débito; C-33), `ativa` (movimenta), `bloqueada` (aceita **crédito**, recusa **débito** pedido pelo cliente ou pela retaguarda, exceto cobrança de tarifa, C-19; ver D3-02), `encerrada` (não aceita lançamento nenhum). Lançar em conta fora do permitido: `422 conta_indisponivel` (R-12 do SDD-00 fica refinada por esta regra).
- **C-02.** Transições permitidas: `em_abertura → ativa` (só com a C-33 cumprida), `em_abertura → encerrada` (desistência da abertura), `ativa → bloqueada`, `bloqueada → ativa`, `ativa → encerrada`, `bloqueada → encerrada`. **`encerrada` é final**: pedido de sair dela é `409 situacao_invalida`. Pedir a situação em que a conta já está também é `409 situacao_invalida` (evita trilha vazia).
- **C-03.** Encerrar exige, com a conta travada: saldo 0, bloqueado 0, nenhuma tarifa pendente e nenhum agendamento futuro (consulta ao módulo do SDD-04; até ele existir, a condição é verdadeira). Faltando qualquer uma: `422 conta_com_pendencias`, com `detalhes` dizendo quais (`saldo`, `bloqueio`, `tarifa_pendente`, `agendamento`), sem valores. **Ajuste 13 (P113-PO-AJUSTE-13-ENCERRAMENTO):** a lista ganha mais duas condições, operação em andamento sem resultado final e acordo escrow não liquidado (C-80, `detalhes` `operacao_em_andamento` e `escrow_nao_liquidado`); a pendência impede **encerrar**, não impede **registrar o pedido** (C-79).
- **C-04.** Conta `encerrada` continua legível para sempre (extrato, saldo 0, tarifas) **na retaguarda**: nada é apagado (P4). No IB ela não é lida: toda rota do IB com `{conta}` de uma conta `encerrada` devolve `404 conta_inexistente`, a conta não aparece na lista de contas e fica fora do consolidado (C-23 a C-25); por isso a C-22 nunca aceita o vínculo de conta encerrada no IB. Segue a recomendação da D3-03; se o Tide escolher a alternativa da D3-03, esta regra, a C-22 e o TC-07 mudam juntos.
- **C-05.** Empresa suspensa (Q14.11) não muda a situação da conta: o bloqueio é no login e no BFF (SDD-01). O core recusa as rotas do IB para contas de empresa suspensa com `404 conta_inexistente` (mesmo corpo de conta inexistente) e continua atendendo a retaguarda.

**Saldo**

- **C-06.** `disponível = saldo − bloqueado`. O core nunca grava o disponível; sempre calcula na leitura.
- **C-07.** Saldo numa data `d` (`GET /saldo?em=d` e saldo inicial e final do extrato) é o `saldo_apos_centavos` do último lançamento da conta com `data_contabil <= d`, ou 0 se não houver. Bloqueio não tem histórico de saldo por data nesta versão: com `em`, `bloqueadoCentavos` e `disponivelCentavos` vêm do momento da leitura. `em` no futuro: `400 entrada_invalida`.
- **C-08.** Todo **débito** em conta de cliente (transferência, Pix, ajuste a débito, estorno que debita, cobrança de tarifa) exige `valor <= disponível`, conferido com a conta travada. Falta: `422 saldo_insuficiente` (mesmo código de hoje; a mensagem não diz que há bloqueio). Isto substitui o "saldo nunca negativo" do R-09 pelo mais forte "nunca abaixo do bloqueado", que o implica.
  - **C-08a. Só a conferência junto com o débito vale** (decisão do Tide, 19/12/2026; Ajuste 22, cartão P122-PO-AJUSTE-22-AGENDAMENTO-SEM-RESERVA). Quem confere disponível e bloqueios é o core de contas, **na mesma operação** que grava o débito (conta travada, como acima). Um saldo lido antes (por `GET /saldo`, pelo BFF, pela tarefa de agendados ou pelo Pix) só informa e nunca autoriza um débito. Agendamento comum não reserva nem muda o disponível (SDD-04 R4-34a; SDD-05 R5-66a). Os outros serviços pedem saldo e débito pelo contrato do core de contas; nenhum lê direto as tabelas de lançamentos e bloqueios.
- **C-09.** O saldo que o IB mostra como "saldo" no contrato de hoje (`contaBancariaSchema.saldo`, `saldoSchema.saldo`) continua sendo o **contábil** até a D3-01 ser respondida; o disponível e o bloqueado vão em campos novos.

**Extrato**

- **C-10.** O extrato do core lista só **lançamentos efetivados** da conta. Lançamento futuro e agendamento cancelado são do SDD-04; o BFF junta as duas listas quando o filtro pede `futuros` ou `status = futuro | cancelado`.
- **C-11.** Período: filtra por `data_contabil` (que é o `data` do contrato). Sem `de` nem `ate`: os últimos 30 dias até hoje. Só `de`: até hoje. Só `ate`: 30 dias antes de `ate`. Período maior que 366 dias: `400 entrada_invalida` com `detalhes[0].campo = 'de'`. `ate` no futuro é trocado por hoje (não é erro). Padrões e limite: D3-07.
- **C-12.** Ordem: do mais recente para o mais antigo por `versao_conta` desc, que é a ordem de efetivação na conta, total e estável. Duas consultas iguais sem lançamento novo no meio devolvem as mesmas páginas.
- **C-13.** Filtros, todos combinados com "e": `canais` (qualquer um da lista); `tipo` (igual, sem diferenciar maiúsculas); `movimento = entradas` (`valor > 0`), `saidas` (`valor < 0`), `tudo` ou ausente (os dois); `minCentavos` e `maxCentavos` sobre o **valor absoluto**, com as pontas incluídas; `q` procura, sem acento e sem diferenciar maiúsculas, em `tipo` e `contraparte` (igual ao BFF de hoje), como "contém".
- **C-14.** Paginação: `pagina` padrão 1, `tamanho` padrão 20, máximo 100 (igual a `filtrosPaginaSchema`). `total`, `entradasCentavos` e `saidasCentavos` são do conjunto filtrado inteiro, não só da página (igual ao BFF de hoje). Página além da última devolve `itens: []` com o `total` certo (não é erro). `saldoInicialCentavos` e `saldoFinalCentavos` são da **conta** no período, sem os outros filtros.
  - **C-14a. Corte `ateVersao`** (P-10 do mapa `core-mapa-aderencia-contas.md`, aceita pelo Tide em 22/12; ajuste T-2, cartão P191). Página e tamanho ficam como acima, com um corte fixo: a primeira resposta devolve `ateVersao`, a maior `versao_conta` da conta naquela hora, e as páginas seguintes da mesma consulta filtram `versao_conta <= ateVersao`. Assim um lançamento nunca aparece duas vezes nem some enquanto se pagina (RN-17.25; CC-RN-50). Lançamento gravado depois do corte só aparece numa consulta nova. Usa o índice e a unicidade de `versao_conta` que já existem (`0001`), sem migração. O nome e o formato do campo na consulta e na resposta são os que o item C-0 (P185) publicar em `filtrosExtratoCoreSchema` e `paginaExtratoCoreSchema`.

**Tarifas**

- **C-15.** Uma versão nova de perfil de tarifa vale a partir de `vigenteDesde` **para as contas abertas ou trocadas para ela dali em diante**; conta que já existe continua na versão que tem (C-44, Ajuste 07). `vigenteDesde` tem de ser **depois de hoje** (data contábil do parceiro); senão `422 vigencia_invalida`. Não se muda tarifa com efeito no passado nem no dia corrente. Antecedência mínima para aumento: D3-08.
- **C-16.** A troca de perfil de uma conta vale a partir de `desde`, também depois de hoje. Mudança no meio do mês: os usos a partir de `desde` seguem o perfil novo, e a contagem de gratuidades **continua** na competência (a cota não recomeça; o perfil novo diz só o limite).
- **C-17.** Quando um módulo efetiva uma operação tarifável, ele chama, **na mesma transação e com a conta travada**, `registrarUso(tx, { conta, servico, origemOperacao })` (ou `origemBoleto` no lugar de `origemOperacao`, para a tarifa de boleto emitido do SDD-07; alinhamento de 19/12). A função: acha a linha de `conta_perfil_tarifa` vigente na data contábil e usa o perfil **e a versão gravados nela** (Ajuste 07, C-43); se o serviço não está na versão, não grava nada; senão conta os usos do serviço na competência (`ordem = quantidade + 1`), marca `gratuita` se `ordem <= gratuitas_mes`, e grava a linha em `core.tarifa` com o valor da versão (0 se gratuita).
- **C-18.** A **cobrança** de tarifa não acontece na transação do cliente: a linha de `core.tarifa` nasce pendente e o **cobrador** (tarefa do core, a cada minuto) cobra. Assim a transferência do cliente não trava a conta interna de tarifas e nunca falha por causa da tarifa. O cobrador, por conta, em ordem de `criada_em` (a mais antiga primeiro): trava a conta e `interna:{parceiro}:tarifas` (em ordem de id, SDD-00 6.1); se `valor <= disponível`, grava a operação `tarifa` (−valor na conta, +valor na interna, `canal = 'Tarifa'`, `tipo = 'Tarifa ' + nome do serviço`, `contraparte` = nome do parceiro, `descricao` = nome do serviço e competência) e a baixa `cobrada`; se não, **para naquela conta** (fila estrita: a mais antiga primeiro) e tenta no próximo ciclo. Ver D3-06 sobre cobrar em parte.
- **C-19.** Conta `bloqueada` ainda paga tarifa (é débito do banco, não do cliente), sempre dentro do disponível. Conta `encerrada` não gera uso nem mensalidade, e o cobrador ignora tarifa dela (que não deveria existir, C-03).
- **C-20.** Isentar: tarifa **pendente** ganha baixa `isentada` com motivo. Tarifa **cobrada** ganha uma operação `tarifa_devolucao` (+valor na conta, −valor na interna) e a resposta mostra a situação `isentada`; a baixa `cobrada` original fica (P4), e a situação derivada passa a considerar a devolução (`tarifa_id` na `operacao.pedido` da devolução; uma devolução só por tarifa, com UQ parcial em `operacao` sobre `pedido->>'tarifa'` onde `tipo = 'tarifa_devolucao'`). Isentar tarifa gratuita: `422 tarifa_gratuita`; isentar de novo: `409 tarifa_ja_isentada`. **Isenção automática (alinhamento de 19/12, SDD-05 R5-26):** quando a operação que gerou a tarifa é rejeitada ou devolvida pelo próprio sistema (por exemplo, Pix rejeitado pelo SPI), o módulo dono isenta na mesma transação da rejeição, com ator `sistema` e motivo fixo `"Operação rejeitada: <id>"`; a regra de pendente e cobrada acima vale igual.
- **C-17a.** `tarifaPrevista(conta, servico)` (alinhamento de 19/12, pedido do SDD-05): função **só de leitura**, sem trava, que devolve `{ valorCentavos, gratuita, ordem }` que o próximo `registrarUso` gravaria agora (mesmo perfil, versão e contagem da C-17, contando as linhas com `origem_operacao_id` e com `origem_boleto_id`). Serve para mostrar a tarifa antes de confirmar; o valor gravado é sempre o da C-17 na efetivação.
- **C-21.** Mensalidade: no dia `diaCobrancaMensalidade` da configuração do parceiro (padrão 1), a tarefa diária grava, para toda conta `ativa` ou `bloqueada` aberta antes do início da competência, uma linha `servico = 'mensalidade'`, `ordem_no_mes = 1`, com `mensalidade_centavos` da versão da conta no dia (a gravada em `conta_perfil_tarifa`, Ajuste 07); a UQ garante uma por competência mesmo se a tarefa rodar duas vezes. Mensalidade 0 grava linha gratuita. Pró-rata e mês de abertura: D3-06.

**Acesso e Multicontas**

- **C-22.** Rota do IB com `{conta}`: o `X-Ator` (`vinculo:<id>`) tem de ser vínculo **ativo** da pessoa naquela conta, no mesmo parceiro, e a conta não pode estar `encerrada` (C-04); senão `404 conta_inexistente` (não revela se a conta existe, RN-05). A permissão da caixa (Extrato, Tarifas) é conferida no BFF (SDD-02); o core confere o vínculo.
- **C-23.** `GET /consolidado`: o core acha a pessoa do vínculo do `X-Ator` e lista as contas **do mesmo parceiro** em que ela tem vínculo **ativo** (vínculo bloqueado fica de fora, RN-12), de empresa **não suspensa** (Q14.11), que não estejam `encerrada` (C-04), em que ela tem `extrato.visualizar` (`pode()` do SDD-02, ADR-001 4.3). Contas de outros parceiros nunca aparecem (Q14.5).
- **C-24.** No consolidado, `entradasDiaCentavos` e `saidasDiaCentavos` são as somas dos lançamentos com `data_contabil` = hoje no fuso do parceiro. O CNPJ vem **mascarado pelo core** (só os 2 primeiros e os 2 últimos dígitos, como o contrato do IB pede): o número inteiro não sai do core nesta rota. "Agendado" e "próximos dias" são do SDD-04; até lá o BFF preenche zero.
- **C-25.** O acesso à tela Multicontas é **só do Master** na conta da sessão (RN-40, até a Q14.15). O BFF confere; o core não sabe qual é a "conta da sessão" além do `X-Ator`.

**Bloqueio de saldo**

- **C-26.** Bloquear: com a conta travada, `valor_bloqueado = min(valorSolicitado, disponível)`; grava o bloqueio e soma em `conta.bloqueado_centavos`. Se o disponível for 0, grava com `valor_bloqueado = 0` (a ordem fica registrada) e a resposta mostra `valorBloqueadoCentavos: 0`. O que faltou **não** é bloqueado depois automaticamente (D3-05).
- **C-27.** Só se bloqueia em conta `ativa` ou `bloqueada`; conta `encerrada` (ou `em_abertura`, que não tem saldo, C-33): `422 conta_indisponivel`.
- **C-28.** Liberar: com a conta travada, `valor` (ou o restante, se ausente) tem de ser `<= restante` do bloqueio (`422 valor_acima_do_bloqueado`); bloqueio com restante 0: `409 bloqueio_encerrado`. Subtrai de `conta.bloqueado_centavos`.
- **C-29.** Invariante: para toda conta, `bloqueado_centavos = soma(valor_bloqueado_centavos) − soma(liberações)` dos seus bloqueios, e `0 <= bloqueado_centavos <= saldo_centavos`. A conferência diária do SDD-00 (9.3, item 4) passa a conferir também esta.
- **C-30.** Bloqueio é dado da conta e não de outro parceiro: `{bloqueio}` de outro parceiro é `404 bloqueio_inexistente`.

**Abertura**

- **C-31.** Abrir: a empresa tem de existir no parceiro (`404 empresa_inexistente`); o perfil de tarifa informado, ou o `perfilPadrao` da configuração, tem de existir no parceiro e ter versão vigente hoje (`404 perfil_tarifa_inexistente`). Na mesma transação: `conta` (`situacao = 'em_abertura'`, conforme a C-33; `aberta_em` = hoje, saldo 0, versão 0), `conta_perfil_tarifa` com `desde` = hoje e `perfil_versao` = a versão do perfil vigente hoje (exceção a C-16: na abertura vale no próprio dia; C-43), idempotência e trilha. Número: D3-11; número repetido na agência: `409 numero_em_uso`.
  - **C-31a. No fluxo B** (decisão do Tide de 20/12, `02-decisoes.md`; P136 e P151 na `develop`; ajuste T-2, cartão P191). A conta **não** nasce quando se pede a abertura, e a abertura não usa a rota proposta `POST /core/v1/admin/contas` (4.2). São dois passos: (1) `POST /core/v1/admin/empresas/{empresa}/abertura-conta` grava só o **pedido**, com ID durável, um por empresa, na situação `solicitado`; repetir com chave nova devolve o mesmo pedido. (2) `POST /core/v1/admin/pedidos-abertura/{pedido}/aprovacao` cria a conta e leva o pedido a `aprovado`: é nesse passo que vale a C-31 (conta `em_abertura`, saldo 0, titular = razão social da empresa, número gerado pelo Core); repetir a aprovação devolve a mesma conta. Estados do pedido: `solicitado`, `aprovado`, `liberado` (P-2). Empresa com validação pendente recusa o pedido com `422 ativacao_pendente` e `detalhes` (P-1; item A-1). Só o pedido completo é aceito, sem rascunho incompleto (decisão 2 de 22/12). **Na sprint 1:** a aprovação não grava `conta_perfil_tarifa` nem recusa por `perfil_tarifa_inexistente`, porque o tarifário fica fora (P-6); o dígito do número fica como está no código, fictício (P-7); recusar o pedido (estado `recusado`) fica para a onda 2 (P-5).

**Condições para movimentar a conta PJ (Ajuste 01, decisão do Tide de 19/12/2026; cartão P101-PO-AJUSTE-01-ATIVACAO-CONTA; histórias H19.3 e H14.2)**

- **C-33.** Toda conta de cliente aberta pela retaguarda nasce `em_abertura` e **não movimenta dinheiro de verdade** enquanto estiver assim: nenhum lançamento (crédito, débito, tarifa, mensalidade, bloqueio) é aceito (`422 conta_indisponivel`). Ela só passa a `ativa` por um pedido da retaguarda (`POST /admin/contas/{conta}/situacao` com `ativa`), e o core, com a conta travada, confere a R-35 do SDD-01: empresa titular com a validação concluída **e** pelo menos um Master válido com poderes confirmados **para esta conta**. Faltando qualquer uma: `422 ativacao_pendente`, com `detalhes` dizendo o que falta (`validacao_empresa`, `poderes_master`), e a situação não muda. Parceiro ativo e habilitado não supre a validação da empresa. A conta não passa a `ativa` sozinha quando as condições se cumprem: um operador autorizado da Sinergia pede (C-36, Ajuste 05).
- **C-34.** Conta `em_abertura` pode ser **salva e editada** pela retaguarda com dados incompletos (validação pendente, Master sem poderes confirmados): é assim que a Sinergia guarda uma proposta que ainda não terminou (R-36 do SDD-01). No IB ela não está disponível: não aparece como conta que se possa escolher (SDD-01, R-18 e R-19, "conta não ativa") e não entra no consolidado. Na retaguarda, a lista de contas mostra a situação "Em abertura" e o que falta.
  - **C-34a. No fluxo B** (DEC 20/12; decisões 2 e 4 de 22/12; P-4; ajuste T-2, cartão P191). Não há proposta salva com dados incompletos: só o pedido completo de abertura (C-31a). A conta `em_abertura` existe só depois da aprovação, e o que pode faltar nela é o vínculo do Master (`POST /core/v1/admin/contas/{conta}/master`) e a liberação (C-36b). Ela não recebe crédito nem qualquer outro lançamento (`422 conta_indisponivel`, C-33). Leitura pelo cliente: as rotas novas de saldo, extrato e lançamento devolvem `404 conta_inexistente` para conta em abertura (P-4; item B-1); `GET /core/v1/contas/{conta}` (`contas.obter`) fica como está até o BFF migrar para as rotas novas.
- **C-35.** Contas `ativa` da semente de demonstração (10.1) usam validações marcadas com dados fictícios (R-37 do SDD-01). Isso **não é prova de validação real** e nenhum importador leva essas marcações para outro ambiente.

**Campos base da abertura da conta PJ (Ajuste 18, cartão P118-PO-AJUSTE-18-CAMPOS-BASE)**

- **C-36.** O que a abertura exige, por momento. Classes e natureza como no SDD-01, 3.3.1: **Rascunho** = salvar a proposta (conta `em_abertura`, C-34); **Ativação** = passar a `ativa` (C-33); **Condicional**; **Gerado** = o core decide pela regra, o operador não declara livremente. Nenhum item está declarado obrigatório por norma: depende de quem provê a conta e do tipo de conta (SDD-01, 3.3.3 e D-18). Os itens da empresa titular, do Master e dos representantes estão no SDD-01, 3.3.1; aqui só a conta.

  | Item do pedido                        | Onde fica                                        | Classe                 | Natureza         | Observação                                                                                                                           |
  | ------------------------------------- | ------------------------------------------------ | ---------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
  | Empresa titular                       | `conta.empresa_id` (campo `empresa` da abertura) | Rascunho               | norma a conferir | **o titular é a empresa**, não o Master                                                                                              |
  | Nome do titular                       | `conta.titular`                                  | Gerado                 | —                | cópia da razão social da empresa na abertura; hoje a proposta de esquema deixa o operador digitar (D3-17)                            |
  | Finalidade da conta                   | **novo**: proposta `conta.finalidade`            | Ativação               | norma a conferir | para que a empresa vai usar a conta; facultativa para salvar a proposta (D3-18)                                                      |
  | Contexto do parceiro                  | `conta.parceiro_id`                              | Gerado                 | —                | vem da empresa (FK composta, SDD-01 3.4); nunca escolhido à parte                                                                    |
  | Modelo                                | `conta.modelo` (`movimento` ou `escrow`)         | Rascunho               | produto          | padrão `movimento`                                                                                                                   |
  | Indicação do Master                   | vínculo `master` (SDD-01, 3.7 e R-24)            | Rascunho               | produto          | vínculo, não representante legal; poderes confirmados são da Ativação (SDD-01, R-35)                                                 |
  | Referências às validações             | SDD-01, 3.3 e 3.7                                | Ativação               | produto          | o core confere na C-33; nunca o documento                                                                                            |
  | Tarifário vigente                     | `conta_perfil_tarifa` (3.4)                      | Gerado                 | —                | perfil padrão do parceiro, ou um perfil **existente** escolhido da lista do parceiro (C-31); o operador nunca digita valor de tarifa |
  | Situação                              | `conta.situacao`, `situacao_desde`               | Gerado                 | —                | nasce `em_abertura`; muda só pelas transições da C-02                                                                                |
  | Identificadores (id, agência, número) | `conta.id`, `agencia`, `numero`                  | Gerado                 | —                | agência padrão do parceiro; número gerado pelo core (D3-11); hoje a proposta de esquema aceita número informado (D3-17)              |
  | Categoria                             | `conta.categoria`                                | Rascunho (facultativo) | produto          | nome comercial; D3-12                                                                                                                |

  Coletar só isso. Documento da empresa ou do Master não entra na conta, na trilha, no log técnico nem em exemplo (8.2; SDD-01, R-09). Este item **não muda** o `aberturaContaCoreSchema` (4.3) até as respostas da D3-17 e da D3-18.

  - **C-36a. No fluxo B** (DEC 20/12; decisões 2 e 3 de 22/12; ajuste T-2, cartão P191). Há dois itens com o número C-36 neste SDD: este (campos base, Ajuste 18) e o da ativação, logo abaixo (Ajuste 05); o ajuste deste fica em C-36a e o daquele em C-36b. Os momentos da tabela passam a ser os do fluxo B: **Rascunho** deixa de existir como proposta incompleta e vira o **pedido** completo (C-31a), com a empresa no caminho da rota; os itens **Gerado** da conta são gravados na **aprovação** do pedido; a indicação do Master não vai no pedido: o Master é vinculado à conta já aprovada, por `POST /core/v1/admin/contas/{conta}/master`, com perfil `master` e poderes fixos dados pelo Core (só o Master na sprint 1; permissões detalhadas depois); **Ativação** é a liberação (C-36b). Na sprint 1 o tarifário vigente não é gravado (P-6).

  **Quem registra a ativação da conta PJ na v1 (Ajuste 05, decisão do Tide de 19/12/2026; cartão P105-PO-AJUSTE-05-OPERADOR-ATIVACAO; história H19.3)**

- **C-36.** Na retaguarda da Sinergia, **o mesmo operador**, se autorizado, pode conferir o cadastro (validação da empresa e poderes do Master) e registrar a ativação da conta (`em_abertura → ativa`). **Não há segunda aprovação obrigatória** no fluxo padrão da v1: a ativação não é um tipo de solicitação do SDD-08 e o core não recusa o pedido porque quem o faz foi quem validou ou confirmou. As travas continuam as da C-33: conta incompleta fica salva em abertura (C-34), e com validação pendente ou poderes do Master não confirmados a resposta é `422 ativacao_pendente`. Quem é "operador autorizado" é a caixa da retaguarda (SDD-B3, 4.5.2 e DR-20). Este é o modo **padrão** (`um_operador`), não o único: o Ajuste 06 permite ao parceiro exigir segunda aprovação (C-39 a C-42).
  - **C-36b. No fluxo B** (DEC 20/12; P-1, P-3 e P-8 aceitas em 22/12; ajuste T-2, cartão P191). Registrar a ativação é a **liberação**: `POST /core/v1/admin/contas/{conta}/liberacao`, sobre a conta que nasceu na aprovação (C-31a), no lugar do `POST /admin/contas/{conta}/situacao` com `ativa`. A liberação confere a C-33 com a conta travada: empresa validada e Master com os poderes **nesta** conta. Faltando um dos dois: `422 ativacao_pendente` com `detalhes` do que falta (P-1; item A-1), conta e pedido sem mudar. Passando: conta `ativa`, pedido `liberado`, saldo segue 0 e a trilha guarda antes e depois. Liberar de novo uma conta já liberada devolve o mesmo resultado, não `409` (P-3). Conta incompleta, no fluxo B, é a conta aprovada que ainda espera o Master ou a liberação (C-34a). Na sprint 1 vale só o modo `um_operador`: a segunda aprovação (`dois_operadores`, C-39 a C-42) fica fora (P-8) e, pela ressalva do coordenador ao Tide em 22/12, precisa entrar antes de qualquer uso real (cartão P189).
- **C-37.** A ativação deixa registrado, na trilha `conta.situacao.alterar` (8.1): **quem** registrou (o operador, ator da trilha), **quando** (data e hora da trilha), **a decisão** (`situacao` de `em_abertura` para `ativa`, com o motivo) e a **referência às evidências** conferidas (`referenciaEvidencias`, texto obrigatório só nesta transição; faltando: `400 entrada_invalida`). O core guarda a referência, não os documentos; o formato dela é a D3-17.
- **C-38.** Essa regra é uma **decisão de produto** para a v1 e **não dispensa** nenhuma exigência que se aplique à operação real (documentos, verificações, conformidade, enquadramento regulatório): esses pontos continuam abertos na DR-20 do SDD-B3 e nas D-14 e D-15 do SDD-01. Ela também **não muda** o workflow de aprovação do parceiro (X9, SDD-08), que segue com os aprovadores dele.

**Segunda aprovação parametrizável na abertura da conta PJ (Ajuste 06, decisão do Tide de 19/12/2026; cartão P106-PO-AJUSTE-06-SEGUNDA-APROVACAO; história H19.3)**

- **C-39.** A configuração de cada parceiro tem a opção **"Exigir segunda aprovação na abertura da conta PJ"** (campo proposto `onboarding.segundaAprovacaoAbertura` na configuração do parceiro, SDD-00 seção 8), **desligada por padrão**. Só a Sinergia muda, na retaguarda, no contexto do parceiro, por uma `parceiro.configuracao.alterar` do SDD-08. **Desligada:** vale a C-36 (modo `um_operador`). **Ligada** (modo `dois_operadores`): o pedido direto `em_abertura → ativa` é recusado com `422 segunda_aprovacao_exigida` e a situação não muda; a ativação vira a solicitação `conta.ativar` do SDD-08 (3.11, R-22 a R-26), aberta pelo primeiro operador autorizado e aprovada por um segundo operador autorizado, **diferente do primeiro**. O aplicador faz a mesma transição desta seção. É o workflow que já existe, sem outro motor. Não é a aprovação do parceiro novo nem a aprovação de transações do IB.
- **C-40.** **Nenhum modo dispensa as validações do Ajuste 01** (C-33): elas são conferidas no pedido direto (modo `um_operador`), na abertura da solicitação e de novo na aplicação (modo `dois_operadores`). Enquanto a solicitação não é aprovada, a conta fica `em_abertura` e não movimenta: o primeiro operador não consegue antecipar a ativação.
- **C-41.** **Política registrada.** Com a conta travada, o core lê a opção vigente na mesma transação e grava qual política valeu: no modo `um_operador`, na trilha da ativação (`depois.politica = { modo: 'um_operador', configuracaoVersao }`); no modo `dois_operadores`, na própria solicitação (`politica_aplicada`, SDD-08 3.5) e na trilha que o aplicador grava, que traz também o primeiro operador (solicitante) e tem como ator o segundo.
- **C-42.** **Mudar a opção não libera conta.** Enquanto houver `conta.ativar` aberta (pendente, reprovada ou desatualizada) para a conta, o pedido direto de ativação é recusado com `409 solicitacao_aberta_no_alvo`, **mesmo que a opção tenha sido desligada depois**; a solicitação segue com a política gravada (SDD-08, R-24). Ligar a opção não mexe em conta já ativa: vale para o próximo pedido de ativação. O destino das solicitações abertas quando a opção é desligada é dúvida para o Tide (SDD-08, D-14).

**Tarifário padrão na abertura da conta PJ (Ajuste 07, decisão do Tide de 19/12/2026; cartão P107-PO-AJUSTE-07-TARIFARIO-PADRAO; história H19.3)**

- **C-43.** Ao abrir a conta PJ, o core associa o **tarifário padrão vigente do parceiro** (`tarifas.perfilPadrao` da configuração, 4.3) e **grava a versão aplicada**: perfil e versão em `conta_perfil_tarifa` (3.4) e na trilha `conta.abrir` (8.1). A retaguarda e o IB mostram essa versão (`perfilTarifaVersao` e `versao`, 4.3). Nenhum valor de tarifa é definido aqui: valem os da versão cadastrada pelo parceiro.
- **C-44.** **Mudar o padrão do parceiro não altera conta que já existe.** Publicar uma versão nova do perfil padrão, ou apontar o padrão para outro perfil, vale só para as contas abertas a partir da vigência da mudança. Exemplo: a conta A, aberta com o padrão na V1, continua na V1 depois que a V2 é publicada e entra em vigor; a conta B, aberta depois da vigência da V2, recebe a V2.
- **C-45.** **Mudar o tarifário de uma conta existente é sempre um pedido explícito**, pelo fluxo de mudança de tarifa que já existe (C-16, rota `POST /admin/contas/{conta}/perfil-tarifa`, e o workflow X9 das fontes), inclusive para levar a conta à versão nova do mesmo perfil. Vale a partir de `desde` (depois de hoje), grava linha nova em `conta_perfil_tarifa` (só `INSERT`: a linha antiga fica como histórico) e a trilha `conta.perfil_tarifa.alterar` com perfil e versão de antes e de depois, quem pediu e o motivo. Sem `versao` no pedido, vale a versão do perfil vigente em `desde`; com `versao`, ela tem de estar vigente em `desde` (senão `422 vigencia_invalida`).
- **C-46.** **Permissões e alçadas do usuário continuam no vínculo** (SDD-01 e SDD-02) e **não vêm junto com o tarifário**: abrir a conta no padrão não copia permissão nem alçada do parceiro. Os outros itens herdados do parceiro (modelos de conta e limites) **não são decididos por este ajuste**: seguem em aberto (D-10 do SDD-09 e D3-18).

**Escrow v1: abertura com modelo fixo (Ajuste 08, decisão do Tide de 19/12/2026; cartão P108-PO-AJUSTE-08-ESCROW-ABERTURA; história H19.3)**

- **C-47.** **Conta escrow é uma conta PJ com acordo.** Na v1, além da conta de movimento, a Sinergia abre na retaguarda (back-office único) a conta de `modelo = 'escrow'`, com **um acordo** (3.7). A empresa titular é a da conta e o parceiro é o da conta, e os dois têm de ser **distintos**: o CNPJ da empresa titular não pode ser o do parceiro (`422 titular_igual_parceiro`). Acordo em conta `movimento` é recusado (`422 acordo_so_em_escrow`). A conta escrow nasce `em_abertura` e passa por **tudo** o que vale para a conta PJ: C-31 (abertura), C-33 e C-34 (validação da empresa e poderes do Master), C-36 a C-42 (quem ativa e segunda aprovação parametrizável) e C-43 a C-46 (tarifário padrão com versão). Nada disso é dispensado nem trocado por outra regra.
- **C-48.** **Modelo fixo, condição única.** O único modelo é `condicao_unica`: uma operação, um depositante, um beneficiário identificado antes da abertura, um valor, um prazo, **uma** condição e um responsável autorizado a confirmar que ela aconteceu. Os dados ficam em **campos próprios** (3.7). A `observacao` é texto livre que **só explica**: nenhuma regra do core lê esse campo. **Não há editor de regras genérico**, nem mais de uma condição, nem modelo criado pela tela.
- **C-49.** **Versão registrada.** O acordo grava o modelo e a versão do modelo com que foi registrado (`modelo`, `modelo_versao`) e não muda isso depois. Uma versão nova do modelo, ou um modelo novo, só entra por migração e vale para acordos registrados depois; **acordo já aberto continua na versão dele**.
- **C-50.** **Campos essenciais ausentes impedem concluir a abertura.** Enquanto a conta está `em_abertura`, a proposta pode ser salva com o acordo incompleto (como a C-34). Para concluir, isto é, passar a `ativa` (pedido direto no modo `um_operador`, abertura da `conta.ativar` e aplicação dela no modo `dois_operadores`), o core confere, com a conta travada e junto com a C-33, que o acordo existe e que **todos** os campos obrigatórios da versão do modelo estão preenchidos: operação (referência e descrição), depositante (nome e documento), beneficiário (nome e documento), valor maior que zero, prazo **depois de hoje**, condição e responsável (papel, nome e CPF). Faltando algum: `422 ativacao_pendente` com `detalhes` contendo `acordo_escrow` e a lista dos campos que faltam, e a situação não muda. A `observacao` não é obrigatória.
- **C-51.** **Acordo só se corrige em abertura.** Enquanto a conta está `em_abertura`, cada correção pelo `PUT .../acordo-escrow` (que traz o acordo inteiro, não só o que mudou) grava uma **versão nova** do acordo (só `INSERT`, com ator e motivo; a anterior fica), com trava otimista (`409 conflito_versao`). Depois que a conta sai de `em_abertura`, o acordo fica **fechado**: qualquer mudança é `409 acordo_fechado`. Como mudar um acordo já ativo é D3-21.
- **C-52.** **Sem fluxo novo de aprovação.** Registrar e corrigir o acordo não abre solicitação do SDD-08; a aprovação que existe é a da ativação da conta (C-36 a C-42), que agora também confere o acordo (C-50).
- **C-53.** **A abertura não movimenta dinheiro.** Este ajuste define só a abertura. Depósito, confirmação da condição, liberação ao beneficiário, devolução ao depositante e o que acontece no fim do prazo **não** são definidos aqui (pedidos 09 e 10; D3-20). Até lá, a conta escrow ativa segue a C-01 como qualquer conta, e nenhuma regra do core usa o valor, o prazo ou o responsável para mover dinheiro. (Ajuste 09: a retenção e o pagamento único passam a valer pelas C-55 a C-63; devolução e fim do prazo continuam com o pedido 10.) (Ajuste 10: o fim do prazo e a contestação só encaminham para análise manual, C-64 a C-70; devolução continua sem regra, D3-24.)
- **C-54.** **Não libera produção.** Como a C-38, isto é decisão de produto para a v1 e não dispensa exigência regulatória, contratual ou de conformidade aplicável a escrow (D3-22).

**Escrow v1: reter e liberar uma única vez (Ajuste 09, decisão do Tide de 20/12/2026; cartão P109-PO-AJUSTE-09-ESCROW-LIBERACAO; história H19.3)**

Só o caminho normal: o dinheiro entra, fica guardado, a condição é confirmada e o beneficiário recebe uma vez. A abertura continua como no Ajuste 08 (C-47 a C-54, H19.3). Fim do prazo, devolução ao depositante e disputa são do pedido 10.

- **C-55.** **O dinheiro recebido fica retido.** Na conta `modelo = 'escrow'` `ativa`, crédito entra como em qualquer conta (C-01; em abertura continua recusado, C-33) e soma no saldo, mas **não entra no disponível para movimentação comum**: para essa conta o core calcula `disponível = 0` em toda regra que usa o disponível (C-06, C-08) e no `GET /saldo`. Todo débito por fluxo comum é recusado com `422 conta_indisponivel`, sem mexer em nada: transferência, Pix, boleto, agendamento, ajuste a débito e estorno que debita (SDD-00), cobrança de tarifa e de mensalidade (o cobrador da C-18 pula a conta escrow e a tarifa fica pendente; D3-23 e). Bloqueio de saldo (C-26) continua possível e é calculado sobre o saldo da conta, não sobre o disponível zero. A única saída prevista nesta versão é a liberação da C-58.
- **C-56.** **Antes da condição, nada sai.** Sem a confirmação da C-57, o pedido de liberação é recusado com `422 condicao_nao_confirmada` e nada é gravado. Nenhum outro campo (observação, valor, prazo) dispensa a confirmação (C-48).
- **C-57.** **Confirmar a condição é um registro, não um pagamento.** Na v1 a confirmação é registrada na retaguarda pelo **operador autorizado** (papel "operação financeira", D-09), em nome do responsável do acordo: o pedido traz o CPF do responsável, que tem de ser o `responsavel_cpf` da última versão do acordo (senão `422 responsavel_divergente`), e a referência às evidências de que a condição aconteceu (formato da D3-17). Com a conta escrow travada, o core confere que ela é `ativa` ou `bloqueada` (senão `422 conta_indisponivel`) e grava a linha em `escrow_confirmacao` com a versão do acordo e a trilha `escrow.condicao.confirmar`. Uma confirmação por acordo: a segunda é `409 condicao_ja_confirmada`. A confirmação não move dinheiro e não pode ser desfeita nesta versão (D3-23 f). Como o próprio responsável confirmaria sem passar pelo operador é a D3-23 c. O prazo do acordo não é conferido aqui nem na liberação: o que acontece depois dele é do pedido 10 (D3-23 d). (Ajuste 10: a confirmação passa a conferir o prazo e o acordo em análise, C-65 e C-67; a liberação continua sem conferir o prazo, mas para se o acordo estiver em análise.)
- **C-58.** **Liberar: uma vez, o valor do acordo, para o beneficiário registrado.** O pedido de liberação traz só a conta de destino e o motivo; **não traz valor**. Com as contas travadas, o core confere, nesta ordem: (1) existe a confirmação (C-56); (2) não existe liberação (C-60); (3) a conta escrow está `ativa` (`bloqueada` recusa débito, C-01: `422 conta_indisponivel`); (4) a conta de destino é de cliente, do **mesmo parceiro**, não é a própria conta escrow, aceita crédito (C-01) e o titular dela tem o documento igual ao `beneficiario_documento` da versão confirmada (senão `422 beneficiario_divergente`; beneficiário sem conta no parceiro é a D3-23 b); (5) `valor do acordo <= saldo − bloqueado` da conta escrow, isto é, há dinheiro suficiente fora de bloqueio judicial ou administrativo (senão `422 saldo_insuficiente`; a confirmação continua valendo e o pedido pode ser repetido depois que o dinheiro chegar). Passando tudo, grava a operação `escrow_liberacao` no razão (−valor na escrow, +valor no destino, 3.8), a linha em `escrow_liberacao` e a trilha `escrow.liberar`. O valor é sempre o `valor_centavos` da versão confirmada, inteiro: **não há liberação parcial**.
- **C-59.** **Tudo ou nada.** Operação, lançamentos nas duas contas, linha de liberação, idempotência e trilha ficam na **mesma transação** (R-14 a R-16 do SDD-00). Se qualquer parte falha, nada é gravado e a situação continua `condicao_confirmada`.
- **C-60.** **Nunca um segundo pagamento.** Repetir o pedido com a mesma `Idempotency-Key` devolve a resposta guardada, sem movimento novo (SDD-00 6.2). Pedido novo, com outra chave, depois da liberação: `409 liberacao_ja_concluida`, sem movimento, e o `detalhes` traz o id da operação já feita. Dois pedidos ao mesmo tempo: a trava da conta escrow os põe em fila e o segundo vê a liberação do primeiro; se algo escapar da trava, a UQ `acordo_id` em `escrow_liberacao` e a UQ parcial em `operacao` (3.8) recusam o segundo e a transação inteira volta.
- **C-61.** **A operação guarda a sua identidade.** A liberação aponta para o acordo, a versão confirmada, a confirmação e a referência da operação do acordo (`operacao_referencia`, 3.7). A mesma operação aparece no extrato da conta escrow (saída) e no da conta de destino (entrada), e a leitura do acordo mostra a confirmação e a liberação **separadas** (`situacaoFinanceira`, `confirmacao`, `liberacao`, 4.3): "condição confirmada" nunca é mostrada como "pagamento concluído".
- **C-62.** **Depois da liberação, a conta continua escrow.** O que sobrar no saldo (dinheiro acima do valor do acordo ou que chegou depois) continua retido pela C-55; o destino dessa sobra é do pedido 10 (D3-23 a).
- **C-63.** **Não libera produção.** Vale a C-54 também para a liberação: é decisão de produto para a v1 e não dispensa exigência regulatória, contratual ou de conformidade (D3-22).

**Escrow v1: prazo vencido e contestação vão para análise manual (Ajuste 10, decisão do Tide de 20/12/2026; cartão P110-PO-AJUSTE-10-ESCROW-VENCIMENTO; história H19.3)**

É a saída segura do caminho normal: quando o prazo vence sem a condição confirmada, ou quando alguém contesta, o core para, guarda o dinheiro e chama uma pessoa da Sinergia. **Este ajuste não define como a disputa se resolve**: quem decide o destino do dinheiro, em que casos e com que prova fica com o Tide (D3-24). A abertura (C-47 a C-54) e o caminho normal (C-55 a C-63) continuam como estão.

- **C-64.** **Análise manual na retaguarda.** O acordo fica `em_analise` (3.9) quando existe pelo menos um encaminhamento em `escrow_encaminhamento` e não existe liberação. Os encaminhamentos aparecem na leitura do acordo (`encaminhamentos`, 4.3) e na fila `GET /admin/acordos-escrow?situacao=em_analise` da retaguarda da Sinergia (back-office único), que mostra só ids, origem e datas. A análise **não se encerra** nesta versão: não há rota que tire o acordo de `em_analise` (D3-24).
- **C-65.** **Prazo vencido sem a condição confirmada.** O prazo vence quando a data contábil do parceiro passa do `prazo` da última versão do acordo (o próprio dia do prazo ainda vale). Uma tarefa diária do core (`escrow-vencimento`, ator `sistema`), que roda logo depois da virada da data contábil, procura acordos de conta escrow `ativa` ou `bloqueada`, **sem confirmação**, sem liberação e sem encaminhamento `prazo_vencido`, com o prazo vencido. Para cada um, com a conta travada, confere tudo de novo e grava o encaminhamento `prazo_vencido` (com o prazo, a versão do acordo e a referência que o próprio core escreve) e a trilha `escrow.analise.encaminhar`, na mesma transação. A tarefa **não grava operação nem lançamento**. Uma instância por vez (`pg_try_advisory_lock`, como o cobrador da C-18) e a UQ parcial da 3.9 impedem encaminhar duas vezes. Se a tarefa atrasar, a confirmação não passa na frente dela: com o prazo vencido e sem confirmação, a C-57 recusa com `422 prazo_vencido` e nada é gravado. Acordo **com** confirmação registrada dentro do prazo não vence: a condição foi cumprida a tempo e a liberação (C-58) continua possível. Conta escrow ainda `em_abertura` não vence (não recebe dinheiro, C-33, e só ativa com prazo depois de hoje, C-50).
- **C-66.** **Contestação.** Na v1, a contestação é registrada na retaguarda pelo operador autorizado (papel "operação financeira", D-09), em nome de quem contesta, pela rota `POST .../acordo-escrow/contestacao`: papel e nome de quem contesta (depositante, beneficiário, responsável pela confirmação ou terceiro), o que alega (`motivo`) e a referência às evidências (formato da D3-17). Com a conta escrow travada, o core confere que ela é `ativa` ou `bloqueada` (senão `422 conta_indisponivel`) e que não há liberação (senão `409 liberacao_ja_concluida`, com o id da operação em `detalhes`; contestar depois do pagamento é a D3-24 e). Vale antes ou depois da confirmação e também com o acordo já em análise: cada contestação é uma linha nova, e nada é sobrescrito. A contestação **não desfaz** a confirmação (D3-23 f): a confirmação continua registrada, mas a liberação para (C-67).
- **C-67.** **Em análise, nada sai.** Com o acordo `em_analise`: (1) a confirmação (C-57) é recusada com `422 acordo_em_analise`; (2) a liberação (C-58) ganha uma conferência logo depois do passo (2), "não há encaminhamento", e é recusada com `422 acordo_em_analise`, sem gravar nada; (3) o fluxo comum continua recusado e a tarifa continua pendente, como na C-55. O dinheiro que chega continua entrando e fica retido. Bloqueio de saldo (C-26) continua possível, por exemplo para ordem judicial.
- **C-68.** **Sem pagamento nem devolução automática.** Nem o vencimento nem a contestação geram lançamento de saída: nenhuma rota ou tarefa do core grava operação por causa deles, e o `operacao.tipo` não ganha tipo novo. Nesta versão **não existe** rota para devolver ao depositante, pagar ao beneficiário depois da análise, dividir o valor ou encerrar a análise. Quem decide o destino do dinheiro, em quais condições e com qual evidência é **pendência de produto** (D3-24) e tem de estar decidido, num ajuste próprio, antes de qualquer operação real.
- **C-69.** **Motivo, responsável e evidências registrados.** Cada encaminhamento grava, na mesma transação da trilha `escrow.analise.encaminhar`: a origem (`prazo_vencido` ou `contestacao`), o motivo, quem registrou (`operador:<id>` na contestação, `sistema:escrow-vencimento` no vencimento), quem contestou (papel e nome, só na contestação), a referência às evidências, a versão do acordo e a hora do banco. Quem **conduz** a análise e responde por ela é a D3-24 g; até a resposta, a fila é do papel "operação financeira".
- **C-70.** **Não libera produção.** Vale a C-54 também aqui: é decisão de produto para a v1, documentada e testada só no cenário de documentação; não dispensa exigência regulatória, contratual ou de conformidade (D3-22).

**Bloqueio operacional por suspeita de fraude na conta PJ (Ajuste 12, decisão do Tide de 19/12/2026; cartão P112-PO-AJUSTE-12-BLOQUEIO-FRAUDE; E19/F19.5, Gestão de contas)**

**Em palavras simples:** quando a Sinergia suspeita de fraude numa conta PJ de movimento, ela bloqueia a conta na retaguarda. A partir daí, **nada novo sai** da conta, mas o dinheiro que a conta receberia normalmente **continua entrando**. Fica registrado quem bloqueou, quando, por quê e de que situação para qual a conta passou; o mesmo vale para o desbloqueio. Desbloquear tira só esse bloqueio: as outras travas da conta continuam. Este ajuste não executa bloqueio real nem muda código.

Este bloqueio **não é** nenhum dos outros mecanismos de trava, e um não substitui o outro:

| Mecanismo                                                     | O que trava                                                                          | Onde está                                                    | Quem tira                                                    |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------ | ------------------------------------------------------------ |
| **Bloqueio operacional por suspeita de fraude** (este ajuste) | a conta inteira para **saídas novas**; recebimentos normais continuam                | situação `bloqueada` com causa `suspeita_fraude` (3.1, C-72) | a retaguarda, com o desbloqueio (C-75)                       |
| Ordem judicial (bloqueio de saldo)                            | **um valor** do saldo; o resto do disponível continua livre se a conta estiver ativa | `core.bloqueio`, tipo `judicial` (3.2, C-26 a C-30)          | a liberação do bloqueio (C-28), com a ordem que a autoriza   |
| Retenção do escrow                                            | o dinheiro da conta escrow, que só sai pela liberação do acordo                      | C-55 a C-70 (conta `modelo = 'escrow'`)                      | a liberação do acordo (C-58) ou a decisão da análise (D3-24) |
| Revogação de vínculo do usuário                               | **a pessoa**, que perde o acesso à conta; a conta e o dinheiro não mudam             | vínculo (SDD-01 e SDD-02)                                    | a gestão de usuários (SDD-01)                                |

A tabela completa, com as quatro famílias de trava e a condição de liberação de cada uma, é a matriz do Ajuste 14 (C-88, P114-PO-AJUSTE-14-MATRIZ-RESTRICOES), mais abaixo nesta seção.

- **C-71.** **Onde vale.** A conta PJ de `modelo = 'movimento'` **ativa**. O bloqueio operacional é a situação `bloqueada` que já existe (C-01, C-02), pedida pela retaguarda autorizada da Sinergia (papel "operação financeira", D-09; quem mais pode é a D3-25 b) em `POST /admin/contas/{conta}/situacao` com `situacao = 'bloqueada'`, `causa = 'suspeita_fraude'` e `motivo`. Sem workflow (como a linha "Bloquear, desbloquear ou encerrar" da 2.2: suspeita de fraude pede ação rápida). Conta escrow não é tratada por este ajuste: nela nada sai pelo fluxo comum mesmo sem bloqueio (C-55), e a combinação com a análise do escrow fica como está (C-57, C-58, C-66 já tratam a escrow `bloqueada`). Conta `em_abertura` não pode ir para `bloqueada` (C-02): com suspeita antes da ativação, a conta simplesmente não é ativada.
- **C-72.** **Registro auditável do bloqueio.** Com a conta travada, na mesma transação: `situacao = 'bloqueada'`, `situacao_desde` = hora do banco, `situacao_causa = 'suspeita_fraude'` (3.1) e a trilha `conta.situacao.alterar` (8.1) com **o motivo** (obrigatório, Q14.6 d), **o operador** (ator `operador:<id>`), **a data e a hora** (da trilha) e **a mudança de situação** (`antes: ativa`, `depois: bloqueada` com a causa). `referenciaEvidencias` é aceita e vai para a trilha, sem ser obrigatória (D3-25 c). `causa` em qualquer outra transição: `400 entrada_invalida`. Pedir `bloqueada` para conta já `bloqueada` continua `409 situacao_invalida` (C-02), sem trilha; a causa de um bloqueio que já existe não é trocada por este ajuste (D3-25 a).
- **C-73.** **Nenhuma saída nova.** Toda saída **pedida depois do bloqueio** (pelo cliente ou pela retaguarda: transferência, Pix, pagamento de boleto, ajuste a débito) é recusada pelo core com `422 conta_indisponivel` (C-01; R4-09 do SDD-04, R5-06 do SDD-05, TB-33 do SDD-06), **sem débito**: nenhuma operação, nenhum lançamento, saldo e disponível iguais aos de antes. É a regra da C-01, que já vale para toda conta `bloqueada`; este ajuste confirma que ela vale para o bloqueio por fraude e não cria regra nova de débito. A cobrança de tarifa segue a C-19 sem mudança (é débito do banco, não saída pedida pelo cliente). **Ordens e devoluções obrigatórias** (devolução de Pix recebido por fraude ou erro, o MED do SDD-05; cumprimento de ordem judicial; estorno obrigatório) **não entram neste ajuste**: ele não diz que elas passam nem que são barradas pelo bloqueio por fraude, e elas seguem as regras dos seus próprios SDDs (D3-25 d).
- **C-74.** **Recebimentos normais continuam.** Todo crédito que a conta aceitaria se estivesse `ativa` continua aceito com o bloqueio por fraude (C-01; R5-46 e R5-85 do SDD-05; TT-11 do SDD-04): Pix e transferência recebidos, devolução de Pix enviado antes, devolução de tarifa (C-20). O bloqueio não cria recusa nova de crédito. Crédito que seria recusado por outro motivo (por exemplo, documento que não confere, R5-46) continua recusado. Isso **fecha a D3-02 para o bloqueio por fraude**; o bloqueio de entrada por risco (D5-11 do SDD-05) continua fora.
- **C-75.** **Desbloqueio auditável, sem apagar outras travas.** O desbloqueio é `bloqueada → ativa` na mesma rota, pela retaguarda autorizada, com `motivo`. Com a conta travada: `situacao = 'ativa'`, `situacao_desde` = hora do banco, `situacao_causa = null`, e a trilha `conta.situacao.alterar` com o operador, a data e a hora, o motivo e a mudança (`antes: bloqueada` com a causa `suspeita_fraude`, `depois: ativa`). A linha do bloqueio na trilha **continua lá** (nada se apaga, P4). Desbloquear **não** libera nem mexe em: bloqueio de saldo judicial, administrativo, de garantia ou cautelar (3.2: o `bloqueado_centavos` continua e o disponível continua descontado, C-06), retenção e análise do escrow (C-55, C-67), vínculo revogado ou credencial bloqueada (SDD-01), empresa suspensa (C-05), tarifa pendente (C-18). Cada uma sai só pelo próprio caminho.
- **C-76.** **Saída que já estava em andamento: lacuna, sem cancelamento.** Este ajuste **não** cancela, não desfaz e não estorna nada: pagamento já liquidado continua liquidado. O que já se sabe pelas regras de hoje: (1) a saída que **já debitou** a conta antes do bloqueio (por exemplo, Pix enviado ao sistema do Banco Central esperando resposta) segue o caminho do SDD-04 ou SDD-05 como se não houvesse bloqueio; (2) a saída pedida **antes** do bloqueio mas que só debitaria **depois** (agendamento, transferência esperando aprovação de outro usuário no IB, SDD-04) esbarra na C-73 no momento do débito e é recusada, porque o core confere a situação na hora de debitar. Se isso é o desejado, e o que fazer com o que já debitou e ainda não terminou, **não está decidido**: é a D3-25 e. Até a resposta, ninguém implementa cancelamento automático por causa do bloqueio.
- **C-77.** **O cliente não fica sabendo da suspeita.** A causa `suspeita_fraude`, o motivo e a referência às evidências ficam **só na retaguarda** e na trilha (8.2). O IB recebe só o efeito: a recusa `422 conta_indisponivel` com a mensagem de hoje ("Conta indisponível para movimentação.", ou a do Pix, R5-06 do SDD-05), igual à de qualquer conta `bloqueada`; e a conta sai da lista de contas que se podem escolher no IB, como toda conta bloqueada (SDD-B1). O que o cliente deve ver ou ser avisado é a D3-25 f.
- **C-78.** **Só documentação, não libera produção.** Este ajuste descreve a regra e os testes; não altera código e não executa bloqueio real em conta nenhuma. Regras de prevenção a fraude e conformidade que se apliquem à operação real (quem pode suspeitar, prazos, comunicação a órgãos) não são dispensadas nem definidas aqui (D3-25 g).

**Pedido de encerramento da conta PJ com pendências (Ajuste 13, decisão do Tide de 19/12/2026; cartão P113-PO-AJUSTE-13-ENCERRAMENTO; SDD-03 C-02 a C-04, E19/F19.5, Gestão de contas)**

**Em palavras simples:** a Sinergia pode anotar que o cliente quer encerrar a conta mesmo que ainda haja dinheiro, valor preso ou operação sem terminar. A conta **não** é encerrada por isso: o pedido fica aberto e mostra ao operador o que falta resolver. Quando tudo estiver resolvido, o operador conclui, o sistema confere tudo de novo naquela hora e só então a conta fica encerrada. Nada é devolvido, transferido ou apagado sozinho para "limpar" a conta, e todo o histórico fica guardado.

- **C-79.** **Registrar o pedido, mesmo com pendências.** O operador autorizado (papel "operação financeira", D-09; D3-26 d) registra em `POST /admin/contas/{conta}/encerramento` com `motivo` (obrigatório, Q14.6 d) e, se houver, `referenciaPedido` (onde está o pedido do cliente). Vale para conta `ativa` ou `bloqueada` (inclusive bloqueada por suspeita de fraude, C-71); conta `em_abertura` não precisa de pedido (a desistência já encerra direto, C-02) e conta `encerrada` não aceita pedido: as duas dão `422 conta_indisponivel`. Uma conta tem no máximo um pedido aberto: o segundo dá `409 pedido_encerramento_aberto`, com o id do aberto em `detalhes`. Com a conta travada, o core confere as condições da C-80 e grava o pedido `aberto` com as pendências daquela hora (`pendencias_no_registro`) e a trilha `conta.encerramento.solicitar`, na mesma transação. **Pendência não impede registrar:** a resposta é `201` com a lista do que falta, nunca `422 conta_com_pendencias`.
- **C-80.** **O que impede encerrar** (a C-03, mais duas condições). Cada condição tem um código, usado nos `detalhes` do `422 conta_com_pendencias` e na leitura do pedido: `saldo` (saldo diferente de 0, incluindo o dinheiro retido de conta escrow); `bloqueio` (bloqueado maior que 0: ordem judicial, administrativo, garantia ou cautelar, 3.2); `tarifa_pendente` (C-18); `agendamento` (transferência agendada ou esperando aprovação, R4-36 do SDD-04; Pix e boleto agendados, SDD-05 e SDD-06); **`operacao_em_andamento`** (Ajuste 13: operação financeira que já começou e ainda não tem resultado final, por exemplo um Pix enviado esperando a resposta do Banco Central, um pagamento de boleto ainda não liquidado ou uma devolução de Pix por fraude ou erro, o MED, ainda em análise; a lista exata das situações "sem resultado final" é do SDD dono de cada operação, como já é o `agendamento` com o SDD-04; até o módulo existir, a condição é verdadeira); **`escrow_nao_liquidado`** (Ajuste 13, só em conta `modelo = 'escrow'`: acordo sem liberação concluída, isto é, `aguardando_condicao`, `condicao_confirmada` ou `em_analise`, 3.8 e 3.9; conta de movimento nunca tem esta pendência). Nenhuma condição da C-03 sai nem muda de sentido.
- **C-81.** **Pedido aberto não é conta encerrada.** Enquanto o pedido está `aberto`, a conta continua na situação em que estava (`ativa` ou `bloqueada`), com `encerrada_em` nulo, e tudo o que vale para essa situação continua valendo: o IB continua vendo a conta (a C-04 só vale para `encerrada`), extrato e saldo continuam como antes. **Se o pedido muda o que a conta pode fazer** (receber, pagar, transferir) **não é decidido aqui** (D3-26 a). Até a resposta, o pedido não muda nada na movimentação; se a Sinergia quiser impedir saídas enquanto resolve as pendências, usa o bloqueio que já existe (C-02), registrado à parte. Bloquear ou desbloquear a conta não mexe no pedido.
- **C-82.** **Concluir confere tudo de novo.** Concluir é pedir `encerrada` na rota de situação (C-02, D3-10), com motivo. Com a conta travada, o core confere **de novo, naquela hora**, todas as condições da C-80; não usa as pendências gravadas no registro. Faltando qualquer uma: `422 conta_com_pendencias` com os códigos em `detalhes`, a conta **não muda**, o pedido **continua aberto** e nada é gravado. Sem pendência: na mesma transação, a conta vai para `encerrada` com `encerrada_em` (C-02, C-03), o pedido aberto vai para `concluido` com `fechado_em`, e a trilha `conta.situacao.alterar` leva o id do pedido. Conta sem pedido aberto continua podendo ser encerrada como antes (TC-01), se nada estiver pendente (D3-26 b).
- **C-83.** **O motivo fica visível ao operador autorizado.** `GET /admin/contas/{conta}/encerramento` mostra o pedido aberto (ou o último, se não houver aberto) e as pendências **conferidas na hora da leitura**, com as mesmas consultas da C-80 e sem travar a conta: para cada código, os itens que causam a pendência (id da tarifa, do bloqueio, do agendamento, da operação ou do acordo) e os valores, para o operador saber o que resolver e por qual caminho. Como toda leitura da retaguarda, exige `X-Motivo` e grava `acesso_dado_cliente` (8.1). O IB não vê o pedido nesta versão (D3-26 f).
- **C-84.** **Nada é zerado sozinho.** Nem o pedido nem a conclusão fazem estorno, transferência, baixa, isenção de tarifa, liberação de bloqueio, cancelamento de agendamento ou liquidação de acordo escrow. Cada pendência sai **só pelo próprio caminho**, com as regras e a trilha dele: saldo, por uma saída normal pedida pelo cliente ou pela retaguarda (SDD-04, SDD-05; para onde vai o saldo é a D3-26 g); bloqueio, pela liberação (C-28); tarifa, pela cobrança (C-18) ou pela isenção com motivo (C-20); agendamento, pelo cancelamento do SDD-04; operação em andamento, quando o SDD dono chegar ao resultado final; escrow, pela liberação (C-58) ou pela decisão da análise (D3-24).
- **C-85.** **Trilha e histórico preservados.** Nada se apaga (P4): o pedido concluído ou cancelado continua legível na retaguarda, com o motivo, quem registrou, as pendências do registro e como terminou; a conta encerrada continua legível (C-04). Registrar, concluir e cancelar têm trilha (8.1). Nenhuma dessas ações grava operação ou lançamento.
- **C-86.** **Cancelar o pedido** [recomendação, D3-26 c]. O operador autorizado cancela o pedido `aberto` com `motivo` (por exemplo, o cliente desistiu): o pedido vai para `cancelado` com `fechado_em` e `fechamento_motivo`, trilha `conta.encerramento.cancelar`, e a conta não muda. Sem pedido aberto: `404 pedido_encerramento_inexistente`. Pedido `concluido` não se cancela (a conta encerrada é final, C-02).
- **C-87.** **Só documentação, sem prazo regulatório.** Este ajuste descreve a regra e os testes; não altera código e não encerra conta nenhuma. Prazos para concluir o encerramento, aviso ao cliente e exigências do Banco Central para encerramento de conta **não são definidos aqui** (D3-26 h).

**Matriz mínima de bloqueios e restrições (Ajuste 14, pedido do Tide de 20/12/2026; cartão P114-PO-AJUSTE-14-MATRIZ-RESTRICOES; SDD-03 C-01/C-19, D3-02/D3-04; SDD-01 e SDD-02; pedidos 08 a 10 e 12)**

**Em palavras simples:** uma conta pode ter, ao mesmo tempo, travas de tipos diferentes. Esta tabela é o **lugar único** para ver quais são, o que cada uma trava, quem põe, com que prova e como sai. Ela **não cria regra**: cada linha aponta para a regra que já existe, e o que ainda não foi decidido aparece como **[aberto]**. São quatro famílias: (1) **a conta**, quando há suspeita de fraude: nada novo sai, o que chega entra; (2) **um valor**, por ordem judicial, decisão administrativa ou garantia: fica separado só aquele montante; (3) **o escrow**: o dinheiro da conta é da operação combinada e só sai pelo caminho do acordo; (4) **o acesso**: uma pessoa ou um vínculo perde a entrada, mas o dinheiro e os outros usuários da conta não mudam.

| Família   | Restrição                                                          | Escopo (o que fica preso)                                                                                     | Entradas (crédito)                                                        | Saídas (débito)                                                                                                                                                                                                                                     | Acesso (IB e app)                                                                                                                     | Autoridade (quem põe e quem tira)                                                                                                     | Evidência registrada                                                                                                                                                                    | Condição de liberação                                                                                    | Em aberto                                    |
| --------- | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| 1. Conta  | Bloqueio operacional por suspeita de fraude (Ajuste 12)            | a conta PJ de movimento inteira, só para **saídas novas** (C-71)                                              | **aceitas**, as normais (C-74; responde a D3-02 só para este caso)        | toda saída **nova** recusada, sem débito (C-73); tarifa segue a C-19 **[aberto, D3-27 b]**; ordens e devoluções obrigatórias seguem o SDD de cada uma (D3-25 d); saída já em andamento: C-76 **[aberto, D3-27 c]**                                  | a pessoa entra; a conta sai da lista das que se podem escolher, como toda conta bloqueada; o cliente não vê a causa (C-77, D3-25 f)   | retaguarda, papel "operação financeira" (D-09), sem workflow, nos dois sentidos (C-71, C-75); segunda pessoa no desbloqueio: D3-25 b  | situação, causa `suspeita_fraude`, motivo obrigatório, operador, data e hora na trilha; referência às evidências opcional no bloqueio (C-72; D3-25 c)                                   | desbloqueio `bloqueada → ativa` com motivo; tira **só esta** trava (C-75)                                | D3-25; D3-27 b e c                           |
| 1. Conta  | Conta bloqueada por outro motivo                                   | a conta inteira (C-01)                                                                                        | aceitas, pela recomendação da D3-02, que segue aberta para outros motivos | recusadas, salvo tarifa (C-01, C-19)                                                                                                                                                                                                                | igual à linha acima                                                                                                                   | retaguarda (2.2, C-02)                                                                                                                | motivo e trilha `conta.situacao.alterar` (C-02)                                                                                                                                         | `bloqueada → ativa` (C-02)                                                                               | D3-02; lista de causas: D3-25 a              |
| 2. Valor  | Bloqueio de saldo **judicial**                                     | **o montante** registrado, nunca mais que o disponível na hora (C-26); o resto da conta segue a situação dela | não afeta (C-26: o que faltou não é bloqueado depois; D3-05)              | o montante sai do disponível (C-06, C-08); o resto continua livre se a conta estiver ativa. Efeito restrito ao valor **quando essa for a instrução da ordem**: o core não presume efeito maior nem igual para todas as ordens **[aberto, D3-27 a]** | não afeta; o cliente vê só o total bloqueado, sem a origem (D3-04)                                                                    | retaguarda, papel "operação financeira", sem workflow (2.2; D3-04); **quem executa a ordem e quem pode ler o quê: [aberto, D3-27 a]** | tipo `judicial`, valor pedido e valor bloqueado, `referencia` (processo ou ofício), motivo, operador (3.2); se a referência é obrigatória: D3-27 d                                      | liberação total ou parcial, com a ordem que a autoriza (C-28); só mexe neste bloqueio                    | D3-04, D3-05, D3-27 a e d                    |
| 2. Valor  | Bloqueio de saldo **administrativo**                               | o montante registrado (C-26)                                                                                  | não afeta                                                                 | o montante sai do disponível (C-06, C-08); o resto conforme a situação da conta; nenhum efeito além do valor é presumido                                                                                                                            | não afeta (D3-04)                                                                                                                     | retaguarda, papel "operação financeira" (D3-04)                                                                                       | tipo `administrativo`, valores, `referencia`, motivo, operador (3.2)                                                                                                                    | liberação total ou parcial (C-28)                                                                        | D3-04; que decisão interna autoriza: D3-27 d |
| 2. Valor  | Bloqueio de saldo **de garantia**                                  | o montante registrado (C-26)                                                                                  | não afeta                                                                 | o montante sai do disponível (C-06, C-08); o resto conforme a situação da conta; nenhum efeito além do valor é presumido                                                                                                                            | não afeta (D3-04)                                                                                                                     | retaguarda, papel "operação financeira" (D3-04)                                                                                       | tipo `garantia`, valores, `referencia` (contrato), motivo, operador (3.2)                                                                                                               | liberação total ou parcial (C-28), quando o contrato de garantia permitir                                | D3-04; D3-27 d                               |
| 3. Escrow | Retenção do dinheiro da conta escrow (Ajustes 08 a 10)             | **todo o saldo** da conta `modelo = 'escrow'`, ligado à operação do acordo (3.7, C-55)                        | aceitas e retidas (C-55)                                                  | nenhuma pelo fluxo comum, nem tarifa (C-55); só a liberação única do valor do acordo, depois da condição confirmada (C-56 a C-60); em análise, nada sai (C-67)                                                                                      | a conta aparece no IB como qualquer outra; o acordo fica na retaguarda (D3-19 e)                                                      | retaguarda, papel "operação financeira", registra a confirmação, a liberação e a contestação (C-57, C-58, C-66; D3-23 c)              | acordo com versão (3.7); confirmação com o CPF do responsável e a referência às evidências (C-57); liberação ligada ao acordo e à confirmação (C-61); encaminhamento para análise (3.9) | **só** o fluxo dos pedidos 08 a 10: confirmação e liberação única (C-58); o que sai da análise é a D3-24 | D3-23, D3-24                                 |
| 4. Acesso | Vínculo suspenso (`inativo`) ou revogado (`excluido`, `cancelado`) | **um vínculo**: aquela pessoa naquela conta (SDD-01 3.7.1)                                                    | não afeta                                                                 | não afeta o dinheiro; a pessoa só deixa de pedir saídas por aquela conta                                                                                                                                                                            | a pessoa perde a conta no IB (C-22, C-23; SDD-01 R-18 e R-19); os **outros vínculos** dela e os das outras pessoas na conta não mudam | Master no IB, com senha e token, nunca sobre si mesmo; ou a retaguarda, com motivo (SDD-01 2.2)                                       | trilha `vinculo.situacao.alterar`, de → para, com motivo quando é a retaguarda (SDD-01 8.1)                                                                                             | Master ou retaguarda volta o vínculo para `ativo`, quando o SDD-01 permite                               | nenhum novo                                  |
| 4. Acesso | Credencial da pessoa bloqueada (senha ou token)                    | **a pessoa**: todos os vínculos dela, em todos os parceiros, porque a identidade é única (SDD-01 R-12)        | não afeta                                                                 | não afeta o dinheiro de nenhuma conta                                                                                                                                                                                                               | a pessoa não entra; os vínculos das **outras pessoas** nas mesmas contas não mudam                                                    | o sistema, por tentativas erradas; desbloqueio pela retaguarda ou por "Esqueci a senha" (SDD-01 R-12; D-10)                           | trilha `credencial.bloquear` e `.desbloquear`, com o motivo (tentativas ou operador) (SDD-01 8.1)                                                                                       | desbloqueio da credencial (SDD-01 R-12)                                                                  | D-10 do SDD-01                               |
| 4. Acesso | Empresa suspensa                                                   | todos os vínculos **da empresa**, só no IB e app                                                              | não afeta; a situação da conta não muda (C-05)                            | não afeta o dinheiro; ninguém da empresa pede saída pelo IB enquanto durar                                                                                                                                                                          | bloqueio depois do login; dados visíveis só na retaguarda (C-05; Q14.11)                                                              | retaguarda (SDD-01 2.2)                                                                                                               | trilha `empresa.situacao.alterar` (SDD-01 8.1)                                                                                                                                          | reativar a empresa (SDD-01)                                                                              | nenhum novo                                  |

O bloqueio cautelar do Pix (`cautelar_pix`, 3.2) é um bloqueio de valor que pertence ao SDD-05 (MED); a matriz não o reclassifica e ele segue as regras de lá.

- **C-88.** **Tabela canônica, sem regra nova.** A matriz acima é o resumo oficial das travas da conta. Ela só aponta para as regras dos donos (C-01, C-19, C-26 a C-30, C-55 a C-70, C-71 a C-78, SDD-01, SDD-02); se a matriz e a regra do dono divergirem, **vale a regra do dono** e a matriz é corrigida. Uma trava nova só entra na matriz junto com a regra que a cria.
- **C-89.** **As travas convivem.** Uma conta pode ter, ao mesmo tempo, travas de famílias diferentes (por exemplo: bloqueada por suspeita de fraude, com um bloqueio judicial de valor, sendo escrow, com um vínculo revogado). Cada uma é conferida pelas regras de hoje, e uma saída só passa se **todas** deixarem: a situação da conta aceita débito (C-01), o valor cabe no disponível, que já desconta todos os bloqueios de valor (C-06, C-08), a conta não é escrow, ou é a liberação do acordo (C-55, C-58), e quem pede tem vínculo ativo e permissão (C-22; SDD-02). As entradas seguem só a situação da conta (C-01, C-74) e a retenção do escrow (C-55); bloqueio de valor e acesso não recusam crédito.
- **C-90.** **Liberar uma não tira as outras.** Cada trava sai **só pelo próprio caminho** e só a si mesma: o desbloqueio da conta não libera bloqueio de valor, escrow nem acesso (C-75); a liberação de um bloqueio de valor mexe só naquele bloqueio (C-28) e não muda a situação da conta nem a retenção do escrow; a liberação do escrow ainda exige conta ativa e valor fora de bloqueio (C-58, passos 3 e 5); reativar vínculo, credencial ou empresa não mexe em dinheiro nem na situação da conta. A trilha de cada trava e de cada liberação fica guardada (P4).
- **C-91.** **Acesso não é dinheiro.** Suspender ou revogar afeta a pessoa ou o vínculo, nunca o saldo, o bloqueado, a situação da conta nem os outros vínculos autorizados (SDD-01 3.7.1, R-12; C-05). Se uma conta fica sem nenhum vínculo ativo, o dinheiro continua lá e a retaguarda continua atendendo; quem passa a operar é assunto do SDD-01 (troca de Master).
- **C-92.** **Só documentação.** Este ajuste não muda nenhuma regra de movimentação nem código. Ficam abertos, para o Tide, os pontos que o pedido manda não fechar: detalhes da ordem judicial, tarifas e débitos técnicos no bloqueio por fraude e saídas em andamento (D3-27). Nenhuma regra jurídica é definida aqui.

**Comprovante após o encerramento efetivo da conta PJ (Ajuste 15, decisão do Tide de 19/12/2026; cartão P115-PO-AJUSTE-15-COMPROVANTE-ENCERRAMENTO; SDD-03 C-03/C-04, E19/F19.5, Gestão de contas; depende do Ajuste 13)**

**Em palavras simples:** quando a conta PJ é de fato encerrada, a empresa recebe um comprovante que diz quem é a instituição, de quem era a conta, qual conta (sem mostrar o número inteiro), em que data ela foi encerrada e um protocolo que pode ser conferido. Só recebe quem pode representar a empresa, por um caminho seguro; o parceiro e os demais usuários não recebem. A Sinergia guarda a cópia e vê cada tentativa de envio. Se o envio falhar, fica marcado para reenviar, e o reenvio manda o mesmo comprovante, sem mexer na conta. Pedir o encerramento não gera comprovante: só o encerramento confirmado gera.

- **C-93.** **Só o encerramento efetivo gera comprovante.** O comprovante é emitido **na mesma transação** em que a conta passa a `encerrada` pela C-82 (com ou sem pedido aberto, D3-26 b), vinda de `ativa` ou `bloqueada`. Não geram comprovante: registrar o pedido (C-79), ler o pedido (C-83), a conclusão recusada com `422 conta_com_pendencias` (C-82), cancelar o pedido (C-86) nem qualquer outra mudança de situação. Se a transação do encerramento falha, não há conta encerrada nem comprovante: os dois existem juntos ou nenhum existe. A desistência de conta `em_abertura` (C-02) não gera comprovante nesta versão [recomendação, D3-28 e]. Conta encerrada antes deste ajuste não ganha comprovante retroativo (D3-28 e).
- **C-94.** **Protocolo do pedido não é comprovante.** O pedido de encerramento (3.10) tem o seu id e, se veio, a `referenciaPedido` do atendimento; isso prova só que houve pedido, e nenhuma tela, rota ou mensagem o chama de comprovante. O comprovante tem um **protocolo próprio do encerramento**, único no core, gerado na emissão e ligado à conta, à data efetiva e, se havia, ao pedido concluído (`pedido_id`). O protocolo é **verificável**: apresentado à Sinergia, a retaguarda autorizada o confere em `GET /admin/comprovantes-encerramento/{protocolo}` e vê a que conta e a que data ele corresponde; protocolo que não existe ou é de outro parceiro dá `404 comprovante_inexistente`. Formato do protocolo e conferência pelo próprio cliente ou por terceiros: D3-28 d.
- **C-95.** **Conteúdo mínimo e cópia preservada.** O comprovante traz, no mínimo: (1) a **instituição responsável** pela conta; (2) a **empresa titular** (razão social e CNPJ); (3) a **identificação protegida da conta** (agência e número com parte dos dígitos escondida, nunca o número inteiro); (4) a **data efetiva** do encerramento (`encerrada_em`); (5) o **protocolo verificável** (C-94). **Não traz** o motivo do encerramento, as pendências do pedido, o operador, saldo nem dado de pessoa. Os dados são **copiados na emissão** e nunca mudam (3.11): se a empresa mudar de nome depois, o comprovante continua como foi emitido. A cópia fica na retaguarda autorizada, legível para sempre, como a conta encerrada (C-04, P4). Quem é a instituição responsável e o formato da identificação protegida: D3-28 c e d.
- **C-96.** **Entrega só ao contato autorizado da empresa titular, em canal seguro.** Na emissão, o core grava o primeiro envio (`tentativa = 1`, `origem = 'emissao'`, `pendente`) e o envio sai **depois** que a transação é confirmada, para não entregar comprovante de encerramento que não aconteceu. O destino é o **contato autorizado da empresa titular**: uma pessoa com poder de representar a empresa, conferida **na hora de cada envio** (vínculo ativo na empresa e poder de representação, SDD-01). **Nunca** recebem o comprovante: o parceiro, o contato do parceiro, nem usuários vinculados à conta sem autorização para representar a empresa (por exemplo, um Operador). Sem contato autorizado na hora, o envio não sai e fica `falhou` com `sem_contato_autorizado` (C-97). O canal tem de ser seguro (só o destinatário consegue abrir); **qual canal**, quem é exatamente o contato autorizado e o prazo de entrega **não são fixados aqui** (D3-28 a, b, f). O IB não mostra o comprovante, porque a conta encerrada sai do IB (C-04, D3-03).
- **C-97.** **Falha vira pendência de reenvio, com o mesmo comprovante.** Cada tentativa termina `entregue` ou `falhou` (com `falha_motivo`), registrada pelo serviço que entrega (definido junto com o canal, D3-28 a), com trilha. O comprovante cujo envio mais recente está `falhou` aparece na retaguarda como **pendência de reenvio**. O reenvio é pedido pelo operador autorizado em `POST .../encerramento/comprovante/reenvio`, com `motivo`: grava um envio novo (`origem = 'reenvio'`, `tentativa` seguinte, `pendente`) do **mesmo** comprovante, com o mesmo protocolo e o mesmo conteúdo. Reenviar **não** reabre a conta, **não** emite outro comprovante, **não** encerra de novo, não grava operação e não muda a situação da conta (que continua `encerrada`, C-02). Com um envio `pendente`, o segundo pedido de reenvio dá `409 envio_em_andamento`. Reenviar depois de `entregue` (a empresa diz que perdeu) também é permitido, com motivo. Reenvio automático e número máximo de tentativas: D3-28 f.
- **C-98.** **Status de entrega rastreável.** `GET .../encerramento/comprovante` mostra o comprovante como emitido e **todas** as tentativas, em ordem, com origem, canal, situação, motivo da falha, quem pediu e as datas; o destino aparece só como referência à pessoa, sem o endereço completo. Como toda leitura da retaguarda, exige `X-Motivo` e grava `acesso_dado_cliente` (8.1). Quem pode ler e reenviar: o papel "operação financeira" (D-09), como no pedido (D3-26 d) [recomendação, D3-28 b].
- **C-99.** **Um comprovante por conta.** A UQ em `conta_id` garante um comprovante só, mesmo com conclusões simultâneas (a conta travada da C-82 já põe em fila, e a segunda vê a conta `encerrada` e leva `409 situacao_invalida`, TC-04). Nada apaga nem troca o comprovante.
- **C-100.** **Só documentação.** Este ajuste descreve a regra e os testes; não altera código, não emite documento real e não envia nada a ninguém. Canal, prazo legal de entrega, identidade do emissor e formato do documento **não são fixados** sem validar o arranjo de produção (D3-28).

**Dicionário de campos da conta PJ (Ajuste 17, cartão P117-PO-AJUSTE-17-DICIONARIO-EMPRESA-CONTA; E14/H14.2, E19/H19.3)**

Detalha, campo a campo, a lista da C-36. Usa as mesmas colunas do dicionário da empresa titular e do Master inicial (SDD-01, 3.3.4), que é o par deste: **R** = salvar a proposta; **A** = passar a `ativa` (C-33); **C** = só quando aplicável; **G** = gerado pelo core; **Ret** = retaguarda (papel e motivo); **IB** = Master e Operadores da conta; **fixo**, **edita** (com versão e trilha) e **ação** (só por ação própria registrada). A conta **aponta** para a empresa e para o Master; não repete os dados deles. Não muda código nem API.

| Campo                                      | Significado                                                                                          | Tipo                            | Fonte                                                                 | Etapa            | Validação                                                                | Quem vê                      | Mudança                                                 |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------- | ------------------------------- | --------------------------------------------------------------------- | ---------------- | ------------------------------------------------------------------------ | ---------------------------- | ------------------------------------------------------- |
| `id`                                       | código interno da conta                                                                              | texto                           | core                                                                  | G                | —                                                                        | Ret                          | fixo                                                    |
| `empresa_id`                               | empresa titular (SDD-01, 3.3.4)                                                                      | id da empresa                   | operador escolhe a empresa existente ou cria uma nova                 | R                | empresa existe **no mesmo parceiro** (C-31; FK composta)                 | Ret; IB (como razão social)  | fixo                                                    |
| `parceiro_id`                              | contexto do parceiro                                                                                 | id do parceiro                  | core, copiado da empresa                                              | G                | nunca diferente do da empresa                                            | Ret                          | fixo                                                    |
| `titular`                                  | nome do titular no extrato                                                                           | texto                           | core, cópia da razão social no dia da abertura                        | G                | igual à razão social naquele dia; hoje o esquema aceita digitado (D3-17) | Ret; IB                      | fixo (a empresa mudar de nome não muda)                 |
| `modelo`                                   | `movimento` (conta do dia a dia) ou `escrow`                                                         | lista                           | operador                                                              | R                | só os dois valores; padrão `movimento`                                   | Ret; IB                      | fixo (trocar de modelo não está previsto)               |
| Acordo escrow (só `escrow`)                | as condições da conta de garantia                                                                    | ver o dicionário do Ajuste 08   | operador                                                              | R/A              | no dicionário do Ajuste 08                                               | Ret                          | no dicionário do Ajuste 08                              |
| Finalidade (proposta)                      | para que a empresa vai usar a conta                                                                  | lista                           | operador                                                              | A                | lista da D3-18                                                           | Ret                          | edita                                                   |
| `categoria`                                | nome comercial mostrado no IB                                                                        | texto                           | operador                                                              | —                | D3-12                                                                    | Ret; IB                      | edita                                                   |
| Parâmetros aplicáveis                      | regras que valem para a conta (agência padrão, perfil de tarifa padrão, dia da mensalidade, limites) | vêm da configuração do parceiro | core, lendo a configuração vigente do parceiro                        | G                | configuração do parceiro existe e está vigente                           | Ret                          | o que a conta guarda e o que segue o parceiro: D3-A17.1 |
| `agencia`                                  | agência da conta                                                                                     | texto                           | core, a agência padrão do parceiro                                    | G                | regra de geração (D3-11); hoje o esquema aceita informada (4.3)          | Ret; IB                      | fixo                                                    |
| `numero`                                   | número da conta, com dígito                                                                          | texto                           | core, pela regra de geração                                           | G                | único na agência (`409`); formato e dígito: D3-11                        | Ret; IB                      | fixo                                                    |
| Tarifário e versão (`conta_perfil_tarifa`) | perfil de tarifa da conta e versão vigente                                                           | id do perfil; versão            | core: o padrão do parceiro, ou um perfil existente escolhido da lista | G                | perfil do parceiro com versão vigente hoje (C-31); nunca valor digitado  | Ret; IB (Tarifas)            | ação (troca de perfil, C-16)                            |
| `situacao`, `situacao_desde`               | em abertura, ativa, bloqueada, encerrada                                                             | lista; data e hora              | core                                                                  | G                | nasce `em_abertura`; transições da C-02; `ativa` só com a C-33           | Ret; IB (efeito na escolha)  | ação (`/situacao`)                                      |
| `aberta_em`                                | data de abertura                                                                                     | data contábil                   | core, o dia em que a proposta é gravada                               | G                | data do parceiro (fuso)                                                  | Ret; IB                      | fixo                                                    |
| `encerrada_em`                             | data de encerramento                                                                                 | data                            | core                                                                  | G                | só com `encerrada`                                                       | Ret                          | ação                                                    |
| Saldo, bloqueado, disponível               | dinheiro da conta (3.1)                                                                              | centavos                        | core, pelos lançamentos                                               | G                | começa em 0; nunca vem de formulário                                     | Ret; IB (conforme permissão) | só por lançamento                                       |
| Master inicial                             | quem administra os acessos                                                                           | vínculo (SDD-01, 3.3.4)         | operador indica a pessoa                                              | R (SDD-01, D-16) | mínimo de um Master (SDD-01, R-24)                                       | Ret; IB                      | ação                                                    |
| `versao`, `criado_em`                      | controle de edição                                                                                   | número; data e hora             | core                                                                  | G                | —                                                                        | Ret                          | core                                                    |

**O que nunca vem do formulário.** Saldo (e bloqueado e disponível), situação e protocolo não são dados que o operador informa: o saldo nasce 0 e só muda por lançamento; a situação nasce `em_abertura` e só muda pela C-02 e pela C-33; o protocolo, quando a abertura passar por uma solicitação de aprovação (SDD-08), é gerado pelo core. Se vierem no pedido, o core recusa (`400 entrada_invalida`, pelos esquemas estritos).

**Escrow.** Os campos do acordo de uma conta `escrow` (depositante, beneficiário, condição, modelo e versão do modelo) estão no dicionário complementar do **Ajuste 08** (cartão P108-PO-AJUSTE-08-ESCROW-ABERTURA, seção "Escrow v1: o acordo da abertura" deste SDD, em integração por outra branch). Este dicionário não os repete.

**O que o `contaCoreSchema` de hoje é.** O esquema que existe no pacote de contratos (`id`, `agencia`, `numero`, `titular`, `saldo`) descreve a **leitura da conta da demonstração**: é o que o IB mostra de uma conta que já existe. **Não é** a lista de dados para abrir uma conta. Para abrir, valem este dicionário e o da empresa titular (SDD-01, 3.3.4).

**Conciliação dos contratos de abertura (SDD-01 e SDD-03).** Hoje os dois SDDs descrevem a abertura de jeitos diferentes:

| Assunto                 | SDD-01 (4.3)                                    | SDD-03 (4.2 e 4.3)                 | Dicionário (este e SDD-01, 3.3.4)                               |
| ----------------------- | ----------------------------------------------- | ---------------------------------- | --------------------------------------------------------------- |
| Rota                    | `POST /admin/empresas/{e}/contas`               | `POST /admin/contas`               | uma só (SDD-01, D-A17.1)                                        |
| Empresa                 | no caminho                                      | campo `empresa` no corpo           | referência à empresa do mesmo parceiro                          |
| Origem do titular       | cópia da razão social na abertura (SDD-01, 3.4) | campo `titular` digitado           | cópia automática (D3-17)                                        |
| Master inicial          | no mesmo pedido (`novaContaSchema`)             | não aparece                        | no mesmo pedido, como vínculo (SDD-01, R-24)                    |
| Agência e número        | não detalhado                                   | opcionais; ausentes, o core gera   | gerados pelo core (D3-11, D3-17)                                |
| Esquema de entrada      | `novaContaSchema`, citado e nunca escrito       | `aberturaContaCoreSchema`, escrito | a ser escrito a partir dos dicionários, num cartão de contratos |
| Erro de número repetido | `409 conta_em_uso`                              | `409 numero_em_uso`                | um nome só                                                      |

Até a resposta da D-A17.1 do SDD-01, nenhum dos dois contratos muda.

**Gerais**

- **C-32.** Toda leitura do IB e da retaguarda passa pelo repositório escopado (R-17); nenhuma consulta de extrato, tarifa ou bloqueio roda sem `parceiro_id` e `conta_id` no `WHERE`.
- **C-33.** Toda escrita deste SDD segue R-14 a R-16 do SDD-00 (chave, ator, tudo na mesma transação, trilha junto).

---

## 6. Concorrência e idempotência

Vale o roteiro 6.1 do SDD-00 (transação `READ COMMITTED`, `SELECT ... FOR UPDATE` em ordem crescente de id, `lock_timeout` 2 s, até 3 repetições em impasse, `503 tente_novamente`). O que este SDD acrescenta:

| Operação                                   | Contas travadas (em ordem de id)                                              | Escopo da idempotência                                                | Observação                                                                                                                                                                                            |
| ------------------------------------------ | ----------------------------------------------------------------------------- | --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Abrir conta                                | nenhuma (conta nova); a UQ de número resolve a corrida                        | `admin.contas.abrir`                                                  | número repetido entre duas aberturas simultâneas: a segunda leva `409 numero_em_uso`                                                                                                                  |
| Mudar situação                             | a conta                                                                       | `admin.contas.situacao`                                               | encerrar confere C-03 com a trava                                                                                                                                                                     |
| Bloquear                                   | a conta                                                                       | `admin.bloqueios.criar`                                               | o `min(solicitado, disponível)` é calculado com a trava (C-26)                                                                                                                                        |
| Liberar                                    | a conta do bloqueio                                                           | `admin.bloqueios.liberar`                                             | duas liberações simultâneas do mesmo bloqueio: a trava da conta as serializa; a segunda vê o restante novo                                                                                            |
| Nova versão de perfil                      | nenhuma conta; trava otimista `versaoAtual` + PK (`perfil_id`, `versao`)      | `admin.perfis_tarifa.versao`                                          | igual à configuração do parceiro (SDD-00 6.3)                                                                                                                                                         |
| Trocar perfil da conta                     | a conta                                                                       | `admin.contas.perfil_tarifa`                                          | PK (`conta_id`, `desde`) recusa duas trocas no mesmo dia                                                                                                                                              |
| Isentar tarifa                             | a conta (e `interna:{p}:tarifas` se já foi cobrada)                           | `admin.tarifas.isentar`                                               | PK de `tarifa_baixa` e UQ da devolução recusam a segunda                                                                                                                                              |
| `registrarUso` (C-17)                      | **já travada** pelo módulo chamador                                           | a do chamador                                                         | a contagem `ordem_no_mes` é feita com a conta travada; a UQ (`conta_id`, `servico`, `competencia`, `ordem_no_mes`) é a rede de segurança                                                              |
| Cobrador de tarifas (C-18)                 | a conta e `interna:{p}:tarifas`                                               | não usa HTTP; a PK de `tarifa_baixa` garante cobrar uma vez           | uma instância só do cobrador por vez, com `pg_try_advisory_lock` (é trava, não regra; cabe em P1). Lote de até 500 tarifas por ciclo                                                                  |
| Mensalidade (C-21)                         | nenhuma (só `INSERT` em `tarifa`)                                             | a UQ de `tarifa`                                                      | rodar duas vezes no mesmo dia não duplica                                                                                                                                                             |
| Registrar ou corrigir acordo escrow (C-51) | a conta                                                                       | `admin.contas.acordo_escrow`                                          | trava otimista `versaoAtual` + PK (`acordo_id`, `versao`); a trava da conta serializa com a ativação, que confere o acordo (C-50)                                                                     |
| Confirmar a condição do escrow (C-57)      | a conta escrow                                                                | `admin.escrow.confirmar`                                              | UQ `acordo_id` em `escrow_confirmacao` recusa a segunda (`409 condicao_ja_confirmada`)                                                                                                                |
| Liberar o escrow (C-58 a C-60)             | a conta escrow e a de destino                                                 | `admin.escrow.liberar`                                                | a trava põe pedidos simultâneos em fila; UQ `acordo_id` em `escrow_liberacao` e UQ parcial em `operacao` impedem o segundo pagamento                                                                  |
| Contestar o escrow (C-66, Ajuste 10)       | a conta escrow                                                                | `admin.escrow.contestar`                                              | a trava põe a contestação e a liberação em fila: ou a liberação vem antes (e a contestação leva `409 liberacao_ja_concluida`) ou a contestação vem antes (e a liberação leva `422 acordo_em_analise`) |
| Tarefa de vencimento (C-65, Ajuste 10)     | a conta escrow, uma por vez                                                   | não usa HTTP; a UQ parcial `prazo_vencido` garante encaminhar uma vez | uma instância só por vez, com `pg_try_advisory_lock`; com a conta travada, confere de novo confirmação, liberação e prazo antes de gravar; a confirmação concorrente leva `422 prazo_vencido`         |
| Emitir o comprovante (C-93, Ajuste 15)     | **já travada** pela conclusão do encerramento (C-82)                          | a de `admin.contas.situacao`                                          | mesma transação do encerramento; a UQ em `conta_id` do comprovante é a rede de segurança (C-99)                                                                                                       |
| Reenviar o comprovante (C-97, Ajuste 15)   | nenhuma conta (está `encerrada`); trava a linha do comprovante (`FOR UPDATE`) | `admin.contas.comprovante_reenvio`                                    | a UQ parcial de envio `pendente` recusa o segundo reenvio simultâneo (`409 envio_em_andamento`)                                                                                                       |

**Leituras não travam** (SDD-00 6.1). O extrato e o saldo leem a fotografia confirmada; para a página e os totais saírem da mesma fotografia, a consulta do extrato roda numa transação `REPEATABLE READ, READ ONLY` (contagem, somas, saldos inicial e final e a página).

**Por que o cobrador e não a cobrança na hora:** se cada TED cobrasse a tarifa na própria transação, toda transferência de todos os clientes do parceiro travaria `interna:{p}:tarifas`, que viraria fila única. Com o cobrador, a transação do cliente só faz `INSERT` em `tarifa` (sem trava nova) e a interna é travada por um processo só. Custo: a tarifa aparece no extrato até um minuto depois. Como reverter: chamar a cobrança dentro de `registrarUso` e apagar o cobrador; as tabelas não mudam.

---

## 7. Erros

Formato e códigos do SDD-00 (seção 7) continuam. Códigos novos deste SDD:

| HTTP | `erro`                            | Mensagem                                                                | Quando                                                  | O BFF traduz para           |
| ---- | --------------------------------- | ----------------------------------------------------------------------- | ------------------------------------------------------- | --------------------------- |
| 404  | `lancamento_inexistente`          | Lançamento não encontrado.                                              | `{id}` não é da conta (ou não existe)                   | `404 nao-encontrado` (hoje) |
| 404  | `empresa_inexistente`             | Empresa não encontrada.                                                 | C-31                                                    | só retaguarda               |
| 404  | `perfil_tarifa_inexistente`       | Perfil de tarifa não encontrado.                                        | C-31, troca de perfil                                   | só retaguarda               |
| 404  | `bloqueio_inexistente`            | Bloqueio não encontrado.                                                | C-30                                                    | só retaguarda               |
| 404  | `tarifa_inexistente`              | Tarifa não encontrada.                                                  | isenção de tarifa que não existe ou é de outro parceiro | só retaguarda               |
| 409  | `situacao_invalida`               | A conta não pode passar para esta situação.                             | C-02                                                    | só retaguarda               |
| 409  | `numero_em_uso`                   | Já existe conta com este número nesta agência.                          | C-31                                                    | só retaguarda               |
| 409  | `nome_em_uso`                     | Já existe perfil com este nome.                                         | perfil novo com nome repetido no parceiro               | só retaguarda               |
| 409  | `bloqueio_encerrado`              | Este bloqueio já foi liberado.                                          | C-28                                                    | só retaguarda               |
| 409  | `tarifa_ja_isentada`              | Esta tarifa já foi isentada.                                            | C-20                                                    | só retaguarda               |
| 422  | `conta_com_pendencias`            | A conta tem pendências e não pode ser encerrada.                        | C-03 (com `detalhes`)                                   | só retaguarda               |
| 422  | `ativacao_pendente`               | A conta ainda não pode movimentar: faltam validações.                   | C-33 (com `detalhes`; Ajuste 01); C-50 (Ajuste 08)      | só retaguarda               |
| 422  | `segunda_aprovacao_exigida`       | Este parceiro exige segunda aprovação. Envie a ativação para aprovação. | C-39 (Ajuste 06)                                        | só retaguarda               |
| 422  | `valor_acima_do_bloqueado`        | Valor acima do saldo bloqueado.                                         | C-28                                                    | só retaguarda               |
| 422  | `vigencia_invalida`               | A nova regra precisa começar depois de hoje.                            | C-15, C-16                                              | só retaguarda               |
| 422  | `tarifa_gratuita`                 | Esta tarifa não foi cobrada.                                            | C-20                                                    | só retaguarda               |
| 404  | `acordo_inexistente`              | Esta conta não tem acordo escrow.                                       | C-47 (Ajuste 08)                                        | só retaguarda               |
| 409  | `acordo_fechado`                  | O acordo não pode mais ser alterado: a conta já saiu da abertura.       | C-51 (Ajuste 08)                                        | só retaguarda               |
| 422  | `acordo_so_em_escrow`             | Só conta escrow tem acordo.                                             | C-47 (Ajuste 08)                                        | só retaguarda               |
| 422  | `titular_igual_parceiro`          | A empresa titular não pode ser o próprio parceiro.                      | C-47 (Ajuste 08)                                        | só retaguarda               |
| 409  | `condicao_ja_confirmada`          | A condição deste acordo já foi confirmada.                              | C-57 (Ajuste 09)                                        | só retaguarda               |
| 409  | `liberacao_ja_concluida`          | O pagamento deste acordo já foi feito.                                  | C-60 (Ajuste 09; `detalhes` com o id da operação)       | só retaguarda               |
| 422  | `condicao_nao_confirmada`         | A condição do acordo ainda não foi confirmada.                          | C-56 (Ajuste 09)                                        | só retaguarda               |
| 422  | `responsavel_divergente`          | Este CPF não é o do responsável pela confirmação.                       | C-57 (Ajuste 09)                                        | só retaguarda               |
| 422  | `beneficiario_divergente`         | A conta de destino não é do beneficiário do acordo.                     | C-58 (Ajuste 09)                                        | só retaguarda               |
| 422  | `acordo_em_analise`               | O acordo está em análise na Sinergia. Nada sai até a decisão.           | C-67 (Ajuste 10)                                        | só retaguarda               |
| 422  | `prazo_vencido`                   | O prazo do acordo venceu sem a condição confirmada.                     | C-65 (Ajuste 10)                                        | só retaguarda               |
| 404  | `pedido_encerramento_inexistente` | Esta conta não tem pedido de encerramento aberto.                       | C-83, C-86 (Ajuste 13)                                  | só retaguarda               |
| 409  | `pedido_encerramento_aberto`      | Já existe um pedido de encerramento aberto para esta conta.             | C-79 (Ajuste 13; `detalhes` com o id do pedido aberto)  | só retaguarda               |
| 404  | `comprovante_inexistente`         | Não há comprovante de encerramento para esta conta ou este protocolo.   | C-93, C-94 (Ajuste 15)                                  | só retaguarda               |
| 409  | `envio_em_andamento`              | Já existe um envio deste comprovante em andamento.                      | C-97 (Ajuste 15; `detalhes` com o id do envio pendente) | só retaguarda               |

Códigos que **já existem** e ganham uso novo: `422 conta_indisponivel` (C-01, C-27; o BFF dos clientes traduz para `422 limite` com a mensagem "Conta indisponível para movimentação.", fechando o "a confirmar no SDD-03" do SDD-00 7.2); `422 saldo_insuficiente` (C-08, inclusive quando o motivo é o bloqueio, sem dizer isso ao cliente); `409 conflito_versao` (nova versão de perfil, troca de perfil no mesmo dia); `404 conta_inexistente` (C-05, C-22). Ajuste 13: `422 conta_com_pendencias` ganha os códigos `operacao_em_andamento` e `escrow_nao_liquidado` em `detalhes` (C-80) e continua só na conclusão, nunca no registro do pedido (C-79); `422 conta_indisponivel` também no registro do pedido em conta `em_abertura` ou `encerrada` (C-79).

`detalhes` de `400 entrada_invalida` no extrato aponta o campo (`de`, `ate`, `maxCentavos`, `q`, `tamanho`), nunca o valor.

---

## 8. Auditoria e log

### 8.1 Ações novas na trilha (`core.trilha`, SDD-00 9.2)

| `acao`                                    | Quando                                                                                       | `alvo_tipo` / `alvo_id` | `antes` / `depois` (só o que mudou)                                                                                                                                                                                                                                                                                                                                                                                                  |
| ----------------------------------------- | -------------------------------------------------------------------------------------------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `conta.abrir`                             | C-31                                                                                         | `conta` / id            | `depois`: empresa, agência, número, modelo, perfil e versão do perfil (C-43, Ajuste 07)                                                                                                                                                                                                                                                                                                                                              |
| `conta.situacao.alterar`                  | C-02                                                                                         | `conta` / id            | `situacao`; na ativação, `depois` traz também `referenciaEvidencias` (C-37) e `politica` (C-41; com segunda aprovação, também o solicitante e `solicitacao_id`); no bloqueio e no desbloqueio por suspeita de fraude, a `causa` (`depois` no bloqueio, `antes` no desbloqueio) e a `referenciaEvidencias`, se veio (C-72, C-75; Ajuste 12); no encerramento com pedido aberto, `depois` traz também o id do pedido (C-82; Ajuste 13) |
| `conta.encerramento.solicitar`            | C-79 (Ajuste 13)                                                                             | `conta` / id            | `depois`: pedido, motivo, referência do pedido do cliente (se veio) e as pendências da hora do registro (só os códigos)                                                                                                                                                                                                                                                                                                              |
| `conta.encerramento.cancelar`             | C-86 (Ajuste 13)                                                                             | `conta` / id            | `antes`: pedido `aberto`; `depois`: `cancelado` e o motivo do cancelamento                                                                                                                                                                                                                                                                                                                                                           |
| `conta.encerramento.comprovante.emitir`   | C-93 (Ajuste 15), na transação do encerramento, mesmo ator                                   | `conta` / id            | `depois`: id do comprovante, protocolo, `pedido_id` (se havia), data efetiva e o primeiro envio `pendente`; sem CNPJ nem destino                                                                                                                                                                                                                                                                                                     |
| `conta.encerramento.comprovante.reenviar` | C-97 (Ajuste 15)                                                                             | `conta` / id            | `depois`: id do comprovante, tentativa nova e o motivo do reenvio                                                                                                                                                                                                                                                                                                                                                                    |
| `conta.encerramento.comprovante.entrega`  | C-97 (Ajuste 15), ator `sistema` (o serviço que entrega)                                     | `conta` / id            | `antes`: envio `pendente`; `depois`: `entregue` ou `falhou` com o motivo da falha, a tentativa e o canal                                                                                                                                                                                                                                                                                                                             |
| `bloqueio.criar`                          | C-26                                                                                         | `bloqueio` / id         | `depois`: tipo, solicitado, bloqueado, referência; e `bloqueado_centavos` da conta                                                                                                                                                                                                                                                                                                                                                   |
| `bloqueio.liberar`                        | C-28                                                                                         | `bloqueio` / id         | restante e `bloqueado_centavos` da conta                                                                                                                                                                                                                                                                                                                                                                                             |
| `tarifa.perfil.criar`                     | perfil novo                                                                                  | `perfil_tarifa` / id    | `depois`: nome e versão 1                                                                                                                                                                                                                                                                                                                                                                                                            |
| `tarifa.perfil.versionar`                 | versão nova                                                                                  | `perfil_tarifa` / id    | itens e mensalidade que mudaram, `vigente_desde`                                                                                                                                                                                                                                                                                                                                                                                     |
| `conta.perfil_tarifa.alterar`             | C-16, C-45                                                                                   | `conta` / id            | perfil, versão (Ajuste 07), `desde`                                                                                                                                                                                                                                                                                                                                                                                                  |
| `tarifa.isentar`                          | C-20                                                                                         | `tarifa` / id           | situação                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `acordo_escrow.registrar`                 | C-47, C-51 (Ajuste 08)                                                                       | `acordo_escrow` / id    | `depois`: modelo, versão do modelo, versão do acordo e os campos que mudaram; `antes`: os mesmos campos da versão anterior                                                                                                                                                                                                                                                                                                           |
| `escrow.condicao.confirmar`               | C-57 (Ajuste 09)                                                                             | `acordo_escrow` / id    | `depois`: confirmação, versão do acordo, CPF do responsável e referência às evidências                                                                                                                                                                                                                                                                                                                                               |
| `escrow.liberar`                          | C-58 (Ajuste 09)                                                                             | `acordo_escrow` / id    | `depois`: liberação, operação, conta de destino, valor, versão do acordo e confirmação                                                                                                                                                                                                                                                                                                                                               |
| `escrow.analise.encaminhar`               | C-65 (ator `sistema`, id `escrow-vencimento`) e C-66 (ator operador) (Ajuste 10)             | `acordo_escrow` / id    | `depois`: encaminhamento, origem, versão do acordo, prazo (vencimento) ou papel e nome de quem contestou (contestação), e referência às evidências; sem operação                                                                                                                                                                                                                                                                     |
| `operacao.efetivar`                       | cobrança e devolução de tarifa (ator `sistema` na cobrança); liberação do escrow (Ajuste 09) | `operacao` / id         | como no SDD-00                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `acesso_dado_cliente`                     | toda leitura da retaguarda (contas, extrato, bloqueios, tarifas)                             | `conta` / id            | sem `antes`/`depois`; com `motivo`                                                                                                                                                                                                                                                                                                                                                                                                   |

O `motivo` de toda ação de operador é obrigatório (Q14.6 d). O motivo da trilha é o do pedido (`motivo` no corpo) para escritas e o `X-Motivo` para leituras.

**Não vai para a trilha:** o uso tarifável registrado por `registrarUso` (a linha de `core.tarifa` já é o registro, ligada à operação de origem, que tem trilha); a leitura do cliente no IB (SDD-00 9.2 e D-04); a mensalidade gerada (é a linha de `tarifa`; a cobrança dela gera `operacao.efetivar`).

### 8.2 Dado sensível

- A `referencia` do bloqueio (número de processo) **é** dado sensível do cliente: vai para a trilha só no `depois` de `bloqueio.criar` e nunca para o log técnico. O IB não recebe a lista de bloqueios nesta versão (só o total), ver D3-04.
- O CNPJ inteiro não sai na rota de consolidado (C-24) nem no log técnico.
- No acordo escrow (Ajuste 08), nomes, CPF e CNPJ do depositante, do beneficiário e do responsável, a referência da operação e a observação **são** dado sensível: vão para a trilha `acordo_escrow.registrar` e nunca para o log técnico, que grava só o id do acordo e a versão. Na confirmação e na liberação (Ajuste 09), o CPF do responsável e a referência às evidências seguem a mesma regra: trilha sim, log técnico não (o log grava só ids e a situação financeira). No encaminhamento para análise (Ajuste 10), o nome de quem contestou, o motivo alegado e a referência às evidências também: trilha sim, log técnico e fila da retaguarda não (a fila mostra só ids, origem e datas, C-64).
- No bloqueio por suspeita de fraude (Ajuste 12, C-77), a causa, o motivo e a referência às evidências **são** dado sensível: vão para a trilha `conta.situacao.alterar` e para a leitura da retaguarda (`situacaoCausa`), nunca para o IB nem para o log técnico (que grava só o id da conta e a situação nova). A recusa ao cliente é a mesma de qualquer conta `bloqueada`.
- No pedido de encerramento (Ajuste 13, C-79), o motivo e a referência do pedido do cliente vão para a trilha e para a leitura da retaguarda, nunca para o log técnico (que grava só o id da conta, o id do pedido, a situação do pedido e os códigos de pendência, sem valores).
- No comprovante de encerramento (Ajuste 15, C-95 e C-96), a razão social, o CNPJ da titular e o destino do envio (a pessoa e o endereço do canal) **são** dado sensível: ficam no comprovante, na leitura da retaguarda e no envio ao contato autorizado, nunca no log técnico (que grava só o id da conta, o id do comprovante, a tentativa e a situação do envio) nem na trilha (que leva o protocolo e os ids, C-93). O número completo da conta nunca entra no comprovante.
- O `q` do extrato (o que a pessoa buscou) não vai para o log técnico (pode ter nome de terceiro); o log grava só que houve busca (`busca: true`).

### 8.3 Log técnico (acrescenta ao SDD-00 9.4)

- Cobrador: uma linha por ciclo, com `cobradas`, `ficaram_pendentes`, `ms`; nível `aviso` se o ciclo passar de 30 s; `erro` se falhar.
- Mensalidade: uma linha por parceiro por dia de cobrança, com a quantidade gerada.
- Extrato: `rota`, `status`, `ms`, `itens`, `total` e quais filtros vieram (só os nomes, não os valores).

---

## 9. Casos de teste

Formato Dado / Quando / Então. "[PG]" = exige Postgres; os outros rodam também no repositório em arquivo (SDD-00 11). Numeração **TC-NN**.

### Situação da conta

- **TC-01.** **Dado** uma conta `ativa` com saldo 0, **quando** a retaguarda pede `encerrada` com motivo, **então** `200`, `situacao = 'encerrada'`, `encerradaEm` = hoje, trilha `conta.situacao.alterar` com o motivo.
- **TC-02.** **Dado** uma conta com saldo 1, **quando** pede encerrar, **então** `422 conta_com_pendencias` com `detalhes` contendo `saldo`, e a situação não muda.
- **TC-03.** **Dado** uma conta com saldo 0 e um bloqueio com restante 0 e uma tarifa pendente de 850, **quando** pede encerrar, **então** `422 conta_com_pendencias` com `detalhes` só com `tarifa_pendente`.
- **TC-04.** **Dado** uma conta `encerrada`, **quando** pede `ativa`, **então** `409 situacao_invalida`.
- **TC-05.** **Dado** uma conta `ativa`, **quando** pede `ativa`, **então** `409 situacao_invalida` e nenhuma linha na trilha.
- **TC-06.** **Dado** uma conta `bloqueada` com saldo 1000, **quando** chega uma transferência que a debita, **então** `422 conta_indisponivel`; **quando** chega uma que a credita, **então** `201` e saldo sobe.
- **TC-07.** **Dado** uma conta `encerrada`, **quando** chega um crédito, **então** `422 conta_indisponivel`; **quando** o IB lê o extrato dela, **então** `404 conta_inexistente`; **quando** a retaguarda lê o extrato dela (com `X-Motivo`), **então** `200` com o histórico.
- **TC-08.** **Dado** uma conta de empresa suspensa, **quando** o BFF dos clientes lê o saldo, **então** `404 conta_inexistente` com o mesmo corpo de uma conta inventada; **quando** a retaguarda lê com motivo, **então** `200`.

### Saldo e bloqueio

- **TC-09.** **Dado** saldo 10000 e nenhum bloqueio, **quando** bloqueia 3000 (judicial, com referência), **então** `201`, `valorBloqueadoCentavos = 3000`, e `GET /saldo` mostra saldo 10000, bloqueado 3000, disponível 7000.
- **TC-10.** **Dado** saldo 10000 e bloqueado 3000, **quando** chega um débito de 7001, **então** `422 saldo_insuficiente`, com a mesma mensagem de sem bloqueio; de 7000, `201`.
- **TC-11.** **Dado** saldo 5000 e disponível 2000, **quando** bloqueia 4000, **então** `valorSolicitadoCentavos = 4000`, `valorBloqueadoCentavos = 2000`, disponível 0.
- **TC-12.** **Dado** disponível 0, **quando** bloqueia 1000, **então** `201` com `valorBloqueadoCentavos = 0`, `restanteCentavos = 0`, e a ordem está gravada.
- **TC-13.** **Dado** um bloqueio de 3000, **quando** libera 1000, **então** restante 2000 e bloqueado da conta cai 1000; **quando** libera sem valor, **então** restante 0; **quando** libera de novo, **então** `409 bloqueio_encerrado`.
- **TC-14.** **Dado** um bloqueio com restante 2000, **quando** libera 2001, **então** `422 valor_acima_do_bloqueado` e nada muda.
- **TC-15.** **Dado** uma conta `encerrada`, **quando** bloqueia, **então** `422 conta_indisponivel`.
- **TC-16.** [PG] **Dado** saldo 10000, **quando** um débito de 8000 e um bloqueio de 5000 chegam ao mesmo tempo, **então** ou o débito passa (8000) e o bloqueio fica com 2000, ou o bloqueio fica com 5000 e o débito dá `422`; nunca `saldo − bloqueado < 0`.
- **TC-17.** **Dado** um bloqueio de outro parceiro, **quando** a retaguarda pede a liberação com `X-Parceiro` errado, **então** `404 bloqueio_inexistente`.
- **TC-18.** **Dado** qualquer sequência de bloqueios, liberações e débitos da suíte, **quando** termina, **então** C-29 vale para toda conta.
- **TC-19.** **Dado** lançamentos em 10/12 (saldo após 500) e 12/12 (saldo após 800), **quando** pede `GET /saldo?em=2026-12-11`, **então** `saldoCentavos = 500`; `em=2026-12-09`, `0`; `em` amanhã, `400 entrada_invalida`.
- **TC-20.** **Dado** um débito de 300 com chave K que deu `201`, **quando** a mesma chave chega de novo depois de um bloqueio que zerou o disponível, **então** a resposta guardada `201` volta, sem novo débito (idempotência vem antes da regra).

### Extrato

- **TC-21.** **Dado** 45 lançamentos nos últimos 30 dias, **quando** pede o extrato sem filtros, **então** `total = 45`, `pagina = 1`, `tamanho = 20`, 20 itens do mais recente para o mais antigo, `de` = hoje − 30 dias, `ate` = hoje.
- **TC-22.** **Dado** os mesmos 45, **quando** pede `pagina=3`, **então** 5 itens; `pagina=4`, `itens: []` e `total = 45`.
- **TC-23.** **Dado** `de=2025-01-01&ate=2026-12-18` (mais de 366 dias), **quando** pede, **então** `400 entrada_invalida` com `detalhes[0].campo = 'de'`.
- **TC-24.** **Dado** `de` depois de `ate`, **quando** pede, **então** `400 entrada_invalida` com `detalhes[0].campo = 'ate'`.
- **TC-25.** **Dado** entradas de 100 e 300 e saídas de 50 e 200 no período, **quando** pede `movimento=entradas&tamanho=1`, **então** 1 item, `total = 2`, `entradasCentavos = 400`, `saidasCentavos = 0`.
- **TC-26.** **Dado** lançamentos de valor −5000, 5000 e 7000, **quando** pede `minCentavos=5000&maxCentavos=5000`, **então** os dois de valor absoluto 5000 (pontas incluídas).
- **TC-27.** **Dado** um lançamento com contraparte "Ateliê Verde", **quando** pede `q=atelie`, `q=ATELIÊ` ou `q=liê v`, **então** ele aparece nos três; `q=verde design`, não.
- **TC-28.** **Dado** `canais=Pix&canais=TED`, **quando** pede, **então** só lançamentos desses dois canais; `canais=Inexistente`, `400`.
- **TC-29.** **Dado** saldo no fim de 09/12 de 1000 e lançamentos +200 e −50 entre 10/12 e 12/12, **quando** pede `de=2026-12-10&ate=2026-12-12&movimento=saidas`, **então** `saldoInicialCentavos = 1000`, `saldoFinalCentavos = 1150` (não dependem do filtro de movimento) e `saidasCentavos = 50`.
- **TC-30.** **Dado** dois lançamentos efetivados no mesmo segundo, **quando** pede o extrato duas vezes, **então** a ordem é a mesma nas duas (por `versao_conta`).
- **TC-31.** [PG] **Dado** um extrato de 3 páginas sendo lido, **quando** um lançamento novo é gravado entre a contagem e a página na mesma chamada, **então** `total` e `itens` são coerentes entre si (mesma fotografia, `REPEATABLE READ`).
- **TC-32.** **Dado** `movimento=futuros` ou `status=futuro` no BFF, **quando** pede, **então** o BFF não chama o extrato do core para efetivados (C-10) e a resposta vem do módulo de agendamentos (antes do SDD-04: lista vazia, como hoje).
- **TC-33.** **Dado** um lançamento da conta A, **quando** pede `GET /contas/B/lancamentos/{id}` (B do mesmo parceiro, com vínculo), **então** `404 lancamento_inexistente`.
- **TC-34.** **Dado** um vínculo da pessoa só na conta A, **quando** o BFF pede o extrato da conta B com esse `X-Ator`, **então** `404 conta_inexistente`.
- **TC-35.** **Dado** a retaguarda lendo o extrato com motivo, **quando** responde, **então** trilha `acesso_dado_cliente` com o motivo; sem motivo, `400`.
- **TC-36.** [PG] **Dado** uma conta com 100 mil lançamentos em 12 meses, **quando** pede a página 1 de um período de 366 dias com `q`, **então** responde em menos de 500 ms no banco de teste (meta, não regra; o plano usa o índice (`conta_id`, `data_contabil`, `versao_conta`)).
- **TC-37.** **Dado** o log técnico depois de um extrato com `q=Fulano`, **quando** procurado por "Fulano", **então** não aparece.

### Tarifas

- **TC-38.** **Dado** o perfil com TED a 850 e 5 gratuitas, **quando** a conta faz a 1ª a 5ª TED do mês, **então** 5 linhas em `tarifa` com `gratuita = true` e valor 0; **quando** faz a 6ª, **então** linha com valor 850, pendente.
- **TC-39.** **Dado** uma tarifa pendente de 850 e disponível 1000, **quando** o cobrador roda, **então** uma operação `tarifa` com −850 na conta e +850 em `interna:{p}:tarifas`, baixa `cobrada`, lançamento com `canal = 'Tarifa'` no extrato; soma do parceiro continua 0.
- **TC-40.** **Dado** tarifas pendentes de 850 (mais antiga) e 290 e disponível 500, **quando** o cobrador roda, **então** nenhuma é cobrada (fila estrita); **quando** a conta recebe 400 e o cobrador roda de novo, **então** a de 850 é cobrada e a de 290 fica (disponível 50).
- **TC-41.** **Dado** disponível 1000 e a cota gratuita de TED esgotada, **quando** a conta faz uma TED de 1000, **então** `201` (a TED não falha por causa da tarifa) e a tarifa fica pendente.
- **TC-42.** [PG] **Dado** dois processos do cobrador ao mesmo tempo, **quando** rodam, **então** só um trabalha (trava consultiva) e nenhuma tarifa é cobrada duas vezes.
- **TC-43.** **Dado** 10 TEDs da mesma conta ao mesmo tempo com 5 gratuitas no perfil, **quando** todas efetivam, **então** exatamente 5 linhas gratuitas e 5 cobradas, `ordem_no_mes` de 1 a 10 sem repetição.
- **TC-44.** **Dado** a 31ª TED em 31/12 às 23h50 em São Paulo e a 1ª em 01/01 às 00h10, **quando** registram, **então** competências diferentes, e a de 01/01 tem `ordem_no_mes = 1`.
- **TC-45.** **Dado** uma conta no perfil v1 com TED 850 e uma v2 com TED 900 vigente desde amanhã, **quando** a TED é feita hoje, **então** 850 e `perfil_versao = 1`; amanhã, **ainda 850 e `perfil_versao = 1`**: a conta só vai para a v2 por troca explícita (C-44 e C-45; antes do Ajuste 07 passava sozinha para a v2).
- **TC-46.** **Dado** uma versão nova com `vigenteDesde` = hoje, **quando** enviada, **então** `422 vigencia_invalida`; com `versaoAtual` antiga, `409 conflito_versao`.
- **TC-47.** **Dado** um serviço que não está na versão do perfil, **quando** é usado, **então** nenhuma linha em `tarifa`.
- **TC-48.** **Dado** dia de cobrança 1 e 3 contas (ativa, bloqueada, encerrada), **quando** a tarefa diária roda em 01/01 duas vezes, **então** 2 mensalidades (ativa e bloqueada), uma por conta.
- **TC-49.** **Dado** uma tarifa pendente, **quando** a retaguarda isenta com motivo, **então** situação `isentada`, trilha `tarifa.isentar`, e o cobrador não a cobra.
- **TC-50.** **Dado** uma tarifa cobrada de 850, **quando** a retaguarda isenta, **então** operação `tarifa_devolucao` (+850 na conta, −850 na interna) e situação `isentada`; **quando** isenta de novo, **então** `409 tarifa_ja_isentada`.
- **TC-51.** **Dado** uma tarifa gratuita, **quando** isenta, **então** `422 tarifa_gratuita`.
- **TC-52.** **Dado** o IB lendo `GET /contas/{c}/tarifas`, **quando** responde, **então** traz pacote, mensalidade, avulsas com `usadasNoMes` e os totais cobrado e pendente da competência; e o BFF converte para `tarifasContaSchema` em reais sem perder centavo (`850` → `8.5`).
- **TC-53.** **Dado** uma troca de perfil com `desde` = amanhã e outra no mesmo `desde`, **quando** enviadas, **então** a primeira `200`, a segunda `409 conflito_versao`.
- **TC-54.** **Dado** 3 TEDs gratuitas no perfil A (cota 5) e troca para o perfil B (cota 2) valendo hoje+1, **quando** a 4ª TED é feita amanhã, **então** `ordem_no_mes = 4` e é cobrada pelo valor de B (a contagem continua, C-16).

### Multicontas

- **TC-55.** **Dado** uma pessoa com vínculos ativos nas contas A e B do parceiro 1 e na conta C do parceiro 2, **quando** o BFF do parceiro 1 pede o consolidado, **então** só A e B.
- **TC-56.** **Dado** a mesma pessoa com vínculo **bloqueado** em B, **quando** pede, **então** só A.
- **TC-57.** **Dado** a mesma pessoa sem `extrato.visualizar` em B, **quando** pede, **então** só A.
- **TC-58.** **Dado** B de empresa suspensa, **quando** pede, **então** só A.
- **TC-59.** **Dado** o consolidado, **quando** responde, **então** `cnpjMascarado` casa com `^\d{2}\.\*{3}\.\*{3}\/\*{4}-\d{2}$` e o corpo não contém o CNPJ inteiro.
- **TC-60.** **Dado** em A, hoje, entradas 300 e 200 e saída 100, e ontem uma entrada de 999, **quando** pede, **então** `entradasDiaCentavos = 500`, `saidasDiaCentavos = 100`.

### Abertura e contrato

- **TC-61.** **Dado** uma empresa do parceiro e o perfil padrão configurado, **quando** a retaguarda abre a conta sem `perfilTarifa`, **então** `201`, situação `em_abertura` (C-33; antes do Ajuste 01 era `ativa`), saldo 0, perfil = o padrão desde hoje, na versão vigente hoje (C-43), trilha `conta.abrir` com perfil e versão.
- **TC-62.** **Dado** uma empresa de outro parceiro, **quando** abre a conta, **então** `404 empresa_inexistente`.
- **TC-63.** **Dado** a mesma chave K na abertura repetida, **quando** chega, **então** a mesma conta volta com `Idempotent-Replayed: true`, sem conta nova.
- **TC-64.** **Dado** o registro `rotasCoreV1`, **quando** o OpenAPI é gerado, **então** todas as rotas da seção 4 estão nele, e o teste de conformidade (T-52 do SDD-00) passa para cada uma.
- **TC-65.** **Dado** os testes de hoje de `apps/bff/src/servidor.test.ts` sobre extrato, **quando** o BFF passa a usar `/extrato` do core (E3), **então** passam sem mudar asserção.

### Condições para movimentar (Ajuste 01, cartão P101-PO-AJUSTE-01-ATIVACAO-CONTA)

- **TC-66.** **Dado** uma conta `em_abertura`, **quando** chega um crédito, um débito, uma tarifa ou um bloqueio, **então** `422 conta_indisponivel` e saldo, lançamentos e tarifas não mudam (C-33).
- **TC-67.** **Dado** uma conta `em_abertura` com a empresa pendente e o Master com poderes confirmados, **quando** a retaguarda pede `ativa`, **então** `422 ativacao_pendente` com `detalhes` só com `validacao_empresa`.
- **TC-68.** **Dado** a empresa validada e o único Master sem poderes confirmados, **quando** pede `ativa`, **então** `422 ativacao_pendente` com `detalhes` só com `poderes_master`.
- **TC-69.** **Dado** a empresa validada e um Master em `convite` com poderes confirmados para esta conta, **quando** pede `ativa`, **então** `200`, `situacao = 'ativa'` e trilha `conta.situacao.alterar` com o motivo.
- **TC-70.** **Dado** o parceiro ativo e a empresa pendente, **quando** pede `ativa`, **então** `422 ativacao_pendente` (parceiro habilitado não substitui a validação da empresa).
- **TC-71.** **Dado** a pessoa com poderes confirmados na conta A, **quando** a conta B (mesma pessoa como Master, sem confirmação em B) pede `ativa`, **então** `422 ativacao_pendente` com `poderes_master`.
- **TC-72.** **Dado** uma conta `em_abertura`, **quando** o Master entra no IB, **então** ela não pode ser escolhida (`422 conta_indisponivel`) e não aparece no consolidado (C-34).
- **TC-73.** **Dado** uma conta `ativa`, **quando** pede `em_abertura`, **então** `409 situacao_invalida` (C-02).

### Quem registra a ativação (Ajuste 05, cartão P105-PO-AJUSTE-05-OPERADOR-ATIVACAO)

- **TC-74.** **Dado** uma conta `em_abertura` em que o **mesmo operador** marcou a validação da empresa e confirmou os poderes do Master, **quando** esse operador pede `ativa` com motivo e `referenciaEvidencias`, **então** `200`, `situacao = 'ativa'`, nenhuma solicitação do SDD-08 é aberta e a trilha `conta.situacao.alterar` tem o operador como ator, a data, a situação antes e depois, o motivo e a referência (C-36, C-37).
- **TC-75.** **Dado** uma conta `em_abertura` com tudo conferido, **quando** pede `ativa` sem `referenciaEvidencias`, **então** `400 entrada_invalida` e a situação não muda (C-37).
- **TC-76.** **Dado** o mesmo operador e uma conta com validação pendente, **quando** pede `ativa` com referência, **então** `422 ativacao_pendente` (C-33 vale igual, com ou sem segunda pessoa).

### Segunda aprovação parametrizável (Ajuste 06, cartão P106-PO-AJUSTE-06-SEGUNDA-APROVACAO)

- **TC-77.** **Dado** o parceiro com a opção de segunda aprovação desligada (padrão) e uma conta `em_abertura` com tudo conferido, **quando** um operador autorizado pede `ativa` com motivo e referência, **então** `200`, `situacao = 'ativa'` e a trilha traz `politica = { modo: 'um_operador', configuracaoVersao }` (C-36, C-41).
- **TC-78.** **Dado** a opção ligada e a mesma conta, **quando** o operador pede `ativa` direto, **então** `422 segunda_aprovacao_exigida`, a conta continua `em_abertura` e não há trilha `conta.situacao.alterar` (C-39).
- **TC-79.** **Dado** a opção ligada e uma `conta.ativar` pendente para a conta, **quando** chega um crédito, **então** `422 conta_indisponivel` (C-40: nada movimenta antes da segunda aprovação).
- **TC-80.** **Dado** TC-79 e a opção desligada depois, **quando** o primeiro operador pede `ativa` direto, **então** `409 solicitacao_aberta_no_alvo` e a conta continua `em_abertura` (C-42).
- **TC-81.** **Dado** TC-79, **quando** um segundo operador autorizado, diferente do primeiro, aprova a solicitação, **então** a conta fica `ativa` e a trilha tem esse operador como ator, o primeiro como solicitante, `solicitacao_id`, a referência e `politica = { modo: 'dois_operadores', … }` (C-41; SDD-08 T-52).

### Tarifário padrão na abertura (Ajuste 07, cartão P107-PO-AJUSTE-07-TARIFARIO-PADRAO)

- **TC-82.** **Dado** o perfil padrão do parceiro na V1, **quando** a retaguarda abre a conta A, **então** `conta_perfil_tarifa` de A traz o perfil padrão e `perfil_versao = 1`, e a trilha `conta.abrir` traz os dois (C-43).
- **TC-83.** **Dado** TC-82 e a V2 do padrão publicada com vigência amanhã, **quando** chega a vigência da V2, **então** A continua na V1: tarifas e mensalidade de A usam a V1 e nenhuma linha nova aparece em `conta_perfil_tarifa` de A (C-44).
- **TC-84.** **Dado** TC-83, **quando** a retaguarda abre a conta B depois da vigência da V2, **então** B recebe `perfil_versao = 2` (C-44).
- **TC-85.** **Dado** A na V1, **quando** a retaguarda pede a troca de A para a V2 do mesmo perfil, com `desde` = amanhã e motivo, **então** `200`, uma linha nova em `conta_perfil_tarifa` (a da V1 fica), trilha `conta.perfil_tarifa.alterar` com versão 1 antes e 2 depois, ator e motivo; a partir de amanhã A usa a V2 (C-45).
- **TC-86.** **Dado** A aberta no padrão, **quando** se leem as permissões e alçadas de um usuário de A, **então** são as do vínculo dele, sem nada copiado do tarifário nem do parceiro (C-46).

### Escrow v1: abertura com modelo fixo (Ajuste 08, cartão P108-PO-AJUSTE-08-ESCROW-ABERTURA)

- **TC-87.** **Dado** uma empresa do parceiro, **quando** a retaguarda abre uma conta `escrow` com o acordo completo, **então** `201`, conta `em_abertura`, acordo com `modelo = 'condicao_unica'`, `modeloVersao = 1`, `versao = 1`, `faltando = []`, trilhas `conta.abrir` e `acordo_escrow.registrar` (C-47 a C-49).
- **TC-88.** **Dado** a empresa titular com o mesmo CNPJ do parceiro, **quando** abre a conta escrow, **então** `422 titular_igual_parceiro` e nada é gravado (C-47).
- **TC-89.** **Dado** uma conta `movimento`, **quando** se envia um acordo (na abertura ou pelo `PUT`), **então** `422 acordo_so_em_escrow` (C-47).
- **TC-90.** **Dado** uma conta escrow `em_abertura` com o acordo sem beneficiário e sem prazo, a empresa validada e o Master confirmado, **quando** o operador pede `ativa`, **então** `422 ativacao_pendente` com `detalhes` contendo `acordo_escrow` e os campos `beneficiario` e `prazo`, e a conta continua `em_abertura` (C-50).
- **TC-91.** **Dado** o acordo completo e a empresa pendente, **quando** pede `ativa`, **então** `422 ativacao_pendente` com `validacao_empresa` (C-47: a C-33 vale igual).
- **TC-92.** **Dado** o acordo completo com prazo = hoje, **quando** pede `ativa`, **então** `422 ativacao_pendente` com o campo `prazo` (C-50).
- **TC-93.** **Dado** tudo completo e o parceiro com a segunda aprovação ligada, **quando** o operador A pede `ativa` direto, **então** `422 segunda_aprovacao_exigida`; **quando** abre a `conta.ativar` e B aprova, **então** a conta fica `ativa`; e se B aprovar depois de alguém apagar o prazo do acordo, **então** a aplicação recusa com `ativacao_pendente` (C-47, C-50).
- **TC-94.** **Dado** uma conta escrow `em_abertura` com acordo na versão 1, **quando** o operador corrige o valor com `versaoAtual = 1`, **então** `200`, `versao = 2`, a linha da versão 1 continua gravada e a trilha tem antes e depois; com `versaoAtual = 1` de novo, `409 conflito_versao` (C-51).
- **TC-95.** **Dado** a conta escrow já `ativa`, **quando** se envia `PUT .../acordo-escrow`, **então** `409 acordo_fechado` e nada muda (C-51).
- **TC-96.** **Dado** um acordo registrado com `modeloVersao = 1` e uma migração de teste que cria a versão 2 do modelo, **quando** se lê o acordo, **então** continua com `modeloVersao = 1`; um acordo novo registrado depois recebe `2` (C-49).
- **TC-97.** **Dado** duas versões de acordo iguais exceto a `observacao` (uma diz "liberar sem confirmação"), **quando** a ativação confere, **então** o resultado é o mesmo nas duas: a observação não muda regra nenhuma (C-48).
- **TC-98.** **Dado** o log técnico depois de registrar um acordo, **quando** procurado pelo CPF do responsável ou pelo nome do beneficiário, **então** não aparecem (8.2).
- **TC-99.** **Dado** uma conta escrow `ativa`, **quando** se procura no core uma rota ou tarefa que mova dinheiro por causa do acordo (liberar, devolver, vencer o prazo), **então** não existe nesta versão (C-53). (Ajuste 09: a liberação passa a existir, só pela C-58, e é testada nos TC-100 a TC-111; devolver e vencer o prazo continuam sem rota até o pedido 10.) (Ajuste 10: vencer o prazo e contestar só encaminham para análise, sem mover dinheiro, TC-112 a TC-121; devolver continua sem rota, D3-24.)

### Escrow v1: reter e liberar uma única vez (Ajuste 09, cartão P109-PO-AJUSTE-09-ESCROW-LIBERACAO)

- **TC-100.** **Dado** uma conta escrow `ativa` sem confirmação e com saldo 0, **quando** chega um crédito de 50000, **então** `201`, saldo 50000 e `GET /saldo` mostra disponível 0 (C-55).
- **TC-101.** **Dado** TC-100, **quando** chega uma transferência, um Pix, um ajuste a débito ou um estorno que debita a conta escrow, **então** `422 conta_indisponivel` e saldo e extrato não mudam (C-55).
- **TC-102.** **Dado** TC-100 e uma tarifa pendente da conta escrow, **quando** o cobrador roda, **então** a tarifa continua pendente e nada é debitado (C-55).
- **TC-103.** **Dado** TC-100, **quando** a retaguarda pede a liberação, **então** `422 condicao_nao_confirmada` e nada é gravado (C-56).
- **TC-104.** **Dado** TC-100, **quando** o operador registra a confirmação com um CPF diferente do responsável, **então** `422 responsavel_divergente`; com o CPF certo e a referência, **então** `201`, situação `condicao_confirmada`, `liberacao: null`, trilha `escrow.condicao.confirmar` e **saldo ainda 50000** (a confirmação não paga, C-57, C-61); confirmando de novo, `409 condicao_ja_confirmada`.
- **TC-105.** **Dado** o acordo de 50000 confirmado, saldo 50000 e a conta B do mesmo parceiro cuja empresa tem o CNPJ do beneficiário, **quando** pede a liberação para B, **então** `201`, uma operação `escrow_liberacao` (−50000 na escrow, +50000 em B, soma zero), situação `liberado` com o id da operação, o mesmo id no extrato das duas contas e trilha `escrow.liberar` (C-58, C-61).
- **TC-106.** **Dado** TC-105, **quando** o mesmo pedido chega com a mesma chave, **então** a resposta guardada volta com `Idempotent-Replayed: true`; com outra chave, **então** `409 liberacao_ja_concluida` com o id da operação em `detalhes`; nos dois casos só existe uma operação `escrow_liberacao` para o acordo (C-60).
- **TC-107.** [PG] **Dado** o acordo confirmado e saldo 100000, **quando** chegam 10 pedidos de liberação ao mesmo tempo, com chaves diferentes, **então** exatamente um `201` e nove `409 liberacao_ja_concluida`; o saldo da escrow fica 50000 e B recebe 50000 uma vez (C-60).
- **TC-108.** **Dado** o acordo de 50000 confirmado e saldo 30000, **quando** pede a liberação, **então** `422 saldo_insuficiente` e nada é gravado; **quando** chegam mais 20000 e pede de novo, **então** `201` com 50000 (sem liberação parcial, C-58).
- **TC-109.** **Dado** o acordo confirmado, saldo 50000 e um bloqueio judicial de 10000, **quando** pede a liberação, **então** `422 saldo_insuficiente` (C-58: bloqueio continua valendo).
- **TC-110.** **Dado** o acordo confirmado, **quando** pede a liberação para a própria conta escrow, para uma conta de outro parceiro ou para uma conta cujo titular não tem o documento do beneficiário, **então** `422 beneficiario_divergente` (a de outro parceiro pode dar `404 conta_inexistente`, sem revelar que existe) e nada é gravado (C-58).
- **TC-111.** **Dado** saldo 60000, acordo de 50000 e liberação feita, **quando** se lê o saldo, **então** saldo 10000 e disponível 0: a sobra continua retida (C-62).

### Escrow v1: prazo vencido e contestação vão para análise manual (Ajuste 10, cartão P110-PO-AJUSTE-10-ESCROW-VENCIMENTO)

Cenário de documentação (relógio simulado; nada disto vai para produção, C-70). Em todos, "nenhuma saída" quer dizer: nenhuma linha nova em `operacao` nem em lançamento da conta escrow, e saldo igual ao de antes.

- **TC-112.** **Dado** uma conta escrow `ativa`, acordo de 50000 com prazo 10/01, saldo 50000 e sem confirmação, **quando** a tarefa `escrow-vencimento` roda no dia 10/01, **então** nada acontece (o dia do prazo ainda vale); **quando** roda no dia 11/01, **então** grava um encaminhamento `prazo_vencido` com o prazo e a versão do acordo, ator `sistema:escrow-vencimento`, trilha `escrow.analise.encaminhar`, situação `em_analise`, **nenhuma saída** e saldo 50000 (C-65, C-68, C-69).
- **TC-113.** **Dado** TC-112, **quando** a tarefa roda de novo (ou duas instâncias ao mesmo tempo, [PG]), **então** continua existindo **um** encaminhamento `prazo_vencido` e nenhuma saída (C-65).
- **TC-114.** **Dado** acordo com prazo 10/01, sem confirmação, no dia 11/01 e com a tarefa **ainda não rodada**, **quando** o operador registra a confirmação, **então** `422 prazo_vencido`, nada é gravado e a situação continua `aguardando_condicao` até a tarefa rodar (C-65).
- **TC-115.** **Dado** acordo confirmado em 09/01 (prazo 10/01) e não pago, **quando** a tarefa roda em 11/01, **então** não grava encaminhamento; **quando** pede a liberação em 12/01 com saldo suficiente, **então** `201` como no TC-105 (a condição foi cumprida a tempo, C-65).
- **TC-116.** **Dado** acordo `aguardando_condicao`, **quando** o operador registra a contestação do depositante com motivo e referência às evidências, **então** `201`, situação `em_analise`, encaminhamento `contestacao` com papel e nome de quem contestou, ator `operador:<id>`, trilha `escrow.analise.encaminhar` e **nenhuma saída** (C-66, C-68, C-69).
- **TC-117.** **Dado** acordo `condicao_confirmada` e saldo 50000, **quando** o beneficiário contesta e depois a retaguarda pede a liberação, **então** a contestação dá `201` e a confirmação continua registrada; a liberação dá `422 acordo_em_analise` e **nenhuma saída** (C-66, C-67).
- **TC-118.** **Dado** acordo `em_analise` (por vencimento ou contestação), **quando** chegam uma transferência, um Pix, um ajuste a débito e o cobrador de tarifas, **então** `422 conta_indisponivel` nos débitos, tarifa pendente e **nenhuma saída**; **quando** chega um crédito de 1000, **então** `201`, saldo 51000 e disponível 0 (C-55, C-67).
- **TC-119.** **Dado** acordo `em_analise`, **quando** o operador tenta confirmar a condição, **então** `422 acordo_em_analise`; **quando** uma segunda parte contesta, **então** `201` e o acordo passa a ter dois encaminhamentos, sem nenhum sobrescrito (C-66, C-67).
- **TC-120.** **Dado** acordo `liberado` (TC-105), **quando** o operador registra uma contestação, **então** `409 liberacao_ja_concluida` com o id da operação e nada é gravado (C-66; D3-24 e). [PG] **Dado** contestação e liberação chegando ao mesmo tempo, **então** exatamente um dos dois resultados: liberação `201` e contestação `409`, ou contestação `201` e liberação `422 acordo_em_analise`; nunca os dois `201` (6).
- **TC-121.** **Dado** o core inteiro, **quando** se procura rota ou tarefa que devolva ao depositante, pague depois da análise, divida o valor ou tire o acordo de `em_analise`, **então** não existe nesta versão (C-64, C-68); **dado** o log técnico e a fila `GET /admin/acordos-escrow?situacao=em_analise`, **quando** procurados pelo nome de quem contestou ou pelo motivo alegado, **então** não aparecem (8.2).

### Bloqueio operacional por suspeita de fraude (Ajuste 12, cartão P112-PO-AJUSTE-12-BLOQUEIO-FRAUDE)

Cenário de documentação: nenhum bloqueio real (C-78). "Sem débito" quer dizer: nenhuma linha nova em `operacao` nem em lançamento da conta, saldo e disponível iguais aos de antes.

- **TC-122.** **Dado** uma conta PJ de movimento `ativa` com saldo 1000, **quando** o operador autorizado pede `bloqueada` com `causa = 'suspeita_fraude'` e motivo, **então** `200`, `situacao = 'bloqueada'`, `situacaoCausa = 'suspeita_fraude'` na leitura da retaguarda, e uma trilha `conta.situacao.alterar` com o operador, a data e a hora, o motivo, `antes: ativa` e `depois: bloqueada` com a causa (C-72).
- **TC-123.** **Dado** TC-122, **quando** o cliente pede uma transferência, um Pix e o pagamento de um boleto, e a retaguarda pede um ajuste a débito, **então** `422 conta_indisponivel` nos quatro, **sem débito** e saldo 1000 (C-73).
- **TC-124.** **Dado** TC-122, **quando** chegam uma transferência recebida de 300, um Pix recebido de 200 e a devolução de um Pix enviado antes do bloqueio, **então** os três entram (`201`) e o saldo sobe; **quando** chega um Pix recebido com documento que não confere, **então** é recusado como seria numa conta `ativa` (C-74).
- **TC-125.** **Dado** TC-122, **quando** o IB lê a conta, o saldo ou recebe a recusa da TC-123, **então** nada no corpo nem no cabeçalho fala em fraude, causa, motivo ou evidência; **dado** o log técnico, **quando** procurado pelo motivo, **então** não aparece (C-77, 8.2).
- **TC-126.** **Dado** TC-122 e um bloqueio judicial de 400 na conta, **quando** o operador pede `ativa` com motivo, **então** `200`, `situacaoCausa = null`, trilha com `antes: bloqueada` e a causa, `depois: ativa`; a trilha do bloqueio continua; o bloqueio judicial continua aberto, `bloqueado_centavos = 400` e o disponível é `saldo − 400` (C-75).
- **TC-127.** **Dado** uma pessoa com o vínculo revogado na conta de TC-122, **quando** a conta é desbloqueada, **então** o vínculo continua revogado e a pessoa continua sem acesso (C-75; SDD-01).
- **TC-128.** **Dado** uma transferência agendada antes do bloqueio para depois dele, **quando** chega o dia com a conta ainda `bloqueada`, **então** `422 conta_indisponivel` e sem débito (C-76, item 2; o desejado é a D3-25 e); **dado** um Pix que já debitou a conta antes do bloqueio e espera a resposta do Banco Central, **quando** a conta é bloqueada, **então** nada é cancelado nem estornado por causa do bloqueio (C-76, item 1).
- **TC-129.** **Dado** uma conta `ativa`, **quando** o pedido é `encerrada` (ou a conta `bloqueada` pede `ativa`) com `causa`, **então** `400 entrada_invalida` e nada muda; **dado** uma conta já `bloqueada`, **quando** pede `bloqueada` com `causa = 'suspeita_fraude'`, **então** `409 situacao_invalida` e nenhuma trilha (C-72).

### Pedido de encerramento com pendências (Ajuste 13, cartão P113-PO-AJUSTE-13-ENCERRAMENTO)

Cenário de documentação: nenhuma conta real é encerrada (C-87). "Nada muda na conta" quer dizer: mesma situação, `encerrada_em` nulo, nenhuma linha nova em `operacao` nem em lançamento.

- **TC-130.** **Dado** uma conta PJ `ativa` com saldo 5000, um bloqueio judicial de 1000 e uma tarifa pendente, **quando** o operador autorizado registra o pedido de encerramento com motivo, **então** `201`, pedido `aberto` com `pendencias_no_registro` = `saldo`, `bloqueio`, `tarifa_pendente`, trilha `conta.encerramento.solicitar`, e nada muda na conta (C-79, C-81).
- **TC-131.** **Dado** TC-130, **quando** o operador lê o pedido, **então** vê as três pendências com o id do bloqueio, o id da tarifa e os valores (C-83); **quando** o IB lê a conta, **então** ela continua visível como `ativa` e nada no corpo fala do pedido (C-81; D3-26 f).
- **TC-132.** **Dado** TC-130, **quando** o operador pede `encerrada`, **então** `422 conta_com_pendencias` com `saldo`, `bloqueio` e `tarifa_pendente`, a conta continua `ativa` e o pedido continua `aberto` (C-82).
- **TC-133.** **Dado** TC-130, **quando** se procura o que o pedido ou a conclusão recusada fizeram no saldo, no bloqueio e na tarifa, **então** nenhum estorno, transferência, baixa, isenção ou liberação foi feito (C-84).
- **TC-134.** **Dado** TC-130 e, depois, cada pendência resolvida pelo próprio caminho (saída normal do saldo, liberação do bloqueio, cobrança da tarifa), **quando** o operador pede `encerrada`, **então** o core confere de novo, `200`, conta `encerrada` com `encerrada_em`, pedido `concluido` com `fechado_em`, e a trilha `conta.situacao.alterar` traz o id do pedido; o pedido e as trilhas anteriores continuam legíveis na retaguarda (C-82, C-85).
- **TC-135.** **Dado** um pedido aberto registrado sem pendência, **quando**, antes da conclusão, chega um crédito de 100 e o operador pede `encerrada`, **então** `422 conta_com_pendencias` com `saldo`: vale a conferência da hora, não a do registro (C-82).
- **TC-136.** **Dado** uma conta com um Pix enviado esperando a resposta do Banco Central, **quando** o operador registra o pedido, **então** `201` com `operacao_em_andamento`; **dado** uma conta escrow com saldo 0 e acordo `aguardando_condicao`, **quando** registra o pedido e depois pede `encerrada`, **então** `201` com `escrow_nao_liquidado`, e depois `422 conta_com_pendencias` com `escrow_nao_liquidado` (C-80; D3-26 e).
- **TC-137.** **Dado** um pedido aberto, **quando** o operador registra outro na mesma conta, **então** `409 pedido_encerramento_aberto`; **dado** uma conta `em_abertura` ou `encerrada`, **quando** registra o pedido, **então** `422 conta_indisponivel` (C-79).
- **TC-138.** **Dado** um pedido aberto, **quando** o operador cancela com motivo, **então** pedido `cancelado` com o motivo, trilha `conta.encerramento.cancelar` e a conta não muda; **quando** cancela de novo, **então** `404 pedido_encerramento_inexistente` (C-86).
- **TC-139.** **Dado** uma conta `ativa` com saldo 0 e sem pedido, **quando** o operador pede `encerrada`, **então** encerra como no TC-01 (C-82); **dado** uma conta `bloqueada` por suspeita de fraude com pedido aberto, **quando** é desbloqueada, **então** o pedido continua `aberto` (C-81).

### Matriz mínima de bloqueios e restrições (Ajuste 14, cartão P114-PO-AJUSTE-14-MATRIZ-RESTRICOES)

Cenário de documentação: nenhuma trava real é posta nem tirada (C-92). Os testes conferem que as regras que já existem, juntas, dão o que a matriz diz (C-89, C-90); nenhum cria comportamento novo.

- **TC-140.** **Dado** uma conta PJ de movimento `ativa` com saldo 1000, **quando** recebe um bloqueio judicial de 300 e depois é bloqueada por suspeita de fraude, **então** as duas travas ficam registradas, cada uma com a sua trilha; uma transferência de 100 é recusada com `422 conta_indisponivel` (situação, C-73) e um Pix recebido de 200 entra (C-74), com `bloqueado_centavos = 300` (C-89).
- **TC-141.** **Dado** TC-140, **quando** o bloqueio judicial é liberado por inteiro, **então** `bloqueado_centavos = 0`, a conta continua `bloqueada` com a causa `suspeita_fraude` e a transferência continua recusada; **quando**, depois, a conta é desbloqueada, **então** a transferência de 100 passa (C-28, C-75, C-90).
- **TC-142.** **Dado** uma conta `ativa` com saldo 1000 e bloqueio administrativo de 900, **quando** o cliente pede uma transferência de 200, **então** `422 saldo_insuficiente` (o valor bloqueado sai do disponível, C-08), e a de 100 passa: o bloqueio de valor não trava o resto da conta (C-89).
- **TC-143.** **Dado** uma conta escrow com saldo 1000, acordo de 1000 com a condição confirmada e um bloqueio judicial de 400, **quando** a liberação é pedida, **então** `422 saldo_insuficiente` e nada sai (C-58, passo 5); **quando** o bloqueio é liberado, **então** a liberação passa uma vez (C-90).
- **TC-144.** **Dado** uma conta com dois vínculos ativos, de P e de Q, **quando** o vínculo de P é revogado, **então** saldo, bloqueado e situação da conta não mudam, P deixa de ver a conta no IB e Q continua entrando e operando como antes (C-91; SDD-01 R-18).
- **TC-145.** **Dado** uma pessoa com a credencial bloqueada por tentativas, **quando** se leem as contas em que ela tem vínculo, **então** saldo, bloqueado e situação não mudaram, e os vínculos das outras pessoas nessas contas continuam entrando (C-91; SDD-01 R-12).

### Comprovante após o encerramento efetivo (Ajuste 15, cartão P115-PO-AJUSTE-15-COMPROVANTE-ENCERRAMENTO)

Cenário de documentação: nenhum documento real é emitido nem enviado (C-100). "Nenhum comprovante" quer dizer: nenhuma linha em `conta_encerramento_comprovante` nem em `conta_encerramento_envio` para a conta.

- **TC-146.** **Dado** TC-130 (pedido `aberto` com pendências), **quando** se procura o comprovante, **então** `404 comprovante_inexistente` e nenhum comprovante; **quando** o operador pede `encerrada` e leva `422 conta_com_pendencias` (TC-132), **então** continua sem comprovante; **quando** o pedido é cancelado (TC-138), **então** também (C-93, C-94).
- **TC-147.** **Dado** TC-134 (encerramento confirmado), **quando** a conta passa a `encerrada`, **então**, na mesma transação, há **um** comprovante com protocolo, instituição responsável, razão social e CNPJ da titular, agência e número com parte escondida, data efetiva igual a `encerrada_em` e `pedido_id` do pedido concluído; o protocolo é diferente do id do pedido e da `referenciaPedido`; há um envio `tentativa = 1`, `origem = 'emissao'`, `pendente`; e a trilha `conta.encerramento.comprovante.emitir` (C-93 a C-95).
- **TC-148.** **Dado** TC-147, **quando** o envio sai, **então** o destino é uma pessoa da empresa titular com poder de representá-la; **dado** que a conta tem também um Operador vinculado e o parceiro tem contato cadastrado, **então** nenhum dos dois é destino (C-96).
- **TC-149.** **Dado** TC-147 e o envio termina `falhou`, **quando** a retaguarda lê o comprovante, **então** vê a pendência de reenvio com o motivo da falha; **quando** o operador pede o reenvio com motivo, **então** `201`, envio `tentativa = 2`, `origem = 'reenvio'`, `pendente`, com o **mesmo** comprovante e o mesmo protocolo, a conta continua `encerrada`, nenhum comprovante novo, nenhuma operação e trilha `conta.encerramento.comprovante.reenviar` (C-97).
- **TC-150.** **Dado** TC-149 com o envio `tentativa = 2` ainda `pendente`, **quando** o operador pede outro reenvio, **então** `409 envio_em_andamento`; **quando** o envio termina `entregue`, **então** a leitura mostra as duas tentativas em ordem, cada uma com situação, datas e quem pediu, e a pendência de reenvio some (C-97, C-98).
- **TC-151.** **Dado** uma empresa sem nenhuma pessoa com poder de representá-la na hora do envio, **quando** o comprovante é emitido, **então** o envio fica `falhou` com `sem_contato_autorizado`, sem enviar a ninguém, e vira pendência de reenvio (C-96, C-97).
- **TC-152.** **Dado** TC-147, **quando** a retaguarda confere o protocolo, **então** `200` com a conta e a data efetiva; **dado** um protocolo inventado ou de outro parceiro, **então** `404 comprovante_inexistente` (C-94). **Dado** uma conta `ativa` com saldo 0 e sem pedido, **quando** é encerrada (TC-139), **então** também gera um comprovante, com `pedido_id` nulo (C-93); **dado** uma conta `em_abertura`, **quando** a proposta é desistida, **então** nenhum comprovante (C-93; D3-28 e).

---

## 10. Migração do que o core simulado já faz (`apps/core`)

### 10.1 O que existe hoje e para onde vai

| Hoje                                                                                                                | Vai para                                                                                                                                                                                                                                            |
| ------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ContaCore` com `id`, `agencia`, `numero`, `titular`, `saldo` (`apps/core/src/semente.ts`)                          | `core.conta` completa (3.1); a semente ganha empresa, `modelo = 'movimento'`, `situacao = 'ativa'` (com validações de demonstração, C-35), `aberta_em`, perfil de tarifa                                                                            |
| CNPJ e categoria fixos no BFF (`apps/bff/src/sessoes.ts`, mapa `cadastro`)                                          | CNPJ na empresa (SDD-01); categoria em `conta.categoria`; o BFF para de inventar                                                                                                                                                                    |
| `GET /core/contas/{id}/lancamentos?de&ate` devolvendo tudo; o BFF filtra, soma e pagina (`apps/bff/src/extrato.ts`) | `GET /core/v1/contas/{conta}/extrato` com filtro, soma e página no core; o BFF só converte centavos ↔ reais e junta futuros                                                                                                                         |
| Detalhe do lançamento: o BFF baixa a lista e procura (`apps/bff/src/servidor.ts`)                                   | `GET /core/v1/contas/{conta}/lancamentos/{id}`                                                                                                                                                                                                      |
| Saldo: o BFF lê `GET /core/contas/{id}` e tira `saldo`                                                              | `GET /core/v1/contas/{conta}/saldo` (com bloqueado e disponível)                                                                                                                                                                                    |
| Tarifas: dado fixo no IB (`apps/ib/src/servicos/simulado/tarifas.ts`)                                               | perfil "Pacote Empresa Essencial" na semente com os mesmos valores em centavos (mensalidade 4200; TED 850/5; boleto emitido 290/10; boleto pago 180/20; Pix PJ 45/200; saque 690/2; segunda via 2500/0); rota `GET /core/v1/contas/{conta}/tarifas` |
| Multicontas: dado simulado no IB, com `usuario` no pedido                                                           | `GET /core/v1/consolidado`; o BFF tira `usuario` (ADR-001 4.3)                                                                                                                                                                                      |
| `registrar()` recusa só saldo negativo                                                                              | recusa abaixo do bloqueado (C-08) e conta fora de `ativa` (C-01)                                                                                                                                                                                    |
| Sem bloqueio, sem situação, sem tarifa                                                                              | tabelas e rotas novas (3 e 4)                                                                                                                                                                                                                       |

### 10.2 Etapas

Começam depois da F1 do SDD-00 (core em arquivo com a fundação) e, para o que pede Postgres, depois da F2. Cada etapa é um cartão, entra sozinha com `npm run check` verde e **não muda nada que o IB veja**, salvo onde dito.

| Etapa  | O quê                                                                                                                                                                                                   | Quem      | Pronto quando                                                                                                                                              |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **E0** | Contratos da 4.3 (`core-extrato.ts`, mudanças compatíveis, rotas em `rotasCoreV1`) e OpenAPI gerado de novo                                                                                             | arquiteto | testes do pacote e deriva do OpenAPI verdes; BFF e IB sem mudança                                                                                          |
| **E1** | Core em arquivo: conta completa, situação, saldo com bloqueado e disponível, `/saldo`, `/extrato` (filtros, página, totais, saldos inicial e final), `/lancamentos/{id}`, bloqueios, abertura, situação | backend   | testes TC-01 a TC-35 (os que não pedem [PG]) e TC-61 a TC-63 verdes; testes de hoje do core e do BFF passam                                                |
| **E2** | Tarifário: tabelas, `registrarUso`, cobrador, mensalidade, isenção, `/tarifas`, semente do perfil                                                                                                       | backend   | TC-38 a TC-54 verdes (os sem [PG]); `registrarUso` chamado pela transferência de hoje (TED, que no core é TEF: ver D3-13)                                  |
| **E3** | BFF: extrato, detalhe e saldo passam a usar as rotas novas; `extrato.ts` vira conversão de reais e junção de futuros; tarifas e multicontas do IB passam do simulado para o BFF                         | backend   | TC-65 verde; testes de navegador do Extrato, Tarifas e Multicontas verdes; **o IB vê dados do core em Tarifas e Multicontas** (mudança visível, combinada) |
| **E4** | Migração SQL `0004_contas_extrato` e implementação Postgres das rotas; importador da F3 do SDD-00 ganha os campos novos com os valores padrão                                                           | backend   | mesma suíte em arquivo e em Postgres; testes [PG] verdes                                                                                                   |
| **E5** | Tirar a rota `GET /core/v1/contas/{conta}/lancamentos` (lista sem página)                                                                                                                               | backend   | nenhuma chamada a ela no log por uma semana                                                                                                                |

**Como voltar atrás:** E0 a E2 são código novo ao lado do antigo. Na E3, o BFF volta a chamar `/lancamentos` e a filtrar em memória (a função de hoje fica até a E5). Na E4, `CORE_ARMAZENAMENTO=arquivo` (SDD-00 F5).

### 10.3 Impacto por projeto

- **Backend (core):** etapas E1, E2 e E4.
- **Backend (BFF):** E3. O BFF converte `minCentavos`/`maxCentavos` a partir de `min`/`max` em reais na borda (R-04 do SDD-00), repassa `X-Ator` do vínculo da sessão, e traduz `422 conta_indisponivel` para `422 limite`.
- **Front web e app:** nada até a E3; na E3, Tarifas e Multicontas trocam o serviço simulado pelo HTTP; campos novos (saldo bloqueado, disponível, cobradas e pendentes no mês) só aparecem se o Design pedir. O parâmetro `usuario` do Multicontas sai depois da E3.
- **Retaguarda:** as telas novas (bloqueios, situação, Tarifário) dependem do BFF da retaguarda (ADR-001, M6); até lá, nada muda na retaguarda de hoje.

---

## 11. Dúvidas em aberto

Nenhuma bloqueia E0 e E1. Cada uma traz a recomendação; até o Tide responder, os devs seguem a recomendação.

- **D3-01 [aberto] Qual saldo o IB chama de "saldo".** O contrato do IB tem um campo `saldo` só. Com bloqueio, saldo e disponível diferem. **Recomendação:** o número grande da tela continua sendo o saldo **contábil** (C-09), com "Bloqueado" e "Disponível" logo abaixo quando houver bloqueio; o Design decide a tela. Quem decide: Tide com o Design. (Quem pode ver o saldo é a Q14.14, D-08 do SDD-00.)
- **D3-02 [aberto] Conta `bloqueada` aceita crédito?** **Recomendação:** sim (C-01): bloquear a conta impede o cliente de tirar dinheiro, não de receber; recusar crédito devolveria Pix e TED de terceiros sem o cliente saber. Se o Tide quiser um bloqueio total, entra uma quarta situação (`bloqueada_total`), sem mudar as outras. **Atualização do Ajuste 12 (P112-PO-AJUSTE-12-BLOQUEIO-FRAUDE):** para o bloqueio por suspeita de fraude na conta PJ de movimento, respondida: aceita os recebimentos normais (C-74). Para os outros motivos de bloqueio da conta, segue aberta com a mesma recomendação.
- **D3-03 [aberto] Conta encerrada no IB.** **Recomendação:** não aparece na lista de contas nem no Multicontas; o extrato dela fica só na retaguarda. Se o cliente precisar do extrato antigo, a retaguarda exporta. Alternativa: aparecer com o selo "Encerrada" e só o extrato. Até a resposta, a C-04, a C-22, a C-23 e o TC-07 seguem a recomendação.
- **D3-04 [aberto] Tipos de bloqueio, quem bloqueia e o que o cliente vê.** O handoff não fala de bloqueio de saldo. **Recomendação:** três tipos (`judicial`, `administrativo`, `garantia`); só o papel "operação financeira" da retaguarda (D-09) bloqueia e libera, **sem workflow** (ordem judicial tem prazo curto); o cliente vê só o total bloqueado no saldo, sem a referência do processo. Confirmar com o jurídico se o cliente deve ver a origem.
- **D3-05 [aberto] Bloqueio que não coube e transferência judicial.** **Recomendação:** nesta versão, o que faltou não é bloqueado depois (C-26); a retaguarda cria outro bloqueio quando houver saldo. Bloqueio contínuo (reiteração automática) e a transferência do valor bloqueado para conta do juízo ficam para um SDD próprio, quando houver integração com o sistema do Judiciário.
- **D3-06 [aberto] Regras da mensalidade e da tarifa pendente.** **Recomendação:** mensalidade cobrada no dia 1 (configurável de 1 a 28) pelo mês que começa; **sem pró-rata**; o mês da abertura não paga (só contas abertas antes do início da competência, C-21); tarifa pendente cobrada **inteira**, nunca em parte, em fila estrita (C-18); sem prazo para cobrar pendente. Quem decide: Tide (é regra comercial).
- **D3-07 [aberto] Período padrão e máximo do extrato.** **Recomendação:** padrão de 30 dias e máximo de 366 por consulta (C-11), para o banco responder rápido; exportar mais de um ano é feito em partes pelo front. Se o Tide quiser "tudo desde a abertura", o máximo sobe e entra um índice de busca (`pg_trgm`), com teste de desempenho.
- **D3-08 [aberto] Antecedência para aumentar tarifa.** A C-15 só exige "depois de hoje". **Recomendação:** aumento de valor ou redução de gratuidade com no mínimo **30 dias** de antecedência e aviso ao cliente (o IB mostra a próxima versão em Tarifas); redução sem antecedência. Confirmar com o jurídico a regra do Banco Central aplicável a conta PJ antes de virar regra do core.
- **D3-09 [aberto] Isenção de tarifa passa por workflow?** **Recomendação:** isentar até um valor configurável por parceiro sem workflow, e acima dele com segundo aprovador (X9), como a D-09 do SDD-00 para ajuste.
- **D3-10 [aberto] Encerrar conta passa por workflow?** O handoff deixa em aberto se "Excluir" na Gestão de contas encerra a conta ou apaga o registro. **Recomendação:** "Excluir" **encerra** (nada é apagado, P4), e encerrar passa pelo workflow (X9) com um aprovador. **Atualização do Ajuste 13 (P113-PO-AJUSTE-13-ENCERRAMENTO):** o **registro** do pedido de encerramento não passa pelo workflow (só anota, C-79); se o Tide confirmar o workflow, ele vale para a **conclusão**, e a conferência de pendências da C-82 roda na hora da aplicação (R-14 do SDD-08): com pendência, a solicitação vai para `desatualizada` com os códigos no motivo, e o pedido continua aberto. Ponto técnico para o cartão do SDD-08: a conferência de versão da R-14 não serve para `conta.encerrar`, porque a versão da conta muda a cada lançamento; para esse tipo, quem decide é a conferência da C-80.
- **D3-11 [aberto] Formato e geração do número da conta.** Hoje os números são fixos na semente (`12345-6`). **Recomendação:** o core gera um sequencial por parceiro e agência, com dígito verificador módulo 11, quando a retaguarda não informa; informado, o core só confere a unicidade. Confirmar o formato com quem fará a integração com o banco liquidante.
- **D3-12 [aberto] O que é a "categoria" da conta.** Hoje ("Conta PJ Empresarial", "Premium", "Essencial") é fixa no BFF e parece o nome do pacote. **Recomendação:** coluna própria, preenchida na abertura e editável pela retaguarda, sem ligar ao perfil de tarifa, até o Tide dizer se categoria e pacote são a mesma coisa.
- **D3-13 [aberto] TEF entre contas do mesmo banco é tarifável?** A transferência de hoje do core é TEF; o tarifário simulado tem TED e não tem TEF. **Recomendação:** TEF não é tarifada (não está no catálogo); a TED, quando o SDD-04 trouxer TED para outro banco, chama `registrarUso('ted')`.
- **D3-14 [aberto] Estorno da operação devolve a tarifa?** **Recomendação:** não automaticamente; a retaguarda isenta (C-20) quando for o caso, com motivo. Assim o estorno do SDD-00 não precisa conhecer tarifa.
- **D3-15 [aberto] Multicontas para Operador** (Q14.15). **Recomendação:** seguir a RN-40 (só Master) até a resposta; quando liberar para Operador, o core não muda (C-23 já filtra por `extrato.visualizar` em cada conta), só a conferência do BFF.
- **D3-16 [aberto, dúvida para o Tide] Conta em abertura pode receber dinheiro?** (Ajuste 01, cartão P101-PO-AJUSTE-01-ATIVACAO-CONTA.) A decisão de 19/12 diz que não há movimentação real antes das validações. **Recomendação:** nem crédito nem débito (C-33), porque receber dinheiro de quem ainda não foi validado já é movimentação; o depósito inicial, se houver, entra depois da liberação. Quem libera a conta, a lista de documentos e o enquadramento regulatório ficam com as dúvidas D-14 e D-15 do SDD-01.
- **D3-17 [aberto, dúvida para o Tide] Nome do titular e número da conta digitados pelo operador.** (Ajuste 18, cartão P118-PO-AJUSTE-18-CAMPOS-BASE.) O pedido diz que situação e identificadores seguem a regra do core, não declaração livre; a proposta de `aberturaContaCoreSchema` (4.3) ainda aceita `titular` digitado e `numero` informado. **Recomendação:** tirar os dois da entrada: `titular` vira cópia automática da razão social da empresa, e o número é sempre gerado pelo core (D3-11). Se for preciso aceitar um número vindo do banco que liquida, ele entra por integração, com a origem registrada, e não pela tela. A mudança no esquema fica para o cartão de contratos depois da resposta. Confirma?
- **D3-18 [aberto, dúvida para o Tide] Finalidade da conta.** (Ajuste 18, cartão P118-PO-AJUSTE-18-CAMPOS-BASE.) Não existe campo hoje. **Recomendação:** lista curta (recebimentos de clientes, pagamentos a fornecedores, conta de garantia, outra, descrever), facultativa para salvar a proposta e exigida para a conta passar a `ativa`, entrando como mais um item da C-33. Se a norma confirmada na D-18 do SDD-01 exigir na abertura, passa a ser exigida para salvar. Confirma a lista?
- **D3-A17.1 [aberto, dúvida para o Tide] O que a conta herda do parceiro.** (Ajuste 17, cartão P117-PO-AJUSTE-17-DICIONARIO-EMPRESA-CONTA; dicionário da conta, seção 5.) O pedido manda não decidir as lacunas de herança. Hoje a conta usa, na abertura, a agência padrão e o perfil de tarifa padrão do parceiro, e a mensalidade segue o dia configurado no parceiro (C-21); não está escrito o que acontece com a conta quando o parceiro muda essas configurações depois, nem se limites e outros parâmetros podem ser próprios da conta. **Recomendação:** o que **identifica** a conta ou foi **contratado** na abertura fica gravado nela e não muda sozinho (agência, número, perfil e versão de tarifa); o que é **regra de operação** do parceiro (dia da mensalidade, horários, limites gerais) segue o parceiro, salvo quando a conta tiver um valor próprio registrado pela retaguarda. Antes de virar regra, o Tide confirma a lista item por item. Confirma o critério?
- **D3-16 [aberto, dúvida para o Tide] Conta em abertura pode receber dinheiro?** (Ajuste 01, cartão P101-PO-AJUSTE-01-ATIVACAO-CONTA.) A decisão de 19/12 diz que não há movimentação real antes das validações. **Recomendação:** nem crédito nem débito (C-33), porque receber dinheiro de quem ainda não foi validado já é movimentação; o depósito inicial, se houver, entra depois da liberação. A lista de documentos e o enquadramento regulatório ficam com as dúvidas D-14 e D-15 do SDD-01; quem libera foi decidido no Ajuste 05 (C-36: o operador autorizado, sem segunda aprovação obrigatória na v1) e complementado no Ajuste 06 (C-39: o parceiro pode exigir segunda aprovação; desligada por padrão).
- **D3-17 [aberto, dúvida para o Tide] Como se escreve a referência às evidências da ativação?** (Ajuste 05, cartão P105-PO-AJUSTE-05-OPERADOR-ATIVACAO; H19.3.) A decisão de 19/12 pede registrar a referência às evidências, sem dizer qual. **Recomendação:** texto livre curto (até 500 caracteres) dizendo onde estão as evidências conferidas (por exemplo, número do protocolo ou pasta do cadastro), sem copiar documento nem dado pessoal para a trilha. Isso **não define** quais documentos são obrigatórios: essa lista segue aberta (DR-20 do SDD-B3, D-14 do SDD-01).
- **D3-18 [aberto, dúvida para o Tide] O que fica de fora do tarifário padrão** (Ajuste 07, cartão P107-PO-AJUSTE-07-TARIFARIO-PADRAO; H19.3). A decisão de 19/12 fechou só o tarifário (C-43 a C-46). Ficam abertos: (a) **modelos de conta e limites** que a conta herdaria do parceiro. **Recomendação:** decidir num ajuste próprio, com a mesma ideia (a conta guarda o que valia na abertura); até lá, seguem a D-10 do SDD-09. (b) **Conta aberta com um perfil escolhido, diferente do padrão.** **Recomendação:** mesma regra (guarda a versão da abertura e só muda por troca explícita), para a tarifa de um cliente nunca mudar sem pedido; até a resposta, as C-15, C-17 e C-43 a C-45 seguem a recomendação. (c) **Levar muitas contas para a versão nova de uma vez.** **Recomendação:** na v1, uma troca por conta (C-45); troca em lote, se o Tide quiser, vira um tipo de solicitação novo, com o aviso ao cliente da D3-08. Nenhum valor de tarifa é definido aqui.
- **D3-19 [aberto, dúvida para o Tide] Detalhes do acordo escrow que o pedido não fechou** (Ajuste 08, cartão P108-PO-AJUSTE-08-ESCROW-ABERTURA; H19.3). (a) **O acordo incompleto pode ser salvo?** **Recomendação:** sim, enquanto a conta está em abertura, como a proposta de conta PJ (C-34); a falta só impede concluir (C-50). (b) **Depositante e beneficiário podem ser a mesma pessoa, ou um deles ser a empresa titular ou o parceiro?** **Recomendação:** depositante e beneficiário diferentes entre si; o parceiro não pode ser nenhum dos dois; a empresa titular pode ser o depositante. Até a resposta, o core não confere isso (só a C-47). (c) **Quem pode ser o responsável pela confirmação e como ele prova quem é.** **Recomendação:** uma pessoa identificada por CPF, que pode ser o depositante, o beneficiário ou um terceiro; como ela confirma fica com os pedidos 09 e 10. (d) **Uma conta escrow, um acordo?** **Recomendação:** sim na v1 (UQ em `conta_id`), para o saldo da conta ser o do acordo. (e) **O cliente vê o acordo no IB?** **Recomendação:** não na v1; o IB mostra a conta como qualquer outra e o acordo fica na retaguarda.
- **D3-20 [aberto, dúvida para o Tide] Dinheiro do escrow** (Ajuste 08; pedidos 09 e 10). O Ajuste 08 não define entrada nem saída. Ficam abertos: quem pode depositar e até quanto; como a condição é confirmada; para onde vai o dinheiro (conta do beneficiário, devolução ao depositante) e o que acontece se o prazo vencer sem confirmação; a tarifa do escrow. **Recomendação:** decidir nos pedidos 09 e 10, usando os campos já gravados (valor, prazo, responsável), sem mudar o acordo aberto (C-49); até lá, nenhuma regra usa esses campos para mover dinheiro (C-53). **Atualização do Ajuste 09 (P109-PO-AJUSTE-09-ESCROW-LIBERACAO):** o caminho normal (reter, confirmar, pagar uma vez) foi decidido nas C-55 a C-63; o que dele ficou aberto está na D3-23. Continuam com o pedido 10: devolução ao depositante, fim do prazo sem confirmação e disputa. **Atualização do Ajuste 10 (P110-PO-AJUSTE-10-ESCROW-VENCIMENTO):** o fim do prazo e a disputa passaram a encaminhar o acordo para análise manual, sem mover dinheiro (C-64 a C-70); a devolução e o destino do dinheiro em análise estão na D3-24.
- **D3-21 [aberto, dúvida para o Tide] Mudar um acordo depois de a conta estar ativa.** **Recomendação:** na v1, não muda (C-51); se for preciso, um tipo de solicitação novo no SDD-08 (`acordo_escrow.alterar`) com segunda aprovação e versão nova do acordo, decidido junto com 09 e 10.
- **D3-22 [aberto, dúvida para o Tide] Enquadramento do escrow.** Escrow guarda dinheiro de terceiros. **Recomendação:** confirmar com o jurídico e a conformidade (como a DR-20 do SDD-B3) antes da primeira conta escrow real; este ajuste não libera produção (C-54).
- **D3-23 [aberto, dúvida para o Tide] Detalhes da retenção e da liberação que o pedido 09 não fechou** (Ajuste 09, cartão P109-PO-AJUSTE-09-ESCROW-LIBERACAO; H19.3). Até a resposta, os devs seguem cada recomendação. (a) **Quem pode depositar e o que fazer com dinheiro acima do valor do acordo.** **Recomendação:** qualquer crédito entra e fica retido (C-55); paga-se só o valor do acordo (C-58) e a sobra fica retida até o pedido 10 dizer como devolver (C-62). (b) **Beneficiário sem conta no mesmo parceiro** (pessoa física, ou conta em outro banco). **Recomendação:** na v1, pagar só para conta do mesmo parceiro cujo titular tem o documento do beneficiário (C-58); pagamento para outro banco entra quando o Pix e a TED de saída (SDD-04 e SDD-05) puderem receber uma ordem do escrow, num ajuste próprio. (c) **Quem é o "ator autorizado" e se precisa de segunda pessoa.** **Recomendação:** na v1, o operador com papel "operação financeira" registra a confirmação em nome do responsável, com a referência às evidências, e o mesmo papel pede a liberação, sem workflow (como o bloqueio, D3-04). Se o Tide quiser segunda pessoa, usar a mesma ideia da C-39 (opção do parceiro, desligada por padrão) com um tipo de solicitação novo no SDD-08. O próprio responsável confirmar pelo IB ou app fica para depois, junto com a D3-19 e. (d) **Confirmação depois do prazo.** **Recomendação:** é vencimento, portanto pedido 10; até lá o core não confere o prazo na confirmação nem na liberação (C-57), para não criar regra de vencimento antes da hora. (e) **Tarifa da conta escrow.** **Recomendação:** não debitar a conta escrow (C-55: a tarifa fica pendente); decidir no pedido 10, ou num ajuste próprio, se a tarifa sai da sobra, da conta de movimento da empresa titular ou do valor pago. (f) **Desfazer uma confirmação registrada por engano antes do pagamento.** **Recomendação:** não na v1 (C-57); se for preciso, tratar junto com a disputa do pedido 10. **Atualização do Ajuste 10 (P110-PO-AJUSTE-10-ESCROW-VENCIMENTO):** (d) a confirmação passou a conferir o prazo (C-65: depois do prazo, `422 prazo_vencido` e o acordo vai para análise); (f) a contestação não desfaz a confirmação, mas impede a liberação (C-66, C-67); desfazer de vez continua aberto, junto com a D3-24; (a) e (e) continuam abertos e entram na D3-24 (sobra e tarifa de um acordo em análise).
- **D3-24 [decidida em 20/12/2026 pelo Tide; pendência restante: só as saídas C e D] O que acontece com o dinheiro de um acordo em análise** (Ajuste 10, cartão P110-PO-AJUSTE-10-ESCROW-VENCIMENTO; H19.3). **Decisão** (fonte: `gestao-projeto/02-decisoes.md`, 20/12/2026, "Destino do dinheiro de um escrow vencido ou contestado", pedido 10; cartão P141-PM-DECISAO-ESCROW-DESTINO; o Tide aceitou a recomendação do orquestrador): na v1 só existem a saída **A** (devolver ao depositante, prazo vencido sem a condição e sem contestação) e a **B** (liberar ao beneficiário, só com a condição comprovada); toda saída é operação manual da Sinergia com dupla aprovação, quem propõe não aprova, evidência obrigatória por saída e registro na trilha; nada sai sozinho por vencimento ou contestação. As regras estão na 3.9 ("Destino do dinheiro depois da análise"). As rotas de A e B ainda não existem e entram num ajuste próprio; até lá valem as C-64 a C-70 sem mudança. Como fica cada item abaixo: (a), (b) e (c) **decididos** como acima; (d) **decidido**: a análise não tem prazo automático e vencê-la não move dinheiro; o aviso às partes segue por fora do sistema na v1; (e) contestação depois do pagamento segue a C-66 (`409`, tratada fora do core); a sobra de um acordo em análise sai pela mesma A ou B, com as mesmas aprovações e evidências; a sobra de acordo já liberado segue a D3-23 a; (f) segue a C-66; (g) **decidido** em parte: quem propõe é o papel "operação financeira" e quem aprova é outra pessoa da Sinergia; o papel de quem aprova é definido no ajuste das rotas, com o SDD-08; (h) segue a D3-23 e (tarifa pendente, C-55). **Pendência restante (fora da v1):** **C. dividir** (exige acordo escrito das duas partes com os valores exatos) e **D. cumprir ordem externa** (exige documento oficial com número do processo e parecer do jurídico, D3-22). Enquanto C e D não existirem, **qualquer acordo contestado fica com o dinheiro retido**. Texto original da dúvida, mantido para histórico: O pedido 10 manda documentar só a saída segura (C-64 a C-70) e **não** definir as regras de resolução. Por isso, nesta versão o dinheiro fica parado e **nenhuma operação real** pode acontecer até o Tide responder, num ajuste próprio: (a) **Quem decide o destino do dinheiro.** **Recomendação:** a Sinergia não decide sozinha; ela executa uma decisão que venha das partes ou de fora (acordo assinado pelo depositante e pelo beneficiário, decisão judicial ou arbitral), e a execução passa por duas pessoas (a ideia da C-39, aqui obrigatória, com um tipo de solicitação novo no SDD-08). (b) **Em quais condições** cada destino vale (devolver ao depositante, pagar ao beneficiário, dividir, mandar para conta do juízo). **Recomendação:** fechar a lista com o jurídico (D3-22) antes de criar qualquer rota; cada destino vira uma rota separada, com valor conferido pelo core e uma única execução, como a C-58 a C-60. (c) **Com qual evidência.** **Recomendação:** documento assinado pelas partes ou decisão oficial, guardado fora do core, com a referência no formato da D3-17; o core nunca decide olhando o motivo ou a observação (C-48). (d) **Prazo da análise e aviso às partes.** **Recomendação:** sem prazo automático (vencer a análise também não pode mover dinheiro); a Sinergia avisa as partes por fora do sistema na v1. (e) **Contestação depois do pagamento** e **sobra retida** (C-62, D3-23 a). **Recomendação:** depois do pagamento, a contestação não volta o dinheiro (`409`, C-66); é tratada fora do core. A sobra segue a mesma decisão da (a) a (c). (f) **Quem registra a contestação e como a parte chega à Sinergia.** **Recomendação:** na v1, o operador com papel "operação financeira", pelo canal de atendimento que já existe; a parte contestar sozinha pelo IB ou app fica para depois, com a D3-19 e. (g) **Quem conduz a análise e responde por ela.** **Recomendação:** uma pessoa nomeada da Sinergia por acordo (campo novo, num ajuste próprio); até lá, a fila é do papel "operação financeira" (C-69). (h) **Tarifa da conta escrow em análise** (D3-23 e). **Recomendação:** continua pendente, sem débito (C-55), até a decisão da (a).
- **D3-25 [aberto, dúvida para o Tide] Detalhes do bloqueio por suspeita de fraude que o pedido 12 não fechou** (Ajuste 12, cartão P112-PO-AJUSTE-12-BLOQUEIO-FRAUDE; E19/F19.5). Até a resposta, os devs seguem cada recomendação. (a) **Outras causas de bloqueio da conta, e conta já bloqueada por outro motivo.** Hoje a conta tem uma situação só, e a única causa registrada é `suspeita_fraude`. **Recomendação:** na v1, uma causa por vez; se a conta já estiver `bloqueada` sem causa, a retaguarda desbloqueia e bloqueia de novo com a causa, e as duas mudanças ficam na trilha. A lista de causas (fraude, prevenção à lavagem de dinheiro, cadastro) e a convivência de várias causas ficam para um ajuste próprio. (b) **Quem pode bloquear e desbloquear.** **Recomendação:** o papel "operação financeira" (D-09) bloqueia sem segunda pessoa, porque é urgente; o desbloqueio por fraude, que é a ação de risco, passa a pedir uma segunda pessoa quando existir o papel "segurança e fraude" da retaguarda (D5-11 do SDD-05). (c) **A referência às evidências é obrigatória?** **Recomendação:** obrigatória no desbloqueio (onde está a análise que afastou a suspeita) e opcional no bloqueio, para não atrasar a ação urgente; formato da D3-17. (d) **Ordens e devoluções obrigatórias com a conta bloqueada por fraude** (devolução do MED, ordem judicial, estorno obrigatório). O pedido manda não generalizar. **Recomendação:** decidir com a área de risco e o jurídico, caso a caso, no SDD dono de cada uma (SDD-05 para o MED; SDD próprio para ordem judicial, D3-05); até lá, nenhuma dessas regras muda por causa deste ajuste. (e) **Saída em andamento no momento do bloqueio** (C-76). **Recomendação:** não cancelar nada automaticamente; agendamento e transferência à espera de aprovação, que ainda não debitaram, são recusados na hora do débito (é o que as regras de hoje já fazem) e o cliente é avisado como em qualquer falha de agendamento (SDD-04); o que já debitou segue o fluxo normal. Se o Tide quiser segurar também o que já debitou e ainda não terminou, isso pede um ajuste próprio, junto com o SDD-05. (f) **O que o cliente vê.** **Recomendação:** só "conta indisponível para movimentação" e o caminho para falar com o banco, sem citar fraude; confirmar com o jurídico e a conformidade se há aviso obrigatório. (g) **Regras de prevenção a fraude da operação real** (quem pode suspeitar, prazo máximo do bloqueio, comunicação a órgãos). **Recomendação:** levantar com a conformidade antes da primeira conta real, como na D3-22; este ajuste não libera produção (C-78).
- **D3-26 [aberto, dúvida para o Tide] Detalhes do pedido de encerramento que o pedido 13 não fechou** (Ajuste 13, cartão P113-PO-AJUSTE-13-ENCERRAMENTO; SDD-03 C-02 a C-04, E19/F19.5). Até a resposta, os devs seguem cada recomendação. (a) **O pedido aberto muda o que a conta pode fazer?** O pedido manda **não decidir** aqui. **Recomendação:** não muda; a conta continua recebendo e pagando como na situação em que está, porque o cliente pode precisar justamente tirar o saldo ou terminar operações para conseguir encerrar. Se a Sinergia quiser segurar saídas, usa o bloqueio que já existe, à parte (C-81). Se o Tide quiser que o pedido trave algo (por exemplo, recusar agendamento novo), isso vira um ajuste próprio. (b) **Encerrar sem pedido registrado continua possível?** **Recomendação:** sim, quando nada está pendente (C-82, TC-01); o pedido é para quando há o que resolver. (c) **Cancelar o pedido.** O pedido 13 não fala disso. **Recomendação:** o operador autorizado cancela com motivo, sem mudar a conta (C-86). (d) **Quem registra, conclui e cancela.** **Recomendação:** o papel "operação financeira" (D-09), sem segunda pessoa para registrar e cancelar; a conclusão segue a D3-10. (e) **Conta escrow com acordo sem liberação e saldo 0** (acordo que nunca recebeu dinheiro). O pedido diz "se aplicável". **Recomendação:** é pendência (`escrow_nao_liquidado`, C-80) até o acordo ter um fim registrado; o fim de acordo sem dinheiro entra junto com a D3-24. (f) **O cliente vê o pedido no IB?** **Recomendação:** não na v1; a Sinergia avisa o cliente pelo atendimento do que falta resolver. (g) **Para onde vai o saldo de quem quer encerrar.** **Recomendação:** o próprio cliente transfere pelo IB ou app antes da conclusão; se não puder (por exemplo, conta bloqueada por fraude), a Sinergia decide fora do sistema e faz uma saída normal com as regras e a trilha dela. Nada é feito automaticamente (C-84). (h) **Prazos e exigências regulatórias** (prazo máximo para concluir, aviso ao cliente, comunicação ao Banco Central, guarda de documentos). O pedido manda **não definir**. **Recomendação:** levantar com o jurídico e a conformidade antes da primeira conta real encerrada por este caminho, como na D3-22 (C-87).
- **D3-27 [aberto, dúvida para o Tide] Pontos da matriz de restrições que o pedido 14 manda deixar abertos** (Ajuste 14, cartão P114-PO-AJUSTE-14-MATRIZ-RESTRICOES; SDD-03 C-01/C-19, D3-02/D3-04). Até a resposta, os devs seguem cada recomendação, e nenhuma regra de hoje muda. (a) **Ordem judicial: quem executa e o que fica à vista.** Quem recebe a ordem e a registra no sistema; quem pode ler a referência do processo (só a retaguarda, também o Master da empresa, ou ninguém além do jurídico); e se uma ordem pode pedir um efeito maior que o valor (por exemplo, travar a conta inteira ou bloquear o que entrar depois). **Recomendação:** o papel "operação financeira" registra, sem workflow, como na D3-04; a referência fica só na retaguarda, e o cliente vê só o total bloqueado; efeito além do valor não é presumido e, se uma ordem pedir, a retaguarda usa à parte a trava da conta (C-02) e o caso volta para o jurídico. Bloqueio que se repete sozinho e transferência para conta do juízo seguem na D3-05. Confirmar tudo com o jurídico antes da primeira ordem real. (b) **Tarifas e débitos técnicos com a conta bloqueada por fraude.** Hoje a tarifa continua sendo cobrada dentro do disponível (C-19, C-73) e o ajuste a débito pedido pela retaguarda é recusado (C-73). **Recomendação:** manter como está: a tarifa passa, e nenhum outro débito técnico (ajuste, correção de erro, estorno que debita) passa enquanto durar o bloqueio; se for preciso corrigir um erro, a retaguarda desbloqueia com motivo, corrige e bloqueia de novo, tudo na trilha. Se o Tide quiser suspender também a tarifa durante a suspeita, vira um ajuste próprio. (c) **Saídas em andamento quando entra uma trava.** Vale para as quatro famílias, não só para a fraude (D3-25 e). **Recomendação:** nenhuma trava cancela nada sozinha; o que ainda não debitou é conferido na hora do débito, contra todas as travas daquela hora (C-89), e o que já debitou segue o próprio fluxo (C-76). Transferência à espera de aprovação de um vínculo que foi revogado depois segue a regra do SDD-04 sobre aprovação. (d) **Evidência obrigatória no bloqueio de valor.** Hoje a `referencia` é opcional (3.2). **Recomendação:** obrigatória para `judicial` (número do processo ou ofício) e `garantia` (contrato); opcional para `administrativo`, que já tem motivo obrigatório; formato da D3-17. Que documento autoriza cada tipo é pergunta do jurídico, não do core.
- **D3-28 [aberto, dúvida para o Tide] Pontos do comprovante de encerramento que o pedido 15 manda não fixar** (Ajuste 15, cartão P115-PO-AJUSTE-15-COMPROVANTE-ENCERRAMENTO; SDD-03 C-03/C-04, E19/F19.5). O pedido manda **não fixar canal, prazo legal nem identidade do emissor** sem validar o arranjo de produção. Até a resposta, os devs seguem cada recomendação, e nenhum documento real é emitido (C-100). (a) **Canal e formato.** Por onde o comprovante chega (e-mail, área segura, correio) e em que formato (PDF ou outro). **Recomendação:** um canal em que só o destinatário consegue abrir o documento (por exemplo, e-mail ao representante com o arquivo protegido, ou um link que pede identificação), em PDF montado a partir dos dados guardados (3.11); escolher com a segurança e o jurídico, junto com quem vai fazer a entrega. (b) **Quem é o "contato autorizado" e quem opera.** **Recomendação:** quem tem poder de representar a empresa no cadastro (o representante legal, ou o Master quando ele tiver esse poder, SDD-01), conferido na hora de cada envio; nunca o parceiro nem usuários sem esse poder (C-96). Ler e reenviar: o papel "operação financeira" (C-98). (c) **Instituição responsável (quem emite).** Sinergia, banco liquidante ou o parceiro de marca. **Recomendação:** a instituição que de fato mantém a conta no arranjo de produção, lida da configuração do parceiro; confirmar com o jurídico antes da primeira conta real. (d) **Formato do protocolo e da identificação protegida, e como se confere.** **Recomendação:** protocolo com código único, não sequencial, para não ser adivinhado; agência inteira e só os últimos dígitos do número da conta; na v1, a conferência é feita pela Sinergia (C-94), e a conferência pelo próprio cliente ou por terceiros fica para um ajuste próprio. (e) **Casos de fora.** Desistência de conta `em_abertura` e contas encerradas antes deste ajuste. **Recomendação:** não gerar comprovante nesses casos na v1 (a conta em abertura nunca movimentou; para as antigas, a retaguarda atende por fora, se pedirem). (f) **Prazo de entrega, reenvio automático e limite de tentativas.** **Recomendação:** sem prazo legal fixado aqui; reenvio só a pedido do operador na v1, sem limite de tentativas, e a fila de pendências de reenvio fica visível na retaguarda; prazo e aviso obrigatórios, levantar com o jurídico e a conformidade junto com a D3-26 h.
