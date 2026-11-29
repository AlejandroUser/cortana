const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const env={require:n=>n==='node:test'?{test(){}}:require(n),__dirname,TextEncoder,TextDecoder,AbortController,queueMicrotask,setTimeout:()=>1,clearTimeout(){},setImmediate};
vm.createContext(env);vm.runInContext(fs.readFileSync(__dirname+'/verificar-ui-06.cjs','utf8')+'\nglobalThis.make=fixture;',env);
const tick=()=>new Promise(r=>setImmediate(r));
const job=(id,archived=false)=>({id,status:'completed',archived,result:{results:[]},error:null});
test('página20/filtros y respuesta anterior descartada',async()=>{
  const f=await env.make(),original=f.c.fetch;let release;const queries=[];
  f.c.fetch=(route,opts)=>{if(route.includes('/jobs?')){queries.push(route);if(route.includes('archived=active'))return new Promise(r=>release=()=>r({ok:true,json:async()=>({items:[job('viejo')],totalPages:2})}));return Promise.resolve({ok:true,json:async()=>({items:[job('nuevo',true)],totalPages:2})});}return original(route,opts);};
  const old=f.c.labRefresh();f.c.labChangeView('archived',1);release();await old;await tick();
  assert.equal(f.run("labCards.has('viejo')"),false);assert.equal(f.run("labCards.has('nuevo')"),true);assert.ok(queries.every(q=>q.includes('pageSize=20')));
  f.c.labChangeView('archived',2);await tick();assert.ok(queries.some(q=>q.includes('page=2')));
});
test('archivo/restauración manual y errores por ID no se borran al consultar otro',async()=>{
  const f=await env.make();f.jobs=[job('a'),job('b')];await f.c.labRefresh();const original=f.c.fetch;const writes=[];
  f.c.fetch=async(route,opts)=>{if(route.endsWith('/archive')||route.endsWith('/restore')){writes.push({route,body:JSON.parse(opts.body)});return {ok:false,json:async()=>({error:'Rechazo sintético'})};}return original(route,opts);};
  await f.c.labArchive('a');assert.equal(writes.length,1);assert.equal(JSON.stringify(writes[0].body),'{}');await f.c.labReadJob('b');
  assert.match(f.run("labCards.get('a').error.textContent"),/Rechazo/);
  f.c.j=job('b',true);f.run('labShow(j)');await f.c.labArchive('b');assert.ok(writes[1].route.endsWith('/restore'));
});
test('descarga explícita con token, Blob y sin query; no descargar al listar',async()=>{
  const f=await env.make();f.jobs=[job('a')];await f.c.labRefresh();const original=f.c.fetch;let downloads=0;const exports=[];
  f.c.Blob=Blob;f.c.URL={createObjectURL:()=>{downloads++;return 'blob:fixture';},revokeObjectURL(){}};
  const create=f.document.createElement;f.document.createElement=()=>{const n=create();n.click=()=>{};return n;};
  f.c.fetch=async(route,opts)=>{if(route.endsWith('/export')){exports.push({route,opts});return {ok:true,json:async()=>({formatVersion:1,scope:'fixed-synthetic-project',job:job('a')})};}return original(route,opts);};
  assert.equal(downloads,0);await f.c.labExport('a');assert.equal(downloads,1);assert.equal(exports.length,1);assert.equal(exports[0].route.includes('?'),false);assert.ok(Object.hasOwn(exports[0].opts.headers,'X-Cortana-Token'));
});
