const test=require('node:test'),assert=require('node:assert/strict');
const {validatePlan}=require('./evaluar-planes01.cjs');
test('planes: rechaza estructuras incompletas o extensas y distingue formato de verdad',()=>{
 const valid={pasos:['Confirmar recursos','Acordar protocolo','Comparar mediciones'],cierre:'Tabla comparativa completada',faltantes:['Modelos']};
 assert.equal(validatePlan(valid),true);
 for(const bad of [{...valid,pasos:['Uno','Dos']},{...valid,pasos:[...valid.pasos,'Cuatro']},{...valid,cierre:' '},{...valid,pasos:[42,'Dos','Tres']},{...valid,cierre:'x'.repeat(301)},{...valid,aprobado:true},null])assert.equal(validatePlan(bad),false);
 // Una afirmación falsa puede tener formato correcto: nunca usar este validador como árbitro semántico.
 assert.equal(validatePlan({...valid,cierre:'Ya ganamos sin medir nada'}),true);
});
