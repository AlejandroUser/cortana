// Ejecutor local sin LLM. Solo suites declaradas; no servicios habituales ni APIs.
const fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const {fingerprint}=require('./huella-fuentes.cjs');
const direction='docs/areas/00-direccion/';
const extended=[
 'orchestration.test.cjs',
 'study-library.test.cjs','commands.test.cjs','google-calendar.test.cjs','google-oauth.test.cjs','agenda.test.cjs','auditor-regresion.test.cjs','laboratorio/integracion.test.cjs','laboratorio/gestor.test.cjs',
 'laboratorio/persistencia.test.cjs','laboratorio/archivo.test.cjs','laboratorio/idempotencia.test.cjs',
 'agentes/coordinador.test.cjs','agentes/ag02.test.cjs','agentes/arbitro.test.cjs','agentes/campanas.test.cjs',
 'agentes/sigma/blue-integration.test.cjs','agentes/sigma/gestor-blue.test.cjs','verificar-ejecutor.test.cjs','evidencia.test.cjs','huella.test.cjs','jornada.test.cjs','recuperacion.test.cjs','blue-definition.test.cjs','planes-format.test.cjs','comparison.test.cjs','message-review.test.cjs','evaluacion-v1/runner.test.cjs'
].map(p=>direction+p).concat(['verificar-ui-06.cjs','verificar-ui-07.cjs','verificar-ui-08.cjs','verificar-gd-01.cjs','verificar-blue-ui-01.cjs'].map(p=>'docs/areas/03-interfaz/'+p));
function runTask({command,args,cwd=root,timeoutMs=180000,maxBytes=4*1024*1024}){
 return new Promise(resolve=>{
  const start=Date.now();let output='',bytes=0,problem=null;
  const child=spawn(command,args,{cwd,shell:false,windowsHide:true,env:{...process.env,PYTHONDONTWRITEBYTECODE:'1'}});
  const timer=setTimeout(()=>{problem='timeout';child.kill();},timeoutMs);
  const collect=chunk=>{bytes+=chunk.length;if(bytes<=maxBytes)output+=chunk.toString();else if(!problem){problem='output_limit';child.kill();}};
  child.stdout.on('data',collect);child.stderr.on('data',collect);
  child.on('error',e=>{problem=e.code||'spawn_error';});
  child.on('close',(code,signal)=>{clearTimeout(timer);resolve({ok:code===0&&!problem,code,signal,problem,durationMs:Date.now()-start,output});});
 });
}
async function main(){
 const group=process.argv[2]||'all';if(!['all','core','extended','python'].includes(group)){console.error('Uso: node scripts/verificar.cjs [all|core|extended|python]');process.exitCode=2;return;}
 const selected=group==='all'?['core','extended','python']:[group];
 const tasks={
  core:{command:process.execPath,args:['--test',...fs.readdirSync(path.join(root,'tests')).filter(n=>n.endsWith('.test.cjs')).sort().map(n=>'tests/'+n),'src/connectors/cloud-briefing/cloud-briefing.test.cjs']},
  extended:{command:process.execPath,args:['--test',...extended]},
  python:{command:path.join(root,'.local/voice-eval/venv/Scripts/python.exe'),args:['-m','unittest','blue_test.py'],cwd:path.join(root,direction,'agentes/sigma')}
 };
 const reports=path.join(root,'.local/verification');fs.mkdirSync(reports,{recursive:true});
 const runId=new Date().toISOString().replace(/[:.]/g,'-');const results=[],sourceBefore=fingerprint();
 for(const name of selected){
  const result=await runTask(tasks[name]);const log=path.join(reports,runId+'-'+name+'.log');fs.writeFileSync(log,result.output);
  const {output,...summary}=result;results.push({name,...summary,log});
  console.log(`${name}: ${result.ok?'OK':'FALLO'} (${result.durationMs} ms) — ${log}`);
  if(!result.ok)console.error(result.output.slice(-3500)||result.problem);
 }
 const sourceAfter=fingerprint(),sourceStable=sourceBefore.value===sourceAfter.value;
 const report={runId,group,ok:results.every(r=>r.ok)&&sourceStable,modelCalls:0,sourceBefore,sourceAfter,sourceStable,results};
 if(!sourceStable)console.error('FALLO: fuentes cambiaron durante la verificación; evidencia no reutilizable.');
 const reportPath=path.join(reports,runId+'.json');fs.writeFileSync(reportPath,JSON.stringify(report,null,2));
 console.log('Informe: '+reportPath);if(!report.ok)process.exitCode=1;
}
module.exports={runTask};if(require.main===module)main().catch(e=>{console.error(e.message);process.exitCode=1;});
