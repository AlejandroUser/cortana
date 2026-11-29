// Instancia aislada: memoria efímera y motor sintético por defecto.
const {createApp}=require('../../../src/app.cjs');
const real=process.argv.includes('--real');
const app=createApp({database:':memory:',enableAcademic:process.argv.includes('--academic'),enableStreaming:process.argv.includes('--stream'),...(real?{}:{provider:{async *generateStream(){
  for(const text of ['Comprobación ','progresiva ','sintética.']){await new Promise(resolve=>setTimeout(resolve,600));yield {type:'delta',text};}
  yield {type:'done',truncated:false};
},async generate({messages}){
  await new Promise(resolve=>setTimeout(resolve,1800));
  const text=messages.at(-1).content;
  if(text==='fallo sintético')throw Error('Fallo sintético de verificación.');
  return {reply:'## Comprobación sintética\n1. Revisar datos.\n2. Resolver: V = I × R.\n\nCon 2 A y 3 Ω, V = 6 V.',truncated:text==='corte sintético'};
}},fetcher:async()=>({ok:true,json:async()=>({models:[{name:'qwen3:4b-instruct'}]})})})});
app.server.listen(0,'127.0.0.1',()=>console.log('VERIFICACION '+(real?'REAL':'SINTETICA')+' http://127.0.0.1:'+app.server.address().port));
process.on('SIGINT',()=>app.server.close());
