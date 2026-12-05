export interface FirewallProfile {
  name: string;
  enabled: string;
}

export interface ThreatTimelineEntry {
  source: string;
  record: number;
  event: number;
  at: string;
  state: 'detección registrada' | 'acción registrada';
  action?: string | null;
  detectionRecord?: number | null;
}

export interface ScanEvent {
  event: number;
  record: number;
  scan: string | null;
  quick: boolean;
  at: string;
}

export interface DefenderStatusSnapshot {
  checkedAt: string;
  defender: {
    service: boolean | null;
    realtime: boolean | null;
    signaturesAt: string | null;
  } | null;
  firewall: FirewallProfile[] | null;
  detections: number | null;
  scanEvents: ScanEvent[] | null;
  threatEvents: ThreatTimelineEntry[] | null;
  physical: {
    encryption: string | null;
    tpm: { present: boolean | null; ready: boolean | null } | null;
    secureBoot: boolean | null;
  };
  windows: {
    release: string | null;
    build: string | null;
    revision: number | null;
  } | null;
}

export interface ScanState {
  state: 'solicitado' | 'en curso' | 'terminado' | 'interrumpido' | 'sin confirmar' | 'rechazado';
  requested: number;
  baseline: number;
  scanId?: string;
}

export interface InstalledSoftwareItem {
  name: string;
  version: string | null;
  publisher: string | null;
}

export interface PersistenceEntry {
  source: 'HKCU_Run' | 'HKLM_Run' | 'ScheduledTask';
  name: string;
  target: string;
}

export interface ListeningPortEntry {
  localAddress: string;
  localPort: number;
  pid: number;
  processName: string;
  exposed: boolean;
}

export type SectionAvailability = 'ok' | 'partial' | 'unknown';
export type DriftSeverity = 'critical' | 'high' | 'medium' | 'info';

export interface EndpointPostureSnapshot {
  checkedAt: string;
  softwareCount: number;
  software: InstalledSoftwareItem[];
  persistence: PersistenceEntry[];
  listeningPorts: ListeningPortEntry[];
  sectionsStatus?: {
    software: SectionAvailability;
    persistence: SectionAvailability;
    ports: SectionAvailability;
  };
  warnings: string[];
}

export interface SecurityControlsSnapshot {
  defenderService: boolean | null;
  defenderRealtime: boolean | null;
  firewall: FirewallProfile[] | null;
}

export interface BaselineSnapshot {
  capturedAt: string;
  posture: EndpointPostureSnapshot;
  securityControls: SecurityControlsSnapshot;
}

export interface BaselineRecord {
  id: string;
  label: string;
  isActive: boolean;
  createdAt: string;
  createdBy: 'local';
  snapshotSha256: string;
  sectionsStatus: {
    software: SectionAvailability;
    persistence: SectionAvailability;
    ports: SectionAvailability;
    securityControls: SectionAvailability;
  };
  snapshot: BaselineSnapshot;
}

export interface DriftFinding {
  section: 'ports' | 'persistence' | 'software' | 'securityControls';
  kind: 'added' | 'removed' | 'changed';
  severity: DriftSeverity;
  key: string;
  summary: string;
  before?: unknown;
  after?: unknown;
}

export interface DriftReport {
  checkedAt: string;
  hasBaseline: boolean;
  baselineId: string | null;
  baselineLabel: string | null;
  baselineCreatedAt: string | null;
  integrity: 'ok' | 'tampered' | 'none';
  driftSha256: string | null;
  counts: { critical: number; high: number; medium: number; info: number };
  sectionsStatus: {
    software: SectionAvailability;
    persistence: SectionAvailability;
    ports: SectionAvailability;
    securityControls: SectionAvailability;
  };
  warnings: string[];
  findings: DriftFinding[];
}

export interface EngineBenchmarkMetrics {
  engine: 'eml' | 'yara' | 'sigma';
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
}

export interface BenchmarkCaseOutcome {
  id: string;
  engine: 'eml' | 'yara' | 'sigma';
  mitre?: string;
  expected: 'positive' | 'negative' | 'unknown';
  actual: 'positive' | 'negative' | 'unknown';
  passed: boolean;
  durationMs: number;
  detail?: string;
}

export interface BenchmarkReport {
  id: string;
  createdAt: string;
  passed: boolean;
  totalCases: number;
  thresholds: { minRecall: number; maxFpr: number };
  engines: EngineBenchmarkMetrics[];
  failures: BenchmarkCaseOutcome[];
}

export interface EventCursorRecord {
  channel: string;
  lastRecordId: number;
  updatedAt: string;
}

export interface RawWindowsEvent {
  channel: string;
  eventId: number;
  recordId: number;
  at: string;
  provider?: string;
  message: string;
}

export interface CollectedChannelResult {
  channel: string;
  status: 'ok' | 'unknown';
  reason: string | null;
  maxRecordId: number;
  events: RawWindowsEvent[];
}

export interface EventHuntAlert {
  id: string;
  kind: 'sigma_match' | 'anti_forensics_log_reset';
  severity: 'critical' | 'high' | 'medium' | 'low';
  channel: string;
  recordId: number | null;
  eventId: number | null;
  at: string;
  ruleId: string;
  title: string;
  mitreTags: string[];
  excerpt: string;
}

export interface EventHuntReport {
  id: string;
  huntedAt: string;
  rulesSha256: string | null;
  evaluatedEvents: number;
  unknownEvents: number;
  channels: Array<{ channel: string; status: 'ok' | 'unknown'; reason: string | null; newEvents: number; lastRecordId: number }>;
  alerts: EventHuntAlert[];
}

export interface VerifiedEvidenceBundle {
  source: 'eml' | 'yara' | 'sigma_events' | 'drift';
  verdict: string;
  score?: number;
  findings: Array<{ id: string; label: string; severity?: string }>;
  mitreTags?: string[];
}

export interface AiExplanationResult {
  status: 'ok' | 'disabled' | 'unavailable' | 'timeout';
  model: string | null;
  generatedAt: string;
  advisoryOnly: true;
  disclaimer: 'Explicación generada por IA local; el veredicto proviene exclusivamente de motores deterministas.';
  plainSummary?: string;
  recommendedSteps?: string[];
  mitreNotes?: string[];
}

export type AlertStatus = 'open' | 'ack' | 'muted';
export type AlertSeverity = 'critical' | 'high' | 'medium' | 'low';
export type AlertSource = 'sigma_events' | 'drift' | 'defender_health' | 'downloads_yara' | 'killchain' | 'process_lolbins';

export interface ProcessSnapshotItem {
  pid: number;
  ppid: number;
  name: string;
  parentName: string | null;
  executablePath: string | null;
  originalFilename: string | null;
  commandLine: string | null;
}

export interface ProcessLolbinFinding {
  ruleId: 'lolbin-masquerade-original-filename' | 'lolbin-anomalous-parent-child' | 'lolbin-suspicious-cmdline';
  severity: 'critical' | 'high';
  title: string;
  summary: string;
  mitreTags: string[];
  pid: number;
  name: string;
  parentName: string | null;
  originalFilename: string | null;
  executablePath: string | null;
}

export interface ProcessAuditReport {
  checkedAt: string;
  available: boolean;
  totalProcesses: number;
  findings: ProcessLolbinFinding[];
}

export type KillChainStage = 'initial_access' | 'execution' | 'persistence' | 'defense_evasion';

export interface KillChainMatch {
  ruleId: string;
  title: string;
  severity: 'critical';
  stages: KillChainStage[];
  mitreTags: string[];
  correlatedAlertIds: string[];
  summary: string;
  windowMinutes: number;
}

export interface ScannedDownloadRecord {
  sha256: string;
  filename: string;
  sizeBytes: number;
  status: 'match' | 'no_match' | 'unknown' | 'skipped_oversized';
  rules: string[];
  scannedAt: string;
}

export interface DownloadsScanSummary {
  scannedAt: string;
  directory: string;
  available: boolean;
  newScanned: number;
  matches: number;
  oversizedSkipped: number;
  unknown: number;
  findings: ScannedDownloadRecord[];
}

export interface AlertRecord {
  id: string;
  fingerprint: string;
  severity: AlertSeverity;
  source: AlertSource;
  status: AlertStatus;
  title: string;
  summary: string;
  provenance: Record<string, unknown>;
  firstSeenAt: string;
  lastSeenAt: string;
  occurrences: number;
}

export interface WatchdogStatus {
  enabled: boolean;
  paused: boolean;
  running: boolean;
  intervalMs: number;
  lastRunAt: string | null;
  lastResult: 'ok' | 'degraded' | 'unknown' | 'never';
  lastError: string | null;
  openAlerts: number;
  openHighAlerts: number;
  suppressedLastSweep?: number;
}

export type AllowlistMatchField = 'ruleId' | 'title' | 'summary_contains' | 'key';

export interface AllowlistRule {
  id: string;
  source: AlertSource;
  matchField: AllowlistMatchField;
  pattern: string;
  reason: string;
  createdAt: string;
  expiresAt: string | null;
  enabled: boolean;
  hitCount: number;
  lastHitAt: string | null;
}

export interface PlaybookDefinition {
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

export interface ForensicIncidentBundle {
  schemaVersion: '2.1';
  exportedAt: string;
  application: 'cortana-defender';
  alert: AlertRecord;
  playbook: PlaybookDefinition;
  hostSummary: {
    openAlerts: number;
    openHighAlerts: number;
    activeBaselineId: string | null;
    activeBaselineAt: string | null;
  };
}

export interface MailFinding {
  id: string;
  label: string;
  weight: number;
  evidence?: string;
}

export interface MailAttachmentInfo {
  filename: string;
  contentType: string;
  size: number;
  sha256: string;
  suspicious: boolean;
  yaraStatus?: 'match' | 'no_match' | 'unknown';
  yaraRules?: string[];
}

export interface YaraRuleMatch {
  rule: string;
  description: string;
  severity: string;
  category: string;
}

export interface YaraScanResult {
  status: 'match' | 'no_match' | 'unknown';
  reason?: string;
  sizeBytes: number;
  sha256: string | null;
  rulesLoaded?: number;
  matches: YaraRuleMatch[];
  engine: 'yara-x';
}

export interface ThreatIntelLookupResult {
  ioc: string;
  type: 'sha256' | 'domain' | 'ip';
  provider: 'virustotal' | 'abuseipdb' | 'none';
  status: 'ok' | 'not_configured' | 'not_found' | 'error';
  cached: boolean;
  maliciousCount?: number;
  suspiciousCount?: number;
  abuseConfidenceScore?: number;
  summary: string;
  checkedAt: string;
}

export interface MailAnalysisResult {
  sha256: string;
  score: number;
  riskLevel: 'bajo' | 'medio' | 'alto' | 'crítico';
  verdict: 'sin señales observadas' | 'revisar' | 'sospechoso' | 'alto riesgo';
  repeated: boolean;
  headers: {
    fromDomain: string | null;
    replyToDomain: string | null;
    returnPathDomain: string | null;
    subject: string | null;
    authSummary: {
      spf: string | null;
      dkim: string | null;
      dmarc: string | null;
    };
    receivedHops: number;
  };
  findings: MailFinding[];
  defangedUrls: string[];
  attachments: MailAttachmentInfo[];
  analyzedAt: string;
}

export interface MessageReviewResult {
  tool: 'message-review';
  scope: 'text-indicators-only';
  verdict: 'undetermined';
  aiAuthorship: 'undetermined';
  status: 'needs_text' | 'requires_verification' | 'insufficient_evidence';
  findings: Array<{ id: string; reason: string; start: number; end: number }>;
  defangedHosts: string[];
  urlOccurrences: number;
  reply: string;
}

export interface RadarItem {
  id: string;
  title: string;
  date: string | null;
  url: string;
  action: string;
  matchedSoftware?: string[];
}

export interface RadarSourceResult {
  name: string;
  checked: number | null;
  state: 'consultado' | 'desactualizado' | 'no disponible';
  items: RadarItem[];
}

export interface DetectionJobRecord {
  id: string;
  engine: 'sigma' | 'bandit';
  status: 'queued' | 'running' | 'completed' | 'failed';
  idempotencyKey: string | null;
  createdAt: string;
  finishedAt: string | null;
  summary: Record<string, unknown> | null;
  error: string | null;
}

export interface AuditLogEntry {
  id: number;
  at: string;
  actor: 'local' | 'mobile' | 'system';
  action: string;
  status: 'ok' | 'denied' | 'error';
  detail: string;
}
