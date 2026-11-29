$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$profile = Join-Path $root '.local/ojos-google-perfil'
$edge = Join-Path ${env:ProgramFiles(x86)} 'Microsoft/Edge/Application/msedge.exe'
if (!(Test-Path -LiteralPath $edge)) { throw 'No se encontró Microsoft Edge.' }
& $edge "--user-data-dir=$profile" --no-first-run --new-window 'https://notebook.google.com/'
