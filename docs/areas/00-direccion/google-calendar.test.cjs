const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{randomUUID}=require('node:crypto');
const {GoogleCalendar}=require('../../../src/google-calendar.cjs'),{SCOPE}=require('../../../src/google-oauth.cjs');
function fixture(fetcher){const base=path.resolve(__dirname,'../../../.local/google-tests'),dir=path.join(base,randomUUID());fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,'tokens.dpapi'),JSON.stringify({access_token:'synthetic',scope:SCOPE,expires_at:Date.now()+3600000}));return {g:new GoogleCalendar(dir,{fetcher,codec:async x=>Buffer.from(x)}),dir,close(){if(!dir.startsWith(base+path.sep))throw Error('Fuera del fixture');fs.rmSync(dir,{recursive:true});}};}
const response=(data,code=200)=>({ok:code<400,status:code,json:async()=>data});
test('una autorización revocada pide reconexión sin exponer la respuesta de Google',async()=>{
 const f=fixture(async()=>response({error:'invalid_grant',error_description:'Detalle privado'},400));
 try{
  fs.writeFileSync(path.join(f.dir,'client.json'),JSON.stringify({installed:{client_id:'fixture.apps.googleusercontent.com',client_secret:'fixture'}}));
  fs.writeFileSync(path.join(f.dir,'tokens.dpapi'),JSON.stringify({expires_at:0,refresh_token:'synthetic',scope:SCOPE}));
  await assert.rejects(f.g.access(),{status:503,message:'Google Calendar perdió la autorización. Vuelve a conectarlo desde el PC.'});
 }finally{f.close();}
});
test('Renovación concurrente conserva refresh token y realiza un solo canje',async()=>{let calls=0;const f=fixture(async(url,o)=>{calls++;assert.equal(url,'https://oauth2.googleapis.com/token');assert.equal(o.body.get('grant_type'),'refresh_token');return response({access_token:'new-synthetic',token_type:'Bearer',expires_in:3600,scope:SCOPE});});try{fs.writeFileSync(path.join(f.dir,'client.json'),JSON.stringify({installed:{client_id:'fixture.apps.googleusercontent.com',client_secret:'fixture'}}));fs.writeFileSync(path.join(f.dir,'tokens.dpapi'),JSON.stringify({access_token:'expired',expires_at:0,refresh_token:'synthetic-refresh',scope:SCOPE}));assert.deepEqual(await Promise.all([f.g.access(),f.g.access()]),['new-synthetic','new-synthetic']);assert.equal(calls,1);assert.equal(JSON.parse(fs.readFileSync(path.join(f.dir,'tokens.dpapi'),'utf8')).refresh_token,'synthetic-refresh');}finally{f.close();}});
test('Calendario se crea una vez y repetición solo verifica ID guardado',async()=>{const calls=[],f=fixture(async(url,o)=>{calls.push({url,o});return response({id:'synthetic@example.invalid',summary:'Cortana'});});try{assert.equal((await f.g.ensureCalendar()).created,true);assert.equal((await f.g.ensureCalendar()).created,false);assert.equal(calls.filter(c=>c.o.method==='POST').length,1);assert.equal(JSON.parse(calls[0].o.body).timeZone,'America/Bogota');assert.equal(f.g.status().calendarReady,true);}finally{f.close();}});
test('Creación incierta bloquea repetición para no duplicar',async()=>{let calls=0;const f=fixture(async()=>{calls++;throw Error('Fixture');});try{await assert.rejects(f.g.ensureCalendar());await assert.rejects(f.g.ensureCalendar(),/sin confirmar/);assert.equal(calls,1);assert.equal(f.g.status().creationUncertain,true);}finally{f.close();}});
test('Enviar/actualizar usa ID estable, no incluye temario y confirma aviso solicitado',async()=>{const calls=[],item={id:randomUUID(),title:'Actividad ficticia',whenUtc:'2030-01-01T15:00:00.000Z',state:'open',notify:true,syllabus:'NO COMPARTIR'};const f=fixture(async(url,o)=>{calls.push({url,o});if(o.method==='POST')return response({},409);if(o.method==='GET')return response({extendedProperties:{private:{cortanaActivity:item.id}}});return response({});});try{fs.writeFileSync(f.g.stateFile,JSON.stringify({status:'ready',id:'synthetic'}));assert.equal((await f.g.send(item)).reminderRequested,true);assert.deepEqual(calls.map(c=>c.o.method),['POST','GET','PUT']);const body=JSON.parse(calls[2].o.body);assert.match(body.id,/^[0-9a-v]+$/);assert.ok(!calls[2].o.body.includes('NO COMPARTIR'));assert.equal(body.reminders.overrides[0].minutes,0);await assert.rejects(f.g.send({...item,state:'done'}));}finally{f.close();}});
test('No sobrescribe evento remoto ajeno y no expone errores del proveedor',async()=>{const item={id:randomUUID(),title:'Fixture',state:'open',notify:false,whenUtc:'2030-01-01T15:00:00Z'};let puts=0;const f=fixture(async(url,o)=>{if(o.method==='POST')return response({},409);if(o.method==='PUT')puts++;return response({});});try{fs.writeFileSync(f.g.stateFile,JSON.stringify({status:'ready',id:'synthetic'}));await assert.rejects(f.g.send(item),/Conflicto/);assert.equal(puts,0);}finally{f.close();}});

test('una sesión de estudio conserva su duración sin compartir el recurso', async()=>{
 const calls=[];
 const item={id:randomUUID(),title:'Sesión ficticia',state:'open',notify:true,whenUtc:'2090-01-01T15:00:00Z',
  studySession:{minutes:25,resource:'https://example.org/private'}};
 const f=fixture(async(url,options)=>{calls.push(JSON.parse(options.body));return response({});});
 try{
  fs.writeFileSync(f.g.stateFile,JSON.stringify({status:'ready',id:'synthetic'}));
  assert.equal((await f.g.send(item)).durationMinutes,25);
  assert.equal(calls[0].end.dateTime,'2090-01-01T15:25:00.000Z');
  assert.ok(!JSON.stringify(calls[0]).includes(item.studySession.resource));
  const {CortanaCalendar}=require('../../../public/calendar.js');
  const target=new URL(CortanaCalendar.calendarDraft(item));
  assert.equal(target.searchParams.get('dates'),'20900101T150000Z/20900101T152500Z');
  assert.ok(!target.href.includes('example.org'));
 }finally{f.close();}
});


test('Calendar comparte solamente el enlace normalizado de una sesión',async()=>{
 const notebook='https://notebooklm.google.com/notebook/aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';
 const item={id:randomUUID(),title:'Circuitos',whenUtc:'2030-01-01T15:00:00Z',state:'open',notify:true,
  syllabus:'TEMARIO PRIVADO',studySession:{minutes:120,notebookUrl:notebook+'?secret=1',resumeNote:'NOTA PRIVADA'}};
 let payload;
 const f=fixture(async(_url,o)=>{payload=JSON.parse(o.body);return response({});});
 try{
  fs.writeFileSync(f.g.stateFile,JSON.stringify({status:'ready',id:'synthetic'}));
  await f.g.send(item);
  assert.ok(payload.description.includes(notebook));
  assert.ok(!/secret|PRIVAD/.test(JSON.stringify(payload)));
 }finally{f.close();}
});
