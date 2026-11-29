$ErrorActionPreference='Stop'
Set-Location -LiteralPath $PSScriptRoot
$node=Get-Command node -ErrorAction SilentlyContinue
if($node){$nodePath=$node.Source}else{$nodePath='C:\Program Files\WindowsApps\OpenAI.CodexPrimaryRuntime.v26-1112-737-0_26.1112.737.0_x64__3k8sg7r9htsxt\dependencies\node\bin\node.exe'}
if(-not (Test-Path -LiteralPath $nodePath)){throw 'Node 24 no está disponible. Ejecuta la conexión desde el entorno de Cortana.'}
& $nodePath 'scripts/google-calendar.cjs' conectar
if($LASTEXITCODE -ne 0){throw 'La conexión no terminó; revisa el mensaje anterior.'}
