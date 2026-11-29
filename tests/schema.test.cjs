const test = require('node:test');
const assert = require('node:assert/strict');
const { DatabaseSync } = require('node:sqlite');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const schema = readFileSync(join(__dirname, '../storage/schema.sql'), 'utf8');

function database(t) {
  const db = new DatabaseSync(':memory:');
  db.exec(schema);
  t.after(() => db.close());
  return db;
}
function insert(db, id, overrides = {}) {
  const item = { id, category: 'academic', scope: 'demo', content: 'Dato ficticio',
    source_ref: 'test:fixture', evidence: 'user_declared', state: 'active',
    sensitivity: 'ordinary', created_at: 100, confirmed_at: 101,
    expires_at: null, pinned: 0, ...overrides };
  const keys = Object.keys(item);
  db.prepare(`INSERT INTO memory_items (${keys.join(',')}) VALUES (${keys.map(() => '?').join(',')})`)
    .run(...keys.map(k => item[k]));
}

test('solo recupera registros activos, confirmados y vigentes', t => {
  const db = database(t);
  insert(db, 'active');
  insert(db, 'candidate', { state: 'candidate', confirmed_at: null });
  insert(db, 'archived', { state: 'archived' });
  insert(db, 'old', { state: 'superseded' });
  insert(db, 'expired', { expires_at: 200 });
  assert.deepEqual(db.prepare('SELECT id FROM retrievable_memory').all().map(r => r.id), ['active']);
});

test('impide activar memoria sin confirmación y persistir sensibilidad no admitida', t => {
  const db = database(t);
  assert.throws(() => insert(db, 'unconfirmed', { confirmed_at: null }));
  assert.throws(() => insert(db, 'secret', { sensitivity: 'secret' }));
});

test('contexto volátil requiere caducidad posterior a su creación', t => {
  const db = database(t);
  for (const category of ['episode', 'weather', 'news']) {
    assert.throws(() => insert(db, category, { category }));
    assert.throws(() => insert(db, category, { category, expires_at: 99 }));
    insert(db, category, { category, expires_at: 200 });
  }
});

test('fijar un recuerdo no permite recuperar datos vencidos', t => {
  const db = database(t);
  insert(db, 'pinned', { pinned: 1, expires_at: 200 });
  assert.equal(db.prepare('SELECT count(*) AS n FROM retrievable_memory').get().n, 0);
  assert.equal(db.prepare('SELECT count(*) AS n FROM memory_items').get().n, 1);
});

test('excepción de hoy no modifica la rutina habitual', t => {
  const db = database(t);
  insert(db, 'routine', { category: 'routine', content: 'Horario habitual ficticio' });
  insert(db, 'exception', { category: 'episode', expires_at: 200 });
  assert.equal(db.prepare("SELECT content FROM retrievable_memory WHERE id='routine'").get().content,
    'Horario habitual ficticio');
});

test('corrección transaccional deja fuera el dato anterior', t => {
  const db = database(t);
  insert(db, 'before');
  db.exec('BEGIN');
  db.prepare("UPDATE memory_items SET state='superseded' WHERE id=?").run('before');
  insert(db, 'after');
  db.exec('COMMIT');
  assert.deepEqual(db.prepare('SELECT id FROM retrievable_memory').all().map(r => r.id), ['after']);
});

test('purga recursiva elimina derivados sin eliminar padres independientes', t => {
  const db = database(t);
  for (const id of ['root', 'independent', 'summary', 'derived']) insert(db, id);
  const link = db.prepare('INSERT INTO memory_dependencies VALUES (?,?)');
  link.run('root', 'summary');
  link.run('independent', 'summary');
  link.run('summary', 'derived');
  // Ejemplo de protocolo SQL, todavía no un servicio de olvido de la aplicación.
  db.exec('BEGIN');
  const ids = db.prepare(`WITH RECURSIVE affected(id) AS (
    SELECT id FROM memory_items WHERE id=? UNION
    SELECT d.child_id FROM memory_dependencies d JOIN affected a ON d.parent_id=a.id
  ) SELECT id FROM affected`).all('root').map(r => r.id);
  for (const id of ids) db.prepare('INSERT INTO forgotten_ids VALUES (?,?)').run(id, 300);
  for (const id of ids) db.prepare('DELETE FROM memory_items WHERE id=?').run(id);
  db.exec('COMMIT');
  assert.deepEqual(db.prepare('SELECT id FROM memory_items').all().map(r => r.id), ['independent']);
  assert.equal(db.prepare('SELECT count(*) AS n FROM memory_dependencies').get().n, 0);
  assert.equal(db.prepare('SELECT count(*) AS n FROM forgotten_ids').get().n, 3);
});

test('procedencia exige padres existentes y rechaza dependencia consigo mismo', t => {
  const db = database(t);
  insert(db, 'one');
  assert.throws(() => db.prepare('INSERT INTO memory_dependencies VALUES (?,?)').run('missing', 'one'));
  assert.throws(() => db.prepare('INSERT INTO memory_dependencies VALUES (?,?)').run('one', 'one'));
});

test('un resumen no recupera indirectamente una fuente vencida o sustituida', t => {
  const db = database(t);
  insert(db, 'source', { expires_at: 200 });
  insert(db, 'summary');
  insert(db, 'nested');
  db.prepare('INSERT INTO memory_dependencies VALUES (?,?)').run('source', 'summary');
  db.prepare('INSERT INTO memory_dependencies VALUES (?,?)').run('summary', 'nested');
  assert.equal(db.prepare('SELECT count(*) AS n FROM retrievable_memory').get().n, 0);
  db.prepare("UPDATE memory_items SET expires_at=NULL, state='superseded' WHERE id='source'").run();
  assert.equal(db.prepare('SELECT count(*) AS n FROM retrievable_memory').get().n, 0);
});
