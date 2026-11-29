const {test}=require('node:test'),assert=require('node:assert/strict'),{randomUUID}=require('node:crypto'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {Agenda,toUtc,draftFromMessage}=require('../../../src/agenda.cjs');
const input={title:'Examen ficticio',whenLocal:'2030-01-02T10:00',kind:'exam',notify:true,syllabus:'Resistencias',availability:'30 minutos diarios'};
test('Borrador Google conserva fecha UTC, codifica título y excluye temario',()=>{const {CortanaCalendar}=require('../../../public/calendar.js');const url=new URL(CortanaCalendar.calendarDraft({...input,title:'Actividad & examen? #1',whenUtc:'2030-01-02T15:00:00.000Z',syllabus:'NO COMPARTIR'}));assert.equal(url.origin,'https://calendar.google.com');assert.equal(url.searchParams.get('text'),'Actividad & examen? #1');assert.equal(url.searchParams.get('dates'),'20300102T150000Z/20300102T153000Z');assert.equal(url.searchParams.get('stz'),'America/Bogota');assert.ok(!url.href.includes('NO+COMPARTIR'));assert.throws(()=>CortanaCalendar.calendarDraft({whenUtc:'inválida'}));});
test('Interfaz prepara borrador sin enviar datos y permite corregir fecha rechazada',async()=>{
 const vm=require('node:vm'),nodes=[];
 class Node{constructor(tag){this.tag=tag;this.children=[];this.value='';nodes.push(this);}append(...n){this.children.push(...n);}replaceChildren(...n){this.children=n;}setAttribute(){}focus(){}scrollIntoView(){}reset(){for(const n of nodes){if(n.tag==='input'||n.tag==='textarea')n.value='';}}}
 const root=new Node('section'),requests=[];const context={window:{},document:{querySelector:s=>s==='#agenda-panel'?root:{content:'token'},createElement:t=>new Node(t),createTextNode:t=>({textContent:t}),addEventListener(){}},setInterval(){},crypto:{randomUUID},Date,JSON,Error,Object,confirm:()=>true,fetch:async(url,options)=>{requests.push({url,options});return {ok:options.method==='GET',status:options.method==='GET'?200:400,json:async()=>options.method==='GET'?{items:[]}:{error:'Fecha inválida'}};}};
 vm.runInNewContext(fs.readFileSync(path.resolve(__dirname,'../../../public/agenda.js'),'utf8'),context);const panel=context.window.AgendaPanel;panel.setAvailable(true);await new Promise(r=>setImmediate(r));panel.useDraft(draftFromMessage('guarda actividad mañana'));assert.equal(requests.filter(r=>r.options.method==='POST').length,0);const form=nodes.find(n=>n.tag==='form');nodes.find(n=>n.id==='agenda-whenLocal').value='fecha inválida';await form.onsubmit({preventDefault(){}});nodes.find(n=>n.id==='agenda-whenLocal').value=input.whenLocal;await form.onsubmit({preventDefault(){}});assert.equal(requests.filter(r=>r.options.method==='POST').length,2);
});
test('Fechas reales y conversión Bogotá',()=>{assert.equal(toUtc('2030-01-02T23:00'),'2030-01-03T04:00:00.000Z');for(const s of ['2030-02-30T10:00','2030-13-01T10:00','2030-01-01T25:00','mañana'])assert.throws(()=>toUtc(s));});
test('Agenda retira actividades ordinarias al cambiar el día en Bogotá',()=>{
 let now=Date.parse('2030-01-02T23:00:00Z');
 const agenda=new Agenda(':memory:',()=>now);
 try{
  const daily={...input,kind:'activity',whenLocal:'2030-01-02T22:00'};
  const key=randomUUID(),item=agenda.save(daily,key);
  const done=agenda.save({...daily,title:'Actividad completada'},randomUUID());
  agenda.complete(done.id);
  const exam=agenda.save({...daily,kind:'exam'},randomUUID());
  const study=agenda.save({...daily,title:'Sesión de estudio'},randomUUID(),{minutes:30});
  const tomorrow=agenda.save({...daily,whenLocal:'2030-01-03T08:00'},randomUUID());
  now=Date.parse('2030-01-03T04:59:59Z');
  assert.equal(agenda.list().length,5);
  now+=1000;
  assert.deepEqual(new Set(agenda.list().map(entry=>entry.id)),new Set([exam.id,study.id,tomorrow.id]));
  assert.equal(agenda.claimNotice(item.id),false);
  assert.equal(agenda.save(daily,key).id,item.id);
 }finally{agenda.close();}
});
test('Persistencia, idempotencia tras vencimiento, conflicto, edición y aviso único',()=>{const dir=fs.mkdtempSync(path.join(os.tmpdir(),'cortana-agenda-')),file=path.join(dir,'agenda.sqlite');let now=Date.parse('2030-01-01');let a=new Agenda(file,()=>now);try{const key=randomUUID(),item=a.save(input,key);a.close();a=new Agenda(file,()=>now);assert.equal(a.list().length,1);now=Date.parse('2030-01-03');assert.equal(a.save(input,key).id,item.id);assert.throws(()=>a.save({...input,title:'Otro'},key),{status:409});assert.equal(a.claimNotice(item.id),true);assert.equal(a.claimNotice(item.id),false);assert.throws(()=>a.update(item.id,input));a.update(item.id,{...input,whenLocal:'2030-01-04T10:00'});assert.equal(a.get(item.id).noticeRequestedAt,null);a.complete(item.id);assert.equal(a.claimNotice(item.id),false);assert.throws(()=>a.update(item.id,input));a.remove(item.id);assert.equal(a.list().length,0);}finally{a.close();fs.rmSync(dir,{recursive:true});}});
test('Momento pasado sin aviso y encargo con datos explícitos',()=>{const a=new Agenda(':memory:',()=>Date.parse('2029-01-01'));try{assert.throws(()=>a.save({...input,whenLocal:'2020-01-01T10:00'},randomUUID()));a.save({...input,whenLocal:'2020-01-01T10:00',notify:false},randomUUID());const e=a.save(input,randomUUID());assert.match(a.brief(e.id),/30 minutos diarios/);assert.match(a.brief(e.id),/Resistencias/);assert.throws(()=>a.save({...input,command:'x'},randomUUID()));}finally{a.close();}});
test('Lenguaje natural crea borrador sin adivinar fecha relativa',()=>{assert.equal(draftFromMessage('recuerda: llamar mañana').whenLocal,'');assert.equal(draftFromMessage('guarda temario para examen 2030-01-02 9:00').whenLocal,'2030-01-02T09:00');assert.equal(draftFromMessage('recuerda: dato sintético'),null);});
test('API autenticada, borrador sin modelo ni guardado y memoria heredada',async()=>{let calls=0;const {createApp}=require('../../../src/app.cjs');const {server,memory}=createApp({database:':memory:',enableAgenda:true,agendaFile:':memory:',provider:{generate(){calls++;throw Error('No debe usarse');}}});await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;try{const html=await(await fetch(base)).text(),token=html.match(/name="cortana-token" content="([a-f0-9]+)"/)[1];const req=(route,method='GET',body,extra={})=>fetch(base+route,{method,headers:{'X-Cortana-Token':token,'Content-Type':'application/json',...extra},...(body===undefined?{}:{body:JSON.stringify(body)})});assert.equal((await fetch(base+'/api/agenda')).status,403);assert.equal((await req('/api/agenda','GET',undefined,{Origin:'https://invalid.test'})).status,403);const draft=await(await req('/api/chat','POST',{message:'recuerda: llamar mañana'})).json();assert.equal(draft.agendaDraft.whenLocal,'');assert.equal(memory.list().length,0);assert.equal((await(await req('/api/agenda')).json()).items.length,0);await req('/api/chat','POST',{message:'recuerda: dato sintético'});assert.equal(memory.list().length,1);const saved=await(await req('/api/agenda','POST',{...input,requestKey:randomUUID()})).json();assert.ok(saved.item.id);assert.match((await(await req('/api/agenda/'+saved.item.id+'/brief')).json()).prompt,/Resistencias/);assert.equal((await req('/api/agenda/'+saved.item.id,'DELETE',{})).status,200);assert.equal(calls,0);}finally{await new Promise(r=>server.close(r));}});

test('plan de IA: vista previa, guardado seleccionado, rollback y repetición sin duplicados', async t => {
 const {createApp}=require('../../../src/app.cjs');
 let calls=0;
 const {server}=createApp({database:':memory:',enableAgenda:true,agendaFile:':memory:',
  fetcher:async()=>{calls++;throw Error('Sin red externa');},
  provider:{generate(){calls++;throw Error('Sin modelo');}}});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 t.after(()=>new Promise(resolve=>server.close(resolve)));
 const base='http://127.0.0.1:'+server.address().port;
 const html=await(await fetch(base)).text();
 const token=html.match(/name="cortana-token" content="([a-f0-9]+)"/)[1];
 const headers={'X-Cortana-Token':token,'Content-Type':'application/json'};
 const send=(status,route,body)=>fetch(base+'/api/agenda'+route,{
  method:body?'POST':'GET',headers,...(body?{body:JSON.stringify(body)}:{})
 }).then(async response=>{assert.equal(response.status,status);return response.json();});
 const session={topic:'Regresión lineal',resource:'https://example.org/regresion?a=1',minutes:25,
  exercise:'Identifica la variable objetivo.',evidence:'Anota la variable y un ejemplo.'};
 const input={title:'IA · semana ficticia',sessions:[session,{...session,topic:'Clasificación'}]};
 const {plan}=await send(200,'/plan/preview',input);
 assert.equal(plan.sessions[0].resource,session.resource);
 assert.equal(plan.sessions[0].whenLocal,'');
 assert.equal((await send(200,'')).items.length,0);
 await send(400,'/plan/save',{plan,selected:[0]});
 plan.sessions[0].whenLocal='2090-01-02T10:00';
 plan.sessions[1].whenLocal='2000-01-02T10:00';
 await send(400,'/plan/save',{plan,selected:[0,1]});
 assert.equal((await send(200,'')).items.length,0);
 const first=(await send(200,'/plan/save',{plan,selected:[0]})).items[0];
 const repeat=(await send(200,'/plan/save',{plan,selected:[0]})).items[0];
 assert.equal(first.id,repeat.id);
 assert.match(first.syllabus,/https:\/\/example\.org\/regresion\?a=1/);
 assert.match(first.syllabus,/Duración: 25 min/);
 plan.sessions[0].whenLocal='2090-01-02T11:00';
 await send(409,'/plan/save',{plan,selected:[0]});
 assert.equal((await send(200,'')).items.length,1);
 assert.equal(calls,0);
});

test('importador de plan: rechazo de Markdown inválido, mensajes de error y bloqueo de guardado', async () => {
 const vm = require('node:vm'), nodes = [];
 class Node {
  constructor(tag) { this.tag = tag; this.children = []; this.value = ''; nodes.push(this); }
  append(...n) { this.children.push(...n); }
  replaceChildren(...n) { this.children = n; }
  setAttribute(name, value) { this[name] = value; }
  focus() {}
  scrollIntoView() {}
  reset() { for (const n of nodes) { if (n.tag === 'input' || n.tag === 'textarea') n.value = ''; } }
 }
 const root = new Node('section'), requests = [];
 const context = {
  window: {},
  document: {
   querySelector: s => s === '#agenda-panel' ? root : { content: 'token' },
   createElement: t => new Node(t),
   createTextNode: t => ({ textContent: t }),
   addEventListener() {}
  },
  setInterval() {},
  crypto: { randomUUID },
  Date, JSON, Error, Object,
  confirm: () => true,
  fetch: async (url, options) => {
   requests.push({ url, options });
   return { ok: true, status: 200, json: async () => ({}) };
  }
 };
 vm.runInNewContext(fs.readFileSync(path.resolve(__dirname, '../../../public/agenda.js'), 'utf8'), context);
 const importer = nodes.find(n => n.tag === 'details' && n.children.some(c => c.id === 'agenda-study-json'));
 assert.ok(importer, 'Debe existir el importador de planes');
 const planText = importer.children.find(node => node.id === 'agenda-study-json');
 const reviewButton = importer.children.find(node => node.tag === 'button' && node.textContent === 'Revisar plan');
 const planStatus = importer.children.find(node => node.role === 'status');
 const planReview = importer.children.find(node => node.tag === 'div');
 const validPlan = [
  '# IA · semana ficticia',
  '## Sesión de prueba',
  '- Recurso: https://example.org/ejemplo',
  '- Duración: 120 min',
  '- Ejercicio: Valida una sesión ficticia.',
  '- Evidencia: Un ejemplo válido y uno rechazado.'
 ];

 // Caso A: línea «Duración: un rato». Debe aparecer un mensaje que explique cómo escribir minutos.
 planText.value = validPlan.map(l => l.startsWith('- Duración:') ? '- Duración: un rato' : l).join('\n');
 await reviewButton.onclick();
 assert.match(planStatus.textContent, /minutos/i);
 assert.equal(planReview.children.length, 0);
 assert.equal(nodes.some(n => n.tag === 'button' && n.textContent === 'Guardar sesiones seleccionadas'), false);
 assert.equal(requests.filter(r => r.url.includes('/api/agenda/plan/save')).length, 0);

 // Caso B: repetir etiqueta «Recurso» en la misma sesión. Error de línea no entendida.
 const planB = [...validPlan];
 planB.splice(3, 0, '- Recurso: https://example.org/otro');
 planText.value = planB.join('\n');
 await reviewButton.onclick();
 assert.match(planStatus.textContent, /no se entendió/i);
 assert.match(planStatus.textContent, /Recurso/i);
 assert.equal(planReview.children.length, 0);
 assert.equal(nodes.some(n => n.tag === 'button' && n.textContent === 'Guardar sesiones seleccionadas'), false);
 assert.equal(requests.filter(r => r.url.includes('/api/agenda/plan/save')).length, 0);
});


test('bloque de estudio abre el cuaderno exacto sin compartir la nota ni duplicar aviso',()=>{
 const {CortanaCalendar}=require('../../../public/calendar.js');
 let now=Date.parse('2030-01-01');
 const agenda=new Agenda(':memory:',()=>now);
 try{
  const key=randomUUID();
  const {id}=agenda.save(input,key,{topic:'Circuitos',minutes:120});
  now=Date.parse('2030-01-03');
  assert.equal(agenda.claimNotice(id),true);
  const notebook='https://notebooklm.google.com/notebook/aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';
  assert.throws(()=>agenda.update(id,{...input,notebookUrl:'https://notebooklm.google.com.ejemplo.invalid/notebook/aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee'}));
  const updated=agenda.update(id,{...input,notebookUrl:notebook+'?tracking=1#fragmento',resumeNote:'SIGUIENTE PASO PRIVADO'});
  assert.equal(updated.studySession.notebookUrl,notebook);
  assert.equal(updated.studySession.resumeNote,'SIGUIENTE PASO PRIVADO');
  assert.equal(agenda.claimNotice(id),false);
  assert.equal(agenda.save(input,key,{topic:'Circuitos',minutes:120}).studySession.resumeNote,'SIGUIENTE PASO PRIVADO');
  const details=new URL(CortanaCalendar.calendarDraft(updated)).searchParams.get('details');
  assert.ok(details.includes(notebook));
  assert.ok(!details.includes('PRIVADO'));
  assert.equal(agenda.update(id,{...input,notebookUrl:'',resumeNote:''}).studySession.notebookUrl,'');
 }finally{agenda.close();}
});
