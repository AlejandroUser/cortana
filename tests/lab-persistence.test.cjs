const test=require('node:test'),assert=require('node:assert/strict');const fs=require('node:fs'),os=require('node:os'),path=require('node:path');const {DatabaseSync}=require('node:sqlite');
const {createStore}=require('../docs/areas/00-direccion/laboratorio/almacen.cjs');const {createLabManager}=require('../docs/areas/00-direccion/laboratorio/herramienta.cjs');
function file(t){const dir=fs.mkdtempSync(path.join(os.tmpdir(),'cortana-jobs-qa-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));return path.join(dir,'synthetic.sqlite');}
const job=(id,status)=>({id,status,createdAt:'2026-11-15T00:00:00.000Z',finishedAt:null,result:null,error:null});
test('jobs persistentes: reabrir conserva terminales, orden y no reejecuta',async t=>{
 const filename=file(t);let calls=0;let m=createLabManager({persistenceFile:filename,execute:async({id})=>{calls++;return {jobId:id,synthetic:true};}});const a=m.start();await m.wait(a.id);const b=m.start();await m.wait(b.id);await m.close();
 m=createLabManager({persistenceFile:filename,execute:async()=>assert.fail('no reejecutar')});try{assert.deepEqual(m.list().map(j=>j.id),[b.id,a.id]);assert.equal(m.get(a.id).status,'completed');assert.equal(m.get(a.id).result.jobId,a.id);assert.equal(calls,2);const snapshot=m.get(a.id);snapshot.result.jobId='alterado';assert.equal(m.get(a.id).result.jobId,a.id);}finally{await m.close();}
});
test('jobs persistentes: propietario vivo bloquea y cierre permite reapertura',t=>{
 const filename=file(t),s=createStore(filename);assert.throws(()=>createStore(filename),/abierto/);s.close();const reopened=createStore(filename);reopened.close();
});
test('jobs persistentes: PID reutilizado abre historial y una identidad incierta lo protege',t=>{
 const filename=file(t);
 const identify=()=>({name:'node',started:'200'});
 const store=createStore(filename,{identify});
 store.save(job('sintético','completed'));
 store.close();
 const db=new DatabaseSync(filename);
 db.prepare('UPDATE owner SET pid=?,started=? WHERE id=1').run(process.pid,'100');
 db.close();
 assert.throws(()=>createStore(filename,{identify:()=>null}),/abierto/);
 const reopened=createStore(filename,{identify});
 try{
  assert.equal(reopened.restored[0].status,'completed');
  assert.throws(()=>createStore(filename,{identify}),/abierto/);
 }finally{reopened.close();}
});
test('jobs persistentes: migra un historial anterior si Windows identifica un proceso ajeno',t=>{
 const filename=file(t);
 const db=new DatabaseSync(filename);
 db.exec('CREATE TABLE owner(id INTEGER PRIMARY KEY CHECK(id=1),pid INTEGER); CREATE TABLE jobs(id TEXT PRIMARY KEY,payload TEXT NOT NULL,child_pid INTEGER); PRAGMA user_version=1;');
 db.prepare('INSERT INTO owner VALUES(1,?)').run(process.pid);
 db.prepare('INSERT INTO jobs VALUES(?,?,NULL)').run('anterior',JSON.stringify(job('anterior','completed')));
 db.close();
 assert.throws(()=>createStore(filename,{identify:()=>({name:'node',started:'250'})}),/abierto/);
 const store=createStore(filename,{identify:()=>({name:'msedgewebview2',started:'250'})});
 try{assert.equal(store.restored[0].id,'anterior');}finally{store.close();}
 const check=new DatabaseSync(filename,{readOnly:true});
 try{assert.equal(check.prepare('PRAGMA user_version').get().user_version,2);}finally{check.close();}
});
test('jobs persistentes: huérfanos sin hijo pasan failed sin éxito ni ejecución',async t=>{
 const filename=file(t),s=createStore(filename);s.save(job('running-sintético','running'));s.save(job('cancelling-sintético','cancelling'));s.close();
 const m=createLabManager({persistenceFile:filename,execute:async()=>assert.fail('no reanudar')});try{for(const j of m.list()){assert.equal(j.status,'failed');assert.equal(j.result,null);assert.match(j.error,/reinicio/);assert.ok(j.finishedAt);assert.equal((await m.wait(j.id)).status,'failed');}}finally{await m.close();}
});
test('jobs persistentes: hijo vivo bloquea sin matar PID ni cambiar filas',t=>{
 const filename=file(t),s=createStore(filename);s.save(job('sintético','running'),process.pid);s.close();
 assert.throws(()=>createStore(filename),/activo/);assert.doesNotThrow(()=>process.kill(process.pid,0));const db=new DatabaseSync(filename);try{assert.equal(JSON.parse(db.prepare('SELECT payload FROM jobs').get().payload).status,'running');assert.equal(db.prepare('SELECT child_pid FROM jobs').get().child_pid,process.pid);}finally{db.close();}
});
test('jobs persistentes: versión/JSON desconocidos rechazan sin reparar silenciosamente',t=>{
 for(const kind of ['version','payload']){const filename=path.join(path.dirname(file(t)),kind+'.sqlite');const s=createStore(filename);s.save(job('sintético','completed'));s.close();const db=new DatabaseSync(filename);if(kind==='version')db.exec('PRAGMA user_version=3');else db.exec("UPDATE jobs SET payload='{mal}'");db.close();assert.throws(()=>createStore(filename));const verify=new DatabaseSync(filename);try{if(kind==='version')assert.equal(verify.prepare('PRAGMA user_version').get().user_version,3);else assert.equal(verify.prepare('SELECT payload FROM jobs').get().payload,'{mal}');}finally{verify.close();}}
});
test('jobs persistentes: fallo al registrar impide ejecutar y cerrar es idempotente',async t=>{
 const filename=file(t);let calls=0;const m=createLabManager({persistenceFile:filename,execute:async()=>{calls++;return {};}});const db=new DatabaseSync(filename);db.exec("CREATE TRIGGER qa_storage_fail BEFORE INSERT ON jobs BEGIN SELECT RAISE(ABORT,'Fallo sintético'); END");db.close();assert.throws(()=>m.start(),e=>e.status===503);assert.equal(calls,0);assert.equal(m.list().length,0);await m.close();await m.close();assert.throws(()=>m.start(),e=>e.status===503);
});
