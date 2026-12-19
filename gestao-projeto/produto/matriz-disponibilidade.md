# Matriz de disponibilidade e dependências do parceiro

**Para:** Tide · **Data:** 19/12/2026 · **Cartão:** P99-PM-MATRIZ-DISPONIBILIDADE · **Épico:** CORE-PARECER · **Item do parecer:** DOC-04 · **Autor:** PM

## Para que serve

O parecer independente de 19/12 apontou que a documentação mistura quatro coisas: o que **aparece na demonstração**, o que está **implementado e verificado**, o que é **alvo** (desenhado, não construído) e o que **depende de um parceiro** externo. Esta matriz separa as quatro, tema por tema, e diz de onde saiu cada afirmação. Ela não cria regra nem decisão: onde não há evidência, está escrito **sem evidência** e a pergunta vai para o Tide (seção 4).

## Como ler

**Termos.** "Parceiro" tem dois sentidos nos documentos. Em todo o core, **parceiro** é o cliente white-label (o tenant) [ESP §3, isolamento]. Nesta matriz, **parceiro externo** é quem tem a licença e a infraestrutura regulada que o produto não tem sozinho: a instituição que mantém a conta e o razão oficiais, o liquidante, o participante do SPI e do DICT, a registradora de cobrança. **Sinergia** é a empresa dona do produto e da retaguarda [02-decisoes, linha 21].

**As quatro colunas.**

| Coluna                        | Critério usado                                                                                                                                                                                                                                                                                                                            |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Em demonstração**           | Dá para ver e clicar hoje. Dado inventado, no navegador ou num arquivo JSON local. Nada é dinheiro real [INV, "Como ler"].                                                                                                                                                                                                                |
| **Implementado e verificado** | Existe código fora do navegador (BFF e core) **e** teste automatizado que cobre o caminho. "Verificado" quer dizer só isso: **teste automatizado existe**. Nenhum item foi verificado em ambiente com dinheiro, parceiro externo, homologação ou operação real. Este cartão não rodou testes: confiou na contagem do inventário [INV §5]. |
| **Alvo**                      | Descrito em SDD, ainda não construído. Todos os SDDs são **proposta** [INV, "Como ler"].                                                                                                                                                                                                                                                  |
| **Depende do parceiro**       | Só funciona de verdade com sistema, contrato, licença ou homologação de terceiro.                                                                                                                                                                                                                                                         |

**Fontes (siglas).** `INV` = `arquitetura/inventario.md` (retrato de 19/12, base `origin/develop`); `ESP` = `arquitetura/especificacao-core.md`; `SDD-nn` = `arquitetura/sdd/`; `UML-Pix` = `arquitetura/uml/sequencia-pix.md`; `02-decisoes` = `gestao-projeto/02-decisoes.md`; caminhos de código entre crases. Citação sem seção vale para o documento todo.

## 1. Resumo em uma tabela

| Tema            | Em demonstração                   | Implementado e verificado                                                 | Alvo                                                  | Depende do parceiro                          |
| --------------- | --------------------------------- | ------------------------------------------------------------------------- | ----------------------------------------------------- | -------------------------------------------- |
| Saldo e extrato | Sim, no IB e no app               | **Sim, só aqui**, no caminho IB → BFF → core em arquivo                   | Postgres, paginação, saldos separados                 | Razão e conta oficiais: sem evidência        |
| Transferências  | Sim (TEF, TED, agendada, limites) | Só **TEF imediata** entre contas da sessão                                | TED, agendamento, limites no core                     | Liquidante da TED (SPB): sem evidência       |
| Pix             | Sim, tudo no navegador            | **Não**                                                                   | Pix no core, DICT e SPI por portas                    | SPI, DICT, ISPB próprio: sem evidência       |
| Boleto e DDA    | Sim, no navegador                 | **Não** (existe só compensação de boleto de demonstração pela retaguarda) | Consulta à base, pagamento, DDA                       | Base centralizada, liquidante: sem evidência |
| Cobrança        | Sim, no navegador                 | **Não**                                                                   | Emissão, registro, liquidação, links                  | Registradora: sem evidência                  |
| Aprovações      | Sim, no navegador                 | **Não**                                                                   | Fila no core (SDD-04) e workflow da Sinergia (SDD-08) | Não se aplica a regra; ver nota na seção 2.6 |
| Retaguarda      | Sim, 3 telas                      | Parcial: 3 telas e 2 testes de unidade, sem login                         | BFF próprio, login, motivo, 10 telas                  | Operação real 24 h: sem evidência            |
| CMS             | Sim, guarda e devolve marca       | Parcial: grava marca em arquivo, 1 teste, sem login                       | BFF do CMS, workflow, `core.cms_*`                    | Nenhum identificado                          |
| Comercial       | Sim, landing e editor             | Parcial: o editor grava no CMS; contato não é enviado                     | Envio do pedido ao BFF (SDD-B2)                       | Nenhum identificado                          |

Fontes: seções 2.1 a 2.9 abaixo, cada uma com a fonte de cada célula.

## 2. Matriz por tema

Cada tema tem duas tabelas: a das quatro colunas e a de **quem fornece o quê**, com integração, homologação e operação separadas.

**Regra de leitura para as tabelas "quem fornece".** Onde está "Sinergia (proposto)", é o que o SDD descreve como alvo, não algo contratado. Onde está "sem evidência", nenhum documento do repositório diz quem é. Isso nunca significa "ninguém": significa que a pergunta é do Tide (seção 4).

### 2.1 Saldo e extrato

| Coluna                    | Conteúdo                                                                                                                                                                                                                                                                                                               | Fonte                                                                              |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| Em demonstração           | IB lista contas, saldo e lançamentos pelo BFF e pelo core simulado; o app faz o mesmo. Tarifas são simuladas no navegador. Sessão fixa `usuario-demo` ou `usuario-atlas`, sem login real.                                                                                                                              | INV §2.1, §2.4, §2.5, §6.1; `apps/ib/src/servicos/api/contas.ts`, `lancamentos.ts` |
| Implementado e verificado | `GET` de contas, saldo e lançamentos no BFF e no core; centavos inteiros; saldo não fica negativo; teste no BFF (1 arquivo, com core falso), no core (1 arquivo) e e2e `e2e/api` e `e2e/ponta-a-ponta`. **Limite:** o core guarda em arquivo JSON, sem trava de banco, sem partidas dobradas, sem trilha. Não é razão. | INV §2.5, §2.7 ("Já certo" e "Falta"), §5                                          |
| Alvo                      | Saldos contábil, bloqueado e disponível; extrato paginado no banco com totais; bloqueio e liberação; tarifário; Multicontas; Postgres no Supabase.                                                                                                                                                                     | ESP §2 (Contas e extrato), §4.2 ordem 5; SDD-03                                    |
| Depende do parceiro       | A conta e o saldo **oficiais** do cliente: sem evidência. Sobre o número da conta, o SDD-03 só pede "Confirmar o formato com quem fará a integração com o banco liquidante": trata do formato do número, não de quem é o titular da conta.                                                                             | SDD-03 D3-11                                                                       |

| Quem fornece        | Hoje                                 | Alvo                                                                                                                                                                        | Fonte                              |
| ------------------- | ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| Canal               | Sinergia (IB web, app)               | Sinergia, um BFF para web e app                                                                                                                                             | INV §2; ESP §1                     |
| Razão de referência | Arquivo JSON do core simulado        | Tabelas `lancamento` e `operacao` do core, no Supabase, partidas dobradas. Se esse razão é **o** razão oficial ou espelho do de uma instituição regulada: **sem evidência** | INV §2.7; ESP §3                   |
| Conta               | Registro na semente do core          | Registro `conta` no core. Quem é a instituição titular da conta de pagamento: **sem evidência**                                                                             | `apps/core/src/semente.ts`; SDD-03 |
| Liquidação          | Não se aplica (só movimento interno) | Não se aplica ao saldo e extrato                                                                                                                                            | ESP §2                             |

| Etapa       | Estado                                                                     |
| ----------- | -------------------------------------------------------------------------- |
| Integração  | Interna entre apps; nenhuma com parceiro externo (INV §1)                  |
| Homologação | Sem evidência de homologação com ninguém                                   |
| Operação    | Sem evidência; o core não tem autenticação, nem trilha, nem log (INV §2.7) |

### 2.2 Transferências (TEF e TED)

| Coluna                    | Conteúdo                                                                                                                                                                                                                            | Fonte                                                                              |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| Em demonstração           | TEF, TED, agendamento, limites, favorecidos e consulta de titular, tudo simulado no navegador. No app, a "tela de Pix" faz TEF.                                                                                                     | INV §2.1, §2.4, §6.1; `simulado/transferencias.ts`, `limites.ts`, `favorecidos.ts` |
| Implementado e verificado | **Só TEF imediata entre contas da própria sessão**: `POST /api/contas/{id}/transferencias` → `POST /core/transferencias`. Idempotência por chave (`409 chave_em_uso`). O BFF responde `501` para o resto. Testes: os mesmos de 2.1. | INV §2.1, §2.5, §2.7; `apps/bff/src/servidor.ts`                                   |
| Alvo                      | TEF e TED, imediatas e agendadas; limites por conta, tipo, pessoa e período; alçada; faixas de aprovação; favorecidos.                                                                                                              | ESP §2; SDD-04                                                                     |
| Depende do parceiro       | TED real: o liquidante (banco liquidante, PSTI ou provedor) **não está escolhido**; a integração com o SPB é "SDD de integração, fora da fila".                                                                                     | SDD-04 §1 e D4-01; ESP A8                                                          |

| Quem fornece        | Hoje         | Alvo                                                                      | Fonte                      |
| ------------------- | ------------ | ------------------------------------------------------------------------- | -------------------------- |
| Canal               | Sinergia     | Sinergia                                                                  | INV §2                     |
| Razão de referência | Arquivo JSON | Core (Postgres); conta interna `interna:{p}:ted_saida` como trânsito      | ESP §3; SDD-04 §3.12       |
| Conta               | Semente      | Core; titular regulado: sem evidência                                     | SDD-04                     |
| Liquidação          | Nenhuma real | Porta `Liquidante` **simulada** na v1; liquidante real: **sem evidência** | ESP §1; SDD-04 §5.1, D4-01 |

| Etapa       | Estado                                                                                            |
| ----------- | ------------------------------------------------------------------------------------------------- |
| Integração  | TEF: interna. TED: porta simulada; real não desenhada (SDD-04 §1)                                 |
| Homologação | Sem evidência                                                                                     |
| Operação    | Sem evidência; TED recebida de outro banco e conciliação de `ted_saida` ficam fora (SDD-04 D4-01) |

### 2.3 Pix

| Coluna                    | Conteúdo                                                                                                                                                                                                                                                                                                                     | Fonte                                                                      |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Em demonstração           | Chaves, consulta, envio, QR, agendamento, devolução, cobrança Pix: tudo em `apps/ib/src/demo/pix.ts` e `simulado/pix.ts`, no navegador. EndToEndId com ISPB zerado `00000000`. No app, Pix só abre aviso.                                                                                                                    | INV §2.1, §2.4, §6.1; SDD-05 (divergências, linha do ISPB e `demo/pix.ts`) |
| Implementado e verificado | **Nada.** O BFF responde `501` em `/pix/*` e o core não conhece Pix. Existem testes e e2e do Pix (10 arquivos), mas testam a simulação do navegador.                                                                                                                                                                         | UML-Pix, "Hoje × alvo"; INV §2.5, §5, §6.1 ("tudo")                        |
| Alvo                      | Pix no core com chaves, consulta, envio por chave e dados bancários, liquidação interna e pelo SPI, "em verificação", recebimento, QR estático e dinâmico, agendado, devolução, MED. Portas `Dict` e `Spi` **simuladas** na v1.                                                                                              | UML-Pix §1 a §6; SDD-05 §1, §5.9                                           |
| Depende do parceiro       | **Tudo o que é Pix real**: participação no SPI e no DICT (direta ou por outro participante), ISPB próprio, homologação no Bacen, conformidade do MED e dos prazos. Os prazos marcados "verificar" ficam em configuração. **A demonstração não prova nada disto**: o SPI e o DICT da demonstração são código nosso, sem rede. | UML-Pix §1, §7; SDD-05 §1, §3.16; ESP A8                                   |

| Quem fornece        | Hoje                                 | Alvo                                                                                         | Fonte                                 |
| ------------------- | ------------------------------------ | -------------------------------------------------------------------------------------------- | ------------------------------------- |
| Canal               | Sinergia (navegador)                 | Sinergia (IB, app, BFF)                                                                      | UML-Pix §1                            |
| Razão de referência | Nenhum: o envio "não lança no razão" | Core, com `interna:{p}:pix` como contrapartida do SPI                                        | SDD-05 (tabela do que existe); ESP §3 |
| Conta               | Semente                              | Core; chave Pix ligada a conta do core. Quem detém a conta perante o DICT: **sem evidência** | SDD-05 §3                             |
| Liquidação          | Nenhuma                              | Interna no mesmo parceiro; pelo SPI nos outros casos. Participante do SPI: **sem evidência** | UML-Pix §3, §4; ESP §2                |

| Etapa       | Estado                                                                                                                               |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Integração  | Porta simulada. Integração real com SPI e DICT é decisão aberta (ESP A8: "abrir um SDD por sistema quando houver acesso e contrato") |
| Homologação | Sem evidência. Nenhum documento fala em certificação, ambiente de homologação do Bacen nem prazo                                     |
| Operação    | Sem evidência. A retaguarda só concilia `em_verificacao` no desenho (UML-Pix §5); nada disso existe                                  |

### 2.4 Pagamento de boleto e DDA

| Coluna                    | Conteúdo                                                                                                                                                                                                                                                                           | Fonte                                                         |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| Em demonstração           | Pagar boleto, agendar, lote e DDA no navegador; encargos calculados no navegador.                                                                                                                                                                                                  | INV §2.1, §6.1; SDD-06 §1; `simulado/pagamentos.ts`, `dda.ts` |
| Implementado e verificado | **Nada de pagamento.** O que existe no core é a lista de boletos de demonstração e a "compensação" feita pelo botão da retaguarda (`GET /core/admin/boletos`, `POST .../compensar`), com idempotência pelo estado do boleto. Isso é um simulador de evento externo, não pagamento. | INV §2.3, §2.7, §6.1; `apps/core/src/servidor.ts`             |
| Alvo                      | Leitura da linha digitável, consulta à base centralizada, pagamento imediato ou agendado, fila de Aprovações, DDA por empresa. O core deixa de calcular encargos. Convênios e DARF fora da v1.                                                                                     | ESP §2; SDD-06 §1                                             |
| Depende do parceiro       | Base centralizada de boletos (hoje porta `BaseBoletos` simulada) e liquidante do boleto (`LiquidanteBoleto` simulada). Integração real com a Núclea está fora da v1. Quem fornece cada um: **sem evidência**.                                                                      | ESP §1, §2, A8; SDD-06 §1, §5.1                               |

| Quem fornece        | Hoje                                     | Alvo                                               | Fonte     |
| ------------------- | ---------------------------------------- | -------------------------------------------------- | --------- |
| Canal               | Sinergia                                 | Sinergia                                           | INV §2    |
| Razão de referência | Arquivo JSON (saldo muda na compensação) | Core, conta interna `:boleto_saida`                | ESP §3    |
| Conta               | Semente                                  | Core                                               | SDD-06    |
| Liquidação          | Nenhuma real                             | Porta simulada; liquidante real: **sem evidência** | SDD-06 §1 |

| Etapa       | Estado                                                                                                               |
| ----------- | -------------------------------------------------------------------------------------------------------------------- |
| Integração  | Portas simuladas; real fora da v1 (ESP §1)                                                                           |
| Homologação | Sem evidência                                                                                                        |
| Operação    | Sem evidência; o `LiquidanteBoleto` real exige a regra do VR-Boleto e devolução (SDD-06 §1), sem fornecedor definido |

### 2.5 Cobrança

| Coluna                    | Conteúdo                                                                                                                                                                                                          | Fonte                                                       |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| Em demonstração           | Emissão, instruções, links de pagamento, no navegador.                                                                                                                                                            | INV §2.1, §6.1; `simulado/cobranca.ts`, `linksPagamento.ts` |
| Implementado e verificado | **Nada.** Não há BFF nem core de cobrança. Os 7 e2e de cobrança testam a simulação.                                                                                                                               | INV §5, §6.1 ("não há")                                     |
| Alvo                      | Cedentes, nosso número único, emissão simples, parcelada e recorrente (até 120 boletos), registro, instruções, liquidação com partidas dobradas, pendência de conciliação, links de pagamento com página pública. | ESP §2; SDD-07 §1                                           |
| Depende do parceiro       | Registradora de cobrança (porta `Registradora`, simulada); CNAB e integração com a Núclea fora da v1. Quem registra: **sem evidência**.                                                                           | ESP §1, §2; SDD-07 §1                                       |

| Quem fornece        | Hoje     | Alvo                                                                                    | Fonte     |
| ------------------- | -------- | --------------------------------------------------------------------------------------- | --------- |
| Canal               | Sinergia | Sinergia                                                                                | INV §2    |
| Razão de referência | Nenhum   | Core; liquidação credita a conta em partidas dobradas                                   | ESP §2    |
| Conta               | Semente  | Core (conta do beneficiário)                                                            | SDD-07    |
| Liquidação          | Nenhuma  | Pagamento do boleto vem da rede de cobrança via registradora: **sem evidência** de quem | SDD-07 §1 |

| Etapa       | Estado                                                                                            |
| ----------- | ------------------------------------------------------------------------------------------------- |
| Integração  | Porta simulada                                                                                    |
| Homologação | Sem evidência                                                                                     |
| Operação    | Sem evidência; conciliação de pagamento duplicado ou de valor diferente desenhada, não construída |

### 2.6 Aprovações

| Coluna                    | Conteúdo                                                                                                                                                                                                                                                                | Fonte                        |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------- |
| Em demonstração           | Fila de Aprovações do IB, em `simulado/aprovacoes.ts`, no navegador. No app, Aprovações só abre aviso.                                                                                                                                                                  | INV §2.1, §2.4, §6.1         |
| Implementado e verificado | **Nada.** Existem 6 e2e e testes unitários, sobre a simulação. Não há fila no core.                                                                                                                                                                                     | INV §2.1, §5, §6.1           |
| Alvo                      | Duas coisas distintas: (1) fila de Aprovações **do cliente** no core, genérica (Pix, boleto, cobrança enfileiram nela), com N aprovações por faixa e "quem inicia não aprova"; (2) **workflow da Sinergia**, motor separado, para mudanças de parceiro e configuração.  | ESP §2; SDD-04 §1; SDD-08 §1 |
| Depende do parceiro       | A regra é do produto, não depende de parceiro externo. Dúvida de negócio: no mercado de BaaS o banco parceiro aprova mudança de recursos e limites; hoje a decisão é que **a Sinergia aprova**. Se um banco parceiro real impuser aprovação própria: **sem evidência**. | 02-decisoes, linha 21        |

| Quem fornece        | Hoje          | Alvo                                                                | Fonte               |
| ------------------- | ------------- | ------------------------------------------------------------------- | ------------------- |
| Canal               | Sinergia      | Sinergia (IB, app; retaguarda para o workflow)                      | ESP §2              |
| Razão de referência | Não se aplica | Não se aplica; a execução depois de aprovada lança no razão do core | SDD-04              |
| Conta               | Não se aplica | Alçada ligada ao vínculo da pessoa com a conta                      | ESP §2 (Permissões) |
| Liquidação          | Não se aplica | Herdada do tipo de operação aprovada                                | SDD-04              |

| Etapa       | Estado                                                                                                                                             |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Integração  | Não se aplica                                                                                                                                      |
| Homologação | Não se aplica, salvo se um parceiro externo exigir (sem evidência)                                                                                 |
| Operação    | Dúvidas abertas: V-1 (quem roda o workflow), V-4 (limite recusa ou vai à fila) e V-5 (ajuste e estorno sem workflow na v1) esperam o Tide (ESP §6) |

### 2.7 Retaguarda

| Coluna                    | Conteúdo                                                                                                                                                                                                                                                                                                              | Fonte                                |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| Em demonstração           | Três telas: contas com ajuste de saldo, boletos em aberto com "compensar", restaurar semente. Roda na porta base + 10.                                                                                                                                                                                                | INV §2.3, §3                         |
| Implementado e verificado | Parcial. As três telas chamam o core direto (`/core/admin/*`), com 2 testes de unidade e e2e `e2e/retaguarda`. **Sem login, sem operador, sem autenticação no core, ajuste sem idempotência.** O que existe contradiz o desenho: DI-01 aberta.                                                                        | INV §2.3, §2.7, §7 DI-01             |
| Alvo                      | `apps/bff-retaguarda` (base + 12), login do operador, `X-Motivo` obrigatório, 10 telas, workflow da Sinergia, tela Logs, conciliação do Pix, tarifário. Nada disso existe.                                                                                                                                            | INV §2.3, §6; SDD-B3; SDD-08; SDD-10 |
| Depende do parceiro       | Quem opera de verdade (equipe, turnos, conciliação com o SPI, tratamento de MED, atendimento a fraude): **sem evidência**. Também está em aberto se o parceiro white-label (tenant) terá operadores próprios na retaguarda (02-decisoes, linha 227, está como pergunta); sobre o parceiro externo: **sem evidência**. | 02-decisoes, linha 227; UML-Pix §5   |

| Quem fornece        | Hoje          | Alvo                                             | Fonte                 |
| ------------------- | ------------- | ------------------------------------------------ | --------------------- |
| Canal               | Sinergia      | Sinergia                                         | 02-decisoes, linha 21 |
| Razão de referência | Arquivo JSON  | Core                                             | ESP §3                |
| Conta               | Semente       | Core                                             | ESP §2                |
| Liquidação          | Não se aplica | Conciliação com SPI e liquidantes: sem evidência | UML-Pix §5            |

| Etapa       | Estado                                                                               |
| ----------- | ------------------------------------------------------------------------------------ |
| Integração  | Core direto, sem BFF; proibido no alvo (INV DI-01)                                   |
| Homologação | Não se aplica                                                                        |
| Operação    | Sem evidência. Nenhum ambiente com dado real antes da etapa M3 do SDD-B3 (INV DI-01) |

### 2.8 CMS

| Coluna                    | Conteúdo                                                                                                                                                                                                                      | Fonte                                                |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| Em demonstração           | Guarda a marca montada na vitrine e a devolve ao IB. Não há telas do CMS.                                                                                                                                                     | INV §2.6, §6 (diagrama)                              |
| Implementado e verificado | Parcial. `POST`, `GET`, `PUT /api/cms/marcas`, com validação (imagem até 2 MB, SVG seguro), fila que serializa escrita, 1 teste. **Sem login**: quem souber o id lê e altera a marca. Grava em `apps/cms/.dados/marcas.json`. | INV §2.6; `apps/cms/src/servidor.ts`, `validacao.ts` |
| Alvo                      | BFF do CMS com login e SSO da retaguarda, Novo parceiro, Base de parceiros, rascunho, versões e publicação pelo workflow; marca no `core.cms_*`, só o core grava.                                                             | INV §2.6; SDD-B4; ESP §2 (BFFs)                      |
| Depende do parceiro       | Nenhum parceiro externo identificado. A marca vem do cliente white-label; as lojas de aplicativos entram no cadastro do parceiro (SDD-09), sem evidência de quem publica.                                                     | SDD-09 (status dos apps nas lojas)                   |

| Quem fornece        | Hoje          | Alvo          | Fonte    |
| ------------------- | ------------- | ------------- | -------- |
| Canal               | Sinergia      | Sinergia      | INV §2.6 |
| Razão de referência | Não se aplica | Não se aplica | —        |
| Conta               | Não se aplica | Não se aplica | —        |
| Liquidação          | Não se aplica | Não se aplica | —        |

| Etapa       | Estado                                                                                          |
| ----------- | ----------------------------------------------------------------------------------------------- |
| Integração  | IB lê a marca direto do CMS (DI-03 aberta)                                                      |
| Homologação | Não se aplica                                                                                   |
| Operação    | Sem evidência de quem publica e aprova a marca em produção além do desenho do workflow (SDD-08) |

### 2.9 Comercial

| Coluna                    | Conteúdo                                                                                                                                                             | Fonte                    |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ |
| Em demonstração           | Landing e editor "Monte seu banco"; a prévia mostra o IB de verdade em modo simulado. É também a porta de entrada do ambiente de dev, com proxy para os outros apps. | INV §2.2, §3             |
| Implementado e verificado | Parcial. O editor grava a marca no CMS. O **formulário de contato não é enviado a nenhum servidor**. 3 testes de unidade e e2e `e2e/vitrine` e `e2e/contato`.        | INV §2.2                 |
| Alvo                      | Envio do pedido (lead mais marca) ao BFF, que grava no core e manda e-mail simulado; prévia com telas próprias.                                                      | INV §2.2; SDD-B2; ESP §2 |
| Depende do parceiro       | Nenhum parceiro externo identificado. O envio de e-mail real e o pré-cadastro do parceiro: sem evidência.                                                            | SDD-B2; SDD-09           |

| Quem fornece        | Hoje          | Alvo                                                | Fonte     |
| ------------------- | ------------- | --------------------------------------------------- | --------- |
| Canal               | Sinergia      | Sinergia, dentro do `apps/bff` (recomendação B2-01) | INV DI-04 |
| Razão de referência | Não se aplica | Não se aplica                                       | —         |
| Conta               | Não se aplica | Não se aplica                                       | —         |
| Liquidação          | Não se aplica | Não se aplica                                       | —         |

| Etapa       | Estado                               |
| ----------- | ------------------------------------ |
| Integração  | Proxy de desenvolvimento (INV DI-07) |
| Homologação | Não se aplica                        |
| Operação    | Sem evidência                        |

## 3. O que a demonstração **não** promete

Para quem for apresentar o produto, estas frases são o limite do que os documentos sustentam:

1. **DICT e SPI.** Não temos acesso, certificado nem participação. Existem as portas `Dict` e `Spi` desenhadas, e as duas serão **simuladas** na v1 [UML-Pix §1; ESP §1]. Nada na demonstração toca a rede do Bacen.
2. **Conformidade.** Nenhum documento afirma conformidade com o regulamento do Pix, a regulação de pagamentos, PLD/FT, LGPD ou o prazo legal de guarda. Os prazos "verificar" do Pix ficam em configuração [SDD-05 §3.16]; o prazo de guarda da trilha é dúvida V-8 [ESP §6].
3. **Dinheiro real.** Todo valor da demonstração é inventado. O core guarda em arquivo JSON, sem autenticação nem trilha [INV §2.7].
4. **Operação real.** Não existe operação, conciliação, suporte ou monitoração. A hospedagem do core também está em aberto (ESP A6).
5. **Provedor.** Nenhum documento nomeia o banco, a instituição de pagamento, o liquidante, a registradora ou a base de boletos. Qualquer frase que sugira um deles é **sem evidência**.

## 4. Dúvidas para o Tide

Cada item é decisão de negócio ou de contrato e só o Tide responde. Sem a resposta, a coluna "depende do parceiro" fica como está.

| #    | Dúvida                                                                                                                                     | Afeta                      | Por quê                                                                              |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------- | ------------------------------------------------------------------------------------ |
| M-01 | Quem é a instituição regulada que mantém a conta e o razão oficiais dos clientes? O razão do core é o oficial ou um espelho?               | Todos os temas financeiros | Não há documento que nomeie ou descreva o provedor (seções 2.1 a 2.6).               |
| M-02 | Quem será o liquidante da TED e do boleto (banco liquidante, PSTI, provedor)?                                                              | Transferências, boleto     | SDD-04 D4-01 está **aberta**; SDD-03 D3-11 também a menciona.                        |
| M-03 | A Sinergia entra no SPI e no DICT como participante direto, ou por um participante? Quem fornece o ISPB de cada parceiro white-label?      | Pix                        | SDD-05 exige `pix.ispb` por parceiro; demo usa fictício (D5-02). ESP A8 está aberta. |
| M-04 | Quem será a registradora de cobrança e a base de boletos (Núclea ou outra)?                                                                | Boleto, cobrança           | Fora da v1 por decisão do arquiteto, sem provedor escolhido (ESP §1).                |
| M-05 | Quem faz a homologação e a certificação de cada integração, e em que ordem?                                                                | Pix, TED, boleto, cobrança | Nenhum documento fala em homologação.                                                |
| M-06 | Quem opera depois da entrega: conciliação, MED, fraude, atendimento? A retaguarda é só da Sinergia ou o parceiro white-label também opera? | Retaguarda                 | 02-decisoes, linha 227, deixa a segunda parte como pergunta.                         |
| M-07 | Se um banco parceiro real exigir aprovar mudança de limite ou recurso, a decisão "só a Sinergia aprova" continua valendo?                  | Aprovações                 | 02-decisoes, linha 21, registra a decisão com a ressalva de mercado.                 |
| M-08 | Confirma que a diferença entre "recusa" (TED, TEF, Pix) e "vai à fila" (boleto, DDA) acima do limite é intencional (V-4)?                  | Transferências, boleto     | ESP §6, V-4, decisão do Tide.                                                        |
| M-09 | Aceita que o texto de venda e a demonstração usem as frases da seção 3?                                                                    | Comercial                  | Evita promessa de acesso, conformidade ou operação que a documentação não sustenta.  |

## 5. Como manter

Atualizar esta matriz quando: um tema mudar de coluna (por exemplo, o BFF passar a atender o Pix), uma dúvida da seção 4 for respondida, ou o inventário for refeito. Regra de ouro: nada vai para "implementado e verificado" sem **código fora do navegador, teste que cobre o caminho e o arquivo citado**. Nada sai de "sem evidência" sem um documento ou arquivo que o diga.
