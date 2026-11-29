const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {openNotebookLibrary,scope}=require('../src/notebook-library.cjs');
const sources=[1,2,3,4].map(n=>({id:'paper'+n,title:'Trabajo '+n,authors:['Autora'],year:2020,url:'https://doi.org/10.1000/paper'+n}));
const resource='notebooks/aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';

test('contrato HTTP de Ojos y Cuadernos conserva autenticación, límites y borradores',async t=>{
 const {createApp}=require('../src/app.cjs');
 let discoveries=0;
 const {server}=createApp({database:':memory:',notebookOptions:{
  discover:async()=>{discoveries++;return sources;}
 }});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 t.after(()=>new Promise(resolve=>{server.close(resolve);server.closeAllConnections();}));
 const base='http://127.0.0.1:'+server.address().port;
 const html=await (await fetch(base)).text();
 const token=/name="cortana-token" content="([^"]+)"/.exec(html)[1];
 const jsonHeaders={'X-Cortana-Token':token,'Content-Type':'application/json'};
 const send=async(route,body,options={})=>fetch(base+route,{method:body===undefined?'GET':'POST',headers:jsonHeaders,body,...options});
 assert.equal((await fetch(base+'/api/notebooks')).status,403);
 assert.equal((await send('/api/eyes/prepare','{}',{headers:{'X-Cortana-Token':token}})).status,415);
 assert.equal((await send('/api/notebooks/prepare','x'.repeat(20001))).status,413);
 assert.equal((await send('/api/notebooks/prepare','{')).status,400);
 assert.equal((await send('/api/notebooks','{}')).status,404);
 assert.equal((await send('/api/notebooks/unknown')).status,404);
 assert.equal((await send('/api/notebooks/unknown','{}')).status,405);
 assert.equal((await send('/api/eyes/prepare',JSON.stringify({question:'',mode:'demo'}))).status,400);
 assert.ok(Array.isArray((await (await send('/api/eyes')).json()).targets));
 const created=await send('/api/notebooks/prepare',JSON.stringify({topic:'Filtros RC',title:'Cuaderno de prueba'}));
 assert.equal(created.status,200);
 const draft=await created.json();
 const catalog=await (await send('/api/notebooks')).json();
 assert.deepEqual(catalog.drafts,[draft]);
 assert.equal(discoveries,1);
});

test('confirma tres fuentes, conserva estados y no duplica el cuaderno tras reiniciar',async()=>{
 const base=path.resolve(__dirname,'../.local');fs.mkdirSync(base,{recursive:true});
 const folder=fs.mkdtempSync(path.join(base,'cuadernos-fixture-'));
 const file=path.join(folder,'library.sqlite');
 let creates=0,imports=0,library;
 const options={discover:async()=>sources,google:{available:()=>true,authorized:async()=>({
  createNotebook:async title=>{creates++;return {name:resource,displayName:title};},
  createSource:async(name,source)=>{imports++;assert.equal(name,resource);return {name:name+'/sources/'+source.id,state:'PROCESSING'};},
  source:async name=>({name,state:'READY'})
 })}};
 try{
  library=openNotebookLibrary(file,options);
  const old=library.register({title:'Electrónica',url:'https://notebook.google.com/notebook/01234567-0123-0123-0123-0123456789ab'});
  const draft=await library.prepare({topic:'Hábitos',title:'Disciplina'});
  assert.equal(creates,0);
  library.close();library=null;
  library=openNotebookLibrary(file,options);
  assert.deepEqual(library.listDrafts(),[draft]);
  await assert.rejects(library.commit({id:draft.id,selected:['paper1','paper1','paper3']}),/exactamente tres/);
  const selection=['paper1','paper2','paper3'];
  const created=await library.commit({id:draft.id,selected:selection});
  assert.equal(created.state,'creado');assert.equal(imports,3);
  assert.deepEqual(library.listDrafts(),[]);
  assert.equal(library.list().length,2);
  assert.ok(library.list().some(item=>item.id===old.id));
  library.close();library=null;
  library=openNotebookLibrary(file,options);
  assert.equal((await library.commit({id:draft.id,selected:selection})).notebook.id,created.notebook.id);
  const again=await library.prepare({topic:'Hábitos',title:' disciplina '});
  assert.equal((await library.commit({id:again.id,selected:selection})).id,created.id);
  assert.equal(creates,1);assert.equal(imports,3);
  assert.ok((await library.refresh(draft.id)).sources.every(item=>item.state==='READY'));
 }finally{
  library?.close();
  assert.ok(folder.startsWith(base+path.sep));fs.rmSync(folder,{recursive:true});
 }
});

test('una respuesta perdida al crear no se intenta otra vez',async()=>{
 let writes=0;
 const library=openNotebookLibrary(':memory:',{discover:async()=>sources,google:{available:()=>true,authorized:async()=>({
  createNotebook:async()=>{writes++;throw Error('red');}
 })}});
 try{
  const draft=await library.prepare({topic:'Prueba',title:'Cuaderno'});
  const candidate={id:draft.id,selected:['paper1','paper2','paper3']};
  assert.equal((await library.commit(candidate)).state,'creación sin confirmar');
  assert.equal((await library.commit(candidate)).state,'creación sin confirmar');
  assert.equal(writes,1);
 }finally{library.close();}
});

test('el canje de tokens comprueba el permiso exclusivo de Notebook',async()=>{
 const {tokenRequest,beginAuthorization}=require('../src/google-oauth.cjs');
 const fake=async()=>Response.json({access_token:'ficticio',token_type:'Bearer',expires_in:60,scope});
 assert.equal((await tokenRequest({},fake,scope)).scope,scope);
 await assert.rejects(tokenRequest({},fake),/permiso distinto/);
 const auth=await beginAuthorization({id:'ficticio.apps.googleusercontent.com',secret:'ficticio'},{scope});
 try{assert.equal(new URL(auth.url).searchParams.get('scope'),scope);}
 finally{auth.cancel();await auth.done.catch(()=>{});}
});

test('actualiza destinos y conserva los que Google no pudo verificar',async()=>{
 const ids=['aaaaaaaa','bbbbbbbb','cccccccc'].map(prefix=>prefix+'-bbbb-cccc-dddd-eeeeeeeeeeee');
 const library=openNotebookLibrary(':memory:',{google:{available:()=>true,authorized:async()=>({
  findNotebook:async name=>{
   if(name.endsWith(ids[0]))return {name};
   if(name.endsWith(ids[1]))return null;
   throw Error('Permiso insuficiente');
  }
 })}});
 try{
  for(const id of ids)library.register({title:id,url:'https://notebook.google.com/notebook/'+id});
  assert.deepEqual(await library.sync(),{checked:3,removed:1,unverified:1});
  assert.deepEqual(library.list().map(item=>item.id),[ids[0],ids[2]]);
  assert.equal(library.unlink(ids[2]).removed,1);
  assert.equal(library.unlink(ids[2]).removed,0);
 }finally{library.close();}
});
