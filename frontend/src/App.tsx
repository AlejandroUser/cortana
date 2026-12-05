import { useCallback, useEffect, useState } from 'react';
import { apiDelete, apiGet, apiGetText, apiPost } from './api';
import { AlertDrawer, type DrawerAlertItem } from './components/AlertDrawer';
import { CommandPalette, type CommandItem } from './components/CommandPalette';
import { DropZone } from './components/DropZone';
import {
  IconBell,
  IconBook,
  IconCheck,
  IconDownload,
  IconLaptop,
  IconMail,
  IconRadar,
  IconSearch,
  IconShield,
  IconSparkles,
  IconTerminal,
} from './components/Icons';
import { KpiStrip } from './components/KpiStrip';

type Tab = 'alerts' | 'posture' | 'mail' | 'radar' | 'detection';

interface AlertItemView {
  id: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  source: string;
  status: 'open' | 'ack' | 'muted';
  title: string;
  summary: string;
  firstSeenAt: string;
  lastSeenAt: string;
  occurrences: number;
}

interface WatchdogView {
  enabled: boolean;
  paused: boolean;
  running: boolean;
  intervalMs: number;
  lastRunAt: string | null;
  lastResult: string;
  lastError: string | null;
  openAlerts: number;
  openHighAlerts: number;
}

interface DefenderStatus {
  checkedAt: string;
  defender: { service: boolean | null; realtime: boolean | null; signaturesAt: string | null } | null;
  firewall: Array<{ name: string; enabled: string }> | null;
  detections: number | null;
  threatEvents: Array<{ record: number; event: number; at: string; state: string; action?: string | null }> | null;
  physical: {
    encryption: string | null;
    tpm: { present: boolean | null; ready: boolean | null } | null;
    secureBoot: boolean | null;
  };
  windows: { release: string | null; build: string | null; revision: number | null } | null;
}

interface EndpointPosture {
  checkedAt: string;
  softwareCount: number;
  persistence: Array<{ source: string; name: string; target: string }>;
  listeningPorts?: Array<{
    localAddress: string;
    localPort: number;
    pid: number;
    processName: string;
    exposed: boolean;
  }>;
}

interface MailResult {
  sha256: string;
  score: number;
  riskLevel: string;
  verdict: string;
  repeated: boolean;
  headers: {
    fromDomain: string | null;
    replyToDomain: string | null;
    subject: string | null;
    authSummary: { spf: string | null; dkim: string | null; dmarc: string | null };
    receivedHops: number;
  };
  findings: Array<{ id: string; label: string; weight: number; evidence?: string }>;
  defangedUrls: string[];
  attachments: Array<{
    filename: string;
    contentType: string;
    size: number;
    sha256: string;
    suspicious: boolean;
    yaraStatus?: string;
    yaraRules?: string[];
  }>;
  analyzedAt: string;
}

interface RadarSource {
  name: string;
  checked: number | null;
  state: string;
  items: Array<{ id: string; title: string; date: string | null; url: string; action: string; matchedSoftware?: string[] }>;
}

interface DetectionJob {
  id: string;
  engine: string;
  status: string;
  createdAt: string;
  finishedAt: string | null;
  summary: Record<string, unknown> | null;
  error: string | null;
}

interface YaraResult {
  filename: string;
  status: 'match' | 'no_match' | 'unknown';
  reason?: string;
  sizeBytes: number;
  sha256: string | null;
  matches: Array<{ rule: string; description: string; severity: string; category: string }>;
}

interface ThreatIntelResult {
  ioc: string;
  provider: string;
  status: string;
  cached: boolean;
  summary: string;
}

interface AuditEntry {
  id: number;
  at: string;
  actor: string;
  action: string;
  status: string;
  detail: string;
}

interface DriftReportView {
  checkedAt: string;
  hasBaseline: boolean;
  baselineId: string | null;
  baselineLabel: string | null;
  baselineCreatedAt: string | null;
  integrity: 'ok' | 'tampered' | 'none';
  counts: { critical: number; high: number; medium: number; info: number };
  warnings: string[];
  findings: Array<{ section: string; kind: string; severity: string; key: string; summary: string }>;
}

interface BenchmarkReportView {
  id: string;
  createdAt: string;
  passed: boolean;
  totalCases: number;
  engines: Array<{
    engine: string;
    tp: number;
    fp: number;
    tn: number;
    fn: number;
    unknown: number;
    precision: number;
    recall: number;
    fpr: number;
    p95Ms: number;
    passed: boolean;
  }>;
  failures: Array<{ id: string; engine: string; expected: string; actual: string }>;
}

interface EventHuntReportView {
  id: string;
  huntedAt: string;
  rulesSha256: string | null;
  evaluatedEvents: number;
  unknownEvents: number;
  channels: Array<{ channel: string; status: 'ok' | 'unknown'; reason: string | null; newEvents: number; lastRecordId: number }>;
  alerts: Array<{
    id: string;
    kind: string;
    severity: string;
    channel: string;
    recordId: number | null;
    eventId: number | null;
    at: string;
    ruleId: string;
    title: string;
    mitreTags: string[];
    excerpt: string;
  }>;
}

interface AiExplainView {
  status: 'ok' | 'disabled' | 'unavailable' | 'timeout';
  model: string | null;
  advisoryOnly: true;
  disclaimer: string;
  plainSummary?: string;
  recommendedSteps?: string[];
}

interface PlaybookView {
  id: string;
  title: string;
  severityGuidance: string;
  mitreTags: string[];
  whyItMatters: string;
  verificationSteps: string[];
  containmentSteps: string[];
  closureCriteria: string;
  allowlistAllowed: boolean;
}

interface AllowlistRuleView {
  id: string;
  source: 'sigma_events' | 'drift' | 'defender_health' | 'downloads_yara' | 'process_lolbins' | 'killchain';
  matchField: 'ruleId' | 'title' | 'summary_contains' | 'key';
  pattern: string;
  reason: string;
  createdAt: string;
  expiresAt: string | null;
  enabled: boolean;
  hitCount: number;
  lastHitAt: string | null;
}

interface ProcessAuditView {
  checkedAt: string;
  available: boolean;
  totalProcesses: number;
  alertsCreated?: number;
  findings: Array<{
    ruleId: string;
    severity: 'critical' | 'high';
    title: string;
    summary: string;
    pid: number;
    name: string;
    parentName: string | null;
    originalFilename: string | null;
  }>;
}

interface ScannedDownloadView {
  sha256: string;
  filename: string;
  sizeBytes: number;
  status: 'match' | 'no_match' | 'unknown' | 'skipped_oversized';
  rules: string[];
  scannedAt: string;
}

const fmtBool = (v: boolean | null | undefined) => (v === true ? 'Activo' : v === false ? 'Inactivo' : 'Desconocido');

function downloadTextFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function fileToBase64(file: File): Promise<string> {
  return file.arrayBuffer().then((buf) => {
    let binary = '';
    const bytes = new Uint8Array(buf);
    for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]!);
    return btoa(binary);
  });
}

export function App() {
  const [tab, setTab] = useState<Tab>('alerts');
  const [alerts, setAlerts] = useState<AlertItemView[]>([]);
  const [alertFilter, setAlertFilter] = useState<'open' | 'ack' | 'muted' | 'all'>('open');
  const [watchdog, setWatchdog] = useState<WatchdogView | null>(null);
  const [sweeping, setSweeping] = useState(false);
  const [alertsError, setAlertsError] = useState('');
  const [activePlaybook, setActivePlaybook] = useState<{ alertId: string; playbook: PlaybookView } | null>(null);
  const [allowlist, setAllowlist] = useState<AllowlistRuleView[]>([]);
  const [allowDraft, setAllowDraft] = useState<{
    source: 'sigma_events' | 'drift' | 'defender_health' | 'downloads_yara' | 'process_lolbins' | 'killchain';
    matchField: 'ruleId' | 'title' | 'summary_contains' | 'key';
    pattern: string;
    reason: string;
    expiresDays: number;
  } | null>(null);
  const [confirmBulkAck, setConfirmBulkAck] = useState(false);
  const [confirmRevokeId, setConfirmRevokeId] = useState<string | null>(null);
  const [selectedAlert, setSelectedAlert] = useState<DrawerAlertItem | null>(null);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [toasts, setToasts] = useState<Array<{ id: number; text: string; tone: 'ok' | 'err' }>>([]);
  const [downloadsInfo, setDownloadsInfo] = useState<{ directory: string; items: ScannedDownloadView[]; lastMsg?: string } | null>(null);
  const [scanningDownloads, setScanningDownloads] = useState(false);
  const [procAudit, setProcAudit] = useState<ProcessAuditView | null>(null);
  const [auditingProcs, setAuditingProcs] = useState(false);

  const pushToast = useCallback((text: string, tone: 'ok' | 'err' = 'ok') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
  const [status, setStatus] = useState<DefenderStatus | null>(null);
  const [posture, setPosture] = useState<EndpointPosture | null>(null);
  const [scanMsg, setScanMsg] = useState<string>('');
  const [confirmScan, setConfirmScan] = useState(false);
  const [loadingStatus, setLoadingStatus] = useState(false);
  const [statusError, setStatusError] = useState('');
  const [drift, setDrift] = useState<DriftReportView | null>(null);
  const [confirmBaseline, setConfirmBaseline] = useState(false);
  const [baselineMsg, setBaselineMsg] = useState('');

  const [emlResult, setEmlResult] = useState<MailResult | null>(null);
  const [mailHistory, setMailHistory] = useState<MailResult[]>([]);
  const [mailError, setMailError] = useState('');
  const [textInput, setTextInput] = useState('');
  const [textReply, setTextReply] = useState('');
  const [intelResult, setIntelResult] = useState<ThreatIntelResult | null>(null);
  const [intelMode, setIntelMode] = useState<string>('offline-only');

  const [radarSources, setRadarSources] = useState<RadarSource[]>([]);
  const [radarLoading, setRadarLoading] = useState(false);
  const [radarError, setRadarError] = useState('');

  const [jobs, setJobs] = useState<DetectionJob[]>([]);
  const [audit, setAudit] = useState<AuditEntry[]>([]);
  const [sigmaRunning, setSigmaRunning] = useState(false);
  const [detectionError, setDetectionError] = useState('');
  const [yaraResult, setYaraResult] = useState<YaraResult | null>(null);
  const [yaraRunning, setYaraRunning] = useState(false);
  const [benchmark, setBenchmark] = useState<BenchmarkReportView | null>(null);
  const [benchmarkRunning, setBenchmarkRunning] = useState(false);
  const [eventHunt, setEventHunt] = useState<EventHuntReportView | null>(null);
  const [huntingEvents, setHuntingEvents] = useState(false);
  const [aiExplain, setAiExplain] = useState<AiExplainView | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  const loadPosture = useCallback(async () => {
    setLoadingStatus(true);
    setStatusError('');
    try {
      const [st, po, dr] = await Promise.all([
        apiGet<DefenderStatus>('/api/telemetry/status'),
        apiGet<EndpointPosture>('/api/telemetry/posture').catch(() => null),
        apiGet<DriftReportView>('/api/telemetry/drift').catch(() => null),
      ]);
      setStatus(st);
      setPosture(po);
      setDrift(dr);
    } catch (e) {
      setStatusError(e instanceof Error ? e.message : 'No se pudo consultar telemetría.');
    } finally {
      setLoadingStatus(false);
    }
  }, []);

  const loadMailHistory = useCallback(async () => {
    try {
      const [hist, ti] = await Promise.all([
        apiGet<{ items: MailResult[] }>('/api/mail/history'),
        apiGet<{ mode: string }>('/api/intel/status').catch(() => ({ mode: 'offline-only' })),
      ]);
      setMailHistory(hist.items);
      setIntelMode(ti.mode);
    } catch {
      /* ignore */
    }
  }, []);

  const loadRadar = useCallback(async () => {
    setRadarLoading(true);
    setRadarError('');
    try {
      const data = await apiGet<{ sources: RadarSource[] }>('/api/radar');
      setRadarSources(data.sources);
    } catch (e) {
      setRadarError(e instanceof Error ? e.message : 'No se pudo consultar el Radar de amenazas.');
    } finally {
      setRadarLoading(false);
    }
  }, []);

  const loadDetection = useCallback(async () => {
    setDetectionError('');
    try {
      const [j, a, bm, eh, dl] = await Promise.all([
        apiGet<{ items: DetectionJob[] }>('/api/detection/jobs'),
        apiGet<{ items: AuditEntry[] }>('/api/audit'),
        apiGet<{ latest: BenchmarkReportView | null }>('/api/detection/benchmark').catch(() => ({ latest: null })),
        apiGet<{ latest: EventHuntReportView | null }>('/api/detection/events').catch(() => ({ latest: null })),
        apiGet<{ directory: string; items: ScannedDownloadView[] }>('/api/detection/downloads').catch(() => null),
      ]);
      setJobs(j.items);
      setAudit(a.items);
      setBenchmark(bm.latest);
      setEventHunt(eh.latest);
      if (dl) setDownloadsInfo(dl);
    } catch (e) {
      setDetectionError(e instanceof Error ? e.message : 'No se pudo cargar historial de detección/auditoría.');
    }
  }, []);

  const handleAuditProcesses = async () => {
    setAuditingProcs(true);
    setDetectionError('');
    try {
      const res = await apiPost<ProcessAuditView>('/api/detection/processes/audit-now', {});
      setProcAudit(res);
      pushToast(`Procesos auditados: ${res.totalProcesses} · Anomalías LOLBins: ${res.findings.length}`);
      await loadAlerts();
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Error auditando procesos LOLBins.';
      setDetectionError(msg);
      pushToast(msg, 'err');
    } finally {
      setAuditingProcs(false);
    }
  };

  const handleScanDownloads = async () => {
    setScanningDownloads(true);
    setDetectionError('');
    try {
      const res = await apiPost<{
        directory: string;
        newScanned: number;
        matches: number;
        oversizedSkipped: number;
        alertsCreated: number;
        items: ScannedDownloadView[];
      }>('/api/detection/downloads/scan-now', {});
      setDownloadsInfo({
        directory: res.directory,
        items: res.items,
        lastMsg: `Escaneados: ${res.newScanned} nuevos · Coincidencias: ${res.matches} · Alertas: ${res.alertsCreated} · >2MiB omitidos: ${res.oversizedSkipped}`,
      });
      await loadAlerts();
    } catch (e) {
      setDetectionError(e instanceof Error ? e.message : 'Error escaneando Descargas.');
    } finally {
      setScanningDownloads(false);
    }
  };

  const loadAlerts = useCallback(async () => {
    setAlertsError('');
    try {
      const query = alertFilter === 'all' ? '' : `?status=${alertFilter}`;
      const [al, wd, aw] = await Promise.all([
        apiGet<{ items: AlertItemView[] }>(`/api/alerts${query}`),
        apiGet<WatchdogView>('/api/watchdog/status'),
        apiGet<{ items: AllowlistRuleView[] }>('/api/allowlist').catch(() => ({ items: [] })),
      ]);
      setAlerts(al.items);
      setWatchdog(wd);
      setAllowlist(aw.items);
    } catch (e) {
      setAlertsError(e instanceof Error ? e.message : 'No se pudieron cargar las alertas.');
    }
  }, [alertFilter]);

  useEffect(() => {
    void loadAlerts();
    void loadPosture();
  }, [loadAlerts, loadPosture]);

  useEffect(() => {
    if (tab === 'alerts') void loadAlerts();
    if (tab === 'mail') void loadMailHistory();
    if (tab === 'radar' && !radarSources.length) void loadRadar();
    if (tab === 'detection') void loadDetection();
  }, [tab, loadAlerts, loadMailHistory, loadRadar, loadDetection, radarSources.length]);

  const handleSweepNow = async () => {
    setSweeping(true);
    setAlertsError('');
    try {
      await apiPost('/api/watchdog/run-now', {});
      await loadAlerts();
    } catch (e) {
      setAlertsError(e instanceof Error ? e.message : 'Error ejecutando barrido.');
    } finally {
      setSweeping(false);
    }
  };

  const handleToggleWatchdog = async () => {
    try {
      const next = await apiPost<WatchdogView>('/api/watchdog/toggle', { paused: !watchdog?.paused });
      setWatchdog(next);
    } catch (e) {
      setAlertsError(e instanceof Error ? e.message : 'Error cambiando estado del Watchdog.');
    }
  };

  const handleAlertAction = async (id: string, action: 'ack' | 'mute') => {
    try {
      await apiPost(`/api/alerts/${encodeURIComponent(id)}/${action}`, {});
      pushToast(action === 'ack' ? 'Alerta reconocida (Ack).' : 'Alerta silenciada.');
      if (selectedAlert?.id === id) setSelectedAlert(null);
      await loadAlerts();
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Error actualizando alerta.';
      setAlertsError(msg);
      pushToast(msg, 'err');
    }
  };

  const handleBulkAck = async () => {
    setAlertsError('');
    try {
      const ids = alerts.filter((a) => a.status === 'open').map((a) => a.id);
      await apiPost('/api/alerts/bulk-ack', { confirmed: true, ids });
      setConfirmBulkAck(false);
      setSelectedAlert(null);
      pushToast(`Reconocidas ${ids.length} alertas abiertas.`);
      await loadAlerts();
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Error reconociendo alertas en lote.';
      setAlertsError(msg);
      pushToast(msg, 'err');
    }
  };

  const handleOpenPlaybook = async (alertId: string, alertObj?: AlertItemView) => {
    setAlertsError('');
    const target = alertObj ?? alerts.find((a) => a.id === alertId) ?? null;
    if (target) {
      setSelectedAlert(target);
      setAiExplain(null);
    }
    try {
      const res = await apiGet<{ alertId: string; playbook: PlaybookView }>(`/api/alerts/${encodeURIComponent(alertId)}/playbook`);
      setActivePlaybook(res);
    } catch (e) {
      setAlertsError(e instanceof Error ? e.message : 'No se pudo cargar el Playbook.');
    }
  };

  const handleExportAlert = async (alertId: string, format: 'md' | 'json') => {
    setAlertsError('');
    try {
      const text = await apiGetText(`/api/alerts/${encodeURIComponent(alertId)}/export?format=${format}`);
      downloadTextFile(
        `cortana-incident-${alertId.slice(0, 8)}.${format}`,
        text,
        format === 'md' ? 'text/markdown; charset=utf-8' : 'application/json; charset=utf-8',
      );
      pushToast(`Paquete forense exportado (.${format}).`);
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'No se pudo exportar el paquete forense.';
      setAlertsError(msg);
      pushToast(msg, 'err');
    }
  };

  const handleCreateAllowlist = async () => {
    if (!allowDraft) return;
    setAlertsError('');
    try {
      await apiPost('/api/allowlist', {
        confirmed: true,
        source: allowDraft.source,
        matchField: allowDraft.matchField,
        pattern: allowDraft.pattern,
        reason: allowDraft.reason,
        expiresDays: allowDraft.expiresDays,
      });
      setAllowDraft(null);
      pushToast('Regla Allowlist auditable guardada.');
      await loadAlerts();
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'No se pudo crear la regla Allowlist.';
      setAlertsError(msg);
      pushToast(msg, 'err');
    }
  };

  const handleDeleteAllowlist = async (id: string) => {
    setAlertsError('');
    try {
      await apiDelete(`/api/allowlist/${encodeURIComponent(id)}?confirmed=true`);
      pushToast('Regla Allowlist revocada.');
      await loadAlerts();
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'No se pudo revocar la regla Allowlist.';
      setAlertsError(msg);
      pushToast(msg, 'err');
    }
  };

  const handleQuickScan = async () => {
    setScanMsg('');
    try {
      const res = await apiPost<{ scan: { state: string } }>('/api/telemetry/scan', { confirmed: true });
      setScanMsg(`Análisis rápido: ${res.scan.state}`);
      setConfirmScan(false);
    } catch (e) {
      setScanMsg(e instanceof Error ? e.message : 'Error solicitando análisis.');
    }
  };

  const handleEmlFile = async (file: File | null) => {
    if (!file) return;
    setMailError('');
    setIntelResult(null);
    if (file.size > 256 * 1024) {
      setMailError('El archivo supera el límite seguro de 256 KiB.');
      return;
    }
    try {
      const b64 = await fileToBase64(file);
      const res = await apiPost<MailResult>('/api/mail/analyze', { eml: b64 });
      setEmlResult(res);
      void loadMailHistory();
    } catch (e) {
      setMailError(e instanceof Error ? e.message : 'Error analizando archivo .eml');
    }
  };

  const handleIntelLookup = async (ioc: string, type: 'sha256' | 'domain') => {
    setMailError('');
    try {
      const res = await apiPost<ThreatIntelResult>('/api/intel/lookup', { ioc, type, confirmed: true });
      setIntelResult(res);
    } catch (e) {
      setMailError(e instanceof Error ? e.message : 'Error consultando Threat Intel.');
    }
  };

  const sanitizeMd = (value: string) =>
    value
      .replace(/[\r\n]+/g, ' ')
      .replace(/https?:\/\//gi, (m) => m.replace(/tt/i, 'xx'))
      .replaceAll('.', '[.]')
      .replace(/[`[\]()<>!]/g, '_')
      .slice(0, 180);

  const exportEmlMarkdown = (res: MailResult) => {
    const md = [
      `# Reporte Forense EML · Cortana Defender`,
      `- **Fecha:** ${res.analyzedAt}`,
      `- **SHA-256:** \`${res.sha256}\``,
      `- **Puntaje:** ${res.score}/100 (${res.riskLevel} · ${res.verdict})`,
      `- **From (defanged):** \`${sanitizeMd(res.headers.fromDomain ?? 'unknown')}\``,
      `- **Auth:** SPF=${res.headers.authSummary.spf ?? 'unknown'} | DKIM=${res.headers.authSummary.dkim ?? 'unknown'} | DMARC=${res.headers.authSummary.dmarc ?? 'unknown'}`,
      ``,
      `## Hallazgos`,
      ...(res.findings.length
        ? res.findings.map((f) => `- (+${f.weight}) ${sanitizeMd(f.label)}${f.evidence ? ` — \`${sanitizeMd(f.evidence)}\`` : ''}`)
        : ['- Sin señales observadas']),
      ``,
      `## URLs Defanged`,
      ...(res.defangedUrls.length ? res.defangedUrls.map((u) => `- \`${sanitizeMd(u)}\``) : ['- Ninguna']),
      ``,
      `## Adjuntos`,
      ...(res.attachments.length
        ? res.attachments.map((a) => `- \`${sanitizeMd(a.filename)}\` (${a.size} B) · \`${a.sha256}\` · YARA=${a.yaraStatus ?? 'n/a'}`)
        : ['- Ninguno']),
    ].join('\n');
    downloadTextFile(`cortana-eml-${res.sha256.slice(0, 10)}.md`, md, 'text/markdown;charset=utf-8');
  };

  const handleReviewText = async () => {
    setMailError('');
    try {
      const res = await apiPost<{ reply: string }>('/api/mail/review-text', { text: textInput });
      setTextReply(res.reply);
    } catch (e) {
      setMailError(e instanceof Error ? e.message : 'Error analizando texto');
    }
  };

  const handleRunSigma = async () => {
    setSigmaRunning(true);
    setDetectionError('');
    try {
      await apiPost('/api/detection/sigma', {}, { 'idempotency-key': crypto.randomUUID() });
      await loadDetection();
    } catch (e) {
      setDetectionError(e instanceof Error ? e.message : 'Error ejecutando campaña pySigma.');
    } finally {
      setSigmaRunning(false);
    }
  };

  const handleYaraFile = async (file: File | null) => {
    if (!file) return;
    setDetectionError('');
    if (file.size > 2 * 1024 * 1024) {
      setDetectionError('El archivo supera el límite seguro de 2 MiB para YARA-X.');
      return;
    }
    setYaraRunning(true);
    try {
      const data = await fileToBase64(file);
      const res = await apiPost<YaraResult>('/api/detection/yara', { data, filename: file.name });
      setYaraResult(res);
      void loadDetection();
    } catch (e) {
      setDetectionError(e instanceof Error ? e.message : 'Error ejecutando YARA-X.');
    } finally {
      setYaraRunning(false);
    }
  };

  const handleApproveBaseline = async () => {
    setBaselineMsg('');
    try {
      const res = await apiPost<{ baseline: { label: string; snapshotSha256: string } }>('/api/telemetry/baseline', {
        confirmed: true,
        label: 'Línea base aprobada',
      });
      setBaselineMsg(`Línea base guardada (${res.baseline.snapshotSha256.slice(0, 12)}…)`);
      setConfirmBaseline(false);
      await loadPosture();
    } catch (e) {
      setBaselineMsg(e instanceof Error ? e.message : 'Error guardando línea base.');
    }
  };

  const handleRunBenchmark = async () => {
    setBenchmarkRunning(true);
    setDetectionError('');
    try {
      const res = await apiPost<BenchmarkReportView>('/api/detection/benchmark', {});
      setBenchmark(res);
      await loadDetection();
    } catch (e) {
      setDetectionError(e instanceof Error ? e.message : 'Error ejecutando benchmark Purple Team.');
    } finally {
      setBenchmarkRunning(false);
    }
  };

  const handleHuntEvents = async () => {
    setHuntingEvents(true);
    setDetectionError('');
    try {
      const res = await apiPost<EventHuntReportView>('/api/detection/events/hunt', {});
      setEventHunt(res);
      await loadDetection();
    } catch (e) {
      setDetectionError(e instanceof Error ? e.message : 'Error cazando eventos reales de Windows.');
    } finally {
      setHuntingEvents(false);
    }
  };

  const handleExplainEvidence = async (bundle: {
    source: 'eml' | 'yara' | 'sigma_events' | 'drift';
    verdict: string;
    score?: number;
    findings: Array<{ id: string; label: string; severity?: string }>;
    mitreTags?: string[];
  }) => {
    setAiLoading(true);
    try {
      const res = await apiPost<AiExplainView>('/api/ai/explain', bundle);
      setAiExplain(res);
    } catch {
      setAiExplain({
        status: 'unavailable',
        model: null,
        advisoryOnly: true,
        disclaimer: 'Explicación generada por IA local; el veredicto proviene exclusivamente de motores deterministas.',
        plainSummary: 'No se pudo contactar al explicador IA local.',
      });
    } finally {
      setAiLoading(false);
    }
  };

  const firewallAllEnabled =
    status && status.firewall && status.firewall.length > 0
      ? status.firewall.every((p) => String(p.enabled).toLowerCase() === 'true')
      : null;

  const commands: CommandItem[] = [
    { id: 'nav-alerts', label: 'Ir a Alertas (Alert Inbox)', group: 'Navegación', action: () => setTab('alerts') },
    { id: 'nav-posture', label: 'Ir a Postura PC & Baseline', group: 'Navegación', action: () => setTab('posture') },
    { id: 'nav-mail', label: 'Ir a Forense Correo (.EML)', group: 'Navegación', action: () => setTab('mail') },
    { id: 'nav-radar', label: 'Ir a Radar CVE (KEV · MSRC · PONAL)', group: 'Navegación', action: () => setTab('radar') },
    { id: 'nav-detection', label: 'Ir a YARA / Sigma / Descargas', group: 'Navegación', action: () => setTab('detection') },
    {
      id: 'act-sweep',
      label: 'Ejecutar Barrido Watchdog Ahora',
      group: 'Acción',
      action: () => {
        setTab('alerts');
        void handleSweepNow();
      },
    },
    {
      id: 'act-dl',
      label: 'Escanear Carpeta Descargas (YARA-X)',
      group: 'Acción',
      action: () => {
        setTab('detection');
        void handleScanDownloads();
      },
    },
    {
      id: 'act-proc',
      label: 'Auditar Procesos LOLBins (Padre-Hijo & OriginalFileName)',
      group: 'Acción',
      action: () => {
        setTab('detection');
        void handleAuditProcesses();
      },
    },
    {
      id: 'act-bench',
      label: 'Ejecutar Benchmark Purple Team (42/42)',
      group: 'Acción',
      action: () => {
        setTab('detection');
        void handleRunBenchmark();
      },
    },
    {
      id: 'act-radar',
      label: 'Refrescar Radar de Amenazas',
      group: 'Acción',
      action: () => {
        setTab('radar');
        void loadRadar();
      },
    },
  ];

  return (
    <div className="soc-shell">
      <header className="soc-header">
        <div className="brand-group">
          <div className="brand-mark">
            <IconShield size={22} />
          </div>
          <div>
            <div className="brand-title-row">
              <h1>Cortana Defender</h1>
              <span className="soc-badge">ZERO-TRUST LOCAL · v3.0</span>
            </div>
            <div className="live-indicator">
              <span
                className={`pulse-dot${
                  watchdog && watchdog.openHighAlerts > 0
                    ? ' danger'
                    : watchdog?.paused
                      ? ' paused'
                      : ''
                }`}
              />
              <span>
                {watchdog?.paused ? 'Watchdog pausado' : 'Watchdog vigilando'} · 127.0.0.1:4317
                {watchdog?.lastRunAt ? ` · ${watchdog.lastRunAt.slice(11, 19)} UTC` : ''}
              </span>
            </div>
          </div>
        </div>
        <div className="header-controls">
          <nav className="soc-nav" aria-label="Secciones SOC">
            <button className={tab === 'alerts' ? 'active' : ''} onClick={() => setTab('alerts')}>
              <IconBell size={15} /> Alertas
              {watchdog && watchdog.openAlerts > 0 && <span className="nav-count">{watchdog.openAlerts}</span>}
            </button>
            <button className={tab === 'posture' ? 'active' : ''} onClick={() => setTab('posture')}>
              <IconLaptop size={15} /> Postura PC
            </button>
            <button className={tab === 'mail' ? 'active' : ''} onClick={() => setTab('mail')}>
              <IconMail size={15} /> Forense Correo
            </button>
            <button className={tab === 'radar' ? 'active' : ''} onClick={() => setTab('radar')}>
              <IconRadar size={15} /> Radar CVE
            </button>
            <button className={tab === 'detection' ? 'active' : ''} onClick={() => setTab('detection')}>
              <IconTerminal size={15} /> YARA / Sigma
            </button>
          </nav>
          <button
            type="button"
            className="cmd-trigger"
            onClick={() => setCmdOpen(true)}
            title="Abrir paleta de comandos (Ctrl+K)"
          >
            <IconSearch size={14} /> Buscar <span className="kbd">Ctrl+K</span>
          </button>
        </div>
      </header>

      <KpiStrip
        defenderOk={status?.defender?.realtime ?? null}
        firewallOk={firewallAllEnabled}
        openAlerts={watchdog?.openAlerts ?? 0}
        openHighAlerts={watchdog?.openHighAlerts ?? 0}
        watchdogPaused={Boolean(watchdog?.paused)}
        watchdogLastRun={watchdog?.lastRunAt ?? null}
        baselineActive={Boolean(drift?.baselineId)}
        driftIntegrity={drift?.integrity ?? null}
        driftCount={drift?.findings?.length ?? 0}
        onNavigate={(nextTab) => setTab(nextTab)}
      />

      <main className="soc-main">
        {tab === 'alerts' && (
          <section className="card">
            <div className="card-head">
              <div>
                <h2>Bandeja Unificada de Alertas (Watchdog)</h2>
                <p className="muted">
                  Estado: <strong>{watchdog?.paused ? 'Pausado' : watchdog?.enabled ? 'Vigilando' : 'Solo manual'}</strong> ·
                  Último barrido: <strong>{watchdog?.lastRunAt ? watchdog.lastRunAt.slice(11, 19) + ' UTC' : 'pendiente'}</strong> ·
                  Resultado: <strong>{watchdog?.lastResult ?? 'never'}</strong>
                </p>
              </div>
              <div className="soc-nav">
                <button className="btn-primary" onClick={() => void handleSweepNow()} disabled={sweeping}>
                  {sweeping ? 'Barriendo…' : 'Barrido Ahora'}
                </button>
                <button className="btn-secondary" onClick={() => void handleToggleWatchdog()}>
                  {watchdog?.paused ? 'Reanudar' : 'Pausar'}
                </button>
                {alerts.some((a) => a.status === 'open') && !confirmBulkAck && (
                  <button className="btn-secondary" onClick={() => setConfirmBulkAck(true)}>
                    Reconocer abiertas
                  </button>
                )}
                {confirmBulkAck && (
                  <>
                    <button className="btn-primary" onClick={() => void handleBulkAck()}>
                      Confirmar Ack en lote
                    </button>
                    <button className="btn-secondary" onClick={() => setConfirmBulkAck(false)}>
                      Cancelar
                    </button>
                  </>
                )}
              </div>
            </div>
            <div className="soc-nav">
              {(['open', 'ack', 'muted', 'all'] as const).map((f) => (
                <button
                  key={f}
                  className={alertFilter === f ? 'active' : ''}
                  onClick={() => setAlertFilter(f)}
                >
                  {f === 'open' ? 'Abiertas' : f === 'ack' ? 'Reconocidas' : f === 'muted' ? 'Silenciadas' : 'Todas'}
                </button>
              ))}
            </div>
            {alertsError && <p className="alert-err">{alertsError}</p>}
            {allowDraft && (
              <div className="pre-box" style={{ marginTop: 10 }}>
                <strong>Nueva Regla Allowlist Auditable (sin regex · con registro en audit_log)</strong>
                <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
                  <label>
                    Patrón literal ({allowDraft.source} · {allowDraft.matchField}):
                    <input
                      type="text"
                      value={allowDraft.pattern}
                      onChange={(e) => setAllowDraft({ ...allowDraft, pattern: e.target.value })}
                      style={{ width: '100%', marginTop: 4 }}
                    />
                  </label>
                  <label>
                    Motivo auditable (obligatorio, ≥5 caracteres):
                    <input
                      type="text"
                      placeholder="Ej. Script legítimo de integración del terminal Warp"
                      value={allowDraft.reason}
                      onChange={(e) => setAllowDraft({ ...allowDraft, reason: e.target.value })}
                      style={{ width: '100%', marginTop: 4 }}
                    />
                  </label>
                  <label>
                    Expiración (días, 1-365):
                    <input
                      type="number"
                      min={1}
                      max={365}
                      value={allowDraft.expiresDays}
                      onChange={(e) => setAllowDraft({ ...allowDraft, expiresDays: Number(e.target.value) || 90 })}
                      style={{ width: 100, marginLeft: 8 }}
                    />
                  </label>
                  <div className="soc-nav">
                    <button className="btn-primary" onClick={() => void handleCreateAllowlist()}>
                      Confirmar y Guardar Allowlist
                    </button>
                    <button className="btn-secondary" onClick={() => setAllowDraft(null)}>
                      Cancelar
                    </button>
                  </div>
                </div>
              </div>
            )}
            <div className="scroll-list" style={{ marginTop: 12 }}>
              {alerts.length === 0 ? (
                <div className={`empty-state${watchdog?.lastResult === 'degraded' ? ' warn' : ''}`}>
                  <div className="empty-icon">
                    <IconShield size={22} />
                  </div>
                  <strong>
                    {watchdog?.lastResult === 'degraded'
                      ? 'Barrido parcial o degradado'
                      : 'Sin alertas en esta vista'}
                  </strong>
                  <p className="muted">
                    {watchdog?.lastResult === 'degraded'
                      ? `Revisa el estado del Watchdog (${watchdog.lastError ?? 'error parcial'}).`
                      : 'Todo en orden. Usa «Barrido Ahora» o Ctrl+K para evaluar tu PC en cualquier momento.'}
                  </p>
                </div>
              ) : (
                alerts.map((al) => (
                  <div
                    key={al.id}
                    className={`list-row interactive sev-${al.severity}`}
                    onClick={() => void handleOpenPlaybook(al.id, al)}
                  >
                    <span
                      className={`risk-pill ${
                        al.severity === 'critical'
                          ? 'risk-crítico'
                          : al.severity === 'high'
                            ? 'risk-alto'
                            : 'risk-medio'
                      }`}
                    >
                      {al.severity.toUpperCase()}
                    </span>
                    <div style={{ flex: 1 }}>
                      <div className="alert-meta-row">
                        <strong>{al.title}</strong>
                        <span className="pill">{al.source}</span>
                        <span className="pill">×{al.occurrences}</span>
                      </div>
                      <div className="mono">{al.summary}</div>
                      <div className="muted" style={{ marginTop: 4 }}>
                        Última vez: {al.lastSeenAt} · Estado: {al.status}
                      </div>
                      <div
                        className="soc-nav"
                        style={{ marginTop: 8 }}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button className="btn-primary" onClick={() => void handleOpenPlaybook(al.id, al)}>
                          <IconBook size={14} /> Inspeccionar / Playbook
                        </button>
                        {al.status === 'open' && (
                          <button className="btn-secondary" onClick={() => void handleAlertAction(al.id, 'ack')}>
                            <IconCheck size={14} /> Ack
                          </button>
                        )}
                        <button className="btn-secondary" onClick={() => void handleExportAlert(al.id, 'md')}>
                          <IconDownload size={14} /> .md
                        </button>
                        <button
                          className="btn-secondary"
                          disabled={aiLoading}
                          onClick={() => {
                            void handleOpenPlaybook(al.id, al);
                            void handleExplainEvidence({
                              source: al.source === 'drift' ? 'drift' : 'sigma_events',
                              verdict: al.severity,
                              findings: [{ id: al.source, label: al.title, severity: al.severity }],
                            });
                          }}
                        >
                          <IconSparkles size={14} /> IA Local
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
            {allowlist.length > 0 && (
              <div style={{ marginTop: 16 }}>
                <h3>Reglas de Allowlist Activas ({allowlist.length})</h3>
                <div className="scroll-list">
                  {allowlist.map((r) => (
                    <div key={r.id} className="list-row">
                      <span className="pill">{r.source}</span>
                      <div style={{ flex: 1 }}>
                        <div className="mono">
                          <strong>{r.matchField}</strong>: {r.pattern}
                        </div>
                        <div className="muted">
                          Motivo: {r.reason} · Impactos: {r.hitCount} · Expira: {r.expiresAt ? r.expiresAt.slice(0, 10) : 'nunca'}
                        </div>
                      </div>
                      {confirmRevokeId === r.id ? (
                        <div className="soc-nav">
                          <button
                            className="btn-primary"
                            onClick={() => {
                              setConfirmRevokeId(null);
                              void handleDeleteAllowlist(r.id);
                            }}
                          >
                            Confirmar revocar
                          </button>
                          <button className="btn-secondary" onClick={() => setConfirmRevokeId(null)}>
                            Cancelar
                          </button>
                        </div>
                      ) : (
                        <button className="btn-secondary" onClick={() => setConfirmRevokeId(r.id)}>
                          Revocar
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {tab === 'posture' && (
          <section className="soc-grid">
            <article className="card">
              <div className="card-head">
                <h2>Protección Windows Defender</h2>
                <button className="btn-secondary" onClick={() => void loadPosture()} disabled={loadingStatus}>
                  {loadingStatus ? 'Consultando…' : 'Actualizar'}
                </button>
              </div>
              {statusError && <p className="alert-err">{statusError}</p>}
              {status && (
                <ul className="kv-list">
                  <li><span>Servicio Defender</span><strong>{fmtBool(status.defender?.service)}</strong></li>
                  <li><span>Tiempo real</span><strong>{fmtBool(status.defender?.realtime)}</strong></li>
                  <li><span>Detecciones (7d)</span><strong>{status.detections ?? 'Desconocido'}</strong></li>
                  <li><span>Cifrado BitLocker</span><strong>{status.physical.encryption ?? 'Desconocido'}</strong></li>
                  <li><span>TPM listo</span><strong>{fmtBool(status.physical.tpm?.ready)}</strong></li>
                  <li><span>Arranque seguro</span><strong>{fmtBool(status.physical.secureBoot)}</strong></li>
                  <li>
                    <span>Windows</span>
                    <strong>{status.windows ? `${status.windows.release} (${status.windows.build})` : 'Desconocido'}</strong>
                  </li>
                </ul>
              )}
              <div className="action-box">
                <label className="check-row">
                  <input type="checkbox" checked={confirmScan} onChange={(e) => setConfirmScan(e.target.checked)} />
                  Confirmo iniciar un Análisis Rápido de Microsoft Defender
                </label>
                <button className="btn-primary" disabled={!confirmScan} onClick={() => void handleQuickScan()}>
                  Ejecutar Análisis Rápido
                </button>
                {scanMsg && <p className="muted">{scanMsg}</p>}
              </div>
              {status?.threatEvents && status.threatEvents.length > 0 && (
                <div className="history-box">
                  <h3>Eventos Defender (1116/1117)</h3>
                  {status.threatEvents.slice(0, 6).map((ev) => (
                    <div key={ev.record} className="list-row">
                      <span className="pill">#{ev.record}</span>
                      <span className="mono">
                        Event {ev.event} · {ev.state} {ev.action ? `(${ev.action})` : ''} · {ev.at}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </article>

            <article className="card">
              <h2>Postura de Persistencia y Red (Solo Lectura)</h2>
              {posture ? (
                <>
                  <p className="muted">
                    Software: <strong>{posture.softwareCount}</strong> · Persistencia:{' '}
                    <strong>{posture.persistence.length}</strong> · Puertos TCP:{' '}
                    <strong>{posture.listeningPorts?.length ?? 0}</strong>
                  </p>
                  <h3>Puertos TCP en Escucha</h3>
                  <div className="scroll-list">
                    {(posture.listeningPorts ?? []).slice(0, 15).map((p, idx) => (
                      <div key={idx} className="list-row">
                        <span className={`risk-pill ${p.exposed ? 'risk-alto' : 'risk-bajo'}`}>
                          :{p.localPort}
                        </span>
                        <div>
                          <strong>{p.processName}</strong> (PID {p.pid})
                          <div className="mono">
                            {p.localAddress} · {p.exposed ? 'EXPUESTO EN RED' : 'solo loopback'}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  <h3>Entradas de Persistencia</h3>
                  <div className="scroll-list">
                    {posture.persistence.slice(0, 10).map((item, idx) => (
                      <div key={idx} className="list-row">
                        <span className="pill">{item.source}</span>
                        <div>
                          <strong>{item.name}</strong>
                          <div className="mono">{item.target}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="action-box">
                    <h3>Baseline & Drift</h3>
                    {drift?.hasBaseline ? (
                      <p className="muted">
                        Integridad: <strong>{drift.integrity}</strong> · Críticos:{' '}
                        <strong>{drift.counts.critical}</strong> · Altos: <strong>{drift.counts.high}</strong> · Medios:{' '}
                        <strong>{drift.counts.medium}</strong>
                      </p>
                    ) : (
                      <p className="muted">Sin línea base aprobada todavía.</p>
                    )}
                    {drift?.findings && drift.findings.length > 0 && (
                      <div className="scroll-list">
                        {drift.findings.slice(0, 8).map((f, idx) => (
                          <div key={idx} className="list-row">
                            <span
                              className={`risk-pill ${
                                f.severity === 'critical'
                                  ? 'risk-crítico'
                                  : f.severity === 'high'
                                    ? 'risk-alto'
                                    : f.severity === 'medium'
                                      ? 'risk-medio'
                                      : 'risk-bajo'
                              }`}
                            >
                              {f.severity}
                            </span>
                            <div>
                              <strong>{f.section} ({f.kind})</strong>
                              <div className="mono">{f.summary}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                    <label className="check-row">
                      <input
                        type="checkbox"
                        checked={confirmBaseline}
                        onChange={(e) => setConfirmBaseline(e.target.checked)}
                      />
                      Confirmo aprobar la postura actual como línea base limpia
                    </label>
                    <button
                      className="btn-secondary"
                      disabled={!confirmBaseline}
                      onClick={() => void handleApproveBaseline()}
                    >
                      Aprobar Línea Base Actual
                    </button>
                    {baselineMsg && <p className="muted">{baselineMsg}</p>}
                  </div>
                </>
              ) : (
                <p className="muted">Sin datos de postura cargados.</p>
              )}
            </article>
          </section>
        )}

        {tab === 'mail' && (
          <section className="soc-grid">
            <article className="card">
              <h2>Analizador .EML Air-Gapped + YARA-X</h2>
              <p className="muted">
                Parseo MIME en memoria (máx. 256 KiB). Threat Intel: <strong>{intelMode}</strong>.
              </p>
              <DropZone
                title="Arrastra un archivo .eml aquí o haz clic para seleccionarlo"
                hint="Análisis MIME + YARA-X 100% air-gapped en memoria (máx. 256 KiB)"
                accept=".eml,message/rfc822"
                onFile={(f) => void handleEmlFile(f)}
              />
              {mailError && <p className="alert-err">{mailError}</p>}
              {emlResult && (
                <div className="result-box">
                  <div className="card-head">
                    <span className={`risk-pill risk-${emlResult.riskLevel}`}>
                      Riesgo {emlResult.riskLevel.toUpperCase()} · {emlResult.score}/100
                    </span>
                    <div className="soc-nav">
                      <button
                        className="btn-secondary"
                        disabled={aiLoading}
                        onClick={() =>
                          void handleExplainEvidence({
                            source: 'eml',
                            verdict: emlResult.verdict,
                            score: emlResult.score,
                            findings: emlResult.findings.map((f) => ({ id: f.id, label: f.label })),
                          })
                        }
                      >
                        {aiLoading ? 'Explicando…' : 'Explicar IA Local'}
                      </button>
                      <button className="btn-secondary" onClick={() => exportEmlMarkdown(emlResult)}>
                        Exportar .MD
                      </button>
                    </div>
                  </div>
                  {aiExplain && (
                    <div className="pre-box">
                      <strong>Capa 3 · IA Local ({aiExplain.status})</strong>
                      <div>{aiExplain.plainSummary}</div>
                      {aiExplain.recommendedSteps && aiExplain.recommendedSteps.length > 0 && (
                        <ul>
                          {aiExplain.recommendedSteps.map((s, i) => (
                            <li key={i}>{s}</li>
                          ))}
                        </ul>
                      )}
                      <div className="muted">{aiExplain.disclaimer}</div>
                    </div>
                  )}
                  <p className="mono">SHA-256: {emlResult.sha256.slice(0, 24)}…</p>
                  <p className="muted">
                    From: <span className="mono">{emlResult.headers.fromDomain ?? 'unknown'}</span> · SPF:{' '}
                    <strong>{emlResult.headers.authSummary.spf ?? 'unknown'}</strong> · DKIM:{' '}
                    <strong>{emlResult.headers.authSummary.dkim ?? 'unknown'}</strong> · DMARC:{' '}
                    <strong>{emlResult.headers.authSummary.dmarc ?? 'unknown'}</strong>
                  </p>
                  <ul className="findings">
                    {emlResult.findings.length ? (
                      emlResult.findings.map((f) => (
                        <li key={f.id}>
                          <strong>+{f.weight}</strong> {f.label} {f.evidence ? `(${f.evidence})` : ''}
                        </li>
                      ))
                    ) : (
                      <li>Sin señales observadas en reglas deterministas.</li>
                    )}
                  </ul>
                  {emlResult.attachments.length > 0 && (
                    <div>
                      <strong>Adjuntos ({emlResult.attachments.length}):</strong>
                      <ul className="mono">
                        {emlResult.attachments.map((att) => (
                          <li key={att.sha256}>
                            {att.filename} ({att.size} B) · sha256:{att.sha256.slice(0, 14)}… · YARA:{' '}
                            {att.yaraStatus ?? 'n/a'}{' '}
                            <button
                              className="btn-secondary"
                              onClick={() => void handleIntelLookup(att.sha256, 'sha256')}
                            >
                              Consultar TI
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {intelResult && (
                    <p className="pre-box">
                      Threat Intel ({intelResult.provider} · {intelResult.cached ? 'caché' : 'vivo'}): {intelResult.summary}
                    </p>
                  )}
                  {emlResult.defangedUrls.length > 0 && (
                    <div>
                      <strong>URLs defanged:</strong>
                      <ul className="mono">
                        {emlResult.defangedUrls.map((u) => <li key={u}>{u}</li>)}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </article>

            <article className="card">
              <h2>Revisión Rápida de Mensaje Sospechoso</h2>
              <textarea
                rows={5}
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder="Pega aquí un SMS, WhatsApp o correo sospechoso (sin contraseñas)…"
              />
              <button className="btn-primary" onClick={() => void handleReviewText()}>
                Evaluar Indicadores
              </button>
              {textReply && <pre className="pre-box">{textReply}</pre>}
              {mailHistory.length > 0 && (
                <div className="history-box">
                  <h3>Historial EML ({mailHistory.length})</h3>
                  {mailHistory.slice(0, 8).map((item) => (
                    <div
                      key={item.sha256}
                      className="list-row"
                      style={{ cursor: 'pointer' }}
                      onClick={() => {
                        setEmlResult(item);
                        setAiExplain(null);
                      }}
                    >
                      <span className={`risk-pill risk-${item.riskLevel}`}>{item.score}/100</span>
                      <span className="mono">{item.headers.subject || item.sha256.slice(0, 14)}</span>
                    </div>
                  ))}
                </div>
              )}
            </article>
          </section>
        )}

        {tab === 'radar' && (
          <section className="card">
            <div className="card-head">
              <h2>Radar de Amenazas (CISA KEV · MSRC · CSIRT-PONAL)</h2>
              <button className="btn-secondary" onClick={() => void loadRadar()} disabled={radarLoading}>
                {radarLoading ? 'Actualizando…' : 'Refrescar Fuentes'}
              </button>
            </div>
            {radarError && <p className="alert-err">{radarError}</p>}
            <div className="soc-grid">
              {radarSources.map((src) => (
                <article key={src.name} className="subcard">
                  <h3>{src.name} <span className="pill">{src.state}</span></h3>
                  <ul className="radar-list">
                    {src.items.map((item) => (
                      <li key={item.id}>
                        {/^https:\/\//i.test(item.url) ? (
                          <a href={item.url} target="_blank" rel="noopener noreferrer">{item.title}</a>
                        ) : (
                          <span>{item.title}</span>
                        )}
                        {item.matchedSoftware && (
                          <div className="match-badge">Coincide en tu PC: {item.matchedSoftware.join(', ')}</div>
                        )}
                        <div className="muted">{item.date ?? 'Sin fecha'} · {item.action}</div>
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </section>
        )}

        {tab === 'detection' && (
          <section className="soc-grid">
            <article className="card">
              <h2>Escáner Estático YARA-X (En Memoria)</h2>
              <p className="muted">Analiza archivos locales de hasta 2 MiB sin escribirlos a disco ni ejecutarlos.</p>
              <DropZone
                title="Arrastra un archivo aquí o haz clic para escanear con YARA-X"
                hint="Solo lectura en memoria (máx. 2 MiB · 10 reglas defensivas locales)"
                disabled={yaraRunning}
                onFile={(f) => void handleYaraFile(f)}
              />
              {yaraRunning && <p className="muted">Escaneando con YARA-X…</p>}
              {detectionError && <p className="alert-err">{detectionError}</p>}
              {yaraResult && (
                <div className="result-box">
                  <p>
                    <span
                      className={`risk-pill ${
                        yaraResult.status === 'match'
                          ? 'risk-alto'
                          : yaraResult.status === 'unknown'
                            ? 'risk-medio'
                            : 'risk-bajo'
                      }`}
                    >
                      {yaraResult.status.toUpperCase()}
                    </span>{' '}
                    <strong>{yaraResult.filename}</strong> ({yaraResult.sizeBytes} B)
                  </p>
                  <p className="mono">SHA-256: {yaraResult.sha256 ?? 'unknown'}</p>
                  {yaraResult.status === 'unknown' ? (
                    <p className="alert-err">
                      Escaneo no verificado / incompleto ({yaraResult.reason ?? 'unknown'}). No se asume inocuidad.
                    </p>
                  ) : yaraResult.matches.length > 0 ? (
                    <ul className="findings">
                      {yaraResult.matches.map((m) => (
                        <li key={m.rule}>
                          <strong>{m.rule}</strong> ({m.severity}) — {m.description}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="muted">Sin coincidencias en las reglas defensivas locales.</p>
                  )}
                </div>
              )}

              <div className="action-box">
                <div className="card-head">
                  <h3>Auditoría de Procesos LOLBins (Padre-Hijo &amp; OriginalFileName)</h3>
                  <button className="btn-primary" onClick={() => void handleAuditProcesses()} disabled={auditingProcs}>
                    {auditingProcs ? 'Auditando…' : 'Auditar Procesos Ahora'}
                  </button>
                </div>
                <p className="muted">
                  Detecta binarios del sistema renombrados (T1036.003), cadenas anómalas Office/Navegador → Script y LOLBins activos en solo lectura.
                </p>
                {procAudit && (
                  <div className="result-box">
                    <p className="muted">
                      Procesos inspeccionados: <strong>{procAudit.totalProcesses}</strong> · Hallazgos:{' '}
                      <strong>{procAudit.findings.length}</strong> · Estado:{' '}
                      <strong>{procAudit.available ? 'OK' : 'No disponible'}</strong>
                    </p>
                    {procAudit.findings.length === 0 ? (
                      <p className="muted" style={{ marginTop: 6 }}>
                        Sin binarios LOLBin renombrados ni cadenas padre-hijo anómalas.
                      </p>
                    ) : (
                      <div className="scroll-list" style={{ marginTop: 8 }}>
                        {procAudit.findings.map((f) => (
                          <div key={`${f.pid}-${f.ruleId}`} className={`list-row sev-${f.severity}`}>
                            <span className={`risk-pill ${f.severity === 'critical' ? 'risk-crítico' : 'risk-alto'}`}>
                              {f.severity.toUpperCase()}
                            </span>
                            <div>
                              <strong>{f.title}</strong>
                              <div className="mono">{f.summary}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="action-box">
                <div className="card-head">
                  <h3>Vigilancia Pasiva de Descargas (YARA-X)</h3>
                  <button className="btn-primary" onClick={() => void handleScanDownloads()} disabled={scanningDownloads}>
                    {scanningDownloads ? 'Escaneando…' : 'Escanear Descargas Ahora'}
                  </button>
                </div>
                <p className="muted">
                  Solo lectura en memoria (≤ 2 MiB, sin seguir symlinks ni ejecutar archivos). Carpeta:{' '}
                  <span className="mono">{downloadsInfo?.directory ?? '~/Downloads'}</span>
                </p>
                {downloadsInfo?.lastMsg && <p className="muted">{downloadsInfo.lastMsg}</p>}
                {downloadsInfo && downloadsInfo.items.length > 0 && (
                  <div className="scroll-list">
                    {downloadsInfo.items.slice(0, 10).map((d) => (
                      <div key={d.sha256} className="list-row">
                        <span className={`risk-pill ${d.status === 'match' ? 'risk-alto' : 'risk-bajo'}`}>
                          {d.status.toUpperCase()}
                        </span>
                        <div className="mono">
                          <strong>{d.filename}</strong> ({d.sizeBytes} B)
                          {d.rules.length > 0 ? ` · Reglas: ${d.rules.join(', ')}` : ''}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="action-box">
                <div className="card-head">
                  <h3>Caza en Logs Reales Windows (pySigma)</h3>
                  <button className="btn-primary" onClick={() => void handleHuntEvents()} disabled={huntingEvents}>
                    {huntingEvents ? 'Analizando…' : 'Analizar Eventos Recientes'}
                  </button>
                </div>
                {eventHunt ? (
                  <div className="result-box">
                    <p className="muted">
                      Evaluados: <strong>{eventHunt.evaluatedEvents}</strong> · Alertas:{' '}
                      <strong>{eventHunt.alerts.length}</strong> · Unknown: <strong>{eventHunt.unknownEvents}</strong>
                    </p>
                    <div className="scroll-list">
                      {eventHunt.channels.map((ch) => (
                        <div key={ch.channel} className="list-row">
                          <span className={`risk-pill ${ch.status === 'ok' ? 'risk-bajo' : 'risk-medio'}`}>
                            {ch.status.toUpperCase()}
                          </span>
                          <div className="mono">
                            {ch.channel} · nuevos: {ch.newEvents} · cursor #{ch.lastRecordId}{' '}
                            {ch.reason ? `(${ch.reason})` : ''}
                          </div>
                        </div>
                      ))}
                    </div>
                    {eventHunt.alerts.length > 0 && (
                      <div className="scroll-list">
                        {eventHunt.alerts.map((al) => (
                          <div key={al.id} className="list-row">
                            <span className={`risk-pill ${al.severity === 'critical' ? 'risk-crítico' : 'risk-alto'}`}>
                              {al.severity}
                            </span>
                            <div>
                              <strong>{al.title}</strong>
                              <div className="mono">
                                {al.channel} · Record #{al.recordId ?? 'n/a'} · Event {al.eventId ?? 'n/a'} ·{' '}
                                {al.mitreTags.join(', ')}
                              </div>
                              {al.excerpt && <div className="muted">{al.excerpt}</div>}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="muted">Sin cazas de eventos reales ejecutadas todavía.</p>
                )}
              </div>

              <div className="action-box">
                <div className="card-head">
                  <h3>Motor pySigma (Campaña Fixtures)</h3>
                  <button className="btn-primary" onClick={() => void handleRunSigma()} disabled={sigmaRunning}>
                    {sigmaRunning ? 'Ejecutando…' : 'Ejecutar Campaña Sigma'}
                  </button>
                </div>
                <div className="scroll-list">
                  {jobs.slice(0, 6).map((job) => (
                    <div key={job.id} className="list-row">
                      <span className="pill">{job.status}</span>
                      <div>
                        <strong className="mono">{job.id.slice(0, 12)}</strong>
                        <div className="muted">{job.createdAt}</div>
                        {job.error && <div className="alert-err">{job.error}</div>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </article>

            <article className="card">
              <div className="card-head">
                <h2>Laboratorio Purple Team & Benchmark</h2>
                <button className="btn-primary" onClick={() => void handleRunBenchmark()} disabled={benchmarkRunning}>
                  {benchmarkRunning ? 'Evaluando…' : 'Ejecutar Benchmark'}
                </button>
              </div>
              {benchmark ? (
                <div className="result-box">
                  <p>
                    <span className={`risk-pill ${benchmark.passed ? 'risk-bajo' : 'risk-alto'}`}>
                      {benchmark.passed ? 'GATE PASS' : 'GATE FAIL'}
                    </span>{' '}
                    <strong>{benchmark.totalCases} casos</strong> · {benchmark.createdAt}
                  </p>
                  {benchmark.engines.map((eng) => (
                    <div key={eng.engine} className="list-row">
                      <span className={`risk-pill ${eng.passed ? 'risk-bajo' : 'risk-alto'}`}>
                        {eng.engine.toUpperCase()}
                      </span>
                      <div className="mono">
                        Precision {(eng.precision * 100).toFixed(0)}% · Recall {(eng.recall * 100).toFixed(0)}% · FPR{' '}
                        {(eng.fpr * 100).toFixed(1)}% · p95 {eng.p95Ms.toFixed(1)}ms (TP={eng.tp} FP={eng.fp} UNK={eng.unknown})
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="muted">Sin corridas de benchmark registradas todavía.</p>
              )}
              <h3>Registro de Auditoría Local</h3>
              <div className="scroll-list">
                {audit.map((row) => (
                  <div key={row.id} className="list-row">
                    <span className="pill">{row.status}</span>
                    <div>
                      <strong>{row.action}</strong>
                      <div className="mono">{row.detail}</div>
                      <div className="muted">{row.at}</div>
                    </div>
                  </div>
                ))}
              </div>
            </article>
          </section>
        )}
      </main>

      <AlertDrawer
        alert={selectedAlert}
        playbook={activePlaybook && selectedAlert && activePlaybook.alertId === selectedAlert.id ? activePlaybook.playbook : null}
        aiExplain={aiExplain}
        aiLoading={aiLoading}
        onClose={() => setSelectedAlert(null)}
        onAck={(id) => void handleAlertAction(id, 'ack')}
        onMute={(id) => void handleAlertAction(id, 'mute')}
        onExport={(id, fmt) => void handleExportAlert(id, fmt)}
        onRequestAllowlist={(al) => {
          setSelectedAlert(null);
          setAllowDraft({
            source: al.source as 'sigma_events' | 'drift' | 'defender_health' | 'downloads_yara' | 'process_lolbins' | 'killchain',
            matchField: 'summary_contains',
            pattern: al.summary.slice(0, 60).trim(),
            reason: '',
            expiresDays: 90,
          });
        }}
        onExplainAi={(al) =>
          void handleExplainEvidence({
            source: al.source === 'drift' ? 'drift' : 'sigma_events',
            verdict: al.severity,
            findings: [{ id: al.source, label: al.title, severity: al.severity }],
          })
        }
      />

      <CommandPalette open={cmdOpen} commands={commands} onClose={() => setCmdOpen(false)} />

      {toasts.length > 0 && (
        <div className="toast-stack" role="status" aria-live="polite">
          {toasts.map((t) => (
            <div key={t.id} className={`toast ${t.tone}`}>
              {t.text}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
