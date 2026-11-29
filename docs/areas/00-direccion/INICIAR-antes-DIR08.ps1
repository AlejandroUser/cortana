$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$nodeCommand = Get-Command node -ErrorAction SilentlyContinue
if ($nodeCommand) { $nodePath = $nodeCommand.Source }
else { $nodePath = 'C:\Program Files\WindowsApps\OpenAI.CodexPrimaryRuntime.v26-1112-737-0_26.1112.737.0_x64__3k8sg7r9htsxt\dependencies\node\bin\node.exe' }
if (-not (Test-Path -LiteralPath $nodePath)) { throw 'Node 24 no está disponible. Instala Node 24 o abre Cortana desde el entorno de Codex.' }
$ollamaExe = Join-Path $env:LOCALAPPDATA 'Programs\Ollama\ollama.exe'
$appUrl = 'http://127.0.0.1:4317'
try { $health = Invoke-RestMethod "$appUrl/api/health" -TimeoutSec 5 } catch { $health = $null }
if ($health -and $health.model -eq 'qwen3:4b-instruct') { Start-Process $appUrl; exit }
try { Invoke-RestMethod 'http://127.0.0.1:11434/api/tags' -TimeoutSec 3 | Out-Null }
catch {
  if (-not (Test-Path -LiteralPath $ollamaExe)) { throw 'Ollama no está instalado.' }
  Start-Process -FilePath $ollamaExe -ArgumentList 'serve' -WindowStyle Hidden
}
Start-Process -FilePath $nodePath -ArgumentList 'src/app.cjs' -WorkingDirectory $root -WindowStyle Hidden
for ($attempt = 0; $attempt -lt 15; $attempt++) {
  try { $health = Invoke-RestMethod "$appUrl/api/health" -TimeoutSec 5; break } catch { Start-Sleep -Milliseconds 400 }
}
if (-not $health) { throw 'No se pudo iniciar Cortana. Ejecuta node src/app.cjs para ver el error.' }
Start-Process $appUrl
