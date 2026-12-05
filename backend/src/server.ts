import { randomBytes, randomUUID, createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Hono } from 'hono';
import { DefenderDatabase, isNonSuppressibleAlert } from './storage/db.js';
import { limitJsonPayload, requireSessionToken, zeroTrustHeaders } from './security/middleware.js';
import { createTelemetryService, type TelemetryService } from './telemetry/defender.js';
import { computeDrift, createBaselineRecord } from './telemetry/baseline-drift.js';
import { createEmlAnalyzer } from './mail/eml-analyzer.js';
import { reviewSuspiciousMessage } from './mail/message-review.js';
import { createThreatRadar } from './radar/threat-radar.js';
import { createThreatIntelService, type ThreatIntelConfig } from './radar/threat-intel.js';
import { createSigmaRunner } from './detection/sigma-runner.js';
import { createYaraRunner } from './detection/yara-runner.js';
import { createDownloadsWatcher } from './detection/downloads-watcher.js';
import { createProcessAuditor } from './detection/process-auditor.js';
import { inspectRuleRegistry } from './detection/rule-registry.js';
import { correlateKillChain } from './detection/killchain-correlator.js';
import { runPurpleBenchmark } from './detection/benchmark-runner.js';
import { createEventHunter } from './detection/event-hunter.js';
import { createLocalAiExplainer, type LocalAiConfig } from './ai/local-explainer.js';
import { createWatchdog } from './watchdog/watchdog.js';
import { resolvePlaybookForAlert } from './response/playbooks.js';
import { buildForensicBundle, renderForensicMarkdown } from './response/incident-export.js';
import type {
  AlertSource,
  AlertStatus,
  AllowlistMatchField,
  BaselineSnapshot,
  CollectedChannelResult,
  ProcessSnapshotItem,
  VerifiedEvidenceBundle,
  YaraScanResult,
} from './contracts/types.js';

export interface CreateDefenderAppOptions {
  projectRoot: string;
  dbPath?: string;
  telemetry?: TelemetryService;
  fetcher?: typeof fetch;
  runSigmaWorker?: () => Promise<Record<string, unknown>>;
  scanYaraOverride?: (data: Buffer) => Promise<YaraScanResult>;
  collectEventsOverride?: () => Promise<{ collectedAt: string; channels: CollectedChannelResult[] }>;
  tiConfigOverride?: ThreatIntelConfig;
  aiConfigOverride?: LocalAiConfig;
  downloadsDirOverride?: string;
  collectProcessesOverride?: () => Promise<{ checkedAt: string; processes: ProcessSnapshotItem[] }>;
  watchdogIntervalMs?: number;
  expectedPort?: number;
}

export function createDefenderApp(options: CreateDefenderAppOptions) {
  const { projectRoot } = options;
  const db = new DefenderDatabase(options.dbPath ?? path.join(projectRoot, 'data', 'cortana-defender.sqlite'));
  const token = randomBytes(32).toString('hex');
  const telemetry = options.telemetry ?? createTelemetryService(projectRoot);
  const yara = createYaraRunner({ projectRoot, scanOverride: options.scanYaraOverride });
  const analyzeEml = createEmlAnalyzer(db, { scanAttachment: (buf) => yara.scanBuffer(buf) });
  const queryRadar = createThreatRadar({ fetcher: options.fetcher });
  const threatIntel = createThreatIntelService({
    projectRoot,
    db,
    fetcher: options.fetcher,
    configOverride: options.tiConfigOverride,
  });
  const sigma = createSigmaRunner({ projectRoot, db, runWorker: options.runSigmaWorker });
  const eventHunter = createEventHunter({ projectRoot, db, collectOverride: options.collectEventsOverride });
  const aiExplainer = createLocalAiExplainer({
    projectRoot,
    fetcher: options.fetcher,
    configOverride: options.aiConfigOverride,
  });
  const downloadsWatcher = createDownloadsWatcher({
    db,
    scanBuffer: (buf) => yara.scanBuffer(buf),
    downloadsDir: options.downloadsDirOverride,
  });
  const processAuditor = createProcessAuditor({
    projectRoot,
    collectOverride: options.collectProcessesOverride,
  });
  const isWindows = process.platform === 'win32' || Boolean(options.telemetry) || Boolean(options.collectEventsOverride);
  const enableDownloadsInWatchdog = options.dbPath !== ':memory:' || Boolean(options.downloadsDirOverride);
  const enableProcessesInWatchdog = options.dbPath !== ':memory:' || Boolean(options.collectProcessesOverride);
  const watchdog = createWatchdog({
    db,
    telemetry,
    runEventHunt: () => eventHunter.hunt(),
    scanDownloads: enableDownloadsInWatchdog ? () => downloadsWatcher.scanDownloads() : undefined,
    auditProcesses: enableProcessesInWatchdog ? () => processAuditor.audit() : undefined,
    isWindows,
    intervalMs: options.watchdogIntervalMs,
  });
  const frontendDist = path.join(projectRoot, 'frontend', 'dist');

  const app = new Hono();
  app.use('*', zeroTrustHeaders(options.expectedPort));

  // Public local health endpoint (counts only, zero sensitive details)
  app.get('/api/health', (c) => {
    const counts = db.getAlertCounts();
    return c.json({
      application: 'cortana-defender',
      version: '3.0.0',
      mode: 'local-zero-trust',
      windowsTelemetryAvailable: isWindows,
      sigmaEngineAvailable: fs.existsSync(path.join(projectRoot, 'backend', 'src', 'detection', 'python', 'campana_blue.py')),
      yaraEngineAvailable: fs.existsSync(path.join(projectRoot, 'backend', 'src', 'detection', 'python', 'yara_scanner.py')),
      threatIntelMode: threatIntel.status().mode,
      aiExplainerMode: aiExplainer.status().mode,
      openAlerts: counts.open,
      openHighAlerts: counts.openHigh,
    });
  });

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

  api.get('/telemetry/baseline', (c) => {
    const active = db.getActiveBaseline();
    if (!active) return c.json({ baseline: null });
    return c.json({
      baseline: {
        id: active.id,
        label: active.label,
        createdAt: active.createdAt,
        createdBy: active.createdBy,
        snapshotSha256: active.snapshotSha256,
        sectionsStatus: active.sectionsStatus,
      },
    });
  });

  api.post('/telemetry/baseline', limitJsonPayload(2048), async (c) => {
    if (!isWindows) return c.json({ error: 'Línea base disponible solo en Windows.' }, 503);
    const body = c.get('jsonBody') as { confirmed?: boolean; label?: string };
    if (body.confirmed !== true) {
      db.recordAudit('local', 'telemetry.baseline.approve', 'denied', 'missing_confirmation');
      return c.json({ error: 'Confirma explícitamente para aprobar la línea base.' }, 400);
    }
    try {
      const [statusSnap, postureSnap] = await Promise.all([telemetry.readStatus(), telemetry.readPosture()]);
      const snapshot: BaselineSnapshot = {
        capturedAt: new Date().toISOString(),
        posture: postureSnap,
        securityControls: {
          defenderService: statusSnap.defender?.service ?? null,
          defenderRealtime: statusSnap.defender?.realtime ?? null,
          firewall: statusSnap.firewall ?? null,
        },
      };
      const record = createBaselineRecord(snapshot, body.label);
      db.saveActiveBaseline(record);
      db.recordAudit(
        'local',
        'telemetry.baseline.approve',
        'ok',
        `id=${record.id} sha256=${record.snapshotSha256.slice(0, 16)}`,
      );
      return c.json(
        {
          baseline: {
            id: record.id,
            label: record.label,
            createdAt: record.createdAt,
            createdBy: record.createdBy,
            snapshotSha256: record.snapshotSha256,
            sectionsStatus: record.sectionsStatus,
          },
        },
        201,
      );
    } catch {
      return c.json({ error: 'No se pudo capturar la postura actual para la línea base.' }, 503);
    }
  });

  api.get('/telemetry/drift', async (c) => {
    if (!isWindows) return c.json({ error: 'Drift disponible solo en Windows.' }, 503);
    try {
      const active = db.getActiveBaseline();
      const [statusSnap, postureSnap] = await Promise.all([telemetry.readStatus(), telemetry.readPosture()]);
      const current: BaselineSnapshot = {
        capturedAt: new Date().toISOString(),
        posture: postureSnap,
        securityControls: {
          defenderService: statusSnap.defender?.service ?? null,
          defenderRealtime: statusSnap.defender?.realtime ?? null,
          firewall: statusSnap.firewall ?? null,
        },
      };
      const report = computeDrift(active, current);
      if (report.counts.critical > 0 || report.integrity === 'tampered') {
        db.recordAudit(
          'local',
          'telemetry.drift.critical',
          'ok',
          `integrity=${report.integrity} critical=${report.counts.critical} sha=${report.driftSha256?.slice(0, 12) ?? 'none'}`,
        );
      }
      return c.json(report);
    } catch {
      return c.json({ error: 'No se pudo calcular el drift actual.' }, 503);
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

  // 4. Deterministic Detection Engines (pySigma & YARA-X)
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

  api.post('/detection/yara', limitJsonPayload(2_900_000), async (c) => {
    try {
      const body = c.get('jsonBody') as { data?: string; filename?: string };
      const result = await yara.scanBase64(body.data ?? '', body.filename);
      db.recordAudit(
        'local',
        'detection.yara',
        'ok',
        `file=${result.filename} status=${result.status} matches=${result.matches.length}`,
      );
      return c.json(result);
    } catch (err) {
      const status = (err as { status?: number })?.status ?? 500;
      const message = err instanceof Error ? err.message : 'Error ejecutando YARA-X.';
      db.recordAudit('local', 'detection.yara', 'error', message);
      return c.json({ error: message }, status as 400 | 409 | 413 | 500);
    }
  });

  let benchmarkRunning = false;

  api.get('/detection/benchmark', (c) => {
    const history = db.listBenchmarkRuns(10);
    return c.json({ latest: history[0] ?? null, history });
  });

  api.post('/detection/benchmark', limitJsonPayload(1024), async (c) => {
    if (benchmarkRunning) {
      return c.json({ error: 'Ya hay una corrida de benchmark en curso.' }, 409);
    }
    benchmarkRunning = true;
    try {
      const report = await runPurpleBenchmark({ projectRoot, db, persist: true });
      db.recordAudit(
        'local',
        'detection.benchmark',
        report.passed ? 'ok' : 'error',
        `passed=${report.passed} cases=${report.totalCases} failures=${report.failures.length}`,
      );
      return c.json(report);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error ejecutando benchmark Purple Team.';
      db.recordAudit('local', 'detection.benchmark', 'error', message);
      return c.json({ error: message }, 500);
    } finally {
      benchmarkRunning = false;
    }
  });

  api.get('/detection/events', (c) =>
    c.json({
      latest: eventHunter.latest(),
      cursors: eventHunter.cursors(),
    }),
  );

  api.post('/detection/events/hunt', limitJsonPayload(1024), async (c) => {
    if (!isWindows) return c.json({ error: 'Caza de eventos disponible solo en Windows.' }, 503);
    try {
      const report = await eventHunter.hunt();
      return c.json(report);
    } catch (err) {
      const status = (err as { status?: number })?.status ?? 503;
      const message = err instanceof Error ? err.message : 'No se pudo completar la caza de eventos.';
      db.recordAudit('local', 'detection.events.hunt', 'error', message);
      return c.json({ error: message }, status as 409 | 503);
    }
  });

  // 5. Opt-In Threat Intelligence (Zero-Leakage, SQLite 24h Cache, Rate-Limited)
  let tiWindowStart = Date.now();
  let tiWindowCount = 0;
  api.get('/intel/status', (c) => c.json(threatIntel.status()));

  api.post('/intel/lookup', limitJsonPayload(4096), async (c) => {
    const now = Date.now();
    if (now - tiWindowStart > 60_000) {
      tiWindowStart = now;
      tiWindowCount = 0;
    }
    if (tiWindowCount >= 15) {
      return c.json({ error: 'Límite de consultas Threat Intel alcanzado (15/min).' }, 429);
    }
    tiWindowCount++;
    try {
      const body = c.get('jsonBody') as { ioc?: string; type?: 'sha256' | 'domain' | 'ip'; confirmed?: boolean };
      const result = await threatIntel.lookup(body);
      db.recordAudit(
        'local',
        'intel.lookup',
        result.status === 'error' ? 'error' : 'ok',
        `type=${result.type} status=${result.status} cached=${result.cached}`,
      );
      return c.json(result);
    } catch (err) {
      const status = (err as { status?: number })?.status ?? 400;
      const message = err instanceof Error ? err.message : 'Consulta Threat Intel rechazada.';
      db.recordAudit('local', 'intel.lookup', 'denied', message);
      return c.json({ error: message }, status as 400 | 500);
    }
  });

  // 6. Layer 3 Opt-In Local AI Explainer (127.0.0.1 only, advisoryOnly: true, single-flight)
  let aiRunning = false;
  api.get('/ai/status', (c) => c.json(aiExplainer.status()));

  api.post('/ai/explain', limitJsonPayload(12 * 1024), async (c) => {
    if (aiRunning) {
      return c.json({ error: 'Ya hay una explicación de IA local en curso.' }, 409);
    }
    aiRunning = true;
    try {
      const body = c.get('jsonBody') as Partial<VerifiedEvidenceBundle>;
      if (!body.source || !['eml', 'yara', 'sigma_events', 'drift'].includes(body.source) || !Array.isArray(body.findings)) {
        return c.json({ error: 'Bundle de evidencia verificada inválido.' }, 400);
      }
      const result = await aiExplainer.explain({
        source: body.source,
        verdict: String(body.verdict ?? 'unknown'),
        score: typeof body.score === 'number' ? body.score : undefined,
        findings: body.findings,
        mitreTags: Array.isArray(body.mitreTags) ? body.mitreTags : undefined,
      });
      db.recordAudit('local', 'ai.explain', 'ok', `source=${body.source} status=${result.status}`);
      return c.json(result);
    } catch (err) {
      const status = (err as { status?: number })?.status ?? 400;
      return c.json({ error: err instanceof Error ? err.message : 'Error en explicador IA local.' }, status as 400 | 500);
    } finally {
      aiRunning = false;
    }
  });

  // 7. Unified Alert Inbox & Local Watchdog
  api.get('/alerts', (c) => {
    const rawStatus = c.req.query('status');
    const filter = rawStatus && ['open', 'ack', 'muted'].includes(rawStatus) ? (rawStatus as AlertStatus) : undefined;
    return c.json({ items: db.listAlerts(filter, 80), counts: db.getAlertCounts() });
  });

  api.post('/alerts/bulk-ack', limitJsonPayload(16 * 1024), (c) => {
    const body = c.get('jsonBody') as { confirmed?: boolean; ids?: unknown };
    if (body.confirmed !== true) {
      db.recordAudit('local', 'alerts.bulk_ack', 'denied', 'Missing confirmed:true');
      return c.json({ error: 'Se requiere confirmed: true para reconocer alertas en lote.' }, 400);
    }
    const ids = Array.isArray(body.ids) ? body.ids.filter((x): x is string => typeof x === 'string') : undefined;
    const updatedCount = db.bulkAckAlerts(ids);
    db.recordAudit('local', 'alerts.bulk_ack', 'ok', `updated=${updatedCount}`);
    return c.json({ updatedCount, counts: db.getAlertCounts() });
  });

  api.get('/alerts/:id/playbook', (c) => {
    const alert = db.getAlert(c.req.param('id'));
    if (!alert) return c.json({ error: 'Alerta no encontrada.' }, 404);
    const playbook = resolvePlaybookForAlert(alert);
    return c.json({ alertId: alert.id, playbook });
  });

  api.get('/alerts/:id/export', (c) => {
    const alert = db.getAlert(c.req.param('id'));
    if (!alert) return c.json({ error: 'Alerta no encontrada.' }, 404);
    const bundle = buildForensicBundle({
      alert,
      counts: db.getAlertCounts(),
      activeBaseline: db.getActiveBaseline(),
    });
    const format = c.req.query('format') === 'md' ? 'md' : 'json';
    db.recordAudit('local', 'alerts.export', 'ok', `id=${alert.id} format=${format}`);
    if (format === 'md') {
      c.header('Content-Type', 'text/markdown; charset=utf-8');
      c.header('Content-Disposition', `attachment; filename="cortana-incident-${alert.id.slice(0, 8)}.md"`);
      return c.body(renderForensicMarkdown(bundle), 200);
    }
    c.header('Content-Disposition', `attachment; filename="cortana-incident-${alert.id.slice(0, 8)}.json"`);
    return c.json(bundle);
  });

  api.post('/alerts/:id/ack', limitJsonPayload(1024), (c) => {
    const updated = db.updateAlertStatus(c.req.param('id'), 'ack');
    if (!updated) return c.json({ error: 'Alerta no encontrada.' }, 404);
    db.recordAudit('local', 'alerts.ack', 'ok', `id=${updated.id}`);
    return c.json({ alert: updated });
  });

  api.post('/alerts/:id/mute', limitJsonPayload(1024), (c) => {
    const existing = db.getAlert(c.req.param('id'));
    if (!existing) return c.json({ error: 'Alerta no encontrada.' }, 404);
    const prov = existing.provenance ?? {};
    if (
      isNonSuppressibleAlert({
        source: existing.source,
        ruleId: typeof prov.ruleId === 'string' ? prov.ruleId : null,
        kind: typeof prov.kind === 'string' ? prov.kind : null,
        title: existing.title,
      })
    ) {
      db.recordAudit('local', 'alerts.mute', 'denied', `Non-suppressible alert id=${existing.id}`);
      return c.json(
        { error: 'Por seguridad Zero-Trust no se permite silenciar alertas críticas de Defender, anti-forense ni integridad de línea base.' },
        400,
      );
    }
    const updated = db.updateAlertStatus(existing.id, 'muted');
    if (!updated) return c.json({ error: 'Alerta no encontrada.' }, 404);
    db.recordAudit('local', 'alerts.mute', 'ok', `id=${updated.id}`);
    return c.json({ alert: updated });
  });

  // 7b. Auditable Allowlist / Suppression Rules (Zero-Trust)
  api.get('/allowlist', (c) => c.json({ items: db.listAllowlistRules() }));

  api.post('/allowlist', limitJsonPayload(4096), (c) => {
    const body = c.get('jsonBody') as {
      confirmed?: boolean;
      source?: unknown;
      matchField?: unknown;
      pattern?: unknown;
      reason?: unknown;
      expiresDays?: unknown;
    };
    if (body.confirmed !== true) {
      db.recordAudit('local', 'allowlist.create', 'denied', 'Missing confirmed:true');
      return c.json({ error: 'Se requiere confirmed: true para crear una regla de Allowlist.' }, 400);
    }
    const source = body.source as AlertSource;
    const matchField = body.matchField as AllowlistMatchField;
    const pattern = typeof body.pattern === 'string' ? body.pattern.trim() : '';
    const reason = typeof body.reason === 'string' ? body.reason.trim() : '';

    if (!['sigma_events', 'drift', 'defender_health', 'downloads_yara', 'process_lolbins', 'killchain'].includes(source)) {
      return c.json({ error: 'Origen de alerta no válido.' }, 400);
    }
    if (!['ruleId', 'title', 'summary_contains', 'key'].includes(matchField)) {
      return c.json({ error: 'Campo de coincidencia no válido.' }, 400);
    }
    if (pattern.length < 3 || pattern.length > 200) {
      return c.json({ error: 'El patrón literal debe tener entre 3 y 200 caracteres.' }, 400);
    }
    if (reason.length < 5 || reason.length > 300) {
      return c.json({ error: 'Debes indicar un motivo auditable (entre 5 y 300 caracteres).' }, 400);
    }
    if (
      isNonSuppressibleAlert({
        source,
        ruleId: matchField === 'ruleId' ? pattern : null,
        kind: matchField === 'key' ? pattern : null,
        title: matchField === 'title' ? pattern : undefined,
      })
    ) {
      db.recordAudit('local', 'allowlist.create', 'denied', `Non-suppressible guard triggered source=${source} pattern=${pattern.slice(0, 60)}`);
      return c.json(
        { error: 'Por seguridad Zero-Trust no se permite suprimir alertas críticas de Defender, anti-forense ni integridad de línea base.' },
        400,
      );
    }

    let expiresAt: string | null = null;
    if (typeof body.expiresDays === 'number' && Number.isFinite(body.expiresDays) && body.expiresDays > 0) {
      const days = Math.min(365, Math.max(1, Math.floor(body.expiresDays)));
      expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
    }

    if (db.listAllowlistRules().length >= 200) {
      return c.json({ error: 'Se alcanzó el límite máximo de 200 reglas de Allowlist.' }, 400);
    }

    const rule = db.createAllowlistRule({
      id: randomUUID(),
      source,
      matchField,
      pattern,
      reason,
      expiresAt,
    });
    db.recordAudit('local', 'allowlist.create', 'ok', `id=${rule.id} source=${source} field=${matchField} pattern=${pattern.slice(0, 60)}`);
    return c.json({ rule }, 201);
  });

  api.delete('/allowlist/:id', (c) => {
    if (c.req.query('confirmed') !== 'true') {
      db.recordAudit('local', 'allowlist.delete', 'denied', 'Missing confirmed=true');
      return c.json({ error: 'Se requiere confirmed=true para revocar una regla de Allowlist.' }, 400);
    }
    const id = c.req.param('id');
    const ok = db.deleteAllowlistRule(id);
    if (!ok) return c.json({ error: 'Regla de Allowlist no encontrada.' }, 404);
    db.recordAudit('local', 'allowlist.delete', 'ok', `id=${id}`);
    return c.json({ deleted: true, id });
  });

  api.get('/watchdog/status', (c) => c.json(watchdog.getStatus()));

  api.post('/watchdog/run-now', limitJsonPayload(1024), async (c) => {
    try {
      const result = await watchdog.runSweep();
      return c.json(result);
    } catch (err) {
      const status = (err as { status?: number })?.status ?? 503;
      return c.json({ error: err instanceof Error ? err.message : 'Error en barrido Watchdog.' }, status as 409 | 503);
    }
  });

  api.post('/watchdog/toggle', limitJsonPayload(1024), (c) => {
    const body = c.get('jsonBody') as { paused?: boolean };
    const next = typeof body.paused === 'boolean' ? body.paused : !watchdog.getStatus().paused;
    return c.json(watchdog.setPaused(next));
  });

  // 7c. Passive Read-Only Downloads YARA-X Watcher (v2.2)
  api.get('/detection/downloads', (c) =>
    c.json({
      directory: downloadsWatcher.getDirectory(),
      items: db.listScannedDownloads(30),
    }),
  );

  api.post('/detection/downloads/scan-now', limitJsonPayload(1024), async (c) => {
    try {
      const summary = await downloadsWatcher.scanDownloads();
      let alertsCreated = 0;
      for (const f of summary.findings) {
        const title = `Descarga sospechosa detectada por YARA-X: ${f.filename}`;
        const desc = `Reglas: ${f.rules.join(', ')} · SHA-256: ${f.sha256.slice(0, 16)}… · ${f.sizeBytes} bytes`;
        const suppressed = db.matchAllowlistRule({
          source: 'downloads_yara',
          title,
          summary: desc,
          key: f.sha256,
        });
        if (suppressed) continue;
        const fp = createHash('sha256').update(`downloads_yara|${f.sha256}`).digest('hex').slice(0, 32);
        const up = db.upsertAlert({
          id: randomUUID(),
          fingerprint: fp,
          severity: 'high',
          source: 'downloads_yara',
          title,
          summary: desc,
          provenance: {
            filename: f.filename,
            sha256: f.sha256,
            sizeBytes: f.sizeBytes,
            rules: f.rules,
            directory: summary.directory,
          },
          seenAt: summary.scannedAt,
        });
        if (up.isNew) alertsCreated++;
      }
      db.recordAudit(
        'local',
        'detection.downloads_scan',
        'ok',
        `newScanned=${summary.newScanned} matches=${summary.matches} alerts=${alertsCreated} oversized=${summary.oversizedSkipped}`,
      );
      return c.json({ ...summary, alertsCreated, items: db.listScannedDownloads(30) });
    } catch (err) {
      const status = (err as { status?: number })?.status ?? 503;
      return c.json({ error: err instanceof Error ? err.message : 'Error escaneando Descargas.' }, status as 409 | 503);
    }
  });

  // 7d. Multi-Stage Behavioral Kill-Chain Correlator (v2.5)
  api.get('/detection/killchain', (c) => {
    const openAlerts = db.listAlerts('open', 100);
    const correlations = correlateKillChain(openAlerts, { windowMinutes: 15 });
    return c.json({
      windowMinutes: 15,
      evaluatedOpenAlerts: openAlerts.length,
      correlations,
    });
  });

  // 7e. Read-Only LOLBins Process Auditor (Parent-Child & OriginalFilename — v2.6)
  api.get('/detection/processes', async (c) => {
    const report = await processAuditor.audit();
    return c.json(report);
  });

  api.post('/detection/processes/audit-now', limitJsonPayload(1024), async (c) => {
    const report = await processAuditor.audit();
    let alertsCreated = 0;
    for (const f of report.findings) {
      const suppressed = db.matchAllowlistRule({
        source: 'process_lolbins',
        title: f.title,
        summary: f.summary,
        ruleId: f.ruleId,
        key: f.executablePath ?? f.name,
      });
      if (suppressed) continue;
      const fp = createHash('sha256')
        .update(`process_lolbins|${f.ruleId}|${f.name.toLowerCase()}|${f.pid}`)
        .digest('hex')
        .slice(0, 32);
      const up = db.upsertAlert({
        id: randomUUID(),
        fingerprint: fp,
        severity: f.severity,
        source: 'process_lolbins',
        title: f.title,
        summary: f.summary,
        provenance: {
          ruleId: f.ruleId,
          pid: f.pid,
          name: f.name,
          parentName: f.parentName,
          originalFilename: f.originalFilename,
          executablePath: f.executablePath,
          mitreTags: f.mitreTags,
        },
        seenAt: report.checkedAt,
      });
      if (up.isNew) alertsCreated++;
    }
    db.recordAudit(
      'local',
      'detection.processes_audit',
      'ok',
      `total=${report.totalProcesses} findings=${report.findings.length} alerts=${alertsCreated}`,
    );
    return c.json({ ...report, alertsCreated });
  });

  // 7f. Detection-as-Code Rule Registry & Integrity Status (v2.7 / v3.0)
  api.get('/detection/rules/status', (c) => c.json(inspectRuleRegistry(projectRoot)));

  // 8. Immutable Audit Log
  api.get('/audit', (c) => c.json({ items: db.listAudit(60) }));

  app.route('/api', api);

  // Serve built React SOC frontend with per-process token injected into meta tag and full Zero-Trust + symlink containment
  const resolvedDist = fs.existsSync(frontendDist) ? fs.realpathSync(frontendDist) : path.resolve(frontendDist);
  const normCase = (p: string) => (process.platform === 'win32' ? p.toLowerCase() : p);
  app.get('*', (c) => {
    const reqPath = c.req.path === '/' ? 'index.html' : c.req.path.replace(/^[/\\]+/, '');
    const safeRel = path.normalize(reqPath).replace(/^(\.\.(\/|\\|$))+/, '').replace(/^[/\\]+/, '');
    const fullPath = path.resolve(resolvedDist, safeRel);
    if (normCase(fullPath) !== normCase(resolvedDist) && !normCase(fullPath).startsWith(normCase(resolvedDist + path.sep))) {
      return c.json({ error: 'Ruta no permitida.' }, 403);
    }

    try {
      if (fs.existsSync(fullPath)) {
        const realFile = fs.realpathSync(fullPath);
        if (!normCase(realFile).startsWith(normCase(resolvedDist + path.sep))) {
          return c.json({ error: 'Ruta no permitida.' }, 403);
        }
        if (fs.statSync(realFile).isFile()) {
          const ext = path.extname(realFile).toLowerCase();
          if (ext === '.html') {
            const html = fs.readFileSync(realFile, 'utf8').replace('__CORTANA_TOKEN__', token);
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
          return c.body(new Uint8Array(fs.readFileSync(realFile)), 200);
        }
      }
      const indexPath = path.join(resolvedDist, 'index.html');
      if (fs.existsSync(indexPath)) {
        const html = fs.readFileSync(indexPath, 'utf8').replace('__CORTANA_TOKEN__', token);
        return c.html(html);
      }
    } catch {
      return c.json({ error: 'Error leyendo recurso estático.' }, 404);
    }
    return c.json({ error: 'Frontend SOC no compilado. Ejecuta npm run build en frontend/.' }, 404);
  });

  return {
    app,
    token,
    db,
    watchdog,
    close: () => {
      watchdog.stop();
      db.close();
    },
  };
}
