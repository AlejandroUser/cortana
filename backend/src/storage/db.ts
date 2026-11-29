import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import type { AuditLogEntry, DetectionJobRecord, MailAnalysisResult } from '../contracts/types.js';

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

      CREATE TABLE IF NOT EXISTS audit_log (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        at TEXT NOT NULL,
        actor TEXT NOT NULL,
        action TEXT NOT NULL,
        status TEXT NOT NULL,
        detail TEXT NOT NULL
      );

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

  public close(): void {
    this.db.close();
  }
}
