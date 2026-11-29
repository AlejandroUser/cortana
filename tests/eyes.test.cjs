const { test }=require('node:test');
const assert=require('node:assert/strict');
const { createEyes }=require('../src/eyes.cjs');

test('catálogo cerrado y aprobación vinculada a un borrador que caduca',async()=>{
 let clock=0;
 const eyes=createEyes({now:()=>clock,driver:()=>{throw Error('No debe abrirse');}});
 await assert.rejects(eyes.observe('http://127.0.0.1'),{status:400});
 assert.throws(()=>eyes.execute('no existe'),{status:404});
 assert.throws(()=>eyes.prepare(' '),{status:400});
 const draft=eyes.prepare(' Pregunta ficticia ');
 assert.equal(draft.question,'Pregunta ficticia');
 clock=draft.expires;
 assert.throws(()=>eyes.execute(draft.id),{status:404});
});

test('el mismo borrador confirmado conserva el resultado de un único envío',async()=>{
 let launches=0;
 let sent=0;
 const visible={count:async()=>1};
 const link={waitFor:async()=>{},evaluateAll:async()=>[{label:'Fuente ficticia',reference:'#fuente'}]};
 const page={
  setDefaultTimeout(){},
  url:()=> 'https://cuaderno-demo.invalid/',
  goto:async()=>({ok:()=>true}),
  getByRole(role){
   if(role==='textbox')return {...visible,fill:async()=>{}};
   if(role==='button')return {...visible,click:async()=>{sent++;}};
   return visible;
  },
  locator:()=>({innerText:async()=>'Resultado ficticio',getByRole:()=>link})
 };
 const driver=()=>({chromium:{launch:async()=>{
  launches++;
  return {newContext:async()=>({route:async()=>{},newPage:async()=>page}),close:async()=>{}};
 }}});
 const eyes=createEyes({driver});
 const {id}=eyes.prepare('Pregunta ficticia');
 const result=await Promise.all([eyes.execute(id),eyes.execute(id)]);
 assert.deepEqual(result[0],result[1]);
 assert.equal(result[0].state,'completado');
 assert.equal(launches,1);
 assert.equal(sent,1);
 page.getByRole=()=>({count:async()=>0});
 assert.equal((await eyes.execute(eyes.prepare('Otra pregunta').id)).state,'detenido');
 assert.equal(sent,1);
});

test('la comprobación de un envío incierto es de solo lectura',async()=>{
 const calls=[];
 const eyes=createEyes({realNotebook:{title:'RC',url:'https://notebook.google.com/notebook/aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee'},
  runNotebook:async select=>{
   calls.push(select);
   return select.readOnly?{state:'recuperado',citations:['1: Fuente ficticia']}:{state:'sin confirmar'};
  }});
 const d=eyes.prepare('Pregunta ficticia','google');
 assert.equal(d.destination,'RC');
 assert.equal((await eyes.execute(d.id)).state,'sin confirmar');
 assert.equal((await eyes.recover(d.id)).state,'recuperado');
 assert.equal((await eyes.execute(d.id)).state,'recuperado');
 assert.equal(calls.length,2);
 assert.equal(calls[1].readOnly,true);
 assert.equal(calls[1].question,d.question);
});
const {mkdtempSync,rmSync}=require('node:fs');
const os=require('node:os');
const path=require('node:path');

test('un intento interrumpido sobrevive al reinicio y se concilia sin reenvío',async t=>{
 const dir=mkdtempSync(path.join(os.tmpdir(),'cortana-ojos-test-'));
 t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const operationFile=path.join(dir,'test.sqlite');
 const realNotebook={title:'Prueba',url:'https://notebook.google.com/notebook/aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee'};
 let now=1000;
 const store=require('../src/eyes-operations.cjs').openEyesOperations(operationFile);
 const id=require('node:crypto').randomUUID();
 store.claim({id,question:'Pregunta ficticia',destination:'Prueba',mode:'google',selected:realNotebook},now);
 store.close(); // El proceso murió después de reservar el único intento.
 const calls=[];
 const settings={operationFile,now:()=>now,realNotebook,runNotebook:async request=>{
  calls.push(request);
  return {state:'recuperado',text:'Contenido ficticio',citations:['1: Referencia']};
 }};
 let eyes=createEyes(settings);
 assert.equal(eyes.listOperations()[0].state,'sin confirmar');
 assert.equal(eyes.listOperations()[0].question,undefined);
 assert.equal((await eyes.execute(id)).state,'sin confirmar');
 assert.equal(calls.length,0);
 now+=5000;
 assert.equal((await eyes.recover(id)).state,'recuperado');
 assert.equal(calls.length,1);
 assert.equal(calls[0].readOnly,true);
 eyes.close();
 eyes=createEyes(settings);
 try{
  const item=eyes.operation(id);
  assert.equal(item.startedAt,1000);
  assert.equal(item.updatedAt,6000);
  assert.deepEqual(item.result.citations,['1: Referencia']);
  assert.equal((await eyes.execute(id)).state,'recuperado');
  assert.equal(calls.length,1);
 }finally{eyes.close();}
});

test('la limpieza conserva el intento activo y retira intentos abandonados antiguos',()=>{
 let now=100;
 const store=require('../src/eyes-operations.cjs').openEyesOperations(':memory:',()=>now);
 try{
  for(const id of ['vigente','abandonado'])store.claim({id,destination:'Demo',mode:'demo',question:'Ficticia'},now);
  now+=8*24*60*60*1000;
  assert.deepEqual(store.list('vigente').map(row=>row.id),['vigente']);
  assert.equal(store.read('abandonado'),undefined);
 }finally{store.close();}
});
