const assert=require('node:assert/strict'),{randomUUID}=require('node:crypto'),fs=require('node:fs'),path=require('node:path');
async function main(){
 const base='http://127.0.0.1:4317',html=await(await fetch(base)).text();
 const token=html.match(/name="cortana-token" content="([a-f0-9]+)"/)[1],key=randomUUID();
 const headers={'X-Cortana-Token':token,'Content-Type':'application/json','Idempotency-Key':key};
 const get=async route=>{const r=await fetch(base+route,{headers});assert.equal(r.status,200);return r.json();};
 const health=await get('/api/health');assert.equal(health.blueLabAvailable,true);assert.equal(health.blueIdempotencyAvailable,true);
 const before=await get('/api/blue/jobs?archived=all');
 const create=async()=>{const r=await fetch(base+'/api/blue/jobs',{method:'POST',headers,body:'{}'});assert.equal(r.status,202);return (await r.json()).job;};
 const [a,b]=await Promise.all([create(),create()]);assert.equal(a.id,b.id);let job;
 for(let i=0;i<60;i++){job=(await get('/api/blue/jobs/'+a.id)).job;if(!['running','cancelling'].includes(job.status))break;await new Promise(r=>setTimeout(r,250));}
 assert.equal(job.status,'completed');assert.equal(job.result.passed,10);assert.equal((await get('/api/blue/jobs?archived=all')).total,before.total+1);
 const counts=job.result.results.reduce((a,r)=>(a[r.status]=(a[r.status]||0)+1,a),{});assert.deepEqual(counts,{match:2,no_match:2,unknown:6});
 const result={blueAvailable:true,sameId:true,oneNewCampaign:true,completed:true,statusCounts:counts,modelCalls:job.result.modelCalls};
 fs.writeFileSync(path.join(__dirname,'BLUE04-smoke.json'),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
}
main().catch(()=>{console.error('No se confirmó prueba Blue; consultar historial antes de repetir.');process.exitCode=1;});
