// Comprobación de entrega con transporte sintético. Las pruebas oficiales pertenecen a Calidad.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../../..');
const modulePath = path.join(root, 'src/providers/ollama.cjs');
let calls = 0;
globalThis.fetch = () => { calls++; throw new Error('Red prohibida en esta comprobación'); };
const {createOllamaProvider} = require(modulePath);
assert.equal(calls, 0);
const app = fs.readFileSync(path.join(root, 'src/app.cjs'), 'utf8');
const provisional = app.slice(app.indexOf('function createOllamaProvider('), app.indexOf('function createApp(')).trim();
const extracted = fs.readFileSync(modulePath, 'utf8').split('module.exports=')[0].trim();
assert.equal(extracted, provisional, 'La fábrica debe ser literalmente equivalente antes de integración');
async function main() {
  const messages = Object.freeze([Object.freeze({role:'user',content:'Caso sintético'})]);
  const signal = new AbortController().signal;
  let request;
  const provider = createOllamaProvider({fetcher:async (url, init) => {
    request = {url, init};
    return {ok:true,json:async () => ({message:{content:' Hola. '}})};
  }});
  assert.deepEqual(await provider.generate({messages,signal}), {reply:'Hola.',truncated:false});
  assert.equal(request.url, 'http://127.0.0.1:11434/api/chat');
  assert.equal(request.init.signal, signal);
  assert.equal(request.init.method, 'POST');
  assert.deepEqual(request.init.headers, {'Content-Type':'application/json'});
  assert.deepEqual(JSON.parse(request.init.body), {model:'qwen3:4b-instruct',messages,stream:false,think:false,keep_alive:'5m',options:{num_ctx:8192,num_predict:700,temperature:0.4}});
  for (const data of [{done_reason:'length'}, {eval_count:700}]) {
    const p = createOllamaProvider({fetcher:async () => ({ok:true,json:async () => ({message:{content:'Parcial'},...data})})});
    assert.equal((await p.generate({messages,signal})).truncated, true);
  }
  for (const data of [{}, {message:{content:' '}}, {message:{content:42}}]) {
    const p = createOllamaProvider({fetcher:async () => ({ok:true,json:async () => data})});
    await assert.rejects(p.generate({messages,signal}), {message:'El modelo no devolvió texto. Intenta una pregunta más breve.'});
  }
  const failed = createOllamaProvider({fetcher:async () => ({ok:false})});
  await assert.rejects(failed.generate({messages,signal}), {message:'No se pudo consultar el modelo. Comprueba que Ollama está activo y el modelo descargado.'});
  const timeout = new DOMException('Plazo sintético', 'TimeoutError');
  const aborted = AbortSignal.abort(timeout);
  const p = createOllamaProvider({fetcher:async (_, {signal}) => signal.throwIfAborted()});
  await assert.rejects(p.generate({messages,signal:aborted}), error => error === timeout);
  const configured = createOllamaProvider({ollama:'http://synthetic.invalid',model:'fixture',fetcher:async (url, init) => {
    assert.equal(url,'http://synthetic.invalid/api/chat');
    assert.equal(JSON.parse(init.body).model,'fixture');
    return {ok:true,json:async () => ({message:{content:'OK'}})};
  }});
  await configured.generate({messages,signal});
  assert.equal(calls, 0);
  console.log('MOD-01: equivalencia literal, importación y casos sintéticos aprobados; sin red. Node '+process.version);
}
main().catch(error => {console.error(error);process.exitCode=1;});
