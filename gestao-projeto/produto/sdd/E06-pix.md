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

_(agente 3)_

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

_(agente 5)_

### H6.9 · Pix agendado

_(agente 6)_
