const test=require('node:test'),assert=require('node:assert/strict');
const {mkdtempSync,rmSync,mkdirSync}=require('node:fs');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const {DatabaseSync}=require('node:sqlite');
const {createLabManager}=require('./herramienta.cjs');
function location(t){const base=path.resolve(__dirname,'../../../../.local/lab-tests');mkdirSync(base,{recursive:true});const dir=mkdtempSync(path.join(base,'history-'));t.after(()=>{assert.equal(path.dirname(path.resolve(dir)),base);rmSync(dir,{recursive:true,force:true});});return path.join(dir,'jobs.sqlite');}
test('persistencia conserva resultado tras cierre/reapertura sin ejecutar ni mutar snapshots',async t=>{
 const file=location(t);const m=createLabManager({persistenceFile:file,execute:async({id})=>({jobId:id,results:[]})});
 const job=m.start(),done=await m.wait(job.id);done.result.results.push('alterado');assert.deepEqual(m.get(job.id).result.results,[]);await m.close();
 let calls=0;const reopened=createLabManager({persistenceFile:file,execute:async()=>{calls++;}});assert.equal(reopened.get(job.id).status,'completed');assert.equal(calls,0);assert.deepEqual(reopened.get(job.id).result.results,[]);await reopened.close();
});
test('segundo propietario vivo no modifica historial',async t=>{
 const file=location(t);const m=createLabManager({persistenceFile:file});assert.throws(()=>createLabManager({persistenceFile:file}),/otro gestor/);await m.close();
});
test('reinicio abrupto recupera running como fallo sin reintentar',async t=>{
 const file=location(t),moduleFile=path.join(__dirname,'herramienta.cjs');
 const source=`const {createLabManager}=require(${JSON.stringify(moduleFile)});const m=createLabManager({persistenceFile:${JSON.stringify(file)},execute:()=>new Promise(()=>{})});const job=m.start();process.stdout.write(job.id);process.exit(0);`;
 const id=execFileSync(process.execPath,['-e',source],{encoding:'utf8',windowsHide:true}).trim();
 let calls=0;const m=createLabManager({persistenceFile:file,execute:async()=>{calls++;}});const job=m.get(id);assert.equal(job.status,'failed');assert.equal(job.result,null);assert.match(job.error,/Interrumpido/);assert.equal(calls,0);await m.close();
});
test('un proceso previo aún vivo bloquea recuperación sin matarlo',async t=>{
 const file=location(t);const m=createLabManager({persistenceFile:file,execute:async()=>({})});const job=m.start();await m.wait(job.id);await m.close();
 const db=new DatabaseSync(file);const payload=JSON.parse(db.prepare('SELECT payload FROM jobs').get().payload);payload.status='running';db.prepare('UPDATE jobs SET payload=?,child_pid=?').run(JSON.stringify(payload),process.pid);db.close();
 assert.throws(()=>createLabManager({persistenceFile:file}),/posiblemente activo/);assert.doesNotThrow(()=>process.kill(process.pid,0));
});
test('version ajena se rechaza sin migración y fallo no guarda resultado exitoso',async t=>{
 const file=location(t);const m=createLabManager({persistenceFile:file,execute:async()=>{throw Error('dato privado sintético');}});const j=m.start();await m.wait(j.id);await m.close();
 const reopened=createLabManager({persistenceFile:file});assert.equal(reopened.get(j.id).status,'failed');assert.equal(reopened.get(j.id).result,null);assert.doesNotMatch(reopened.get(j.id).error,/privado/);await reopened.close();
 const db=new DatabaseSync(file);db.exec('PRAGMA user_version=3');db.close();assert.throws(()=>createLabManager({persistenceFile:file}),/Versión/);
 const check=new DatabaseSync(file);assert.equal(check.prepare('PRAGMA user_version').get().user_version,3);check.close();
});
