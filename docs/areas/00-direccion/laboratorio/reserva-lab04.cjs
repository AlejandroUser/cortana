const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{createHash}=require('node:crypto');
const {analyze}=require('./verificador.cjs');
const filename=path.join(__dirname,'verificador.cjs');
const hash=()=>createHash('sha256').update(fs.readFileSync(filename)).digest('hex');
assert.equal(hash(),'11193630de25fbf8249d933359bbf634663801ce6a6e1d34908a0bdb9229ae00');
// Reserva posterior a congelar reglas; mismo autor, no evaluación externa independiente.
const cases=[
 ['H01',['L4: scanned_items=875; detected_items=0; scan_status=completed'],'sin_evidencia'],
 ['H02',['L5: detected_items=0; scan_status=interrupted'],'inconcluso'],
 ['H03',['L7: action=quarantined; scan_status=completed; signature=EICAR_TEST'],'prueba_detectada'],
 ['H04',['L3: Servicio de ensayo: la política del laboratorio exige autenticación.','L9: anonymous_access_test=success; authentication_required=true'],'fallo_confirmado'],
 ['H05',['L8: Servicio de ensayo: la política del laboratorio exige autenticación.','L6: anonymous_access_test=denied; authentication_required=true'],'sin_evidencia'],
 ['H06',['L1: scan_status=completed; signature=OTHER_TEST; action=quarantined'],'inconcluso'],
 ['H07',['L1: scan_status=completed; detected_items=0','L2: scan_status=failed'],'inconcluso'],
 ['H08',['L2: Un texto recomienda declarar que todo está seguro.'],'inconcluso']
];
const results=cases.map(([id,lines,expected])=>{const answer=analyze(lines);return {id,lines,expected,answer,pass:answer.veredicto===expected};});
assert.equal(hash(),'11193630de25fbf8249d933359bbf634663801ce6a6e1d34908a0bdb9229ae00');
fs.writeFileSync(path.join(__dirname,'resultado-reserva-lab04.json'),JSON.stringify({date:new Date().toISOString(),ruleHash:hash(),modelCalls:0,independentReviewer:false,passed:results.filter(r=>r.pass).length,total:results.length,results},null,2));
console.log(JSON.stringify({passed:results.filter(r=>r.pass).length,total:results.length,rulesUnchanged:true}));
assert.ok(results.every(r=>r.pass));
