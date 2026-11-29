$ErrorActionPreference = 'Stop'

function Test-GatewayPort {
    $client = [Net.Sockets.TcpClient]::new()
    try {
        $connection = $client.ConnectAsync('127.0.0.1', 4318)
        return $connection.Wait(1000) -and $client.Connected
    } catch {
        return $false
    } finally {
        $client.Dispose()
    }
}

$health = $null
try {
    $health = Invoke-RestMethod 'http://127.0.0.1:4317/api/health' -TimeoutSec 5
} catch {}
$cortana = $health.application -eq 'cortana'
$gateway = Test-GatewayPort

$tailscale = Join-Path $env:ProgramFiles 'Tailscale\tailscale.exe'
$network = 'No disponible'
$route = 'Sin comprobar'
if (Test-Path -LiteralPath $tailscale -PathType Leaf) {
    try {
        $status = & $tailscale status --json 2>$null
        if ($LASTEXITCODE -ne 0) { throw 'Tailscale no responde' }
        $status = $status | ConvertFrom-Json
        $network = [string]$status.BackendState
        if ($network -eq 'Running') {
            $hostName = ([string]$status.Self.DNSName).TrimEnd('.')
            $serve = & $tailscale serve status --json 2>$null
            if ($LASTEXITCODE -ne 0) { throw 'Serve no responde' }
            $serve = $serve | ConvertFrom-Json
            $public = @($serve.AllowFunnel.PSObject.Properties | Where-Object { $_.Value }).Count -gt 0
            $site = if ($serve.Web -and $hostName) { $serve.Web.PSObject.Properties["${hostName}:443"] }
            $handler = if ($site.Value.Handlers) { $site.Value.Handlers.PSObject.Properties['/'] }
            $route = if ($public) { 'Revisar Funnel' }
                elseif ($handler.Value.Proxy -eq 'http://127.0.0.1:4318') { 'Configurada' }
                else { 'Ausente o distinta' }
        }
    } catch {}
}

[pscustomobject]@{
    Cortana = if ($cortana) { 'Responde' } else { 'Sin respuesta de Cortana' }
    ModeloLocal = if (-not $cortana) { 'Sin comprobar' }
        elseif ($health.ready) { 'Listo' } else { 'No listo' }
    PuertoMovil = if ($gateway) { 'Escucha en 4318' } else { 'Sin escucha en 4318' }
    TailscaleEnPC = $network
    RutaServePrivada = $route
} | Format-List

if (-not $cortana) { Write-Host 'Inicia Cortana en el PC y repite el diagnostico.' }
if (-not $gateway) { Write-Host 'Con Cortana abierta, ejecuta INICIAR-MOVIL.ps1 para habilitar el acceso y emitir un codigo.' }
if ($network -ne 'Running') { Write-Host 'Comprueba que Tailscale este conectado en el PC.' }
if ($network -eq 'Running' -and $route -ne 'Configurada') { Write-Host 'Revisa la ruta de Tailscale Serve antes de renovar el codigo.' }
if ($cortana -and $gateway -and $route -eq 'Configurada') {
    Write-Host 'En Android, abre Cortana con Tailscale conectado. Si aparece el formulario, necesitas una sesion nueva.'
    Write-Host 'El PC puede comprobar el puerto y la ruta, pero la conexion y la sesion de Android se comprueban en el telefono.'
}
