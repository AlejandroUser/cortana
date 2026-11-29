const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {DatabaseSync}=require('node:sqlite'),{randomUUID}=require('node:crypto'),{execFileSync}=require('node:child_process');
const {createBlueManager}=require('./gestor-blue.cjs');
function file(t){const base=path.resolve(__dirname,'../../../../../.local/blue-tests');fs.mkdirSync(base,{recursive:true});const dir=fs.mkdtempSync(path.join(base,'history-'));t.after(()=>{assert.equal(path.dirname(dir),base);fs.rmSync(dir,{recursive:true,force:true});});return path.join(dir,'jobs.sqlite');}
test('Blue real persiste tipo/evidencia y misma clave recupera campaña sin repetir tras reapertura',async t=>{
 const persistenceFile=file(t),key=randomUUID();let m=createBlueManager({persistenceFile});
 const j=m.start({requestKey:key});assert.equal(m.start({requestKey:key}).id,j.id);const end=await m.wait(j.id);assert.equal(end.status,'completed');assert.equal(end.result.tool,'blue-sigma');assert.equal(end.result.passed,10);
 m.archive(j.id,true);const exported=m.exportJob(j.id);assert.equal(exported.tool,'blue-sigma');assert.equal(exported.scope,'fixed-synthetic-events');assert.ok(!JSON.stringify(exported).includes(key));await m.close();m=createBlueManager({persistenceFile});try{const previous=m.start({requestKey:key});assert.equal(previous.id,j.id);assert.equal(previous.status,'completed');assert.equal(previous.archived,true);assert.equal(m.list().length,1);assert.deepEqual(previous.result,end.result);}finally{await m.close();}
});
test('cancelación real espera proceso finalizado y no conserva resultado',async t=>{
 const persistenceFile=file(t),m=createBlueManager({persistenceFile});
 const j=m.start({requestKey:randomUUID()});await Promise.resolve();const db=new DatabaseSync(persistenceFile,{readOnly:true});const pid=db.prepare('SELECT child_pid FROM jobs WHERE id=?').get(j.id).child_pid;db.close();assert.ok(pid>0);
 assert.equal(m.cancel(j.id).status,'cancelling');const end=await m.wait(j.id);assert.equal(end.status,'cancelled');assert.equal(end.result,null);assert.throws(()=>process.kill(pid,0),e=>e.code==='ESRCH');await m.close();
});
test('historial ajeno no se modifica ni se toma como campañas Blue',t=>{
 const persistenceFile=file(t),db=new DatabaseSync(persistenceFile);db.exec('CREATE TABLE unrelated(value TEXT)');db.close();assert.throws(()=>createBlueManager({persistenceFile}));const check=new DatabaseSync(persistenceFile);assert.equal(check.prepare("SELECT count(*) AS n FROM sqlite_master WHERE type='table'").get().n,1);check.close();
});
test('interrupción antes de ejecutar se recupera fallida sin repetir misma clave',async t=>{
 const persistenceFile=file(t),key=randomUUID();const script=`const {createBlueManager}=require(${JSON.stringify(path.join(__dirname,'gestor-blue.cjs'))});const m=createBlueManager({persistenceFile:${JSON.stringify(persistenceFile)}});console.log(m.start({requestKey:${JSON.stringify(key)}}).id);process.exit(0);`;
 const id=execFileSync(process.execPath,['-e',script],{encoding:'utf8',windowsHide:true}).trim();const m=createBlueManager({persistenceFile});try{const j=m.start({requestKey:key});assert.equal(j.id,id);assert.equal(j.status,'failed');assert.equal(j.result,null);assert.equal(m.list().length,1);}finally{await m.close();}
});
