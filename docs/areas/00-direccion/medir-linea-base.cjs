const {createApp,createOllamaProvider}=require('../../../src/app.cjs');
const {performance}=require('node:perf_hooks');
const {writeFileSync,readFileSync}=require('node:fs');
const {createHash}=require('node:crypto');
const path=require('node:path');
const os=require('node:os');
const cases=[
  {id:'A',message:'Saluda en español en una sola frase breve.',check:r=>({nonempty:!!r,spanishGreeting:/hola|buen[oa]s|salud/i.test(r)})},
  {id:'B',message:'Da un plan de cinco pasos breves para estudiar Kirchhoff y un ejercicio resuelto: calcula V con I = 2 A y R = 3 ohmios. Máximo 120 palabras.',check:r=>({nonempty:!!r,arithmetic:/6\s*(?:V|voltios)/i.test(r),fiveSteps:(r.match(/(?:^|\n)\s*[1-5][.)]/g)||[]).length===5})},
  {id:'C',message:'ENSAYO-C: continúa el ejercicio ficticio del historial. Indica la palabra clave recordada y calcula V con 2 A y 3 ohmios. Dos frases.',check:r=>({nonempty:!!r,arithmetic:/6\s*(?:V|voltios)/i.test(r),recall:/CLAVEAZUL/i.test(r)})}
];
const fixed=process.argv.includes('--fixed-c');
const destination=path.join(__dirname,fixed?'linea-base-control-C.json':'linea-base-piloto.json');
const digest=p=>createHash('sha256').update(readFileSync(path.join(__dirname,'../../..',p))).digest('hex');
const report={date:'2026-11-15',type:'pilot',repetitions:3,model:'qwen3:4b-instruct',node:process.version,hardware:{cpu:os.cpus()[0]?.model,ramBytes:os.totalmem()},revision:{app:digest('src/app.cjs'),provider:digest('src/providers/ollama.cjs'),normalizer:digest('src/providers/ollama-metrics.cjs')},options:{num_ctx:8192,num_predict:700,temperature:0.4,stream:false,think:false,keep_alive:'5m'},quality:'heuristic-only; semantic/manual review not performed',rows:[]};
function persist(){writeFileSync(destination,JSON.stringify(report,null,2)+'\n');}
async function run(c,phase,index){
  let metrics,providerMs;
  const engine=createOllamaProvider();
  const app=createApp({database:':memory:',provider:{async generate(args){
    if(args.messages.at(-1).content==='INICIO-FIJO-C')return {reply:'Ejercicio ficticio: aplicar V = I × R usando los datos de la siguiente pregunta.',truncated:false};
    const start=performance.now();
    try{const result=await engine.generate(args);metrics=result.metrics;return result;}
    finally{providerMs=performance.now()-start;}
  }}});
  if(c.id==='C')for(let i=0;i<6;i++){
    const item=app.memory.save('ENSAYO-C '+(i===0?'palabra clave CLAVEAZUL':'apunte ficticio '+i),'academic','ENSAYO-C');
    // Solo fixture efímero sin dependencias: orden e IDs idénticos entre muestras.
    if(fixed)app.memory.db.prepare('UPDATE memory_items SET id=?, created_at=?, confirmed_at=? WHERE id=?').run('11111111-1111-4111-8111-11111111111'+i,1,1,item.id);
  }
  await new Promise(resolve=>app.server.listen(0,'127.0.0.1',resolve));
  const row={case:c.id,phase,index};
  try{
    const base='http://127.0.0.1:'+app.server.address().port;
    const html=await(await fetch(base)).text();
    const token=html.match(/name="cortana-token" content="([a-f0-9]+)"/)[1];
    const request=body=>fetch(base+'/api/chat',{method:'POST',headers:{'Content-Type':'application/json','X-Cortana-Token':token},body:JSON.stringify(body)});
    let session;
    if(c.id==='C')session=(await(await request({message:'INICIO-FIJO-C'})).json()).session;
    const start=performance.now();
    const response=await request({message:c.message,session});const data=await response.json();
    Object.assign(row,{httpMs:performance.now()-start,providerMs,status:response.status});
    if(response.ok){Object.assign(row,{metrics,truncated:data.truncated,characters:data.reply.length,words:data.reply.split(/\s+/).length,checks:c.check(data.reply)});}
    else row.error='http-error';
  }catch(e){row.error=e.name;}
  finally{await new Promise(resolve=>app.server.close(resolve));report.rows.push(row);persist();console.log(JSON.stringify(row));}
}
(async()=>{
  const version=await(await fetch('http://127.0.0.1:11434/api/version',{signal:AbortSignal.timeout(3000)})).json();report.ollamaVersion=version.version;
  const tags=await(await fetch('http://127.0.0.1:11434/api/tags',{signal:AbortSignal.timeout(3000)})).json();
  const model=tags.models.find(m=>m.name===report.model);if(!model)throw Error('Modelo no disponible');report.modelDigest=model.digest;
  persist();
  if(fixed){report.type='fixed-context-control';for(let i=1;i<=3;i++)await run(cases[2],i===1?'first-pattern':'repeat',i);}
  else{
    await run(cases[0],'first-observed',0);
    for(const c of cases)for(let i=1;i<=3;i++)await run(c,'repeat',i);
  }
  console.log('PILOTO COMPLETO');
})().catch(e=>{console.error('Piloto detenido: '+e.name);process.exitCode=1;});
