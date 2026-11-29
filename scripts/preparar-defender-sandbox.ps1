param([switch]$Abrir)
$ErrorActionPreference='Stop'
$root=Split-Path -Parent $PSScriptRoot
$lab=Join-Path $root ('.local/defender-lab/sandbox/prueba-'+[guid]::NewGuid().ToString('N'))
$inputDir=Join-Path $lab 'entrada'
$outputDir=Join-Path $lab 'evidencia'
New-Item -ItemType Directory -Path $inputDir,$outputDir -Force | Out-Null
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'prueba-defender-invitado.ps1') -Destination $inputDir
$source=[Security.SecurityElement]::Escape($inputDir)
$destination=[Security.SecurityElement]::Escape($outputDir)
$file=Join-Path $lab 'Defender-Laboratorio.wsb'
@"
<Configuration>
  <Networking>Disable</Networking>
  <ClipboardRedirection>Disable</ClipboardRedirection>
  <MappedFolders>
    <MappedFolder><HostFolder>$source</HostFolder><SandboxFolder>C:\CortanaLab</SandboxFolder><ReadOnly>true</ReadOnly></MappedFolder>
    <MappedFolder><HostFolder>$destination</HostFolder><SandboxFolder>C:\CortanaEvidence</SandboxFolder><ReadOnly>false</ReadOnly></MappedFolder>
  </MappedFolders>
  <LogonCommand><Command>cmd.exe /d /c powershell.exe -NoProfile -NonInteractive -ExecutionPolicy RemoteSigned -File C:\CortanaLab\prueba-defender-invitado.ps1 &gt;C:\CortanaEvidence\inicio.log 2&gt;&amp;1</Command></LogonCommand>
</Configuration>
"@ | Set-Content -LiteralPath $file -Encoding UTF8
if ($Abrir) {
    $feature=Get-CimInstance Win32_OptionalFeature -Filter "Name='Containers-DisposableClientVM'"
    if ($feature.InstallState -ne 1) { throw 'Windows Sandbox todavía no está habilitado.' }
    Invoke-Item -LiteralPath $file
}
$file
