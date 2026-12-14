# SDD · E6 Pix

Épico: [E6](../epicos/E06-pix.md) · Contrato entre os agentes: [pix-contrato.md](../pix-contrato.md) · Status: base pronta (H6.1); demais em construção pelos agentes 2 a 6

## Decisões técnicas do épico

- **Pasta:** `src/features/pix/`, uma subpasta por feature (`inicio/`, `pagar/`, `ler-qr/`, `cobrar/`, `chaves/`, `agendado/`). Cada agente mexe só na sua subpasta (mais testes e a sua spec abaixo).
- **Rotas:** `src/features/pix/PixRoutes.tsx` registra `/banco/pix` e as 5 filhas de uma vez, já apontando para a página de cada subpasta. Os agentes não tocam no router.
- **Dados:** `src/demo/pix.ts`, uma loja por conta em `localStorage` (`ib:pix:<conta>`, versão 1) com `useSyncExternalStore`: o que uma tela grava aparece nas outras na hora. Ações prontas: `addChave`, `removeChave`, `registrarEnvio`, `agendarPix`, `cancelarAgendamento`, `criarCobranca`.
- **BR Code:** `lib/brcode.ts` monta e lê o código EMV do Banco Central com CRC16. Cobrar gera; Pagar (copia e cola) e Ler QR Code leem. Assim, um QR Code gerado em Cobrar é lido em Ler QR Code.
- **QR Code:** `components/PixQrCode.tsx` desenha em SVG com a biblioteca `qrcode` (sem HTML injetado); `lib/qrImage.ts` lê imagem com `jsqr`, no navegador.
- **Confirmação:** `usePixAuthorize()` encadeia `PasswordDialog` e `TokenDialog` (token 000000 é recusado, como no login).
- **Cabeçalho:** `PixPageHeader` (trilha + título), provisório até o PageHeader/Breadcrumb do benchmark entrar no catálogo; aí ele passa a usá-los por dentro.
- **Avisos (toast):** `PixLayout` usa o `Toaster` do portal quando existe; senão traz o seu.

## H6.1 · Tela inicial do Pix

- **Arquivos:** `inicio/PixHomePage.tsx` (atalhos e grade), `inicio/EnviarCards.tsx` (Enviar com busca, Minhas chaves, Contatos recorrentes), `inicio/FluxoCard.tsx` (gráfico de linhas suaves em SVG, como o protótipo do Tide de 12/12: eixo em R$ abreviado, guias tracejadas, dia escolhido em destaque com pontos; dias são botões com `aria-pressed` e os valores no nome), `inicio/ResumoCards.tsx` (Resumo, Aprovações, Limites).
- **Layout:** duas colunas (7:5) a partir de `xl` (1280 px); abaixo, uma coluna. Atalhos em `ShortcutTile` quadrado; jeitos de enviar em `ShortcutTile` largo numa grade que se ajusta.
- **Dados:** `usePixConta()` → conta da sessão e `PixDados`. Consultas `contatosRecorrentes`, `resumoPix`, `fluxoPix`.
- **Acessibilidade:** `nav` "Atalhos do Pix"; cada bloco é `section` com título `h2`; tabela com cabeçalhos; links de enviar com nome "Enviar Pix para <nome>"; gráfico `role="img"` com descrição, e totais em texto.
- **Testes:** `src/features/pix/pix.test.tsx` · `H6.1-a` a `H6.1-g` (unidade) e `lib/pix-lib.test.ts` (chaves e BR Code). E2E pelo QA em `e2e/pix/h6-1-tela-inicial.spec.ts`.

## H6.2 · Pagar com Pix · H6.10 · Ler QR Code · H6.5 · Cobrar · H6.6 · Minhas chaves · H6.9 · Pix agendado

Cada agente escreve aqui a spec da sua história, a partir do [modelo](_modelo.md), no mesmo PR do código. Para não haver conflito no arquivo, cada um escreve **só a sua seção** abaixo.

### H6.2 · Pagar com Pix

**História:** [E06-pix.md › H6.2](../epicos/E06-pix.md#h62-pagar-com-pix-chave-agência-e-conta-copia-e-cola)  
**Status:** entregue (agente 2, branch `feature/pix-pagar`)

**Escopo.** Entra: pagar por chave (tipo reconhecido sozinho), por agência e conta e por copia e cola; valor, mensagem, agora ou data futura; revisão, senha e token, comprovante; contato já preenchido (`?contato=`), modo pelo endereço (`?modo=`) e código colado (`?codigo=`). Não entra: salvar favorecido, Pix recorrente (é o Pix agendado, agente 6), leitura de QR (agente 3, a tela só leva até lá).

**Arquivos** (só `src/features/pix/pagar/`): `PagarPage.tsx` (tela e etapas dados › revisar › feito), `QuemRecebe.tsx` (prévia de quem recebe), `pagar.ts` (regras puras), `pagar.test.tsx`; E2E em `e2e/pix/h6-2-pagar.spec.ts`. Nenhum arquivo da base foi alterado; usa `LimitesCard` de `inicio/` só para leitura.

**Dados.** Lê `usePixConta()` (saldo, limite PJ disponível, contatos). Grava com `registrarEnvio` (agora) ou `agendarPix` (data futura, recorrência `unica`). A "consulta" da chave é fictícia e local: chave de contato devolve o contato; outra chave devolve um nome inventado, sempre o mesmo para a mesma chave. Bancos da lista são inventados (código + nome fictício).

**Regras.**

- Chave: `detectChaveTipo`; inválida mostra "Chave Pix inválida" ao sair do campo ou ao continuar.
- Agência e conta: banco, tipo, agência (4 números), conta com dígito (máscara `00000-0`), nome (3+ letras) e CPF/CNPJ válido; cada erro aparece no seu campo. Contato da agenda não precisa redigitar o documento.
- Copia e cola: `parseBrCode`; inválido mostra "Código Pix inválido". Com valor no código, o valor é fixo (não há campo); sem valor, a pessoa digita.
- Valor: digitado pelos centavos. Recusa zero, acima do saldo e (só para "agora") acima do limite Pix PJ disponível. O agendado usa o limite do dia em que sair.
- Data: "Agendar para outra data" pede data a partir de amanhã.
- Recorrência (pedido do Tide em 12/12, protótipo "Criar PIX recorrente"): ao agendar, "Criar Pix recorrente" abre "Repetir" (toda semana ou todo mês) e "Até (opcional)", que não pode vir antes do primeiro envio. Grava com `agendarPix` (`recorrencia` semanal/mensal, `ate`), então aparece na tela Pix agendado. É Pix agendado recorrente, não Pix Automático do Banco Central. Sem critério Gherkin ainda: proposta de H6.2-h no PR.
- Confirmação: `usePixAuthorize` (senha + token; `000000` é recusado e deixa tentar de novo).
- Comprovante: `PixReceipt` com para quem, documento, chave ou banco/agência/conta, data e hora, mensagem e identificador com copiar. Agendado mostra a data e o link "Ver Pix agendados".
- Todo valor usa `Money` ("Ocultar valores"). A mensagem do erro de valor não mostra quantias.

**Acessibilidade.** Modos em grupo de escolha única (rádios do `ChipGroup`); erros ligados ao campo (`aria-invalid` + descrição); prévia e revisão em regiões com nome ("Quem recebe", "Confira o Pix"); comprovante com `role=status`.

**Critérios → testes.**

| Critério | E2E (`e2e/pix/h6-2-pagar.spec.ts`)  | Unidade (`pagar.test.tsx`) |
| -------- | ----------------------------------- | -------------------------- |
| a        | `H6.2-a chave reconhecida…`         | `H6.2-a …` (2)             |
| b        | `H6.2-b agência e conta…`           | `H6.2-b …`                 |
| c        | `H6.2-c copia e cola…`              | `H6.2-c …`                 |
| d        | `H6.2-d valor zero…`                | `H6.2-d …`                 |
| e        | `H6.2-e confirma com senha…`        | `H6.2-e …`                 |
| f        | `H6.2-f quem chega por um contato…` | `H6.2-f …` (com axe)       |
| g        | `H6.2-g data futura…`               | `H6.2-g …`                 |
| —        | `acessibilidade da tela…`           |                            |

**Riscos e decisões.**

- Ler QR Code pode mandar para `pagarPath({ codigo })`: a tela já abre no copia e cola com o código lido e segue a mesma confirmação (opcional para o agente 3).
- O H6.2-g é verificado pelo número de agendados no Resumo da tela inicial, porque a tela Pix agendado ainda é do agente 6.
- Pedido à base (não feito aqui): `registrarEnvio` poderia aceitar a chave/conta de destino, para o futuro Extrato Pix mostrar.

### H6.10 · Ler QR Code

_(agente 3)_ · **Status:** entregue (aguardando validação do Tide)

**Escopo.** Entra: ler o QR Code por imagem (arrastar ou escolher), por câmera (quando o navegador oferece e a pessoa permite) e por código colado; conferir; pagar com senha e token; comprovante. Não entra: QR dinâmico de verdade (o endereço da cobrança só é mostrado, nunca buscado), Pix com troco/saque, pagar um QR de valor diferente do definido.

**Arquivos** (só `src/features/pix/ler-qr/`): `LerQrPage.tsx` (3 etapas: ler → conferir → comprovante), `lerPayload.ts` (validação segura do texto lido, valor digitado, cobrança da própria conta), `useCameraQr.ts` (câmera com `getUserMedia` + `jsqr` a cada 250 ms), `ler-qr.test.tsx`. E2E: `e2e/pix/h6-10-ler-qr.spec.ts`.

**Dados.** `usePixConta()`; grava com `registrarEnvio` (o Pix aparece na tela inicial e desconta o limite PJ). Compara com `dados.cobrancas` para H6.10-e (só o mesmo código: o identificador sozinho poderia ser copiado por um QR de terceiro).

**Comportamento.**

- Imagem: tipos PNG, JPG, WEBP ou GIF até 10 MB; lida no navegador (`readQrFromImage` da base). Sem QR legível ou QR que não é Pix: "Não encontramos um QR Code Pix nesta imagem", com o campo livre para outra imagem e o colar ao lado.
- Câmera: o botão "Abrir câmera" só aparece se o navegador oferece câmera (HTTPS/localhost). Sem permissão ou sem câmera: aviso informativo, sem erro, e a imagem continua. A câmera desliga ao ler, ao fechar e ao sair da tela; nada é gravado.
- Código colado inválido: "Código Pix inválido" no campo (até 512 letras).
- Conferir: para, cidade, chave (com o tipo) ou "QR Code dinâmico", descrição, identificador e valor. Valor do QR não pode ser mudado; sem valor, a pessoa digita ("1.234,56"). Zero, acima do saldo e acima do limite Pix disponível são recusados com o motivo.
- QR de uma cobrança da própria conta: aviso "Este QR Code é de uma cobrança da sua conta".
- Pagar: `usePixAuthorize` (senha + token; 000000 recusado) → comprovante (`PixReceipt`) com identificador e copiar.

**Segurança do payload** (`lerQrPix`, por cima de `parseBrCode`): CRC e formato da base; valor só no formato `123.45` (sem notação científica) e até 9.999.999.999,99; chave tem de ser válida (`detectChaveTipo`); endereço do QR dinâmico só como texto, sem protocolo (recusa `javascript:` e afins), nunca aberto nem buscado; nome, cidade e descrição sem caracteres de controle e de direção de texto (evita nome disfarçado), cortados no tamanho do padrão; tudo exibido como texto pelo React (sem HTML).

**Acessibilidade.** Cada bloco é `section` com `h2`; o foco vai para o conteúdo novo ao trocar de etapa; avisos com `role="status"`/`alert`; vídeo com nome "Imagem da câmera"; diálogos de senha e token fora do formulário.

**Critérios → testes.**

| Critério | Unidade (`ler-qr.test.tsx`)                             | Navegador (`h6-10-ler-qr.spec.ts`)                                |
| -------- | ------------------------------------------------------- | ----------------------------------------------------------------- |
| a        | `H6.10-a imagem com QR Code Pix...`                     | `H6.10-a enviar a imagem...`, `H6.10-a o bloco "Pagar com QR"...` |
| b        | `H6.10-b imagem sem QR Pix...`                          | `H6.10-b imagem sem QR Code...`                                   |
| c        | `H6.10-c sem câmera no navegador...`                    | `H6.10-c com câmera e permissão...`, `H6.10-c sem permissão...`   |
| d        | `H6.10-d confirma com senha e token...`, `...sem valor` | `H6.10-d confirmar com senha e token...`                          |
| e        | `H6.10-e QR Code gerado em Cobrar...`                   | `H6.10-e QR Code gerado em Cobrar...`                             |

### H6.5 · Cobrar com QR Code

_(agente 4)_ · **História:** [E06 · H6.5](../epicos/E06-pix.md) · **Status:** entregue (aguarda validação do Tide)

**Escopo.** Entra: gerar QR Code estático ou dinâmico, com chave ativa, valor e descrição opcionais; copiar, baixar e compartilhar; lista "Últimos QR Codes" com reabrir. Não entra: pagamento real da cobrança (a situação "paga" só vem dos dados fictícios), validade escolhida pela pessoa, edição ou cancelamento de cobrança.

**Arquivos** (só `src/features/pix/cobrar/`): `CobrarPage.tsx` (formulário e resultado), `QrCodeCobranca.tsx` (QR, dados, copia e cola e botões; usado também na janela), `UltimosQrCodes.tsx` (tabela do catálogo `DataTable` + `Modal`), `cobranca.ts` (regras), `cobrar.test.tsx`. E2E: `e2e/pix/h6-5-cobrar.spec.ts`.

**Dados e estado.** Grava com `criarCobranca` da base (nada novo em `pix.ts`). O tipo não tem campo próprio: **estático** = txid `***` (reutilizável, sem identificador); **dinâmico** = txid único da base, valor obrigatório e validade de 24 h. Os dois levam a chave no BR Code, então Ler QR Code (H6.10-e) lê os dois. A situação mostrada é calculada: dinâmico aberto vira "Expirada" depois de 24 h (por isso a cobrança fictícia "Pedido 1201" aparece expirada).

**Comportamento.**

- Só chaves `ativa` aparecem (portabilidade não cobra, H6.6-d). Sem chave ativa: aviso e link para Minhas chaves, sem formulário.
- Valor com máscara de centavos ("125050" → "1.250,50"), até R$ 99.999.999,99. Vazio = "Sem valor definido". Dinâmico sem valor mostra o erro no campo.
- Descrição limitada ao espaço que sobra no campo 26 do BR Code com a chave escolhida (73 − tamanho da chave, até 72), para o que a pessoa digita ser o que quem paga vê.
- Copiar: área de transferência + aviso "Código copiado"; falha mostra aviso de erro. Baixar: PNG 640 px gerado no navegador (`qrcode.toDataURL`), nome `qr-code-pix-<id>.png`. Compartilhar só aparece se o navegador tem `navigator.share`.
- Lista: 10 mais recentes, 5 por página; valor (com "Ocultar valores"), descrição, tipo, data e situação; "Abrir" mostra o QR numa janela.

**Acessibilidade.** Tipo em `RadioGroup`; QR com `role="img"` e nome; código num `textarea` somente leitura com rótulo; foco vai para o título "QR Code gerado" ao gerar; botões "Abrir" com nome da linha (descrição e data).

| Critério | Teste                                                                                         |
| -------- | --------------------------------------------------------------------------------------------- |
| a        | `cobrar.test.tsx` e `h6-5-cobrar.spec.ts` · `H6.5-a` (estático sem valor; dinâmico com valor) |
| b        | idem · `H6.5-b copiar ... baixar`                                                             |
| c        | idem · `H6.5-c sem chave ativa`                                                               |
| d        | idem · `H6.5-d últimos QR Codes`                                                              |

Lacuna: "compartilhar" e "estático × dinâmico" vieram do pedido da feature, não do Gherkin; não viram teste E2E até o épico ganhar critério.

### H6.6 · Minhas chaves

_(agente 5 · `feature/pix-chaves`)_

- **Arquivos:** `chaves/ChavesPage.tsx` (tela, lista e item), `chaves/NovaChaveModal.tsx` (cadastrar e trazer de outro banco, a mesma janela em dois modos), `chaves/regras.ts` (regras de tela), `chaves/chaves.test.tsx`.
- **Dados:** `usePixConta()`; grava só pelas ações da base `addChave` (com `portabilidade: true` no pedido de portabilidade) e `removeChave`. A tela inicial lê o mesmo estado, então muda na hora (H6.1-h). Nenhum arquivo da base mudou.
- **Regras (`regras.ts`):** limite de 20 chaves por conta PJ (contando as em portabilidade); tipos cadastráveis CNPJ, e-mail, celular e aleatória (CPF não, a conta é da empresa); portabilidade só CNPJ, e-mail e celular (aleatória não tem portabilidade); CNPJ só o da empresa (vem preenchido); repetida compara o valor normalizado (`normalizeChave`); e-mail gravado em minúsculas; celular com máscara; aleatória gerada com `crypto.randomUUID()`.
- **Fluxo:** janela valida → fecha → `usePixAuthorize` (senha e token) → grava → aviso (toast). Token recusado não grava.
- **Excluir:** `ConfirmDialog` ("Sim, excluir" / "Não, voltar", foco começa em voltar). Na chave em portabilidade a ação vira "Cancelar portabilidade".
- **Compartilhar:** `navigator.share` quando o navegador oferece; senão copia a mensagem "Chave Pix de <empresa> (<tipo>): <valor>" e avisa.
- **Limite (H6.6-e):** os dois botões ficam `disabled` com `aria-describedby` apontando para a frase do limite, que fica visível.
- **Sem chaves:** `EmptyState` "Você ainda não tem chave Pix" com "Cadastrar a primeira chave" (H6.6-g).
- **Acessibilidade:** lista `ul` dentro da `section` "Chaves desta conta"; botões de ícone com nome completo ("Excluir chave Celular (11) 90000-0000"); balões à esquerda para não criar rolagem lateral no tablet.
- **Testes:** unidade `chaves/chaves.test.tsx` (H6.6-a a e, vazio, token recusado, axe); E2E `e2e/pix/h6-6-minhas-chaves.spec.ts` (H6.6-a a g e acessibilidade, nas 4 combinações).

### H6.9 · Pix agendado

**História:** [H6.9](../epicos/E06-pix.md#h69-pix-agendado) · **Agente:** 6 · **Status:** entregue (aguardando a tela do Tide)

#### Escopo

- Entra: lista de agendamentos ativos (ordem de data) e cancelados (abas), resumo (ativos, recorrências e total dos próximos 30 dias), agendar (contato ou chave, valor, data a partir de amanhã, única/semanal/mensal com data final opcional, descrição), revisão, senha e token, detalhes com próximos envios, editar, cancelar só o próximo envio e cancelar a recorrência inteira.
- Não entra: Pix Automático do Banco Central (autorização de débito pedida pelo recebedor; conceito diferente do agendado, feature futura); envio por agência e conta agendado; execução real dos envios na data (é demonstração: o agendamento não "sai").

#### Arquivos

| Arquivo                                             | O que muda                                                                                              |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `src/features/pix/agendado/AgendadoPage.tsx`        | novo: tela (resumo, abas, tabela, ações)                                                                |
| `src/features/pix/agendado/AgendamentoForm.tsx`     | novo: painel Agendar / Editar com validação e revisão                                                   |
| `src/features/pix/agendado/AgendamentoDetalhes.tsx` | novo: painel de detalhes e confirmações de cancelamento                                                 |
| `src/features/pix/agendado/agenda.ts`               | novo: datas, próximos envios, total do período, máscara de valor, `atualizarAgendamento` e `pularEnvio` |
| `src/features/pix/agendado/agendado.test.tsx`       | novo: unidade (regras e H6.9-a a f)                                                                     |
| `e2e/pix/h6-9-agendado.spec.ts`                     | novo: navegador (H6.9-a a f e acessibilidade)                                                           |

#### Dados e estado

- `PixAgendamento` de `src/demo/pix.ts`; grava com `agendarPix` e `cancelarAgendamento` da base.
- **Editar e pular envio** usam `atualizarAgendamento` da base (entrou na base em 12/12); `agenda.ts` só normaliza os campos (apaga data final e descrição vazias) e guarda `diaDoMes` para o mensal.
- Datas `aaaa-mm-dd` lidas no fuso local (`parseDia`), para não "voltar um dia" no Brasil.

#### Comportamento

- Lista: só ativos, da data mais próxima à mais distante; colunas Para quem (com a chave), Data, Recorrência (com "até dd/mm/aaaa" ou "até cancelar"), Valor; 10 por página.
- Total do período: soma cada envio dos próximos 30 dias (uma recorrência semanal conta 4 ou 5 vezes), respeitando a data final.
- Agendar: contato (só os que têm chave) ou chave digitada (tipo reconhecido sozinho; fora dos contatos, nome fictício fixo para a chave). Valor maior que zero e até o limite total PJ. Data a partir de amanhã (hoje ou passada é recusada). Data final ≥ primeiro envio. Descrição até 140 caracteres.
- Mensal no dia 31 vira o último dia dos meses curtos (`addMonths`).
- Cancelar este envio: recorrente pula para a próxima data; se não houver próxima (passou da data final) ou for Pix único, cancela o agendamento.
- Cancelar recorrência: status `cancelado`, vai para a aba Cancelados.
- Todo valor usa `Money` ("Ocultar valores").

#### Acessibilidade

- Tabela com legenda; botão "Ver detalhes do Pix para <nome> em <data>" (no tablet só o ícone, com o mesmo nome).
- Painéis são diálogos com título; cancelamentos usam `ConfirmDialog` (alertdialog). Erros ficam no campo (`aria-invalid` e descrição).

#### Critérios → testes

| Critério | Unidade (`agendado.test.tsx`)                                         | Navegador (`e2e/pix/h6-9-agendado.spec.ts`)                         |
| -------- | --------------------------------------------------------------------- | ------------------------------------------------------------------- |
| a        | `H6.9-a lista os ativos…`                                             | `H6.9-a lista…` e `H6.9-a "Pix agendados" no resumo…`               |
| b        | `H6.9-b agenda um Pix mensal…`, `H6.9-b data de hoje…`                | `H6.9-b agenda um Pix por chave…`, `H6.9-b data de hoje é recusada` |
| c        | `H6.9-c cancela só o próximo envio…`, `H6.9-c cancela a recorrência…` | `H6.9-c nos detalhes…`, `H6.9-c cancela a recorrência…`             |
| d        | `H6.9-d sem agendamentos…`                                            | `H6.9-d sem agendamentos…`                                          |
| e        | `H6.9-c … vai para Cancelados (H6.9-e)`                               | `H6.9-e as abas…`                                                   |
| f        | `H6.9-f edita um agendamento…`                                        | `H6.9-f edita o valor…`                                             |

#### Riscos e decisões

- Pix agendado ≠ Pix Automático (Tide, 12/12): esta tela é só o agendado; o Pix Automático do BC é feature futura. O atalho da tela inicial é da base.
- **Requisito para H6.7 Extrato Pix e E05 Extrato:** os agendamentos ativos (Pix único e cada envio das recorrências, via `enviosDe`) entram no extrato Pix e no da conta como lançamentos futuros/programados, separados dos realizados; cancelados não entram.
- O resumo "Pix agendados" da tela inicial soma só o próximo envio de cada agendamento; esta tela soma todos os envios de 30 dias. São números diferentes de propósito (nomes diferentes na tela).

## H6.7 · Extrato Pix · H6.8 · Devolver Pix (P02)

**Arquivos:** `src/features/pix/extrato/` (`ExtratoPixPage.tsx`, `extrato.ts`, `extrato.test.tsx`) e `src/features/pix/devolver/` (`DevolverPixPage.tsx`, `devolucao.ts`). E2E: `e2e/pix/h6-7-extrato.spec.ts` e `h6-8-devolver.spec.ts`. As rotas já existiam; a base não foi alterada.

### Extrato Pix

- **Fonte:** `dados.transacoes` (enviados, recebidos e devoluções) e `dados.agendamentos` com `status: 'ativo'` (lançamentos futuros). Cancelado sai da lista sozinho, porque a tela lê o mesmo dado de Pix agendado.
- **Lista:** `linhasDoExtrato` junta tudo; `agruparPorDia` agrupa por dia (mais recente primeiro) com o total do dia (entradas menos saídas, em centavos); cada dia é um `h2` com o total ao lado. Linha realizada é um link para `/banco/comprovante/:id`; "Devolver" só em Pix recebido com valor disponível (`valorDisponivelDevolucao`).
- **Abas:** Todos, Recebidos, Enviados (inclui devoluções, que são envios) e Agendados, com a contagem depois dos filtros.
- **Período e busca:** `PeriodFilter` dentro de `FilterSheet` (padrão: últimos 30 dias) e `SearchField` por nome, chave, descrição ou identificador (sem acento e sem maiúsculas). O período não se aplica aos agendados, que são futuros. O catálogo oferece Hoje, Ontem, 7, 15 e 30 dias e Personalizado: os 60 dias saem pelo Personalizado.
- **Estados:** vazio, sem resultado (com "Limpar filtros") e erro. "Ocultar valores" vale porque todo valor passa por `Money`.
- **Baixar tabela:** gera um CSV com o que está na tela; "Recarregar" só avisa, porque os dados já são ao vivo.

### Devolver Pix

- **Tela:** dados do Pix recebido (de quem, data, valor, disponível para devolver), escolha "Valor total disponível" ou "Parte do valor", motivo (lista com "Outro" e texto de até 140 caracteres) e "Devolver Pix".
- **Regras** (`devolucao.ts`): parcial exige valor maior que zero e até o disponível; motivo obrigatório; "Outro" exige texto. Os erros aparecem no campo antes de pedir senha.
- **Confirmação:** `usePixAuthorize` (senha e token). Depois, `registrarDevolucao` (da base) grava a devolução como `PixTransacao` de tipo `devolucao`, e a tela mostra `PixReceipt` "Pix devolvido".
- **Estado depois:** a devolução aparece no Extrato como "Pix devolvido"; o disponível diminui; devolvido por inteiro, o Pix vira `devolvido` e o botão "Devolver" some. Sem valor disponível ou com id desconhecido, a tela explica e volta ao Extrato.

### Ajustes do P02b (revisão do PR 49)

- **Limite e alçada na devolução:** antes de gravar, `servicos.limites.verificar({ conta, tipo: 'Pix', valor })`. Fora do limite: erro "Valor acima do limite Pix disponível agora." e nada é gravado. Acima da alçada (`excedeAlcada`, reexportada por `@/servicos`): `servicos.aprovacoes.enfileirar` com tipo Pix e o lançamento da devolução, e a tela diz "Enviado para aprovação". Dentro dos dois: `registrarDevolucao`.
- **Ocultar valores:** `validarDevolucao` aceita `ocultarValores` e o texto do erro e da ajuda saem sem o número.
- **Cadeado:** o "Devolver" do extrato lê `useRotaLiberada(devolverPixPath(id))`; bloqueado, ganha o ícone e o aviso "(bloqueado na demonstração)".
- **Pix da Home:** a tela de devolução também resolve os movimentos de `dadosDaConta` (ids como `m2`, "Pix recebido"); mostra "Hoje" ou "Ontem" no lugar da data.
- **Agendados:** `linhasDoExtrato` usa `ativos` e `enviosDe` do Pix agendado e cria uma linha por envio futuro (até 3, até a data final); o id da linha é `<agendamento>:<data>`.
