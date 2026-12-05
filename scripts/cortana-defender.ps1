param(
    [ValidateSet('start', 'mobile', 'desktop', 'doctor', 'test', 'benchmark', 'verify-rules', 'install-startup', 'uninstall-startup')]
    [string]$Action = 'start',
    [switch]$NoPersist
)
$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $PSScriptRoot
$StartupLink = Join-Path ([Environment]::GetFolderPath('Startup')) 'Cortana Defender.lnk'
$DesktopLink = Join-Path ([Environment]::GetFolderPath('Desktop')) 'Cortana Defender.lnk'
$StartMenuLink = Join-Path ([Environment]::GetFolderPath('Programs')) 'Cortana Defender.lnk'

switch ($Action) {
    'doctor' {
        Write-Host "=== Cortana Defender v3.0.0 · Doctor ===" -ForegroundColor Cyan
        Write-Host "Node: $(node -v)"
        Write-Host "Python: $(python --version 2>&1)"
        Write-Host "pySigma local: $(Test-Path "$Root\.local\blue-tools\python-packages\sigma")"
        Write-Host "YARA-X local: $(Test-Path "$Root\.local\blue-tools\python-packages\yara_x")"
        Write-Host "Config móvil Tailscale: $(Test-Path "$Root\.local\mobile\config.json")"
        Write-Host "Config IA Local (.local/ai-config.json): $(Test-Path "$Root\.local\ai-config.json")"
        Write-Host "Config Threat Intel (.local/ti-config.json): $(Test-Path "$Root\.local\ti-config.json")"
        Write-Host "Frontend SOC compilado: $(Test-Path "$Root\frontend\dist\index.html")"
        Write-Host "App nativa WebView2 Tray: $(Test-Path "$Root\.local\desktop\CortanaDefender.exe")"
        Write-Host "Inicio automático Windows: $(Test-Path $StartupLink)"
        Write-Host "Atajo rápido Escritorio (Ctrl+Alt+C): $(Test-Path $DesktopLink)"
        Write-Host "Acceso Menú Inicio: $(Test-Path $StartMenuLink)"
        try {
            $health = Invoke-RestMethod -Uri "http://127.0.0.1:4317/api/health" -TimeoutSec 2
            Write-Host "Servidor local (4317): ACTIVO (v$($health.version) · TI=$($health.threatIntelMode) · IA=$($health.aiExplainerMode) · Alertas=$($health.openAlerts) [$($health.openHighAlerts) High/Crit])" -ForegroundColor Green
        } catch {
            Write-Host "Servidor local (4317): DETENIDO" -ForegroundColor Yellow
        }
    }
    'test' {
        Push-Location "$Root\backend"
        try { npm run typecheck; npm test } finally { Pop-Location }
        $env:PYTHONPATH = "$Root\.local\blue-tools\python-packages"
        $env:PYTHONDONTWRITEBYTECODE = "1"
        python -m unittest discover -s "$Root\backend\src\detection\python" -p "*_test.py" -v
        Push-Location "$Root\frontend"
        try { npx tsc --noEmit; npm run build } finally { Pop-Location }
    }
    'benchmark' {
        Push-Location "$Root\backend"
        try {
            $argsList = @('tsx', 'src/detection/benchmark-runner.ts')
            if ($NoPersist) { $argsList += '--no-persist' }
            & npx @argsList
            if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
        } finally { Pop-Location }
    }
    'verify-rules' {
        Write-Host "=== Cortana Defender v3.0.0 · Detection-as-Code Rule Gate ===" -ForegroundColor Cyan
        $env:PYTHONPATH = "$Root\.local\blue-tools\python-packages"
        $env:PYTHONDONTWRITEBYTECODE = "1"
        python -m unittest discover -s "$Root\backend\src\detection\python" -p "*_test.py" -v
        if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
        Push-Location "$Root\backend"
        try {
            & npx tsx src/detection/benchmark-runner.ts --no-persist
            if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
        } finally { Pop-Location }
        Write-Host "Todas las reglas YARA-X, Sigma y el Benchmark Gate 48/48 pasaron con 0% FPR." -ForegroundColor Green
    }
    'desktop' {
        $exe = "$Root\.local\desktop\CortanaDefender.exe"
        if (-not (Test-Path $exe)) {
            & "$Root\desktop\build-defender.ps1"
        }
        $explorer = Join-Path $env:WINDIR 'explorer.exe'
        Start-Process -FilePath $explorer -ArgumentList "`"$exe`""
    }
    'install-startup' {
        $exe = "$Root\.local\desktop\CortanaDefender.exe"
        if (-not (Test-Path $exe)) { & "$Root\desktop\build-defender.ps1" }
        $ws = New-Object -ComObject WScript.Shell
        foreach ($item in @(
            @{ Path = $StartupLink;   Hotkey = '';           Label = 'Inicio automático Windows' },
            @{ Path = $DesktopLink;   Hotkey = 'CTRL+ALT+C'; Label = 'Escritorio (atajo Ctrl+Alt+C)' },
            @{ Path = $StartMenuLink; Hotkey = '';           Label = 'Menú Inicio' }
        )) {
            $sc = $ws.CreateShortcut($item.Path)
            $sc.TargetPath = $exe
            $sc.WorkingDirectory = Split-Path -Parent $exe
            $sc.Description = 'Cortana Defender v2.1 · SOC Local Zero-Trust'
            if ($item.Hotkey) { $sc.Hotkey = $item.Hotkey }
            $sc.Save()
            Write-Host "$($item.Label) registrado: $($item.Path)" -ForegroundColor Green
        }
    }
    'uninstall-startup' {
        $removed = 0
        foreach ($lnk in @($StartupLink, $DesktopLink, $StartMenuLink)) {
            if (Test-Path $lnk) {
                Remove-Item -Force $lnk
                $removed++
            }
        }
        if ($removed -gt 0) {
            Write-Host "Accesos directos e inicio automático eliminados ($removed)." -ForegroundColor Yellow
        } else {
            Write-Host "No había accesos directos instalados."
        }
    }
    'mobile' {
        Push-Location "$Root\backend"
        try { npm run gateway } finally { Pop-Location }
    }
    'start' {
        if (-not (Test-Path "$Root\frontend\dist\index.html")) {
            Write-Host "Compilando frontend SOC..." -ForegroundColor Cyan
            Push-Location "$Root\frontend"
            try { npm run build } finally { Pop-Location }
        }
        Push-Location "$Root\backend"
        try { npm start } finally { Pop-Location }
    }
}
