const $=s=>document.querySelector(s);
const token=$('meta[name="cortana-token"]').content;
let session=crypto.randomUUID();
let busy=false;
let streamingAvailable=false;
let circuitToolsAvailable=false;
function circuitHelp(available){
  circuitToolsAvailable=available===true;
  const help=$('#circuit-help');if(!help)return;help.hidden=!circuitToolsAvailable;
  for(const [id,text]of [['#circuit-series','/circuito serie V=5 R=100,150'],['#circuit-parallel','/circuito paralelo V=12 R=100,200']]){
    const button=$(id);if(!button)continue;button.disabled=busy||!circuitToolsAvailable;
    button.onclick=()=>{
      if(busy||!circuitToolsAvailable)return;
      const editor=$('#question');if(!editor)return;
      if(editor.value.length){announce('Conserva o retira tu borrador antes de copiar el ejemplo.');editor.focus();return;}
      editor.value=text;editor.focus();announce('Ejemplo copiado al editor. Revísalo antes de pulsar Enviar.');
    };
  }
}
let labAvailable=false,labInitialized=false,labPosting=false,labReading=false,labTimer=null,labVersion=0;
let labPendingKey=null,labIdempotencyAvailable=false;
function labStartButton(){
  const button=$('#lab-start');if(!button)return;
  button.disabled=!labAvailable||!labIdempotencyAvailable||labPosting;
  button.textContent=labPendingKey?'Confirmar/reintentar el mismo encargo':'Iniciar trabajo sintético';
}
const labCards=new Map(),labCancelling=new Set();
let labPage=1,labTotalPages=1,labTotal=0,labFilter='active',labView=0,labReadAgain=false;
const labActions=new Set(),labErrors=new Map();
function labPagination(){
  $('#lab-page').textContent=`Página ${labPage} de ${labTotalPages} · ${labTotal} trabajos · 20 por página. Máximo 2 en ejecución y 100 no archivados.`;
  $('#lab-prev').disabled=!labAvailable||labPage<=1;$('#lab-next').disabled=!labAvailable||labPage>=labTotalPages;
}
function labChangeView(filter,page){
  if(!labAvailable)return;labFilter=filter;labPage=page;++labView;
  $('#lab-jobs').replaceChildren();labCards.clear();labPagination();
  labStatus('Cargando vista…');if(labReading)labReadAgain=true;else labRefresh();
}
const labStates={running:'En ejecución',cancelling:'Cancelación en curso',completed:'Completado',cancelled:'Cancelado',failed:'Falló',timed_out:'Tiempo agotado'};
const labTerminal=status=>['completed','cancelled','failed','timed_out'].includes(status);
function labStatus(text){$('#lab-status').textContent=text;}
function labSummary(parent,result){
  parent.replaceChildren();
  const add=(tag,text,target=parent)=>{const node=document.createElement(tag);node.textContent=text;target.append(node);return node;};
  if(!result||!Array.isArray(result.results)){add('p','No hay un resumen verificable disponible.');return;}
  for(const variant of result.results){
    const names={antes:'Versión inicial',despues:'Versión corregida',initial:'Versión inicial',original:'Versión inicial',vulnerable:'Versión inicial',before:'Versión inicial',fixed:'Versión corregida',corrected:'Versión corregida',after:'Versión corregida'};
    add('h4',names[variant.variant]||'Variante: '+String(variant.variant||'no indicada'));
    const runs=Array.isArray(variant.runs)?variant.runs:[];
    const findings=runs.flatMap(r=>Array.isArray(r.reportedFindings)?r.reportedFindings:[]);
    const valid=runs.length>0&&runs.every(r=>r.executionKnownSuccessful===true);
    add('p',`${findings.length} hallazgos reportados${valid?'':' · ejecución sin éxito confirmado'}.`);
    if(!valid)add('p','Un informe vacío o incompleto no demuestra ausencia de problemas.');
    for(const finding of findings){
      const item=add('div','');
      add('p',`Regla: ${finding.ruleId||'sin regla'} · Nivel: ${finding.level||'no indicado'}`,item);
      add('p','Evidencia: '+(typeof finding.evidence==='string'?finding.evidence:JSON.stringify(finding.evidence??'No disponible')),item);
    }
  }
  add('p','Cero hallazgos no garantiza seguridad. Este ensayo se limita a los proyectos ficticios del laboratorio.');
  const details=add('details','');add('summary','Detalles técnicos',details);
  const raw=add('pre',JSON.stringify(result,null,2),details);raw.style.whiteSpace='pre-wrap';raw.style.overflowWrap='anywhere';
}
function labShow(job){
  if(!job||typeof job.id!=='string'||!Object.hasOwn(labStates,job.status))throw Error('Estado de laboratorio inválido.');
  let card=labCards.get(job.id);
  if(card&&((labTerminal(card.status)&&card.status!==job.status)||(card.status==='cancelling'&&job.status==='running')))return;
  if(!card){
    const element=document.createElement('article');element.className='memory';
    const title=document.createElement('h3');title.textContent='Trabajo '+job.id;
    const state=document.createElement('p'),output=document.createElement('div'),error=document.createElement('p');error.className='error';output.style.overflowWrap='anywhere';
    const cancel=document.createElement('button');cancel.type='button';cancel.textContent='Solicitar cancelación';
    const read=document.createElement('button');read.type='button';read.textContent='Consultar por ID';
    const archive=document.createElement('button');archive.type='button';archive.onclick=()=>labArchive(job.id);
    const download=document.createElement('button');download.type='button';download.textContent='Exportar resumen JSON';download.onclick=()=>labExport(job.id);
    cancel.onclick=()=>labCancel(job.id);read.onclick=()=>labReadJob(job.id);
    element.append(title,state,cancel,read,archive,download,error,output);$('#lab-jobs').append(element);
    card={element,state,output,cancel,read,archive,download,error,status:null};labCards.set(job.id,card);
  }
  if(card.status!==job.status){card.state.textContent=labStates[job.status]+(job.finishedAt?' · '+job.finishedAt:'');card.status=job.status;}
  card.cancel.disabled=!labAvailable||labTerminal(job.status)||job.status==='cancelling'||labCancelling.has(job.id);
  card.read.disabled=!labAvailable;
  card.archived=job.archived===true;card.archive.textContent=card.archived?'Restaurar':'Archivar';
  card.archive.hidden=card.download.hidden=!labTerminal(job.status);
  card.archive.disabled=card.download.disabled=!labAvailable||labActions.has(job.id);
  card.error.textContent=labErrors.get(job.id)||'';
  const content=JSON.stringify([job.status,job.result,job.error]);
  if(card.content!==content){card.content=content;if(job.status==='completed')labSummary(card.output,job.result);else card.output.textContent=job.error||'';}
}
function labSchedule(){clearTimeout(labTimer);labTimer=null;if(labAvailable)labTimer=setTimeout(()=>labRefresh(),2000);}
async function labRefresh(){
  if(!labAvailable||labReading)return;labReading=true;const version=labVersion,view=labView;
  try{const data=await api(`/api/lab/jobs?page=${labPage}&pageSize=20&archived=${labFilter}`);if(!labAvailable||version!==labVersion||view!==labView)return;
    const {items}=data;
    if(!Array.isArray(items))throw Error('Lista inválida.');
    const ids=new Set(items.map(j=>j.id));for(const [id,c]of labCards)if(!ids.has(id)){c.element.remove();labCards.delete(id);}
    // append ordena nodos existentes sin recrear controles ni robar foco.
    for(const job of items){labShow(job);$('#lab-jobs').append(labCards.get(job.id).element);}
    labTotalPages=Number.isInteger(data.totalPages)?Math.max(1,data.totalPages):1;labTotal=Number.isInteger(data.total)?data.total:items.length;labPagination();
    if(!items.length)labStatus('Esta página no contiene trabajos. Archivar no borra informes. Puedes volver a la página anterior o cambiar el filtro.');
  }catch{if(version===labVersion&&view===labView)labStatus('No se pudo actualizar la lista. Los estados visibles pueden estar desactualizados. Solo se reintenta la lectura.');}
  finally{labReading=false;if(labReadAgain&&labAvailable){labReadAgain=false;labRefresh();}else labSchedule();}
}
async function labReadJob(id){
  if(!labAvailable)return;const version=labVersion,view=labView;
  try{const {job}=await api('/api/lab/jobs/'+encodeURIComponent(id));if(labAvailable&&version===labVersion&&view===labView&&labCards.has(id)){labShow(job);labStatus('Estado confirmado del trabajo '+id+': '+labStates[job.status]);}}
  catch{labErrors.set(id,'No se pudo consultar ese ID. Puede no existir; no se creó ni repitió un trabajo.');if(labCards.has(id))labCards.get(id).error.textContent=labErrors.get(id);}
}
async function labStart(){
  if(!labAvailable||labPosting)return;
  if(!labIdempotencyAvailable){labStatus('Iniciar o confirmar encargos requiere actualizar y reiniciar Cortana con soporte de claves confirmado. Puedes consultar o cancelar trabajos existentes.');return;}
  if(!labPendingKey)labPendingKey=crypto.randomUUID();
  const key=labPendingKey;labPosting=true;labStartButton();const version=labVersion;
  labStatus('Solicitando confirmación del encargo…');
  try{const {job}=await api('/api/lab/jobs','POST',{}, {'Idempotency-Key':key});
    if(!job||typeof job.id!=='string'||!Object.hasOwn(labStates,job.status))throw Error('Confirmación de trabajo inválida.');
    labPendingKey=null;
    if(labAvailable&&version===labVersion){labStatus('Trabajo confirmado: '+job.id+' · '+labStates[job.status]+'. Actualiza Principal para verlo.');if(labReading)labReadAgain=true;else labRefresh();}
  }
  catch(e){if(version===labVersion)labStatus(e.message+' No se reenviará automáticamente. Usa «Confirmar/reintentar el mismo encargo»: conserva la misma clave y no inicia otro. No recargues ni cierres esta página: la clave pendiente solo se conserva aquí en memoria; tras recargar revisa el historial antes de iniciar trabajos.');}
  finally{labPosting=false;labStartButton();labSchedule();}
}
async function labCancel(id){
  if(!labAvailable||!labCards.has(id)||labCancelling.has(id)||labTerminal(labCards.get(id)?.status)||labCards.get(id)?.status==='cancelling')return;
  labCancelling.add(id);labCards.get(id).cancel.disabled=true;const version=labVersion,view=labView;
  labStatus('Solicitando cancelación de '+id+'; todavía no está confirmada.');
  try{const {job}=await api('/api/lab/jobs/'+encodeURIComponent(id)+'/cancel','POST',{});if(labAvailable&&version===labVersion&&view===labView&&labCards.has(id)){labShow(job);labStatus('Estado confirmado: '+labStates[job.status]+'. La solicitud no anticipa el resultado final.');}}
  catch(e){labErrors.set(id,e.message+' Cancelación sin confirmar; consulta el ID. No se repetirá automáticamente.');if(labCards.has(id))labCards.get(id).error.textContent=labErrors.get(id);}
  finally{labCancelling.delete(id);const card=labCards.get(id);if(card)card.cancel.disabled=!labAvailable||labTerminal(card.status)||card.status==='cancelling';labSchedule();}
}
function labCapability(available){
  if(available===labAvailable)return;
  labAvailable=available;++labVersion;$('#lab-panel').hidden=!available;
  if(!labInitialized&&available){labInitialized=true;$('#lab-start').onclick=labStart;$('#lab-refresh').onclick=labRefresh;
    $('#lab-filter').onchange=()=>labChangeView($('#lab-filter').value,1);
    $('#lab-prev').onclick=()=>{if(labPage>1)labChangeView(labFilter,labPage-1);};
    $('#lab-next').onclick=()=>{if(labPage<labTotalPages)labChangeView(labFilter,labPage+1);};}
  if(labInitialized){labStartButton();$('#lab-refresh').disabled=!available;for(const c of labCards.values()){c.cancel.disabled=!available||labTerminal(c.status)||c.status==='cancelling';c.read.disabled=!available;}}
  $('#lab-filter').disabled=!available;labPagination();
  clearTimeout(labTimer);labTimer=null;if(available)labRefresh();
}
async function labArchive(id){
  const card=labCards.get(id);if(!labAvailable||!card||!labTerminal(card.status)||labActions.has(id))return;
  const action=card.archived?'restore':'archive',version=labVersion;labActions.add(id);card.archive.disabled=card.download.disabled=true;
  try{await api('/api/lab/jobs/'+encodeURIComponent(id)+'/'+action,'POST',{});labErrors.delete(id);
    if(labAvailable&&version===labVersion){labStatus(action==='archive'?'Trabajo archivado. Los informes se conservan.':'Trabajo restaurado.');++labView;if(labReading)labReadAgain=true;else labRefresh();}
  }catch(e){labErrors.set(id,e.message+' Resultado sin confirmar; revisa el trabajo antes de repetir.');if(labCards.has(id))labCards.get(id).error.textContent=labErrors.get(id);}
  finally{labActions.delete(id);const current=labCards.get(id);if(current)current.archive.disabled=current.download.disabled=!labAvailable;}
}
async function labExport(id){
  const card=labCards.get(id);if(!labAvailable||!card||!labTerminal(card.status)||labActions.has(id))return;
  labActions.add(id);card.archive.disabled=card.download.disabled=true;let url,link;
  try{const response=await fetch('/api/lab/jobs/'+encodeURIComponent(id)+'/export',{headers:{'X-Cortana-Token':token}});
    if(!response.ok)throw Error('No se pudo exportar el resumen.');
    const data=await response.json();if(data.formatVersion!==1||data.scope!=='fixed-synthetic-project'||data.job?.id!==id||!labTerminal(data.job.status))throw Error('Exportación no válida.');
    url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
    link=document.createElement('a');link.href=url;link.download='cortana-lab-'+id.replace(/[^a-zA-Z0-9-]/g,'')+'.json';document.body.append(link);link.click();
    labErrors.delete(id);if(labCards.has(id))labCards.get(id).error.textContent='';labStatus('Descarga del resumen solicitada. No se envió a cuentas externas.');
  }catch(e){labErrors.set(id,e.message+' No se repetirá la descarga automáticamente.');if(labCards.has(id))labCards.get(id).error.textContent=labErrors.get(id);}
  finally{if(link)link.remove();if(url)setTimeout(()=>URL.revokeObjectURL(url),1000);labActions.delete(id);const current=labCards.get(id);if(current)current.archive.disabled=current.download.disabled=!labAvailable;}
}
let academicAvailable=false,academicInitialized=false,academicVersion=0,academicReady=false;
let academicMode='general',academicSubjects=[],academicTopics=[];
function academicStatus(text){$('#academic-status').textContent=text;}
function academicSelection(){
  if(academicMode==='general')return undefined;
  if(!academicAvailable||!academicReady||!$('#academic-subject').value)throw Error('Selecciona una materia académica disponible. No se consultará General.');
  return {subjectId:$('#academic-subject').value,...($('#academic-topic').value?{topicId:$('#academic-topic').value}:{})};
}
function academicLabel(){
  if(academicMode==='general')return 'Consulta general';
  const s=academicSubjects.find(s=>s.id===$('#academic-subject').value),t=academicTopics.find(t=>t.id===$('#academic-topic').value);
  return s?`Materia: ${s.name} · ${s.period||'sin período'} · Tema: ${t?t.name:'Todos los temas de esta materia'}`:'Académico · materia pendiente';
}
function academicControls(){
  if(!academicInitialized)return;
  document.querySelectorAll('[data-academic-control]').forEach(e=>e.disabled=busy||!academicAvailable);
  $('#academic-topic').disabled=busy||!academicAvailable||!academicReady;
  $('#academic-scope').textContent=academicLabel();
}
function academicOptions(select,items,empty,label){
  select.replaceChildren();const option=document.createElement('option');option.value='';option.textContent=empty;select.append(option);
  for(const item of items){const option=document.createElement('option');option.value=item.id;option.textContent=label(item);select.append(option);}
  select.value='';
}
async function academicLoadTopics(subjectId,selected=''){
  const version=++academicVersion;academicReady=false;academicTopics=[];
  academicOptions($('#academic-topic'),[],'Todos los temas de esta materia',t=>t.name);academicControls();
  if(!subjectId){academicStatus('Selecciona una materia.');return;}
  academicStatus('Cargando temas…');
  try{const {items}=await api('/api/academic/topics?subjectId='+encodeURIComponent(subjectId));
    if(version!==academicVersion||!academicAvailable)return;
    academicTopics=items;academicReady=true;academicOptions($('#academic-topic'),items,'Todos los temas de esta materia',t=>`${t.name} · ${t.id.slice(0,8)}`);
    if(items.some(t=>t.id===selected))$('#academic-topic').value=selected;
    academicStatus(items.length?'Temas actualizados.':'Esta materia aún no tiene temas.');
  }catch{if(version===academicVersion)academicStatus('No se pudieron cargar temas. Actualiza la lista; se conserva el ámbito académico.');}
  finally{if(version===academicVersion)academicControls();}
}
async function academicLoadSubjects(selected=$('#academic-subject').value,topic=$('#academic-topic').value){
  const version=++academicVersion;academicReady=false;academicStatus('Cargando materias…');academicControls();
  try{const {items}=await api('/api/academic/subjects');if(version!==academicVersion||!academicAvailable)return;
    academicSubjects=items;academicOptions($('#academic-subject'),items,'Selecciona materia',s=>`${s.name} · ${s.period||'sin período'} · ${s.id.slice(0,8)}`);
    if(items.some(s=>s.id===selected))$('#academic-subject').value=selected;
    if(selected&&!items.some(s=>s.id===selected))clearConversation();
    await academicLoadTopics($('#academic-subject').value,topic);
    if(!items.length)academicStatus('Aún no hay materias. Puedes crear una.');
  }catch{if(version===academicVersion)academicStatus('No se pudieron cargar materias. Reintenta la lectura; no se consultará General.');}
  finally{academicControls();}
}
async function academicWrite(route,method,body,success){
  if(busy||!academicAvailable)return;
  setBusy(true);academicStatus('Guardando cambio académico…');
  try{const result=await api(route,method,body);academicStatus('Cambio confirmado.');
    try{await success(result);}catch{academicStatus('Cambio confirmado; falta actualizar la vista. Actualiza las listas antes de repetir.');}
  }catch(e){academicStatus(e.message+' Si se perdió la conexión, revisa las listas antes de repetir; el cambio pudo realizarse.');}
  finally{setBusy(false);}
}
function academicInit(){
  if(academicInitialized)return;academicInitialized=true;
  $('#academic-mode').onchange=()=>{if(busy)return;academicMode=$('#academic-mode').value;clearConversation();academicControls();announce('Ámbito cambiado. '+academicLabel());};
  $('#academic-subject').onchange=()=>{if(busy)return;clearConversation();academicLoadTopics($('#academic-subject').value);};
  $('#academic-topic').onchange=()=>{if(busy)return;clearConversation();academicControls();};
  $('#academic-reload').onclick=()=>{if(!busy&&academicAvailable)academicLoadSubjects();};
  $('#academic-create-subject').onsubmit=e=>{e.preventDefault();const name=$('#academic-name').value.trim(),period=$('#academic-period').value.trim();if(!name)return;
    academicWrite('/api/academic/subjects','POST',{name,period:period||null},async d=>{clearConversation();$('#academic-name').value='';$('#academic-period').value='';await academicLoadSubjects(d.subject.id);});};
  $('#academic-create-topic').onsubmit=e=>{e.preventDefault();const subjectId=$('#academic-subject').value,name=$('#academic-topic-name').value.trim();if(!subjectId||!name){academicStatus('Selecciona materia y escribe el nombre del tema.');return;}
    academicWrite('/api/academic/topics','POST',{subjectId,name},async d=>{clearConversation();$('#academic-topic-name').value='';await academicLoadTopics(subjectId,d.topic.id);});};
}
function academicCard(m,card,actions){
  if(!academicAvailable)return;
  const note=m.academicNote;const label=document.createElement('p');label.className='muted';label.textContent=note?`Clasificado: ${note.subjectName} · ${note.period||'sin período'} · ${note.topicName}`:'Sin clasificación académica';card.append(label);
  if(m.category!=='academic')return;
  const assign=document.createElement('button');assign.type='button';assign.dataset.academicControl='';assign.textContent='Asignar al tema seleccionado';assign.disabled=busy;
  assign.onclick=()=>{if(busy||!academicAvailable)return;const topicId=$('#academic-topic').value;const topic=academicTopics.find(t=>t.id===topicId);if(academicMode!=='academic'||!topic||!academicReady){academicStatus('Elige ámbito Académico, materia y tema antes de asignar.');return;}
    if(!confirm(`Asignar este recuerdo a ${academicLabel()}.${note?' Sustituye la clasificación anterior.':''}`))return;
    academicWrite('/api/academic/notes/'+encodeURIComponent(m.id),'PUT',{topicId},async()=>{clearConversation();await memories();});};
  actions.append(assign);
  if(note){const remove=document.createElement('button');remove.type='button';remove.dataset.academicControl='';remove.textContent='Quitar clasificación';remove.disabled=busy;
    remove.onclick=()=>{if(busy||!academicAvailable||!confirm('¿Quitar la clasificación? El recuerdo se conserva.'))return;academicWrite('/api/academic/notes/'+encodeURIComponent(m.id),'DELETE',{},async()=>{clearConversation();await memories();});};actions.append(remove);}
}
function setBusy(value) {
  busy=value;
  $('#send').disabled=value;
  $('#reset').disabled=value;
  const newChat=$('#nav-new-chat');if(newChat)newChat.disabled=value;
  $('#messages').setAttribute('aria-busy',String(value));
  document.querySelectorAll('[data-chat-action]').forEach(button=>button.disabled=value);
  academicControls();
  circuitHelp(circuitToolsAvailable);
}
function announce(text){$('#chat-status').textContent=text;}
function offerRecovery(message,scroll=true) {
  const article=say('El resultado puede haberse perdido aunque la operación se haya realizado. Reenviar puede repetirla. Si escribiste «recuerda:», revisa primero el panel de recuerdos.','error',scroll);
  const button=document.createElement('button');button.type='button';button.dataset.chatAction='recovery';button.textContent='Revisar texto en conversación nueva';
  button.onclick=()=>{
    if(busy)return;
    if($('#question').value.length){announce('Conserva o retira tu borrador actual antes de recuperar el texto fallido.');$('#question').focus();return;}
    // Nueva sesión local: no cancela ni revierte la petición anterior en el servidor.
    clearConversation();$('#question').value=message;
    say('Texto recuperado para revisión. Enviar puede repetir una operación anterior. Si pediste recordar algo, revisa primero el panel. No se ha reenviado el mensaje.');
    announce('Texto recuperado en una conversación nueva. Revísalo antes de enviar.');$('#question').focus();
  };
  article.append(button);
}
async function api(route,method='GET',body,extraHeaders={}) {
  const r=await fetch(route,{method,headers:{...extraHeaders,'X-Cortana-Token':token,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
  const data=await r.json(); if(!r.ok) throw Error(data.error||'No se pudo completar la acción.'); return data;
}
function inline(parent,text) {
  for(const part of text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g)) {
    if(part.startsWith('**')&&part.endsWith('**')) {const strong=document.createElement('strong');strong.textContent=part.slice(2,-2);parent.append(strong);}
    else if(part.startsWith('`')&&part.endsWith('`')) {const code=document.createElement('code');code.textContent=part.slice(1,-1);parent.append(code);}
    else parent.append(document.createTextNode(part));
  }
}
function render(parent,text) {
  let list=null,pre=null;
  for(const line of text.split('\n')) {
    if(line.trim().startsWith('```')) {if(pre)pre=null;else {pre=document.createElement('pre');parent.append(pre);}list=null;continue;}
    if(pre){pre.append(document.createTextNode(line+'\n'));continue;}
    if(!line.trim()){list=null;continue;}
    if(/^\s*([-*_])\1{2,}\s*$/.test(line)){parent.append(document.createElement('hr'));list=null;continue;}
    const heading=line.match(/^#{1,6}\s+(.+)$/);
    const bullet=line.match(/^\s*(?:[-*]|\d+[.)])\s+(.+)$/);
    if(heading){const h=document.createElement('h3');inline(h,heading[1]);parent.append(h);list=null;}
    else if(bullet){if(!list){list=document.createElement(/^\s*\d/.test(line)?'ol':'ul');parent.append(list);}const li=document.createElement('li');inline(li,bullet[1]);list.append(li);}
    else{const p=document.createElement('p');inline(p,line);parent.append(p);list=null;}
  }
}
function say(text,role='assistant',scroll=true) {const a=document.createElement('article');a.className='message '+role;if(role==='assistant')render(a,text);else a.textContent=text;$('#messages').append(a);if(scroll)a.scrollIntoView({block:'nearest',behavior:'smooth'});return a;}
function clearConversation() {session=crypto.randomUUID();$('#messages').replaceChildren();say('Conversación reiniciada. Los recuerdos confirmados permanecen en el panel.');}
function notice(text,error=false){$('#notice').textContent=text;$('#notice').className=error?'error':'';}
async function memories(){const {items}=await api('/api/memories');$('#count').textContent=items.length;$('#memories').replaceChildren();
  if(!items.length){const p=document.createElement('p');p.className='empty';p.textContent='Aún no hay recuerdos. Guarda uno para retomar tus temas.';$('#memories').append(p);}
  for(const m of items){const card=document.createElement('article');card.className='memory';const meta=document.createElement('small');meta.textContent=m.scope+' · '+new Date(m.created_at*1000).toLocaleDateString('es-CO');const text=document.createElement('p');text.textContent=m.content;const actions=document.createElement('div');actions.className='actions';
    const edit=document.createElement('button');edit.textContent='Corregir';edit.onclick=async()=>{const content=prompt('Corrige este recuerdo. Se retirarán el anterior y sus resúmenes derivados.',m.content);if(content===null)return;try{await api('/api/memories/'+m.id,'PATCH',{content});clearConversation();await memories();notice('Recuerdo corregido. Se reinició el contexto para no reutilizar la versión anterior.');}catch(e){notice(e.message,true);}};
    const remove=document.createElement('button');remove.textContent='Olvidar';remove.onclick=async()=>{if(!confirm('¿Eliminar este recuerdo y sus resúmenes derivados? La conversación temporal también se reiniciará.'))return;try{await api('/api/memories/'+m.id,'DELETE',{});clearConversation();await memories();notice('Recuerdo eliminado de Cortana. No modifica documentos o cuentas de origen.');}catch(e){notice(e.message,true);}};
    actions.append(edit,remove);card.append(meta,text,actions);academicCard(m,card,actions);$('#memories').append(card);}
}
$('#remember').onsubmit=async e=>{e.preventDefault();try{await api('/api/memories','POST',{content:$('#memory').value,category:$('#category').value,scope:$('#scope').value});$('#memory').value='';await memories();notice('Guardado por tu solicitud explícita.');}catch(err){notice(err.message,true);}};
async function send(message,{fromEditor=false}={}) {
  if(busy||!message.trim())return;
  let academic;try{academic=academicSelection();}catch(e){announce(e.message);academicStatus(e.message);return;}
  const scopeLabel=academicLabel();
  setBusy(true);
  const monitor=globalThis.Workspace?.activity;
  const work=monitor?.start('Consulta en Cortana',null,'Solicitud enviada a Cortana.');
  const requestSession=session;
  let expectedSession=requestSession;
  const obsolete=()=>session!==expectedSession;
  const circuitCommand=/^\/circuito/i.test(message);
  const specialistCommand=/^\/especialista(?:\s|$)/i.test(message);
  const progressive=streamingAvailable===true&&!circuitCommand&&!/^\/estudiar(?:\s|$)/i.test(message);
  let partial=null,partialText=null,partialLabel=null,receiving=false;
  const messages=$('#messages');
  const onDelta=(delta,text)=>{
    if(obsolete())return;
    const atEnd=messages.scrollHeight-messages.scrollTop-messages.clientHeight<40;
    if(!partial){
      partial=document.createElement('article');partial.className='message assistant';
      partialLabel=document.createElement('p');partialLabel.textContent='Texto parcial · respuesta en curso';
      partialText=document.createElement('pre');partialText.style.fontFamily='inherit';
      partial.append(partialLabel,partialText);messages.append(partial);
    }
    partialText.textContent=text;
    if(!receiving&&text.trim()){receiving=true;work?.connect('ollama');announce('Llegó el primer contenido. La respuesta sigue en curso.');}
    if(atEnd)messages.scrollTop=messages.scrollHeight;
  };
  if(progressive)messages.setAttribute('aria-live','off');
  say(message,'user');if(fromEditor)$('#question').value='';
  const preparation=specialistCommand?'Procesando encargo':'Preparando respuesta local';
  announce(preparation+'. Puedes escribir el siguiente borrador mientras esperas.');
  const start=Date.now();
  const progress=()=>$('#activity').textContent=`${receiving?'Respuesta en curso':preparation} · ${Math.floor((Date.now()-start)/1000)} s`;
  progress();const timer=setInterval(progress,1000);
  try {
    const d=progressive?await progressiveChat(message,requestSession,onDelta,obsolete,()=>clearConversation(),academic):await api('/api/chat','POST',{message,session:requestSession,...(academic?{academic}:{})});
    if(obsolete())return;
    if(progressive&&(!d||d.type==='invalidated')){
      if(partial)partial.remove();
      clearConversation();$('#activity').textContent='Conversación actual lista';
      announce('El contexto cambió. Se descartó la respuesta anterior.');return;
    }
    if(progressive&&d.type==='error')throw Error('La respuesta se interrumpió. No se pudo confirmar el resultado.');
    session=d.session;expectedSession=session;
    if(d.agendaDraft&&typeof AgendaPanel!=='undefined')AgendaPanel.useDraft(d.agendaDraft);
    let article;
    if(partial){article=partial;article.replaceChildren();render(article,d.reply);}
    else if(progressive){article=document.createElement('article');article.className='message assistant';render(article,d.reply);messages.append(article);}
    else article=say(d.reply);
    const review=d.orchestrationSuggestion??d.orchestration;
    if(review?.status==='review'){
      if(d.orchestrationSuggestion){
        const label=document.createElement('p');
        label.textContent='Consulta opcional con '+review.provider+' / '+review.model+'. Revisa el texto antes de enviarlo.';
        article.append(label);
      }
      const brief=document.createElement('pre');
      brief.textContent=review.brief;
      const privacy=document.createElement('p');
      privacy.textContent='Este texto saldrá de este equipo y se rige por las condiciones del proveedor.';
      const button=document.createElement('button');
      button.type='button';
      button.textContent='Enviar el texto revisado';
      button.onclick=()=>{if(!busy&&session===expectedSession){button.disabled=true;send('/especialista enviar '+review.id);}};
      article.append(brief,privacy,button);
    }
    if(academic&&!d.orchestration){const scope=document.createElement('small');scope.className='sources';scope.textContent=scopeLabel;article.append(scope);}
    if(d.truncated&&(!progressive||d.contextCommitted===true)) {
      const note=document.createElement('p');note.className='cutoff';note.textContent='La respuesta alcanzó el límite y puede estar incompleta.';
      const button=document.createElement('button');button.type='button';button.dataset.chatAction='continue';button.disabled=true;button.textContent='Continuar respuesta';button.onclick=()=>send('Continúa desde donde se cortó tu respuesta anterior, sin repetir lo ya explicado.');article.append(note,button);
    }
    if(d.sources?.length){const source=document.createElement('small');source.className='sources';source.textContent='Contexto: '+[...new Set(d.sources.map(s=>s.scope))].join(', ');article.append(source);}
    if(d.saved)try{await memories();}catch{if(!obsolete())notice('La operación terminó, pero no se pudo actualizar el panel. Revísalo antes de volver a guardar.',true);}
    if(obsolete())return;
    clearInterval(timer);
    $('#activity').textContent=d.orchestration?'Encargo procesado':Number.isFinite(d.elapsedSeconds)?`Respuesta local · ${d.elapsedSeconds} s`:(d.saved?'Recuerdo guardado':'Respuesta recibida');
    const groq=d.orchestration?.delivery?.find(item=>item.provider?.toLowerCase()==='groq');
    if(groq)work?.include('groq');
    if(groq?.delivery==='responded'&&groq.status==='complete'){
      monitor?.set('groq','ready','Respondió','Groq devolvió una respuesta completa a una consulta autorizada durante esta sesión.');
    }else if(groq?.delivery==='responded'){
      monitor?.set('groq','action','Respuesta incompleta','Groq respondió. Revisa el resultado antes de utilizarlo.');
    }else if(groq){
      const rejected=groq.delivery==='rejected';
      monitor?.set('groq','action',rejected?'Rechazó solicitud':'Sin respuesta',rejected?'Groq rechazó la consulta autorizada. Revisa Conversación para ver el motivo.':'Cortana no confirmó una respuesta de Groq a la consulta autorizada.');
    }
    if(d.agendaDraft)work?.finish('action','Borrador en Agenda. Revísalo y confirma el guardado.');
    else if(review?.status==='review')work?.finish('action','Encargo listo. El envío externo requiere confirmación.');
    else if(d.orchestration&&['notice','failed','interrupted','comparison_unavailable'].includes(d.orchestration.status))work?.finish('error','El encargo no se completó. Revisa el detalle en Conversación.');
    else if(groq?.delivery==='responded')work?.finish(groq.status==='complete'?'done':'action','Groq respondió. Abre Conversación para revisar el resultado.');
    else if(d.truncated)work?.finish('action','La respuesta llegó incompleta y se puede continuar.');
    else if(!d.orchestration&&!d.toolResult&&(receiving||Number(d.elapsedSeconds)>0)){
      monitor?.set('ollama','ready','Respondió','El motor local respondió durante esta sesión.');
      work?.finish('done','Ollama devolvió una respuesta.');
    } else work?.finish('done','Respuesta disponible en Conversación.');
    announce(d.truncated?'Respuesta recibida; puede estar incompleta. Puedes continuarla.':'Respuesta recibida.');
  } catch(err){if(obsolete())return;clearInterval(timer);if(partialLabel)partialLabel.textContent='Respuesta interrumpida · texto parcial sin confirmar';say(progressive?'No se pudo confirmar la respuesta progresiva.':err.message,'error',!progressive);
    if(circuitCommand){if(fromEditor&&!$('#question').value.length)$('#question').value=message;$('#activity').textContent='Revisa el comando de circuitos';announce(err.message);}
    else{offerRecovery(message,!progressive);$('#activity').textContent='Revisa el texto antes de reenviar';announce('No se pudo confirmar el resultado. Puedes recuperar el texto para revisarlo.');}
  }
  finally{
    clearInterval(timer);
    work?.finish('error','La respuesta no se confirmó en esta conversación.');
    if(obsolete()){
      if(partial)partial.remove();
      $('#activity').textContent='Conversación actual lista';
      announce('El contexto cambió. Se descartó el resultado de la petición anterior.');
    }
    setBusy(false);
    if(progressive)messages.setAttribute('aria-live','polite');
    if(document.activeElement===$('#send')||document.activeElement===document.body)$('#question').focus();
  }
}
$('#chat').onsubmit=e=>{e.preventDefault();send($('#question').value.trim(),{fromEditor:true});};
$('#question').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();if(!$('#send').disabled)$('#chat').requestSubmit();}};
$('#reset').onclick=async()=>{if(busy)return;setBusy(true);try{await api('/api/reset','POST',{session});clearConversation();announce('Conversación reiniciada.');}catch(e){notice(e.message,true);announce('No se pudo reiniciar la conversación.');}finally{setBusy(false);$('#question').focus();}};
async function health(){try{const d=await api('/api/health');if(typeof AgendaPanel!=='undefined')AgendaPanel.setAvailable(d.agendaAvailable===true);if(typeof BluePanel!=='undefined')BluePanel.setAvailable(d.blueLabAvailable===true&&d.blueIdempotencyAvailable===true);circuitHelp(d.circuitToolsAvailable===true);labIdempotencyAvailable=d.securityLabIdempotencyAvailable===true;labCapability(d.securityLabAvailable===true);labStartButton();if(labAvailable&&!labIdempotencyAvailable)labStatus('Inicio bloqueado: actualiza y reinicia Cortana con soporte de claves confirmado. Lectura y cancelación siguen disponibles.');streamingAvailable=d.streamingAvailable===true;const was=academicAvailable;academicAvailable=d.academicAvailable===true;
  if(academicAvailable||academicInitialized){$('#academic-panel').hidden=!academicAvailable;academicInit();academicControls();if(academicAvailable&&!was){academicLoadSubjects();memories().catch(e=>notice(e.message,true));}if(!academicAvailable&&was){++academicVersion;academicReady=false;if(academicMode==='academic'){clearConversation();announce('Capacidad académica no disponible. El envío académico queda bloqueado; elige General explícitamente cuando vuelva la capacidad.');}}}
  $('#status').textContent=d.ready?'● Motor local listo':'○ Motor pendiente';$('#status').classList.toggle('ready',d.ready);}catch{if(typeof AgendaPanel!=='undefined')AgendaPanel.setAvailable(false);if(typeof BluePanel!=='undefined')BluePanel.setAvailable(false);circuitHelp(false);labIdempotencyAvailable=false;labCapability(false);streamingAvailable=false;academicAvailable=false;academicControls();$('#status').textContent='Sin conexión al servidor';}}
memories().catch(e=>notice(e.message,true));health();setInterval(health,30000);
