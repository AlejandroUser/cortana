/* Agenda local: guardar requiere confirmación; ninguna IA recibe datos automáticamente. */
window.AgendaPanel=(()=>{
 const panel=document.querySelector('#agenda-panel');let available=false,editing=null,pending=null,loading=false,googleReady=false;
 const el=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
 const status=el('p');status.setAttribute('role','status');
 const heading=el('h2','Agenda y momentos'),help=el('p','Hora de Bogotá. Los avisos se revisan cada 15 segundos mientras Cortana está abierta; al volver verás los pendientes. El PC apagado no puede avisarte.');
 const form=el('form'),fields={};
 function field(name,label,type='text',max){const l=el('label',label),n=el(type==='textarea'?'textarea':'input');n.id='agenda-'+name;l.htmlFor=n.id;if(type!=='textarea')n.type=type;if(max)n.maxLength=max;fields[name]=n;form.append(l,n);return n;}
 field('title','Actividad o momento','text',200).required=true;
 field('whenLocal','Fecha y hora · Bogotá','datetime-local').required=true;
 const kind=el('select');for(const [v,t] of [['activity','Actividad'],['moment','Momento importante'],['exam','Examen']]){const o=el('option',t);o.value=v;kind.append(o);}fields.kind=kind;const kl=el('label','Tipo');kl.htmlFor=kind.id='agenda-kind';form.append(kl,kind);
 field('notify','Avisarme al llegar el momento','checkbox').checked=true;
 field('syllabus','Temario para organizar en otra IA (opcional)','textarea',4000);
 field('availability','Disponibilidad para estudiar (opcional)','text',300);
 const studyFields=el('fieldset');studyFields.hidden=true;
 studyFields.append(el('legend','Continuar el estudio'));
 const studyInputs={};
 for(const [key,label,tag,limit] of [
  ['notebookUrl','Enlace directo a tu cuaderno de NotebookLM','input',500],
  ['resumeNote','Por dónde retomar (solo en Cortana)','textarea',300]
 ]){
  const input=el(tag),caption=el('label',label);input.id='agenda-'+key;caption.htmlFor=input.id;
  input.maxLength=limit;
  if(tag==='input'){input.type='url';input.placeholder='https://notebooklm.google.com/notebook/…';}
  studyInputs[key]=input;studyFields.append(caption,input);
 }
 form.append(studyFields);
 const save=el('button','Guardar actividad');save.type='submit';const clear=el('button','Limpiar formulario');clear.type='button';form.append(save,clear);
 const permission=el('button','Permitir avisos del navegador');permission.type='button';
 const refresh=el('button','Actualizar agenda');refresh.type='button';const list=el('div'),brief=el('section');brief.hidden=true;
 const editor=el('details');editor.className='agenda-editor';editor.append(el('summary','Crear o editar actividad'),form);
 panel.append(heading,help,editor,status,permission,refresh,list,brief);
 const googleStatus=el('p','Comprobando calendario Google…');panel.append(googleStatus);
 async function googleApi(id,method='GET'){
  const uncertain='No se confirmó el envío. Revisa el calendario Cortana antes de volver a intentar.';
  let response;
  try{response=await fetch('/api/google-calendar'+(id?'/'+id:''),{method,headers:{'Content-Type':'application/json','X-Cortana-Token':document.querySelector('meta[name="cortana-token"]').content},...(method==='POST'?{body:'{}'}:{})});}
  catch{throw Error(uncertain);}
  if(response.status===401)throw Error('La sesión de Cortana venció. Abre el inicio e inicia sesión nuevamente.');
  const data=await response.json().catch(()=>null);
  if(!response.ok||!data||(method==='POST'&&data.sent!==true))throw Error(data?.error||uncertain);
  return data;
 }
 async function googleState(){try{const d=await googleApi();googleReady=d.calendarReady===true&&d.authorized===true;googleStatus.textContent=googleReady?'Calendario Cortana configurado. Enviar a Google requiere pulsar el botón de cada actividad.':'Google pendiente de configurar.';}catch{googleReady=false;googleStatus.textContent='No se pudo comprobar la configuración de Google.';}}
 async function api(path='',method='GET',body){const r=await fetch('/api/agenda'+path,{method,headers:{'Content-Type':'application/json','X-Cortana-Token':document.querySelector('meta[name="cortana-token"]').content},...(body===undefined?{}:{body:JSON.stringify(body)})});const d=await r.json();if(!r.ok)throw Object.assign(Error(d.error||'No se confirmó la operación.'),{status:r.status});return d;}
 const importer=el('details');importer.className='agenda-editor';
 const planLabel=el('label','Plan en Markdown o JSON');planLabel.htmlFor='agenda-study-json';
 const planText=el('textarea');planText.id='agenda-study-json';planText.rows=6;planText.maxLength=18000;
 const planReview=el('div'),planStatus=el('p');planStatus.setAttribute('role','status');
 const reviewButton=el('button','Revisar plan');reviewButton.type='button';
 const example=el('details');
 example.append(el('summary','Ver formato para ChatGPT'),el('p','Pide que use este formato y repita el bloque de sesión por cada día. Conserva los enlaces originales y completa los horarios en Cortana.'),el('pre', [
  '# IA · semana 1',
  '## JavaScript y JSON',
  '- Recurso: https://example.org/ejemplo',
  '- Duración: 120 min',
  '- Ejercicio: Valida una sesión ficticia.',
  '- Evidencia: Un ejemplo válido y uno rechazado.'
 ].join('\n')));
 importer.append(el('summary','Importar plan de estudio'),example,planLabel,planText,reviewButton,planStatus,planReview);
 panel.append(importer);
 function parsePlan(raw){
  let input=raw.trim();
  const fence=input.match(/^```(?:markdown|md|json)?[ \t]*\r?\n([\s\S]+?)\r?\n```$/i);
  if(fence)input=fence[1].trim();
  if(input.startsWith('{')){
   try{return JSON.parse(input);}catch{throw Error('El JSON no es válido. Revisa la sintaxis o usa el formato Markdown del ejemplo.');}
  }
  const lines=input.split(/\r?\n/).map(line=>line.trim()).filter(Boolean);
  const title=lines.shift()?.match(/^#\s+(.+)$/)?.[1];
  if(!title)throw Error('Empieza con un título «# Nombre del plan» y usa «## Tema» para cada sesión.');
  const fieldsByLabel={recurso:'resource',duracion:'minutes',ejercicio:'exercise',evidencia:'evidence'};
  const sessions=[];
  for(const line of lines){
   const heading=line.match(/^##\s+(.+)$/);
   if(heading){sessions.push({topic:heading[1]});continue;}
   const session=sessions.at(-1);
   const match=line.match(/^[-*]\s+(?:\*\*)?([\p{L}]+):(?:\*\*)?\s*(.+)$/u);
   const label=match?.[1].normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
   const key=label&&Object.hasOwn(fieldsByLabel,label)?fieldsByLabel[label]:null;
   if(!session||!key||Object.hasOwn(session,key))throw Error('No se entendió esta línea del plan: '+line.slice(0,100));
   let value=match[2].trim();
   if(key==='minutes'){
    const duration=value.match(/^(\d{1,3})\s*(?:min(?:utos?)?\.?|m)?$/i);
    if(!duration)throw Error('Escribe la duración en minutos, por ejemplo «120 min».');
    value=Number(duration[1]);
   }else if(key==='resource'){
    value=value.match(/^\[[^\]]+\]\((https?:\/\/.+)\)$/)?.[1]??value;
   }
   session[key]=value;
  }
  return {title,sessions};
 }
 planText.oninput=()=>{planReview.replaceChildren();planStatus.textContent='';};
 reviewButton.onclick=async()=>{
  reviewButton.disabled=true;planReview.replaceChildren();
  const pasted=planText.value;
  try{
   const input=parsePlan(pasted);
   const {plan}=await api('/plan/preview','POST',input);
   if(planText.value!==pasted)return;
   planReview.append(el('h3',plan.title));
   const schedule=el('fieldset');schedule.append(el('legend','Programar una sesión por día'));
   const start=el('input');start.type='datetime-local';start.id='study-plan-start';
   const startLabel=el('label','Primera fecha y hora · Bogotá');startLabel.htmlFor=start.id;
   const apply=el('button','Rellenar horarios seleccionados');apply.type='button';
   schedule.append(startLabel,start,apply);
   planReview.append(schedule);
   const controls=plan.sessions.map((session,index)=>{
    const card=el('fieldset');card.append(el('legend',session.topic));
    const selected=el('input');selected.type='checkbox';selected.checked=true;
    const include=el('label');include.append(selected,document.createTextNode(' Guardar esta sesión'));
    const date=el('input');date.type='datetime-local';date.value=session.whenLocal;
    const dateLabel=el('label','Fecha y hora de Bogotá');date.id='study-plan-date-'+index;dateLabel.htmlFor=date.id;
    const resource=el('a','Abrir recurso');resource.href=session.resource;resource.target='_blank';resource.rel='noopener noreferrer';resource.referrerPolicy='no-referrer';
    card.append(include,dateLabel,date,resource,el('p','Duración: '+session.minutes+' min'),el('p','Ejercicio: '+session.exercise),el('p','Evidencia: '+session.evidence));
    planReview.append(card);
    return {selected,date};
   });
   apply.onclick=()=>{
    const selected=controls.filter(control=>control.selected.checked);
    if(!selected.length){planStatus.textContent='Selecciona al menos una sesión para rellenar sus horarios.';return;}
    // Usar UTC solo para sumar días del calendario, sin aplicar el huso del navegador.
    const first=new Date(start.value+'Z');
    if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(start.value)||
       !Number.isFinite(first.getTime())||first.toISOString().slice(0,16)!==start.value){
     planStatus.textContent='Indica una primera fecha y hora válidas en Bogotá.';start.focus();return;
    }
    const dates=selected.map((control,index)=>new Date(first.getTime()+index*86400000).toISOString().slice(0,16));
    if(start.value<'1900-01-01T00:00'||start.value>'2100-12-31T23:59'||dates.at(-1)>'2100-12-31T23:59'){
     planStatus.textContent='El plan queda fuera del intervalo de fechas admitido por Agenda.';return;
    }
    selected.forEach((control,index)=>{control.date.value=dates[index];});
    planStatus.textContent='Horarios rellenados. Revísalos antes de guardar.';
   };
   const commit=el('button','Guardar sesiones seleccionadas');commit.type='button';
   commit.onclick=async()=>{
    commit.disabled=true;
    try{
     const selected=controls.flatMap((control,index)=>control.selected.checked?[index]:[]);
     const sessions=plan.sessions.map((session,index)=>({...session,whenLocal:controls[index].date.value}));
     const {items}=await api('/plan/save','POST',{plan:{...plan,sessions},selected});
     planStatus.textContent='Sesiones confirmadas en Agenda: '+items.length+'. Puedes enviarlas a Calendar desde cada actividad.';
     await load();
    }catch(error){planStatus.textContent=error.message;}
    finally{commit.disabled=false;}
   };
   planReview.append(commit);
   planStatus.textContent='Borrador listo. Revisa las fechas antes de guardar.';
  }catch(error){planStatus.textContent=error.message;}
  finally{reviewButton.disabled=false;}
 };
 function data(){
  const input=Object.fromEntries(Object.entries(fields).map(([k,n])=>[k,k==='notify'?n.checked:n.value]));
  if(!studyFields.hidden)for(const [key,field] of Object.entries(studyInputs)){
   const value=field.value.trim();
   if(value!==field.defaultValue)input[key]=value;
  }
  return input;
 }
 function fill(d){for(const [k,n] of Object.entries(fields)){if(k==='notify')n.checked=d[k]===true;else n.value=d[k]||'';}}
 function edit(item){
  if(pending)throw Error('Confirma el guardado pendiente antes de editar.');
  editing=item.id;fill(item);studyFields.hidden=!item.studySession;
  for(const [key,field] of Object.entries(studyInputs))field.defaultValue=field.value=item.studySession?.[key]??'';
  editor.open=true;save.textContent='Guardar cambios';fields.whenLocal.focus();
 }
 function reset(){editing=null;pending=null;form.reset();studyFields.hidden=true;fields.notify.checked=true;save.textContent='Guardar actividad';}
 clear.onclick=()=>{if(pending&&!confirm('Hay un guardado sin confirmar. Consulta la lista antes de empezar otro. ¿Descartar la clave pendiente?'))return;reset();status.textContent='Formulario limpio.';};
 function button(parent,text,fn){const b=el('button',text);b.type='button';b.onclick=async()=>{b.disabled=true;try{await fn();}catch(e){status.textContent=e.message;}finally{b.disabled=false;}};parent.append(b);}
 async function showBrief(id){const {prompt}=await api('/'+id+'/brief');brief.replaceChildren(el('h3','Encargo de estudio para otra IA'),el('p','Revisa el texto, cópialo y pégalo en la IA que abras. Abrirla no envía el temario.'));
  const text=el('textarea');text.value=prompt;text.readOnly=true;text.rows=12;text.setAttribute('aria-label','Encargo de estudio');brief.append(text);
  button(brief,'Copiar encargo',async()=>{try{await navigator.clipboard.writeText(prompt);status.textContent='Encargo copiado. Pégalo en la otra IA.';}catch{text.focus();text.select();status.textContent='Copia el texto seleccionado con Ctrl+C.';}});
  for(const [label,url] of [['Abrir ChatGPT','https://chatgpt.com/'],['Abrir Claude','https://claude.ai/new']]){const a=el('a',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';brief.append(a,document.createTextNode(' '));}brief.hidden=false;
 }
 async function load(){if(!available||loading)return;loading=true;try{const data=await api();const items=globalThis.CortanaCalendar?.activeAgendaItems(data.items)??data.items;list.replaceChildren();if(!items.length)list.append(el('p','Sin actividades guardadas.'));
  for(const item of items){const card=el('article');card.className='memory';card.id='agenda-activity-'+item.id;card.tabIndex=-1;
   const notebookUrl=globalThis.CortanaCalendar?.studyNotebookUrl?.(item.studySession?.notebookUrl)||'';
   const detailsShared=notebookUrl?'título, fecha, aviso y enlace al cuaderno':'título, fecha y aviso';
   const due=item.state==='open'&&Date.parse(item.whenUtc)<=Date.now();
   const noticeState=item.notify?(item.noticeRequestedAt==null?'Aviso pendiente':'Aviso local solicitado'):'Momento registrado';
   const noticeLabel=el('p',item.state==='done'?'Completada':due?noticeState:(item.notify?'Pendiente · aviso local activado':'Guardada sin aviso'));
   card.append(el('h3',item.title),el('p',item.whenLocal.replace('T',' ')+' · Bogotá'),noticeLabel);
   if(googleReady&&item.state==='open'&&!due){
    const feedback=el('p');feedback.setAttribute('role','status');
    button(card,'Enviar / actualizar en Google',async()=>{
     if(!confirm('Compartir '+detailsShared+' con Google Calendar. Duración: '+(item.studySession?.minutes??30)+' minutos. Si ya existe, se actualizará. ¿Enviar?'))return;
     const work=globalThis.Workspace?.activity.start('Enviar evento','calendar','Envío a Google Calendar confirmado por ti.');
     feedback.textContent='Consultando Google Calendar…';
     try{await googleApi(item.id,'POST');work?.finish('done','Google confirmó el evento.');}
     catch(error){feedback.textContent=error.message;work?.finish('error',error.message);throw error;}
     status.textContent=feedback.textContent='Google confirmó el evento. Verifica el calendario Cortana en Android.';
    });
    card.append(feedback);
   }
   if(item.state==='open'){button(card,'Editar',async()=>edit(item));button(card,'Completar',async()=>{await api('/'+item.id+'/complete','POST',{});await load();});}
   if(item.studySession){
    const {topic,minutes,resumeNote}=item.studySession;
    card.append(el('p','Estudiar '+topic+' · '+minutes+' min'));
    if(resumeNote)card.append(el('p','Retomar: '+resumeNote));
    const notebook=el('a',notebookUrl?'Abrir cuaderno':'Buscar cuaderno en NotebookLM');
    notebook.href=notebookUrl||'https://notebooklm.google.com/';
    notebook.target='_blank';
    notebook.rel='noopener noreferrer';
    notebook.referrerPolicy='no-referrer';
    card.append(notebook);
   }else if(item.syllabus)button(card,'Preparar encargo de estudio',()=>showBrief(item.id));
   if(item.state==='open'&&Date.parse(item.whenUtc)>Date.now()&&typeof CortanaCalendar!=='undefined'){
    const link=el('a','Preparar en Google Calendar →');link.href=CortanaCalendar.calendarDraft(item);link.target='_blank';link.rel='noopener noreferrer';link.referrerPolicy='no-referrer';card.append(link,el('p','Al abrir compartes título y fecha'+(notebookUrl?' y el enlace al cuaderno':'')+' con Google. Al guardar en Calendar, configura la notificación y comprueba que aparece en tu Android. Duración propuesta: '+(item.studySession?.minutes??30)+' minutos, editable.'));
   }
   button(card,'Eliminar',async()=>{if(!confirm('¿Eliminar esta actividad y su temario?'))return;await api('/'+item.id,'DELETE',{});if(editing===item.id)reset();brief.hidden=true;await load();});list.append(card);
   if(due&&item.notify&&item.noticeRequestedAt===null&&typeof Notification!=='undefined'&&Notification.permission==='granted'){
    const {claimed}=await api('/'+item.id+'/notice','POST',{});if(claimed)try{
     const study=item.studySession;
     const body=study?'Ahora: '+study.topic+' · '+study.minutes+' min.':'Tienes una actividad pendiente. Revisa tu agenda.';
     const notice=new Notification('Cortana',{body,tag:item.id});
     noticeLabel.textContent='Aviso local solicitado';
     notice.onclick=()=>{
      window.focus();window.Workspace?.show('agenda');
      const activity=document.getElementById(card.id);
      activity?.focus();
     };
    }catch{status.textContent='No se pudo mostrar el aviso del navegador; la actividad sigue visible aquí.';}
   }
  }
 }catch(e){status.textContent=e.message;}finally{loading=false;}}
 form.onsubmit=async e=>{e.preventDefault();save.disabled=true;const work=globalThis.Workspace?.activity.start('Guardar en Agenda','agenda','Registrando el compromiso local.');try{const input=data(),serialized=JSON.stringify(input);if(editing){await api('/'+editing,'PATCH',input);}else{if(pending&&pending.serialized!==serialized)throw Error('El contenido cambió tras un guardado sin confirmar. Restaura el texto o consulta la lista y limpia el formulario.');pending??={key:crypto.randomUUID(),serialized};await api('','POST',{...input,requestKey:pending.key});}reset();work?.finish('done','Compromiso guardado en la Agenda local.');status.textContent='Actividad guardada. Los avisos requieren mantener Cortana abierta.';await load();}catch(e){work?.finish('error','No se confirmó el guardado del compromiso.');if(e.status===400)pending=null;status.textContent=e.message;}finally{save.disabled=false;}};
 permission.onclick=async()=>{if(typeof Notification==='undefined'){status.textContent='Este navegador no ofrece avisos. Los pendientes aparecen en la agenda.';return;}try{const result=await Notification.requestPermission();status.textContent=result==='granted'?'Avisos del navegador permitidos.':'Avisos no permitidos; consulta los pendientes aquí.';await load();}catch{status.textContent='No se pudo solicitar permiso. Los pendientes siguen visibles aquí.';}};
 refresh.onclick=load;setInterval(load,15000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)load();});
 return {setAvailable(value){const changed=available!==value;available=value;panel.hidden=!value;if(value&&changed)googleState().then(load);},editFromToday(item){if(editing)throw Error('Termina la edición que está abierta en Agenda.');edit(item);window.Workspace?.show('agenda');fields.whenLocal.focus();},async completeFromToday(id){await api('/'+id+'/complete','POST',{});load();},useDraft(draft){window.Workspace?.show('agenda');if(!available)return false;if(editing||pending){status.textContent='Hay una edición o guardado pendiente. Revísalo antes de cargar otra actividad.';return false;}if(editor.open&&Object.entries(fields).some(([key,field])=>key!=='kind'&&key!=='notify'&&field.value.trim())&&!window.confirm('¿Sustituir el borrador actual de Agenda?'))return false;fill(draft);editor.open=true;status.textContent='Borrador sin guardar. Confirma título, fecha y hora antes de Guardar.';panel.scrollIntoView({block:'nearest'});fields.whenLocal.focus();return true;}};
})();
