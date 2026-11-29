param([switch]$Detener)
$ErrorActionPreference='Stop'
$projectRoot=(Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$stateDir=Join-Path $projectRoot '.local/hotkey'
New-Item -ItemType Directory -Force -Path $stateDir | Out-Null
$state=Join-Path $stateDir 'estado.json'
$stopFile=Join-Path $stateDir 'detener'
if($Detener){Set-Content -LiteralPath $stopFile -Value 'stop';return}
Add-Type @'
using System;
using System.Runtime.InteropServices;
public class CortanaHotkey : IDisposable {
 [StructLayout(LayoutKind.Sequential)] struct POINT { public int x,y; }
 [StructLayout(LayoutKind.Sequential)] struct MSG { public IntPtr hwnd;public uint message;public UIntPtr wParam;public IntPtr lParam;public uint time;public POINT pt;public uint lPrivate; }
 [DllImport("user32.dll",SetLastError=true)] static extern bool RegisterHotKey(IntPtr h,int id,uint modifiers,uint key);
 [DllImport("user32.dll")] static extern bool UnregisterHotKey(IntPtr h,int id);
 [DllImport("user32.dll")] static extern bool PeekMessage(out MSG msg,IntPtr h,uint min,uint max,uint remove);
 public CortanaHotkey(){if(!RegisterHotKey(IntPtr.Zero,1,0x4003,0x43))throw new InvalidOperationException("Ctrl+Alt+C ya está ocupado o no se pudo registrar.");}
 public bool Pressed(){MSG m;return PeekMessage(out m,IntPtr.Zero,0x312,0x312,1) && m.wParam.ToUInt64()==1;}
 public void Dispose(){UnregisterHotKey(IntPtr.Zero,1);}
}
'@
$mutex=New-Object System.Threading.Mutex($false,'Local\CortanaLocalHotkey')
if(-not $mutex.WaitOne(0)){$mutex.Dispose();return}
$hotkey=$null
try{
 if(Test-Path -LiteralPath $stopFile){Remove-Item -LiteralPath $stopFile}
 $hotkey=New-Object CortanaHotkey
 $launcher=Join-Path $projectRoot 'INICIAR-CORTANA.ps1'
 $engine=(Get-Process -Id $PID).Path
 $script:lastLaunch=[datetime]::MinValue
 @{active=$true;pid=$PID;shortcut='Ctrl+Alt+C';registeredAt=[datetime]::UtcNow.ToString('o')} | ConvertTo-Json | Set-Content -LiteralPath $state -Encoding utf8
 while(-not (Test-Path -LiteralPath $stopFile)){
  if($hotkey.Pressed() -and ([datetime]::UtcNow-$script:lastLaunch).TotalMilliseconds -ge 500){
   $script:lastLaunch=[datetime]::UtcNow
   Start-Process -FilePath $engine -ArgumentList @('-NoProfile','-WindowStyle','Hidden','-File',('"'+$launcher+'"')) -WorkingDirectory $projectRoot -WindowStyle Hidden
  }
  Start-Sleep -Milliseconds 150
 }
}catch{
 @{active=$false;error=$_.Exception.Message} | ConvertTo-Json | Set-Content -LiteralPath $state -Encoding utf8
 throw
}finally{
 if($hotkey){$hotkey.Dispose()}
 $mutex.ReleaseMutex();$mutex.Dispose()
 if(Test-Path -LiteralPath $stopFile){Remove-Item -LiteralPath $stopFile}
 if($hotkey){@{active=$false} | ConvertTo-Json | Set-Content -LiteralPath $state -Encoding utf8}
}
