// Comprobador auxiliar del área; no sustituye las pruebas oficiales de Calidad.
const assert = require('node:assert/strict');
const { mkdtempSync, rmSync } = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { Memory } = require('../../../src/memory.cjs');
const schema = path.resolve(__dirname, '../../../storage/schema.sql');
let groups = 0;
const check = fn => { fn(); groups++; };
const error = (fn, status, code) => assert.throws(fn, e => e.status === status && e.code === code);
check(() => {
  for (const versions of [[1,2,3],[1,3],[2],[3],[],[0,1],[0,1,2]]) {
    const fixture = new Memory(':memory:',schema);
    try {
      fixture.enableAcademic();
      const subject=fixture.createSubject('Materia sintética');
      fixture.db.exec('DELETE FROM schema_migrations');
      for (const version of versions) fixture.db.prepare('INSERT INTO schema_migrations VALUES (?,?)').run(version,'synthetic');
      const before=JSON.stringify(fixture.db.prepare('SELECT * FROM schema_migrations ORDER BY version').all());
      for (const operation of [()=>fixture.enableAcademic(),()=>fixture.rollbackAcademic({confirmMetadataLoss:true})]) {
        error(operation,409,'ACADEMIC_SCHEMA_UNSUPPORTED');
        assert.equal(JSON.stringify(fixture.db.prepare('SELECT * FROM schema_migrations ORDER BY version').all()),before);
        assert.equal(fixture.db.prepare('SELECT id FROM academic_subjects').get().id,subject.id);
      }
    } finally { fixture.close(); }
  }
});
const m = new Memory(':memory:', schema);
try {
  const a = m.save('Modelo resistivo ficticio');
  const b = m.save('Modelo dinámico ficticio');
  const g = m.save('Modelo general ficticio');
  const snapshot = () => JSON.stringify(['memory_items','memory_dependencies','memory_events','forgotten_ids'].map(t => m.db.prepare(`SELECT * FROM ${t} ORDER BY 1`).all()));
  const before = snapshot();
  check(() => {
    assert.equal(m.db.prepare("SELECT count(*) n FROM sqlite_master WHERE name='academic_subjects'").get().n,0);
    error(() => m.listSubjects(),409,'ACADEMIC_NOT_ENABLED');
    // Partial schema collision exercises transactional DDL rollback/retry.
    m.db.exec('CREATE TABLE academic_topics (dummy TEXT)');
    assert.throws(() => m.enableAcademic());
    assert.equal(m.db.prepare("SELECT count(*) n FROM sqlite_master WHERE name='academic_subjects'").get().n,0);
    m.db.exec('DROP TABLE academic_topics');
    assert.equal(m.enableAcademic().changed,true);
    assert.equal(m.enableAcademic().changed,false);
    assert.equal(snapshot(),before);
  });
  const s1=m.createSubject('Circuitos ficticios'),s2=m.createSubject('Control ficticio','Ficticio');
  const t1=m.createTopic(s1.id,'Modelos'),t2=m.createTopic(s2.id,'Modelos');
  check(() => {
    assert.equal(s1.period,null); assert.equal(m.listSubjects().length,2);
    assert.equal(m.listTopics(s1.id)[0].id,t1.id);
    error(() => m.createSubject(' '),400,'ACADEMIC_INVALID_TEXT');
    error(() => m.createTopic('bad','Tema'),400,'ACADEMIC_INVALID_ID');
    error(() => m.createTopic(randomUUID(),'Tema'),404,'ACADEMIC_SUBJECT_NOT_FOUND');
    m.classify(a.id,t1.id); m.classify(a.id,t1.id); m.classify(b.id,t2.id);
    assert.equal(m.db.prepare('SELECT count(*) n FROM academic_notes').get().n,2);
    assert.deepEqual(m.academicRelevant({subjectId:s1.id,q:'modelo'}).map(x=>x.memoryId),[a.id]);
    assert.equal(m.academicRelevant({subjectId:s1.id,topicId:t2.id}).length,0);
    assert.equal(m.academicRelevant({subjectId:randomUUID()}).length,0);
    assert.equal(m.academicRelevant({subjectId:s1.id,q:'estudiar'}).length,0);
    error(() => m.academicRelevant(),400,'ACADEMIC_SCOPE_REQUIRED');
    const profile=m.save('Perfil ficticio','profile');
    error(() => m.classify(profile.id,t1.id),409,'ACADEMIC_MEMORY_INELIGIBLE');
    m.db.prepare("UPDATE memory_items SET state='archived' WHERE id=?").run(b.id);
    assert.equal(m.academicRelevant({topicId:t2.id}).length,0);
    error(() => m.classify(b.id,t2.id),409,'ACADEMIC_MEMORY_INELIGIBLE');
    m.db.prepare("UPDATE memory_items SET state='active' WHERE id=?").run(b.id);
  });
  const derived=m.save('Derivado ficticio'); m.classify(derived.id,t2.id);
  m.db.prepare('INSERT INTO memory_dependencies VALUES (?,?)').run(a.id,derived.id);
  m.db.prepare('INSERT INTO memory_dependencies VALUES (?,?)').run(b.id,derived.id);
  check(() => {
    const snapshotBefore=snapshot();
    m.db.exec("CREATE TRIGGER fail_link BEFORE INSERT ON academic_notes BEGIN SELECT RAISE(ABORT,'synthetic'); END");
    assert.throws(()=>m.correct(a.id,'Reemplazo ficticio'));
    assert.equal(snapshot(),snapshotBefore);
    assert.equal(m.db.prepare('SELECT count(*) n FROM academic_notes').get().n,3);
    m.db.exec('DROP TRIGGER fail_link');
    const c=m.correct(a.id,'Modelo corregido ficticio');
    assert.deepEqual(m.academicRelevant({topicId:t1.id}).map(x=>x.memoryId),[c.id]);
    assert.equal(m.db.prepare('SELECT 1 FROM memory_items WHERE id=?').get(derived.id),undefined);
    assert.equal(m.db.prepare('SELECT count(*) n FROM academic_notes').get().n,2);
    m.forget(c.id); assert.equal(m.listTopics(s1.id).length,1);
    assert.equal(m.academicRelevant({topicId:t1.id}).length,0);
    m.unclassify(b.id);m.unclassify(b.id);
    assert.ok(m.list().some(x=>x.id===b.id));
    assert.equal(m.academicRelevant({topicId:t2.id}).length,0);
    assert.ok(m.list().some(x=>x.id===g.id));
  });
  check(() => {
    for(let i=0;i<12;i++) { const r=m.save('Modelo adicional ficticio'); m.classify(r.id,t1.id); }
    assert.equal(m.academicRelevant({topicId:t1.id}).length,8);
    const preserved=snapshot();
    error(()=>m.rollbackAcademic(),409,'ACADEMIC_ROLLBACK_CONFIRMATION_REQUIRED');
    assert.equal(m.rollbackAcademic({confirmMetadataLoss:true}).changed,true);
    assert.equal(snapshot(),preserved);
    assert.equal(m.db.prepare('SELECT max(version) v FROM schema_migrations').get().v,1);
    assert.equal(m.rollbackAcademic({confirmMetadataLoss:true}).changed,false);
    m.enableAcademic();assert.equal(m.listSubjects().length,0);
  });
} finally { m.close(); }
const directory=mkdtempSync(path.join(__dirname,'mem02-synthetic-'));
try {
  check(() => {
    const file=path.join(directory,'synthetic.sqlite');
    let p=new Memory(file,schema);p.enableAcademic();
    const s=p.createSubject('Persistencia ficticia'),t=p.createTopic(s.id,'Tema ficticio');
    const r=p.save('Persistencia ficticia');p.classify(r.id,t.id);p.close();
    p=new Memory(file,schema);assert.equal(p.academicRelevant({subjectId:s.id})[0].memoryId,r.id);
    p.forget(r.id);p.close();p=new Memory(file,schema);
    assert.equal(p.academicRelevant({subjectId:s.id}).length,0);
    assert.ok(p.db.prepare('SELECT 1 FROM forgotten_ids WHERE memory_id=?').get(r.id));p.close();
  });
} finally {
  const resolved=path.resolve(directory);
  assert.ok(resolved.startsWith(path.resolve(__dirname)+path.sep));
  rmSync(resolved,{recursive:true,force:true});
}
console.log(`MEM-02: ${groups} grupos sintéticos aprobados; sin base habitual ni motor.`);
