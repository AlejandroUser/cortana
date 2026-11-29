const test=require('node:test');
const assert=require('node:assert/strict');
const {createApp}=require('../../../src/app.cjs');
async function fixture(t,generateStream,enableStreaming=true){
  const app=createApp({database:':memory:',enableStreaming,provider:{generate:async()=>({reply:'No progresivo',truncated:false}),generateStream}});
  await new Promise(resolve=>app.server.listen(0,'127.0.0.1',resolve));
  t.after(()=>new Promise(resolve=>app.server.close(resolve)));
  const base='http://127.0.0.1:'+app.server.address().port;
  const html=await(await fetch(base)).text();const token=html.match(/name="cortana-token" content="([a-f0-9]+)"/)[1];
  const request=(route,body)=>fetch(base+route,{method:'POST',headers:{'Content-Type':'application/json','X-Cortana-Token':token},body:JSON.stringify(body)});
  const stream=()=>request('/api/chat/stream',{message:'Prueba sintética',requestId:'11111111-1111-4111-8111-111111111111',session:'22222222-2222-4222-8222-222222222222'});
  return {app,request,stream};
}
const events=async r=>(await r.text()).trim().split('\n').map(x=>JSON.parse(x));
test('DIR07: sucesión progresiva y terminal con commit',async t=>{
  const f=await fixture(t,async function*(){yield {type:'delta',text:' á'};yield {type:'delta',text:' Ω '};yield {type:'done',truncated:true};});
  const data=await events(await f.stream());
  assert.deepEqual(data.map(x=>x.type),['start','delta','delta','complete']);
  assert.deepEqual(data.map(x=>x.seq),[0,1,2,3]);assert.equal(data[3].reply,'á Ω');assert.equal(data[3].contextCommitted,true);
});
test('DIR07: memoria cambia entre fragmentos sin éxito tardío',async t=>{
  let next;const wait=new Promise(resolve=>next=resolve);
  const f=await fixture(t,async function*({signal}){yield {type:'delta',text:'Parcial'};await wait;if(!signal.aborted)yield {type:'done',truncated:false};});
  const r=await f.stream();const reader=r.body.getReader();await reader.read();
  await f.request('/api/memories',{content:'Recuerdo sintético'});next();
  let text='';for(;;){const n=await reader.read();if(n.done)break;text+=new TextDecoder().decode(n.value);}
  assert.match(text,/invalidated/);assert.doesNotMatch(text,/complete/);
});
test('DIR07: fallo parcial nunca confirma contexto y ruta apagada devuelve 404',async t=>{
  const generator=async function*(){yield {type:'delta',text:'Parcial'};throw Error('detalle privado ficticio');};
  const f=await fixture(t,generator);const data=await events(await f.stream());
  assert.equal(data.at(-1).type,'error');assert.doesNotMatch(JSON.stringify(data),/detalle privado/);
  const off=await fixture(t,generator,false);assert.equal((await off.stream()).status,404);
});
