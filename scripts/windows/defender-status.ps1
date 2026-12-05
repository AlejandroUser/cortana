param([switch]$QuickScan, [string]$ThreatLog)
$ErrorActionPreference = 'Stop'
function Parse-SafeXml([string]$rawXml) {
    $doc = New-Object System.Xml.XmlDocument
    $doc.XmlResolver = $null
    $doc.LoadXml($rawXml)
    return $doc
}
function Read-ThreatEvents($Filter) {
    try {
        Get-WinEvent -FilterHashtable $Filter -MaxEvents 40 -ErrorAction Stop | ForEach-Object {
            if ($_.ProviderName -ne 'Microsoft-Windows-Windows Defender') { return }
            $fields = @{}
            foreach ($item in (Parse-SafeXml $_.ToXml()).Event.EventData.Data) { $fields[$item.Name] = [string]$item.'#text' }
            $action = 0
            $hasAction = [int]::TryParse($fields['Action ID'], [ref]$action)
            @{
                event = $_.Id
                record = $_.RecordId
                'at' = $_.TimeCreated.ToUniversalTime().ToString('o')
                detection = $fields['Detection ID']
                action = $(if ($hasAction) { $action })
            }
        }
    } catch {
        if ($_.FullyQualifiedErrorId -notlike 'NoMatchingEventsFound*') { throw }
    }
}
if ($ThreatLog) {
    if ($QuickScan) { throw 'Selecciona solo una operación.' }
    $file = Get-Item -LiteralPath $ThreatLog
    if ($file.PSIsContainer -or $file.Extension -ne '.evtx' -or $file.Length -gt 64MB) { throw 'Se requiere un archivo EVTX de hasta 64 MiB.' }
    $events = @(Read-ThreatEvents @{Path=$file.FullName; Id=1116,1117; ProviderName='Microsoft-Windows-Windows Defender'})
    @{threatEvents=$events} | ConvertTo-Json -Depth 4 -Compress
    return
}
if ($QuickScan) {
    Start-MpScan -ScanType QuickScan
    return
}
$result = @{ checkedAt = [DateTime]::UtcNow.ToString('o'); defender = $null; firewall = $null; detections = $null; scanEvents = $null; threatEvents = $null; physical = @{ encryption = $null; tpm = $null; secureBoot = $null }; windows = $null }
try {
    $status = Get-MpComputerStatus
    $result.defender = @{
        service = $status.AMServiceEnabled
        realtime = $status.RealTimeProtectionEnabled
        signaturesAt = if ($status.AntivirusSignatureLastUpdated.Year -gt 2000) {
            $status.AntivirusSignatureLastUpdated.ToUniversalTime().ToString('o')
        }
    }
} catch {}
try {
    $result.firewall = @(Get-NetFirewallProfile -PolicyStore ActiveStore | ForEach-Object { @{ name = $_.Name; enabled = [string]$_.Enabled } })
} catch {}
try {
    $since = (Get-Date).AddDays(-7)
    $result.detections = @(Get-MpThreatDetection | Where-Object { $_.InitialDetectionTime -ge $since }).Count
} catch {}
try {
    $filter = @{LogName='Microsoft-Windows-Windows Defender/Operational'; Id=1000,1001,1002; StartTime=(Get-Date).AddDays(-7)}
    $result.scanEvents = @(Get-WinEvent -FilterHashtable $filter -MaxEvents 40 -ErrorAction Stop | ForEach-Object {
        $xml = Parse-SafeXml $_.ToXml()
        $scanId = @($xml.Event.EventData.Data | Where-Object { $_.Name -eq 'Scan ID' } | Select-Object -First 1).'#text'
        @{
            event = $_.Id
            record = $_.RecordId
            scan = $(if ([string]$scanId -match '^\{?[0-9a-fA-F-]{36}\}?$') { [string]$scanId })
            quick = @($xml.Event.EventData.Data | Where-Object { $_.Name -eq 'Scan Parameters Index' -and $_.'#text' -eq '1' }).Count -eq 1
            'at' = $_.TimeCreated.ToUniversalTime().ToString('o')
        }
    })
} catch { if ($_.FullyQualifiedErrorId -like 'NoMatchingEventsFound*') { $result.scanEvents = @() } }
$filter = @{LogName='Microsoft-Windows-Windows Defender/Operational'; Id=1116,1117; StartTime=(Get-Date).AddDays(-7)}
try { $result.threatEvents = @(Read-ThreatEvents $filter) } catch {}
try {
    $volume = Get-BitLockerVolume -MountPoint $env:SystemDrive
    $result.physical.encryption = [string]$volume.ProtectionStatus
} catch {}
try {
    $module = Get-Tpm
    $result.physical.tpm = @{present=$module.TpmPresent;ready=$module.TpmReady}
} catch {}
try { $result.physical.secureBoot = Confirm-SecureBootUEFI } catch {}
try {
    $v = Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion'
    $result.windows = @{release=$v.DisplayVersion;build=[string]$v.CurrentBuild;revision=$v.UBR}
} catch {}
$result | ConvertTo-Json -Depth 5 -Compress
