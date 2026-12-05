import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { DetectionJobRecord } from '../contracts/types.js';
import type { DefenderDatabase } from '../storage/db.js';
import { resolvePythonExecutable } from './python-bin.js';

const UUID_RE = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;

export interface SigmaRunnerOptions {
  projectRoot: string;
  db: DefenderDatabase;
  pythonBin?: string;
  runWorker?: () => Promise<Record<string, unknown>>;
}

export function createSigmaRunner({ projectRoot, db, pythonBin = resolvePythonExecutable(), runWorker }: SigmaRunnerOptions) {
  const pyDir = path.join(projectRoot, 'backend', 'src', 'detection', 'python');
  const scriptPath = path.join(pyDir, 'campana_blue.py');
  const localPackages = path.join(projectRoot, '.local', 'blue-tools', 'python-packages');

  const MAX_OUTPUT_BYTES = 1024 * 1024;
  let running = false;

  const executePython = (): Promise<Record<string, unknown>> =>
    new Promise((resolve, reject) => {
      if (!fs.existsSync(scriptPath)) {
        return reject(new Error('Motor pySigma (campana_blue.py) no encontrado.'));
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
        reject(new Error('Tiempo agotado ejecutando motor pySigma.'));
      }, 30_000);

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
        if (stderr.length < 16_384) stderr += String(chunk);
      });
      child.on('error', (err) => {
        clearTimeout(timer);
        reject(err);
      });
      child.on('close', (code) => {
        clearTimeout(timer);
        if (overflow) return reject(new Error('Salida de pySigma excedió el límite de 1 MiB.'));
        if (code !== 0) {
          return reject(new Error(stderr.trim() || `pySigma terminó con código ${code}`));
        }
        try {
          resolve(JSON.parse(stdout) as Record<string, unknown>);
        } catch {
          reject(new Error('Salida JSON inválida desde motor pySigma.'));
        }
      });
    });

  async function startJob(idempotencyKey?: string | null): Promise<{ job: DetectionJobRecord; reused: boolean }> {
    if (idempotencyKey !== undefined && idempotencyKey !== null) {
      if (!UUID_RE.test(idempotencyKey)) {
        throw Object.assign(new Error('Idempotency-Key debe ser un UUID válido.'), { status: 400 });
      }
      const existing = db.findJobByIdempotencyKey(idempotencyKey);
      if (existing) {
        return { job: existing, reused: true };
      }
    }

    if (running) {
      throw Object.assign(new Error('Ya hay una campaña pySigma en ejecución. Espera a que termine.'), { status: 409 });
    }
    running = true;

    const job: DetectionJobRecord = {
      id: randomUUID(),
      engine: 'sigma',
      status: 'running',
      idempotencyKey: idempotencyKey ?? null,
      createdAt: new Date().toISOString(),
      finishedAt: null,
      summary: null,
      error: null,
    };
    db.upsertJob(job);
    db.recordAudit('local', 'detection.sigma.start', 'ok', `job=${job.id}`);

    try {
      const summary = await (runWorker ? runWorker() : executePython());
      const completed: DetectionJobRecord = {
        ...job,
        status: 'completed',
        finishedAt: new Date().toISOString(),
        summary,
      };
      db.upsertJob(completed);
      return { job: completed, reused: false };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error ejecutando pySigma.';
      const failed: DetectionJobRecord = {
        ...job,
        status: 'failed',
        finishedAt: new Date().toISOString(),
        error: message.slice(0, 400),
      };
      db.upsertJob(failed);
      db.recordAudit('local', 'detection.sigma.error', 'error', message);
      return { job: failed, reused: false };
    } finally {
      running = false;
    }
  }

  return {
    startJob,
    listJobs: () => db.listJobs(30),
    getJob: (id: string) => db.getJob(id),
  };
}
