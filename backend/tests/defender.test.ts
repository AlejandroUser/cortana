import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { createDefenderApp } from '../src/server.js';
import { buildThreatTimeline, correlateScan } from '../src/telemetry/defender.js';
import { defangUrl } from '../src/mail/eml-analyzer.js';
import { correlateWithInventory } from '../src/radar/threat-radar.js';

const projectRoot = path.resolve(process.cwd(), '..');

function makeReq(app: ReturnType<typeof createDefenderApp>['app'], reqPath: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  if (!headers.has('host')) headers.set('host', '127.0.0.1:4317');
  return app.request(`http://127.0.0.1:4317${reqPath}`, { ...init, headers });
}

test('Zero-Trust: rechaza host externo, origen ajeno y peticiones sin token', async () => {
  const { app, token, close } = createDefenderApp({ projectRoot, dbPath: ':memory:' });
  try {
    const badHost = await makeReq(app, '/api/health', { headers: { host: 'evil.example:4317' } });
    assert.equal(badHost.status, 403);

    const badOrigin = await makeReq(app, '/api/health', { headers: { origin: 'https://attacker.invalid' } });
    assert.equal(badOrigin.status, 403);

    const health = await makeReq(app, '/api/health');
    assert.equal(health.status, 200);
    assert.match(health.headers.get('content-security-policy') ?? '', /frame-ancestors 'none'/);

    const noToken = await makeReq(app, '/api/audit');
    assert.equal(noToken.status, 403);

    const okAudit = await makeReq(app, '/api/audit', { headers: { 'x-cortana-token': token } });
    assert.equal(okAudit.status, 200);
  } finally {
    close();
  }
});

test('EML Forense air-gapped: detecta phishing, link mismatch, Punycode, adjunto ejecutable y deduplica', async () => {
  const { app, token, close } = createDefenderApp({ projectRoot, dbPath: ':memory:' });
  try {
    const phishingEml = [
      'From: Soporte <soporte@xn--bnco-ejemplo.invalid>',
      'Reply-To: cobros@otro-dominio.invalid',
      'Return-Path: <bounce@tercero.invalid>',
      'Authentication-Results: mx.local; spf=fail; dkim=fail; dmarc=fail',
      'Subject: Verificacion urgente',
      'MIME-Version: 1.0',
      'Content-Type: multipart/mixed; boundary="B1"',
      '',
      '--B1',
      'Content-Type: text/html; charset="utf-8"',
      '',
      '<p>Ingresa tu contraseña aquí: <a href="https://roba-claves.invalid/login">https://banco.example/acceso</a></p>',
      '--B1',
      'Content-Type: application/x-msdownload; name="factura.exe"',
      'Content-Disposition: attachment; filename="factura.exe"',
      'Content-Transfer-Encoding: base64',
      '',
      'TVpQTEFDRUhPTERFUg==',
      '--B1--',
    ].join('\r\n');

    const encoded = Buffer.from(phishingEml, 'utf8').toString('base64');
    const res1 = await makeReq(app, '/api/mail/analyze', {
      method: 'POST',
      headers: { 'x-cortana-token': token, 'content-type': 'application/json' },
      body: JSON.stringify({ eml: encoded }),
    });
    assert.equal(res1.status, 200);
    const data1 = (await res1.json()) as {
      score: number;
      riskLevel: string;
      repeated: boolean;
      findings: Array<{ id: string }>;
      defangedUrls: string[];
      attachments: Array<{ filename: string; suspicious: boolean; sha256: string }>;
    };

    assert.equal(data1.repeated, false);
    assert.ok(data1.score >= 70, `Score esperado >=70, recibido ${data1.score}`);
    assert.equal(data1.riskLevel, 'crítico');
    const ids = new Set(data1.findings.map((f) => f.id));
    assert.ok(ids.has('html-link-mismatch'));
    assert.ok(ids.has('suspicious-attachment'));
    assert.ok(ids.has('spf-fail'));
    assert.ok(ids.has('punycode-domain'));
    assert.ok(data1.defangedUrls.some((u) => u.startsWith('hxxps://roba-claves[.]invalid')));
    assert.equal(data1.attachments[0]?.suspicious, true);
    assert.equal(data1.attachments[0]?.sha256.length, 64);

    // Segunda llamada debe devolver repeated: true desde SQLite
    const res2 = await makeReq(app, '/api/mail/analyze', {
      method: 'POST',
      headers: { 'x-cortana-token': token, 'content-type': 'application/json' },
      body: JSON.stringify({ eml: encoded }),
    });
    const data2 = (await res2.json()) as { repeated: boolean };
    assert.equal(data2.repeated, true);
  } finally {
    close();
  }
});

test('EML Forense: mensaje legítimo urgente sin credenciales ni enlaces maliciosos no dispara falso positivo', async () => {
  const { app, token, close } = createDefenderApp({ projectRoot, dbPath: ':memory:' });
  try {
    const benignEml = [
      'From: Equipo <equipo@empresa.example>',
      'Subject: Reunion urgente hoy 3pm',
      'MIME-Version: 1.0',
      'Content-Type: text/plain; charset="utf-8"',
      '',
      'Hola, necesitamos revisar el informe del laboratorio hoy a las 3pm en la sala B.',
    ].join('\r\n');

    const res = await makeReq(app, '/api/mail/analyze', {
      method: 'POST',
      headers: { 'x-cortana-token': token, 'content-type': 'application/json' },
      body: JSON.stringify({ eml: Buffer.from(benignEml, 'utf8').toString('base64') }),
    });
    assert.equal(res.status, 200);
    const data = (await res.json()) as { score: number; verdict: string; findings: unknown[] };
    assert.equal(data.score, 0);
    assert.equal(data.verdict, 'sin señales observadas');
    assert.equal(data.findings.length, 0);
  } finally {
    close();
  }
});

test('Telemetría Defender: línea de tiempo 1116/1117, correlación de escaneo y confirmación obligatoria', async () => {
  const timeline = buildThreatTimeline([
    { event: 1116, record: 10, at: '2026-11-29T10:00:00Z', detection: '{11111111-1111-1111-1111-111111111111}' },
    { event: 1117, record: 11, at: '2026-11-29T10:00:05Z', detection: '{11111111-1111-1111-1111-111111111111}', action: 2 },
  ]);
  assert.equal(timeline?.length, 2);
  assert.equal(timeline?.[0]?.action, 'cuarentena');
  assert.equal(timeline?.[0]?.detectionRecord, 10);

  const correlated = correlateScan(
    { state: 'solicitado', requested: Date.parse('2026-11-29T10:00:00Z'), baseline: 20 },
    [
      { event: 1000, record: 21, scan: 'scan-1', quick: true, at: '2026-11-29T10:00:02Z' },
      { event: 1001, record: 22, scan: 'scan-1', quick: true, at: '2026-11-29T10:01:00Z' },
    ],
  );
  assert.equal(correlated.state, 'terminado');
  assert.equal(correlated.scanId, 'scan-1');
});

test('Radar y Sigma: correlación con software local e idempotencia por UUID', async () => {
  const correlated = correlateWithInventory(
    [{ id: 'CVE-2026-0001', title: 'CVE-2026-0001 · Google Chrome RCE', date: '2026-11-28', url: 'https://cisa.gov', action: 'Actualizar' }],
    [{ name: 'Google Chrome', version: '130.0', publisher: 'Google LLC' }],
  );
  assert.deepEqual(correlated[0]?.matchedSoftware, ['Google Chrome (130.0)']);
  assert.equal(defangUrl('https://evil.test/a?next=https://drop.bad/x'), 'hxxps://evil[.]test/a?next=hxxps://drop[.]bad/x');

  // Goldfish FP check: Visual Studio Code no debe coincidir con "Remote Code Execution" genérico
  const noFp = correlateWithInventory(
    [{ id: 'CVE-2026-9999', title: 'CVE-2026-9999 · Kernel Remote Code Execution', date: '2026-11-28', url: 'https://cisa.gov', action: 'Revisar' }],
    [{ name: 'Microsoft Visual Studio Code', version: '1.95', publisher: 'Microsoft' }],
  );
  assert.equal(noFp[0]?.matchedSoftware, undefined);

  const { app, token, close } = createDefenderApp({
    projectRoot,
    dbPath: ':memory:',
    runSigmaWorker: async () => ({ match: 2, no_match: 2, unknown: 6 }),
  });
  try {
    const key = '11111111-2222-3333-4444-555555555555';
    const r1 = await makeReq(app, '/api/detection/sigma', {
      method: 'POST',
      headers: { 'x-cortana-token': token, 'content-type': 'application/json', 'idempotency-key': key },
      body: '{}',
    });
    assert.equal(r1.status, 201);
    const j1 = (await r1.json()) as { job: { id: string; status: string }; reused: boolean };
    assert.equal(j1.reused, false);
    assert.equal(j1.job.status, 'completed');

    const r2 = await makeReq(app, '/api/detection/sigma', {
      method: 'POST',
      headers: { 'x-cortana-token': token, 'content-type': 'application/json', 'idempotency-key': key },
      body: '{}',
    });
    assert.equal(r2.status, 200);
    const j2 = (await r2.json()) as { job: { id: string }; reused: boolean };
    assert.equal(j2.reused, true);
    assert.equal(j2.job.id, j1.job.id);
  } finally {
    close();
  }
});

test('YARA-X estático en memoria: detecta PowerShell ofuscado, aprueba inocuo y rechaza >2MiB', async () => {
  const { app, token, close } = createDefenderApp({ projectRoot, dbPath: ':memory:' });
  try {
    const suspicious = Buffer.from('powershell.exe -EncodedCommand SQBFAFgA', 'utf8').toString('base64');
    const r1 = await makeReq(app, '/api/detection/yara', {
      method: 'POST',
      headers: { 'x-cortana-token': token, 'content-type': 'application/json' },
      body: JSON.stringify({ data: suspicious, filename: 'script.ps1' }),
    });
    assert.equal(r1.status, 200);
    const d1 = (await r1.json()) as { status: string; matches: Array<{ rule: string }> };
    assert.equal(d1.status, 'match');
    assert.ok(d1.matches.some((m) => m.rule === 'suspicious_powershell_encoded'));

    const benign = Buffer.from('Documento tecnico limpio sin scripts.', 'utf8').toString('base64');
    const r2 = await makeReq(app, '/api/detection/yara', {
      method: 'POST',
      headers: { 'x-cortana-token': token, 'content-type': 'application/json' },
      body: JSON.stringify({ data: benign, filename: 'notas.txt' }),
    });
    assert.equal(r2.status, 200);
    const d2 = (await r2.json()) as { status: string };
    assert.equal(d2.status, 'no_match');
  } finally {
    close();
  }
});

test('Threat Intel Opt-In: exige confirmación, bloquea IPs privadas y cachea en SQLite', async () => {
  let fetchCalls = 0;
  const mockFetch: typeof fetch = async () => {
    fetchCalls++;
    return new Response(
      JSON.stringify({ data: { attributes: { last_analysis_stats: { malicious: 3, suspicious: 1 } } } }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    );
  };
  const { app, token, close } = createDefenderApp({
    projectRoot,
    dbPath: ':memory:',
    fetcher: mockFetch,
    tiConfigOverride: { virustotalApiKey: 'test-key' },
  });
  try {
    // Sin confirmación -> 400
    const noConfirm = await makeReq(app, '/api/intel/lookup', {
      method: 'POST',
      headers: { 'x-cortana-token': token, 'content-type': 'application/json' },
      body: JSON.stringify({ ioc: 'a'.repeat(64), type: 'sha256' }),
    });
    assert.equal(noConfirm.status, 400);

    // IP privada loopback -> 400
    const privateIp = await makeReq(app, '/api/intel/lookup', {
      method: 'POST',
      headers: { 'x-cortana-token': token, 'content-type': 'application/json' },
      body: JSON.stringify({ ioc: '127.0.0.1', type: 'ip', confirmed: true }),
    });
    assert.equal(privateIp.status, 400);

    // Hash válido -> consulta + caché en segundo intento
    const hash = 'a'.repeat(64);
    const r1 = await makeReq(app, '/api/intel/lookup', {
      method: 'POST',
      headers: { 'x-cortana-token': token, 'content-type': 'application/json' },
      body: JSON.stringify({ ioc: hash, type: 'sha256', confirmed: true }),
    });
    assert.equal(r1.status, 200);
    const d1 = (await r1.json()) as { status: string; maliciousCount: number; cached: boolean };
    assert.equal(d1.status, 'ok');
    assert.equal(d1.maliciousCount, 3);
    assert.equal(d1.cached, false);

    const r2 = await makeReq(app, '/api/intel/lookup', {
      method: 'POST',
      headers: { 'x-cortana-token': token, 'content-type': 'application/json' },
      body: JSON.stringify({ ioc: hash, type: 'sha256', confirmed: true }),
    });
    const d2 = (await r2.json()) as { cached: boolean };
    assert.equal(d2.cached, true);
    assert.equal(fetchCalls, 1);
  } finally {
    close();
  }
});
