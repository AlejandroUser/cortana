import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import type { YaraScanResult } from '../contracts/types.js';
import { resolvePythonExecutable } from './python-bin.js';

const MAX_INPUT_BYTES = 2 * 1024 * 1024;
const MAX_OUTPUT_BYTES = 512 * 1024;

export interface YaraRunnerOptions {
  projectRoot: string;
  pythonBin?: string;
  scanOverride?: (data: Buffer) => Promise<YaraScanResult>;
}

export function createYaraRunner({ projectRoot, pythonBin = resolvePythonExecutable(), scanOverride }: YaraRunnerOptions) {
  const pyDir = path.join(projectRoot, 'backend', 'src', 'detection', 'python');
  const scriptPath = path.join(pyDir, 'yara_scanner.py');
  const localPackages = path.join(projectRoot, '.local', 'blue-tools', 'python-packages');
  let running = false;

  const executeWorker = (data: Buffer): Promise<YaraScanResult> =>
    new Promise((resolve, reject) => {
      if (!fs.existsSync(scriptPath)) {
        return reject(new Error('Worker YARA-X (yara_scanner.py) no encontrado.'));
      }
      const env: NodeJS.ProcessEnv = {
        ...process.env,
        PYTHONDONTWRITEBYTECODE: '1',
      };
      if (fs.existsSync(localPackages)) {
        env.PYTHONPATH = env.PYTHONPATH ? `${localPackages}${path.delimiter}${env.PYTHONPATH}` : localPackages;
      }

      const child = spawn(pythonBin, [scriptPath], {
        cwd: pyDir,
        shell: false,
        windowsHide: true,
        env,
      });

      let stdout = '';
      let stderr = '';
      let outBytes = 0;
      let overflow = false;

      const timer = setTimeout(() => {
        child.kill();
        reject(new Error('Tiempo agotado en escaneo YARA-X.'));
      }, 15_000);

      child.stdout.on('data', (chunk) => {
        const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk));
        outBytes += buf.byteLength;
        if (outBytes > MAX_OUTPUT_BYTES) {
          overflow = true;
          child.kill();
          return;
        }
        stdout += buf.toString('utf8');
      });

      child.stderr.on('data', (chunk) => {
        if (stderr.length < 8192) stderr += String(chunk);
      });

      child.on('error', (err) => {
        clearTimeout(timer);
        reject(err);
      });

      child.on('close', (code) => {
        clearTimeout(timer);
        if (overflow) return reject(new Error('Salida YARA-X excedió 512 KiB.'));
        if (code !== 0) return reject(new Error(stderr.trim() || `YARA-X falló con código ${code}`));
        try {
          resolve(JSON.parse(stdout) as YaraScanResult);
        } catch {
          reject(new Error('Salida JSON inválida desde YARA-X.'));
        }
      });

      child.stdin.on('error', () => {
        /* EPIPE / early-exit handled by child error/close listeners */
      });
      child.stdin.end(data);
    });

  async function scanBuffer(data: Buffer): Promise<YaraScanResult> {
    if (!Buffer.isBuffer(data) || data.length === 0) {
      throw Object.assign(new Error('Se requieren bytes válidos para escanear.'), { status: 400 });
    }
    if (data.length > MAX_INPUT_BYTES) {
      throw Object.assign(new Error('Archivo supera el límite seguro de 2 MiB.'), { status: 413 });
    }
    if (running) {
      throw Object.assign(new Error('Ya hay un escaneo YARA-X en curso. Intenta en unos segundos.'), { status: 409 });
    }
    running = true;
    try {
      return await (scanOverride ? scanOverride(data) : executeWorker(data));
    } finally {
      running = false;
    }
  }

  async function scanBase64(encoded: string, filename = 'muestra'): Promise<YaraScanResult & { filename: string }> {
    if (
      typeof encoded !== 'string' ||
      encoded.length === 0 ||
      encoded.length > 4 * Math.ceil(MAX_INPUT_BYTES / 3) ||
      !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded) ||
      encoded.length % 4 !== 0
    ) {
      throw Object.assign(new Error('Carga Base64 inválida o mayor a 2 MiB.'), { status: 400 });
    }
    const raw = Buffer.from(encoded, 'base64');
    if (raw.length === 0 || raw.length > MAX_INPUT_BYTES) {
      throw Object.assign(new Error('Archivo vacío o mayor a 2 MiB.'), { status: 413 });
    }
    const result = await scanBuffer(raw);
    return { ...result, filename: String(filename || 'muestra').slice(0, 120) };
  }

  return { scanBuffer, scanBase64 };
}
