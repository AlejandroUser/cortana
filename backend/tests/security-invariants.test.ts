import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { createDefenderApp } from '../src/server.js';
import { resolvePythonExecutable } from '../src/detection/python-bin.js';

const projectRoot = path.resolve(process.cwd(), '..');

async function req(
  app: ReturnType<typeof createDefenderApp>['app'],
  urlPath: string,
  init: RequestInit = {},
) {
  const headers = new Headers(init.headers);
  if (!headers.has('host')) headers.set('host', '127.0.0.1:4317');
  return app.request(`http://127.0.0.1:4317${urlPath}`, { ...init, headers });
}

test('Lab Seguridad 1 · Zero-Trust Host, Origin y Auth Token', async () => {
  const { app, token, close } = createDefenderApp({ projectRoot, dbPath: ':memory:', expectedPort: 4317 });
  try {
    // Host externo y puerto no enlazado -> 403
    assert.equal((await req(app, '/api/health', { headers: { host: 'attacker.invalid:4317' } })).status, 403);
    assert.equal((await req(app, '/api/health', { headers: { host: '127.0.0.1:8080' } })).status, 403);

    // Cross-origin -> 403
    const crossOrigin = await req(app, '/api/alerts', {
      headers: { origin: 'https://evil.invalid', 'x-cortana-token': token },
    });
    assert.equal(crossOrigin.status, 403);

    // Sin token o token inválido -> 403
    assert.equal((await req(app, '/api/alerts')).status, 403);
    assert.equal((await req(app, '/api/alerts', { headers: { 'x-cortana-token': 'bad-token' } })).status, 403);
  } finally {
    close();
  }
});

test('Lab Seguridad 2 · Contención de rutas estáticas (anti path-traversal)', async () => {
  const { app, close } = createDefenderApp({ projectRoot, dbPath: ':memory:', expectedPort: 4317 });
  try {
    for (const probe of ['/..%2fpackage.json', '/../../backend/package.json', '/..\\..\\backend\\package.json']) {
      const res = await req(app, probe);
      const body = await res.text();
      assert.doesNotMatch(body, /cortana-defender-backend/, `No debe exponer archivos fuera de dist: ${probe}`);
    }
  } finally {
    close();
  }
});

test('Lab Seguridad 3 · Barrera Anti-SSRF (IPv4 privadas, IPv6/hex, sufijos internos)', async () => {
  const { app, token, close } = createDefenderApp({
    projectRoot,
    dbPath: ':memory:',
    expectedPort: 4317,
    tiConfigOverride: { virustotalApiKey: 'test-key', abuseipdbApiKey: 'test-key' },
  });
  try {
    const blockedIps = ['127.0.0.1', '10.0.0.1', '169.254.169.254', '192.168.1.1', '::1', '0:0:0:0:0:0:0:1', '::ffff:7f00:1', 'fe80::1', 'fc00::1'];
    for (const ip of blockedIps) {
      const res = await req(app, '/api/intel/lookup', {
        method: 'POST',
        headers: { 'x-cortana-token': token, 'content-type': 'application/json' },
        body: JSON.stringify({ ioc: ip, type: 'ip', confirmed: true }),
      });
      assert.equal(res.status, 400, `IP interna debe bloquearse: ${ip}`);
    }

    const blockedDomains = ['router.lan', 'host.local', 'pc.tail1234.ts.net', 'app.localhost', 'nas.home.arpa', 'intranet.corp'];
    for (const dom of blockedDomains) {
      const res = await req(app, '/api/intel/lookup', {
        method: 'POST',
        headers: { 'x-cortana-token': token, 'content-type': 'application/json' },
        body: JSON.stringify({ ioc: dom, type: 'domain', confirmed: true }),
      });
      assert.equal(res.status, 400, `Dominio interno debe bloquearse: ${dom}`);
    }
  } finally {
    close();
  }
});

test('Lab Seguridad 4 · Guardas inviolables en Allowlist, Mute y case-insensitivity', async () => {
  const { app, token, db, close } = createDefenderApp({ projectRoot, dbPath: ':memory:', expectedPort: 4317 });
  try {
    // 1. Allowlist bloquea defender_health y UUIDs críticos incluso en MAYÚSCULAS
    const upperUuid = await req(app, '/api/allowlist', {
      method: 'POST',
      headers: { 'x-cortana-token': token, 'content-type': 'application/json' },
      body: JSON.stringify({
        confirmed: true,
        source: 'sigma_events',
        matchField: 'ruleId',
        pattern: '7A4C1E10-9A11-4F4E-9B11-156200100002',
        reason: 'Intento de suprimir regla 5001 en mayúsculas',
      }),
    });
    assert.equal(upperUuid.status, 400);

    const logReset = await req(app, '/api/allowlist', {
      method: 'POST',
      headers: { 'x-cortana-token': token, 'content-type': 'application/json' },
      body: JSON.stringify({
        confirmed: true,
        source: 'sigma_events',
        matchField: 'ruleId',
        pattern: 'event_log_cleared_or_reset',
        reason: 'Intento de suprimir anti-forense',
      }),
    });
    assert.equal(logReset.status, 400);

    // 2. Mute bloqueado (400) para alertas inviolables (defender_health)
    const { alert } = db.upsertAlert({
      id: 'crit-def-1',
      fingerprint: 'fp-crit-def-1',
      severity: 'critical',
      source: 'defender_health',
      title: 'Defender desactivado',
      summary: 'realtime=false',
      provenance: { kind: 'realtime_disabled' },
      seenAt: new Date().toISOString(),
    });
    const muteRes = await req(app, `/api/alerts/${alert.id}/mute`, {
      method: 'POST',
      headers: { 'x-cortana-token': token, 'content-type': 'application/json' },
      body: '{}',
    });
    assert.equal(muteRes.status, 400);
  } finally {
    close();
  }
});

test('Lab Seguridad 5 · Inmutabilidad audit_log (UPDATE/DELETE bloqueados)', () => {
  const { db, close } = createDefenderApp({ projectRoot, dbPath: ':memory:', expectedPort: 4317 });
  try {
    db.recordAudit('local', 'lab.audit_check', 'ok', 'immutable-row');
    assert.throws(() => db.db.exec("UPDATE audit_log SET detail = 'tampered'"), /append-only/);
    assert.throws(() => db.db.exec('DELETE FROM audit_log'), /append-only/);
  } finally {
    close();
  }
});

test('Lab Seguridad 6 · Neutralización Markdown y Defanging en Exportación Forense', async () => {
  const { app, token, db, close } = createDefenderApp({ projectRoot, dbPath: ':memory:', expectedPort: 4317 });
  try {
    const { alert } = db.upsertAlert({
      id: 'exp-sec-1',
      fingerprint: 'fp-exp-sec-1',
      severity: 'high',
      source: 'downloads_yara',
      title: 'Descarga desde https://evil-host.invalid/payload.exe',
      summary: 'Enlace https://198.51.100.77/drop.ps1 y dominio bad-site.invalid',
      provenance: {
        filename: 'test~~~~\n```md\n[click](https://phish.invalid)\n```',
        url: 'https://phish.invalid/login',
      },
      seenAt: new Date().toISOString(),
    });

    const mdRes = await req(app, `/api/alerts/${alert.id}/export?format=md`, {
      headers: { 'x-cortana-token': token },
    });
    assert.equal(mdRes.status, 200);
    const md = await mdRes.text();
    assert.doesNotMatch(md, /https:\/\//i);
    assert.doesNotMatch(md, /phish\.invalid/i);
    assert.match(md, /phish\[\.\]invalid/i);

    const jsonRes = await req(app, `/api/alerts/${alert.id}/export?format=json`, {
      headers: { 'x-cortana-token': token },
    });
    const jsonText = await jsonRes.text();
    assert.doesNotMatch(jsonText, /https:\/\//i);
    assert.match(jsonText, /evil-host\[\.\]invalid/i);
  } finally {
    close();
  }
});

test('Lab Seguridad 7 · Aislamiento de DownloadsWatcher (>2MiB omitido y sin bloqueo)', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cortana-sec-dl-'));
  try {
    // Archivo > 2 MiB con extensión vigilada -> debe omitirse sin agotar RAM
    fs.writeFileSync(path.join(tmpDir, 'oversized.ps1'), Buffer.alloc(2 * 1024 * 1024 + 64, 0x41));
    const { app, token, close } = createDefenderApp({
      projectRoot,
      dbPath: ':memory:',
      expectedPort: 4317,
      downloadsDirOverride: tmpDir,
    });
    try {
      const res = await req(app, '/api/detection/downloads/scan-now', {
        method: 'POST',
        headers: { 'x-cortana-token': token, 'content-type': 'application/json' },
        body: '{}',
      });
      assert.equal(res.status, 200);
      const data = (await res.json()) as { oversizedSkipped: number; newScanned: number };
      assert.equal(data.oversizedSkipped, 1);
      assert.equal(data.newScanned, 0);
    } finally {
      close();
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Lab Seguridad 8 · Confirmación obligatoria (confirmed:true) y resolución segura de Python', async () => {
  const { app, token, close } = createDefenderApp({ projectRoot, dbPath: ':memory:', expectedPort: 4317 });
  try {
    for (const ep of ['/api/telemetry/scan', '/api/telemetry/baseline', '/api/alerts/bulk-ack']) {
      const r = await req(app, ep, {
        method: 'POST',
        headers: { 'x-cortana-token': token, 'content-type': 'application/json' },
        body: JSON.stringify({ confirmed: false }),
      });
      assert.equal(r.status, 400, `Endpoint debe exigir confirmed:true: ${ep}`);
    }

    const py = resolvePythonExecutable();
    assert.ok(path.isAbsolute(py), `Python debe resolverse con ruta absoluta: ${py}`);
    assert.notEqual(path.dirname(py).toLowerCase(), path.resolve(process.cwd()).toLowerCase(), 'No debe resolver Python desde CWD');
  } finally {
    close();
  }
});
