const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
// Ambos destinos se prueban por separado: nunca sustituir uno silenciosamente por otro.
const targets = [['DIR-01', require('../src/app.cjs').createOllamaProvider]];
const external = path.join(__dirname, '../src/providers/ollama.cjs');
if (fs.existsSync(external)) targets.push(['MOD-01', require(external).createOllamaProvider]);
else test('MOD-01: módulo externo pendiente', {skip:'src/providers/ollama.cjs aún no existe'}, () => {});

for (const [name, factory] of targets) {
  test(`${name}: éxito, opciones, mensajes intactos y señal`, async () => {
    const messages = Object.freeze([Object.freeze({role:'user',content:'Pregunta sintética'})]);
    const signal = new AbortController().signal;
    let calls = 0;
    const provider = factory({ollama:'http://motor.invalid:1234',model:'modelo-sintetico',fetcher:async (url, options) => {
      calls++;
      assert.equal(url,'http://motor.invalid:1234/api/chat');
      assert.equal(options.method,'POST');
      assert.deepEqual(options.headers,{'Content-Type':'application/json'});
      assert.equal(options.signal,signal);
      assert.deepEqual(JSON.parse(options.body),{model:'modelo-sintetico',messages,stream:false,think:false,keep_alive:'5m',options:{num_ctx:8192,num_predict:700,temperature:0.4}});
      return {ok:true,json:async()=>({message:{content:'  Respuesta sintética  '},done_reason:'stop',eval_count:12})};
    }});
    assert.equal(calls,0,'la fábrica no consulta transporte');
    const result=await provider.generate({messages,signal});
    assert.deepEqual({reply:result.reply,truncated:result.truncated},{reply:'Respuesta sintética',truncated:false});
    assert.ok(Object.keys(result).every(key=>['reply','truncated','metrics'].includes(key)));
    assert.equal(calls,1);
    assert.deepEqual(messages,[{role:'user',content:'Pregunta sintética'}]);
  });
  for (const [label, data, truncated] of [
    ['motivo',{done_reason:'length',eval_count:1},true],
    ['contador límite',{done_reason:'stop',eval_count:700},true],
    ['contador superior',{eval_count:701},true],
    ['debajo del límite',{done_reason:'stop',eval_count:699},false]
  ]) test(`${name}: corte por ${label}`,async()=>{
    const provider=factory({fetcher:async()=>({ok:true,json:async()=>({message:{content:'Texto'},...data})})});
    assert.equal((await provider.generate({messages:[]})).truncated,truncated);
  });
  for (const [label,data] of [['vacía',{message:{content:'  '}}],['sin mensaje',{}],['contenido no textual',{message:{content:7}}]]) {
    test(`${name}: rechaza respuesta ${label}`,async()=>{
      const provider=factory({fetcher:async()=>({ok:true,json:async()=>data})});
      await assert.rejects(provider.generate({messages:[]}),{message:'El modelo no devolvió texto. Intenta una pregunta más breve.'});
    });
  }
  test(`${name}: HTTP fallido no se convierte en éxito`,async()=>{
    const provider=factory({fetcher:async()=>({ok:false,json:async()=>assert.fail('no leer cuerpo de error')})});
    await assert.rejects(provider.generate({messages:[]}),{message:'No se pudo consultar el modelo. Comprueba que Ollama está activo y el modelo descargado.'});
  });
  test(`${name}: JSON malformado preserva el rechazo`,async()=>{
    const error=new SyntaxError('JSON sintético inválido');
    const provider=factory({fetcher:async()=>({ok:true,json:async()=>{throw error;}})});
    await assert.rejects(provider.generate({messages:[]}),e=>e===error);
  });
  test(`${name}: timeout y cancelación llegan al transporte y conservan identidad`,async()=>{
    for(const error of [new DOMException('Plazo sintético','TimeoutError'),new DOMException('Cancelación sintética','AbortError')]) {
      const controller=new AbortController();
      let started;
      const ready=new Promise(resolve=>started=resolve);
      const provider=factory({fetcher:async(url,{signal})=>{
        assert.equal(signal,controller.signal);started();
        return new Promise((resolve,reject)=>signal.addEventListener('abort',()=>reject(signal.reason),{once:true}));
      }});
      const result=provider.generate({messages:[],signal:controller.signal});
      const rejection=assert.rejects(result,e=>e===error);
      await ready;controller.abort(error);await rejection;
    }
  });
}
