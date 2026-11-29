const assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
const {writeFileSync}=require('node:fs');
const path=require('node:path');
async function main(){
 const base='http://127.0.0.1:4317',html=await(await fetch(base)).text();
 const token=html.match(/name="cortana-token" content="([a-f0-9]+)"/)[1];
 const headers={'X-Cortana-Token':token,'Content-Type':'application/json','Idempotency-Key':randomUUID()};
 const get=async route=>{const r=await fetch(base+route,{headers});assert.equal(r.status,200);return r.json();};
 const create=async()=>{const r=await fetch(base+'/api/lab/jobs',{method:'POST',headers,body:'{}'});assert.equal(r.status,202);return (await r.json()).job;};
 const before=await get('/api/lab/jobs?archived=all');
 const [a,b]=await Promise.all([create(),create()]);assert.equal(a.id,b.id);
 let end;
 for(let i=0;i<60;i++){end=await get('/api/lab/jobs/'+a.id);if(!['running','cancelling'].includes(end.job.status))break;await new Promise(r=>setTimeout(r,250));}
 assert.equal(end.job.status,'completed');assert.equal((await create()).id,a.id);
 const after=await get('/api/lab/jobs?archived=all');assert.equal(after.total,before.total+1);
 const result={sameId:true,oneNewJob:true,status:end.job.status,beforeFindings:end.job.result.results[0].runs.flatMap(r=>r.reportedFindings).length,afterFindings:end.job.result.results[1].runs.flatMap(r=>r.reportedFindings).length,modelCalls:end.job.result.modelCalls};
 assert.equal(result.beforeFindings,2);assert.equal(result.afterFindings,0);assert.equal(result.modelCalls,0);
 writeFileSync(path.join(__dirname,'GD01-smoke.json'),JSON.stringify(result,null,2)+'\n');
 console.log(JSON.stringify(result));
}
main().catch(()=>{console.error('No se confirmó el ensayo real GD-01; revisar historial antes de repetir.');process.exitCode=1;});
