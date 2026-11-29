const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../src/app.cjs');
const { createBriefingNews } = require('../src/briefing-news.cjs');
const { buildPublicBriefing } = require('../src/briefing-script.cjs');

test('resume solo publicaciones recientes y autorizadas, y comparte una consulta concurrente', async () => {
  const now = Date.parse('2026-11-18T21:00:00Z');
  let requests = 0;
  const load = createBriefingNews({ now: () => now, fetcher: async url => {
    requests++;
    if (url.hostname === 'fred.stlouisfed.org') {
      const id = url.searchParams.get('id');
      return new Response('observation_date,' + id + '\n2026-11-14,100\n2026-11-17,\n2026-11-18,' +
        (id === 'NIKKEI225' ? '110' : '102') + '\n2026-11-19,999\n');
    }
    if (url.hostname === 'www.datos.gov.co') return Response.json([
      { valor: '9999', unidad: 'COP', vigenciadesde: '2026-11-19T00:00:00.000', vigenciahasta: '2026-11-19T00:00:00.000' },
      { valor: '3309.55', unidad: 'COP', vigenciadesde: '2026-11-17T00:00:00.000', vigenciahasta: '2026-11-18T00:00:00.000' },
      { valor: '3316.70', unidad: 'COP', vigenciadesde: '2026-11-16T00:00:00.000', vigenciahasta: '2026-11-16T00:00:00.000' }
    ]);
    if (url.hostname === 'news.un.org') return new Response(
      '<rss><channel><item><title>Informe del Consejo de Seguridad sobre el cierre de Ormuz</title>' +
      '<link>https://news.un.org/feed/view/es/story/2026/11/123</link>' +
      '<description>La ONU publicó un informe sobre el proceso de paz.</description>' +
      '<pubDate>Wed, 18 Nov 2026 19:00:00 GMT</pubDate></item>' +
      '<item><title>Declaración de rutina</title><link>https://news.un.org/feed/view/es/story/2026/11/124</link>' +
      '<pubDate>Wed, 18 Nov 2026 20:00:00 GMT</pubDate></item></channel></rss>'
    );
    if (url.hostname === 'www.federalreserve.gov') return new Response(
      '<rss><channel><item><title>Decisión &amp; comunicado</title>' +
      '<link><![CDATA[https://www.federalreserve.gov/newsevents/pressreleases/prueba.htm]]></link>' +
      '<pubDate>Wed, 18 Nov 2026 19:00:00 GMT</pubDate></item></channel></rss>'
    );
    return Response.json([
      { name: 'Versión antigua', published_at: '2026-10-01T19:00:00Z', html_url: 'https://github.com/ollama/ollama/releases/tag/v1' },
      { name: 'Sitio ajeno', published_at: '2026-11-18T19:00:00Z', html_url: 'https://example.invalid/' },
      { name: 'Versión preliminar', prerelease: true, published_at: '2026-11-18T19:00:00Z', html_url: 'https://github.com/ollama/ollama/releases/tag/v2' }
    ]);
  } });
  const [a, b] = await Promise.all([load(), load()]);
  assert.equal(a, b);
  assert.equal(await load(), a);
  assert.equal(requests, 9);
  assert.equal(a.sections[0].kind, 'market');
  assert.match(a.sections[0].item.title, /^Nikkei 225: \+10/);
  assert.equal(a.sections[0].item.observedOn, '2026-11-18');
  assert.match(a.sections[0].item.context, /2026-11-14/);
  const [indicator, politics, fed, technology] = a.sections.filter(section => section.kind !== 'market');
  assert.equal(politics.category, 'Política internacional');
  assert.match(politics.item.context, /proceso de paz/);
  assert.match(politics.item.impact, /^Si se restringe el tránsito.*fletes.*petroleras/);
  assert.equal(politics.candidates.length, 2);
  const selected = await buildPublicBriefing(a, { generate: async ({ messages }) => {
    assert.equal(JSON.parse(messages[1].content).length, 2);
    assert.doesNotMatch(messages[1].content, /Nikkei|TRM/);
    return { reply: '2' };
  } });
  assert.equal(selected.mode, 'groq');
  assert.match(selected.text, /Declaración de rutina/);
  assert.match(selected.text, /Nikkei 225: subió 10.*dato del 18 de noviembre/);
  assert.doesNotMatch(selected.text, /Ormuz|petroleras/);
  const fallback = await buildPublicBriefing(a, { generate: async () => ({ reply: '9' }) });
  assert.equal(fallback.mode, 'sources');
  assert.match(fallback.text, /Ormuz/);
  assert.equal(indicator.item.validOn, '2026-11-18');
  assert.match(indicator.item.title, /3\.309,55/);
  assert.match(indicator.item.context, /bajó 7,15 pesos/);
  assert.match(indicator.item.outlook, /^Si cotizas/);
  assert.equal(fed.item.title, 'Decisión & comunicado');
  assert.equal(technology.status, 'empty');
});

test('el endpoint requiere token y distingue fuente caída de una versión reciente', async t => {
  let requests = 0;
  const { server } = createApp({ database: ':memory:', fetcher: async url => {
    requests++;
    if (url.hostname === 'fred.stlouisfed.org') return new Response(null, { status: 503 });
    if (url.hostname === 'news.un.org') return new Response(null, { status: 503 });
    if (url.hostname === 'www.datos.gov.co') return Response.json([
      { valor: '9999', unidad: 'COP', vigenciadesde: '2000-01-01T00:00:00', vigenciahasta: '2000-01-01T00:00:00' }
    ]);
    if (url.hostname === 'www.federalreserve.gov') return new Response(null, { status: 503 });
    return Response.json([{ name: 'Ollama de prueba', published_at: new Date().toISOString(), body: '## Cambios\n- Agrega una mejora de ejemplo.',
      html_url: 'https://github.com/ollama/ollama/releases/tag/synthetic' }]);
  } });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => { server.closeAllConnections(); server.close(resolve); }));
  const base = 'http://127.0.0.1:' + server.address().port;
  assert.equal((await fetch(base + '/api/briefing/news')).status, 403);
  assert.equal(requests, 0);
  const html = await (await fetch(base)).text();
  assert.match(html, /data-briefing-news>/);
  const token = html.match(/name="cortana-token" content="([a-f0-9]+)"/)[1];
  const response = await fetch(base + '/api/briefing/news', { headers: { 'X-Cortana-Token': token } });
  assert.equal(response.status, 200);
  const { sections } = await response.json();
  assert.deepEqual(sections.map(row => row.status), ['unavailable','unavailable','unavailable','unavailable','empty','unavailable','unavailable','ready']);
  assert.equal(sections.at(-1).item.title, 'Ollama de prueba');
  assert.equal(sections.at(-1).item.context, 'Agrega una mejora de ejemplo.');
});
