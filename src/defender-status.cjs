const {execFile}=require('node:child_process');
const path=require('node:path');
const {threatTimeline}=require('./defender-threat-events.cjs');

function invoke(root,scan=false){
 const powershell=path.join(process.env.SystemRoot||'C:\\Windows','System32','WindowsPowerShell','v1.0','powershell.exe');
 const args=['-NoProfile','-NonInteractive','-File',path.join(root,'scripts','defender-status.ps1')];
 if(scan)args.push('-QuickScan');
 return new Promise((resolve,reject)=>execFile(powershell,args,{windowsHide:true,timeout:scan?20*60000:22000,maxBuffer:65536},(error,stdout)=>{
  if(error)return reject(error);
  try{resolve(scan?undefined:JSON.parse(stdout));}catch(error){reject(error);}
 }));
}

function createDefenderStatus(root){
 let pending;
 return function readStatus(){
  if(!pending)pending=invoke(root).then(status=>({...status,threatEvents:threatTimeline(status.threatEvents)})).finally(()=>{pending=null;});
  return pending;
 };
}

function correlateScan(scan,events){
 if(!Array.isArray(events))return scan;
 const start=events.filter(event=>event.event===1000&&event.quick===true&&event.scan&&event.record>scan.baseline&&Date.parse(event.at)>=scan.requested)
  .sort((a,b)=>a.record-b.record);
 if(start.length!==1)return {...scan,...(start.length>1?{state:'sin confirmar'}:{})};
 const terminal=events.find(event=>event.scan===start[0].scan&&event.record>start[0].record&&[1001,1002].includes(event.event));
 return {...scan,state:terminal?(terminal.event===1001?'terminado':'interrumpido'):'en curso',scanId:start[0].scan};
}

function createDefenderScan(root,read,{launch=()=>invoke(root,true),now=Date.now}={}){
 let scan,preparing=false;
 async function state(){
  if(!scan)return null;
  const {scanEvents}=await read();
  if(!['rechazado','terminado','interrumpido'].includes(scan.state)){
   scan=correlateScan(scan,scanEvents);
   if(['solicitado','en curso'].includes(scan.state)&&now()-scan.requested>20*60000)scan.state='sin confirmar';
  }
  return scan;
 }
 async function start(input){
  const conflict=message=>Object.assign(Error(message),{status:409});
  if(input?.confirmed!==true)throw Object.assign(Error('Confirma el análisis rápido.'),{status:400});
  if(preparing)throw conflict('Ya hay una solicitud en preparación.');
  preparing=true;
  try{
   const previous=await state();
   if(previous&&['solicitado','en curso','sin confirmar'].includes(previous.state))throw conflict('Revisa el análisis previo antes de repetir.');
   const status=await read();
   if(status.defender?.service!==true||!Array.isArray(status.scanEvents))throw conflict('Windows no confirmó el servicio o el registro de análisis.');
   const events=status.scanEvents;
   const terminal=new Set(events.filter(event=>[1001,1002].includes(event.event)).map(event=>event.scan));
   if(events.some(event=>event.event===1000&&event.scan&&!terminal.has(event.scan)))throw conflict('Windows ya informa un análisis sin cierre.');
   scan={state:'solicitado',requested:now(),baseline:Math.max(0,...events.map(event=>event.record))};
   const current=scan;
   Promise.resolve().then(launch).catch(error=>{
    if(scan?.requested===current.requested&&scan.state==='solicitado'){
     scan.state=error?.killed||error?.code==='ETIMEDOUT'?'sin confirmar':'rechazado';
    }
   });
   return scan;
  }finally{preparing=false;}
 }
 return {start,state};
}
module.exports={createDefenderStatus,createDefenderScan,correlateScan};
