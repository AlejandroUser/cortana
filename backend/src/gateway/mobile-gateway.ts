import http from 'node:http';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import { DatabaseSync } from 'node:sqlite';

export interface MobileGatewayOptions {
  hostname: string;
  login: string;
  code: string;
  upstream?: string;
  now?: () => number;
  sessionMs?: number;
  codeMs?: number;
  deviceFile?: string;
  onOtpRedeemed?: () => void;
}

interface ActiveSession {
  until: number;
  active: Set<AbortController>;
}

export function createMobileGateway(options: MobileGatewayOptions): http.Server {
  const {
    hostname,
    login,
    code,
    upstream = 'http://127.0.0.1:4317',
    now = Date.now,
    sessionMs = 8 * 60 * 60 * 1000,
    codeMs = 10 * 60 * 1000,
    deviceFile,
  } = options;

  if (!/^[a-z0-9-]+\.[a-z0-9-]+\.ts\.net$/.test(hostname || '') || !login || !code || code.length < 24) {
    throw new Error('Configuración móvil incompleta.');
  }
  const base = new URL(upstream);
  if (base.hostname !== '127.0.0.1' || base.protocol !== 'http:' || base.pathname !== '/') {
    throw new Error('Destino móvil debe ser loopback (http://127.0.0.1:<port>/).');
  }

  const origin = `https://${hostname}`;
  const sessions = new Map<string, ActiveSession>();
  let used = false;
  let attempts = 0;
  const deadline = now() + codeMs;

  const db = deviceFile ? new DatabaseSync(deviceFile) : null;
  db?.exec('PRAGMA secure_delete = ON; PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000; CREATE TABLE IF NOT EXISTS devices (id TEXT PRIMARY KEY, expires INTEGER NOT NULL)');

  const hashDevice = (id: string) =>
    createHash('sha256').update(JSON.stringify([hostname, login, id])).digest('hex');

  function revoke(id: string): void {
    db?.prepare('DELETE FROM devices WHERE id = ?').run(hashDevice(id));
    const s = sessions.get(id);
    if (s) {
      for (const controller of s.active) controller.abort();
    }
    sessions.delete(id);
  }

  const sweep = setInterval(() => {
    for (const [id, s] of sessions) {
      if (s.until <= now()) revoke(id);
    }
  }, 1000);
  sweep.unref();

  const server = http.createServer(async (req, res) => {
    const send = (status: number, type: string, body: string) => {
      res.writeHead(status, { 'Content-Type': type });
      res.end(body);
    };

    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'same-origin');
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
    );

    try {
      const remote = req.socket.remoteAddress ?? '';
      if (
        !['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(remote) ||
        req.headers.host !== hostname ||
        req.headers['x-forwarded-proto'] !== 'https' ||
        req.headers['tailscale-user-login'] !== login
      ) {
        return send(403, 'text/plain; charset=utf-8', 'Dispositivo o identidad Tailscale no autorizados.');
      }

      if (req.headers.origin && req.headers.origin !== origin) {
        return send(403, 'text/plain', 'Origen no permitido.');
      }
      if (!['GET', 'HEAD'].includes(req.method ?? '') && req.headers.origin !== origin) {
        return send(403, 'text/plain', 'Confirma la acción desde Cortana Defender.');
      }

      const url = new URL(req.url ?? '/', origin);

      const readBody = async (limit: number): Promise<Buffer | null> => {
        let bytes = 0;
        const chunks: Buffer[] = [];
        for await (const chunk of req) {
          const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
          bytes += buf.length;
          if (bytes > limit) return null;
          chunks.push(buf);
        }
        return Buffer.concat(chunks);
      };

      if (url.pathname === '/mobile/login' && req.method === 'POST') {
        const body = await readBody(4096);
        if (body === null) return send(413, 'text/plain', 'Petición demasiado grande.');
        if (used || now() >= deadline) {
          return send(403, 'text/plain; charset=utf-8', 'El código venció o ya se utilizó.');
        }
        if (attempts >= 5) {
          return send(429, 'text/plain; charset=utf-8', 'Demasiados intentos. Genera otro código en el PC.');
        }
        attempts++;
        const entered = new URLSearchParams(body.toString()).get('code') ?? '';
        const a = Buffer.from(entered);
        const b = Buffer.from(code);
        if (a.length !== b.length || !timingSafeEqual(a, b)) {
          return send(403, 'text/plain; charset=utf-8', 'Código incorrecto.');
        }
        const id = randomBytes(32).toString('hex');
        const until = now() + sessionMs;
        db?.prepare('DELETE FROM devices WHERE expires <= ?').run(now());
        db?.prepare('INSERT INTO devices VALUES (?, ?)').run(hashDevice(id), until);
        used = true;
        sessions.set(id, { until, active: new Set() });
        res.setHeader(
          'Set-Cookie',
          `__Host-cortana-mobile=${id}; Secure; HttpOnly; SameSite=Strict; Path=/; Max-Age=${Math.floor(sessionMs / 1000)}`,
        );
        try {
          options.onOtpRedeemed?.();
        } catch {
          /* ignore */
        }
        res.writeHead(303, { Location: '/' });
        return res.end();
      }

      const cookieId = (req.headers.cookie ?? '')
        .split(';')
        .map((s) => s.trim())
        .find((s) => s.startsWith('__Host-cortana-mobile='))
        ?.slice(22);

      let session = cookieId ? sessions.get(cookieId) : undefined;
      if (!session && db && cookieId && /^[a-f0-9]{64}$/.test(cookieId)) {
        const stored = db.prepare('SELECT expires FROM devices WHERE id = ?').get(hashDevice(cookieId)) as
          | { expires: number }
          | undefined;
        if (stored && stored.expires > now()) {
          session = { until: stored.expires, active: new Set() };
          sessions.set(cookieId, session);
        }
      }

      if (!cookieId || !session || session.until <= now()) {
        if (cookieId && session) revoke(cookieId);
        if (req.method === 'GET' && url.pathname === '/') {
          return send(
            200,
            'text/html; charset=utf-8',
            '<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Cortana Defender Móvil</title></head><body><main><h1>Cortana Defender · Acceso Privado</h1><form method="post" action="/mobile/login"><label for="code">Código temporal</label><input id="code" name="code" type="password" autocomplete="one-time-code" required maxlength="64"><button type="submit">Entrar</button></form></main></body></html>',
          );
        }
        return send(401, 'text/plain; charset=utf-8', 'Sesión cerrada o vencida.');
      }

      if (url.pathname === '/mobile/logout' && req.method === 'POST') {
        revoke(cookieId);
        res.setHeader('Set-Cookie', '__Host-cortana-mobile=; Secure; HttpOnly; SameSite=Strict; Path=/; Max-Age=0');
        return send(200, 'text/plain', 'Sesión cerrada.');
      }

      const maxProxyBytes =
        req.method === 'POST' && url.pathname === '/api/detection/yara' ? 3 * 1024 * 1024 : 512 * 1024;
      const body = ['GET', 'HEAD'].includes(req.method ?? '') ? undefined : await readBody(maxProxyBytes);
      if (body === null) return send(413, 'text/plain', 'Petición demasiado grande.');

      const controller = new AbortController();
      session.active.add(controller);
      res.on('close', () => controller.abort());

      try {
        const headers: Record<string, string> = {};
        for (const name of ['content-type', 'x-cortana-token', 'accept', 'idempotency-key']) {
          const value = req.headers[name];
          if (typeof value === 'string') headers[name] = value;
        }
        if (req.headers.origin) headers.origin = base.origin;

        const upstreamResponse = await fetch(base.origin + url.pathname + url.search, {
          method: req.method,
          headers,
          body: body ? new Uint8Array(body) : undefined,
          redirect: 'manual',
          signal: controller.signal,
        });

        for (const name of ['content-type', 'content-disposition']) {
          const val = upstreamResponse.headers.get(name);
          if (val) res.setHeader(name, val);
        }
        res.statusCode = upstreamResponse.status;
        if (upstreamResponse.body) {
          await new Promise<void>((resolve, reject) => {
            const stream = Readable.fromWeb(upstreamResponse.body as never);
            stream.on('error', reject);
            res.on('error', reject);
            res.on('close', () => resolve());
            res.on('finish', () => resolve());
            stream.pipe(res);
          });
        } else {
          res.end();
        }
      } finally {
        session.active.delete(controller);
      }
    } catch {
      if (!res.headersSent) {
        send(502, 'text/plain; charset=utf-8', 'Cortana Defender no está disponible en el PC.');
      } else {
        res.destroy();
      }
    }
  });

  server.on('close', () => {
    clearInterval(sweep);
    for (const s of sessions.values()) {
      for (const c of s.active) c.abort();
    }
    sessions.clear();
    db?.close();
  });

  return server;
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'))) {
  const root = path.resolve(process.cwd(), '..');
  const configPath = path.join(root, '.local/mobile/config.json');
  const config = JSON.parse(fs.readFileSync(configPath, 'utf8')) as { hostname: string; login: string };
  const code = randomBytes(16).toString('hex');
  const accessFile = path.join(root, '.local/mobile/acceso.txt');
  const clearAccessFile = () => {
    try {
      if (fs.existsSync(accessFile)) fs.unlinkSync(accessFile);
    } catch {
      /* ignore */
    }
  };
  const gateway = createMobileGateway({
    ...config,
    code,
    sessionMs: 24 * 60 * 60 * 1000,
    deviceFile: path.join(root, '.local/mobile/devices.sqlite'),
    onOtpRedeemed: clearAccessFile,
  });
  gateway.listen(4318, '127.0.0.1', () => {
    fs.writeFileSync(
      accessFile,
      `Cortana Defender Móvil\nhttps://${config.hostname}\nCódigo de un solo uso (10 min): ${code}\n`,
      { mode: 0o600 },
    );
    setTimeout(clearAccessFile, 10 * 60 * 1000).unref();
    console.log('Cortana Defender Mobile Gateway escuchando en http://127.0.0.1:4318 (sesión 24h)');
  });
  gateway.on('close', clearAccessFile);
  const cleanupExit = () => {
    clearAccessFile();
    process.exit(0);
  };
  process.on('SIGINT', cleanupExit);
  process.on('SIGTERM', cleanupExit);
}
