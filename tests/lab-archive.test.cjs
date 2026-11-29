const test=require('node:test'),assert=require('node:assert/strict');const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {createLabManager}=require('../docs/areas/00-direccion/laboratorio/herramienta.cjs');
const result=id=>({jobId:id,tool:'security-lab',scope:'fixed-synthetic-project',modelCalls:0,guaranteesSecurity:false,results:[{variant:'antes',runs:[{reportedFindings:[{ruleId:'B307',level:'warning',evidence:'/runs/0/results/0'}]}]}]});
test('lab archivo: terminal idempotente, no borra, restaura con límite cien',async()=>{
 const m=createLabManager({execute:async({id})=>result(id)});const first=m.start();await m.wait(first.id);assert.equal(m.archive(first.id,true).archived,true);assert.equal(m.archive(first.id,true).archived,true);assert.ok(m.get(first.id).result);
 for(let i=0;i<100;i++){const j=m.start();await m.wait(j.id);}assert.throws(()=>m.start(),e=>e.status===409);assert.throws(()=>m.archive(first.id,false),e=>e.status===409);
 const other=m.page().items[0];m.archive(other.id,true);assert.equal(m.archive(first.id,false).archived,false);assert.equal(m.archive(first.id,false).archived,false);assert.equal(m.list().length,101);await m.close();
});
test('lab archivo: running/cancelling no archivan ni exportan',async()=>{
 let finish;const m=createLabManager({execute:()=>new Promise(r=>finish=r)});const j=m.start();await Promise.resolve();
 for(const state of ['running','cancelling']){assert.equal(m.get(j.id).status,state);assert.throws(()=>m.archive(j.id,true),e=>e.status===409);assert.throws(()=>m.exportJob(j.id),e=>e.status===409);if(state==='running')m.cancel(j.id);}
 finish({});await m.wait(j.id);assert.equal(m.archive(j.id,true).status,'cancelled');await m.close();
});
test('lab archivo: páginas/filtros/errores y snapshots independientes',async()=>{
 const m=createLabManager({execute:async({id})=>result(id)}),all=[];for(let i=0;i<5;i++){const j=m.start();await m.wait(j.id);all.push(j.id);}m.archive(all[0],true);
 const p=m.page({page:2,pageSize:2,archived:'active'});assert.equal(p.total,4);assert.equal(p.totalPages,2);assert.deepEqual(p.items.map(j=>j.id),[all[2],all[1]]);
 assert.deepEqual(m.page({archived:'archived'}).items.map(j=>j.id),[all[0]]);assert.equal(m.page({archived:'all'}).total,5);assert.deepEqual(m.page({page:99}).items,[]);
 p.items[0].result.tool='alterado';assert.equal(m.get(all[2]).result.tool,'security-lab');
 for(const opts of [{page:0},{page:1.5},{page:'1'},{pageSize:0},{pageSize:51},{archived:'otro'}])assert.throws(()=>m.page(opts),e=>e.status===400);await m.close();
});
test('lab archivo: persistencia/anteriores false y exportación desconectada de snapshots',async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'qa-lab-archive-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));const file=path.join(dir,'synthetic.sqlite');let m=createLabManager({persistenceFile:file,execute:async({id})=>result(id)});
 const j=m.start();await m.wait(j.id);m.archive(j.id,true);await m.close();m=createLabManager({persistenceFile:file,execute:async()=>assert.fail('no reejecutar')});try{
 assert.equal(m.get(j.id).archived,true);const out=m.exportJob(j.id);assert.equal(out.formatVersion,1);assert.equal(out.scope,'fixed-synthetic-project');assert.ok(Number.isFinite(Date.parse(out.exportedAt)));assert.equal(out.job.id,j.id);assert.ok(!Object.keys(out.job).some(k=>/pid|path|controller|signal/i.test(k)));assert.equal(out.job.result.results[0].runs[0].reportedFindings[0].evidence,'/runs/0/results/0');out.job.result.tool='alterado';assert.equal(m.get(j.id).result.tool,'security-lab');
 }finally{await m.close();}
});
test('lab archivo: fila histórica sin archived se restaura como false',async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'qa-lab-old-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));const file=path.join(dir,'synthetic.sqlite');const {createStore}=require('../docs/areas/00-direccion/laboratorio/almacen.cjs');const s=createStore(file);s.save({id:'HISTORICO-SINTETICO',status:'failed',createdAt:'2026-11-15T00:00:00Z',finishedAt:'2026-11-15T00:00:01Z',result:null,error:'Fallo sintético'});s.close();const m=createLabManager({persistenceFile:file,execute:async()=>assert.fail('no ejecutar')});try{assert.equal(m.get('HISTORICO-SINTETICO').archived,false);assert.equal(m.page().total,1);}finally{await m.close();}
});
