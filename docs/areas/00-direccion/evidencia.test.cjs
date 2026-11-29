const test=require('node:test'),assert=require('node:assert/strict');
const {findEvidence}=require('../../../scripts/consultar-evidencia.cjs');
test('encuentra diagnóstico tardío sin limitar búsqueda al comienzo',()=>{
 const result=findEvidence('OK\n'.repeat(10000)+'fallo importante','fallo');
 assert.equal(result.matches[0].line,10001);assert.match(result.matches[0].text,/importante/);
});
test('consulta literal no interpreta expresiones regulares',()=>{
 assert.equal(findEvidence('abc\na.*b','a.*b').totalMatches,1);
});
test('informa coincidencias omitidas sin ocultar su existencia',()=>{
 const result=findEvidence('error\n'.repeat(12),'error');
 assert.equal(result.totalMatches,12);assert.equal(result.matches.length,5);assert.equal(result.truncated,true);
});
test('conserva coincidencia al final de una línea extensa',()=>{
 const result=findEvidence('x'.repeat(10000)+'diagnóstico final','diagnóstico');
 assert.match(result.matches[0].text,/diagnóstico final/);assert.equal(result.matches[0].lineTruncated,true);
});
test('sin coincidencias y consultas vacías son estados distintos',()=>{
 assert.equal(findEvidence('OK','error').totalMatches,0);assert.throws(()=>findEvidence('OK',''));
});
