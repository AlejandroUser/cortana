const fs=require('node:fs');
const path=require('node:path');
const {clientFromJson,beginAuthorization}=require('../src/google-oauth.cjs');
const {protect}=require('./google-calendar.cjs');
const {scope}=require('../src/notebook-library.cjs');

async function main(){
 const root=path.resolve(__dirname,'../.local/google-notebook');
 const file=path.join(root,'client.json');
 if(!fs.existsSync(file))throw Error('Guarda el cliente OAuth de escritorio en .local/google-notebook/client.json, de un proyecto con Gemini Notebook API habilitada.');
 const client=clientFromJson(JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,'')));
 const pending=await beginAuthorization(client,{scope});
 const cancel=()=>pending.cancel();
 process.once('SIGINT',cancel);
 if(process.argv.includes('--abrir')){
  const {spawn}=require('node:child_process');
  const edge=path.join(process.env['ProgramFiles(x86)']||'C:\\Program Files (x86)','Microsoft/Edge/Application/msedge.exe');
  if(!fs.existsSync(edge)){pending.cancel();throw Error('No se encontró Edge. Ejecuta el script sin --abrir para obtener el enlace.');}
  const profile=path.resolve(root,'../ojos-google-perfil');
  const browser=spawn(edge,['--user-data-dir='+profile,'--no-first-run','--new-window',pending.url],{stdio:'ignore'});
  browser.once('error',cancel);browser.unref();
  console.log('Completa el consentimiento de Gemini Notebook en la ventana de Edge.');
 }else console.log('Abre el enlace en el navegador y autoriza la cuenta que usas en Gemini Notebook:\n'+pending.url);
 try{
  const token=await pending.done;
  const target=path.join(root,'tokens.dpapi');
  const temporary=target+'.'+require('node:crypto').randomUUID()+'.tmp';
  fs.writeFileSync(temporary,await protect(JSON.stringify(token)),{flag:'wx',mode:0o600});
  fs.renameSync(temporary,target);
  console.log('Autorización de Gemini Notebook guardada con protección de Windows.');
 }finally{process.removeListener('SIGINT',cancel);}
}
if(require.main===module)main().catch(error=>{console.error(error.message);process.exitCode=1;});
