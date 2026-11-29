// Adaptador experimental exclusivo del ensayo; no altera el motor de la aplicación.
const text={type:'string',minLength:1,maxLength:1200};
const schema={type:'object',additionalProperties:false,required:['hallazgos','limites'],properties:{
 hallazgos:{type:'array',maxItems:2,items:{type:'object',additionalProperties:false,required:['evidencia','problema','propuesta','prueba'],properties:{evidencia:text,problema:text,propuesta:text,prueba:text}}},limites:text
}};
function createStructuredProvider({fetcher=fetch,compact=false}={}){
 const format=structuredClone(schema);
 if(compact){format.properties.hallazgos.maxItems=1;for(const field of Object.values(format.properties.hallazgos.items.properties))field.maxLength=160;format.properties.limites.maxLength=160;}
 return {async generate({messages,signal}){
   let response;
   const input=compact?[{role:'system',content:messages[0].content+' Entrega como máximo UN hallazgo prioritario. Cada campo con máximo 15 palabras. Evita repetir todo el código. Si no hay un riesgo concreto, hallazgos debe ser [].'},...messages.slice(1)]:messages;
   try{response=await fetcher('http://127.0.0.1:11434/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},signal,body:JSON.stringify({model:'qwen3:4b-instruct',messages:input,stream:false,think:false,format,keep_alive:'5m',options:{num_ctx:2048,num_predict:400,temperature:0}})});}catch(e){if(signal.aborted)throw e;throw Object.assign(Error('Motor no disponible.'),{code:'PROVIDER_UNAVAILABLE'});}
   if(!response.ok)throw Object.assign(Error('Motor no disponible.'),{code:'PROVIDER_UNAVAILABLE'});
   const data=await response.json();
   return {reply:data.message?.content,truncated:data.done_reason==='length'};
 }};
}
module.exports={createStructuredProvider,schema};
