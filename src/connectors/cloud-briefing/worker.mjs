const feeds = new Map(['peace-and-security', 'economic-development'].map(name => [
  name, 'https://news.un.org/feed/subscribe/es/news/topic/' + name + '/feed/rss.xml'
]));
const localDay = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Bogota' });
const maxBytes = 96 * 1024;
const text = new TextEncoder();
const headers = { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' };

async function authorized(request, secret) {
  const authorization = request.headers.get('Authorization') ?? '';
  if (typeof secret !== 'string' || !/^[!-~]{32,128}$/.test(secret) || authorization.length !== secret.length + 7) return false;
  const [actual, expected] = await Promise.all([authorization, 'Bearer ' + secret].map(value =>
    crypto.subtle.digest('SHA-256', text.encode(value))
  ));
  const actualBytes = new Uint8Array(actual), expectedBytes = new Uint8Array(expected);
  let difference = 0;
  for (let index = 0; index < actualBytes.length; index++) difference |= actualBytes[index] ^ expectedBytes[index];
  return difference === 0;
}

async function readFeed(fetcher, url) {
  const response = await fetcher(url, {
    redirect: 'error',
    signal: AbortSignal.timeout(6000),
    headers: { Accept: 'application/rss+xml, application/xml, text/xml' }
  });
  if (!response.ok || !response.body) throw Error('El canal no responde.');
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let received = 0;
  let xml = '';
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      received += value.byteLength;
      if (received > maxBytes) throw Error('Canal demasiado grande.');
      xml += decoder.decode(value, { stream: true });
    }
    xml += decoder.decode();
  } finally {
    void reader.cancel().catch(() => {});
  }
  if (!/<rss\b/i.test(xml) || !/<channel\b/i.test(xml) || /<!DOCTYPE/i.test(xml)) throw Error('Canal RSS inválido.');
  return xml;
}

export function createWorker({ fetcher = fetch, now = Date.now } = {}) {
  return {
    async scheduled(_event, env) {
      const entries = await Promise.allSettled(Array.from(feeds, async ([name, url]) => {
        const xml = await readFeed(fetcher, url);
        const checkedAt = new Date(now());
        await env.BRIEFING_FEEDS.put(localDay.format(checkedAt) + '/' + name,
          JSON.stringify({ checkedAt: checkedAt.toISOString(), xml }), { expirationTtl: 172800 });
      }));
      if (entries.some(entry => entry.status === 'rejected')) throw Error('Instantánea incompleta del boletín.');
    },
    async fetch(request, env) {
      const { pathname, search } = new URL(request.url);
      const name = pathname.slice('/v1/feeds/'.length);
      if (search || pathname !== '/v1/feeds/' + name || !feeds.has(name)) return new Response(null, { status: 404, headers });
      if (request.method !== 'GET') return new Response(null, { status: 405, headers: { ...headers, Allow: 'GET' } });
      if (!await authorized(request, env.CORTANA_CLOUD_TOKEN)) return new Response(null, { status: 403, headers });
      const currentDay = localDay.format(now());
      const record = await env.BRIEFING_FEEDS.get(currentDay + '/' + name, 'json');
      if (!record || typeof record.xml !== 'string' || !Number.isFinite(Date.parse(record.checkedAt)) ||
          Date.parse(record.checkedAt) > now() || localDay.format(new Date(record.checkedAt)) !== currentDay) {
        return new Response(null, { status: 404, headers });
      }
      return new Response(record.xml, { headers: {
        ...headers,
        'Content-Type': 'application/rss+xml; charset=utf-8',
        'X-Cortana-Fetched-At': record.checkedAt
      } });
    }
  };
}

export default createWorker();
