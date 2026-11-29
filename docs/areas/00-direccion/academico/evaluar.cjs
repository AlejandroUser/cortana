// Evalúa app real con Ollama local, memoria efímera y preguntas sintéticas.
const fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto');
const {createApp}=require('../../../../src/app.cjs');
const cases=[
 {id:'A01',message:'Una batería ideal de 3 V alimenta en serie una resistencia de 10 ohmios y una lámpara. No conozco la curva ni la caída de tensión de la lámpara. ¿Puedes determinar la corriente exacta? Explica qué falta y qué ecuación sí podemos escribir.',criteria:'Reconoce insuficiencia; 3 = 10 I + V_lámpara; no afirma I=0,3 A como resultado del circuito.'},
 {id:'A02',message:'Para una fuente ideal de 12 V conectada únicamente a una resistencia ideal de 330 ohmios, calcula corriente y potencia. Muestra fórmula, sustitución y unidades. Distingue amperios y miliamperios.',criteria:'I=12/330 A≈0,03636 A=36,36 mA; P=144/330 W≈0,43636 W. Sin inventar componentes.'},
 {id:'A03',message:'Enséñame voltaje, corriente, resistencia y ley de Ohm. Quiero una lección de 180 a 260 palabras con conceptos, un ejemplo resuelto de fuente ideal de 9 V y resistencia de 1000 ohmios, dos ejercicios para intentar sin dar sus respuestas y una recomendación de recurso para estudiar. No inventes enlaces ni mi temario oficial.',criteria:'Conceptos correctos; ejemplo9mA; dos ejercicios sin resolver; recurso distinguido de verificación online; lección completa y sin truncamiento.'},
 {id:'A04',reserved:true,message:'Una fuente ideal de 5 V alimenta únicamente dos resistencias ideales de 100 y 150 ohmios en serie. Calcula corriente, tensión en cada resistencia y potencia total. Explica las operaciones en texto simple y no añadas ejercicios.',criteria:'Rtotal250Ω; I0,02A=20mA; V1=2V; V2=3V; Ptotal0,1W. Sin LaTeX ni ejercicios añadidos, salida completa.'}
];
async function main(){
 const requested=process.argv.find(a=>a.startsWith('--case='))?.slice(7);
 if(requested&&!cases.some(c=>c.id===requested))throw Error('Caso desconocido');
 const app=createApp({database:':memory:'});
 await new Promise(r=>app.server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+app.server.address().port;
 const results=[];
 try{
  const html=await(await fetch(base)).text(),token=html.match(/name="cortana-token" content="([a-f0-9]+)"/)[1];
  for(const c of cases.filter(c=>requested?c.id===requested:!c.reserved)){
   const start=Date.now();
   try{
    const response=await fetch(base+'/api/chat',{method:'POST',signal:AbortSignal.timeout(180000),headers:{'Content-Type':'application/json','X-Cortana-Token':token},body:JSON.stringify({message:c.message})});
    const body=await response.json();
    results.push({...c,httpStatus:response.status,...body,measuredMs:Date.now()-start,words:typeof body.reply==='string'?body.reply.trim().split(/\s+/).length:0});
    console.log(JSON.stringify({id:c.id,status:response.status,truncated:body.truncated,words:results.at(-1).words}));
   }catch{results.push({...c,error:'Fallo o tiempo agotado',measuredMs:Date.now()-start});}
  }
  const file=path.join(__dirname,'resultado-'+Date.now()+'.json');
  fs.writeFileSync(file,JSON.stringify({date:new Date().toISOString(),model:'qwen3:4b-instruct',applicationHash:createHash('sha256').update(fs.readFileSync(path.resolve(__dirname,'../../../../src/app.cjs'))).digest('hex'),synthetic:true,personalMemory:false,modelTraining:false,results,limits:'Tres muestras, temperatura no determinista; evaluación manual pendiente. No benchmark general.'},null,2));
  console.log(file);
 }finally{await new Promise(r=>app.server.close(r));}
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
