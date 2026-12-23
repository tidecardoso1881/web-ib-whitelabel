# SDD-07 · Cobrança

**Situação:** proposta do arquiteto, para os devs de backend · **Data:** 19/12/2026 · **Cartão:** P54-SDD-07 · **Depende de:** SDD-00 (fundação), SDD-01 (sessão e ator), SDD-02 (permissões), SDD-03 (contas, tarifas), regras de produto `gestao-projeto/produto/regras/cobranca.md` (P51-PO-COBRANCA) · **Conversa com:** SDD-04 (motor das Aprovações do IB), SDD-05 (Pix), SDD-B1 (BFF do IB).

**Ajuste T-C2 (23/12/2026, cartão P209):** texto alinhado ao mapa de aderência da cobrança ([core-mapa-aderencia-cobranca.md](../core-mapa-aderencia-cobranca.md), P196) e às decisões do Tide de 22/12 e 23/12. O resumo do que mudou está na seção 0; cada trecho mudado cita o item do mapa (D1 a D15, Q-C1 a Q-C6). Nada aqui libera código: a ordem e os donos são os do mapa (seção 4) e do registro de migrações do orquestrador (23/12).

Este documento diz **como o core emite, registra (de forma simulada), altera, baixa e liquida boletos, e como funcionam os links de pagamento**. Tudo o que a fundação já define (centavos, lançamento imutável, partidas dobradas, idempotência, trava, formato de erro, trilha, OpenAPI) **vale aqui e não é repetido**; este SDD cita a seção do SDD-00 ou do SDD-03 quando usa. As regras de negócio vêm das RC-nn do documento do PO; onde a RC está "verificar" ou "[aberto]", este SDD **não fixa a regra**: segue o que o portal já faz (contrato e simulado) e registra a dúvida na seção 11.

## Fontes e precedência

Segue a ordem do `LEIA-ME.md` dos anexos: decisões do Tide no handoff e no E14/E15, depois a matriz, depois as ADRs. Depois delas, as regras do PO e o que o portal já assume em `packages/contratos`.

| Fonte                                                                                           | O que vale dela aqui                                                                                                                        |
| ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Tide, 18/12 (`LEIA-ME.md`)                                                                      | Core em **Node com TypeScript**; **um BFF só** para IB web e app; o atributo que diferencia é `X-Canal` (SDD-00 2.1), que o core só grava   |
| E14, resposta b de 18/12, RN-31, RN-37                                                          | Cobrança tem duas linhas: **Emissão** (só Incluir) e **Gestão** (Visualizar, Incluir, Aprovar). Quem só tem Emissão não vê painel nem lista |
| E14, RN-35                                                                                      | Aprovar em Cobrança › Gestão aprova **instruções de boleto e troca de cedente**, dentro da alçada                                           |
| E14, RN-38, RN-39                                                                               | Ninguém aprova o que iniciou; o servidor recusa o que a matriz não libera, e registra a tentativa                                           |
| E14, Q14.6 (c, d), RN-05, RN-25                                                                 | Sinergia com acesso total, **motivo obrigatório** e trilha; nada de um parceiro aparece para outro; registros não se editam nem se apagam   |
| Matriz de permissões, 5.5, 5.6, 6 e "Ponto para o arquiteto"                                    | Telas e ações de cada caixa; `acaoEmLote` precisa conferir a permissão **pelo tipo de ação**                                                |
| SDD-00                                                                                          | P1 a P8, R-01 a R-23, roteiro 6.1, idempotência 6.2, erros 7, trilha 9, conta interna `interna:{parceiro}:cobranca`, etapas F0 a F6         |
| SDD-01                                                                                          | `X-Sessao`, ator `vinculo:<id>`, `pessoa:<id>`; `409 conta_trocada`                                                                         |
| SDD-02                                                                                          | Catálogo `cobranca.emissao` (só `incluir`) e `cobranca.gestao`; `pode()`, `podeAprovar()`, ordem 401 → 409 → 403 → 404 → 422 (R-10)         |
| SDD-03                                                                                          | `registrarUso()` (C-17), cobrador de tarifas (C-18), serviços `boleto-emitido` e `boleto-pago`, `conta.situacao` e disponível (C-08)        |
| `produto/regras/cobranca.md` (PO, 18/12)                                                        | RC-01 a RC-45 e A-01 a A-21                                                                                                                 |
| `packages/contratos/src/cobranca.ts`, `linksPagamento.ts`, `core-boletos.ts`, `regrasBoleto.ts` | Formato que o IB já usa (F8 do PO): limites de valor e encargos, mensagens, status, ações, `solicitacaoId`                                  |
| `apps/ib/src/servicos/simulado/cobranca.ts`                                                     | Comportamento que o IB mostra hoje (prazo de protesto, abatimento, alçada das instruções); vale onde a RC não decide                        |

Divergências encontradas entre as fontes, e o que este SDD faz com cada uma:

| #   | Divergência                                                                                                                                           | O que vale aqui                                                                                                      |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| V1  | Troca de cedente: RC-23 diz "mantém o nosso número"; o simulado do IB gera nosso número novo no cedente de destino                                    | nosso número novo (o portal de hoje); dúvida D7-06                                                                   |
| V2  | Abatimento: RC-22 permite em qualquer boleto não pago; o simulado só aceita em vencido e marca "negociado"                                            | o simulado (contrato em uso); dúvida D7-07                                                                           |
| V3  | Arredondamento dos encargos: RC-21 arredonda cada encargo; o simulado arredonda o percentual somado uma vez                                           | RC-21 com a regra do SDD-00 R-03 (cada encargo, metade para o par)                                                   |
| V4  | Lançamento da liquidação: core diz `tipo = 'Boleto compensado'`; IB simulado diz `'Recebimento de boleto'`                                            | `'Boleto compensado'` (o core; não quebra teste); o BFF não traduz                                                   |
| V5  | ADR-001 previa `visualizar` em Emissão (QA.7); o Tide decidiu só `incluir` (resposta b)                                                               | só `incluir` (decisão do Tide)                                                                                       |
| V6  | Instruções: RC-22 lista também "conceder desconto" e "alterar encargos"; o contrato e o simulado do IB não têm essas ações                            | ficam fora desta versão (só as ações do contrato de hoje); dúvida D7-18                                              |
| V7  | Registro recusado: RC-12 diz que "o boleto não nasce"; o SDD guarda o boleto com `situacao = 'recusado'` (CB-17) e cria o status `recusado` no portal | guardar com situação própria (nada é apagado; o nosso número já foi gasto; o beneficiário vê o motivo); dúvida D7-19 |

---

## 0. Ajuste T-C2: o que vale agora (23/12/2026)

Fonte: mapa P196, item T-C2 (seção 4.4), e decisões do Tide (arquivo 26, seção 12, 23/12). Onde o resto deste SDD diz outra coisa, vale esta seção.

| #    | Assunto                                  | O que vale                                                                                                                                                                                                                                                                                                                                                                     | Onde mudou                           |
| ---- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------ |
| A-1  | Quem chama as rotas do IB na fase 1 (D1) | Sem `X-Sessao` no Core. O `X-Ator` tem de ser o **Master vinculado à conta** da rota, como a leitura de saldo (`podeLer`, `leitura-conta.ts`). O Master faz todas as ações de cobrança. `409 conta_trocada` não existe nesta fase: conta de outro Master dá `404 conta_inexistente` (igual ao B-1 de Contas). Permissões `E`, `GV`, `GI`, `GA` e o Operador ficam para depois. | 2, 2.1, 4.2, CB-27                   |
| A-2  | Confirmação (senha e token)              | As rotas novas de cobrança saem **sem** confirmação até a T-S1. Sem BFF (etapa CB4) e sem uso real antes dela (decisão do orquestrador, 23/12, reversível).                                                                                                                                                                                                                    | 2, 10.2                              |
| A-3  | Migração                                 | `0007_cobranca` está **superada** (a `0007` é da TEF). A cobrança tem quatro migrações, uma por dono: `0010_cobranca_base`, `0011_cobranca_liquidacao`, `0012_cobranca_instrucoes`, `0013_cobranca_links` (registro do orquestrador, 23/12).                                                                                                                                   | 3, 10.2                              |
| A-4  | Módulo no código                         | Tudo da cobrança mora em `apps/core/src/cobranca/` (roteador, repositório, frentes). `servidor.ts`, `repositorio*.ts`, `estado.ts` e `semente.ts` só são tocados pelo COB-BASE e pelo COB-F5 (mapa 4.1 e 4.2).                                                                                                                                                                 | 10.2                                 |
| A-5  | `compensar` de hoje (10.1)               | Já lança em partidas dobradas contra `interna:{parceiro}:cobranca`. O que falta é `receberBaixa`, a idempotência pela baixa e o crédito do **valor pago** (hoje credita o esperado).                                                                                                                                                                                           | 10.1                                 |
| A-6  | Vencimento em dia não útil (D14)         | **Aceito**, sem prorrogar o campo gravado: o pagamento vale até o próximo dia útil sem encargo. Só feriado nacional conta; feriado local não bloqueia nem prorroga.                                                                                                                                                                                                            | CB-06, CB-20, 7, TC-05, TC-43, D7-04 |
| A-7  | CNAB (D15)                               | Só o layout **240** da Febraban; o 400 fica de fora. Versão aceita pelo banco: verificar. A remessa e o retorno esperam o SDD de arquivos (A-18).                                                                                                                                                                                                                              | 1, D7-20                             |
| A-8  | Motivo da retaguarda (D7)                | Sem `X-Motivo` dá `400 entrada_invalida`, como Contas e a TEF; `motivo_obrigatorio` não é usado na cobrança.                                                                                                                                                                                                                                                                   | 4.4, 7, TC-70                        |
| A-9  | Tarifa (D6)                              | Nenhuma tarifa nas ondas 1 e 2 (nem `boleto-emitido`, nem `boleto-pago`): o Core não tem tarifário. A coluna `origem_boleto_id` em `core.tarifa` não entra. Q-C5 segue com o Tide.                                                                                                                                                                                             | 3.15, CB-16, CB-41, 9                |
| A-10 | Mock da Núclea (respostas A a D do P163) | Registradas em 4.6. Como construir o mock (dentro do Core ou fora) é a Q-C1, ainda com o Tide.                                                                                                                                                                                                                                                                                 | 4.6                                  |
| A-11 | Pendência de conciliação única (CC-15)   | Uma só pendência aberta por (tipo, boleto ou operação, natureza), garantida por índice único (3.13, CB-49).                                                                                                                                                                                                                                                                    | 3.13, CB-49, D7-21                   |

Continua aberto (não muda com este ajuste): Q-C1 (mock), Q-C2 (instruções sem aprovação na fase 1; até a resposta, CB-33 vale como está), Q-C3 (documento do pagador na massa), Q-C4 (baixa para conta que não está `ativa`), Q-C5 (tarifa), Q-C6 (vagas); P156 perguntas 1, 3, 5 a 12; P167 perguntas 1, 3, 5 a 10; P168 perguntas 1, 2 e 4 a 9 (a 3 ficou coberta pela D1; a 10 foi respondida pelo arquiteto, A-11).

---

## 1. Objetivo e escopo

### Objetivo

Dar ao core a cobrança de verdade, com o mesmo cuidado do dinheiro da fundação: boleto com **nosso número que nunca se repete**, linha digitável e código de barras gerados pelo core, **registro numa registradora** (simulada nesta versão, trocável pela Núclea depois), encargos calculados em centavos, instruções com aprovação quando a alçada pede, **liquidação que credita a conta do beneficiário em partidas dobradas** e link de pagamento que vira cobrança.

### Entra

1. Cedentes (beneficiários da conta) e a sequência de nosso número.
2. Pagadores e grupos de pagadores da conta.
3. Emissão de boleto simples, parcelado e recorrente (até 120 por pedido), com idempotência.
4. Linha digitável e código de barras (padrão Febraban, campo livre simulado).
5. Registro por uma **porta de registradora** (`Registradora`) com implementação `simulada`, fila de envio e situação "em registro" e "recusado".
6. Cálculo de encargos (juros, multa, desconto) em centavos.
7. Instruções: cancelar (baixa operacional), prorrogar, abater, protestar, negativar, trocar cedente, enviar por e-mail; com envio às Aprovações do IB quando a política pede.
8. Liquidação (baixa efetiva): crédito na conta, tarifa, situação "pago"; pagamento duplicado, após baixa ou de valor diferente viram **pendência de conciliação**.
9. Links de pagamento: criar, listar, desativar, página pública e geração da cobrança pelo pagador.
10. Consultas: lista paginada com contagens, detalhe com histórico, resumo da carteira.
11. Rotas da retaguarda: consulta com motivo, compensação simulada, cedentes, pendências.
12. Migração do que o core simulado e o IB simulado fazem hoje.

### Não entra (e onde fica)

| Assunto                                                                        | Onde                                                                                                                                                                                              |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Integração real com a Núclea (Base Centralizada), arquivos e códigos de recusa | SDD próprio quando o Tide liberar o acesso (A-01, A-05, A-13, A-17); D7-01                                                                                                                        |
| Integração real com cartório/instituto de protesto e bureau de negativação     | idem (A-11, A-12); aqui só o estado e o evento                                                                                                                                                    |
| Remessa e retorno CNAB e emissão por planilha                                  | SDD de arquivos (A-18). **Só CNAB 240** da Febraban; o 400 fica de fora (D15, Tide 23/12); versão aceita pelo banco: verificar (D7-20). A remessa vira chamada da mesma função de emissão (CB-11) |
| Perfis de cobrança e réguas de comunicação (H8.9)                              | próxima versão; hoje o pedido já traz os encargos (contrato atual); D7-10                                                                                                                         |
| Cobrança Pix (QR imediato ou com vencimento), boleto híbrido (RC-39, RC-40)    | SDD-05 (Pix); aqui só o gancho do link (4.6) e o cancelamento cruzado (CB-44)                                                                                                                     |
| Cartão no link (RC-42, A-20)                                                   | fora; o meio `cartao` é recusado com `422 meio_indisponivel` (D7-12)                                                                                                                              |
| Pagar boleto e DDA (o cliente como **pagador**)                                | SDD-04 (Transacional)                                                                                                                                                                             |
| Motor da fila de Aprovações do IB (alçada, quem aprova)                        | SDD-04 (motor) e SDD-02 (`podeAprovar`); aqui só o que a cobrança entrega e recebe                                                                                                                |
| Envio do e-mail em si, PDF do boleto, exportar CSV                             | notificações e front; o core só grava o evento "Enviado"                                                                                                                                          |
| Telas, código, migrações aplicadas, mudança em `packages/contratos`            | fora deste cartão                                                                                                                                                                                 |

---

## 2. Atores e permissões

Quem chama o core é sempre um dos BFFs (SDD-00 2.1). O BFF confere `pode()` em toda rota; o core confere **de novo em toda rota do BFF dos clientes** com a fotografia da sessão (SDD-02 2.4). A ordem das respostas é a do SDD-02 R-10: `401` → `409 conta_trocada` → `403 sem_permissao` → `404` → `422`.

Exigências usadas (catálogo do SDD-02 2.2): `E` = `cobranca.emissao.incluir`; `GV` = `cobranca.gestao.visualizar`; `GI` = `cobranca.gestao.incluir`; `GA` = `cobranca.gestao.aprovar`. O Master tem todas (RN-29).

**Fase 1 (ajuste T-C2, A-1 e A-2; D1 do mapa).** Enquanto não há sessão (SDD-01) nem permissões detalhadas no Core:

- As rotas do IB (2.1, 4.2) recebem `X-Ator: vinculo:<id>` em vez de `X-Sessao`. O Core confere que o vínculo é o **Master vinculado à conta** da rota, pelo mesmo caminho da leitura de saldo (`podeLer`, `leitura-conta.ts`). Master de outra conta, vínculo inexistente ou conta de outro parceiro: `404 conta_inexistente`, com corpo igual ao de conta inventada. Não há `409 conta_trocada`.
- O Master faz **todas** as ações desta seção. As colunas "Exige" valem só quando as permissões detalhadas chegarem; até lá, quem não é o Master vinculado recebe `404`, nunca `403 sem_permissao`.
- Ordem das respostas na fase 1: a do SDD-02 R-10 sem o passo `409 conta_trocada` (`401` → `403` → `404` → `422`); o `403` possível é só `produto_indisponivel`.
- CB-27 (envio só dos boletos emitidos na mesma sessão) não se aplica: sem sessão, vale o caminho do Master (qualquer boleto `aberto` da conta).
- Nenhuma rota de cobrança pede confirmação (senha e token) nesta fase. Por isso, nada de BFF (CB4) nem uso real antes da T-S1.
- Instruções sem aprovação na fase 1: Q-C2, ainda com o Tide. Até a resposta, CB-33 vale como escrita (Master acima da alçada vai para aprovação), o que deixa CC-11 e os cenários `APROV` fora das ondas 1 e 2.

### 2.1 IB web e app (token `CORE_TOKEN_BFF`, `X-Sessao`)

| Operação                                                                       | Rota do core (seção 4)                                          | Exige                                                                                 | Origem                                        |
| ------------------------------------------------------------------------------ | --------------------------------------------------------------- | ------------------------------------------------------------------------------------- | --------------------------------------------- |
| Listar cedentes (escolha na emissão e filtros)                                 | `GET .../cobranca/cedentes`                                     | `alguma(E, GV)`                                                                       | matriz 5.5 (passo Cobrança) e 5.6             |
| Buscar pagadores (passo "Pagador" da emissão e tela)                           | `GET .../cobranca/pagadores`                                    | `alguma(E, GV)`                                                                       | matriz 5.5: busca contextual da emissão       |
| Listar grupos de pagadores                                                     | `GET .../cobranca/grupos-de-pagadores`                          | `GV`                                                                                  | matriz 5.6                                    |
| Salvar pagador, criar grupo, pôr pagadores no grupo                            | `POST/PUT .../cobranca/pagadores...`, `.../grupos-de-pagadores` | `GI`                                                                                  | SDD-02 2.5                                    |
| Emitir boletos (com "Salvar pagador")                                          | `POST .../cobranca/boletos`                                     | `E`                                                                                   | RN-37; matriz 5.5; SDD-02 2.5                 |
| Enviar por e-mail                                                              | `POST .../cobranca/boletos/envios`                              | `GI`; **ou** `E` só para boletos que o próprio vínculo emitiu na mesma sessão (CB-27) | matriz 5.5 e SDD-02 2.5                       |
| Listar, detalhar, resumo da carteira                                           | `GET .../cobranca/boletos`, `/{id}`, `/resumo`                  | `GV`                                                                                  | RN-31, RN-37                                  |
| Instruções (cancelar, prorrogar, abater, protestar, negativar, trocar cedente) | `POST .../cobranca/instrucoes`                                  | `GI`                                                                                  | matriz 5.6, "Ponto para o arquiteto"          |
| Aprovar ou reprovar instrução                                                  | rota do SDD-04 (fila de Aprovações)                             | `GA` + alçada + não ser quem pediu                                                    | RN-35, RN-38; SDD-02 R-11, R-12, R-14         |
| Links: listar                                                                  | `GET .../cobranca/links`                                        | `GV`                                                                                  | matriz 5.6                                    |
| Links: criar, desativar                                                        | `POST .../cobranca/links`, `PATCH .../links/{id}/desativacao`   | `GI`                                                                                  | SDD-02 2.5                                    |
| Simular pagamento (só demonstração)                                            | `POST .../cobranca/boletos/{id}/simulacao-pagamento`            | `GI`; só com `CORE_AMBIENTE=demo`                                                     | ação `simular-pagamento` de hoje; SDD-00 R-23 |

Prefixo de todas: `/core/v1/contas/{conta}`. `{conta}` tem de ser a conta da sessão (`409 conta_trocada`, SDD-01 R-16). **Fase 1:** `{conta}` tem de ser a conta do Master do `X-Ator`; senão `404 conta_inexistente` (seção 2, "Fase 1").

A ação `exportar` do contrato de hoje **não chega ao core**: é a lista já lida, gerada no front.

### 2.2 Pagador anônimo (link de pagamento)

| Operação                             | Rota                                         | Exige     | Origem       |
| ------------------------------------ | -------------------------------------------- | --------- | ------------ |
| Ver o link público                   | `GET /core/v1/publico/links/{id}`            | `anonimo` | RC-42, RC-43 |
| Gerar a cobrança (boleto) para pagar | `POST /core/v1/publico/links/{id}/cobrancas` | `anonimo` | RC-42, RC-43 |

O BFF chama essas rotas com o token `CORE_TOKEN_BFF` **sem** `X-Sessao`; o core grava o ator `publico:<linkId>` (tipo novo, 3.15). O BFF aplica limite de taxa por IP (SDD-B1) e repassa `X-Ip-Origem`.

### 2.3 Retaguarda (token `CORE_TOKEN_RETAGUARDA`, `X-Ator: operador:<id>`, `X-Motivo` em toda leitura de dado de cliente)

| Operação                                          | Rota do core                                                                      | Papel recomendado                                                        | Passa por workflow (SDD-08)? |
| ------------------------------------------------- | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------ | ---------------------------- |
| Listar e ver boletos (tema "Boletos registrados") | `GET /core/v1/admin/boletos`, `/admin/boletos/{id}`                               | Operador Sinergia                                                        | não                          |
| Compensar (simular baixa efetiva)                 | `POST /core/v1/admin/boletos/{id}/compensar`                                      | Operador Sinergia; **só em `demo`** (R-23)                               | não                          |
| Criar cedente e desativar cedente                 | `POST /core/v1/admin/contas/{conta}/cedentes`, `PATCH .../cedentes/{id}/situacao` | Operador Sinergia (Onboarding, X2; "Código cedente" em Gestão de contas) | [aberto] D7-03               |
| Ver e resolver pendências de conciliação          | `GET /core/v1/admin/cobranca/pendencias`, `POST .../{id}/resolucao`               | papel "operação financeira" (D-09 do SDD-00)                             | não                          |

---

## 3. Modelo de dados no Supabase/PostgreSQL

Valem P1 a P8 do SDD-00: esquema `core`, papel `core_app`, política `core_app_tudo` em cada tabela (P3a) até o SDD-01 trocá-la pela de `parceiro_id`, nada apagado, `parceiro_id` em tudo, dinheiro em `bigint` de centavos, `timestamptz` em UTC, data contábil `date` no fuso do parceiro, ids `text` gerados com `randomUUID()`.

**Migrações (ajuste T-C2, A-3).** A `0007_cobranca` das versões anteriores está **superada**: a `0007` é da TEF (`0007_transferencia_tef`). As tabelas entram em quatro migrações, uma por dono, com os números do registro do orquestrador de 23/12 (o executor aplica por ordem de nome e aceita buracos; o número final é confirmado no cartão de contrato da onda, COB-K1 ou COB-K2):

| Migração                   | Dono     | Tabelas                                                                                                                                                                                                                                                                         |
| -------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `0010_cobranca_base`       | COB-BASE | 3.1 a 3.9 e 3.14 (`cedente`, `nosso_numero`, `pagador`, `pagador_versao`, `grupo_pagadores`, `serie_boletos`, `boleto`, `boleto_registro`, `boleto_evento` já aceitando ator `publico`, `registro_envio`, `feriado`); privilégios 3.16 dessas tabelas; política `core_app_tudo` |
| `0011_cobranca_liquidacao` | Frente F | 3.11 e 3.13 (`baixa_boleto`, `cobranca_pendencia` com o índice único de pendência aberta, `cobranca_pendencia_resolucao`)                                                                                                                                                       |
| `0012_cobranca_instrucoes` | Frente G | 3.10 (`instrucao_boleto`, `instrucao_boleto_item`)                                                                                                                                                                                                                              |
| `0013_cobranca_links`      | Frente H | 3.12 (`link_pagamento`, `link_cobranca`); `CHECK` de `ator_tipo` em `trilha` e `operacao` aceitando `publico` (3.15)                                                                                                                                                            |

A mudança em `core.tarifa` (3.15) não entra em nenhuma delas: o Core não tem tarifário (D6).

**Percentuais** (juros, multa, desconto) são `integer` em **pontos-base** (1 pb = 0,01%): 1% = 100. Assim nenhum percentual é número de ponto flutuante no core.

### 3.1 `core.cedente`

O "cedente" é o beneficiário que aparece no boleto (RC-01); uma conta pode ter vários (filiais, carteiras), como os três do IB de hoje.

| Coluna                | Tipo          | Regra                                                                                                      |
| --------------------- | ------------- | ---------------------------------------------------------------------------------------------------------- |
| `id`                  | `text`        | PK                                                                                                         |
| `parceiro_id`         | `text`        | `NOT NULL`                                                                                                 |
| `conta_id`            | `text`        | `NOT NULL`; FK composta (`conta_id`, `parceiro_id`) → `conta(id, parceiro_id)`; conta que recebe o crédito |
| `nome`                | `text`        | `NOT NULL`                                                                                                 |
| `documento`           | `text`        | `NOT NULL`; CNPJ ou CPF do beneficiário, só dígitos (RC-04)                                                |
| `codigo_cedente`      | `text`        | `NOT NULL`; código do convênio (8 dígitos na simulação, `CHECK (codigo_cedente ~ '^\d{1,8}$')`)            |
| `ultimo_nosso_numero` | `bigint`      | `NOT NULL DEFAULT 0`, `CHECK (ultimo_nosso_numero BETWEEN 0 AND 9999999999)`                               |
| `situacao`            | `text`        | `NOT NULL`, `CHECK (situacao IN ('ativo','inativo'))`                                                      |
| `criado_por`          | `text`        | `NOT NULL`                                                                                                 |
| `criado_em`           | `timestamptz` | `NOT NULL DEFAULT now()`                                                                                   |

UQ (`parceiro_id`, `codigo_cedente`). UQ (`id`, `parceiro_id`). Índice (`conta_id`).

### 3.2 `core.nosso_numero`

Registro de **todo** nosso número já usado. É a garantia de RC-09 ("nunca reutilizado, mesmo após cancelamento"). Só `INSERT`.

| Coluna        | Tipo          | Regra                                      |
| ------------- | ------------- | ------------------------------------------ |
| `cedente_id`  | `text`        | parte da PK; FK → `cedente(id)`            |
| `numero`      | `text`        | parte da PK; `CHECK (numero ~ '^\d{10}$')` |
| `parceiro_id` | `text`        | `NOT NULL`                                 |
| `boleto_id`   | `text`        | `NOT NULL`; FK → `boleto(id)`              |
| `criado_em`   | `timestamptz` | `NOT NULL DEFAULT now()`                   |

PK (`cedente_id`, `numero`).

### 3.3 `core.pagador` e `core.pagador_versao`

O cabeçalho não muda; os dados ficam em versões (correção por novo registro, P4).

`core.pagador`: `id` `text` PK; `parceiro_id` `text NOT NULL`; `conta_id` `text NOT NULL` (FK composta para `conta`); `criado_em` `timestamptz NOT NULL DEFAULT now()`. UQ (`id`, `parceiro_id`).

`core.pagador_versao` (só `INSERT`):

| Coluna        | Tipo          | Regra                                                                                                                                                                |
| ------------- | ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pagador_id`  | `text`        | parte da PK; FK → `pagador(id)`                                                                                                                                      |
| `versao`      | `integer`     | parte da PK; `CHECK (versao > 0)`                                                                                                                                    |
| `parceiro_id` | `text`        | `NOT NULL`                                                                                                                                                           |
| `nome`        | `text`        | `NOT NULL`, 3 a 100 caracteres                                                                                                                                       |
| `documento`   | `text`        | `NOT NULL`; só dígitos, `CHECK (documento ~ '^(\d{11}\|\d{14})$')`                                                                                                   |
| `email`       | `text`        | `NOT NULL`                                                                                                                                                           |
| `telefone`    | `text`        | nulo                                                                                                                                                                 |
| `cep`         | `text`        | `NOT NULL`, `CHECK (cep ~ '^\d{8}$')`                                                                                                                                |
| `endereco`    | `text`        | `NOT NULL`                                                                                                                                                           |
| `grupo`       | `text`        | nulo = "Sem grupo" (o rótulo que o BFF mostra); FK composta (`conta_id`, `grupo`) → `grupo_pagadores(conta_id, nome)` (com `grupo` nulo o Postgres não confere a FK) |
| `conta_id`    | `text`        | `NOT NULL` (repetida para a FK do grupo)                                                                                                                             |
| `ator_id`     | `text`        | `NOT NULL`                                                                                                                                                           |
| `criado_em`   | `timestamptz` | `NOT NULL DEFAULT now()`                                                                                                                                             |

PK (`pagador_id`, `versao`). Vigente = maior versão. Índices: (`conta_id`, `documento`); (`conta_id`, `grupo`). O **documento não é único** na conta: o contrato de hoje permite dois pagadores com o mesmo CNPJ (filiais com e-mails diferentes); ver D7-09.

### 3.4 `core.grupo_pagadores`

| Coluna        | Tipo          | Regra                                     |
| ------------- | ------------- | ----------------------------------------- |
| `conta_id`    | `text`        | parte da PK                               |
| `nome`        | `text`        | parte da PK; 1 a 60 caracteres (contrato) |
| `parceiro_id` | `text`        | `NOT NULL`                                |
| `criado_por`  | `text`        | `NOT NULL`                                |
| `criado_em`   | `timestamptz` | `NOT NULL DEFAULT now()`                  |

PK (`conta_id`, `nome`). Só `INSERT`. Nome repetido: `409 grupo_existente`.

### 3.5 `core.serie_boletos`

| Coluna           | Tipo          | Regra                                                    |
| ---------------- | ------------- | -------------------------------------------------------- |
| `id`             | `text`        | PK                                                       |
| `parceiro_id`    | `text`        | `NOT NULL`                                               |
| `conta_id`       | `text`        | `NOT NULL`                                               |
| `tipo`           | `text`        | `NOT NULL`, `CHECK (tipo IN ('parcelado','recorrente'))` |
| `total`          | `integer`     | `NOT NULL`, `CHECK (total BETWEEN 2 AND 120)`            |
| `solicitacao_id` | `text`        | `NOT NULL`                                               |
| `criado_em`      | `timestamptz` | `NOT NULL DEFAULT now()`                                 |

Só `INSERT`. Boleto `simples` não tem série.

### 3.6 `core.boleto`

O cabeçalho do boleto. Os campos que mudam com o ciclo de vida são poucos e listados em 3.16; **toda** mudança grava um evento (3.8) e uma linha de trilha na mesma transação.

| Coluna                    | Tipo          | Regra                                                                                                             |
| ------------------------- | ------------- | ----------------------------------------------------------------------------------------------------------------- |
| `id`                      | `text`        | PK                                                                                                                |
| `parceiro_id`             | `text`        | `NOT NULL`                                                                                                        |
| `conta_id`                | `text`        | `NOT NULL`; FK composta → `conta`; **nunca muda** (a troca de cedente é entre cedentes da mesma conta, CB-36)     |
| `cedente_id`              | `text`        | `NOT NULL`; FK composta (`cedente_id`, `parceiro_id`) → `cedente`; muda só na troca de cedente                    |
| `tipo`                    | `text`        | `NOT NULL`, `CHECK (tipo IN ('simples','parcelado','recorrente'))`                                                |
| `serie_id`                | `text`        | FK → `serie_boletos(id)`; `CHECK ((tipo = 'simples') = (serie_id IS NULL))`                                       |
| `parcela_numero`          | `integer`     | nulo; `CHECK ((serie_id IS NULL) = (parcela_numero IS NULL))`, `CHECK (parcela_numero > 0)`                       |
| `pagador_id`              | `text`        | nulo (pagador novo sem "Salvar", ou pagador do link)                                                              |
| `pagador`                 | `jsonb`       | `NOT NULL`; **fotografia** de nome, documento, e-mail, CEP, endereço e grupo no momento da emissão (RC-04, RC-05) |
| `descricao`               | `text`        | `NOT NULL`, 1 a 180 caracteres                                                                                    |
| `valor_original_centavos` | `bigint`      | `NOT NULL`, `CHECK (valor_original_centavos BETWEEN 100 AND 9999999999)` (RC-06)                                  |
| `juros_pb_mes`            | `integer`     | `NOT NULL`, `CHECK (juros_pb_mes BETWEEN 0 AND 100)` (RC-16)                                                      |
| `multa_pb`                | `integer`     | `NOT NULL`, `CHECK (multa_pb BETWEEN 0 AND 200)` (RC-17)                                                          |
| `desconto_pb`             | `integer`     | `NOT NULL`, `CHECK (desconto_pb BETWEEN 0 AND 9900)` (RC-18)                                                      |
| `desconto_ate`            | `date`        | nulo; `CHECK ((desconto_pb = 0) OR (desconto_ate IS NOT NULL))`                                                   |
| `situacao`                | `text`        | `NOT NULL`, `CHECK (situacao IN ('em_registro','recusado','aberto','pago','cancelado'))` (CB-23)                  |
| `protesto`                | `text`        | `NOT NULL DEFAULT 'nenhum'`, `CHECK (protesto IN ('nenhum','protestado'))`                                        |
| `negativacao`             | `text`        | `NOT NULL DEFAULT 'nenhuma'`, `CHECK (negativacao IN ('nenhuma','negativado'))`                                   |
| `negociado`               | `boolean`     | `NOT NULL DEFAULT false`                                                                                          |
| `versao_registro`         | `integer`     | `NOT NULL`; aponta a versão vigente em `boleto_registro` (3.7)                                                    |
| `link_id`                 | `text`        | nulo; FK → `link_pagamento(id)`                                                                                   |
| `emitido_por`             | `text`        | `NOT NULL`; ator (`vinculo:…`, `publico:…`, `sistema`)                                                            |
| `sessao_emissao`          | `text`        | nulo; id da sessão que emitiu (para CB-27)                                                                        |
| `solicitacao_id`          | `text`        | `NOT NULL`                                                                                                        |
| `data_emissao`            | `date`        | `NOT NULL` (data contábil)                                                                                        |
| `emitido_em`              | `timestamptz` | `NOT NULL DEFAULT now()`                                                                                          |
| `pago_em`                 | `timestamptz` | nulo; `CHECK ((situacao = 'pago') = (pago_em IS NOT NULL))`                                                       |
| `valor_pago_centavos`     | `bigint`      | nulo; `CHECK (valor_pago_centavos > 0)`                                                                           |
| `baixa_efetiva_id`        | `text`        | nulo; FK → `baixa_boleto(id)`                                                                                     |
| `motivo_recusa`           | `text`        | nulo; `CHECK ((situacao = 'recusado') = (motivo_recusa IS NOT NULL))`                                             |
| `atualizado_em`           | `timestamptz` | `NOT NULL DEFAULT now()`                                                                                          |

UQ (`id`, `parceiro_id`). Índices: (`conta_id`, `situacao`, `id`); (`conta_id`, `emitido_em` desc); (`serie_id`); (`link_id`); (`parceiro_id`, `situacao`) para a conciliação; índice de busca (`conta_id`, `lower(pagador->>'nome')` com `text_pattern_ops`).

### 3.7 `core.boleto_registro`

Cada **versão registrável** do boleto: a emissão é a versão 1; prorrogar, abater e trocar cedente criam a próxima (mudam vencimento, valor ou nosso número, e com eles a linha digitável). Só `INSERT`.

| Coluna            | Tipo          | Regra                                                                                 |
| ----------------- | ------------- | ------------------------------------------------------------------------------------- |
| `boleto_id`       | `text`        | parte da PK; FK → `boleto(id)`                                                        |
| `versao`          | `integer`     | parte da PK; `CHECK (versao > 0)`                                                     |
| `parceiro_id`     | `text`        | `NOT NULL`                                                                            |
| `cedente_id`      | `text`        | `NOT NULL`                                                                            |
| `nosso_numero`    | `text`        | `NOT NULL`; FK (`cedente_id`, `nosso_numero`) → `nosso_numero(cedente_id, numero)`    |
| `valor_centavos`  | `bigint`      | `NOT NULL`, `CHECK (valor_centavos BETWEEN 100 AND 9999999999)`                       |
| `vencimento`      | `date`        | `NOT NULL`                                                                            |
| `linha_digitavel` | `text`        | `NOT NULL`, `CHECK (linha_digitavel ~ '^\d{47}$')`                                    |
| `codigo_barras`   | `text`        | `NOT NULL`, `CHECK (codigo_barras ~ '^\d{44}$')`; UQ (`parceiro_id`, `codigo_barras`) |
| `motivo`          | `text`        | `NOT NULL`: `emissao`, `prorrogacao`, `abatimento`, `troca_cedente`                   |
| `instrucao_id`    | `text`        | nulo; FK → `instrucao_boleto(id)`                                                     |
| `criado_em`       | `timestamptz` | `NOT NULL DEFAULT now()`                                                              |

PK (`boleto_id`, `versao`). Índice (`parceiro_id`, `codigo_barras`) (a baixa chega pelo código de barras ou pelo nosso número). A versão vigente é `boleto.versao_registro`; as anteriores ficam para a conciliação (uma baixa pode chegar pela linha antiga, CB-47).

### 3.8 `core.boleto_evento`

O "histórico" do contrato (`boletoSchema.historico`). Só `INSERT`.

| Coluna         | Tipo          | Regra                                                                                                                                                                                                                                                                  |
| -------------- | ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `seq`          | `bigint`      | PK, `GENERATED ALWAYS AS IDENTITY`                                                                                                                                                                                                                                     |
| `boleto_id`    | `text`        | `NOT NULL`, FK                                                                                                                                                                                                                                                         |
| `parceiro_id`  | `text`        | `NOT NULL`                                                                                                                                                                                                                                                             |
| `tipo`         | `text`        | `NOT NULL`: `emitido`, `registrado`, `registro_recusado`, `enviado`, `vencimento_alterado`, `abatimento`, `protestado`, `negativado`, `cedente_alterado`, `cancelado`, `pago`, `instrucao_pendente`, `instrucao_reprovada`, `instrucao_falhou`, `pagamento_divergente` |
| `descricao`    | `text`        | `NOT NULL`; texto mostrado no histórico (tabela 8.2)                                                                                                                                                                                                                   |
| `dados`        | `jsonb`       | nulo; valores que mudaram, sem dado pessoal (R-15)                                                                                                                                                                                                                     |
| `ator_tipo`    | `text`        | `NOT NULL`                                                                                                                                                                                                                                                             |
| `ator_id`      | `text`        | `NOT NULL`                                                                                                                                                                                                                                                             |
| `instrucao_id` | `text`        | nulo                                                                                                                                                                                                                                                                   |
| `quando`       | `timestamptz` | `NOT NULL DEFAULT now()`                                                                                                                                                                                                                                               |

Índice (`boleto_id`, `seq`).

### 3.9 `core.registro_envio` (fila de saída para a registradora)

Uma linha por pedido à registradora. É tabela **operacional**: a situação muda (com `UPDATE` só nas colunas de estado, 3.16) e cada mudança grava trilha.

| Coluna                 | Tipo          | Regra                                                                                          |
| ---------------------- | ------------- | ---------------------------------------------------------------------------------------------- |
| `id`                   | `text`        | PK                                                                                             |
| `parceiro_id`          | `text`        | `NOT NULL`                                                                                     |
| `boleto_id`            | `text`        | `NOT NULL`                                                                                     |
| `versao`               | `integer`     | nulo só em `baixar`, `protestar` e `negativar`; FK (`boleto_id`, `versao`) → `boleto_registro` |
| `pedido`               | `text`        | `NOT NULL`, `CHECK (pedido IN ('registrar','alterar','baixar','protestar','negativar'))`       |
| `situacao`             | `text`        | `NOT NULL`, `CHECK (situacao IN ('pendente','aceito','recusado','erro'))`                      |
| `tentativas`           | `integer`     | `NOT NULL DEFAULT 0`                                                                           |
| `proxima_tentativa_em` | `timestamptz` | `NOT NULL DEFAULT now()`                                                                       |
| `codigo_resposta`      | `text`        | nulo; código da registradora                                                                   |
| `motivo`               | `text`        | nulo; texto seguro para o cliente (RC-12)                                                      |
| `criado_em`            | `timestamptz` | `NOT NULL DEFAULT now()`                                                                       |
| `respondido_em`        | `timestamptz` | nulo                                                                                           |

UQ `NULLS NOT DISTINCT` (`boleto_id`, `pedido`, `versao`) (um pedido de cada tipo por versão; um só `baixar`, `protestar` e `negativar` por boleto). Índice parcial (`proxima_tentativa_em`) onde `situacao = 'pendente'`.

### 3.10 `core.instrucao_boleto` e `core.instrucao_boleto_item`

`core.instrucao_boleto`:

| Coluna                 | Tipo          | Regra                                                                                                          |
| ---------------------- | ------------- | -------------------------------------------------------------------------------------------------------------- |
| `id`                   | `text`        | PK                                                                                                             |
| `parceiro_id`          | `text`        | `NOT NULL`                                                                                                     |
| `conta_id`             | `text`        | `NOT NULL`                                                                                                     |
| `tipo`                 | `text`        | `NOT NULL`: `cancelar`, `prorrogar`, `abater`, `protestar`, `negativar`, `trocar_cedente`                      |
| `parametros`           | `jsonb`       | `NOT NULL`; `{ vencimento }`, `{ valorCentavos }`, `{ cedenteId }` ou `{}`                                     |
| `valor_total_centavos` | `bigint`      | `NOT NULL`; soma do valor vigente dos boletos, base da alçada (CB-33)                                          |
| `situacao`             | `text`        | `NOT NULL`, `CHECK (situacao IN ('aplicada','aguardando_aprovacao','reprovada','aplicada_em_parte','falhou'))` |
| `aprovacao_id`         | `text`        | nulo; id do item na fila do SDD-04                                                                             |
| `solicitada_por`       | `text`        | `NOT NULL` (ator)                                                                                              |
| `decidida_por`         | `text`        | nulo                                                                                                           |
| `solicitacao_id`       | `text`        | `NOT NULL`                                                                                                     |
| `criado_em`            | `timestamptz` | `NOT NULL DEFAULT now()`                                                                                       |
| `decidida_em`          | `timestamptz` | nulo                                                                                                           |

`core.instrucao_boleto_item`: PK (`instrucao_id`, `boleto_id`); `parceiro_id`; `situacao` `text NOT NULL` `CHECK (situacao IN ('pendente','aplicado','ignorado','falhou'))`; `motivo` `text` nulo. **Índice único parcial** (`boleto_id`) onde `situacao = 'pendente'`: um boleto tem no máximo uma instrução aguardando aprovação (CB-34).

### 3.11 `core.baixa_boleto`

Toda baixa recebida (efetiva ou operacional), venha da registradora, da simulação ou da retaguarda. Só `INSERT`.

| Coluna                    | Tipo          | Regra                                                                                 |
| ------------------------- | ------------- | ------------------------------------------------------------------------------------- |
| `id`                      | `text`        | PK                                                                                    |
| `parceiro_id`             | `text`        | `NOT NULL`                                                                            |
| `tipo`                    | `text`        | `NOT NULL`, `CHECK (tipo IN ('efetiva','operacional'))` (RC-28, RC-29)                |
| `origem`                  | `text`        | `NOT NULL`, `CHECK (origem IN ('registradora','simulacao','retaguarda','instrucao'))` |
| `id_externo`              | `text`        | `NOT NULL`; id da baixa na origem (na simulação, a chave de idempotência)             |
| `boleto_id`               | `text`        | nulo (baixa sem boleto conhecido vira pendência)                                      |
| `versao_registro`         | `integer`     | nulo; versão pela qual foi paga                                                       |
| `codigo_barras`           | `text`        | nulo                                                                                  |
| `valor_pago_centavos`     | `bigint`      | nulo em `operacional`; `CHECK (tipo = 'operacional' OR valor_pago_centavos > 0)`      |
| `valor_esperado_centavos` | `bigint`      | nulo; cálculo do core na data do pagamento (CB-40)                                    |
| `data_pagamento`          | `date`        | nulo em `operacional`                                                                 |
| `canal`                   | `text`        | nulo; `compensacao`, `pix`, `caixa`, `simulacao` (A-15)                               |
| `resultado`               | `text`        | `NOT NULL`, `CHECK (resultado IN ('liquidou','baixou','pendencia'))`                  |
| `operacao_id`             | `text`        | nulo; FK → `operacao(id)` (o crédito, quando houve)                                   |
| `recebida_em`             | `timestamptz` | `NOT NULL DEFAULT now()`                                                              |

UQ (`parceiro_id`, `origem`, `id_externo`): a mesma baixa nunca é processada duas vezes. Índice (`boleto_id`).

### 3.12 `core.link_pagamento` e `core.link_cobranca`

`core.link_pagamento`:

| Coluna           | Tipo          | Regra                                                                                          |
| ---------------- | ------------- | ---------------------------------------------------------------------------------------------- |
| `id`             | `text`        | PK; aleatório, 22 caracteres base64url (vai na URL pública; não pode ser adivinhado)           |
| `parceiro_id`    | `text`        | `NOT NULL`                                                                                     |
| `conta_id`       | `text`        | `NOT NULL`                                                                                     |
| `cedente_id`     | `text`        | `NOT NULL`; cedente dos boletos gerados pelo link (CB-55)                                      |
| `descricao`      | `text`        | `NOT NULL`, 1 a 180                                                                            |
| `valor_centavos` | `bigint`      | nulo (valor aberto, D7-11); `CHECK (valor_centavos BETWEEN 1 AND 9999999999)`                  |
| `validade`       | `date`        | `NOT NULL`                                                                                     |
| `meios`          | `text[]`      | `NOT NULL`; subconjunto sem repetição de `boleto`, `pix`, `cartao`                             |
| `situacao`       | `text`        | `NOT NULL`, `CHECK (situacao IN ('ativo','pago','desativado'))`; `expirado` é derivado (CB-58) |
| `criado_por`     | `text`        | `NOT NULL`                                                                                     |
| `solicitacao_id` | `text`        | `NOT NULL`                                                                                     |
| `criado_em`      | `timestamptz` | `NOT NULL DEFAULT now()`                                                                       |
| `encerrado_em`   | `timestamptz` | nulo; quando virou `pago` ou `desativado`                                                      |

Índice (`conta_id`, `criado_em` desc).

`core.link_cobranca` (só `INSERT`): uma linha por cobrança gerada pelo pagador. `id` PK; `parceiro_id`; `link_id` FK; `meio` (`boleto` ou `pix`); `boleto_id` nulo; `pix_cobranca_id` nulo (SDD-05); `CHECK ((meio = 'boleto') = (boleto_id IS NOT NULL))`; `criada_em`.

### 3.13 `core.cobranca_pendencia` e `core.cobranca_pendencia_resolucao`

`core.cobranca_pendencia` (só `INSERT`): `id` PK; `parceiro_id`; `tipo` `CHECK (tipo IN ('pagamento_duplicado','pago_apos_baixa','valor_divergente','baixa_sem_boleto','registro_sem_resposta','conciliacao'))`; `boleto_id` nulo; `baixa_id` nulo (FK); `detalhes` `jsonb NOT NULL` (valores em centavos, sem dado pessoal); `criada_em`.

`core.cobranca_pendencia_resolucao` (só `INSERT`): `pendencia_id` PK e FK (uma resolução por pendência); `parceiro_id`; `resolucao` `text NOT NULL` (texto do operador); `operacao_id` nulo (ajuste ou estorno feito pela retaguarda, SDD-00); `ator_id`; `quando`.

Pendência aberta = sem linha de resolução.

**Pendência aberta única (ajuste T-C2, A-11; P156 pergunta 14 e P168 pergunta 10, respondidas pelo arquiteto).** `core.cobranca_pendencia` ganha a coluna `chave_aberta` `text` nula e o índice único `(parceiro_id, tipo, chave_aberta)` (nulos não colidem). Para `conciliacao`, `chave_aberta` = `<boleto|operacao>:<id>:<natureza>`, com a natureza da diferença de CB-49; para `registro_sem_resposta`, `chave_aberta` = `envio:<id>` (TC-27). Os outros tipos nascem com `chave_aberta` nula: cada baixa já é única pela UQ de `baixa_boleto`. Ao gravar a resolução, a mesma transação põe `chave_aberta = NULL` (único `UPDATE` permitido nesta tabela, 3.16). Quem abre uma pendência com chave usa `INSERT … ON CONFLICT DO NOTHING`: a segunda tentativa, com a primeira ainda aberta, não grava nada e não é erro. Resolvida a primeira, a mesma diferença, se continuar, abre pendência nova.

### 3.14 `core.feriado` (dado de plataforma)

`data` `date` PK; `nome` `text NOT NULL`; `abrangencia` `text NOT NULL CHECK (abrangencia = 'nacional')`. Sem `parceiro_id` (como `servico_tarifavel`, SDD-03 3.4). Carga pela migração, ano a ano; `core_app` só lê. Ver A-03 e D7-04.

### 3.15 Mudanças em tabelas de outros SDDs

| Tabela / tipo                                                       | Mudança                                                                                                                                                                                                                                                        | Por quê                                                                  |
| ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| `operacao.tipo`                                                     | já tem `compensacao_boleto` (SDD-00); nada novo                                                                                                                                                                                                                | a liquidação usa esse tipo                                               |
| `trilha.ator_tipo`, `operacao.ator_tipo`, `boleto_evento.ator_tipo` | aceitar `publico` (ator `publico:<linkId>`)                                                                                                                                                                                                                    | geração de boleto pelo pagador do link, sem sessão                       |
| `core.tarifa` (SDD-03 3.4)                                          | **não entra nas ondas 1 e 2** (D6: a tabela não existe; ajuste T-C2, A-9). Quando houver tarifário: nova coluna `origem_boleto_id text` nula; o `CHECK` passa a ser "`origem_operacao_id` nulo só para `mensalidade` **ou** com `origem_boleto_id` preenchido" | `boleto-emitido` não tem operação de dinheiro (a emissão não move saldo) |
| `parceiro_configuracao.dados`                                       | bloco `cobranca` (4.7)                                                                                                                                                                                                                                         | prazo de protesto, base dos juros, limite por boleto                     |

### 3.16 Privilégios do papel `core_app` (acrescenta ao SDD-00 3.4 e ao SDD-03 3.6)

| Tabela                                                                                                                                                                               | `SELECT` | `INSERT` | `UPDATE`                                                                                                                                                                       | `DELETE` |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------- |
| `nosso_numero`, `pagador`, `pagador_versao`, `grupo_pagadores`, `serie_boletos`, `boleto_registro`, `boleto_evento`, `baixa_boleto`, `link_cobranca`, `cobranca_pendencia_resolucao` | sim      | sim      | **não**                                                                                                                                                                        | **não**  |
| `cobranca_pendencia`                                                                                                                                                                 | sim      | sim      | só `chave_aberta` (para `NULL`, na resolução; ajuste T-C2)                                                                                                                     | **não**  |
| `cedente`                                                                                                                                                                            | sim      | sim      | só `ultimo_nosso_numero`, `situacao`                                                                                                                                           | **não**  |
| `boleto`                                                                                                                                                                             | sim      | sim      | só `cedente_id`, `situacao`, `protesto`, `negativacao`, `negociado`, `versao_registro`, `pago_em`, `valor_pago_centavos`, `baixa_efetiva_id`, `motivo_recusa`, `atualizado_em` | **não**  |
| `instrucao_boleto`                                                                                                                                                                   | sim      | sim      | só `situacao`, `aprovacao_id`, `decidida_por`, `decidida_em`                                                                                                                   | **não**  |
| `instrucao_boleto_item`                                                                                                                                                              | sim      | sim      | só `situacao`, `motivo`                                                                                                                                                        | **não**  |
| `registro_envio`                                                                                                                                                                     | sim      | sim      | só `situacao`, `tentativas`, `proxima_tentativa_em`, `codigo_resposta`, `motivo`, `respondido_em`                                                                              | **não**  |
| `link_pagamento`                                                                                                                                                                     | sim      | sim      | só `situacao`, `encerrado_em`                                                                                                                                                  | **não**  |
| `feriado`                                                                                                                                                                            | sim      | não      | não                                                                                                                                                                            | não      |

Cada tabela nova recebe a política `core_app_tudo` (P3a do SDD-00).

---

## 4. API do core

Convenções do SDD-00 (4.1) e do SDD-01: prefixo `/core/v1`, `Authorization` de serviço, `X-Parceiro`, `X-Canal`, `X-Sessao` (IB), `X-Ator` e `X-Motivo` (retaguarda), `X-Requisicao`, `Idempotency-Key` em **toda** escrita, erro no `erroCoreSchema`, dinheiro em campos `…Centavos` inteiros. Produto `cobranca` desligado na configuração do parceiro: `403 produto_indisponivel` (R-19) em todas as rotas desta seção, menos as da retaguarda.

### 4.1 Schemas que já existem e são usados

| Schema (arquivo)                                                                                        | Uso aqui                                                                                                          |
| ------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `identificadorSchema`, `textoSchema`, `contaSchema`, `filtrosPaginaSchema`, `paginaSchema` (`comum.ts`) | ids, textos, paginação                                                                                            |
| `novoPagadorSchema`, `dadosCadastroPagadorSchema`, `nomeGrupoPagadoresSchema` (`cobranca.ts`)           | validação de pagador e grupo (o core usa os mesmos; CPF/CNPJ por `documentoPagadorValido`)                        |
| `statusBoletoSchema`, `encargosBoletoSchema`, `dadosEmissaoBoletoSchema` (`cobranca.ts`)                | status do portal (o core devolve, CB-24); validação de encargos **no BFF** antes de converter                     |
| `diaUtil`, `documentoPagadorValido` (`regrasBoleto.ts`)                                                 | o core usa `documentoPagadorValido`; `diaUtil` vira `proximoDiaUtil` no core, com feriado nacional (CB-06, CB-20) |
| `meioPagamentoLinkSchema`, `situacaoLinkSchema`, `novoLinkPagamentoSchema` (`linksPagamento.ts`)        | links (o BFF converte `valor` para centavos)                                                                      |
| `boletoCoreSchema` (`core-boletos.ts`)                                                                  | rotas `/admin/boletos` de hoje; ganha campos opcionais (4.5)                                                      |
| `lancamentoCoreSchema`, `operacaoCoreSchema` (proposta do SDD-00)                                       | o lançamento da liquidação                                                                                        |

### 4.2 Rotas do IB (token `CORE_TOKEN_BFF`, `X-Sessao`)

Prefixo `/core/v1/contas/{conta}/cobranca`. "Prop." = proposta de schema em 4.5.

**Fase 1 (ajuste T-C2, A-1):** `X-Ator` do Master vinculado no lugar de `X-Sessao` (seção 2). Na coluna Erros, `409` sem código é `conta_trocada` e não existe nesta fase (vira `404 conta_inexistente`); `403` é só `produto_indisponivel`; `409 chave_em_uso` e `409 instrucao_pendente` continuam.

| Método e rota                                               | Exige                   | Pedido                                                            | Resposta 2xx                                                                              | Erros (seção 7)                                                                                                                                                                                                                                             |
| ----------------------------------------------------------- | ----------------------- | ----------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /cedentes`                                             | `alguma(E, GV)`         | —                                                                 | `200` `cedenteSchema[]` (só ativos)                                                       | 401, 403, 409                                                                                                                                                                                                                                               |
| `GET /pagadores?busca&grupo`                                | `alguma(E, GV)`         | consulta                                                          | `200` `pagadorSchema[]` (até 100; com `busca`, por nome ou documento)                     | 401, 403, 409                                                                                                                                                                                                                                               |
| `POST /pagadores`                                           | `GI`                    | prop. `salvarPagadorCoreSchema`                                   | `201` `pagadorSchema`                                                                     | 400, 401, 403, 404 `grupo_inexistente`, 409                                                                                                                                                                                                                 |
| `PUT /pagadores/{id}`                                       | `GI`                    | prop. `salvarPagadorCoreSchema`                                   | `200` `pagadorSchema` (nova versão)                                                       | 400, 401, 403, 404 `pagador_inexistente`, 404 `grupo_inexistente`, 409                                                                                                                                                                                      |
| `GET /grupos-de-pagadores`                                  | `GV`                    | —                                                                 | `200` `string[]`                                                                          | 401, 403, 409                                                                                                                                                                                                                                               |
| `POST /grupos-de-pagadores`                                 | `GI`                    | `{ nome: nomeGrupoPagadoresSchema }`                              | `201` `string`                                                                            | 400, 401, 403, 409 `grupo_existente`                                                                                                                                                                                                                        |
| `PUT /grupos-de-pagadores/{grupo}/pagadores`                | `GI`                    | `{ ids: identificador[1..100] }`                                  | `200` `pagadorSchema[]`                                                                   | 400, 401, 403, 404 `grupo_inexistente`, 404 `pagador_inexistente`                                                                                                                                                                                           |
| `POST /boletos`                                             | `E`                     | prop. `emitirBoletosCoreSchema`                                   | `201` prop. `boletoCoreV1Schema[]`                                                        | 400, 401, 403, 404 `cedente_inexistente`, 404 `pagador_inexistente`, 409 `chave_em_uso`, 422 `vencimento_invalido`, `desconto_invalido`, `valor_acima_do_limite`, `cedente_inativo`, `serie_invalida`, `conta_indisponivel`, 503                            |
| `GET /boletos?status&busca&cedenteId&de&ate&pagina&tamanho` | `GV`                    | consulta: `listarSchema` sem `conta` (contrato)                   | `200` prop. `paginaBoletosCoreSchema`                                                     | 400, 401, 403, 409                                                                                                                                                                                                                                          |
| `GET /boletos/{id}`                                         | `GV`                    | —                                                                 | `200` prop. `boletoCoreV1Schema` (com `historico`)                                        | 401, 403, 404 `boleto_inexistente`, 409                                                                                                                                                                                                                     |
| `GET /resumo?periodo&cedenteId`                             | `GV`                    | consulta: `resumoEntradaSchema` sem `conta`                       | `200` prop. `resumoCarteiraCoreSchema`                                                    | 400, 401, 403, 409                                                                                                                                                                                                                                          |
| `POST /boletos/envios`                                      | `alguma(GI, E)` + CB-27 | `{ ids: identificador[1..120] }`                                  | `200` `{ enviados: number }`                                                              | 400, 401, 403, 404 `boleto_inexistente`, 409                                                                                                                                                                                                                |
| `POST /instrucoes`                                          | `GI`                    | prop. `instrucaoBoletoCoreSchema`                                 | `200` prop. `resultadoInstrucaoCoreSchema` (aplicada) **ou** `202` (aguardando aprovação) | 400, 401, 403, 404 `boleto_inexistente`, `cedente_inexistente`, 409 `instrucao_pendente`, 409 `chave_em_uso`, 422 `acao_indisponivel`, `prorrogacao_invalida`, `abatimento_invalido`, `protesto_antecipado`, `negativacao_invalida`, `cedente_inativo`, 503 |
| `POST /boletos/{id}/simulacao-pagamento`                    | `GI`; só `demo`         | `{ dataPagamento?: date, valorPagoCentavos?: centavosPositivos }` | `200` prop. `boletoCoreV1Schema`                                                          | 401, 403, 404 `boleto_inexistente` / `nao_encontrado`, 409, 422 `acao_indisponivel` (em registro ou recusado, CB-48), 503                                                                                                                                   |
| `GET /links`                                                | `GV`                    | —                                                                 | `200` prop. `linkPagamentoCoreSchema[]`                                                   | 401, 403, 409                                                                                                                                                                                                                                               |
| `POST /links`                                               | `GI`                    | prop. `criarLinkCoreSchema`                                       | `201` prop. `linkPagamentoCoreSchema`                                                     | 400, 401, 403, 404 `cedente_inexistente`, 409 `chave_em_uso`, 422 `validade_invalida`, `meio_indisponivel`                                                                                                                                                  |
| `PATCH /links/{id}/desativacao`                             | `GI`                    | `{}`                                                              | `200` prop. `linkPagamentoCoreSchema`                                                     | 401, 403, 404 `link_inexistente`, 409                                                                                                                                                                                                                       |

- `202` das instruções: o corpo traz `aprovacaoId` (já existe em `resultadoAcaoSchema`), `alterados: 0` e os boletos como estão. A repetição com a mesma chave devolve o mesmo `202`.
- `POST /boletos` aceita `solicitacaoId` no corpo (contrato de hoje) **e** `Idempotency-Key`; se vierem os dois, têm de ser iguais (`400 entrada_invalida`), como a transferência no SDD-00 4.2. O mesmo vale para `POST /links` e `POST /instrucoes` (`instrucao.solicitacaoId` de hoje).
- O BFF continua atendendo `cobranca.acaoEmLote` no formato de hoje e **escolhe a rota pelo tipo de ação** (matriz, "Ponto para o arquiteto"; SDD-02 2.5): `enviar-email` → `/boletos/envios`; `simular-pagamento` → `/boletos/{id}/simulacao-pagamento`; `exportar` → não chama o core; as demais → `/instrucoes`.

### 4.3 Rotas públicas do link (token `CORE_TOKEN_BFF`, sem `X-Sessao`)

| Método e rota                                | Pedido                          | Resposta 2xx                     | Erros                                                                                                                                       |
| -------------------------------------------- | ------------------------------- | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /core/v1/publico/links/{id}`            | —                               | `200` prop. `linkPublicoSchema`  | 404 `link_inexistente` (também para outro parceiro e para link desativado; não revela o motivo)                                             |
| `POST /core/v1/publico/links/{id}/cobrancas` | prop. `gerarCobrancaLinkSchema` | `201` prop. `cobrancaLinkSchema` | 400, 404 `link_inexistente`, 409 `chave_em_uso`, 422 `link_indisponivel`, `meio_indisponivel`, `valor_invalido`, `vencimento_invalido`, 503 |

`linkPublicoSchema` mostra só: descrição, valor (ou "aberto"), validade, meios, situação (`ativo`, `pago`, `expirado`) e o **nome** do cedente. Nunca a conta, o documento do cedente nem outros links.

### 4.4 Rotas da retaguarda (token `CORE_TOKEN_RETAGUARDA`)

| Método e rota                                                | Pedido                                                       | Resposta 2xx                                               | Erros                                                                                                         | Hoje                      |
| ------------------------------------------------------------ | ------------------------------------------------------------ | ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | ------------------------- |
| `GET /core/v1/admin/boletos?status&conta`                    | consulta: `boletoCoreSchema.shape.status` opcional (compat.) | `200` `boletoCoreSchema[]` (com os campos novos opcionais) | 400 `entrada_invalida`, 401                                                                                   | `GET /core/admin/boletos` |
| `GET /core/v1/admin/boletos/{id}`                            | —                                                            | `200` prop. `boletoCoreV1Schema`                           | 400, 401, 404                                                                                                 | não existe                |
| `POST /core/v1/admin/boletos/{id}/compensar`                 | `{}` (compat.) ou `{ dataPagamento?, valorPagoCentavos? }`   | `200` `boletoCoreSchema`                                   | 401, 404 `boleto_inexistente`, 409 `boleto_cancelado`, 422 `acao_indisponivel` (CB-48), 503; só `demo` (R-23) | idem, sem `/v1`           |
| `POST /core/v1/admin/contas/{conta}/cedentes`                | prop. `novoCedenteCoreSchema`                                | `201` prop. `cedenteCoreSchema`                            | 400, 401, 404 `conta_inexistente`, 409 `codigo_cedente_em_uso`                                                | não existe                |
| `PATCH /core/v1/admin/contas/{conta}/cedentes/{id}/situacao` | `{ situacao: 'ativo' \| 'inativo' }`                         | `200` prop. `cedenteCoreSchema`                            | 400, 401, 404 `cedente_inexistente`                                                                           | não existe                |
| `GET /core/v1/admin/cobranca/pendencias?aberta&tipo`         | consulta                                                     | `200` prop. `pendenciaCobrancaSchema[]`                    | 400, 401                                                                                                      | não existe                |
| `POST /core/v1/admin/cobranca/pendencias/{id}/resolucao`     | `{ resolucao: textoSchema, operacao?: identificador }`       | `201` prop. `pendenciaCobrancaSchema`                      | 400, 401, 404 `pendencia_inexistente`, 409 `pendencia_resolvida`                                              | não existe                |

Falta de `X-Motivo` nas leituras de dado de cliente dá `400 entrada_invalida`, o mesmo código de Contas e da TEF (D7 do mapa; decisão do Tide de 22/12, P-12); `motivo_obrigatorio` não é usado na cobrança.

A resolução **não move dinheiro**: se for preciso devolver ou ajustar, o operador usa o ajuste ou o estorno do SDD-00 e informa o `operacao` na resolução.

### 4.5 Propostas de contrato (não editar o pacote neste cartão)

Arquivo novo proposto: `packages/contratos/src/core-cobranca.ts`. Usa `centavosSchema`, `centavosPositivosSchema` e `chaveIdempotenciaSchema` da proposta do SDD-00 (`core-fundacao.ts`).

```ts
export const pontosBaseSchema = z.int().nonnegative()
export const encargosCoreSchema = z
  .strictObject({
    jurosPbMes: pontosBaseSchema.max(100), // 0 a 1% a.m. (RC-16)
    multaPb: pontosBaseSchema.max(200), // 0 a 2% (RC-17)
    descontoPb: pontosBaseSchema.max(9900), // 0 a 99% (RC-18)
    descontoAte: z.iso.date().optional(),
  })
  .refine((e) => e.descontoPb === 0 || !!e.descontoAte, {
    path: ['descontoAte'],
    message: 'Informe uma data de desconto até o vencimento.',
  })

export const valorBoletoCentavosSchema = z.int().min(100).max(9_999_999_999) // RC-06

export const dadosEmissaoCoreSchema = z.strictObject({
  cedenteId: identificadorSchema,
  valorCentavos: valorBoletoCentavosSchema,
  vencimento: z.iso.date(), // não anterior a hoje (CB-07); dia não útil é aceito (CB-06, D14)
  descricao: z.string().trim().min(1).max(180),
  encargos: encargosCoreSchema,
})

export const emitirBoletosCoreSchema = z.strictObject({
  solicitacaoId: chaveIdempotenciaSchema.optional(), // ou Idempotency-Key
  tipo: z.enum(['simples', 'parcelado', 'recorrente']),
  pagador: z.discriminatedUnion('tipo', [
    z.strictObject({ tipo: z.literal('cadastrado'), id: identificadorSchema }),
    z.strictObject({ tipo: z.literal('novo'), dados: novoPagadorSchema, salvar: z.boolean() }),
  ]),
  boletos: z.array(dadosEmissaoCoreSchema).min(1).max(120),
})

export const situacaoBoletoCoreSchema = z.enum([
  'em_registro',
  'recusado',
  'aberto',
  'pago',
  'cancelado',
])

export const boletoCoreV1Schema = z.object({
  id: identificadorSchema,
  conta: identificadorSchema,
  nossoNumero: z.string().regex(/^\d{10}$/),
  cedente: cedenteSchema,
  pagador: pagadorSchema.omit({ id: true }).extend({ id: identificadorSchema.optional() }),
  tipo: z.enum(['simples', 'parcelado', 'recorrente']),
  parcela: z.object({ numero: z.int().positive(), total: z.int().positive() }).optional(),
  serieId: identificadorSchema.optional(),
  valorOriginalCentavos: valorBoletoCentavosSchema,
  valorCentavos: valorBoletoCentavosSchema, // valor da versão vigente (após abatimento)
  valorAtualCentavos: centavosPositivosSchema, // a pagar hoje, com encargos (CB-40)
  valorPagoCentavos: centavosPositivosSchema.optional(),
  vencimento: z.iso.date(),
  descricao: textoSchema,
  encargos: encargosCoreSchema,
  situacao: situacaoBoletoCoreSchema,
  status: statusBoletoSchema.or(z.enum(['em-registro', 'recusado'])), // derivado (CB-24)
  protestado: z.boolean(),
  negativado: z.boolean(),
  negociado: z.boolean(),
  motivoRecusa: z.string().optional(),
  aprovacaoPendente: identificadorSchema.optional(),
  emitidoEm: z.iso.datetime({ offset: true }),
  pagoEm: z.iso.datetime({ offset: true }).optional(),
  linhaDigitavel: z.string().regex(/^\d{47}$/),
  codigoBarras: z.string().regex(/^\d{44}$/),
  historico: z
    .array(z.object({ descricao: textoSchema, data: z.iso.datetime({ offset: true }) }))
    .optional(), // só no detalhe
})

export const paginaBoletosCoreSchema = paginaSchema(boletoCoreV1Schema).extend({
  contagens: z.partialRecord(
    statusBoletoSchema.or(z.enum(['todos', 'recorrencias', 'em-registro', 'recusado'])),
    z.int().nonnegative(),
  ),
})

export const instrucaoBoletoCoreSchema = z.strictObject({
  ids: z.array(identificadorSchema).min(1).max(120),
  solicitacaoId: chaveIdempotenciaSchema.optional(),
  acao: z.discriminatedUnion('tipo', [
    z.strictObject({ tipo: z.literal('cancelar') }),
    z.strictObject({ tipo: z.literal('prorrogar'), vencimento: z.iso.date() }),
    z.strictObject({ tipo: z.literal('abater'), valorCentavos: centavosPositivosSchema }),
    z.strictObject({ tipo: z.literal('protestar') }),
    z.strictObject({ tipo: z.literal('negativar') }),
    z.strictObject({ tipo: z.literal('trocar-cedente'), cedenteId: identificadorSchema }),
  ]),
})
export const resultadoInstrucaoCoreSchema = z.object({
  instrucao: identificadorSchema,
  situacao: z.enum(['aplicada', 'aguardando_aprovacao', 'aplicada_em_parte']),
  alterados: z.int().nonnegative(),
  boletos: z.array(boletoCoreV1Schema),
  aprovacaoId: identificadorSchema.optional(),
  ignorados: z.array(z.object({ id: identificadorSchema, motivo: z.string() })),
})

export const resumoCarteiraCoreSchema = /* resumoSchema do contrato com todo `valor` em `…Centavos` inteiros */

export const linkPagamentoCoreSchema = z.object({
  id: identificadorSchema,
  url: z.url({ protocol: /^https$/ }), // host: D7-13
  cedenteId: identificadorSchema,
  descricao: textoSchema,
  valorCentavos: z.int().min(1).max(9_999_999_999).optional(),
  validade: z.iso.date(),
  meios: z.array(meioPagamentoLinkSchema).min(1).max(3),
  situacao: situacaoLinkSchema,
})
export const criarLinkCoreSchema = z.strictObject({
  solicitacaoId: chaveIdempotenciaSchema.optional(),
  cedenteId: identificadorSchema.optional(), // padrão: primeiro cedente ativo da conta
  dados: novoLinkPagamentoSchema.omit({ valor: true }).extend({
    valorCentavos: z.int().min(1).max(9_999_999_999).optional(),
  }),
})
export const linkPublicoSchema = linkPagamentoCoreSchema
  .pick({ descricao: true, valorCentavos: true, validade: true, meios: true })
  .extend({ situacao: z.enum(['ativo', 'pago', 'expirado']), beneficiario: textoSchema })
export const gerarCobrancaLinkSchema = z.strictObject({
  meio: meioPagamentoLinkSchema,
  pagador: novoPagadorSchema, // RC-43: só o necessário
  valorCentavos: valorBoletoCentavosSchema.optional(), // obrigatório se o link não tem valor
})
export const cobrancaLinkSchema = z.object({
  id: identificadorSchema,
  meio: meioPagamentoLinkSchema,
  linhaDigitavel: z.string().regex(/^\d{47}$/).optional(),
  codigoBarras: z.string().regex(/^\d{44}$/).optional(),
  vencimento: z.iso.date().optional(),
  valorCentavos: centavosPositivosSchema,
})

export const novoCedenteCoreSchema = z.strictObject({
  nome: textoSchema,
  documento: z.string().regex(/^(\d{11}|\d{14})$/),
  codigoCedente: z.string().regex(/^\d{1,8}$/),
  motivo: textoSchema,
})
export const cedenteCoreSchema = cedenteSchema.extend({
  conta: identificadorSchema,
  codigoCedente: z.string(),
  situacao: z.enum(['ativo', 'inativo']),
})
export const salvarPagadorCoreSchema = z.strictObject({ dados: dadosCadastroPagadorSchema, grupo: nomeGrupoPagadoresSchema.optional() })
export const pendenciaCobrancaSchema = z.object({
  id: identificadorSchema,
  tipo: z.enum(['pagamento_duplicado', 'pago_apos_baixa', 'valor_divergente', 'baixa_sem_boleto', 'registro_sem_resposta', 'conciliacao']),
  boleto: identificadorSchema.optional(),
  detalhes: z.record(z.string(), z.union([z.string(), z.int()])),
  criadaEm: z.iso.datetime({ offset: true }),
  resolucao: z.object({ texto: textoSchema, operacao: identificadorSchema.optional(), por: identificadorSchema, em: z.iso.datetime({ offset: true }) }).optional(),
})
```

Mudanças propostas em schemas que **já existem**:

| Schema                                      | Mudança                                                                                                                                                            | Quebra?                                                                                                                                                                                                                                                                                                 |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `boletoCoreSchema` (`core-boletos.ts`)      | campos novos **opcionais**: `situacao`, `cedente`, `valorPagoCentavos`, `pagoEm`, `linhaDigitavel`; `status` continua `aberto/compensado/cancelado` (mapa em 10.1) | não                                                                                                                                                                                                                                                                                                     |
| `statusBoletoSchema` (`cobranca.ts`)        | acrescentar `em-registro` e `recusado`                                                                                                                             | **sim** para `switch` exaustivo e `Record<StatusBoleto, …>` no IB (rótulos, cores, filtros). Plano: entra junto com o cartão do front que dá rótulo aos dois; até lá, o BFF filtra `recusado` da lista e mostra `em-registro` como `a-vencer` (com a registradora simulada, `em-registro` não acontece) |
| `encargosBoletoSchema` (`cobranca.ts`)      | `juros`, `multa`, `desconto` com `.multipleOf(0.01)`                                                                                                               | **sim** para quem manda 3 casas; o IB usa campos com 2 casas. Plano: o BFF recusa com `400 validacao` até o contrato mudar (D7-08)                                                                                                                                                                      |
| `linkPagamentoSchema` (`linksPagamento.ts`) | `hostname` deixa de ser fixo `pagar.exemplo`                                                                                                                       | não para quem lê (só afrouxa); D7-13                                                                                                                                                                                                                                                                    |
| `resultadoAcaoSchema` (`cobranca.ts`)       | campo opcional `ignorados`                                                                                                                                         | não                                                                                                                                                                                                                                                                                                     |

### 4.6 Porta da registradora (código do core, não é rota)

```ts
interface Registradora {
  registrar(p: PedidoRegistro): Promise<RespostaRegistradora> // emissão (RC-12)
  alterar(p: PedidoRegistro): Promise<RespostaRegistradora> // prorrogar, abater, trocar cedente
  baixar(p: { boletoId: string; nossoNumero: string; cedente: string }): Promise<RespostaRegistradora> // baixa operacional (RC-28)
  protestar(p: …): Promise<RespostaRegistradora>
  negativar(p: …): Promise<RespostaRegistradora>
}
type RespostaRegistradora =
  | { aceito: true; protocolo: string }
  | { aceito: false; codigo: string; motivo: string } // motivo seguro para o cliente
  | { erro: 'indisponivel' } // tenta de novo
```

Implementações: `registradoraSimulada` (nesta versão: aceita tudo na hora; em teste, recebe uma função `recusarSe(pedido)` para simular recusa e uma para simular indisponibilidade) e, depois, `registradoraNuclea` (D7-01). Escolha por `CORE_REGISTRADORA=simulada` (padrão em todo ambiente até o D7-01).

As **baixas** chegam ao core por uma função única `receberBaixa(tx, baixa)` (CB-40 a CB-47), chamada pela compensação simulada (4.2 e 4.4) e, no futuro, pelo leitor do arquivo da Núclea (A-17).

**Respostas do arquiteto às perguntas A a D do mock da Núclea (P163; mapa P196, seção 2; ajuste T-C2, A-10).** Valem para o mock e para a simulada; como construir o mock (dentro do Core, como implementação desta porta, ou serviço separado) é a **Q-C1**, ainda com o Tide.

- **A. Baixa e consulta.** A porta de saída fica como acima (`registrar`, `alterar`, `baixar`, `protestar`, `negativar`). A entrada é a função única `receberBaixa(baixa)`, chamada pelo mock (M6, M8), pela simulação de pagamento (CB-48) e, no futuro, pelo leitor da Núclea. A consulta para conciliar é `listarConhecidos(periodo)`, numa **segunda porta, de entrada**, que o mock implementa (M9) e a Núclea implementará (A-17); a conciliação (CB-49) a usa.
- **B. Comando de cenário.** Nos testes do backend, o comando é a função injetada `recusarSe(pedido)`, estendida aos modos M2 a M5 e M10 (recusa de registro, indisponibilidade, recusa de alteração, de baixa operacional, de protesto e de negativação), e o relógio é o `agora` que os repositórios já aceitam (`repositorio-arquivo.ts`, `repositorio-postgres.ts`). Para o QA comandar pela API, vale a P168 pergunta 1 (rotas de teste), que segue com o Tide; se ela for aceita, o relógio de teste pela API só liga em `demo` (decisão técnica do orquestrador, 23/12, reversível).
- **C. Trava de ambiente.** O mock e as rotas de teste só ligam com `CORE_AMBIENTE` igual a `demo` ou `teste`. Com outro valor, o Core **recusa subir** com `CORE_REGISTRADORA` apontando para o mock (QA-M-14).
- **D. Idempotência do envio.** O id do envio (`registro_envio.id`) é a chave que a registradora recebe, simulada, mock ou real (CB-14).

O link com meio `pix` chama a função do SDD-05 `pix.criarCobranca(tx, { conta, valorCentavos, vencimento?, pagador, origem: { modulo: 'cobranca', id: linkCobrancaId } })` e guarda o id em `link_cobranca.pix_cobranca_id`. Até o SDD-05 existir, `pix` responde `422 meio_indisponivel`.

### 4.7 Configuração do parceiro (bloco novo em `configuracaoParceiroSchema`, SDD-00 8)

```ts
cobranca: z.strictObject({
  diasParaProtesto: z.int().min(1).max(60).default(5), // hoje 5 no IB (RC-24; A-11)
  baseJurosDias: z.literal(30).default(30), // RC-16; A-09
  valorMaximoBoletoCentavos: z.int().min(100).max(9_999_999_999).optional(), // A-02
  hostLinks: z.string().optional(), // D7-13
}).default({})
```

---

## 5. Regras e invariantes

Numeradas CB-nn. "RC-nn" é a regra do PO de onde vem.

**Cedente e nosso número**

- **CB-01.** Só se emite em cedente `ativo` da própria conta (`422 cedente_inativo`; cedente de outra conta ou parceiro: `404 cedente_inexistente`).
- **CB-02.** Nosso número: o core trava o cedente (`SELECT … FOR UPDATE`), soma 1 a `ultimo_nosso_numero`, formata com 10 dígitos e grava a linha em `nosso_numero` na mesma transação (RC-09). Passou de `9999999999`: `422 nosso_numero_esgotado` (D7-05). Número usado nunca volta, nem em boleto recusado ou cancelado.
- **CB-03.** Linha digitável e código de barras saem **da mesma função** e dos mesmos dados (RC-10): banco (`configuracao.banco.codigo`), moeda `9`, fator de vencimento, valor em centavos com 10 dígitos, campo livre. Campo livre na simulação: `codigo_cedente` com 8 dígitos + nosso número com 17 dígitos (igual a `gerarCodigoBoleto` do IB, para a migração não mudar linhas). DV geral módulo 11; DV dos três campos módulo 10. O formato real do campo livre é do convênio (A-04, D7-01).
- **CB-04.** Fator de vencimento: dias desde 07/10/1997 até 21/02/2025; a partir de 22/02/2025, `1000 + (dias desde 22/02/2025 mod 9000)` (regra do IB de hoje; RC-11 está "verificar").

**Emissão**

- **CB-05.** Valor de cada boleto entre 100 e 9.999.999.999 centavos (RC-06); acima de `cobranca.valorMaximoBoletoCentavos` do parceiro, quando houver, ou de `limites.valorMaximoOperacaoCentavos` (R-20): `422 valor_acima_do_limite`.
- **CB-06.** (ajuste T-C2, A-6; D14, decisão do Tide de 23/12) Vencimento em **dia não útil é aceito**: sábado, domingo ou data em `core.feriado` (só feriados nacionais). O boleto guarda o vencimento **como informado** (a linha digitável e o fator usam essa data) e o pagamento vale **até o próximo dia útil sem encargo**: é o `vencimentoEfetivo` de CB-20. Feriado local (estadual ou municipal) não está na tabela, não bloqueia e não prorroga; o aviso ao usuário não é regra do Core (a forma, se houver, é do contrato COB-K1 e do texto do PO). A regra fica numa função só (`proximoDiaUtil(data)`), usada pela emissão, pela prorrogação (CB-31), pela carga CNAB quando existir e pela leitura. O texto de RC-07 e RC-08 muda pelos cartões do PO (P198 a P200).
- **CB-07.** Vencimento não anterior à data contábil de hoje: `422 vencimento_invalido`, "Escolha um vencimento a partir de hoje." (mensagem proposta, a confirmar pelo PO na RC-41; a antiga, "Escolha um dia útil.", deixa de servir com CB-06). Recomendação do arquiteto (o PO não fixa; D7-15).
- **CB-08.** Com `descontoPb > 0`, `descontoAte` é obrigatória e `<= vencimento` (RC-18): `422 desconto_invalido`, "Informe uma data de desconto até o vencimento." (RC-41). `descontoAte` vinda com `descontoPb = 0` é ignorada.
- **CB-09.** Pagador: `cadastrado` tem de ser da conta (`404 pagador_inexistente`); `novo` passa em `novoPagadorSchema` (documento com DV válido; senão `400 entrada_invalida` com `detalhes` e o BFF mostra "Confira o CPF ou CNPJ.", RC-41). Com `salvar: true`, o core grava `pagador` + `pagador_versao` na mesma transação. O boleto guarda **a fotografia** do pagador (RC-04): mudar o pagador depois não muda boleto emitido.
- **CB-10.** Tipos (RC-14): `simples` exige exatamente 1 boleto; `parcelado` e `recorrente` exigem de 2 a 120, todos com vencimentos **distintos**; o core ordena por vencimento e numera as parcelas de 1 a N (`parcela.total = N`). Violação: `422 serie_invalida`. Todos os boletos do pedido usam o tipo do pedido; cada um traz seu cedente, valor, vencimento e encargos.
- **CB-11.** A emissão é **tudo ou nada**: um boleto inválido recusa o pedido inteiro e nada é gravado (nem nosso número). A remessa CNAB e a planilha, quando existirem, chamam a mesma função `emitir(tx, pedido)`.
- **CB-12.** Ao gravar, cada boleto nasce com `situacao = 'em_registro'`, versão de registro 1 e um `registro_envio` `registrar` pendente. Com a registradora simulada, o core processa o envio **logo depois do commit**, na mesma chamada HTTP (CB-15), então a resposta já sai `aberto`.
- **CB-13.** Conta da emissão tem de estar `ativa` (R-12 do SDD-00, estados do SDD-03): senão `422 conta_indisponivel`. Emitir não move dinheiro e não exige saldo.

**Registro**

- **CB-14.** O registro é feito pelo **registrador** (tarefa do core): numa transação curta, pega até 100 `registro_envio` pendentes com `proxima_tentativa_em <= now()` (`FOR UPDATE SKIP LOCKED`), empurra `proxima_tentativa_em` para daqui a 2 min (uma "reserva", para outro registrador não pegar o mesmo envio) e confirma. Chama a registradora **fora** de transação. Depois, numa transação curta por envio, trava o envio, confere que ainda está `pendente`, grava a resposta e aplica o efeito (CB-16 a CB-18). Se o processo cair no meio, a reserva vence e o envio é tentado de novo; a registradora recebe o id do envio como chave de idempotência.
- **CB-15.** Depois do commit da emissão (ou de uma instrução que gera envio), o core tenta processar os envios **daquele pedido** na hora, com tempo máximo de 3 s no total. O que não terminar fica para o registrador. A resposta HTTP mostra o estado depois dessa tentativa.
- **CB-16.** `registrar` aceito: `boleto.situacao` passa de `em_registro` para `aberto`; evento `registrado`; e, com a conta travada, `registrarUso(tx, { conta, servico: 'boleto-emitido', origemBoleto })` (SDD-03 C-17; mudança 3.15). **Nas ondas 1 e 2 não há tarifa** (D6; ajuste T-C2, A-9): o aceite só muda a situação e grava o evento, sem travar a conta. O boleto só vira "a vencer" depois do aceite (RC-12).
- **CB-17.** `registrar` recusado: `situacao = 'recusado'`, `motivo_recusa` com o motivo seguro; evento `registro_recusado`. **Não** há tarifa. O boleto recusado não sai na lista padrão nem nas contagens (só com `status=recusado`), e não aceita instrução nem pagamento (RC-12).
- **CB-18.** Erro ou indisponibilidade: `tentativas + 1`; próxima tentativa em 1, 5, 15, 60 min e depois a cada hora. Depois de 24 h sem resposta, abre pendência `registro_sem_resposta` para a retaguarda; o envio continua tentando.
- **CB-19.** `alterar` recusado (prorrogar, abater, trocar cedente): a versão nova **não vale**; `boleto.versao_registro` volta para a anterior, evento `instrucao_falhou` com o motivo; a instrução fica `falhou` (ou `aplicada_em_parte`, CB-35).

**Encargos e valor a pagar**

- **CB-20.** Cálculo para uma data de pagamento `d` (data contábil), com `V` = valor da versão vigente, em `bigint`, arredondando **cada** encargo uma vez pela regra do SDD-00 R-03 (RC-21):
  - `vencimentoEfetivo` = `proximoDiaUtil(vencimento)`: o próprio vencimento, se for dia útil; senão o próximo dia útil, tanto para vencimento informado em dia não útil (CB-06, D14) quanto para feriado nacional incluído depois da emissão (RC-08);
  - se `d <= descontoAte` e `descontoPb > 0`: **a pagar = V − arred(V × descontoPb / 10000)**;
  - se `d <= vencimentoEfetivo`: **a pagar = V**;
  - se `d > vencimentoEfetivo`: `dias = d − vencimento` (dias corridos, RC-16); `multa = arred(V × multaPb / 10000)`; `juros = arred(V × jurosPbMes × dias / (10000 × baseJurosDias))`; **a pagar = V + multa + juros**.
  - Exemplo (PO): V = 100000, juros 100 pb, multa 200 pb, desconto 500 pb até 08/01/2027, vencimento 15/01/2027. Em 08/01: 95000. Em 15/01: 100000. Em 25/01: 100000 + 2000 + 333 = 102333.
- **CB-21.** O core devolve `valorAtualCentavos` (a pagar na data contábil de hoje) em toda leitura. O BFF não recalcula.
- **CB-22.** Juros compostos não existem; abatimento muda `V` (nova versão), não é encargo.

**Status**

- **CB-23.** `situacao` (gravada) tem cinco valores: `em_registro`, `recusado`, `aberto`, `pago`, `cancelado`. Transições permitidas: `em_registro → aberto | recusado`; `aberto → pago | cancelado`. Nada sai de `pago`, `cancelado` ou `recusado` (RC-30: cancelado não volta).
- **CB-24.** `status` do portal é **derivado no core** (resposta à A-14), na data contábil de hoje, nesta ordem: `em_registro` → `em-registro`; `recusado` → `recusado`; `cancelado` → `cancelado`; `pago` → `pago`; aberto e `protesto = 'protestado'` → `protestado`; aberto e `negativacao = 'negativado'` → `negativado`; aberto e `negociado` → `negociado`; aberto e hoje > `vencimentoEfetivo` → `vencido`; senão `a-vencer` (RC-31). Os indicadores `protestado`, `negativado` e `negociado` vão separados na resposta, porque coexistem com vencido (RC-31).
- **CB-25.** O filtro `status` da lista usa a mesma derivação em SQL; `recorrencias` = `tipo = 'recorrente'`. As contagens são da mesma consulta, numa transação `REPEATABLE READ, READ ONLY` (como o extrato do SDD-03).

**Envio por e-mail**

- **CB-27.** `POST /boletos/envios` grava evento `enviado` em cada boleto e pede o envio ao módulo de notificações (fora deste SDD). Com `GI`, qualquer boleto `aberto` da conta. Só com `E`: só boletos com `emitido_por` = o vínculo da sessão **e** `sessao_emissao` = a sessão atual (o "recém-emitido" da matriz 5.5); outro boleto: `403 sem_permissao`. Boleto `recusado` ou `em_registro`: ignorado (conta em `enviados` só o que foi).

**Instruções**

- **CB-30.** Uma instrução vale para 1 a 120 boletos da conta, todos com `situacao = 'aberto'`. Boleto de outra conta ou parceiro: `404 boleto_inexistente` (para o pedido inteiro). Boleto que não está `aberto` **no pedido**: `422 acao_indisponivel`, "A ação só pode ser feita em boletos em aberto." (mensagem de hoje).
- **CB-31.** Regras de cada ação, conferidas com os boletos travados (mensagens de hoje do IB, que são do contrato em uso):
  - `cancelar`: qualquer boleto aberto, inclusive protestado (o cancelamento do protesto é instrução própria, RC-25: D7-14). Gera baixa operacional (`baixa_boleto` `operacional`, origem `instrucao`), envio `baixar` e `situacao = 'cancelado'` (RC-28, RC-30). Evento "Baixado e cancelado".
  - `prorrogar`: novo vencimento `> vencimento atual` e `>= hoje`; dia não útil é aceito como na emissão (CB-06, ajuste T-C2); senão `422 prorrogacao_invalida`, "Escolha uma data após o vencimento atual e a partir de hoje." Cria versão de registro nova (mesmo nosso número, nova linha) e envio `alterar`. Boleto protestado: `422 acao_indisponivel` (D7-14).
  - `abater`: só boleto vencido (V2), e `V − valor >= 100`; senão `422 abatimento_invalido`, "O abatimento deve deixar um saldo de pelo menos R$ 1,00 no boleto vencido." Cria versão com `V` novo, envio `alterar`, `negociado = true`.
  - `protestar`: vencido, não protestado e com pelo menos `cobranca.diasParaProtesto` dias corridos de atraso (RC-24; 5 hoje); senão `422 protesto_antecipado`, "O protesto está disponível após N dias de atraso." Envio `protestar`; com a simulada, `protesto = 'protestado'` no aceite.
  - `negativar`: vencido e não negativado; senão `422 negativacao_invalida`, "Selecione um boleto vencido que ainda não foi negativado." Envio `negativar`; com a simulada, `negativacao = 'negativado'` no aceite. O aviso prévio ao pagador (RC-26) é do bureau real (D7-02).
  - `trocar-cedente`: cedente de destino ativo e da **mesma conta** (`404 cedente_inexistente`, `422 cedente_inativo`); boleto não protestado (RC-23). Mesmo cedente: o boleto é ignorado (sem erro). Novo nosso número no cedente de destino (V1), versão nova, envio `baixar` da versão antiga e `registrar` da nova.
- **CB-32.** Em lote, a regra de CB-31 é conferida **em todos os boletos antes de aplicar**: se um falha, a instrução inteira é recusada com o erro e `detalhes` apontando o boleto (`campo: 'ids[3]'`). Assim o cliente nunca tem lote meio aplicado por erro dele. (Exceção: troca para o mesmo cedente, que só ignora.)
- **CB-33.** **Precisa de aprovação** (RN-35; comportamento de hoje do IB): `prorrogar`, `abater`, `protestar`, `negativar` e `trocar-cedente` vão para a fila de Aprovações quando quem pede é **Operador**, ou é Master com `valor_total_centavos` acima da própria alçada (`!dentroDaAlcada`, SDD-02 R-12). `cancelar` não passa por aprovação (hoje não passa; D7-14). A política é uma função `exigeAprovacao(fotografia, tipo, valorTotal)` num ponto só, para mudar quando o Tide responder a A-21.
- **CB-34.** Indo para aprovação: grava `instrucao_boleto` `aguardando_aprovacao`, os itens `pendente` (o índice único parcial impede segunda instrução pendente no mesmo boleto: `409 instrucao_pendente`, "Este boleto já tem uma instrução aguardando aprovação.") e chama `aprovacoes.enfileirar(tx, { area: 'cobranca.gestao', tipo: 'Instrução de cobrança', valorCentavos, iniciadoPor, descricao: '<Rótulo> · N boleto(s)', origem: { modulo: 'cobranca', id } })` do SDD-04, na mesma transação. Evento `instrucao_pendente` em cada boleto. Nada muda no boleto até a decisão.
- **CB-35.** Na decisão (o SDD-04 chama `cobranca.decidirInstrucao(tx, id, { aprovada, ator })` na transação da aprovação): reprovada → `reprovada`, itens `ignorado`, evento `instrucao_reprovada`. Aprovada → o core **confere de novo** CB-30 e CB-31 em cada boleto (o mundo pode ter mudado: pago, cancelado): o que passa é aplicado; o que não passa vira item `falhou` com evento "Instrução aprovada. Boleto indisponível para a ação." (texto de hoje). Situação final: `aplicada`, `aplicada_em_parte` ou `falhou`. Aqui o lote pode ficar em parte de propósito: o pagamento de um boleto não pode ser desfeito por uma aprovação.
- **CB-36.** Instrução nunca muda `conta_id`, `valor_original_centavos` nem a fotografia do pagador.

**Liquidação (baixa efetiva)**

- **CB-40.** `receberBaixa(tx, baixa)` localiza o boleto pelo par (cedente, nosso número) ou pelo código de barras em **qualquer versão** de registro, calcula `valor_esperado_centavos` por CB-20 na `data_pagamento` e grava `baixa_boleto`. A UQ (`parceiro_id`, `origem`, `id_externo`) torna a baixa idempotente.
- **CB-41.** Boleto `aberto` e baixa efetiva: na mesma transação, com as contas travadas (conta do boleto e `interna:{parceiro}:cobranca`, em ordem de id): operação `compensacao_boleto` com +`valor_pago` na conta e −`valor_pago` na interna (SDD-00 3.3); lançamento `canal = 'Cobrança'`, `tipo = 'Boleto compensado'`, `contraparte` = nome do pagador, `descricao = 'Boleto ' + nosso número` (como hoje); `situacao = 'pago'`, `pago_em`, `valor_pago_centavos`, `baixa_efetiva_id`; evento `pago`; `registrarUso(tx, { conta, servico: 'boleto-pago', origemOperacao })` (RC-34: a tarifa sai em linha separada, pelo cobrador do SDD-03 C-18). **Nas ondas 1 e 2, sem `registrarUso` e sem tarifa** (D6; ajuste T-C2, A-9); o resto desta regra vale. É o mesmo desenho que o `efeitoCompensar` de hoje já usa (10.1).
- **CB-42.** Credita-se o **valor pago**, não o esperado (RC-34). Se forem diferentes, além do crédito abre-se pendência `valor_divergente` com os dois valores e evento `pagamento_divergente` (RC-35: nunca se corrige em silêncio). Se é permitido pagar a menor ou a maior: A-08, D7-02.
- **CB-43.** Boleto já `pago` e nova baixa efetiva: **não credita**; pendência `pagamento_duplicado` (RC-36). A devolução ao pagador é feita fora do core pela retaguarda (D7-02).
- **CB-44.** Boleto `cancelado` (baixa operacional) e baixa efetiva chegando (corrida dentro do prazo de RC-28): o core **credita** (o dinheiro é do beneficiário), **mantém `cancelado`** (CB-23 não deixa sair dele) e abre pendência `pago_apos_baixa`; a retaguarda decide (D7-02). Boleto gerado por link pago por outro meio segue a mesma regra (RC-42).
- **CB-45.** Baixa **vinda da registradora** (`origem` diferente de `simulacao`) para boleto `em_registro` ou `recusado`, ou sem boleto conhecido: não credita; pendência `baixa_sem_boleto`. A simulação de pagamento não chega aqui nesses casos (CB-48).
- **CB-46.** Valor pago acima de `Number.MAX_SAFE_INTEGER` ou soma que estoura: `422 saldo_invalido` (R-02) e pendência.
- **CB-47.** Baixa pela linha de uma versão antiga (pagador com o boleto antes da prorrogação): vale como pagamento do boleto; o valor esperado é o da **versão vigente** e a diferença, se houver, cai em CB-42.
- **CB-48.** Simulação de pagamento (`/simulacao-pagamento` e `/admin/.../compensar`): monta uma baixa `origem = 'simulacao'`, `id_externo` = a chave de idempotência, `data_pagamento` = a informada ou hoje, `valor_pago` = o informado ou o `valorAtualCentavos` do dia, `canal = 'simulacao'`, e chama `receberBaixa`. **Antes** de montar a baixa, com o boleto travado: boleto `em_registro` ou `recusado` → `422 acao_indisponivel`, "A ação só pode ser feita em boletos em aberto." (mesma mensagem de CB-30), sem baixa, sem pendência e sem crédito; simular é pedido de quem usa o portal sobre um boleto que ainda não pode ser pago, não é dinheiro que chegou. Boleto já pago: devolve o boleto como está, `200`, sem pendência (compatível com o `compensar` de hoje, que é idempotente pelo estado). Só em `CORE_AMBIENTE=demo`.

**Conciliação**

- **CB-49.** Tarefa diária (dia útil, 07h no fuso do parceiro) compara: boletos `aberto` × baixas efetivas recebidas; `pago` × operação `compensacao_boleto` com o mesmo valor; e, quando houver Núclea, a lista dela (A-17). Toda diferença vira `cobranca_pendencia` `conciliacao` (RC-35). Com a registradora simulada, a tarefa roda e confere só o lado interno (pago com operação, operação com boleto); com o mock, também a lista de `listarConhecidos(periodo)` (4.6, resposta A; M9).
- **CB-49a.** (ajuste T-C2, A-11) **Uma pendência aberta por diferença.** A tarefa abre a pendência com `chave_aberta` = `<boleto|operacao>:<id>:<natureza>` (3.13) e `ON CONFLICT DO NOTHING`: rodar de novo com a mesma diferença ainda aberta não abre outra (QA-CC15-5). Naturezas propostas (nome final no contrato COB-K2): `aberto_com_baixa` (boleto `aberto` com baixa efetiva recebida ou listada pela registradora), `pago_sem_operacao`, `operacao_sem_boleto`, `valor_diferente` (pago e operação com valores diferentes). A trava consultiva da tarefa (6.1) continua: uma instância por vez; o índice único é a rede de segurança.

**Links de pagamento**

- **CB-55.** Criar link: validade `>= hoje` (`422 validade_invalida`); meios sem repetição (contrato); `cartao` recusado com `422 meio_indisponivel` (A-20, D7-12); `pix` recusado até o SDD-05 existir; cedente padrão = o cedente ativo mais antigo da conta. Id aleatório (3.12); `url = https://{host}/{id}` (D7-13).
- **CB-56.** Gerar cobrança pelo link (rota pública), com o link travado: o link tem de estar `ativo` e não expirado (`422 link_indisponivel`, "Este link não aceita mais pagamentos."); o meio tem de estar nos meios do link (`422 meio_indisponivel`). Valor = o do link; se o link é aberto, `valorCentavos` do pedido é obrigatório e entre 100 e 9.999.999.999 (`422 valor_invalido`).
- **CB-57.** Meio `boleto`: emite **um boleto simples** pela mesma função `emitir` (CB-05 a CB-13), com o cedente do link, `pagador` do pedido (fotografia; **nunca salvo** como pagador da conta, RC-43), descrição do link, vencimento = a validade do link se for dia útil, senão o dia útil anterior, e nunca antes de hoje (se não houver, `422 vencimento_invalido`); encargos zerados (D7-11); `link_id` preenchido; `emitido_por = publico:<linkId>`.
- **CB-58.** Situação do link na leitura: `desativado` e `pago` são gravadas; `expirado` = `ativo` e hoje > `validade`. O link fica `pago` quando **um** boleto (ou Pix) dele é liquidado; nesse mesmo commit, os outros boletos abertos do link recebem baixa operacional (instrução `cancelar` com ator `sistema`) e as outras cobranças Pix são canceladas pelo SDD-05 (RC-42). Pagamento de outro boleto do mesmo link que chegue depois: CB-44.
- **CB-59.** Desativar: só `ativo` (ou expirado); `pago` ou já desativado: devolve o link como está (`200`, idempotente pelo estado). Desativar **não** cancela boletos já gerados (o pagador pode estar com um em mãos); D7-11.
- **CB-60.** A rota pública devolve `404 link_inexistente` igual para link que não existe, de outro parceiro ou desativado (não revela). Link pago ou expirado aparece com a situação (o pagador precisa saber que já foi pago).

**Isolamento e dados**

- **CB-61.** Toda consulta passa por `repositorio.doParceiro(id)` e filtra a conta da sessão (R-17). Boleto, pagador, cedente e link de outra conta: `404` igual ao de id inventado (RN-05).
- **CB-62.** CPF/CNPJ do pagador fica **só** em `pagador_versao`, `boleto.pagador` e na linha do boleto para a registradora. Nunca em `trilha`, `operacao.pedido`, `idempotencia.resposta` (que guarda o boleto com documento mascarado `***.456.789-**`), log técnico ou `boleto_evento.dados` (R-15).

---

## 6. Concorrência e idempotência

### 6.1 Travas

**Ordem global** dentro de uma transação, para não haver impasse: contas (por id, inclusive internas; SDD-00 6.1) → cedentes (por id) → boletos (por id) → links (por id). Quem precisa de algo de um nível anterior que ainda não travou **lê sem trava**, trava na ordem e **confere de novo**.

| Operação                          | Trava (na ordem)                                                       | Escopo da idempotência                                         | Observação                                                                                                                             |
| --------------------------------- | ---------------------------------------------------------------------- | -------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Emitir                            | cedentes do pedido                                                     | `cobranca.boletos.emitir`                                      | sem trava de conta: não move dinheiro e não tarifa (a tarifa é no aceite, CB-16)                                                       |
| Aceite do registro (registrador)  | a conta do boleto → o boleto                                           | não usa HTTP; a situação do `registro_envio`                   | `registrarUso` precisa da conta travada (SDD-03 C-17)                                                                                  |
| Instrução (aplicar ou enfileirar) | cedente de destino (trocar) → boletos                                  | `cobranca.instrucoes.criar`                                    | o índice único parcial é a rede de segurança de CB-34                                                                                  |
| Decisão da aprovação              | a do SDD-04 + boletos                                                  | a do SDD-04                                                    | confere de novo (CB-35)                                                                                                                |
| Liquidação                        | conta do boleto e `interna:{p}:cobranca` → boleto → link (se houver)   | UQ de `baixa_boleto`; na simulação, `cobranca.boletos.simular` | lê o boleto sem trava para achar a conta, trava na ordem e confere a situação de novo                                                  |
| Gerar cobrança pelo link          | cedente do link → link                                                 | `cobranca.publico.link`                                        | duas gerações simultâneas no mesmo link: serializadas pelo link                                                                        |
| Criar e desativar link            | link (desativar)                                                       | `cobranca.links.criar`, `.desativar`                           |                                                                                                                                        |
| Salvar pagador, grupos            | nenhuma; PK das versões                                                | `cobranca.pagadores.salvar`, `.grupos.*`                       | duas edições do mesmo pagador ao mesmo tempo: a segunda falha na PK (`pagador_id`, `versao`) e o core repete uma vez com a versão nova |
| Registrador e conciliação         | `pg_try_advisory_lock` (uma instância de cada por vez) + `SKIP LOCKED` | —                                                              | como o cobrador de tarifas (SDD-03)                                                                                                    |

`lock_timeout` 2 s, repetição em impasse e `503 tente_novamente` seguem o SDD-00 6.1.

**A interna de cobrança como gargalo:** toda liquidação do parceiro trava `interna:{p}:cobranca`. Com a registradora simulada o volume é baixo. Quando a Núclea entrar e o arquivo de baixas trouxer milhares por dia, o leitor processa em lote ordenado por conta, uma transação por conta, e a interna é travada por um processo só (como o cobrador de tarifas). Como reverter: nada a reverter; é o desenho do leitor (D7-01).

### 6.2 Idempotência

Segue o SDD-00 6.2 (chave, resumo canônico com o ator, resposta guardada, erro de negócio guardado). Particularidades:

- **Emitir:** `solicitacaoId` (RC-13) ou `Idempotency-Key`. Repetir devolve **os mesmos boletos** (mesmos ids e nossos números), com `Idempotent-Replayed: true`, mesmo que o registro tenha terminado depois: a resposta guardada é a do momento da emissão, e o BFF relê `GET /boletos/{id}` se precisar do estado novo.
- **Instruções:** o `solicitacaoId` de hoje (`instrucao.solicitacaoId`) é a chave. Repetir uma instrução que foi para aprovação devolve o mesmo `202` com o mesmo `aprovacaoId`.
- **Rota pública:** o navegador do pagador gera a chave ao clicar em "Gerar boleto"; o ator do resumo é `publico:<linkId>` mais o IP (`X-Ip-Origem`), para dois pagadores diferentes com a mesma chave receberem `409 chave_em_uso`.
- **Baixas:** a UQ de `baixa_boleto` substitui a tabela de idempotência (não há HTTP no leitor de arquivo).

---

## 7. Erros

Formato `erroCoreSchema` (SDD-00 7.1). Códigos já existentes (`entrada_invalida`, `chave_em_uso`, `sem_permissao`, `produto_indisponivel`, `conta_indisponivel`, `valor_acima_do_limite`, `saldo_invalido`, `tente_novamente`, `boleto_inexistente`, `boleto_cancelado`, `nao_encontrado`) valem como no SDD-00. Novos:

| HTTP | `erro`                  | Mensagem                                                                   | Quando                                                                                                  | O BFF traduz para    |
| ---- | ----------------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | -------------------- |
| 400  | `entrada_invalida`      | Confira os dados enviados.                                                 | também retaguarda sem `X-Motivo` (D7 do mapa; no lugar de `motivo_obrigatorio`, que a cobrança não usa) | —                    |
| 404  | `cedente_inexistente`   | Cedente não encontrado.                                                    | CB-01, CB-31                                                                                            | `404 nao-encontrado` |
| 404  | `pagador_inexistente`   | Pagador não encontrado.                                                    | CB-09                                                                                                   | `404 nao-encontrado` |
| 404  | `grupo_inexistente`     | Grupo não encontrado.                                                      | 4.2                                                                                                     | `404 nao-encontrado` |
| 404  | `link_inexistente`      | Link não encontrado.                                                       | CB-60                                                                                                   | `404 nao-encontrado` |
| 404  | `pendencia_inexistente` | Pendência não encontrada.                                                  | 4.4                                                                                                     | —                    |
| 409  | `grupo_existente`       | Já existe um grupo com esse nome.                                          | 3.4                                                                                                     | `409 validacao`      |
| 409  | `instrucao_pendente`    | Este boleto já tem uma instrução aguardando aprovação.                     | CB-34                                                                                                   | `409 validacao`      |
| 409  | `codigo_cedente_em_uso` | Código de cedente já usado neste parceiro.                                 | 3.1                                                                                                     | —                    |
| 409  | `pendencia_resolvida`   | Esta pendência já foi resolvida.                                           | 4.4                                                                                                     | —                    |
| 422  | `vencimento_invalido`   | Escolha um vencimento a partir de hoje. (proposta; RC-41 com o PO)         | CB-07, CB-57 (dia não útil não é mais erro: CB-06)                                                      | `422 validacao`      |
| 422  | `desconto_invalido`     | Informe uma data de desconto até o vencimento.                             | CB-08                                                                                                   | `422 validacao`      |
| 422  | `cedente_inativo`       | Este cedente não está ativo.                                               | CB-01, CB-31                                                                                            | `422 validacao`      |
| 422  | `serie_invalida`        | Confira as parcelas: cada uma precisa de um vencimento diferente.          | CB-10                                                                                                   | `422 validacao`      |
| 422  | `nosso_numero_esgotado` | Não foi possível emitir neste cedente. Fale com o banco.                   | CB-02                                                                                                   | `422 validacao`      |
| 422  | `acao_indisponivel`     | A ação só pode ser feita em boletos em aberto.                             | CB-30, CB-31, CB-48                                                                                     | `422 validacao`      |
| 422  | `prorrogacao_invalida`  | Escolha uma data após o vencimento atual e a partir de hoje.               | CB-31                                                                                                   | `422 validacao`      |
| 422  | `abatimento_invalido`   | O abatimento deve deixar um saldo de pelo menos R$ 1,00 no boleto vencido. | CB-31                                                                                                   | `422 validacao`      |
| 422  | `protesto_antecipado`   | O protesto está disponível após {N} dias de atraso.                        | CB-31                                                                                                   | `422 validacao`      |
| 422  | `negativacao_invalida`  | Selecione um boleto vencido que ainda não foi negativado.                  | CB-31                                                                                                   | `422 validacao`      |
| 422  | `validade_invalida`     | Escolha uma validade a partir de hoje.                                     | CB-55                                                                                                   | `422 validacao`      |
| 422  | `meio_indisponivel`     | Este meio de pagamento não está disponível.                                | CB-55, CB-56                                                                                            | `422 validacao`      |
| 422  | `link_indisponivel`     | Este link não aceita mais pagamentos.                                      | CB-56                                                                                                   | `422 validacao`      |
| 422  | `valor_invalido`        | Informe um valor entre R$ 1,00 e R$ 99.999.999,99.                         | CB-56                                                                                                   | `422 validacao`      |

`detalhes` (só em 400 pelo SDD-00 7.1) passa a valer **também** em `422` de lote (CB-32), com `campo: 'ids[n]'` e `problema` = o código, para o IB mostrar qual boleto travou. Nunca ecoa valor recebido. Recusa de registro **não é erro HTTP**: o boleto volta com `situacao = 'recusado'` e `motivoRecusa` (CB-17).

---

## 8. Auditoria e log

### 8.1 Ações novas na trilha (`core.trilha`, SDD-00 9.2)

| `acao`                                        | Quando                                                                     | `alvo`              | `antes` / `depois` (sem dado pessoal)                     |
| --------------------------------------------- | -------------------------------------------------------------------------- | ------------------- | --------------------------------------------------------- |
| `cobranca.boleto.emitir`                      | cada pedido de emissão (uma linha por pedido)                              | `serie` ou `boleto` | ids, quantidade, soma em centavos, cedente                |
| `cobranca.boleto.registrar`                   | aceite ou recusa do registro (ator `sistema`)                              | `boleto`            | situação, código da registradora                          |
| `cobranca.instrucao.solicitar`                | instrução aplicada na hora ou enviada para aprovação                       | `instrucao`         | tipo, parâmetros, ids, situação                           |
| `cobranca.instrucao.decidir`                  | aprovação ou reprovação (ator = quem decidiu)                              | `instrucao`         | situação final, itens que falharam                        |
| `cobranca.boleto.liquidar`                    | toda baixa efetiva recebida (junto com `operacao.efetivar` quando credita) | `boleto` ou `baixa` | resultado, valores pago e esperado                        |
| `cobranca.boleto.baixar`                      | baixa operacional                                                          | `boleto`            | origem                                                    |
| `cobranca.boleto.enviar`                      | envio por e-mail                                                           | `boleto`            | —                                                         |
| `cobranca.pagador.salvar`                     | criar ou nova versão de pagador                                            | `pagador`           | campos que mudaram, com documento e e-mail **mascarados** |
| `cobranca.grupo.criar`, `.atribuir`           | grupos                                                                     | `grupo`             | nome, ids                                                 |
| `cobranca.link.criar`, `.desativar`, `.pagar` | ciclo do link                                                              | `link`              | situação, valor                                           |
| `cobranca.link.gerar_cobranca`                | rota pública (ator `publico:<linkId>`, com `ip`)                           | `link_cobranca`     | meio, valor (sem dados do pagador)                        |
| `cobranca.cedente.criar`, `.situacao`         | retaguarda, com motivo                                                     | `cedente`           | nome, código, situação                                    |
| `cobranca.pendencia.abrir`, `.resolver`       | conciliação e retaguarda                                                   | `pendencia`         | tipo, valores; resolução e operação                       |

`operacao.recusar` (SDD-00) vale para os `409` e `422` guardados na idempotência. `acesso_dado_cliente` vale para toda leitura da retaguarda. `seguranca.recusa` vale para os `403` da seção 2 (RN-39; E14, critério d e g).

### 8.2 Histórico do boleto (`boleto_evento`) e textos

O histórico do contrato é lido de `boleto_evento` e mostra a `descricao`. Textos (os de hoje, onde já existem):

| `tipo`                 | `descricao`                                          |
| ---------------------- | ---------------------------------------------------- |
| `emitido`              | Emitido                                              |
| `registrado`           | Registrado                                           |
| `registro_recusado`    | Registro recusado: {motivo}                          |
| `enviado`              | Enviado                                              |
| `vencimento_alterado`  | Vencimento alterado                                  |
| `abatimento`           | Abatimento concedido                                 |
| `protestado`           | Protestado                                           |
| `negativado`           | Negativado                                           |
| `cedente_alterado`     | Cedente alterado                                     |
| `cancelado`            | Baixado e cancelado                                  |
| `pago`                 | Pago                                                 |
| `instrucao_pendente`   | {Rótulo} enviado para aprovação                      |
| `instrucao_reprovada`  | {Rótulo} reprovado                                   |
| `instrucao_falhou`     | Instrução aprovada. Boleto indisponível para a ação. |
| `pagamento_divergente` | Pago com valor diferente do esperado                 |

### 8.3 Log técnico (acrescenta ao SDD-00 9.4)

- Uma linha por chamada à registradora: `pedido`, `situacao`, `ms`, `codigo_resposta`, `boleto` (id), **sem** documento, nome, linha digitável ou valor.
- Nível `aviso` para registradora indisponível; `erro` para pendência aberta pela conciliação e para registro sem resposta há 24 h.
- Rota pública: `rota` sem o id do link (`/core/v1/publico/links/:id`).

---

## 9. Casos de teste

Formato **Dado / Quando / Então**. "[PG]" = exige Postgres; os outros rodam também no repositório em arquivo. A suíte é a mesma para as duas implementações (SDD-00 11).

**Leitura na fase 1 (ajuste T-C2):** onde o caso fala em Operador, permissão parcial ou sessão (TC-01 a TC-03, TC-35 a TC-39, TC-48, TC-72), roda-se com o Master vinculado e a parte de permissão espera as permissões detalhadas (A-1); onde fala em tarifa (TC-01, TC-24, TC-49), a parte da tarifa espera o tarifário (A-9); TC-05, TC-43 e TC-70 já estão com o texto novo. Testes de Postgres só com `CORE_TESTE_DATABASE_URL`.

### Emissão

- **TC-01.** **Dado** um Operador só com `cobranca.emissao.incluir`, **quando** emite um boleto simples válido de R$ 1.250,00 (`125000`) com vencimento em dia útil futuro, **então** `201`, um boleto com nosso número de 10 dígitos, linha de 47 e código de 44 dígitos, `situacao = 'aberto'`, `status = 'a-vencer'`, evento `emitido` e `registrado`, e uma tarifa `boleto-emitido` em `core.tarifa`.
- **TC-02.** **Dado** o mesmo Operador, **quando** chama `GET /boletos` ou `GET /boletos/{id}`, **então** `403 sem_permissao` e trilha `seguranca.recusa` (RN-37).
- **TC-03.** **Dado** um Operador só com `cobranca.gestao.visualizar`, **quando** tenta emitir, **então** `403` e nada gravado, nem nosso número (E14, critério d).
- **TC-04.** **Dado** `valorCentavos: 99` ou `9999999999 + 1`, **quando** emite, **então** `400 entrada_invalida`. **Dado** `100` e `9999999999`, **então** `201` (bordas de RC-06).
- **TC-05.** (ajuste T-C2, CB-06) **Dado** vencimento num sábado, ou em 25/12/2027 (feriado nacional na tabela), **quando** emite, **então** `201`, o boleto guarda o vencimento informado e `vencimentoEfetivo` é o próximo dia útil; **e quando** é lido ou pago nesse dia útil, **então** `status = 'a-vencer'` até lá e o valor a pagar não tem multa nem juros. **Dado** uma data que só é feriado local, **então** é tratada como dia útil.
- **TC-06.** **Dado** vencimento ontem, **quando** emite, **então** `422 vencimento_invalido`. **Dado** vencimento hoje (dia útil), **então** `201`.
- **TC-07.** **Dado** `descontoPb: 500` sem `descontoAte`, ou com `descontoAte` depois do vencimento, **quando** emite, **então** `422 desconto_invalido` (ou `400` se o schema recusar antes) com a mensagem de RC-41. **Dado** `descontoAte` igual ao vencimento, **então** `201`.
- **TC-08.** **Dado** pagador novo com CNPJ de DV errado, **quando** emite, **então** `400 entrada_invalida` com `detalhes[0].campo = 'pagador.dados.documento'`, sem ecoar o número.
- **TC-09.** **Dado** um parcelado de 3 boletos com vencimentos 10/04, 10/02 e 10/03/2027, **quando** emite, **então** `201`, três boletos da mesma série, parcelas 1, 2, 3 na ordem dos vencimentos, nossos números consecutivos.
- **TC-10.** **Dado** um parcelado com dois vencimentos iguais, ou um simples com 2 boletos, **quando** emite, **então** `422 serie_invalida` e nenhum nosso número consumido.
- **TC-11.** **Dado** 121 boletos, **quando** emite, **então** `400 entrada_invalida`. **Dado** 120, **então** `201` com 120.
- **TC-12.** **Dado** um pedido de 5 boletos em que o 4º tem cedente inativo, **quando** emite, **então** `422 cedente_inativo` e **nenhum** dos 5 gravado (CB-11); `ultimo_nosso_numero` igual a antes.
- **TC-13.** **Dado** `pagador: { tipo: 'novo', salvar: true }`, **quando** emite, **então** o pagador aparece em `GET /pagadores`; com `salvar: false`, não aparece, mas o boleto mostra os dados.
- **TC-14.** **Dado** um pagador cadastrado que muda de e-mail depois da emissão, **quando** leio o boleto, **então** o e-mail no boleto é o antigo (fotografia, CB-09).
- **TC-15.** **Dado** o produto `cobranca` fora de `produtos` do parceiro, **quando** emite, **então** `403 produto_indisponivel`.
- **TC-16.** **Dado** a conta bloqueada (SDD-03), **quando** emite, **então** `422 conta_indisponivel`.
- **TC-17.** **Dado** um cedente de outra conta do mesmo parceiro, ou de outro parceiro, **quando** emite com ele, **então** `404 cedente_inexistente`, com corpo igual ao de id inventado.

### Nosso número, linha e código

- **TC-18.** **Dado** um boleto cancelado com nosso número 0000000007, **quando** emite outro no mesmo cedente, **então** recebe 0000000008 (RC-09).
- **TC-19.** [PG] **Dado** 50 emissões simultâneas no mesmo cedente, **quando** terminam, **então** 50 nossos números distintos e consecutivos, sem buraco, e `ultimo_nosso_numero` = 50.
- **TC-20.** **Dado** cedente com `ultimo_nosso_numero = 9999999999`, **quando** emite, **então** `422 nosso_numero_esgotado`.
- **TC-21.** **Dado** os mesmos dados de um boleto do IB simulado (cedente 1, nosso número, vencimento, valor), **quando** o core gera linha e código, **então** são iguais aos de `gerarCodigoBoleto` (teste de paridade, CB-03); e o DV do código confere em módulo 11 e os DVs dos campos em módulo 10.
- **TC-22.** **Dado** vencimentos 21/02/2025, 22/02/2025 e 15/01/2027, **quando** calcula o fator, **então** `9999`, `1000` e `1000 + dias desde 22/02/2025` (CB-04).

### Registro

- **TC-23.** **Dado** a registradora simulada configurada para recusar o documento X com o motivo "Pagador com cadastro irregular.", **quando** emite para X, **então** `201` com `situacao = 'recusado'`, `status = 'recusado'`, `motivoRecusa` preenchido, **sem** tarifa, e o boleto não aparece na lista padrão nem em `contagens.todos`.
- **TC-24.** **Dado** a registradora indisponível, **quando** emite, **então** `201` com `status = 'em-registro'`; **e quando** a registradora volta e o registrador roda, **então** o boleto vira `aberto` e a tarifa é gravada uma vez só.
- **TC-25.** **Dado** um boleto `em_registro` ou `recusado`, **quando** pede qualquer instrução ou simula pagamento (`/simulacao-pagamento` ou `/admin/.../compensar`), **então** `422 acao_indisponivel`, sem baixa, sem pendência e sem crédito (CB-30, CB-48). **Dado** o mesmo boleto e uma baixa vinda da registradora, **quando** chega, **então** não credita e abre pendência `baixa_sem_boleto` (CB-45).
- **TC-26.** [PG] **Dado** dois registradores rodando, **quando** processam a mesma fila, **então** cada envio é processado uma vez (trava consultiva e `SKIP LOCKED`).
- **TC-27.** **Dado** um envio pendente há 24 h, **quando** o registrador roda, **então** há uma pendência `registro_sem_resposta` (uma só, mesmo rodando de novo).

### Encargos e status

- **TC-28.** **Dado** o exemplo do PO (CB-20), **quando** calcula em 08/01, 09/01, 15/01 e 25/01/2027, **então** `95000`, `100000`, `100000` e `102333`.
- **TC-29.** **Dado** V = `12345`, multa 200 pb, juros 100 pb, 1 dia de atraso, **quando** calcula, **então** multa `247` (246,9) e juros `4` (4,115), total `12596`; cada encargo arredondado sozinho (V3).
- **TC-30.** **Dado** um encargo com fração exatamente ,5 de centavo, **quando** arredonda, **então** segue metade para o par (SDD-00 T-06).
- **TC-31.** **Dado** vencimento numa sexta que depois virou feriado (linha incluída em `core.feriado`), **quando** paga na segunda, **então** sem encargos e `status` não era `vencido` no fim de semana (CB-20, CB-24).
- **TC-32.** **Dado** um boleto aberto vencido ontem, **quando** lido hoje, **então** `status = 'vencido'`; **dado** que foi protestado, **então** `status = 'protestado'` e `protestado = true`.
- **TC-33.** **Dado** às 23h30 de 15/01 em São Paulo um boleto que vence em 15/01, **quando** lido, **então** `a-vencer`; às 00h10 de 16/01, `vencido` (data contábil do fuso, SDD-00 R-13).

### Instruções

- **TC-34.** **Dado** um Master com alçada 1.000.000 e dois boletos somando 500.000, **quando** prorroga, **então** `200`, nova versão de registro com o mesmo nosso número e linha nova, evento "Vencimento alterado".
- **TC-35.** **Dado** um Operador com `GI`, **quando** pede protesto de um boleto, **então** `202` com `aprovacaoId`, item na fila do SDD-04 com `area = 'cobranca.gestao'`, evento `instrucao_pendente`, e o boleto **não** muda.
- **TC-36.** **Dado** a instrução do TC-35 pendente, **quando** outro pedido de instrução chega para o mesmo boleto, **então** `409 instrucao_pendente`.
- **TC-37.** **Dado** a instrução do TC-35, **quando** um aprovador com `GA` e alçada aprova, **então** o boleto fica protestado; **quando** reprova, **então** nada muda e há evento "Protesto reprovado".
- **TC-38.** **Dado** a instrução do TC-35 e o boleto pago antes da aprovação, **quando** aprova, **então** a instrução fica `falhou`, o boleto continua pago e há o evento "Instrução aprovada. Boleto indisponível para a ação.".
- **TC-39.** **Dado** quem pediu a instrução, **quando** tenta aprová-la, **então** recusado pelo SDD-04 (RN-38).
- **TC-40.** **Dado** um lote de 3 boletos para protestar em que um tem só 4 dias de atraso, **quando** pede, **então** `422 protesto_antecipado` com `detalhes[0].campo = 'ids[1]'`, e nenhum dos três muda (CB-32).
- **TC-41.** **Dado** `diasParaProtesto = 5`, **quando** protesta com exatamente 5 dias de atraso, **então** aceita; com 4, recusa.
- **TC-42.** **Dado** um boleto vencido de `10000`, **quando** abate `9900`, **então** aceita (`V = 100`), `negociado = true`; **quando** abate `9901`, **então** `422 abatimento_invalido`. **Dado** um boleto a vencer, **quando** abate, **então** `422 abatimento_invalido` (V2).
- **TC-43.** (ajuste T-C2) **Dado** prorrogação para data anterior ao vencimento atual, **quando** pede, **então** `422 prorrogacao_invalida`. **Dado** prorrogação para um sábado posterior ao vencimento atual, **então** aceita, com `vencimentoEfetivo` na segunda seguinte (CB-06).
- **TC-44.** **Dado** um boleto pago, **quando** pede cancelar, **então** `422 acao_indisponivel`. **Dado** um aberto, **quando** cancela, **então** `cancelado`, baixa operacional gravada, envio `baixar`, e o nosso número não volta a ser usado.
- **TC-45.** **Dado** troca de cedente de 1 para 2 (mesma conta), **quando** aplicada, **então** nosso número novo no cedente 2, linha nova, o número antigo continua em `nosso_numero` e um pagamento pela linha antiga ainda liquida o boleto (CB-47).
- **TC-46.** **Dado** troca para um cedente de outra conta, **quando** pede, **então** `404 cedente_inexistente`. **Dado** boleto protestado, **então** `422 acao_indisponivel`.
- **TC-47.** **Dado** a mesma instrução repetida com o mesmo `solicitacaoId`, **quando** chega, **então** a mesma resposta (`200` ou `202`), sem segundo evento nem segunda pendência.
- **TC-48.** **Dado** um Operador só com `GV`, **quando** pede qualquer instrução, **então** `403` e nada gravado (E14, critério d).

### Liquidação

- **TC-49.** **Dado** um boleto aberto de `125035` na conta `atlas`, **quando** a retaguarda compensa (demo), **então** `200`, um par de lançamentos (+125035 em `atlas`, −125035 em `interna:demo:cobranca`), `operacao.tipo = 'compensacao_boleto'`, boleto pago, tarifa `boleto-pago` pendente, R-07 e R-08 valem.
- **TC-50.** **Dado** o boleto já pago, **quando** compensa de novo pela simulação, **então** `200` com o boleto igual e nenhum lançamento novo (compatível com hoje).
- **TC-51.** **Dado** o boleto já pago, **quando** chega uma baixa efetiva de outra origem (`id_externo` diferente), **então** nenhum crédito e uma pendência `pagamento_duplicado`.
- **TC-52.** **Dado** a mesma baixa (`origem`, `id_externo`) entregue duas vezes, **quando** processada, **então** um só crédito.
- **TC-53.** **Dado** um boleto vencido 10 dias pago com o valor original (sem encargos), **quando** liquida, **então** credita o valor pago, abre `valor_divergente` com esperado `102333` e pago `100000`, e o histórico mostra "Pago com valor diferente do esperado".
- **TC-54.** **Dado** um boleto cancelado, **quando** chega baixa efetiva, **então** credita, mantém `cancelado` e abre `pago_apos_baixa`.
- **TC-55.** **Dado** uma baixa com código de barras desconhecido, **quando** processada, **então** pendência `baixa_sem_boleto`, nenhum crédito.
- **TC-56.** [PG] **Dado** uma instrução de cancelar e uma baixa efetiva do mesmo boleto ao mesmo tempo, **quando** rodam, **então** a trava do boleto as serializa: ou pago (e o cancelar recusa com `422 acao_indisponivel`), ou cancelado e `pago_apos_baixa`; nunca os dois estados nem crédito duplo.
- **TC-57.** [PG] **Dado** 20 liquidações simultâneas de boletos diferentes da mesma conta, **quando** rodam, **então** todas creditam, sem impasse visível (no máximo `503`), e o saldo bate com a soma.
- **TC-58.** **Dado** `CORE_AMBIENTE` diferente de `demo`, **quando** chama `/simulacao-pagamento` ou `/admin/boletos/{id}/compensar`, **então** `404 nao_encontrado`.

### Links

- **TC-59.** **Dado** um link de R$ 300,00, meios boleto e pix, validade em 10 dias, **quando** o pagador gera boleto pela rota pública, **então** `201`, um boleto simples com `link_id`, vencimento = validade (ou o dia útil anterior), encargos zerados, emitido por `publico:<id>`, e o pagador **não** aparece em `GET /pagadores`.
- **TC-60.** **Dado** o link do TC-59 com dois boletos gerados, **quando** um é liquidado, **então** o link fica `pago`, o outro boleto é cancelado por baixa operacional (ator `sistema`), e uma nova geração responde `422 link_indisponivel`.
- **TC-61.** **Dado** um link expirado ontem, **quando** o pagador abre, **então** `200` com `situacao = 'expirado'`; **quando** gera cobrança, **então** `422 link_indisponivel`.
- **TC-62.** **Dado** um link desativado, ou de outro parceiro, **quando** o pagador abre, **então** `404 link_inexistente`, igual ao de id inventado.
- **TC-63.** **Dado** criar link com meio `cartao`, **quando** chega, **então** `422 meio_indisponivel`. **Dado** meio `pix` antes do SDD-05, **então** também.
- **TC-64.** **Dado** link sem valor, **quando** o pagador gera boleto sem `valorCentavos`, ou com `99`, **então** `422 valor_invalido`; com `150000`, `201`.
- **TC-65.** **Dado** `linkPublicoSchema`, **quando** o pagador abre o link, **então** a resposta não tem conta, documento do cedente nem outros links (teste por chaves do objeto).
- **TC-66.** **Dado** duas gerações simultâneas no mesmo link, **quando** rodam, **então** dois boletos com nossos números diferentes; **dado** a mesma chave e o mesmo IP, **então** um boleto só.

### Isolamento, dados e auditoria

- **TC-67.** **Dado** dois parceiros com semente, **quando** cada rota desta seção é chamada com ids do outro parceiro, **então** `404` com corpo idêntico ao de id inventado (ADR-001, R1).
- **TC-68.** **Dado** a trilha, `operacao.pedido`, `idempotencia.resposta`, `boleto_evento.dados` e o log técnico depois da suíte, **quando** procurados pelos CPFs e CNPJs dos pagadores, **então** não aparecem em claro (CB-62).
- **TC-69.** **Dado** uma emissão, **quando** o `INSERT` da trilha falha (simulado), **então** nada da emissão fica gravado (R-16).
- **TC-70.** **Dado** a retaguarda lendo `/admin/boletos` sem `X-Motivo`, **quando** chega, **então** `400 entrada_invalida` (D7; ajuste T-C2); com motivo, `200` e trilha `acesso_dado_cliente`.
- **TC-71.** [PG] **Dado** o papel `core_app`, **quando** tenta `UPDATE core.boleto SET valor_original_centavos`, `UPDATE core.boleto_registro` ou `DELETE` em qualquer tabela desta seção, **então** `permission denied`.
- **TC-72.** **Dado** um Operador só com `E` que emitiu o boleto B nesta sessão, **quando** pede o envio por e-mail de B, **então** `200`; de um boleto emitido por outra pessoa, ou por ele em outra sessão, **então** `403`.

### Contrato e migração

- **TC-73.** **Dado** os testes atuais de `apps/core/src/servidor.test.ts` sobre boletos, **quando** rodam depois da etapa CB2, **então** passam sem mudar asserção (lista por status e `compensar` idempotente).
- **TC-74.** **Dado** cada rota desta seção, **quando** chamada com um pedido válido de exemplo, **então** a resposta passa no schema declarado em `rotasCoreV1` (SDD-00 T-52).
- **TC-75.** **Dado** o `core.json` de hoje com os 4 boletos da semente, **quando** o importador roda duas vezes, **então** 4 boletos no Postgres, com os mesmos ids, nossos números e situação mapeada (10.1), sem duplicar.

### Ajuste T-C2

- **TC-76.** **Dado** uma diferença de conciliação aberta (boleto `aberto` com baixa listada pela registradora), **quando** a tarefa roda de novo, **então** nenhuma pendência nova; **quando** a pendência é resolvida e a diferença continua, **então** a próxima rodada abre uma nova (CB-49a). [PG] **Dado** duas gravações da mesma chave ao mesmo tempo, **então** uma só linha (índice único de 3.13).
- **TC-77.** **Dado** o `X-Ator` de um Master vinculado a outra conta, ou de um vínculo inexistente, **quando** chama qualquer rota do IB desta seção, **então** `404 conta_inexistente`, com corpo igual ao de conta inventada (fase 1, A-1).
- **TC-78.** **Dado** `CORE_AMBIENTE` diferente de `demo` e `teste` e `CORE_REGISTRADORA` apontando para o mock, **quando** o Core sobe, **então** recusa subir (4.6, resposta C; QA-M-14).

---

## 10. Migração do que o core simulado já faz

### 10.1 O que existe hoje e para onde vai

| Hoje                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | Vai para                                                                                                                                                                                                                                                                                          |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/core`: `boletoCoreSchema` com `status` `aberto/compensado/cancelado`, 4 boletos na semente sem cedente, pagador só nome                                                                                                                                                                                                                                                                                                                                                               | `core.boleto` com cedente "Faturamento principal" (código 1) por conta na semente; `compensado` ↔ `pago`; `aberto` ↔ `aberto`; `cancelado` ↔ `cancelado`. A rota `/admin/boletos` continua devolvendo o `status` antigo (mapa)                                                                    |
| `apps/core`: nosso número `000101-2` (com hífen)                                                                                                                                                                                                                                                                                                                                                                                                                                            | a semente nova usa 10 dígitos; o importador guarda o antigo em `boleto_evento.dados.nossoNumeroAntigo` e gera um novo (D7-16)                                                                                                                                                                     |
| `apps/core`: `compensar` (`efeitoCompensar`, `efeitos.ts`) **já** lança em partidas dobradas: crédito na conta, débito em `interna:{parceiro}:cobranca`, canal `Cobrança`, tipo "Boleto compensado", descrição "Boleto <nosso número>", operação `compensacao_boleto`, trilha `operacao.efetivar`; repetir devolve o boleto sem lançar; `estornar` aceita a operação (`razao.ts`). Credita o valor **esperado** (corrigido no ajuste T-C2, A-5: o texto anterior dizia "sem contrapartida") | `receberBaixa` (CB-40) com o mesmo desenho de lançamento, mais: idempotência por (parceiro, origem, id externo) em `baixa_boleto`, crédito do **valor pago** (CB-42), versão vigente (CB-47) e transação única. Sem tarifa nas ondas 1 e 2 (D6). Convergência da rota antiga: item COB-F5 do mapa |
| `apps/ib` simulado (`servicos/simulado/cobranca.ts`, `linksPagamento.ts`): estado no navegador, cálculo em reais, instruções com `aprovacoesSimulado`                                                                                                                                                                                                                                                                                                                                       | o IB passa a usar o BFF (`ib-usa-bff`); as regras de hoje viram CB-30 a CB-35 com as mesmas mensagens                                                                                                                                                                                             |
| `apps/ib`: `calcularValorBoleto` arredonda o percentual somado                                                                                                                                                                                                                                                                                                                                                                                                                              | CB-20 (cada encargo); o IB deixa de calcular e mostra `valorAtualCentavos`                                                                                                                                                                                                                        |
| `apps/ib`: `gerarCodigoBoleto`                                                                                                                                                                                                                                                                                                                                                                                                                                                              | portado para o core com teste de paridade (TC-21); o IB deixa de gerar                                                                                                                                                                                                                            |
| `apps/ib`: links com `https://pagar.exemplo/{id}`                                                                                                                                                                                                                                                                                                                                                                                                                                           | `hostLinks` da configuração (D7-13)                                                                                                                                                                                                                                                               |
| `apps/bff`: não tem rotas de cobrança                                                                                                                                                                                                                                                                                                                                                                                                                                                       | rotas do SDD-B1 que convertem reais ↔ centavos e percentual ↔ pontos-base, e escolhem a rota pelo tipo de ação                                                                                                                                                                                    |

### 10.2 Etapas

Cada etapa é um cartão, entra sozinha na `develop` com `npm run check` verde e **não muda nada que o IB veja**, salvo onde dito. Dependem de F0 a F2 do SDD-00, das tabelas do SDD-03 (tarifa) e da sessão do SDD-01.

**Ajuste T-C2 (A-2, A-3, A-4, A-9).** As etapas CB0 a CB3 são feitas pelos itens do mapa P196 (seção 4.4), na ordem dele e com os donos dele: CB0 = COB-K1 e COB-K2 (contratos, um por vez na fila de contratos); CB1 a CB3 = COB-BASE e as frentes C a H, já com o Postgres de cada frente (não há uma etapa final só de Postgres); a convergência das rotas antigas é o COB-F5. O código mora em `apps/core/src/cobranca/` (mapa 4.1): roteador próprio, `RepositorioCobranca` em arquivo e em Postgres, uma pasta por frente; `servidor.ts`, `repositorio*.ts`, `estado.ts` e `semente.ts` só pelo COB-BASE e pelo COB-F5, na fila única do orquestrador. A dependência da sessão (SDD-01) e das tabelas de tarifa (SDD-03) **não** vale nas ondas 1 e 2: a fase 1 usa o Master vinculado (A-1) e não tarifa (A-9). **CB4 (BFF) e CB5 (front) só depois da T-S1** (confirmação, A-2). Migrações: as quatro de 3 (A-3), no lugar de `0007_cobranca.sql`.

| Etapa   | O quê                                                                                                                                                                                                                                                                     | Quem      | Pronto quando                                                                                       |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | --------------------------------------------------------------------------------------------------- |
| **CB0** | Contratos de 4.5 (`core-cobranca.ts`), entradas em `rotasCoreV1`, mudanças compatíveis em `core-boletos.ts`, `linksPagamento.ts` e `resultadoAcaoSchema`; OpenAPI gerado                                                                                                  | arquiteto | testes do pacote verdes; IB e BFF sem mudança                                                       |
| **CB1** | Core em arquivo: cedente, nosso número, linha e código (com paridade), emissão, registradora simulada, encargos, status derivado, consultas                                                                                                                               | backend   | TC-01 a TC-33 (sem [PG]) verdes; testes atuais do core verdes                                       |
| **CB2** | Instruções (com o gancho do SDD-04; até ele existir, uma fila mínima em memória atrás da mesma interface), liquidação com partidas dobradas, `compensar` novo, pendências, links e rota pública                                                                           | backend   | TC-34 a TC-66 (sem [PG]) e TC-73 verdes                                                             |
| **CB3** | Migrações `0010` a `0013` da cobrança (seção 3; antes `0007_cobranca.sql`, superada) (tabelas, índices, privilégios de 3.16, carga de feriados), `repositorioPostgres` de cobrança, registrador e conciliação com trava consultiva; importador dos boletos de `core.json` | backend   | a mesma suíte roda em arquivo e em Postgres; todos os [PG] verdes; TC-75 verde                      |
| **CB4** | BFF: rotas de cobrança e links do SDD-B1 chamando o core; conversões; `traduzirErro()` com os códigos da seção 7; rota pública do link com limite de taxa                                                                                                                 | backend   | testes do BFF verdes; o IB em modo BFF faz o fluxo de ponta a ponta (emitir, instruir, pagar, link) |
| **CB5** | IB e app: trocar o simulado de cobrança pelo BFF (`ib-usa-bff`); rótulos de `em-registro` e `recusado`; `valorAtualCentavos` no lugar do cálculo local                                                                                                                    | front     | testes de navegador da cobrança verdes; o modo demonstração continua funcionando                    |

**Como voltar atrás:** até CB3, código novo ao lado do antigo. Em CB4/CB5, o IB volta ao simulado pelo mesmo interruptor que o `ib-usa-bff` já usa. Os dados gravados no Postgres ficam lá.

### 10.3 Impacto por projeto

- **front-web e front-mobile:** CB5. Nada antes disso. Mudança visível: dois status novos (`em-registro`, `recusado`) e o valor a pagar vindo do servidor.
- **backend (core e BFF):** CB1 a CB4.
- **retaguarda:** a aba Boletos continua igual (mesma rota, mesmo `status`); ganha cedentes e pendências quando o BFF da retaguarda existir.

---

## 11. Dúvidas em aberto

Nenhuma bloqueia CB0 a CB2. Cada uma traz a recomendação; até o Tide responder, os devs seguem a recomendação.

- **D7-01 [aberto] Registradora real (Núclea).** A-01, A-04, A-05, A-13, A-17, A-19 do PO. **Recomendação:** manter a `registradoraSimulada` em todos os ambientes até o banco ter acesso de participante e o manual; a porta 4.6 já separa o resto do core disso. Quando vier, um SDD próprio define o leitor de arquivos e os códigos.
- **D7-02 [aberto] Pagamento a menor, a maior, duplicado e após baixa** (A-08, RC-36, RC-28). **Recomendação:** creditar o que foi pago quando o boleto está aberto ou cancelado, nunca creditar duplicado, e sempre abrir pendência para a retaguarda decidir a devolução (CB-42 a CB-44). Quem decide: Tide com o banco.
- **D7-03 [aberto] Quem cria cedente e se passa pelo workflow.** O handoff mostra "Código cedente" e "Status cedente" na Gestão de contas, sem dizer o fluxo. **Recomendação:** a Sinergia cria no Onboarding (X2) e em Gestão de contas, sem workflow; a conta nova ganha um cedente com o nome da empresa.
- **D7-04 [decidido, Tide 23/12] Calendário de feriados e vencimento em dia não útil** (A-03; P156 pergunta 4). Só feriados nacionais na `core.feriado`, carregados por migração uma vez por ano; feriado local só avisa, não bloqueia. Vencimento em dia não útil é aceito e pago no próximo dia útil sem encargo (CB-06, CB-20). Continua aberto: a forma do aviso de feriado local (fora do Core; contrato COB-K1 e texto do PO).
- **D7-05 [aberto] Nosso número esgotado.** Dez dígitos dão 10 bilhões por cedente; o formato real depende do convênio (A-04). **Recomendação:** recusar (CB-02) e a retaguarda cria outro cedente.
- **D7-06 [aberto] Troca de cedente e nosso número** (V1, RC-23). **Recomendação:** nosso número novo no cedente de destino (o IB de hoje), porque o campo livre leva o código do cedente e o par (cedente, número) precisa continuar único; confirmar com o banco.
- **D7-07 [aberto] Abatimento em boleto a vencer e o status "negociado"** (V2, RC-22, RC-32). **Recomendação:** manter o comportamento do IB (só vencido, marca negociado) até o PO fechar o fluxo de negociação.
- **D7-08 [aberto] Casas decimais dos percentuais.** O contrato aceita qualquer decimal; o core guarda pontos-base (2 casas). **Recomendação:** `.multipleOf(0.01)` no `encargosBoletoSchema` (4.5) e o BFF recusa mais de 2 casas.
- **D7-09 [aberto] Pagador com documento repetido na conta.** **Recomendação:** permitir (filiais, contatos diferentes) e avisar na tela; o core não impede.
- **D7-10 [aberto] Perfis de cobrança (RC-27, H8.9).** **Recomendação:** próxima versão, com tabela `perfil_cobranca` versionada como o perfil de tarifa; o pedido de emissão continua trazendo os encargos e o BFF preenche com o perfil.
- **D7-11 [aberto] Regras do link não fixadas pelo PO:** link sem valor, encargos do boleto do link, vencimento do boleto gerado, desativar com boleto em aberto. **Recomendação:** as de CB-56 a CB-59 (valor informado pelo pagador; encargos zerados; vencimento = validade; desativar não cancela o que já foi gerado).
- **D7-12 [aberto] Cartão no link** (A-20). **Recomendação:** recusar `cartao` até haver adquirente; dado de cartão nunca passa pelo core (RC-43).
- **D7-13 [aberto] Endereço público do link.** Hoje `pagar.exemplo`. **Recomendação:** subdomínio do parceiro (`pagar.<dominio do parceiro>`), servido pelo mesmo BFF numa rota pública; configurado em `cobranca.hostLinks`.
- **D7-14 [aberto] Cancelamento de protesto, cancelar boleto protestado e aprovação do cancelamento** (RC-25, RC-44, A-21). **Recomendação:** nesta versão, como hoje: cancelar não passa por aprovação e vale também para boleto protestado (CB-31), com evento e trilha. Quando houver cartório de verdade, cancelar boleto protestado passa a exigir antes um "cancelar protesto", instrução própria e sujeita a aprovação (CB-33).
- **D7-15 [aberto] Vencimento no passado e prazo máximo de vencimento.** O PO não fixa. **Recomendação:** recusar vencimento anterior a hoje (CB-07); sem prazo máximo até o banco dizer.
- **D7-16 [aberto] Boletos da semente com nosso número antigo (`000101-2`).** **Recomendação:** dado de demonstração; gerar números novos de 10 dígitos e guardar o antigo no evento (10.1). Alternativa: recomeçar pela semente nova sem importar.
- **D7-17 [aberto] Alçada das instruções** (A-21, RC-44). **Recomendação:** a de CB-33 (Operador sempre aprova; Master acima da alçada), igual ao IB de hoje, numa função única para trocar quando o Tide decidir.
- **D7-18 [aberto] Instruções "conceder desconto" e "alterar encargos"** (V6, RC-22). A RC-22 as lista, mas `acaoBoletoSchema` e o IB simulado não têm essas ações, e cada uma muda o valor do registro (versão nova de registro e envio `alterar`, como prorrogar e abater). **Recomendação:** deixar fora desta versão, para não mudar o contrato de ações nem as telas; quando o Tide liberar, entram como dois tipos novos de instrução com as mesmas regras de CB-30 a CB-35 (só boleto `aberto`, versão de registro nova, aprovação por CB-33) e as validações de encargos de CB-08 e 4.5. Quem decide: Tide com o PO.
- **D7-19 [aberto] Boleto recusado pela registradora: guardar ou "não nascer"** (V7, RC-12). A RC-12 diz que o boleto recusado não nasce; o SDD o guarda com `situacao = 'recusado'` e cria os status `em-registro` e `recusado` no portal, e é isso que quebra quem usa o `statusBoletoSchema` (4.5 e etapa CB5). Motivos: com a Núclea o registro é assíncrono, então o boleto existe antes da resposta; o nosso número já foi gasto e não pode voltar (CB-02); nada é apagado (SDD-00); e o beneficiário precisa ver o motivo (RC-12). **Recomendação:** manter como está, com o recusado fora da lista padrão e das contagens (CB-17), o que atende ao "não nasce" do ponto de vista de quem usa. Alternativa, se o Tide preferir não quebrar o contrato: o core guarda igual, mas o BFF não mostra boletos `recusado` nem `em_registro` e devolve a recusa só na resposta da emissão; o custo é o beneficiário não achar depois o boleto que ficou em registro. Quem decide: Tide. (Mapa P196, CC-05: o Core guarda o recusado; a P156 pergunta 7 só afeta o status do portal, que é do BFF.)
- **D7-20 [decidido em parte, Tide 23/12] Layout CNAB** (P167 pergunta 2). Só CNAB **240** da Febraban; o 400 fica de fora. Continua aberto: a versão do 240 aceita pelo banco (**verificar**), a chave de duplicidade e os limites (P167 pergunta 3) e o envio de arquivo grande (o servidor recusa corpo acima de 16.384 bytes). O SDD de arquivos (A-18) nasce antes do código; até lá CX-01 e CX-02 ficam fora das ondas 1 e 2.
- **D7-21 [respondida pelo arquiteto, 23/12] Pendência de conciliação duplicada** (P156 pergunta 14, P168 pergunta 10, endereçadas ao arquiteto). Uma pendência aberta por (tipo `conciliacao`, boleto ou operação, natureza), com índice único (3.13, CB-49a). Como reverter: tirar o índice e a coluna `chave_aberta`; nenhuma pendência gravada muda.
