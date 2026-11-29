const test=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const {createApp}=require('../src/app.cjs');
const {Memory}=require('../src/memory.cjs');
const schema=path.join(__dirname,'../storage/schema.sql');
test('memoria persistible: guardar, recuperar, corregir y eliminar derivados',t=>{
  const m=new Memory(':memory:',schema); t.after(()=>m.close());
  const a=m.save('Practicar circuito ficticio','academic','Circuitos');
  const b=m.save('Resumen ficticio');
  m.db.prepare('INSERT INTO memory_dependencies VALUES (?,?)').run(a.id,b.id);
  assert.equal(m.relevant('circuito')[0].id,a.id);
  const c=m.correct(a.id,'Practicar nodos ficticios');
  assert.equal(m.list().length,1);assert.equal(m.list()[0].id,c.id);
  assert.equal(m.db.prepare('SELECT count(*) AS n FROM forgotten_ids').get().n,2);
  assert.equal(m.forget(c.id),1);assert.equal(m.list().length,0);
});
test('rechaza datos inválidos y nunca concatena texto como SQL',t=>{
  const m=new Memory(':memory:',schema);t.after(()=>m.close());
  assert.throws(()=>m.save(''));assert.throws(()=>m.save('x','secret'));
  m.save("'; DROP TABLE memory_items; --");assert.equal(m.list().length,1);
});
async function fixture(t,fetcher){
  const app=createApp({database:':memory:',fetcher});
  await new Promise(resolve=>app.server.listen(0,'127.0.0.1',resolve));
  t.after(()=>new Promise(resolve=>app.server.close(resolve)));
  const base='http://127.0.0.1:'+app.server.address().port;
  const html=await (await fetch(base)).text();
  const token=html.match(/name="cortana-token" content="([a-f0-9]+)"/)[1];
  const request=(route,method='GET',body,extra={})=>fetch(base+route,{method,headers:{'X-Cortana-Token':token,'Content-Type':'application/json',...extra},...(body?{body:JSON.stringify(body)}:{})});
  return {...app,base,request};
}
test('API protege memoria y rechaza origen ajeno; guardado y olvido funcionan',async t=>{
  const f=await fixture(t,async()=>{throw Error('Motor no utilizado');});
  assert.equal((await fetch(f.base+'/api/memories')).status,403);
  assert.equal((await f.request('/api/memories','POST',{content:'x'},{Origin:'https://example.com'})).status,403);
  const r=await f.request('/api/memories','POST',{content:'Prueba ficticia'});assert.equal(r.status,201);
  const {item}=await r.json();assert.equal((await (await f.request('/api/memories')).json()).items.length,1);
  assert.equal((await f.request('/api/memories/'+item.id,'DELETE',{})).status,200);
  assert.equal((await (await f.request('/api/memories')).json()).items.length,0);
});
test('contexto enviado al motor simulado no conserva un recuerdo eliminado',async t=>{
  const seen=[];
  const f=await fixture(t,async(url,opts)=>{
    seen.push(JSON.parse(opts.body));return {ok:true,json:async()=>({message:{content:'Respuesta de prueba'}})};
  });
  const item=f.memory.save('Dato ficticio único LIMONAZUL');
  let r=await (await f.request('/api/chat','POST',{message:'¿Qué recuerdas de LIMONAZUL?'})).json();
  assert.ok(JSON.stringify(seen[0]).includes('LIMONAZUL'));
  await f.request('/api/memories/'+item.id,'DELETE',{});
  await f.request('/api/chat','POST',{message:'¿Qué recuerdas de mí?',session:r.session});
  assert.ok(!JSON.stringify(seen[1]).includes('LIMONAZUL'));
});
test('respuesta en vuelo se descarta si se elimina memoria durante la generación',async t=>{
  let complete,started;
  const ready=new Promise(resolve=>started=resolve);
  const f=await fixture(t,async()=>{started();await new Promise(resolve=>complete=resolve);return {ok:true,json:async()=>({message:{content:'Texto antiguo'}})};});
  const item=f.memory.save('Pendiente ficticio');
  const pending=f.request('/api/chat','POST',{message:'Revisa mis pendientes'});
  await ready;await f.request('/api/memories/'+item.id,'DELETE',{});complete();
  assert.equal((await pending).status,409);
});
test('fallo del modelo se muestra como error sin inventar éxito',async t=>{
  const f=await fixture(t,async()=>({ok:false}));
  const r=await f.request('/api/chat','POST',{message:'Hola'});
  assert.equal(r.status,400);assert.match((await r.json()).error,/modelo/);
});

test('avisa cuando el modelo alcanza el límite y conserva el final para continuar',async t=>{
  const seen=[];
  const f=await fixture(t,async(url,opts)=>{
    seen.push(JSON.parse(opts.body));
    return {ok:true,json:async()=>({message:{content:seen.length===1?'Texto '.repeat(500)+'FINAL-PARA-CONTINUAR':'Continuación.'},done_reason:seen.length===1?'length':'stop',eval_count:seen.length===1?700:10})};
  });
  const first=await (await f.request('/api/chat','POST',{message:'Explica un tema'})).json();
  assert.equal(first.truncated,true);
  const next=await (await f.request('/api/chat','POST',{message:'Continúa',session:first.session})).json();
  assert.equal(next.truncated,false);
  assert.ok(seen[1].messages.some(m=>m.role==='assistant'&&m.content.includes('FINAL-PARA-CONTINUAR')));
});

test('memoria confirmada y olvido persisten al cerrar y volver a abrir la base',t=>{
  const fs=require('node:fs');const os=require('node:os');
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'cortana-test-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const db=path.join(dir,'memory.sqlite');
  let m=new Memory(db,schema);const item=m.save('Recuerdo sintético de persistencia');m.close();
  m=new Memory(db,schema);assert.equal(m.list()[0].id,item.id);m.forget(item.id);m.close();
  m=new Memory(db,schema);assert.equal(m.list().length,0);m.close();
});
