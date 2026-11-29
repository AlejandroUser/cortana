const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const env={require:n=>n==='node:test'?{test(){}}:require(n),__dirname,TextEncoder,TextDecoder,AbortController,queueMicrotask,setTimeout:()=>1,clearTimeout(){}};
vm.createContext(env);vm.runInContext(fs.readFileSync(__dirname+'/verificar-ui-03.cjs','utf8')+'\nglobalThis.make=ui;',env);
const tick=()=>new Promise(r=>setImmediate(r));
const walk=n=>[n,...n.children.flatMap(walk)],text=n=>walk(n).map(x=>x.textContent).join(' ');
const job=(id,status='completed')=>({id,status,archived:false,result:{tool:'blue-sigma',scope:'fixed-synthetic-events',mode:'fixed_synthetic_campaign',passed:10,results:Array.from({length:10},(_,i)=>({caseId:'fixture'+i,status:i<2?'match':i<4?'no_match':'unknown',reason:'<script>texto sintético</script>',ruleSha256:'hash-ficticio',engine:'pysigma',engineVersion:'versión-ficticia',ruleIds:['regla-ficticia'],provesSecurity:false}))}});
async function fixture(){
  const f=env.make();await tick();const root=f.$('#blue-panel'),originalQuery=f.document.querySelector;
  f.document.querySelector=function(s){if(s.startsWith('#blue-'))return walk(root).find(n=>n.id===s.slice(1))||(s==='#blue-panel'?root:null);return originalQuery.call(this,s);};
  const original=f.c.fetch;f.jobs=[];f.writes=[];f.flags=true;
  f.c.fetch=async(route,opts={})=>{
    if(route==='/api/health')return {ok:true,json:async()=>({ready:true,blueLabAvailable:true,blueIdempotencyAvailable:f.flags})};
    if(route.startsWith('/api/blue/')){
      if(opts.method==='POST'){f.writes.push({route,opts});return {ok:true,json:async()=>({job:job('j1',route.endsWith('/cancel')?'cancelling':'running')})};}
      return {ok:true,json:async()=>route.includes('?')?{items:f.jobs,total:f.jobs.length,totalPages:2}:{job:f.jobs[0]}};
    }return original(route,opts);
  };
  vm.runInContext(fs.readFileSync(__dirname+'/../../../public/blue.js','utf8'),f.c);
  f.root=root;f.nodes=()=>walk(root);f.button=label=>f.nodes().find(n=>n.textContent===label&&typeof n.onclick==='function');
  await f.c.health();await tick();return f;
}
test('capacidad doble, tres estados reales de diez casos y texto seguro sin inferir equipo seguro',async()=>{
  const f=await fixture();f.jobs=[job('j1')];f.button('Actualizar').onclick();await tick();const output=text(f.root);
  assert.match(output,/Coincidencia: 2/);assert.match(output,/Sin coincidencia: 2/);assert.match(output,/Desconocido: 6/);assert.match(output,/versión-ficticia/);assert.match(output,/<script>/);assert.match(output,/no certifican seguridad/);assert.equal(f.writes.length,0);
  f.flags=false;await f.c.health();assert.equal(f.root.hidden,true);
});
test('respuesta perdida y confirmación manual envían misma clave, sin POST automático',async()=>{
  const f=await fixture(),original=f.c.fetch;let first=true;const keys=[];
  f.c.fetch=async(route,opts)=>{if(route==='/api/blue/jobs'&&opts.method==='POST'){keys.push(opts.headers['Idempotency-Key']);if(first){first=false;throw Error('Pérdida sintética');}return {ok:true,json:async()=>({job:{...job('único','cancelled'),archived:true}})};}return original(route,opts);};
  await f.button('Iniciar campaña ficticia').onclick();await tick();assert.equal(keys.length,1);assert.match(text(f.root),/No recargues/);
  await f.button('Confirmar el mismo encargo Blue').onclick();assert.equal(keys.length,2);assert.equal(keys[0],keys[1]);assert.ok(f.button('Iniciar campaña ficticia'));
});
test('cancelación permanece pendiente hasta terminal y cambio de filtro descarta página vieja',async()=>{
  const f=await fixture();f.jobs=[job('j1','running')];f.button('Actualizar').onclick();await tick();await f.button('Solicitar cancelación').onclick();assert.match(text(f.root),/Cancelación en curso/);
  f.jobs=[job('j1','cancelled')];f.button('Actualizar').onclick();await tick();assert.match(text(f.root),/Cancelado/);
  const original=f.c.fetch;let release;
  f.c.fetch=(route,opts)=>route.includes('/api/blue/jobs?')?(route.includes('archived=active')?new Promise(r=>release=()=>r({ok:true,json:async()=>({items:[job('viejo')],totalPages:1})})):Promise.resolve({ok:true,json:async()=>({items:[job('nuevo')],totalPages:1})})):original(route,opts);
  f.button('Actualizar').onclick();f.$('#blue-filter').value='archived';f.$('#blue-filter').onchange();release();await tick();
  assert.match(text(f.root),/Campaña nuevo/);assert.doesNotMatch(text(f.root),/Campaña viejo/);
});
test('archivo y exportación son gestos terminales, descarga con token y scope Blue',async()=>{
  const f=await fixture();f.jobs=[job('j1')];f.button('Actualizar').onclick();await tick();
  await f.button('Archivar').onclick();assert.ok(f.writes.some(w=>w.route.endsWith('/archive')&&w.opts.body==='{}'));
  await tick();const original=f.c.fetch;let downloads=0,header;
  f.c.Blob=Blob;f.c.URL={createObjectURL:()=>{downloads++;return 'blob:fixture';},revokeObjectURL(){}};
  const create=f.document.createElement;f.document.createElement=()=>{const n=create();n.click=()=>{};return n;};
  f.c.fetch=(route,opts)=>route.endsWith('/export')?(header=opts.headers,Promise.resolve({ok:true,json:async()=>({formatVersion:1,scope:'fixed-synthetic-events',job:job('j1')})})):original(route,opts);
  assert.equal(downloads,0);await f.button('Exportar resumen JSON').onclick();assert.equal(downloads,1);assert.ok(Object.hasOwn(header,'X-Cortana-Token'));
});
