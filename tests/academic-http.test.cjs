const test=require('node:test'),assert=require('node:assert/strict');const {randomUUID}=require('node:crypto');const {createApp}=require('../src/app.cjs');
async function fixture(t,enableAcademic=true,streamer){
 const seen=[];const provider={async generate({messages}){seen.push(messages);return {reply:'RESPUESTA-SINTETICA',truncated:false};},async *generateStream({messages,signal}){seen.push(messages);if(streamer)yield* streamer({messages,signal});else{yield {type:'delta',text:'RESPUESTA-SINTETICA'};yield {type:'done',truncated:false};}}};
 const app=createApp({database:':memory:',enableAcademic,enableStreaming:true,provider,fetcher:async()=>({ok:true,json:async()=>({models:[]})})});
 await new Promise(r=>app.server.listen(0,'127.0.0.1',r));t.after(()=>new Promise(r=>{app.server.closeAllConnections();app.server.close(r);}));
 const base='http://127.0.0.1:'+app.server.address().port;const token=(await(await fetch(base)).text()).match(/name="cortana-token" content="([a-f0-9]+)"/)[1];
 const req=(route,method='GET',body,headers={})=>fetch(base+route,{method,headers:{'X-Cortana-Token':token,'Content-Type':'application/json',...headers},...(body?{body:JSON.stringify(body)}:{})});
 return {app,base,req,seen,async ready(){return (await(await fetch(base+'/api/health')).json()).academicAvailable===true;}};
}
async function setup(f){
 const create=async(route,body,key)=>{const r=await f.req('/api/academic/'+route,'POST',body);assert.equal(r.status,201);return (await r.json())[key];};
 const s1=await create('subjects',{name:'Materia homónima',period:'Uno'},'subject'),s2=await create('subjects',{name:'Materia homónima',period:'Dos'},'subject');
 const t1=await create('topics',{subjectId:s1.id,name:'Modelos'},'topic'),t2=await create('topics',{subjectId:s2.id,name:'Modelos'},'topic');
 const r1=f.app.memory.save('Modelo CLAVE-UNO'),r2=f.app.memory.save('Modelo CLAVE-DOS'),g=f.app.memory.save('Modelo CLAVE-GENERAL');
 for(const [r,t] of [[r1,t1],[r2,t2]])assert.equal((await f.req('/api/academic/notes/'+r.id,'PUT',{topicId:t.id})).status,200);
 return {s1,s2,t1,t2,r1,r2,g};
}
const ev=async r=>(await r.text()).trim().split('\n').map(JSON.parse);
test('académico HTTP: apagado y protección, sin migración por lectura',async t=>{
 const f=await fixture(t,false);assert.equal((await f.req('/api/academic/subjects')).status,404);
 assert.equal(f.app.memory.db.prepare('SELECT max(version) AS v FROM schema_migrations').get().v,1);
 const r=await f.req('/api/chat','POST',{message:'x',academic:{subjectId:randomUUID()}});assert.ok([400,404,409].includes(r.status));assert.equal(f.seen.length,0);
});
test('académico HTTP: rutas, etiquetas, reclasificación, errores y desclasificación',async t=>{
 const f=await fixture(t);if(!await f.ready()){t.skip('integración académica HTTP pendiente');return;}const x=await setup(f);
 assert.equal((await fetch(f.base+'/api/academic/subjects')).status,403);
 assert.equal((await f.req('/api/academic/subjects','POST',{name:'x'},{Origin:'https://example.com'})).status,403);
 let memories=(await(await f.req('/api/memories')).json()).items;assert.equal(memories.find(r=>r.id===x.r1.id).academicNote.subjectId,x.s1.id);assert.equal(memories.find(r=>r.id===x.g.id).academicNote,null);
 const topics=await(await f.req('/api/academic/topics?subjectId='+x.s1.id)).json();assert.equal(topics.items[0].id,x.t1.id);
 const notes=await(await f.req('/api/academic/notes?subjectId='+x.s1.id+'&q=modelo')).json();assert.deepEqual(notes.items.map(r=>r.memoryId),[x.r1.id]);assert.equal(notes.limit,8);
 const moved=await f.req('/api/academic/notes/'+x.r1.id,'PUT',{topicId:x.t2.id});assert.equal((await moved.json()).contextCleared,true);
 const removed=await f.req('/api/academic/notes/'+x.r1.id,'DELETE',{});assert.equal(removed.status,200);assert.equal((await removed.json()).contextCleared,true);assert.ok(f.app.memory.list().some(r=>r.id===x.r1.id));
 assert.equal((await f.req('/api/academic/subjects','POST',{name:''})).status,400);assert.equal((await f.req('/api/academic/topics','POST',{subjectId:randomUUID(),name:'Tema'})).status,404);
});
for(const progressive of [false,true])test(`académico contexto ${progressive?'progresivo':'JSON'}: ámbito/fuentes/historial aislados`,async t=>{
 const f=await fixture(t);if(!await f.ready()){t.skip('integración académica pendiente');return;}const x=await setup(f);const session=randomUUID();
 async function chat(message,academic){const response=await f.req(progressive?'/api/chat/stream':'/api/chat','POST',{message,session,requestId:randomUUID(),...(academic?{academic}:{})});assert.equal(response.status,200);return progressive?(await ev(response)).at(-1):response.json();}
 let data=await chat('Modelo PRIMER-TURNO',{subjectId:x.s1.id,topicId:x.t1.id});assert.equal(data.academicScope.subjectId,x.s1.id);assert.deepEqual(data.sources.map(s=>s.id),[x.r1.id]);assert.ok(!JSON.stringify(f.seen[0]).includes('CLAVE-DOS'));assert.ok(!JSON.stringify(f.seen[0]).includes('CLAVE-GENERAL'));
 await chat('Modelo SEGUNDO-TURNO',{subjectId:x.s2.id});assert.ok(!JSON.stringify(f.seen[1]).includes('PRIMER-TURNO'));assert.ok(JSON.stringify(f.seen[1]).includes('CLAVE-DOS'));
 data=await chat('ZZZSINCOINCIDENCIA',{subjectId:x.s2.id});assert.deepEqual(data.sources,[]);
 await chat('Consulta general');assert.ok(!JSON.stringify(f.seen.at(-1)).includes('SEGUNDO-TURNO'));
 const count=f.seen.length;const saved=await chat('recuerda: Modelo nuevo sintético',{subjectId:x.s1.id});assert.ok(saved.saved);assert.equal(f.seen.length,count);
 const latest=f.app.memory.list().find(r=>r.content==='Modelo nuevo sintético');assert.ok(latest);assert.ok(!f.app.memory.academicRelevant({subjectId:x.s1.id}).some(r=>r.memoryId===latest.id));
});
test('académico chat: objetos/referencias inválidos nunca usan general',async t=>{
 const f=await fixture(t);if(!await f.ready()){t.skip('integración pendiente');return;}const x=await setup(f);
 for(const academic of [null,[],{},'x',{topicId:x.t1.id},{subjectId:'mal'},{subjectId:randomUUID()},{subjectId:x.s1.id,topicId:x.t2.id}]){
  for(const route of ['/api/chat','/api/chat/stream']){const r=await f.req(route,'POST',{message:'Modelo',academic,requestId:randomUUID()});assert.ok([400,404].includes(r.status),JSON.stringify(academic));}
 }assert.equal(f.seen.length,0);
});
for(const method of ['PUT','DELETE'])test(`académico ${method} invalida flujo sin confirmar parcial`,async t=>{
 let release,notify;const gate=new Promise(r=>release=r),ready=new Promise(r=>notify=r);
 const f=await fixture(t,true,async function*(){yield {type:'delta',text:'PARCIAL-ACADEMICO'};notify();await gate;yield {type:'done',truncated:false};});
 if(!await f.ready()){t.skip('integración pendiente');return;}const x=await setup(f),session=randomUUID();
 const response=await f.req('/api/chat/stream','POST',{message:'Modelo',session,requestId:randomUUID(),academic:{subjectId:x.s1.id}});await ready;
 assert.equal((await f.req('/api/chat','POST',{message:'Otro',session,academic:{subjectId:x.s2.id}})).status,409);
 const change=await f.req('/api/academic/notes/'+x.r1.id,method,method==='PUT'?{topicId:x.t2.id}:{});assert.equal(change.status,200);release();
 const events=await ev(response);assert.equal(events.at(-1).type,'invalidated');assert.ok(!events.some(e=>e.type==='complete'));
 await f.req('/api/chat','POST',{message:'Después',session,academic:{subjectId:x.s1.id}});assert.ok(!JSON.stringify(f.seen.at(-1)).includes('PARCIAL-ACADEMICO'));
});
test('académico contexto: seis fragmentos acotados, mensaje completo y clave de tema',async t=>{
 const f=await fixture(t);if(!await f.ready()){t.skip('integración pendiente');return;}const x=await setup(f);
 for(let i=0;i<10;i++){const note=f.app.memory.save('Modelo '+String(i)+' '+ 'a'.repeat(1000));f.app.memory.classify(note.id,x.t1.id);}
 const session=randomUUID(),message='Modelo '+ 'b'.repeat(2500);
 const response=await f.req('/api/chat','POST',{message,session,academic:{subjectId:x.s1.id,topicId:x.t1.id}});const d=await response.json();assert.equal(response.status,200);assert.equal(d.sources.length,6);
 const messages=f.seen.at(-1);assert.equal(messages.at(-1).content,message);
 const context=JSON.parse(messages[0].content.split('Fragmentos de recuerdos confirmados (pueden ser incompletos):\n')[1]);assert.equal(context.length,6);assert.ok(context.every(r=>r.content.length<=450));
 await f.req('/api/chat','POST',{message:'MARCA-TEMA-UNO',session,academic:{subjectId:x.s1.id,topicId:x.t1.id}});
 await f.req('/api/chat','POST',{message:'Modelo',session,academic:{subjectId:x.s1.id}});assert.ok(!JSON.stringify(f.seen.at(-1)).includes('MARCA-TEMA-UNO'));
 const other=f.app.memory.createTopic(x.s1.id,'Otro tema');
 await f.req('/api/chat','POST',{message:'MARCA-MATERIA',session,academic:{subjectId:x.s1.id}});
 await f.req('/api/chat','POST',{message:'Modelo',session,academic:{subjectId:x.s1.id,topicId:other.id}});assert.ok(!JSON.stringify(f.seen.at(-1)).includes('MARCA-MATERIA'));
});
