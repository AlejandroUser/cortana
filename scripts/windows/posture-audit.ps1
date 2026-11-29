$ErrorActionPreference = 'SilentlyContinue'

$MAX_SOFTWARE = 1000
$MAX_TASKS = 200
$MAX_PORTS = 250

$warnings = [System.Collections.Generic.List[string]]::new()

# 1. Installed Software
$softwareStatus = 'ok'
$softwareMap = @{}
$regPaths = @(
    'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*',
    'HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*',
    'HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*'
)
$regErrors = 0
foreach ($rp in $regPaths) {
    try {
        Get-ItemProperty -Path $rp -ErrorAction Stop | Where-Object { $_.DisplayName } | ForEach-Object {
            $name = ([string]$_.DisplayName).Trim()
            if (-not $name) { return }
            $pub = if ($_.Publisher) { ([string]$_.Publisher).Trim() } else { $null }
            $ver = if ($_.DisplayVersion) { ([string]$_.DisplayVersion).Trim() } else { $null }
            $key = "$($name.ToLowerInvariant())|$(if ($pub) { $pub.ToLowerInvariant() } else { '' })"
            if (-not $softwareMap.ContainsKey($key)) {
                $softwareMap[$key] = @{
                    name = $name
                    version = $ver
                    publisher = $pub
                }
            }
        }
    } catch {
        $regErrors++
    }
}
if ($regErrors -eq $regPaths.Count) {
    $softwareStatus = 'unknown'
    $warnings.Add('No se pudo consultar el inventario de software en el Registro de Windows.')
} elseif ($regErrors -gt 0) {
    $softwareStatus = 'partial'
    $warnings.Add("Algunas rutas del Registro de software no fueron legibles ($regErrors de $($regPaths.Count)).")
}

$softwareSorted = @($softwareMap.Values | Sort-Object { $_.name.ToLowerInvariant() }, { if ($_.publisher) { $_.publisher.ToLowerInvariant() } else { '' } })
$totalSoftware = $softwareSorted.Count
if ($totalSoftware -gt $MAX_SOFTWARE) {
    $software = @($softwareSorted | Select-Object -First $MAX_SOFTWARE)
    if ($softwareStatus -eq 'ok') { $softwareStatus = 'partial' }
    $warnings.Add("Software truncado a $MAX_SOFTWARE de $totalSoftware entradas.")
} else {
    $software = $softwareSorted
}

# 2. Persistence (HKCU_Run, HKLM_Run, ScheduledTasks)
$persistenceStatus = 'ok'
$persistenceList = [System.Collections.Generic.List[hashtable]]::new()
$runEntries = @(
    @{ path = 'HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\Run'; source = 'HKCU_Run' },
    @{ path = 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Run'; source = 'HKLM_Run' }
)
foreach ($entry in $runEntries) {
    if (Test-Path -LiteralPath $entry.path) {
        try {
            $props = Get-ItemProperty -LiteralPath $entry.path -ErrorAction Stop
            if ($props) {
                $props.PSObject.Properties | Where-Object { $_.Name -notlike 'PS*' } | Sort-Object Name | ForEach-Object {
                    $persistenceList.Add(@{
                        source = $entry.source
                        name = [string]$_.Name
                        target = [string]$_.Value
                    })
                }
            }
        } catch {
            $persistenceStatus = 'partial'
            $warnings.Add("No se pudo leer $($entry.source): $($_.Exception.Message)")
        }
    }
}

try {
    $allTasks = @(Get-ScheduledTask -ErrorAction Stop | Where-Object { $_.TaskPath -notlike '\Microsoft\*' -and $_.State -ne 'Disabled' } | Sort-Object { "$($_.TaskPath)$($_.TaskName)".ToLowerInvariant() })
    $totalTasks = $allTasks.Count
    if ($totalTasks -gt $MAX_TASKS) {
        $tasksToProcess = @($allTasks | Select-Object -First $MAX_TASKS)
        if ($persistenceStatus -eq 'ok') { $persistenceStatus = 'partial' }
        $warnings.Add("ScheduledTasks truncado a $MAX_TASKS de $totalTasks tareas activas.")
    } else {
        $tasksToProcess = $allTasks
    }
    foreach ($task in $tasksToProcess) {
        $act = ($task.Actions | Select-Object -First 1)
        $target = if ($act -and $act.Execute) { "$($act.Execute) $($act.Arguments)".Trim() } else { 'unknown' }
        $persistenceList.Add(@{
            source = 'ScheduledTask'
            name = "$($task.TaskPath)$($task.TaskName)"
            target = $target
        })
    }
} catch {
    $persistenceStatus = 'unknown'
    $warnings.Add("No se pudo consultar Get-ScheduledTask: $($_.Exception.Message)")
}
$persistence = @($persistenceList | Sort-Object { $_.source }, { $_.name.ToLowerInvariant() })

# 3. Listening TCP Ports
$portsStatus = 'ok'
$listeningPorts = @()
try {
    $procMap = @{}
    Get-Process -ErrorAction SilentlyContinue | ForEach-Object { $procMap[[int]$_.Id] = [string]$_.ProcessName }
    $seenPorts = @{}
    $portList = [System.Collections.Generic.List[hashtable]]::new()
    $rawConnections = @(Get-NetTCPConnection -State Listen -ErrorAction Stop | Sort-Object LocalPort, LocalAddress, OwningProcess)
    foreach ($conn in $rawConnections) {
        $addr = [string]$conn.LocalAddress
        $port = [int]$conn.LocalPort
        $procId = [int]$conn.OwningProcess
        $key = "$($addr.ToLowerInvariant()):$port`:$procId"
        if ($seenPorts.ContainsKey($key)) { continue }
        $seenPorts[$key] = $true
        $exposed = ($addr -eq '0.0.0.0' -or $addr -eq '::')
        $pname = if ($procMap.ContainsKey($procId)) { $procMap[$procId] } else { 'unknown' }
        $portList.Add(@{
            localAddress = $addr
            localPort = $port
            pid = $procId
            processName = $pname
            exposed = $exposed
        })
    }
    $totalPorts = $portList.Count
    if ($totalPorts -gt $MAX_PORTS) {
        $listeningPorts = @($portList | Select-Object -First $MAX_PORTS)
        $portsStatus = 'partial'
        $warnings.Add("Puertos TCP en escucha truncados a $MAX_PORTS de $totalPorts entradas.")
    } else {
        $listeningPorts = @($portList)
    }
} catch {
    $portsStatus = 'unknown'
    $warnings.Add("No se pudo consultar Get-NetTCPConnection: $($_.Exception.Message)")
}

@{
    checkedAt = [DateTime]::UtcNow.ToString('o')
    softwareCount = $software.Count
    software = $software
    persistence = $persistence
    listeningPorts = $listeningPorts
    sectionsStatus = @{
        software = $softwareStatus
        persistence = $persistenceStatus
        ports = $portsStatus
    }
    warnings = @($warnings)
} | ConvertTo-Json -Depth 4 -Compress
