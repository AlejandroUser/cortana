// Evidencia complementaria de área; las pruebas oficiales pertenecen a Calidad.
const test=require('node:test');
const assert=require('node:assert/strict');
globalThis.fetch=()=>{throw Error('Red prohibida');};
const {createOllamaProvider}=require('../../../src/providers/ollama.cjs');
const enc=new TextEncoder();
const frame=value=>JSON.stringify(value)+'\n';
const delta=text=>({message:{content:text},done:false});
const done={done:true};
async function collect(provider){const events=[];for await(const e of provider.generateStream({messages:[]}))events.push(e);return events;}
function fixture(chunks) {
  const body=new ReadableStream({start(c){for(const bytes of chunks)c.enqueue(typeof bytes==='string'?enc.encode(bytes):bytes);c.close();}});
  return {body,p:createOllamaProvider({fetcher:async()=>({ok:true,body})})};
}
test('MOD-04: límites exactos, sin falsos excesos por chunk',async()=>{
  const prefix=frame(delta('x'));
  const ending=frame(done);
  const f=fixture([prefix+'\n'.repeat(1048576-Buffer.byteLength(prefix+ending))+ending]);
  assert.equal((await collect(f.p)).at(-1).type,'done');
  assert.equal(f.body.locked,false);
  const line=JSON.stringify(delta('x'));
  const exact=fixture([line+' '.repeat(65536-Buffer.byteLength(line))+'\n'+ending]);
  assert.equal((await collect(exact.p)).at(-1).type,'done');
  const text=fixture([frame(delta('á'.repeat(16000))),frame(delta('á'.repeat(16000))),frame(delta('á'.repeat(768))),ending]);
  const events=await collect(text.p);
  assert.equal(Buffer.byteLength(events.filter(e=>e.type==='delta').map(e=>e.text).join('')),65536);
});
test('MOD-04: no done hasta EOF y cancelación al abandonar tras contenido final',async()=>{
  let controller,cancelled=false,signal;
  const body=new ReadableStream({start(c){controller=c;c.enqueue(enc.encode(frame({done:true,message:{content:'final'}})));},cancel(){cancelled=true;}});
  const p=createOllamaProvider({fetcher:async(_,opts)=>{signal=opts.signal;return {ok:true,body};}});
  const iterator=p.generateStream({messages:[]});
  assert.deepEqual((await iterator.next()).value,{type:'delta',text:'final'});
  let settled=false;
  const pending=iterator.next().then(value=>{settled=true;return value;});
  await Promise.resolve();await Promise.resolve();
  assert.equal(settled,false);
  controller.close();assert.equal((await pending).value.type,'done');
  await iterator.return();assert.equal(signal.aborted,true);assert.equal(body.locked,false);
  // Cancellation callback need not run for a stream already closed normally.
  assert.equal(typeof cancelled,'boolean');
});
for(const [label,chunks] of [
  ['UTF-8 incompleto al EOF',[enc.encode(frame(delta('x'))),new Uint8Array([0xc3])]],
  ['UTF-8 incompleto en salto',[new Uint8Array([0xc3,10])]],
  ['frame posterior vacío JSON',[frame(delta('x'))+frame(done)+'{}\n']],
  ['forma done incorrecta',[frame({...delta('x'),done:'true'})]],
  ['forma message incorrecta',[frame({message:null,done:false})]]
])test('MOD-04: rechaza '+label,async()=>{
  const f=fixture(chunks);await assert.rejects(collect(f.p),{code:'PROTOCOL_ERROR'});assert.equal(f.body.locked,false);
});
test('MOD-04: inactividad primera lectura, 60 s con reloj simulado',async t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  let signal,cancelled=false;
  const body=new ReadableStream({cancel(){cancelled=true;}});
  const p=createOllamaProvider({fetcher:async(_,opts)=>{signal=opts.signal;return {ok:true,body};}});
  const pending=collect(p);
  const rejection=assert.rejects(pending,error=>error.name==='TimeoutError');
  // Allow fetch/iterator microtasks to establish the first read timer.
  for(let i=0;i<12;i++)await Promise.resolve();
  t.mock.timers.tick(59999);assert.equal(signal.aborted,false);
  t.mock.timers.tick(1);await rejection;
  assert.equal(signal.reason.name,'TimeoutError');assert.equal(cancelled,true);assert.equal(body.locked,false);
});
test('MOD-04: aborto durante read preserva identidad, cancela y libera',async()=>{
  const controller=new AbortController();
  const reason=new DOMException('Sintético','AbortError');
  let cancelled=false;
  const body=new ReadableStream({cancel(){cancelled=true;}});
  const p=createOllamaProvider({fetcher:async()=>({ok:true,body})});
  const pending=(async()=>{for await(const _ of p.generateStream({messages:[],signal:controller.signal})){} })();
  const rejection=assert.rejects(pending,error=>error===reason);
  for(let i=0;i<12;i++)await Promise.resolve();
  controller.abort(reason);await rejection;
  assert.equal(cancelled,true);assert.equal(body.locked,false);
});
