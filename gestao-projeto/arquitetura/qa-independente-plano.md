# QA independente · plano de teste e massa fictícia da jornada PJ

**Para:** Tide · **Data:** 22/12/2026 · **Cartão:** P150-ARQ-PLANO-QA-ROTAS-REAIS (reescreve o plano do P143, de 20/12) · **Épico:** CORE-F · **Situação:** plano pronto para execução, com as rotas do contrato publicado (P148), o fluxo B (P137) e a massa semeada (P149).

## 0. Pré-requisitos: o despachante confere antes de disparar o QA

O QA (cartão P144) só é disparado com **todos** os itens marcados. Faltou um: não dispara. O QA não confere esta lista no código; ele só confirma os itens 2, 3 e 4 pelas APIs, no J-00.

| #   | Pré-requisito                                                                                                                                                                                                                                                                                                                                                                                                                    | Como o despachante confere                                                                                                |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| P-1 | **Rotas no contrato.** `rotasCoreV1` (`packages/contratos/src/core-fundacao.ts`, com `core-empresa.ts`) e `openapi/core.v1.json` têm as 23 rotas, entre elas as 9 da jornada PJ: `admin.parceiros.habilitar`, `admin.empresas.cadastrar`, `admin.empresas.obter`, `admin.empresas.verificar`, `admin.empresas.abertura`, `admin.pedidos.obter`, `admin.pedidos.aprovar`, `admin.contas.master.vincular`, `admin.contas.liberar`. | P148 mergeado na `develop` (PR 261, commit `b895e1c`).                                                                    |
| P-2 | **Core implantado com essas rotas.** A versão em homologação contém o P148 e o P149, e `GET /core/v1/saude` devolve `commit` diferente de `null`.                                                                                                                                                                                                                                                                                | Registro do Render e `commit` da saúde batem com um SHA da `develop` igual ou posterior ao merge do PR 262.               |
| P-3 | **Parceiros semeados.** A esteira rodou `reset` (ou `seed` em banco vazio) com a massa do QA (P149, `CORE_SEMENTE_QA=1`) **logo antes da rodada**: `aurora-teste` e `cometa-teste` ativos e **não habilitados**, `boreal-teste` suspenso, nenhuma empresa, pedido ou conta de cliente nos três.                                                                                                                                  | Saída da esteira; e `GET /core/v1/admin/contas` (R) com `X-Parceiro: aurora-teste` e com `cometa-teste` devolve `200 []`. |
| P-4 | **Plano em fluxo B.** Este documento, só com o fluxo B (nada pendente de escolha entre A e B) e sem rota fora do contrato.                                                                                                                                                                                                                                                                                                       | Este arquivo na `develop`.                                                                                                |
| P-5 | **Acesso do QA.** URL do Core de homologação, token da retaguarda e token do BFF de homologação, entregues fora do repositório.                                                                                                                                                                                                                                                                                                  | Liberado pelo Tide em 21/12 (marcador LIBERACAO-ACESSO-QA-TIDE).                                                          |
| P-6 | **Equipe de reinício de prontidão.** Quem para e sobe o Core no mesmo banco (seção 6.2) e quem reativa o Supabase (seção 5).                                                                                                                                                                                                                                                                                                     | Contato registrado no P145.                                                                                               |

Rodada nova = `reset` novo (P-3) e `RR` novo. O QA **nunca** chama `POST /core/v1/admin/semente`: ela restaura só o `demo` e apagaria os parceiros do QA.

## 1. Em uma página

- **Quem executa:** um agente de QA separado, em outra conta, **sem acesso ao código** (nem do Core, nem do BFF). Ele só tem este plano, a matriz P131 (`gestao-projeto/arquitetura/qa-jornada-pj-core.md`) e os contratos de `packages/contratos` (e o `openapi/core.v1.json`, que é gerado deles).
- **Por onde testa:** direto pelas APIs do Core (`/core/v1`) em homologação. BFF e Playwright são **complementares**: rodam se der, mas não aprovam nem reprovam a jornada.
- **Fluxo da conta PJ:** **fluxo B** (decisão do Tide, 20/12, P137, `gestao-projeto/02-decisoes.md`): ao pedir a abertura nasce só o **pedido**, com ID durável; a conta nasce na **aprovação**, em abertura (`em_abertura`, não movimenta); só movimenta depois da **liberação**, que exige empresa validada e Master com poderes.
- **O que usa:** só dados fictícios, sem dinheiro real. Parceiros vêm da semente (P149); empresas, pedidos, contas, Masters e dinheiro fictício o QA cria pelas APIs. Banco **só leitura**. Quem reinicia o Core é a **equipe de homologação**, nunca o QA.
- **Regra de ouro:** cenário crítico pulado, não rodado ou com etapa faltando **reprova**. Nunca vira "aprovado" nem "aprovado com ressalva" (seção 8). A única exceção escrita é J-30/J-31 (seção 4).
- **O que o QA nunca faz:** ler código, ler ou pedir `CORE_DATABASE_URL`, escrever no banco, chamar a rota de semente, reiniciar serviço, publicar na `main`, usar CNPJ ou conta real.

## 2. Cenários: rota do Core, contrato, massa e resultado esperado

Todas as rotas abaixo estão em `rotasCoreV1` (`packages/contratos/src/core-fundacao.ts`, que inclui `rotasJornadaEmpresa` de `core-empresa.ts`). O identificador entre parênteses é o `operationId` do `openapi/core.v1.json`. Erros: `catalogoErrosCore` e `erroCoreSchema` (`core-comum.ts`).

### 2.0 Cabeçalhos e convenções

| Tipo                      | Cabeçalhos                                                                                                                                                                                                                                                                  |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **R** (retaguarda)        | `Authorization: Bearer <token da retaguarda>`, `X-Parceiro: <parceiro>`, `X-Ator: operador:qa-ana`, `X-Motivo: Jornada%20PJ%20QA`, `X-Requisicao: qa-RR-<cenário>.<passo>`                                                                                                  |
| **C** (cliente)           | `Authorization: Bearer <token do BFF>`, `X-Parceiro: <parceiro>`, `X-Ator: vinculo:<Master da conta de origem>`, `X-Canal: web`, `X-Requisicao: qa-RR-<cenário>.<passo>`                                                                                                    |
| **Escrita** (todo `POST`) | `Idempotency-Key: <chave da seção 3.3>` e `Content-Type: application/json`. Na transferência a chave pode ir no corpo (`idempotencia`) em vez do cabeçalho; se for nos dois, têm de ser iguais. Sem chave: `400 idempotencia_ausente`. Sem `X-Ator`: `401 nao_autenticado`. |

Regras que valem para toda a rodada:

- **`X-Motivo` vai em toda chamada R**, inclusive nas leituras `GET /core/v1/contas/{conta}` e `.../lancamentos` com o token da retaguarda: sem ele o Core devolve `400 entrada_invalida` (lacuna de documentação L-5, seção 10). Valor codificado em URI, até 500 caracteres.
- **Rota de retaguarda com o token do BFF** devolve `401 nao_autenticado` (R-21).
- **Uma chave por chamada.** Pelo contrato (SDD-00, 6.2) só ficam guardados o sucesso e os erros de negócio `409` e `422` (como saldo insuficiente): repetir a **mesma** chave devolve a **mesma** resposta. Recusas `400`, `401`, `403` e `404` (por exemplo `404 parceiro_indisponivel` com o parceiro ainda não habilitado) **não** são guardadas: depois que a causa muda, a mesma chave executa de novo e pode dar `201`. Isso é o comportamento correto do Core (decisão do Tide, 22/12; o plano antes dizia o contrário e foi corrigido). Mesmo assim, cada passo da seção 3.3 mantém chave própria, para a evidência ficar inequívoca.
- **Mesma chave com corpo diferente:** `409 chave_em_uso`, nada gravado.
- O QA guarda o `X-Requisicao` de cada chamada: é a evidência no relatório.
- Toda resposta de sucesso é conferida contra o esquema da rota; todo erro tem de passar em `erroCoreSchema`, com o `erro` e o status do `catalogoErrosCore` (é o J-13, feito em cada cenário). Exceção da lacuna L-6 (seção 10): em toda rota com `Idempotency-Key`, `409 chave_em_uso` e `503 tente_novamente` são aceitos mesmo quando a lista `erros` da rota não os traz.
- Identificadores devolvidos pelo Core e usados depois: `{e1}`, `{e2}`, `{ec}` (empresas, campo `id`), `{p1}`, `{p2}`, `{pc}` (pedidos, campo `pedido`), `{c1}`, `{c2}`, `{cc}` (contas, campo `conta.id` da aprovação). O QA anota cada um no relatório.

### 2.1 Cenários críticos (reprovam se falharem, forem pulados ou não rodarem)

| Id    | Critério         | Rota do Core (tipo)                                                                                                                                                                                                                                                                                                                                                                                              | Contrato                                                                                                                                                                                                                         | Massa (seção 3)                                                                                         | Resultado esperado                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ----- | ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| J-01  | CA-29.1          | (a) `POST /core/v1/admin/empresas` (R, `X-Parceiro: aurora-teste`, **antes** da habilitação). (b) `POST /core/v1/admin/parceiros/boreal-teste/habilitacao` (R, `X-Parceiro: boreal-teste`). (c) `POST /core/v1/admin/empresas` (R, `X-Parceiro: boreal-teste`). (d) `GET /core/v1/contas/qa-nenhuma` (C, `X-Parceiro: boreal-teste`). (e) `GET /core/v1/admin/contas` (R) em `aurora-teste` e `boreal-teste`     | (a, c) `admin.empresas.cadastrar`, corpo `novaEmpresaSchema`; (b) `admin.parceiros.habilitar`, corpo `habilitarParceiroSchema`; (d) `contas.obter`; (e) `admin.contas.listar`. Erro `parceiro_indisponivel` (404)                | Empresa 1 (a, c); chaves `qa-RR-j01a`, `qa-RR-j01b`, `qa-RR-j01c`                                       | (a) parceiro ativo mas **não habilitado**: `404 parceiro_indisponivel`. (b) e (c) parceiro suspenso: `404 parceiro_indisponivel`. Repetir (a) e (c) com a mesma chave: o mesmo `404`. (d) cliente em parceiro suspenso: `404 parceiro_indisponivel`. (e) `200 []` nos dois: nenhuma empresa nem conta nasceu. A retaguarda ainda lê um parceiro suspenso, por isso (e) é `200` e não `404`.                                                                                                                                                                                                                                                                                                                                        |
| J-02  | CA-29.2 (R-35)   | (a) `POST /core/v1/admin/empresas/{e1}/abertura-conta` (R) com a empresa 1 ainda `pendente`, depois `GET /core/v1/admin/empresas/{e1}` (R). (b) `POST /core/v1/admin/contas/{c1}/liberacao` (R) com a conta 1 aprovada e **sem Master**, depois `GET /core/v1/admin/pedidos-abertura/{p1}` (R)                                                                                                                   | (a) `admin.empresas.abertura`, corpo `{}`; (b) `admin.contas.liberar`, corpo `liberacaoContaSchema`. Erro `sem_permissao` (403): é o código que o Core usa para a R-35 (P148)                                                    | (a) chave `qa-RR-j02a`; (b) chave `qa-RR-j02b`, corpo `{ "motivo": "Liberação sem Master" }`            | (a) `403 sem_permissao`; a empresa segue `validacao: "pendente"` e `aberturaAceitaPor: null` (nenhum pedido nasceu). (b) `403 sem_permissao`; o pedido segue `situacao: "aprovado"`, `conta.situacao: "em_abertura"`, `master: null`, `liberadoPor: null`. `GET /core/v1/contas/{c1}` mostra `saldo: 0` e `.../lancamentos` vazio.                                                                                                                                                                                                                                                                                                                                                                                                 |
| J-21B | CA-29.3, CA-29.7 | Repetições do J-20B na empresa 1: `POST /core/v1/admin/empresas/{e1}/abertura-conta` e `POST /core/v1/admin/pedidos-abertura/{p1}/aprovacao` (R); depois `GET /core/v1/admin/contas` (R, `aurora-teste`)                                                                                                                                                                                                         | `admin.empresas.abertura` (`aberturaAceitaSchema`), `admin.pedidos.aprovar` (`pedidoContaSchema`), `admin.contas.listar`; erro `chave_em_uso` (409, do catálogo; fora da lista `erros` da rota, aceito pela exceção L-6 do J-13) | Chaves da seção 3.3 (`qa-RR-j20-ab1`, `qa-RR-j20-ap1` repetidas; `qa-RR-j21a`, `qa-RR-j21b` novas)      | (1) Abertura com a mesma chave e o mesmo corpo: mesma resposta, `Idempotent-Replayed: true`, mesmo `pedido`. (2) Abertura com chave **nova**: `201` com o **mesmo** `pedido` `{p1}` (um pedido por empresa). (3) Aprovação com a mesma chave e o mesmo corpo: mesma resposta, `Idempotent-Replayed: true`, mesma `conta.id`. (4) Aprovação com a mesma chave e `motivo` diferente: `409 chave_em_uso`, nada gravado; **passa** no J-13 pela exceção L-6. (5) Aprovação com chave **nova**: resposta com a **mesma** `conta.id` `{c1}` e o mesmo `numero`. (6) `GET /admin/contas` em `aurora-teste`: exatamente **uma** conta com titular "Padaria Fictícia Ltda" e uma com "Oficina Fictícia ME", números diferentes, `saldo: 0`. |
| J-03  | CA-29.4          | `POST /core/v1/admin/ajustes` (R) e `POST /core/v1/transferencias` (C, `vinculo:qa-master-padaria`), as duas saindo da conta 1 ainda `em_abertura`                                                                                                                                                                                                                                                               | `admin.ajustes.criar` (`ajusteCoreSchema`) e `transferencias.criar` (`transferenciaCoreSchema`); erro `conta_indisponivel` (422)                                                                                                 | Conta 1 aprovada e não liberada; `100000` (crédito) e `1000` (1 → 2); chaves `qa-RR-j03a`, `qa-RR-j03b` | As duas: `422 conta_indisponivel`. Saldo da conta 1 segue `0`, lançamentos vazios, antes e depois iguais. Repetir com as mesmas chaves devolve o mesmo `422`, sem nada gravado. (Cobre também o J-23 da matriz: aprovar não libera dinheiro.)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| J-07  | CA-29.6          | `POST /core/v1/transferencias` (C, `vinculo:qa-master-padaria`, `X-Parceiro: aurora-teste`)                                                                                                                                                                                                                                                                                                                      | `transferencias.criar`; resposta `comprovanteCoreSchema` (201)                                                                                                                                                                   | Conta 1 → conta 2, `25000`, `idempotencia: qa-RR-j07`                                                   | `201` com comprovante. Conta 1 `75000`, conta 2 `25000`. `GET .../lancamentos` de cada conta mostra **uma** linha nova: `-25000` na conta 1 e `+25000` na conta 2, soma zero. Se o comprovante trouxer `operacao` (campo opcional na v1): tipo `transferencia`, **exatamente dois** lançamentos, soma zero.                                                                                                                                                                                                                                                                                                                                                                                                                        |
| J-08  | CA-29.7          | `POST /core/v1/transferencias` (C), repetindo o J-07                                                                                                                                                                                                                                                                                                                                                             | Mesma rota; erro `chave_em_uso` (409)                                                                                                                                                                                            | Mesma chave `qa-RR-j07`; depois `30000`                                                                 | 1ª repetição (mesmo corpo): `201` com o **mesmo** comprovante (`id` igual) e `Idempotent-Replayed: true`; saldos `75000`/`25000` e lançamentos iguais aos do J-07. 2ª (mesma chave, `30000`): `409 chave_em_uso`, nada gravado.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| J-09  | CA-29.8          | `POST /core/v1/transferencias` (C, `vinculo:qa-master-oficina`)                                                                                                                                                                                                                                                                                                                                                  | `transferencias.criar`; erro `saldo_insuficiente` (422)                                                                                                                                                                          | Conta 2 → conta 1, `25001`, chave `qa-RR-j09`                                                           | `422 saldo_insuficiente`. Saldos `75000`/`25000` iguais; nenhum lançamento novo nas duas contas.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| J-10  | CA-29.9          | (a) `GET /core/v1/contas/{c1}` (C, `X-Parceiro: cometa-teste`). (b) `POST /core/v1/transferencias` (C, `X-Parceiro: aurora-teste`), conta 1 → conta Cometa. (c) `GET /core/v1/contas/{c1}` (R, `X-Parceiro: cometa-teste`). (d) `GET /core/v1/admin/empresas/{e1}` e `GET /core/v1/admin/pedidos-abertura/{p1}` (R, `X-Parceiro: cometa-teste`). (e) `GET /core/v1/admin/contas` (R, `X-Parceiro: cometa-teste`) | `contas.obter`, `transferencias.criar`, `admin.empresas.obter`, `admin.pedidos.obter`, `admin.contas.listar`. Erros `conta_inexistente` (404) e `nao_encontrado` (404)                                                           | Conta 1, conta Cometa `{cc}`, `1000`, chave `qa-RR-j10b`                                                | (a), (b) e (c): `404 conta_inexistente`, com a mensagem padrão do catálogo, sem revelar que a conta existe em outro parceiro. (d) `404 nao_encontrado`. (e) `200` só com a conta da "Cometa Fictícia SA". Nenhum nome, CNPJ ou número de `aurora-teste` aparece em corpo nenhum. Em (b), saldos de aurora (`75000`/`25000`) e da Cometa (`0`) iguais.                                                                                                                                                                                                                                                                                                                                                                              |
| J-11  | CA-29.10         | Leituras do retrato (6.1), a repetição do J-07 e a repetição da aprovação do pedido 1                                                                                                                                                                                                                                                                                                                            | `contas.obter`, `contas.lancamentos`, `admin.empresas.obter`, `admin.pedidos.obter`, `admin.contas.listar`, `transferencias.criar`, `admin.pedidos.aprovar`                                                                      | Retrato da seção 6.1; chaves `qa-RR-j07` e `qa-RR-j20-ap1` repetidas                                    | Depois do reinício feito pela equipe (seção 6): saldos, lançamentos, empresas, pedidos (situação, conta, Master, liberação) e listas de contas **iguais** ao retrato. A repetição do J-07 devolve o mesmo comprovante com `Idempotent-Replayed: true`, e a da aprovação do `{p1}` devolve a mesma `conta.id` com `Idempotent-Replayed: true` (as chaves também persistiram). Saldos finais `75000`/`25000`.                                                                                                                                                                                                                                                                                                                        |

**Fora desta rodada (não contam como aprovado nem reprovado):** J-30 e J-31, aprovação simples e dupla de transferência. Motivo e regra na seção 4.

### 2.2 Cenários de apoio (preparam os críticos; também vão no relatório)

Falha num cenário de apoio impede o crítico que depende dele; o crítico fica "não rodou" e reprova (seção 8).

| Id    | Rota do Core (tipo, parceiro)                                                                                                                                                                                                                                                              | Contrato                                                                                                                                                     | Massa                                                                                                                                          | Resultado esperado                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| J-00  | `GET /core/v1/saude` (R, `aurora-teste`) e `GET /core/v1/openapi.json` (sem token)                                                                                                                                                                                                         | `saude.obter` (`saudeCoreSchema`), `openapi.obter`                                                                                                           | Seção 5                                                                                                                                        | `200 { "ok": true, "banco": "ok", "commit": "<7 caracteres>" }`; `commit` não pode ser `null` (vai para o relatório). O `openapi.json` tem os `operationId` de todas as rotas usadas neste plano. `GET /core/v1/admin/contas` (R) em `aurora-teste` e `cometa-teste`: `200 []` (P-3).                                                                                                                                                                                               |
| J-04a | `POST /core/v1/admin/parceiros/aurora-teste/habilitacao` e `.../cometa-teste/habilitacao` (R, mesmo parceiro no `X-Parceiro`); `POST /core/v1/admin/empresas` (R) para as empresas 1 e 2 em `aurora-teste` e a empresa Cometa em `cometa-teste`                                            | `admin.parceiros.habilitar` (`habilitacaoSchema`, 201); `admin.empresas.cadastrar` (`empresaSchema`, 201)                                                    | Parceiros e empresas da seção 3.1; chaves `qa-RR-j04-hab-a`, `-hab-c`, `-e1`, `-e2`, `-ec`                                                     | Habilitação: `201`, `habilitadoPor: "operador:qa-ana"`. Empresas: `201`, `validacao: "pendente"`, `cnpj` com 14 dígitos, `responsavel` e `endereco` preenchidos. Anotar `{e1}`, `{e2}`, `{ec}`.                                                                                                                                                                                                                                                                                     |
| J-04b | `POST /core/v1/admin/empresas/{e}/verificacao` (R) para `{e1}`, `{e2}`, `{ec}`, cada um no seu parceiro                                                                                                                                                                                    | `admin.empresas.verificar`, corpo `{ "resultado": "validada", "motivo": "Validação fictícia QA" }`                                                           | Chaves `qa-RR-j04-v1`, `-v2`, `-vc`                                                                                                            | `201`, `validacao: "validada"`, `validadoPor: "operador:qa-ana"`, `validadoEm` preenchido. A validação é só registrada (KYC simulado).                                                                                                                                                                                                                                                                                                                                              |
| J-20B | `POST /core/v1/admin/empresas/{e}/abertura-conta` (R, corpo `{}`), `GET /core/v1/admin/pedidos-abertura/{p}` (R), `GET /core/v1/admin/contas` (R), `POST /core/v1/admin/pedidos-abertura/{p}/aprovacao` (R, corpo `{ "motivo": "Documentos conferidos" }`), para as empresas 1, 2 e Cometa | `admin.empresas.abertura` (`aberturaAceitaSchema`), `admin.pedidos.obter` e `admin.pedidos.aprovar` (`pedidoContaSchema`)                                    | Chaves `qa-RR-j20-ab1`, `-ab2`, `-abc` (abertura) e `qa-RR-j20-ap1`, `-ap2`, `-apc` (aprovação)                                                | Abertura: `201`, `situacao: "aceita"`, `pedido` preenchido (anotar `{p1}`, `{p2}`, `{pc}`). **Antes da aprovação:** o pedido está `solicitado` com `conta: null`, e `GET /admin/contas` do parceiro segue `[]` (no fluxo B não existe conta antes da aprovação). Aprovação: `201`, `situacao: "aprovado"`, `conta` com `id`, `agencia`, `numero`, `titular` = razão social e `situacao: "em_abertura"`; `master: null`. `GET /core/v1/contas/{c}` mostra `saldo: 0`.                |
| J-05  | `POST /core/v1/admin/contas/{c}/master` (R) e depois `POST /core/v1/admin/contas/{c}/liberacao` (R), para as contas 1, 2 e Cometa                                                                                                                                                          | `admin.contas.master.vincular` (corpo `novoMasterSchema`), `admin.contas.liberar` (corpo `liberacaoContaSchema`); os dois devolvem `pedidoContaSchema` (201) | Masters da seção 3.2; chaves `qa-RR-j05-m1`, `-m2`, `-mc` e `qa-RR-j05-l1`, `-l2`, `-lc`; motivo da liberação `"Poderes do Master conferidos"` | Master: `201`, `master.perfil: "master"`, `master.poderes` = `consultar`, `movimentar`, `aprovar`, `gerir_acessos` (definidos pelo Core). Liberação: `201`, `situacao: "liberado"`, `conta.situacao: "ativa"`, `liberadoPor: "operador:qa-ana"`. Saldo ainda `0` (liberar não credita).                                                                                                                                                                                             |
| J-06  | `POST /core/v1/admin/ajustes` (R, `aurora-teste`), corpo `{ "conta": "{c1}", "tipo": "credito", "valorCentavos": 100000, "motivo": "Crédito fictício QA" }`                                                                                                                                | `admin.ajustes.criar`; resposta `lancamentoCoreSchema` (201)                                                                                                 | Conta 1, chave `qa-RR-j06`                                                                                                                     | `201`. Conta 1 com `saldo: 100000`; **uma** linha de crédito `100000` em `.../lancamentos`.                                                                                                                                                                                                                                                                                                                                                                                         |
| J-13  | Todas as respostas da rodada                                                                                                                                                                                                                                                               | `rotasCoreV1`, `catalogoErrosCore`, `erroCoreSchema`                                                                                                         | -                                                                                                                                              | Todo corpo de sucesso passa no esquema da rota; todo erro tem `erro`, `mensagem`, `requisicao` e o status do catálogo; o `erro` está na lista `erros` da rota (ou é `erro_interno`, que reprova o cenário). **Exceção L-6:** nas rotas com `Idempotency-Key`, `chave_em_uso` (409) e `tente_novamente` (503) também passam, com o status do catálogo, mesmo fora da lista `erros` (as 7 rotas de escrita da jornada PJ não os listam). Qualquer outro código fora da lista reprova. |

**Fora do QA independente** (registrados no relatório como "fora", sem contar como aprovado):

- **J-12** da matriz (conferir que os testes leem só `CORE_TESTE_DATABASE_URL`): depende de ler código; fica com o CI e o arquiteto.
- **J-22B** da matriz (perda da resposta depois do `COMMIT`): exige cortar a rede dentro do Core; fica com o teste de integração no CI. A parte que a API mostra (repetir a aprovação devolve a mesma conta) já está no J-21B.

### 2.3 Ordem de execução

J-00 → J-01 → J-04a → J-02 (a) → J-04b → J-20B → J-21B → J-03 → J-02 (b) → J-05 → J-06 → J-07 → J-08 → J-09 → J-10 → **retrato (6.1)** → **reinício pela equipe (6.2)** → J-11 → conferência em leitura (6.3) → relatório. O J-13 corre junto de todos.

A ordem importa: o J-01 (a) só vale antes do J-04a (depois dele `aurora-teste` está habilitado); o J-02 (a) só vale antes do J-04b; o J-03 e o J-02 (b) só valem entre a aprovação (J-20B) e o J-05.

## 3. Massa fictícia

`RR` é o número da rodada com dois dígitos (`01`, `02`...). Toda chave leva a rodada; cada rodada começa com o `reset` da semente (P-3).

### 3.1 O que a semente do P149 deixa no banco e o que o QA cria

**Deixado pela semente** (`reset` ou `seed` da esteira com `CORE_SEMENTE_QA=1`; o QA não cria nem apaga):

| Parceiro       | Situação     | O que existe                                                                                                                                                                                                                                                  | O que **não** existe                                                                       |
| -------------- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `demo`         | ativo        | Massa da demonstração (fora deste QA; o QA não usa).                                                                                                                                                                                                          | -                                                                                          |
| `aurora-teste` | **ativo**    | Configuração versão 1: fuso `America/Sao_Paulo`, banco `999`, agência padrão `0001`, canais `web` e `app`, produtos com `transferencias`, limite por operação de `100000000000` centavos. Três contas internas do Core (não aparecem em `GET /admin/contas`). | Habilitação para a jornada PJ, empresas, pedidos, contas de cliente, Masters, lançamentos. |
| `cometa-teste` | **ativo**    | Igual a `aurora-teste`.                                                                                                                                                                                                                                       | Igual a `aurora-teste`.                                                                    |
| `boreal-teste` | **suspenso** | Configuração e contas internas, como os outros.                                                                                                                                                                                                               | Igual; e nunca pode ser habilitado (J-01).                                                 |

Não há operadores na semente: `operador:qa-ana` é só o valor do `X-Ator` (o token da retaguarda é que dá o acesso), e cada `vinculo:` de Master nasce preso a uma conta, no J-05.

**Criado pelo QA, pelas APIs** (nada disso é pré-criado):

| Item             | Valor fictício                                                                                                                                          | Onde           | Cenário      |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- | ------------ |
| Habilitação      | `aurora-teste` e `cometa-teste`, motivo `"Parceiro de teste habilitado"`                                                                                | cada parceiro  | J-04a        |
| Empresa 1        | `{ "cnpj": "11222333000181", "razaoSocial": "Padaria Fictícia Ltda", "responsavel": "Marta Fictícia", "endereco": "Rua Fictícia, 100, São Paulo, SP" }` | `aurora-teste` | J-04a, J-04b |
| Empresa 2        | `{ "cnpj": "44555666000172", "razaoSocial": "Oficina Fictícia ME", "responsavel": "Otávio Fictício", "endereco": "Rua Fictícia, 200, São Paulo, SP" }`  | `aurora-teste` | J-04a, J-04b |
| Empresa Cometa   | `{ "cnpj": "12345678000195", "razaoSocial": "Cometa Fictícia SA", "responsavel": "Clara Fictícia", "endereco": "Rua Fictícia, 300, São Paulo, SP" }`    | `cometa-teste` | J-04a, J-04b |
| Pedidos e contas | Um pedido e uma conta por empresa: `{p1}`/`{c1}` (conta 1), `{p2}`/`{c2}` (conta 2), `{pc}`/`{cc}` (conta Cometa). Agência e número quem dá é o Core.   | cada parceiro  | J-20B        |
| Masters          | Seção 3.2                                                                                                                                               | cada conta     | J-05         |
| Dinheiro         | Crédito fictício de `100000` na conta 1, por ajuste da retaguarda. Nenhum valor sai do Core.                                                            | `aurora-teste` | J-06         |

O CNPJ vai só com os 14 dígitos (o contrato recusa pontos e barra com `400 entrada_invalida`). Se faltar `responsavel` ou `endereco`, a abertura devolve `400 entrada_invalida` com os campos em `detalhes`.

### 3.2 Atores (todos fictícios)

| Ator (`X-Ator`)             | Onde         | Como nasce                                                                         | Usado em               |
| --------------------------- | ------------ | ---------------------------------------------------------------------------------- | ---------------------- |
| `operador:qa-ana`           | Retaguarda   | Só cabeçalho; o acesso vem do token da retaguarda                                  | Todas as chamadas R    |
| `vinculo:qa-master-padaria` | Conta 1      | J-05, corpo `{ "pessoa": "vinculo:qa-master-padaria", "nome": "Marta Fictícia" }`  | J-03, J-07, J-08, J-10 |
| `vinculo:qa-master-oficina` | Conta 2      | J-05, corpo `{ "pessoa": "vinculo:qa-master-oficina", "nome": "Otávio Fictício" }` | J-09                   |
| `vinculo:qa-master-cometa`  | Conta Cometa | J-05, corpo `{ "pessoa": "vinculo:qa-master-cometa", "nome": "Clara Fictícia" }`   | J-10 (a)               |

Os operadores do plano anterior sem Master (`vinculo:qa-oper-paulo`, `vinculo:qa-oper-olga`, `vinculo:qa-oper-otto`) só existem para o J-30/J-31, que estão fora desta rodada: o Core não tem rota para dar poderes a quem não é Master. O QA não os usa.

### 3.3 Chaves de idempotência e saldos esperados

| Cenário  | Chave(s)                                                                                                   | Valor (centavos)        | Saldo esperado depois (conta 1 / conta 2 / Cometa) |
| -------- | ---------------------------------------------------------------------------------------------------------- | ----------------------- | -------------------------------------------------- |
| J-01     | `qa-RR-j01a`, `qa-RR-j01b`, `qa-RR-j01c`                                                                   | -                       | - / - / -                                          |
| J-04a    | `qa-RR-j04-hab-a`, `qa-RR-j04-hab-c`, `qa-RR-j04-e1`, `qa-RR-j04-e2`, `qa-RR-j04-ec`                       | -                       | - / - / -                                          |
| J-02 (a) | `qa-RR-j02a` (recusa `409`/`422` guardada: **não** reutilizar)                                                         | -                       | - / - / -                                          |
| J-04b    | `qa-RR-j04-v1`, `qa-RR-j04-v2`, `qa-RR-j04-vc`                                                             | -                       | - / - / -                                          |
| J-20B    | `qa-RR-j20-ab1`, `-ab2`, `-abc`; `qa-RR-j20-ap1`, `-ap2`, `-apc`                                           | -                       | 0 / 0 / 0                                          |
| J-21B    | `qa-RR-j20-ab1` e `qa-RR-j20-ap1` (repetidas), `qa-RR-j21a` (abertura nova), `qa-RR-j21b` (aprovação nova) | -                       | 0 / 0 / 0                                          |
| J-03     | `qa-RR-j03a` (ajuste), `qa-RR-j03b` (transferência)                                                        | `100000` e `1000`       | 0 / 0 / 0                                          |
| J-02 (b) | `qa-RR-j02b` (recusa `409`/`422` guardada: **não** reutilizar)                                                         | -                       | 0 / 0 / 0                                          |
| J-05     | `qa-RR-j05-m1`, `-m2`, `-mc`; `qa-RR-j05-l1`, `-l2`, `-lc`                                                 | -                       | 0 / 0 / 0                                          |
| J-06     | `qa-RR-j06`                                                                                                | crédito `100000`        | 100000 / 0 / 0                                     |
| J-07     | `qa-RR-j07`                                                                                                | `25000` (1 → 2)         | 75000 / 25000 / 0                                  |
| J-08     | `qa-RR-j07` (repetida)                                                                                     | `25000`, depois `30000` | 75000 / 25000 / 0                                  |
| J-09     | `qa-RR-j09`                                                                                                | `25001` (2 → 1)         | 75000 / 25000 / 0                                  |
| J-10     | `qa-RR-j10b`                                                                                               | `1000` (1 → Cometa)     | 75000 / 25000 / 0                                  |
| J-11     | `qa-RR-j07` e `qa-RR-j20-ap1` (repetidas)                                                                  | -                       | 75000 / 25000 / 0                                  |

## 4. Aprovação simples e dupla (J-30 e J-31): fora desta rodada

**Situação: fora desta rodada: aguardam rota de aprovação no Core.** O P148 conferiu e registrou na Entrega que o Core **não tem** rota de aprovação de transferência. Faltam, no contrato e no Core: a pendência de transferência e a rota de voto; a configuração do modo simples ou duplo da conta; a resposta de "pendente"; e os códigos `acao_sobre_si` e `aprovacao_ja_decidida` (lacuna L-3). Este plano não inventa rota.

Regra para esta rodada:

- J-30 e J-31 aparecem no relatório como **"fora desta rodada: aguardam rota de aprovação no Core"**. **Não contam como aprovado nem como reprovado** desta rodada e não são "não rodou".
- Isso só vale porque a **decisão de release os deixa de fora por escrito** (P147: "J-30 e J-31 fora do escopo e não aprovados"). O relatório cita esse registro. Se a decisão de release não os excluir por escrito, J-30 e J-31 voltam a ser críticos e "não rodou", e a rodada não pode ser aprovada.
- Quando a rota existir (cartão próprio, a partir da lista do P148), o arquiteto reescreve esta seção com a rota real. O comportamento que ela terá de provar continua o do P143, pela proposta DOC-03 (`gestao-projeto/arquitetura/decisoes/aprovacao-regras-canonicas.md`, seção 2.1):
  - **Simples (J-30):** o operador autorizado conclui a transferência dentro da alçada sem segundo operador, sem pendência, e o dinheiro move uma vez.
  - **Dupla (J-31):** a transferência fica pendente sem mover dinheiro; o voto de quem iniciou é recusado (`acao_sobre_si`) e o de quem não tem poder também (`sem_permissao`); o voto de **outro** operador autorizado executa uma vez; voto repetido com chave nova é `aprovacao_ja_decidida`; uma pendência aberta sobrevive ao reinício (J-11).

## 5. Antes de cada rodada: acordar o Core e o banco

A homologação roda em hospedagem gratuita: o Core **dorme depois de 15 minutos** sem uso e leva **cerca de 1 minuto** para acordar; o projeto Supabase gratuito **pausa depois de 1 semana** parado.

1. **Acordar.** `GET /core/v1/saude` (R, `X-Parceiro: aurora-teste`), com tempo limite de **120 segundos** na primeira chamada.
2. **Se demorar ou falhar:** esperar 30 segundos e repetir, até **3 tentativas** (cerca de 5 minutos no total). Demora no primeiro pedido é esperada e **não** é defeito; anotar o tempo no relatório.
3. **Resposta esperada:** `200 { "ok": true, "banco": "ok", "commit": "<7 caracteres>" }`. Só então começar o J-01.
4. **Se depois das 3 tentativas** vier `503 tente_novamente`, erro de rede, ou `saude` sem `banco: "ok"`: o banco provavelmente está pausado. O QA **para**, não tenta "consertar", registra "ambiente indisponível" com os horários e o `X-Requisicao` de cada tentativa, e avisa o Tide para reativar o projeto. A rodada fica **não executada** (seção 8).
5. **Não deixar dormir no meio.** Entre um cenário e outro, nunca ficar mais de 10 minutos parado. Se ficar (por exemplo, esperando o reinício da seção 6), repetir os passos 1 a 3 antes de continuar. Um `503` no meio da rodada é repetido **com a mesma chave** (a regra do contrato), nunca com chave nova. Esse `503 tente_novamente` passa no J-13 em qualquer rota com `Idempotency-Key`, mesmo nas da jornada PJ, que não o listam (exceção L-6).
6. **Conferir a versão** pelo campo `commit` da saúde no início, antes do reinício, depois do reinício e no fim. Se mudou fora do reinício, houve implantação: a rodada é inválida e recomeça com `reset` e `RR` novos. `commit: null` também invalida (P-2).

## 6. Reinício controlado e conferência de persistência

### 6.1 Retrato antes do reinício (QA, só leitura)

Depois do J-10, o QA grava no relatório:

- `GET /core/v1/contas/{c}` e `GET /core/v1/contas/{c}/lancamentos` (R, com `X-Motivo`) das contas 1, 2 e Cometa, cada uma no seu parceiro;
- `GET /core/v1/admin/empresas/{e}` de `{e1}`, `{e2}`, `{ec}` (validação e aceite da abertura);
- `GET /core/v1/admin/pedidos-abertura/{p}` de `{p1}`, `{p2}`, `{pc}` (situação, conta e sua situação, Master e poderes, liberação);
- `GET /core/v1/admin/contas` de `aurora-teste`, `cometa-teste` e `boreal-teste`.

É a "foto" que o J-11 compara.

### 6.2 Reinício (equipe de homologação, nunca o QA)

1. O QA pede o reinício à equipe de homologação, informando a hora do retrato.
2. A equipe para o Core e sobe de novo, **apontando para o mesmo banco**, sem copiar, restaurar nem rodar a semente, e devolve ao QA: hora da parada e hora da subida.
3. O QA confere o `commit` da saúde depois da subida. Tem de ser o mesmo de antes. Se mudou, o J-11 **não vale** e a rodada reprova.

### 6.3 Conferência em leitura (QA)

1. Acordar (seção 5).
2. Rodar o J-11: repetir as leituras do retrato e comparar campo a campo; repetir o J-07 com a chave `qa-RR-j07` e a aprovação do `{p1}` com a chave `qa-RR-j20-ap1`, os dois com o mesmo corpo de antes (`Idempotent-Replayed: true`, mesmo comprovante, mesma conta).
3. **Reforço opcional pelo banco, só leitura:** se o Tide liberar uma credencial **de leitura** do Postgres de homologação (E-5), o QA roda apenas as consultas `SELECT` prontas que vierem com ela e anexa o resultado. O QA não escreve consulta nova, não usa `CORE_DATABASE_URL` e não executa nada além de `SELECT`. Sem essa credencial, a prova é só pela API, e isso basta para o aceite.

## 7. Modelo do relatório final

O QA entrega um arquivo por rodada, preenchendo este modelo. Campo vazio vale como "não rodou".

```markdown
# Relatório QA independente · jornada PJ · rodada RR

Data e hora (início/fim):
Executor (conta do QA):
URL de homologação do Core:

## Versões testadas

| Serviço                  | No início | Antes do reinício | Depois do reinício | No fim | Como foi obtido           |
| ------------------------ | --------- | ----------------- | ------------------ | ------ | ------------------------- |
| Core (`commit` da saúde) |           |                   |                    |        | GET /core/v1/saude        |
| openapi.json (SHA-256)   |           |                   |                    |        | GET /core/v1/openapi.json |
| BFF (se usado)           |           |                   |                    |        |                           |

## Acordar o ambiente

| Tentativa | Hora | Tempo até responder | Status | X-Requisicao |
| --------- | ---- | ------------------- | ------ | ------------ |

## Identificadores criados

| Empresa | id  | Pedido | Conta (id / agência / número) | Master |
| ------- | --- | ------ | ----------------------------- | ------ |
| 1       |     |        |                               |        |
| 2       |     |        |                               |        |
| Cometa  |     |        |                               |        |

## Cenários

Resultado aceita só: passou | falhou | não rodou | fora (só onde o plano manda).

| Cenário | Crítico                 | Resultado | Status e código recebidos | Saldos depois (c1/c2/Cometa) | X-Requisicao (evidência) | Observação                                      |
| ------- | ----------------------- | --------- | ------------------------- | ---------------------------- | ------------------------ | ----------------------------------------------- |
| J-00    | apoio                   |           |                           |                              |                          |                                                 |
| J-01    | sim                     |           |                           |                              |                          |                                                 |
| J-04a   | apoio                   |           |                           |                              |                          |                                                 |
| J-02    | sim                     |           |                           |                              |                          |                                                 |
| J-04b   | apoio                   |           |                           |                              |                          |                                                 |
| J-20B   | apoio                   |           |                           |                              |                          |                                                 |
| J-21B   | sim                     |           |                           |                              |                          |                                                 |
| J-03    | sim                     |           |                           |                              |                          |                                                 |
| J-05    | apoio                   |           |                           |                              |                          |                                                 |
| J-06    | apoio                   |           |                           |                              |                          |                                                 |
| J-07    | sim                     |           |                           |                              |                          |                                                 |
| J-08    | sim                     |           |                           |                              |                          |                                                 |
| J-09    | sim                     |           |                           |                              |                          |                                                 |
| J-10    | sim                     |           |                           |                              |                          |                                                 |
| J-11    | sim                     |           |                           |                              |                          |                                                 |
| J-13    | apoio                   |           |                           |                              |                          |                                                 |
| J-30    | fora desta rodada       | fora      |                           |                              |                          | aguarda rota de aprovação no Core; release P147 |
| J-31    | fora desta rodada       | fora      |                           |                              |                          | aguarda rota de aprovação no Core; release P147 |
| J-12    | fora do QA independente | fora      |                           |                              |                          | fica com o CI                                   |
| J-22B   | fora do QA independente | fora      |                           |                              |                          | fica com o CI                                   |

## O que não rodou

| Cenário ou passo | Motivo (ambiente, entrada faltando, apoio que falhou) | Quem destrava |
| ---------------- | ----------------------------------------------------- | ------------- |

## Persistência após o reinício

| Item conferido                               | Antes | Depois | Igual? |
| -------------------------------------------- | ----- | ------ | ------ |
| Saldo conta 1 / conta 2 / Cometa             |       |        |        |
| Lançamentos (quantidade por conta)           |       |        |        |
| Empresas (validação, aceite da abertura)     |       |        |        |
| Pedidos (situação, conta, Master, liberação) |       |        |        |
| Contas por parceiro (GET /admin/contas)      |       |        |        |
| Repetição J-07 (Idempotent-Replayed)         | -     |        |        |
| Repetição da aprovação do p1 (mesma conta)   | -     |        |        |
| Hora da parada / da subida                   |       |        |        |
| `commit` antes / depois                      |       |        |        |

## Complementares (não decidem o aceite)

BFF / Playwright: rodou? resultado:

## Veredito

aprovado | reprovado | não executado
Motivo:
```

## 8. Regra do veredito

1. **Aprovado** só quando **todos** os críticos da seção 2.1 (J-01, J-02, J-21B, J-03, J-07, J-08, J-09, J-10, J-11) estão "passou" na mesma rodada, com o mesmo `commit` do início ao fim, e a persistência após o reinício está toda "igual".
2. Cenário crítico **pulado, não rodado, com etapa faltando ou sem evidência (`X-Requisicao`)** conta como **falhou**, inclusive quando o motivo é um cenário de apoio que falhou. O veredito é **reprovado** ou **não executado**, nunca "aprovado", "aprovado com ressalva" ou "aprovado parcialmente".
3. Ambiente que não acordou (seção 5, passo 4), `commit` nulo ou mudado fora do reinício, e reinício não feito pela equipe dão **não executado**. Não executado não é aprovado.
4. **J-30 e J-31** ficam "fora desta rodada" e não entram nas regras 1 e 2, **desde que** a decisão de release os exclua por escrito (seção 4). Sem esse registro, a rodada não pode ser aprovada.
5. J-12 e J-22B ficam "fora do QA independente" e não mudam o veredito.
6. BFF e Playwright não mudam o veredito, nem para melhor nem para pior; falha neles vira observação para o time.

## 9. Entradas do QA

| #   | Entrada                                                                                                 | Situação                                                           |
| --- | ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| E-1 | URL de homologação do Core (e do BFF, para os complementares)                                           | liberada pelo Tide em 21/12 (P-5)                                  |
| E-2 | Token fictício da retaguarda e token fictício do BFF, só de homologação, entregues fora do repositório  | liberados pelo Tide em 21/12 (P-5)                                 |
| E-3 | Versão implantada                                                                                       | resolvida: campo `commit` de `GET /core/v1/saude` (P148)           |
| E-4 | Contato da equipe de homologação para o reinício (6.2) e para reativar o Supabase (5.4)                 | P145 (P-6)                                                         |
| E-5 | Credencial **só leitura** do Postgres de homologação, com as consultas `SELECT` prontas (opcional, 6.3) | opcional; pendente do Tide                                         |
| E-6 | Parceiros `aurora-teste`, `cometa-teste`, `boreal-teste`                                                | resolvida: semente do P149, com `reset` antes de cada rodada (P-3) |
| E-7 | Fluxo A ou B                                                                                            | resolvida: fluxo B (P137)                                          |

Nenhuma dessas entradas vai para o repositório, para log ou para o relatório (o relatório cita só a URL e o `commit`).

## 10. Lacunas que continuam abertas

As lacunas L-1 (rotas da jornada fora do contrato), L-2 (código da R-35) e L-4 (versão do serviço) foram fechadas pelo P148: as rotas estão em `rotasCoreV1` e no OpenAPI, a R-35 responde `403 sem_permissao` (sem código próprio; criar um é decisão de contrato futura e mudaria só o J-02) e a saúde devolve `commit`.

- **L-3. Aprovação de transferência no Core.** Não existem: a pendência de transferência e a rota de voto; a configuração do modo simples ou duplo da conta; a resposta de "pendente"; os códigos `acao_sobre_si` e `aprovacao_ja_decidida`. **Motivo de seguir aberta:** o P148 só podia publicar o que o Core já tem; criar a aprovação é cartão próprio. Efeito: J-30 e J-31 fora desta rodada (seção 4).
- **L-5. `X-Motivo` obrigatório nas leituras de cliente com o token da retaguarda não está marcado no OpenAPI.** O servidor exige `X-Motivo` em `contas.obter`, `contas.lancamentos`, `admin.contas.listar` e `admin.boletos.listar` quando o token é da retaguarda (`400 entrada_invalida` sem ele), mas o `openapi/core.v1.json` só lista `Motivo`, como opcional, nas rotas de retaguarda. **Não bloqueia:** este plano manda `X-Motivo` em toda chamada R. Corrigir a descrição no contrato fica para um cartão de contrato.
- **L-6. As rotas da jornada PJ não listam `chave_em_uso` nem `tente_novamente` em `erros`.** Em `core-empresa.ts`, as 7 rotas de escrita da jornada (`admin.parceiros.habilitar`, `admin.empresas.cadastrar`, `admin.empresas.verificar`, `admin.empresas.abertura`, `admin.pedidos.aprovar`, `admin.contas.master.vincular` e `admin.contas.liberar`) não trazem esses dois códigos (`errosEscrita` só tem `entrada_invalida`, `idempotencia_ausente` e `nao_autenticado`), embora o Core os devolva em toda escrita com `Idempotency-Key` (a idempotência é genérica no repositório) e as rotas da fundação (`core-fundacao.ts`) os listem. **Não bloqueia:** o J-13 aceita os dois, com o status do catálogo (`409` e `503`), em toda rota com `Idempotency-Key`; o J-21B (4) e a seção 5 (passo 5) dependem dessa exceção. Incluir os dois códigos na lista `erros` dessas rotas fica para o mesmo cartão de contrato da L-5; depois disso a exceção sai do plano.

## 11. Perguntas ao Tide

- **Q-1.** No modo **simples**, "o mesmo operador autorizado pode concluir" quer dizer que a transferência dentro da alçada é concluída na própria criação, sem pendência? A proposta DOC-03 (DV-01) recusa o voto de quem iniciou (`acao_sobre_si`). Vale para o cartão da rota de aprovação (L-3).
- **Q-2.** O modo de aprovação fica na conta ou no parceiro? Também para o cartão da L-3.
- **Q-3.** Libera a credencial só leitura do Postgres (E-5), ou a prova de persistência fica só pela API?
