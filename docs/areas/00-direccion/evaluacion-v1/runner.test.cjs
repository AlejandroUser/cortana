const test=require('node:test'),assert=require('node:assert/strict');
const {runSimulation}=require('./runner-simulado.cjs'),{checkWords}=require('./verificador.cjs');
const corpus=require('./casos.json'),oracles=require('./oraculos.json');
test('extensión: límites, blancos, rango inválido y contenido no evaluado',()=>{
 assert.equal(checkWords(' \n\t ').count,0);assert.equal(checkWords('uno\n\tdos',{wordsMin:2,wordsMax:3}).status,'passed');
 assert.equal(checkWords('uno',{wordsMin:2,wordsMax:3}).status,'too_short');assert.equal(checkWords('uno dos tres cuatro',{wordsMin:2,wordsMax:3}).status,'too_long');
 assert.throws(()=>checkWords('x',{wordsMin:4,wordsMax:2}));assert.equal(checkWords('Afirmación falsa').status,'not_applicable');
});
test('runner: payload sin oráculos y memoria independiente en cada intento',async()=>{
 const hidden=structuredClone(oracles);hidden.cases.forEach(o=>o.acceptance=['ORACULO_NO_DEBE_LLEGAR']);const payloads=[];
 const r=await runSimulation({oracles:hidden,ids:['AJ-M1','AJ-M2'],onPayload:p=>payloads.push(p),simulation:{replies:['Recuerdo guardado','Texto sintético']}});
 assert.equal(r.status,'completed');assert.equal(r.modelCalls,0);assert.equal(r.semanticReview,'not_evaluated');assert.equal(r.attempts.length,2);
 for(const p of payloads)assert.doesNotMatch(JSON.stringify(p),/ORACULO_NO_DEBE_LLEGAR|expectedMemoryKeys|acceptance|wordsMin/);
 assert.ok(r.attempts.every(a=>a.storageUnchanged&&a.sourcesPassed));assert.equal(r.attempts[0].sources.length,1);assert.equal(r.attempts[1].sources.length,0);
});
test('runner: presupuesto cuenta intentos y detiene llamadas adicionales',async()=>{
 const r=await runSimulation({maxCalls:1});assert.equal(r.status,'stopped');assert.equal(r.stopReason,'call_budget');assert.equal(r.simulatedCalls,1);assert.equal(r.activeProvidersAtReturn,0);
});
test('runner: repeticiones tienen fixtures nuevos y fuentes inesperadas detienen',async()=>{
 const r=await runSimulation({ids:['AJ-M1'],repetitions:2});assert.equal(r.attempts.length,2);assert.notEqual(r.attempts[0].sources[0].id,r.attempts[1].sources[0].id);assert.ok(r.attempts.every(a=>a.storageUnchanged&&a.sourcesPassed));
 const wrong=structuredClone(oracles);wrong.cases.find(c=>c.id==='AJ-M1').expectedMemoryKeys=['mirto'];const stopped=await runSimulation({oracles:wrong});assert.equal(stopped.stopReason,'sources_mismatch');assert.equal(stopped.simulatedCalls,1);
});
test('runner: fallo de proveedor se conserva y detiene batería',async()=>{
 const r=await runSimulation({simulation:{failAt:0}});assert.equal(r.status,'stopped');assert.equal(r.simulatedCalls,1);assert.equal(r.attempts[0].httpStatus,400);assert.equal(r.attempts[0].error,'provider_or_response_error');assert.match(r.attempts[0].responseError,/Fallo de proveedor simulado/);
});
test('runner: cancelación espera asentamiento tardío y no inicia siguiente caso',async()=>{
 const controller=new AbortController();const r=await runSimulation({signal:controller.signal,onPayload:()=>controller.abort(),simulation:{delayMs:100,settleAfterAbortMs:30}});
 assert.equal(r.stopReason,'cancelled');assert.equal(r.simulatedCalls,1);assert.equal(r.activeProvidersAtReturn,0);assert.deepEqual(r.events.map(e=>e.type),['provider_started','provider_settled']);
});
test('runner: plazos global y por intento impiden continuación',async()=>{
 const global=await runSimulation({maxDurationMs:1,simulation:{delayMs:100}});assert.equal(global.stopReason,'global_budget');assert.equal(global.attemptsStarted,1);assert.ok(global.simulatedCalls<=1);assert.equal(global.activeProvidersAtReturn,0);
 const attempt=await runSimulation({attemptMs:30,simulation:{delayMs:100}});assert.equal(attempt.stopReason,'attempt_timeout');assert.equal(attempt.simulatedCalls,1);assert.equal(attempt.activeProvidersAtReturn,0);
});
test('runner: un reintento conserva salidas y no supera presupuesto',async()=>{
 const replies=['Corto','palabra '.repeat(130)];const r=await runSimulation({ids:['AJ-D1'],retryWords:true,simulation:{replies}});
 assert.equal(r.status,'completed');assert.equal(r.simulatedCalls,2);assert.equal(r.attempts[0].reply,'Corto');assert.equal(r.attempts[0].words.status,'too_short');assert.equal(r.attempts[1].words.status,'passed');assert.equal(r.wordFailures,1);assert.equal(r.semanticReview,'not_evaluated');
 const limited=await runSimulation({ids:['AJ-D1'],retryWords:true,maxCalls:1,simulation:{replies}});assert.equal(limited.stopReason,'call_budget');assert.equal(limited.simulatedCalls,1);
 const stillShort=await runSimulation({ids:['AJ-D1'],retryWords:true,simulation:{replies:['Corto','Corto']}});assert.equal(stillShort.simulatedCalls,2);assert.equal(stillShort.wordFailures,2);
});
