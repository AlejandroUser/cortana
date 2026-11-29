const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {createLedger}=require('../../../scripts/jornada.cjs');
test('tarea conserva tiempo/correcciones y no admite doble cierre ni rutas',t=>{
 const base=path.resolve(__dirname,'../../../.local/workflow-tests');fs.mkdirSync(base,{recursive:true});const dir=fs.mkdtempSync(path.join(base,'case-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const ledger=createLedger(dir),item=ledger.start('verificacion');assert.equal(ledger.summary().open.length,1);
 const end=ledger.finish(item.id,'aprobado',2);assert.ok(end.elapsedMs>=0);assert.equal(ledger.summary().rework,2);assert.equal(ledger.summary().quotaSavings,null);
 assert.throws(()=>ledger.finish(item.id,'aprobado',0));assert.throws(()=>ledger.finish('../datos','aprobado',0));assert.throws(()=>ledger.start('arbitrario'));
 assert.equal(ledger.summary().closed,1);
});
