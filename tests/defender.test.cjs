const test=require('node:test');
const assert=require('node:assert/strict');
const {createDefenderScan,correlateScan}=require('../src/defender-status.cjs');
const {createDefenderRadar}=require('../src/defender-radar.cjs');

test('Defender exige confirmacion, bloquea duplicados y vincula el cierre al identificador de Windows',async()=>{
 const now=Date.parse('2026-11-21T12:00:00Z');
 const requested={baseline:3,requested:now,state:'solicitado'};
 const start={event:1000,record:4,at:new Date(now).toISOString(),scan:'A',quick:true};
 let events=[], launches=0;
 const service=createDefenderScan('',async()=>({defender:{service:true},scanEvents:events}),{now:()=>now,launch:()=>{launches++;}});
 await assert.rejects(service.start({}),{status:400});
 await service.start({confirmed:true});
 await assert.rejects(service.start({confirmed:true}),{status:409});
 events=[start,{event:1001,record:5,scan:'B'}];
 assert.equal((await service.state()).state,'en curso');
 assert.equal(correlateScan(requested,[{...start,quick:false}]).state,'solicitado');
 assert.equal(correlateScan(requested,[start,{...start,record:5,scan:'C'}]).state,'sin confirmar');
 events.push({event:1001,record:6,scan:'A'});
 assert.equal((await service.state()).state,'terminado');
 assert.equal(launches,1);
});

test('El radar conserva una copia fechada cuando una fuente deja de responder',async()=>{
 let now=10000, available=true;
 const radar=createDefenderRadar({now:()=>now,fetcher:async url=>{
  if(!available||!url.includes('kev-data'))return {ok:false};
  return {ok:true,json:async()=>({vulnerabilities:[
   {cveID:'CVE-2026-1234',vendorProject:'Microsoft',product:'Windows',dateAdded:'2026-11-21'}
  ]})};
 }});
 const first=await radar();
 assert.equal(first[0].state,'consultado');
 assert.equal(first[1].state,'no disponible');
 available=false;
 now+=16*60000;
 const second=await radar();
 assert.equal(second[0].state,'desactualizado');
 assert.equal(second[0].checked,first[0].checked);
 assert.deepEqual(second[0].items,first[0].items);
});
