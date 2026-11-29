$ErrorActionPreference='Stop'
$root=Split-Path -Parent $PSScriptRoot
$folder=Join-Path $root '.local/defender-lab/hyperv'
$result=[ordered]@{name='Cortana-Defender-Lab';state='pendiente'}
try {
    $feature=Get-WindowsOptionalFeature -Online -FeatureName Microsoft-Hyper-V-All
    if ($feature.State -ne 'Enabled') { throw 'Hyper-V requiere habilitación completa.' }
    Import-Module Hyper-V -ErrorAction Stop
    $iso=Get-Item -LiteralPath (Join-Path $folder 'windows-11-evaluacion-es.iso')
    if ($iso.Length -lt 3GB) { throw 'La imagen ISO está incompleta.' }
    $name=$result.name
    if (Get-VM -Name $name -ErrorAction SilentlyContinue) { throw 'Ya existe una VM con ese nombre.' }
    $disk=Join-Path $folder 'Cortana-Defender-Lab.vhdx'
    if (Test-Path -LiteralPath $disk) { throw 'Ya existe un disco de laboratorio.' }
    $vm=New-VM -Name $name -Generation 2 -MemoryStartupBytes 4GB -NewVHDPath $disk -NewVHDSizeBytes 80GB -Path $folder
    Set-VMProcessor -VM $vm -Count 2
    Set-VMKeyProtector -VM $vm -NewLocalKeyProtector
    Enable-VMTPM -VM $vm
    $dvd=Add-VMDvdDrive -VM $vm -Path $iso.FullName -Passthru
    Set-VMFirmware -VM $vm -FirstBootDevice $dvd
    if (Get-VMNetworkAdapter -VM $vm | Where-Object SwitchName) { throw 'La VM tiene una red conectada.' }
    Start-VM -VM $vm
    $result.state='instalador listo'
} catch {
    $result.detail=$_.Exception.Message
} finally {
    $result | ConvertTo-Json -Compress | Set-Content -LiteralPath (Join-Path $folder 'estado-vm.json') -Encoding UTF8
}
