const test=require('node:test'),assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const {createApp}=require('../../../src/app.cjs');
async function setup(t,provider){
 const app=createApp({database:':memory:',enableStreaming:true,provider});
 await new Promise(r=>app.server.listen(0,'127.0.0.1',r));
 t.after(()=>new Promise(r=>{app.server.closeAllConnections();app.server.close(r);}));
 const base='http://127.0.0.1:'+app.server.address().port;
 const token=(await(await fetch(base)).text()).match(/name="cortana-token" content="([a-f0-9]+)"/)[1];
 return {app,post:(route,body)=>fetch(base+route,{method:'POST',headers:{'Content-Type':'application/json','X-Cortana-Token':token},body:JSON.stringify(body)})};
}
test('AI-001: cien sesiones activas conservan exclusión y rechazan nuevas sin llamar motor',async t=>{
 const pending=[];let ready;const full=new Promise(r=>ready=r);let immediate=false,seen;
 const f=await setup(t,{generate:({messages})=>{if(immediate){seen=messages;return Promise.resolve({reply:'siguiente',truncated:false});}return new Promise(r=>{pending.push(r);if(pending.length===100)ready();});}});
 const first=randomUUID(),requests=[f.post('/api/chat',{message:'primera',session:first})];
 for(let i=1;i<100;i++)requests.push(f.post('/api/chat',{message:'otra',session:randomUUID()}));
 await full;
 try{assert.equal((await f.post('/api/chat',{message:'duplicada',session:first})).status,409);assert.equal((await f.post('/api/chat',{message:'sobrecupo',session:randomUUID()})).status,429);assert.equal(pending.length,100);}
 finally{pending.slice().reverse().forEach(r=>r({reply:'respuesta inicial',truncated:false}));}
 assert.ok((await Promise.all(requests)).every(r=>r.status===200));immediate=true;
 assert.equal((await f.post('/api/chat',{message:'continuar',session:first})).status,200);assert.ok(seen.some(m=>m.content==='respuesta inicial'));
 assert.equal((await f.post('/api/chat',{message:'nueva',session:randomUUID()})).status,200);
});
for(const variant of ['terminal','escape','volume'])test('AI-002: productor y lector reales rechazan exceso '+variant+' sin confirmar historial',async t=>{
 let seen;
 const source=variant==='terminal'?'a'.repeat(65500):variant==='escape'?'\u0000'.repeat(12000):'a'.repeat(8000);
 const f=await setup(t,{generate:async({messages})=>{seen=messages;return {reply:'siguiente',truncated:false};},async *generateStream(){
   const size=variant==='terminal'?1000:variant==='escape'?12000:1;for(let i=0;i<source.length;i+=size)yield {type:'delta',text:source.slice(i,i+size)};
   yield {type:'done',truncated:false};
 }});
 const session=randomUUID(),requestId=randomUUID();
 const response=await f.post('/api/chat/stream',{message:'sintética',session,requestId});
 const wire=await response.text();assert.ok(Buffer.byteLength(wire)<=1048576);const lines=wire.trim().split('\n');assert.ok(lines.every(l=>Buffer.byteLength(l)<=65536));
 const events=lines.map(JSON.parse);assert.equal(events.at(-1).type,'error');assert.equal(events.at(-1).code,'OUTPUT_LIMIT');assert.ok(!events.some(e=>e.type==='complete'));
 const ctx=vm.createContext({TextEncoder,TextDecoder,setTimeout,clearTimeout});vm.runInContext(fs.readFileSync(path.join(__dirname,'../../../public/progressive.js'),'utf8'),ctx);
 const terminal=await ctx.readProgressive(new Response(wire,{headers:{'Content-Type':'application/x-ndjson'}}),{session,requestId},()=>{});assert.equal(terminal.type,'error');
 await f.post('/api/chat',{message:'continuar',session});assert.ok(!seen.some(m=>m.role==='assistant'&&m.content===source));
});
test('AI-002: respuesta dentro del límite sigue confirmada y legible',async t=>{
 const source='á🙂'.repeat(8000);const f=await setup(t,{generate:async()=>({reply:'ok',truncated:false}),async *generateStream(){for(let i=0;i<source.length;i+=300)yield {type:'delta',text:source.slice(i,i+300)};yield {type:'done',truncated:false};}});
 const session=randomUUID(),requestId=randomUUID(),r=await f.post('/api/chat/stream',{message:'válida',session,requestId});
 const ctx=vm.createContext({TextEncoder,TextDecoder,setTimeout,clearTimeout});vm.runInContext(fs.readFileSync(path.join(__dirname,'../../../public/progressive.js'),'utf8'),ctx);
 const final=await ctx.readProgressive(r,{session,requestId},()=>{});assert.equal(final.type,'complete');assert.equal(final.reply,source);assert.equal(final.contextCommitted,true);
});
