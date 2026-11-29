const {normalizeOllamaMetrics} = require('./ollama-metrics.cjs');
const LIMITS = Object.freeze({line:65536,body:1048576,text:65536,idleMs:60000});
function failure(code, message) { return Object.assign(new Error(message), {code}); }
const protocol = () => failure('PROTOCOL_ERROR','El modelo devolvió un flujo inválido.');
const limit = () => failure('OUTPUT_LIMIT','La respuesta del modelo excedió el límite permitido.');

// Pull-based: at most one transport chunk plus one bounded line is retained.
async function* readFrames(reader, signal, abortTransport) {
  let total=0, lineBytes=0, line='';
  let decoder=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true});
  const decode = (bytes, stream) => {
    try { return decoder.decode(bytes,{stream}); } catch { throw protocol(); }
  };
  const parse = text => {
    if(!text.trim()) return undefined;
    let frame; try { frame=JSON.parse(text); } catch { throw protocol(); }
    if(!frame || typeof frame!=='object' || Array.isArray(frame)) throw protocol();
    return frame;
  };
  while(true) {
    signal.throwIfAborted();
    let timer, onAbort;
    const interrupted=new Promise((_,reject)=> {
      onAbort=()=>reject(signal.reason);
      signal.addEventListener('abort',onAbort,{once:true});
      timer=setTimeout(()=> {
        const error=new DOMException('El modelo dejó de enviar datos.','TimeoutError');
        abortTransport(error); reject(error);
      },LIMITS.idleMs);
    });
    let result;
    try { result=await Promise.race([reader.read(),interrupted]); }
    finally { clearTimeout(timer); signal.removeEventListener('abort',onAbort); }
    signal.throwIfAborted();
    if(result.done) {
      line+=decode(undefined,false);
      const frame=parse(line);
      if(frame) yield frame;
      return;
    }
    const bytes=result.value;
    if(!(bytes instanceof Uint8Array)) throw protocol();
    total+=bytes.byteLength;
    if(total>LIMITS.body) throw limit();
    let start=0;
    for(let i=0;i<=bytes.length;i++) {
      if(i<bytes.length && bytes[i]!==10) continue;
      const segment=bytes.subarray(start,i);
      lineBytes+=segment.byteLength;
      if(lineBytes>LIMITS.line) throw limit();
      line+=decode(segment,true);
      if(i<bytes.length) {
        line+=decode(undefined,false);
        const frame=parse(line);
        line=''; lineBytes=0;
        decoder=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true});
        if(frame) { signal.throwIfAborted(); yield frame; }
      }
      start=i+1;
    }
  }
}

async function* generateOllamaStream({fetcher,ollama,model,messages,signal}) {
  signal?.throwIfAborted();
  const controller=new AbortController();
  const forward=()=>controller.abort(signal.reason);
  signal?.addEventListener('abort',forward,{once:true});
  let reader, response;
  try {
    response=await fetcher(ollama+'/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},signal:controller.signal,body:JSON.stringify({model,messages,stream:true,think:false,keep_alive:'5m',options:{num_ctx:8192,num_predict:700,temperature:0.4}})});
    controller.signal.throwIfAborted();
    if(!response.ok) throw failure('MODEL_UNAVAILABLE','No se pudo consultar el modelo. Comprueba que Ollama está activo y el modelo descargado.');
    if(!response.body || typeof response.body.getReader!=='function') throw protocol();
    reader=response.body.getReader();
    let final, textBytes=0, nonblank=false;
    for await(const frame of readFrames(reader,controller.signal,reason=>controller.abort(reason))) {
      if(final) throw protocol();
      if(Object.hasOwn(frame,'error')) throw failure('MODEL_ERROR','El modelo no pudo completar la respuesta.');
      if(Object.hasOwn(frame,'done') && typeof frame.done!=='boolean') throw protocol();
      if(Object.hasOwn(frame,'done_reason') && typeof frame.done_reason!=='string') throw protocol();
      if(Object.hasOwn(frame,'message')) {
        if(!frame.message || typeof frame.message!=='object' || Array.isArray(frame.message)) throw protocol();
        if(Object.hasOwn(frame.message,'content')) {
          const text=frame.message.content;
          if(typeof text!=='string') throw protocol();
          textBytes+=Buffer.byteLength(text,'utf8');
          if(textBytes>LIMITS.text) throw limit();
          if(text.length) {
            nonblank ||= /\S/u.test(text);
            controller.signal.throwIfAborted();
            yield {type:'delta',text};
          }
        }
      }
      if(frame.done===true) final=frame;
    }
    controller.signal.throwIfAborted();
    if(!final) throw protocol();
    if(!nonblank) throw failure('MODEL_ERROR','El modelo no devolvió texto. Intenta una pregunta más breve.');
    const metrics=normalizeOllamaMetrics(final);
    yield {type:'done',truncated:final.done_reason==='length' || final.eval_count>=700,...(metrics?{metrics}:{})};
  } catch(error) {
    if(controller.signal.aborted) throw controller.signal.reason;
    if(['MODEL_UNAVAILABLE','MODEL_ERROR','PROTOCOL_ERROR','OUTPUT_LIMIT'].includes(error?.code)) throw error;
    if(error?.name==='TimeoutError' || error?.name==='AbortError') throw error;
    throw failure('MODEL_ERROR','El modelo no pudo completar la respuesta.');
  } finally {
    signal?.removeEventListener('abort',forward);
    controller.abort();
    // Observe cancellation failure without blocking cleanup on an uncooperative source.
    try {
      const cancellation=reader ? reader.cancel() : response?.body?.cancel?.();
      Promise.resolve(cancellation).catch(()=>{});
    } catch {}
    try { reader?.releaseLock(); } catch {}
  }
}
module.exports={generateOllamaStream};
