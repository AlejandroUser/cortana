const test=require('node:test'),assert=require('node:assert/strict');
const {runTask}=require('../../../scripts/verificar.cjs');
test('ejecutor conserva fallo y diagnóstico del proceso',async()=>{
 const result=await runTask({command:process.execPath,args:['-e',"console.error('fallo sintético');process.exit(7)"]});
 assert.equal(result.ok,false);assert.equal(result.code,7);assert.match(result.output,/fallo sintético/);
});
test('ejecutor no interpreta código de salida cero como timeout aprobado',async()=>{
 const result=await runTask({command:process.execPath,args:['-e','setTimeout(()=>{},10000)'],timeoutMs:100});
 assert.equal(result.ok,false);assert.equal(result.problem,'timeout');
});
test('ejecutor rechaza exceso de salida',async()=>{
 const result=await runTask({command:process.execPath,args:['-e',"process.stdout.write('x'.repeat(100000))"],maxBytes:100});
 assert.equal(result.ok,false);assert.equal(result.problem,'output_limit');
});
