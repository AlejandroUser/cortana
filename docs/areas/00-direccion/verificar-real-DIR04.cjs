const assert=require('node:assert/strict');
const {createApp}=require('../../../src/app.cjs');
(async()=>{
  let sentCorrected=false;
  const app=createApp({database:':memory:',fetcher:async(url,options)=>{
    if(url.endsWith('/api/chat')){
      const text=JSON.parse(options.body).messages[0].content;
      sentCorrected=text.includes('ENSAYO-DIR04 practica resistencias')&&!text.includes('ENSAYO-DIR04 practica motores');
    }
    return fetch(url,options);
  }});
  await new Promise(resolve=>app.server.listen(0,'127.0.0.1',resolve));
  try{
    const base='http://127.0.0.1:'+app.server.address().port;
    const html=await(await fetch(base)).text();
    const token=html.match(/name="cortana-token" content="([a-f0-9]+)"/)[1];
    async function api(route,method,body){
      const r=await fetch(base+route,{method,headers:{'Content-Type':'application/json','X-Cortana-Token':token},body:JSON.stringify(body)});
      assert.ok(r.ok,'HTTP '+r.status);return r.json();
    }
    const {item}=await api('/api/memories','POST',{content:'ENSAYO-DIR04 practica motores'});
    const corrected=await api('/api/memories/'+item.id,'PATCH',{content:'ENSAYO-DIR04 practica resistencias'});
    const result=await api('/api/chat','POST',{message:'ENSAYO-DIR04: ¿qué practico? Después calcula el voltaje con 2 A y 3 ohmios. Responde en dos frases.'});
    assert.equal(sentCorrected,true);
    assert.match(result.reply,/resistencias/i);assert.match(result.reply, /6\s*(?:V|voltios)/i);assert.equal(result.truncated,false);
    const forgotten=await api('/api/memories/'+corrected.item.id,'DELETE',{});
    assert.equal(forgotten.count,1);assert.equal(app.memory.list().length,0);
    console.log(JSON.stringify({real:true,model:'qwen3:4b-instruct',correctedContext:true,correctedRecall:true,arithmetic:true,truncated:result.truncated,elapsedSeconds:result.elapsedSeconds,forgotten:true,personalDatabaseUsed:false}));
  }finally{await new Promise(resolve=>app.server.close(resolve));}
})().catch(e=>{console.error('Verificación real fallida: '+e.name);process.exitCode=1;});
