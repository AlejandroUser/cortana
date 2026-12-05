import { timingSafeEqual } from 'node:crypto';
import type { MiddlewareHandler } from 'hono';

const LOCAL_HOST_RE = /^(127\.0\.0\.1|localhost):\d+$/;
const CSP_POLICY =
  "default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'";

export function zeroTrustHeaders(expectedPort?: number): MiddlewareHandler {
  return async (c, next) => {
    c.header('X-Content-Type-Options', 'nosniff');
    c.header('Cache-Control', 'no-store');
    c.header('Referrer-Policy', 'same-origin');
    c.header('Content-Security-Policy', CSP_POLICY);

    const host = c.req.header('host') ?? '';
    const validHost = expectedPort
      ? host === `127.0.0.1:${expectedPort}` || host === `localhost:${expectedPort}`
      : LOCAL_HOST_RE.test(host);
    if (!validHost) {
      return c.json({ error: 'Acceso solo local (loopback).' }, 403);
    }

    const origin = c.req.header('origin');
    if (origin && origin !== `http://${host}`) {
      return c.json({ error: 'Origen no permitido.' }, 403);
    }

    await next();
  };
}

export function requireSessionToken(token: string): MiddlewareHandler {
  const expected = Buffer.from(token, 'utf8');
  return async (c, next) => {
    const provided = c.req.header('x-cortana-token') ?? '';
    const actual = Buffer.from(provided, 'utf8');
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
      return c.json({ error: 'Token de sesión inválido. Abre Cortana Defender en este equipo.' }, 403);
    }
    await next();
  };
}

export function limitJsonPayload(maxBytes: number): MiddlewareHandler<{ Variables: { jsonBody: unknown } }> {
  return async (c, next) => {
    const contentType = c.req.header('content-type') ?? '';
    if (!contentType.startsWith('application/json')) {
      return c.json({ error: 'Se requiere Content-Type: application/json.' }, 415);
    }

    const clHeader = c.req.header('content-length');
    if (clHeader !== undefined) {
      if (!/^\d+$/.test(clHeader.trim())) {
        return c.json({ error: 'Encabezado Content-Length inválido.' }, 400);
      }
      if (Number(clHeader) > maxBytes) {
        return c.json({ error: 'Petición demasiado grande.' }, 413);
      }
    }

    const stream = c.req.raw.body;
    if (!stream) {
      c.set('jsonBody', {});
      await next();
      return;
    }

    const reader = stream.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          total += value.byteLength;
          if (total > maxBytes) {
            await reader.cancel();
            return c.json({ error: 'Petición demasiado grande.' }, 413);
          }
          chunks.push(value);
        }
      }
    } finally {
      reader.releaseLock();
    }

    const rawText = Buffer.concat(chunks).toString('utf8');
    try {
      const parsed: unknown = rawText.trim() ? JSON.parse(rawText) : {};
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return c.json({ error: 'Se requiere un objeto JSON.' }, 400);
      }
      c.set('jsonBody', parsed);
    } catch {
      return c.json({ error: 'JSON inválido.' }, 400);
    }

    await next();
  };
}
