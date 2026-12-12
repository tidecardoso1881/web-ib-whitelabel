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

_(agente 2)_

### H6.10 · Ler QR Code

_(agente 3)_ · **Status:** entregue (aguardando validação do Tide)

**Escopo.** Entra: ler o QR Code por imagem (arrastar ou escolher), por câmera (quando o navegador oferece e a pessoa permite) e por código colado; conferir; pagar com senha e token; comprovante. Não entra: QR dinâmico de verdade (o endereço da cobrança só é mostrado, nunca buscado), Pix com troco/saque, pagar um QR de valor diferente do definido.

**Arquivos** (só `src/features/pix/ler-qr/`): `LerQrPage.tsx` (3 etapas: ler → conferir → comprovante), `lerPayload.ts` (validação segura do texto lido, valor digitado, cobrança da própria conta), `useCameraQr.ts` (câmera com `getUserMedia` + `jsqr` a cada 250 ms), `ler-qr.test.tsx`. E2E: `e2e/pix/h6-10-ler-qr.spec.ts`.

**Dados.** `usePixConta()`; grava com `registrarEnvio` (o Pix aparece na tela inicial e desconta o limite PJ). Compara com `dados.cobrancas` para H6.10-e (só o mesmo código: o identificador sozinho poderia ser copiado por um QR de terceiro).

**Comportamento.**

- Imagem: tipos PNG, JPG, WEBP, GIF, BMP até 10 MB; lida no navegador (`readQrFromImage` da base). Sem QR legível ou QR que não é Pix: "Não encontramos um QR Code Pix nesta imagem", com o campo livre para outra imagem e o colar ao lado.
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

_(agente 4)_

### H6.6 · Minhas chaves

_(agente 5)_

### H6.9 · Pix agendado

_(agente 6)_
