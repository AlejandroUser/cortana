const test=require('node:test');
const assert=require('node:assert/strict');
const {createApp}=require('../src/app.cjs');

async function fixture(t,generate){
  const app=createApp({database:':memory:',provider:{generate},fetcher:async()=>assert.fail('Ollama no permitido')});
  await new Promise(resolve=>app.server.listen(0,'127.0.0.1',resolve));
  t.after(()=>new Promise(resolve=>app.server.close(resolve)));
  const base='http://127.0.0.1:'+app.server.address().port;
  const html=await(await fetch(base)).text();
  const token=html.match(/name="cortana-token" content="([a-f0-9]+)"/)[1];
  return body=>fetch(base+'/api/chat',{method:'POST',headers:{'Content-Type':'application/json','X-Cortana-Token':token},body:JSON.stringify(body)});
}
test('DIR-01: proveedor inyectado, señal, corte/continuación y guardado sin motor',async t=>{
  const seen=[];
  const chat=await fixture(t,async({messages,signal})=>{
    assert.ok(signal instanceof AbortSignal);assert.equal(signal.aborted,false);
    assert.equal(messages.at(-1).role,'user');seen.push(messages);
    return {reply:seen.length===1?'Final sintético para continuar':'Continuación sintética',truncated:seen.length===1};
  });
  const first=await chat({message:'Pregunta sintética'});assert.equal(first.status,200);
  const data=await first.json();assert.equal(data.truncated,true);assert.equal(typeof data.elapsedSeconds,'number');assert.deepEqual(data.sources,[]);
  const next=await chat({message:'Continúa',session:data.session});assert.equal(next.status,200);
  assert.equal((await next.json()).truncated,false);
  assert.ok(seen[1].some(m=>m.role==='assistant'&&m.content==='Final sintético para continuar'));
  const saved=await chat({message:'recuerda: Dato sintético'});assert.equal(saved.status,200);
  assert.ok((await saved.json()).saved);assert.equal(seen.length,2);
});
test('DIR-01: rechaza formas inválidas sin inventar éxito',async t=>{
  const values=[undefined,null,{reply:'' ,truncated:false},{reply:'  ',truncated:false},{reply:1,truncated:false},{reply:'Texto'},{reply:'Texto',truncated:'false'}];
  const chat=await fixture(t,async()=>values.shift());
  for(let i=0;i<7;i++){
    const response=await chat({message:'Pregunta sintética'});assert.equal(response.status,400);
    assert.match((await response.json()).error,/inválida/);
  }
});
test('DIR-01: timeout del proveedor se comunica y permite reintento manual',async t=>{
  let calls=0;
  const chat=await fixture(t,async()=>{
    if(++calls===1)throw new DOMException('Timeout sintético','TimeoutError');
    return {reply:'Respuesta sintética',truncated:false};
  });
  const session='11111111-1111-4111-8111-111111111111';
  const failed=await chat({message:'Pregunta sintética',session});assert.equal(failed.status,400);
  assert.match((await failed.json()).error,/tardó demasiado/);
  assert.equal((await chat({message:'Pregunta sintética',session})).status,200);
});
