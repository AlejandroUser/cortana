import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { DownloadsScanSummary, ScannedDownloadRecord, YaraScanResult } from '../contracts/types.js';
import type { DefenderDatabase } from '../storage/db.js';

const MAX_FILE_BYTES = 2 * 1024 * 1024; // 2 MiB — matches YARA-X in-memory limit
const MAX_FILES_PER_SWEEP = 20;

const WATCHED_EXTENSIONS = new Set<string>([
  '.ps1',
  '.vbs',
  '.js',
  '.jse',
  '.wsf',
  '.hta',
  '.bat',
  '.cmd',
  '.html',
  '.htm',
  '.svg',
  '.eml',
  '.doc',
  '.docx',
  '.xls',
  '.xlsx',
  '.xlsm',
  '.docm',
  '.lnk',
  '.exe',
  '.dll',
  '.msi',
  '.scr',
  '.iso',
  '.zip',
]);

export interface DownloadsWatcherOptions {
  db: DefenderDatabase;
  scanBuffer: (data: Buffer) => Promise<YaraScanResult>;
  downloadsDir?: string;
}

function normCase(p: string): string {
  return process.platform === 'win32' ? p.toLowerCase() : p;
}

export function createDownloadsWatcher(options: DownloadsWatcherOptions) {
  const { db, scanBuffer } = options;
  const targetDir = options.downloadsDir ?? path.join(os.homedir(), 'Downloads');

  async function scanDownloads(): Promise<DownloadsScanSummary> {
    const scannedAt = new Date().toISOString();
    if (!fs.existsSync(targetDir)) {
      return {
        scannedAt,
        directory: targetDir,
        available: false,
        newScanned: 0,
        matches: 0,
        oversizedSkipped: 0,
        unknown: 0,
        findings: [],
      };
    }

    let resolvedDir: string;
    try {
      resolvedDir = fs.realpathSync(targetDir);
    } catch {
      return {
        scannedAt,
        directory: targetDir,
        available: false,
        newScanned: 0,
        matches: 0,
        oversizedSkipped: 0,
        unknown: 0,
        findings: [],
      };
    }

    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(resolvedDir, { withFileTypes: true });
    } catch {
      return {
        scannedAt,
        directory: resolvedDir,
        available: false,
        newScanned: 0,
        matches: 0,
        oversizedSkipped: 0,
        unknown: 0,
        findings: [],
      };
    }

    const candidates: Array<{ name: string; fullPath: string; size: number; mtimeMs: number }> = [];
    let oversizedSkipped = 0;

    for (const ent of entries) {
      // Never follow symlinks/junctions or descend into subdirectories
      if (ent.isSymbolicLink() || !ent.isFile()) continue;
      const ext = path.extname(ent.name).toLowerCase();
      if (!WATCHED_EXTENSIONS.has(ext)) continue;

      const fullPath = path.join(resolvedDir, ent.name);
      try {
        const lstat = fs.lstatSync(fullPath);
        if (lstat.isSymbolicLink() || !lstat.isFile()) continue;
        const realFile = fs.realpathSync(fullPath);
        if (!normCase(realFile).startsWith(normCase(resolvedDir + path.sep))) continue;
        if (lstat.size === 0) continue;
        if (lstat.size > MAX_FILE_BYTES) {
          oversizedSkipped++;
          continue;
        }
        candidates.push({ name: ent.name, fullPath: realFile, size: lstat.size, mtimeMs: lstat.mtimeMs });
      } catch {
        // File locked by browser download or inaccessible; skip safely
      }
    }

    // Newest downloaded files first
    candidates.sort((a, b) => b.mtimeMs - a.mtimeMs);

    let newScanned = 0;
    let matches = 0;
    let unknown = 0;
    const findings: ScannedDownloadRecord[] = [];

    for (const file of candidates) {
      if (newScanned >= MAX_FILES_PER_SWEEP) break;
      let buf: Buffer;
      try {
        buf = fs.readFileSync(file.fullPath);
      } catch {
        continue;
      }
      if (buf.length === 0 || buf.length > MAX_FILE_BYTES) continue;

      const sha256 = createHash('sha256').update(buf).digest('hex');
      const cached = db.getScannedDownload(sha256);
      if (cached && (cached.status === 'match' || cached.status === 'no_match')) {
        continue;
      }

      newScanned++;
      const res = await scanBuffer(buf);
      const rules = res.matches.map((m) => m.rule);
      const record: ScannedDownloadRecord = {
        sha256,
        filename: file.name.slice(0, 180),
        sizeBytes: buf.length,
        status: res.status,
        rules,
        scannedAt,
      };

      if (res.status === 'match') {
        matches++;
        db.saveScannedDownload(record);
        findings.push(record);
      } else if (res.status === 'no_match') {
        db.saveScannedDownload(record);
      } else {
        unknown++;
        // Do not cache 'unknown' so transient engine errors retry on next sweep
      }
    }

    return {
      scannedAt,
      directory: resolvedDir,
      available: true,
      newScanned,
      matches,
      oversizedSkipped,
      unknown,
      findings,
    };
  }

  return {
    scanDownloads,
    getDirectory: () => targetDir,
  };
}
