# QA independente · plano de teste e massa fictícia da jornada PJ

**Para:** Tide · **Data:** 20/12/2026 · **Cartão:** P143-ARQ-QA-INDEPENDENTE-PLANO · **Épico:** CORE-F · **Situação:** plano pronto; a execução espera as entradas da seção 9 e as lacunas da seção 10.

## 1. Em uma página

- **Quem executa:** um agente de QA separado, em outra conta, **sem acesso ao código** (nem do Core, nem do BFF). Ele só tem este plano, a matriz P131 (`gestao-projeto/arquitetura/qa-jornada-pj-core.md`) e os contratos de `packages/contratos`.
- **Por onde testa:** direto pelas APIs do Core (`/core/v1`) em homologação. BFF e Playwright são **complementares**: rodam se der, mas não aprovam nem reprovam a jornada.
- **O que usa:** só dados fictícios, sem dinheiro real. Banco **só leitura**. Quem reinicia o Core é a **equipe de homologação**, nunca o QA.
- **Regra de ouro:** cenário crítico pulado, não rodado ou com etapa faltando **reprova**. Nunca vira "aprovado" nem "aprovado com ressalva" (seção 8).
- **O que o QA nunca faz:** ler código, ler ou pedir `CORE_DATABASE_URL`, escrever no banco, reiniciar serviço, publicar na `main`, usar CNPJ ou conta real.

## 2. Cenários: rota do Core, contrato, massa e resultado esperado

Legenda do contrato: as rotas e os esquemas estão em `packages/contratos/src/core-fundacao.ts` (`rotasCoreV1`), `core-contas.ts` e `core-comum.ts` (`catalogoErrosCore`, `erroCoreSchema`). **"Lacuna L-n"** quer dizer que a rota ou o código de erro **ainda não está no contrato** (seção 10); o cenário não roda até a lacuna fechar, e "não rodou" reprova.

Cabeçalhos de toda chamada (os mesmos da matriz, seção 0):

- **R (retaguarda):** `Authorization: Bearer <token da retaguarda de homologação>`, `X-Parceiro: <parceiro>`, `X-Ator: operador:qa-ana`, `X-Motivo: Jornada%20PJ%20QA`, `X-Requisicao: qa-<rodada>-<cenário>.<passo>`.
- **C (cliente):** `Authorization: Bearer <token do BFF de homologação>`, `X-Parceiro: <parceiro>`, `X-Ator: vinculo:<operador da empresa>`, `X-Canal: web`, `X-Requisicao: qa-<rodada>-<cenário>.<passo>`.
- **Escrita:** `Idempotency-Key` da tabela da seção 3. O QA guarda o `X-Requisicao` de cada chamada: é a evidência no relatório.

Toda resposta é conferida contra o esquema da rota; todo erro tem de passar em `erroCoreSchema`, com o `erro` e o status do `catalogoErrosCore` (é o J-13, feito em cada cenário).

### 2.1 Cenários críticos (reprovam se falharem, forem pulados ou não rodarem)

| Id   | Critério          | Rota do Core                                                                                                                                                                                                                            | Contrato                                                                                                                         | Massa (seção 3)                                                                  | Resultado esperado                                                                                                                                                                                                                                                                                                                 |
| ---- | ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| J-01 | CA-29.1           | `POST /core/v1/admin/parceiros/boreal-teste/empresas` (R, `X-Parceiro: boreal-teste`)                                                                                                                                                   | Rota: **Lacuna L-1**. Erro: `parceiro_indisponivel` (404) no catálogo                                                            | Parceiro suspenso, Empresa 1, chave `qa-RR-j01`                                  | `404 parceiro_indisponivel`. Repetir a mesma chamada devolve de novo `404` (não `409` nem `Idempotent-Replayed`): a chave não foi guardada. `GET /core/v1/admin/contas` com `X-Parceiro: boreal-teste` não mostra conta nova. Conferência em leitura (seção 6.3): nenhuma empresa, conta ou lançamento em `boreal-teste`.          |
| J-02 | CA-29.2           | `POST /core/v1/admin/contas/{conta1}/situacao` (R)                                                                                                                                                                                      | Rota: **Lacuna L-1**. Erro: **Lacuna L-2** (código da R-35, proposto `422 ativacao_pendente`)                                    | Empresa 1 ainda `pendente`, chave `qa-RR-j02`                                    | Recusa com o código que entrar no catálogo (L-2). `GET /core/v1/contas/{conta1}` mostra `saldo: 0`; `GET /core/v1/contas/{conta1}/lancamentos` vazio.                                                                                                                                                                              |
| J-03 | CA-29.4           | `POST /core/v1/admin/ajustes` (R) e depois `POST /core/v1/transferencias` (C), as duas saindo da conta 1                                                                                                                                | `admin.ajustes.criar` (`ajusteCoreSchema`) e `transferencias.criar` (`transferenciaCoreSchema`); erro `conta_indisponivel` (422) | Conta 1 ainda não liberada, `100000` e `1000`, chaves `qa-RR-j03a`, `qa-RR-j03b` | As duas: `422 conta_indisponivel`. Saldo da conta 1 segue `0`, lançamentos vazios, antes e depois iguais. Repetir com as mesmas chaves devolve o mesmo `422`, sem nada gravado.                                                                                                                                                    |
| J-07 | CA-29.6           | `POST /core/v1/transferencias` (C, `vinculo:qa-master-padaria`)                                                                                                                                                                         | `transferencias.criar`; resposta `comprovanteCoreSchema` (201), com `operacao` (`operacaoCoreSchema`)                            | Conta 1 → conta 2, `25000`, chave `qa-RR-j07`                                    | `201` com comprovante. Conta 1 `75000`, conta 2 `25000`. Na `operacao` do comprovante: tipo `transferencia`, **exatamente dois** lançamentos (`-25000` na conta 1, `+25000` na conta 2), soma zero. `GET .../lancamentos` de cada conta mostra **uma** linha nova.                                                                 |
| J-08 | CA-29.7           | `POST /core/v1/transferencias` (C), repetindo o J-07                                                                                                                                                                                    | Mesma rota; erro `chave_em_uso` (409)                                                                                            | Mesma chave `qa-RR-j07`; depois `30000`                                          | 1ª repetição (mesmo corpo): `201` com o **mesmo** comprovante e cabeçalho `Idempotent-Replayed: true`; saldos `75000`/`25000` e lançamentos iguais aos do J-07. 2ª (mesma chave, `30000`): `409 chave_em_uso`, nada gravado.                                                                                                       |
| J-09 | CA-29.8           | `POST /core/v1/transferencias` (C, `vinculo:qa-master-oficina`)                                                                                                                                                                         | `transferencias.criar`; erro `saldo_insuficiente` (422)                                                                          | Conta 2 → conta 1, `25001`, chave `qa-RR-j09`                                    | `422 saldo_insuficiente`. Saldos `75000`/`25000` iguais; nenhum lançamento novo nas duas contas.                                                                                                                                                                                                                                   |
| J-10 | CA-29.9           | (a) `GET /core/v1/contas/{conta1}` com `X-Parceiro: cometa-teste`; (b) `POST /core/v1/transferencias` de `aurora-teste`, destino a conta do `cometa-teste`; (c) `GET /core/v1/admin/contas/{conta1}` (R) com `X-Parceiro: cometa-teste` | `contas.obter`, `transferencias.criar`; (c) rota **Lacuna L-1**. Erro `conta_inexistente` (404)                                  | Conta 1, conta do Cometa, `1000`, chave `qa-RR-j10b`                             | (a), (b) e (c): `404 conta_inexistente`, sem revelar que a conta existe em outro parceiro (mesma mensagem do catálogo). Nenhum nome, CNPJ ou número de `aurora-teste` aparece no corpo. Em (b), saldos de aurora iguais. Extra: `GET /core/v1/admin/contas` com `X-Parceiro: cometa-teste` não lista conta de aurora.              |
| J-11 | CA-29.10          | Leituras `GET /core/v1/contas/{c}`, `GET .../lancamentos`, e a repetição do J-07                                                                                                                                                        | `contas.obter`, `contas.lancamentos`, `transferencias.criar`                                                                     | Retrato da seção 6.1, chave `qa-RR-j07`                                          | Depois do reinício feito pela equipe (seção 6): saldos, lançamentos, situação das contas e pendências **iguais** ao retrato de antes. A repetição do J-07 devolve `Idempotent-Replayed: true` (a chave também persistiu). A pendência deixada aberta no J-31 segue `pendente` e, aprovada depois do reinício, executa **uma** vez. |
| J-30 | aprovação simples | Seção 4.1                                                                                                                                                                                                                               | Seção 4.1                                                                                                                        | Seção 4.1                                                                        | Seção 4.1                                                                                                                                                                                                                                                                                                                          |
| J-31 | aprovação dupla   | Seção 4.2                                                                                                                                                                                                                               | Seção 4.2                                                                                                                        | Seção 4.2                                                                        | Seção 4.2                                                                                                                                                                                                                                                                                                                          |

Os críticos da matriz que **aguardam a decisão A/B do Tide** (J-21A ou J-21B, conta única sem duplicar) entram nesta tabela assim que o fluxo for escolhido, com a rota do fluxo escolhido (`POST /core/v1/admin/empresas/{e}/contas` no A, `POST /core/v1/admin/contas` no B; as duas são **Lacuna L-1**). Até lá aparecem no relatório como "fora: aguarda decisão A/B", o que **impede** o veredito "aprovado" (seção 8).

### 2.2 Cenários de apoio (preparam os críticos; também vão no relatório)

| Id   | Rota do Core                                                                                               | Contrato                                                     | Massa                                      | Resultado esperado                                                                                        |
| ---- | ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ | ------------------------------------------ | --------------------------------------------------------------------------------------------------------- |
| J-00 | `GET /core/v1/saude` e `GET /core/v1/openapi.json`                                                         | `saude.obter` (`saudeCoreSchema`), `openapi.obter`           | Seção 5                                    | `200 { "ok": true, "banco": "ok" }`; o `openapi.json` lista as rotas usadas neste plano.                  |
| J-04 | `POST /core/v1/admin/empresas/{e}/verificacao` e `POST /core/v1/admin/contas/{c}/usuarios/{v}/poderes` (R) | **Lacuna L-1**                                               | Empresas 1 e 2, operadores da seção 3      | `200`/`201`. Empresa `validada` (KYC só registrado, simulado); operadores com os poderes da seção 3.      |
| J-05 | `POST /core/v1/admin/contas/{c}/situacao` (R), `{ "situacao": "ativa" }`                                   | **Lacuna L-1**                                               | Contas 1 e 2, chaves `qa-RR-j05-c1`, `-c2` | `200`. Conta `ativa`, saldo ainda `0` (liberar não credita).                                              |
| J-06 | `POST /core/v1/admin/ajustes` (R), crédito                                                                 | `admin.ajustes.criar`; resposta `lancamentoCoreSchema` (201) | Conta 1, `100000`, chave `qa-RR-j06`       | `201`. Conta 1 com `saldo: 100000`; **uma** linha de crédito `100000` em `.../lancamentos`.               |
| J-13 | Todas as respostas da rodada                                                                               | `rotasCoreV1`, `catalogoErrosCore`                           | -                                          | Todo corpo passa no esquema da rota; todo erro tem `erro`, `mensagem`, `requisicao` e status do catálogo. |

**Fora do QA independente:** o J-12 da matriz (conferir que os testes leem só `CORE_TESTE_DATABASE_URL`) depende de ler código e fica com o CI e o arquiteto. O QA registra no relatório "J-12: fora do escopo do QA independente", sem contar como aprovado.

### 2.3 Ordem de execução

J-00 → J-01 → J-02 → J-03 → J-04 → J-05 → J-06 → J-07 → J-08 → J-09 → J-10 → J-30 → J-31 → **retrato (6.1)** → **reinício pela equipe (6.2)** → J-11 → conferência em leitura (6.3) → relatório.

## 3. Massa fictícia

`RR` é o número da rodada com dois dígitos (`01`, `02`...). Toda chave leva a rodada, para que uma rodada nova não reaproveite a resposta da anterior.

### 3.1 Parceiros, empresas e contas

| Item              | Valor fictício                                                | Quem prepara                                    |
| ----------------- | ------------------------------------------------------------- | ----------------------------------------------- |
| Parceiro ativo    | `aurora-teste`, situação `ativo`, produto `transferencias`    | Equipe de homologação, antes da rodada          |
| Parceiro suspenso | `boreal-teste`, situação `suspenso`                           | Equipe de homologação                           |
| Parceiro vizinho  | `cometa-teste`, ativo, com uma empresa e uma conta próprias   | Equipe de homologação                           |
| Empresa 1         | "Padaria Fictícia Ltda", CNPJ de teste `11.222.333/0001-81`   | QA, pelas rotas do J-04 (e da conta, fluxo A/B) |
| Empresa 2         | "Oficina Fictícia ME", CNPJ de teste `44.555.666/0001-72`     | QA, idem                                        |
| Empresa Cometa    | "Cometa Fictícia SA", CNPJ de teste `12.345.678/0001-95`      | Equipe de homologação                           |
| Conta 1           | da Empresa 1 em `aurora-teste`; modo de aprovação **simples** | QA abre; o modo vem da seção 4                  |
| Conta 2           | da Empresa 2 em `aurora-teste`; modo de aprovação **duplo**   | QA abre; o modo vem da seção 4                  |

Se uma rodada anterior já criou as empresas 1 e 2, a equipe de homologação entrega um par novo de CNPJs de teste para a rodada (entrada pendente E-6) ou restaura o ambiente; o QA não apaga nada.

### 3.2 Operadores (todos fictícios)

| Ator (`X-Ator`)             | Onde       | Poder                                             |
| --------------------------- | ---------- | ------------------------------------------------- |
| `operador:qa-ana`           | Retaguarda | Cadastra, valida, libera e credita (cabeçalhos R) |
| `vinculo:qa-master-padaria` | Conta 1    | Master: movimenta e aprova                        |
| `vinculo:qa-oper-paulo`     | Conta 1    | Operador autorizado: movimenta e aprova           |
| `vinculo:qa-master-oficina` | Conta 2    | Master: movimenta e aprova                        |
| `vinculo:qa-oper-olga`      | Conta 2    | Operador autorizado: movimenta e aprova           |
| `vinculo:qa-oper-otto`      | Conta 2    | Operador **sem** poder de aprovar                 |

### 3.3 Valores e chaves de idempotência

| Cenário | Chave(s)                                       | Valor (centavos)        | Saldo esperado depois (conta 1 / conta 2) |
| ------- | ---------------------------------------------- | ----------------------- | ----------------------------------------- |
| J-01    | `qa-RR-j01`                                    | -                       | - / -                                     |
| J-02    | `qa-RR-j02`                                    | -                       | 0 / -                                     |
| J-03    | `qa-RR-j03a` (ajuste), `qa-RR-j03b` (transf.)  | `100000` e `1000`       | 0 / -                                     |
| J-04    | `qa-RR-j04-e1`, `qa-RR-j04-e2`, `qa-RR-j04-pN` | -                       | 0 / 0                                     |
| J-05    | `qa-RR-j05-c1`, `qa-RR-j05-c2`                 | -                       | 0 / 0                                     |
| J-06    | `qa-RR-j06`                                    | crédito `100000`        | 100000 / 0                                |
| J-07    | `qa-RR-j07`                                    | `25000` (1 → 2)         | 75000 / 25000                             |
| J-08    | `qa-RR-j07` (repetida)                         | `25000`, depois `30000` | 75000 / 25000                             |
| J-09    | `qa-RR-j09`                                    | `25001` (2 → 1)         | 75000 / 25000                             |
| J-10    | `qa-RR-j10b`                                   | `1000` (1 → Cometa)     | 75000 / 25000                             |
| J-30    | `qa-RR-j30`                                    | `5000` (1 → 2)          | 70000 / 30000                             |
| J-31    | `qa-RR-j31`, votos `qa-RR-j31-vN`              | `10000` (2 → 1)         | 80000 / 20000                             |
| J-31    | `qa-RR-j31p2` (fica pendente até o J-11)       | `5000` (2 → 1)          | 80000 / 20000 (nada muda até aprovar)     |
| J-11    | `qa-RR-j07` (repetida), `qa-RR-j11-v1`         | aprova a `j31p2`        | 85000 / 15000                             |

O crédito do J-06 é dinheiro **fictício** lançado por ajuste da retaguarda. Nenhum valor sai do Core.

## 4. Os dois modos de aprovação

Os dois modos usam o motor de aprovação financeira do IB (proposta DOC-03, `gestao-projeto/arquitetura/decisoes/aprovacao-regras-canonicas.md`, seção 2.1). **Nenhuma rota de aprovação está ainda em `rotasCoreV1`** (Lacuna L-3); os passos abaixo descrevem o comportamento esperado e o QA usa o esquema que entrar no contrato. O modo de cada conta é configurado pela retaguarda (ou pela equipe de homologação, se a rota não existir para o QA): conta 1 **simples**, conta 2 **duplo**.

### 4.1 J-30 · Modo simples: o mesmo operador autorizado conclui

| Passo | Quem                    | Chamada                                                                      | Resultado esperado                                                                                                                                    |
| ----- | ----------------------- | ---------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1     | `vinculo:qa-oper-paulo` | `POST /core/v1/transferencias`, conta 1 → conta 2, `5000`, chave `qa-RR-j30` | A operação é concluída pelo próprio Paulo, **sem** segundo operador: `201` com comprovante (`comprovanteCoreSchema`).                                 |
| 2     | QA                      | `GET /core/v1/contas/{conta1}` e `{conta2}`; `GET .../lancamentos` das duas  | Conta 1 `70000`, conta 2 `30000`. Uma operação com dois lançamentos (`-5000` / `+5000`), soma zero. Nenhuma pendência aberta para essa transferência. |
| 3     | `vinculo:qa-oper-paulo` | Repete o passo 1 com a mesma chave                                           | `201` igual, `Idempotent-Replayed: true`, saldos iguais.                                                                                              |

**Passa se:** dinheiro movido uma vez, por um só operador, sem pendência.

### 4.2 J-31 · Modo duplo: a segunda aprovação exige outro operador autorizado

| Passo | Quem                        | Chamada                                                                              | Resultado esperado                                                                                                                                                                |
| ----- | --------------------------- | ------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1     | `vinculo:qa-oper-olga`      | `POST /core/v1/transferencias`, conta 2 → conta 1, `10000`, chave `qa-RR-j31`        | A transferência **não** executa: resposta de pendência (formato na L-3), item `pendente`, "aguardando 1 de 1". Conta 2 segue `30000`; **nenhum** lançamento novo nas duas contas. |
| 2     | `vinculo:qa-oper-olga`      | Aprovar a própria pendência, chave `qa-RR-j31-v1`                                    | Recusa `422 acao_sobre_si` (proposta DOC-03, DV-01; código na L-3). Item segue `pendente`, nenhum voto gravado, saldos iguais.                                                    |
| 3     | `vinculo:qa-oper-otto`      | Aprovar, chave `qa-RR-j31-v2`                                                        | Recusa `403 sem_permissao` (já no catálogo). Item `pendente`, saldos iguais.                                                                                                      |
| 4     | `vinculo:qa-master-oficina` | Aprovar, chave `qa-RR-j31-v3`                                                        | Aprovação aceita e a transferência executa **uma** vez: conta 2 `20000`, conta 1 `80000`; uma operação com dois lançamentos, soma zero. Item `aprovada`.                          |
| 5     | `vinculo:qa-master-oficina` | Repete o passo 4 com a mesma chave; depois aprova de novo com a chave `qa-RR-j31-v4` | Mesma chave: mesma resposta, `Idempotent-Replayed: true`. Chave nova: `aprovacao_ja_decidida` (código na L-3). Saldos iguais, sem segunda execução.                               |
| 6     | `vinculo:qa-oper-olga`      | Nova transferência conta 2 → conta 1, `5000`, chave `qa-RR-j31p2`, e **não** aprova  | Pendência aberta; saldos `80000`/`20000`. Ela fica aberta de propósito para o J-11.                                                                                               |

**Passa se:** o dinheiro só se move depois do voto de **outro** operador autorizado; o iniciador e o operador sem poder são recusados sem efeito; a execução acontece uma vez.

**Diferença entre os modos, em uma linha:** no simples, o passo 1 já devolve o comprovante e move o dinheiro; no duplo, o passo 1 devolve pendência e o saldo só muda no passo 4, por outra pessoa.

## 5. Antes de cada rodada: acordar o Core e o banco

A homologação roda em hospedagem gratuita (DECISAO-TIDE-HOSPEDAGEM-HML, citada no cartão; o arquivo não está no repositório nesta branch): o Core **dorme depois de 15 minutos** sem uso e leva **cerca de 1 minuto** para acordar; o projeto Supabase gratuito **pausa depois de 1 semana** parado.

1. **Acordar.** `GET /core/v1/saude` com `X-Parceiro: aurora-teste`, com tempo limite de **120 segundos** na primeira chamada.
2. **Se demorar ou falhar:** esperar 30 segundos e repetir, até **3 tentativas** (cerca de 5 minutos no total). Demora no primeiro pedido é esperada e **não** é defeito; anotar o tempo no relatório.
3. **Resposta esperada:** `200 { "ok": true, "banco": "ok" }`. Só então começar o J-01.
4. **Se depois das 3 tentativas** vier `503 tente_novamente`, erro de rede, ou `saude` sem `banco: "ok"`: o banco provavelmente está pausado. O QA **para**, não tenta "consertar", registra "ambiente indisponível" com os horários e o `X-Requisicao` de cada tentativa, e avisa o Tide para reativar o projeto. A rodada fica **não executada** (reprova; seção 8).
5. **Não deixar dormir no meio.** Entre um cenário e outro, nunca ficar mais de 10 minutos parado. Se ficar (por exemplo, esperando o reinício da seção 6), repetir os passos 1 a 3 antes de continuar. Um `503` no meio da rodada é repetido **com a mesma chave** (a regra do contrato), nunca com chave nova.
6. **Conferir a versão** (seção 7, campo SHA) no início e no fim. Se mudou no meio, houve implantação: a rodada é inválida e recomeça com `RR` novo.

## 6. Reinício controlado e conferência de persistência

### 6.1 Retrato antes do reinício (QA, só leitura)

Depois do J-31, o QA grava no relatório: `GET /core/v1/contas/{c}` e `GET .../lancamentos` das contas 1, 2 e Cometa; situação das empresas e contas (rotas da L-1); a pendência `qa-RR-j31p2` e seu estado; `GET /core/v1/admin/contas` de cada parceiro. É a "foto" que o J-11 compara.

### 6.2 Reinício (equipe de homologação, nunca o QA)

1. O QA pede o reinício à equipe de homologação, informando a hora do retrato.
2. A equipe para o Core e sobe de novo, **apontando para o mesmo banco**, sem copiar nem restaurar nada, e devolve ao QA: hora da parada, hora da subida e o SHA do Core depois de subir.
3. O SHA tem de ser o mesmo de antes. Se mudou, o J-11 **não vale** (reprova a rodada).

### 6.3 Conferência em leitura (QA)

1. Acordar (seção 5).
2. Rodar o J-11: repetir as leituras do retrato e comparar campo a campo; repetir o J-07 com a chave `qa-RR-j07` (`Idempotent-Replayed: true`); aprovar a `qa-RR-j31p2` com `vinculo:qa-master-oficina` (chave `qa-RR-j11-v1`) e conferir `85000`/`15000`, uma execução.
3. **Reforço opcional pelo banco, só leitura:** se o Tide liberar uma credencial **de leitura** do Postgres de homologação (E-5), o QA roda apenas as consultas `SELECT` prontas que vierem com ela (contagens por parceiro e por conta) e anexa o resultado. O QA não escreve consulta nova sobre tabelas, não usa `CORE_DATABASE_URL` e não executa nada além de `SELECT`. Sem essa credencial, a prova é só pela API, e isso basta para o aceite.

## 7. Modelo do relatório final

O QA entrega um arquivo por rodada, preenchendo este modelo. Campo vazio vale como "não rodou".

```markdown
# Relatório QA independente · jornada PJ · rodada RR

Data e hora (início/fim):
Executor (conta do QA):
URL de homologação do Core:

## Versões testadas

| Serviço             | SHA no início | SHA no fim | Como foi obtido |
| ------------------- | ------------- | ---------- | --------------- |
| Core                |               |            |                 |
| BFF (se usado)      |               |            |                 |
| packages/contratos  |               |            |                 |
| openapi.json (hash) |               |            |                 |

## Acordar o ambiente

| Tentativa | Hora | Tempo até responder | Status | X-Requisicao |
| --------- | ---- | ------------------- | ------ | ------------ |

## Cenários

Resultado aceita só: passou | falhou | não rodou.

| Cenário | Crítico                 | Resultado | Status e código recebidos | Saldos depois (c1/c2) | X-Requisicao (evidência) | Observação    |
| ------- | ----------------------- | --------- | ------------------------- | --------------------- | ------------------------ | ------------- |
| J-00    | apoio                   |           |                           |                       |                          |               |
| J-01    | sim                     |           |                           |                       |                          |               |
| J-02    | sim                     |           |                           |                       |                          |               |
| J-03    | sim                     |           |                           |                       |                          |               |
| J-04    | apoio                   |           |                           |                       |                          |               |
| J-05    | apoio                   |           |                           |                       |                          |               |
| J-06    | apoio                   |           |                           |                       |                          |               |
| J-07    | sim                     |           |                           |                       |                          |               |
| J-08    | sim                     |           |                           |                       |                          |               |
| J-09    | sim                     |           |                           |                       |                          |               |
| J-10    | sim                     |           |                           |                       |                          |               |
| J-30    | sim                     |           |                           |                       |                          |               |
| J-31    | sim                     |           |                           |                       |                          |               |
| J-11    | sim                     |           |                           |                       |                          |               |
| J-13    | apoio                   |           |                           |                       |                          |               |
| J-21A/B | sim (após decisão A/B)  |           |                           |                       |                          |               |
| J-12    | fora do QA independente | fora      |                           |                       |                          | fica com o CI |

## O que não rodou

| Cenário ou passo | Motivo (lacuna, ambiente, entrada faltando) | Quem destrava |
| ---------------- | ------------------------------------------- | ------------- |

## Persistência após o reinício

| Item conferido                       | Antes | Depois | Igual? |
| ------------------------------------ | ----- | ------ | ------ |
| Saldo conta 1 / conta 2 / Cometa     |       |        |        |
| Lançamentos (quantidade por conta)   |       |        |        |
| Situação das empresas e contas       |       |        |        |
| Pendência qa-RR-j31p2                |       |        |        |
| Repetição J-07 (Idempotent-Replayed) | -     |        |        |
| Hora da parada / da subida           |       |        |        |
| SHA do Core antes / depois           |       |        |        |

## Complementares (não decidem o aceite)

BFF / Playwright: rodou? resultado:

## Veredito

aprovado | reprovado | não executado
Motivo:
```

## 8. Regra do veredito

1. **Aprovado** só quando **todos** os críticos da seção 2.1 (incluindo J-30, J-31 e o J-21 do fluxo escolhido) estão "passou" na mesma rodada, com o mesmo SHA do início ao fim, e a persistência após o reinício está toda "igual".
2. Cenário crítico **pulado, não rodado, com etapa faltando, sem evidência (`X-Requisicao`) ou parado por lacuna** conta como **falhou**. O veredito é **reprovado** ou **não executado**, nunca "aprovado", "aprovado com ressalva" ou "aprovado parcialmente".
3. Ambiente que não acordou (seção 5, passo 4) ou reinício não feito pela equipe dão **não executado**. Não executado não é aprovado.
4. Enquanto a decisão A/B não sair, o J-21 fica "não rodou" e a rodada **não pode** ser aprovada; ela serve só como ensaio.
5. BFF e Playwright não mudam o veredito, nem para melhor nem para pior; falha neles vira observação para o time.

## 9. Entradas que o QA precisa (pendentes de liberação do Tide)

| #   | Entrada                                                                                                                                                   | Situação                          |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------- |
| E-1 | URL de homologação do Core (e do BFF, para os complementares)                                                                                             | **pendente de liberação do Tide** |
| E-2 | Token fictício da retaguarda e token fictício do BFF, só de homologação, entregues fora do repositório                                                    | **pendente de liberação do Tide** |
| E-3 | Versões implantadas: SHA do Core, do BFF e de `packages/contratos`, e como o QA confere (hoje `GET /core/v1/saude` não devolve versão)                    | **pendente de liberação do Tide** |
| E-4 | Contato da equipe de homologação para o reinício (6.2) e para reativar o Supabase (5.4)                                                                   | **pendente de liberação do Tide** |
| E-5 | Credencial **só leitura** do Postgres de homologação, com as consultas `SELECT` prontas (opcional, 6.3)                                                   | **pendente de liberação do Tide** |
| E-6 | Parceiros `aurora-teste`, `boreal-teste`, `cometa-teste` provisionados, modos de aprovação das contas 1 e 2, e CNPJs de teste novos por rodada se preciso | **pendente de liberação do Tide** |
| E-7 | Decisão do fluxo A ou B (matriz P131, P-2) e confirmação dos CA-29 (P-1)                                                                                  | **pendente de decisão do Tide**   |

Nenhuma dessas entradas vai para o repositório, para log ou para o relatório (o relatório cita só a URL e os SHAs).

## 10. Lacunas que bloqueiam a execução (contrato, do arquiteto)

Hoje `rotasCoreV1` tem só a fundação: contas, lançamentos, transferências, estornos, ajustes, boletos, configuração, semente, saúde e OpenAPI.

- **L-1. Rotas da jornada fora do contrato:** empresas (`/admin/parceiros/{p}/empresas`), verificação, abertura de conta (A ou B), poderes do usuário, situação da conta e `GET /admin/contas/{c}`. Sem elas, J-01, J-02, J-04, J-05, J-10 (c), J-21 e parte do retrato não rodam. Saldo e extrato **já** existem como `contas.obter` (`saldo`) e `contas.lancamentos`.
- **L-2. Código da R-35** (empresa não validada) fora do `catalogoErrosCore` (matriz P131, L-2 e P-3).
- **L-3. Aprovação no Core:** rota de pendência e de voto, forma de configurar o modo simples ou duplo da conta, resposta de "pendente" e os códigos `acao_sobre_si` e `aprovacao_ja_decidida`, que não estão no catálogo.
- **L-4. Versão do serviço:** nenhuma rota devolve o SHA implantado (E-3).

## 11. Perguntas ao Tide

- **Q-1.** No modo **simples**, entendi "o mesmo operador autorizado pode concluir" como: a transferência dentro da alçada é concluída na própria criação, sem pendência. A proposta DOC-03 (DV-01) recusa o voto de quem iniciou (`acao_sobre_si`) e não muda isso. Confirma esta leitura?
- **Q-2.** O modo de aprovação fica na conta (como neste plano) ou no parceiro?
- **Q-3.** Libera a credencial só leitura do Postgres (E-5), ou a prova de persistência fica só pela API?
