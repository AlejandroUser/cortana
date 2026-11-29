// Lógica del script público en DOM mínimo: no navegador, red o servidor reales.
const {readFileSync}=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const test=require('node:test');
const flush=()=>new Promise(resolve=>setImmediate(resolve));
function fixture(){
  const nodes=new Map(),calls=[],pending=[],timers=new Map();let id=0;
  class Element{
    constructor(tag='div'){this.tagName=tag;this.children=[];this.dataset={};this.attributes={};this.style={};this.value='';this.disabled=false;this._text='';this.classList={toggle(){}};}
    get textContent(){return this._text+this.children.map(n=>n.textContent).join('');}
    set textContent(v){this._text=String(v);this.children=[];}
    append(...items){for(const item of items)item.parent=this;this.children.push(...items);}
    remove(){if(this.parent)this.parent.children=this.parent.children.filter(n=>n!==this);}
    replaceChildren(...items){this._text='';this.children=items;}
    setAttribute(k,v){this.attributes[k]=v;}
    scrollIntoView(){}
    focus(){document.activeElement=this;}
    requestSubmit(){return this.onsubmit({preventDefault(){}});}
  }
  const walk=n=>[n,...n.children.flatMap(walk)];
  const document={body:new Element('body'),querySelector(s){if(!nodes.has(s))nodes.set(s,new Element());return nodes.get(s);},querySelectorAll(){return walk(this.querySelector('#messages')).filter(n=>n.dataset.chatAction);},createElement:t=>new Element(t),createTextNode(text){const n=new Element('#text');n.textContent=text;return n;}};
  document.activeElement=document.body;
  let items=[];let panelFailure=false;
  const context=vm.createContext({document,crypto:{randomUUID:()=>`synthetic-${++id}`},Date,prompt:()=> 'Corrección sintética',confirm:()=>true,setTimeout(fn){timers.set(++id,fn);return id;},clearTimeout:k=>timers.delete(k),setInterval(fn){timers.set(++id,fn);return id;},clearInterval:k=>timers.delete(k),fetch:async(route,options)=>{
    calls.push({route,method:options.method,body:options.body&&JSON.parse(options.body)});
    if(route==='/api/chat'||route==='/api/reset')return new Promise((resolve,reject)=>pending.push({route,resolve:(data,ok=true)=>resolve({ok,json:async()=>data}),reject}));
    if(route==='/api/memories'&&options.method==='GET'){
      if(panelFailure)throw Error('Panel sintético fallido');
      return {ok:true,json:async()=>({items})};
    }
    return {ok:true,json:async()=>({ready:true,contextCleared:true})};
  }});
  vm.runInContext(readFileSync(path.join(__dirname,'../public/app.js'),'utf8'),context);
  return {calls,pending,timers,document,$:s=>document.querySelector(s),run:code=>vm.runInContext(code,context),buttons:()=>document.querySelectorAll(),panelFailure:()=>{panelFailure=true;},async seed(){items=[{id:'11111111-1111-4111-8111-111111111111',scope:'sintético',created_at:1,content:'Dato sintético'}];await vm.runInContext('memories()',context);},memoryButton(label){return walk(document.querySelector('#memories')).find(n=>n.tagName==='button'&&n.textContent===label);}};
}
function result(f,index=0,extra={}){return {session:f.calls.filter(c=>c.route==='/api/chat')[index].body.session,reply:'Respuesta sintética',truncated:false,elapsedSeconds:1,sources:[],...extra};}
test('UI: éxito, doble envío/Enter/reset bloqueados, borrador y continuación',async()=>{
  const f=fixture();await flush();
  const first=f.run("send('Pregunta sintética',{fromEditor:true})");
  assert.equal(f.$('#reset').disabled,true);assert.equal(f.$('#messages').attributes['aria-busy'],'true');
  await f.run("send('Duplicado')");f.$('#chat').requestSubmit();
  f.$('#question').onkeydown({key:'Enter',shiftKey:false,preventDefault(){}});await f.$('#reset').onclick();
  assert.equal(f.calls.filter(c=>c.route==='/api/chat').length,1);assert.equal(f.calls.filter(c=>c.route==='/api/reset').length,0);
  const announcement=f.$('#chat-status').textContent;for(const tick of f.timers.values())tick();assert.equal(f.$('#chat-status').textContent,announcement);
  f.$('#question').value='Borrador nuevo';f.pending[0].resolve(result(f,0,{truncated:true}));await first;
  assert.equal(f.$('#question').value,'Borrador nuevo');assert.equal(f.$('#messages').attributes['aria-busy'],'false');assert.equal(f.$('#send').disabled,false);
  const button=f.buttons().find(n=>n.dataset.chatAction==='continue');assert.ok(button);button.onclick();button.onclick();
  assert.equal(f.calls.filter(c=>c.route==='/api/chat').length,2);assert.equal(f.$('#question').value,'Borrador nuevo');
  f.pending[1].resolve(result(f,1));await flush();
});
test('UI: fallo y recuperación manual no sobreescriben borrador ni reenvían',async()=>{
  const f=fixture();await flush();const first=f.run("send('recuerda: Dato sintético',{fromEditor:true})");
  f.pending[0].reject(Error('Red sintética fallida'));await first;
  assert.equal(f.$('#send').disabled,false);assert.equal(f.$('#reset').disabled,false);
  assert.match(f.$('#messages').textContent,/revisa primero el panel/i);
  const button=f.buttons().find(n=>n.dataset.chatAction==='recovery');assert.ok(button);
  f.$('#question').value='Borrador';button.onclick();assert.equal(f.$('#question').value,'Borrador');
  const old=f.run('session');f.$('#question').value='';button.onclick();
  assert.notEqual(f.run('session'),old);assert.equal(f.$('#question').value,'recuerda: Dato sintético');assert.equal(f.calls.filter(c=>c.route==='/api/chat').length,1);
});
test('UI: reset normal y fallido conservan semántica de éxito/error',async()=>{
  const f=fixture();await flush();const old=f.run('session');const reset=f.$('#reset').onclick();
  assert.equal(f.$('#send').disabled,true);f.pending[0].resolve({ok:true});await reset;assert.notEqual(f.run('session'),old);
  const next=f.run('session');const failed=f.$('#reset').onclick();f.pending[1].resolve({error:'Reset sintético fallido'},false);await failed;
  assert.equal(f.run('session'),next);assert.match(f.$('#notice').textContent,/fallido/);assert.equal(f.$('#send').disabled,false);
});
test('UI: guardado confirmado con refresco fallido no invita a repetir',async()=>{
  const f=fixture();await flush();f.panelFailure();const first=f.run("send('recuerda: Dato sintético')");
  f.pending[0].resolve(result(f,0,{saved:'id-sintético'}));await first;
  assert.equal(f.buttons().filter(n=>n.dataset.chatAction==='recovery').length,0);assert.match(f.$('#notice').textContent,/operación terminó/);
  assert.equal(f.calls.filter(c=>c.route==='/api/chat').length,1);
});
for(const action of ['Corregir','Olvidar'])for(const outcome of ['éxito','error']){
  test(`UI: ${outcome} tardío tras ${action} no restaura contexto ni recuperación obsoletos`,async()=>{
    const f=fixture();await flush();await f.seed();const first=f.run("send('Pregunta sintética')");
    const old=f.run('session');await f.memoryButton(action).onclick();assert.notEqual(f.run('session'),old);
    const announcement=f.$('#chat-status').textContent;
    if(outcome==='éxito')f.pending[0].resolve(result(f,0,{reply:'RESPUESTA-OBSOLETA'}));else f.pending[0].reject(Error('ERROR-OBSOLETO'));
    await first;
    assert.doesNotMatch(f.$('#messages').textContent,/RESPUESTA-OBSOLETA|ERROR-OBSOLETO/);
    assert.equal(f.buttons().filter(n=>n.dataset.chatAction==='recovery').length,0);
    assert.doesNotMatch(f.$('#activity').textContent,/Preparando respuesta/);
    assert.equal(f.$('#send').disabled,false);assert.equal(f.$('#reset').disabled,false);
  });
}
test('UI progresiva: parcial seguro, éxito/corte, error e invalidación',async()=>{
 for(const outcome of ['complete','error','invalidated','obsolete']){
  const f=fixture();await flush();
  assert.equal(f.run("typeof streamingAvailable==='boolean'"),true,'UI progresiva requerida; ausencia no equivale a aceptación');
  f.run("streamingAvailable=true;globalThis.streamPending={};globalThis.progressiveChat=async(message,id,onDelta,obsolete)=>{streamPending.id=id;onDelta('<b>Parcial</b>','<b>Parcial</b>');return new Promise(resolve=>streamPending.resolve=resolve);}");
  const pending=f.run("send('Sintético progresivo')");f.$('#question').value='Borrador preservado';
  assert.match(f.$('#messages').textContent,/<b>Parcial<\/b>/);assert.equal(f.$('#messages').attributes['aria-live'],'off');
  if(outcome==='obsolete')f.run('clearConversation()');
  const terminal=outcome==='complete'?"{type:'complete',session:streamPending.id,reply:'Final sintético',truncated:true,contextCommitted:true,sources:[],elapsedSeconds:1}":`{type:'${outcome==='obsolete'?'complete':outcome}',session:streamPending.id,reply:'NO-MOSTRAR',truncated:false,sources:[]}`;
  f.run(`streamPending.resolve(${terminal})`);await pending;
  assert.equal(f.$('#question').value,'Borrador preservado');assert.equal(f.$('#send').disabled,false);assert.equal(f.$('#messages').attributes['aria-live'],'polite');
  if(outcome==='complete')assert.equal(f.buttons().filter(n=>n.dataset.chatAction==='continue').length,1);
  else if(outcome==='error'){assert.match(f.$('#messages').textContent,/interrumpida/);assert.equal(f.buttons().filter(n=>n.dataset.chatAction==='continue').length,0);}
  else {assert.doesNotMatch(f.$('#messages').textContent,/Parcial|NO-MOSTRAR/);assert.equal(f.buttons().filter(n=>n.dataset.chatAction==='recovery').length,0);}
 }
});
test('UI académica: selección explícita, borrador, envío capturado y busy',async t=>{
 const f=fixture();await flush();if(!f.run("typeof academicSelection==='function'")){t.skip('UI académica pendiente');return;}
 f.run("academicAvailable=true;academicReady=true;academicInit();academicSubjects=[{id:'S1',name:'Homónima',period:'Uno'},{id:'S2',name:'Homónima',period:'Dos'}];academicTopics=[{id:'T1',subjectId:'S1',name:'Modelos'}]");
 const old=f.run('session');f.$('#question').value='Borrador';f.$('#academic-mode').value='academic';f.$('#academic-mode').onchange();assert.notEqual(f.run('session'),old);assert.equal(f.$('#question').value,'Borrador');
 f.$('#academic-subject').value='S1';f.$('#academic-topic').value='T1';
 const pending=f.run("send('Modelo sintético')");const call=f.calls.find(c=>c.route==='/api/chat');assert.deepEqual(call.body.academic,{subjectId:'S1',topicId:'T1'});
 const session=f.run('session');f.$('#academic-mode').value='general';f.$('#academic-mode').onchange();assert.equal(f.run('session'),session);assert.equal(f.run('academicMode'),'academic');
 f.pending[0].resolve(result(f));await pending;assert.equal(f.$('#question').value,'Borrador');assert.match(f.$('#messages').textContent,/Homónima/);
});
test('UI académica: falta capacidad/selección bloquea sin fallback y fallo conserva formulario',async t=>{
 const f=fixture();await flush();if(!f.run("typeof academicSelection==='function'")){t.skip('UI académica pendiente');return;}
 f.run("academicMode='academic';academicAvailable=false");await f.run("send('No enviar')");assert.equal(f.calls.filter(c=>c.route==='/api/chat').length,0);
 f.run("academicAvailable=true;academicReady=false;academicInit()");await f.run("send('Tampoco enviar')");assert.equal(f.calls.filter(c=>c.route==='/api/chat').length,0);
 f.$('#academic-name').value='Materia sintética';f.$('#academic-period').value='Período';
 f.run("api=async()=>{throw Error('Fallo sintético')}");f.$('#academic-create-subject').onsubmit({preventDefault(){}});await flush();
 assert.equal(f.$('#academic-name').value,'Materia sintética');assert.equal(f.$('#academic-period').value,'Período');assert.equal(f.$('#send').disabled,false);assert.match(f.$('#academic-status').textContent,/Fallo sintético/);
});
test('UI académica: clasificación y retirada son escrituras manuales y conservan contenido',async t=>{
 const f=fixture();await flush();if(!f.run("typeof academicCard==='function'")){t.skip('tarjeta académica pendiente');return;}
 f.run("academicAvailable=true;academicReady=true;academicMode='academic';academicSubjects=[{id:'S1',name:'Materia sintética'}];academicTopics=[{id:'T1',name:'Tema sintético'}];globalThis.qaWrites=[];api=async(route,method,body)=>{qaWrites.push({route,method,body});return {contextCleared:true}};memories=async()=>{};globalThis.qaCard=document.createElement('article');globalThis.qaActions=document.createElement('div');academicCard({id:'R1',category:'academic',academicNote:{subjectName:'Anterior',topicName:'Otro'}},qaCard,qaActions)");
 f.$('#academic-subject').value='S1';f.$('#academic-topic').value='T1';assert.equal(f.run('qaWrites.length'),0);
 const actions=f.run('qaActions.children');actions.find(b=>b.textContent==='Asignar al tema seleccionado').onclick();await flush();
 assert.equal(f.run('qaWrites[0].method'),'PUT');assert.equal(f.run('qaWrites[0].body.topicId'),'T1');
 actions.find(b=>b.textContent==='Quitar clasificación').onclick();await flush();assert.equal(f.run('qaWrites[1].method'),'DELETE');assert.equal(f.run('qaWrites[1].route'),'/api/academic/notes/R1');assert.equal(f.run('qaWrites.length'),2);
});
test('UI laboratorio: cargar solo lee, cancelar no anticipa terminal y aísla resultados',async t=>{
 const f=fixture();await flush();if(!f.run("typeof labCapability==='function'")){t.skip('UI-06 pendiente');return;}
 f.run("globalThis.qaLabCalls=[];api=async(route,method='GET',body)=>{qaLabCalls.push({route,method});if(method==='GET')return {items:[]};return {job:{id:'JOB-UNO',status:route.endsWith('/cancel')?'cancelling':'running',finishedAt:null,result:null,error:null}}};labCapability(true)");await flush();assert.equal(f.run("qaLabCalls.some(c=>c.method!=='GET')"),false);
 await f.run('labStart()');await flush();f.run("labShow({id:'JOB-UNO',status:'running',finishedAt:null,result:null,error:null})");await f.run("labCancel('JOB-UNO')");assert.equal(f.run("labCards.get('JOB-UNO').status"),'cancelling');assert.doesNotMatch(f.run("labCards.get('JOB-UNO').state.textContent"),/^Cancelado/);
 f.run("labShow({id:'JOB-DOS',status:'completed',finishedAt:'sintético',result:{results:[]},error:null});labShow({id:'JOB-UNO',status:'failed',finishedAt:'sintético',result:null,error:'Fallo seguro'})");
 assert.match(f.run("labCards.get('JOB-UNO').output.textContent"),/Fallo seguro/);assert.equal(f.run("labCards.get('JOB-DOS').status"),'completed');assert.notEqual(f.run("labCards.get('JOB-UNO').output"),f.run("labCards.get('JOB-DOS').output"));
 const count=f.run('qaLabCalls.length');await f.run("labCancel('JOB-UNO')");assert.equal(f.run('qaLabCalls.length'),count);f.run('labCapability(false)');assert.equal(f.$('#lab-panel').hidden,true);
});
test('UI laboratorio v3: filtro descarta respuesta tardía y polling no descarga',async t=>{
 const f=fixture();await flush();if(!f.run("typeof labChangeView==='function'")){t.skip('UI-07 pendiente');return;}
 f.run("labAvailable=true;globalThis.qaPages=[];api=async(route,method='GET')=>{if(method!=='GET')throw Error('No escritura');return new Promise(resolve=>qaPages.push({route,resolve}));}");
 const old=f.run('labRefresh()');f.run("labChangeView('archived',2)");
 f.run("qaPages[0].resolve({items:[{id:'VIEJO',status:'completed',archived:false,result:{results:[]}}],total:1,page:1,pageSize:20,totalPages:1})");await old;await flush();
 assert.equal(f.run("labCards.has('VIEJO')"),false);assert.match(f.run('qaPages[1].route'),/page=2.*archived=archived/);
 f.run("qaPages[1].resolve({items:[{id:'NUEVO',status:'completed',archived:true,result:{results:[]}}],total:30,page:2,pageSize:20,totalPages:2})");await flush();assert.equal(f.run("labCards.has('NUEVO')"),true);assert.equal(f.run('labFilter'),'archived');assert.equal(f.run('labPage'),2);
 assert.equal(f.calls.some(c=>c.route.endsWith('/export')),false);assert.equal(f.document.body.children.length,0);
});
