const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const env={require:n=>n==='node:test'?{test(){}}:require(n),__dirname,TextEncoder,TextDecoder,AbortController,queueMicrotask,setTimeout:()=>1,clearTimeout(){},setImmediate};
vm.createContext(env);vm.runInContext(fs.readFileSync(__dirname+'/verificar-ui-06.cjs','utf8')+'\nglobalThis.make=fixture;',env);
const tick=()=>new Promise(r=>setImmediate(r));
test('respuesta perdida: confirmación manual conserva header y recupera mismo trabajo archivado',async()=>{
  const f=await env.make(),original=f.c.fetch,seen=[],jobs=new Map();let first=true;
  f.c.fetch=async(route,opts)=>{
    if(route==='/api/lab/jobs'&&opts.method==='POST'){
      const key=opts.headers['Idempotency-Key'];seen.push(key);assert.match(key,/^[a-f0-9-]{36}$/i);assert.equal(opts.body,'{}');
      if(!jobs.has(key))jobs.set(key,{id:'trabajo-'+jobs.size,status:'cancelled',archived:true,result:null,error:null});
      if(first){first=false;throw Error('Respuesta perdida sintética');}
      return {ok:true,json:async()=>({job:jobs.get(key)})};
    }return original(route,opts);
  };
  await f.c.labStart();const pending=f.run('labPendingKey');await tick();assert.equal(seen.length,1);assert.equal(jobs.size,1);
  assert.match(f.$('#lab-start').textContent,/mismo encargo/);assert.match(f.$('#lab-status').textContent,/No recargues/);
  await f.c.labStart();assert.equal(seen[1],pending);assert.equal(jobs.size,1);assert.equal(f.run('labPendingKey'),null);
  await f.c.labStart();assert.notEqual(seen[2],pending);assert.equal(jobs.size,2);
});
test('doble clic en vuelo no envía POST adicional y resultado inválido conserva clave',async()=>{
  const f=await env.make(),original=f.c.fetch;let release,count=0;
  f.c.fetch=(route,opts)=>route==='/api/lab/jobs'&&opts.method==='POST'?(count++,new Promise(r=>release=()=>r({ok:true,json:async()=>({job:null})}))):original(route,opts);
  const first=f.c.labStart();const key=f.run('labPendingKey');await f.c.labStart();assert.equal(count,1);
  release();await first;assert.equal(f.run('labPendingKey'),key);assert.equal(f.$('#lab-start').disabled,false);
});
test('salud antigua sin flag bloquea POST pero conserva lectura y cancelación; true habilita',async()=>{
  const f=await env.make(),original=f.c.fetch;let flag;
  f.c.fetch=(route,opts)=>route==='/api/health'?Promise.resolve({ok:true,json:async()=>({ready:true,securityLabAvailable:true,securityLabIdempotencyAvailable:flag})}):original(route,opts);
  await f.c.health();await f.c.labStart();assert.equal(f.writes.length,0);assert.equal(f.$('#lab-start').disabled,true);assert.equal(f.$('#lab-refresh').disabled,false);
  f.jobs=[{id:'existente',status:'running',result:null,error:null}];await f.c.labRefresh();await f.c.labCancel('existente');assert.equal(f.writes.length,1);assert.ok(f.writes[0].route.endsWith('/cancel'));
  flag=true;await f.c.health();await f.c.labStart();assert.equal(f.writes.filter(c=>c.route==='/api/lab/jobs').length,1);
});
