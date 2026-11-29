const {test}=require('node:test');
const assert=require('node:assert/strict');
const http=require('node:http');
const {createApp}=require('../src/app.cjs');
const {createGateway}=require('../src/mobile-gateway.cjs');

async function fixture(t, adapter){
 const {server}=createApp({database:':memory:',pcEyes:adapter,provider:{generate(){assert.fail('No se requiere modelo');}},fetcher:async()=>assert.fail('No se requiere red')});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 t.after(()=>new Promise(r=>{server.closeAllConnections();server.close(r);}));
 const base='http://127.0.0.1:'+server.address().port;
 const token=(await(await fetch(base)).text()).match(/name="cortana-token" content="([a-f0-9]+)"/)[1];
 const request=(route,method='GET',body,headers={})=>fetch(base+route,{method,headers:{'x-cortana-token':token,'content-type':'application/json',...headers},...(body===undefined?{}:{body:JSON.stringify(body)})});
 return {server,base,token,request};
}
function fake(){
 const calls=[];let stale=false;
 const window={id:'opaque-1',title:'Prueba - Bloc de notas',app:'notepad',active:false};
 return {calls,stale(){stale=true;},async list(){calls.push('list');return {ok:true,windows:[window]};},async observe({id}){calls.push(['observe',id]);return stale?{ok:false,code:'target_changed'}:{ok:true,window,controls:[{type:'edit',enabled:true,focused:false,secret:'no exponer'}]};},async focus({id}){calls.push(['focus',id]);return stale?{ok:false,code:'target_changed'}:{ok:true,window:{...window,active:true}};}};
}
const windows='/api/pc-eyes/windows',observe='/api/pc-eyes/observe',focus='/api/pc-eyes/focus';
test('HTTP: lectura y observación no enfocan; solo se exponen datos previstos',async t=>{
 const pc=fake(),f=await fixture(t,pc);
 assert.deepEqual(await(await f.request(windows)).json(),{windows:[{id:'opaque-1',title:'Prueba - Bloc de notas'}]});
 assert.deepEqual(await(await f.request(observe,'POST',{id:'opaque-1'})).json(),{title:'Prueba - Bloc de notas',focused:false,controls:[{role:'edit'}]});
 assert.deepEqual(pc.calls,['list',['observe','opaque-1']]);
 assert.equal((await f.request(focus,'POST',{id:'opaque-1'})).status,200);
 assert.deepEqual(pc.calls.at(-1),['focus','opaque-1']);
});
test('HTTP: token, métodos, entradas y selección obsoleta',async t=>{
 const pc=fake(),f=await fixture(t,pc);
 assert.equal((await fetch(f.base+windows)).status,403);
 assert.equal((await f.request(observe,'POST',{id:'opaque-1'},{'x-cortana-token':'incorrecto'})).status,403);
 for(const [route,method] of [[windows,'POST'],[observe,'GET'],[focus,'GET']]) assert.equal((await f.request(route,method)).status,405);
 for(const body of [{},{id:''},{id:'x'.repeat(161)},{id:'opaque-1',extra:true}]) assert.equal((await f.request(observe,'POST',body)).status,400);
 assert.deepEqual(pc.calls,[]);
 pc.stale();
 for(const route of [observe,focus]){const r=await f.request(route,'POST',{id:'opaque-1'});assert.equal(r.status,409);assert.equal((await r.json()).code,'target_changed');}
});
test('HTTP: sesión no disponible devuelve 503',async t=>{
 const f=await fixture(t,undefined);assert.equal((await f.request(windows)).status,503);
 const pc=fake();pc.observe=async()=>({ok:false,code:'pc_locked'});const g=await fixture(t,pc);
 assert.equal((await g.request(observe,'POST',{id:'opaque-1'})).status,503);
});
test('Pasarela móvil exige sesión, token y origen para la acción',async t=>{
 const pc=fake(),f=await fixture(t,pc);let clock=1000;
 const gateway=createGateway({hostname:'pc.example.ts.net',login:'test@example.invalid',code:'a'.repeat(32),upstream:f.base,now:()=>clock,sessionMs:60000});
 await new Promise(r=>gateway.listen(0,'127.0.0.1',r));
 t.after(()=>new Promise(r=>{gateway.closeAllConnections();gateway.close(r);}));
 const request=(route,method='GET',body,headers={})=>new Promise((resolve,reject)=>{
  const q=http.request({hostname:'127.0.0.1',port:gateway.address().port,path:route,method,headers:{host:'pc.example.ts.net','x-forwarded-proto':'https','tailscale-user-login':'test@example.invalid',...headers}},r=>{const chunks=[];r.on('data',c=>chunks.push(c));r.on('end',()=>resolve(new Response(Buffer.concat(chunks),{status:r.statusCode,headers:r.headers})));});q.on('error',reject);q.end(body);
 });
 assert.equal((await request(windows)).status,401);
 const login=await request('/mobile/login','POST','code='+'a'.repeat(32),{origin:'https://pc.example.ts.net'});assert.equal(login.status,303);
 const cookie=login.headers.get('set-cookie').split(';')[0],headers={cookie,origin:'https://pc.example.ts.net','x-cortana-token':f.token,'content-type':'application/json'};
 assert.equal((await request(windows,'GET',undefined,{cookie})).status,403);
 assert.equal((await request(windows,'GET',undefined,headers)).status,200);
 assert.equal((await request(observe,'POST',JSON.stringify({id:'opaque-1'}),{...headers,origin:'https://otro.invalid'})).status,403);
 assert.equal((await request(observe,'POST',JSON.stringify({id:'opaque-1'}),headers)).status,200);
 assert.deepEqual(pc.calls,['list',['observe','opaque-1']]);
 clock+=60001;assert.equal((await request(focus,'POST',JSON.stringify({id:'opaque-1'}),headers)).status,401);
 assert.deepEqual(pc.calls,['list',['observe','opaque-1']]);
});
