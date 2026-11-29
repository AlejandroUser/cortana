const fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto');
const {createCoordinator}=require('./coordinador.cjs'),{createStructuredProvider}=require('./motor-estructurado.cjs');
const hash=file=>createHash('sha256').update(fs.readFileSync(file)).digest('hex');
async function main(){
 const corpus=path.join(__dirname,'../../06-calidad/ag03-casos.json');
 const cases=JSON.parse(fs.readFileSync(corpus,'utf8'));
 if(!Array.isArray(cases)||cases.length!==6)throw Error('Corpus inválido');
 const files=['coordinador.cjs','motor-estructurado.cjs'];
 const hashes=Object.fromEntries(files.map(f=>[f,hash(path.join(__dirname,f))]));
 const baseline={corpusHash:hash(corpus),hashes};
 const out=path.join(__dirname,'resultado-ag03.json');if(fs.existsSync(out))throw Error('Resultado existente; no repetir reserva');
 const results=[],coordinator=createCoordinator({provider:createStructuredProvider({compact:true}),timeoutMs:60000});
 fs.writeFileSync(out,JSON.stringify({...baseline,status:'running',results},null,2));
 for(const c of cases){
   // Nunca enviar expected/control al motor.
   const result=await coordinator.review({source:c.source,agents:[c.agent]});
   results.push({id:c.id,...result.results[0]});
   fs.writeFileSync(out,JSON.stringify({...baseline,status:'running',results},null,2));
   console.log(JSON.stringify(results.at(-1)));
 }
 for(const f of files)if(hash(path.join(__dirname,f))!==hashes[f])throw Error('Variante modificada durante evaluación');
 fs.writeFileSync(out,JSON.stringify({...baseline,status:'completed',modelCalls:6,appliedChanges:0,results},null,2)+'\n');
}
main().catch(()=>{console.error('Evaluación no completada; conservar evidencia parcial, no repetir automáticamente.');process.exitCode=1;});
