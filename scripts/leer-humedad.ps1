param([string]$Puerto, [ValidateRange(1, 2000000)][int]$Baudios = 115200)
$ErrorActionPreference = 'Stop'
if ($Puerto -and $Puerto -notmatch '^COM[1-9][0-9]*$') { throw 'Indica un puerto COM válido.' }
. (Join-Path $PSScriptRoot 'puertos-esp32.ps1')
$dir = Join-Path (Split-Path -Parent $PSScriptRoot) '.local/sensores'
New-Item -ItemType Directory -Force $dir | Out-Null
$file = Join-Path $dir 'humedad.json'
function Read-SensorPort([string]$candidate) {
    $port = [System.IO.Ports.SerialPort]::new($candidate, $Baudios)
    $port.ReadTimeout = 2000
    $temperature = $null
    $temperatureAt = [DateTime]::MinValue
    try {
        $port.Open()
        $lastValid = [Diagnostics.Stopwatch]::StartNew()
        while ($lastValid.Elapsed.TotalSeconds -lt 10) {
            try { $line = $port.ReadLine() } catch [TimeoutException] { continue }
            if ($line.Length -gt 256) { continue }
            if ($line -cmatch '^Temperatura:\s*(-?[0-9]+(?:\.[0-9]+)?)\s*C\s*$') {
                $temperature = [double]::Parse($Matches[1], [Globalization.CultureInfo]::InvariantCulture)
                $temperatureAt = [DateTime]::UtcNow
                continue
            }
            if ($line -cmatch '^Humedad:\s*([0-9]+(?:\.[0-9]+)?)\s*%\s*$') {
                $value = 0.0
                if (-not [double]::TryParse($Matches[1], [Globalization.NumberStyles]::AllowDecimalPoint,
                    [Globalization.CultureInfo]::InvariantCulture, [ref]$value)) { continue }
                $data = @{kind='air'; humidityPct=$value}
                if (([DateTime]::UtcNow - $temperatureAt).TotalSeconds -lt 1) { $data.temperatureC = $temperature }
                $temperatureAt = [DateTime]::MinValue
            } else {
                try { $data = ConvertFrom-Json -InputObject $line -ErrorAction Stop } catch { continue }
            }
            if ($data.kind -cnotin @('air','soil') -or ($data.humidityPct -isnot [ValueType]) -or
                $data.humidityPct -is [bool] -or $data.humidityPct -lt 0 -or $data.humidityPct -gt 100) { continue }
            $sample = @{kind=$data.kind; humidityPct=$data.humidityPct; receivedAt=[DateTime]::UtcNow.ToString('o')}
            if ($data.kind -eq 'air' -and ($data.temperatureC -is [ValueType]) -and $data.temperatureC -isnot [bool] -and
                $data.temperatureC -ge -40 -and $data.temperatureC -le 85) { $sample.temperatureC = $data.temperatureC }
            $lastValid.Restart()
            $json = $sample | ConvertTo-Json -Compress
            [IO.File]::WriteAllText("$file.tmp", $json)
            if ([IO.File]::Exists($file)) { [IO.File]::Replace("$file.tmp", $file, "$file.bak") }
            else { [IO.File]::Move("$file.tmp", $file) }
        }
    } finally { $port.Dispose() }
}


$mutex = [Threading.Mutex]::new($false, 'Local\CortanaHumidityReader')
$locked = $false
try {
    try { $locked = $mutex.WaitOne(0) }
    catch [Threading.AbandonedMutexException] { $locked = $true }
    if (-not $locked) { return }
    while ($true) {
        $candidates = @()
        if ($Puerto) { $candidates = @($Puerto) }
        else {
            try {
                $devices = @(Get-CimInstance Win32_PnPEntity -Filter "PNPClass='Ports' AND ConfigManagerErrorCode=0" -OperationTimeoutSec 5)
                $candidates = @(Get-CortanaSensorPorts $devices)
            } catch { }
        }
        foreach ($candidate in $candidates) {
            try { Read-SensorPort $candidate }
            catch [UnauthorizedAccessException] { }
            catch [IO.IOException] { }
            catch [InvalidOperationException] { }
        }
        Start-Sleep -Seconds 3
    }
} finally {
    if ($locked) { $mutex.ReleaseMutex() }
    $mutex.Dispose()
}
