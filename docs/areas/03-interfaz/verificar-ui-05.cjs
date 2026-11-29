// Reutiliza únicamente el DOM/fetch sintético auxiliar de UI-03; no registra sus tests.
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const fixtureSource=fs.readFileSync(path.join(__dirname,'verificar-ui-03.cjs'),'utf8');
const sandbox={require:name=>name==='node:test'?{test:()=>{}}:require(name),__dirname,TextEncoder,TextDecoder,AbortController,setTimeout,clearTimeout,queueMicrotask};
vm.createContext(sandbox);vm.runInContext(fixtureSource+'\nglobalThis.fixtureUI=ui;',sandbox);
const tick=()=>new Promise(resolve=>setImmediate(resolve));
async function fixture(){
  const f=sandbox.fixtureUI(),original=f.c.fetch;let subjects=[{id:'s1',name:'Circuitos',period:null},{id:'s2',name:'Control',period:'P'}];
  f.academicCalls=[];f.failWrite=false;
  f.c.fetch=async(route,options={})=>{
    if(route==='/api/health')return {ok:true,json:async()=>({ready:true,academicAvailable:true})};
    if(route.startsWith('/api/academic')){
      const body=options.body&&JSON.parse(options.body);f.academicCalls.push({route,method:options.method,body});
      if(options.method==='POST'&&f.failWrite)return {ok:false,json:async()=>({error:'Fallo sintético'})};
      let data;
      if(route==='/api/academic/subjects'&&options.method==='POST'){const subject={id:'s3',name:body.name,period:body.period};subjects.push(subject);data={subject};}
      else if(route==='/api/academic/subjects')data={items:subjects};
      else if(route.startsWith('/api/academic/topics?')){const subjectId=new URL(route,'http://fixture').searchParams.get('subjectId');data={items:[{id:'t-'+subjectId,subjectId,name:'Modelos'}]};}
      else if(route==='/api/academic/topics')data={topic:{id:'t-s1',subjectId:body.subjectId,name:body.name}};
      else data={note:{memoryId:'r1',topicId:body?.topicId,subjectId:'s1'},contextCleared:true,ok:true};
      return {ok:true,json:async()=>data};
    }
    return original(route,options);
  };
  f.c.confirm=()=>true;await f.c.health();await tick();return f;
}
test('académico ausente no inicializa controles ni consulta endpoints',async()=>{
  const f=sandbox.fixtureUI();await f.enable(false);await tick();
  assert.equal(f.run('academicInitialized'),false);assert.equal(f.run('academicMode'),'general');
  assert.equal(f.calls.filter(c=>c.route.startsWith('/api/academic')).length,0);
});
test('selección por ID conserva borrador, separa sesión y envía ámbito JSON explícito',async()=>{
  const f=await fixture();const old=f.run('session');f.$('#question').value='borrador';
  f.$('#academic-mode').value='academic';f.$('#academic-mode').onchange();
  f.$('#academic-subject').value='s1';await f.run("academicLoadTopics('s1')");f.$('#academic-topic').value='t-s1';f.$('#academic-topic').onchange();
  assert.notEqual(f.run('session'),old);assert.equal(f.$('#question').value,'borrador');
  await f.run("send('modelo')");const call=f.calls.find(c=>c.route==='/api/chat');
  assert.equal(call.body.academic.subjectId,'s1');assert.equal(call.body.academic.topicId,'t-s1');
  assert.match(f.$('#academic-scope').textContent,/Circuitos/);
});
test('sin materia o capacidad académica retirada no envía como General',async()=>{
  const f=await fixture();f.run("academicMode='academic'");await f.run("send('consulta')");
  assert.equal(f.calls.filter(c=>c.route==='/api/chat').length,0);
  f.run("academicAvailable=false");await f.run("send('consulta')");assert.equal(f.calls.filter(c=>c.route==='/api/chat').length,0);
});
test('crear materia manual: falla conserva campos; éxito usa objeto confirmado',async()=>{
  const f=await fixture();f.$('#academic-name').value='Materia ficticia';f.$('#academic-period').value='';f.failWrite=true;
  f.$('#academic-create-subject').onsubmit({preventDefault(){}});await tick();
  assert.equal(f.$('#academic-name').value,'Materia ficticia');assert.equal(f.$('#send').disabled,false);
  f.failWrite=false;f.$('#academic-create-subject').onsubmit({preventDefault(){}});await tick();
  assert.equal(f.$('#academic-name').value,'');assert.equal(f.$('#academic-subject').value,'s3');
  assert.equal(f.academicCalls.find(c=>c.method==='POST').body.period,null);
});
test('clasificación explícita y desclasificación usan rutas sin borrar contenido',async()=>{
  const f=await fixture();f.run("academicMode='academic'");f.$('#academic-subject').value='s1';await f.run("academicLoadTopics('s1')");f.$('#academic-topic').value='t-s1';
  const card=f.document.createElement('article'),actions=f.document.createElement('div');f.c.card=card;f.c.actions=actions;
  f.run("academicCard({id:'r1',category:'academic',academicNote:{subjectName:'Anterior',topicName:'Viejo'}},card,actions)");
  actions.children[0].onclick();await tick();assert.ok(f.academicCalls.find(c=>c.method==='PUT'&&c.body.topicId==='t-s1'));
  actions.children[1].onclick();await tick();assert.ok(f.academicCalls.find(c=>c.method==='DELETE'&&c.route==='/api/academic/notes/r1'));
  assert.equal(f.calls.filter(c=>c.route==='/api/memories/r1').length,0);
});
test('carga tardía de temas anterior no sustituye nueva selección',async()=>{
  const f=await fixture(),original=f.c.fetch;let release;
  f.c.fetch=(route,opts)=>route.endsWith('subjectId=s1')?new Promise(resolve=>release=()=>resolve({ok:true,json:async()=>({items:[{id:'viejo',name:'Viejo'}]})})):original(route,opts);
  f.$('#academic-subject').value='s1';const old=f.run("academicLoadTopics('s1')");f.$('#academic-subject').value='s2';await f.run("academicLoadTopics('s2')");release();await old;
  assert.equal(f.run('academicTopics[0].id'),'t-s2');assert.equal(f.$('#academic-topic').value,'');
});
test('progresivo recibe academic como último argumento, sin modificar campos del protocolo',async()=>{
  const f=await fixture();f.run("academicMode='academic';streamingAvailable=true");f.$('#academic-subject').value='s1';await f.run("academicLoadTopics('s1')");
  f.run("progressiveChat=async function(message,session,onDelta,obsolete,onInvalidated,academic){globalThis.capturedAcademic=academic;return {type:'complete',session,reply:'Respuesta sintética',truncated:false,sources:[],elapsedSeconds:1,contextCommitted:true}};");
  await f.run("send('modelo')");assert.equal(f.c.capturedAcademic.subjectId,'s1');assert.equal(f.$('#send').disabled,false);
});
test('crear tema captura materia y doble envío académico se bloquea',async()=>{
  const f=await fixture();f.$('#academic-subject').value='s1';await f.run("academicLoadTopics('s1')");f.$('#academic-topic-name').value='Modelos';
  f.$('#academic-create-topic').onsubmit({preventDefault(){}});f.$('#academic-create-topic').onsubmit({preventDefault(){}});await tick();
  const writes=f.academicCalls.filter(c=>c.route==='/api/academic/topics'&&c.method==='POST');assert.equal(writes.length,1);assert.equal(writes[0].body.subjectId,'s1');assert.equal(f.$('#academic-topic-name').value,'');
});
test('fallo de lista de temas conserva académico y bloquea chat sin fallback',async()=>{
  const f=await fixture();f.run("academicMode='academic'");f.$('#academic-subject').value='s1';const original=f.c.fetch;
  f.c.fetch=(route,opts)=>route.startsWith('/api/academic/topics?')?Promise.reject(Error('Error sintético')):original(route,opts);
  await f.run("academicLoadTopics('s1')");await f.run("send('modelo')");
  assert.equal(f.run('academicMode'),'academic');assert.equal(f.calls.filter(c=>c.route==='/api/chat').length,0);assert.equal(f.$('#academic-subject').value,'s1');
});
