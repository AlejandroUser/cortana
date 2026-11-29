import { execFile } from 'node:child_process';
import path from 'node:path';
import type {
  DefenderStatusSnapshot,
  EndpointPostureSnapshot,
  ScanEvent,
  ScanState,
  ThreatTimelineEntry,
} from '../contracts/types.js';

const DETECTION_ID_RE = /^\{?([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})\}?$/i;
const ACTION_NAMES: Record<number, string> = {
  1: 'limpieza',
  2: 'cuarentena',
  3: 'eliminación',
  6: 'permitido',
  9: 'sin acción',
  10: 'bloqueo',
};

export interface RawThreatEvent {
  event: number;
  record: number;
  at: string;
  detection?: string | null;
  action?: number | null;
}

export function buildThreatTimeline(events: RawThreatEvent[] | null | undefined): ThreatTimelineEntry[] | null {
  if (!Array.isArray(events)) return null;
  const timeline: ThreatTimelineEntry[] = [];
  const records = new Set<number>();
  const detections = new Map<string, number>();

  for (const event of [...events].sort((a, b) => (a?.record ?? 0) - (b?.record ?? 0))) {
    if (
      ![1116, 1117].includes(event?.event) ||
      !Number.isSafeInteger(event.record) ||
      event.record < 1 ||
      typeof event.at !== 'string' ||
      !Number.isFinite(Date.parse(event.at)) ||
      records.has(event.record)
    ) {
      continue;
    }
    records.add(event.record);
    const id = typeof event.detection === 'string' ? event.detection.match(DETECTION_ID_RE)?.[1]?.toLowerCase() ?? null : null;
    if (event.event === 1116) {
      if (id) detections.set(id, event.record);
      timeline.push({
        source: 'Microsoft Defender Antivirus',
        record: event.record,
        event: event.event,
        at: event.at,
        state: 'detección registrada',
      });
    } else {
      timeline.push({
        source: 'Microsoft Defender Antivirus',
        record: event.record,
        event: event.event,
        at: event.at,
        state: 'acción registrada',
        action: typeof event.action === 'number' && Number.isInteger(event.action) ? ACTION_NAMES[event.action] ?? null : null,
        detectionRecord: id ? detections.get(id) ?? null : null,
      });
    }
  }
  return timeline.reverse();
}

export function correlateScan(scan: ScanState, events: ScanEvent[] | null | undefined): ScanState {
  if (!Array.isArray(events)) return scan;
  const starts = events
    .filter(
      (event) =>
        event.event === 1000 &&
        event.quick === true &&
        Boolean(event.scan) &&
        event.record > scan.baseline &&
        Date.parse(event.at) >= scan.requested,
    )
    .sort((a, b) => a.record - b.record);

  if (starts.length !== 1) {
    return starts.length > 1 ? { ...scan, state: 'sin confirmar' } : scan;
  }
  const start = starts[0]!;
  const terminal = events.find(
    (event) => event.scan === start.scan && event.record > start.record && [1001, 1002].includes(event.event),
  );
  return {
    ...scan,
    state: terminal ? (terminal.event === 1001 ? 'terminado' : 'interrumpido') : 'en curso',
    scanId: start.scan ?? undefined,
  };
}

function runPowerShellJson<T>(scriptPath: string, extraArgs: string[] = [], timeoutMs = 25_000): Promise<T> {
  const powershell = path.join(
    process.env.SystemRoot || 'C:\\Windows',
    'System32',
    'WindowsPowerShell',
    'v1.0',
    'powershell.exe',
  );
  const args = ['-NoProfile', '-NonInteractive', '-File', scriptPath, ...extraArgs];
  return new Promise((resolve, reject) => {
    execFile(powershell, args, { shell: false, windowsHide: true, timeout: timeoutMs, maxBuffer: 2 * 1024 * 1024 }, (err, stdout) => {
      if (err) return reject(err);
      if (!stdout.trim()) return resolve(undefined as T);
      try {
        resolve(JSON.parse(stdout) as T);
      } catch (parseErr) {
        reject(parseErr);
      }
    });
  });
}

export interface TelemetryService {
  readStatus: () => Promise<DefenderStatusSnapshot>;
  readPosture: () => Promise<EndpointPostureSnapshot>;
  getScanState: () => Promise<ScanState | null>;
  startQuickScan: (input: { confirmed?: boolean }) => Promise<ScanState>;
}

export function createTelemetryService(
  projectRoot: string,
  overrides?: {
    readRawStatus?: () => Promise<DefenderStatusSnapshot & { threatEvents?: RawThreatEvent[] | null }>;
    readRawPosture?: () => Promise<EndpointPostureSnapshot>;
    launchQuickScan?: () => Promise<void>;
    now?: () => number;
  },
): TelemetryService {
  const defenderScript = path.join(projectRoot, 'scripts', 'windows', 'defender-status.ps1');
  const postureScript = path.join(projectRoot, 'scripts', 'windows', 'posture-audit.ps1');
  const now = overrides?.now ?? Date.now;

  let pendingStatus: Promise<DefenderStatusSnapshot> | null = null;
  let pendingPosture: Promise<EndpointPostureSnapshot> | null = null;
  let cachedPosture: { data: EndpointPostureSnapshot; at: number } | null = null;
  let scan: ScanState | null = null;
  let preparing = false;

  const readStatus = (): Promise<DefenderStatusSnapshot> => {
    if (!pendingStatus) {
      const loader = overrides?.readRawStatus
        ? overrides.readRawStatus()
        : runPowerShellJson<DefenderStatusSnapshot & { threatEvents?: RawThreatEvent[] | null }>(defenderScript);
      pendingStatus = loader
        .then((raw) => ({
          ...raw,
          threatEvents: buildThreatTimeline(raw.threatEvents),
        }))
        .finally(() => {
          pendingStatus = null;
        });
    }
    return pendingStatus;
  };

  const readPosture = (): Promise<EndpointPostureSnapshot> => {
    if (cachedPosture && now() - cachedPosture.at < 5 * 60_000) {
      return Promise.resolve(cachedPosture.data);
    }
    if (!pendingPosture) {
      const loader = overrides?.readRawPosture
        ? overrides.readRawPosture()
        : runPowerShellJson<EndpointPostureSnapshot>(postureScript, [], 30_000);
      pendingPosture = loader
        .then((data) => {
          cachedPosture = { data, at: now() };
          return data;
        })
        .finally(() => {
          pendingPosture = null;
        });
    }
    return pendingPosture;
  };

  const getScanState = async (): Promise<ScanState | null> => {
    if (!scan) return null;
    const { scanEvents } = await readStatus();
    if (!['rechazado', 'terminado', 'interrumpido'].includes(scan.state)) {
      scan = correlateScan(scan, scanEvents);
      if (['solicitado', 'en curso'].includes(scan.state) && now() - scan.requested > 20 * 60_000) {
        scan = { ...scan, state: 'sin confirmar' };
      }
    }
    return scan;
  };

  const startQuickScan = async (input: { confirmed?: boolean }): Promise<ScanState> => {
    if (input?.confirmed !== true) {
      throw Object.assign(new Error('Confirma el análisis rápido explícitamente.'), { status: 400 });
    }
    if (preparing) {
      throw Object.assign(new Error('Ya hay una solicitud de análisis en preparación.'), { status: 409 });
    }
    preparing = true;
    try {
      const previous = await getScanState();
      if (previous && ['solicitado', 'en curso', 'sin confirmar'].includes(previous.state)) {
        throw Object.assign(new Error('Revisa el análisis previo antes de iniciar otro.'), { status: 409 });
      }
      const status = await readStatus();
      if (status.defender?.service !== true || !Array.isArray(status.scanEvents)) {
        throw Object.assign(new Error('Windows no confirmó el servicio Defender o su registro de análisis.'), { status: 409 });
      }
      const events = status.scanEvents;
      const terminalIds = new Set(events.filter((e) => [1001, 1002].includes(e.event)).map((e) => e.scan));
      if (events.some((e) => e.event === 1000 && e.scan && !terminalIds.has(e.scan))) {
        throw Object.assign(new Error('Windows ya informa un análisis activo sin cierre.'), { status: 409 });
      }
      const baseline = Math.max(0, ...events.map((e) => e.record));
      const current: ScanState = { state: 'solicitado', requested: now(), baseline };
      scan = current;
      const launcher =
        overrides?.launchQuickScan ?? (() => runPowerShellJson<void>(defenderScript, ['-QuickScan'], 20 * 60_000));
      Promise.resolve()
        .then(launcher)
        .catch((err: { killed?: boolean; code?: string }) => {
          if (scan?.requested === current.requested && scan.state === 'solicitado') {
            scan = { ...scan, state: err?.killed || err?.code === 'ETIMEDOUT' ? 'sin confirmar' : 'rechazado' };
          }
        });
      return current;
    } finally {
      preparing = false;
    }
  };

  return { readStatus, readPosture, getScanState, startQuickScan };
}
