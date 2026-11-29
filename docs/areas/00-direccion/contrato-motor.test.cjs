const test=require('node:test');
const assert=require('node:assert/strict');
const {createApp}=require('../../../src/app.cjs');

test('DIR-01: motor sustituible, señal, corte, salida inválida y memoria explícita',async t=>{
  let calls=0;
  const app=createApp({database:':memory:',provider:{async generate({messages,signal}){
    calls++;
    assert.ok(signal instanceof AbortSignal);
    assert.equal(messages.at(-1).role,'user');
    return calls===1?{reply:'Texto sintético',truncated:true}:{reply:'',truncated:false};
  }},fetcher:async()=>{throw Error('No debe consultar Ollama');}});
  await new Promise(resolve=>app.server.listen(0,'127.0.0.1',resolve));
  t.after(()=>new Promise(resolve=>app.server.close(resolve)));
  const base='http://127.0.0.1:'+app.server.address().port;
  const html=await (await fetch(base)).text();
  const token=html.match(/name="cortana-token" content="([a-f0-9]+)"/)[1];
  const chat=message=>fetch(base+'/api/chat',{method:'POST',headers:{'Content-Type':'application/json','X-Cortana-Token':token},body:JSON.stringify({message})});
  const first=await chat('Pregunta sintética');
  assert.equal(first.status,200);assert.equal((await first.json()).truncated,true);
  const invalid=await chat('Otra pregunta sintética');
  assert.equal(invalid.status,400);assert.match((await invalid.json()).error,/inválida/);
  const saved=await chat('recuerda: Dato sintético');
  assert.equal(saved.status,200);assert.ok((await saved.json()).saved);assert.equal(calls,2);
});
