const fs=require('node:fs');
const path=require('node:path');
const {spawn}=require('node:child_process');
const {randomUUID}=require('node:crypto');
const {clientFromJson,beginAuthorization}=require('../src/google-oauth.cjs');
const {protect}=require('./google-calendar.cjs');
const {scope}=require('../src/gmail-defender.cjs');

async function main(){
 const root=path.resolve(__dirname,'../.local');
 const directory=path.join(root,'google-gmail');
 const clientFile=path.join(root,'google-notebook','client.json');
 const client=clientFromJson(JSON.parse(fs.readFileSync(clientFile,'utf8').replace(/^\uFEFF/,'')));
 const edge=path.join(process.env['ProgramFiles(x86)']||'C:\\Program Files (x86)','Microsoft/Edge/Application/msedge.exe');
 if(!fs.existsSync(edge))throw Error('No se encontró Microsoft Edge.');
 const pending=await beginAuthorization(client,{scope,timeoutMs:600000,selectAccount:true});
 const profile=path.join(root,'ojos-google-perfil');
 const browser=spawn(edge,['--user-data-dir='+profile,'--no-first-run','--new-window',pending.url],{stdio:'ignore'});
 browser.once('error',()=>pending.cancel());
 browser.unref();
 console.log('Elige la cuenta Gmail de Cortana y confirma el permiso de solo lectura en Edge.');
 const saved=await pending.done;
 fs.mkdirSync(directory,{recursive:true});
 const temporary=path.join(directory,randomUUID()+'.tmp');
 try{
  fs.writeFileSync(temporary,await protect(JSON.stringify(saved)),{flag:'wx',mode:0o600});
  const target=path.join(directory,'tokens.dpapi');
  // Valida antes de activar el monitoreo o reemplazar una conexión.
  const response=await fetch('https://gmail.googleapis.com/gmail/v1/users/me/profile',{
   headers:{Authorization:'Bearer '+saved.access_token},redirect:'error',signal:AbortSignal.timeout(12000)
  });
  if(!response.ok)throw Error(response.status===403?'Gmail rechazó el acceso; revisa que Gmail API esté habilitada en Google Cloud.':'No se pudo verificar la cuenta en Gmail.');
  fs.renameSync(temporary,target);
  console.log('Gmail verificado. Cortana revisará los asuntos que comiencen por [CORTANA PRUEBA].');
 }finally{
  if(fs.existsSync(temporary))fs.unlinkSync(temporary);
 }
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
