const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{randomUUID}=require('node:crypto');
const {createBlueManager}=require('./gestor-blue.cjs');
async function main(){
 const persistenceFile=path.resolve(__dirname,'../../../../../.local/blue-demo-state/jobs.sqlite');
 const key=randomUUID();let m=createBlueManager({persistenceFile});
 try{
  const j=m.start({requestKey:key}),end=await m.wait(j.id);assert.equal(end.status,'completed');assert.equal(end.result.passed,10);await m.close();m=null;
  m=createBlueManager({persistenceFile});const recovered=m.start({requestKey:key});assert.equal(recovered.id,j.id);assert.deepEqual(recovered.result,end.result);assert.equal(recovered.status,'completed');
  const result={mode:'fixed_synthetic_blue',completed:true,recoveredSameId:true,resultPreserved:true,modelCalls:0,passed:10,tool:recovered.result.tool,persistent:true};
  fs.writeFileSync(path.join(__dirname,'resultado-sigma03.json'),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
 }finally{await m?.close();}
}
main().catch(()=>{console.error('No se confirmó persistencia Blue; revisar historial antes de repetir.');process.exitCode=1;});
