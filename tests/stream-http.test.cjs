const test=require('node:test');const assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');const {createApp}=require('../src/app.cjs');
async function fixture(t,generateStream,enableStreaming=true){
 const seen=[];const app=createApp({database:':memory:',enableStreaming,provider:{async generate({messages}){seen.push(messages);return {reply:'JSON sintético',truncated:false};},generateStream},fetcher:async()=>({ok:true,json:async()=>({models:[]})})});
 await new Promise(r=>app.server.listen(0,'127.0.0.1',r));t.after(()=>new Promise(r=>{app.server.closeAllConnections();app.server.close(r);}));
 const base='http://127.0.0.1:'+app.server.address().port;const token=(await(await fetch(base)).text()).match(/name="cortana-token" content="([a-f0-9]+)"/)[1];
 const request=(route,body,extra={})=>fetch(base+route,{method:'POST',headers:{'Content-Type':'application/json','X-Cortana-Token':token,...extra},body:JSON.stringify(body)});
 return {app,base,request,seen};
}
async function events(response){assert.match(response.headers.get('content-type'),/application\/x-ndjson/);return (await response.text()).trim().split('\n').map(JSON.parse);}
test('stream HTTP: desactivado preserva JSON',async t=>{
 const f=await fixture(t,async function*(){assert.fail('no llamar');},false);
 assert.equal((await f.request('/api/chat/stream',{message:'x',requestId:randomUUID()})).status,404);
 assert.equal((await f.request('/api/chat',{message:'x'})).status,200);
});
test('stream HTTP v1: identidad, commit y guardado explícito',async t=>{
 let calls=0;const f=await fixture(t,async function*(){calls++;yield {type:'delta',text:' á🙂 '};yield {type:'done',truncated:true,metrics:{totalMs:1}};});
 const health=await(await fetch(f.base+'/api/health')).json();if(health.streamingAvailable!==true){t.skip('ruta progresiva pendiente, no aceptada');return;}
 const requestId=randomUUID(),session=randomUUID();const es=await events(await f.request('/api/chat/stream',{message:'Pregunta sintética',requestId,session}));
 assert.deepEqual(es.map(e=>e.type),['start','delta','complete']);es.forEach((e,i)=>{assert.equal(e.seq,i);assert.equal(e.v,1);assert.equal(e.requestId,requestId);assert.equal(e.session,session);assert.equal(e.metrics,undefined);});
 assert.equal(es.at(-1).reply,'á🙂');assert.equal(es.at(-1).contextCommitted,true);
 await f.request('/api/chat',{message:'Siguiente',session});assert.ok(f.seen[0].some(m=>m.role==='assistant'&&m.content==='á🙂'));
 const saved=await events(await f.request('/api/chat/stream',{message:'recuerda: Dato sintético',requestId:randomUUID(),session:randomUUID()}));
 assert.deepEqual(saved.map(e=>e.type),['start','complete']);assert.ok(saved.at(-1).saved);assert.equal(saved.at(-1).contextCommitted,false);assert.equal(calls,1);
 assert.equal((await f.request('/api/chat/stream',{message:'x'})).status,400);
 assert.equal((await f.request('/api/chat/stream',{message:'x',requestId:randomUUID()},{Origin:'https://example.com'})).status,403);
});
for(const outcome of ['error','memoria'])test(`stream HTTP: ${outcome} no confirma parcial`,async t=>{
 let release,started;const ready=new Promise(r=>started=r);const gate=new Promise(r=>release=r);
 const f=await fixture(t,async function*(){yield {type:'delta',text:'PARCIAL-SINTETICO'};started();await gate;if(outcome==='error')throw Error('SECRETO-SINTETICO');yield {type:'done',truncated:false};});
 if(!(await(await fetch(f.base+'/api/health')).json()).streamingAvailable){t.skip('ruta progresiva pendiente');return;}
 const session=randomUUID();const response=await f.request('/api/chat/stream',{message:'Pregunta',session,requestId:randomUUID()});await ready;
 if(outcome==='memoria')await f.request('/api/memories',{content:'Cambio sintético'});release();
 const es=await events(response);assert.equal(es.at(-1).type,outcome==='error'?'error':'invalidated');assert.ok(!JSON.stringify(es).includes('SECRETO-SINTETICO'));
 await f.request('/api/chat',{message:'Después',session});assert.ok(!JSON.stringify(f.seen[0]).includes('PARCIAL-SINTETICO'));
});
test('stream HTTP: desconexión aborta, libera sesión y no conserva parcial',async t=>{
 let aborted;const stopped=new Promise(r=>aborted=r);
 const f=await fixture(t,async function*({signal}){yield {type:'delta',text:'NO-CONSERVAR'};await new Promise(resolve=>{const stop=()=>{aborted();resolve();};if(signal.aborted)stop();else signal.addEventListener('abort',stop,{once:true});});});
 if(!(await(await fetch(f.base+'/api/health')).json()).streamingAvailable){t.skip('ruta pendiente');return;}
 const session=randomUUID();const response=await f.request('/api/chat/stream',{message:'Interrumpir',requestId:randomUUID(),session});
 const reader=response.body.getReader();await reader.read();await reader.cancel();
 await Promise.race([stopped,new Promise((_,reject)=>{const timer=setTimeout(()=>reject(Error('No abortó al desconectar')),2000);timer.unref();})]);
 await new Promise(r=>setImmediate(r));const next=await f.request('/api/chat',{message:'Después',session});assert.equal(next.status,200);assert.ok(!JSON.stringify(f.seen[0]).includes('NO-CONSERVAR'));
});
for(const phase of ['antes','entre','final'])test(`stream HTTP: olvido ${phase} invalida sin commit ni sesión resucitada`,async t=>{
 let release,notify;const gate=new Promise(r=>release=r),ready=new Promise(r=>notify=r);
 const f=await fixture(t,async function*(){
  if(phase!=='antes')yield {type:'delta',text:'PARCIAL-OLVIDADO'};
  if(phase==='final')yield {type:'done',truncated:false};
  notify();await gate;
  if(phase==='antes')yield {type:'delta',text:'PARCIAL-OLVIDADO'};
  if(phase!=='final')yield {type:'done',truncated:false};
 });
 if(!(await(await fetch(f.base+'/api/health')).json()).streamingAvailable){t.skip('ruta pendiente');return;}
 const item=f.app.memory.save('Recuerdo sintético');const session=randomUUID();
 const response=await f.request('/api/chat/stream',{message:'Pregunta',session,requestId:randomUUID()});await ready;
 assert.equal((await f.request('/api/chat',{message:'Doble',session})).status,409);
 const deletion=await fetch(f.base+'/api/memories/'+item.id,{method:'DELETE',headers:{'Content-Type':'application/json','X-Cortana-Token':(await(await fetch(f.base)).text()).match(/name="cortana-token" content="([a-f0-9]+)"/)[1]},body:'{}'});assert.equal(deletion.status,200);release();
 const es=await events(response);assert.equal(es.at(-1).type,'invalidated');assert.ok(!es.some(e=>e.type==='complete'));
 await f.request('/api/chat',{message:'Después',session});assert.ok(!JSON.stringify(f.seen[0]).includes('PARCIAL-OLVIDADO'));
});
