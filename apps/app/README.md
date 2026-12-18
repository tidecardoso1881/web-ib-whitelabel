# App

Conta PJ em React Native com Expo Router. A sessão de demonstração usa a primeira conta autorizada pelo BFF e fica em memória até sair ou recarregar.

## Navegador

Com Node 24 e as dependências instaladas por `npm ci`, execute os comandos da raiz em três terminais PowerShell. As portas abaixo pertencem ao codex-2.

1. Inicie o core e o BFF.

   ```powershell
   $env:BFF_PORT='5241'
   node --input-type=module -e "import { iniciarCore } from './apps/core/src/servidor.ts'; import { iniciarBff } from './apps/bff/src/servidor.ts'; iniciarCore(5230); iniciarBff(5230)"
   ```

2. Exporte e sirva a versão web. O proxy do Vite encaminha as consultas na mesma origem. O Expo incorpora a URL pública na exportação. Exporte novamente se mudar a URL.

   ```powershell
   $env:EXPO_PUBLIC_BFF_URL='/api'
   $env:BFF_URL='http://127.0.0.1:5241'
   npm.cmd exec -w @ib/app -- expo export --platform web
   npm.cmd exec -w @ib/app -- vite preview --port 5230 --strictPort --host 127.0.0.1
   ```

3. Abra http://127.0.0.1:5230 ou rode a jornada no Chromium do Playwright. Para salvar capturas, defina também `PRINTS` com a pasta de destino.

   ```powershell
   $env:PW_PORT='5230'
   node apps/app/jornada.mjs
   npx.cmd vitest run --project app
   ```

## Início

A tela Início segue os frames de `.figma-cache/app/home`, com a marca e as cores vindas de `@ib/tema`.

- `src/inicio/` guarda os componentes, os estilos e a lógica da Início, fora de `src/app/` porque todo arquivo de `app/` vira rota.
- As rotas ficam em `src/app/inicio.tsx` (a Início) e em `src/app/inicio/` (`trocar-conta`, `filtrar-contas` e `qr-code`). Elas não ficam num grupo `(inicio)`: ao entrar, o layout cai na primeira rota livre pela ordem do Expo Router, que põe os grupos na frente, e a Início deixaria de ser a primeira tela. Sem conta, cada rota nova volta para a entrada.
- O saldo e as movimentações vêm do BFF. Os resumos de transações e de cobrança, as aprovações, os avisos e o token são simulados em `src/servicos/resumos.ts`, que muda os valores por conta e por período. `src/servicos/contas.ts` lista as contas do usuário no BFF.
- Pix, Transferir, Pagar, Cobrar, Aprovações, Ajuda e o pedido de cartão ainda não têm tela: abrem um aviso. O leitor de QR code é só uma ilustração e nunca abre a câmera. O token é de demonstração e não vale para operações reais.
- Os gráficos são desenhados com `View`, porque o app não tem biblioteca de SVG.

## Dispositivo

Defina `EXPO_PUBLIC_BFF_URL` com a URL absoluta do BFF acessível pelo dispositivo, incluindo o caminho `/api`. O servidor local escuta apenas em loopback. Em um emulador Android, use `adb reverse tcp:5241 tcp:5241` e `http://127.0.0.1:5241/api`. Execute `npm.cmd run start -w @ib/app` e escolha a plataforma. Use apenas dados fictícios.
