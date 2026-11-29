// Fixtures locales sin sockets ni modelo. Calidad mantiene tests/.
const {test}=require('node:test'),assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../../..');
const source=fs.readFileSync(path.join(root,'public/progressive.js'),'utf8');
const identity={requestId:'fixture-request',session:'fixture-session'};
const frame=(type,seq,extra={})=>({v:1,type,...identity,seq,...extra});
const start=()=>frame('start',0,{mode:'native'});
const delta=(seq,text)=>frame('delta',seq,{text});
const complete=(seq,reply,extra={})=>frame('complete',seq,{reply,truncated:false,sources:[],elapsedSeconds:1,contextCommitted:true,...extra});
const bytes=events=>new TextEncoder().encode(events.map(e=>JSON.stringify(e)).join('\n'));
function response(chunks){let index=0;const stats={cancelled:false,released:false};return {ok:true,headers:{get:()=> 'application/x-ndjson; charset=utf-8'},stats,body:{getReader:()=>({read:async()=>index<chunks.length?{done:false,value:chunks[index++]}:{done:true},cancel:async()=>{stats.cancelled=true;},releaseLock(){stats.released=true;}})}};}
function parser(timers={setTimeout,clearTimeout}){const c=vm.createContext({TextEncoder,TextDecoder,AbortController,crypto:require('node:crypto').webcrypto,...timers});vm.runInContext(source,c);return c;}
test('UTF-8 en cada frontera, CRLF, varias líneas y final sin LF',async()=>{
  const c=parser(),wire=bytes([start(),delta(1,' á🙂 '),complete(2,'á🙂')]);
  for(let split=1;split<wire.length;split++){
    const seen=[],r=response([wire.slice(0,split),wire.slice(split)]);
    const done=await c.readProgressive(r,identity,(_,text)=>seen.push(text));
    assert.equal(done.reply,'á🙂');assert.deepEqual(seen,[' á🙂 ']);assert.equal(r.stats.released,true);
  }
  await c.readProgressive(response([new TextEncoder().encode('\r\n'+new TextDecoder().decode(wire).replaceAll('\n','\r\n'))]),identity,()=>{});
});
test('identidad, versión, secuencia, duplicados, EOF, final contradictorio y UTF-8 inválido',async()=>{
  const c=parser();
  for(const events of [[{...start(),v:2}],[{...start(),requestId:'otro'}],[start(),delta(2,'x')],[start(),delta(1,'x'),delta(1,'x')],[start(),delta(1,'x')],[start(),delta(1,'x'),complete(2,'y')],[start(),delta(1,'x'),complete(2,'x'),complete(3,'x')],[start(),delta(1,' '),complete(2,' ')]] ){
    await assert.rejects(c.readProgressive(response([bytes(events)]),identity,()=>{}));
  }
  await assert.rejects(c.readProgressive(response([new Uint8Array([0xff,10])]),identity,()=>{}));
});
test('cotas por bytes: línea 64 KiB, cuerpo 1 MiB, texto 64 KiB y lector liberado',async()=>{
  const c=parser();
  const oversizedLine=new Uint8Array(65537).fill(32);
  const oversizedBody=new Uint8Array(1048577).fill(10);
  const oversizedText=bytes([start(),...Array.from({length:9},(_,i)=>delta(i+1,'á'.repeat(4096)))]);
  for(const wire of [oversizedLine,oversizedBody,oversizedText]){
    const r=response([wire]);await assert.rejects(c.readProgressive(r,identity,()=>{}));assert.equal(r.stats.released,true);
  }
});
test('error tras parcial, invalidación, guardado solo explícito y HTTP fallido',async()=>{
  const c=parser(),seen=[];
  const terminal=await c.readProgressive(response([bytes([start(),delta(1,'parcial'),frame('error',2,{code:'MODEL_ERROR',message:'Error fijo'})])]),identity,(_,t)=>seen.push(t));
  assert.equal(terminal.type,'error');assert.deepEqual(seen,['parcial']);
  let invalidated=false;
  await c.readProgressive(response([bytes([start(),frame('invalidated',1,{code:'CONTEXT_CHANGED',message:'Contexto cambiado'})])]),identity,()=>{},()=>false,()=>invalidated=true);assert.equal(invalidated,true);
  const saved=()=>response([bytes([start(),complete(1,'Guardado',{saved:true,contextCommitted:false})])]);
  await assert.rejects(c.readProgressive(saved(),identity,()=>{}));
  assert.equal((await c.readProgressive(saved(),{...identity,allowSaved:true},()=>{})).saved,true);
  assert.equal((await c.readProgressive(response([bytes([start(),complete(1,'Guardado',{saved:'id-sintético',contextCommitted:false})])]),{...identity,allowSaved:true},()=>{})).saved,'id-sintético');
  await assert.rejects(c.readProgressive({...response([]),ok:false},identity,()=>{}));
});
test('timeout simulado y abandono por contexto liberan lector',async()=>{
  let cancelled=false,released=false;
  const c=parser({setTimeout:fn=>{queueMicrotask(fn);return 1;},clearTimeout(){}});
  const r={ok:true,headers:{get:()=> 'application/x-ndjson'},body:{getReader:()=>({read:()=>new Promise(()=>{}),cancel:async()=>{cancelled=true;},releaseLock(){released=true;}})}};
  await assert.rejects(c.readProgressive(r,identity,()=>{}));assert.ok(cancelled&&released);
  const stale=response([]);assert.equal(await parser().readProgressive(stale,identity,()=>{},()=>true),null);assert.ok(stale.stats.cancelled&&stale.stats.released);
});
function ui(){
  const nodes=new Map(),calls=[],queue=[];let counter=0,capability;
  class Element{
    constructor(){this.children=[];this.dataset={};this.style={};this.attributes={};this.value='';this.disabled=false;this.textContent='';this.scrollHeight=1000;this.scrollTop=0;this.clientHeight=100;this.classList={toggle(){}};}
    append(...items){for(const n of items){n.parent=this;this.children.push(n);}}
    replaceChildren(...items){this.children=[];this.append(...items);}
    remove(){if(this.parent)this.parent.children=this.parent.children.filter(n=>n!==this);}
    setAttribute(k,v){this.attributes[k]=v;}
    scrollIntoView(){this.scrolled=true;}
    focus(){document.activeElement=this;}
  }
  const walk=n=>[n,...n.children.flatMap(walk)];
  const document={body:new Element(),querySelector(s){if(!nodes.has(s))nodes.set(s,new Element());return nodes.get(s);},querySelectorAll(){return walk(this.querySelector('#messages')).filter(n=>n.dataset.chatAction);},createElement(){return new Element();},createTextNode(text){const n=new Element();n.textContent=text;return n;}};document.activeElement=document.body;
  const c=vm.createContext({document,Date,TextDecoder,TextEncoder,AbortController,crypto:require('node:crypto').webcrypto,setTimeout,clearTimeout,setInterval:()=>++counter,clearInterval(){},fetch:async(route,options)=>{
    const body=options.body&&JSON.parse(options.body);calls.push({route,body});
    if(route==='/api/health')return {ok:true,json:async()=>({ready:true,streamingAvailable:capability})};
    if(route==='/api/memories')return {ok:true,json:async()=>({items:[]})};
    if(route==='/api/chat/stream')return queue.shift()(body);
    if(route==='/api/chat')return {ok:true,json:async()=>({session:body.session,reply:'JSON sintético',elapsedSeconds:1})};
  }});
  vm.runInContext(source,c);vm.runInContext(fs.readFileSync(path.join(root,'public/app.js'),'utf8'),c);
  return {c,calls,queue,document,$:s=>document.querySelector(s),run:code=>vm.runInContext(code,c),async enable(value){capability=value;await c.health();}};
}
function wireFor(body,events){return response([bytes(events.map(e=>({...e,requestId:body.requestId,session:body.session})))]);}
test('capacidad ausente/false: JSON; true: parcial seguro, corte y borrador sin scroll forzado',async()=>{
  const f=ui();await f.enable(undefined);await f.run("send('consulta')");await f.enable(false);await f.run("send('consulta')");
  assert.equal(f.calls.filter(c=>c.route==='/api/chat').length,2);
  await f.enable(true);
  f.queue.push(body=>wireFor(body,[start(),delta(1,'<script>á</script>'),complete(2,'<script>á</script>',{truncated:true})]));
  f.$('#question').value='borrador';await f.run("send('continúa')");
  assert.equal(f.$('#question').value,'borrador');assert.equal(f.$('#messages').scrollTop,0);
  assert.equal(f.$('#messages').attributes['aria-live'],'polite');assert.equal(f.$('#send').disabled,false);
  assert.ok(f.document.querySelectorAll().find(n=>n.dataset.chatAction==='continue'));
  assert.equal(f.calls.filter(c=>c.route==='/api/chat').length,2);
});
test('error/EOF tras fragmentos conserva parcial sin Continuar ni fallback',async()=>{
  for(const error of [false,true]){
    const f=ui();await f.enable(true);
    f.queue.push(body=>wireFor(body,[start(),delta(1,'parcial seguro'),...(error?[frame('error',2,{code:'TIMEOUT',message:'Tiempo agotado'})]:[])]));
    await f.run("send('consulta')");
    const partial=f.$('#messages').children.find(n=>n.children.some(x=>x.textContent==='parcial seguro'));
    assert.ok(partial);assert.match(partial.children[0].textContent,/interrumpida/);
    assert.equal(f.document.querySelectorAll().filter(n=>n.dataset.chatAction==='continue').length,0);
    assert.equal(f.calls.filter(c=>c.route==='/api/chat').length,0);assert.equal(f.$('#reset').disabled,false);
  }
});
test('HTTP fallido no provoca JSON y guardado explícito actualiza panel sin motor simulado',async()=>{
  const f=ui();await f.enable(true);
  f.queue.push(()=>({...response([]),ok:false}));await f.run("send('consulta')");
  assert.equal(f.calls.filter(c=>c.route==='/api/chat').length,0);assert.equal(f.$('#send').disabled,false);
  const before=f.calls.filter(c=>c.route==='/api/memories').length;
  f.queue.push(body=>wireFor(body,[start(),complete(1,'Guardado',{saved:'id-sintético',contextCommitted:false})]));
  await f.run("send('recuerda: dato ficticio')");
  assert.equal(f.calls.filter(c=>c.route==='/api/memories').length,before+1);
});
test('invalidación remota y cambio local retiran parcial e ignoran efectos tardíos',async()=>{
  for(const local of [false,true]){
    const f=ui();await f.enable(true);
    f.queue.push(body=>{
      const r=wireFor(body,[start(),delta(1,'parcial viejo')]);let read=r.body.getReader;
      r.body.getReader=()=>{const reader=read();let count=0;const original=reader.read;reader.read=async()=>{
        if(count++===0){const first=await original();return {...first,value:new Uint8Array([...first.value,10])};}
        if(local){f.run('clearConversation()');return {done:false,value:bytes([{...complete(2,'parcial viejo'),requestId:body.requestId,session:body.session}])};}
        if(count===2)return {done:false,value:bytes([{...frame('invalidated',2,{code:'CONTEXT_CHANGED',message:'Contexto cambiado'}),requestId:body.requestId,session:body.session}])};
        return {done:true};
      };return reader;};return r;
    });
    await f.run("send('consulta')");
    assert.equal(f.$('#messages').children.length,1);assert.equal(f.document.querySelectorAll().length,0);
    assert.equal(f.$('#activity').textContent,'Conversación actual lista');assert.equal(f.$('#messages').attributes['aria-busy'],'false');
  }
});
