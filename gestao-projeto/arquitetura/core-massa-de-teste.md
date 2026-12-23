# Core · desenho da massa de teste fictícia (homologação, QA e desenvolvimento)

Cartão P166-ARQ-MASSA-TESTE-CORE-DESENHO. Pedido do Tide em 22/12/2026 (decisão 6: "massa de teste mais robusta, a preparar já; só dados fictícios; gravar na homologação continua passando pelo Approve and deploy"). **Situação: planejado, não liberado para implementação.** Escopo: só o Core (regras, APIs e dados). Sem tela, BFF, web, mobile, crédito ou cartões.

**Ajuste T-C2 (23/12/2026, cartão P209):** a seção 5.1 (cobrança) foi refeita conforme o mapa de aderência da cobrança ([core-mapa-aderencia-cobranca.md](core-mapa-aderencia-cobranca.md), P196, seção 5.3) e a decisão técnica do orquestrador de 23/12 (reversível): a massa de cobrança usa **contas próprias**, nos parceiros `aurora-teste` e `cometa-teste`. O resto do desenho não mudou. A convivência com o plano do QA independente é a pergunta P8.

## 0. Como ler

- **Parte do que já existe e não o duplica.** A semente do P149 (`apps/core/src/semente.ts`, `estadoDaSemente`) e a restauração (`restaurarMassaFicticia` em `apps/core/src/homologacao.ts`, comando `seed`/`reset` de `scripts/homologacao/executar.ts`) continuam sendo o único caminho de carga. Este desenho só diz **o que a semente passa a conter** e **em que ordem**.
- **Não mexe no plano do QA independente.** Os parceiros `aurora-teste`, `cometa-teste` e `boreal-teste` e as chaves `qa-RR-*` (`qa-independente-plano.md`, seção 3) ficam como estão: o QA continua criando empresas, contas e Masters pelas APIs, com saldos esperados a partir de zero. A massa nova mora em **dois parceiros novos** (`lyra-teste` e `orion-teste`), para não alterar nenhum número esperado do plano. **Exceção (T-C2):** a massa de cobrança (5.1) fica em `aurora-teste` e `cometa-teste`, em contas próprias, por decisão do orquestrador de 23/12; o efeito sobre o plano está na pergunta P8.
- **Fases.** Cada item diz se a Fase 1 já cabe no schema e no código de hoje, ou se é Fase 2 e só entra na semente **no mesmo PR da história** que o torna possível (nunca antes, para a semente não gravar um estado que o Core ainda não sabe tratar).
- **Valores em centavos inteiros** (SDD-00). Datas **relativas a hoje** no fuso do parceiro (`hoje()` da semente, `America/Sao_Paulo`), como os boletos da demonstração; teste que precise de data fixa fixa o relógio.
- Fontes: histórias de contas (`produto/rascunhos-core/historias-contas-core.md`, CC-H01 a CC-H10), de transferência (`historias-transferencias-core.md`, CT-01 a CT-10), de cobrança (`historias-cobranca-core.md`, CC-01 a CC-19) e o mock da Núclea (`mock-nuclea-core.md`). Pix: o Core ainda não tem histórias escritas.

## 1. O que existe hoje (P149) e o que muda

| Item                           | Hoje                                                                                                      | Com este desenho                                                                                                         |
| ------------------------------ | --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Parceiro `demo`                | 3 contas (`atlas`, `nova-rota`, `atelie-verde`), 3 lançamentos cada, 4 boletos simulados, contas internas | Igual. Fica para a demonstração; o QA não usa.                                                                           |
| `aurora-teste`, `cometa-teste` | Ativos, configuração versão 1, contas internas, sem empresa nem conta                                     | Igual (plano do QA independente), mais as contas próprias de cobrança da seção 5.1, só quando o COB-M1 entrar (T-C2; P8) |
| `boreal-teste`                 | Suspenso, sem empresa nem conta; nunca é habilitado (J-01)                                                | Igual. É o caso "parceiro suspenso".                                                                                     |
| `lyra-teste`, `orion-teste`    | Não existem                                                                                               | **Novos:** a massa ampliada (seções 2 a 5).                                                                              |
| Ligar a massa                  | `CORE_SEMENTE_QA=1`, que só a esteira de homologação define                                               | A mesma chave liga também a massa ampliada (seção 6.1)                                                                   |

## 2. Parceiros, empresas e pessoas

### 2.1 Parceiros

| Id            | Situação | Habilitado (jornada PJ) | Configuração                                                                            | Para qual cenário                                                                     |
| ------------- | -------- | ----------------------- | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `lyra-teste`  | ativo    | sim                     | `configuracaoInicial` (banco `999`, agência `0001`, limite por operação `100000000000`) | Massa principal: situações de conta, saldo e bloqueio, extrato, TEF do mesmo parceiro |
| `orion-teste` | ativo    | sim                     | `configuracaoInicial`, com **valor máximo por operação `1000000`** (R$ 10.000,00)       | Isolamento entre parceiros (CC-H08 g, CT-04 b e e), valor máximo (CT-03 f)            |

Cada parceiro novo ganha as contas internas de `finalidadesInternas`, como os do QA. A habilitação é gravada com motivo `"Parceiro de massa habilitado"` e ator `sistema:semente`.

### 2.2 Empresas

CNPJ: regra da seção 7.2 (dígito verificador **propositalmente errado**). Nomes, responsáveis e endereços inventados, todos com "Fictícia/Fictício".

| Id                | Parceiro      | Razão social                                   | Validação  | Pedido de abertura                      | Conta           | Para qual cenário                                                                                   |
| ----------------- | ------------- | ---------------------------------------------- | ---------- | --------------------------------------- | --------------- | --------------------------------------------------------------------------------------------------- |
| `e-l01` a `e-l12` | `lyra-teste`  | "Empresa Lyra NN Fictícia Ltda" (NN = 01 a 12) | `validada` | `liberado`, exceto `e-l09` (`aprovado`) | `l-01` a `l-12` | Uma empresa por conta da seção 3 (a empresa só tem um pedido: `pedido_abertura.empresa_id` é único) |
| `e-l13`           | `lyra-teste`  | "Empresa Lyra 13 Fictícia Ltda"                | `validada` | `solicitado` (sem conta)                | -               | Aprovar o pedido cria uma só conta (CC-H02 a e repetição)                                           |
| `e-l14`           | `lyra-teste`  | "Empresa Lyra 14 Fictícia Ltda"                | `pendente` | -                                       | -               | Liberação recusada por validação pendente (CC-H03 c)                                                |
| `e-l15`           | `lyra-teste`  | "Empresa Lyra 15 Fictícia Ltda"                | `validada` | -                                       | -               | Registrar o pedido de abertura (CC-H01 a)                                                           |
| `e-o01` a `e-o03` | `orion-teste` | "Empresa Orion NN Fictícia Ltda"               | `validada` | `liberado`                              | `o-01` a `o-03` | Seção 3.2                                                                                           |

Total: 18 empresas.

### 2.3 Pessoas (só o Master, decisão 3 do Tide)

| Pessoa (`vinculo_master.pessoa`)                   | Nome                          | Onde                                                | Para qual cenário                                                        |
| -------------------------------------------------- | ----------------------------- | --------------------------------------------------- | ------------------------------------------------------------------------ |
| `vinculo:massa-master-l01` a `-l12`, exceto `-l09` | "Master Lyra NN Fictício(a)"  | Um Master por conta `l-NN` que não está em abertura | Leitura de saldo e extrato pelo IB (CC-H10), TEF com confirmação (CT-07) |
| `vinculo:massa-master-o01` a `-o03`                | "Master Orion NN Fictício(a)" | Um por conta `o-NN`                                 | Isolamento: o Master de Orion nunca lê conta de Lyra (CC-RN-56)          |

Nenhuma pessoa tem CPF na massa: o `vinculo_master` não guarda documento. Conta `l-09` (em abertura) fica **sem** Master: criar o Master é o J-05 do QA. Operador da retaguarda continua sendo só o cabeçalho `X-Ator` (`operador:massa-ana`). Total: 14 Masters.

## 3. Contas por situação, saldos e bloqueios

### 3.1 `lyra-teste`

"Saldo" é o contábil; "Bloqueado" é a soma dos bloqueios de saldo (CC-H07); disponível = saldo − bloqueado.

| Conta  | Situação      | Saldo (centavos) | Bloqueado | Lançamentos                         | Fase       | Para qual cenário                                                                                                                               |
| ------ | ------------- | ---------------- | --------- | ----------------------------------- | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `l-01` | `ativa`       | `230000`         | 0         | 46 (seção 4.1) — **só leitura**     | 1          | Extrato paginado e totais (CC-H08 a, e), leitura de um lançamento (CC-H09)                                                                      |
| `l-02` | `ativa`       | `100000`         | 0         | 1 (abertura)                        | 1          | TEF origem (CT-01 a, CT-02 repetição, CT-05 concorrência), origem = destino (CT-04 c)                                                           |
| `l-03` | `ativa`       | 0                | 0         | 0                                   | 1          | TEF destino do mesmo parceiro (CT-01 a), consulta de titular (CT-04 e)                                                                          |
| `l-04` | `ativa`       | `100000`         | `30000`   | 1 + bloqueio                        | 2 (CC-H07) | Disponível R$ 700,00: débito de R$ 700,01 recusa, R$ 700,00 aceita (CC-H06 b); liberar acima do bloqueado (CC-H07 d)                            |
| `l-05` | `ativa`       | `10000`          | 0         | 1                                   | 1          | Saldo insuficiente com R$ 100,01 (CT-03 a); bloqueio de R$ 250,00 bloqueia só R$ 100,00 (CC-H07 b, Fase 2)                                      |
| `l-06` | `ativa`       | `10000000`       | `9990000` | 1 + bloqueio                        | 2 (CC-H07) | R$ 200,00 recusa com a mesma mensagem, R$ 100,00 efetiva (CT-03 b)                                                                              |
| `l-07` | `bloqueada`   | `50000`          | 0         | 1                                   | 2 (CC-H05) | Origem bloqueada recusa (CT-03 c); destino bloqueado recebe (CT-03 e, decisão Q5); desbloquear (CC-H05 c)                                       |
| `l-08` | `encerrada`   | 0                | 0         | 3 (abertura, saída, saída que zera) | 2 (CC-H05) | IB devolve `404 conta_inexistente` e retaguarda lê (CC-H05 f); destino encerrado `404 destino_inexistente` (CT-03 e); reativar `409` (CC-H05 e) |
| `l-09` | `em_abertura` | 0                | 0         | 0                                   | 1          | Não recebe crédito (decisão 4), não envia (CT-03 d), não aceita bloqueio (CC-H07 c), fora da lista do cliente (CC-H04), liberar (CC-H03)        |
| `l-10` | `ativa`       | `5000`           | 0         | 1                                   | 2 (CC-H05) | Encerrar com saldo devolve `422 conta_com_pendencias` com `saldo` (CC-H05 d)                                                                    |
| `l-11` | `ativa`       | 0                | 0         | 2 (entrada e saída iguais)          | 2 (CC-H05) | Encerrar sem pendência (CC-H05, CC-RN-27)                                                                                                       |
| `l-12` | `ativa`       | ver 4.2          | 0         | 1.200 em 400 dias (seção 4.2)       | 1          | Filtros, período de 366 dias e recusa de 400 dias (CC-H08 b, c, d), volume                                                                      |

Total `lyra-teste`: 12 contas de cliente (9 ativas, 1 bloqueada, 1 encerrada, 1 em abertura, mais `l-04`/`l-06` com bloqueio de saldo).

Os bloqueios de `l-04` e `l-06` são do tipo "administrativo", com motivo `"Bloqueio fictício da massa"`, enquanto a Q13 (tipos de bloqueio) não for respondida; o tipo final segue a resposta.

### 3.2 `orion-teste`

| Conta  | Situação | Saldo (centavos) | Lançamentos                                                                | Fase | Para qual cenário                                                                                                       |
| ------ | -------- | ---------------- | -------------------------------------------------------------------------- | ---- | ----------------------------------------------------------------------------------------------------------------------- |
| `o-01` | `ativa`  | `2000000`        | 6: abertura + 5 com a **mesma data e valor** dos 5 mais recentes de `l-01` | 1    | Extrato de um parceiro não mostra o outro (CC-H08 g); origem do valor máximo: R$ 10.000,01 recusa (CT-03 f)             |
| `o-02` | `ativa`  | 0                | 0                                                                          | 1    | Destino de **outro parceiro** a partir de `l-02`: `404 destino_inexistente` idêntico ao de conta inventada (CT-04 b, e) |
| `o-03` | `ativa`  | 0                | 0                                                                          | 1    | Destino do mesmo parceiro para `o-01` (CT-03 f)                                                                         |

### 3.3 Pares para TEF

| Par           | Mesmo parceiro | Resultado esperado (fonte)                                                                |
| ------------- | -------------- | ----------------------------------------------------------------------------------------- |
| `l-02 → l-03` | sim            | Efetiva (CT-01 a)                                                                         |
| `l-02 → l-02` | sim            | `422 destino_invalido` (CT-04 c)                                                          |
| `l-02 → o-02` | não            | `404 destino_inexistente` (CT-04 b; decisão do Tide 22/12: TEF não vai a outro parceiro)  |
| `l-05 → l-03` | sim            | R$ 100,01: `422 saldo_insuficiente` (CT-03 a)                                             |
| `l-06 → l-03` | sim            | R$ 200,00 recusa; R$ 100,00 efetiva (CT-03 b)                                             |
| `l-07 → l-03` | sim            | `422 conta_indisponivel` (CT-03 c)                                                        |
| `l-09 → l-03` | sim            | `422 conta_indisponivel` (CT-03 d)                                                        |
| `l-02 → l-07` | sim            | Efetiva: destino bloqueado recebe (CT-03 e)                                               |
| `l-02 → l-08` | sim            | `404 destino_inexistente` (CT-03 e)                                                       |
| `l-02 → l-09` | sim            | Recusa; **código a verificar** (CT-03, pergunta 1 das transferências; pergunta P4 abaixo) |
| `o-01 → o-03` | sim            | R$ 10.000,01: `422 valor_acima_do_limite` (CT-03 f)                                       |

Limites por operação e do período (CT-05 b, CT-06) dependem das tabelas de limite do SDD-04 (3.4 a 3.6), que o Core ainda não tem: entram na Fase 2, com os valores dos próprios critérios (por operação R$ 20.000,00 no diurno; total diurno R$ 50.000,00), em contas novas `l-13` e `l-14` criadas no PR da CT-06. Pergunta P7.

## 4. Lançamentos

Todo lançamento da massa segue o padrão que a semente já usa: uma **operação** `abertura`, módulo `semente`, ator `sistema:semente`, com a contrapartida na conta interna `interna:<parceiro>:abertura`. Assim o razão fecha em zero por operação e o saldo da conta é o `saldoApos` do último lançamento. Ids determinísticos: `<conta>-NNNN` (por exemplo `l-12-0731`), sem sorteio.

### 4.1 `l-01`: extrato paginado e totais (números exatos)

| Grupo    | Quantidade | Data contábil                                | Canal / tipo              | Valor (cada) | Soma      |
| -------- | ---------- | -------------------------------------------- | ------------------------- | ------------ | --------- |
| Abertura | 1          | hoje − 40 dias (fora da janela padrão de 30) | `Crédito` / Saldo inicial | `+200000`    | `+200000` |
| Entradas | 25         | hoje − 29 a hoje, intercaladas               | `Pix` / Pix recebido      | `+10000`     | `+250000` |
| Saídas   | 20         | hoje − 29 a hoje, intercaladas               | `TED` / TED enviada       | `−11000`     | `−220000` |

Na consulta padrão (últimos 30 dias): total **45**, página 1 com 20, página 3 com 5, página 4 vazia com total 45 (CC-H08 a); saldo inicial **R$ 2.000,00**, final **R$ 2.300,00**, entradas R$ 2.500,00, saídas R$ 2.200,00; com filtro de tipo "Pix recebido" os saldos inicial e final não mudam (CC-H08 e). Regra para o QA: **ninguém movimenta `l-01`**; se uma rodada movimentar por engano, o próximo `reset` desfaz.

### 4.2 `l-12`: volume e filtros

- **1.200 lançamentos** de hoje − 399 a hoje (3 por dia), o primeiro um crédito de abertura de `5000000` (R$ 50.000,00) em hoje − 399.
- Canais em rodízio fixo: `Pix`, `TED`, `TEF`, `Boleto`, `Tarifa`, `Crédito`. Entradas e saídas alternadas; valor de cada lançamento por fórmula determinística (por exemplo `100 + (i × 7919) mod 50000` centavos), com o gerador garantindo que o saldo nunca fica negativo (CHECK de `core.conta`). O saldo final é o que a fórmula der; o teste da semente o calcula e confere.
- **Bordas fixas** para o filtro de valor (CC-H08 b), na janela padrão: saídas de exatamente `−10000` e `−50000` (entram), `−9999` e `−50001` (ficam fora).
- **Busca sem acento** (CC-RN-48): contrapartes com acento, como "Padaria São João Fictícia" e "Açougue Fictício", encontradas por "sao joao" e "acougue".
- Período: consulta de 366 dias aceita; de 400 dias, `400 entrada_invalida` (CC-H08 c).

### 4.3 Demais contas

Abertura de crédito igual ao saldo da tabela 3.1 (uma operação). `l-08`: abertura `+30000`, saídas `−10000` e `−20000`, depois situação `encerrada`. `l-11`: entrada `+5000` e saída `−5000`. Contas com saldo 0 e "0 lançamentos" não têm nenhum.

**Totais da massa:** 1.263 lançamentos de cliente (46 + 1.200 + 17), mais as contrapartidas internas.

## 5. Cobrança e Pix

### 5.1 Cobrança (Fase 2: cartões COB-M1 e COB-M2 do mapa P196; ajuste T-C2)

**Regras desta seção** (mapa P196, 4.2 e 5.3; decisão técnica do orquestrador de 23/12, reversível):

- **Contas próprias.** A cobrança **não** usa `l-01` (só leitura), `l-02` (origem das TEF, saldo exato), `o-01`, nenhuma outra conta das seções 3.1 e 3.2, nem as contas que o plano do QA independente cria pelas APIs. A liquidação credita só as contas de cobrança, e nenhum saldo esperado de Contas, Transferências ou do plano muda.
- **Parceiros.** `aurora-teste` (massa principal) e `cometa-teste` (isolamento), os mesmos dos cenários de QA da cobrança (P168, 0.2). Convivência com o plano do QA independente: pergunta P8.
- **Ids e números de conta** são dados no cartão COB-M1 (mapa 5.3). Abaixo, cada conta tem um rótulo provisório (`COB-A`, `COB-AB`, `COB-C`).
- **Onde mora.** `apps/core/src/cobranca/semente-cobranca.ts` e o teste dele, do COB-M1 e depois do COB-M2. `semente.ts` não é editado pela massa: o COB-BASE deixa a importação pronta. A chave continua `CORE_SEMENTE_QA=1`.
- **Sem tarifa** (D6 do mapa): nenhuma linha de tarifa na massa. **Nenhuma conta de cobrança bloqueada** até a fatia BS-1 de Contas (Q-C4 do mapa).
- **Documento dos pagadores:** a RN-CC02-01 exige CPF ou CNPJ com dígito válido, e a regra 7.2 usa dígito errado de propósito. Fica com a **Q-C3 do mapa** (ainda com o Tide; recomendação: lista curta de documentos válidos conferida pelo Tide, só na semente, nunca em log, trilha ou resposta guardada). Até a resposta, o COB-M1 não começa.
- O que já existe (`core.boleto_simulado`, 4 boletos da `demo`) não muda até o COB-F5.

**COB-M1** (depois do COB-BASE e da Q-C3; usado pelo QA da onda 1: frentes C, D e E)

| Item                                                                                                                                                              | Parceiro       | Quantidade e valores                                                                                                         | Para qual cenário (P168)                                         |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- | ---------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Conta `COB-A`, "Atlas Comércio Fictícia Ltda", `ativa`, com Master "Master Atlas Fictício(a)"                                                                     | `aurora-teste` | saldo 0; empresa com CNPJ pela regra 7.2 (a empresa não é pagador)                                                           | todas as rotas `IB`                                              |
| Conta `COB-AB`, "Empresa Cobrança Abertura Fictícia Ltda", `em_abertura`, sem Master                                                                              | `aurora-teste` | saldo 0                                                                                                                      | QA-CC03-8, até existir conta bloqueada                           |
| Cedentes "Faturamento Principal Fictício" (código 1) e "Loja Filial Fictícia" (código 2) em `COB-A`                                                               | `aurora-teste` | nosso número a partir de `0000000001` (10 dígitos)                                                                           | QA-CC01-1, QA-CC03-*, QA-CX05-1                                  |
| Cedente "Cedente Esgotado Fictício" (código 3) em `COB-A`                                                                                                         | `aurora-teste` | último nosso número `9999999999`                                                                                             | QA-CC01-5                                                        |
| Conta `COB-C`, "Empresa Cometa Cobrança Fictícia Ltda", `ativa`, com Master, e um cedente                                                                         | `cometa-teste` | saldo 0                                                                                                                      | isolamento: QA-CC01-4, QA-CC18-3                                 |
| Pagadores de `COB-A`: "Nova Rota Transportes Fictícia Ltda" (PJ, contato "Marina Duarte Fictícia"), "Ateliê Verde Fictício ME" (PJ), "Helena Prado Fictícia" (PF) | `aurora-teste` | documentos pela Q-C3; e-mails `@exemplo.invalid`                                                                             | CC-02, CC-03, QA-CC10-7 e 8                                      |
| Grupo "Clientes Fictícios" com os três pagadores                                                                                                                  | `aurora-teste` | 1                                                                                                                            | CC-02                                                            |
| Boleto `em_registro`                                                                                                                                              | `aurora-teste` | `125000`, vencimento hoje + 5; o envio fica pendente (o registrador o processa na primeira rodada, salvo comando M3 do mock) | QA-CC05-4, QA-CC16-3                                             |
| Boleto `aberto` a vencer                                                                                                                                          | `aurora-teste` | `125000`, hoje + 5                                                                                                           | CC-07 (`a-vencer`), CC-08 (cancelar)                             |
| Boleto `aberto` vencido                                                                                                                                           | `aurora-teste` | `100000`, hoje − 3                                                                                                           | CC-07 (`vencido`), CC-09 (abater `20000` aceita; `99950` recusa) |
| Boleto `recusado`                                                                                                                                                 | `aurora-teste` | `84390`, motivo `"Recusa fictícia do mock"`                                                                                  | CC-05 (fora da lista padrão, nosso número gasto)                 |
| Boleto `cancelado`                                                                                                                                                | `aurora-teste` | `50000`                                                                                                                      | CC-08 (não volta a "a vencer")                                   |
| Boleto de `COB-C`                                                                                                                                                 | `cometa-teste` | `125000`, hoje + 5 (mesmo valor e data do a vencer de `COB-A`)                                                               | isolamento de carteira                                           |
| Feriado fictício "Feriado Fictício de Teste" em `core.feriado`                                                                                                    | plataforma     | 1, numa data relativa a hoje que é o vencimento de um boleto `aberto` de `COB-A`                                             | QA-CC06-6                                                        |

O feriado fictício vale para todos os parceiros do mesmo banco (a tabela é de plataforma, sem `parceiro_id`): por isso só entra com `CORE_SEMENTE_QA=1`, nunca na `demo` nem em produção.

**COB-M2** (depois das migrações da onda 2; usado pelo QA das frentes F, G e H)

| Item                                                | Quantidade e valores                                                                                                                              | Para qual cenário (P168)             |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| Boleto `pago` de `COB-A`                            | `289900`, pago por `receberBaixa` com a operação `compensacao_boleto` (crédito em `COB-A`, débito em `interna:aurora-teste:cobranca`), sem tarifa | CC-07 (`pago`), QA-CC14-2, QA-CC16-4 |
| Boleto de Helena Prado (PF) vencido há 7 dias       | `100000`                                                                                                                                          | QA-CC10-1, QA-CC10-7                 |
| Boleto de Helena Prado (PF) já protestado           | `100000`, vencido                                                                                                                                 | QA-CC07-2, QA-CC09-7                 |
| Pendência `valor_divergente` aberta                 | esperado `102333`, pago `100000`                                                                                                                  | CC-14                                |
| Links de `COB-A`: ativo, vencido, pago e desativado | 4, "Link Fictício NN", `40000`                                                                                                                    | CC-17                                |

**Teste da semente de cobrança:** rodar duas vezes não duplica; o razão fecha em zero por operação; nenhum saldo das seções 3 e 4 muda; nenhum documento real; nenhuma tarifa.

O comportamento do mock da Núclea (aceitar, recusar, indisponível) **não** é massa: é comando de cenário do teste (SDD-07 4.6, resposta B; `mock-nuclea-core.md`, pergunta B). A massa só deixa boletos já em cada situação.

### 5.2 Pix

Não há histórias de Pix do Core escritas (decisão 8: o PO de pagamentos escreve). **Nada de Pix entra na massa** até lá. Quando entrarem, a regra é a da seção 7: chave aleatória fictícia, nunca CPF, e-mail ou telefone reais (pergunta P6).

## 6. Execução

### 6.1 Onde a carga vive

- A massa é **código revisado**: `estadoDaSemente` passa a incluir `lyra-teste` e `orion-teste` quando `massaQa` está ligada (a mesma chave `CORE_SEMENTE_QA=1` de hoje). Sem chave nova, sem script novo, sem SQL à mão. Se o estado da semente ainda não cobrir empresa, habilitação, pedido ou vínculo, o backend amplia o estado da semente para gravá-los pelas mesmas funções de gravação (decisão de implementação, do backend).
- Em desenvolvimento, o mesmo estado sobe nos armazenamentos de arquivo e memória com `CORE_SEMENTE_QA=1`. Ninguém precisa de banco nem de `CORE_DATABASE_URL` para ter a massa.
- **Versão da massa:** uma constante (`massa-v1`, `massa-v2`...) gravada na linha de trilha `semente.restaurar`, para o QA saber qual massa está carregada.

### 6.2 Idempotência (repetir não duplica)

`restaurar` já faz, **numa só transação**: `TRUNCATE` de todas as tabelas do Core com `RESTART IDENTITY`, grava o estado da semente e uma linha de trilha. Por isso:

- Rodar a carga duas, dez vezes deixa **o mesmo conteúdo**: os ids são fixos (`l-01`, `l-12-0731`...), nada é sorteado e nada é acrescentado ao que existia.
- Se a carga falhar no meio, a transação volta e o banco fica como estava.
- O que muda entre duas cargas é só o que depende de "hoje": datas relativas e instantes de efetivação. O teste da semente fixa o relógio e confere contagens, saldos e totais da seção 4.

### 6.3 Recriar do zero

Recriar do zero **é** a mesma carga: `seed` (ou `reset`) apaga tudo o que o Core tem, inclusive o que o QA criou pelas APIs, e regrava a semente completa. Não existe "limpar só a massa" nem `DELETE` parcial (o `core_app` nem tem `DELETE`, P4). Avisar o QA antes, como já diz o README da homologação.

### 6.4 Como entra na homologação

1. A mudança da semente vai por PR revisado para a `develop`, com o teste da semente (contagens, saldos, razão fechando em zero, nenhum CNPJ com dígito verificador válido).
2. A gravação no banco de homologação é **só** pelo fluxo "Homologação (banco)", ação `seed`, disparado a partir da `develop` e liberado no **Approve and deploy** do GitHub. Nunca à mão, nunca de máquina local, nunca com `HML_DATABASE_URL_MIGRACAO` fora da esteira.
3. Depois, ação `verificar` (smoke e conferência de leitura do QA).
4. A homologação nunca recebe dado real: a semente é a única fonte de dados que não vem das APIs, e ela só tem o que está neste documento.

**Divergência a resolver (pergunta P1):** o fluxo atual manda a ação `seed` para o ambiente `homologacao-qa`, **sem aprovador** (comentário no `homologacao-banco.yml`, "decisão do Tide, 22/12"), enquanto a decisão 6 de 22/12 diz que gravar na homologação continua passando pelo Approve and deploy. Este desenho segue a decisão 6 até o Tide dizer qual vale.

## 7. Privacidade

### 7.1 Regras

- **Todos os dados são inventados.** Nomes com "Fictícia/Fictício", endereços "Rua Fictícia, NNN", contrapartes inventadas. Nenhum nome, documento, conta, chave Pix ou e-mail de pessoa ou empresa real, nem marca do protótipo.
- **Sem CPF.** Nenhuma pessoa da massa tem CPF (o `vinculo_master` não guarda documento).
- **Sem segredo no Git.** A semente não contém URL, senha, token nem string de conexão. Os segredos da homologação continuam só no GitHub e no Render, pelos nomes do README.
- **Sem `CORE_DATABASE_URL`** neste trabalho e na carga: a carga usa só a esteira (seção 6.4).
- A massa fica idêntica no Git e no banco: qualquer pessoa confere o que foi gravado lendo a semente.

### 7.2 CNPJ fictício

O contrato aceita qualquer sequência de 14 dígitos (`cnpjSchema` em `packages/contratos/src/core-empresa.ts` não confere o dígito verificador). A massa usa raiz `99000NNN`, filial `0001` e **o primeiro dígito verificador igual ao correto + 1 (mod 10)**. Um CNPJ com dígito verificador inválido não pode pertencer a ninguém. O teste da semente confere que nenhum CNPJ da massa tem dígito válido. Se um dia o Core passar a validar o dígito, a regra muda (pergunta P2).

Os CNPJs do plano do QA independente (`11222333000181` e outros) não são desta massa e ficam como estão.

**Pagadores da cobrança (T-C2):** a regra acima vale para as empresas da massa, inclusive as donas das contas de cobrança. O documento dos **pagadores** (5.1) espera a Q-C3 do mapa P196: se o Tide aceitar documentos válidos, eles ficam numa lista à parte, conferida por ele, e o teste da semente passa a excluir só essa lista da conferência "nenhum documento com dígito válido".

## 8. Impacto e ordem

- **Backend (Core):** amplia `estadoDaSemente` e seu teste (Fase 1 primeiro: `lyra-teste`, `orion-teste`, empresas, pedidos, contas `em_abertura` e `ativa`, Masters, lançamentos de 4.1 e 4.2). Fase 2 vai no PR de cada história (CC-H05, CC-H07, CT-06, cobrança, Pix).
- **QA:** usa `lyra-teste` e `orion-teste` para os cenários das histórias; o plano independente segue nos parceiros dele. Cobrança: contas próprias em `aurora-teste` e `cometa-teste` (5.1, T-C2; P8).
- **Backend (cobrança):** COB-M1 e COB-M2 escrevem só `apps/core/src/cobranca/semente-cobranca.ts` e o teste dele (mapa P196, 4.2).
- **Esteira:** nenhuma mudança neste cartão; só a resposta da P1 pode pedir um ajuste no fluxo, em cartão do orquestrador.
- **Front-web, front-mobile, BFF:** nenhum.
- **Contratos:** nenhum.

## 9. Perguntas ao Tide (cada uma com recomendação)

1. **P1. A ação `seed` passa ou não pelo Approve and deploy?** O fluxo hoje usa `homologacao-qa`, sem aprovador; a decisão 6 diz que passa. **Recomendação:** voltar `seed` ao ambiente `homologacao` (com aprovação), como diz a decisão 6: custa um clique por rodada e garante que nenhuma carga entra sem o Tide ver. Alternativa: manter sem aprovador só para a mesma versão de massa já aprovada uma vez.
2. **P2. CNPJ da massa com dígito verificador inválido de propósito?** **Recomendação:** sim, enquanto o contrato não validar o dígito; é a única forma de garantir que não coincide com uma empresa real. Se o Core passar a validar, usar números válidos de uma lista curta conferida pelo Tide.
3. **P3. 1.200 lançamentos em 400 dias bastam para o volume do extrato?** Não há meta de tempo de resposta (Q15 das histórias de contas). **Recomendação:** sim para a massa de QA; teste de carga com volume maior é outro cartão, fora da semente, para não deixar a carga lenta.
4. **P4. Qual a resposta da TEF para destino `em_abertura`?** Está como "verificar" na CT-03 (pergunta 1 das transferências). **Recomendação:** `404 destino_inexistente`, igual ao destino encerrado, para não revelar contas que o cliente ainda não vê. A massa já tem o par `l-02 → l-09`; só o resultado esperado espera a resposta.
5. **P5. Os nomes `lyra-teste` e `orion-teste` e a separação do plano do QA independente estão bons?** **Recomendação:** sim; misturar a massa nos parceiros `aurora-teste` e `cometa-teste` mudaria os saldos esperados (plano, 3.3). (T-C2: a cobrança é a exceção decidida pelo orquestrador, em contas próprias; ver P8.)
6. **P8. Massa de cobrança em `aurora-teste` e `cometa-teste` (T-C2, 23/12).** O orquestrador decidiu (reversível) que a massa de cobrança fica nesses dois parceiros, em contas próprias, e o mapa P196 (5.3) falava em `lyra-teste` e `orion-teste`. Contas próprias resolvem os saldos esperados, mas não tudo: o plano do QA independente (2.3) supõe `aurora-teste` **sem habilitação, empresa nem conta** até o J-04a (o J-01 (a) e o J-02 (a) testam isso), e conta de cliente na semente exige empresa e pedido. Uma carga com `CORE_SEMENTE_QA=1` que crie `COB-A` em `aurora-teste` muda o ponto de partida do J-01 e do J-02 (a) e acrescenta contas às listas da retaguarda. **Recomendação:** pôr as contas próprias de cobrança em `lyra-teste` (principal) e `orion-teste` (isolamento), como o mapa diz, e ajustar só o nome do parceiro no P168 (0.2); se a decisão ficar, o plano do QA independente precisa de um ajuste próprio (J-01 e J-02 (a) num parceiro sem massa) antes da primeira carga do COB-M1. Quem decide: Tide, com o orquestrador.
7. **P6. Formato das chaves Pix fictícias, quando as histórias existirem.** **Recomendação:** só chave aleatória fictícia; nunca CPF, CNPJ, e-mail ou telefone, nem em formato válido.
8. **P7. Valores de limite da massa (Fase 2).** **Recomendação:** usar os valores dos critérios da CT-06 (por operação R$ 20.000,00 no diurno; total diurno R$ 50.000,00) até o padrão do parceiro ser decidido (perguntas 2 e 3 das transferências).

## 10. Normas

Este desenho não aplica norma regulatória: trata só de dado fictício de teste. Se o Tide quiser registrar o enquadramento de privacidade (LGPD) de não usar dado real em teste: **verificar** com o jurídico; nenhuma fonte oficial foi consultada para este documento.

## 11. O que este documento não faz

Não escreve código, contrato, migração, script nem fluxo da esteira; não cria cartão; não mexe no Program Board; não libera nada para a fila nem para a `main`.
