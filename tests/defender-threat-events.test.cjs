const test=require('node:test');
const assert=require('node:assert/strict');
const {threatTimeline}=require('../src/defender-threat-events.cjs');

test('La línea temporal distingue registro ausente, detección y acción vinculada',()=>{
 assert.equal(threatTimeline(null),null);
 assert.deepEqual(threatTimeline([]),[]);
 const id='aabbccdd-1122-3344-5566-77889900aabb';
 const row=(event,record,fields={})=>({event,record,at:'2026-11-21T10:00:00Z',...fields});
 const first=row(1116,10,{detection:id,privatePath:'C:/private'});
 const timeline=threatTimeline([
  row(1117,14,{detection:id,action:2}),
  row(1117,13,{detection:'otro',action:99}),
  row(1117,12,{detection:id,action:6}),
  row(1118,11),first,first
 ]);
 assert.deepEqual(timeline.map(x=>[x.record,x.state,x.action,x.detectionRecord]),[
  [14,'acción registrada','cuarentena',10],
  [13,'acción registrada',null,null],
  [12,'acción registrada','permitido',10],
  [10,'detección registrada',undefined,undefined]
 ]);
 assert.equal(timeline.some(x=>'privatePath' in x||'detection' in x),false);
});
