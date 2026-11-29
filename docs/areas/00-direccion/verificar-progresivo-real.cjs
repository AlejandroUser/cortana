const assert=require('node:assert/strict');
const {performance}=require('node:perf_hooks');
const {writeFileSync}=require('node:fs');
const path=require('node:path');
(async()=>{
  const base=process.argv[2];
  if(!/^http:\/\/127\.0\.0\.1:\d+$/.test(base||''))throw Error('Base de ensayo requerida');
  const html=await(await fetch(base)).text();
  const token=html.match(/name="cortana-token" content="([a-f0-9]+)"/)[1];
  assert.equal((await fetch(base+'/progressive.js')).status,200);
  const start=performance.now();
  const r=await fetch(base+'/api/chat/stream',{method:'POST',headers:{'Content-Type':'application/json','X-Cortana-Token':token},body:JSON.stringify({message:'Calcula el voltaje con I = 2 A y R = 3 ohmios. Responde solo una frase.',requestId:'77777777-7777-4777-8777-777777777777',session:'88888888-8888-4888-8888-888888888888'})});
  assert.equal(r.status,200);
  let firstContentMs,deltaCount=0,seq=0,pending='',reply='',final;
  const decoder=new TextDecoder('utf-8',{fatal:true});
  function accept(line){
    if(!line.trim())return;const e=JSON.parse(line);assert.equal(e.seq,seq++);
    if(e.type==='delta'){deltaCount++;reply+=e.text;if(firstContentMs===undefined&&/\S/.test(reply))firstContentMs=performance.now()-start;}
    if(e.type==='complete')final=e;
    assert.notEqual(e.type,'error');assert.notEqual(e.type,'invalidated');
  }
  for await(const bytes of r.body){pending+=decoder.decode(bytes,{stream:true});let n;while((n=pending.indexOf('\n'))>=0){accept(pending.slice(0,n));pending=pending.slice(n+1);}}
  pending+=decoder.decode();if(pending)accept(pending);
  const totalMs=performance.now()-start;
  assert.ok(final);assert.equal(final.reply,reply.trim());assert.equal(final.truncated,false);assert.equal(final.contextCommitted,true);assert.match(reply,/6\s*(?:V|voltios)/i);
  assert.ok(deltaCount>1);assert.ok(firstContentMs<totalMs);
  const result={date:'2026-11-15',model:'qwen3:4b-instruct',firstReceivedContentMs:firstContentMs,totalMs,deltaCount,arithmetic:true,truncated:false,contextCommitted:true,staticClientAvailable:true,nativeStream:true,sampleCount:1,personalDatabaseUsed:false};
  writeFileSync(path.join(__dirname,'progresivo-real-DIR08.json'),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
})().catch(e=>{console.error('Verificación progresiva fallida: '+e.name);process.exitCode=1;});
