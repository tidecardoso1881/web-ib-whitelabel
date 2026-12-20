# Pix · Internet Banking (técnica)

- **Produto:** Internet Banking (web e app)
- **Área:** Pix
- **Tipo:** técnica
- **Fontes:** [arquitetura](../../../arquitetura.md), [registro de decisões](../../../02-decisoes.md), [SDD E06](../../../produto/sdd/E06-pix.md), [contrato dos agentes do Pix](../../../produto/pix-contrato.md), [contrato do IB](../../../produto/contrato-ib.md), [`pix.ts`](../../../../packages/contratos/src/pix.ts), [`core-contas.ts`](../../../../packages/contratos/src/core-contas.ts); código conferido em `apps/ib`, `apps/bff` e `apps/core`
- **Estado:** rascunho, para revisão do arquiteto
- **Atualizada em:** 18/12/2026

Versão funcional: [Pix · Internet Banking (funcional)](../funcional/pix.md). As regras de negócio (`RN-xx`) citadas aqui estão lá.

## 1. Visão geral e estado

O Pix do IB é um conjunto de telas (React) que conversa com um serviço `servicos.pix`, definido por um contrato em Zod (`PixServico`). O que está **de pé hoje** e o que a arquitetura **decidiu como alvo** são coisas diferentes, e esta página mantém as duas separadas.

- **Telas.**
  - Hoje: `apps/ib/src/features/pix/`, em computador e tablet.
  - Alvo: IB web e app (React Native com Expo, passo 7).
- **Serviço `servicos.pix`.**
  - Hoje: implementação **simulada no navegador** (`servicos/simulado/pix.ts`), com dados em `localStorage` (`ib:pix:<conta>`, versão 1).
  - Alvo: rotas do BFF que seguem o mesmo contrato.
- **Modo `VITE_SERVICOS=api`.**
  - Hoje: existe, mas todo serviço responde "A API do banco ainda não está disponível."; nenhuma tela chama o BFF.
  - Alvo: o IB chama o BFF.
- **BFF dos clientes.**
  - Hoje: sem nenhuma rota de Pix. Rota desconhecida responde `501 nao_implementado`.
  - Alvo: rotas `/api/contas/{conta}/pix/...`.
- **Core.**
  - Hoje: sem operação de Pix. Tem contas, lançamentos, transferência entre contas e administração.
  - Alvo: operações de Pix, com contrato do core (OpenAPI) ainda **não definido**.
- **Banco de dados.**
  - Hoje: sem tabelas de Pix. O core guarda os dados num arquivo local.
  - Alvo: PostgreSQL do core (Supabase). O modelo físico ficará em `core-banking/`.
- **Regras do BR Code e das chaves.**
  - Hoje: no navegador (`features/pix/lib/`).
  - Alvo: conferidas de novo onde o pedido entra (BFF ou core), porque a arquitetura manda validar todo pedido.

Os diagramas de sequência (seção 5) mostram o **alvo**, com o BFF e o core. O estado atual de cada contêiner está em [Arquitetura C4](../../visao-geral/arquitetura-c4.md).

## 2. Contexto e contêineres

Recorte do C4 nível 2 para o Pix. Linha cheia é o que existe; linha tracejada é o alvo.

```mermaid
flowchart LR
  cliente(["Cliente"])
  ib["IB web<br/>telas do Pix<br/>apps/ib"]
  app["App<br/>passo 7, não iniciado"]
  sim["Serviço simulado<br/>servicos/simulado/pix.ts<br/>localStorage do navegador"]
  bff["BFF dos clientes<br/>rotas do Pix a fazer<br/>apps/bff"]
  core["Core simulado<br/>operações de Pix a fazer<br/>apps/core"]
  banco[("Banco de dados<br/>tabelas do Pix a fazer")]

  cliente --> ib
  cliente -.-> app
  ib -->|"hoje"| sim
  ib -.->|"alvo"| bff
  app -.->|"alvo"| bff
  bff -.->|"alvo"| core
  core -.->|"alvo"| banco

  classDef pessoa fill:#24304A,stroke:#0B1220,color:#FFFFFF
  classDef existe fill:#0B6B6E,stroke:#0A4547,color:#FFFFFF
  classDef alvo fill:#FFFFFF,stroke:#5B6472,color:#1B1B2F,stroke-dasharray:5 4
  class cliente pessoa
  class ib,sim existe
  class app,bff,core,banco alvo
```

## 3. Componentes

Como o Pix está organizado dentro do IB web (caminhos relativos a `apps/ib/src`).

```mermaid
flowchart TB
  rotas["PixRoutes e routes.ts<br/>/banco/pix e as telas filhas"]
  telas["Telas<br/>inicio, pagar, ler-qr, cobrar,<br/>chaves, agendado, extrato, devolver"]
  auth["usePixAuthorize<br/>senha eletrônica e token"]
  lib["lib<br/>chave, brcode, qrImage"]
  conta["usePixConta<br/>painel da conta"]
  serv["servicos.pix<br/>contrato PixServico"]
  sim["Serviço simulado<br/>servicos/simulado/pix.ts"]
  loja["Loja do navegador<br/>demo/pix.ts"]
  outras["Outras áreas<br/>limites, aprovações, lançamentos"]

  rotas --> telas
  telas --> auth
  telas --> lib
  telas --> conta
  telas --> serv
  telas -->|"devolução"| outras
  conta --> serv
  serv --> sim
  sim --> loja
  sim -->|"lê saldo, limite e aprovações"| outras
  loja -->|"movimentos Pix no razão<br/>e limite consumido"| outras
```

Onde está cada parte:

- **`features/pix/PixRoutes.tsx` e `routes.ts`:** registram `/banco/pix` e as telas filhas e centralizam os endereços (`pagarPath`, `devolverPixPath`).
- **`features/pix/` (uma pasta por tela):** `inicio`, `pagar`, `ler-qr`, `cobrar`, `chaves`, `agendado`, `extrato` e `devolver`.
- **`features/pix/components/`:** peças comuns: cabeçalho, cartão, comprovante, QR Code em SVG e `usePixAuthorize`.
- **`features/pix/lib/`:** `chave.ts` (tipo, validação, máscara), `brcode.ts` (monta e lê o BR Code, CRC16) e `qrImage.ts` (lê QR Code de imagem com `jsqr`).
- **`features/pix/usePixConta.ts`:** lê o painel da conta (`servicos.pix.painel`) e recarrega quando algo muda.
- **`servicos/simulado/pix.ts`:** implementação simulada de `PixServico`; valida, aplica as regras de saldo e limite e grava na loja.
- **`demo/pix.ts`:** loja local por conta (`ib:pix:<conta>`), dados iniciais fictícios e as ações de gravação.
- **`packages/contratos/src/pix.ts`:** o contrato, com os schemas Zod e a interface `PixServico`.

## 4. Contratos de API

O contrato está em [`packages/contratos/src/pix.ts`](../../../../packages/contratos/src/pix.ts). Todas as operações são escopadas por conta (`{conta}`).

### 4.1 Operações

Os comentários do contrato trazem as rotas sem o prefixo `/api`; o BFF monta tudo sob `/api` (`/api/contas/{conta}/...`). Cada item mostra a operação (`servicos.pix.*`), a rota, a entrada e a saída.

- **`painel`:** `GET /contas/{conta}/pix/painel`. Entrada: `contaSchema`. Saída: `PixDados` (`painelPixSchema`).
- **`listarChaves`:** `GET /contas/{conta}/pix/chaves`. Entrada: `contaSchema`. Saída: lista de `PixChave`.
- **`cadastrarChave`:** `POST /contas/{conta}/pix/chaves`. Entrada: `cadastrarChavePixSchema`. Saída: `PixChave`.
- **`removerChave`:** `DELETE /contas/{conta}/pix/chaves/{chaveId}`. Entrada: `removerChavePixSchema`. Saída: `{ id }`.
- **`listarCobrancas`:** `GET /contas/{conta}/pix/cobrancas?status=&pagina=&tamanho=`. Entrada: `listarCobrancasPixSchema`. Saída: página de `PixCobranca`.
- **`cobrar`:** `POST /contas/{conta}/pix/cobrancas`. Entrada: `cobrarPixSchema`. Saída: `PixCobranca`.
- **`pagar`:** `POST /contas/{conta}/pix/pagamentos`. Entrada: `pagarPixSchema`. Saída: `PixTransacao`.
- **`listarAgendados`:** `GET /contas/{conta}/pix/agendamentos?status=&pagina=&tamanho=`. Entrada: `listarAgendadosPixSchema`. Saída: página de `PixAgendamento`.
- **`agendar`:** `POST /contas/{conta}/pix/agendamentos`. Entrada: `agendarPixSchema`. Saída: `PixAgendamento`.
- **`atualizarAgendamento`:** `PATCH /contas/{conta}/pix/agendamentos/{agendamentoId}`. Entrada: `atualizarAgendamentoPixSchema`. Saída: `PixAgendamento`.
- **`cancelarAgendamento`:** `DELETE /contas/{conta}/pix/agendamentos/{agendamentoId}`. Entrada: `cancelarAgendamentoPixSchema`. Saída: `PixAgendamento` com status `cancelado`.
- **`disponivelParaDevolucao`:** `GET /contas/{conta}/pix/transacoes/{transacaoId}/devolucoes/disponivel`. Entrada: `consultarDevolucaoPixSchema`. Saída: `{ disponivel }`.
- **`devolver`:** `POST /contas/{conta}/pix/transacoes/{transacaoId}/devolucoes`. Entrada: `devolverPixSchema`. Saída: `PixTransacao` (a devolução).

Duas observações:

- **`DELETE` de agendamento não apaga.** Ele cancela: o registro continua, com status `cancelado`, e vai para a aba "Cancelados" (RN-47).
- **`pagar` serve a quatro jeitos de enviar.** O destino é uma união (`destinoPixSchema`): `via: 'chave'`, `via: 'conta'` ou `via: 'codigo'`. Ler QR Code usa `via: 'codigo'`, com o texto lido da imagem ou da câmera.

### 4.2 Regras de validação do contrato

- **Chave (`dadosChaveSchema`):** `tipo` é `cnpj`, `cpf`, `email`, `celular` ou `aleatoria`; `valor` tem de 1 a 77 caracteres. Cadastrar chave aceita só `cnpj`, `email`, `celular` e `aleatoria`; portabilidade não vale para `aleatoria`.
- **Valor (`valorPixSchema`):** número maior que zero, com no máximo duas casas decimais.
- **Mensagem e descrição:** texto aparado, até 140 caracteres, opcional.
- **Dados bancários:** `banco` com 3 dígitos, `agencia` com 4 dígitos, `conta` no formato `12345-6` (o dígito pode ser `X`); `tipo` é opcional, mas obrigatório em `pagar` por conta.
- **Destino `codigo`:** `payload` com 1 a 512 caracteres.
- **Cobrança:** `txid` com 1 a 25 letras e números, ou `***`; `payload` com até 512 caracteres; `status` é `aberta`, `paga` ou `expirada`.
- **Agendamento:** `recorrencia` é `unica`, `semanal` ou `mensal`; `data` e `ate` em `aaaa-mm-dd`; `diaDoMes` de 1 a 31; `status` é `ativo` ou `cancelado`. Chave **ou** dados bancários, não os dois nem nenhum (conferido no serviço).
- **Transação:** `direcao` é `enviado` ou `recebido`; `tipo: 'devolucao'` e `devolucaoDe` marcam uma devolução; `status` é `concluido` ou `devolvido`; `endToEndId` identifica o Pix.
- **Devolução:** `valor` positivo e `motivo` de 1 a 140 caracteres.
- **Páginas:** `pagina` e `tamanho` positivos, `tamanho` até 100.

O painel (`painelPixSchema`) reúne numa resposta só: chaves, contatos, transações, agendamentos, cobranças, limites, número de aprovações pendentes, recebidos da Home, valor disponível para devolução por Pix recebido, resumo e fluxos por período (1D, 1S, 1M, 3M, 6M e 1A). O contrato `HomeServico.widgets` traz à parte o resumo de Pix da Home.

### 4.3 Dinheiro e unidades

O contrato do Pix fala em **reais** (`number`, duas casas). O core fala em **centavos inteiros** (`valorCentavos`, `z.int()`), conforme as regras de dinheiro da [arquitetura](../../../arquitetura.md). O BFF converte na fronteira, como já faz na transferência (`centavos()` em `apps/bff/src/transferencia.ts`), rejeitando qualquer valor que não seja um número exato de centavos.

### 4.4 Erros

- **Serviço do IB:** `ErroServico` com `codigo` `validacao`, `nao-encontrado`, `nao-autorizado`, `limite` ou `indisponivel`, e uma mensagem em português para a tela.
- **BFF:** corpo `{ erro, mensagem }`, com `400` para validação, `401` sem sessão, `403` conta fora da sessão, `404` não encontrado, `409` identificador já usado, `422` limite (saldo insuficiente ou acima do limite), `502` indisponível e `501` rota não implementada.
- **Core:** `ErroCore` com `400`, `404`, `409` ou `422`; o BFF traduz o código (`saldo_insuficiente`, `chave_em_uso`, `entrada_invalida` e outros) em `traduzirErro`.

## 5. Fluxos principais

Os dois fluxos abaixo são o **alvo**: IB ou app, BFF, core. Hoje o IB faz as validações e grava tudo no serviço simulado, sem BFF nem core.

### 5.1 Enviar por chave

```mermaid
sequenceDiagram
  autonumber
  actor U as Usuário
  participant IB as IB web ou app
  participant BFF as BFF dos clientes
  participant CORE as Core

  Note over IB,CORE: Fluxo alvo. Hoje o IB chama o serviço simulado no navegador, sem BFF nem core.
  U->>IB: digita a chave Pix
  IB->>IB: detecta o tipo e valida o formato da chave
  IB->>IB: consulta a chave, hoje fictícia e local
  IB-->>U: mostra nome e documento mascarado de quem recebe
  U->>IB: informa valor e mensagem e revisa os dados
  IB->>IB: confere saldo e limite Pix disponíveis, só como aviso na tela
  IB-->>U: pede senha eletrônica e token
  U->>IB: informa senha e token
  IB->>BFF: POST /api/contas/{conta}/pix/pagamentos com destino via chave, valor e descrição
  BFF->>BFF: confere a sessão e se a conta pertence à sessão
  BFF->>BFF: valida o corpo com pagarPixSchema e converte o valor para centavos
  BFF->>CORE: registra o Pix com chave de idempotência, operação do core a definir
  CORE->>CORE: confere saldo e limite, debita a conta e grava o lançamento com origem pix
  alt Pix registrado
    CORE-->>BFF: comprovante com o identificador do Pix
    BFF-->>IB: PixTransacao com o valor em reais
    IB-->>U: mostra o comprovante e atualiza o painel
  else saldo ou limite insuficiente
    CORE-->>BFF: erro de saldo ou de limite
    BFF-->>IB: 422 com erro limite e a mensagem
    IB-->>U: mostra o motivo junto do valor
  end
```

O que o diagrama deixa em aberto (ver Pendências): a consulta da chave (passo 3), onde mora o limite do Pix (passo 13), a prova de que a senha e o token foram confirmados (passos 7 a 9) e a chave de idempotência (passo 12), que o contrato `pagarPixSchema` ainda não tem.

### 5.2 Copia e cola

Ler QR Code usa o mesmo fluxo: o IB lê a imagem (com `jsqr`) ou a câmera, e o texto lido entra no passo 1.

```mermaid
sequenceDiagram
  autonumber
  actor U as Usuário
  participant IB as IB web ou app
  participant BFF as BFF dos clientes
  participant CORE as Core

  Note over IB,CORE: Fluxo alvo. Hoje o IB chama o serviço simulado no navegador, sem BFF nem core.
  U->>IB: cola o código Pix
  IB->>IB: confere o formato do código, o CRC16 e a chave
  alt código inválido
    IB-->>U: mostra o erro Código Pix inválido e não chama o BFF
  else código válido
    IB-->>U: mostra quem recebe, a cidade e o valor do código
    opt o código não traz valor
      U->>IB: digita o valor
    end
    U->>IB: confirma e informa senha eletrônica e token
    IB->>BFF: POST /api/contas/{conta}/pix/pagamentos com destino via codigo, payload e valor
    BFF->>BFF: confere a sessão e valida o corpo com pagarPixSchema
    BFF->>BFF: lê o código de novo, confere formato, CRC16 e chave e compara o valor com o do código
    alt valor diferente do valor do código
      BFF-->>IB: 400 com erro de validação
      IB-->>U: mostra que o valor precisa ser igual ao do código
    else valor confere
      BFF->>CORE: registra o Pix com chave de idempotência, operação do core a definir
      CORE->>CORE: confere saldo e limite, debita a conta e grava o lançamento com origem pix
      CORE-->>BFF: comprovante com o identificador do Pix
      BFF-->>IB: PixTransacao com o valor em reais
      IB-->>U: mostra o comprovante e atualiza o painel
    end
  end
```

O BFF não pode confiar na validação do navegador: o serviço simulado já relê o código e compara o valor (`servicos/simulado/pix.ts`), e o BFF deve fazer o mesmo (RN-13, RN-28).

### 5.3 Outros fluxos

Seguem o mesmo desenho (IB ou app, BFF, core) e estão cobertos pelo contrato da seção 4.1.

- **Cobrar com QR Code** (`cobrar`, `listarCobrancas`): o BR Code é montado com a chave escolhida (`buildBrCode`); hoje no navegador e, no alvo, no BFF ou no core.
- **Minhas chaves** (`listarChaves`, `cadastrarChave`, `removerChave`): limite de 20 chaves por conta PJ; a chave CNPJ só pode ser a da empresa (RN-36, RN-37).
- **Pix agendado** (`listarAgendados`, `agendar`, `atualizarAgendamento`, `cancelarAgendamento`): a execução na data não existe (RN-51); veja Pendências.
- **Devolver Pix** (`disponivelParaDevolucao`, `devolver`): antes de gravar, a tela confere o limite (`servicos.limites.verificar`) e, acima da alçada, enfileira em Aprovações (RN-57).

## 6. Modelo de dados

Este é o modelo **lógico** do Pix, tirado do contrato e da loja do navegador. Ele ainda não existe como tabelas: o modelo físico (tabelas, índices e migrações) será desenhado em [`core-banking/`](../../core-banking/README.md). A conta, o razão e o limite pertencem a outros domínios e aparecem aqui só para mostrar as ligações.

### 6.1 Entidades e relações

```mermaid
erDiagram
  CONTA ||--o{ PIX_CHAVE : "possui"
  CONTA ||--o{ PIX_CONTATO : "guarda"
  CONTA ||--o{ PIX_TRANSACAO : "movimenta"
  CONTA ||--o{ PIX_AGENDAMENTO : "programa"
  CONTA ||--o{ PIX_COBRANCA : "emite"
  PIX_TRANSACAO |o--o{ PIX_TRANSACAO : "devolucao de"
  PIX_CHAVE |o..o{ PIX_COBRANCA : "chave no payload"
  PIX_TRANSACAO |o--o| LANCAMENTO : "origem pix"
  PIX_AGENDAMENTO |o--o| LANCAMENTO : "futuro enquanto ativo"

  CONTA {
    string id PK "pertence ao core"
  }
  PIX_CHAVE {
    string id PK
    string conta FK "dono do registro"
    string tipo "cnpj, cpf, email, celular ou aleatoria"
    string valor "1 a 77 caracteres"
    datetime criadaEm
    string status "ativa ou portabilidade"
  }
  PIX_CONTATO {
    string id PK
    string conta FK "dono do registro"
    string nome
    string documento "mascarado"
    json chave "tipo e valor, ou nulo"
    json bancario "banco, agencia, conta e tipo, ou nulo"
    int envios "ordena os contatos recorrentes"
  }
  PIX_TRANSACAO {
    string id PK
    string conta FK "dono do registro"
    string direcao "enviado ou recebido"
    string contraparte
    number valor "em reais, maior que zero"
    datetime data
    string descricao "ate 140 caracteres"
    string tipo "devolucao ou nulo"
    string devolucaoDe FK "id do Pix recebido devolvido"
    string endToEndId "identificador do Pix"
    string status "concluido ou devolvido"
  }
  PIX_AGENDAMENTO {
    string id PK
    string conta FK "dono do registro"
    string contatoNome
    json chave "ou nulo"
    json bancario "ou nulo"
    string documento "mascarado, opcional"
    number valor "em reais, maior que zero"
    date data "proximo envio"
    int diaDoMes "1 a 31, so no mensal"
    string recorrencia "unica, semanal ou mensal"
    date ate "data final, opcional"
    string descricao "ate 140 caracteres"
    string status "ativo ou cancelado"
  }
  PIX_COBRANCA {
    string id PK
    string conta FK "dono do registro"
    number valor "nulo quando sem valor definido"
    string descricao "ate 140 caracteres"
    string txid "ate 25 letras e numeros, ou ***"
    string payload "BR Code, ate 512 caracteres"
    datetime criadaEm
    string status "aberta, paga ou expirada"
  }
  LANCAMENTO {
    string id PK
    string conta FK "dono do registro"
    string canal "Pix"
    string tipo "Pix enviado, Pix recebido, Devolução Pix ou Pix agendado"
    string contraparte
    number valor "negativo na saida"
    string status "efetivado, futuro ou cancelado"
    json origem "modulo pix e id do registro de origem"
  }
```

Notas:

- **A conta é o dono, não um campo do contrato.** Nos schemas, a conta vem da rota (`/contas/{conta}/...`). Por isso `conta` aparece como `FK` aqui, mas não está nos tipos `PixChave`, `PixTransacao` e semelhantes.
- **`LANCAMENTO` é do razão**, definido em `packages/contratos/src/lancamentos.ts`. O Pix liga os dois pelo campo `origem` (`modulo: 'pix'`, `id` do Pix ou do agendamento). Pix enviado entra como efetivado e negativo; recebido, como efetivado e positivo; agendamento ativo, como **um** lançamento futuro, na próxima data. O Extrato Pix mostra até 3 envios futuros por recorrência (RN-53).
- **A cobrança não guarda a chave.** A chave só existe dentro do `payload` (BR Code). A tela Cobrar recebe o `chaveId` no pedido (`cobrarPixSchema`), mas o registro `PixCobranca` não o mantém.
- **Contato.** O `PIX_CONTATO` é fixo na demonstração; o contador `envios` sobe a cada Pix enviado a ele. A relação com o domínio de favorecidos (`favorecidos.ts`) não está definida.
- **Limite do Pix** não é entidade do Pix: vem do domínio de limites (`periodo`, `faixa`, `total` e `disponivel` para PJ e PF), e o disponível já desconta os Pix enviados.

### 6.2 Ciclos de vida

Chave Pix:

```mermaid
stateDiagram-v2
  [*] --> ativa: cadastrar
  [*] --> portabilidade: pedir portabilidade
  portabilidade --> [*]: cancelar portabilidade
  ativa --> [*]: excluir
```

A saída de `portabilidade` para `ativa` (conclusão do pedido) não está definida (veja Pendências).

Agendamento:

```mermaid
stateDiagram-v2
  [*] --> ativo: agendar
  ativo --> ativo: editar ou pular um envio
  ativo --> cancelado: cancelar o agendamento
  cancelado --> [*]
```

Cobrança:

```mermaid
stateDiagram-v2
  [*] --> aberta: gerar
  aberta --> paga: pagamento recebido
  aberta --> expirada: passou de 24 horas
```

`paga` só existe nos dados fictícios de hoje, e `expirada` só vale para o QR Code dinâmico (RN-33).

Transação:

```mermaid
stateDiagram-v2
  [*] --> concluido: enviar ou receber
  concluido --> devolvido: devolver por inteiro
```

Devolução parcial deixa o Pix `concluido`, com menos valor disponível.

### 6.3 Onde os dados moram

- **Chaves, contatos, transações, agendamentos e cobranças.**
  - Hoje: `localStorage`, chave `ib:pix:<conta>`, versão 1; dado inválido ou de outra versão volta ao inicial.
  - Alvo: banco de dados do core.
- **Lançamentos do Pix.**
  - Hoje: montados a partir da loja do Pix (`movimentosPix`).
  - Alvo: razão do core, gravado na mesma operação do Pix.
- **Limite Pix disponível.**
  - Hoje: calculado, como a configuração da conta menos os Pix enviados.
  - Alvo: domínio de limites.

### 6.4 Identificadores e formatos

- **Identificador do Pix (`endToEndId`):** 32 caracteres: `E`, 8 dígitos do participante, 12 dígitos de data e hora e 11 letras ou números. Na demonstração, o participante é `00000000` e o resto é gerado no navegador.
- **Chave aleatória:** UUID v4.
- **Ids dos registros:** prefixo e trecho de UUID, gerados no navegador (`pixId`).
- **Chave de idempotência:** ainda não existe nos pedidos do Pix (veja Pendências).
- **BR Code:** padrão EMV do Banco Central, com os campos `id` e `tamanho` de 2 dígitos cada. O campo 26 (conta) tem até 99 caracteres; o nome, até 25 letras; a cidade, até 15; a descrição, até 72; o `txid`, até 25. Fecha com CRC16-CCITT (polinômio `0x1021`, início `0xFFFF`).

### 6.5 O que o modelo físico precisa respeitar

Isto já foi decidido na [arquitetura](../../../arquitetura.md) e vale para as tabelas do Pix quando elas forem desenhadas:

- dinheiro em **centavos inteiros** (`bigint`) e tipo próprio para dinheiro;
- **chave de idempotência** em toda operação que mexe em dinheiro;
- **lançamentos nunca apagados**, só corrigidos por novo lançamento (a devolução é um lançamento novo, não a edição do Pix original);
- **transações do banco com trava na conta**, para o saldo nunca ficar inconsistente;
- **nenhuma regra dentro do banco** (nem função, nem gatilho): as regras ficam no código do core.

## 7. Segurança e dinheiro

Cada item mostra o que a arquitetura decidiu e a situação no Pix.

- **Valor sem erro de arredondamento.**
  - Decidido: centavos inteiros no core.
  - No Pix: o contrato aceita reais com duas casas (`valorPixSchema`); o BFF converte e recusa o que não for centavo exato.
- **Validar toda entrada.**
  - Decidido: Zod ou OpenAPI em todo pedido.
  - No Pix: os schemas existem (seção 4); o BFF ainda não tem rotas de Pix.
- **Pedido repetido.**
  - Decidido: chave de idempotência em toda operação.
  - No Pix: a transferência entre contas usa o `id` do pedido como `idempotencia`. **`pagarPixSchema` não tem esse campo.** Veja Pendências.
- **Saldo consistente.**
  - Decidido: transações com trava na conta.
  - No Pix: é do core, e ainda não há operação de Pix.
- **Sessão e conta.**
  - Decidido: só o BFF fala com o core, depois de conferir a sessão.
  - No Pix: o BFF confere a sessão (`x-sessao`) e se a conta é dela (`401` e `403`). Vale para as rotas do Pix quando existirem.
- **Confirmação com senha e token.**
  - Decidido: nada ainda.
  - No Pix: hoje é só tela. `usePixAuthorize` aceita qualquer senha e qualquer token menos `000000`, e nenhuma prova da confirmação viaja no pedido. Veja Pendências.
- **QR Code e copia e cola.**
  - Decidido: nada ainda.
  - No Pix: o conteúdo é tratado como não confiável. Confere formato, CRC e chave, aceita o valor só no formato `123.45`, mostra o endereço de QR Code dinâmico só como texto e recusa caracteres de controle (RN-28). O BFF deve repetir essas conferências.
- **Dados de terceiros.**
  - Decidido: nada ainda.
  - No Pix: os documentos de quem recebe aparecem mascarados nas telas e nos registros (`documento` mascarado).

## 8. Decisões

Ainda não há pasta de ADRs: as decisões estão em [`02-decisoes.md`](../../../02-decisoes.md) e na [arquitetura](../../../arquitetura.md).

- **Camada de serviços com contrato de API (Zod) e respostas simuladas; o BFF implementa as rotas depois.** `02-decisoes.md`, 12/12/2026, "Abordagem".
- **Computador e tablet na web; app de celular em React Native reaproveitando os contratos.** `02-decisoes.md`, 12/12/2026, "Abordagem".
- **Pix agendado não é Pix Automático.** `02-decisoes.md`, 12/12/2026, "E6 Pix em 6 agentes paralelos".
- **Core e BFFs em Node com TypeScript; contrato do core em OpenAPI.** `02-decisoes.md`, 14/12/2026.
- **Banco Supabase (PostgreSQL), com o core como dono e sem regras no banco.** `02-decisoes.md`, 14/12/2026.
- **Cuidados com dinheiro no core (centavos, idempotência, lançamentos imutáveis).** `arquitetura.md`.
- **`qrcode` e `jsqr` rodam no navegador; nada de QR Code sai da máquina do usuário.** `02-decisoes.md`, 12/12/2026, "E6 Pix em 6 agentes paralelos".

## 9. Pendências

Cada item diz quem decide. A documentação não decidiu nada.

1. **BFF e core sem Pix.** O BFF responde `501` a qualquer rota de Pix e o core não tem operação de Pix nem contrato (OpenAPI) para ela. Hoje só existem `core-contas.ts` (contas, lançamentos, transferência e ajuste) e `core-boletos.ts`. _Quem decide: arquiteto._
2. **Nenhuma tela chama o BFF.** O modo `VITE_SERVICOS=api` só devolve "A API do banco ainda não está disponível."; falta o cliente HTTP do IB para os serviços, inclusive o do Pix. _Quem decide: arquiteto._
3. **Idempotência do Pix.** A arquitetura exige chave de idempotência em toda operação, mas `pagarPixSchema` (e os de cobrança, agendamento e devolução) não têm o campo. A transferência entre contas já usa o `id` do pedido. _Quem decide: arquiteto._
4. **Onde mora o limite do Pix.** Hoje o limite está no domínio de limites do navegador (`servicos.limites.verificar`). Não está definido se o limite será conferido no BFF ou no core. _Quem decide: arquiteto._
5. **Consulta da chave.** Hoje fictícia e local (devolve sempre o mesmo nome para a mesma chave). Não está definido quem consulta o diretório de chaves, nem o que acontece se ele estiver indisponível. _Quem decide: arquiteto._
6. **Prova da confirmação por senha e token.** A confirmação é só tela. Não está definido como o BFF sabe que o usuário confirmou, nem o que `pagarPixSchema` deve carregar. _Quem decide: arquiteto._
7. **Execução do Pix agendado.** Não está definido quem dispara o envio na data, nem o que fazer com saldo insuficiente ou limite estourado. A demonstração não executa (RN-51). _Quem decide: arquiteto e PO._
8. **Recebimento e liquidação.** Não está definido como um Pix recebido, ou o pagamento de uma cobrança (`paga`), chega ao core. Hoje vêm só de dados fictícios. _Quem decide: arquiteto e PO._
9. **Rede Pix.** O desenho aprovado não tem a ligação do core real com a rede Pix do Banco Central. _Quem decide: arquiteto._
10. **Modelo físico.** Tabelas, índices e migrações do Pix não existem; o lugar é `core-banking/`. A relação de `PIX_CONTATO` com os favorecidos também está em aberto. _Quem decide: arquiteto._
11. **Devolução no core.** A devolução é uma nova `PixTransacao` (direção `enviado`, tipo `devolucao`, com `devolucaoDe`), e o Pix original só vira `devolvido` quando a devolução é total. A conta "valor disponível = recebido menos devoluções" hoje é feita no navegador. Falta definir que o core a faz. _Quem decide: arquiteto._
12. **Lançamentos futuros.** O razão guarda um lançamento futuro por agendamento (na próxima data); o Extrato Pix mostra até 3 envios futuros por recorrência. Falta definir qual é o modelo no core. _Quem decide: arquiteto._
13. **Pix no app.** Nenhum desenho técnico do app, além de "React Native com Expo, tema e contratos" (arquitetura). _Quem decide: arquiteto._
14. **Pasta de ADRs.** Não existe. As decisões acima estão espalhadas em `02-decisoes.md` e `arquitetura.md`. _Quem decide: arquiteto._
15. **Texto antigo do contrato dos agentes do Pix.** O [contrato dos agentes](../../../produto/pix-contrato.md) (seção 4) diz que o saldo não diminui na demonstração, mas o razão do código desconta o Pix enviado. Esta página segue o código e o contrato do IB. _Quem decide: arquiteto, para corrigir o documento._

## 10. Referências

- [Arquitetura C4](../../visao-geral/arquitetura-c4.md)
- [Arquitetura do monorepo](../../../arquitetura.md)
- [Registro de decisões](../../../02-decisoes.md)
- [SDD E06 Pix](../../../produto/sdd/E06-pix.md)
- [Contrato dos agentes do Pix](../../../produto/pix-contrato.md)
- [Contrato do IB](../../../produto/contrato-ib.md)
- [Contrato `pix.ts`](../../../../packages/contratos/src/pix.ts)
- [Contratos do core](../../../../packages/contratos/src/core-contas.ts)
- [Pix · Internet Banking (funcional)](../funcional/pix.md)
