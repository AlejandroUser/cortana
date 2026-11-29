const localDay = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Bogota' });
const feeds = new Map(['peace-and-security', 'economic-development'].map(name => [
  'https://news.un.org/feed/subscribe/es/news/topic/' + name + '/feed/rss.xml', '/v1/feeds/' + name
]));
const maxBytes = 96 * 1024;

function createCloudBriefingFetcher({ baseUrl, token, fetcher = fetch, now = Date.now } = {}) {
  const base = typeof baseUrl === 'string' ? URL.parse(baseUrl) : null;
  if (base?.protocol !== 'https:' || base.username || base.password || base.pathname !== '/' ||
      base.search || base.hash || typeof token !== 'string' || !/^[!-~]{32,128}$/.test(token)) return fetcher;

  return async function fetchBriefing(url, options) {
    const route = feeds.get(String(url));
    if (!route) return fetcher(url, options);
    try {
      const deadline = AbortSignal.timeout(1500);
      const signal = options?.signal ? AbortSignal.any([deadline, options.signal]) : deadline;
      const result = await fetcher(new URL(route, base), {
        redirect: 'error', signal, headers: { Authorization: 'Bearer ' + token, Accept: 'application/rss+xml' }
      });
      const checkedAt = Date.parse(result.headers.get('X-Cortana-Fetched-At'));
      const currentTime = now();
      if (result.ok && result.body && Number.isFinite(checkedAt) && checkedAt <= currentTime &&
          localDay.format(checkedAt) === localDay.format(currentTime) &&
          /^application\/rss\+xml(?:;|$)/i.test(result.headers.get('Content-Type') ?? '')) {
        const reader = result.body.getReader();
        const chunks = [];
        let size = 0;
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            size += value.byteLength;
            if (size > maxBytes) throw Error('Canal demasiado grande.');
            chunks.push(value);
          }
          const xml = Buffer.concat(chunks, size).toString('utf8');
          if (/<rss\b/i.test(xml) && /<channel\b/i.test(xml) && !/<!DOCTYPE/i.test(xml)) {
            return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
          }
        } finally {
          void reader.cancel().catch(() => {});
        }
      } else {
        void result.body?.cancel().catch(() => {});
      }
    } catch {
      // The local path can still fetch directly from the official source.
    }
    return fetcher(url, options);
  };
}

module.exports = { createCloudBriefingFetcher };
