param([string]$Evidence = 'C:\CortanaEvidence', [switch]$InvitadoHyperV)
$ErrorActionPreference='Stop'
$isGuest=$env:USERNAME -eq 'WDAGUtilityAccount'
if ($InvitadoHyperV) {
    $machine=Get-CimInstance Win32_ComputerSystem
    $isGuest=$machine.Manufacturer -eq 'Microsoft Corporation' -and $machine.Model -eq 'Virtual Machine'
    if (Get-NetAdapter | Where-Object Status -eq 'Up') { throw 'Desconecta la red del invitado.' }
}
if (-not $isGuest -or -not (Test-Path -LiteralPath $Evidence -PathType Container)) {
    throw 'Ejecuta este guion en el invitado de laboratorio con una carpeta de evidencia preparada.'
}
$channel='Microsoft-Windows-Windows Defender/Operational'
$result=[ordered]@{state='inconcluso';service=$null;realtime=$null;detected=0;actions=0}
function Read-LabEvents($after){
    try {
        Get-WinEvent -FilterHashtable @{LogName=$channel; Id=1116,1117; StartTime=$after} -ErrorAction Stop
    } catch {
        if ($_.FullyQualifiedErrorId -notlike 'NoMatchingEventsFound*') { throw }
    }
}
try {
    $readyDeadline=(Get-Date).AddSeconds(30)
    do {
        $defender=Get-MpComputerStatus
        $result.service=$defender.AMServiceEnabled
        $result.realtime=$defender.RealTimeProtectionEnabled
        if ($result.service -eq $true -and $result.realtime -eq $true) { break }
        Start-Sleep -Seconds 3
    } while ((Get-Date) -lt $readyDeadline)
    $service=Get-Service WinDefend -ErrorAction SilentlyContinue
    if ($service) { $result.serviceStatus=[string]$service.Status; $result.serviceStart=[string]$service.StartType }
    if ($result.service -ne $true -or $result.realtime -ne $true) {
        throw 'El invitado no dispone de Microsoft Defender con protección en tiempo real.'
    }
    Get-WinEvent -ListLog $channel -ErrorAction Stop | Out-Null
    $sample=Join-Path $env:TEMP 'cortana-eicar-test.txt'
    $start=Get-Date
    # EICAR es una firma estándar de prueba; la muestra se escribe solo en el disco del invitado.
    $signature='X5O!P%@AP[4\PZX54(P^)7CC)7}'+'$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*'
    if ($signature.Length -ne 68) { throw 'La longitud de la muestra no coincide.' }
    try {
        [IO.File]::WriteAllBytes($sample,[Text.Encoding]::ASCII.GetBytes($signature))
    } catch [IO.IOException] {
        # La protección en tiempo real puede denegar la escritura. El veredicto se basa en eventos.
    } catch [UnauthorizedAccessException] { }
    $deadline=(Get-Date).AddSeconds(75)
    do {
        Start-Sleep -Seconds 3
        $matches=@(Read-LabEvents $start | Where-Object {
            $data=([xml]$_.ToXml()).Event.EventData.Data
            [bool]($data | Where-Object { $_.Name -eq 'Path' -and $_.'#text' -like '*cortana-eicar-test.txt*' })
        })
        $result.detected=@($matches | Where-Object Id -eq 1116).Count
        $result.actions=@($matches | Where-Object Id -eq 1117).Count
    } until (($result.detected -gt 0 -and $result.actions -gt 0) -or (Get-Date) -ge $deadline)
    if ($matches.Count) {
        $ids=@($matches | Select-Object -First 20).RecordId
        $filter=($ids | ForEach-Object { "EventRecordID=$_" }) -join ' or '
        $out=Join-Path $Evidence 'defender-eicar.evtx'
        & wevtutil.exe epl $channel $out "/q:*[System[$filter]]" /ow:true
        if ($LASTEXITCODE -ne 0) { throw 'No se pudo exportar la evidencia.' }
    }
    if ($result.detected -gt 0 -and $result.actions -gt 0) { $result.state='eventos exportados' }
} catch {
    $result.detail=$_.Exception.Message
} finally {
    $result | ConvertTo-Json -Compress | Set-Content -LiteralPath (Join-Path $Evidence 'resultado.json') -Encoding UTF8
}
