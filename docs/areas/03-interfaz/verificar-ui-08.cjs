const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const env={require:n=>n==='node:test'?{test(){}}:require(n),__dirname,TextEncoder,TextDecoder,AbortController,queueMicrotask,setTimeout,clearTimeout};
vm.createContext(env);vm.runInContext(fs.readFileSync(__dirname+'/verificar-ui-03.cjs','utf8')+'\nglobalThis.make=ui;',env);
const tick=()=>new Promise(r=>setImmediate(r));
test('health capacidad estricta true, ausente/false y fallo ocultan ayuda',async()=>{
  const f=env.make();await tick();
  for(const value of [undefined,false,true,'true']){
    f.c.fetch=async()=>({ok:true,json:async()=>({ready:true,circuitToolsAvailable:value})});await f.c.health();
    assert.equal(f.$('#circuit-help').hidden,value!==true);
  }
  f.c.fetch=async()=>{throw Error('Fallo sintético');};await f.c.health();assert.equal(f.$('#circuit-help').hidden,true);
});
test('ejemplos exactos al editor sin envío, no reemplazan borrador y bloquean busy',async()=>{
  const f=env.make();await tick();f.c.circuitHelp(true);const calls=f.calls.length;
  f.$('#circuit-series').onclick();assert.equal(f.$('#question').value,'/circuito serie V=5 R=100,150');
  f.$('#circuit-parallel').onclick();assert.equal(f.$('#question').value,'/circuito serie V=5 R=100,150');
  f.$('#question').value='';f.$('#circuit-parallel').onclick();assert.equal(f.$('#question').value,'/circuito paralelo V=12 R=100,200');
  f.$('#question').value='';f.c.setBusy(true);f.$('#circuit-series').onclick();assert.equal(f.$('#question').value,'');assert.equal(f.$('#circuit-series').disabled,true);
  f.c.setBusy(false);f.c.circuitHelp(false);f.$('#circuit-series').onclick();assert.equal(f.$('#question').value,'');assert.equal(f.calls.length,calls);
});
test('nodos ausentes de harness anterior no rompen salud ni estado ocupado',async()=>{
  const f=env.make();await tick();const original=f.document.querySelector;
  f.document.querySelector=function(s){return s.startsWith('#circuit-')?null:original.call(this,s);};
  assert.doesNotThrow(()=>{f.c.circuitHelp(true);f.c.setBusy(true);f.c.setBusy(false);});
});
test('circuito con cero segundos y sin saved no anuncia recuerdo guardado',async()=>{
  const f=env.make();await tick();
  f.c.fetch=async()=>({ok:true,json:async()=>({session:f.run('session'),reply:'Resultado sintético',elapsedSeconds:0,toolResult:{tool:'ideal-dc-resistors-v1'}})});
  await f.run("send('/circuito paralelo V=12 R=100,200')");assert.equal(f.$('#activity').textContent,'Respuesta local · 0 s');
  f.c.fetch=async()=>({ok:true,json:async()=>({session:f.run('session'),reply:'Resultado sintético'})});
  await f.run("send('consulta')");assert.equal(f.$('#activity').textContent,'Respuesta recibida');
});
test('circuito inválido usa JSON con streaming activo, muestra 400 y conserva borrador',async()=>{
  for(const newDraft of ['', 'borrador nuevo']){
    const f=env.make();await tick();f.run('streamingAvailable=true');let calls=0;
    f.c.fetch=async(route)=>{calls++;assert.equal(route,'/api/chat');if(newDraft)f.$('#question').value=newDraft;return {ok:false,status:400,json:async()=>({error:'Formato no admitido: solo resistencias ideales DC.'})};};
    await f.run("send('/circuito serie V=3 R=10,lámpara',{fromEditor:true})");
    assert.equal(calls,1);assert.equal(f.$('#question').value,newDraft||'/circuito serie V=3 R=10,lámpara');
    assert.equal(f.document.querySelectorAll().length,0);assert.equal(f.$('#activity').textContent,'Revisa el comando de circuitos');
    assert.match(f.$('#chat-status').textContent,/Formato no admitido/);assert.equal(f.$('#send').disabled,false);
  }
});
