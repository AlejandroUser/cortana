const { DatabaseSync } = require('node:sqlite');
const { mkdirSync } = require('node:fs');
const { dirname } = require('node:path');

const captureId = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const fail = (status, message) => Object.assign(Error(message), { status });

function openCaptureInbox(file) {
  if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  try {
    db.exec(`PRAGMA busy_timeout=3000; PRAGMA secure_delete=ON;
      CREATE TABLE IF NOT EXISTS captures (
        id TEXT PRIMARY KEY, text TEXT, received_at TEXT NOT NULL,
        CHECK(text IS NULL OR length(text) BETWEEN 1 AND 1000)
      );`);
    const find = db.prepare('SELECT text FROM captures WHERE id=?');
    const insert = db.prepare('INSERT OR IGNORE INTO captures VALUES(?,?,?)');
    const list = db.prepare('SELECT id,text,received_at AS receivedAt FROM captures WHERE text IS NOT NULL ORDER BY received_at DESC,id LIMIT 100');
    const remove = db.prepare('UPDATE captures SET text=NULL WHERE id=?');
    return {
      list: () => list.all(),
      save(id, text) {
        if (typeof id !== 'string' || !captureId.test(id) || typeof text !== 'string' ||
            !text.trim() || text.length > 1000) throw fail(400, 'Idea o identificador inválido.');
        const value = text.trim();
        if (insert.run(id, value, new Date().toISOString()).changes) return { id, status: 'received' };
        const saved = find.get(id);
        if (saved.text === null) return { id, status: 'deleted' };
        if (saved.text !== value) throw fail(409, 'Este identificador ya corresponde a otra idea.');
        return { id, status: 'received' };
      },
      remove(id) {
        if (!remove.run(id).changes) throw fail(404, 'Idea no encontrada.');
        return { id, status: 'deleted' };
      },
      close: () => db.close()
    };
  } catch (error) {
    db.close();
    throw error;
  }
}

module.exports = { captureId, openCaptureInbox };
