const path=require('node:path');
const {createDefenderStatus,createDefenderScan}=require('./defender-status.cjs');
const {createDefenderMail}=require('./defender-mail.cjs');
const {gmailAccess,watchGmail}=require('./gmail-defender.cjs');
const {createDefenderRadar}=require('./defender-radar.cjs');

function createDefenderRoutes(root,{enableGmail=false}={}){
 const readStatus=createDefenderStatus(root);
 const scan=createDefenderScan(root,readStatus);
 const analyzeMail=createDefenderMail();
 const radar=createDefenderRadar();
 const gmail=enableGmail?watchGmail(gmailAccess(path.join(root,'.local/google-gmail'),
  path.join(root,'.local/google-notebook/client.json')),analyzeMail):null;
 const windows=process.platform==='win32';
 let timer;
 function start(){
  if(!gmail||timer)return;
  void gmail.poll();
  timer=setInterval(()=>void gmail.poll(),60000);
  timer.unref();
 }
 function close(){
  clearInterval(timer);
  timer=undefined;
 }
 // La aplicación comprueba token y origen antes de dirigir peticiones aquí.
 async function get(pathname){
  switch(pathname){
   case '/api/defender/gmail':
    return [200,gmail?.status()??{state:'sin habilitar',checkedAt:null,items:[]}];
   case '/api/defender/radar':
    return [200,{sources:await radar()}];
   case '/api/defender/scan':
    try{return [200,{scan:await scan.state()}];}
    catch{return [503,{error:'Windows no devolvió el estado del análisis.'}];}
   case '/api/defender/status':
    if(!windows)return [503,{error:'Consulta disponible en Windows.'}];
    try{return [200,await readStatus()];}
    catch{return [503,{error:'Windows no pudo completar la consulta. Revisa Seguridad de Windows.'}];}
   default:return null;
  }
 }
 async function post(pathname,body){
  if(pathname==='/api/defender/mail'){
   try{
    const result=await analyzeMail(body.eml);
    return result?[200,result]:[400,{error:'Selecciona un archivo EML válido de hasta 256 KiB.'}];
   }catch{return [422,{error:'No se pudo interpretar el mensaje.'}];}
  }
  if(pathname==='/api/defender/scan'){
   if(!windows)return [503,{error:'Análisis disponible en Windows.'}];
   try{return [202,{scan:await scan.start(body)}];}
   catch(error){return [error.status||503,{error:error.status?error.message:'Windows no aceptó la solicitud.'}];}
  }
  return null;
 }
 return {get,post,start,close};
}
module.exports={createDefenderRoutes};
