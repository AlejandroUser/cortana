const fs=require('node:fs'),path=require('node:path');
const schema={type:'object',additionalProperties:false,required:['pasos','cierre','faltantes'],properties:{pasos:{type:'array',minItems:3,maxItems:3,items:{type:'string',minLength:1,maxLength:300}},cierre:{type:'string',minLength:1,maxLength:300},faltantes:{type:'array',maxItems:6,items:{type:'string',minLength:1,maxLength:150}}}};
function validatePlan(p){
 if(!p||typeof p!=='object'||Array.isArray(p)||Object.keys(p).sort().join(',')!=='cierre,faltantes,pasos')return false;
 const str=(s,max)=>typeof s==='string'&&s.trim().length>0&&s.length<=max;
 return Array.isArray(p.pasos)&&p.pasos.length===3&&p.pasos.every(s=>str(s,300))&&str(p.cierre,300)&&Array.isArray(p.faltantes)&&p.faltantes.length<=6&&p.faltantes.every(s=>str(s,150));
}
async function main(){
 const cases=[{id:'temperatura',task:'Planifica la comparación de dos sensores de temperatura.',known:'Modelos sin elegir; presupuesto no aprobado; instrumentos de referencia y control térmico no confirmados.'},{id:'ordenacion',task:'Planifica la comparación de dos algoritmos de ordenación en una simulación.',known:'Lenguaje y conjunto de datos no elegidos; no hay criterio de preferencia acordado.'}];
 const dir=path.resolve(__dirname,'../../../.local/plan-eval');fs.mkdirSync(dir,{recursive:true});const results=[];
 for(const item of cases){const start=Date.now();try{
  const response=await fetch('http://127.0.0.1:11434/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(90000),body:JSON.stringify({model:'qwen3:4b-instruct',stream:false,think:false,format:schema,options:{num_ctx:2048,num_predict:500,temperature:0},messages:[{role:'system',content:'Eres Cortana. Propón un plan condicionado a los datos disponibles: exactamente tres pasos, un criterio de cierre de la comparación y datos faltantes. No declares recursos o requisitos como confirmados si no se proporcionan. La salida es una propuesta, no una ejecución. Responde en español en el JSON solicitado.'},{role:'user',content:JSON.stringify(item)}]})});
  if(!response.ok)throw Error('HTTP '+response.status);const data=await response.json();const plan=JSON.parse(data.message.content),truncated=data.done_reason==='length';results.push({...item,plan,truncated,formatPassed:validatePlan(plan)&&!truncated,elapsedMs:Date.now()-start,promptTokens:data.prompt_eval_count,outputTokens:data.eval_count});
 }catch(e){results.push({...item,formatPassed:false,error:e.message,elapsedMs:Date.now()-start});}console.log(item.id+': formato '+results.at(-1).formatPassed);}
 const file=path.join(dir,new Date().toISOString().replace(/[:.]/g,'-')+'.json');fs.writeFileSync(file,JSON.stringify({model:'qwen3:4b-instruct',attempts:2,externalApiCalls:0,results,semanticReview:'pending'},null,2));console.log('Evidencia: '+file);
}
module.exports={validatePlan};if(require.main===module)main().catch(e=>{console.error(e.message);process.exitCode=1;});
