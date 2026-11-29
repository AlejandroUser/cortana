$ErrorActionPreference='Stop'
$engine=(Get-Process -Id $PID).Path
$script=Join-Path $PSScriptRoot 'scripts/atajo-cortana.ps1'
Start-Process -FilePath $engine -ArgumentList @('-NoProfile','-WindowStyle','Hidden','-File',('"'+$script+'"')) -WorkingDirectory $PSScriptRoot -WindowStyle Hidden
