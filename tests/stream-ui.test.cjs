const test=require('node:test');const assert=require('node:assert/strict');
const fs=require('node:fs');const path=require('node:path');const vm=require('node:vm');
const source=path.join(__dirname,'../public/progressive.js');
const available=fs.existsSync(source);const enc=new TextEncoder();
const ids={requestId:'11111111-1111-4111-8111-111111111111',session:'22222222-2222-4222-8222-222222222222'};
const e=(type,seq,extra={})=>({v:1,...ids,type,seq,...extra});
const start=e('start',0,{mode:'native'}),delta=e('delta',1,{text:' á🙂 '}),complete=e('complete',2,{reply:'á🙂',truncated:false,contextCommitted:true,sources:[],elapsedSeconds:1});
const wire=events=>events.map(x=>JSON.stringify(x)).join('\n');
function fixture(chunks,allowSaved=false){
 let cancelled=false;const seen=[];
 const body=new ReadableStream({start(c){chunks.forEach(x=>c.enqueue(typeof x==='string'?enc.encode(x):x));c.close();},cancel(){cancelled=true;}});
 const response={ok:true,headers:new Headers({'Content-Type':'application/x-ndjson; charset=utf-8'}),body};
 const context=vm.createContext({TextEncoder,TextDecoder,setTimeout,clearTimeout,response,ids:{...ids,allowSaved},onDelta:(d,t)=>seen.push(t),obsolete:()=>false});
 vm.runInContext(fs.readFileSync(source,'utf8'),context);
 return {seen,body,context,run:()=>vm.runInContext('readProgressive(response,ids,onDelta,obsolete)',context)};
}
test('UI progresiva: parser v1',{skip:!available?'public/progressive.js pendiente':false},async t=>{
 await t.test('UTF-8 por cada byte partido, orden y final sin LF',async()=>{
  const bytes=enc.encode(wire([start,delta,complete]));
  for(let i=1;i<bytes.length;i++){
   const f=fixture([bytes.slice(0,i),bytes.slice(i)]);const out=await f.run();assert.equal(out.reply,'á🙂');assert.deepEqual(f.seen,[' á🙂 ']);assert.equal(f.body.locked,false);
  }
 });
 for(const [label,events] of [
  ['EOF',[start,delta]],['duplicado',[start,delta,delta,complete]],['salto',[start,{...delta,seq:3},complete]],
  ['identidad',[start,{...delta,requestId:'otro'},complete]],['versión',[{...start,v:2},delta,complete]],
  ['final contradictorio',[start,delta,{...complete,reply:'Otro'}]],['terminal repetido',[start,delta,complete,complete]],
  ['sin commit',[start,delta,{...complete,contextCommitted:false}]],['tipo desconocido',[start,e('desconocido',1)]],
 ])await t.test(`rechaza ${label}`,async()=>{await assert.rejects(fixture([wire(events)]).run());});
 for(const [label,chunks] of [
  ['UTF-8 inválido',[new Uint8Array([0xc3,0x28,10])]],['JSON inválido',['{x}\n']],
  ['línea excedida',[' '.repeat(65537)]],['cuerpo excedido',['\n'.repeat(1048577)]],
  ['texto excedido',[wire([start,e('delta',1,{text:'á'.repeat(16000)}),e('delta',2,{text:'á'.repeat(16000)}),e('delta',3,{text:'á'.repeat(769)})])]],
 ])await t.test(`rechaza ${label}`,async()=>{await assert.rejects(fixture(chunks).run());});
 await t.test('invalidación y error son terminales distintos; guardado sin deltas',async()=>{
  for(const type of ['invalidated','error']){
   const out=await fixture([wire([start,delta,e(type,2,{code:type==='invalidated'?'CONTEXT_CHANGED':'MODEL_ERROR',message:'Mensaje fijo'})])]).run();assert.equal(out.type,type);
  }
  const savedWire=wire([start,e('complete',1,{reply:'Guardado',saved:true,truncated:false,contextCommitted:false,sources:[],elapsedSeconds:0})]);
  await assert.rejects(fixture([savedWire]).run());
  const out=await fixture([savedWire],true).run();assert.equal(out.saved,true);
 });
 await t.test('sesión obsoleta no aplica delta ni devuelve éxito',async()=>{
  const f=fixture([wire([start,delta,complete])]);f.context.obsolete=()=>true;assert.equal(await f.run(),null);assert.deepEqual(f.seen,[]);assert.equal(f.body.locked,false);
 });
});
