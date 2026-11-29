const test=require('node:test'),assert=require('node:assert/strict');const {randomUUID}=require('node:crypto');const {DatabaseSync}=require('node:sqlite');const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {createLabManager}=require('../docs/areas/00-direccion/laboratorio/herramienta.cjs');const {createStore}=require('../docs/areas/00-direccion/laboratorio/almacen.cjs');
function filename(t){const dir=fs.mkdtempSync(path.join(os.tmpdir(),'qa-gd01-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));return path.join(dir,'synthetic.sqlite');}
test('GD01: misma clave normalizada deduplica antes de cuota y durante concurrencia',async()=>{
 let finish,calls=0;const m=createLabManager({maxActive:1,maxJobs:1,execute:()=>{calls++;return new Promise(r=>finish=r);}});const key=randomUUID();const jobs=await Promise.all(Array.from({length:20},(_,i)=>Promise.resolve().then(()=>m.start({requestKey:i%2?key.toUpperCase():key}))));assert.equal(new Set(jobs.map(j=>j.id)).size,1);assert.equal(calls,1);assert.throws(()=>m.start({requestKey:randomUUID()}),e=>e.status===409);finish({synthetic:true});await m.wait(jobs[0].id);assert.equal(m.start({requestKey:key}).id,jobs[0].id);m.archive(jobs[0].id,true);assert.equal(m.start({requestKey:key}).archived,true);assert.equal(m.list().length,1);await m.close();
});
test('GD01: fallo y cancelación nunca se reejecutan con misma clave; sin clave sigue creando',async()=>{
 for(const cancel of [false,true]){let finish,calls=0;const m=createLabManager({execute:()=>{calls++;return new Promise((resolve,reject)=>finish=reject);}});const key=randomUUID(),j=m.start({requestKey:key});await Promise.resolve();if(cancel)m.cancel(j.id);finish(Error('Fallo sintético'));const end=await m.wait(j.id);assert.equal(end.status,cancel?'cancelled':'failed');assert.deepEqual(m.start({requestKey:key}),end);assert.equal(calls,1);await m.close();}
 const m=createLabManager({execute:async()=>({})});const a=m.start(),b=m.start();assert.notEqual(a.id,b.id);await Promise.all([m.wait(a.id),m.wait(b.id)]);await m.close();
});
test('GD01: asociación persistida antes de execute, restart deduplica y no exporta clave',async t=>{
 const file=filename(t),key=randomUUID();let m=createLabManager({persistenceFile:file,execute:async({id})=>{const db=new DatabaseSync(file);try{const payload=JSON.parse(db.prepare('SELECT payload FROM jobs WHERE id=?').get(id).payload);assert.equal(payload.requestKey,key);}finally{db.close();}return {jobId:id};}});const j=m.start({requestKey:key});await m.wait(j.id);m.archive(j.id,true);assert.ok(!JSON.stringify(m.get(j.id)).includes(key));assert.ok(!JSON.stringify(m.exportJob(j.id)).includes(key));await m.close();
 m=createLabManager({persistenceFile:file,execute:async()=>assert.fail('no reejecutar')});try{const previous=m.start({requestKey:key.toUpperCase()});assert.equal(previous.id,j.id);assert.equal(previous.archived,true);assert.equal(previous.status,'completed');}finally{await m.close();}
});
test('GD01: recuperación huérfana conserva clave y bloquea asociación duplicada/corrupta',async t=>{
 const file=filename(t),key=randomUUID(),id=randomUUID();let s=createStore(file);s.save({id,status:'running',createdAt:'2026-11-16T00:00:00Z',finishedAt:null,result:null,error:null,requestKey:key});s.close();const m=createLabManager({persistenceFile:file,execute:async()=>assert.fail('no reanudar')});assert.equal(m.start({requestKey:key}).id,id);assert.equal(m.get(id).status,'failed');await m.close();
 s=createStore(file);s.save({id:randomUUID(),status:'failed',requestKey:key});s.close();assert.throws(()=>createStore(file),/Asociación/);
});
test('GD01: clave inválida y fallo INSERT no lanzan ejecución',async t=>{
 let calls=0;const file=filename(t),m=createLabManager({persistenceFile:file,execute:async()=>{calls++;return {};}});
 for(const key of [null,1,true,[],{},'',randomUUID()+'x',' '+randomUUID()])assert.throws(()=>m.start({requestKey:key}),e=>e.status===400);
 const db=new DatabaseSync(file);db.exec("CREATE TRIGGER qa_gd_fail BEFORE INSERT ON jobs BEGIN SELECT RAISE(ABORT,'Fallo sintético'); END");db.close();assert.throws(()=>m.start({requestKey:randomUUID()}),e=>e.status===503);assert.equal(calls,0);assert.equal(m.list().length,0);await m.close();
});
