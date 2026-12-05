import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import type { ProcessAuditReport, ProcessLolbinFinding, ProcessSnapshotItem } from '../contracts/types.js';

const SENSITIVE_LOLBINS = new Set<string>([
  'powershell.exe',
  'pwsh.exe',
  'cmd.exe',
  'certutil.exe',
  'mshta.exe',
  'rundll32.exe',
  'regsvr32.exe',
  'wscript.exe',
  'cscript.exe',
  'bitsadmin.exe',
  'msiexec.exe',
  'wmic.exe',
  'forfiles.exe',
]);

const HIGH_RISK_PARENTS = new Set<string>([
  'winword.exe',
  'excel.exe',
  'powerpnt.exe',
  'outlook.exe',
  'olk.exe',
  'onenote.exe',
  'acrord32.exe',
  'acrobat.exe',
  'chrome.exe',
  'msedge.exe',
  'firefox.exe',
  'brave.exe',
]);

const ALWAYS_SUSPICIOUS_CHILDREN = new Set<string>([
  'mshta.exe',
  'wscript.exe',
  'cscript.exe',
  'certutil.exe',
  'bitsadmin.exe',
  'regsvr32.exe',
]);

const SHELL_CHILDREN = new Set<string>(['powershell.exe', 'pwsh.exe', 'cmd.exe']);

function normalizeExeName(raw: string | null | undefined): string {
  if (!raw) return '';
  const base = path.basename(raw.trim()).toLowerCase();
  return base.endsWith('.exe') || base.endsWith('.dll') || base.endsWith('.mui') ? base : base;
}

function defangCmd(cmd: string | null | undefined): string {
  if (!cmd) return '';
  return cmd
    .replace(/https?:\/\//gi, (m) => m.toLowerCase().replace('http', 'hxxp'))
    .slice(0, 260);
}

/**
 * Pure deterministic analyzer for LOLBins masquerading (OriginalFilename mismatch),
 * anomalous Office/Browser -> Script parent-child chains, and active LOLBin downloaders.
 */
export function analyzeProcessesForLolbins(processes: ProcessSnapshotItem[]): ProcessLolbinFinding[] {
  const findings: ProcessLolbinFinding[] = [];

  for (const p of processes) {
    const name = normalizeExeName(p.name);
    const parent = normalizeExeName(p.parentName);
    const origRaw = normalizeExeName(p.originalFilename).replace(/\.mui$/i, '');
    const cmd = (p.commandLine ?? '').toLowerCase();

    // 1. Masquerading: PE OriginalFilename is a sensitive LOLBin, but running exe was renamed
    if (origRaw && SENSITIVE_LOLBINS.has(origRaw) && name && name !== origRaw) {
      findings.push({
        ruleId: 'lolbin-masquerade-original-filename',
        severity: 'critical',
        title: `LOLBin renombrado detectado (${p.name} es originalmente ${p.originalFilename})`,
        summary: `PID ${p.pid} ejecutándose como "${p.name}" con OriginalFilename="${p.originalFilename}" (padre: ${p.parentName ?? 'desconocido'})`,
        mitreTags: ['attack.defense_evasion', 'attack.t1036.003'],
        pid: p.pid,
        name: p.name,
        parentName: p.parentName,
        originalFilename: p.originalFilename,
        executablePath: p.executablePath,
      });
      continue;
    }

    // 2. Anomalous Parent-Child (Office / PDF / Browser -> Script/LOLBin)
    if (parent && HIGH_RISK_PARENTS.has(parent)) {
      const alwaysSusp = ALWAYS_SUSPICIOUS_CHILDREN.has(name);
      const suspShell =
        SHELL_CHILDREN.has(name) &&
        (/-enc|\b-encodedcommand\b|frombase64string|downloadstring|\biex\b|invoke-webrequest|net\.webclient|windowstyle\s+hidden|\\appdata\\|\\temp\\|https?:\/\//i.test(
          cmd,
        ));
      if (alwaysSusp || suspShell) {
        findings.push({
          ruleId: 'lolbin-anomalous-parent-child',
          severity: 'high',
          title: `Cadena Padre-Hijo anómala: ${p.parentName} → ${p.name}`,
          summary: `PID ${p.pid} (${p.name}) lanzado por ${p.parentName} · ${defangCmd(p.commandLine) || 'sin argumentos visibles'}`,
          mitreTags: ['attack.execution', 'attack.t1059', 'attack.t1204.002'],
          pid: p.pid,
          name: p.name,
          parentName: p.parentName,
          originalFilename: p.originalFilename,
          executablePath: p.executablePath,
        });
        continue;
      }
    }

    // 3. Active LOLBin Downloader / Proxy Execution command line
    if (
      (name === 'certutil.exe' && cmd.includes('-urlcache')) ||
      (name === 'mshta.exe' && /https?:\/\//i.test(cmd)) ||
      (name === 'bitsadmin.exe' && cmd.includes('/transfer')) ||
      (name === 'regsvr32.exe' && /\/i:\s*https?:\/\//i.test(cmd)) ||
      (name === 'rundll32.exe' && cmd.includes('javascript:'))
    ) {
      findings.push({
        ruleId: 'lolbin-suspicious-cmdline',
        severity: 'high',
        title: `Ejecución activa de LOLBin sospechoso: ${p.name}`,
        summary: `PID ${p.pid} (padre: ${p.parentName ?? 'n/a'}) · ${defangCmd(p.commandLine)}`,
        mitreTags: ['attack.defense_evasion', 'attack.t1218'],
        pid: p.pid,
        name: p.name,
        parentName: p.parentName,
        originalFilename: p.originalFilename,
        executablePath: p.executablePath,
      });
    }
  }

  return findings;
}

export interface ProcessAuditorOptions {
  projectRoot: string;
  collectOverride?: () => Promise<{ checkedAt: string; processes: ProcessSnapshotItem[] }>;
}

export function createProcessAuditor(options: ProcessAuditorOptions) {
  const psScript = path.join(options.projectRoot, 'scripts', 'windows', 'process-audit.ps1');

  const collectProcesses = (): Promise<{ checkedAt: string; processes: ProcessSnapshotItem[] }> =>
    new Promise((resolve, reject) => {
      if (process.platform !== 'win32' || !fs.existsSync(psScript)) {
        return reject(new Error('Colector de procesos Windows no disponible.'));
      }
      const powershell = path.join(
        process.env.SystemRoot || 'C:\\Windows',
        'System32',
        'WindowsPowerShell',
        'v1.0',
        'powershell.exe',
      );
      const child = spawn(powershell, ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', psScript], {
        shell: false,
        windowsHide: true,
      });
      let stdout = '';
      let stderr = '';
      const timer = setTimeout(() => {
        child.kill();
        reject(new Error('Timeout auditando procesos Windows.'));
      }, 15_000);

      child.stdout.on('data', (chunk) => {
        if (stdout.length < 1024 * 1024) stdout += String(chunk);
      });
      child.stderr.on('data', (chunk) => {
        if (stderr.length < 4096) stderr += String(chunk);
      });
      child.on('error', (err) => {
        clearTimeout(timer);
        reject(err);
      });
      child.on('close', (code) => {
        clearTimeout(timer);
        if (code !== 0 || !stdout.trim()) {
          return reject(new Error(stderr.trim() || `process-audit.ps1 exited ${code}`));
        }
        try {
          const parsed = JSON.parse(stdout) as { checkedAt?: string; processes?: ProcessSnapshotItem[] };
          resolve({
            checkedAt: parsed.checkedAt ?? new Date().toISOString(),
            processes: Array.isArray(parsed.processes) ? parsed.processes : [],
          });
        } catch {
          reject(new Error('Salida JSON inválida desde process-audit.ps1'));
        }
      });
    });

  async function audit(): Promise<ProcessAuditReport> {
    try {
      const snap = options.collectOverride ? await options.collectOverride() : await collectProcesses();
      const findings = analyzeProcessesForLolbins(snap.processes);
      return {
        checkedAt: snap.checkedAt,
        available: true,
        totalProcesses: snap.processes.length,
        findings,
      };
    } catch {
      return {
        checkedAt: new Date().toISOString(),
        available: false,
        totalProcesses: 0,
        findings: [],
      };
    }
  }

  return { audit };
}
