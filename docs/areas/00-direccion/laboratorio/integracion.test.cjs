const test=require('node:test'),assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
const {createApp}=require('../../../../src/app.cjs');
async function fixture(t,enabled){
 const app=createApp({database:':memory:',enableSecurityLab:enabled,enableStreaming:true,provider:{generate(){throw Error('No debe llamar modelo');},async *generateStream(){throw Error('No debe llamar modelo');}}});
 await new Promise(resolve=>app.server.listen(0,'127.0.0.1',resolve));
 t.after(()=>new Promise(resolve=>app.server.close(resolve)));
 const base='http://127.0.0.1:'+app.server.address().port;
 const html=await(await fetch(base)).text(),token=html.match(/name="cortana-token" content="([a-f0-9]+)"/)[1];
 const request=(url,body={},headers={})=>fetch(base+url,{method:'POST',headers:{'Content-Type':'application/json','X-Cortana-Token':token,...headers},body:JSON.stringify(body)});
 return {base,request};
}
test('laboratorio: opt-in, token, origen y parámetros',async t=>{
 const off=await fixture(t,false);assert.equal((await off.request('/api/lab/security')).status,404);
 const on=await fixture(t,true);
 assert.equal((await on.request('/api/lab/security',{}, {'X-Cortana-Token':'invalid'})).status,403);
 assert.equal((await on.request('/api/lab/security',{}, {Origin:'https://example.com'})).status,403);
 assert.equal((await on.request('/api/lab/security',{path:'C:/'})).status,400);
 assert.equal((await on.request('/api/chat',{message:'/laboratorio seguridad',academic:{subjectId:'x'}})).status,400);
});
test('laboratorio: API y conversación JSON/progresiva con Bandit real sin modelo',async t=>{
 const f=await fixture(t,true);
 const a=await(await f.request('/api/lab/security')).json();
 assert.equal(a.results[0].runs[0].reportedFindings.length,2);assert.equal(a.results[1].runs[0].reportedFindings.length,0);
 const b=await(await f.request('/api/chat',{message:'/laboratorio seguridad'})).json();
 assert.equal(b.toolResult.modelCalls,0);assert.equal(b.contextCommitted,true);assert.match(b.reply,/B307/);
 const c=await(await f.request('/api/chat/stream',{message:'/laboratorio seguridad',requestId:randomUUID()})).text();
 const events=c.trim().split('\n').map(JSON.parse);assert.equal(events[0].type,'start');assert.equal(events[1].type,'delta');assert.equal(events[2].type,'complete');assert.equal(events[2].contextCommitted,true);assert.equal(events[1].text,events[2].reply);
});
