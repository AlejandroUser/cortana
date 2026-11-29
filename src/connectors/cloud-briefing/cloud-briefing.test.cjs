const assert = require('node:assert/strict');
const { test } = require('node:test');
const { createCloudBriefingFetcher } = require('../cloud-briefing.cjs');

const baseUrl = 'https://cortana.example';
const token = 'synthetic-token-for-local-tests-only';
const name = 'peace-and-security';
const official = 'https://news.un.org/feed/subscribe/es/news/topic/' + name + '/feed/rss.xml';
const sample = '<rss><channel><item><title>Noticia ficticia</title></item></channel></rss>';
const checkedAt = '2026-11-18T09:45:00.000Z';

async function fixture(fetcher = async () => new Response(sample)) {
  const { createWorker } = await import('./worker.mjs');
  let clock = Date.parse(checkedAt);
  const now = () => clock;
  const records = new Map();
  const env = { CORTANA_CLOUD_TOKEN: token, BRIEFING_FEEDS: {
    async get(key, type) {
      assert.equal(type, 'json');
      return records.has(key) ? JSON.parse(records.get(key)) : null;
    },
    async put(key, value, options) {
      assert.equal(options.expirationTtl, 172800);
      records.set(key, value);
    }
  } };
  const worker = createWorker({ fetcher, now });
  const request = (pathname = '/v1/feeds/' + name, authorization = token, method = 'GET') =>
    worker.fetch(new Request(baseUrl + pathname, { method, headers: { Authorization: 'Bearer ' + authorization } }), env);
  return { worker, env, records, request, now, advance: value => { clock = Date.parse(value); } };
}

test('la nube solo sirve los dos canales oficiales y sus copias autorizadas del día de Bogotá', async () => {
  const fetched = [];
  const { worker, env, records, request, advance } = await fixture(async (url, options) => {
    fetched.push(String(url));
    assert.equal(options.redirect, 'error');
    return new Response(sample);
  });
  await worker.scheduled({}, env);
  assert.deepEqual(fetched, [official, official.replace(name, 'economic-development')]);
  assert.equal(records.size, 2);
  assert.equal((await request('/v1/feeds/' + name, 'z'.repeat(token.length))).status, 403);
  assert.equal((await request('/v1/feeds/otra-fuente')).status, 404);
  assert.equal((await request('/v1/feeds/' + name + '?url=otro')).status, 404);
  assert.equal((await request('/v1/feeds/' + name, token, 'POST')).status, 405);
  const result = await request();
  assert.equal(result.headers.get('X-Cortana-Fetched-At'), checkedAt);
  assert.equal(result.headers.get('Cache-Control'), 'private, no-store');
  assert.equal(await result.text(), sample);
  advance('2026-11-19T04:59:59.000Z');
  assert.equal((await request()).status, 200);
  advance('2026-11-19T05:00:00.000Z');
  assert.equal((await request()).status, 404);
});

test('conserva el canal sano y señala una consulta programada incompleta', async () => {
  const { worker, env, request } = await fixture(async url => new Response(
    String(url) === official ? sample : '<!DOCTYPE rss><rss><channel></channel></rss>'
  ));
  await assert.rejects(worker.scheduled({}, env), /Instantánea incompleta/);
  assert.equal((await request()).status, 200);
  assert.equal((await request('/v1/feeds/economic-development')).status, 404);
});

test('Cortana usa la copia vigente y conserva fuentes directas y datos privados fuera del Worker', async () => {
  const { worker, env, now } = await fixture();
  await worker.scheduled({}, env);
  const calls = [];
  const load = createCloudBriefingFetcher({ baseUrl, token, now, fetcher: async (url, options) => {
    calls.push(String(url));
    if (String(url).startsWith(baseUrl)) {
      assert.equal(options.redirect, 'error');
      return worker.fetch(new Request(url, options), env);
    }
    assert.equal(options?.headers?.Authorization, undefined);
    return new Response('directa');
  } });
  const result = await load(new URL(official));
  assert.equal(await result.text(), sample);
  const other = 'https://www.federalreserve.gov/feeds/press_monetary.xml';
  assert.equal(await (await load(new URL(other))).text(), 'directa');
  assert.deepEqual(calls, [baseUrl + '/v1/feeds/' + name, other]);
});

test('Cortana consulta la fuente si la copia falta, es antigua, no es RSS o falla la conexión', async () => {
  const now = () => Date.parse(checkedAt);
  for (const cloud of [
    () => new Response(null, { status: 404 }),
    () => new Response(sample, { headers: {
      'X-Cortana-Fetched-At': '2026-11-18T04:59:00.000Z', 'Content-Type': 'application/rss+xml'
    } }),
    () => new Response('<html>', { headers: {
      'X-Cortana-Fetched-At': checkedAt, 'Content-Type': 'application/rss+xml'
    } }),
    () => { throw Error('fallo de red'); }
  ]) {
    const calls = [];
    const load = createCloudBriefingFetcher({ baseUrl, token, now, fetcher: async url => {
      calls.push(String(url));
      return String(url) === official ? new Response('directa') : cloud();
    } });
    assert.equal(await (await load(new URL(official))).text(), 'directa');
    assert.deepEqual(calls, [baseUrl + '/v1/feeds/' + name, official]);
  }
  const directOnly = async () => {};
  assert.equal(createCloudBriefingFetcher({ baseUrl, fetcher: directOnly }), directOnly);
});
