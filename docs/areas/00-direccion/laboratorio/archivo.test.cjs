const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {createLabManager}=require('./herramienta.cjs');
test('archivo libera cupo sin borrar resultado; restauración respeta límite',async()=>{
 const m=createLabManager({maxJobs:1,execute:async({id})=>({jobId:id,results:[]})});
 const a=m.start();await m.wait(a.id);assert.throws(()=>m.start(),e=>e.status===409);
 assert.equal(m.archive(a.id,true).archived,true);assert.equal(m.archive(a.id,true).archived,true);
 const b=m.start();await m.wait(b.id);assert.throws(()=>m.archive(a.id,false),e=>e.status===409);
 assert.equal(m.get(a.id).result.jobId,a.id);assert.equal(m.exportJob(a.id).job.archived,true);
 m.archive(b.id,true);assert.equal(m.archive(a.id,false).archived,false);await m.close();
});
test('paginación no modifica resultados y archivo/exportación activos no permitidos',async()=>{
 let finish;const m=createLabManager({execute:()=>new Promise(r=>{finish=r;})});const a=m.start();await Promise.resolve();
 assert.throws(()=>m.archive(a.id,true),e=>e.status===409);assert.throws(()=>m.exportJob(a.id),e=>e.status===409);
 finish({jobId:a.id});await m.wait(a.id);
 assert.equal(m.page({pageSize:1}).totalPages,1);assert.deepEqual(m.page({page:2,pageSize:1}).items,[]);
 assert.throws(()=>m.page({pageSize:51}),e=>e.status===400);assert.throws(()=>m.page({archived:'other'}),e=>e.status===400);
 m.archive(a.id,true);assert.equal(m.page().total,0);assert.equal(m.page({archived:'archived'}).total,1);assert.equal(m.page({archived:'all'}).total,1);await m.close();
});
test('archivo persiste tras reabrir y exportación no incluye PID interno',async t=>{
 const base=path.resolve(__dirname,'../../../../.local/lab-tests');fs.mkdirSync(base,{recursive:true});const dir=fs.mkdtempSync(path.join(base,'archive-'));
 t.after(()=>{assert.equal(path.dirname(path.resolve(dir)),base);fs.rmSync(dir,{recursive:true,force:true});});
 const persistenceFile=path.join(dir,'jobs.sqlite');let m=createLabManager({persistenceFile,execute:async({id})=>({jobId:id,scope:'fixed-synthetic-project',results:[]})});
 const j=m.start();await m.wait(j.id);m.archive(j.id,true);await m.close();
 m=createLabManager({persistenceFile});assert.equal(m.get(j.id).archived,true);const exported=m.exportJob(j.id);
 assert.equal(exported.job.result.jobId,j.id);assert.ok(!JSON.stringify(exported).includes('child_pid'));assert.ok(!Object.hasOwn(exported.job,'pid'));assert.equal(exported.formatVersion,1);await m.close();
});
