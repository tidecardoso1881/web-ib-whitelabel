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

_(agente 4)_

### H6.6 · Minhas chaves

_(agente 5 · `feature/pix-chaves`)_

- **Arquivos:** `chaves/ChavesPage.tsx` (tela, lista e item), `chaves/NovaChaveModal.tsx` (cadastrar e trazer de outro banco, a mesma janela em dois modos), `chaves/regras.ts` (regras de tela), `chaves/chaves.test.tsx`.
- **Dados:** `usePixConta()`; grava só pelas ações da base `addChave` (com `portabilidade: true` no pedido de portabilidade) e `removeChave`. A tela inicial lê o mesmo estado, então muda na hora (H6.1-h). Nenhum arquivo da base mudou, fora uma linha de `pix.test.tsx` (ver abaixo).
- **Regras (`regras.ts`):** limite de 20 chaves por conta PJ (contando as em portabilidade); tipos cadastráveis CNPJ, e-mail, celular e aleatória (CPF não, a conta é da empresa); portabilidade só CNPJ, e-mail e celular (aleatória não tem portabilidade); CNPJ só o da empresa (vem preenchido); repetida compara o valor normalizado (`normalizeChave`); e-mail gravado em minúsculas; celular com máscara; aleatória gerada com `crypto.randomUUID()`.
- **Fluxo:** janela valida → fecha → `usePixAuthorize` (senha e token) → grava → aviso (toast). Token recusado não grava.
- **Excluir:** `ConfirmDialog` ("Sim, excluir" / "Não, voltar", foco começa em voltar). Na chave em portabilidade a ação vira "Cancelar portabilidade".
- **Compartilhar:** `navigator.share` quando o navegador oferece; senão copia a mensagem "Chave Pix de <empresa> (<tipo>): <valor>" e avisa.
- **Limite (H6.6-e):** os dois botões ficam `disabled` com `aria-describedby` apontando para a frase do limite, que fica visível.
- **Sem chaves:** `EmptyState` "Você ainda não tem chave Pix" com "Cadastrar a primeira chave" (pedido do coordenador; não há Gherkin).
- **Acessibilidade:** lista `ul` dentro da `section` "Chaves desta conta"; botões de ícone com nome completo ("Excluir chave Celular (11) 90000-0000"); balões à esquerda para não criar rolagem lateral no tablet.
- **Testes:** unidade `chaves/chaves.test.tsx` (H6.6-a a e, vazio, token recusado, axe); E2E `e2e/pix/h6-6-minhas-chaves.spec.ts` (H6.6-a a e e acessibilidade, nas 4 combinações).
- **Base:** `pix.test.tsx` (H6.1-b) esperava "Em breve" em Minhas chaves; a linha saiu porque a tela agora existe.

### H6.9 · Pix agendado

_(agente 6)_
