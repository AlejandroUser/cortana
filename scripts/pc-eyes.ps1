param(
    [Parameter(Mandatory = $true)]
    [ValidateSet('status', 'list', 'observe', 'focus')]
    [string] $Action
)

$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false)
[Console]::InputEncoding = [System.Text.UTF8Encoding]::new($false)

function Stop-PcEyes([string] $Code) {
    throw [InvalidOperationException]::new($Code)
}

function Assert-InteractiveDesktop {
    $state = [PcEyesNative]::DesktopState()
    if ($state -ne 'interactive') { Stop-PcEyes $state }
}

function Get-TargetProcess([IntPtr] $Handle) {
    if (!$Handle.ToInt64() -or ![PcEyesNative]::IsWindow($Handle) -or
        ![PcEyesNative]::IsWindowVisible($Handle) -or
        [PcEyesNative]::GetWindow($Handle, 4) -ne [IntPtr]::Zero -or
        [PcEyesNative]::ClassName($Handle) -cne 'Notepad') { return }

    $processId = [uint32] 0
    $threadId = [PcEyesNative]::GetWindowThreadProcessId($Handle, [ref]$processId)
    if (!$threadId -or !$processId) { return }
    try {
        $process = Get-Process -Id $processId -ErrorAction Stop
        if ($process.SessionId -ne $currentSession -or $process.ProcessName -ine 'notepad') { return }
        $path = $process.MainModule.FileName
        $windows = [Environment]::GetFolderPath([Environment+SpecialFolder]::Windows)
        $programFiles = [Environment]::GetFolderPath([Environment+SpecialFolder]::ProgramFiles)
        $packageRoot = [regex]::Escape((Join-Path $programFiles 'WindowsApps'))
        $modern = $path -match ('^' + $packageRoot + '\\Microsoft\.WindowsNotepad_[0-9.]+_(?:x64|x86|arm64)__8wekyb3d8bbwe\\Notepad\\Notepad\.exe$')
        $legacy = $path -ieq (Join-Path $windows 'System32\notepad.exe') -or $path -ieq (Join-Path $windows 'notepad.exe')
        if (!$modern -and !$legacy) { return }
        return @{ pid = $processId; started = $process.StartTime.ToUniversalTime().Ticks; thread = $threadId; modern = $modern }
    } catch { return }
}

function Assert-NoDialog([IntPtr] $Handle, $Root) {
    $popup = [PcEyesNative]::GetLastActivePopup($Handle)
    if (![PcEyesNative]::IsWindowEnabled($Handle) -or
        ($popup -ne $Handle -and [PcEyesNative]::IsWindowVisible($popup))) {
        Stop-PcEyes 'unexpected_dialog'
    }
    foreach ($dialog in $Root.FindAll([System.Windows.Automation.TreeScope]::Descendants, $dialogCondition)) {
        if (!$dialog.Current.IsOffscreen) { Stop-PcEyes 'unexpected_dialog' }
    }
}

function Get-WindowSnapshot([IntPtr] $Handle, [IntPtr] $Foreground, [bool] $IncludeControls) {
    $targetProcess = Get-TargetProcess $Handle
    if (!$targetProcess) { Stop-PcEyes 'target_changed' }
    $root = [System.Windows.Automation.AutomationElement]::FromHandle($Handle)
    if (!$root -or $root.Current.ProcessId -ne $targetProcess.pid) { Stop-PcEyes 'target_changed' }
    Assert-NoDialog $Handle $root

    $selectedTab = ''
    if ($targetProcess.modern) {
        $tabItems = $root.FindAll([System.Windows.Automation.TreeScope]::Descendants, $tabsCondition)
        if ($tabItems.Count -gt 100) { Stop-PcEyes 'target_changed' }
        $selected = @(
            foreach ($tab in $tabItems) {
                $pattern = $null
                if ($tab.TryGetCurrentPattern([System.Windows.Automation.SelectionItemPattern]::Pattern, [ref]$pattern) -and
                    $pattern.Current.IsSelected) {
                    $tab.GetRuntimeId() -join '.'
                }
            }
        )
        if ($selected.Count -ne 1 -or !$selected[0]) { Stop-PcEyes 'target_changed' }
        $selectedTab = $selected[0]
    }
    $title = [PcEyesNative]::Title($Handle)
    if ([string]::IsNullOrWhiteSpace($title)) { Stop-PcEyes 'target_changed' }

    $controls = @()
    if ($IncludeControls) {
        $controls = @(
            $items = $root.FindAll([System.Windows.Automation.TreeScope]::Descendants, $controlsCondition)
            foreach ($item in ($items | Select-Object -First 40)) {
                $state = $item.Current
                if ($state.ProcessId -ne $targetProcess.pid -or $state.IsOffscreen) { continue }
                @{ type = $state.ControlType.ProgrammaticName; enabled = $state.IsEnabled; focused = $state.HasKeyboardFocus }
            }
        )
    }

    $identitySource = ([ordered]@{
        pid = $targetProcess.pid
        thread = $targetProcess.thread
        started = $targetProcess.started
        hwnd = $Handle.ToInt64()
        window = $root.GetRuntimeId() -join '.'
        tab = $selectedTab
        title = $title
    } | ConvertTo-Json -Compress)
    $hasher = [Security.Cryptography.SHA256]::Create()
    try { $identity = [Convert]::ToBase64String($hasher.ComputeHash([Text.Encoding]::UTF8.GetBytes($identitySource))) }
    finally { $hasher.Dispose() }
    return @{
        window = @{
            hwnd = $Handle.ToInt64().ToString(); pid = $targetProcess.pid; identity = $identity
            title = $title; active = $Handle -eq $Foreground; foreground = $Foreground.ToInt64().ToString()
        }
        controls = $controls
    }
}

function Select-Window($Requested, [IntPtr] $Foreground) {
    $handle = [IntPtr]::new([long]$Requested.hwnd)
    if ($Foreground.ToInt64().ToString() -cne $Requested.foreground) { Stop-PcEyes 'focus_changed' }
    $snapshot = Get-WindowSnapshot $handle $Foreground ($Action -eq 'observe')
    if ($Requested.pid -ne $snapshot.window.pid -or $Requested.identity -cne $snapshot.window.identity) {
        Stop-PcEyes 'target_changed'
    }

    $check = Get-WindowSnapshot $handle $Foreground $false
    if ($check.window.identity -cne $snapshot.window.identity) { Stop-PcEyes 'target_changed' }
    Assert-InteractiveDesktop
    if ([PcEyesNative]::GetForegroundWindow() -ne $Foreground) { Stop-PcEyes 'focus_changed' }

    if ($Action -eq 'observe') {
        return @{ ok = $true; window = $check.window; controls = $snapshot.controls }
    }
    if ($handle -ne $Foreground) {
        if ([PcEyesNative]::IsIconic($handle) -or ![PcEyesNative]::SetForegroundWindow($handle)) {
            Stop-PcEyes 'focus_denied'
        }
        for ($attempt = 0; $attempt -lt 8 -and [PcEyesNative]::GetForegroundWindow() -eq $Foreground; $attempt++) {
            Start-Sleep -Milliseconds 25
        }
    }
    Assert-InteractiveDesktop
    if ([PcEyesNative]::GetForegroundWindow() -ne $handle) { Stop-PcEyes 'focus_denied' }
    $after = Get-WindowSnapshot $handle $handle $false
    if ($after.window.identity -cne $snapshot.window.identity) { Stop-PcEyes 'target_changed' }
    Assert-InteractiveDesktop
    if ([PcEyesNative]::GetForegroundWindow() -ne $handle) { Stop-PcEyes 'focus_changed' }
    return @{ ok = $true; window = $after.window }
}

try {
    Add-Type -TypeDefinition @"
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Text;

public static class PcEyesNative {
    [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr window);
    [DllImport("user32.dll")] public static extern bool IsWindow(IntPtr window);
    [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr window);
    [DllImport("user32.dll")] public static extern bool IsWindowEnabled(IntPtr window);
    [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr window);
    [DllImport("user32.dll")] public static extern IntPtr GetWindow(IntPtr window, uint command);
    [DllImport("user32.dll")] public static extern IntPtr GetLastActivePopup(IntPtr window);
    [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr window, out uint process);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetClassName(IntPtr window, StringBuilder value, int size);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetWindowText(IntPtr window, StringBuilder value, int size);
    [DllImport("user32.dll", SetLastError = true)] static extern IntPtr OpenInputDesktop(uint flags, bool inherit, uint access);
    [DllImport("user32.dll")] static extern bool CloseDesktop(IntPtr desktop);
    [DllImport("user32.dll")] static extern IntPtr GetThreadDesktop(uint thread);
    [DllImport("kernel32.dll")] static extern uint GetCurrentThreadId();
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern bool GetUserObjectInformation(IntPtr handle, int index, StringBuilder value, uint size, out uint required);
    [DllImport("wtsapi32.dll", CharSet = CharSet.Unicode)] static extern bool WTSQuerySessionInformation(IntPtr server, int session, int info, out IntPtr data, out uint bytes);
    [DllImport("wtsapi32.dll")] static extern void WTSFreeMemory(IntPtr data);
    delegate bool EnumCallback(IntPtr window, IntPtr context);
    [DllImport("user32.dll")] static extern bool EnumWindows(EnumCallback callback, IntPtr context);

    static string DesktopName(IntPtr desktop) {
        var name = new StringBuilder(260);
        uint required;
        return GetUserObjectInformation(desktop, 2, name, 520, out required) ? name.ToString() : null;
    }

    public static string DesktopState() {
        int session = Process.GetCurrentProcess().SessionId;
        if (!Environment.UserInteractive || session == 0 ||
            !String.Equals(DesktopName(GetThreadDesktop(GetCurrentThreadId())), "Default", StringComparison.OrdinalIgnoreCase))
            return "pc_unavailable";
        IntPtr desktop = OpenInputDesktop(0, false, 0x0001);
        if (desktop == IntPtr.Zero) return Marshal.GetLastWin32Error() == 5 ? "pc_locked" : "pc_unavailable";
        try {
            var name = DesktopName(desktop);
            if (name == null) return "pc_unavailable";
            if (!String.Equals(name, "Default", StringComparison.OrdinalIgnoreCase)) return "pc_locked";
        } finally { CloseDesktop(desktop); }

        const int wtsConnectState = 8;
        const int wtsActive = 0;
        IntPtr data;
        uint bytes;
        if (!WTSQuerySessionInformation(IntPtr.Zero, session, wtsConnectState, out data, out bytes))
            return "pc_unavailable";
        try {
            return bytes >= sizeof(int) && Marshal.ReadInt32(data) == wtsActive ? "interactive" : "pc_unavailable";
        } finally { WTSFreeMemory(data); }
    }

    public static IntPtr[] Windows() {
        var windows = new List<IntPtr>();
        if (!EnumWindows((window, context) => { windows.Add(window); return true; }, IntPtr.Zero))
            throw new InvalidOperationException();
        return windows.ToArray();
    }

    public static string ClassName(IntPtr window) {
        var value = new StringBuilder(256);
        GetClassName(window, value, value.Capacity);
        return value.ToString();
    }

    public static string Title(IntPtr window) {
        var value = new StringBuilder(4096);
        GetWindowText(window, value, value.Capacity);
        return value.Length < value.Capacity - 1 ? value.ToString() : null;
    }
}
"@

    Assert-InteractiveDesktop
    if ($Action -eq 'status') {
        $result = @{ ok = $true }
    } else {
        Add-Type -AssemblyName UIAutomationClient, UIAutomationTypes
        $currentSession = [Diagnostics.Process]::GetCurrentProcess().SessionId
        $property = [System.Windows.Automation.AutomationElement]::ControlTypeProperty
        $tabsCondition = [System.Windows.Automation.PropertyCondition]::new($property, [System.Windows.Automation.ControlType]::TabItem)
        $dialogCondition = [System.Windows.Automation.PropertyCondition]::new($property, [System.Windows.Automation.ControlType]::Window)
        $properties = [System.Windows.Automation.Condition[]] @(
            foreach ($type in 'Document', 'Edit', 'Button', 'TabItem', 'MenuItem', 'MenuBar') {
                [System.Windows.Automation.PropertyCondition]::new($property, [System.Windows.Automation.ControlType]::$type)
            }
        )
        $controlsCondition = [System.Windows.Automation.OrCondition]::new($properties)
        $foreground = [PcEyesNative]::GetForegroundWindow()
        if ($Action -eq 'list') {
            $windows = [Collections.Generic.List[object]]::new()
            foreach ($handle in [PcEyesNative]::Windows()) {
                if ($windows.Count -ge 16) { break }
                if (![PcEyesNative]::IsWindowVisible($handle) -or [PcEyesNative]::ClassName($handle) -cne 'Notepad') { continue }
                try {
                    $snapshot = Get-WindowSnapshot $handle $foreground $false
                    $windows.Add($snapshot.window)
                } catch {
                    if ($_.Exception.Message -notin 'target_changed', 'unexpected_dialog') { throw }
                }
            }
            Assert-InteractiveDesktop
            if ($foreground -ne [PcEyesNative]::GetForegroundWindow()) { Stop-PcEyes 'focus_changed' }
            $result = @{ ok = $true; windows = $windows.ToArray() }
        } else {
            $requested = ConvertFrom-Json -InputObject ([Console]::In.ReadToEnd())
            $result = Select-Window $requested $foreground
        }
    }
} catch {
    $code = $_.Exception.Message
    if ($code -notin 'pc_unavailable', 'pc_locked', 'target_changed', 'focus_changed', 'unexpected_dialog', 'focus_denied') {
        $code = 'pc_unavailable'
    }
    $result = @{ ok = $false; code = $code }
}

[Console]::WriteLine((ConvertTo-Json -InputObject $result -Depth 5 -Compress))
