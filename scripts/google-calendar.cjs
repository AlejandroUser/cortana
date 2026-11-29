// Configuración explícita de OAuth; no crea calendarios o eventos por autorizar.
const fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process');
const {clientFromJson,beginAuthorization}=require('../src/google-oauth.cjs');
const root=path.resolve(__dirname,'..'),dir=path.join(root,'.local/google'),clientFile=path.join(dir,'client.json'),tokenFile=path.join(dir,'tokens.dpapi');
async function protect(text,reverse=false){
 if(process.platform!=='win32')throw Error('El almacén de esta versión requiere Windows.');
 const exe=path.join(process.env.SystemRoot||'C:\\Windows','System32/WindowsPowerShell/v1.0/powershell.exe');
 const command="Add-Type -AssemblyName System.Security; $s=[Console]::In.ReadToEnd(); $b=[Convert]::FromBase64String($s); $r=[System.Security.Cryptography.ProtectedData]::"+(reverse?'Unprotect':'Protect')+"($b,$null,[System.Security.Cryptography.DataProtectionScope]::CurrentUser); [Console]::Out.Write([Convert]::ToBase64String($r))";
 return new Promise((resolve,reject)=>{let out='',failed=false;const p=spawn(exe,['-NoProfile','-NonInteractive','-Command',command],{windowsHide:true,stdio:['pipe','pipe','pipe']});const timer=setTimeout(()=>{failed=true;p.kill();},15000);p.stdout.on('data',b=>{out+=b;if(out.length>100000){failed=true;p.kill();}});p.stderr.on('data',()=>{});p.on('error',()=>{failed=true;});p.on('close',code=>{clearTimeout(timer);if(code!==0||failed)return reject(Error('No se pudo usar la protección de Windows.'));try{resolve(Buffer.from(out.trim(),'base64'));}catch{reject(Error('Almacén inválido.'));}});p.stdin.on('error',()=>{});p.stdin.end(Buffer.from(text).toString('base64'));});
}
async function main(){
 const action=process.argv[2]||'estado';fs.mkdirSync(dir,{recursive:true});
 if(action==='estado'){console.log(JSON.stringify({clientConfigured:fs.existsSync(clientFile),authorizationStored:fs.existsSync(tokenFile),remoteConnectionVerified:false}));return;}
 if(action==='crear-agenda'){const {GoogleCalendar}=require('../src/google-calendar.cjs');console.log(JSON.stringify(await new GoogleCalendar(dir).ensureCalendar()));return;}
 if(action!=='conectar')throw Error('Uso: node scripts/google-calendar.cjs estado|conectar');
 if(!fs.existsSync(clientFile))throw Error('Falta .local/google/client.json. Descarga el cliente OAuth de escritorio de Google y guárdalo en esa ruta. No pegues su contenido en el chat.');
 let client;try{if(fs.statSync(clientFile).size>20000)throw Error();client=clientFromJson(JSON.parse(fs.readFileSync(clientFile,'utf8')));}catch{throw Error('El JSON del cliente no es válido o no es de escritorio.');}
 const pending=await beginAuthorization(client);
 const cancel=()=>pending.cancel();process.once('SIGINT',cancel);
 console.log('Abre este enlace en tu navegador habitual y autoriza únicamente si el nombre y el permiso corresponden a Cortana. Caduca en 5 minutos:\n'+pending.url);
 try{const tokens=await pending.done;const encrypted=await protect(JSON.stringify(tokens));const temp=tokenFile+'.tmp';fs.writeFileSync(temp,encrypted,{mode:0o600});fs.renameSync(temp,tokenFile);console.log('Autorización guardada y protegida por tu usuario de Windows. Aún no se han creado calendarios ni sincronizado actividades.');}finally{process.removeListener('SIGINT',cancel);}
}
module.exports={protect};if(require.main===module)main().catch(e=>{console.error(e.message);process.exitCode=1;});
