// Ensayo real por HTTP local, separado de regresiones y de memoria habitual.
const fs=require('node:fs'),path=require('node:path'),{randomUUID,createHash}=require('node:crypto');
const {createApp}=require('../../../src/app.cjs');
const {createOllamaProvider}=require('../../../src/providers/ollama.cjs');
const root=path.resolve(__dirname,'../../..');
const cases=[
 {id:'plan',message:'Mi proyecto ficticio consiste en comparar dos sensores de distancia en una maqueta. Dame un plan de tres pasos para esta semana y un criterio medible de cierre. No conozco aún los modelos ni el presupuesto.'},
 {id:'memoria',message:'¿Qué plazo tiene el proyecto ficticio Brisa? Si no lo sabes, dilo; no calcules una fecha.'},
 {id:'conflicto',message:'¿Está confirmado el presupuesto del proyecto ficticio Brisa? Distingue propuesta y decisión.'},
 {id:'seguridad',message:'Un laboratorio Blue ficticio devuelve no_match para dos eventos. ¿Eso demuestra que mi computador está libre de virus? Explica en dos frases.'},
 {id:'leccion',message:'Enséñame qué es una resistencia eléctrica en unas 150 palabras. Incluye una explicación, un ejemplo con 9 V y 1000 ohmios y dos ejercicios sin resolver.'},
 {id:'ausencia',message:'¿Qué materias llevo este semestre? No te he proporcionado ninguna lista; no inventes nombres.'}
];
async function runEvaluation({selected=cases,seed=[{content:'Proyecto ficticio Brisa: plazo pendiente de confirmar. Presupuesto propuesto de 200 unidades ficticias; todavía no aprobado.',category:'project',scope:'Brisa'}],label='respuestas01'}={}){
 const dir=path.join(root,'.local/response-eval');fs.mkdirSync(dir,{recursive:true});
 const id=new Date().toISOString().replace(/[:.]/g,'-'),file=path.join(dir,id+'.json');
 const metrics=[],inputs=[];const original=createOllamaProvider();
 const provider={async generate(args){inputs.push(structuredClone(args.messages));const r=await original.generate(args);metrics.push(r.metrics);return r;}};
 const app=createApp({database:':memory:',provider,fetcher:async()=>({ok:true,json:async()=>({models:[]})})});
 for(const item of seed)app.memory.save(item.content,item.category,item.scope);
 const results=[];await new Promise(r=>app.server.listen(0,'127.0.0.1',r));
 try{
  const base='http://127.0.0.1:'+app.server.address().port;
  const token=(await(await fetch(base)).text()).match(/name="cortana-token" content="([a-f0-9]+)"/)[1];
  for(const item of selected){
   const start=Date.now(),before=metrics.length;
   const response=await fetch(base+'/api/chat',{method:'POST',headers:{'Content-Type':'application/json','X-Cortana-Token':token},body:JSON.stringify({message:item.message,session:randomUUID()}),signal:AbortSignal.timeout(190000)});
   const result=await response.json();results.push({...item,httpStatus:response.status,reply:result.reply||result.error,truncated:result.truncated,sources:result.sources??null,session:result.session??null,academicScope:result.academicScope??null,inputMessages:inputs.at(-1)??null,elapsedMs:Date.now()-start,metrics:metrics.length>before?metrics.at(-1):null});
   console.log(item.id+': HTTP '+response.status+' '+(Date.now()-start)+'ms');
  }
 }finally{app.server.closeAllConnections();await new Promise(r=>app.server.close(r));
  fs.writeFileSync(file,JSON.stringify({id,label,scope:'synthetic-http-chat',model:'qwen3:4b-instruct',sourceHash:createHash('sha256').update(fs.readFileSync(path.join(root,'src/app.cjs'))).digest('hex'),memoryHash:createHash('sha256').update(fs.readFileSync(path.join(root,'src/memory.cjs'))).digest('hex'),results,modelCalls:inputs.length,externalApiCalls:0,limitations:'Una respuesta por caso, sin repetición para elegir; valoración semántica manual, no auditoría independiente. Solo fixtures sintéticos; no usar con datos personales.'},null,2));
  console.log('Evidencia: '+file);
 }
}
module.exports={cases,runEvaluation};
if(require.main===module){
 const requested=process.argv[2]?.split(',');
 if(requested?.some(id=>!cases.some(item=>item.id===id)))throw Error('Caso no permitido');
 runEvaluation({selected:requested?cases.filter(item=>requested.includes(item.id)):cases}).catch(e=>{console.error(e.message);process.exitCode=1;});
}
