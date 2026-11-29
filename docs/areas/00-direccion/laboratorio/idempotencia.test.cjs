const test=require('node:test'),assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
const {mkdtempSync,mkdirSync,rmSync}=require('node:fs');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const {DatabaseSync}=require('node:sqlite');
const {createLabManager}=require('./herramienta.cjs');
const {createApp}=require('../../../../src/app.cjs');
function location(t){const base=path.resolve(__dirname,'../../../../.local/lab-tests');mkdirSync(base,{recursive:true});const dir=mkdtempSync(path.join(base,'dedup-'));t.after(()=>{assert.equal(path.dirname(dir),base);rmSync(dir,{recursive:true,force:true});});return path.join(dir,'jobs.sqlite');}
test('repetición simultánea devuelve ID original antes de cuota y ejecuta una vez',async()=>{
 let calls=0;const m=createLabManager({maxActive:1,maxJobs:1,execute:async()=>{calls++;return {};}}),key=randomUUID();
 const [a,b]=await Promise.all([Promise.resolve().then(()=>m.start({requestKey:key})),Promise.resolve().then(()=>m.start({requestKey:key.toUpperCase()}))]);
 assert.equal(a.id,b.id);await m.wait(a.id);assert.equal(calls,1);assert.equal(m.list().length,1);assert.throws(()=>m.start({requestKey:randomUUID()}),e=>e.status===409);await m.close();
});
test('asociación sobrevive archivo y reapertura; registros sin clave siguen válidos; no exporta claves',async t=>{
 const file=location(t),key=randomUUID();let calls=0;let m=createLabManager({persistenceFile:file,execute:async()=>{calls++;return {};}});
 const legacy=m.start();await m.wait(legacy.id);const j=m.start({requestKey:key});await m.wait(j.id);m.archive(j.id,true);
 assert.ok(!JSON.stringify(m.exportJob(j.id)).includes(key));await m.close();
 m=createLabManager({persistenceFile:file,execute:async()=>{calls++;}});
 assert.equal(m.start({requestKey:key}).id,j.id);assert.equal(m.get(j.id).archived,true);assert.equal(m.get(legacy.id).status,'completed');assert.equal(calls,2);await m.close();
});
test('reinicio abrupto conserva clave y devuelve interrumpido sin ejecutar',async t=>{
 const file=location(t),key=randomUUID();
 const script=`const {createLabManager}=require(${JSON.stringify(path.join(__dirname,'herramienta.cjs'))});const m=createLabManager({persistenceFile:${JSON.stringify(file)},execute:()=>new Promise(()=>{})});console.log(m.start({requestKey:${JSON.stringify(key)}}).id);process.exit(0);`;
 const id=execFileSync(process.execPath,['-e',script],{encoding:'utf8',windowsHide:true}).trim();let calls=0;
 const m=createLabManager({persistenceFile:file,execute:async()=>{calls++;}});const j=m.start({requestKey:key});assert.equal(j.id,id);assert.equal(j.status,'failed');assert.equal(calls,0);await m.close();
});
test('cancelado y fallido no se reejecutan; claves inválidas no ejecutan',async()=>{
 const m=createLabManager({execute:async({signal})=>{signal.throwIfAborted();throw Error('fallo');}});
 for(const key of ['',[],null,'a'.repeat(36)])assert.throws(()=>m.start({requestKey:key}),e=>e.status===400);
 const key=randomUUID(),a=m.start({requestKey:key});m.cancel(a.id);await m.wait(a.id);assert.equal(m.start({requestKey:key}).status,'cancelled');
 const other=randomUUID(),b=m.start({requestKey:other});await m.wait(b.id);assert.equal(m.start({requestKey:other}).status,'failed');assert.equal(m.list().length,2);await m.close();
});
test('historial con asociaciones duplicadas se rechaza sin iniciar',async t=>{
 const file=location(t),m=createLabManager({persistenceFile:file,execute:async()=>({})});for(let i=0;i<2;i++)await m.wait(m.start().id);await m.close();
 const db=new DatabaseSync(file),key=randomUUID();for(const row of db.prepare('SELECT * FROM jobs').all()){const payload={...JSON.parse(row.payload),requestKey:key};db.prepare('UPDATE jobs SET payload=? WHERE id=?').run(JSON.stringify(payload),row.id);}db.close();assert.throws(()=>createLabManager({persistenceFile:file}),/Asociación/);
});
test('HTTP: respuesta perdida se recupera, parámetros extras y claves inválidas fallan antes de crear',async t=>{
 let calls=0;const manager=createLabManager({execute:async()=>{calls++;return {};}});
 const app=createApp({database:':memory:',enableSecurityLab:true,securityLabManager:manager});
 await new Promise(r=>app.server.listen(0,'127.0.0.1',r));t.after(async()=>{await manager.close();await new Promise(r=>app.server.close(r));});
 const base='http://127.0.0.1:'+app.server.address().port,html=await(await fetch(base)).text(),token=html.match(/name="cortana-token" content="([a-f0-9]+)"/)[1],key=randomUUID();
 const post=(body={},k=key,auth=token)=>fetch(base+'/api/lab/jobs',{method:'POST',headers:{'Content-Type':'application/json','X-Cortana-Token':auth,'Idempotency-Key':k},body:JSON.stringify(body)});
 await post(); // El cliente descarta deliberadamente la primera respuesta.
 const r=await post();assert.equal(r.status,202);const result=await r.json();assert.equal(result.job.id,manager.list()[0].id);await manager.wait(result.job.id);assert.equal(calls,1);
 assert.equal((await post({path:'otro'})).status,400);assert.equal((await post({},'invalid')).status,400);assert.equal((await post({},randomUUID(),'invalid')).status,403);assert.equal(manager.list().length,1);
});
