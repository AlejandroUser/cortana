// Contexto curado y evidencia técnica. No recorre datos personales ni conversaciones.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..');
function build(){
 const state=JSON.parse(fs.readFileSync(path.join(root,'docs/areas/00-direccion/CONTINUIDAD.json'),'utf8'));
 const reportPath=path.resolve(root,state.evidence);
 if(!reportPath.startsWith(path.join(root,'.local/verification')+path.sep))throw Error('Evidencia fuera del directorio permitido');
 const report=fs.existsSync(reportPath)?JSON.parse(fs.readFileSync(reportPath,'utf8')):null;
 const current=require('./huella-fuentes.cjs').fingerprint();
 const files=state.readNext.map(relative=>{const full=path.resolve(root,relative);if(!full.startsWith(root+path.sep)||relative.startsWith('.local'))throw Error('Ruta de fuente no permitida');const bytes=fs.readFileSync(full);return {path:relative,bytes:bytes.length,sha256:crypto.createHash('sha256').update(bytes).digest('hex')};});
 return {...state,evidence:report?{runId:report.runId,ok:report.ok,sourceMatches:report.sourceStable===true&&report.sourceAfter?.value===current.value}:null,files,notice:'Contexto curado: puede quedar desactualizado. Leer instrucciones y registros requeridos. Coincidencia de fuentes no verifica cuentas, servicios ni dependencias.'};
}
function measure(packet){
 const baseline=['ESTADO.md','TAREAS.md','DECISIONES.md'].map(n=>path.resolve(root,'../..',n));
 const baselineBytes=baseline.reduce((n,p)=>n+fs.statSync(p).size,0),packetBytes=Buffer.byteLength(packet);
 return {baseline:'Lectura completa de tres registros raíz, referencia hipotética; no sustituye instrucciones obligatorias',baselineBytes,packetBytes,reductionPercent:Number(((1-packetBytes/baselineBytes)*100).toFixed(2)),tokens:null,quotaSavings:null};
}
if(require.main===module){try{const packet=JSON.stringify(build());console.log(process.argv.includes('--medir')?JSON.stringify(measure(packet)):packet);}catch(e){console.error(e.message);process.exitCode=1;}}
module.exports={build,measure};
