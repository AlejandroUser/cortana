$ErrorActionPreference = 'Stop'

$channelsSpec = @(
    @{ channel = 'Microsoft-Windows-PowerShell/Operational'; ids = @(4104); max = 60 },
    @{ channel = 'Microsoft-Windows-Windows Defender/Operational'; ids = @(1116, 1117, 5001, 5007); max = 60 },
    @{ channel = 'Microsoft-Windows-TaskScheduler/Operational'; ids = @(106); max = 60 },
    @{ channel = 'System'; ids = @(104); max = 30 },
    @{ channel = 'Security'; ids = @(1102); max = 30 }
)

$since = (Get-Date).AddDays(-3)
$channelsOut = @()

foreach ($spec in $channelsSpec) {
    $chName = $spec.channel
    $entry = @{
        channel = $chName
        status = 'ok'
        reason = $null
        maxRecordId = 0
        events = @()
    }
    try {
        $evts = @(Get-WinEvent -FilterHashtable @{ LogName = $chName; Id = $spec.ids; StartTime = $since } -MaxEvents $spec.max -ErrorAction Stop)
        $mapped = @()
        foreach ($ev in $evts) {
            if ($ev.RecordId -gt $entry.maxRecordId) { $entry.maxRecordId = [long]$ev.RecordId }
            $msg = if ($ev.Message) { ([string]$ev.Message).Replace("`r", ' ').Replace("`n", ' ') } else { '' }
            $maxMsgLen = if ($ev.Id -eq 4104) { 16384 } else { 2048 }
            if ($msg.Length -gt $maxMsgLen) { $msg = $msg.Substring(0, $maxMsgLen) }
            $mapped += @{
                channel = $chName
                eventId = [int]$ev.Id
                recordId = [long]$ev.RecordId
                at = $ev.TimeCreated.ToUniversalTime().ToString('o')
                provider = [string]$ev.ProviderName
                message = $msg
            }
        }
        $entry.events = $mapped
    } catch {
        if ($_.FullyQualifiedErrorId -like 'NoMatchingEventsFound*') {
            $entry.status = 'ok'
            $entry.events = @()
        } else {
            $entry.status = 'unknown'
            $entry.reason = if ($_.Exception.Message -match 'denied|privileg|unauthorized|acceso') {
                'access_denied_requires_admin'
            } else {
                'channel_unavailable'
            }
        }
    }
    $channelsOut += $entry
}

@{
    collectedAt = [DateTime]::UtcNow.ToString('o')
    channels = $channelsOut
} | ConvertTo-Json -Depth 5 -Compress
