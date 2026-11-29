const fs=require('node:fs'),path=require('node:path'),{randomUUID}=require('node:crypto'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),defaultDir=path.join(root,'.local/workflow');
const types=['documentacion','codigo','diagnostico','verificacion'];
function createLedger(dir=defaultDir){
 fs.mkdirSync(dir,{recursive:true});
 const file=id=>{if(!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id||''))throw Error('ID inválido');return path.join(dir,id+'.json');};
 return {
  start(type){if(!types.includes(type))throw Error('Tipo: '+types.join('|'));const item={id:randomUUID(),type,startedAt:new Date().toISOString(),status:'open',quota:null};fs.writeFileSync(file(item.id),JSON.stringify(item),{flag:'wx'});return item;},
  finish(id,status,rework){
   if(!['aprobado','fallido','bloqueado'].includes(status)||!Number.isInteger(rework)||rework<0)throw Error('Estado/correcciones inválidos');
   // Un solo cierre por tarea incluso si dos procesos compiten.
   const lock=file(id)+'.lock';const fd=fs.openSync(lock,'wx');
   try{const item=JSON.parse(fs.readFileSync(file(id),'utf8'));if(item.status!=='open')throw Error('Tarea ya cerrada');
    const endedAt=new Date().toISOString();const result={...item,status,endedAt,elapsedMs:Date.parse(endedAt)-Date.parse(item.startedAt),rework};
    fs.writeFileSync(file(id),JSON.stringify(result));return result;
   }finally{fs.closeSync(fd);fs.unlinkSync(lock);}
  },
  summary(){const items=fs.readdirSync(dir).filter(n=>/^[a-f0-9-]{36}\.json$/.test(n)).map(n=>JSON.parse(fs.readFileSync(path.join(dir,n),'utf8')));return {total:items.length,open:items.filter(i=>i.status==='open').map(i=>({id:i.id,type:i.type})),closed:items.filter(i=>i.status!=='open').length,rework:items.reduce((n,i)=>n+(i.rework||0),0),elapsedMs:items.reduce((n,i)=>n+(i.elapsedMs||0),0),quotaSavings:null,notice:'Tiempo transcurrido incluye esperas; correcciones declaradas, no calidad independiente. Sin comparación de cuota.'};}
 };
}
function main(){const [cmd,a,b,c,...extra]=process.argv.slice(2);if(extra.length)throw Error('Argumentos extra');const ledger=createLedger();
 if(cmd==='iniciar'&&!b)console.log(JSON.stringify(ledger.start(a)));
 else if(cmd==='cerrar')console.log(JSON.stringify(ledger.finish(a,b,Number(c))));
 else if(cmd==='resumen'&&!a){const state=JSON.parse(execFileSync(process.execPath,['scripts/estado-trabajo.cjs','--breve'],{cwd:root,encoding:'utf8',windowsHide:true,timeout:10000,maxBuffer:65536}));console.log(JSON.stringify({state,work:ledger.summary()}));}
 else throw Error('Uso: jornada.cjs iniciar TIPO | cerrar ID aprobado|fallido|bloqueado CORRECCIONES | resumen');
}
module.exports={createLedger};if(require.main===module)try{main();}catch(e){console.error(e.message);process.exitCode=1;}
