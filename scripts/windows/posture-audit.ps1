$ErrorActionPreference = 'SilentlyContinue'

$software = @()
$regPaths = @(
    'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*',
    'HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*',
    'HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*'
)
foreach ($rp in $regPaths) {
    Get-ItemProperty $rp -ErrorAction SilentlyContinue | Where-Object { $_.DisplayName } | ForEach-Object {
        $software += @{
            name = [string]$_.DisplayName
            version = if ($_.DisplayVersion) { [string]$_.DisplayVersion } else { $null }
            publisher = if ($_.Publisher) { [string]$_.Publisher } else { $null }
        }
    }
}
$software = @($software | Sort-Object { $_.name } -Unique | Select-Object -First 250)

$persistence = @()
foreach ($entry in @(
    @{ path = 'HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\Run'; source = 'HKCU_Run' },
    @{ path = 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Run'; source = 'HKLM_Run' }
)) {
    $props = Get-ItemProperty $entry.path -ErrorAction SilentlyContinue
    if ($props) {
        $props.PSObject.Properties | Where-Object { $_.Name -notlike 'PS*' } | ForEach-Object {
            $persistence += @{
                source = $entry.source
                name = [string]$_.Name
                target = [string]$_.Value
            }
        }
    }
}

try {
    Get-ScheduledTask -ErrorAction Stop | Where-Object { $_.TaskPath -notlike '\Microsoft\*' -and $_.State -ne 'Disabled' } | Select-Object -First 50 | ForEach-Object {
        $act = ($_.Actions | Select-Object -First 1)
        $target = if ($act.Execute) { "$($act.Execute) $($act.Arguments)".Trim() } else { 'unknown' }
        $persistence += @{
            source = 'ScheduledTask'
            name = "$($_.TaskPath)$($_.TaskName)"
            target = $target
        }
    }
} catch {}

$listeningPorts = @()
try {
    $procMap = @{}
    Get-Process -ErrorAction SilentlyContinue | ForEach-Object { $procMap[$_.Id] = $_.ProcessName }
    $seenPorts = @{}
    Get-NetTCPConnection -State Listen -ErrorAction Stop | Sort-Object LocalPort | ForEach-Object {
        $addr = [string]$_.LocalAddress
        $port = [int]$_.LocalPort
        $key = "$addr`:$port`:$($_.OwningProcess)"
        if ($seenPorts.ContainsKey($key)) { return }
        $seenPorts[$key] = $true
        $exposed = ($addr -eq '0.0.0.0' -or $addr -eq '::')
        $pname = if ($procMap.ContainsKey([int]$_.OwningProcess)) { [string]$procMap[[int]$_.OwningProcess] } else { 'unknown' }
        $listeningPorts += @{
            localAddress = $addr
            localPort = $port
            pid = [int]$_.OwningProcess
            processName = $pname
            exposed = $exposed
        }
    }
    $listeningPorts = @($listeningPorts | Select-Object -First 80)
} catch {}

@{
    checkedAt = [DateTime]::UtcNow.ToString('o')
    softwareCount = $software.Count
    software = $software
    persistence = $persistence
    listeningPorts = $listeningPorts
    warnings = @()
} | ConvertTo-Json -Depth 4 -Compress
