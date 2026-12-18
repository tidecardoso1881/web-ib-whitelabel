# App

Conta PJ em React Native com Expo Router. A sessão de demonstração usa a primeira conta autorizada pelo BFF e fica em memória até sair ou recarregar.

## Credenciais fictícias

Marina Duarte · CPF `123.456.789-09` · senha `48270536`. Toque em Entrar e, para cada dígito, escolha o par que o contém. O primeiro acesso simula a criação da senha e descarta os dados. A validação é local e a sessão continua usando o usuário de demonstração do BFF.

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

## Dispositivo

Defina `EXPO_PUBLIC_BFF_URL` com a URL absoluta do BFF acessível pelo dispositivo, incluindo o caminho `/api`. O servidor local escuta apenas em loopback. Em um emulador Android, use `adb reverse tcp:5241 tcp:5241` e `http://127.0.0.1:5241/api`. Execute `npm.cmd run start -w @ib/app` e escolha a plataforma. Use apenas dados fictícios.
