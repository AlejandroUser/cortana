import { randomBytes } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Hono } from 'hono';
import { DefenderDatabase } from './storage/db.js';
import { limitJsonPayload, requireSessionToken, zeroTrustHeaders } from './security/middleware.js';
import { createTelemetryService, type TelemetryService } from './telemetry/defender.js';
import { createEmlAnalyzer } from './mail/eml-analyzer.js';
import { reviewSuspiciousMessage } from './mail/message-review.js';
import { createThreatRadar } from './radar/threat-radar.js';
import { createSigmaRunner } from './detection/sigma-runner.js';

export interface CreateDefenderAppOptions {
  projectRoot: string;
  dbPath?: string;
  telemetry?: TelemetryService;
  fetcher?: typeof fetch;
  runSigmaWorker?: () => Promise<Record<string, unknown>>;
}

export function createDefenderApp(options: CreateDefenderAppOptions) {
  const { projectRoot } = options;
  const db = new DefenderDatabase(options.dbPath ?? path.join(projectRoot, 'data', 'cortana-defender.sqlite'));
  const token = randomBytes(32).toString('hex');
  const telemetry = options.telemetry ?? createTelemetryService(projectRoot);
  const analyzeEml = createEmlAnalyzer(db);
  const queryRadar = createThreatRadar({ fetcher: options.fetcher });
  const sigma = createSigmaRunner({ projectRoot, db, runWorker: options.runSigmaWorker });
  const isWindows = process.platform === 'win32' || Boolean(options.telemetry);
  const frontendDist = path.join(projectRoot, 'frontend', 'dist');

  const app = new Hono();
  app.use('*', zeroTrustHeaders());

  // Public local health endpoint (no sensitive data)
  app.get('/api/health', (c) =>
    c.json({
      application: 'cortana-defender',
      version: '1.0.0',
      mode: 'local-zero-trust',
      windowsTelemetryAvailable: isWindows,
      sigmaEngineAvailable: fs.existsSync(path.join(projectRoot, 'backend', 'src', 'detection', 'python', 'campana_blue.py')),
    }),
  );

  // Authenticated API router
  const api = new Hono();
  api.use('*', requireSessionToken(token));

  // 1. Windows Endpoint Telemetry & Posture
  api.get('/telemetry/status', async (c) => {
    if (!isWindows) return c.json({ error: 'Telemetría Defender disponible solo en Windows.' }, 503);
    try {
      const snapshot = await telemetry.readStatus();
      return c.json(snapshot);
    } catch {
      return c.json({ error: 'Windows no completó la consulta de Defender.' }, 503);
    }
  });

  api.get('/telemetry/posture', async (c) => {
    if (!isWindows) return c.json({ error: 'Postura de endpoint disponible solo en Windows.' }, 503);
    try {
      const posture = await telemetry.readPosture();
      return c.json(posture);
    } catch {
      return c.json({ error: 'No se pudo leer la postura del equipo.' }, 503);
    }
  });

  api.get('/telemetry/scan', async (c) => {
    if (!isWindows) return c.json({ error: 'Disponible solo en Windows.' }, 503);
    try {
      return c.json({ scan: await telemetry.getScanState() });
    } catch {
      return c.json({ error: 'Windows no devolvió el estado del análisis.' }, 503);
    }
  });

  api.post('/telemetry/scan', limitJsonPayload(4096), async (c) => {
    if (!isWindows) return c.json({ error: 'Análisis disponible solo en Windows.' }, 503);
    try {
      const body = c.get('jsonBody') as { confirmed?: boolean };
      const scan = await telemetry.startQuickScan(body);
      db.recordAudit('local', 'telemetry.quickscan', 'ok', `baseline=${scan.baseline}`);
      return c.json({ scan }, 202);
    } catch (err) {
      const status = (err as { status?: number })?.status ?? 503;
      const message = err instanceof Error ? err.message : 'Windows no aceptó la solicitud.';
      db.recordAudit('local', 'telemetry.quickscan', status === 400 ? 'denied' : 'error', message);
      return c.json({ error: message }, status as 400 | 409 | 503);
    }
  });

  // 2. Air-Gapped Mail & Message Forensics
  api.get('/mail/history', (c) => c.json({ items: db.listEmlAnalyses(30) }));

  api.post('/mail/analyze', limitJsonPayload(380 * 1024), async (c) => {
    try {
      const body = c.get('jsonBody') as { eml?: string };
      const result = await analyzeEml(body.eml ?? '');
      if (!result) {
        return c.json({ error: 'Selecciona un archivo .eml válido (Base64) de hasta 256 KiB.' }, 400);
      }
      db.recordAudit('local', 'mail.analyze', 'ok', `sha256=${result.sha256.slice(0, 12)} score=${result.score}`);
      return c.json(result);
    } catch {
      return c.json({ error: 'No se pudo interpretar el archivo EML.' }, 422);
    }
  });

  api.post('/mail/review-text', limitJsonPayload(16 * 1024), async (c) => {
    try {
      const body = c.get('jsonBody') as { text?: string };
      const result = reviewSuspiciousMessage(body.text ?? '');
      db.recordAudit('local', 'mail.review_text', 'ok', `status=${result.status}`);
      return c.json(result);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Texto inválido.';
      return c.json({ error: message }, 400);
    }
  });

  // 3. Threat Intelligence Radar (with local software correlation)
  api.get('/radar', async (c) => {
    let software = [] as Awaited<ReturnType<TelemetryService['readPosture']>>['software'];
    if (isWindows) {
      try {
        software = (await telemetry.readPosture()).software;
      } catch {
        /* continuar sin correlación local */
      }
    }
    const sources = await queryRadar(software);
    return c.json({ sources, correlatedSoftwareCount: software.length });
  });

  // 4. Deterministic Detection Engine (pySigma)
  api.get('/detection/jobs', (c) => c.json({ items: sigma.listJobs() }));

  api.post('/detection/sigma', limitJsonPayload(4096), async (c) => {
    try {
      const idemKey = c.req.header('idempotency-key') ?? null;
      const { job, reused } = await sigma.startJob(idemKey);
      return c.json({ job, reused }, reused ? 200 : 201);
    } catch (err) {
      const status = (err as { status?: number })?.status ?? 500;
      return c.json({ error: err instanceof Error ? err.message : 'Error interno.' }, status as 400 | 409 | 500);
    }
  });

  // 5. Immutable Audit Log
  api.get('/audit', (c) => c.json({ items: db.listAudit(60) }));

  app.route('/api', api);

  // Serve built React SOC frontend with per-process token injected into meta tag and full Zero-Trust headers
  const resolvedDist = path.resolve(frontendDist);
  app.get('*', (c) => {
    const reqPath = c.req.path === '/' ? 'index.html' : c.req.path.replace(/^[/\\]+/, '');
    const safeRel = path.normalize(reqPath).replace(/^(\.\.(\/|\\|$))+/, '').replace(/^[/\\]+/, '');
    const fullPath = path.resolve(resolvedDist, safeRel);
    if (fullPath !== resolvedDist && !fullPath.startsWith(resolvedDist + path.sep)) {
      return c.json({ error: 'Ruta no permitida.' }, 403);
    }

    if (fs.existsSync(fullPath) && fs.statSync(fullPath).isFile()) {
      const ext = path.extname(fullPath).toLowerCase();
      if (ext === '.html') {
        const html = fs.readFileSync(fullPath, 'utf8').replace('__CORTANA_TOKEN__', token);
        return c.html(html);
      }
      const mime: Record<string, string> = {
        '.js': 'text/javascript; charset=utf-8',
        '.css': 'text/css; charset=utf-8',
        '.svg': 'image/svg+xml',
        '.png': 'image/png',
        '.json': 'application/json; charset=utf-8',
        '.webmanifest': 'application/manifest+json; charset=utf-8',
      };
      c.header('Content-Type', mime[ext] ?? 'application/octet-stream');
      return c.body(new Uint8Array(fs.readFileSync(fullPath)), 200);
    }

    const indexPath = path.join(frontendDist, 'index.html');
    if (fs.existsSync(indexPath)) {
      const html = fs.readFileSync(indexPath, 'utf8').replace('__CORTANA_TOKEN__', token);
      return c.html(html);
    }
    return c.json({ error: 'Frontend SOC no compilado. Ejecuta npm run build en frontend/.' }, 404);
  });

  return {
    app,
    token,
    db,
    close: () => db.close(),
  };
}
