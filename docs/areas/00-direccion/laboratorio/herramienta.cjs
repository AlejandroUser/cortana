const {spawn}=require('node:child_process');
const path=require('node:path');
const fs=require('node:fs/promises');
const {randomUUID}=require('node:crypto');
const root=path.resolve(__dirname,'../../../..');
const python=path.join(root,'.local/voice-eval/venv/Scripts/python.exe');
const terminal=new Set(['completed','cancelled','failed','timed_out']);
function processFile(args,{signal,onPid,env=process.env,allowOne=false}){
  signal.throwIfAborted();
  return new Promise((resolve,reject)=>{
    const child=spawn(python,args,{cwd:root,windowsHide:true,shell:false,env});
    let text='',size=0,error=null;
    const stop=()=>{child.kill();};
    signal.addEventListener('abort',stop,{once:true});
    if(signal.aborted)stop();
    onPid?.(child.pid||null);
    child.on('error',e=>{error=e;});
    child.stdout.setEncoding('utf8');
    child.stdout.on('data',chunk=>{size+=Buffer.byteLength(chunk);if(size>1024*1024){error=Error('Salida excesiva');stop();}else text+=chunk;});
    child.stderr.on('data',()=>{});
    // close confirma cierre del proceso y sus pipes antes de publicar cancelación.
    child.on('close',code=>{
      signal.removeEventListener('abort',stop);onPid?.(null);
      if(signal.aborted)return reject(signal.reason||Error('Cancelado'));
      if(error||!(code===0||(allowOne&&code===1)))return reject(error||Error('Proceso fallido'));
      resolve({stdout:text,code});
    });
  });
}
async function executeLab({id,signal,onPid}){
  const directory=path.join(root,'.local/lab-runs',id);
  await fs.mkdir(directory,{recursive:true});
  const results=[];
  for(const variant of ['antes','despues']){
    signal.throwIfAborted();
    const source=path.join(__dirname,'sarif/proyecto-ficticio',variant+'.py');
    const output=path.join(directory,variant+'.sarif.json');
    const {code}=await processFile(['-m','bandit',source,'-f','sarif','-o',output],{signal,onPid,allowOne:true,env:{...process.env,PYTHONPATH:path.join(root,'.local/lab-tools/bandit-packages')}});
    const read=await processFile([path.join(__dirname,'sarif/lector.py'),output],{signal,onPid});
    const summary=JSON.parse(read.stdout);
    if(!summary.accepted)throw Error('Informe no admitido');
    const document=JSON.parse(await fs.readFile(output,'utf8'));
    const tool=document.runs[0].tool.driver;
    const rules=document.runs.flatMap(r=>r.results.map(f=>f.ruleId)).sort();
    if(JSON.stringify(rules)!==JSON.stringify(variant==='antes'?['B307','B324']:[]))throw Error('Fixture cambió');
    results.push({variant,analyzer:tool.name,version:tool.version,exitCode:code,runs:summary.runs});
  }
  return {jobId:id,tool:'security-lab',scope:'fixed-synthetic-project',results,modelCalls:0,guaranteesSecurity:false};
}
function createLabManager({execute=executeLab,timeoutMs=140000,maxActive=2,maxJobs=100,persistenceFile}={}){
  const jobs=new Map();
  const snapshot=j=>structuredClone({id:j.id,status:j.status,createdAt:j.createdAt,finishedAt:j.finishedAt,result:j.result,error:j.error,archived:j.archived===true});
  const store=persistenceFile?require('./almacen.cjs').createStore(persistenceFile):null;
  let storageFault=false,closed=false;
  for(const j of store?.restored||[])jobs.set(j.id,{...j,done:Promise.resolve(),pid:null});
  const save=j=>{if(store)store.save({...snapshot(j),...(j.requestKey?{requestKey:j.requestKey}:{})},j.pid);};
  function safeSave(j){try{save(j);}catch{storageFault=true;j.result=null;j.error='No se pudo conservar el historial; análisis no confirmado.';j.controller?.abort(Error('Fallo de almacenamiento'));}}
  function get(id){const j=jobs.get(id);if(!j)throw Object.assign(Error('Trabajo no encontrado.'),{status:404});return snapshot(j);}
  function start({requestKey}={}){
    if(closed||storageFault)throw Object.assign(Error('Historial no disponible; no se inicia el análisis.'),{status:503});
    if(requestKey!==undefined){
      if(typeof requestKey!=='string'||!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(requestKey))throw Object.assign(Error('Clave de encargo inválida.'),{status:400});
      requestKey=requestKey.toLowerCase();
      const previous=[...jobs.values()].find(j=>j.requestKey===requestKey);
      if(previous)return snapshot(previous);
    }
    if([...jobs.values()].filter(j=>!j.archived).length>=maxJobs||[...jobs.values()].filter(j=>!terminal.has(j.status)).length>=maxActive)throw Object.assign(Error('Límite de trabajos alcanzado; archiva trabajos terminados.'),{status:409});
    const j={id:randomUUID(),requestKey,status:'running',createdAt:new Date().toISOString(),finishedAt:null,result:null,error:null,controller:new AbortController(),pid:null,timedOut:false};
    try{save(j);}catch{storageFault=true;throw Object.assign(Error('No se pudo registrar el encargo; no se ejecutó.'),{status:503});}
    jobs.set(j.id,j);
    const timer=setTimeout(()=>{if(!terminal.has(j.status)){j.timedOut=true;j.status='cancelling';safeSave(j);j.controller.abort(Error('Tiempo agotado'));}},timeoutMs);
    j.done=Promise.resolve().then(()=>execute({id:j.id,signal:j.controller.signal,onPid:pid=>{j.pid=pid;safeSave(j);}})).then(result=>{
      if(j.controller.signal.aborted)throw Error('Cancelado');
      j.result=result;j.status='completed';
    }).catch(()=>{j.status=storageFault?'failed':j.controller.signal.aborted?(j.timedOut?'timed_out':'cancelled'):'failed';j.error=j.status==='failed'?'El análisis falló; no se confirma resultado.':j.status==='timed_out'?'Tiempo agotado; análisis detenido.':null;}).finally(()=>{
      clearTimeout(timer);j.finishedAt=new Date().toISOString();
      if(storageFault){j.status='failed';j.result=null;j.error='Historial no disponible; resultado no confirmado.';}
      safeSave(j);
      if(storageFault){j.status='failed';j.result=null;try{save(j);}catch{}}
    });
    return snapshot(j);
  }
  function cancel(id){get(id);const j=jobs.get(id);if(!terminal.has(j.status)){j.status='cancelling';safeSave(j);j.controller.abort(Error('Cancelado por usuario'));}return snapshot(j);}
  async function wait(id){get(id);await jobs.get(id).done;return get(id);}
  async function run(){const j=start(),final=await wait(j.id);if(final.status!=='completed')throw Object.assign(Error(final.error||'Trabajo cancelado.'),{status:503});return final.result;}
  const list=()=>[...jobs.values()].reverse().map(snapshot);
  function page({page=1,pageSize=20,archived='active'}={}){
    if(!Number.isSafeInteger(page)||page<1||!Number.isSafeInteger(pageSize)||pageSize<1||pageSize>50||!['active','archived','all'].includes(archived))throw Object.assign(Error('Paginación inválida.'),{status:400});
    const all=list().filter(j=>archived==='all'||(archived==='archived'?j.archived:!j.archived));
    return {items:all.slice((page-1)*pageSize,page*pageSize),total:all.length,page,pageSize,totalPages:Math.max(1,Math.ceil(all.length/pageSize))};
  }
  function archive(id,value){
    if(typeof value!=='boolean')throw Object.assign(Error('Acción de archivo inválida.'),{status:400});
    if(closed||storageFault)throw Object.assign(Error('Historial no disponible.'),{status:503});
    get(id);const j=jobs.get(id);
    if(!terminal.has(j.status))throw Object.assign(Error('Solo puedes archivar o restaurar trabajos terminados.'),{status:409});
    if((j.archived===true)===value)return snapshot(j);
    if(!value&&[...jobs.values()].filter(j=>!j.archived).length>=maxJobs)throw Object.assign(Error('No hay espacio en la lista principal; archiva otro trabajo.'),{status:409});
    const previous=j.archived;j.archived=value;
    try{save(j);}catch{j.archived=previous;storageFault=true;throw Object.assign(Error('No se pudo conservar el cambio de archivo.'),{status:503});}
    return snapshot(j);
  }
  function exportJob(id){const job=get(id);if(!terminal.has(job.status))throw Object.assign(Error('Espera a que el trabajo termine para exportarlo.'),{status:409});return {formatVersion:1,exportedAt:new Date().toISOString(),scope:'fixed-synthetic-project',job};}
  return {idempotencyAvailable:true,start,get,cancel,wait,run,list,page,archive,exportJob,close:async()=>{if(closed)return;closed=true;for(const j of jobs.values())cancel(j.id);await Promise.all([...jobs.values()].map(j=>j.done));store?.close();}};
}
function explain(result){
  const lines=['## Laboratorio de seguridad','Analicé únicamente el proyecto ficticio con Bandit; no ejecuté su código.'];
  for(const r of result.results){
    const findings=r.runs.flatMap(run=>run.reportedFindings);
    lines.push(`${r.variant==='antes'?'Versión inicial':'Versión corregida'}: ${findings.length} hallazgos reportados.`);
    for(const f of findings)lines.push(`- ${f.ruleId}: ${f.ruleId==='B307'?'uso de eval sobre texto':f.ruleId==='B324'?'MD5 para un propósito de seguridad':'requiere revisión'} (${f.level}). Evidencia SARIF: ${f.evidence}.`);
  }
  lines.push('Los informes validados corresponden a esta prueba. Cero hallazgos no garantiza seguridad total. No analicé tus archivos personales.');
  return lines.join('\n\n');
}
module.exports={createLabManager,executeLab,processFile,explain};
