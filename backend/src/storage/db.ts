import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import type {
  AlertRecord,
  AlertSeverity,
  AlertSource,
  AlertStatus,
  AllowlistMatchField,
  AllowlistRule,
  AuditLogEntry,
  BaselineRecord,
  BenchmarkReport,
  DetectionJobRecord,
  EventCursorRecord,
  EventHuntReport,
  MailAnalysisResult,
  ScannedDownloadRecord,
} from '../contracts/types.js';

export const NON_SUPPRESSIBLE_RULE_IDS = new Set<string>([
  '7a4c1e10-9a11-4f4e-9b11-156200100002', // Defender real-time disabled (5001)
  '7a4c1e10-9a11-4f4e-9b11-107000100004', // Event Log cleared (104/1102)
  'anti_forensics_log_reset',
  'event_log_cleared_or_reset',
  'baseline_tampered',
  'lolbin-masquerade-original-filename',
  '7a4c1e10-9a11-4f4e-9b11-005100100008', // ATLAS credential exfil 4104
]);

export function isNonSuppressibleAlert(candidate: {
  source: AlertSource;
  ruleId?: string | null;
  kind?: string | null;
  title?: string;
}): boolean {
  if (candidate.source === 'defender_health' || candidate.source === 'killchain') return true;
  if (candidate.ruleId && NON_SUPPRESSIBLE_RULE_IDS.has(candidate.ruleId.trim().toLowerCase())) return true;
  if (candidate.kind && NON_SUPPRESSIBLE_RULE_IDS.has(candidate.kind.trim().toLowerCase())) return true;
  return false;
}

export class DefenderDatabase {
  public readonly db: DatabaseSync;

  constructor(filePath: string) {
    if (filePath !== ':memory:') {
      mkdirSync(dirname(filePath), { recursive: true });
    }
    this.db = new DatabaseSync(filePath);
    this.db.exec(`
      PRAGMA foreign_keys = ON;
      PRAGMA secure_delete = ON;
      PRAGMA journal_mode = WAL;
      PRAGMA busy_timeout = 5000;

      CREATE TABLE IF NOT EXISTS audit_log (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        at TEXT NOT NULL,
        actor TEXT NOT NULL,
        action TEXT NOT NULL,
        status TEXT NOT NULL,
        detail TEXT NOT NULL
      );
      CREATE TRIGGER IF NOT EXISTS audit_log_no_update
        BEFORE UPDATE ON audit_log
        BEGIN SELECT RAISE(ABORT, 'audit_log is append-only'); END;
      CREATE TRIGGER IF NOT EXISTS audit_log_no_delete
        BEFORE DELETE ON audit_log
        BEGIN SELECT RAISE(ABORT, 'audit_log is append-only'); END;

      CREATE TABLE IF NOT EXISTS eml_analyses (
        sha256 TEXT PRIMARY KEY,
        score INTEGER NOT NULL,
        risk_level TEXT NOT NULL,
        verdict TEXT NOT NULL,
        payload_json TEXT NOT NULL,
        analyzed_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS detection_jobs (
        id TEXT PRIMARY KEY,
        engine TEXT NOT NULL,
        status TEXT NOT NULL,
        idempotency_key TEXT UNIQUE,
        created_at TEXT NOT NULL,
        finished_at TEXT,
        summary_json TEXT,
        error TEXT
      );

      CREATE TABLE IF NOT EXISTS ti_cache (
        ioc_key TEXT PRIMARY KEY,
        provider TEXT NOT NULL,
        payload_json TEXT NOT NULL,
        fetched_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS posture_baselines (
        id TEXT PRIMARY KEY,
        label TEXT NOT NULL,
        is_active INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        created_by TEXT NOT NULL,
        snapshot_sha256 TEXT NOT NULL,
        sections_status_json TEXT NOT NULL,
        snapshot_json TEXT NOT NULL
      );
      CREATE UNIQUE INDEX IF NOT EXISTS idx_posture_active_baseline
        ON posture_baselines(is_active) WHERE is_active = 1;

      CREATE TABLE IF NOT EXISTS benchmark_runs (
        id TEXT PRIMARY KEY,
        created_at TEXT NOT NULL,
        passed INTEGER NOT NULL,
        total_cases INTEGER NOT NULL,
        summary_json TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS event_cursors (
        channel TEXT PRIMARY KEY,
        last_record_id INTEGER NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS event_hunts (
        id TEXT PRIMARY KEY,
        created_at TEXT NOT NULL,
        alerts_count INTEGER NOT NULL,
        summary_json TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS alerts (
        id TEXT PRIMARY KEY,
        fingerprint TEXT NOT NULL UNIQUE,
        severity TEXT NOT NULL,
        source TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'open',
        title TEXT NOT NULL,
        summary TEXT NOT NULL,
        provenance_json TEXT NOT NULL,
        first_seen_at TEXT NOT NULL,
        last_seen_at TEXT NOT NULL,
        occurrences INTEGER NOT NULL DEFAULT 1
      );

      CREATE TABLE IF NOT EXISTS allowlist_rules (
        id TEXT PRIMARY KEY,
        source TEXT NOT NULL,
        match_field TEXT NOT NULL,
        pattern TEXT NOT NULL,
        reason TEXT NOT NULL,
        created_at TEXT NOT NULL,
        expires_at TEXT,
        enabled INTEGER NOT NULL DEFAULT 1,
        hit_count INTEGER NOT NULL DEFAULT 0,
        last_hit_at TEXT
      );

      CREATE TABLE IF NOT EXISTS scanned_downloads (
        sha256 TEXT PRIMARY KEY,
        filename TEXT NOT NULL,
        size_bytes INTEGER NOT NULL,
        status TEXT NOT NULL,
        rules_json TEXT NOT NULL,
        scanned_at TEXT NOT NULL
      );
    `);
  }

  public recordAudit(
    actor: AuditLogEntry['actor'],
    action: string,
    status: AuditLogEntry['status'],
    detail: string,
  ): void {
    this.db
      .prepare('INSERT INTO audit_log (at, actor, action, status, detail) VALUES (?, ?, ?, ?, ?)')
      .run(new Date().toISOString(), actor, action, status, detail.slice(0, 500));
  }

  public listAudit(limit = 50): AuditLogEntry[] {
    const rows = this.db
      .prepare('SELECT id, at, actor, action, status, detail FROM audit_log ORDER BY id DESC LIMIT ?')
      .all(Math.max(1, Math.min(limit, 200))) as Array<{
      id: number;
      at: string;
      actor: AuditLogEntry['actor'];
      action: string;
      status: AuditLogEntry['status'];
      detail: string;
    }>;
    return rows;
  }

  public getEmlAnalysis(sha256: string): MailAnalysisResult | null {
    const row = this.db
      .prepare('SELECT payload_json FROM eml_analyses WHERE sha256 = ?')
      .get(sha256) as { payload_json: string } | undefined;
    if (!row) return null;
    return JSON.parse(row.payload_json) as MailAnalysisResult;
  }

  public saveEmlAnalysis(result: MailAnalysisResult): void {
    this.db
      .prepare(
        `INSERT OR REPLACE INTO eml_analyses (sha256, score, risk_level, verdict, payload_json, analyzed_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
      )
      .run(
        result.sha256,
        result.score,
        result.riskLevel,
        result.verdict,
        JSON.stringify(result),
        result.analyzedAt,
      );
  }

  public listEmlAnalyses(limit = 30): MailAnalysisResult[] {
    const rows = this.db
      .prepare('SELECT payload_json FROM eml_analyses ORDER BY analyzed_at DESC LIMIT ?')
      .all(Math.max(1, Math.min(limit, 100))) as Array<{ payload_json: string }>;
    return rows.map((r) => JSON.parse(r.payload_json) as MailAnalysisResult);
  }

  public findJobByIdempotencyKey(key: string): DetectionJobRecord | null {
    const row = this.db
      .prepare('SELECT * FROM detection_jobs WHERE idempotency_key = ?')
      .get(key) as Record<string, unknown> | undefined;
    return row ? this.mapJob(row) : null;
  }

  public getJob(id: string): DetectionJobRecord | null {
    const row = this.db
      .prepare('SELECT * FROM detection_jobs WHERE id = ?')
      .get(id) as Record<string, unknown> | undefined;
    return row ? this.mapJob(row) : null;
  }

  public upsertJob(job: DetectionJobRecord): void {
    this.db
      .prepare(
        `INSERT OR REPLACE INTO detection_jobs
         (id, engine, status, idempotency_key, created_at, finished_at, summary_json, error)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        job.id,
        job.engine,
        job.status,
        job.idempotencyKey,
        job.createdAt,
        job.finishedAt,
        job.summary ? JSON.stringify(job.summary) : null,
        job.error,
      );
  }

  public listJobs(limit = 30): DetectionJobRecord[] {
    const rows = this.db
      .prepare('SELECT * FROM detection_jobs ORDER BY created_at DESC LIMIT ?')
      .all(Math.max(1, Math.min(limit, 100))) as Array<Record<string, unknown>>;
    return rows.map((r) => this.mapJob(r));
  }

  private mapJob(row: Record<string, unknown>): DetectionJobRecord {
    return {
      id: String(row.id),
      engine: row.engine === 'bandit' ? 'bandit' : 'sigma',
      status: row.status as DetectionJobRecord['status'],
      idempotencyKey: row.idempotency_key ? String(row.idempotency_key) : null,
      createdAt: String(row.created_at),
      finishedAt: row.finished_at ? String(row.finished_at) : null,
      summary: row.summary_json ? (JSON.parse(String(row.summary_json)) as Record<string, unknown>) : null,
      error: row.error ? String(row.error) : null,
    };
  }

  public getTiCache(iocKey: string, maxAgeMs = 24 * 60 * 60 * 1000): { provider: string; payload: unknown; fetchedAt: number } | null {
    const row = this.db
      .prepare('SELECT provider, payload_json, fetched_at FROM ti_cache WHERE ioc_key = ?')
      .get(iocKey) as { provider: string; payload_json: string; fetched_at: number } | undefined;
    if (!row) return null;
    if (Date.now() - row.fetched_at > maxAgeMs) return null;
    return { provider: row.provider, payload: JSON.parse(row.payload_json), fetchedAt: row.fetched_at };
  }

  public saveTiCache(iocKey: string, provider: string, payload: unknown): void {
    this.db
      .prepare('INSERT OR REPLACE INTO ti_cache (ioc_key, provider, payload_json, fetched_at) VALUES (?, ?, ?, ?)')
      .run(iocKey, provider, JSON.stringify(payload), Date.now());
  }

  public saveActiveBaseline(record: BaselineRecord): void {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      this.db.prepare('UPDATE posture_baselines SET is_active = 0 WHERE is_active = 1').run();
      this.db
        .prepare(
          `INSERT INTO posture_baselines
           (id, label, is_active, created_at, created_by, snapshot_sha256, sections_status_json, snapshot_json)
           VALUES (?, ?, 1, ?, ?, ?, ?, ?)`,
        )
        .run(
          record.id,
          record.label,
          record.createdAt,
          record.createdBy,
          record.snapshotSha256,
          JSON.stringify(record.sectionsStatus),
          JSON.stringify(record.snapshot),
        );
      this.db.exec('COMMIT');
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }
  }

  public getActiveBaseline(): BaselineRecord | null {
    const row = this.db.prepare('SELECT * FROM posture_baselines WHERE is_active = 1 LIMIT 1').get() as
      | Record<string, unknown>
      | undefined;
    if (!row) return null;
    return {
      id: String(row.id),
      label: String(row.label),
      isActive: Number(row.is_active) === 1,
      createdAt: String(row.created_at),
      createdBy: 'local',
      snapshotSha256: String(row.snapshot_sha256),
      sectionsStatus: JSON.parse(String(row.sections_status_json)) as BaselineRecord['sectionsStatus'],
      snapshot: JSON.parse(String(row.snapshot_json)) as BaselineRecord['snapshot'],
    };
  }

  public saveBenchmarkRun(report: BenchmarkReport): void {
    this.db
      .prepare(
        `INSERT OR REPLACE INTO benchmark_runs (id, created_at, passed, total_cases, summary_json)
         VALUES (?, ?, ?, ?, ?)`,
      )
      .run(report.id, report.createdAt, report.passed ? 1 : 0, report.totalCases, JSON.stringify(report));
    this.db
      .prepare(
        `DELETE FROM benchmark_runs WHERE id NOT IN (
           SELECT id FROM benchmark_runs ORDER BY created_at DESC LIMIT 30
         )`,
      )
      .run();
  }

  public listBenchmarkRuns(limit = 10): BenchmarkReport[] {
    const rows = this.db
      .prepare('SELECT summary_json FROM benchmark_runs ORDER BY created_at DESC LIMIT ?')
      .all(Math.max(1, Math.min(limit, 30))) as Array<{ summary_json: string }>;
    return rows.map((r) => JSON.parse(r.summary_json) as BenchmarkReport);
  }

  public listEventCursors(): EventCursorRecord[] {
    const rows = this.db
      .prepare('SELECT channel, last_record_id, updated_at FROM event_cursors ORDER BY channel ASC')
      .all() as Array<{ channel: string; last_record_id: number; updated_at: string }>;
    return rows.map((r) => ({ channel: r.channel, lastRecordId: Number(r.last_record_id), updatedAt: r.updated_at }));
  }

  public getEventCursor(channel: string): number | null {
    const row = this.db.prepare('SELECT last_record_id FROM event_cursors WHERE channel = ?').get(channel) as
      | { last_record_id: number }
      | undefined;
    return row ? Number(row.last_record_id) : null;
  }

  public setEventCursor(channel: string, lastRecordId: number): void {
    this.db
      .prepare('INSERT OR REPLACE INTO event_cursors (channel, last_record_id, updated_at) VALUES (?, ?, ?)')
      .run(channel, lastRecordId, new Date().toISOString());
  }

  public saveEventHunt(report: EventHuntReport): void {
    this.db
      .prepare('INSERT OR REPLACE INTO event_hunts (id, created_at, alerts_count, summary_json) VALUES (?, ?, ?, ?)')
      .run(report.id, report.huntedAt, report.alerts.length, JSON.stringify(report));
    this.db
      .prepare('DELETE FROM event_hunts WHERE id NOT IN (SELECT id FROM event_hunts ORDER BY created_at DESC LIMIT 30)')
      .run();
  }

  public listEventHunts(limit = 10): EventHuntReport[] {
    const rows = this.db
      .prepare('SELECT summary_json FROM event_hunts ORDER BY created_at DESC LIMIT ?')
      .all(Math.max(1, Math.min(limit, 30))) as Array<{ summary_json: string }>;
    return rows.map((r) => JSON.parse(r.summary_json) as EventHuntReport);
  }

  public upsertAlert(input: {
    id: string;
    fingerprint: string;
    severity: AlertSeverity;
    source: AlertSource;
    title: string;
    summary: string;
    provenance: Record<string, unknown>;
    seenAt: string;
  }): { alert: AlertRecord; isNew: boolean } {
    const existing = this.db
      .prepare('SELECT * FROM alerts WHERE fingerprint = ?')
      .get(input.fingerprint) as Record<string, unknown> | undefined;

    if (existing) {
      const nextOcc = Number(existing.occurrences) + 1;
      const nonSuppressible = isNonSuppressibleAlert({
        source: input.source,
        ruleId: typeof input.provenance.ruleId === 'string' ? input.provenance.ruleId : null,
        kind: typeof input.provenance.kind === 'string' ? input.provenance.kind : null,
        title: input.title,
      });
      const nextStatus = nonSuppressible || existing.status === 'ack' ? 'open' : String(existing.status);
      this.db
        .prepare(
          `UPDATE alerts
           SET severity = ?, title = ?, summary = ?, provenance_json = ?, last_seen_at = ?, occurrences = ?, status = ?
           WHERE fingerprint = ?`,
        )
        .run(
          input.severity,
          input.title,
          input.summary,
          JSON.stringify(input.provenance),
          input.seenAt,
          nextOcc,
          nextStatus,
          input.fingerprint,
        );
      const updated = this.db.prepare('SELECT * FROM alerts WHERE fingerprint = ?').get(input.fingerprint) as Record<string, unknown>;
      return { alert: this.mapAlert(updated), isNew: false };
    }

    this.db
      .prepare(
        `INSERT INTO alerts
         (id, fingerprint, severity, source, status, title, summary, provenance_json, first_seen_at, last_seen_at, occurrences)
         VALUES (?, ?, ?, ?, 'open', ?, ?, ?, ?, ?, 1)`,
      )
      .run(
        input.id,
        input.fingerprint,
        input.severity,
        input.source,
        input.title,
        input.summary,
        JSON.stringify(input.provenance),
        input.seenAt,
        input.seenAt,
      );
    const created = this.db.prepare('SELECT * FROM alerts WHERE id = ?').get(input.id) as Record<string, unknown>;
    return { alert: this.mapAlert(created), isNew: true };
  }

  public listAlerts(status?: AlertStatus, limit = 60): AlertRecord[] {
    const capped = Math.max(1, Math.min(limit, 200));
    const rows = status
      ? (this.db
          .prepare('SELECT * FROM alerts WHERE status = ? ORDER BY last_seen_at DESC LIMIT ?')
          .all(status, capped) as Array<Record<string, unknown>>)
      : (this.db
          .prepare('SELECT * FROM alerts ORDER BY last_seen_at DESC LIMIT ?')
          .all(capped) as Array<Record<string, unknown>>);
    return rows.map((r) => this.mapAlert(r));
  }

  public getAlert(id: string): AlertRecord | null {
    const row = this.db.prepare('SELECT * FROM alerts WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    return row ? this.mapAlert(row) : null;
  }

  public updateAlertStatus(id: string, status: AlertStatus): AlertRecord | null {
    const res = this.db.prepare('UPDATE alerts SET status = ? WHERE id = ?').run(status, id);
    if (!res.changes) return null;
    const row = this.db.prepare('SELECT * FROM alerts WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    return row ? this.mapAlert(row) : null;
  }

  public bulkAckAlerts(ids?: string[]): number {
    if (Array.isArray(ids) && ids.length > 0) {
      let updated = 0;
      const stmt = this.db.prepare("UPDATE alerts SET status = 'ack' WHERE id = ? AND status = 'open'");
      for (const id of ids.slice(0, 200)) {
        const r = stmt.run(id);
        updated += Number(r.changes ?? 0);
      }
      return updated;
    }
    const r = this.db.prepare("UPDATE alerts SET status = 'ack' WHERE status = 'open'").run();
    return Number(r.changes ?? 0);
  }

  public createAllowlistRule(input: {
    id: string;
    source: AlertSource;
    matchField: AllowlistMatchField;
    pattern: string;
    reason: string;
    expiresAt: string | null;
  }): AllowlistRule {
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO allowlist_rules
         (id, source, match_field, pattern, reason, created_at, expires_at, enabled, hit_count, last_hit_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 1, 0, NULL)`,
      )
      .run(input.id, input.source, input.matchField, input.pattern, input.reason, now, input.expiresAt);
    const row = this.db.prepare('SELECT * FROM allowlist_rules WHERE id = ?').get(input.id) as Record<string, unknown>;
    return this.mapAllowlistRule(row);
  }

  public listAllowlistRules(): AllowlistRule[] {
    const rows = this.db
      .prepare('SELECT * FROM allowlist_rules ORDER BY created_at DESC LIMIT 200')
      .all() as Array<Record<string, unknown>>;
    return rows.map((r) => this.mapAllowlistRule(r));
  }

  public deleteAllowlistRule(id: string): boolean {
    const res = this.db.prepare('DELETE FROM allowlist_rules WHERE id = ?').run(id);
    return Number(res.changes ?? 0) > 0;
  }

  public matchAllowlistRule(candidate: {
    source: AlertSource;
    title: string;
    summary: string;
    ruleId?: string | null;
    kind?: string | null;
    key?: string | null;
  }): AllowlistRule | null {
    if (isNonSuppressibleAlert(candidate)) return null;
    const nowIso = new Date().toISOString();
    const rows = this.db
      .prepare('SELECT * FROM allowlist_rules WHERE enabled = 1 AND source = ?')
      .all(candidate.source) as Array<Record<string, unknown>>;

    for (const row of rows) {
      const rule = this.mapAllowlistRule(row);
      if (rule.expiresAt && rule.expiresAt < nowIso) continue;
      const needle = rule.pattern.trim().toLowerCase();
      if (!needle) continue;

      let matched = false;
      if (rule.matchField === 'ruleId') {
        matched = (candidate.ruleId ?? '').trim().toLowerCase() === needle;
      } else if (rule.matchField === 'key') {
        matched = (candidate.key ?? '').trim().toLowerCase() === needle;
      } else if (rule.matchField === 'title') {
        matched = candidate.title.toLowerCase().includes(needle);
      } else if (rule.matchField === 'summary_contains') {
        matched = candidate.summary.toLowerCase().includes(needle);
      }

      if (matched) {
        this.db
          .prepare('UPDATE allowlist_rules SET hit_count = hit_count + 1, last_hit_at = ? WHERE id = ?')
          .run(nowIso, rule.id);
        return { ...rule, hitCount: rule.hitCount + 1, lastHitAt: nowIso };
      }
    }
    return null;
  }

  private mapAllowlistRule(row: Record<string, unknown>): AllowlistRule {
    return {
      id: String(row.id),
      source: row.source as AlertSource,
      matchField: row.match_field as AllowlistMatchField,
      pattern: String(row.pattern),
      reason: String(row.reason),
      createdAt: String(row.created_at),
      expiresAt: row.expires_at ? String(row.expires_at) : null,
      enabled: Number(row.enabled) === 1,
      hitCount: Number(row.hit_count ?? 0),
      lastHitAt: row.last_hit_at ? String(row.last_hit_at) : null,
    };
  }

  public getAlertCounts(): { open: number; openHigh: number } {
    const openRow = this.db.prepare("SELECT COUNT(*) AS c FROM alerts WHERE status = 'open'").get() as { c: number };
    const highRow = this.db
      .prepare("SELECT COUNT(*) AS c FROM alerts WHERE status = 'open' AND severity IN ('critical', 'high')")
      .get() as { c: number };
    return { open: Number(openRow?.c ?? 0), openHigh: Number(highRow?.c ?? 0) };
  }

  private mapAlert(row: Record<string, unknown>): AlertRecord {
    return {
      id: String(row.id),
      fingerprint: String(row.fingerprint),
      severity: row.severity as AlertSeverity,
      source: row.source as AlertSource,
      status: row.status as AlertStatus,
      title: String(row.title),
      summary: String(row.summary),
      provenance: JSON.parse(String(row.provenance_json)) as Record<string, unknown>,
      firstSeenAt: String(row.first_seen_at),
      lastSeenAt: String(row.last_seen_at),
      occurrences: Number(row.occurrences),
    };
  }

  public getScannedDownload(sha256: string): ScannedDownloadRecord | null {
    const row = this.db
      .prepare('SELECT sha256, filename, size_bytes, status, rules_json, scanned_at FROM scanned_downloads WHERE sha256 = ?')
      .get(sha256) as Record<string, unknown> | undefined;
    if (!row) return null;
    return {
      sha256: String(row.sha256),
      filename: String(row.filename),
      sizeBytes: Number(row.size_bytes),
      status: row.status as ScannedDownloadRecord['status'],
      rules: JSON.parse(String(row.rules_json)) as string[],
      scannedAt: String(row.scanned_at),
    };
  }

  public saveScannedDownload(rec: ScannedDownloadRecord): void {
    this.db
      .prepare(
        `INSERT OR REPLACE INTO scanned_downloads (sha256, filename, size_bytes, status, rules_json, scanned_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
      )
      .run(rec.sha256, rec.filename, rec.sizeBytes, rec.status, JSON.stringify(rec.rules), rec.scannedAt);
    this.db
      .prepare(
        `DELETE FROM scanned_downloads WHERE sha256 NOT IN (
           SELECT sha256 FROM scanned_downloads ORDER BY scanned_at DESC LIMIT 200
         )`,
      )
      .run();
  }

  public listScannedDownloads(limit = 30): ScannedDownloadRecord[] {
    const rows = this.db
      .prepare('SELECT sha256, filename, size_bytes, status, rules_json, scanned_at FROM scanned_downloads ORDER BY scanned_at DESC LIMIT ?')
      .all(Math.max(1, Math.min(limit, 100))) as Array<Record<string, unknown>>;
    return rows.map((row) => ({
      sha256: String(row.sha256),
      filename: String(row.filename),
      sizeBytes: Number(row.size_bytes),
      status: row.status as ScannedDownloadRecord['status'],
      rules: JSON.parse(String(row.rules_json)) as string[],
      scannedAt: String(row.scanned_at),
    }));
  }

  public close(): void {
    this.db.close();
  }
}
