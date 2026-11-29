param(
    [ValidateSet('start', 'mobile', 'doctor', 'test')]
    [string]$Action = 'start'
)
$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $PSScriptRoot

switch ($Action) {
    'doctor' {
        Write-Host "=== Cortana Defender · Doctor ===" -ForegroundColor Cyan
        Write-Host "Node: $(node -v)"
        Write-Host "Python: $(python --version 2>&1)"
        $pySigma = Test-Path "$Root\.local\blue-tools\python-packages\sigma"
        Write-Host "pySigma local: $pySigma"
        $mobileCfg = Test-Path "$Root\.local\mobile\config.json"
        Write-Host "Config móvil Tailscale: $mobileCfg"
        $feBuilt = Test-Path "$Root\frontend\dist\index.html"
        Write-Host "Frontend SOC compilado: $feBuilt"
        try {
            $health = Invoke-RestMethod -Uri "http://127.0.0.1:4317/api/health" -TimeoutSec 2
            Write-Host "Servidor local (4317): ACTIVO (v$($health.version))" -ForegroundColor Green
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
