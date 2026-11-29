const assert = require('node:assert/strict');
globalThis.fetch = () => {throw new Error('Red prohibida');};
const {normalizeOllamaMetrics:normalize} = require('../../../src/providers/ollama-metrics.cjs');
const {createOllamaProvider} = require('../../../src/providers/ollama.cjs');
const fixture = Object.freeze({total_duration:3e9,load_duration:5e8,prompt_eval_duration:5e8,eval_duration:2e9,prompt_eval_count:10,eval_count:40,credential:'NO COPIAR',message:{content:' Sintético '}});
assert.deepEqual(normalize(fixture), {totalMs:3000,loadMs:500,promptEvalMs:500,evalMs:2000,promptTokens:10,outputTokens:40,tokensPerSecond:20});
for (const value of [undefined,null,{},[],true,'1']) assert.equal(normalize(value),undefined);
for (const value of ['1',true,NaN,Infinity,-1,null]) {
  assert.equal(normalize({total_duration:value,eval_count:value}),undefined);
}
for (const value of [1.5,Number.MAX_SAFE_INTEGER+1]) assert.equal(normalize({eval_count:value}),undefined);
assert.deepEqual(normalize({eval_duration:0,eval_count:0}),{evalMs:0,outputTokens:0});
assert.deepEqual(normalize({eval_duration:1e9,eval_count:0}),{evalMs:1000,outputTokens:0,tokensPerSecond:0});
assert.deepEqual(normalize({eval_duration:Number.MIN_VALUE,eval_count:1}),{evalMs:0,outputTokens:1});
async function main() {
  const signal = new AbortController().signal;
  const messages = [{role:'user',content:'Sintético'}];
  const make = data => createOllamaProvider({fetcher:async (_,init) => {
    assert.equal(init.signal,signal);
    assert.deepEqual(JSON.parse(init.body),{model:'qwen3:4b-instruct',messages,stream:false,think:false,keep_alive:'5m',options:{num_ctx:8192,num_predict:700,temperature:0.4}});
    return {ok:true,json:async () => data};
  }});
  assert.deepEqual(await make(fixture).generate({messages,signal}),{reply:'Sintético',truncated:false,metrics:normalize(fixture)});
  for (const extra of [{},{eval_count:'inválido',total_duration:NaN}]) {
    assert.deepEqual(await make({message:{content:'OK'},...extra}).generate({messages,signal}),{reply:'OK',truncated:false});
  }
  for (const extra of [{done_reason:'length'},{eval_count:700}]) assert.equal((await make({message:{content:'Parcial'},...extra}).generate({messages,signal})).truncated,true);
  await assert.rejects(make({message:{content:' '}}).generate({messages,signal}),{message:'El modelo no devolvió texto. Intenta una pregunta más breve.'});
  const failed=createOllamaProvider({fetcher:async()=>({ok:false})});
  await assert.rejects(failed.generate({messages,signal}),{message:'No se pudo consultar el modelo. Comprueba que Ollama está activo y el modelo descargado.'});
  const timeout=new DOMException('Sintético','TimeoutError');
  const rejected=createOllamaProvider({fetcher:async()=>{throw timeout;}});
  await assert.rejects(rejected.generate({messages,signal}),error=>error===timeout);
  console.log('MOD-02: normalización y proveedor sintéticos aprobados, sin red. Node '+process.version);
}
main().catch(error=>{console.error(error);process.exitCode=1;});
