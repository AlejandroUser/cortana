import { execFile, spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { CollectedChannelResult, EventHuntAlert, EventHuntReport, RawWindowsEvent } from '../contracts/types.js';
import type { DefenderDatabase } from '../storage/db.js';

const MAX_OUTPUT_BYTES = 1024 * 1024;

function defangText(text: string): string {
  return text
    .replace(/https?:\/\//gi, (m) => m.replace(/tt/i, 'xx'))
    .replace(/\b([a-z0-9-]+)\.([a-z]{2,12})\b/gi, '$1[.]$2')
    .slice(0, 260);
}

interface SigmaEvalResponse {
  status: string;
  reason?: string;
  rulesSha256?: string | null;
  results?: Array<{
    recordId: number | null;
    eventId?: number;
    channel?: string;
    at?: string;
    status: 'match' | 'no_match' | 'unknown';
    matches: Array<{ ruleId: string; title: string; level: string; tags: string[] }>;
  }>;
}

import { resolvePythonExecutable } from './python-bin.js';

export interface EventHunterOptions {
  projectRoot: string;
  db: DefenderDatabase;
  pythonBin?: string;
  collectOverride?: () => Promise<{ collectedAt: string; channels: CollectedChannelResult[] }>;
  evaluateOverride?: (events: RawWindowsEvent[]) => Promise<SigmaEvalResponse>;
}

export function createEventHunter({
  projectRoot,
  db,
  pythonBin = resolvePythonExecutable(),
  collectOverride,
  evaluateOverride,
}: EventHunterOptions) {
  const psScript = path.join(projectRoot, 'scripts', 'windows', 'collect-events.ps1');
  const pyDir = path.join(projectRoot, 'backend', 'src', 'detection', 'python');
  const pyScript = path.join(pyDir, 'sigma_events.py');
  const localPackages = path.join(projectRoot, '.local', 'blue-tools', 'python-packages');
  let running = false;

  const collectWindowsEvents = (): Promise<{ collectedAt: string; channels: CollectedChannelResult[] }> =>
    new Promise((resolve, reject) => {
      const powershell = path.join(
        process.env.SystemRoot || 'C:\\Windows',
        'System32',
        'WindowsPowerShell',
        'v1.0',
        'powershell.exe',
      );
      execFile(
        powershell,
        ['-NoProfile', '-NonInteractive', '-File', psScript],
        { shell: false, windowsHide: true, timeout: 25_000, maxBuffer: 4 * 1024 * 1024 },
        (err, stdout) => {
          if (err) return reject(err);
          try {
            resolve(JSON.parse(stdout) as { collectedAt: string; channels: CollectedChannelResult[] });
          } catch (parseErr) {
            reject(parseErr);
          }
        },
      );
    });

  const evaluateWithSigma = (events: RawWindowsEvent[]): Promise<SigmaEvalResponse> =>
    new Promise((resolve, reject) => {
      if (!events.length) return resolve({ status: 'ok', rulesSha256: null, results: [] });
      if (!fs.existsSync(pyScript)) return reject(new Error('sigma_events.py no encontrado.'));
      const env: NodeJS.ProcessEnv = { ...process.env, PYTHONDONTWRITEBYTECODE: '1' };
      if (fs.existsSync(localPackages)) {
        env.PYTHONPATH = env.PYTHONPATH ? `${localPackages}${path.delimiter}${env.PYTHONPATH}` : localPackages;
      }

      const child = spawn(pythonBin, [pyScript], { cwd: pyDir, shell: false, windowsHide: true, env });
      let stdout = '';
      let stderr = '';
      let outBytes = 0;
      let overflow = false;
      const timer = setTimeout(() => {
        child.kill();
        reject(new Error('Tiempo agotado evaluando eventos Windows con pySigma.'));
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
        if (overflow) return reject(new Error('Salida sigma_events.py excedió 1 MiB.'));
        if (code !== 0) return reject(new Error(stderr.trim() || `sigma_events.py terminó con código ${code}`));
        try {
          resolve(JSON.parse(stdout) as SigmaEvalResponse);
        } catch {
          reject(new Error('JSON inválido desde sigma_events.py.'));
        }
      });

      child.stdin.on('error', () => {
        /* EPIPE manejado por error/close */
      });
      child.stdin.end(JSON.stringify({ events }));
    });

  async function hunt(): Promise<EventHuntReport> {
    if (running) {
      throw Object.assign(new Error('Ya hay una caza de eventos Windows en curso.'), { status: 409 });
    }
    running = true;
    try {
      const collected = await (collectOverride ? collectOverride() : collectWindowsEvents());
      const nowIso = new Date().toISOString();
      const alerts: EventHuntAlert[] = [];
      const newEventsToEval: RawWindowsEvent[] = [];
      const eventByRecord = new Map<string, RawWindowsEvent>();
      const channelsSummary: EventHuntReport['channels'] = [];

      const pendingCursors: Array<{ channel: string; nextCursor: number }> = [];

      for (const ch of collected.channels) {
        const prevCursor = db.getEventCursor(ch.channel);
        if (ch.status !== 'ok') {
          channelsSummary.push({
            channel: ch.channel,
            status: 'unknown',
            reason: ch.reason,
            newEvents: 0,
            lastRecordId: prevCursor ?? 0,
          });
          continue;
        }

        // Anti-forensics: si maxRecordId > 0 y cayó por debajo del cursor previo, el Event Log fue borrado/reiniciado
        let effectiveCursor = prevCursor ?? 0;
        if (prevCursor !== null && ch.maxRecordId > 0 && ch.maxRecordId < prevCursor) {
          alerts.push({
            id: randomUUID(),
            kind: 'anti_forensics_log_reset',
            severity: 'critical',
            channel: ch.channel,
            recordId: ch.maxRecordId,
            eventId: null,
            at: nowIso,
            ruleId: 'event_log_cleared_or_reset',
            title: `Posible borrado o reinicio del Event Log en ${ch.channel} (RecordId ${ch.maxRecordId} < cursor ${prevCursor})`,
            mitreTags: ['attack.defense_evasion', 'attack.t1070.001'],
            excerpt: `El RecordId máximo actual (${ch.maxRecordId}) es menor que el cursor registrado (${prevCursor}). Cursor reiniciado para evitar ceguera.`,
          });
          effectiveCursor = 0;
        }

        const fresh = ch.events.filter((ev) => ev.recordId > effectiveCursor);
        for (const ev of fresh) {
          newEventsToEval.push(ev);
          eventByRecord.set(`${ev.channel}#${ev.recordId}`, ev);
        }

        const nextCursor = Math.max(effectiveCursor, ch.maxRecordId);
        if (ch.maxRecordId > 0 || prevCursor !== null) {
          pendingCursors.push({ channel: ch.channel, nextCursor });
        }

        channelsSummary.push({
          channel: ch.channel,
          status: 'ok',
          reason: null,
          newEvents: fresh.length,
          lastRecordId: nextCursor,
        });
      }

      const evalOut = await (evaluateOverride ? evaluateOverride(newEventsToEval) : evaluateWithSigma(newEventsToEval));

      // Solo confirmar avance de cursores si la evaluación pySigma fue exitosa ('ok')
      if (evalOut.status === 'ok') {
        for (const c of pendingCursors) {
          db.setEventCursor(c.channel, c.nextCursor);
        }
      }
      let unknownEvents = 0;

      for (const res of evalOut.results ?? []) {
        if (res.status === 'unknown') {
          unknownEvents++;
          continue;
        }
        if (res.status === 'match') {
          const orig = res.channel && res.recordId !== null ? eventByRecord.get(`${res.channel}#${res.recordId}`) : undefined;
          for (const m of res.matches) {
            const sev = (['critical', 'high', 'medium', 'low'].includes(m.level) ? m.level : 'medium') as EventHuntAlert['severity'];
            alerts.push({
              id: randomUUID(),
              kind: 'sigma_match',
              severity: sev,
              channel: res.channel ?? orig?.channel ?? 'unknown',
              recordId: res.recordId,
              eventId: res.eventId ?? orig?.eventId ?? null,
              at: res.at || orig?.at || nowIso,
              ruleId: m.ruleId,
              title: m.title,
              mitreTags: m.tags,
              excerpt: defangText(orig?.message ?? ''),
            });
          }
        }
      }

      const report: EventHuntReport = {
        id: randomUUID(),
        huntedAt: nowIso,
        rulesSha256: evalOut.rulesSha256 ?? null,
        evaluatedEvents: newEventsToEval.length,
        unknownEvents,
        channels: channelsSummary,
        alerts,
      };
      db.saveEventHunt(report);
      db.recordAudit(
        'local',
        'detection.events.hunt',
        'ok',
        `evaluated=${report.evaluatedEvents} alerts=${report.alerts.length} unknown=${unknownEvents}`,
      );
      return report;
    } finally {
      running = false;
    }
  }

  return {
    hunt,
    latest: () => db.listEventHunts(1)[0] ?? null,
    history: () => db.listEventHunts(10),
    cursors: () => db.listEventCursors(),
  };
}
