const {spawn}=require('node:child_process'),path=require('node:path');
const root=path.resolve(__dirname,'../../../../..');
async function runBlueFixture({signal,onPid}={}){
 signal?.throwIfAborted();
 return new Promise((resolve,reject)=>{
  const child=spawn(path.join(root,'.local/voice-eval/venv/Scripts/python.exe'),[path.join(__dirname,'campana_blue.py')],{cwd:root,windowsHide:true,shell:false});
  let stdout='',size=0,failed=false;
  const stop=()=>child.kill();
  const timer=setTimeout(()=>{failed=true;stop();},20000);
  signal?.addEventListener('abort',stop,{once:true});if(signal?.aborted)stop();
  child.stdout.setEncoding('utf8');
  child.stdout.on('data',chunk=>{size+=Buffer.byteLength(chunk);if(size>256*1024){failed=true;stop();}else stdout+=chunk;});
  child.stderr.on('data',()=>{});
  child.on('error',()=>{failed=true;});
  // close confirma fin del hijo y cierre de pipes; una solicitud de aborto no basta.
  child.on('close',code=>{
   clearTimeout(timer);signal?.removeEventListener('abort',stop);
   onPid?.(null);
   if(failed||code!==0||signal?.aborted)return reject(Object.assign(Error('No se confirmó la campaña Blue.'),{code:signal?.aborted?'CANCELLED':'BLUE_FAILED'}));
   try{
    const result=JSON.parse(stdout);
    if(result.mode!=='fixed_synthetic_campaign'||result.cases!==10||result.passed!==10||result.modelCalls!==0||result.collectedSystemEvents!==0||result.appliedChanges!==0||result.automaticPromotion!==false||!Array.isArray(result.results)||result.results.length!==10||result.results.some(r=>!['match','no_match','unknown'].includes(r.status)||r.provesSecurity!==false||!/^[a-f0-9]{64}$/.test(r.ruleSha256)))throw Error('Resultado inválido.');
    resolve(result);
   }catch{reject(Object.assign(Error('Informe Blue inválido.'),{code:'INVALID_BLUE_REPORT'}));}
  });
  onPid?.(child.pid||null);
 });
}
module.exports={runBlueFixture};
if(require.main===module)runBlueFixture().then(result=>{
 require('node:fs').writeFileSync(path.join(__dirname,'resultado-sigma02.json'),JSON.stringify(result,null,2)+'\n');
 console.log(JSON.stringify({cases:result.cases,passed:result.passed,modelCalls:0,statusCounts:result.results.reduce((a,r)=>(a[r.status]=(a[r.status]||0)+1,a),{})}));
}).catch(()=>{console.error('Campaña no confirmada.');process.exitCode=1;});
