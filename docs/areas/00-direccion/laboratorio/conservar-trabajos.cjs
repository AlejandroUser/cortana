// Transferencia explícita desde la API local previa, solo trabajos ficticios terminales.
const path=require('node:path');
const {createStore}=require('./almacen.cjs');
async function main(){
 const base='http://127.0.0.1:4317';
 const html=await(await fetch(base)).text();const token=html.match(/name="cortana-token" content="([a-f0-9]+)"/)?.[1];
 if(!token)throw Error('Instancia no identificada');
 const response=await fetch(base+'/api/lab/jobs',{headers:{'X-Cortana-Token':token}});
 if(!response.ok)throw Error('No se pudo leer historial previo');
 const {items}=await response.json();
 if(!Array.isArray(items)||items.some(j=>!['completed','cancelled','failed','timed_out'].includes(j.status)))throw Error('Hay trabajos activos; no reiniciar ni transferir');
 if(items.some(j=>j.result&&j.result.scope!=='fixed-synthetic-project'))throw Error('Resultado fuera del alcance ficticio');
 const store=createStore(path.resolve(__dirname,'../../../../.local/lab-state/jobs.sqlite'));
 try{for(const j of [...items].reverse())store.save(j,null);console.log(JSON.stringify({preservedJobs:items.length,activeJobs:0,personalMemoryRead:false}));}finally{store.close();}
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
