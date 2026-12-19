@echo off
rem Cria na Area de Trabalho uma pasta "Demonstracao IB" com um atalho para cada sistema.
powershell -NoProfile -Command "$o=[Environment]::GetFolderPath('Desktop')+'\Demonstracao IB'; New-Item -ItemType Directory -Force $o | Out-Null; $w=New-Object -ComObject WScript.Shell; Get-ChildItem '%~dp0*.cmd' | Where-Object { $_.Name -notin 'abrir.cmd','criar-atalhos-na-area-de-trabalho.cmd' } | ForEach-Object { $l=$w.CreateShortcut($o+'\'+$_.BaseName+'.lnk'); $l.TargetPath=$_.FullName; $l.WorkingDirectory=$_.DirectoryName; $l.Save() }; Write-Host ('Atalhos criados em '+$o)"
pause
