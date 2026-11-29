const test=require('node:test');
const assert=require('node:assert/strict');
const {createOllamaProvider}=require('../src/providers/ollama.cjs');
async function generate(fields={}){
  return createOllamaProvider({fetcher:async()=>({ok:true,json:async()=>({message:{content:'Texto sintético'},done_reason:'stop',...fields})})}).generate({messages:[]});
}
// Pendiente explícito si la implementación aún es MOD-01: nunca usar otro módulo.
test('MOD-02: matriz de normalización de métricas',async t=>{
  const probe=await generate({total_duration:1500000});
  if(!Object.hasOwn(probe,'metrics')){t.skip('MOD-02 no ofrece métricas conocidas todavía; no aceptado');return;}
  await t.test('unidades, tasa y lista cerrada',async()=>{
    const data=await generate({total_duration:1500000,load_duration:250000,prompt_eval_duration:500000000,eval_duration:2000000000,prompt_eval_count:3,eval_count:10,credentials:'NO-COPIAR',response:'NO-COPIAR',metrics:{unknown:5}});
    assert.deepEqual(data,{reply:'Texto sintético',truncated:false,metrics:{totalMs:1.5,loadMs:0.25,promptEvalMs:500,evalMs:2000,promptTokens:3,outputTokens:10,tokensPerSecond:5}});
  });
  await t.test('ausencia conserva forma anterior',async()=>{
    assert.deepEqual(await generate(),{reply:'Texto sintético',truncated:false});
  });
  await t.test('duraciones inválidas se omiten sin romper texto',async()=>{
    for(const value of ['1',true,false,null,NaN,Infinity,-Infinity,-1,{},[]]){
      const data=await generate({total_duration:value,load_duration:value,prompt_eval_duration:value,eval_duration:value});
      assert.deepEqual(data,{reply:'Texto sintético',truncated:false});
    }
  });
  await t.test('contadores inválidos se omiten y no generan tasa',async()=>{
    for(const value of ['10',true,null,NaN,Infinity,-1,1.5,Number.MAX_SAFE_INTEGER+1]){
      const data=await generate({prompt_eval_count:value,eval_count:value,eval_duration:1000000000});
      assert.deepEqual(data.metrics,{evalMs:1000});
    }
  });
  await t.test('duración cero no divide; contador cero sí es válido',async()=>{
    assert.deepEqual((await generate({eval_duration:0,eval_count:10})).metrics,{evalMs:0,outputTokens:10});
    assert.deepEqual((await generate({eval_duration:1000000000,eval_count:0})).metrics,{evalMs:1000,outputTokens:0,tokensPerSecond:0});
    assert.deepEqual((await generate({total_duration:0,load_duration:0,prompt_eval_duration:0,prompt_eval_count:0})).metrics,{totalMs:0,loadMs:0,promptEvalMs:0,promptTokens:0});
  });
  await t.test('campos parciales independientes y límite seguro',async()=>{
    assert.deepEqual((await generate({total_duration:'mal',load_duration:1000000,eval_count:5})).metrics,{loadMs:1,outputTokens:5});
    assert.deepEqual((await generate({prompt_eval_count:Number.MAX_SAFE_INTEGER})).metrics,{promptTokens:Number.MAX_SAFE_INTEGER});
  });
  await t.test('normalización no muta entrada y conserva corte',async()=>{
    const fields=Object.freeze({total_duration:1000000,done_reason:'length'});
    const output=await generate(fields);assert.equal(output.truncated,true);assert.equal(output.reply,'Texto sintético');assert.equal(fields.total_duration,1000000);
  });
});
