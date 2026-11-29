$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
& (Join-Path $root 'INICIAR-CORTANA.ps1') -SinVentana
& (Join-Path $root 'ACTIVAR-ATAJO.ps1')

# Reanuda solo el acceso privado ya configurado para Cortana.
try {
  $ts = Join-Path $env:ProgramFiles 'Tailscale/tailscale.exe'
  $configuration = Join-Path $root '.local/mobile/config.json'
  $listener = Get-NetTCPConnection -LocalAddress 127.0.0.1 -LocalPort 4318 -State Listen -ErrorAction SilentlyContinue
  if ((Test-Path -LiteralPath $ts) -and (Test-Path -LiteralPath $configuration) -and -not $listener) {
    $config = Get-Content -LiteralPath $configuration -Raw | ConvertFrom-Json
    $state = & $ts status --json | ConvertFrom-Json
    $serve = & $ts serve status --json | ConvertFrom-Json
    $entry = $serve.Web.PSObject.Properties["$($config.hostname):443"]
    $route = $entry.Value.Handlers.PSObject.Properties['/'].Value.Proxy
    $funnel = @($serve.AllowFunnel.PSObject.Properties | Where-Object Value)
    if ($state.BackendState -eq 'Running' -and $route -eq 'http://127.0.0.1:4318' -and $funnel.Count -eq 0) {
      & (Join-Path $root 'INICIAR-MOVIL.ps1')
    }
  }
} catch {
  Write-Warning 'No se pudo reanudar el acceso móvil privado.'
}
