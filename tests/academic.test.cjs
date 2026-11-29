const test=require('node:test');const assert=require('node:assert/strict');
const {Memory}=require('../src/memory.cjs');const path=require('node:path');const {randomUUID}=require('node:crypto');
const schema=path.join(__dirname,'../storage/schema.sql');
const available=typeof Memory.prototype.enableAcademic==='function';
function snapshot(m){
 const names=m.db.prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").all().map(r=>r.name);
 return JSON.stringify({schema:m.db.prepare("SELECT type,name,sql FROM sqlite_master ORDER BY type,name").all(),tables:names.map(name=>({name,rows:m.db.prepare('SELECT * FROM "'+name.replaceAll('"','""')+'" ORDER BY rowid').all()}))});
}
function fixture(t){const m=new Memory(':memory:',schema);t.after(()=>m.close());return m;}
function domain(fn,status,code){assert.throws(fn,e=>e.status===status&&typeof e.code==='string'&&(!code||e.code===code));}
function setup(m){m.enableAcademic();const s1=m.createSubject('Circuitos ficticios'),s2=m.createSubject('Control ficticio','2026-sintético');const t1=m.createTopic(s1.id,'Modelos'),t2=m.createTopic(s2.id,'Modelos');return {s1,s2,t1,t2};}
function ids(rows){return rows.map(r=>r.memoryId);}
test('académico: constructor no migra v1 automáticamente',t=>{
 const m=fixture(t);assert.deepEqual(m.db.prepare('SELECT version FROM schema_migrations ORDER BY version').all().map(r=>r.version),[1]);
});
test('MEM-02: contrato académico',{skip:!available?'enableAcademic pendiente; no aceptado':false},async t=>{
 await t.test('antes de habilitar rechaza sin DDL, migración idempotente no pierde v1',st=>{
  const m=fixture(st);const old=m.save('Contenido sintético');const gone=m.save('Olvidado sintético');m.forget(gone.id);
  const before=JSON.stringify(m.list()),events=JSON.stringify(m.db.prepare('SELECT * FROM memory_events').all()),excluded=JSON.stringify(m.db.prepare('SELECT * FROM forgotten_ids').all());
  for(const call of [()=>m.listSubjects(),()=>m.createSubject('x'),()=>m.academicRelevant({subjectId:randomUUID()})])assert.throws(call,e=>[400,404,409].includes(e.status)&&typeof e.code==='string');
  assert.equal(m.db.prepare('SELECT max(version) AS v FROM schema_migrations').get().v,1);
  m.enableAcademic();m.enableAcademic();assert.equal(m.db.prepare('SELECT count(*) AS n FROM schema_migrations WHERE version=2').get().n,1);
  assert.equal(JSON.stringify(m.list()),before);assert.equal(JSON.stringify(m.db.prepare('SELECT * FROM memory_events').all()),events);assert.equal(JSON.stringify(m.db.prepare('SELECT * FROM forgotten_ids').all()),excluded);assert.equal(m.listSubjects().length,0);
 });
 await t.test('homónimos, filtros estrictos, ausencia y consultas sin coincidencia',st=>{
  const m=fixture(st),{s1,s2,t1,t2}=setup(m);assert.equal(s1.period,null);
  const r1=m.save('Modelo resistivo ficticio'),r2=m.save('Modelo dinámico ficticio'),g=m.save('Modelo general ficticio');m.classify(r1.id,t1.id);m.classify(r2.id,t2.id);
  assert.deepEqual(ids(m.academicRelevant({subjectId:s1.id,q:'modelo'})),[r1.id]);assert.deepEqual(ids(m.academicRelevant({topicId:t2.id})),[r2.id]);
  for(const filter of [{subjectId:randomUUID()},{subjectId:s1.id,topicId:t2.id},{subjectId:s1.id,q:'estudiar'},{subjectId:s1.id,q:'ZZZ-SIN-COINCIDENCIA'}])assert.deepEqual(m.academicRelevant(filter),[]);
  domain(()=>m.academicRelevant({}),400,'ACADEMIC_SCOPE_REQUIRED');assert.equal(m.listTopics(s1.id)[0].id,t1.id);assert.equal(m.listSubjects().length,2);
 });
 await t.test('validación de nombres, IDs y referencias sin escritura',st=>{
  const m=fixture(st),{s1,t1}=setup(m);const n=m.listSubjects().length;
  for(const value of ['', ' '.repeat(2),'x'.repeat(101),null,7]){domain(()=>m.createSubject(value),400);domain(()=>m.createTopic(s1.id,value),400);}
  domain(()=>m.createSubject('Válido','x'.repeat(101)),400);
  domain(()=>m.createTopic('no-id','Tema'),400);domain(()=>m.createTopic(randomUUID(),'Tema'),404);
  domain(()=>m.classify(randomUUID(),t1.id),404);domain(()=>m.academicRelevant({subjectId:'no-id'}),400);assert.equal(m.listSubjects().length,n);
 });
 await t.test('clasificación idempotente, reclasificación y desclasificación sin borrado',st=>{
  const m=fixture(st),{s1,s2,t1,t2}=setup(m);const r=m.save('Nota sintética');const expected={memoryId:r.id,topicId:t1.id,subjectId:s1.id};
  assert.deepEqual({...m.classify(r.id,t1.id)},expected);m.classify(r.id,t1.id);assert.equal(m.academicRelevant({subjectId:s1.id}).length,1);
  m.classify(r.id,t2.id);assert.deepEqual(m.academicRelevant({subjectId:s1.id}),[]);assert.deepEqual(ids(m.academicRelevant({subjectId:s2.id})),[r.id]);
  m.unclassify(r.id);m.unclassify(r.id);assert.deepEqual(m.academicRelevant({subjectId:s2.id}),[]);assert.ok(m.list().some(x=>x.id===r.id));
  const p=m.save('Proyecto sintético','project');domain(()=>m.classify(p.id,t1.id),409);
 });
 await t.test('vigencia, confirmación y padres no recuperables excluyen notas',st=>{
  const m=fixture(st),{s1,t1}=setup(m);
  for(const state of ['candidate','archived','superseded']){const r=m.save('Nota '+state);m.db.prepare('UPDATE memory_items SET state=? WHERE id=?').run(state,r.id);domain(()=>m.classify(r.id,t1.id),409);}
  const root=m.save('Fuente'),child=m.save('Resumen');m.classify(child.id,t1.id);m.db.prepare('INSERT INTO memory_dependencies VALUES (?,?)').run(root.id,child.id);
  m.db.prepare('UPDATE memory_items SET expires_at=2,created_at=1,confirmed_at=1 WHERE id=?').run(root.id);
  assert.deepEqual(m.academicRelevant({subjectId:s1.id}),[]);domain(()=>m.classify(child.id,t1.id),409);
 });
 await t.test('corrección traslada raíz, purga derivados y olvido conserva padre independiente',st=>{
  const m=fixture(st),{s1,t1}=setup(m);const root=m.save('TEXTO-ANTIGUO'),derived=m.save('Derivado'),independent=m.save('Independiente');
  for(const r of [root,derived,independent])m.classify(r.id,t1.id);
  m.db.prepare('INSERT INTO memory_dependencies VALUES (?,?)').run(root.id,derived.id);m.db.prepare('INSERT INTO memory_dependencies VALUES (?,?)').run(independent.id,derived.id);
  const replacement=m.correct(root.id,'Texto corregido');const found=ids(m.academicRelevant({subjectId:s1.id}));assert.ok(found.includes(replacement.id));assert.ok(found.includes(independent.id));assert.ok(!found.includes(root.id)&&!found.includes(derived.id));
  assert.ok(!JSON.stringify(m.academicRelevant({subjectId:s1.id})).includes('TEXTO-ANTIGUO'));m.forget(replacement.id);assert.deepEqual(ids(m.academicRelevant({subjectId:s1.id})),[independent.id]);assert.equal(m.listSubjects().length,2);assert.equal(m.listTopics(s1.id).length,1);
 });
 await t.test('fallo al crear reemplazo revierte enlaces, exclusiones y recuerdos',st=>{
  const m=fixture(st),{s1,t1}=setup(m);const r=m.save('Original sintético');m.classify(r.id,t1.id);const before=JSON.stringify(m.academicRelevant({subjectId:s1.id})),ex=JSON.stringify(m.db.prepare('SELECT * FROM forgotten_ids').all());
  m.db.exec("CREATE TRIGGER qa_fail BEFORE INSERT ON memory_items BEGIN SELECT RAISE(ABORT,'Fallo sintético'); END");
  assert.throws(()=>m.correct(r.id,'Cambio'));assert.equal(JSON.stringify(m.academicRelevant({subjectId:s1.id})),before);assert.equal(JSON.stringify(m.db.prepare('SELECT * FROM forgotten_ids').all()),ex);
  m.db.exec('DROP TRIGGER qa_fail');assert.ok(m.correct(r.id,'Reintento').id);
 });
 await t.test('orden determinista y límite ocho',st=>{
  const m=fixture(st),{s1,t1}=setup(m);const all=[];for(let i=0;i<12;i++){const r=m.save('Nota sintética '+i);m.classify(r.id,t1.id);m.db.prepare('UPDATE memory_items SET created_at=1,confirmed_at=1 WHERE id=?').run(r.id);all.push(r.id);}
  assert.deepEqual(ids(m.academicRelevant({subjectId:s1.id})),all.sort().slice(0,8));
 });
 await t.test('persistencia académica tras reabrir, corrección/olvido',st=>{
  const fs=require('node:fs'),os=require('node:os');const dir=fs.mkdtempSync(path.join(os.tmpdir(),'cortana-academic-'));st.after(()=>fs.rmSync(dir,{recursive:true,force:true}));const file=path.join(dir,'synthetic.sqlite');
  let m=new Memory(file,schema);const {s1,t1}=setup(m);const r=m.save('Persistente sintético');m.classify(r.id,t1.id);const c=m.correct(r.id,'Corregido sintético');m.close();
  m=new Memory(file,schema);assert.deepEqual(ids(m.academicRelevant({subjectId:s1.id})),[c.id]);m.forget(c.id);m.close();
  m=new Memory(file,schema);try{assert.deepEqual(m.academicRelevant({subjectId:s1.id}),[]);assert.equal(m.listSubjects().length,2);}finally{m.close();}
 });
 await t.test('migración fallida revierte DDL y permite reintento',st=>{
  const m=fixture(st);const r=m.save('Contenido previo');
  m.db.exec("CREATE TRIGGER qa_migrate_fail BEFORE INSERT ON schema_migrations WHEN NEW.version=2 BEGIN SELECT RAISE(ABORT,'Fallo sintético'); END");
  assert.throws(()=>m.enableAcademic());assert.equal(m.db.prepare("SELECT count(*) AS n FROM sqlite_master WHERE name LIKE 'academic_%'").get().n,0);assert.equal(m.db.prepare('SELECT max(version) AS v FROM schema_migrations').get().v,1);assert.equal(m.list()[0].id,r.id);
  m.db.exec('DROP TRIGGER qa_migrate_fail');m.enableAcademic();assert.equal(m.listSubjects().length,0);assert.equal(m.db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');
 });
 await t.test('rollback explícito solo de metadatos conserva contenido, eventos y exclusiones',st=>{
  const m=fixture(st),{t1}=setup(m);assert.equal(typeof m.rollbackAcademic,'function','firma publicada en MEM-02 requerida');
  const keep=m.save('Conservar sintético'),gone=m.save('Borrado sintético');m.classify(keep.id,t1.id);m.forget(gone.id);
  const before=JSON.stringify(m.db.prepare('SELECT * FROM memory_items ORDER BY id').all()),events=JSON.stringify(m.db.prepare('SELECT * FROM memory_events ORDER BY operation_id').all()),ex=JSON.stringify(m.db.prepare('SELECT * FROM forgotten_ids ORDER BY memory_id').all());
  domain(()=>m.rollbackAcademic(),409);assert.equal(m.listSubjects().length,2);
  m.rollbackAcademic({confirmMetadataLoss:true});assert.equal(m.db.prepare('SELECT max(version) AS v FROM schema_migrations').get().v,1);assert.equal(m.db.prepare("SELECT count(*) AS n FROM sqlite_master WHERE name LIKE 'academic_%'").get().n,0);
  assert.equal(JSON.stringify(m.db.prepare('SELECT * FROM memory_items ORDER BY id').all()),before);assert.equal(JSON.stringify(m.db.prepare('SELECT * FROM memory_events ORDER BY operation_id').all()),events);assert.equal(JSON.stringify(m.db.prepare('SELECT * FROM forgotten_ids ORDER BY memory_id').all()),ex);
  m.rollbackAcademic({confirmMetadataLoss:true});m.enableAcademic();assert.equal(m.listSubjects().length,0);assert.ok(!m.list().some(r=>r.id===gone.id));
 });
 await t.test('olvido fallido revierte raíz, derivados, enlaces y exclusiones',st=>{
  const m=fixture(st),{s1,t1}=setup(m);const root=m.save('Raíz'),child=m.save('Hijo');m.classify(root.id,t1.id);m.classify(child.id,t1.id);m.db.prepare('INSERT INTO memory_dependencies VALUES (?,?)').run(root.id,child.id);
  const before=JSON.stringify(m.academicRelevant({subjectId:s1.id}));
  m.db.exec(`CREATE TRIGGER qa_delete_fail BEFORE DELETE ON memory_items WHEN OLD.id='${child.id}' BEGIN SELECT RAISE(ABORT,'Fallo sintético'); END`);
  assert.throws(()=>m.forget(root.id));assert.equal(JSON.stringify(m.academicRelevant({subjectId:s1.id})),before);assert.equal(m.db.prepare('SELECT count(*) AS n FROM forgotten_ids').get().n,0);
  m.db.exec('DROP TRIGGER qa_delete_fail');m.forget(root.id);assert.deepEqual(m.academicRelevant({subjectId:s1.id}),[]);
 });
 await t.test('enable rechaza versiones [1,2,3] sin mutar ni aceptar idempotencia',st=>{
  const m=fixture(st),{t1}=setup(m);const r=m.save('Nota sintética');m.classify(r.id,t1.id);
  m.db.prepare('INSERT INTO schema_migrations VALUES (?,?)').run(3,'Esquema ajeno sintético');const before=snapshot(m);
  domain(()=>m.enableAcademic(),409,'ACADEMIC_SCHEMA_UNSUPPORTED');assert.equal(snapshot(m),before);
 });
 await t.test('rollback rechaza versiones ajenas aun sin v2 y conserva esquema completo',st=>{
  for(const versions of [[1,2,3],[1,3],[3],[1,0]]){
   const m=fixture(st);m.save('Contenido sintético');if(versions.includes(2))setup(m);
   m.db.exec('DELETE FROM schema_migrations');for(const v of versions)m.db.prepare('INSERT INTO schema_migrations VALUES (?,?)').run(v,'Versión sintética');
   const before=snapshot(m);domain(()=>m.rollbackAcademic({confirmMetadataLoss:true}),409,'ACADEMIC_SCHEMA_UNSUPPORTED');assert.equal(snapshot(m),before);
  }
 });
});
