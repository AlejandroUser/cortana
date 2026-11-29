// Comprobación sintética de lógica DOM. No navegador, red, servidor ni datos personales.
const {readFileSync}=require('node:fs');
const {resolve}=require('node:path');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const {test}=require('node:test');
function fixture(){
  const nodes=new Map(),calls=[],pending=[],timers=new Map();let id=0;
  class Element{
    constructor(){this.children=[];this.dataset={};this.attributes={};this.value='';this.disabled=false;this.textContent='';this.classList={toggle(){}};}
    append(...items){this.children.push(...items);}
    replaceChildren(...items){this.children=items;}
    setAttribute(key,value){this.attributes[key]=value;}
    scrollIntoView(){}
    focus(){document.activeElement=this;}
  }
  const walk=node=>[node,...node.children.flatMap(walk)];
  const document={body:new Element(),querySelector(s){if(!nodes.has(s))nodes.set(s,new Element());return nodes.get(s);},querySelectorAll(){return walk(this.querySelector('#messages')).filter(n=>n.dataset.chatAction);},createElement(){return new Element();},createTextNode(text){const n=new Element();n.textContent=text;return n;}};
  document.activeElement=document.body;
  const context=vm.createContext({document,crypto:{randomUUID:()=>`synthetic-${++id}`},Date,setInterval(fn){timers.set(++id,fn);return id;},clearInterval(key){timers.delete(key);},fetch:async(route,options)=>{
    calls.push({route,body:options.body&&JSON.parse(options.body)});
    if(route==='/api/chat')return new Promise((resolve,reject)=>pending.push({resolve:data=>resolve({ok:true,json:async()=>data}),reject}));
    return {ok:true,json:async()=>route==='/api/memories'?{items:[]}:{ready:true}};
  }});
  vm.runInContext(readFileSync(resolve(__dirname,'../../..','public/app.js'),'utf8'),context);
  return {context,document,calls,pending,timers,$:s=>document.querySelector(s),run:code=>vm.runInContext(code,context)};
}
test('espera: un envío, reinicio bloqueado, contador separado y borrador conservado',async()=>{
  const f=fixture();f.$('#question').value='consulta sintética';
  const first=f.run("send('consulta sintética',{fromEditor:true})");
  assert.equal(f.$('#send').disabled,true);assert.equal(f.$('#reset').disabled,true);
  assert.equal(f.$('#messages').attributes['aria-busy'],'true');
  await f.run("send('duplicado')");await f.$('#reset').onclick();
  assert.equal(f.calls.filter(c=>c.route==='/api/chat').length,1);assert.equal(f.calls.filter(c=>c.route==='/api/reset').length,0);
  const announcement=f.$('#chat-status').textContent;for(const tick of f.timers.values())tick();assert.equal(f.$('#chat-status').textContent,announcement);
  f.$('#question').value='borrador nuevo';
  f.pending[0].resolve({session:f.calls.find(c=>c.route==='/api/chat').body.session,reply:'Respuesta sintética',truncated:true,elapsedSeconds:1});await first;
  assert.equal(f.$('#question').value,'borrador nuevo');assert.equal(f.$('#send').disabled,false);assert.equal(f.$('#messages').attributes['aria-busy'],'false');
  const continuation=f.document.querySelectorAll().find(n=>n.dataset.chatAction==='continue');assert.ok(continuation);assert.equal(continuation.disabled,false);
  continuation.onclick();continuation.onclick();assert.equal(f.calls.filter(c=>c.route==='/api/chat').length,2);assert.equal(f.$('#question').value,'borrador nuevo');
  f.pending[1].resolve({session:f.calls.filter(c=>c.route==='/api/chat')[1].body.session,reply:'Fin'});
  await new Promise(resolve=>setImmediate(resolve));
});
test('fallo: recuperación manual en sesión nueva sin borrar borrador ni reenviar',async()=>{
  const f=fixture();const first=f.run("send('recuerda: dato sintético',{fromEditor:true})");
  f.pending[0].reject(Error('Fallo sintético'));await first;
  assert.equal(f.$('#send').disabled,false);assert.equal(f.$('#reset').disabled,false);
  const button=f.document.querySelectorAll().find(n=>n.dataset.chatAction==='recovery');assert.ok(button);
  f.$('#question').value='borrador';button.onclick();assert.equal(f.$('#question').value,'borrador');
  const oldSession=f.run('session');f.$('#question').value='';button.onclick();
  assert.equal(f.$('#question').value,'recuerda: dato sintético');assert.notEqual(f.run('session'),oldSession);
  assert.equal(f.calls.filter(c=>c.route==='/api/chat').length,1);
  assert.match(f.$('#chat-status').textContent,/Revísalo/);
});
test('fallo al refrescar panel después de guardar no ofrece repetir operación',async()=>{
  const f=fixture();await new Promise(resolve=>setImmediate(resolve));
  f.run("memories=async()=>{throw Error('Panel sintético no disponible')}");
  const first=f.run("send('recuerda: otro dato sintético')");
  f.pending[0].resolve({session:f.run('session'),reply:'Guardado',saved:true});await first;
  assert.equal(f.document.querySelectorAll().filter(n=>n.dataset.chatAction==='recovery').length,0);
  assert.match(f.$('#notice').textContent,/operación terminó/);
});
for(const outcome of ['éxito','rechazo'])test(`${outcome} tardío tras cambio de sesión: descarte sin contaminar conversación`,async()=>{
  const f=fixture();await new Promise(resolve=>setImmediate(resolve));
  const first=f.run("send('consulta antigua sintética',{fromEditor:true})");
  const oldSession=f.run('session');
  // Misma transición local que usan corrección/olvido tras confirmación del servidor.
  f.run('clearConversation()');
  const currentSession=f.run('session');const currentMessages=[...f.$('#messages').children];
  assert.notEqual(currentSession,oldSession);
  f.$('#question').value='borrador de la conversación nueva';
  if(outcome==='éxito')f.pending[0].resolve({session:oldSession,reply:'Contenido obsoleto',truncated:true,saved:true});
  else f.pending[0].reject(Error('Error obsoleto sintético'));
  await first;
  assert.equal(f.run('session'),currentSession);
  assert.deepEqual(f.$('#messages').children,currentMessages);
  assert.equal(f.document.querySelectorAll().length,0);
  assert.equal(f.$('#question').value,'borrador de la conversación nueva');
  assert.equal(f.$('#activity').textContent,'Conversación actual lista');
  assert.match(f.$('#chat-status').textContent,/Se descartó/);
  assert.equal(f.$('#messages').attributes['aria-busy'],'false');
  assert.equal(f.$('#send').disabled,false);assert.equal(f.$('#reset').disabled,false);
  assert.equal(f.run('busy'),false);
  assert.equal(f.timers.size,1); // Solo queda el sondeo periódico de salud.
  assert.equal(f.calls.filter(c=>c.route==='/api/memories').length,1);
});
