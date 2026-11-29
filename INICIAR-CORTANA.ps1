param([switch]$SinProgresivo,[switch]$SinAcademico,[switch]$SinLaboratorio,[switch]$SinCircuitos,[switch]$SinBlue,[switch]$SinAgenda,[switch]$SinBiblioteca,[switch]$GroqFree,[switch]$SinVentana)
$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
if (-not $SinVentana) { & (Join-Path $root 'ACTIVAR-ATAJO.ps1') }
$ollamaExe = Join-Path $env:LOCALAPPDATA 'Programs\Ollama\ollama.exe'
$appUrl = 'http://127.0.0.1:4317'
function Start-CortanaSensor {
  $reader = Join-Path $root 'scripts/leer-humedad.ps1'
  $powershell = Join-Path $env:WINDIR 'System32/WindowsPowerShell/v1.0/powershell.exe'
  try { Start-Process -FilePath $powershell -ArgumentList @('-NoProfile','-File',('"' + $reader + '"')) -WindowStyle Hidden }
  catch { Write-Warning 'No se pudo iniciar el lector del ESP32.' }
}
function Open-CortanaWindow {
  . (Join-Path $root 'scripts/ventana-cortana.ps1')
  $windowLock = [Threading.Mutex]::new($false, 'Local\CortanaDesktopWindow')
  $locked = $false
  try {
    try { $locked = $windowLock.WaitOne(10000) }
    catch [Threading.AbandonedMutexException] { $locked = $true }
    if (-not $locked) { return }
    $desktop = Join-Path $root '.local/desktop/CortanaDesktop.exe'
    $native = Test-Path -LiteralPath $desktop -PathType Leaf
    if ([CortanaDesktopWindow]::Activate($native)) { return }

    $browsers = @(
      "$env:ProgramFiles\Google\Chrome\Application\chrome.exe"
      "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe"
      "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe"
      "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe"
      "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe"
    )
    $browser = $browsers | Where-Object { Test-Path -LiteralPath $_ -PathType Leaf } | Select-Object -First 1
    if ($native) { Start-Process -FilePath $desktop }
    elseif ($browser) { Start-Process -FilePath $browser -ArgumentList "--app=$appUrl" }
    else { throw 'Compila Cortana Desktop o abre http://127.0.0.1:4317.' }
    $deadline = [DateTime]::UtcNow.AddSeconds(6)
    do {
      Start-Sleep -Milliseconds 150
      if ([CortanaDesktopWindow]::Activate($native)) { return }
    } while ([DateTime]::UtcNow -lt $deadline)
  } finally {
    if ($locked) { $windowLock.ReleaseMutex() }
    $windowLock.Dispose()
  }
}
try { $health = Invoke-RestMethod "$appUrl/api/health" -TimeoutSec 5 } catch { $health = $null }
if ($health.application -eq 'cortana' -and $health.model -eq 'qwen3:4b-instruct') {
  if ($GroqFree -and -not $health.specialistsAvailable) {
    throw 'Cortana ya está activa en modo local. Detén esa instancia antes de iniciarla con -GroqFree.'
  }
  Start-CortanaSensor
  if (-not $SinVentana) { Open-CortanaWindow }
  return
}
$nodeCommand = Get-Command node -ErrorAction SilentlyContinue
if ($nodeCommand) { $nodePath = $nodeCommand.Source }
else {
  $nodePath = Get-AppxPackage -Name 'OpenAI.CodexPrimaryRuntime*' | Sort-Object Version -Descending |
    ForEach-Object { Join-Path $_.InstallLocation 'dependencies\node\bin\node.exe' } |
    Where-Object { Test-Path -LiteralPath $_ -PathType Leaf } | Select-Object -First 1
}
if (-not $nodePath -or -not (Test-Path -LiteralPath $nodePath -PathType Leaf)) { throw 'Node 24 no está disponible. Instala Node 24 o abre Cortana desde el entorno de Codex.' }
try { Invoke-RestMethod 'http://127.0.0.1:11434/api/tags' -TimeoutSec 3 | Out-Null }
catch {
  if (-not (Test-Path -LiteralPath $ollamaExe)) { throw 'Ollama no está instalado.' }
  Start-Process -FilePath $ollamaExe -ArgumentList 'serve' -WindowStyle Hidden
}
$previousStreaming = $env:CORTANA_STREAMING
$previousAcademic = $env:CORTANA_ACADEMIC
$previousLab = $env:CORTANA_SECURITY_LAB
$previousCircuits = $env:CORTANA_CIRCUITS
$previousStudy = $env:CORTANA_STUDY
$previousAgenda = $env:CORTANA_AGENDA
$previousBlue = $env:CORTANA_BLUE_LAB
$previousGroq = $env:CORTANA_GROQ
$previousGroqKey = $env:GROQ_API_KEY
try {
  $env:CORTANA_GROQ = if ($GroqFree) { '1' } else { '0' }
  if ($GroqFree -and [string]::IsNullOrWhiteSpace($env:GROQ_API_KEY)) {
    $secret = Read-Host 'Clave del proyecto Groq Free' -AsSecureString
    $env:GROQ_API_KEY = [Net.NetworkCredential]::new('', $secret).Password
    if ([string]::IsNullOrWhiteSpace($env:GROQ_API_KEY)) { throw 'Falta la clave de Groq.' }
  }
  $env:CORTANA_STREAMING = if ($SinProgresivo) { '0' } else { '1' }
  $env:CORTANA_ACADEMIC = if ($SinAcademico) { '0' } else { '1' }
  $env:CORTANA_SECURITY_LAB = if ($SinLaboratorio) { '0' } else { '1' }
  $env:CORTANA_CIRCUITS = if ($SinCircuitos) { '0' } else { '1' }
  $env:CORTANA_STUDY = if ($SinBiblioteca) { '0' } else { '1' }
  $env:CORTANA_AGENDA = if ($SinAgenda) { '0' } else { '1' }
  $env:CORTANA_BLUE_LAB = if ($SinBlue) { '0' } else { '1' }
  Start-Process -FilePath $nodePath -ArgumentList 'src/app.cjs' -WorkingDirectory $root -WindowStyle Hidden
} finally {
  $env:CORTANA_GROQ = $previousGroq
  $env:GROQ_API_KEY = $previousGroqKey
  $env:CORTANA_STUDY = $previousStudy; $env:CORTANA_AGENDA = $previousAgenda; $env:CORTANA_STREAMING = $previousStreaming; $env:CORTANA_ACADEMIC = $previousAcademic; $env:CORTANA_SECURITY_LAB = $previousLab; $env:CORTANA_CIRCUITS = $previousCircuits; $env:CORTANA_BLUE_LAB = $previousBlue
}
for ($attempt = 0; $attempt -lt 15; $attempt++) {
  try { $health = Invoke-RestMethod "$appUrl/api/health" -TimeoutSec 5; break } catch { Start-Sleep -Milliseconds 400 }
}
if ($health.application -ne 'cortana') { throw 'No se pudo iniciar Cortana. Ejecuta node src/app.cjs para ver el error.' }
Start-CortanaSensor
if (-not $SinVentana) { Open-CortanaWindow }
