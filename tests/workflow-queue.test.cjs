const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {randomUUID}=require('node:crypto');
const {openWorkflowQueue}=require('../src/workflow-queue.cjs');

test('la cola conserva el paso y el cierre al reabrir, sin duplicar un envío repetido',()=>{
  const base=path.resolve(__dirname,'../.local');
  fs.mkdirSync(base,{recursive:true});
  const dir=fs.mkdtempSync(path.join(base,'workflow-test-'));
  let queue;
  try{
    const file=path.join(dir,'runs.sqlite');
    const now=()=>1780000000000;
    queue=openWorkflowQueue(file,now);
    const input={key:randomUUID(),recipe:'estudio',title:'Filtro RC',reference:'Capítulo ficticio'};
    const first=queue.enqueue(input);
    queue.step();
    queue.close();queue=null;
    queue=openWorkflowQueue(file,now);
    assert.equal(queue.enqueue(input).id,first.id);
    assert.equal(queue.list()[0].state,'preparando');
    assert.throws(()=>queue.enqueue({...input,title:'Otro'}),{status:409});
    queue.step();
    const {id}=queue.list()[0];
    assert.equal(queue.list()[0].state,'por revisar');
    const closed=queue.transition(id,{action:'cerrar',evidence:'Corregí la unidad'});
    assert.equal(closed.review_at,now()+3*86400000);
    assert.deepEqual(queue.transition(id,{action:'cerrar',evidence:'Corregí la unidad'}),closed);
    const work=queue.enqueue({...input,key:randomUUID(),recipe:'trabajo'});
    queue.transition(work.id,{action:'cancelar'});
    queue.step();
    assert.equal(queue.list().find(item=>item.id===work.id).state,'cancelado');
  }finally{
    queue?.close();
    assert.ok(dir.startsWith(base+path.sep));
    fs.rmSync(dir,{recursive:true});
  }
});

test('API de flujos conserva autenticación y prepara trabajo local',async()=>{
  const {server}=require('../src/app.cjs').createApp({database:':memory:'});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  try{
    const url='http://127.0.0.1:'+server.address().port;
    assert.equal((await fetch(url+'/api/workflows')).status,403);
    const html=await (await fetch(url)).text();
    const token=html.match(/name="cortana-token" content="([^"]+)"/)[1];
    const headers={'X-Cortana-Token':token,'Content-Type':'application/json'};
    const response=await fetch(url+'/api/workflows',{method:'POST',headers,body:JSON.stringify({key:randomUUID(),recipe:'trabajo',title:'Entregable ficticio',reference:'Nota de prueba'})});
    assert.equal(response.status,200);
    let pending;
    for(let attempt=0;attempt<20;attempt++){
      const {items}=await (await fetch(url+'/api/workflows',{headers})).json();
      pending=items[0];
      if(pending?.state==='por revisar')break;
      await new Promise(resolve=>setTimeout(resolve,100));
    }
    assert.equal(pending.state,'por revisar');
    assert.match(pending.result.next,/entregable/);
    assert.match(html,/id="workflow-panel"/);
  }finally{await new Promise(resolve=>server.close(resolve));}
});
