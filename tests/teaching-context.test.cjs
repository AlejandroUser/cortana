const test=require('node:test'),assert=require('node:assert/strict');const {randomUUID}=require('node:crypto');const {createApp}=require('../src/app.cjs');
async function fixture(t){
 const seen=[];const app=createApp({database:':memory:',enableStreaming:true,provider:{async generate({messages}){seen.push(messages);return {reply:'Texto sintético',truncated:false};},async *generateStream({messages}){seen.push(messages);yield {type:'delta',text:'Texto sintético'};yield {type:'done',truncated:false};}},fetcher:async()=>assert.fail('No navegar ni consultar Ollama')});
 await new Promise(r=>app.server.listen(0,'127.0.0.1',r));t.after(()=>new Promise(r=>{app.server.closeAllConnections();app.server.close(r);}));const base='http://127.0.0.1:'+app.server.address().port;const token=(await(await fetch(base)).text()).match(/name="cortana-token" content="([a-f0-9]+)"/)[1];
 return {seen,async chat(message,progressive=false){const response=await fetch(base+(progressive?'/api/chat/stream':'/api/chat'),{method:'POST',headers:{'Content-Type':'application/json','X-Cortana-Token':token},body:JSON.stringify({message,requestId:randomUUID()})});assert.equal(response.status,200);await response.text();return seen.at(-1);}};
}
for(const progressive of [false,true])test(`docencia contexto ${progressive?'stream':'JSON'}: referencia atribuida sin navegación`,async t=>{
 const f=await fixture(t);const message='Enséñame corriente, voltaje y resistencia con ejemplo y un recurso para estudiar.';const messages=await f.chat(message,progressive),system=messages[0].content;
 assert.equal(messages.at(-1).content,message);assert.match(system,/OpenStax, University Physics Volume 2, 9\.1 Electrical Current/);assert.match(system,/https:\/\/openstax\.org\/books\/university-physics-volume-2\/pages\/9-1-electrical-current/);assert.match(system,/revisada por Dirección/);assert.match(system,/no navegación en tiempo real/);assert.match(system,/No tienes Internet/);
 assert.match(system,/por unidad de carga/);assert.match(system,/corriente es carga que pasa por unidad de tiempo/);assert.match(system,/No inventes temarios, libros, editoriales o enlaces/);
});
test('docencia contexto: referencia selectiva, no inventa navegación ni aparece por defecto',async t=>{
 const f=await fixture(t);
 for(const message of ['Hola','Calcula la corriente de 12 V y 330 ohmios','Recomienda un recurso sobre historia']){
  const messages=await f.chat(message);assert.ok(!messages[0].content.includes('Referencia seleccionada y revisada por Dirección'));assert.match(messages[0].content,/navegación en tiempo real, que no tienes/);
 }
});
