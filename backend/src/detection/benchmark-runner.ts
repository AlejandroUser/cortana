import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';
import type {
  BenchmarkCaseOutcome,
  BenchmarkReport,
  EngineBenchmarkMetrics,
} from '../contracts/types.js';
import { createEmlAnalyzer } from '../mail/eml-analyzer.js';
import { DefenderDatabase } from '../storage/db.js';

interface EmlCorpusCase {
  id: string;
  mitre?: string;
  expected: 'positive' | 'negative' | 'unknown';
  source?: string;
  expectedRuleIds?: string[];
  emlLines: string[];
}

interface YaraCorpusCase {
  id: string;
  mitre?: string;
  expected: 'positive' | 'negative' | 'unknown';
  source?: string;
  expectedRuleIds?: string[];
  payloadHexPrefix?: string;
  payloadParts: string[];
}

interface SigmaCorpusCase {
  id: string;
  mitre?: string;
  expected: 'positive' | 'negative' | 'unknown';
  source?: string;
  event: Record<string, unknown>;
}

export interface PurpleBenchmarkOptions {
  projectRoot: string;
  db?: DefenderDatabase;
  persist?: boolean;
  pythonBin?: string;
  thresholds?: { minRecall?: number; maxFpr?: number };
}

const DEFAULT_MIN_RECALL = 0.9;
const DEFAULT_MAX_FPR = 0.05;

const PY_SIGMA_BATCH_SCRIPT = `
import json, sys, time
from blue import BlueEngine

payload = sys.stdin.read(4 * 1024 * 1024)
cases = json.loads(payload)
engine = BlueEngine()
out = []
for item in cases:
    t0 = time.perf_counter()
    res = engine.analyze(item.get("event"))
    dt = round((time.perf_counter() - t0) * 1000.0, 3)
    out.append({
        "id": str(item.get("id", "")),
        "status": res.get("status", "unknown"),
        "reason": res.get("reason", ""),
        "ruleIds": res.get("ruleIds", []),
        "durationMs": dt,
    })
sys.stdout.write(json.dumps({"engine": "pysigma", "results": out}, ensure_ascii=False))
`.trim();

function buildPythonEnv(projectRoot: string): NodeJS.ProcessEnv {
  const localPackages = path.join(projectRoot, '.local', 'blue-tools', 'python-packages');
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    PYTHONDONTWRITEBYTECODE: '1',
  };
  if (fs.existsSync(localPackages)) {
    env.PYTHONPATH = env.PYTHONPATH ? `${localPackages}${path.delimiter}${env.PYTHONPATH}` : localPackages;
  }
  return env;
}

function runPythonJson(
  pythonBin: string,
  args: string[],
  cwd: string,
  env: NodeJS.ProcessEnv,
  stdinData: string,
  timeoutMs: number,
): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const child = spawn(pythonBin, args, {
      cwd,
      shell: false,
      windowsHide: true,
      env,
    });

    const MAX_OUT = 2 * 1024 * 1024;
    let stdout = '';
    let stderr = '';
    let outBytes = 0;
    let overflow = false;

    const timer = setTimeout(() => {
      child.kill();
      reject(new Error(`Timeout (${timeoutMs}ms) ejecutando worker Python.`));
    }, timeoutMs);

    child.stdout.on('data', (chunk) => {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk));
      outBytes += buf.byteLength;
      if (outBytes > MAX_OUT) {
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
      if (overflow) return reject(new Error('Salida del worker Python excedió 2 MiB.'));
      if (code !== 0) return reject(new Error(stderr.trim() || `Worker Python terminó con código ${code}`));
      try {
        resolve(JSON.parse(stdout) as Record<string, unknown>);
      } catch {
        reject(new Error('Salida JSON inválida desde worker Python.'));
      }
    });

    child.stdin.on('error', () => {
      /* EPIPE manejado por error/close */
    });
    child.stdin.end(stdinData, 'utf8');
  });
}

function computePercentile(values: number[], p: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return Number((sorted[idx] ?? 0).toFixed(3));
}

function round4(n: number): number {
  return Number(n.toFixed(4));
}

function aggregateMetrics(
  engine: 'eml' | 'yara' | 'sigma',
  outcomes: BenchmarkCaseOutcome[],
  thresholds: { minRecall: number; maxFpr: number },
): EngineBenchmarkMetrics {
  let tp = 0;
  let fp = 0;
  let tn = 0;
  let fn = 0;
  let unknown = 0;
  let allPassed = true;

  for (const o of outcomes) {
    if (!o.passed) allPassed = false;
    if (o.actual === 'unknown') {
      unknown++;
      continue;
    }
    if (o.expected === 'positive') {
      if (o.actual === 'positive') tp++;
      else fn++;
    } else if (o.expected === 'negative') {
      if (o.actual === 'positive') fp++;
      else tn++;
    }
  }

  const precision = tp + fp > 0 ? round4(tp / (tp + fp)) : 1;
  const recall = tp + fn > 0 ? round4(tp / (tp + fn)) : 0;
  const fpr = fp + tn > 0 ? round4(fp / (fp + tn)) : 0;
  const p95Ms = computePercentile(
    outcomes.map((o) => o.durationMs),
    95,
  );

  const passed =
    outcomes.length > 0 &&
    allPassed &&
    recall >= thresholds.minRecall &&
    fpr <= thresholds.maxFpr;

  return { engine, tp, fp, tn, fn, unknown, precision, recall, fpr, p95Ms, passed };
}

function loadCorpus<T>(filePath: string): T[] {
  const raw = JSON.parse(fs.readFileSync(filePath, 'utf8')) as { cases?: T[] };
  return Array.isArray(raw.cases) ? raw.cases : [];
}

async function runEmlCorpus(projectRoot: string): Promise<BenchmarkCaseOutcome[]> {
  const corpusPath = path.join(projectRoot, 'backend', 'tests', 'lab', 'eml-corpus.json');
  const cases = loadCorpus<EmlCorpusCase>(corpusPath);
  const memDb = new DefenderDatabase(':memory:');
  const analyzeEml = createEmlAnalyzer(memDb);
  const outcomes: BenchmarkCaseOutcome[] = [];

  try {
    for (const item of cases) {
      const t0 = performance.now();
      const rawEml = item.emlLines.join('\r\n');
      const encoded = Buffer.from(rawEml, 'utf8').toString('base64');
      const result = await analyzeEml(encoded);
      const durationMs = Number((performance.now() - t0).toFixed(3));

      let actual: 'positive' | 'negative' | 'unknown';
      let detail: string | undefined;

      if (!result) {
        actual = 'unknown';
        detail = 'invalid_eml';
      } else {
        actual = result.score >= 35 ? 'positive' : 'negative';
        detail = `score=${result.score} verdict=${result.verdict}`;
      }

      let rulesOk = true;
      if (result && item.expectedRuleIds?.length) {
        const foundIds = new Set(result.findings.map((f) => f.id));
        const missing = item.expectedRuleIds.filter((r) => !foundIds.has(r));
        if (missing.length > 0) {
          rulesOk = false;
          detail = `${detail ?? ''} missing_rules=[${missing.join(',')}]`.trim();
        }
      }

      outcomes.push({
        id: item.id,
        engine: 'eml',
        ...(item.mitre ? { mitre: item.mitre } : {}),
        expected: item.expected,
        actual,
        passed: actual === item.expected && rulesOk,
        durationMs,
        detail,
      });
    }
  } finally {
    memDb.close();
  }

  return outcomes;
}

async function runYaraCorpus(projectRoot: string, pythonBin: string): Promise<BenchmarkCaseOutcome[]> {
  const corpusPath = path.join(projectRoot, 'backend', 'tests', 'lab', 'yara-corpus.json');
  const cases = loadCorpus<YaraCorpusCase>(corpusPath);
  const pyDir = path.join(projectRoot, 'backend', 'src', 'detection', 'python');
  const scriptPath = path.join(pyDir, 'yara_scanner.py');
  const env = buildPythonEnv(projectRoot);

  const jsonlLines = cases.map((item) => {
    const assembled = item.payloadParts.join('');
    const prefixBuf = item.payloadHexPrefix ? Buffer.from(item.payloadHexPrefix, 'hex') : Buffer.alloc(0);
    const bodyBuf = assembled.length > 0 ? Buffer.from(assembled, 'utf8') : Buffer.alloc(0);
    const combined = Buffer.concat([prefixBuf, bodyBuf]);
    const dataBase64 = combined.length > 0 ? combined.toString('base64') : '';
    return JSON.stringify({ id: item.id, dataBase64 });
  });

  const batchResp = (await runPythonJson(
    pythonBin,
    [scriptPath, '--batch'],
    pyDir,
    env,
    jsonlLines.join('\n') + '\n',
    20_000,
  )) as {
    status?: string;
    reason?: string;
    results?: Array<{
      id: string;
      status: 'match' | 'no_match' | 'unknown';
      matches?: Array<{ rule: string }>;
      durationMs?: number;
      reason?: string;
    }>;
  };

  const byId = new Map((batchResp.results ?? []).map((r) => [r.id, r]));
  const outcomes: BenchmarkCaseOutcome[] = [];

  for (const item of cases) {
    const res = byId.get(item.id);
    if (!res) {
      outcomes.push({
        id: item.id,
        engine: 'yara',
        ...(item.mitre ? { mitre: item.mitre } : {}),
        expected: item.expected,
        actual: 'unknown',
        passed: false,
        durationMs: 0,
        detail: batchResp.reason ?? 'missing_batch_result',
      });
      continue;
    }

    const actual: 'positive' | 'negative' | 'unknown' =
      res.status === 'match' ? 'positive' : res.status === 'no_match' ? 'negative' : 'unknown';

    let rulesOk = true;
    const matchedNames = (res.matches ?? []).map((m) => m.rule);
    let detail = res.reason ? `reason=${res.reason}` : `matches=[${matchedNames.join(',')}]`;

    if (item.expectedRuleIds?.length) {
      const found = new Set(matchedNames);
      const missing = item.expectedRuleIds.filter((r) => !found.has(r));
      if (missing.length > 0) {
        rulesOk = false;
        detail = `${detail} missing_rules=[${missing.join(',')}]`;
      }
    }

    outcomes.push({
      id: item.id,
      engine: 'yara',
      ...(item.mitre ? { mitre: item.mitre } : {}),
      expected: item.expected,
      actual,
      passed: actual === item.expected && rulesOk,
      durationMs: Number((res.durationMs ?? 0).toFixed(3)),
      detail,
    });
  }

  return outcomes;
}

async function runSigmaCorpus(projectRoot: string, pythonBin: string): Promise<BenchmarkCaseOutcome[]> {
  const corpusPath = path.join(projectRoot, 'backend', 'tests', 'lab', 'sigma-corpus.json');
  const cases = loadCorpus<SigmaCorpusCase>(corpusPath);
  const pyDir = path.join(projectRoot, 'backend', 'src', 'detection', 'python');
  const env = buildPythonEnv(projectRoot);

  const batchResp = (await runPythonJson(
    pythonBin,
    ['-c', PY_SIGMA_BATCH_SCRIPT],
    pyDir,
    env,
    JSON.stringify(cases.map((c) => ({ id: c.id, event: c.event }))),
    20_000,
  )) as {
    results?: Array<{
      id: string;
      status: 'match' | 'no_match' | 'unknown';
      reason?: string;
      ruleIds?: string[];
      durationMs?: number;
    }>;
  };

  const byId = new Map((batchResp.results ?? []).map((r) => [r.id, r]));
  const outcomes: BenchmarkCaseOutcome[] = [];

  for (const item of cases) {
    const res = byId.get(item.id);
    if (!res) {
      outcomes.push({
        id: item.id,
        engine: 'sigma',
        ...(item.mitre ? { mitre: item.mitre } : {}),
        expected: item.expected,
        actual: 'unknown',
        passed: false,
        durationMs: 0,
        detail: 'missing_sigma_result',
      });
      continue;
    }

    const actual: 'positive' | 'negative' | 'unknown' =
      res.status === 'match' ? 'positive' : res.status === 'no_match' ? 'negative' : 'unknown';

    outcomes.push({
      id: item.id,
      engine: 'sigma',
      ...(item.mitre ? { mitre: item.mitre } : {}),
      expected: item.expected,
      actual,
      passed: actual === item.expected,
      durationMs: Number((res.durationMs ?? 0).toFixed(3)),
      detail: res.reason ? `reason=${res.reason}` : undefined,
    });
  }

  return outcomes;
}

export async function runPurpleBenchmark(options: PurpleBenchmarkOptions): Promise<BenchmarkReport> {
  const { projectRoot, db, persist = true, pythonBin = 'python' } = options;
  const thresholds = {
    minRecall: options.thresholds?.minRecall ?? DEFAULT_MIN_RECALL,
    maxFpr: options.thresholds?.maxFpr ?? DEFAULT_MAX_FPR,
  };

  const [emlOutcomes, yaraOutcomes, sigmaOutcomes] = await Promise.all([
    runEmlCorpus(projectRoot),
    runYaraCorpus(projectRoot, pythonBin),
    runSigmaCorpus(projectRoot, pythonBin),
  ]);

  const engines: EngineBenchmarkMetrics[] = [
    aggregateMetrics('eml', emlOutcomes, thresholds),
    aggregateMetrics('yara', yaraOutcomes, thresholds),
    aggregateMetrics('sigma', sigmaOutcomes, thresholds),
  ];

  const allOutcomes = [...emlOutcomes, ...yaraOutcomes, ...sigmaOutcomes];
  const failures = allOutcomes.filter((o) => !o.passed);
  const passed = engines.every((e) => e.passed) && failures.length === 0;

  const report: BenchmarkReport = {
    id: randomUUID(),
    createdAt: new Date().toISOString(),
    passed,
    totalCases: allOutcomes.length,
    thresholds,
    engines,
    failures,
  };

  if (persist && db) {
    db.saveBenchmarkRun(report);
    db.recordAudit(
      'local',
      'detection.benchmark',
      passed ? 'ok' : 'error',
      `cases=${report.totalCases} passed=${passed} failures=${failures.length}`,
    );
  }

  return report;
}

async function runCli() {
  const args = new Set(process.argv.slice(2));
  const noPersist = args.has('--no-persist');
  const jsonOnly = args.has('--json');
  const __filename = fileURLToPath(import.meta.url);
  const projectRoot = path.resolve(path.dirname(__filename), '..', '..', '..');

  let db: DefenderDatabase | undefined;
  if (!noPersist) {
    db = new DefenderDatabase(path.join(projectRoot, 'data', 'cortana-defender.sqlite'));
  }

  try {
    const report = await runPurpleBenchmark({ projectRoot, db, persist: !noPersist });
    if (jsonOnly) {
      process.stdout.write(JSON.stringify(report, null, 2) + '\n');
    } else {
      console.log(`=== Cortana Defender · Purple Lab Benchmark (${report.passed ? 'PASS' : 'FAIL'}) ===`);
      console.log(`Casos totales: ${report.totalCases} | Umbrales: Recall >= ${report.thresholds.minRecall}, FPR <= ${report.thresholds.maxFpr}`);
      for (const e of report.engines) {
        console.log(
          `  [${e.engine.toUpperCase().padEnd(5)}] TP=${e.tp} FP=${e.fp} TN=${e.tn} FN=${e.fn} UNK=${e.unknown} | ` +
            `Prec=${(e.precision * 100).toFixed(1)}% Rec=${(e.recall * 100).toFixed(1)}% FPR=${(e.fpr * 100).toFixed(1)}% | ` +
            `p95=${e.p95Ms}ms | ${e.passed ? 'PASS' : 'FAIL'}`,
        );
      }
      if (report.failures.length > 0) {
        console.log('Fallos:');
        for (const f of report.failures) {
          console.log(`  - ${f.engine}/${f.id}: esperado=${f.expected}, actual=${f.actual} (${f.detail ?? ''})`);
        }
      }
    }
    process.exitCode = report.passed ? 0 : 1;
  } finally {
    db?.close();
  }
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isDirectRun) {
  runCli().catch((err) => {
    console.error(err instanceof Error ? err.message : String(err));
    process.exitCode = 1;
  });
}
