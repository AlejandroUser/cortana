param([ValidateSet('GD01-activacion.json','AUD01-activacion.json','BLUE04-activacion.json','REC01-activacion.json','RESP02-activacion.json','PLAN02-activacion.json','ANTI01-activacion.json','AGENDA01-activacion.json','STUDY01-activacion.json')][string]$ReportFile='GD01-activacion.json',[switch]$WithBlue,[switch]$WithAgenda,[switch]$WithStudy)
$ErrorActionPreference='Stop'
$projectRoot=(Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
Set-Location -LiteralPath $projectRoot
$nodeExe=(Get-Command node).Source
$baseUrl='http://127.0.0.1:4317'
function State { (& $nodeExe 'docs/areas/00-direccion/academico/estado-datos.cjs') | ConvertFrom-Json }
$before=State
$current=$null
try {$current=Invoke-RestMethod "$baseUrl/api/health" -TimeoutSec 3} catch {
  if(Get-NetTCPConnection -LocalPort 4317 -State Listen -ErrorAction SilentlyContinue){throw 'Puerto ocupado sin identidad confirmada.'}
}
$wasStopped=($null -eq $current)
if($current){
  if($current.application -ne 'cortana'){throw 'No es Cortana.'}
  $html=(Invoke-WebRequest $baseUrl -TimeoutSec 3).Content
  $tokenMatch=[regex]::Match($html,'name="cortana-token" content="([a-f0-9]+)"')
  if(-not $tokenMatch.Success){throw 'No se pudo autenticar la revisión.'}
  $headers=@{'X-Cortana-Token'=$tokenMatch.Groups[1].Value}
  $jobs=Invoke-RestMethod "$baseUrl/api/lab/jobs?pageSize=50&archived=all" -Headers $headers -TimeoutSec 3
  $active=@($jobs.items | Where-Object {$_.status -in @('running','cancelling')})
  # Recorre todas las páginas; no presume que los activos están en la primera.
  for($page=2;$page -le $jobs.totalPages;$page++){
    $extra=Invoke-RestMethod "$baseUrl/api/lab/jobs?pageSize=50&archived=all&page=$page" -Headers $headers -TimeoutSec 3
    $active+=@($extra.items | Where-Object {$_.status -in @('running','cancelling')})
  }
  if($active.Count){throw 'Hay análisis activos; no se reinicia.'}
  if($current.blueLabAvailable){
    $blueJobs=Invoke-RestMethod "$baseUrl/api/blue/jobs?pageSize=50&archived=all" -Headers $headers -TimeoutSec 3
    for($bluePage=1;$bluePage -le $blueJobs.totalPages;$bluePage++){
      $blueItems=if($bluePage -eq 1){$blueJobs.items}else{(Invoke-RestMethod "$baseUrl/api/blue/jobs?pageSize=50&archived=all&page=$bluePage" -Headers $headers -TimeoutSec 3).items}
      if(@($blueItems | Where-Object {$_.status -in @('running','cancelling')}).Count){throw 'Hay campañas Blue activas; no se reinicia.'}
    }
  }
  $ownerPid=& $nodeExe -e 'const {DatabaseSync}=require("node:sqlite");const db=new DatabaseSync(".local/lab-state/jobs.sqlite",{readOnly:true});console.log(db.prepare("SELECT pid FROM owner WHERE id=1").get().pid);db.close();'
  $listeners=@(Get-NetTCPConnection -LocalPort 4317 -State Listen)
  if($listeners.Count -ne 1 -or $listeners[0].OwningProcess -ne [int]$ownerPid){throw 'Propietario del historial no coincide con servidor.'}
  $process=Get-CimInstance Win32_Process -Filter "ProcessId=$ownerPid"
  if($process.CommandLine -notmatch 'src[\\/]app\.cjs'){throw 'Comando del servidor no confirmado.'}
  Stop-Process -Id ([int]$ownerPid)
  Wait-Process -Id ([int]$ownerPid) -Timeout 5 -ErrorAction SilentlyContinue
}
$enableStudy=$WithStudy -or ($current -and $current.studyAvailable)
$enableAgenda=$WithAgenda -or ($current -and $current.agendaAvailable)
$enableBlue=$WithBlue -or ($current -and $current.blueLabAvailable)
$envNames=@('CORTANA_STREAMING','CORTANA_ACADEMIC','CORTANA_SECURITY_LAB','CORTANA_CIRCUITS','CORTANA_BLUE_LAB','CORTANA_PORT','CORTANA_AGENDA','CORTANA_STUDY')
$oldEnv=@{}
foreach($name in $envNames){$oldEnv[$name]=[Environment]::GetEnvironmentVariable($name,'Process')}
try{
  $env:CORTANA_STREAMING='1';$env:CORTANA_ACADEMIC='1';$env:CORTANA_SECURITY_LAB='1';$env:CORTANA_CIRCUITS='1';$env:CORTANA_PORT='4317'
  $env:CORTANA_STUDY=if($enableStudy){'1'}else{'0'}
  $env:CORTANA_AGENDA=if($enableAgenda){'1'}else{'0'}
  $env:CORTANA_BLUE_LAB=if($enableBlue){'1'}else{'0'}
  Start-Process -FilePath $nodeExe -ArgumentList 'src/app.cjs' -WorkingDirectory $projectRoot -WindowStyle Hidden
} finally {foreach($name in $envNames){[Environment]::SetEnvironmentVariable($name,$oldEnv[$name],'Process')}}
$health=$null
for($i=0;$i -lt 30;$i++){
  try {$candidate=Invoke-RestMethod "$baseUrl/api/health" -TimeoutSec 2;if((-not $enableStudy -or $candidate.studyAvailable -eq $true) -and (-not $enableAgenda -or $candidate.agendaAvailable -eq $true) -and $candidate.securityLabIdempotencyAvailable -eq $true -and (-not $enableBlue -or $candidate.blueLabAvailable -eq $true)){$health=$candidate;break}} catch {}
  Start-Sleep -Milliseconds 300
}
if(-not $health){throw 'No se confirmó soporte GD-01.'}
$after=State
$preserved=($before.memory.rows -eq $after.memory.rows -and $before.jobs.rows -eq $after.jobs.rows)
$integrity=($after.memory.integrity -and $after.jobs.integrity)
$blueBefore=if($before.blue.present){$before.blue.rows}else{0}
if($enableBlue -and (-not $after.blue.integrity -or $after.blue.rows -ne $blueBefore)){throw 'No se confirmó conservación del historial Blue.'}
if(-not $preserved -or -not $integrity){throw 'Revisar conservación/integridad antes de seguir.'}
$agendaBefore=if($before.agenda.present){$before.agenda.rows}else{0}
if($enableAgenda -and (-not $after.agenda.integrity -or $after.agenda.rows -ne $agendaBefore)){throw 'No se confirmó conservación de la agenda.'}
if($enableStudy){foreach($part in @('studyCourses','studyDocuments','studyResults')){$expected=if($before.$part.present){$before.$part.rows}else{0};if(-not $after.$part.integrity -or $after.$part.rows -ne $expected){throw 'No se confirmó conservación de biblioteca.'}}}
$result=@{studyAvailable=$health.studyAvailable;agendaAvailable=$health.agendaAvailable;agendaRowsPreserved=($after.agenda.rows -eq $agendaBefore);startedFromStopped=$wasStopped;ready=$health.ready;idempotencyAvailable=$health.securityLabIdempotencyAvailable;memoryRowsPreserved=($before.memory.rows -eq $after.memory.rows);jobRowsPreserved=($before.jobs.rows -eq $after.jobs.rows);integrity=$integrity;modelCalls=0}
if($enableBlue){$result.blueLabAvailable=$health.blueLabAvailable;$result.blueRowsPreserved=($after.blue.rows -eq $blueBefore);$result.blueIntegrity=$after.blue.integrity}
$result | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $PSScriptRoot $ReportFile) -Encoding utf8
$result | ConvertTo-Json
