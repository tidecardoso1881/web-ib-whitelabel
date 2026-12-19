@echo off
rem Atualiza a develop, sobe o "npm run demo" (se ainda não estiver no ar) e abre o navegador.
rem Uso: abrir.cmd <endereco>. Os outros .cmd desta pasta chamam este com o endereco de cada sistema.
setlocal
set "DESTINO=%~1"
if "%DESTINO%"=="" set "DESTINO=http://localhost:5400"
pushd "%~dp0..\..\.."

powershell -NoProfile -Command "try { Invoke-WebRequest http://127.0.0.1:5400 -UseBasicParsing -TimeoutSec 2 | Out-Null; exit 0 } catch { exit 1 }"
if %errorlevel%==0 goto abrir

echo Atualizando o codigo...
git pull --ff-only || echo Aviso: nao consegui atualizar com git pull. Sigo com o codigo atual.

powershell -NoProfile -Command "$h=(Get-FileHash package-lock.json).Hash; $f='node_modules\.lock-demo'; if ((Test-Path node_modules) -and (Test-Path $f) -and ((Get-Content $f) -eq $h)) { exit 0 } else { exit 1 }"
rem Confere tambem se as dependencias abrem de verdade: uma instalacao interrompida deixa pacotes quebrados.
if %errorlevel%==0 node -e "import('vite').then(()=>process.exit(0),()=>process.exit(1))"
if not %errorlevel%==0 (
  echo Instalando dependencias, pode levar alguns minutos...
  call npm ci || (echo Falhou o npm ci. & pause & exit /b 1)
  powershell -NoProfile -Command "(Get-FileHash package-lock.json).Hash | Set-Content node_modules\.lock-demo"
)

echo Subindo a demonstracao numa janela separada (feche essa janela para encerrar)...
if defined DEMO_SEM_NAVEGADOR (start "Demonstracao IB" /min cmd /c npm run demo) else (start "Demonstracao IB" cmd /k npm run demo)

echo Esperando os sistemas ficarem prontos...
powershell -NoProfile -Command "$fim=(Get-Date).AddMinutes(5); while ((Get-Date) -lt $fim) { try { Invoke-WebRequest http://127.0.0.1:5400 -UseBasicParsing -TimeoutSec 2 | Out-Null; exit 0 } catch { Start-Sleep 2 } }; exit 1"
if not %errorlevel%==0 (echo A demonstracao nao subiu em 5 minutos. Veja a janela "Demonstracao IB". & pause & exit /b 1)
powershell -NoProfile -Command "Start-Sleep 4"

:abrir
if defined DEMO_SEM_NAVEGADOR (echo Pronto: %DESTINO% & goto fim)
start "" "%DESTINO%"
:fim
popd
endlocal
