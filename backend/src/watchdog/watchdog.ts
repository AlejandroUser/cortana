import { createHash, randomUUID } from 'node:crypto';
import type { BaselineSnapshot, DownloadsScanSummary, EventHuntReport, ProcessAuditReport, WatchdogStatus } from '../contracts/types.js';
import type { DefenderDatabase } from '../storage/db.js';
import type { TelemetryService } from '../telemetry/defender.js';
import { computeDrift } from '../telemetry/baseline-drift.js';
import { correlateKillChain } from '../detection/killchain-correlator.js';

function fp(parts: string[]): string {
  return createHash('sha256').update(parts.join('|')).digest('hex').slice(0, 32);
}

function normalizeSigmaSignature(excerpt: string): string {
  return excerpt
    .toLowerCase()
    .replace(/\b\d{4}-\d{2}-\d{2}[t ]\d{2}:\d{2}:\d{2}[^\s]*/g, '<ts>')
    .replace(/\b\d+\b/g, '<n>')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120);
}

export interface WatchdogOptions {
  db: DefenderDatabase;
  telemetry: TelemetryService;
  runEventHunt: () => Promise<EventHuntReport>;
  scanDownloads?: () => Promise<DownloadsScanSummary>;
  auditProcesses?: () => Promise<ProcessAuditReport>;
  isWindows: boolean;
  intervalMs?: number;
}

export function createWatchdog(options: WatchdogOptions) {
  const { db, telemetry, runEventHunt, scanDownloads, auditProcesses, isWindows } = options;
  const intervalMs = Math.max(30_000, options.intervalMs ?? 5 * 60_000);

  let timer: NodeJS.Timeout | null = null;
  let paused = false;
  let running = false;
  let lastRunAt: string | null = null;
  let lastResult: WatchdogStatus['lastResult'] = 'never';
  let lastError: string | null = null;
  let suppressedLastSweep = 0;

  async function runSweep(): Promise<{ newAlerts: number; totalAlerts: number; suppressed: number; status: WatchdogStatus }> {
    if (running) {
      throw Object.assign(new Error('Watchdog ya está ejecutando un barrido.'), { status: 409 });
    }
    if (!isWindows) {
      lastRunAt = new Date().toISOString();
      lastResult = 'unknown';
      lastError = 'Telemetría Windows no disponible en esta plataforma.';
      return { newAlerts: 0, totalAlerts: 0, suppressed: 0, status: getStatus() };
    }

    running = true;
    const seenAt = new Date().toISOString();
    let newAlerts = 0;
    let totalAlerts = 0;
    let suppressed = 0;
    let hadError = false;
    const errors: string[] = [];

    try {
      // 1. Windows Event Log pySigma Hunt
      try {
        const hunt = await runEventHunt();
        for (const al of hunt.alerts) {
          const summary = al.excerpt || `${al.channel} · Event ${al.eventId ?? 'n/a'} · Record #${al.recordId ?? 'n/a'}`;
          const suppressedBy = db.matchAllowlistRule({
            source: 'sigma_events',
            title: al.title,
            summary,
            ruleId: al.ruleId,
            kind: al.kind,
          });
          if (suppressedBy) {
            suppressed++;
            continue;
          }
          totalAlerts++;
          const dedupKey =
            al.kind === 'anti_forensics_log_reset'
              ? ['sigma_events', al.channel, al.ruleId, 'reset']
              : ['sigma_events', al.channel, al.ruleId, String(al.eventId ?? 'na'), normalizeSigmaSignature(al.excerpt || al.title)];
          const res = db.upsertAlert({
            id: randomUUID(),
            fingerprint: fp(dedupKey),
            severity: al.severity,
            source: 'sigma_events',
            title: al.title,
            summary,
            provenance: {
              kind: al.kind,
              channel: al.channel,
              recordId: al.recordId,
              eventId: al.eventId,
              ruleId: al.ruleId,
              mitreTags: al.mitreTags,
            },
            seenAt,
          });
          if (res.isNew) newAlerts++;
        }
      } catch (err) {
        hadError = true;
        errors.push(err instanceof Error ? err.message : 'Error en caza de eventos');
      }

      // 2. Defender Health + Baseline Drift
      try {
        const [statusSnap, postureSnap] = await Promise.all([telemetry.readStatus(), telemetry.readPosture()]);
        if (statusSnap.defender?.service === false || statusSnap.defender?.realtime === false) {
          totalAlerts++;
          const res = db.upsertAlert({
            id: randomUUID(),
            fingerprint: fp(['defender_health', 'realtime_disabled']),
            severity: 'critical',
            source: 'defender_health',
            title: 'Protección en tiempo real de Microsoft Defender desactivada',
            summary: `service=${String(statusSnap.defender?.service)}, realtime=${String(statusSnap.defender?.realtime)}`,
            provenance: { checkedAt: statusSnap.checkedAt, defender: statusSnap.defender },
            seenAt,
          });
          if (res.isNew) newAlerts++;
        }

        const activeBaseline = db.getActiveBaseline();
        if (activeBaseline) {
          const current: BaselineSnapshot = {
            capturedAt: seenAt,
            posture: postureSnap,
            securityControls: {
              defenderService: statusSnap.defender?.service ?? null,
              defenderRealtime: statusSnap.defender?.realtime ?? null,
              firewall: statusSnap.firewall ?? null,
            },
          };
          const drift = computeDrift(activeBaseline, current);
          if (drift.integrity === 'tampered') {
            totalAlerts++;
            const res = db.upsertAlert({
              id: randomUUID(),
              fingerprint: fp(['drift', 'baseline_tampered', activeBaseline.id]),
              severity: 'critical',
              source: 'drift',
              title: 'Integridad de línea base comprometida (tampered)',
              summary: `El SHA-256 de la línea base ${activeBaseline.id} no coincide con su snapshot guardado.`,
              provenance: { baselineId: activeBaseline.id, integrity: drift.integrity },
              seenAt,
            });
            if (res.isNew) newAlerts++;
          }
          for (const f of drift.findings) {
            if (f.severity !== 'critical' && f.severity !== 'high') continue;
            const title = `Drift ${f.severity.toUpperCase()} en ${f.section}: ${f.kind}`;
            const suppressedBy = db.matchAllowlistRule({
              source: 'drift',
              title,
              summary: f.summary,
              kind: f.kind,
              key: f.key,
            });
            if (suppressedBy) {
              suppressed++;
              continue;
            }
            totalAlerts++;
            const res = db.upsertAlert({
              id: randomUUID(),
              fingerprint: fp(['drift', f.section, f.kind, f.key]),
              severity: f.severity,
              source: 'drift',
              title,
              summary: f.summary,
              provenance: { section: f.section, kind: f.kind, key: f.key, driftSha256: drift.driftSha256 },
              seenAt,
            });
            if (res.isNew) newAlerts++;
          }
        }
      } catch (err) {
        hadError = true;
        errors.push(err instanceof Error ? err.message : 'Error leyendo telemetría/drift');
      }

      // 3. Passive Read-Only Downloads YARA-X Watcher (v2.2)
      if (scanDownloads) {
        try {
          const dl = await scanDownloads();
          for (const f of dl.findings) {
            const title = `Descarga sospechosa detectada por YARA-X: ${f.filename}`;
            const summary = `Reglas: ${f.rules.join(', ')} · SHA-256: ${f.sha256.slice(0, 16)}… · ${f.sizeBytes} bytes`;
            const suppressedBy = db.matchAllowlistRule({
              source: 'downloads_yara',
              title,
              summary,
              key: f.sha256,
            });
            if (suppressedBy) {
              suppressed++;
              continue;
            }
            totalAlerts++;
            const res = db.upsertAlert({
              id: randomUUID(),
              fingerprint: fp(['downloads_yara', f.sha256]),
              severity: 'high',
              source: 'downloads_yara',
              title,
              summary,
              provenance: {
                filename: f.filename,
                sha256: f.sha256,
                sizeBytes: f.sizeBytes,
                rules: f.rules,
                directory: dl.directory,
              },
              seenAt,
            });
            if (res.isNew) newAlerts++;
          }
        } catch (err) {
          hadError = true;
          errors.push(err instanceof Error ? err.message : 'Error vigilando carpeta Descargas');
        }
      }

      // 3b. Read-Only LOLBins Process Auditor (Parent-Child & OriginalFilename — v2.6)
      if (auditProcesses) {
        try {
          const procReport = await auditProcesses();
          for (const f of procReport.findings) {
            const suppressedBy = db.matchAllowlistRule({
              source: 'process_lolbins',
              title: f.title,
              summary: f.summary,
              ruleId: f.ruleId,
              key: f.executablePath ?? f.name,
            });
            if (suppressedBy) {
              suppressed++;
              continue;
            }
            totalAlerts++;
            const res = db.upsertAlert({
              id: randomUUID(),
              fingerprint: fp(['process_lolbins', f.ruleId, f.name.toLowerCase(), String(f.pid)]),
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
              seenAt,
            });
            if (res.isNew) newAlerts++;
          }
        } catch (err) {
          hadError = true;
          errors.push(err instanceof Error ? err.message : 'Error auditando procesos LOLBins');
        }
      }

      // 4. Multi-Stage Behavioral Kill-Chain Correlator (Layer 2.5 — non-suppressible)
      try {
        const openNow = db.listAlerts('open', 100);
        const kcMatches = correlateKillChain(openNow, { windowMinutes: 15 });
        for (const kc of kcMatches) {
          totalAlerts++;
          const res = db.upsertAlert({
            id: randomUUID(),
            fingerprint: fp(['killchain', kc.ruleId, ...kc.correlatedAlertIds]),
            severity: 'critical',
            source: 'killchain',
            title: kc.title,
            summary: kc.summary,
            provenance: {
              ruleId: kc.ruleId,
              stages: kc.stages,
              mitreTags: kc.mitreTags,
              correlatedAlertIds: kc.correlatedAlertIds,
              windowMinutes: kc.windowMinutes,
            },
            seenAt,
          });
          if (res.isNew) newAlerts++;
        }
      } catch (err) {
        hadError = true;
        errors.push(err instanceof Error ? err.message : 'Error en correlación Kill-Chain');
      }

      lastRunAt = seenAt;
      lastResult = hadError ? 'degraded' : 'ok';
      lastError = errors.length ? errors.join(' | ').slice(0, 300) : null;
      suppressedLastSweep = suppressed;
      db.recordAudit(
        'system',
        'watchdog.sweep',
        hadError ? 'error' : 'ok',
        `new=${newAlerts} total=${totalAlerts} suppressed=${suppressed} result=${lastResult}`,
      );
      return { newAlerts, totalAlerts, suppressed, status: getStatus() };
    } finally {
      running = false;
    }
  }

  function start(): void {
    if (timer || !isWindows) return;
    timer = setInterval(() => {
      if (!paused && !running) {
        void runSweep().catch(() => {
          /* estado registrado en lastResult/lastError */
        });
      }
    }, intervalMs);
    timer.unref();
  }

  function stop(): void {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
  }

  function setPaused(next: boolean): WatchdogStatus {
    paused = Boolean(next);
    db.recordAudit('local', 'watchdog.toggle', 'ok', `paused=${paused}`);
    return getStatus();
  }

  function getStatus(): WatchdogStatus {
    const counts = db.getAlertCounts();
    return {
      enabled: isWindows,
      paused,
      running,
      intervalMs,
      lastRunAt,
      lastResult,
      lastError,
      openAlerts: counts.open,
      openHighAlerts: counts.openHigh,
      suppressedLastSweep,
    };
  }

  return { start, stop, runSweep, setPaused, getStatus };
}
