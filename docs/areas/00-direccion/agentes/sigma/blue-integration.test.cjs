const test=require('node:test'),assert=require('node:assert/strict');
const {runBlueFixture}=require('./herramienta-blue.cjs');
test('Blue real: tres estados y procedencia por regla; no eventos, modelo o cambios reales',async()=>{
 const r=await runBlueFixture();assert.equal(r.passed,10);assert.equal(r.results.filter(x=>x.status==='match').length,2);assert.equal(r.results.filter(x=>x.status==='no_match').length,2);assert.equal(r.results.filter(x=>x.status==='unknown').length,6);
 assert.equal(r.results.find(x=>x.caseId==='missing_operation').reason,'missing_fields');assert.equal(r.results.find(x=>x.caseId==='other_product').reason,'out_of_scope');
 assert.equal(new Set(r.results.map(x=>x.ruleSha256)).size,1);assert.ok(r.results.every(x=>x.engineVersion==='2.1.0'));assert.equal(r.appliedChanges,0);
});
test('aborto previo no inicia campaña Blue',async()=>{
 const c=new AbortController();c.abort();await assert.rejects(runBlueFixture({signal:c.signal}),e=>e.name==='AbortError');
});
test('aborto en vuelo descarta el informe y se resuelve al cierre del hijo',async()=>{
 const c=new AbortController(),pending=runBlueFixture({signal:c.signal});c.abort();await assert.rejects(pending,e=>e.code==='CANCELLED');
});
