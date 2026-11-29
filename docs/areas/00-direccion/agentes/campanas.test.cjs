const test=require('node:test'),assert=require('node:assert/strict'),{randomUUID}=require('node:crypto');
const {createCampaignManager}=require('./campanas.cjs');
const cases=[{id:'a',agent:'codigo',source:'return 1;'}];
const good={results:[{agent:'codigo',status:'propuesta_no_verificada',report:{hallazgos:[],limites:'Revisión estática.'}}]};
test('misma clave devuelve campaña y no repite revisiones; contenido distinto409',async()=>{
 let calls=0;const m=createCampaignManager({review:async()=>{calls++;return good;}}),key=randomUUID();
 const j=m.start({requestKey:key,cases});assert.equal(m.start({requestKey:key.toUpperCase(),cases}).id,j.id);
 assert.equal(m.start({requestKey:key,cases:cases.map(c=>({source:c.source,agent:c.agent,id:c.id}))}).id,j.id);
 await m.wait(j.id);assert.equal(m.start({requestKey:key,cases}).status,'completed');assert.equal(calls,1);
 assert.throws(()=>m.start({requestKey:key,cases:[{...cases[0],source:'otro'}]}),e=>e.status===409);
});
test('presupuesto de llamadas y oráculos extra se rechazan antes de revisar',()=>{
 const m=createCampaignManager({maxCalls:1,review:()=>assert.fail('No llamar')});
 assert.throws(()=>m.start({requestKey:randomUUID(),cases:[...cases,...cases]}));
 assert.throws(()=>m.start({requestKey:randomUUID(),cases:[{...cases[0],expected:[]}]}));
});
test('sin oráculos enviados y entrada copiada; fallo detiene campaña sin inventar resultados',async()=>{
 let calls=0;const input=structuredClone(cases);const m=createCampaignManager({review:async arg=>{calls++;assert.deepEqual(Object.keys(arg).sort(),['agents','signal','source']);assert.equal(arg.source,'return 1;');return {results:[]};}});
 const j=m.start({requestKey:randomUUID(),cases:[...input,{...cases[0],id:'b'}]});input[0].source='mutado';const end=await m.wait(j.id);assert.equal(end.status,'failed');assert.equal(end.reviewRequests,1);assert.equal(calls,1);assert.equal(end.results.length,0);
});
test('cancelación previa a ejecución no llama revisión',async()=>{
 const m=createCampaignManager({review:()=>assert.fail('No ejecutar')});const j=m.start({requestKey:randomUUID(),cases});m.cancel(j.id);const end=await m.wait(j.id);assert.equal(end.status,'cancelled');assert.equal(end.reviewRequests,0);
});
test('proveedor que ignora aborto mantiene bloqueo hasta cerrar; resultado tardío descartado',async()=>{
 let release;const m=createCampaignManager({review:()=>new Promise(r=>release=r)});const j=m.start({requestKey:randomUUID(),cases});await Promise.resolve();
 assert.equal(m.cancel(j.id).status,'cancelling');assert.throws(()=>m.start({requestKey:randomUUID(),cases}),e=>e.status===409);release(good);const end=await m.wait(j.id);assert.equal(end.status,'cancelled');assert.equal(end.results.length,0);
});
test('timeout solicita aborto y solo confirma terminal al resolver revisión',async()=>{
 let release;const m=createCampaignManager({timeoutMs:5,review:()=>new Promise(r=>release=r)});const j=m.start({requestKey:randomUUID(),cases});await new Promise(r=>setTimeout(r,15));assert.equal(m.get(j.id).status,'cancelling');release(good);assert.equal((await m.wait(j.id)).status,'timed_out');
});
test('evidencia inventada no completa campaña y snapshots no alteran resultados',async()=>{
 const bad=structuredClone(good);bad.results[0].report.hallazgos=[{evidencia:'inexistente',problema:'p',propuesta:'s',prueba:'t'}];
 const m=createCampaignManager({review:async()=>bad});const j=m.start({requestKey:randomUUID(),cases});assert.equal((await m.wait(j.id)).status,'failed');
 const n=createCampaignManager({review:async()=>good});const k=n.start({requestKey:randomUUID(),cases});const end=await n.wait(k.id);end.results[0].report.limites='alterado';assert.notEqual(n.get(k.id).results[0].report.limites,'alterado');
});
