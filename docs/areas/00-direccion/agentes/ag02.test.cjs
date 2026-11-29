const test=require('node:test'),assert=require('node:assert/strict');
const {createCoordinator}=require('./coordinador.cjs');
const {createStructuredProvider}=require('./motor-estructurado.cjs');
test('diagnóstico distingue JSON inválido, contrato, corte y proveedor sin revelar mensajes',async()=>{
 for(const [response,code] of [[{reply:'texto'},'INVALID_JSON'],[{reply:'{}'},'INVALID_REPORT'],[{reply:'{}',truncated:true},'TRUNCATED']]){
  const r=await createCoordinator({provider:{generate:async()=>response}}).review({source:'x',agents:['codigo']});assert.equal(r.results[0].errorCode,code);assert.ok(Number.isFinite(r.results[0].elapsedMs));
 }
 const r=await createCoordinator({provider:{generate:async()=>{throw Error('SECRETO');}}}).review({source:'x',agents:['codigo']});assert.equal(r.results[0].errorCode,'PROVIDER_ERROR');assert.ok(!JSON.stringify(r).includes('SECRETO'));
});
test('timeout conserva causa específica y no acepta resultado',async()=>{
 const r=await createCoordinator({timeoutMs:5,provider:{generate:()=>new Promise(()=>{})}}).review({source:'x',agents:['codigo']});assert.equal(r.results[0].errorCode,'TIMEOUT');assert.equal(r.results[0].report,null);
});
test('motor experimental manda esquema a loopback, conserva señal y detecta corte',async()=>{
 const signal=new AbortController().signal;
 const p=createStructuredProvider({fetcher:async(url,options)=>{assert.equal(url,'http://127.0.0.1:11434/api/chat');assert.equal(options.signal,signal);const b=JSON.parse(options.body);assert.equal(b.format.additionalProperties,false);assert.equal(b.options.num_predict,400);assert.equal(b.options.num_ctx,2048);assert.equal(b.stream,false);assert.equal(b.think,false);return {ok:true,json:async()=>({message:{content:'{}'},done_reason:'length'})};}});
 assert.equal((await p.generate({messages:[],signal})).truncated,true);
});
test('fallo local se codifica sin exponer cuerpo o respuesta del proveedor',async()=>{
 const p=createStructuredProvider({fetcher:async()=>({ok:false})});await assert.rejects(p.generate({messages:[],signal:new AbortController().signal}),e=>e.code==='PROVIDER_UNAVAILABLE');
});
test('modo compacto limita hallazgos sin modificar esquema base ni perder rol',async()=>{
 const {schema}=require('./motor-estructurado.cjs');
 const p=createStructuredProvider({compact:true,fetcher:async(url,o)=>{const b=JSON.parse(o.body);assert.equal(b.format.properties.hallazgos.maxItems,1);assert.equal(b.format.properties.hallazgos.items.properties.evidencia.maxLength,160);assert.match(b.messages[0].content,/rol original/);return {ok:true,json:async()=>({message:{content:'{}'},done_reason:'stop'})};}});
 await p.generate({messages:[{role:'system',content:'rol original'},{role:'user',content:'sintético'}],signal:new AbortController().signal});assert.equal(schema.properties.hallazgos.maxItems,2);
});
