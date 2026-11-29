const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {openWorkflow,planAssignments}=require('../scripts/flujo-desarrollo.cjs');

test('el equipo sigue la entrega real, incluidos rechazo, corrección y cierre',t=>{
 const workflow=openWorkflow(':memory:');
 t.after(()=>workflow.close());
 const id='CT-EQUIPO';
 const plan=()=>planAssignments(workflow.summary(id));
 const first='1'.repeat(40),second='2'.repeat(40);
 assert.deepEqual(plan(),[{role:'spec',model:'gpt-6.2-astra'}]);
 workflow.record(id,'spec',null,'definido','Objetivo sintético');
 const builder=[{role:'builder',model:'gpt-6.2-sol'}];
 assert.deepEqual(plan(),builder);
 workflow.record(id,'builder',first,'entregado','Primera revisión');
 const reviews=['seguridad','ux','ui','codigo'].map(role=>({role,model:'gpt-6.1-terra'}));
 assert.deepEqual(plan(),reviews);
 workflow.record(id,'ui',first,'requiere cambios','Corregir contraste');
 assert.deepEqual(plan(),builder);
 workflow.record(id,'builder',second,'entregado','Contraste corregido');
 for(const [index,{role}] of reviews.entries()){
  workflow.record(id,role,second,'aprobado','Caso de prueba verificado');
  if(index<reviews.length-1)assert.deepEqual(plan(),reviews.slice(index+1));
 }
 assert.deepEqual(plan(),[{role:'direccion',model:'gpt-6.2-astra'}]);
 workflow.record(id,'direccion',second,'aprobado','Revisión final');
 assert.deepEqual(plan(),[]);
});

test('entrega retomable y cuatro revisiones vinculadas al mismo cambio',t=>{
 const staging=path.resolve(__dirname,'../.local');
 fs.mkdirSync(staging,{recursive:true});
 const directory=fs.mkdtempSync(path.join(staging,'flujo-test-'));
 const file=path.join(directory,'test.sqlite');
 let workflow=openWorkflow(file);
 t.after(()=>workflow.close());
 const first='a'.repeat(40),next='b'.repeat(40);
 workflow.record('CT-TEST','spec',null,'definido','Caso de prueba.');
 workflow.record('CT-TEST','builder',first,'entregado','Primera entrega.');
 workflow.record('CT-TEST','seguridad',first,'requiere cambios','Observación.');
 workflow.close();
 workflow=openWorkflow(file);
 assert.equal(workflow.summary('CT-TEST').reviews[0].verdict,'requiere cambios');
 assert.throws(()=>workflow.record('CT-TEST','direccion',first,'aprobado','Entrada incompleta.'));
 workflow.record('CT-TEST','builder',next,'entregado','Corrección.');
 assert.throws(()=>workflow.record('CT-TEST','seguridad',first,'aprobado','Versión antigua.'));
 for(const role of ['seguridad','ux','ui','codigo']){
  workflow.record('CT-TEST',role,next,'aprobado','Evidencia de prueba.');
 }
 const summary=workflow.record('CT-TEST','direccion',next,'aprobado','Dictamen de prueba.');
 assert.equal(summary.approval.revision,next);
 assert.deepEqual(summary.missing,[]);
 assert.throws(()=>workflow.record('CT-TEST','ui',next,'requiere cambios','Entrega cerrada.'));
});
