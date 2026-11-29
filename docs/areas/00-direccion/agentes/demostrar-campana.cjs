// Replay offline de evidencia sintética; no inicia modelo ni ejecuta fuentes del corpus.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{randomUUID}=require('node:crypto');
const {createCampaignManager}=require('./campanas.cjs'),{summarize}=require('./arbitro.cjs');
async function main(){
 const cases=require('../../06-calidad/ag03-casos.json'),previous=require('./resultado-ag03.json'),judgments=require('./adjudicacion-ag03.json');
 const manager=createCampaignManager({review:async({source,agents})=>{
  const c=cases.find(c=>c.source===source&&c.agent===agents[0]);
  const report=previous.results.find(r=>r.id===c.id);
  return {results:[report]};
 }});
 const input={requestKey:randomUUID(),cases:cases.map(({id,agent,source})=>({id,agent,source}))};
 const first=manager.start(input),same=manager.start(input);assert.equal(first.id,same.id);
 const final=await manager.wait(first.id);assert.equal(final.status,'completed');assert.equal(final.reviewRequests,6);
 assert.equal(manager.start(input).reviewRequests,6);
 const result={mode:'offline_replay',modelCalls:0,apiCostUSD:0,status:final.status,reviewRequests:final.reviewRequests,duplicateReused:true,persistent:false,metrics:summarize(cases,judgments)};
 fs.writeFileSync(path.join(__dirname,'resultado-campana-01.json'),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
}
main().catch(()=>{console.error('No se confirmó el replay de campaña.');process.exitCode=1;});
