param([Parameter(Mandatory)][string]$Node, [switch]$Comprobar)
$ErrorActionPreference = 'Stop'
$OutputEncoding = [Text.UTF8Encoding]::new($false)
$env:Path = (Split-Path -Parent $Node) + ';' + $env:Path
$root = Split-Path -Parent $PSScriptRoot
$dir = Join-Path $root '.local\amanecer'
New-Item -ItemType Directory -Path $dir -Force | Out-Null
$tag = if ($Comprobar) { 'prueba' } else { 'hoy' }
$statusPath = Join-Path $dir "$tag.json"
$audio = Join-Path $dir "$tag.wav"
$status = @{ started = (Get-Date).ToString('o'); phase = 'started' }
function Save-Status {
    $status | ConvertTo-Json -Depth 3 | Set-Content -LiteralPath $statusPath -Encoding UTF8
}
Save-Status
$step = 'generation'
$player = $null
try {
    if (-not $Comprobar) {
        try {
            & (Join-Path $root 'INICIAR-CORTANA.ps1') -SinVentana
            $status.server = 'ready'
        } catch { $status.server = 'unavailable' }
    }
    if (-not $env:GROQ_API_KEY) {
        $env:GROQ_API_KEY = [Environment]::GetEnvironmentVariable('GROQ_API_KEY', 'User')
    }
    if (-not $env:CORTANA_CLOUD_URL) {
        $env:CORTANA_CLOUD_URL = [Environment]::GetEnvironmentVariable('CORTANA_CLOUD_URL', 'User')
    }
    if (-not $env:CORTANA_CLOUD_TOKEN) {
        $env:CORTANA_CLOUD_TOKEN = [Environment]::GetEnvironmentVariable('CORTANA_CLOUD_TOKEN', 'User')
    }
    $arguments = @('--disable-warning=ExperimentalWarning', (Join-Path $PSScriptRoot 'amanecer.cjs'), $audio)
    if ($Comprobar) { $arguments += '--check' }
    $report = & $Node @arguments
    if ($LASTEXITCODE -ne 0) { throw 'Generacion fallida' }
    $status.result = $report | ConvertFrom-Json
    $step = 'audio-load'
    $player = [System.Media.SoundPlayer]::new($audio)
    $player.Load()
    $status.audioLoaded = $true
    $status.phase = 'prepared'
    Save-Status
    if (-not $Comprobar) {
        $step = 'schedule'
        $delivery = (Get-Date).Date.AddHours(5)
        if ((Get-Date) -gt $delivery.AddMinutes(2)) { throw 'Horario vencido' }
        while ((Get-Date) -lt $delivery) { Start-Sleep -Seconds 1 }
        $step = 'playback'
        $player.PlaySync()
        $status.phase = 'played'
        Save-Status
    }
} catch {
    $status.phase = 'failed'
    $status.failedStage = $step
    Save-Status
    exit 1
} finally {
    if ($null -ne $player) { $player.Dispose() }
}
