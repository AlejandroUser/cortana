$ErrorActionPreference = 'SilentlyContinue'
$checkedAt = (Get-Date).ToUniversalTime().ToString('o')
$procs = @(Get-CimInstance Win32_Process | Select-Object -First 250 ProcessId, ParentProcessId, Name, ExecutablePath, CommandLine)

$nameByPid = @{}
foreach ($p in $procs) {
    if ($null -ne $p.ProcessId -and $p.Name) {
        $nameByPid[[int]$p.ProcessId] = [string]$p.Name
    }
}

$items = @()
foreach ($p in $procs) {
    $exe = if ($p.ExecutablePath) { [string]$p.ExecutablePath } else { $null }
    $orig = $null
    if ($exe -and (Test-Path -LiteralPath $exe)) {
        try {
            $vi = [System.Diagnostics.FileVersionInfo]::GetVersionInfo($exe)
            if ($vi -and $vi.OriginalFilename) {
                $orig = [string]$vi.OriginalFilename
            }
        } catch {
            $orig = $null
        }
    }
    $cmd = if ($p.CommandLine) {
        $s = [string]$p.CommandLine
        if ($s.Length -gt 512) { $s.Substring(0, 512) } else { $s }
    } else { $null }

    $ppid = if ($null -ne $p.ParentProcessId) { [int]$p.ParentProcessId } else { 0 }
    $parentName = if ($nameByPid.ContainsKey($ppid)) { $nameByPid[$ppid] } else { $null }

    $items += [ordered]@{
        pid = [int]$p.ProcessId
        ppid = $ppid
        name = if ($p.Name) { [string]$p.Name } else { '' }
        parentName = $parentName
        executablePath = $exe
        originalFilename = $orig
        commandLine = $cmd
    }
}

[ordered]@{
    checkedAt = $checkedAt
    totalProcesses = $items.Count
    processes = $items
} | ConvertTo-Json -Depth 4 -Compress
