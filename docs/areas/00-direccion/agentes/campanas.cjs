const {randomUUID,createHash}=require('node:crypto');
const {validateReport}=require('./coordinador.cjs');
const terminal=new Set(['completed','failed','cancelled','timed_out']);
const error=(message,status=400)=>Object.assign(Error(message),{status});
function createCampaignManager({review,maxCalls=6,timeoutMs=120000}={}){
 if(typeof review!=='function'||!Number.isSafeInteger(maxCalls)||maxCalls<1||maxCalls>10||!Number.isSafeInteger(timeoutMs)||timeoutMs<1)throw error('Configuración inválida.');
 const jobs=new Map();let active=null;
 const snapshot=j=>structuredClone({id:j.id,status:j.status,reviewRequests:j.reviewRequests,results:j.results,errorCode:j.errorCode,automaticPromotion:false,persistent:false});
 function get(id){const job=jobs.get(id);if(!job)throw error('Campaña no encontrada.',404);return snapshot(job);}
 function start({requestKey,cases}={}){
  if(typeof requestKey!=='string'||!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(requestKey)||!Array.isArray(cases)||!cases.length||cases.length>maxCalls)throw error('Encargo inválido.');
  const ids=new Set();
  for(const c of cases){if(!c||Object.keys(c).sort().join(',')!=='agent,id,source'||typeof c.id!=='string'||!c.id.trim()||c.id.length>80||ids.has(c.id)||!['codigo','seguridad'].includes(c.agent)||typeof c.source!=='string'||!c.source.trim()||c.source.length>12000)throw error('Caso inválido; solo id, agent y source.');ids.add(c.id);}
  const input=cases.map(c=>({id:c.id,agent:c.agent,source:c.source})),key=requestKey.toLowerCase(),digest=createHash('sha256').update(JSON.stringify(input)).digest('hex');
  const previous=[...jobs.values()].find(j=>j.key===key);
  if(previous){if(previous.digest!==digest)throw error('La clave pertenece a otro encargo.',409);return snapshot(previous);}
  if(active||jobs.size>=50)throw error('Gestor ocupado o cupo alcanzado.',409);
  const j={id:randomUUID(),key,digest,status:'running',reviewRequests:0,results:[],errorCode:null,controller:new AbortController(),timedOut:false};
  jobs.set(j.id,j);active=j;
  const timer=setTimeout(()=>{j.timedOut=true;j.status='cancelling';j.controller.abort();},timeoutMs);
  j.done=Promise.resolve().then(async()=>{
   for(const c of input){
    j.controller.signal.throwIfAborted();
    j.reviewRequests++;
    const response=await review({source:c.source,agents:[c.agent],signal:j.controller.signal});
    j.controller.signal.throwIfAborted();
    const row=response?.results?.[0];
    if(response?.results?.length!==1||row?.agent!==c.agent||row.status!=='propuesta_no_verificada')throw error('Informe no válido.');
    const report=validateReport(JSON.stringify(row.report),c.source);
    j.results.push({caseId:c.id,agent:c.agent,status:'propuesta_no_verificada',report});
   }
   j.status='completed';
  }).catch(()=>{j.status=j.controller.signal.aborted?(j.timedOut?'timed_out':'cancelled'):'failed';j.errorCode=j.status==='failed'?'REVIEW_FAILED':j.timedOut?'TIMEOUT':'CANCELLED';}).finally(()=>{clearTimeout(timer);active=null;});
  return snapshot(j);
 }
 function cancel(id){get(id);const j=jobs.get(id);if(!terminal.has(j.status)){j.status='cancelling';j.controller.abort();}return snapshot(j);}
 async function wait(id){get(id);await jobs.get(id).done;return get(id);}
 return {start,get,cancel,wait};
}
module.exports={createCampaignManager};
