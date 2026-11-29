const test=require('node:test');
const assert=require('node:assert/strict');
const {watchGmail}=require('../src/gmail-defender.cjs');
const {createDefenderMail}=require('../src/defender-mail.cjs');
test('Gmail consulta la bandeja, limita la descarga al prefijo y evita repetir el mismo ID',async()=>{
 const urls=[];
 let available=true;
 const raw=Buffer.from('From: prueba@example.invalid\r\nSubject: [CORTANA PRUEBA] Uno\r\n\r\nIngresa tu contraseña.').toString('base64url');
 const watcher=watchGmail({available:()=>available,request:async resource=>{
  urls.push(resource);
  if(resource.startsWith('messages?'))return {messages:[{id:'prueba'},{id:'privado'},{id:'grande'}]};
  if(resource.includes('format=raw'))return {raw};
  const item=resource.split('/')[1].split('?')[0];
  return {labelIds:['INBOX'],sizeEstimate:item==='grande'?999999:128,internalDate:'1700000000000',
   payload:{headers:[{name:'Subject',value:item==='privado'?'Mensaje personal':'[CORTANA PRUEBA] Uno'}]}};
 }},createDefenderMail(),{now:()=>1700000001000});
 await watcher.poll();
 await watcher.poll();
 assert.equal(urls.filter(url=>url.includes('format=raw')).length,1);
 assert.match(urls[0],/labelIds=INBOX/);
 assert.deepEqual(watcher.status().items.map(item=>item.verdict),['sospechoso','omitido por tamaño']);
 available=false;
 await watcher.poll();
 assert.equal(watcher.status().state,'sin autorización');
 assert.deepEqual(watcher.status().items,[]);
});
test('Gmail conserva la última consulta exitosa y se recupera de un fallo temporal',async()=>{
 let failed=false,now=1000,requests=0;
 const reader=watchGmail({available:()=>true,request:async()=>{
  requests++;
  if(failed)throw Error('Fallo sintético');
  return {messages:[]};
 }},()=>assert.fail('No hay mensajes para analizar'),{now:()=>now});
 await Promise.all([reader.poll(),reader.poll()]);
 assert.equal(requests,1);
 assert.equal(reader.status().checkedAt,1000);
 now=2000;failed=true;
 await reader.poll();
 assert.equal(reader.status().state,'error de conexión o autorización');
 assert.equal(reader.status().checkedAt,1000);
 now=3000;failed=false;
 await reader.poll();
 assert.equal(reader.status().state,'consultado');
 assert.equal(reader.status().checkedAt,3000);
});
