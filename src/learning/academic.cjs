const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { randomUUID } = require('node:crypto');
const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function fail(status, code) { throw Object.assign(new Error(code), { status, code }); }
function text(value, max = 100) {
  if (typeof value !== 'string' || !value.trim() || value.length > max) fail(400, 'ACADEMIC_INVALID_TEXT');
  return value.trim();
}
function id(value) {
  if (typeof value !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)) fail(400, 'ACADEMIC_INVALID_ID');
  return value;
}
function enabled(db) { return !!db.prepare('SELECT 1 FROM schema_migrations WHERE version=2').get(); }
function requireEnabled(db) { if (!enabled(db)) fail(409, 'ACADEMIC_NOT_ENABLED'); }
function supportedVersion(db) {
  const versions = db.prepare('SELECT version FROM schema_migrations ORDER BY version').all().map(row => row.version);
  if (versions.length === 1 && versions[0] === 1) return 1;
  if (versions.length === 2 && versions[0] === 1 && versions[1] === 2) return 2;
  fail(409, 'ACADEMIC_SCHEMA_UNSUPPORTED');
}
function transaction(db, fn) {
  db.exec('BEGIN IMMEDIATE');
  try { const result = fn(); db.exec('COMMIT'); return result; }
  catch (error) { db.exec('ROLLBACK'); throw error; }
}
function enable(db) {
  return transaction(db, () => {
    if (supportedVersion(db) === 2) return { changed: false, version: 2 };
    db.exec(readFileSync(join(__dirname, '../../storage/academic-v2.sql'), 'utf8'));
    return { changed: true, version: 2 };
  });
}
// Explicit destructive metadata operation; never called by constructor or enable.
function rollback(db, { confirmMetadataLoss = false } = {}) {
  if (confirmMetadataLoss !== true) fail(409, 'ACADEMIC_ROLLBACK_CONFIRMATION_REQUIRED');
  return transaction(db, () => {
    if (supportedVersion(db) === 1) return { changed: false, version: 1 };
    db.exec('DROP TABLE academic_notes; DROP TABLE academic_topics; DROP TABLE academic_subjects; DELETE FROM schema_migrations WHERE version=2;');
    return { changed: true, version: 1 };
  });
}
function listSubjects(db) { requireEnabled(db); return db.prepare('SELECT id,name,period FROM academic_subjects ORDER BY name,id').all(); }
function createSubject(db, name, period) {
  requireEnabled(db); name = text(name); period = period == null ? null : text(period);
  const item = { id: randomUUID(), name, period };
  db.prepare('INSERT INTO academic_subjects VALUES (?,?,?)').run(item.id, name, period);
  return item;
}
function listTopics(db, subjectId) {
  requireEnabled(db); id(subjectId);
  return db.prepare('SELECT id,subject_id AS subjectId,name FROM academic_topics WHERE subject_id=? ORDER BY name,id').all(subjectId);
}
function createTopic(db, subjectId, name) {
  requireEnabled(db); id(subjectId); name = text(name);
  if (!db.prepare('SELECT 1 FROM academic_subjects WHERE id=?').get(subjectId)) fail(404, 'ACADEMIC_SUBJECT_NOT_FOUND');
  const item = { id: randomUUID(), subjectId, name };
  db.prepare('INSERT INTO academic_topics VALUES (?,?,?)').run(item.id, subjectId, name);
  return item;
}
function classify(db, memoryId, topicId) {
  requireEnabled(db); id(memoryId); id(topicId);
  return transaction(db, () => {
    const topic = db.prepare('SELECT subject_id FROM academic_topics WHERE id=?').get(topicId);
    if (!topic) fail(404, 'ACADEMIC_TOPIC_NOT_FOUND');
    if (!db.prepare('SELECT 1 FROM memory_items WHERE id=?').get(memoryId)) fail(404, 'ACADEMIC_MEMORY_NOT_FOUND');
    if (!db.prepare("SELECT 1 FROM retrievable_memory WHERE id=? AND category='academic'").get(memoryId)) fail(409, 'ACADEMIC_MEMORY_INELIGIBLE');
    db.prepare('INSERT INTO academic_notes VALUES (?,?) ON CONFLICT(memory_id) DO UPDATE SET topic_id=excluded.topic_id').run(memoryId, topicId);
    return { memoryId, topicId, subjectId: topic.subject_id };
  });
}
function unclassify(db, memoryId) {
  requireEnabled(db); id(memoryId);
  db.prepare('DELETE FROM academic_notes WHERE memory_id=?').run(memoryId);
}
function relevant(db, options = {}) {
  requireEnabled(db);
  if (!options || typeof options !== 'object' || Array.isArray(options)) fail(400, 'ACADEMIC_INVALID_QUERY');
  const { subjectId, topicId, q = '' } = options;
  if (subjectId === undefined && topicId === undefined) fail(400, 'ACADEMIC_SCOPE_REQUIRED');
  if (subjectId !== undefined) id(subjectId);
  if (topicId !== undefined) id(topicId);
  if (typeof q !== 'string' || q.length > 2000) fail(400, 'ACADEMIC_INVALID_QUERY');
  const rows = db.prepare(`SELECT m.id AS memoryId,t.subject_id AS subjectId,n.topic_id AS topicId,
    m.content,m.source_ref AS source,m.created_at AS createdAt
    FROM retrievable_memory m JOIN academic_notes n ON n.memory_id=m.id
    JOIN academic_topics t ON t.id=n.topic_id
    WHERE (? IS NULL OR t.subject_id=?) AND (? IS NULL OR t.id=?)`).all(subjectId ?? null,subjectId ?? null,topicId ?? null,topicId ?? null);
  const words = norm(q).match(/[a-z0-9]{3,}/g) || [];
  return rows.map(row => ({ row, score: words.reduce((sum, word) => sum + Number(norm(row.content).includes(word)), 0) }))
    .filter(x => !q.trim() || x.score > 0)
    .sort((a,b) => b.score-a.score || b.row.createdAt-a.row.createdAt || a.row.memoryId.localeCompare(b.row.memoryId))
    .slice(0,8).map(({ row: { createdAt, ...item } }) => item);
}
module.exports = { enabled, enable, rollback, listSubjects, createSubject, listTopics, createTopic, classify, unclassify, relevant };
