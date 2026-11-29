// Protocolo experimental v1. Sin persistencia, reconexión ni fallback tras fallo.
async function readProgressive(response,{requestId,session,allowSaved=false,allowOrchestration=false},onDelta,obsolete=()=>false,onInvalidated=()=>{}) {
  const fail=()=>Error('No se pudo confirmar la respuesta progresiva.');
  if(!response.ok||!/^application\/x-ndjson(?:;|$)/i.test(response.headers.get('content-type')||'')||!response.body)throw fail();
  const reader=response.body.getReader(),encoder=new TextEncoder();
  let line=[],bodyBytes=0,text='',textBytes=0,next=0,started=false,terminal=null,ended=false;
  const codes=new Set(['MODEL_UNAVAILABLE','MODEL_ERROR','TIMEOUT','PROTOCOL_ERROR','OUTPUT_LIMIT','CONTEXT_CHANGED']);
  function accept(bytes){
    const decoder=new TextDecoder('utf-8',{fatal:true});
    const raw=decoder.decode(new Uint8Array(bytes),{stream:true})+decoder.decode();
    if(!raw.trim())return;
    const e=JSON.parse(raw);
    if(!e||e.v!==1||e.requestId!==requestId||e.session!==session||e.seq!==next||!Number.isSafeInteger(e.seq)||terminal)throw fail();
    next++;
    if(!started){if(e.type!=='start'||e.seq!==0||e.mode!=='native')throw fail();started=true;return;}
    if(e.type==='delta'){
      if(typeof e.text!=='string'||!e.text.length)throw fail();
      textBytes+=encoder.encode(e.text).length;if(textBytes>65536)throw fail();
      text+=e.text;if(!obsolete())onDelta(e.text,text);return;
    }
    if(e.type==='complete'){
      // La API existente confirma saved con el ID del recuerdo.
      const saved=e.saved===true||(typeof e.saved==='string'&&e.saved.length>0);
      if(e.saved!==undefined&&e.saved!==false&&!saved)throw fail();
      if(typeof e.reply!=='string'||!e.reply.trim()||encoder.encode(e.reply).length>65536||typeof e.truncated!=='boolean'||typeof e.contextCommitted!=='boolean'||!Array.isArray(e.sources)||!e.sources.every(s=>s&&typeof s.scope==='string')||!Number.isFinite(e.elapsedSeconds)||e.elapsedSeconds<0)throw fail();
      if(saved){if(!allowSaved||text.length||e.contextCommitted||e.sources.length||e.truncated)throw fail();}
      else if(e.orchestration){
        if(!allowOrchestration||text.length||e.contextCommitted||e.sources.length||e.truncated)throw fail();
      }else if(!e.contextCommitted||e.reply!==text.trim())throw fail();
    }else if(e.type==='error'||e.type==='invalidated'){
      if(!codes.has(e.code)||typeof e.message!=='string'||(e.type==='invalidated'&&e.code!=='CONTEXT_CHANGED'))throw fail();
    }else throw fail();
    terminal=e;
    if(e.type==='invalidated'&&!obsolete())onInvalidated();
  }
  try{
    while(true){
      if(obsolete())return null;
      let timer;
      const result=await Promise.race([reader.read(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(fail()),60000);})]).finally(()=>clearTimeout(timer));
      if(obsolete())return null;
      if(result.done){ended=true;break;}
      bodyBytes+=result.value.byteLength;if(bodyBytes>1048576)throw fail();
      for(const byte of result.value){
        if(byte===10){accept(line);line=[];}
        else{line.push(byte);if(line.length>65536)throw fail();}
      }
    }
    if(line.length)accept(line);
    if(!terminal)throw fail();
    return terminal;
  }catch{throw fail();}
  finally{if(!ended)await reader.cancel().catch(()=>{});reader.releaseLock();}
}
async function progressiveChat(message,session,onDelta,obsolete,onInvalidated,academic){
  const requestId=crypto.randomUUID(),controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),180000);
  try{
    const response=await fetch('/api/chat/stream',{method:'POST',signal:controller.signal,headers:{'X-Cortana-Token':token,'Content-Type':'application/json'},body:JSON.stringify({message,session,requestId,...(academic?{academic}:{})})});
    return await readProgressive(response,{requestId,session,allowSaved:/^recuerda\s*:\s*([\s\S]+)$/i.test(message),allowOrchestration:/^\/especialista(?:\s|$)/i.test(message)},onDelta,obsolete,onInvalidated);
  }finally{clearTimeout(timer);controller.abort();}
}
