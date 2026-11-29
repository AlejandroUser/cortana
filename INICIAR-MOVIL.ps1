param()
$ErrorActionPreference='Stop'
$root=$PSScriptRoot
$ts='C:\Program Files\Tailscale\tailscale.exe'
if(-not(Test-Path -LiteralPath $ts)){throw 'Termina la instalación de Tailscale en Windows.'}
$state=(& $ts status --json | ConvertFrom-Json)
if($state.BackendState -ne 'Running'){Start-Process -FilePath $ts -ArgumentList 'up' -WindowStyle Hidden; throw 'Completa el inicio de sesión de Tailscale en el navegador y vuelve a ejecutar INICIAR-MOVIL.ps1.'}
$hostname=([string]$state.Self.DNSName).TrimEnd('.')
$profile=$state.User.PSObject.Properties[[string]$state.Self.UserID].Value
$login=[string]$profile.LoginName
if(-not $login -or $hostname -notmatch '^[a-z0-9-]+\.[a-z0-9-]+\.ts\.net$'){throw 'No se pudo verificar identidad y nombre privado de Tailscale.'}
$dir=Join-Path $root '.local\mobile'
New-Item -ItemType Directory -Path $dir -Force | Out-Null
$pidFile=Join-Path $dir 'process.json'
if(Test-Path -LiteralPath $pidFile){$old=Get-Content -LiteralPath $pidFile -Raw|ConvertFrom-Json;$running=Get-Process -Id $old.pid -ErrorAction SilentlyContinue;if($running -and $running.StartTime.ToUniversalTime().Ticks -eq ([datetime]$old.started).ToUniversalTime().Ticks){throw 'El acceso móvil ya está iniciado. Usa DETENER-MOVIL.ps1 antes de generar otro código.'}}
try{$health=Invoke-RestMethod 'http://127.0.0.1:4317/api/health' -TimeoutSec 5}catch{throw 'Inicia Cortana en el PC antes de activar el acceso móvil.'}
if($health.application -ne 'cortana'){throw 'No se identificó Cortana en el puerto local.'}
$serve=& $ts serve status --json | ConvertFrom-Json
if($serve.AllowFunnel -and @($serve.AllowFunnel.PSObject.Properties|Where-Object {$_.Value}).Count){throw 'Hay publicación Funnel habilitada. Revisarla antes de continuar; no se modificó su configuración.'}
if($serve.Web -and @($serve.Web.PSObject.Properties).Count -gt 0){
 $web=@($serve.Web.PSObject.Properties)
 $handlers=@($web[0].Value.Handlers.PSObject.Properties)
 if($web.Count -ne 1 -or $web[0].Name -ne "${hostname}:443" -or $handlers.Count -ne 1 -or $handlers[0].Name -ne '/' -or $handlers[0].Value.Proxy -ne 'http://127.0.0.1:4318'){throw 'Ya hay servicios Tailscale Serve distintos configurados. No se reemplazaron sus rutas.'}
}
[IO.File]::WriteAllText((Join-Path $dir 'config.json'),(@{hostname=$hostname;login=$login}|ConvertTo-Json))
$node=(Get-Command node -ErrorAction Stop).Source
$gateway=Join-Path $root 'src\mobile-gateway.cjs'
$proc=Start-Process -FilePath $node -ArgumentList @("`"$gateway`"") -WorkingDirectory $root -WindowStyle Hidden -PassThru
[IO.File]::WriteAllText($pidFile,(@{pid=$proc.Id;started=$proc.StartTime.ToUniversalTime().ToString('o')}|ConvertTo-Json))
Start-Sleep -Milliseconds 600
if($proc.HasExited){throw 'No se pudo iniciar el acceso móvil. Revisa el puerto 4318.'}
& $ts serve --bg --https=443 http://127.0.0.1:4318
if($LASTEXITCODE -ne 0){throw 'Tailscale requiere completar la configuración HTTPS. Sigue su enlace de autorización y vuelve a intentar después de detener el acceso móvil.'}
Write-Host "Cortana móvil: https://$hostname"
Write-Host 'Abre .local/mobile/acceso.txt en el PC para consultar el código temporal; no lo envíes por chat.'
Write-Host 'Conecta Tailscale en Android con la misma cuenta. El PC debe permanecer encendido.'
