const path=require('node:path');
const {execFileSync}=require('node:child_process');
const {threatTimeline}=require('../src/defender-threat-events.cjs');
function main(){
 const [input]=process.argv.slice(2);
 if(process.platform!=='win32'||!input||process.argv.length!==3)throw Error('Uso en Windows: node scripts/reproducir-defender.cjs archivo.evtx');
 const ps=path.join(process.env.SystemRoot||'C:\\Windows','System32','WindowsPowerShell','v1.0','powershell.exe');
 const script=path.join(__dirname,'defender-status.ps1');
 const {threatEvents}=JSON.parse(execFileSync(ps,['-NoProfile','-NonInteractive','-File',script,'-ThreatLog',path.resolve(input)],
  {encoding:'utf8',windowsHide:true,timeout:20000,maxBuffer:65536}));
 const events=threatTimeline(threatEvents);
 if(!events)throw Error('No se pudo interpretar el registro.');
 console.log(JSON.stringify({source:'archivo EVTX',limit:40,events},null,2));
}
try{main();}catch{console.error('No se pudo reproducir el archivo EVTX. Comprueba la ruta, los permisos y el formato.');process.exitCode=1;}
