# VA-02: instalación local reproducible, sin PATH ni servicios.
$ErrorActionPreference = 'Stop'
$root = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../..'))
$base = Join-Path $root '.local/voice-eval'
New-Item -ItemType Directory -Force -Path $base | Out-Null
$env:TEMP = Join-Path $base 'tmp'
$env:TMP = $env:TEMP
New-Item -ItemType Directory -Force -Path $env:TEMP | Out-Null
$manifest = Join-Path $base 'downloads.jsonl'
function Get-Artifact([string]$url,[string]$relative) {
    $dest = Join-Path $base $relative
    New-Item -ItemType Directory -Force -Path (Split-Path $dest) | Out-Null
    if (!(Test-Path -LiteralPath $dest)) {
        Invoke-WebRequest -Uri $url -OutFile ($dest + '.partial')
        Move-Item -LiteralPath ($dest + '.partial') -Destination $dest
    }
    $file = Get-Item -LiteralPath $dest
    $record = @{url=$url;path=$relative;bytes=$file.Length;sha256=(Get-FileHash -LiteralPath $dest -Algorithm SHA256).Hash}
    $record | ConvertTo-Json -Compress | Add-Content -LiteralPath $manifest -Encoding utf8
    Write-Output "$relative : $($file.Length) bytes"
}
Get-Artifact 'https://api.nuget.org/v3-flatcontainer/python/3.12.10/python.3.12.10.nupkg' 'downloads/python.3.12.10.zip'
Get-Artifact 'https://github.com/ggml-org/whisper.cpp/releases/download/v1.8.3/whisper-bin-x64.zip' 'downloads/whisper-v1.8.3.zip'
Get-Artifact 'https://raw.githubusercontent.com/ggml-org/whisper.cpp/v1.8.3/LICENSE' 'licenses/whisper-MIT.txt'
Get-Artifact 'https://raw.githubusercontent.com/SYSTRAN/faster-whisper/v1.2.1/LICENSE' 'licenses/faster-whisper-MIT.txt'
Get-Artifact 'https://raw.githubusercontent.com/OHF-Voice/piper1-gpl/v1.8.0/COPYING' 'licenses/piper-GPL.txt'
$hf='https://huggingface.co'
$gg='5359861c739e955e79d9a303bcbc70fb988958b1'
Get-Artifact "$hf/ggerganov/whisper.cpp/resolve/$gg/ggml-base.bin" 'models/ggml-base.bin'
Get-Artifact "$hf/ggerganov/whisper.cpp/raw/$gg/README.md" 'licenses/ggml-model.md'
$fw='ebe41f70d5b6dfa9166e2c581c45c9c0cfc57b66'
foreach ($name in @('model.bin','config.json','tokenizer.json','vocabulary.txt')) {
    Get-Artifact "$hf/Systran/faster-whisper-base/resolve/$fw/$name" "models/faster-base/$name"
}
Get-Artifact "$hf/Systran/faster-whisper-base/raw/$fw/README.md" 'licenses/faster-base-model.md'
$voice='e9ab671f2a0e50a701b34361136ba3e6a3a9eb0c'
$vp="es/es_ES/carlfm/x_low"
foreach ($name in @('es_ES-carlfm-x_low.onnx','es_ES-carlfm-x_low.onnx.json','MODEL_CARD')) {
    Get-Artifact "$hf/rhasspy/piper-voices/resolve/$voice/$vp/$name" "models/piper/$name"
}
if (!(Test-Path (Join-Path $base 'python/tools/python.exe'))) { Expand-Archive -LiteralPath (Join-Path $base 'downloads/python.3.12.10.zip') -DestinationPath (Join-Path $base 'python') }
if (!(Test-Path (Join-Path $base 'whisper'))) { Expand-Archive -LiteralPath (Join-Path $base 'downloads/whisper-v1.8.3.zip') -DestinationPath (Join-Path $base 'whisper') }
$python = Join-Path $base 'python/tools/python.exe'
if (!(Test-Path (Join-Path $base 'venv/Scripts/python.exe'))) { & $python -m venv (Join-Path $base 'venv'); if ($LASTEXITCODE) { throw 'venv falló' } }
$venv = Join-Path $base 'venv/Scripts/python.exe'
$lock = Join-Path $PSScriptRoot 'requirements-eval.txt'
if (!(Test-Path -LiteralPath $lock)) { throw 'Se requiere lock revisado con hashes' }
& $venv -m pip --isolated download --require-hashes --only-binary=:all: --dest (Join-Path $base 'wheels') --no-cache-dir -r $lock
if ($LASTEXITCODE) { throw 'Descarga pip falló' }
$downloaded = (Get-ChildItem (Join-Path $base 'downloads'),(Join-Path $base 'models'),(Join-Path $base 'wheels') -File -Recurse | Measure-Object Length -Sum).Sum
if ($downloaded -gt 2000000000) { throw 'Presupuesto de 2 GB excedido; no instalar' }
& $venv -m pip --isolated install --require-hashes --no-index --find-links (Join-Path $base 'wheels') -r $lock
if ($LASTEXITCODE) { throw 'Instalación pip falló' }
& $venv -m pip --isolated freeze | Set-Content -LiteralPath (Join-Path $base 'requirements.lock.txt') -Encoding utf8
Get-ChildItem (Join-Path $base 'wheels') -File | ForEach-Object { @{path=$_.Name;bytes=$_.Length;sha256=(Get-FileHash -LiteralPath $_.FullName).Hash} | ConvertTo-Json -Compress } | Set-Content -LiteralPath (Join-Path $base 'wheels.jsonl') -Encoding utf8
Write-Output "Total descargas conservadas: $downloaded bytes"
