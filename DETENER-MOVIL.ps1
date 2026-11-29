param([switch]$ConservarVinculaciones)
$ErrorActionPreference='Stop'
$root=$PSScriptRoot
$file=Join-Path $root '.local\mobile\process.json'
if(Test-Path -LiteralPath $file){
$saved=Get-Content -LiteralPath $file -Raw|ConvertFrom-Json
$running=Get-Process -Id $saved.pid -ErrorAction SilentlyContinue
if($running){
 $command=Get-CimInstance Win32_Process -Filter "ProcessId=$($saved.pid)"
 $expected=Join-Path $root 'src\mobile-gateway.cjs'
 if($running.StartTime.ToUniversalTime().Ticks -ne ([datetime]$saved.started).ToUniversalTime().Ticks -or -not $command.CommandLine.Contains($expected)){throw 'El proceso registrado cambió; no se detuvo un proceso ajeno.'}
 Stop-Process -Id $saved.pid
 Wait-Process -Id $saved.pid -Timeout 10 -ErrorAction SilentlyContinue
}
}
if(-not $ConservarVinculaciones){
 $db=Join-Path $root '.local/mobile/devices.sqlite'
 if(Test-Path -LiteralPath $db){
  & node -e "const db=new (require('node:sqlite').DatabaseSync)(process.argv[1]); db.exec('DELETE FROM devices'); db.close()" $db
  if($LASTEXITCODE -ne 0){throw 'La entrada móvil se detuvo, pero no se pudieron revocar las vinculaciones.'}
 }
}
Write-Host 'Entrada móvil detenida. Cortana local continúa funcionando.'
Write-Host 'La ruta privada de Tailscale Serve permanece configurada; ya no tiene acceso a Cortana. Para quitarla: tailscale serve --https=443 off'
