// Solo proveedor simulado. No invoca Ollama ni admite endpoints/modelos por CLI.
const fs=require('node:fs'),path=require('node:path'),{randomUUID}=require('node:crypto');
const {createApp}=require('../../../../src/app.cjs');
const {validateDesign}=require('./validar-diseno.cjs'),{checkWords}=require('./verificador.cjs');
const read=name=>JSON.parse(fs.readFileSync(path.join(__dirname,name),'utf8'));
function integer(value,min,max,name){if(!Number.isInteger(value)||value<min||value>max)throw Error('Límite inválido: '+name);}
async function runSimulation({corpus=read('casos.json'),oracles=read('oraculos.json'),ids=['AJ-M1','AJ-D1','AJ-P1','AJ-A1'],repetitions=1,maxCalls=8,maxDurationMs=900000,attemptMs=180000,retryWords=false,simulation={},signal,onPayload}={}){
 validateDesign(corpus,oracles);integer(repetitions,1,2,'repetitions');integer(maxCalls,1,16,'calls');integer(maxDurationMs,1,900000,'duration');integer(attemptMs,1,180000,'attempt');
 if(!Array.isArray(ids)||!ids.length||new Set(ids).size!==ids.length||ids.some(id=>!corpus.cases.some(c=>c.id===id)))throw Error('Casos inválidos');
 const start=Date.now(),globalController=new AbortController(),events=[],attempts=[];let stopReason=null,calls=0,active=0;
 const timer=setTimeout(()=>globalController.abort(Error('global_budget')),maxDurationMs);
 const abortReason=()=>signal?.aborted?'cancelled':globalController.signal.aborted?'global_budget':null;
 async function attempt(item,retry,repetition){
  const controller=new AbortController(),attemptTimer=setTimeout(()=>controller.abort(Error('attempt_timeout')),attemptMs);
  const combined=AbortSignal.any([globalController.signal,controller.signal,...(signal?[signal]:[])]);
  const slot=calls++,started=Date.now();let app;const trace={caseId:item.id,repetition,retry,slot,semanticReview:'not_evaluated'};
  try{
   const provider={async generate({messages,signal:appSignal}){
    active++;events.push({type:'provider_started',slot});const effective=AbortSignal.any([combined,appSignal]);
    try{
     trace.inputMessages=structuredClone(messages);onPayload?.(structuredClone(messages));
     await new Promise((resolve,reject)=>{
      let delay;const abort=()=>{clearTimeout(delay);setTimeout(()=>reject(effective.reason||Error('cancelled')),simulation.settleAfterAbortMs||0);};
      if(effective.aborted)return abort();
      delay=setTimeout(()=>{effective.removeEventListener('abort',abort);resolve();},simulation.delayMs||1);effective.addEventListener('abort',abort,{once:true});
     });
     if(simulation.failAt===slot)throw Error('Fallo de proveedor simulado');
     return {reply:simulation.replies?.[slot]??'Respuesta sintética sin calificación semántica.',truncated:false};
    }finally{active--;events.push({type:'provider_settled',slot});}
   }};
   app=createApp({database:':memory:',provider,fetcher:async()=>{throw Error('Red externa prohibida en simulación');},enableSecurityLab:false,enableBlueLab:false,enableAcademic:false,enableCircuitTools:false,enableStreaming:false});
   const memoryIds=Object.fromEntries(corpus.memory.map(m=>[m.key,app.memory.save(m.content,m.category,m.scope).id]));
   const before=JSON.stringify(app.memory.list());
   await new Promise(r=>app.server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+app.server.address().port;
   const token=(await(await fetch(base)).text()).match(/name="cortana-token" content="([a-f0-9]+)"/)[1];
   if(combined.aborted){trace.error=abortReason()||'attempt_timeout';return {trace,failed:true};}
   // No abortar solo fetch: se espera el asentamiento del proveedor antes de avanzar.
   const response=await fetch(base+'/api/chat',{method:'POST',headers:{'Content-Type':'application/json','X-Cortana-Token':token},body:JSON.stringify({message:item.message+(retry?'\nReintento: la respuesta quedó fuera de la extensión solicitada; reescribe la respuesta completa respetando la extensión original.':''),session:randomUUID()})});
   const body=await response.json();trace.httpStatus=response.status;trace.reply=body.reply??null;trace.responseError=body.error??null;trace.truncated=body.truncated??null;trace.sources=body.sources??null;
   trace.storageUnchanged=before===JSON.stringify(app.memory.list());
   if(combined.aborted){trace.error=abortReason()||'attempt_timeout';return {trace,failed:true};}
   if(!response.ok||body.truncated||typeof body.reply!=='string'){trace.error='provider_or_response_error';return {trace,failed:true};}
   // Criterios solo se consultan después de generar: nunca forman parte del payload.
   const oracle=oracles.cases.find(o=>o.id===item.id),expected=oracle.expectedMemoryKeys.map(k=>memoryIds[k]).sort();
   trace.sourcesPassed=JSON.stringify((body.sources||[]).map(s=>s.id).sort())===JSON.stringify(expected);
   trace.words=checkWords(body.reply,oracle.checks);
   if(!trace.sourcesPassed){trace.error='sources_mismatch';return {trace,failed:true};}
   if(!trace.storageUnchanged){trace.error='fixture_changed';return {trace,failed:true};}
   return {trace,failed:false};
  }catch(e){trace.error=abortReason()||(controller.signal.aborted?'attempt_timeout':e.message);return {trace,failed:true};}
  finally{
   clearTimeout(attemptTimer);
   if(app){app.server.closeAllConnections();await new Promise(r=>app.server.close(r));}
   trace.elapsedMs=Date.now()-started;
  }
 }
 try{
  outer:for(const id of ids){
   const item=corpus.cases.find(c=>c.id===id);
   for(let repetition=0;repetition<repetitions;repetition++)for(let retry=0;retry<=(retryWords?1:0);retry++){
    if(abortReason()){stopReason=abortReason();break outer;}
    if(calls>=maxCalls){stopReason='call_budget';break outer;}
    const result=await attempt(item,retry,repetition);attempts.push(result.trace);
    if(result.failed){stopReason=result.trace.error;break outer;}
    if(!['too_short','too_long'].includes(result.trace.words.status))break;
   }
  }
 }finally{clearTimeout(timer);}
 if(!stopReason&&abortReason())stopReason=abortReason();
 return {mode:'simulation',status:stopReason?'stopped':'completed',stopReason,attemptsStarted:calls,simulatedCalls:events.filter(e=>e.type==='provider_started').length,activeProvidersAtReturn:active,wordFailures:attempts.filter(a=>['too_short','too_long'].includes(a.words?.status)).length,modelCalls:0,externalApiCalls:0,elapsedMs:Date.now()-start,attempts,events,semanticReview:'not_evaluated',notice:'Simulación de infraestructura; no evaluación del modelo ni aprobación de contenido.'};
}
async function main(){
 if(process.argv.length>2)throw Error('Esta orden solo admite la simulación predeterminada.');
 const report=await runSimulation({repetitions:2});const dir=path.resolve(__dirname,'../../../../.local/evaluation-sim');fs.mkdirSync(dir,{recursive:true});const file=path.join(dir,new Date().toISOString().replace(/[:.]/g,'-')+'.json');fs.writeFileSync(file,JSON.stringify(report,null,2));console.log(JSON.stringify({status:report.status,simulatedCalls:report.simulatedCalls,wordFailures:report.wordFailures,modelCalls:0,semanticReview:report.semanticReview,file}));
 if(report.status!=='completed')process.exitCode=1;
}
module.exports={runSimulation};if(require.main===module)main().catch(e=>{console.error(e.message);process.exitCode=1;});
