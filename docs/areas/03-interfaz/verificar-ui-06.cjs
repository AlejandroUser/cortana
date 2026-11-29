const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(__dirname+'/verificar-ui-03.cjs','utf8');
const env={require:n=>n==='node:test'?{test(){}}:require(n),__dirname,TextEncoder,TextDecoder,AbortController,queueMicrotask,setTimeout:()=>1,clearTimeout(){}};
vm.createContext(env);vm.runInContext(source+'\nglobalThis.makeUI=ui;',env);
const tick=()=>new Promise(r=>setImmediate(r));
const job=(id,status,result=null)=>({id,status,result,error:null,createdAt:'2026-11-15T00:00:00Z',finishedAt:null});
async function fixture(){const f=env.makeUI(),original=f.c.fetch;f.jobs=[];f.writes=[];f.cancelStatus='cancelling';
  f.c.fetch=async(route,opts={})=>{
    if(route==='/api/health')return {ok:true,json:async()=>({ready:true,securityLabAvailable:true,securityLabIdempotencyAvailable:true})};
    if(route.startsWith('/api/lab')){
      if(opts.method==='POST'){f.writes.push({route,body:JSON.parse(opts.body)});
        if(f.reject)return {ok:false,json:async()=>({error:'Ocupado sintético'})};
        if(route.endsWith('/cancel'))return {ok:true,json:async()=>({job:job(route.split('/')[4],f.cancelStatus)})};
        const j=job('j'+(f.jobs.length+1),'running');f.jobs.unshift(j);return {ok:true,json:async()=>({job:j})};
      }
      return {ok:true,json:async()=>route.startsWith('/api/lab/jobs?')?{items:f.jobs,total:f.jobs.length,page:1,pageSize:20,totalPages:1}:{job:f.jobs.find(j=>route.endsWith(j.id))}};
    }return original(route,opts);
  };await f.c.health();await tick();return f;
}
test('capacidad ausente oculta y cargar con capacidad solo consulta',async()=>{
  const absent=env.makeUI();await absent.enable(false);assert.equal(absent.run('labInitialized'),false);
  const f=await fixture();assert.equal(f.$('#lab-panel').hidden,false);assert.equal(f.writes.length,0);
});
test('inicio explícito {}, dos trabajos, rechazo sin reenvío ni bloqueo del chat',async()=>{
  const f=await fixture();await f.c.labStart();await f.c.labStart();f.reject=true;await f.c.labStart();
  assert.equal(f.writes.length,3);assert.equal(JSON.stringify(f.writes[0].body),'{}');
  assert.equal(f.run('labCards.size'),2);assert.match(f.$('#lab-status').textContent,/No se reenviará/);assert.equal(f.run('busy'),false);
});
test('cancelar espera estado terminal y no convierte fallo/cancelación en éxito',async()=>{
  const f=await fixture();await f.c.labStart();await tick();await f.c.labCancel('j1');
  assert.equal(f.run("labCards.get('j1').status"),'cancelling');assert.equal(f.run("labCards.get('j1').output.textContent"),'');
  f.jobs=[job('j1','cancelled')];await f.c.labRefresh();assert.equal(f.run("labCards.get('j1').status"),'cancelled');
  f.c.j=job('j1','running');f.run('labShow(j)');assert.equal(f.run("labCards.get('j1').status"),'cancelled');
  for(const state of ['failed','timed_out']){f.c.j=job(state,state,{partial:'no mostrar'});f.run('labShow(j)');assert.equal(f.run(`labCards.get('${state}').output.textContent`),'');}
});
test('resultado por ID como texto seguro y capacidad retirada oculta',async()=>{
  const f=await fixture();f.jobs=[job('j1','completed',{results:[{variant:'antes',runs:[{executionKnownSuccessful:true,reportedFindings:[{ruleId:'R1',level:'warning',evidence:'<script>fixture</script>'}]}]},{variant:'despues',runs:[{executionKnownSuccessful:true,reportedFindings:[]}]}]})];await f.c.labRefresh();await f.c.labReadJob('j1');
  const text=f.run("(function walk(n){return n.textContent+' '+n.children.map(walk).join(' ')})(labCards.get('j1').output)");
  assert.match(text,/<script>/);assert.match(text,/Versión inicial/);assert.match(text,/Versión corregida/);assert.match(text,/Cero hallazgos no garantiza seguridad/);assert.match(text,/1 hallazgos/);assert.equal(f.run("labCards.get('j1').cancel.disabled"),true);
  f.c.labCapability(false);assert.equal(f.$('#lab-panel').hidden,true);await f.c.labStart();assert.equal(f.writes.length,0);
});
