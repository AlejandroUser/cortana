if ('CortanaDesktopWindow' -as [type]) { return }

Add-Type @'
using System;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Text;

public static class CortanaDesktopWindow
{
    private delegate bool WindowCallback(IntPtr window, IntPtr data);
    [DllImport("user32.dll")] private static extern bool EnumWindows(WindowCallback callback, IntPtr data);
    [DllImport("user32.dll")] private static extern bool IsWindowVisible(IntPtr window);
    [DllImport("user32.dll")] private static extern bool IsIconic(IntPtr window);
    [DllImport("user32.dll")] private static extern bool ShowWindowAsync(IntPtr window, int command);
    [DllImport("user32.dll")] private static extern bool SetForegroundWindow(IntPtr window);
    [DllImport("user32.dll")] private static extern uint GetWindowThreadProcessId(IntPtr window, out uint processId);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] private static extern int GetWindowText(IntPtr window, StringBuilder title, int length);
    [DllImport("user32.dll")] private static extern bool SetWindowPos(IntPtr window, IntPtr after, int x, int y, int width, int height, uint flags);

    public static IntPtr Find(bool native)
    {
        IntPtr result = IntPtr.Zero;
        EnumWindows(delegate(IntPtr window, IntPtr data) {
            if (!IsWindowVisible(window)) return true;
            var title = new StringBuilder(128);
            GetWindowText(window, title, title.Capacity);
            if (title.ToString() != (native ? "Cortana Desktop" : "Cortana \u00b7 Espacio personal")) return true;
            uint processId;
            GetWindowThreadProcessId(window, out processId);
            try {
                using (var process = Process.GetProcessById((int)processId)) {
                    if (native ? process.ProcessName != "CortanaDesktop" : process.ProcessName != "chrome" && process.ProcessName != "msedge") return true;
                }
            } catch (ArgumentException) { return true; }
            result = window;
            return false;
        }, IntPtr.Zero);
        return result;
    }

    public static bool Activate(bool native)
    {
        var window = Find(native);
        if (window == IntPtr.Zero) return false;
        if (IsIconic(window)) ShowWindowAsync(window, 9);
        if (!SetForegroundWindow(window)) {
            // Bring the window above its peers without pinning it on top.
            const uint keepGeometry = 0x0001 | 0x0002 | 0x0010;
            SetWindowPos(window, new IntPtr(-1), 0, 0, 0, 0, keepGeometry);
            SetWindowPos(window, new IntPtr(-2), 0, 0, 0, 0, keepGeometry);
        }
        return true;
    }
}
'@
