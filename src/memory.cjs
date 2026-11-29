const { DatabaseSync } = require('node:sqlite');
const { readFileSync, mkdirSync } = require('node:fs');
const { dirname } = require('node:path');
const { randomUUID } = require('node:crypto');
const academic = require('./learning/academic.cjs');
const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const retrievalStop = new Set(('que cual cuales como cuando donde quien para por con sin una uno unos unas los las del desde hasta entre sobre este esta estos estas ese esa esos esas tengo tiene tienes tenemos hay son ser fue sera sea sus mis tus nuestro nuestra usuario favor dime explica explicame ensena ensename dame quiero necesito puedes puede podria hacer saber sabes recuerda recuerdas recuerdo recuerdos proyecto proyectos ficticio ficticia ficticios ficticias general').split(' '));
const terms = text => [...new Set((norm(text).match(/[a-z0-9]+/g)||[]).filter(w=>(w.length>=3||/^\d+$/.test(w))&&!retrievalStop.has(w)))];
function generalMemoryRequest(query){
  const text=(norm(query).match(/[a-z0-9]+/g)||[]).join(' ');
  return /^(?:que recuerdas(?: de mi| sobre mi)?|que sabes (?:de mi|sobre mi)|que tienes guardado(?: de mi| sobre mi)?|(?:muestra|lista|revisa|dime|enumera) (?:mis|los|todos mis) (?:recuerdos|pendientes)|cuales son mis pendientes|mis pendientes)$/.test(text);
}
class Memory {
  constructor(file, schema) {
    if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true });
    this.db = new DatabaseSync(file);
    this.db.exec('PRAGMA foreign_keys=ON; PRAGMA secure_delete=ON; PRAGMA journal_mode=DELETE;');
    if (!this.db.prepare("SELECT name FROM sqlite_master WHERE name='memory_items'").get())
      this.db.exec(readFileSync(schema, 'utf8'));
  }
  list() { return this.db.prepare('SELECT * FROM retrievable_memory ORDER BY created_at DESC, id').all(); }
  enableAcademic() { return academic.enable(this.db); }
  rollbackAcademic(options) { return academic.rollback(this.db, options); }
  listSubjects() { return academic.listSubjects(this.db); }
  createSubject(name, period) { return academic.createSubject(this.db, name, period); }
  listTopics(subjectId) { return academic.listTopics(this.db, subjectId); }
  createTopic(subjectId, name) { return academic.createTopic(this.db, subjectId, name); }
  classify(memoryId, topicId) { return academic.classify(this.db, memoryId, topicId); }
  unclassify(memoryId) { return academic.unclassify(this.db, memoryId); }
  academicRelevant(options) { return academic.relevant(this.db, options); }
  save(content, category = 'academic', scope = 'general') {
    content = validate(content, 2000);
    if (!['academic','project','profile','routine'].includes(category)) throw new Error('Categoría no admitida.');
    scope = validate(scope, 100);
    const id = randomUUID(), now = Math.floor(Date.now()/1000);
    this.db.prepare(`INSERT INTO memory_items
      (id,category,scope,content,source_ref,evidence,state,created_at,confirmed_at)
      VALUES (?,?,?,?,?,'user_declared','active',?,?)`).run(id,category,scope,content,'explicit:user',now,now);
    return this.db.prepare('SELECT * FROM memory_items WHERE id=?').get(id);
  }
  affected(id) {
    return this.db.prepare(`WITH RECURSIVE affected(id) AS (
      SELECT id FROM memory_items WHERE id=? UNION
      SELECT d.child_id FROM memory_dependencies d JOIN affected a ON d.parent_id=a.id
    ) SELECT id FROM affected`).all(id).map(r => r.id);
  }
  forget(id) {
    const ids = this.affected(id);
    if (!ids.length) throw new Error('Ese recuerdo ya no existe.');
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const now = Math.floor(Date.now()/1000);
      for (const key of ids) {
        this.db.prepare('INSERT OR REPLACE INTO forgotten_ids VALUES (?,?)').run(key,now);
        this.db.prepare('DELETE FROM memory_items WHERE id=?').run(key);
      }
      this.db.prepare('INSERT INTO memory_events VALUES (?,?,?,?,?)').run(randomUUID(),'forget',now,ids.length,'completed');
      this.db.exec('COMMIT');
    } catch (e) { this.db.exec('ROLLBACK'); throw e; }
    return ids.length;
  }
  correct(id, content) {
    content = validate(content, 2000);
    const old = this.db.prepare('SELECT * FROM memory_items WHERE id=?').get(id);
    if (!old) throw new Error('Ese recuerdo ya no existe.');
    this.db.exec('BEGIN IMMEDIATE');
    try {
      // Remove old text and derivatives rather than retaining an obsolete sensitive copy.
      const link = academic.enabled(this.db)
        ? this.db.prepare('SELECT topic_id FROM academic_notes WHERE memory_id=?').get(id) : null;
      this.forgetWithinTransaction(id);
      const item = this.save(content, old.category, old.scope);
      if (link) this.db.prepare('INSERT INTO academic_notes VALUES (?,?)').run(item.id, link.topic_id);
      this.db.exec('COMMIT');
      return item;
    } catch (e) { this.db.exec('ROLLBACK'); throw e; }
  }
  forgetWithinTransaction(id) {
    for (const key of this.affected(id)) {
      this.db.prepare('INSERT OR REPLACE INTO forgotten_ids VALUES (?,?)').run(key,Math.floor(Date.now()/1000));
      this.db.prepare('DELETE FROM memory_items WHERE id=?').run(key);
    }
  }
  relevant(query) {
    const words=terms(query),wordSet=new Set(words),all=generalMemoryRequest(query);
    const ranked=this.list().map(m=>{
      const scope=terms(m.scope),projectScoped=m.category==='project'&&norm(m.scope)!=='general';
      if(!all&&projectScoped&&(!scope.length||!scope.every(w=>wordSet.has(w))))return {m,score:0};
      const content=new Set(terms(m.content+' '+m.scope));
      return {m,score:words.reduce((n,w)=>n+Number(content.has(w)),0)};
    });
    return ranked.filter(x=>all||x.score>0).sort((a,b)=>b.score-a.score).slice(0,8).map(x=>x.m);
  }
  close() { this.db.close(); }
}
function validate(value, max) {
  if (typeof value !== 'string' || !value.trim() || value.length > max) throw new Error('Texto vacío o demasiado largo.');
  return value.trim();
}
module.exports = { Memory, validate };
