const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs/promises'),path=require('node:path');
const {createLabManager,processFile}=require('./herramienta.cjs');
test('cancelar espera cierre y es idempotente; nunca conserva resultado',async()=>{
 let finish;const manager=createLabManager({execute:()=>new Promise(r=>{finish=r;})});
 const job=manager.start();await Promise.resolve();
 assert.equal(manager.cancel(job.id).status,'cancelling');assert.equal(manager.cancel(job.id).status,'cancelling');
 finish({unexpected:true});const end=await manager.wait(job.id);
 assert.equal(end.status,'cancelled');assert.equal(end.result,null);assert.ok(end.finishedAt);
 assert.equal(manager.cancel(job.id).status,'cancelled');
});
test('límite activo y total; fallo no publica éxito; aislamiento gestores',async()=>{
 let finish;const a=createLabManager({maxActive:1,maxJobs:1,execute:()=>new Promise(r=>{finish=r;})});
 const b=createLabManager({execute:async()=>{throw Error('SECRETO sintético');}});
 const j=a.start();await Promise.resolve();assert.throws(()=>a.start(),e=>e.status===409);
 assert.throws(()=>b.get(j.id),e=>e.status===404);
 const k=b.start();const failed=await b.wait(k.id);assert.equal(failed.status,'failed');assert.equal(failed.result,null);assert.ok(!failed.error.includes('SECRETO'));
 finish({ok:true});await a.wait(j.id);assert.throws(()=>a.start(),e=>e.status===409);
});
test('timeout espera terminación y no se presenta como cancelación del usuario',async()=>{
 const m=createLabManager({timeoutMs:20,execute:({signal})=>new Promise((resolve,reject)=>signal.addEventListener('abort',()=>setTimeout(()=>reject(Error('closed')),20),{once:true}))});
 const job=m.start();const end=await m.wait(job.id);assert.equal(end.status,'timed_out');assert.equal(end.result,null);
});
test('cancelación real confirma proceso Python terminado antes de estado final',async()=>{
 let pid,ready;const started=new Promise(r=>{ready=r;});
 const m=createLabManager({execute:args=>processFile(['-c','import time; time.sleep(30)'],{...args,onPid:value=>{if(value){pid=value;ready();}}})});
 const j=m.start();await started;assert.ok(pid);m.cancel(j.id);
 const end=await m.wait(j.id);assert.equal(end.status,'cancelled');
 assert.throws(()=>process.kill(pid,0),e=>e.code==='ESRCH');
});
test('dos analisis reales generan artefactos independientes entre instancias',async()=>{
 const a=createLabManager(),b=createLabManager();const x=a.start(),y=b.start();assert.notEqual(x.id,y.id);
 const [one,two]=await Promise.all([a.wait(x.id),b.wait(y.id)]);
 assert.equal(one.status,'completed');assert.equal(two.status,'completed');
 assert.equal(one.result.jobId,x.id);assert.equal(two.result.jobId,y.id);
 const root=path.resolve(__dirname,'../../../..');
 for(const id of [x.id,y.id])for(const v of ['antes','despues']){
   const document=JSON.parse(await fs.readFile(path.join(root,'.local/lab-runs',id,v+'.sarif.json'),'utf8'));assert.equal(document.version,'2.1.0');
 }
});
