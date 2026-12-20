# Especificação do core

**Para:** Tide, leitura de ponta a ponta antes do desenvolvimento · **Data:** 19/12/2026 · **Cartão:** P93-ARQ-ESPECIFICACAO-CORE · **Autor:** arquiteto

Este documento resume os SDDs do core (`gestao-projeto/arquitetura/sdd/`) num lugar só. Ele não substitui os SDDs: cada módulo e cada regra aponta o SDD e a seção de onde saiu, no formato **[SDD-NN §x]**. Onde dois SDDs dizem coisas diferentes, está marcado como **Dúvida** e traz uma recomendação (seção 6).

## Visão geral

```mermaid
flowchart LR
  subgraph Telas
    IB["IB web"]
    APP["App"]
    RET["Retaguarda (Sinergia)"]
    CMS["CMS"]
  end
  subgraph BFFs
    BFF["BFF dos clientes<br/>(IB web e app)"]
    BRET["BFF da retaguarda"]
    BCMS["Servidor do CMS"]
  end
  subgraph CORE["Core (Node + TypeScript, /core/v1)"]
    FUND["Fundação<br/>dinheiro, razão, idempotência,<br/>trava, erros, trilha"]
    ID["Identidade e permissões"]
    CON["Contas, extrato, tarifas"]
    TRF["Transferências, limites,<br/>fila de Aprovações"]
    PIX["Pix"]
    BOL["Pagamento de boleto e DDA"]
    COB["Cobrança"]
    WF["Workflow da Sinergia<br/>e parceiro"]
    LOG["Logs e compliance"]
  end
  DB[("Supabase / PostgreSQL<br/>esquema core")]
  EXT["Portas externas (simuladas na v1)<br/>SPI e DICT, base de boletos,<br/>liquidante, registradora"]

  IB --> BFF
  APP --> BFF
  RET --> BRET
  CMS --> BCMS
  BFF -- "token de serviço" --> CORE
  BRET -- "token de serviço + motivo" --> CORE
  BCMS -- "token de serviço" --> CORE
  CORE --> DB
  CORE --> EXT
```

Telas nunca falam com o core: só os BFFs falam, cada um com o seu token de serviço [SDD-00 §2.1]. O core não tem usuário final; quem age chega no cabeçalho `X-Ator`, posto pelo BFF a partir da sessão [SDD-00 §4.1, R-18].

**O site Comercial não aparece aqui de propósito.** Ele é uma solução independente (Tide, 19/12): não fala com o core, com BFF nenhum, com o CMS, com o IB nem com a retaguarda, e usa só os componentes compartilhados (`@ib/ui`, `@ib/tema`). O pedido do Monte seu banco sai do servidor do próprio Comercial por e-mail à Sinergia, que o importa na retaguarda fora do Comercial [SDD-B2]. O core não tem rota, tabela, token nem ator do Comercial.

---

## 1. Resumo executivo

**O que o core faz.** O core é o único lugar que guarda e muda dinheiro e cadastro. Ele mantém as contas e o razão (os lançamentos), executa transferência, Pix, pagamento de boleto e cobrança, aplica limites, alçadas e aprovações, guarda quem pode o quê em cada conta, controla as mudanças da Sinergia que precisam de aprovação e registra tudo numa trilha que não pode ser alterada. Tudo isso vale para vários parceiros ao mesmo tempo, sem que um enxergue o outro [SDD-00 §1].

**Como ele garante que nenhum centavo aparece ou some.** Em todo o core: valor sempre em centavos inteiros; todo movimento é um lançamento que nunca é editado nem apagado; cada operação soma zero (partidas dobradas); toda escrita usa uma chave de idempotência e trava as contas envolvidas; a linha de trilha é gravada na mesma transação da mudança [SDD-00 §1, §5, §6].

**Decisões já tomadas.** Core em **Node com TypeScript** (Tide, 18/12; a comparação com C# está fechada) [SDD-00, Fontes]. **Um BFF só** para IB web e app; o canal chega no cabeçalho `X-Canal` e o core só o grava [SDD-00 §2.1]. Banco no **Supabase**, num esquema próprio (`core`) que a API automática do Supabase não expõe [SDD-00 §3.1, P2]. O contrato é escrito em zod em `packages/contratos`, e o OpenAPI é gerado a partir dele [SDD-00 §4.4].

**O que o core não faz.**

- Não tem tela nem login de tela. Login, sessão de navegador, menu, conversão de reais para centavos e cache ficam nos BFFs [SDD-00 §5, R-04; SDD-B1].
- Não fala com sistemas externos de verdade na v1. SPI e DICT (Pix), a base centralizada de boletos, o liquidante de TED e a registradora de cobrança ficam atrás de **portas** com uma implementação simulada, que depois troca pela real sem mudar as tabelas [SDD-04 §1; SDD-05 §1; SDD-06 §1; SDD-07 §1].
- Não guarda marca, cores nem textos do parceiro: isso é do CMS [SDD-00 §8].
- Não tem regra de negócio dentro do banco: sem funções nem gatilhos. Só restrições de integridade [SDD-00 §3.1, P1].
- Fica fora da v1: cheque especial, Pix Automático, arrecadação (convênios e DARF), CNAB, integração real com Núclea, SPB e SPI [SDD-03 §1; SDD-05 §1; SDD-06 §1; SDD-07 §1].

**Onde estamos.** Hoje existe um core simulado (`apps/core`) que guarda tudo num arquivo JSON, e o IB usa simulados no navegador para Pix, limites, aprovações e boletos. A construção troca isso aos poucos, sem quebrar o IB (seção 4) [SDD-00 §10].

---

## 2. Módulos do core

Cada módulo tem o seu SDD, com tabelas, rotas, regras, testes e etapas. Os SDD-01, 02 e 09 não foram resumidos seção a seção neste cartão; o parágrafo deles se baseia no que os outros SDDs usam deles e na introdução de cada um.

**Fundação** [SDD-00 §1, §3, §4]. É a base que todos os outros usam e não repetem. Define as tabelas de base: `parceiro` (mínimo), `parceiro_configuracao` (versionada), `conta` (mínimo), `operacao` (um fato de negócio, que o comprovante identifica), `lancamento` (o movimento numa conta), `idempotencia`, `trilha` e `trilha_selo`. Define também o prefixo `/core/v1`, os cabeçalhos obrigatórios (`Authorization`, `X-Parceiro`, `X-Ator`, `X-Motivo`, `X-Canal`, `Idempotency-Key`), o formato único de erro (`erroCoreSchema`) com o catálogo de códigos, o registro de rotas `rotasCoreV1` (de onde saem o roteamento e o OpenAPI) e a configuração por parceiro (fuso, banco, canais, produtos ligados e valor máximo por operação) [SDD-00 §8].

**Identidade e multi-tenant** [SDD-01]. Guarda o parceiro completo, a empresa, a pessoa, o vínculo da pessoa com uma conta e a sessão. A pessoa tem **uma identidade por CPF**, mas só vê as contas do parceiro do domínio em que entrou. O login usa CPF, senha e token, e a sessão chega ao core pelo cabeçalho `X-Sessao`. Também cuida da suspensão de parceiro ou de empresa e da confirmação por senha e token que as operações de dinheiro pedem [SDD-00 Fontes; SDD-03 Fontes; SDD-04 §4].

**Permissões** [SDD-02]. Tem o catálogo de áreas e caixas da matriz (Visualizar, Incluir, Aprovar...), Master e Operador, a alçada de cada pessoa em cada conta e as funções `pode()`, `podeAprovar()` e `dentroDaAlcada()`. O BFF confere em toda rota e o core confere de novo nas escritas. Mudança de permissão vale **no próximo login**, porque a sessão leva uma fotografia do acesso [SDD-00 §2.2; SDD-04 Fontes].

**Contas e extrato** [SDD-03 §1, §3, §4]. Completa a conta com empresa, modelo (movimento ou escrow) e situação (ativa, bloqueada, encerrada). Separa três saldos: **contábil**, **bloqueado** e **disponível** (contábil menos bloqueado); todo débito olha o disponível. O extrato tem filtros e paginação feitos no banco, com totais e saldos inicial e final do período. Inclui bloqueio e liberação de saldo (judicial, administrativo, garantia), o **tarifário** (perfis versionados, gratuidades por mês, mensalidade, tarifa pendente, isenção) e o consolidado Multicontas. O cliente só lê; abrir conta, mudar a situação, bloquear e mexer no tarifário são ações da retaguarda.

**Transferências, limites e Aprovações** [SDD-04 §1, §3, §4]. Cobre TEF (mesmo banco e mesmo parceiro) e TED, imediatas ou agendadas, a consulta de titular e os favorecidos. Também cobre os **limites** por conta, tipo, pessoa (PF ou PJ) e período (diurno e noturno), com o Alterar de Limites e o pedido de aumento. Aqui moram a **alçada** de quem inicia, as **faixas de aprovação** por conta (quantas aprovações cada faixa de valor exige, Q14.4) e a **fila de Aprovações** do IB. Essa fila é **genérica**: Pix, boleto e instruções de cobrança enfileiram nela, e cada tipo traz o seu executor. A tarefa de agendados também mora aqui e é reaproveitada pelos outros módulos. A TED sai por uma porta `Liquidante`, simulada na v1.

**Pix** [SDD-05 §1, §3, §4]. Cobre as chaves (cadastro, validação de posse, exclusão, portabilidade, reivindicação), a consulta de chave antes de pagar e o envio por chave, dados bancários, QR Code ou Copia e Cola. A liquidação é interna quando as duas pontas são do mesmo parceiro e passa pelo SPI nos outros casos. O módulo também cobre recebimento, QR de cobrança (estático e dinâmico), agendamento único e recorrente, devolução e MED. Usa os limites, a alçada e a fila do SDD-04. DICT e SPI são simulados, atrás das portas `Dict` e `Spi`. Os prazos que o PO marcou como "verificar" ficam na configuração do parceiro, para que a conferência com a norma mude um número e não o código [SDD-05 §3.16].

**Pagamento de boleto e DDA** [SDD-06 §1, §3, §4]. O core lê a linha digitável ou o código de barras, **consulta a base centralizada** (porta `BaseBoletos`, simulada), paga na hora ou agenda, sozinho ou pela fila de Aprovações, e liquida pela porta `LiquidanteBoleto`. O valor debitado é o da base no momento do débito; o agendado consulta a base de novo no dia. O core não calcula encargos: o cálculo sai do navegador e vai para o simulador da base. O DDA cobre adesão por empresa, carga dos boletos e pagamento de um ou vários. Convênios e DARF ficam fora.

**Cobrança** [SDD-07 §1, §3, §4]. O cliente como **beneficiário**: cedentes, nosso número que nunca se repete, pagadores e grupos, emissão (simples, parcelada e recorrente, até 120 boletos por pedido), linha digitável e código de barras, registro por uma porta `Registradora` (simulada), encargos em centavos e instruções (baixa, prorrogação, abatimento, protesto, negativação, troca de cedente), que vão para a fila quando a alçada pede. A liquidação credita a conta em partidas dobradas; pagamento duplicado ou de valor diferente vira **pendência de conciliação**. Inclui links de pagamento com página pública.

**Workflow de aprovação da Sinergia** [SDD-08 §1, §3, §4]. É um motor **separado** da fila do IB. Tem papéis configuráveis (gerente comercial, diretor comercial, diretor operacional, CEO/COO), um fluxo versionado por tipo de mudança e a **solicitação**, que fica Pendente até a última caixinha ser marcada. Os aprovadores decidem **em paralelo**, e a reprovação **reabre a mesma solicitação**. Quando o último aprova, o core aplica a mudança sozinho, na mesma transação. As rotas diretas de escrita de parceiro e configuração deixam de existir: só o aplicador do workflow escreve [SDD-08 §4.2].

**Parceiro e Parametrizações** [SDD-09]. Guarda o cadastro único do parceiro que a retaguarda opera: CNPJ, contatos, domínio, canais, produtos e situação, que agora vai de `em_implantacao` a `encerrado` (substitui o `ativo`/`suspenso` do SDD-00). Separa os campos que só a retaguarda edita dos de marca e conteúdo, que só o CMS edita. Cobre o pré-preenchimento pelo pedido do Monte seu banco (SDD-B2), o pacote de onboarding (ADR-002) e o status dos apps nas lojas. As mudanças passam pelo workflow do SDD-08.

**Logs e compliance** [SDD-10 §1, §3, §4]. Antes de abrir qualquer dado de cliente, a Sinergia informa **motivo e categoria**. Esse "acesso aberto" (`acesso_cliente`) vale por um prazo curto e cobre uma empresa, uma conta ou uma pessoa. O módulo fecha o catálogo de ações da trilha, classifica cada rota pelo dado que devolve (nenhum, agregado, lista, detalhe), registra as recusas, oferece a consulta e a exportação na tela Logs e o Histórico da conta no IB, e confere a integridade da trilha com âncora diária.

**BFFs (fora do core, para referência).** BFF dos clientes [SDD-B1], BFF da retaguarda [SDD-B3] e servidor do CMS [SDD-B4]. Eles aplicam e repassam as regras do core; não inventam regra e não guardam dado próprio (Tide, 19/12). O SDD-B2 não descreve mais um BFF: descreve o servidor do próprio Comercial, que não fala com o core.

---

## 3. Regras que valem para todo o core

Cada módulo herda estas regras e não as repete. Quem descumprir uma delas tem defeito, mesmo que o teste do módulo passe.

**Dinheiro em centavos.** Todo valor no core, no contrato e no banco é **inteiro em centavos**: `bigint` no banco e o tipo `Centavos` no TypeScript, que recusa o que não for inteiro seguro e nunca arredonda calado. Os campos terminam em `Centavos`. A conversão de reais para centavos acontece **só no BFF** [SDD-00 §5, R-01, R-02, R-04; §3.1, P6]. Conta com fração (tarifa percentual, juros, rateio) arredonda **uma vez, no fim**, pela regra "metade para o par"; no rateio, o resto é distribuído centavo a centavo [SDD-00 §5, R-03; D-05]. A cobrança usa a mesma regra em cada encargo [SDD-07, Fontes V3].

**Partidas dobradas.** Toda operação grava lançamentos que **somam zero**. A transferência debita A e credita B. Ajuste, compensação, tarifa, TED e Pix pelo SPI usam como contrapartida uma **conta interna** do parceiro (`interna:{parceiro}:ajustes`, `:tarifas`, `:ted_saida`, `:pix`, `:boleto_saida`...). Com isso, a soma dos saldos de um parceiro é sempre zero, o que dá uma conferência diária barata [SDD-00 §3.3, R-08; SDD-03 §3.5; SDD-04 §3.12; SDD-05 §3.14; SDD-06 §3.9].

**Nada é editado nem apagado.** Um lançamento nunca muda. A correção é um **estorno**: uma operação nova com os sinais trocados, e só um estorno por operação [SDD-00 §5, R-05, R-10]. O papel do core no banco não tem `DELETE` em tabela nenhuma; as tabelas de registro só aceitam inclusão, e as de estado só aceitam `UPDATE` em colunas listadas [SDD-00 §3.1, P4; §3.4]. Cada módulo publica a sua tabela de privilégios [SDD-03 §3.6; SDD-04 §3.12; SDD-05 §3.15; SDD-06 §3.9; SDD-07 §3.16; SDD-08 §3.10].

**Saldo e trava de conta.** O saldo só muda na mesma transação que grava o lançamento, e conta de cliente nunca fica negativa [SDD-00 §5, R-06, R-09]. Toda escrita que mexe em saldo trava as contas com `FOR UPDATE`, **sempre em ordem crescente de id**, para não haver impasse. Se a trava não sair em 2 s, a resposta é `503 tente_novamente`; em caso de impasse, o core repete a transação até 3 vezes [SDD-00 §6.1]. Débito olha o **disponível** (saldo menos bloqueios) [SDD-03 §3.1].

**Idempotência.** Toda escrita exige `Idempotency-Key`. O front gera uma chave por clique em "Confirmar" e repete a mesma chave em cada nova tentativa [SDD-00 §5, R-14; §6.2]. Funciona assim:

- Mesma chave com o mesmo pedido: o core devolve a mesma resposta, sem gravar de novo.
- Mesma chave com outro pedido, ou vinda de outra pessoa: `409 chave_em_uso`.
- Erro de negócio (`409`, `422`) fica guardado e se repete igual; para tentar de novo, é preciso chave nova.

A linha de idempotência entra na mesma transação da operação [SDD-00 §6.2].

**Tudo numa transação só.** Operação, lançamentos, saldos novos, idempotência e trilha são gravados juntos; se um falhar, nada fica [SDD-00 §5, R-16].

**Trilha.** Toda mudança e todo acesso da Sinergia a dado de cliente viram uma linha em `core.trilha`, com quem, o quê, quando, de onde e por quê, na mesma transação [SDD-00 §3.2, §9]. A trilha só recebe inclusões, é **selada em lote** a cada minuto (corrente de SHA-256) e conferida todo dia [SDD-00 §9.3; SDD-10 §3.3, §3.4]. As ações vêm de um **catálogo fechado** [SDD-10 §3.1]. Nunca entram na trilha CPF aberto, senha, token, `Authorization`, cookie, número de cartão nem imagem [SDD-00 §5, R-15; SDD-10 §3.1]. A leitura que o próprio cliente faz no IB não vai para a trilha, só para o log técnico, de 30 dias [SDD-00 §9.2].

**Motivo antes de abrir dado de cliente.** A Sinergia tem acesso total, mas **toda** leitura de dado de cliente pela retaguarda precisa de motivo (cabeçalho `X-Acesso` de um acesso aberto, ou `X-Motivo` avulso) e grava `acesso_dado_cliente`. Escrita sobre dado de cliente sempre pede `X-Motivo` [SDD-00 §5, R-17; SDD-10 §4.1, §4.4].

**Isolamento por parceiro.** Toda tabela de negócio tem `parceiro_id`. Toda consulta passa pelo repositório escopado (`repositorio.doParceiro(id)`), e não existe método que consulte sem parceiro, salvo as rotas `/admin` com motivo [SDD-00 §3.1, P5; §5, R-17]. Conta de outro parceiro responde `404 conta_inexistente`, igual a uma conta que não existe, para não revelar nada [SDD-00 §5, R-11]. Políticas de linha (RLS) por `parceiro_id` são a segunda camada; dependem da D-02 [SDD-00 §3.1, P3a; SDD-10 §3.6].

**Segurança da chamada.** O core só aceita chamada com token de serviço, comparado em tempo constante, e escuta só na rede interna. Rotas `/admin` só aceitam o token da retaguarda [SDD-00 §5, R-21; §6.5]. O core recusa identidade no corpo do pedido: o ator vem só do cabeçalho [SDD-00 §5, R-18]. Rotas de simulação (compensar boleto, executar agendados, Pix recebido de outro banco) só existem com `CORE_AMBIENTE=demo` [SDD-00 §5, R-23; SDD-04 §4.3; SDD-05 §4.4; SDD-06 §4.3].

**Configuração por parceiro.** Cada mudança é uma nova versão validada por schema e gravada com motivo. Os módulos acrescentam campos com valor padrão. Produto desligado responde `403 produto_indisponivel`, e valor acima do teto da plataforma responde `422 valor_acima_do_limite` [SDD-00 §8, R-19, R-20; SDD-04 §3.10; SDD-05 §3.16; SDD-06 §3.8; SDD-07 §4.7].

**Contrato.** Toda rota está em `rotasCoreV1`, com schemas zod de `packages/contratos`. O OpenAPI é gerado desse registro e versionado, e um teste falha se os dois divergirem. Rota fora do registro responde `404` (o padrão é negar) [SDD-00 §4.3, §4.4]. Mudança que quebra cria `/core/v2` [SDD-00 §4.1].

---

## 4. Etapas de construção

### 4.1 Fundação: F0 a F6

Cada etapa é um cartão que entra sozinho na `develop` com `npm run check` verde e **não muda o que o IB mostra**, salvo onde está dito [SDD-00 §10.2].

| Etapa  | O que se constrói                                                                                                                                                                                                                                       | Quem                      | O que o Tide vê                                                                                                                                                      |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **F0** | Contratos da fundação (`core-fundacao.ts`, `rotasCoreV1`) e o gerador do OpenAPI com o teste de divergência                                                                                                                                             | arquiteto                 | Nada na tela. No repositório aparece o arquivo `openapi/core.v1.json`, que descreve o core inteiro.                                                                  |
| **F1** | Core ainda em arquivo, mas com as regras novas: centavos, partidas dobradas com contas internas, operação e saldo após cada lançamento, idempotência em toda escrita, estorno, erro novo, `/core/v1` (a rota antiga continua como apelido), log técnico | backend                   | Nada muda no IB. Os testes de hoje passam sem mudança, e a soma dos saldos de cada parceiro dá zero.                                                                 |
| **F2** | Migração SQL `0001_fundacao`, papéis e privilégios no Supabase, repositório Postgres                                                                                                                                                                    | backend                   | As tabelas aparecem no Supabase (esquema `core`). A mesma suíte de testes passa em arquivo e em Postgres.                                                            |
| **F3** | Importador único do `core.json` para o Postgres; cada lançamento antigo vira uma operação `migracao` com contrapartida                                                                                                                                  | backend                   | Saldo de cada conta no Postgres igual ao do arquivo.                                                                                                                 |
| **F4** | Tokens de serviço e cabeçalhos (`X-Parceiro`, `X-Ator`, `X-Canal`, `Idempotency-Key`) no BFF; tradução dos códigos novos; autenticação obrigatória                                                                                                      | backend                   | Nada na tela. Chamada sem token recebe `401`.                                                                                                                        |
| **F5** | Ligar `CORE_ARMAZENAMENTO=postgres` no ambiente de demonstração                                                                                                                                                                                         | backend + Tide (ambiente) | **O primeiro marco visível:** o IB e a retaguarda funcionam igual a hoje, mas os dados estão no Supabase. Para voltar atrás, basta trocar a variável para `arquivo`. |
| **F6** | Retirar as rotas `/core/...` sem versão                                                                                                                                                                                                                 | backend                   | Nada. Pré-condição: uma semana sem chamada às rotas antigas no log.                                                                                                  |

Até a F4, cada etapa é só código novo ao lado do antigo, e desfazer é não usar. Na F5, a volta é a variável de ambiente, e os dados no Postgres ficam guardados [SDD-00 §10.2].

### 4.2 Os módulos depois da fundação

Todos os módulos seguem a mesma escada: **0** contrato (arquiteto), **1** core em arquivo, **2** migração e Postgres, **3** semente de demonstração, **4** BFF atrás de uma chave `core|simulado`, **5** IB web, **6** app. Os nomes das etapas são E (SDD-03), T (SDD-04), X (SDD-05), B (SDD-06), CB (SDD-07), W (SDD-08) e L (SDD-10). A ordem segue as dependências entre os SDDs:

| Ordem | Módulo                           | Depende de              | O que o Tide vê ao fim                                                                                                                          |
| ----- | -------------------------------- | ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| 1     | Fundação (F0 a F6)               | —                       | IB igual, dados no Supabase                                                                                                                     |
| 2     | Identidade (SDD-01)              | fundação                | login real por CPF, senha e token; troca de conta; parceiro e empresa suspensos bloqueiam                                                       |
| 3     | Permissões (SDD-02)              | identidade              | menu e botões seguem a matriz gravada no core; mudança vale no próximo login                                                                    |
| 4     | Logs (SDD-10)                    | fundação, identidade    | modal de motivo antes de abrir ficha; tela Logs; Histórico real no IB (L4, depois do design)                                                    |
| 5     | Contas e extrato (SDD-03)        | identidade, permissões  | extrato paginado pelo core; **Tarifas e Multicontas com dado do core** (E3, mudança visível combinada)                                          |
| 6     | Transferências (SDD-04)          | 01, 02, 03              | TED e TEF pelo core; limites, favorecidos e Aprovações deixam o navegador; N aprovações por faixa; quem inicia não aprova (T5 no IB, T6 no app) |
| 7     | Pix (SDD-05)                     | SDD-04                  | Pix lança no razão; posse de chave por código; estados `processando` e `em_verificacao`; devolução pela alçada do vínculo (X5, X6)              |
| 7     | Boleto e DDA (SDD-06)            | SDD-04                  | pagamento consulta a base; o IB para de calcular encargos; adesão ao DDA (B5, B6)                                                               |
| 7     | Cobrança (SDD-07)                | SDD-03 (e a fila do 04) | emissão, instruções, liquidação e links pelo core (CB5)                                                                                         |
| 8     | Workflow e parceiro (SDD-08, 09) | 01, 02                  | caixinhas "falta fulano", caixa de entrada e sino na retaguarda; parceiro novo só entra com os três aprovadores (W5)                            |

Os módulos da linha 7 podem correr em paralelo. A Cobrança pode começar antes do SDD-04 com uma fila mínima atrás da mesma interface [SDD-07, etapa CB2].

---

## 5. Decisões em aberto que travam a construção

As outras dúvidas da seção "Dúvidas em aberto" de cada SDD têm recomendação, e os devs seguem a recomendação até o Tide responder. Aqui estão só as que **param uma etapa** se ninguém decidir.

| #   | Decisão                                                                       | Trava                                             | Recomendação                                                                                                         | Quem decide                           |
| --- | ----------------------------------------------------------------------------- | ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| A1  | Driver de Postgres (dependência nova em `package.json`) [SDD-00 D-01]         | F2 e todas as etapas "2" dos módulos              | `pg` (node-postgres), com executor de migrações próprio, sem outra biblioteca                                        | Tide                                  |
| A2  | Postgres nos testes automáticos (mexe em `.github/`) [SDD-00 D-11]            | F2 (os testes [PG] não rodam no CI)               | contêiner `postgres` no GitHub Actions; local por Supabase CLI ou Docker; testes [PG] pulam com aviso sem a variável | Tide + cartão de devops               |
| A3  | RLS por `parceiro_id` como exceção a "sem regra no banco" [SDD-00 D-02]       | fim do SDD-01 (troca da política `core_app_tudo`) | ligar junto com o SDD-01, com `SET LOCAL app.parceiro_id` na transação                                               | Tide                                  |
| A4  | `CHECK` no banco conta como regra? [SDD-00 D-03]                              | F2 (a migração já usa `CHECK`)                    | permitir `CHECK` simples de integridade; a regra continua escrita e testada no core                                  | Tide                                  |
| A5  | Histórico atual na importação [SDD-00 D-12]                                   | F3                                                | importar como operações `migracao` com contrapartida; descartar só se o histórico de hoje não importar               | Tide                                  |
| A6  | Hospedagem do core e rede interna [SDD-00 D-10]                               | produção (a demonstração não trava)               | mesma região do Supabase, sem endereço público, token de serviço já na F4, mTLS quando a hospedagem for escolhida    | Tide                                  |
| A7  | Papel da Sinergia para ajuste e estorno [SDD-00 D-09]                         | rotas `/admin/ajustes` e `/admin/estornos`        | papel próprio de "operação financeira"; segundo aprovador acima de um valor (ver dúvida V-5)                         | Tide                                  |
| A8  | Integração real com SPI, DICT, Núclea e SPB [SDD-05 §1; SDD-06 §1; SDD-07 §1] | produção (a v1 roda com portas simuladas)         | manter as portas simuladas na v1; abrir um SDD de integração por sistema quando houver acesso e contrato             | Tide                                  |
| A9  | As divergências da seção 6 (V-1 a V-4)                                        | contratos (etapas 0) e regras (etapas 1)          | ver a seção 6                                                                                                        | Tide (V-1, V-4); arquiteto (V-2, V-3) |

---

## 6. Dúvidas: pontos em que os SDDs divergem

Cada item diz onde está a divergência, o que fazer e quem decide. Até a decisão, vale a recomendação.

**V-1. Dúvida: quem roda o workflow da Sinergia, o core ou o BFF da retaguarda?**
O SDD-00 diz que o workflow "é de outro SDD" e que o core só grava a versão já aprovada, chamado pelo BFF da retaguarda [SDD-00 §8]. O SDD-03 e o SDD-10 repetem isso: "workflow é do SDD da retaguarda" [SDD-03 §1, Não entra; SDD-10 §1, Não entra]. Já o SDD-08 põe o motor **no core**, aplica a mudança na última aprovação e **tira** de `rotasCoreV1` as rotas diretas, inclusive `POST /admin/parceiros/{p}/configuracao` do SDD-00 [SDD-08 §1; §4.2], com base na D2 do Tide ("workflow configurável por tipo de mudança, no core").
**Recomendação:** vale o SDD-08, que é o mais novo e segue a decisão do Tide. O SDD-00 §8, o SDD-03 §1 e o SDD-10 §1 recebem uma errata no próximo cartão de cada um. Decide: Tide (confirmar a D2).

**V-2. Dúvida: que erro sai quando falta o motivo?**
O SDD-00 (teste T-37) e o SDD-10 (seção 7) respondem `400 entrada_invalida`, com `detalhes` apontando `X-Motivo`. O SDD-04, o SDD-05, o SDD-06 e o SDD-07 respondem `400 motivo_obrigatorio` [SDD-04 §4.3; SDD-05 §4.3; SDD-06 §4.3; SDD-07 §4.4]. O BFF da retaguarda usa esse erro para abrir o modal de motivo.
**Recomendação:** um código próprio, `motivo_obrigatorio`. Ele já está em quatro SDDs, e o BFF reconhece o caso sem ler `detalhes`. Entra no `codigoErroCoreSchema` na F0 ou na L0, e o SDD-00 (T-37) e o SDD-10 (seção 7) ganham errata. Decide: arquiteto (é contrato), com aviso ao Tide.

**V-3. Dúvida: a numeração das migrações colide.**
Os números se repetem: `0002` para o SDD-01 (identidade) e, na versão anterior, para o SDD-B2 (comercial, que **saiu do core** em 19/12 e não tem mais migração); `0003` para o SDD-02 (permissões), o SDD-03 (contas) e o SDD-10 (compliance) [SDD-03 §3; SDD-01, SDD-02 e SDD-10 nas etapas]. O SDD-06 deixa `00NN` e o SDD-B3 deixa `000N`. O SDD-04 e o SDD-05 dizem que "o executor confere a ordem" [SDD-04 §3.12; SDD-05 §3.15].
**Recomendação:** o número **não** vem do SDD. Cada cartão de migração pega o próximo número livre na `develop` no momento do merge, e o executor de migrações recusa número repetido. A ordem esperada segue a tabela 4.2: fundação, identidade, permissões, compliance, contas, transferências, Pix, boleto, cobrança, workflow, parceiro, retaguarda (sem comercial: o Comercial não tem tabela no core). Decide: arquiteto.

**V-4. Dúvida: operação acima do limite é recusada ou vai para Aprovações?**
TED e TEF são **recusadas** (`422 limite_excedido`), porque "aprovar não aumenta limite" [SDD-04, Divergências; D4-03]. O Pix também recusa [SDD-05 §4.2]. Pagamento de boleto e DDA acima do limite por operação **vão para a fila**, seguindo a matriz 5.2 ("acima da alçada ou do limite vai para Aprovações") [SDD-06, teste TB-39]. Para o cliente, o mesmo limite se comporta de dois jeitos.
**Recomendação:** manter como está (recusa em TED, TEF e Pix; fila em boleto e DDA, que é o texto da matriz), e o Tide confirmar que a diferença é intencional. Se não for, uniformizar na **recusa**: o caminho para mais limite é o Alterar de Limites ou o pedido de aumento [SDD-04 D4-03]. Decide: Tide.

**V-5. Dúvida: ajuste, estorno, encerramento de conta e tarifário passam pelo workflow?**
O SDD-00 recomenda segundo aprovador para ajuste e estorno acima de um valor [SDD-00 D-09]. O SDD-03 manda o tarifário pelo workflow e recomenda o mesmo para encerrar conta e isentar tarifa [SDD-03 §2.2; D3-09; D3-10]. O SDD-08 deixa abertura de conta, ajuste e estorno **fora da v1** [SDD-08 §1, Não entra], e o catálogo de tipos de mudança dele não tem tarifário nem encerramento [SDD-08 §3.3].
**Recomendação:** na v1, essas ações ficam **sem workflow**, protegidas pelo papel "operação financeira" com motivo e trilha. Numa v2, entram como tipos novos no catálogo do SDD-08 (`conta.encerrar`, `tarifario.alterar`, `ajuste.acima_do_teto`), sem mudar o motor. Decide: Tide.

**V-6. Dúvida: quantos chamadores o core tem?**
O SDD-00 fala de **dois** tokens, BFF e retaguarda [SDD-00 §2.1; R-21]. O SDD-08 acrescenta `CORE_TOKEN_CMS` [SDD-08 §4.2; D-03], e o SDD-09 acrescenta `CORE_TOKEN_PIPELINE` [SDD-09]. O Comercial **não tem token** e não chama o core (Tide, 19/12) [SDD-B2].
**Recomendação:** um token por chamador (BFF, retaguarda, CMS, pipeline), cada um com a lista de rotas permitidas declarada em `rotasCoreV1`. O SDD-00 §2.1 e a R-21 ganham errata. Decide: arquiteto, com o ok do Tide para os dois tokens novos (são segredos de ambiente).

**V-7. Dúvida: a tabela de feriados está definida duas vezes.**
O SDD-04 cria `core.feriado` com `data` e `nome` [SDD-04 §3.11]. O SDD-07 cria a mesma tabela com uma coluna a mais, `abrangencia` [SDD-07 §3.14].
**Recomendação:** uma tabela só, com `abrangencia`, criada pela primeira migração que precisar dela (a das transferências). A da cobrança só carrega os anos. Decide: arquiteto.

**V-8. Dúvida: por quanto tempo guardar a trilha: 5 ou 10 anos?**
O E15 (RN-47) fala em "mínimo de 5 anos, verificar"; o SDD-00 recomenda 10 [SDD-00 D-04; SDD-10, Fontes; D-01].
**Recomendação:** não apagar nada na v1 e adotar, como mínimo, 10 anos depois do fim da relação com o cliente, até o jurídico dizer o prazo legal. Isso não trava a construção, porque na v1 nada é apagado. Decide: Tide com o jurídico.

**V-9. Referências desatualizadas (sem impacto em regra).**
O SDD-00 ainda diz que a cobrança é um "SDD próprio (fora da fila)", e hoje ela é o SDD-07 [SDD-00 §1]. O SDD-07 diz que "pagar boleto e DDA" é do SDD-04, e hoje é o SDD-06 [SDD-07 §1]. O SDD-04 cita um "SDD de pagamentos", que é o SDD-06 [SDD-04 §1]. O SDD-00 diz que `operacao.tipo` é `transferencia`, e o SDD-04 troca para `ted` e `tef`, com convivência descrita [SDD-00 §3.2; SDD-04 §3.12].
**Recomendação:** errata no próximo cartão que mexer em cada SDD. Decide: arquiteto.

---

## Onde ler o detalhe

| Assunto                                   | SDD                                       |
| ----------------------------------------- | ----------------------------------------- |
| Fundação (dinheiro, razão, erros, trilha) | `sdd/SDD-00-fundacao.md`                  |
| Parceiro, empresa, pessoa, sessão         | `sdd/SDD-01-multitenant-identidade.md`    |
| Permissões e alçada                       | `sdd/SDD-02-permissoes.md`                |
| Contas, extrato, bloqueios, tarifas       | `sdd/SDD-03-contas-extrato.md`            |
| TED, TEF, limites, fila de Aprovações     | `sdd/SDD-04-transferencias-aprovacoes.md` |
| Pix                                       | `sdd/SDD-05-pix.md`                       |
| Pagamento de boleto e DDA                 | `sdd/SDD-06-boleto-dda.md`                |
| Cobrança e links de pagamento             | `sdd/SDD-07-cobranca.md`                  |
| Workflow de aprovação da Sinergia         | `sdd/SDD-08-workflow-aprovacao.md`        |
| Cadastro do parceiro e Parametrizações    | `sdd/SDD-09-parceiro-parametrizacoes.md`  |
| Logs, motivo, guarda                      | `sdd/SDD-10-logs-compliance.md`           |
| BFFs                                      | `sdd/SDD-B1` a `sdd/SDD-B4`               |
