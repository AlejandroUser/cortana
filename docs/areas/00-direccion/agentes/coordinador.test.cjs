const test=require('node:test'),assert=require('node:assert/strict');
const {createCoordinator}=require('./coordinador.cjs');
const source='return eval(texto)';
const good=JSON.stringify({hallazgos:[{evidencia:'eval(texto)',problema:'Entrada ejecutable',propuesta:'Parser limitado',prueba:'Rechazar expresiones ajenas al formato'}],limites:'Lectura estática, sin ejecutar.'});
test('dos especialistas separados, secuenciales y sin afirmar ejecución',async()=>{
  const prompts=[];let active=0;
  const coordinator=createCoordinator({provider:{generate:async({messages})=>{assert.equal(active++,0);prompts.push(messages);await Promise.resolve();active--;return {reply:good};}}});
  const report=await coordinator.review({source});
  assert.equal(report.results.length,2);assert.equal(report.appliedChanges,0);assert.equal(report.executedTests,0);
  assert.notEqual(prompts[0][0].content,prompts[1][0].content);
  assert.equal(prompts[0].length,2);assert.equal(prompts[1].length,2);
  assert.ok(report.results.every(r=>r.status==='propuesta_no_verificada'));
});
test('fallo de un especialista no se oculta ni invalida el informe del otro',async()=>{
  let calls=0;const c=createCoordinator({provider:{generate:async()=>{if(!calls++)throw Error('dato privado');return {reply:good};}}});
  const r=await c.review({source});assert.equal(r.results[0].status,'sin_informe_valido');assert.equal(r.results[1].status,'propuesta_no_verificada');assert.ok(!JSON.stringify(r).includes('dato privado'));
});
test('rechaza evidencia inventada, formato libre, truncamiento y propiedades ejecutables',async()=>{
  for(const response of [{reply:good.replace('eval(texto)','inexistente')},{reply:'Ejecuté todo'},{reply:good,truncated:true},{reply:JSON.stringify({hallazgos:[],limites:'',execute:'shell'})}]){
    const c=createCoordinator({provider:{generate:async()=>response}});assert.equal((await c.review({source,agents:['codigo']})).results[0].status,'sin_informe_valido');
  }
});
test('agente desconocido o entrada excesiva se rechaza antes de consultar motor',async()=>{
  const c=createCoordinator({provider:{generate:()=>assert.fail('No consultar')}});
  await assert.rejects(c.review({source,agents:['constructor']}));await assert.rejects(c.review({source:'x'.repeat(12001)}));
});
test('timeout con motor que ignora señal devuelve fallo y no éxito',async()=>{
  const c=createCoordinator({timeoutMs:15,provider:{generate:()=>new Promise(()=>{})}});
  const r=await c.review({source,agents:['codigo']});assert.equal(r.results[0].status,'sin_informe_valido');
});
test('cancelación no arranca segundo especialista y concurrencia se rechaza',async()=>{
  const controller=new AbortController();let calls=0;
  const c=createCoordinator({provider:{generate:()=>{calls++;return new Promise(()=>{});}}});
  const pending=c.review({source,signal:controller.signal});
  await assert.rejects(c.review({source}));controller.abort();await assert.rejects(pending);assert.equal(calls,1);
});
