const test=require('node:test'),assert=require('node:assert/strict'),{randomUUID}=require('node:crypto');
const {buildDraft}=require('../../../src/planning/comparison.cjs'),{createApp}=require('../../../src/app.cjs');
const complete='/plan comparar\nObjetivo: comparar ordenación\nOpciones: algoritmo A; algoritmo B\nRecursos: PC de prueba\nProtocolo: usar la misma lista y registrar corrección y tiempo\nCierre: tabla de resultados y condiciones de ensayo\nPendientes: ninguno';
test('plan: datos pendientes no se transforman en procedimiento o supuestos',()=>{
 for(const text of ['/plan comparar','/plan comparar\nObjetivo: comparar sensores de presión\nPendientes: modelos y presupuesto','/plan comparar\nObjetivo: comparar métodos numéricos\nOpciones: método A; método B\nPendientes: dataset y protocolo']){
  const p=buildDraft(text);assert.equal(p.status,'needs_information');assert.deepEqual(p.steps,[]);assert.equal(p.executable,false);assert.equal(p.verified,false);
 }
});
test('plan: completo produce borrador sin umbral, igualdad de tiempos o ejecución',()=>{
 const p=buildDraft(complete);assert.equal(p.status,'draft');assert.equal(p.steps.length,3);assert.match(p.reply,/tabla de resultados y condiciones de ensayo/);assert.equal(p.verified,false);assert.doesNotMatch(p.reply,/0[.,]5|tiempos id[eé]nticos/);
 assert.equal(buildDraft(complete.replace('ninguno','presupuesto por aprobar')).status,'needs_information');
});
test('plan: rechaza campos duplicados, desconocidos y opciones iguales',()=>{
 assert.throws(()=>buildDraft(complete+'\nRecursos: otro'));assert.throws(()=>buildDraft(complete+'\nComando: ejecutar'));
 assert.equal(buildDraft(complete.replace('algoritmo B','algoritmo A')).status,'needs_information');
});
test('plan HTTP: JSON y stream sin modelo, análisis o memoria',async t=>{
 let calls=0;const app=createApp({database:':memory:',enableStreaming:true,provider:{async generate(){calls++;throw Error('No usar modelo');},async *generateStream(){calls++;throw Error('No usar modelo');}},fetcher:async()=>assert.fail('Sin acceso externo')});
 await new Promise(r=>app.server.listen(0,'127.0.0.1',r));t.after(()=>{app.server.closeAllConnections();return new Promise(r=>app.server.close(r));});
 const base='http://127.0.0.1:'+app.server.address().port,token=(await(await fetch(base)).text()).match(/name="cortana-token" content="([a-f0-9]+)"/)[1];
 for(const stream of [false,true])for(const message of ['/plan comparar',complete]){
  const r=await fetch(base+(stream?'/api/chat/stream':'/api/chat'),{method:'POST',headers:{'Content-Type':'application/json','X-Cortana-Token':token},body:JSON.stringify({message,requestId:randomUUID()})});assert.equal(r.status,200);const raw=await r.text(),result=JSON.parse(stream?raw.trim().split('\n').at(-1):raw);assert.equal(result.contextCommitted,false);assert.equal(result.toolResult.verified,false);assert.deepEqual(result.sources,[]);
 }
 assert.equal(calls,0);assert.equal(app.memory.list().length,0);
});
