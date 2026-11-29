const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { createApp } = require('../src/app.cjs');

test('bandeja autenticada: reenvío único, conflicto y borrado que bloquea copias antiguas', async t => {
  const { server } = createApp({ database: ':memory:' });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => { server.closeAllConnections(); server.close(resolve); }));
  const base = 'http://127.0.0.1:' + server.address().port;
  const html = await (await fetch(base)).text();
  const token = html.match(/name="cortana-token" content="([a-f0-9]+)"/)[1];
  assert.match(html, /data-capture-inbox>/);
  assert.equal((await fetch(base + '/api/captures')).status, 403);
  const request = (method = 'GET', body, suffix = '') => fetch(base + '/api/captures' + suffix, {
    method, headers: { 'X-Cortana-Token': token, 'Content-Type': 'application/json' },
    ...(body ? { body: JSON.stringify(body) } : {})
  });
  const note = { id: randomUUID(), text: 'Probar otra resistencia en el filtro.' };
  const replies = await Promise.all([request('POST', note), request('POST', note)]);
  for (const reply of replies) assert.deepEqual(await reply.json(), { id: note.id, status: 'received' });
  const { items } = await (await request()).json();
  assert.equal(items.length, 1);
  assert.equal(items[0].text, note.text);
  assert.equal((await request('POST', { ...note, text: 'Otro contenido' })).status, 409);
  assert.deepEqual(await (await request('DELETE', {}, '/' + note.id)).json(), { id: note.id, status: 'deleted' });
  assert.deepEqual(await (await request('POST', note)).json(), { id: note.id, status: 'deleted' });
  assert.deepEqual(await (await request()).json(), { items: [] });
});
