$ErrorActionPreference = 'Stop'
if (-not (Test-NetConnection -ComputerName 127.0.0.1 -Port 4317 -InformationLevel Quiet -WarningAction SilentlyContinue)) {
    throw 'Inicia Cortana primero con su atajo habitual.'
}
$exe = Join-Path $PSScriptRoot '.local/desktop/CortanaDefender.exe'
if (-not (Test-Path -LiteralPath $exe)) {
    & (Join-Path $PSScriptRoot 'desktop/COMPILAR.ps1') -Defender
}
Start-Process -FilePath $exe -WindowStyle Normal
