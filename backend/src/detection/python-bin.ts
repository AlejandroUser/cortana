import fs from 'node:fs';
import path from 'node:path';

let cachedPythonPath: string | null = null;

/**
 * Resolves an absolute path to the Python interpreter, avoiding untrusted
 * relative binaries in the current working directory (CWE-427).
 */
export function resolvePythonExecutable(): string {
  if (cachedPythonPath && fs.existsSync(cachedPythonPath)) {
    return cachedPythonPath;
  }

  const envOverride = process.env.CORTANA_PYTHON_PATH?.trim();
  if (envOverride && path.isAbsolute(envOverride) && fs.existsSync(envOverride)) {
    cachedPythonPath = envOverride;
    return cachedPythonPath;
  }

  const isWin = process.platform === 'win32';
  const candidates = isWin ? ['python.exe', 'python3.exe'] : ['python3', 'python'];
  const pathDirs = (process.env.PATH ?? '')
    .split(path.delimiter)
    .map((d) => d.trim())
    .filter((d) => d.length > 0 && path.isAbsolute(d));

  const cwdNorm = path.resolve(process.cwd()).toLowerCase();
  for (const dir of pathDirs) {
    // Skip current working directory entries to prevent CWD binary hijacking
    if (path.resolve(dir).toLowerCase() === cwdNorm) continue;
    for (const bin of candidates) {
      const full = path.join(dir, bin);
      try {
        if (fs.existsSync(full) && fs.statSync(full).isFile()) {
          // On Windows, skip the 0-byte WindowsApps Store stub
          if (isWin && full.toLowerCase().includes('\\microsoft\\windowsapps\\')) continue;
          cachedPythonPath = full;
          return cachedPythonPath;
        }
      } catch {
        /* continue */
      }
    }
  }

  // Fallback to standard OS locations
  const fallback = isWin ? 'python.exe' : '/usr/bin/python3';
  return fallback;
}
