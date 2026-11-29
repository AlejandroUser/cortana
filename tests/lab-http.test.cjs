const test=require('node:test'),assert=require('node:assert/strict');const {createApp}=require('../src/app.cjs');
async function fixture(t,enabled,securityLabManager){
 const app=createApp({database:':memory:',enableSecurityLab:enabled,securityLabManager,provider:{async generate(){return {reply:'Chat sintético',truncated:false};}},fetcher:async()=>({ok:true,json:async()=>({models:[]})})});
 await new Promise(r=>app.server.listen(0,'127.0.0.1',r));t.after(()=>new Promise(r=>{app.server.closeAllConnections();app.server.close(r);}));
 const base='http://127.0.0.1:'+app.server.address().port;const token=(await(await fetch(base)).text()).match(/name="cortana-token" content="([a-f0-9]+)"/)[1];
 const req=(route,method='GET',body,headers={})=>fetch(base+route,{method,headers:{'Content-Type':'application/json','X-Cortana-Token':token,...headers},...(body?{body:JSON.stringify(body)}:{})});return {app,base,req};
}
test('lab v2 HTTP: apagado no activa herramienta y conserva chat',async t=>{
 const f=await fixture(t,false);for(const [route,method,body] of [['/api/lab/jobs','GET'],['/api/lab/jobs','POST',{}],['/api/lab/security','POST',{}]])assert.equal((await f.req(route,method,body)).status,404);
 assert.equal((await f.req('/api/chat','POST',{message:'Hola sintético'})).status,200);
});
test('lab HTTP jobs: concurrencia, consulta por ID y cancelación terminal confirmada',async t=>{
 const {createLabManager}=require('../docs/areas/00-direccion/laboratorio/herramienta.cjs');const pending=new Map();const manager=createLabManager({execute:args=>new Promise((resolve,reject)=>pending.set(args.id,{resolve,reject}))});
 const f=await fixture(t,true,manager);const create=async()=>{const r=await f.req('/api/lab/jobs','POST',{});assert.equal(r.status,202);return (await r.json()).job;};
 const a=await create(),b=await create();assert.equal((await f.req('/api/lab/jobs','POST',{})).status,409);
 assert.equal((await f.req('/api/lab/jobs/'+a.id+'/cancel','POST',{extra:true})).status,400);
 const cancel=await f.req('/api/lab/jobs/'+a.id+'/cancel','POST',{});assert.equal(cancel.status,202);assert.equal((await cancel.json()).job.status,'cancelling');
 pending.get(b.id).resolve({jobId:b.id});await manager.wait(b.id);assert.equal((await(await f.req('/api/lab/jobs/'+b.id)).json()).job.result.jobId,b.id);
 pending.get(a.id).reject(Error('closed'));await manager.wait(a.id);const terminal=await f.req('/api/lab/jobs/'+a.id+'/cancel','POST',{});assert.equal(terminal.status,200);assert.equal((await terminal.json()).job.status,'cancelled');
 assert.deepEqual((await(await f.req('/api/lab/jobs')).json()).items.map(j=>j.id),[b.id,a.id]);await manager.close();
});
test('lab v2 HTTP: protección, lista vacía, ID y cuerpos inválidos sin procesos',async t=>{
 const f=await fixture(t,true);const health=await(await fetch(f.base+'/api/health')).json();if(health.securityLabAvailable!==true){t.skip('API jobs v2 pendiente; no aceptada');return;}
 assert.equal((await fetch(f.base+'/api/lab/jobs')).status,403);assert.equal((await f.req('/api/lab/jobs','POST',{}, {Origin:'https://example.com'})).status,403);
 assert.deepEqual((await(await f.req('/api/lab/jobs')).json()).items,[]);
 for(const body of [{path:'NO-USAR'},{command:'NO-EJECUTAR'},{model:'NO-CAMBIAR'},{extra:true}])assert.equal((await f.req('/api/lab/jobs','POST',body)).status,400);
 assert.equal((await f.req('/api/lab/jobs/11111111-1111-4111-8111-111111111111')).status,404);
 assert.equal((await f.req('/api/lab/jobs/11111111-1111-4111-8111-111111111111/cancel','POST',{})).status,404);
});
test('lab v3 HTTP: páginas, archivo/restauración y export attachment autenticado',async t=>{
 const {createLabManager}=require('../docs/areas/00-direccion/laboratorio/herramienta.cjs');const manager=createLabManager({execute:async({id})=>({jobId:id,tool:'security-lab',results:[],modelCalls:0,guaranteesSecurity:false})});const f=await fixture(t,true,manager);
 const a=manager.start();await manager.wait(a.id);const b=manager.start();await manager.wait(b.id);
 for(const query of ['?page=0','?page=1.5','?pageSize=51','?pageSize=0','?archived=otro','?extra=1','?page=1&page=2'])assert.equal((await f.req('/api/lab/jobs'+query)).status,400);
 const p=await(await f.req('/api/lab/jobs?pageSize=1')).json();assert.equal(p.total,2);assert.equal(p.totalPages,2);assert.equal(p.items[0].id,b.id);
 assert.deepEqual((await(await f.req('/api/lab/jobs?page=99')).json()).items,[]);
 assert.equal((await f.req('/api/lab/jobs/'+a.id+'/archive','POST',{extra:true})).status,400);
 for(let i=0;i<2;i++)assert.equal((await f.req('/api/lab/jobs/'+a.id+'/archive','POST',{})).status,200);
 assert.equal((await(await f.req('/api/lab/jobs?archived=active')).json()).total,1);assert.equal((await(await f.req('/api/lab/jobs?archived=archived')).json()).items[0].id,a.id);
 const out=await f.req('/api/lab/jobs/'+a.id+'/export');assert.equal(out.status,200);assert.match(out.headers.get('content-type'),/application\/json/);assert.equal(out.headers.get('content-disposition'),'attachment; filename="cortana-lab-'+a.id+'.json"');const json=await out.json();assert.equal(json.formatVersion,1);assert.equal(json.job.id,a.id);assert.equal(json.job.archived,true);assert.ok(!Object.keys(json.job).some(k=>/pid|path|signal|controller/i.test(k)));
 assert.equal((await fetch(f.base+'/api/lab/jobs/'+a.id+'/export')).status,403);
 assert.equal((await f.req('/api/lab/jobs/'+a.id+'/restore','POST',{})).status,200);assert.equal((await(await f.req('/api/lab/jobs')).json()).total,2);await manager.close();
});
test('GD01 HTTP: cabecera normalizada, reintentos, validación cuerpo y secreto interno',async t=>{
 const {randomUUID}=require('node:crypto'),{createLabManager}=require('../docs/areas/00-direccion/laboratorio/herramienta.cjs');let calls=0;const manager=createLabManager({maxJobs:1,execute:async({id})=>{calls++;return {jobId:id};}});const f=await fixture(t,true,manager),key=randomUUID();
 const responses=await Promise.all(Array.from({length:4},(_,i)=>f.req('/api/lab/jobs','POST',{}, {'Idempotency-Key':i%2?key.toUpperCase():key})));
 const jobs=[];for(const r of responses){assert.equal(r.status,202);jobs.push((await r.json()).job);}assert.equal(new Set(jobs.map(j=>j.id)).size,1);const id=jobs[0].id;await manager.wait(id);assert.equal(calls,1);
 assert.equal((await f.req('/api/lab/jobs','POST',{}, {'Idempotency-Key':'invalid'})).status,400);assert.equal((await f.req('/api/lab/jobs','POST',{requestKey:key},{'Idempotency-Key':key})).status,400);assert.equal((await f.req('/api/lab/jobs','POST',[],{'Idempotency-Key':key})).status,400);
 assert.equal((await f.req('/api/lab/jobs','POST',{})).status,409);manager.archive(id,true);const retry=await(await f.req('/api/lab/jobs','POST',{}, {'Idempotency-Key':key})).json();assert.equal(retry.job.id,id);assert.equal(retry.job.archived,true);
 const exported=await(await f.req('/api/lab/jobs/'+id+'/export')).text();assert.ok(!exported.includes(key));assert.ok(!JSON.stringify(retry).includes('requestKey'));await manager.close();
});
