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

export interface EndpointPostureSnapshot {
  checkedAt: string;
  softwareCount: number;
  software: InstalledSoftwareItem[];
  persistence: PersistenceEntry[];
  listeningPorts: ListeningPortEntry[];
  warnings: string[];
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
