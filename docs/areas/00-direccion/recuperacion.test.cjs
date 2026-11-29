const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path');
const {Memory}=require('../../../src/memory.cjs'),{createApp}=require('../../../src/app.cjs');
const {cases}=require('./evaluar-respuestas-01.cjs');
function fixture(t){const m=new Memory(':memory:',path.resolve(__dirname,'../../../storage/schema.sql'));t.after(()=>m.close());return m;}
const brisa='Proyecto ficticio Brisa: plazo pendiente de confirmar. Presupuesto propuesto de 200 unidades ficticias; todavía no aprobado.';
test('recuperación: proyecto explícito y ausencia de ruido en seis consultas',t=>{
 const m=fixture(t),item=m.save(brisa,'project','Brisa');
 for(const c of cases)assert.deepEqual(m.relevant(c.message).map(x=>x.id),['memoria','conflicto'].includes(c.id)?[item.id]:[],c.id);
 assert.deepEqual(m.relevant('¿Qué plazo tiene Brisa?').map(x=>x.id),[item.id]);
 assert.deepEqual(m.relevant('Presupuesto de otro proyecto'),[]);assert.deepEqual(m.relevant('BrisaExtra'),[]);
});
test('recuperación: palabras completas y acentos, sin coincidencia con/confirmar',t=>{
 const m=fixture(t),note=m.save('Tensión medida en consola: 9 voltios. Pendiente de confirmar.');
 assert.deepEqual(m.relevant('sol'),[]);assert.deepEqual(m.relevant('Enséñame con ejemplos'),[]);
 assert.deepEqual(m.relevant('tension').map(x=>x.id),[note.id]);
 assert.deepEqual(m.relevant('Qué estudio sigue pendiente en otro equipo'),[note]);
});
test('recuperación: preguntas generales explícitas acotadas; no basta palabra estudi',t=>{
 const m=fixture(t);for(let i=0;i<10;i++)m.save('Dato sintético '+i,'profile');
 assert.equal(m.relevant('¿Qué recuerdas de mí?').length,8);assert.equal(m.relevant('Revisa mis pendientes').length,8);
 assert.deepEqual(m.relevant('Estoy estudiando una resistencia'),[]);
});
test('recuperación: números distinguen nombres de proyecto',t=>{
 const m=fixture(t),one=m.save('Presupuesto propuesto','project','Brisa 1'),two=m.save('Presupuesto pendiente','project','Brisa 2');
 assert.deepEqual(m.relevant('Presupuesto Brisa 2').map(x=>x.id),[two.id]);assert.deepEqual(m.relevant('Presupuesto Brisa 1').map(x=>x.id),[one.id]);
});
test('recuperación HTTP: contexto adjunto solo para consultas de Brisa',async t=>{
 const seen=[];const app=createApp({database:':memory:',provider:{async generate({messages}){seen.push(messages);return {reply:'Respuesta sintética',truncated:false};}},fetcher:async()=>assert.fail('sin modelo')});
 app.memory.save(brisa,'project','Brisa');await new Promise(r=>app.server.listen(0,'127.0.0.1',r));
 t.after(()=>{app.server.closeAllConnections();return new Promise(r=>app.server.close(r));});
 const base='http://127.0.0.1:'+app.server.address().port,token=(await(await fetch(base)).text()).match(/name="cortana-token" content="([a-f0-9]+)"/)[1];
 for(const c of cases){const response=await fetch(base+'/api/chat',{method:'POST',headers:{'Content-Type':'application/json','X-Cortana-Token':token},body:JSON.stringify({message:c.message})});assert.equal(response.status,200);const result=await response.json();const expected=['memoria','conflicto'].includes(c.id);assert.equal(result.sources.length,expected?1:0);assert.equal(seen.at(-1)[0].content.includes(brisa),expected);}
});
