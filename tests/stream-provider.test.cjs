const test=require('node:test');
const assert=require('node:assert/strict');
const {createOllamaProvider}=require('../src/providers/ollama.cjs');
const enc=new TextEncoder();
const frame=o=>JSON.stringify(o)+'\n';
const delta=text=>({message:{content:text},done:false});
const done=extra=>({done:true,...extra});
function provider(chunks){
  let cancelled=false,request;
  const body=new ReadableStream({start(c){for(const chunk of chunks)c.enqueue(typeof chunk==='string'?enc.encode(chunk):chunk);c.close();},cancel(){cancelled=true;}});
  const p=createOllamaProvider({fetcher:async(url,opts)=>{request=JSON.parse(opts.body);return {ok:true,body};}});
  return {p,cancelled:()=>cancelled,request:()=>request};
}
async function collect(p,signal){const out=[];for await(const e of p.generateStream({messages:[{role:'user',content:'Sintético'}],signal}))out.push(e);return out;}
const available=typeof createOllamaProvider({fetcher:()=>assert.fail()}).generateStream==='function';
test('proveedor progresivo v1', {skip:!available?'generateStream pendiente, no aceptado':false},async t=>{
  await t.test('UTF-8 en cada corte, CRLF, varias líneas, contenido final sin LF',async()=>{
    const bytes=enc.encode(frame(delta(' áñΩ🙂 ')).replace(/\n/g,'\r\n')+JSON.stringify(done({message:{content:'fin'},done_reason:'length',eval_count:3})));
    for(let i=1;i<bytes.length;i++){
      const f=provider([bytes.slice(0,i),bytes.slice(i)]);const events=await collect(f.p);
      assert.deepEqual(events.filter(e=>e.type==='delta').map(e=>e.text),[' áñΩ🙂 ','fin']);
      assert.equal(events.at(-1).type,'done');assert.equal(events.at(-1).truncated,true);
      const req=f.request();assert.equal(req.stream,true);assert.equal(req.think,false);assert.deepEqual(req.options,{num_ctx:8192,num_predict:700,temperature:0.4});
    }
  });
  for(const [name,chunks] of [
    ['EOF sin done',[frame(delta('parcial'))]],
    ['done repetido',[frame(delta('x'))+frame(done())+frame(done())]],
    ['texto posterior',[frame(delta('x'))+frame(done())+frame(delta('y'))]],
    ['JSON inválido',['{mal}\n']],
    ['UTF-8 inválido',[new Uint8Array([0xc3,0x28,10])]],
    ['solo blancos',[frame(delta(' \n '))+frame(done())]],
    ['contenido no textual',[frame(delta(4))+frame(done())]],
    ['error tras parcial',[frame(delta('x'))+frame({error:'SECRETO-SINTETICO'})]],
    ['línea excedida',[' '.repeat(65537)]],
    ['texto UTF-8 excedido',[frame(delta('á'.repeat(16000)))+frame(delta('á'.repeat(16000)))+frame(delta('á'.repeat(769)))+frame(done())]],
    ['cuerpo excedido',['\n'.repeat(1048577)]]
  ])await t.test(`rechaza ${name}`,async()=>{
    const f=provider(chunks);await assert.rejects(collect(f.p),e=>!String(e.message).includes('SECRETO-SINTETICO'));
  });
  await t.test('chunk grande de líneas válidas no excede línea; métricas solo finales',async()=>{
    const f=provider([frame({done:false,total_duration:999})+'\n'.repeat(66000)+frame(delta('x'))+frame(done({total_duration:1000000,eval_count:700}))]);
    const events=await collect(f.p);assert.equal(events.at(-1).truncated,true);assert.deepEqual(events.at(-1).metrics,{totalMs:1,outputTokens:700});
  });
  await t.test('señal abortada y aborto durante lectura',async()=>{
    for(const pre of [true,false]){
      const c=new AbortController();let cancel=false;
      const body=new ReadableStream({cancel(){cancel=true;}});
      const p=createOllamaProvider({fetcher:async()=>({ok:true,body})});
      if(pre)c.abort();const pending=collect(p,c.signal);const rejection=assert.rejects(pending);
      if(!pre)c.abort();await rejection;
    }
  });
  await t.test('abandonar consumidor cancela lector',async()=>{
    let cancelled=false;
    const body=new ReadableStream({start(c){c.enqueue(enc.encode(frame(delta('x'))));},cancel(){cancelled=true;}});
    const p=createOllamaProvider({fetcher:async()=>({ok:true,body})});
    for await(const e of p.generateStream({messages:[]})){assert.equal(e.type,'delta');break;}
    assert.equal(cancelled,true);assert.equal(body.locked,false);
  });
  await t.test('inactividad 60 s simulados rechaza TimeoutError y cancela lector',async st=>{
    st.mock.timers.enable({apis:['setTimeout']});let cancelled=false,readStarted;
    const ready=new Promise(r=>readStarted=r);
    const body=new ReadableStream({pull(){readStarted();},cancel(){cancelled=true;}});
    const p=createOllamaProvider({fetcher:async()=>({ok:true,body})});
    const pending=collect(p);const rejection=assert.rejects(pending,e=>e.name==='TimeoutError');
    await ready;await Promise.resolve();await Promise.resolve();st.mock.timers.tick(60001);await rejection;
    assert.equal(cancelled,true);assert.equal(body.locked,false);
  });
  await t.test('HTTP fallido y cuerpo ausente fallan sin contenido bruto',async()=>{
    for(const response of [{ok:false},{ok:true,body:null}]){
      const p=createOllamaProvider({fetcher:async()=>response});await assert.rejects(collect(p));
    }
  });
});
