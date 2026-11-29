const test=require('node:test'),assert=require('node:assert/strict'),{randomUUID}=require('node:crypto');
const {createApp}=require('../../../src/app.cjs');
async function fixture(t){let calls=0;const seen=[];const app=createApp({database:':memory:',enableStreaming:true,provider:{async generate({messages}){calls++;seen.push(messages);return {reply:'Texto sintético',truncated:false};},async *generateStream(){calls++;assert.fail('No modelo stream');}},fetcher:async()=>assert.fail('No consulta externa')});await new Promise(r=>app.server.listen(0,'127.0.0.1',r));t.after(()=>{app.server.closeAllConnections();return new Promise(r=>app.server.close(r));});const base='http://127.0.0.1:'+app.server.address().port;const token=(await(await fetch(base)).text()).match(/name="cortana-token" content="([a-f0-9]+)"/)[1];return {calls:()=>calls,seen,base,async request(message,stream=false,session=randomUUID()){return fetch(base+(stream?'/api/chat/stream':'/api/chat'),{method:'POST',headers:{'Content-Type':'application/json','X-Cortana-Token':token},body:JSON.stringify({message,session,requestId:randomUUID()})});}};}
test('Blue definición: estados por JSON/stream sin motor ni análisis',async t=>{
 const f=await fixture(t);
 for(const stream of [false,true])for(const status of ['match','no_match','unknown']){
  const r=await f.request('/blue significado '+status,stream);assert.equal(r.status,200);const text=await r.text();const result=stream?JSON.parse(text.trim().split('\n').at(-1)):JSON.parse(text);
  assert.equal(result.toolResult.scope,'definition-only');assert.equal(result.toolResult.status,status);assert.equal(result.toolResult.provesSecurity,false);assert.equal(result.contextCommitted,false);assert.deepEqual(result.sources,[]);assert.match(result.reply,/no ejecuta un análisis/);
 }
 assert.equal(f.calls(),0);
});
test('Blue definición: rechazo de parámetros y autenticación',async t=>{
 const f=await fixture(t);for(const value of ['limpio','no_match; comando',''])assert.equal((await f.request('/blue significado '+value)).status,400);
 assert.equal((await fetch(f.base+'/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message:'/blue significado no_match'})})).status,403);assert.equal(f.calls(),0);
});
test('Blue definición no se añade a conversación ni simula resultado observado',async t=>{
 const f=await fixture(t),session=randomUUID();await(await f.request('/blue significado no_match',false,session)).json();await(await f.request('Pregunta sintética',false,session)).json();
 assert.equal(f.calls(),1);assert.equal(f.seen[0].some(m=>m.content.includes('/blue significado')),false);
});
