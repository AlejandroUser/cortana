const {test}=require('node:test'),assert=require('node:assert/strict'),http=require('node:http');
const {createGateway}=require('../src/mobile-gateway.cjs');
async function fixture(t, server, deviceFile){let hits=0,clock=1000;const upstream=server??http.createServer((req,res)=>{hits++;if(req.url==='/'){res.setHeader('Content-Type','text/html');return res.end('<head></head><body>PRIVATE_TOKEN</body>');}res.setHeader('Content-Type','application/json');res.end(JSON.stringify({host:req.headers.host,origin:req.headers.origin,identity:req.headers['tailscale-user-login'],token:req.headers['x-cortana-token']}));});await new Promise(r=>upstream.listen(0,'127.0.0.1',r));const port=upstream.address().port;
 const gateway=createGateway({hostname:'pc.example.ts.net',login:'test@example.invalid',code:'a'.repeat(32),upstream:'http://127.0.0.1:'+port,now:()=>clock,sessionMs:60000,deviceFile});await new Promise(r=>gateway.listen(0,'127.0.0.1',r));t.after(()=>Promise.all([gateway,upstream].map(server=>new Promise(resolve=>{server.close(resolve);server.closeAllConnections();}))));
 const headers={host:'pc.example.ts.net','x-forwarded-proto':'https','tailscale-user-login':'test@example.invalid'};
 const request=(route='/',options={})=>new Promise((resolve,reject)=>{const q=http.request({hostname:'127.0.0.1',port:gateway.address().port,path:route,method:options.method||'GET',headers:{...headers,...options.headers}},r=>{const chunks=[];r.on('data',c=>chunks.push(c));r.on('end',()=>resolve(new Response(Buffer.concat(chunks),{status:r.statusCode,headers:r.headers})));});q.on('error',reject);q.end(options.body);});
 async function login(){const r=await request('/mobile/login',{method:'POST',headers:{origin:'https://pc.example.ts.net'},body:'code='+'a'.repeat(32)});assert.equal(r.status,303);assert.match(r.headers.get('set-cookie'),/Secure; HttpOnly; SameSite=Strict/);return r.headers.get('set-cookie').split(';')[0];}
 return {request,login,hits:()=>hits,advance:n=>clock+=n,port};
}
test('La app instalable conserva la vinculación en otra instancia y el cierre la revoca',async t=>{
 const fs=require('node:fs'),path=require('node:path');
 const dir=fs.mkdtempSync(path.join(__dirname,'../.local/mobile-test-'));
 const file=path.join(dir,'devices.sqlite');
 const a=await fixture(t,undefined,file);
 assert.equal((await (await a.request('/mobile.webmanifest')).json()).display,'standalone');
 assert.equal((await a.request('/mobile-icon.svg')).status,200);
 const cookie=await a.login(),headers={cookie};
 const b=await fixture(t,undefined,file);
 assert.equal((await b.request('/api/test',{headers})).status,200);
 assert.equal((await b.request('/mobile/logout',{method:'POST',headers:{cookie,origin:'https://pc.example.ts.net'}})).status,200);
 const c=await fixture(t,undefined,file);
 assert.equal((await c.request('/api/test',{headers})).status,401);
 t.after(()=>{fs.unlinkSync(file);fs.rmdirSync(dir);});
});
test('Entrada móvil bloquea identidad, host, transporte y recursos privados sin sesión',async t=>{const f=await fixture(t);for(const headers of [{'tailscale-user-login':'other'},{host:'wrong.ts.net'},{'x-forwarded-proto':'http'},{origin:'https://evil.invalid'}])assert.equal((await f.request('/',{headers})).status,403);const page=await(await f.request()).text();assert.match(page,/Código de acceso/);assert.doesNotMatch(page,/PRIVATE_TOKEN/);assert.equal((await f.request('/api/health')).status,401);assert.equal((await f.request('/app.js')).status,401);assert.equal(f.hits(),0);});
test('Sesión móvil autoriza proxy, conserva token local, bloquea CSRF y se revoca',async t=>{const f=await fixture(t),cookie=await f.login();const html=await(await f.request('/',{headers:{cookie}})).text();assert.match(html,/PRIVATE_TOKEN/);assert.match(html,/mobile.js/);assert.equal((await f.request('/api/test',{method:'POST',headers:{cookie}})).status,403);const r=await f.request('/api/test',{method:'POST',headers:{cookie,origin:'https://pc.example.ts.net','x-cortana-token':'synthetic'},body:'{}'});assert.deepEqual(await r.json(),{host:'127.0.0.1:'+f.port,origin:'http://127.0.0.1:'+f.port,token:'synthetic'});assert.equal((await f.request('/mobile/logout',{method:'POST',headers:{cookie,origin:'https://pc.example.ts.net'}})).status,200);assert.equal((await f.request('/api/test',{headers:{cookie}})).status,401);assert.equal((await f.request('/mobile/login',{method:'POST',headers:{origin:'https://pc.example.ts.net'},body:'code='+'a'.repeat(32)})).status,403);});
test('Código y sesión expiran; intentos fallidos se limitan',async t=>{const f=await fixture(t),cookie=await f.login();f.advance(60001);assert.equal((await f.request('/api/test',{headers:{cookie}})).status,401);const g=await fixture(t);for(let i=0;i<5;i++)assert.equal((await g.request('/mobile/login',{method:'POST',headers:{origin:'https://pc.example.ts.net'},body:'code=wrong'})).status,403);assert.equal((await g.request('/mobile/login',{method:'POST',headers:{origin:'https://pc.example.ts.net'},body:'code=wrong'})).status,429);const h=await fixture(t);h.advance(600001);assert.equal((await h.request('/mobile/login',{method:'POST',headers:{origin:'https://pc.example.ts.net'},body:'code='+'a'.repeat(32)})).status,403);});
test('Formulario conserva Origin propio sin admitir null ni origen ajeno',async t=>{const f=await fixture(t);assert.equal((await f.request()).headers.get('referrer-policy'),'same-origin');for(const origin of ['null','https://evil.invalid'])assert.equal((await f.request('/mobile/login',{method:'POST',headers:{origin},body:'code='+'a'.repeat(32)})).status,403);await f.login();});

test('los reintentos móviles crean un solo trabajo en cada ruta real', async t => {
 const { randomUUID } = require('node:crypto');
 const { createApp } = require('../src/app.cjs');
 const { createLabManager } = require('../docs/areas/00-direccion/laboratorio/herramienta.cjs');
 let executed = 0;
 const execute = async ({ id }) => { executed++; return { jobId: id }; };
 const lab = createLabManager({ execute });
 const blue = createLabManager({ execute });
 const { server } = createApp({
  database: ':memory:',
  enableSecurityLab: true,
  securityLabManager: lab,
  enableBlueLab: true,
  blueManager: blue,
  provider: { async generate() { assert.fail('La prueba no requiere un modelo'); } }
 });
 const f = await fixture(t, server);
 const cookie = await f.login();
 const page = await (await f.request('/', { headers: { cookie } })).text();
 const token = page.match(/name="cortana-token" content="([a-f0-9]+)"/)[1];
 const headers = {
  cookie, origin: 'https://pc.example.ts.net',
  'X-Cortana-Token': token, 'Content-Type': 'application/json'
 };
 const key = randomUUID();
 for (const [route, manager] of [['/api/lab/jobs', lab], ['/api/blue/jobs', blue]]) {
  const send = idempotencyKey => f.request(route, {
   method: 'POST', headers: { ...headers, 'Idempotency-Key': idempotencyKey }, body: '{}'
  });
  assert.equal((await send('clave-invalida')).status, 400);
  const replies = await Promise.all([send(key), send(key.toUpperCase())]);
  for (const reply of replies) assert.equal(reply.status, 202);
  const [{ job: first }, { job: retry }] = await Promise.all(replies.map(reply => reply.json()));
  assert.equal(first.id, retry.id);
  assert.equal((await manager.wait(first.id)).status, 'completed');
  assert.deepEqual(manager.list().map(job => job.id), [first.id]);
 }
 assert.equal(executed, 2);
});
test('Defender real exige token y sesión móvil vigente',async t=>{
 const {createApp}=require('../src/app.cjs');
 const makeApp=()=>createApp({database:':memory:',provider:{generate(){assert.fail('No se debe invocar un modelo');}}}).server;
 const f=await fixture(t,makeApp());
 const cookie=await f.login();
 const page=await (await f.request('/?view=defender',{headers:{cookie}})).text();
 const token=page.match(/name="cortana-token" content="([a-f0-9]+)"/)[1];
 const routes=['/api/defender/gmail','/api/defender/radar','/api/defender/status','/api/defender/scan'];
 for(const route of routes){
  assert.equal((await f.request(route)).status,401);
  assert.equal((await f.request(route,{headers:{cookie,'X-Cortana-Token':'incorrecto'}})).status,403);
 }
 assert.equal((await f.request(routes[0],{headers:{cookie,'X-Cortana-Token':token}})).status,200);
 const email=Buffer.from('From: laboratorio@example.invalid\r\nSubject: Normal\r\n\r\nReunión confirmada.').toString('base64');
 const body=JSON.stringify({eml:email});
 const headers={cookie,'X-Cortana-Token':token,'Content-Type':'application/json'};
 const upload=origin=>f.request('/api/defender/mail',{method:'POST',headers:{...headers,origin},body});
 assert.equal((await upload('https://otro.invalid')).status,403);
 assert.equal((await (await upload('https://pc.example.ts.net')).json()).repeated,false);
 assert.equal((await (await upload('https://pc.example.ts.net')).json()).repeated,true);
 const direct='http://127.0.0.1:'+f.port;
 assert.equal((await fetch(direct+routes[0])).status,403);
 assert.equal((await fetch(direct+routes[0],{headers:{'X-Cortana-Token':token}})).status,200);
 const restarted=await fixture(t,makeApp());
 assert.equal((await fetch('http://127.0.0.1:'+restarted.port+routes[0],{headers:{'X-Cortana-Token':token}})).status,403);
 f.advance(60001);
 assert.equal((await upload('https://pc.example.ts.net')).status,401);
});

test('Ojos móvil conserva una consulta confirmada al caducar la sesión y protege su historial', async t => {
 const {createApp}=require('../src/app.cjs');
 let sends=0;
 const {server}=createApp({database:':memory:',eyesOptions:{
  realNotebook:{title:'Laboratorio',url:'https://notebook.google.com/notebook/aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee'},
  runNotebook:async()=>{sends++;return {state:'completado',answer:'Resultado de prueba',citations:[]};}
 }});
 const mobile=await fixture(t,server);
 const cookie=await mobile.login();
 const page=await (await mobile.request('/',{headers:{cookie}})).text();
 const token=page.match(/name="cortana-token" content="([a-f0-9]+)"/)[1];
 const headers={cookie,origin:'https://pc.example.ts.net','X-Cortana-Token':token,'Content-Type':'application/json'};
 const post=(route,body)=>mobile.request('/api/eyes/'+route,{method:'POST',headers,body:JSON.stringify(body)});
 const list='/api/eyes/operations';
 const {id}=await (await post('prepare',{question:'Consulta ficticia',mode:'google'})).json();
 assert.ok(id);
 assert.deepEqual((await (await mobile.request(list,{headers})).json()).items,[]);
 const results=await Promise.all([post('execute',{id}),post('execute',{id})]);
 for(const result of results)assert.equal(result.status,200);
 assert.equal(sends,1);
 const detail=list+'/'+id;
 assert.equal((await (await mobile.request(detail,{headers})).json()).result.answer,'Resultado de prueba');
 assert.equal((await mobile.request(detail,{headers:{cookie}})).status,403);
 mobile.advance(60001);
 assert.equal((await mobile.request(list,{headers})).status,401);
 assert.equal((await mobile.request(detail,{headers})).status,401);
});
