import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

let cachedPythonPath: string | null = null;

/**
 * Resolves an absolute path to the Python interpreter, avoiding untrusted
 * relative binaries in the current working directory (CWE-427).
 */
export function resolvePythonExecutable(): string {
  if (cachedPythonPath) {
    return cachedPythonPath;
  }

  const envOverride = process.env.CORTANA_PYTHON_PATH?.trim();
  if (envOverride && path.isAbsolute(envOverride) && fs.existsSync(envOverride)) {
    cachedPythonPath = envOverride;
    return cachedPythonPath;
  }

  const isWin = process.platform === 'win32';
  const cwdNorm = path.resolve(process.cwd()).toLowerCase();

  if (isWin) {
    const whereExe = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'where.exe');
    const probe = spawnSync(whereExe, ['python.exe'], { encoding: 'utf8', shell: false, windowsHide: true, timeout: 2000 });
    if (probe.status === 0 && probe.stdout) {
      for (const line of probe.stdout.split(/\r?\n/)) {
        const candidate = line.trim();
        if (!candidate || !path.isAbsolute(candidate)) continue;
        if (path.dirname(candidate).toLowerCase() === cwdNorm) continue;
        cachedPythonPath = candidate;
        return cachedPythonPath;
      }
    }
  }

  const candidates = isWin ? ['python.exe', 'python3.exe'] : ['python3', 'python'];
  const rawPath = process.env.PATH ?? process.env.Path ?? '';
  const pathDirs = rawPath
    .split(path.delimiter)
    .map((d) => d.trim().replace(/^"+|"+$/g, ''))
    .filter((d) => d.length > 0 && path.isAbsolute(d));

  for (const dir of pathDirs) {
    if (path.resolve(dir).toLowerCase() === cwdNorm) continue;
    for (const bin of candidates) {
      const full = path.join(dir, bin);
      try {
        if (fs.existsSync(full)) {
          cachedPythonPath = full;
          return cachedPythonPath;
        }
      } catch {
        /* continue */
      }
    }
  }

  return isWin ? 'python.exe' : '/usr/bin/python3';
}
