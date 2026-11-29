param([switch]$Defender)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$output = Join-Path $root '.local/desktop'
$sdk = Join-Path $output 'sdk'
$version = '1.0.2903.40'
New-Item -ItemType Directory -Force $output | Out-Null
$core = Join-Path $sdk 'lib/net462/Microsoft.Web.WebView2.Core.dll'
if (-not (Test-Path $core)) {
    $archive = Join-Path $output 'sdk.zip'
    Invoke-WebRequest "https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/$version/microsoft.web.webview2.$version.nupkg" -OutFile $archive
    Expand-Archive -LiteralPath $archive -DestinationPath $sdk -Force
}
$forms = Join-Path $sdk 'lib/net462/Microsoft.Web.WebView2.WinForms.dll'
$loader = Join-Path $sdk 'runtimes/win-x64/native/WebView2Loader.dll'
Copy-Item -LiteralPath $core,$forms,$loader -Destination $output
$compiler = Join-Path $env:WINDIR 'Microsoft.NET/Framework64/v4.0.30319/csc.exe'
$exe = Join-Path $output $(if ($Defender) { 'CortanaDefender.exe' } else { 'CortanaDesktop.exe' })
& $compiler /nologo /target:winexe /platform:x64 "/out:$exe" /reference:System.Windows.Forms.dll /reference:System.Drawing.dll "/reference:$core" "/reference:$forms" (Join-Path $PSScriptRoot 'CortanaDesktop.cs')
if ($LASTEXITCODE -ne 0) { throw 'No se pudo compilar Cortana Desktop.' }
