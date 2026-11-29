const test=require('node:test'),assert=require('node:assert/strict');
const {createLabManager}=require('../docs/areas/00-direccion/laboratorio/herramienta.cjs');
test('lab manager: dos activos, cancelación espera cierre simulado, ID y resultado aislados',async()=>{
 const pending=new Map();const m=createLabManager({execute:args=>new Promise((resolve,reject)=>pending.set(args.id,{...args,resolve,reject}))});
 const a=m.start(),b=m.start();await Promise.resolve();assert.notEqual(a.id,b.id);assert.throws(()=>m.start(),e=>e.status===409);
 assert.equal(m.cancel(a.id).status,'cancelling');assert.equal(pending.get(a.id).signal.aborted,true);assert.equal(m.cancel(a.id).finishedAt,null);
 pending.get(b.id).resolve({jobId:b.id,synthetic:true});assert.equal((await m.wait(b.id)).status,'completed');assert.equal(m.get(a.id).status,'cancelling');
 pending.get(a.id).resolve({neverPublish:true});const end=await m.wait(a.id);assert.equal(end.status,'cancelled');assert.equal(end.result,null);assert.ok(end.finishedAt);assert.equal(m.cancel(a.id).status,'cancelled');
 assert.equal(m.get(b.id).result.jobId,b.id);assert.deepEqual(m.list().map(j=>j.id),[b.id,a.id]);await m.close();
});
test('lab manager: límite cien, gestores separados y fallo sanitizado',async()=>{
 const m=createLabManager({execute:async({id})=>({jobId:id})});
 for(let i=0;i<100;i++){const j=m.start();await m.wait(j.id);}assert.equal(m.list().length,100);assert.throws(()=>m.start(),e=>e.status===409);
 const other=createLabManager({execute:async()=>{throw Error('SECRETO-SINTETICO /ruta-privada');}});assert.throws(()=>other.get(m.list()[0].id),e=>e.status===404);
 const j=other.start(),end=await other.wait(j.id);assert.equal(end.status,'failed');assert.equal(end.result,null);assert.doesNotMatch(end.error,/SECRETO|ruta/);assert.equal(other.cancel(j.id).status,'failed');await Promise.all([m.close(),other.close()]);
});
test('lab manager: timeout no confirma hasta cierre; run no convierte fallo en éxito',async t=>{
 t.mock.timers.enable({apis:['setTimeout']});let close;
 const m=createLabManager({timeoutMs:100,execute:()=>new Promise((resolve,reject)=>close=reject)});const j=m.start();await Promise.resolve();t.mock.timers.tick(101);assert.equal(m.get(j.id).status,'cancelling');assert.equal(m.get(j.id).finishedAt,null);
 close(Error('Cierre sintético'));assert.equal((await m.wait(j.id)).status,'timed_out');assert.equal(m.get(j.id).result,null);
 const fail=createLabManager({execute:async()=>{throw Error('fallo');}});await assert.rejects(fail.run(),e=>e.status===503);await Promise.all([m.close(),fail.close()]);
});
