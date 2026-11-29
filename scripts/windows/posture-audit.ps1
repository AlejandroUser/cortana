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

@{
    checkedAt = [DateTime]::UtcNow.ToString('o')
    softwareCount = $software.Count
    software = $software
    persistence = $persistence
    warnings = @()
} | ConvertTo-Json -Depth 4 -Compress
