const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');const {randomUUID}=require('node:crypto');const {DatabaseSync}=require('node:sqlite');
const {createApp}=require('../src/app.cjs');const {createBlueManager}=require('../docs/areas/00-direccion/agentes/sigma/gestor-blue.cjs');
const closers=new Map();
function tempFile(t){const base=path.resolve(__dirname,'../.local/blue-tests');fs.mkdirSync(base,{recursive:true});const dir=fs.mkdtempSync(path.join(base,'qa-http-'));const file=path.join(dir,'synthetic.sqlite');t.after(async()=>{for(const close of closers.get(file)||[])await close();closers.delete(file);assert.equal(path.dirname(dir),base);fs.rmSync(dir,{recursive:true,force:true});});return file;}
async function fixture(t,{enabled=true,file=tempFile(t)}={}){
 const blue=createBlueManager({persistenceFile:file});let calls=0;
 const app=createApp({database:':memory:',enableBlueLab:enabled,blueManager:blue,bluePersistence:file,provider:{async generate(){calls++;throw Error('No modelo');}},fetcher:async()=>({ok:true,json:async()=>({models:[]})})});
 await new Promise(r=>app.server.listen(0,'127.0.0.1',r));let closed=false;const close=async()=>{if(closed)return;closed=true;app.server.closeAllConnections();await new Promise(r=>app.server.close(r));await blue.close();};closers.set(file,[...(closers.get(file)||[]),close]);t.after(close);
 const base='http://127.0.0.1:'+app.server.address().port;const token=(await(await fetch(base)).text()).match(/name="cortana-token" content="([a-f0-9]+)"/)[1];
 const req=(route,method='GET',body,headers={})=>fetch(base+route,{method,headers:{'Content-Type':'application/json','X-Cortana-Token':token,...headers},...(body!==undefined?{body:JSON.stringify(body)}:{})});return {blue,file,base,req,close,calls:()=>calls};
}
test('Blue HTTP: apagado404 y salud sin capacidad',async t=>{
 const f=await fixture(t,{enabled:false});const health=await(await fetch(f.base+'/api/health')).json();assert.equal(health.blueLabAvailable,false);assert.equal(health.blueIdempotencyAvailable,false);
 for(const [route,method,body] of [['/api/blue/jobs','GET'],['/api/blue/jobs','POST',{}]])assert.equal((await f.req(route,method,body)).status,404);assert.equal(f.blue.list().length,0);
});
test('Blue HTTP: token/origen/host, extras y parámetros inválidos no ejecutan',async t=>{
 const f=await fixture(t);const health=await(await fetch(f.base+'/api/health')).json();assert.equal(health.blueLabAvailable,true);assert.equal(health.blueIdempotencyAvailable,true);
 assert.equal((await fetch(f.base+'/api/blue/jobs')).status,403);assert.equal((await f.req('/api/blue/jobs','POST',{}, {Origin:'https://example.com'})).status,403);
 const hostStatus=await new Promise((resolve,reject)=>{const req=require('node:http').get(f.base+'/api/blue/jobs',{headers:{Host:'example.com:80'}},r=>{r.resume();resolve(r.statusCode);});req.on('error',reject);});assert.equal(hostStatus,403);
 for(const body of [{events:[]},{path:'NO-USAR'},{command:'NO-EJECUTAR'},[],null])assert.equal((await f.req('/api/blue/jobs','POST',body)).status,400);
 assert.equal((await f.req('/api/blue/jobs','POST',{}, {'Idempotency-Key':'invalid'})).status,400);
 for(const suffix of ['?page=0','?pageSize=51','?archived=otro','?extra=1','?page=1&page=2'])assert.equal((await f.req('/api/blue/jobs'+suffix)).status,400);
 assert.equal((await f.req('/api/blue/jobs/'+randomUUID())).status,404);assert.equal(f.blue.list().length,0);assert.equal(f.calls(),0);
});
test('Blue HTTP real: mismo UUID un ID, detalle, archivo/export y reopen sin campaña nueva',async t=>{
 const file=tempFile(t),key=randomUUID();const f=await fixture(t,{file});
 const rs=await Promise.all([f.req('/api/blue/jobs','POST',{}, {'Idempotency-Key':key}),f.req('/api/blue/jobs','POST',{}, {'Idempotency-Key':key.toUpperCase()})]);const jobs=[];for(const r of rs){assert.equal(r.status,202);jobs.push((await r.json()).job);}assert.equal(jobs[0].id,jobs[1].id);const id=jobs[0].id,end=await f.blue.wait(id);assert.equal(end.status,'completed');assert.equal(end.result.tool,'blue-sigma');assert.equal(end.result.scope,'fixed-synthetic-events');assert.equal(end.result.passed,10);
 assert.equal((await(await f.req('/api/blue/jobs/'+id)).json()).job.id,id);assert.equal(f.blue.list().length,1);
 assert.equal((await f.req('/api/blue/jobs/'+id+'/archive','POST',{})).status,200);const exported=await f.req('/api/blue/jobs/'+id+'/export');assert.equal(exported.status,200);assert.match(exported.headers.get('content-disposition'),/attachment/);const text=await exported.text(),data=JSON.parse(text);assert.equal(data.tool,'blue-sigma');assert.equal(data.scope,'fixed-synthetic-events');assert.ok(!text.includes(key));assert.equal(f.calls(),0);await f.close();
 const reopened=await fixture(t,{file});const retry=await reopened.req('/api/blue/jobs','POST',{}, {'Idempotency-Key':key});assert.equal(retry.status,202);const previous=(await retry.json()).job;assert.equal(previous.id,id);assert.equal(previous.status,'completed');assert.equal(previous.archived,true);assert.equal(reopened.blue.list().length,1);
 assert.equal((await reopened.req('/api/blue/jobs/'+id+'/restore','POST',{})).status,200);assert.equal((await(await reopened.req('/api/blue/jobs')).json()).total,1);
});
test('Blue HTTP cancelación: resultado terminal confirmado, PID cerrado y clave preservada',async t=>{
 const f=await fixture(t),key=randomUUID();const created=await f.req('/api/blue/jobs','POST',{}, {'Idempotency-Key':key});assert.equal(created.status,202);const j=(await created.json()).job;
 const db=new DatabaseSync(f.file,{readOnly:true});const pid=db.prepare('SELECT child_pid FROM jobs WHERE id=?').get(j.id).child_pid;db.close();
 assert.ok(pid>0,'el caso requiere observar hijo activo antes de cancelar');const response=await f.req('/api/blue/jobs/'+j.id+'/cancel','POST',{});assert.equal(response.status,202);const end=await f.blue.wait(j.id);assert.equal(end.status,'cancelled');assert.equal(end.result,null);assert.throws(()=>process.kill(pid,0),e=>e.code==='ESRCH');
 const retry=(await(await f.req('/api/blue/jobs','POST',{}, {'Idempotency-Key':key})).json()).job;assert.equal(retry.id,j.id);assert.equal(retry.status,end.status);assert.equal(f.blue.list().length,1);assert.equal(f.calls(),0);
});
