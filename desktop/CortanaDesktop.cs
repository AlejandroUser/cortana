using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Net;
using System.Runtime.InteropServices;
using System.Text.RegularExpressions;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

internal static class CortanaDefenderDesktop
{
    private static readonly Uri Home = new Uri("http://127.0.0.1:4317/");
    private static readonly Uri HealthUrl = new Uri("http://127.0.0.1:4317/api/health");
    private const string ShowEventName = @"Local\CortanaDefenderShowEvent";
    private static Process _ownedBackend;
    private static bool _exiting;
    private static int _lastHighAlerts = -1;

    private static readonly bool TraceEnabled = Environment.GetEnvironmentVariable("CORTANA_DESKTOP_TRACE") == "1";
    private static readonly string TracePath = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
        "CortanaDefender",
        "desktop-trace.log"
    );

    private static void Trace(string msg)
    {
        if (!TraceEnabled) return;
        try
        {
            Directory.CreateDirectory(Path.GetDirectoryName(TracePath));
            File.AppendAllText(TracePath, DateTime.Now.ToString("HH:mm:ss.fff ") + msg + Environment.NewLine);
        }
        catch { }
    }

    [STAThread]
    private static void Main()
    {
        AppDomain.CurrentDomain.UnhandledException += (s, e) => Trace("UnhandledException: " + e.ExceptionObject);
        Application.ThreadException += (s, e) => Trace("ThreadException: " + e.Exception);
        bool first;
        using (var instance = new Mutex(true, @"Local\CortanaDefenderSOCWindow", out first))
        {
            if (first) { Trace("Main start (first=True)"); RunTrayApp(); return; }
            try
            {
                using (var showEvent = EventWaitHandle.OpenExisting(ShowEventName))
                {
                    showEvent.Set();
                    Trace("Signaled existing instance");
                }
            }
            catch (Exception ex) { Trace("Signal error: " + ex.Message); }
        }
    }

    private static bool IsBackendAlive(out int openHighAlerts)
    {
        openHighAlerts = 0;
        try
        {
            var req = (HttpWebRequest)WebRequest.Create(HealthUrl);
            req.Proxy = null;
            req.Timeout = 1500;
            req.ReadWriteTimeout = 1500;
            using (var resp = (HttpWebResponse)req.GetResponse())
            using (var reader = new StreamReader(resp.GetResponseStream()))
            {
                var json = reader.ReadToEnd();
                var m = Regex.Match(json, "\"openHighAlerts\"\\s*:\\s*(\\d+)");
                if (m.Success) int.TryParse(m.Groups[1].Value, out openHighAlerts);
                return resp.StatusCode == HttpStatusCode.OK;
            }
        }
        catch
        {
            return false;
        }
    }

    private static void EnsureBackendStarted()
    {
        int ignored;
        if (IsBackendAlive(out ignored)) return;
        try
        {
            var exeDir = AppDomain.CurrentDomain.BaseDirectory;
            var projectRoot = Path.GetFullPath(Path.Combine(exeDir, "..", ".."));
            var backendDir = Path.Combine(projectRoot, "backend");
            if (!Directory.Exists(backendDir)) return;

            var nodeExe = ResolveNodeExe();
            var tsxCli = Path.Combine(backendDir, "node_modules", "tsx", "dist", "cli.mjs");
            var entryTs = Path.Combine(backendDir, "src", "index.ts");
            if (nodeExe == null || !File.Exists(tsxCli) || !File.Exists(entryTs)) return;

            var psi = new ProcessStartInfo(nodeExe, "\"" + tsxCli + "\" \"" + entryTs + "\"")
            {
                WorkingDirectory = backendDir,
                CreateNoWindow = true,
                UseShellExecute = false,
                WindowStyle = ProcessWindowStyle.Hidden
            };
            _ownedBackend = Process.Start(psi);
            for (var i = 0; i < 20; i++)
            {
                if (IsBackendAlive(out ignored)) break;
                Thread.Sleep(250);
            }
        }
        catch { /* Usuario puede iniciar manualmente si falta Node */ }
    }

    private static string ResolveNodeExe()
    {
        var programFiles = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), "nodejs", "node.exe");
        if (File.Exists(programFiles)) return programFiles;
        var pathEnv = Environment.GetEnvironmentVariable("PATH") ?? "";
        foreach (var dir in pathEnv.Split(';'))
        {
            if (string.IsNullOrWhiteSpace(dir)) continue;
            try
            {
                var candidate = Path.Combine(dir.Trim(), "node.exe");
                if (File.Exists(candidate)) return candidate;
            }
            catch { }
        }
        return null;
    }

    private static void StopOwnedBackend()
    {
        try
        {
            if (_ownedBackend != null && !_ownedBackend.HasExited)
            {
                var taskkill = Path.Combine(Environment.SystemDirectory, "taskkill.exe");
                var killer = Process.Start(new ProcessStartInfo(taskkill, "/PID " + _ownedBackend.Id + " /T /F")
                {
                    CreateNoWindow = true,
                    UseShellExecute = false
                });
                if (killer != null) killer.WaitForExit(3000);
            }
        }
        catch { }
    }

    private static void RunTrayApp()
    {
        Application.EnableVisualStyles();
        EnsureBackendStarted();

        using (var window = new Form())
        using (var view = new WebView2())
        using (var tray = new NotifyIcon())
        using (var menu = new ContextMenuStrip())
        using (var pollTimer = new System.Windows.Forms.Timer())
        {
            window.Text = "Cortana Defender v2.1 · SOC Local";
            window.StartPosition = FormStartPosition.CenterScreen;
            window.Width = 1280;
            window.Height = 840;
            view.Dock = DockStyle.Fill;
            window.Controls.Add(view);

            tray.Icon = SystemIcons.Shield;
            tray.Text = "Cortana Defender · Vigilando (127.0.0.1:4317)";
            tray.Visible = true;

            Action showWindow = () => {
                window.Show();
                window.WindowState = FormWindowState.Normal;
                window.TopMost = true;
                window.TopMost = false;
                window.Activate();
                window.BringToFront();
            };

            EventWaitHandle showSignal = new EventWaitHandle(false, EventResetMode.AutoReset, ShowEventName);
            var signalThread = new Thread(() => {
                while (!_exiting)
                {
                    if (showSignal.WaitOne(500) && !_exiting && window.IsHandleCreated)
                    {
                        try { window.BeginInvoke(showWindow); } catch { }
                    }
                }
            });
            signalThread.IsBackground = true;
            signalThread.Start();

            menu.Items.Add("Abrir Cortana Defender", null, (s, e) => showWindow());
            menu.Items.Add("Salir", null, (s, e) => {
                _exiting = true;
                tray.Visible = false;
                window.Close();
            });
            tray.ContextMenuStrip = menu;
            tray.DoubleClick += (s, e) => showWindow();

            window.FormClosing += (s, e) => {
                if (!_exiting && e.CloseReason == CloseReason.UserClosing)
                {
                    e.Cancel = true;
                    window.Hide();
                    tray.ShowBalloonTip(2500, "Cortana Defender", "Sigue vigilando en la bandeja del sistema.", ToolTipIcon.Info);
                }
            };

            pollTimer.Interval = 15000;
            pollTimer.Tick += (s, e) => {
                int highAlerts;
                var alive = IsBackendAlive(out highAlerts);
                if (!alive)
                {
                    tray.Text = "Cortana Defender · Servidor detenido";
                    return;
                }
                tray.Text = highAlerts > 0
                    ? "Cortana Defender · " + highAlerts + " alerta(s) High/Critical"
                    : "Cortana Defender · Sin alertas críticas";
                if (_lastHighAlerts >= 0 && highAlerts > _lastHighAlerts)
                {
                    tray.ShowBalloonTip(
                        5000,
                        "Cortana Defender · Nueva Alerta",
                        "Se detectaron " + highAlerts + " alerta(s) High/Critical abiertas. Haz doble clic para revisar.",
                        ToolTipIcon.Warning
                    );
                }
                _lastHighAlerts = highAlerts;
            };
            pollTimer.Start();

            window.Shown += async delegate {
                try
                {
                    showWindow();
                    var environment = await CoreWebView2Environment.CreateAsync(null,
                        Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "perfil-defender"));
                    await view.EnsureCoreWebView2Async(environment);
                    var core = view.CoreWebView2;
                    core.Settings.AreHostObjectsAllowed = false;
                    core.Settings.IsWebMessageEnabled = false;
                    core.Settings.AreDevToolsEnabled = false;
                    core.Settings.AreDefaultContextMenusEnabled = false;
                    core.Settings.AreBrowserAcceleratorKeysEnabled = false;
                    core.Settings.IsGeneralAutofillEnabled = false;
                    core.Settings.IsPasswordAutosaveEnabled = false;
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
                    core.NavigationCompleted += delegate(object sender, CoreWebView2NavigationCompletedEventArgs e) {
                        Trace("NavigationCompleted ok=" + e.IsSuccess + " err=" + e.WebErrorStatus + " http=" + e.HttpStatusCode);
                    };
                    core.Navigate(Home.AbsoluteUri);
                    Trace("Navigate called: " + Home.AbsoluteUri);
                }
                catch (Exception error)
                {
                    Trace("WebView2 error: " + error.ToString());
                    MessageBox.Show(window, error.Message, window.Text, MessageBoxButtons.OK, MessageBoxIcon.Error);
                    _exiting = true;
                    window.Close();
                }
            };

            Application.Run(window);
            _exiting = true;
            try { showSignal.Set(); showSignal.Dispose(); } catch { }
            pollTimer.Stop();
            tray.Visible = false;
            StopOwnedBackend();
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
