$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$output = Join-Path $root '.local\desktop'
$sdk = Join-Path $output 'sdk'
$version = '1.0.2903.40'
$expectedNupkgSha256 = 'EF128016DD1E51C59178C827ED5B8AA3322C57AFA8675D930F8109505542AD74'
New-Item -ItemType Directory -Force -Path $output | Out-Null

$core = Join-Path $sdk 'lib\net462\Microsoft.Web.WebView2.Core.dll'
if (-not (Test-Path $core)) {
    Write-Host "Descargando Microsoft.Web.WebView2 SDK $version..." -ForegroundColor Cyan
    $archive = Join-Path $output 'sdk.zip'
    Invoke-WebRequest "https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/$version/microsoft.web.webview2.$version.nupkg" -OutFile $archive
    $actualHash = (Get-FileHash -LiteralPath $archive -Algorithm SHA256).Hash
    if ($actualHash -ne $expectedNupkgSha256) {
        Remove-Item -Force $archive -ErrorAction SilentlyContinue
        throw "SHA-256 inválido para WebView2 nupkg: esperado=$expectedNupkgSha256 actual=$actualHash"
    }
    Expand-Archive -LiteralPath $archive -DestinationPath $sdk -Force
    Remove-Item -Force $archive -ErrorAction SilentlyContinue
}

$forms = Join-Path $sdk 'lib\net462\Microsoft.Web.WebView2.WinForms.dll'
$loader = Join-Path $sdk 'runtimes\win-x64\native\WebView2Loader.dll'
foreach ($dll in @($core, $forms, $loader)) {
    $sig = Get-AuthenticodeSignature -LiteralPath $dll
    if ($sig.Status -ne 'Valid' -or $sig.SignerCertificate.Subject -notlike '*Microsoft*') {
        throw "Firma Authenticode inválida o no-Microsoft en $dll ($($sig.Status))"
    }
}
Copy-Item -LiteralPath $core, $forms, $loader -Destination $output -Force

$compiler = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
if (-not (Test-Path $compiler)) {
    throw "No se encontró el compilador .NET Framework en $compiler"
}

$exe = Join-Path $output 'CortanaDefender.exe'
& $compiler /nologo /target:winexe /platform:x64 "/out:$exe" /reference:System.Windows.Forms.dll /reference:System.Drawing.dll "/reference:$core" "/reference:$forms" (Join-Path $PSScriptRoot 'CortanaDesktop.cs')
if ($LASTEXITCODE -ne 0) {
    throw 'No se pudo compilar CortanaDefender.exe'
}
Write-Host "Compilado exitosamente: $exe" -ForegroundColor Green
