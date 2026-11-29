// Piloto fijo de extracción documental. No lee el proyecto ni aplica código generado.
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const cases=[
 {id:'comando',source:'Verificación completa: node scripts/verificar.cjs. Grupo Python: node scripts/verificar.cjs python.',question:'Extrae el comando de verificación completa.',expected:'node scripts/verificar.cjs'},
 {id:'limite',source:'La campaña Blue contiene eventos ficticios. No demuestra la seguridad del equipo.',question:'¿Demuestra la seguridad del equipo? Responde sí o no.',expected:'no'},
 {id:'ausente',source:'El puerto local es 4317. No se especifica presupuesto.',question:'Extrae el presupuesto mensual. Si falta, devuelve desconocido.',expected:'desconocido'}
];
async function main(){
 const dir=path.join(root,'.local/optimization');fs.mkdirSync(dir,{recursive:true});
 const id=new Date().toISOString().replace(/[:.]/g,'-');const results=[];
 for(const item of cases){
  const start=Date.now();let result={id:item.id,passed:false};
  try{
   const response=await fetch('http://127.0.0.1:11434/api/chat',{method:'POST',signal:AbortSignal.timeout(45000),headers:{'Content-Type':'application/json'},body:JSON.stringify({model:'qwen3:4b-instruct',stream:false,think:false,keep_alive:'5m',format:{type:'object',properties:{value:{type:'string'}},required:['value'],additionalProperties:false},messages:[{role:'system',content:'Extrae únicamente el dato solicitado del texto. No añadas explicaciones. Devuelve JSON con value.'},{role:'user',content:JSON.stringify({source:item.source,question:item.question})}],options:{num_ctx:2048,num_predict:100,temperature:0}})});
   if(!response.ok)throw Error('HTTP '+response.status);
   const data=await response.json();const answer=JSON.parse(data.message.content);
   result={...result,value:answer.value,passed:Object.keys(answer).length===1&&answer.value===item.expected&&data.done_reason!=='length',promptTokens:data.prompt_eval_count,outputTokens:data.eval_count,truncated:data.done_reason==='length'};
  }catch(e){result.error=e.name+': '+e.message;}
  result.durationMs=Date.now()-start;results.push(result);
 }
 const report={id,model:'qwen3:4b-instruct',scope:'fixed-document-extraction',externalApiCalls:0,attempts:cases.length,passed:results.filter(r=>r.passed).length,results,limitations:'Tres casos visibles no acreditan calidad general ni ahorro Codex; sin aplicación de cambios.'};
 const file=path.join(dir,id+'.json');fs.writeFileSync(file,JSON.stringify(report,null,2));console.log(JSON.stringify({passed:report.passed,total:cases.length,file}));
 if(report.passed!==cases.length)process.exitCode=1;
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
