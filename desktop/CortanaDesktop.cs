using System;
using System.Diagnostics;
using System.IO;
using System.Runtime.InteropServices;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

internal static class CortanaDefenderDesktop
{
    private static readonly Uri Home = new Uri("http://127.0.0.1:4317/");

    [DllImport("user32.dll")] private static extern bool ShowWindowAsync(IntPtr window, int command);
    [DllImport("user32.dll")] private static extern bool SetForegroundWindow(IntPtr window);

    [STAThread]
    private static void Main()
    {
        bool first;
        using (var instance = new Mutex(true, @"Local\CortanaDefenderSOCWindow", out first))
        {
            if (first) { RunWindow(); return; }
            foreach (var process in Process.GetProcessesByName("CortanaDefender"))
            using (process)
            {
                var handle = process.MainWindowHandle;
                if (handle == IntPtr.Zero) continue;
                ShowWindowAsync(handle, 9);
                SetForegroundWindow(handle);
                break;
            }
        }
    }

    private static void RunWindow()
    {
        Application.EnableVisualStyles();
        using (var window = new Form())
        using (var view = new WebView2())
        {
            window.Text = "Cortana Defender · SOC Local";
            window.Width = 1280;
            window.Height = 840;
            view.Dock = DockStyle.Fill;
            window.Controls.Add(view);
            window.Shown += async delegate {
                try
                {
                    var environment = await CoreWebView2Environment.CreateAsync(null,
                        Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "perfil-defender"));
                    await view.EnsureCoreWebView2Async(environment);
                    var core = view.CoreWebView2;
                    core.Settings.AreHostObjectsAllowed = false;
                    core.Settings.IsWebMessageEnabled = false;
                    core.NavigationStarting += delegate(object sender, CoreWebView2NavigationStartingEventArgs e) {
                        Uri url;
                        if (Uri.TryCreate(e.Uri, UriKind.Absolute, out url) && url.GetLeftPart(UriPartial.Authority) == Home.GetLeftPart(UriPartial.Authority)) return;
                        e.Cancel = true;
                        if (e.IsUserInitiated && !e.IsRedirected) OpenExternal(e.Uri);
                    };
                    core.NewWindowRequested += delegate(object sender, CoreWebView2NewWindowRequestedEventArgs e) {
                        e.Handled = true;
                        if (e.IsUserInitiated) OpenExternal(e.Uri);
                    };
                    core.PermissionRequested += delegate(object sender, CoreWebView2PermissionRequestedEventArgs e) {
                        e.State = CoreWebView2PermissionState.Deny;
                    };
                    core.Navigate(Home.AbsoluteUri);
                }
                catch (Exception error)
                {
                    MessageBox.Show(window, error.Message, window.Text, MessageBoxButtons.OK, MessageBoxIcon.Error);
                    window.Close();
                }
            };
            Application.Run(window);
        }
    }

    private static void OpenExternal(string value)
    {
        Uri url;
        if (!Uri.TryCreate(value, UriKind.Absolute, out url) || url.Scheme != "https") return;
        try { Process.Start(new ProcessStartInfo(url.AbsoluteUri) { UseShellExecute = true }); }
        catch (System.ComponentModel.Win32Exception)
        {
            MessageBox.Show("Windows no pudo abrir este enlace HTTPS.", "Cortana Defender");
        }
    }
}
