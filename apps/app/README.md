# App

Conta PJ em React Native com Expo Router. A sessão de demonstração usa a primeira conta autorizada pelo BFF e fica em memória até sair ou recarregar. Com `EXPO_PUBLIC_MODO_DEMO=1` o app não usa o BFF: veja [Modo demonstração](#modo-demonstração).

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
- O saldo e as movimentações vêm do BFF (ou do modo demonstração). Os resumos de transações e de cobrança, as aprovações, os avisos e o token são simulados em `src/servicos/resumos.ts`, que muda os valores por conta e por período. `src/servicos/contas.ts` lista as contas do usuário no BFF.
- Pix, Transferir, Pagar, Cobrar, Aprovações, Ajuda e o pedido de cartão ainda não têm tela: abrem um aviso. O leitor de QR code é só uma ilustração e nunca abre a câmera. O token é de demonstração e não vale para operações reais.
- Os gráficos são desenhados com `View`, porque o app não tem biblioteca de SVG.

## Dispositivo

Defina `EXPO_PUBLIC_BFF_URL` com a URL absoluta do BFF acessível pelo dispositivo, incluindo o caminho `/api`. O servidor local escuta apenas em loopback. Em um emulador Android, use `adb reverse tcp:5241 tcp:5241` e `http://127.0.0.1:5241/api`. Execute `npm.cmd run start -w @ib/app` e escolha a plataforma. Use apenas dados fictícios.

## Modo demonstração

Com `EXPO_PUBLIC_MODO_DEMO=1` o app roda sem BFF e sem custo, com dados fictícios embutidos. É o modo do `.apk` de teste: o celular não alcança o BFF do computador. Sem a variável, o app consulta o BFF como sempre.

- **Dados.** `src/servicos/demo.ts` guarda a empresa Atlas e outras duas contas, 60 dias de lançamentos variados (os mesmos a cada dia), contatos e chaves Pix. Tudo passa pelos schemas de `@ib/contratos` e usa só nomes inventados.
- **Um ponto de escolha.** `src/servicos/cliente.ts` decide entre o BFF e a demonstração. As telas só importam `cliente`; `contas.ts` e `pix.ts` seguem a mesma decisão.
- **Dinheiro em memória.** A transferência entre contas debita a origem, credita o destino e grava o lançamento no Extrato. O saldo volta ao inicial ao fechar o app. O Pix por chave ou por código ainda é simulado e não mexe no saldo; `enviarPix` em `src/servicos/pix.ts` já faz o débito, mas a tela de pagamento ainda não o chama.
- **Faixa.** "Modo demonstração" aparece no topo da entrada, do Extrato e do painel Pix. A Início e as telas de transferência ainda não a mostram.

Para rodar no navegador, exporte a versão web com a variável e sirva. Não precisa do core nem do BFF. O Expo embute a variável na exportação: exporte de novo se mudar o valor.

```powershell
$env:EXPO_PUBLIC_MODO_DEMO='1'
npm.cmd exec -w @ib/app -- expo export --platform web
npm.cmd exec -w @ib/app -- vite preview --port 5230 --strictPort --host 127.0.0.1
```

Em um aparelho ou emulador, defina a variável antes de iniciar o Expo e escolha a plataforma.

```powershell
$env:EXPO_PUBLIC_MODO_DEMO='1'
npm.cmd run start -w @ib/app
```

Para voltar ao BFF, apague a variável (`Remove-Item Env:EXPO_PUBLIC_MODO_DEMO`) e exporte ou inicie de novo.

## Gerar o apk de teste

O build roda na nuvem do EAS, com a conta Expo do Tide. A assinatura (keystore) e a publicação nas lojas também ficam com o Tide. O repositório guarda só `eas.json` e `app.json`: nenhuma chave, certificado ou credencial entra nele.

Pacote e identificador: `br.com.contapj.app`. Versão: `0.1.0`. O número de build sobe sozinho (`cli.appVersionSource: remote`).

Execute os comandos em um PowerShell, dentro de `apps/app`. Se o PowerShell bloquear o script `eas.ps1`, use `eas.cmd` no lugar de `eas`.

1. Instale o eas-cli, na versão 16.0.0 ou mais nova, e confira.

   ```powershell
   npm.cmd install --global eas-cli
   eas --version
   ```

2. Entre na conta Expo. Quem faz o login é o Tide.

   ```powershell
   eas login
   eas whoami
   ```

3. Na primeira vez, ligue a pasta a um projeto da conta. O EAS cria o projeto e grava o `extra.eas.projectId` no `app.json`. Esse número é da conta do Tide: confira a mudança antes de guardá-la.

   ```powershell
   eas init
   ```

4. Não defina URL de BFF: o perfil `preview` já liga o [modo demonstração](#modo-demonstração) (`"env": { "EXPO_PUBLIC_MODO_DEMO": "1" }` no `eas.json`), e o app traz dados fictícios sem consultar rede. O perfil `production` não tem essa variável.

   Para um apk que consulte um BFF de verdade, tire a linha `env` do perfil `preview` e defina a URL antes do build. O build não enxerga as variáveis do seu PowerShell, e o Expo embute `EXPO_PUBLIC_BFF_URL` no app na hora do build. Use o endereço HTTPS do BFF, com o caminho `/api`: o Android não aceita HTTP puro em app de release, e o BFF local escuta só em loopback. O comando pergunta o que faltar.

   ```powershell
   eas env:create --environment preview --name EXPO_PUBLIC_BFF_URL --value "https://<endereço-do-bff>/api" --visibility plaintext
   ```

5. Gere o `.apk`. Na primeira vez, o EAS pergunta se deve gerar a keystore do Android: aceite. Ela fica guardada no EAS.

   ```powershell
   eas build -p android --profile preview
   ```

6. Instale no celular Android.

   - Ao fim do build, o terminal mostra o link da página do build e um QR code. Para ver o link de novo, rode `eas build:list`.
   - No celular, abra o link, toque em baixar o `.apk` e abra o arquivo baixado.
   - Se o Android pedir, permita a instalação de apps desconhecidos para o navegador ou para o app Arquivos e toque em Instalar.
   - Pelo cabo, com a depuração USB ligada, baixe o `.apk` no computador e rode `adb install -r <caminho-do-arquivo>.apk`.

O perfil `production` já gera o `.aab` (Android) e o `.ipa` (iOS) com a versão automática, mas este roteiro não o executa. `eas build --profile production` e `eas submit` são decisão do Tide.
