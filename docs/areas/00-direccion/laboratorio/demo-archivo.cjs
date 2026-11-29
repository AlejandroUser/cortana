// Fixtures sintéticos de interfaz: no ejecuta analizador, sin base personal.
const {createApp}=require('../../../../src/app.cjs');
const {createLabManager}=require('./herramienta.cjs');
async function main(){
 const manager=createLabManager({execute:async({id})=>({jobId:id,tool:'synthetic-ui-fixture',scope:'fixed-synthetic-project',modelCalls:0,guaranteesSecurity:false,results:[{variant:'antes',runs:[{reportedFindings:[{ruleId:'B307',level:'warning',evidence:'/runs/0/results/0'}]}]},{variant:'despues',runs:[{reportedFindings:[]}]}]})});
 for(let i=0;i<23;i++){const job=manager.start();await manager.wait(job.id);}
 const app=createApp({database:':memory:',enableSecurityLab:true,securityLabManager:manager,provider:{async generate(){return {reply:'Fixture de interfaz',truncated:false};}}});
 app.server.listen(0,'127.0.0.1',()=>console.log('Fixture archivo/paginación: http://127.0.0.1:'+app.server.address().port));
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
