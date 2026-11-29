/* Sesiones breves del semestre. La respuesta confirmada vive en el PC. */
(()=>{
 const panel=document.querySelector('#practice-panel');
 if(!panel)return;
 const view=document.querySelector('#view-estudio');
 const body=panel.querySelector('#practice-body');
 const status=panel.querySelector('#practice-status');
 const token=document.querySelector('meta[name="cortana-token"]').content;
 const draftKey='cortana-practice-unsaved';
 let loaded=false,state=null,editor=null,timer=null,queue=Promise.resolve();
 let pendingAction=false,edited=false,baseline='',conflict=false;
 const date=time=>new Date(time).toLocaleDateString('es-CO',{timeZone:'America/Bogota',day:'numeric',month:'short'});
 function node(tag,text){
  const item=document.createElement(tag);
  if(text!==undefined)item.textContent=text;
  return item;
 }
 function button(label,action,secondary=false){
  const item=node('button',label);
  item.type='button';
  if(secondary)item.className='quiet-button';
  item.onclick=action;
  return item;
 }
 function remember(id,answer){
  try{sessionStorage.setItem(draftKey,JSON.stringify({id,answer,base:baseline}));}catch{}
 }
 function forget(){try{sessionStorage.removeItem(draftKey);}catch{}}
 function pendingDraft(){try{return JSON.parse(sessionStorage.getItem(draftKey));}catch{return null;}}
 async function api(action,payload){
  const options={headers:{'X-Cortana-Token':token}};
  if(payload){
   options.method='POST';
   options.headers['Content-Type']='application/json';
   options.body=JSON.stringify(payload);
  }
  const response=await fetch('/api/practice'+(action?'/'+action:''),options);
  if(!response.ok){
   let message='No se pudo conectar con la práctica.';
   try{message=(await response.json()).error||message;}catch{}
   throw Object.assign(new Error(message),{status:response.status});
  }
  return response.json();
 }
 const resume=document.querySelector('#practice-resume');
 const today=document.querySelector('#view-hoy');
 let todayVersion=0;
 function linkToday(snapshot){
  const due=snapshot.subjects.filter(item=>item.dueAt!==null&&item.dueAt<=Date.now()).sort((a,b)=>a.dueAt-b.dueAt);
  resume.hidden=!snapshot.active&&!due.length;
  if(!resume.hidden)resume.textContent=snapshot.active?'Retomar práctica · '+snapshot.active.subjectName:'Repasar · '+due[0].name;
 }
 async function refreshToday(){
  const version=++todayVersion;
  if(today.hidden)return;
  try{const snapshot=await api('');if(version===todayVersion)linkToday(snapshot);}
  catch{if(version===todayVersion)resume.hidden=true;}
 }
 resume.onclick=()=>{
  window.Workspace.show('estudio');
  panel.querySelector('h2').focus();
 };
 new MutationObserver(refreshToday).observe(today,{attributes:true,attributeFilter:['hidden']});
 refreshToday();
 async function reconcile(){
  try{
   state=await api('');
   edited=false;conflict=false;
   render();
   return true;
  }catch{return false;}
 }
 function save(){
  clearTimeout(timer);
  queue=queue.then(async()=>{
   if(!edited||!editor||conflict)return;
   const input=editor,value=input.value,id=state.active.id;
   try{
    const next=await api('save',{id,answer:value,base:baseline});
    if(input!==editor)return;
    state=next;baseline=value;
    edited=input.value!==value;
    if(edited)remember(id,input.value);
    else{forget();status.textContent='Respuesta guardada en el PC.';}
   }catch(error){if(error.status===409 && await reconcile())return;status.textContent='Respuesta pendiente de guardar. '+error.message;}
  });
  return queue;
 }
 function lock(on){
  for(const item of body.querySelectorAll('button,textarea,select'))item.disabled=on;
 }
 async function act(action,payload){
  if(pendingAction)return;
  pendingAction=true;lock(true);
  try{
   if(edited && action!=='compare'){
    await save();
    if(edited)throw Error('Guarda tu respuesta antes de continuar.');
   }else{clearTimeout(timer);await queue;}
   if(action==='compare')payload.base=baseline;
   if(conflict || (payload.id && state.active?.id!==payload.id))return;
   state=await api(action,payload);
   edited=false;conflict=false;forget();
   render();
   panel.querySelector('h2').focus({preventScroll:true});
  }catch(error){if(error.status!==409 || !await reconcile()){status.textContent=error.message;lock(false);}}
  finally{pendingAction=false;}
 }
 function render(){
  ++todayVersion;linkToday(state);
  body.replaceChildren();editor=null;status.textContent='';
  const attempt=state.active;
  const draft=pendingDraft();
  if(draft && (draft.id!==attempt?.id || (attempt.phase==='compare' && draft.answer!==attempt.answer))){
   const copy=node('textarea');copy.readOnly=true;copy.value=draft.answer;
   copy.setAttribute('aria-label','Copia del borrador pendiente');
   body.append(node('p','El intento cambió en otro dispositivo. Puedes copiar tu borrador antes de continuar.'),copy,
    button('Cerrar esta copia y continuar',()=>{forget();render();},true));
   return;
  }
  if(!attempt){
   const last=state.last;
   if(last)body.append(node('p','Última práctica: '+last.subjectName+'. Próximo repaso: '+date(last.dueAt)+'.'));
   const label=node('label','Elige la materia');label.htmlFor='practice-subject';
   const select=node('select');select.id=label.htmlFor;
   const due=state.subjects.filter(s=>s.dueAt!==null&&s.dueAt<=Date.now()).sort((a,b)=>a.dueAt-b.dueAt);
   for(const subject of state.subjects){
    select.add(new Option(subject.name+(due.includes(subject)?' · repaso pendiente':''),subject.id));
   }
   if(due.length)select.value=due[0].id;
   const topic=node('p');
   const update=()=>{const subject=state.subjects.find(s=>s.id===select.value);topic.textContent=subject.topic+(subject.dueAt?' · Repaso: '+date(subject.dueAt):'');};
   select.onchange=update;update();
   body.append(label,select,topic,node('p','Ejercicios piloto. Al comenzar, Cortana guardará tu intento en este PC para que puedas retomarlo.'),button('Comenzar práctica',()=>act('start',{subject:select.value})));
   return;
  }
  body.append(node('h3',attempt.subjectName),node('p',attempt.prompt));
  if(attempt.phase==='compare'){
   body.append(node('h4','Tu respuesta'),node('p',attempt.answer),node('h4','Respuesta de referencia'),node('p',attempt.solution));
   if(attempt.tool){
    const link=node('a',attempt.tool.label);
    try{const url=new URL(attempt.tool.url);if(url.protocol==='https:'){link.href=url.href;link.target='_blank';link.rel='noopener noreferrer';body.append(link);}}catch{}
   }
   body.append(node('h4','¿Cómo te fue?'));
   const group=node('div');group.className='practice-actions';
   ['Necesito practicar','Resolví una parte','Resolví y justifiqué'].forEach((label,score)=>group.append(button(label,()=>act('finish',{id:attempt.id,score}),true)));
   body.append(group);
   return;
  }
  const label=node('label','Tu intento');label.htmlFor='practice-answer';
  editor=node('textarea');editor.id=label.htmlFor;editor.rows=4;editor.maxLength=4000;
  baseline=attempt.answer;editor.value=baseline;
  if(draft?.id===attempt.id && draft.answer===baseline)forget();
  if(draft?.id===attempt.id&&typeof draft.answer==='string'&&draft.answer!==baseline){
   editor.value=draft.answer;edited=true;conflict=draft.base!==baseline;
   status.textContent=conflict?'Hay dos versiones de tu respuesta. Elige cuál conservar.':'Se recuperó el borrador pendiente de esta pestaña.';
  }
  body.append(label,editor);
  if(conflict){
   editor.readOnly=true;
   body.append(node('p','Guardada en el PC: '+baseline),
    button('Conservar la del PC',()=>{edited=false;conflict=false;forget();render();}),
    button('Usar mi borrador',()=>{conflict=false;remember(attempt.id,editor.value);render();save();}));
   return;
  }
  editor.oninput=()=>{
   edited=true;remember(attempt.id,editor.value);status.textContent='Guardando…';
   clearTimeout(timer);timer=setTimeout(save,400);
  };
  editor.onblur=save;
  if(edited)timer=setTimeout(save,400);
  if(attempt.hintUsed)body.append(node('p','Pista: '+attempt.hint));
  const actions=node('div');actions.className='practice-actions';
  actions.append(button('Comparar mi intento',()=>{
   if(!editor.value.trim()){status.textContent='Escribe tu intento antes de comparar.';editor.focus();return;}
   act('compare',{id:attempt.id,answer:editor.value});
  }));
  if(!attempt.hintUsed)actions.append(button('Pedir una pista',()=>act('hint',{id:attempt.id}),true));
  actions.append(button('Guardar para después',async()=>{
   await save();
   if(!edited)status.textContent='Puedes salir. Tu práctica seguirá aquí.';
  },true));
  body.append(actions);
 }
 async function load(){
  if(loaded||view.hidden)return;
  loaded=true;status.textContent='Abriendo práctica…';
  try{state=await api('');render();}
  catch(error){loaded=false;status.textContent=error.message;body.replaceChildren(button('Volver a intentar',load,true));}
 }
 new MutationObserver(()=>{if(view.hidden){if(edited)save();loaded=false;}else if(!pendingAction){queue.then(()=>{if(!edited)load();});}}).observe(view,{attributes:true,attributeFilter:['hidden']});
 window.addEventListener('online',()=>{if(edited)save();else load();});
 load();
})();
