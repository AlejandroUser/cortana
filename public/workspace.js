window.Workspace=(()=>{
 const views=['hoy','agenda','chat','memoria','seguridad','defender','estudio','iot','actividad'],$=s=>document.querySelector(s);
 const detailDialog=$('#activity-detail');let detailVersion=0;
 const more=$('#nav-more'),moreItems=$('#nav-more-items'),sheet=$('#mobile-tools-sheet');
 const narrow=window.matchMedia('(max-width: 700px)');
 const sheetItems=$('#mobile-tools-items');
 for(const item of moreItems.querySelectorAll('[data-view]'))sheetItems.append(item.cloneNode(true));
 more.onclick=()=>{
  if(!narrow.matches||sheet.open)return;
  more.focus({preventScroll:true});
  more.setAttribute('aria-expanded','true');
  sheet.showModal();
 };
 $('#mobile-tools-close').onclick=()=>sheet.close();
 const handle=sheet.querySelector('.sheet-handle');
 let swipe;
 handle.addEventListener('pointerdown',event=>{
  if(!event.isPrimary||event.button!==0)return;
  swipe={id:event.pointerId,y:event.clientY};
  handle.setPointerCapture(event.pointerId);
 });
 handle.addEventListener('pointerup',event=>{
  if(swipe?.id===event.pointerId&&event.clientY-swipe.y>56)sheet.close();
  swipe=null;
 });
 handle.addEventListener('pointercancel',()=>{swipe=null;});
 sheet.addEventListener('close',()=>{
  more.setAttribute('aria-expanded','false');
  if(narrow.matches&&sheet.contains(document.activeElement))more.focus();
 });
 sheet.addEventListener('click',event=>{
  if(event.target!==sheet)return;
  const rect=sheet.getBoundingClientRect();
  if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)sheet.close();
 });
 narrow.addEventListener('change',event=>{if(!event.matches&&sheet.open)sheet.close();});

 const quick=$('#mobile-action'),quickLabel=$('#mobile-action-label'),quickStatus=$('#mobile-action-status');
 const shortcuts={
  hoy:{target:'#today-refresh',label:'Actualizar Hoy',busy:'Actualizando Hoy…'},
  iot:{target:'#humidity-refresh',label:'Consultar sensor',busy:'Consultando sensor…'}
 };
 let shortcut;
 function updateQuick(){
  const target=shortcut&&$(shortcut.target);
  quick.hidden=!narrow.matches||!target;
  const pending=!!target?.disabled;
  const wasPending=quick.getAttribute('aria-busy')==='true';
  quick.disabled=pending;
  quick.setAttribute('aria-busy',String(pending));
  if(shortcut)quickLabel.textContent=pending?shortcut.busy:shortcut.label;
  if(!quick.hidden&&pending!==wasPending)quickStatus.textContent=pending?shortcut.busy:'Consulta terminada. Revisa el estado en pantalla.';
 }
 const observer=new MutationObserver(updateQuick);
 for(const {target} of Object.values(shortcuts)){
  const button=$(target);
  if(button)observer.observe(button,{attributes:true,attributeFilter:['disabled']});
 }
 quick.onclick=()=>{if(shortcut)$(shortcut.target)?.click();};
 narrow.addEventListener('change',updateQuick);

 detailDialog.addEventListener('close',()=>{detailVersion++;});$('#activity-detail-close').onclick=()=>detailDialog.close();$('#activity-detail-agenda').onclick=()=>{detailDialog.close();show('agenda');};
 async function showDetail(id){const version=++detailVersion,content=$('#activity-detail-content');content.textContent='Cargando actividad local…';detailDialog.showModal();try{const {item}=await read('/api/agenda/'+id);if(version!==detailVersion||!detailDialog.open)return;content.replaceChildren();for(const [tag,text] of [['h3',item.title],['p','Fecha: '+item.whenLocal.replace('T',' ')+' · Bogotá'],['p',item.state==='done'?'Completada localmente':'Pendiente en la agenda local'],['p',item.notify?'Aviso local activado; depende de que Cortana esté abierta.':'Sin aviso local.'],['p','El detalle no confirma envío a Google ni recepción en Android. El envío se realiza explícitamente desde Agenda.']]){const n=document.createElement(tag);n.textContent=text;if(text.startsWith('El detalle'))n.className='detail-note';content.append(n);}}catch{if(version===detailVersion&&detailDialog.open)content.textContent='No se pudo cargar la actividad. Puede haber cambiado o eliminado. Actualiza Hoy antes de volver a abrirla.';}}
 const contrast=$('#contrast-toggle');function applyContrast(value){document.body.classList.toggle('high-contrast',value);contrast.setAttribute('aria-pressed',String(value));}
 try{applyContrast(localStorage.getItem('cortana-contrast')==='high');}catch{}
 contrast.onclick=()=>{const value=!document.body.classList.contains('high-contrast');applyContrast(value);try{localStorage.setItem('cortana-contrast',value?'high':'normal');}catch{}};
 function show(name){
  if(!views.includes(name))return;
  if(name!=='hoy')stopBriefing();
  if(sheet.open)sheet.close();
  for(const view of views)$('#view-'+view).hidden=view!==name;
  for(const button of document.querySelectorAll('[data-view]')){
   if(button.dataset.view===name)button.setAttribute('aria-current','page');
   else button.removeAttribute('aria-current');
  }
  if(moreItems.querySelector('[aria-current]')||name==='defender')more.setAttribute('aria-current','page');
  else more.removeAttribute('aria-current');
  shortcut=shortcuts[name];
  updateQuick();
  $('#workspace-main').focus({preventScroll:true});
  window.scrollTo(0,0);
  if(name==='hoy'){refresh();workflows.refresh();}
  if(name==='iot')humidityButton?.click();
  if(name==='defender'){defenderRefresh?.click();void refreshGmail();}
  if(name==='actividad'){activity.refresh();workflows.refresh();if(eyesReady){void refreshBooks().catch(()=>{});void refreshEyesHistory();}else void loadEyes();}
 }
 for(const b of document.querySelectorAll('[data-view]'))b.onclick=()=>show(b.dataset.view);
 const humidityButton=$('#humidity-refresh');
 async function refreshHumidity(interactive=false){
  if(!humidityButton||humidityButton.disabled)return;
  const status=$('#humidity-status');
  const readings=$('#sensor-readings');
  humidityButton.disabled=true;
  const work=interactive?activity.start('Consultar sensor','iot','Solicitando la última lectura del ESP32.'):null;
  try{
   const data=await read('/api/sensors/humidity');
   activity.sensor(data);
   work?.finish(data.status==='waiting'?'action':'done',data.status==='waiting'?'Esperando la primera lectura.':data.status==='stale'?'Lectura antigua disponible.':'Lectura reciente disponible.');
   readings.hidden=data.status==='waiting';
   if(readings.hidden){status.textContent='Esperando una lectura del ESP32.';return;}
   $('#sensor-humidity-label').textContent=data.kind==='air'?'Humedad relativa':'Humedad de suelo según calibración';
   $('#sensor-humidity-value').textContent=data.humidityPct.toLocaleString('es-CO')+' %';
   $('#sensor-humidity-meter').value=data.humidityPct;
   const hasTemperature=Number.isFinite(data.temperatureC);
   $('#sensor-temperature').hidden=!hasTemperature;
   $('#sensor-temperature-value').textContent=hasTemperature?data.temperatureC.toLocaleString('es-CO')+' °C':'';
   const time=new Date(data.receivedAt).toLocaleTimeString('es-CO',{timeZone:'America/Bogota'});
   status.textContent=(data.status==='stale'?'Lectura antigua':'Última lectura')+' · '+time+' · Bogotá';
  }catch{work?.finish('error','No se pudo consultar el sensor.');readings.hidden=true;status.textContent='No se pudo consultar el sensor.';}
  finally{humidityButton.disabled=false;}
 }
 if(humidityButton)humidityButton.onclick=()=>refreshHumidity(true);
 setInterval(()=>{if(!document.hidden&&!$('#view-iot').hidden)void refreshHumidity();},5000);
 const studyCapture=$('#study-continue-capture');
 if(studyCapture)studyCapture.onclick=()=>{
  const inbox=$('[data-capture-inbox]');
  if(!inbox||inbox.hidden)return;
  show('hoy');
  inbox.open=true;
  inbox.querySelector('summary')?.focus();
 };
 for(const button of document.querySelectorAll('[data-study-tool]'))button.onclick=()=>{
  show('estudio');
  document.dispatchEvent(new CustomEvent('cortana-study-tool',{detail:button.dataset.studyTool}));
 };
 const defenderRefresh=$('#defender-refresh');
 if(defenderRefresh)defenderRefresh.onclick=async()=>{
  const status=$('#defender-status'), results=$('#defender-results');
  const answer=value=>value===true?'Activado':value===false?'Desactivado':'Dato no disponible';
  const date=value=>value?new Date(value).toLocaleString('es-CO'):'Dato no disponible';
  defenderRefresh.disabled=true;
  results.replaceChildren();
  status.textContent='Consultando Seguridad de Windows…';
  try{
   const data=await read('/api/defender/status');
   const profiles={Domain:'Dominio',Private:'Privado',Public:'Público'};
   const rows=[
    ['Servicio de Defender',answer(data.defender?.service)],
    ['Protección en tiempo real',answer(data.defender?.realtime)],
    ['Última actualización de firmas',date(data.defender?.signaturesAt)],
    ['Registros de detección en los últimos 7 días',data.detections??'Dato no disponible'],
    ...(data.firewall?.length?data.firewall.map(profile=>['Firewall · '+(profiles[profile.name]??profile.name),
     answer(profile.enabled==='True'?true:profile.enabled==='False'?false:null)]):[['Firewall','Dato no disponible']])
   ];
   for(const [name,value] of rows){
    const row=document.createElement('li');
    row.textContent=name+' · '+value;
    results.append(row);
   }
   const physical=$('#defender-physical'),events=$('#defender-events');
   physical.replaceChildren();
   const encryption={On:'Activado',Off:'Desactivado'};
   for(const [label,value] of [
    ['Cifrado de la unidad del sistema',encryption[data.physical?.encryption]??'Dato no disponible'],
    ['TPM presente',answer(data.physical?.tpm?.present)],
    ['TPM listo',answer(data.physical?.tpm?.ready)],
    ['Arranque seguro',answer(data.physical?.secureBoot)],
    ['Windows',data.windows?[data.windows.release,data.windows.build+'.'+data.windows.revision].join(' · '):'Dato no disponible'],
    ['Respaldo del PC','Sin comprobación desde este panel']
   ])appendDefender(physical,'li',label+' · '+value);
   events.replaceChildren();
   if(!Array.isArray(data.scanEvents))appendDefender(events,'li','Registro de eventos no disponible.');
   else if(!data.scanEvents.length)appendDefender(events,'li','Sin eventos en el período consultado.');
   else for(const event of data.scanEvents.slice(0,6)){
    appendDefender(events,'li',({1000:'Iniciado',1001:'Terminado',1002:'Interrumpido'})[event.event]+' · '+date(event.at));
   }
   const threats=$('#defender-threat-events');
   threats.replaceChildren();
   if(!Array.isArray(data.threatEvents))appendDefender(threats,'li','Registro de detecciones no disponible.');
   else if(!data.threatEvents.length)appendDefender(threats,'li','Sin detecciones ni acciones registradas en los últimos siete días.');
   else for(const event of data.threatEvents.slice(0,8)){
    const action=event.action?' · '+event.action:'';
    const linked=event.detectionRecord?' · detección #'+event.detectionRecord:'';
    appendDefender(threats,'li',date(event.at)+' · '+event.state+action+' · #'+event.record+linked);
   }
   status.textContent='Consulta realizada el '+date(data.checkedAt)+'.';
  }catch{
   status.textContent='No se pudo consultar Windows. Puedes revisar el estado en Seguridad de Windows.';
  }finally{defenderRefresh.disabled=false;}
 };
 function appendDefender(root,tag,text){
  const item=document.createElement(tag);item.textContent=text;root.append(item);return item;
 }
 $('#defender-radar-refresh').onclick=async event=>{
  const control=event.currentTarget,target=$('#defender-radar'),status=$('#defender-radar-status');
  control.disabled=true;status.textContent='Consultando fuentes…';
  try{
   const {sources}=await read('/api/defender/radar');
   target.replaceChildren();
   for(const source of sources){
    appendDefender(target,'h3',source.name+' · '+source.state);
    if(source.checked)appendDefender(target,'p','Última consulta: '+new Date(source.checked).toLocaleString('es-CO'));
    const list=appendDefender(target,'ul','');
    for(const item of source.items){
     const row=appendDefender(list,'li','');
     const link=appendDefender(row,'a',item.title);
     link.href=item.url;link.target='_blank';link.rel='noopener noreferrer';
     appendDefender(row,'p',(item.date?item.date+' · ':'')+item.action);
    }
   }
   status.textContent='Consulta completada.';
  }catch{status.textContent='Radar no disponible. Revisa la conexión.';}
  finally{control.disabled=false;}
 };
 async function refreshGmail(){
  const status=$('#defender-gmail-status'),list=$('#defender-gmail-results');
  try{
   const data=await read('/api/defender/gmail');
   const time=data.checkedAt?' · '+new Date(data.checkedAt).toLocaleTimeString('es-CO'):'';
   const label='Gmail · '+data.state+time;
   if(status.textContent!==label)status.textContent=label;
   list.replaceChildren();
   for(const item of data.items){
    const date=item.receivedAt?new Date(item.receivedAt).toLocaleString('es-CO')+' · ':'';
    const row=appendDefender(list,'li',date+item.verdict);
    for(const finding of item.findings)appendDefender(row,'p',finding.label);
   }
  }catch{status.textContent='No se pudo consultar el estado de Gmail.';}
 }
 setInterval(()=>{if(!$('#view-defender').hidden&&!document.hidden)void refreshGmail();},15000);
 $('#defender-mail-form').onsubmit=async event=>{
  event.preventDefault();
  const file=$('#defender-mail-file').files[0],status=$('#defender-mail-status'),list=$('#defender-mail-findings');
  const button=event.currentTarget.querySelector('button');
  list.replaceChildren();
  if(!file||file.size>256*1024){status.textContent='Selecciona un .eml de hasta 256 KiB.';return;}
  button.disabled=true;
  status.textContent='Revisando el mensaje en Cortana…';
  try{
   const bytes=new Uint8Array(await file.arrayBuffer());
   let binary='';
   for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
   const response=await fetch('/api/defender/mail',{method:'POST',headers:{
    'X-Cortana-Token':document.querySelector('meta[name="cortana-token"]').content,'Content-Type':'application/json'
   },body:JSON.stringify({eml:btoa(binary)})});
   const result=await response.json();
   if(!response.ok)throw Error(result.error);
   status.textContent=result.verdict+(result.repeated?' · mensaje ya revisado en esta sesión.':'.');
   for(const finding of result.findings)appendDefender(list,'li',finding.label);
  }catch(error){status.textContent=error.message||'No se pudo revisar el correo.';}
  finally{button.disabled=false;}
 };
 async function scanAction(control,start){
  const status=$('#defender-scan-status');
  control.disabled=true;status.textContent=start?'Enviando solicitud a Windows…':'Consultando eventos…';
  try{
   let data;
   if(start){
    const response=await fetch('/api/defender/scan',{method:'POST',headers:{
     'X-Cortana-Token':document.querySelector('meta[name="cortana-token"]').content,'Content-Type':'application/json'
    },body:JSON.stringify({confirmed:true})});
    data=await response.json();
    if(!response.ok)throw Error(data.error||'Solicitud sin confirmar.');
   }else data=await read('/api/defender/scan');
   status.textContent=data.scan?'Estado: '+data.scan.state+'.':'Cortana no tiene un análisis solicitado en esta sesión.';
   if(!start)defenderRefresh.click();
  }catch(error){status.textContent=error.message||'Windows no devolvió el resultado.';}
  finally{control.disabled=false;}
 }
 $('#defender-scan').onclick=event=>{if(window.confirm('¿Solicitar un análisis rápido de Microsoft Defender en este PC?'))scanAction(event.currentTarget,true);};
 $('#defender-scan-refresh').onclick=event=>scanAction(event.currentTarget,false);
 for(const b of document.querySelectorAll('[data-open]'))b.onclick=()=>show(b.dataset.open);
 async function read(route){const r=await fetch(route,{headers:{'X-Cortana-Token':document.querySelector('meta[name="cortana-token"]').content}});if(!r.ok)throw Error('No se pudo cargar');return r.json();}
 const briefingPlay=$('#today-briefing-play'),briefingText=$('#today-briefing-text'),briefingStatus=$('#today-briefing-status');
 const voiceSelect=$('#today-briefing-voice'),voiceHelp=$('#today-voice-help');
 const audio=$('#today-briefing-audio');
 const speech=window.speechSynthesis;
 const dora='cortana:kokoro-dora',voicePreferenceKey='cortana-briefing-voice-v2';
 const voiceId=voice=>voice.voiceURI||voice.name||voice.lang;
 const familiarFeminine=/\b(salome|helena|laura|sabina|paulina|monica|marisol|paloma|conchita|penelope|angelica)\b/i;
 let preferredVoice='',doraAvailable=false,utterance=null,audioRequest=null,audioUrl='',pauseTimer;
 try{preferredVoice=localStorage.getItem(voicePreferenceKey)||'';}catch{}
 function localVoices(){
  return (speech?.getVoices()??[]).filter(voice=>voice.localService===true&&/^es(?:[-_]|$)/i.test(voice.lang));
 }
 function preferred(voices){
  const byName=voices.filter(voice=>familiarFeminine.test((voice.name||'').normalize('NFD').replace(/\p{Diacritic}/gu,'')));
  const colombian=voice=>/^es[-_]CO$/i.test(voice.lang);
  return voices.find(voice=>voiceId(voice)===preferredVoice)??byName.find(colombian)??byName[0]??voices.find(colombian)??voices[0];
 }
 function refreshVoices(){
  const voices=localVoices(),choice=preferred(voices);
  voiceSelect.replaceChildren();
  voiceSelect.disabled=!choice&&!doraAvailable;
  voiceHelp.textContent=choice||doraAvailable?'Selecciona una voz y pulsa «Escuchar mi día» para probarla.':'Este dispositivo aún no ofrece una voz local en español.';
  if(doraAvailable){
   const option=document.createElement('option');option.value=dora;option.textContent='Kokoro Dora · generada en tu PC';voiceSelect.append(option);
  }
  for(const voice of voices){
   const option=document.createElement('option');option.value=voiceId(voice);
   option.textContent=(voice.name||voice.lang)+' · '+voice.lang;voiceSelect.append(option);
  }
  if(doraAvailable&&!voices.some(voice=>voiceId(voice)===preferredVoice))voiceSelect.value=dora;
  else if(choice)voiceSelect.value=voiceId(choice);
 }
 voiceSelect.onchange=()=>{
  preferredVoice=voiceSelect.value;
  try{localStorage.setItem(voicePreferenceKey,preferredVoice);}catch{}
  if(utterance||audioRequest||audioUrl){stopBriefing();briefingStatus.textContent='Voz cambiada. Pulsa «Escuchar mi día» para probarla.';}
 };
 speech?.addEventListener?.('voiceschanged',refreshVoices);
 $('#today-voice-options').addEventListener('toggle',refreshVoices);
 refreshVoices();
 read('/api/voice/briefing').then(result=>{doraAvailable=result.available===true;refreshVoices();}).catch(()=>{});
 function stopBriefing(){
  clearTimeout(pauseTimer);
  if(utterance){utterance=null;speech.cancel();}
  if(audioRequest){audioRequest.abort();audioRequest=null;}
  if(audioUrl){audio.pause();audio.removeAttribute('src');audio.load();URL.revokeObjectURL(audioUrl);audioUrl='';}
  audio.hidden=true;
  briefingPlay.textContent='Escuchar mi día';
 }
 audio.onended=()=>{stopBriefing();briefingStatus.textContent='Lectura terminada.';};
 async function playDora(){
  const request=new AbortController();
  audioRequest=request;
  briefingPlay.textContent='Detener lectura';
  briefingStatus.textContent='Dora está preparando tu resumen.';
  try{
   const token=document.querySelector('meta[name="cortana-token"]').content;
   const response=await fetch('/api/voice/briefing',{method:'POST',signal:request.signal,
    headers:{'Content-Type':'application/json','X-Cortana-Token':token},body:JSON.stringify({text:briefingText.textContent})});
   if(!response.ok||!response.headers.get('content-type')?.startsWith('audio/wav'))throw Error('Audio no disponible');
   const blob=await response.blob();
   if(audioRequest!==request)return;
   audioUrl=URL.createObjectURL(blob);audio.src=audioUrl;audio.hidden=false;
   briefingStatus.textContent='Audio de Dora listo.';
   await audio.play().catch(()=>{if(audioRequest===request)briefingStatus.textContent='Audio listo. Pulsa Reproducir en el control de audio.';});
  }catch{
   if(audioRequest===request){stopBriefing();briefingStatus.textContent='Dora no pudo preparar el audio. Puedes elegir una voz del dispositivo o leer el resumen.';}
  }finally{if(audioRequest===request)audioRequest=null;}
 }
 function interruptBriefing(){
  if(!utterance&&!audioRequest&&!audioUrl)return false;
  stopBriefing();briefingStatus.textContent='Lectura detenida.';return true;
 }
 document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&interruptBriefing())event.preventDefault();
 });
 briefingPlay.onclick=()=>{
  if(interruptBriefing())return;
  if(doraAvailable&&voiceSelect.value===dora){playDora();return;}
  const voice=preferred(localVoices());
  if(!voice||typeof window.SpeechSynthesisUtterance!=='function'){
   briefingStatus.textContent='No hay una voz local en español disponible. Puedes leer el resumen.';
   return;
  }
  const segmenter=new Intl.Segmenter('es',{granularity:'sentence'});
  const blocks=briefingText.textContent.split('\n\n').flatMap(block=>
   [...segmenter.segment(block)].map(({segment},index)=>({text:segment.trim(),pause:index===0?1200:420})));
  function speakBlock(index){
   const current=new window.SpeechSynthesisUtterance(blocks[index].text);
   current.voice=voice;current.lang=voice.lang;current.rate=0.94;current.pitch=1;
   const finish=message=>{if(utterance!==current)return;utterance=null;briefingPlay.textContent='Escuchar mi día';briefingStatus.textContent=message;};
   current.onend=()=>{
    if(utterance!==current)return;
    if(index+1===blocks.length)finish('Lectura terminada.');
    else pauseTimer=setTimeout(()=>{if(utterance===current)speakBlock(index+1);},blocks[index+1].pause);
   };
   current.onerror=()=>finish('No se pudo reproducir el audio. Puedes leer el resumen.');
   utterance=current;
   try{speech.speak(current);}catch{finish('No se pudo reproducir el audio. Puedes leer el resumen.');}
  }
  briefingPlay.textContent='Detener lectura';briefingStatus.textContent='Leyendo el resumen.';
  speakBlock(0);
 };
 let briefingAgenda;
 let briefingNews=[];
 const reflections=[
  ['Marco Aurelio','Meditaciones, V.1','https://www.gutenberg.org/ebooks/2680','No necesitas esperar a tener ganas para empezar. Elige una tarea y dale cinco minutos.'],
  ['Epicteto','Manual, §1','https://www.gutenberg.org/ebooks/45109','Separa lo que puedes decidir de lo que depende de otros. Haz hoy una cosa que sí esté en tus manos.'],
  ['Aristóteles','Ética nicomáquea, II.1','https://classics.mit.edu/Aristotle/nicomachaen.2.ii.html','El hábito toma forma con la práctica. Repite hoy el paso del ejercicio que quieres dominar.'],
  ['Séneca','Cartas a Lucilio, I','https://www.gutenberg.org/cache/epub/60831/pg60831-images.html','Parte del tiempo se pierde sin que lo notemos. Reserva diez minutos para una tarea antes de mirar el teléfono.'],
  ['Marco Aurelio','Meditaciones, IV.3','https://www.gutenberg.org/ebooks/2680','Haz una pausa para ordenar tus pensamientos. Escribe qué necesita tu atención y elige por dónde empezar.'],
  ['Epicteto','Manual, §5','https://www.gutenberg.org/ebooks/45109','Distingue el hecho de la interpretación que haces de él. Antes de reaccionar, anota qué sabes con certeza.'],
  ['Aristóteles','Ética nicomáquea, II.6','https://classics.mit.edu/Aristotle/nicomachaen.2.ii.html','La medida adecuada depende de la situación. Ajusta el tamaño de tu próxima tarea al tiempo del que dispones.']
 ];
 function renderBriefing(open){
  briefingAgenda=open;
  stopBriefing();briefingStatus.textContent='';
  briefingPlay.disabled=false;
  open=open??[];
  const now=new Date();
  const options={timeZone:'America/Bogota'};
  const day=new Intl.DateTimeFormat('sv-SE',options).format(now);
  const clock=new Intl.DateTimeFormat('es-CO',{...options,hour:'numeric',minute:'2-digit'});
  const date=new Intl.DateTimeFormat('es-CO',{...options,weekday:'long',day:'numeric',month:'long'});
  const next=open.find(item=>!item.studySession&&item.whenLocal.startsWith(day)&&Date.parse(item.whenUtc)>now.getTime());
  const study=open.find(item=>item.studySession);
  const short=value=>{const text=value.replace(/\s+/g,' ').trim();return text.length>140?text.slice(0,139)+'…':text;};
  const lines=['Buenos días, qué gusto saludarte. Hoy es '+date.format(now)+'. Veamos cómo empieza tu día.'];
  lines.push(next?'A las '+clock.format(new Date(next.whenUtc))+' tienes '+short(next.title)+'.':briefingAgenda===null
   ?'No pude consultar tu agenda.':'Por ahora tienes el resto del día libre de compromisos en Agenda.');
  const reflectionIndex=Math.floor(Date.parse(day)/86400000)%reflections.length;
  const [author,work,source,reflection]=reflections[reflectionIndex];
  const reflectionSource=$('#briefing-reflection-source');
  if(reflectionSource){reflectionSource.href=source;reflectionSource.textContent=author+' · '+work;}
  lines.push('Una idea inspirada en '+author+'. '+reflection);
  if(study){
   const timing=Date.parse(study.whenUtc)<=now.getTime()?'Si hoy necesitas otro horario, puedes moverla desde aquí.':'La tienes el '+date.format(new Date(study.whenUtc))+' a las '+clock.format(new Date(study.whenUtc))+'.';
   lines.push('Para tu estudio, tienes '+short(study.studySession.topic)+'. Son '+study.studySession.minutes+' minutos. '+timing+' Para empezar: '+short(study.studySession.exercise));
  }
  const marketTitles=briefingNews.filter(section=>section.kind==='market').slice(0,2).map(section=>
   section.item.title.replace('+','más ').replace(/(?<=: )-/,'menos '));
  if(marketTitles.length)lines.push('Mercado global, últimos datos publicados. '+marketTitles.join('. ')+'.');
  for(const section of briefingNews.filter(section=>section.kind!=='market')){
   const title=short(section.item.title).replace(/[.]$/, '');
   const sentence=section.category+', '+section.source+': '+title+'.';
   const implication=section.item.impact??section.item.outlook??section.item.reason??'';
   const length=lines.join('\n\n').length;
   if(length+sentence.length<860){
    lines.push(length+sentence.length+implication.length<860 && implication ? sentence+' '+implication : sentence);
   }
  }
  lines.push('Que tengas un buen día.');
  briefingText.textContent=lines.join('\n\n');
 }
 const newsButton=$('#briefing-news-refresh'),newsStatus=$('#briefing-news-status'),newsItems=$('#briefing-news-items');
 newsButton.onclick=async()=>{
  newsButton.disabled=true;
  newsStatus.textContent='Consultando fuentes públicas…';
  try{
   const {checkedAt,sections}=await read('/api/briefing/news');
   const rows=sections.map(section=>{
    const row=document.createElement('li');
    const label=section.category+' · '+section.source;
    if(section.status==='ready'){
     const item=section.item;
     const link=document.createElement('a');
     link.href=item.url;link.target='_blank';link.rel='noopener noreferrer';link.textContent=item.title;
     const calendarDate=item.validOn??item.observedOn;
     const timestamp=calendarDate?calendarDate+'T12:00:00Z':item.publishedAt;
     const date=new Intl.DateTimeFormat('es-CO',{dateStyle:'medium',timeZone:'America/Bogota'}).format(new Date(timestamp));
     row.append(label+' · '+(item.validOn?'Vigente el ':item.observedOn?'Dato del ':'')+date+' — ',link);
     for(const [heading,value] of [['En contexto',item.context??item.reason],['Posible impacto económico y bursátil',item.impact],['Posible uso',item.outlook]]){
      if(!value)continue;
      const detail=document.createElement('p');
      const label=document.createElement('strong');
      label.textContent=heading+': ';
      detail.append(label,value);
      row.append(detail);
     }
    }else row.textContent=label+' · '+(section.status==='empty'?(section.kind==='indicator'?'Sin dato vigente.':
     section.kind==='market'?'Sin datos recientes comparables.':'Sin novedades recientes.'):'Fuente no disponible.');
    return row;
   });
   briefingNews=sections.filter(section=>section.status==='ready');
   newsItems.replaceChildren(...rows);
   const clock=new Intl.DateTimeFormat('es-CO',{hour:'numeric',minute:'2-digit',timeZone:'America/Bogota'}).format(new Date(checkedAt));
   newsStatus.textContent='Última consulta: '+clock+' · Bogotá.';
  }catch{
   briefingNews=[];
   newsItems.replaceChildren();
   newsStatus.textContent='No se pudieron consultar las noticias. Puedes volver a intentarlo.';
  }finally{
   if(briefingAgenda!==undefined)renderBriefing(briefingAgenda);
   newsButton.disabled=false;
  }
 };
 function renderStudy(item){
  const panel=$('#today-study'),content=$('#today-study-content');
  panel.hidden=!item;
  content.replaceChildren();
  if(!item)return;
  const session=item.studySession;
  const add=(tag,text)=>{const node=document.createElement(tag);node.textContent=text;content.append(node);return node;};
  add('h3',item.title);
  const due=Date.parse(item.whenUtc)<=Date.now();
  add('p',(due?'Pendiente desde ':'')+item.whenLocal.replace('T',' · ')+' · Bogotá · '+session.minutes+' min');
  const link=add('a','Abrir material');
  link.className='today-study-primary';
  link.href=session.resource;link.target='_blank';link.rel='noopener noreferrer';link.referrerPolicy='no-referrer';
  add('p',session.exercise);
  add('p','Para terminar: '+session.evidence);
  const move=add('button','Mover sesión');move.type='button';
  const done=add('button','Marcar hecha');done.type='button';
  const status=add('p','');status.setAttribute('role','status');
  move.onclick=()=>{try{window.AgendaPanel.editFromToday(item);}catch(error){status.textContent=error.message;}};
  done.onclick=async()=>{
   done.disabled=true;move.disabled=true;
   try{await window.AgendaPanel.completeFromToday(item.id);await refresh();}
   catch(error){status.textContent=error.message;}
   finally{done.disabled=false;move.disabled=false;}
  };
 }
 let loading=false;
 async function refresh(){if(loading)return;loading=true;$('#today-refresh').disabled=true;try{const {items}=await read('/api/agenda');const now=new Date();
 const day=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Bogota'});
 const today=day.format(now);
 const tomorrow=new Date(Date.parse(today+'T00:00:00Z')+86400000).toISOString().slice(0,10);
 const open=items.filter(i=>i.state==='open'&&[today,tomorrow].includes(i.whenLocal?.slice(0,10)));renderStudy(open.find(item=>item.studySession));renderBriefing(open);$('#today-count').textContent=String(open.length);$('#today-items').replaceChildren();$('#today-status').textContent=open.length?'Hora de Bogotá.':'Sin pendientes para hoy ni mañana.';for(const item of open){const row=document.createElement('article');row.className='upcoming-row';const date=document.createElement('span');date.className='date-block';date.textContent=item.whenLocal.replace('T',' · ');const title=document.createElement('h3');title.textContent=item.title;const state=document.createElement('p');state.textContent=Date.parse(item.whenUtc)<=Date.now()?'Fecha pasada · pendiente de revisar':'Pendiente · guardada en este PC';const detail=document.createElement('div');detail.append(title,state);const go=document.createElement('button');go.textContent='Ver detalle';go.className='quiet-button';go.onclick=()=>showDetail(item.id);row.append(date,detail,go);$('#today-items').append(row);}}catch{renderStudy(null);renderBriefing(null);$('#today-count').textContent='—';$('#today-status').textContent='No se pudo leer la agenda. Actualiza para intentarlo de nuevo.';}finally{loading=false;$('#today-refresh').disabled=false;}
 try{const g=await read('/api/google-calendar');$('#today-google').textContent=g.authorized&&g.calendarReady?'Calendario configurado':'Pendiente de configurar';}catch{$('#today-google').textContent='Estado no disponible';}}
 $('#today-date').textContent=new Intl.DateTimeFormat('es-CO',{weekday:'long',day:'numeric',month:'long',timeZone:'America/Bogota'}).format(new Date()).toUpperCase();$('#today-refresh').onclick=refresh;shortcut=shortcuts.hoy;updateQuick();refresh();
 $('#nav-new-chat').onclick=()=>{
  show('chat');
  const reset=$('#reset');
  if(reset.disabled)return;
  if($('#messages').childElementCount && !window.confirm('¿Iniciar otra conversación? Se cerrará la conversación actual.'))return;
  reset.click();
 };
 const activity=(()=>{
  const connections={
   ollama:{view:'chat',label:'Ollama',action:'Abrir conversación local'},
   gmail:{label:'Gmail',action:'Abrir Gmail',url:'https://mail.google.com/'},
   bolt:{view:'chat',label:'Bolt',action:'Preparar borrador local'},
   groq:{view:'chat',label:'Groq',action:'Preparar consulta externa'},
   estudio:{view:'estudio',label:'Biblioteca',action:'Abrir Biblioteca'},
   notebook:{view:'estudio',label:'NotebookLM',action:'Abrir NotebookLM',url:'https://notebook.google.com/'},
   agenda:{view:'agenda',label:'Agenda',action:'Abrir Agenda'},
   calendar:{view:'agenda',label:'Google Calendar',action:'Abrir Google Calendar',url:'https://calendar.google.com/calendar/'},
   iot:{view:'iot',label:'ESP32',action:'Abrir Sensores ESP32'}
  };
  const nodes=[...document.querySelectorAll('[data-connection]')];
  const groqNode=nodes.find(node=>node.dataset.connection==='groq');
  const observed=new Map([['gmail',{state:'action',label:'Uso manual',detail:'Abre Gmail con la cuenta que elijas en el navegador.'}],['notebook',{state:'action',label:'Uso manual',detail:'Cortana prepara el encargo. Tú decides qué abrir y qué compartir en NotebookLM.'}]]);
  const active=new Map();
  const network=$('#activity-network'),feed=$('#activity-feed'),refreshButton=$('#activity-refresh');
  const open=$('#connection-open'),detail=$('#connection-detail');
  const panel=$('#connection-panel'),title=$('#connection-title'),checkedAt=$('#connection-time');
  const sheet=$('#connection-sheet'),sheetOpen=$('#connection-sheet-open'),networkStatus=$('#network-status');
  const routeDialog=$('#activity-route'),routeOpen=$('#activity-route-open');
  const compact=window.matchMedia('(max-width:700px)');
  const empty=$('#activity-empty'),clearFilter=$('#activity-clear-filter');
  const edges=[...network.querySelectorAll('[data-edge]')];
  const core=network.querySelector('.network-core');
  core.onclick=()=>{
   show('chat');
   $('#question').focus();
  };
  const lines=network.querySelector('.network-lines');
  function positionEdges(){
   if(!network.clientWidth||network.dataset.mode!=='map')return;
   lines.setAttribute('viewBox','0 0 '+network.clientWidth+' '+network.clientHeight);
   const x=core.offsetLeft+core.offsetWidth/2;
   const y=core.offsetTop+core.offsetHeight/2;
   for(const edge of edges){
    const first=edge.dataset.edge.split(' ')[0];
    const group=network.querySelector('[data-connection="'+first+'"]').closest('.network-group');
    const left=group.offsetLeft;
    const right=left+group.offsetWidth;
    const side=right<x||left>x;
    const endX=side?(right<x?right:left):left+group.offsetWidth/2;
    const endY=side?group.offsetTop+group.offsetHeight/2:group.offsetTop<y?group.offsetTop+group.offsetHeight:group.offsetTop;
    const midX=(x+endX)/2;
    const midY=(y+endY)/2;
    const curve=side?[midX,y,midX,endY]:[x,midY,endX,midY];
    edge.setAttribute('d',`M ${x} ${y} C ${curve.join(' ')} ${endX} ${endY}`);
   }
  }
  if('ResizeObserver' in window){
   const layoutObserver=new ResizeObserver(positionEdges);
   for(const element of [network,core,...network.querySelectorAll('.network-group')])layoutObserver.observe(element);
  }
  if('IntersectionObserver' in window){
   new IntersectionObserver(([entry])=>{
    network.classList.toggle('is-in-view',entry.isIntersecting);
   },{threshold:.5}).observe(core);
  }else network.classList.add('is-in-view');
  let selected=null,selectedCard=null,checking=false;
  const modes=[...document.querySelectorAll('[data-map-mode]')];
  for(const mode of modes)mode.onclick=()=>{
   network.dataset.mode=mode.dataset.mapMode;
   for(const control of modes)control.setAttribute('aria-pressed',String(control===mode));
   renderConnections();
  };
  function showProgress(){
   for(const card of feed.children)card.hidden=!!selected&&!card.dataset.route.split(' ').includes(selected);
   const filtered=!!selected;
   clearFilter.hidden=!filtered;
   $('#progress-heading').textContent=filtered?'Progreso · '+connections[selected].label:'Progreso';
   empty.hidden=[...feed.children].some(card=>!card.hidden);
   empty.textContent=filtered?'Esta conexión todavía no tiene actividad en la sesión.':'Aquí aparecerán las consultas y acciones que realices durante esta sesión.';
  }
  function set(id,state,label,detailText,needsAttention=false){
   observed.set(id,{state,label,detail:detailText,checkedAt:new Date(),needsAttention});
   renderConnections();
  }
  function renderConnections(){
   const attention=[];
   for(const node of nodes){
    if(node.hidden)continue;
    const id=node.dataset.connection, inUse=active.has(id);
    const latest=observed.get(id);
    node.dataset.state=inUse?'running':latest?.state??'unknown';
    node.querySelector('small').textContent=inUse?'En uso':latest?.label??(id==='bolt'?'Borradores de estudio':'Por consultar');
    node.setAttribute('aria-pressed',String(selected===id));
    if(!inUse&&latest&&(latest.state==='offline'||latest.state==='unknown'||latest.needsAttention)){
     attention.push(connections[id].label+' ('+latest.label+')');
    }
   }
   const attentionText=$('#network-attention');
   attentionText.hidden=!attention.length;
   attentionText.querySelector('summary').textContent=attention.length===1?'1 conexión para revisar':attention.length+' conexiones para revisar';
   const notices=attentionText.querySelector('ul');
   if(notices.textContent!==attention.join('')){
    notices.replaceChildren(...attention.map(label=>{
     const item=document.createElement('li');
     item.textContent=label;
     return item;
    }));
   }
   const route=selectedCard?.dataset.route.split(' ')??[];
   for(const edge of edges){
    const ids=edge.dataset.edge.split(' ');
    edge.dataset.edgeState=ids.some(id=>active.has(id))?'running':ids.some(id=>route.includes(id))?selectedCard.dataset.progress:ids.includes(selected)?'selected':'idle';
   }
   for(const node of nodes)node.classList.toggle('is-traced',route.includes(node.dataset.connection));
   const working=active.size>0||feed.querySelector('[data-progress="running"]')!==null;
   const state=working?'working':checking?'checking':observed.get('ollama')?.state??'unknown';
   network.dataset.coreState=state;
   const status={working:'Operación en curso',checking:'Consultando conexiones',ready:'Motor local disponible',offline:'Motor local sin conexión',unknown:'Motor local sin confirmar'}[state]??'Motor local sin confirmar';
   if(networkStatus.textContent!==status)networkStatus.textContent=status;
   if(selected){
    const item=observed.get(selected);
    title.textContent=$('#connection-sheet-title').textContent=connections[selected].label+' · '+(active.has(selected)?'En uso':item?.label??'Por consultar');
    detail.textContent=$('#connection-sheet-detail').textContent=active.has(selected)?'Cortana está realizando una operación con esta herramienta.':item?.detail??'Estado pendiente de consulta.';
    checkedAt.textContent=$('#connection-sheet-time').textContent=item?.checkedAt?'Última comprobación · '+item.checkedAt.toLocaleString('es-CO',{timeZone:'America/Bogota'})+' Bogotá':'';
    open.textContent=sheetOpen.textContent=connections[selected].action;
   }
   if(routeDialog.open&&selectedCard)renderRoute(selectedCard);
  }
  function selectCard(card){
   if(selectedCard)selectedCard.classList.remove('is-traced');
   selectedCard=card;
   if(card)card.classList.add('is-traced');
  }
  function returnToNode(){
   nodes.find(node=>node.dataset.connection===selected)?.focus();
  }
  clearFilter.onclick=()=>{
   returnToNode();
   selected=null;
   panel.hidden=true;
   showProgress();
   renderConnections();
  };
  function openConnection(id){
   const connection=connections[id];
   if(connection.url){
    window.open(connection.url,'_blank','noopener,noreferrer');
    return;
   }
   show(connection.view);
   if(id==='groq'||id==='bolt'){
    const editor=$('#question');
    if(!editor.value.trim())editor.value=id==='bolt'?'/estudiar ':'/especialista ';
    editor.focus();
   }
  }
  for(const node of nodes)node.onclick=()=>{
   selectCard(null);
   selected=node.dataset.connection;
   showProgress();
   renderConnections();
   if(compact.matches){if(!sheet.open)sheet.showModal();}
   else{
    panel.hidden=false;
    title.focus();
   }
  };
  $('#connection-close').onclick=()=>{panel.hidden=true;returnToNode();};
  open.onclick=()=>{if(selected)openConnection(selected);};
  sheetOpen.onclick=()=>{
   sheet.close();
   if(selected)openConnection(selected);
  };
  compact.addEventListener('change',event=>{
   if(event.matches){
    if(panel.contains(document.activeElement))returnToNode();
    panel.hidden=true;
   }else if(sheet.open){
    sheet.close();
    panel.hidden=false;
   }
  });
  function sensor(data){
   if(data.status==='waiting')set('iot','action','Sin lectura','El servidor aún no tiene lecturas del ESP32.',true);
   else {
    const received=new Date(data.receivedAt);
    const time=Number.isNaN(received.getTime())?'': ' · '+received.toLocaleTimeString('es-CO',{timeZone:'America/Bogota'})+' Bogotá';
    const stale=data.status==='stale';
    const measurement=Number.isFinite(data.humidityPct)?' Humedad: '+data.humidityPct.toLocaleString('es-CO')+' %.':'';
    const temperature=Number.isFinite(data.temperatureC)?' Temperatura: '+data.temperatureC.toLocaleString('es-CO')+' °C.':'';
    set('iot',stale?'action':'ready',stale?'Lectura antigua':'Lectura reciente',(stale?'Última lectura guardada':'Lectura recibida')+time+'.'+measurement+temperature,stale);
   }
  }
  const unavailable=id=>set(id,'unknown','Sin confirmar','No se pudo comprobar el estado en esta consulta.');
  async function refresh(){
   if(checking)return;
   checking=true;
   refreshButton.disabled=true;
   refreshButton.textContent='Consultando…';
   renderConnections();
   await Promise.allSettled([
    read('/api/health').then(data=>{
     set('ollama',data.ready?'ready':'offline',data.ready?'Disponible':'Sin conexión',data.ready?'El motor local respondió a la comprobación de salud.':'Cortana no confirmó el motor local.');
     groqNode.hidden=data.specialistsAvailable!==true;
     if(!groqNode.hidden&&!['Respondió','Rechazó solicitud','Sin respuesta','Respuesta incompleta'].includes(observed.get('groq')?.label)){
      set('groq','action','Especialista externo','Consultas técnicas, de estudio y redacción con /especialista. Cortana pide autorización antes de enviar el texto a Groq.');
     }
     set('bolt','idle','Borradores de estudio','Con /estudiar, Bolt prepara en el PC un borrador para Agenda. NotebookLM sigue siendo el espacio para consultar las fuentes y elaborar el plan.');
     set('estudio',data.studyAvailable?'ready':'offline',data.studyAvailable?'Disponible':'Desactivada','Estado local de la Biblioteca según el servidor.');
     set('agenda',data.agendaAvailable?'ready':'offline',data.agendaAvailable?'Disponible':'Desactivada','Estado local de Agenda según el servidor.');
    }).catch(()=>['ollama','estudio','agenda'].forEach(unavailable)),
    read('/api/google-calendar').then(data=>{
     const ready=data.authorized===true&&data.calendarReady===true;
     set('calendar','action',ready?'Configurado':'Por configurar',ready?'El calendario está configurado. El envío requiere confirmación en Agenda.':'La configuración de calendario no está completa.',!ready);
    }).catch(()=>unavailable('calendar')),
    read('/api/sensors/humidity').then(sensor).catch(()=>unavailable('iot'))
   ]);
   checking=false;
   refreshButton.disabled=false;
   refreshButton.textContent='Consultar conexiones';
   renderConnections();
  }
  refreshButton.onclick=refresh;
  const names={running:'En curso',done:'Completado',action:'Requiere tu acción',error:'Sin confirmar'};
  function renderRoute(card){
   const labels=card.dataset.route.split(' ').filter(Boolean).map(id=>connections[id].label);
   $('#activity-route-title').textContent=card.querySelector('h3').textContent;
   $('#activity-route-state').textContent=names[card.dataset.progress];
   $('#activity-route-connections').textContent=labels.length?'Herramientas relacionadas · '+labels.join(', '):'';
   const steps=[...card.querySelectorAll('ol > li')].map(step=>step.cloneNode(true));
   $('#activity-route-steps').replaceChildren(...steps);
   routeOpen.textContent=card.dataset.progress==='action'?'Continuar en el espacio':'Abrir espacio';
  }
  function start(title,id,description,view=connections[id]?.view??'chat'){
   const card=document.createElement('article'),head=document.createElement('div'),heading=document.createElement('h3');
   const badge=document.createElement('span'),steps=document.createElement('ol'),go=document.createElement('button');
   badge.className='activity-badge';heading.textContent=title;head.append(heading,badge);
   go.type='button';go.className='quiet-button';go.textContent='Abrir espacio';go.onclick=()=>show(view);
   const actions=document.createElement('div'),trace=document.createElement('button');
   trace.type='button';trace.className='quiet-button trace-route';trace.textContent='Ver ruta';trace.setAttribute('aria-haspopup','dialog');
   trace.onclick=()=>{
    selectCard(card);
    renderRoute(card);
    renderConnections();
    routeOpen.onclick=()=>{routeDialog.close();show(view);};
    routeDialog.showModal();
   };
   actions.className='progress-actions';actions.append(trace,go);
   card.dataset.route=id??'';
   card.className='progress-card';card.append(head,steps,actions);
   function include(connection){
    const route=card.dataset.route.split(' ').filter(Boolean);
    if(!connections[connection]||route.includes(connection))return;
    card.dataset.route=[...route,connection].join(' ');
    showProgress();renderConnections();
   }
   function step(text){const item=document.createElement('li');item.textContent=text;steps.append(item);}
   function phase(state){card.dataset.progress=state;badge.textContent=names[state];}
   phase('running');step(description);
   feed.prepend(card);showProgress();
   if(id)active.set(id,(active.get(id)??0)+1);
   renderConnections();
   return {include,connect(connection){
    if(id||card.dataset.progress!=='running')return;
    id=connection;active.set(id,(active.get(id)??0)+1);include(connection);
   },finish(state,text){
    if(card.dataset.progress!=='running')return;
    phase(state);step(text);
    if(id){const count=active.get(id);if(count>1)active.set(id,count-1);else active.delete(id);}
    const old=[...feed.children].filter(item=>item.dataset.progress!=='running');
    for(const item of old.slice(8)){
     if(item===selectedCard&&routeDialog.open)continue;
     if(item===selectedCard)selectCard(null);
     item.remove();
    }
    showProgress();
    renderConnections();
   }};
  }
  return {start,refresh,sensor,set};
 })();
 const workflows=(()=>{
  const form=$('#workflow-start'),panel=$('#workflow-panel'),list=$('#workflow-items'),status=$('#workflow-status');
  const summary=$('#workflow-summary'),resume=$('#workflow-resume'),submit=form.querySelector('button[type=submit]');
  let pending,timer,version=0;
  async function request(route='',method='GET',body){
   const response=await fetch('/api/workflows'+route,{method,headers:{'X-Cortana-Token':document.querySelector('meta[name="cortana-token"]').content,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});
   if(!response.ok){
    const data=await response.json().catch(()=>null);
    throw Error(data?.error||'No se pudo confirmar el flujo.');
   }
   return response.json();
  }
  function button(card,label,action){
   const control=document.createElement('button');
   control.type='button';control.className='quiet-button';control.textContent=label;
   control.onclick=async()=>{control.disabled=true;try{await action();}catch(error){status.textContent=error.message;}finally{control.disabled=false;}};
   card.append(control);
  }
  function render(items){
   const drafts=new Map([...list.querySelectorAll('textarea')].map(field=>[field.dataset.workflow,field.value]));
   list.replaceChildren();
   const ready=items.filter(item=>item.state==='por revisar'||(item.review_at&&item.review_at<=Date.now()));
   summary.hidden=resume.hidden=!ready.length;
   summary.textContent=ready.length?ready.length+' flujos con una acción para retomar.':'';
   for(const item of items){
    const card=document.createElement('article'),heading=document.createElement('h3');
    card.className='progress-card';heading.textContent=item.title+' · '+item.state;card.append(heading);
    function line(text){const p=document.createElement('p');p.textContent=text;card.append(p);}
    line(item.reference);
    if(item.result){line(item.result.next);line(item.result.criterion);}
    if(item.evidence)line(item.evidence);
    if(item.review_at){
     const date=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Bogota',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(item.review_at));
     line('Repaso propuesto para el '+date+' · Bogotá');
     button(card,'Preparar en Agenda',()=>{
      const tomorrow=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Bogota',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(Date.now()+86400000));
      if(!globalThis.AgendaPanel?.useDraft({title:'Repaso · '+item.title,whenLocal:(date<tomorrow?tomorrow:date)+'T18:00',kind:'activity',notify:true}))throw Error('Revisa el estado de Agenda.');
     });
    }
    if(item.state==='por revisar'){
     const label=document.createElement('label'),evidence=document.createElement('textarea');
     label.textContent='Evidencia o corrección';evidence.maxLength=800;evidence.dataset.workflow=item.id;evidence.value=drafts.get(item.id)??'';label.append(evidence);card.append(label);
     button(card,'Cerrar flujo',async()=>{await request('/'+item.id,'PATCH',{action:'cerrar',evidence:evidence.value});await refresh();});
    }
    if(['en cola','preparando','por revisar'].includes(item.state)){
     button(card,'Cancelar flujo',async()=>{if(!window.confirm('¿Cancelar este flujo?'))return;await request('/'+item.id,'PATCH',{action:'cancelar'});await refresh();});
    }
    list.append(card);
   }
  }
  async function refresh(){
   clearTimeout(timer);
   const current=++version;
   try{
    const {items}=await request();
    if(current!==version)return;
    panel.hidden=false;
    render(items);
    status.textContent=items.length?'':'Todavía no hay flujos.';
    if(items.some(item=>['en cola','preparando'].includes(item.state)))timer=setTimeout(refresh,900);
   }catch{
    if(current===version){status.textContent='Flujos sin conexión. Vuelve a consultar al recuperar la red.';}
   }
  }
  form.onsubmit=async event=>{
   event.preventDefault();submit.disabled=true;
   const value={recipe:$('#workflow-recipe').value,title:$('#workflow-title').value,reference:$('#workflow-reference').value};
   const fingerprint=JSON.stringify(value);
   if(pending?.fingerprint!==fingerprint)pending={fingerprint,key:crypto.randomUUID()};
   try{
    await request('','POST',{...value,key:pending.key});
    pending=null;form.reset();await refresh();
   }catch(error){status.textContent=error.message;}finally{submit.disabled=false;}
  };
  $('#workflow-refresh').onclick=refresh;
  resume.addEventListener('click',()=>{panel.open=true;panel.scrollIntoView({block:'start'});});
  window.addEventListener('online',()=>{if(!$('#view-actividad').hidden||!$('#view-hoy').hidden)refresh();});
  refresh();
  return {refresh};
 })();
 const pcEyesPanel=$('#pc-eyes-panel');
 if(pcEyesPanel){
  const list=$('#pc-eyes-list'), select=$('#pc-eyes-window');
  const observe=$('#pc-eyes-observe'), focus=$('#pc-eyes-focus');
  const status=$('#pc-eyes-status'), result=$('#pc-eyes-result');
  const targets=new Map();
  let busy=false;

  function updateControls(){
   list.disabled=busy;
   select.disabled=busy||targets.size===0;
   observe.disabled=focus.disabled=busy||!targets.has(select.value);
  }

  function clearWindows(){
   targets.clear();
   select.replaceChildren(new Option('Elige una ventana',''));
  }

  async function request(action,id){
   const headers={'X-Cortana-Token':document.querySelector('meta[name="cortana-token"]').content};
   const options={headers};
   if(id!==undefined){
    options.method='POST';
    headers['Content-Type']='application/json';
    options.body=JSON.stringify({id});
   }
   const response=await fetch('/api/pc-eyes/'+action,options);
   const data=await response.json().catch(()=>null);
   if(!response.ok||!data)throw Error(data?.error||'No se pudo comunicar con Ojos del PC.');
   return data;
  }

  async function run(message,operation){
   if(busy)return;
   busy=true;
   result.hidden=true;
   status.textContent=message;
   updateControls();
   try{
    await operation();
   }catch(error){
    clearWindows();
    status.textContent=error.message+' Pulsa Buscar ventanas para volver a elegir.';
   }finally{
    busy=false;
    updateControls();
   }
  }

  list.onclick=()=>run('Buscando ventanas del Bloc de notas…',async()=>{
   clearWindows();
   const {windows}=await request('windows');
   for(const [index, window] of windows.entries()){
    const key=String(index);
    targets.set(key,window.id);
    select.append(new Option(window.title,key));
   }
   status.textContent=targets.size?'Elige una ventana de la lista.':'No hay ventanas habilitadas. Abre el Bloc de notas en el PC y vuelve a buscar.';
  });

  select.onchange=()=>{
   result.hidden=true;
   status.textContent=targets.has(select.value)?'Ventana elegida. Puedes observarla o enfocarla.':'Elige una ventana de la lista.';
   updateControls();
  };

  function useWindow(action){
   if(!targets.has(select.value))return;
   const id=targets.get(select.value);
   const focusing=action==='focus';
   return run(focusing?'Enfocando la ventana…':'Observando la ventana…',async()=>{
    const {title,controls=[],focused}=await request(action,id);
    $('#pc-eyes-title').textContent=title;
    const controlsText=$('#pc-eyes-controls');
    controlsText.hidden=focusing;
    if(!focusing){
     const labels=new Map([['Edit','campo de texto'],['Document','documento'],['Button','botón'],['MenuBar','barra de menús'],['MenuItem','elemento de menú'],['Tab','grupo de pestañas'],['TabItem','pestaña'],['ToolBar','barra de herramientas'],['Text','texto'],['Pane','panel']]);
     const roles=controls.map(({role})=>labels.get(role.split('.').at(-1))||role);
     controlsText.textContent=roles.length?'Tipos de controles accesibles: '+roles.join(', '):'Sin controles accesibles en el resultado.';
    }
    result.hidden=false;
    if(focusing){
     clearWindows();
     status.textContent=(focused===true?'Ventana enfocada en el PC.':'No se confirmó el foco de la ventana.')+' Pulsa Buscar ventanas para elegir de nuevo.';
    }else{
     status.textContent='Observación completada.';
    }
   });
  }

  observe.onclick=()=>useWindow('observe');
  focus.onclick=()=>useWindow('focus');
 }
 const eyesPanel=$('#eyes-panel'),eyesTarget=$('#eyes-target'),eyesStatus=$('#eyes-status');
 const eyesDraft=$('#eyes-draft'),eyesResult=$('#eyes-result');
 let eyesReady=false,eyesBusy=false,eyesLoading;
 async function eyesRequest(action='',body){
  const response=await fetch('/api/eyes'+action,{method:body?'POST':'GET',headers:{
   'X-Cortana-Token':document.querySelector('meta[name="cortana-token"]').content,'Content-Type':'application/json'
  },...(body?{body:JSON.stringify(body)}:{})});
  const data=await response.json();
  if(!response.ok){
   const error=Error(data.error||'No se confirm\u00f3 la operaci\u00f3n.');
   error.status=response.status;throw error;
  }
  return data;
 }
 let eyesHistoryVersion=0;
 async function refreshEyesHistory(){
  const version=++eyesHistoryVersion;
  const section=$('#eyes-operations'),itemsBox=$('#eyes-history-items'),status=$('#eyes-history-status');
  try{
   const {items}=await eyesRequest('/operations');
   if(version!==eyesHistoryVersion)return;
   const fragment=document.createDocumentFragment();
   for(const item of items){
    const row=document.createElement('article');
    eyesLine(row,'h3',item.destination);
    eyesLine(row,'p','Orden '+item.id+' · '+item.state);
    eyesLine(row,'p',new Date(item.startedAt).toLocaleString()+' · '+(item.mode.startsWith('google')?'Google':'Local'));
    const inspect=eyesLine(row,'button','Ver consulta');
    inspect.type='button';inspect.className='quiet-button';
    inspect.onclick=()=>eyeOperation(inspect,'Abriendo consulta…',async()=>{
     eyesPanel.open=true;
     const detail=await eyesRequest('/operations/'+encodeURIComponent(item.id));
     eyesDraft.replaceChildren();
     eyesResult.replaceChildren();
     if(detail.result)renderNotebookResult(detail,detail.result);
     else eyesLine(eyesResult,'p','Consulta en curso. Actualiza las consultas para comprobar el resultado.');
     const title=document.createElement('h3');
     title.textContent=detail.destination+' · '+detail.state;
     title.tabIndex=-1;
     const question=document.createElement('p');question.textContent=detail.question;
     eyesResult.prepend(title,question);
     title.focus();
    });
    fragment.append(row);
   }
   itemsBox.replaceChildren(fragment);
   status.textContent=items.length?'':'Aún no hay consultas confirmadas.';
   section.hidden=false;
  }catch(error){
   if(version!==eyesHistoryVersion)return;
   if(error.status===404){section.hidden=true;return;}
   section.hidden=false;
   status.textContent='No se pudo actualizar el historial. Comprueba la conexión y pulsa Actualizar consultas.';
  }
 }
 $('#eyes-history-refresh').onclick=refreshEyesHistory;
 window.addEventListener('online',()=>{if(eyesReady&&!$('#view-actividad').hidden)void refreshEyesHistory();});
 function loadEyes(){
  if(eyesReady)return Promise.resolve();
  if(!eyesLoading)eyesLoading=(async()=>{
   const {targets,notebookAvailable}=await eyesRequest();
   if(notebookAvailable)$('#eyes-mode').append(new Option('Gemini Notebook · cuaderno de prueba','google'));
   eyesTarget.replaceChildren(...targets.map(target=>new Option(target.name,target.id)));
   eyesReady=true;eyesPanel.hidden=false;
   void refreshEyesHistory();
   refreshBooks().catch(()=>{});
  })().catch(()=>{}).finally(()=>{eyesLoading=null;});
  return eyesLoading;
 }
 async function prepareStudyQuestion(text){
  const question=$('#eyes-question');
  if(typeof text!=='string'||!text.trim()||text.length>question.maxLength)throw Error('La pregunta debe tener hasta '+question.maxLength+' caracteres. La idea sigue en la bandeja.');
  await loadEyes();
  if(!eyesReady)throw Error('Ojos de Cortana no está disponible.');
  if(eyesBusy)throw Error('Espera a que termine la operación actual de Ojos.');
  if(question.value.trim()&&question.value!==text&&!window.confirm('¿Sustituir el texto actual de la pregunta?'))return;
  if(question.value!==text)eyesDraft.replaceChildren();
  question.value=text;
  show('actividad');
  eyesPanel.open=true;
  eyesStatus.textContent='Borrador preparado. Revisa la pregunta antes de enviarla.';
  question.focus();
 }
 function eyesLine(container,tag,text){
  const line=document.createElement(tag);line.textContent=text;container.append(line);return line;
 }
 async function eyeOperation(button,message,work){
  if(eyesBusy)return;
  eyesBusy=true;button.disabled=true;eyesStatus.textContent=message;
  try{await work();eyesStatus.textContent='';}
  catch(error){eyesStatus.textContent=error.message+' Revisa el estado antes de volver a enviar.';}
  finally{eyesBusy=false;button.disabled=false;}
 }
 $('#eyes-observe').onsubmit=event=>{
  event.preventDefault();
  eyeOperation(event.currentTarget.querySelector('button'),'Leyendo en Edge…',async()=>{
   const result=await eyesRequest('/observe',{target:eyesTarget.value});
   eyesResult.replaceChildren();
   eyesLine(eyesResult,'h3',result.title);
   const link=eyesLine(eyesResult,'a','Abrir fuente');
   link.href=result.url;link.target='_blank';link.rel='noopener noreferrer';
   eyesLine(eyesResult,'p',result.excerpt);
   if(result.headings.length){
    const toc=eyesLine(eyesResult,'ul','');
    for(const item of result.headings)eyesLine(toc,'li',item);
   }
   const bytes=Uint8Array.from(atob(result.capture),char=>char.charCodeAt(0));
   const bitmap=await createImageBitmap(new Blob([bytes],{type:'image/jpeg'}));
   const canvas=document.createElement('canvas');
   canvas.width=bitmap.width;canvas.height=bitmap.height;
   canvas.setAttribute('aria-label','Captura de la página consultada');
   canvas.textContent='Captura de la página consultada.';
   canvas.getContext('2d').drawImage(bitmap,0,0);
   bitmap.close();eyesResult.append(canvas);
  });
 };
 function offerStudyActions(draft,result){
  if(!result.text||!['recuperado','completado'].includes(result.state))return;
  const group=document.createElement('div');
  eyesResult.append(group);
  const agenda=eyesLine(group,'button','Preparar repaso en Agenda');
  agenda.type='button';
  agenda.onclick=()=>globalThis.AgendaPanel?.useDraft({title:'Repaso · '+draft.destination,kind:'activity',notify:true});
  const choose=eyesLine(group,'button','Guardar en Biblioteca');
  choose.type='button';
  choose.onclick=()=>eyeOperation(choose,'Consultando materias…',async()=>{
   const {items}=await read('/api/study/courses');
   choose.remove();
   if(!items.length){eyesLine(group,'p','Crea una materia en Biblioteca para guardar el resultado.');return;}
   const picker=document.createElement('select');
   picker.setAttribute('aria-label','Materia para el resultado');
   picker.append(...items.map(item=>new Option(item.title,item.id)));
   group.append(picker);
   const save=eyesLine(group,'button','Confirmar guardado local');
   save.type='button';
   save.onclick=()=>eyeOperation(save,'Guardando el resultado local…',async()=>{
    const response=await fetch('/api/study/results',{method:'POST',headers:{
     'X-Cortana-Token':document.querySelector('meta[name="cortana-token"]').content,'Content-Type':'application/json'
    },body:JSON.stringify({courseId:picker.value,source:'NotebookLM',content:result.text+'\nCuaderno: '+result.url+'\nCitas: '+result.citations.join(' · ')})});
    if(!response.ok)throw Error('No se confirmó el guardado en Biblioteca.');
    picker.remove();save.remove();
    eyesLine(group,'p','Resultado en Biblioteca · sin verificar.');
   });
  });
 }
 function renderNotebookResult(draft,result){
  eyesResult.replaceChildren();
  eyesLine(eyesResult,'h3',result.state);
  eyesLine(eyesResult,'p',result.answer||result.text||result.reason);
  for(const citation of result.citations||[])eyesLine(eyesResult,'p',typeof citation==='string'?citation:citation.label+' · '+citation.reference);
  if(result.url){
   const link=eyesLine(eyesResult,'a','Abrir cuaderno');
   link.href=result.url;link.target='_blank';link.rel='noopener noreferrer';
  }
  offerStudyActions(draft,result);
  eyesDraft.replaceChildren();
  if(draft.mode.startsWith('google')&&result.state==='sin confirmar'){
   const recover=eyesLine(eyesDraft,'button','Comprobar historial sin reenviar');
   recover.type='button';
   recover.onclick=()=>eyeOperation(recover,'Revisando el historial de Google…',async()=>{
    try{renderNotebookResult(draft,await eyesRequest('/recover',{id:draft.id}));}
    finally{void refreshEyesHistory();}
   });
  }
 }
 $('#eyes-notebook').onsubmit=event=>{
  event.preventDefault();
  eyeOperation(event.currentTarget.querySelector('button'),'Preparando la pregunta…',async()=>{
   const draft=await eyesRequest('/prepare',{question:$('#eyes-question').value,mode:$('#eyes-mode').value});
   eyesDraft.replaceChildren();
   eyesLine(eyesDraft,'h3',draft.destination+(draft.mode.startsWith('google')?' · Google':' · local'));
   eyesLine(eyesDraft,'p',draft.question);
   const confirm=eyesLine(eyesDraft,'button',draft.mode.startsWith('google')?'Confirmar consulta en Google':'Confirmar consulta ficticia');
   confirm.type='button';
   confirm.onclick=()=>eyeOperation(confirm,'Consultando el cuaderno…',async()=>{
    confirm.remove();
    try{renderNotebookResult(draft,await eyesRequest('/execute',{id:draft.id}));}
    finally{void refreshEyesHistory();}
   });
  });
 };
 const bookStatus=$('#book-status'),bookReview=$('#book-review'),bookHistory=$('#book-history');
 let bookAuthorized=false;
 async function bookRequest(action='',body){
  const response=await fetch('/api/notebooks'+action,{method:body?'POST':'GET',headers:{
   'X-Cortana-Token':document.querySelector('meta[name="cortana-token"]').content,'Content-Type':'application/json'
  },...(body?{body:JSON.stringify(body)}:{})});
  const data=await response.json();
  if(!response.ok)throw Error(data.error||'No se confirmó el cambio.');
  return data;
 }
 function bookButton(container,label,handler){
  const button=eyesLine(container,'button',label);
  button.type='button';
  button.onclick=()=>bookAction(button,handler);
  return button;
 }
 async function bookAction(button,handler){
  button.disabled=true;bookStatus.textContent='Consultando…';
  try{await handler();}catch(error){bookStatus.textContent=error.message;}
  finally{button.disabled=false;}
 }
 function renderBookJobs(jobs,activeIds){
  bookHistory.replaceChildren();
  const labels={ACTIVE:'Lista',READY:'Lista',PROCESSING:'Procesando',FAILED:'No importada',PENDING:'Pendiente',STATE_UNSPECIFIED:'Sin confirmar'};
  for(const job of jobs){
   const section=document.createElement('section');
   eyesLine(section,'h3',job.title+' · '+job.state);
   for(const source of job.sources)eyesLine(section,'p',source.title+' · '+(labels[source.state]??source.state));
   if(job.notebook&&activeIds.has(job.notebook.id)){
    const link=eyesLine(section,'a','Abrir cuaderno');
    link.href=job.notebook.url;link.target='_blank';link.rel='noopener noreferrer';
    bookButton(section,'Verificar importación',async()=>{
     await bookRequest('/refresh',{id:job.id});
     await refreshBooks();bookStatus.textContent='Estado de las fuentes consultado.';
    });
   }
   bookHistory.append(section);
  }
 }
 async function refreshBooks(){
  const data=await bookRequest();
  bookAuthorized=data.authorizationStored;
  const mode=$('#eyes-mode'),selected=mode.value;
  for(const option of [...mode.options])if(option.value.startsWith('google:'))option.remove();
  if(data.browsingEnabled)for(const item of data.items)mode.append(new Option(item.title,'google:'+item.id));
  $('#book-register').hidden=!data.browsingEnabled;
  if([...mode.options].some(option=>option.value===selected))mode.value=selected;
  $('#eyes-books').hidden=false;
  $('#book-sync').hidden=!bookAuthorized;
  renderBookJobs(data.history,new Set(data.items.map(item=>item.id)));
  const linked=$('#book-linked');
  linked.replaceChildren();
  if(data.items.length)eyesLine(linked,'h3','Cuadernos vinculados');
  for(const item of data.items)bookButton(linked,'Quitar vínculo · '+item.title,async()=>{
   await bookRequest('/unlink',{id:item.id});
   await refreshBooks();
   bookStatus.textContent='Vínculo retirado de Cortana.';
  });
  const resume=$('#book-drafts');
  resume.replaceChildren();
  if(data.drafts?.length){
   eyesLine(resume,'h3','Búsquedas guardadas');
   for(const draft of data.drafts)bookButton(resume,'Retomar · '+draft.title,()=>renderBookDraft(draft));
  }
 }
 $('#book-sync').onclick=event=>bookAction(event.currentTarget,async()=>{
  const result=await bookRequest('/sync',{});
  await refreshBooks();
  bookStatus.textContent='Cuadernos consultados: '+result.checked+'. Retirados: '+result.removed+'. Sin verificar: '+result.unverified+'.';
 });
 $('#book-register').onsubmit=event=>{
  event.preventDefault();
  const form=event.currentTarget;
  bookAction(form.querySelector('button'),async()=>{
   const item=await bookRequest('/register',{title:$('#book-link-title').value,url:$('#book-link-url').value});
   await refreshBooks();$('#eyes-mode').value='google:'+item.id;
   form.reset();bookStatus.textContent='Cuaderno añadido. Cortana verificará su título al abrirlo.';
  });
 };
 function renderBookDraft(draft){
  bookReview.replaceChildren();
   eyesLine(bookReview,'h3',draft.title);
   eyesLine(bookReview,'p','Elige tres fuentes. Abre los DOI para revisar el contenido y el acceso.');
   const picks=[];
   for(const source of draft.sources){
    const row=document.createElement('div'),label=document.createElement('label'),check=document.createElement('input');
    check.type='checkbox';check.value=source.id;label.append(check,' '+source.title+' · '+[source.authors.join(', '),source.year].filter(Boolean).join(' · '));
    const link=eyesLine(row,'a','Ver publicación');
    link.href=source.url;link.target='_blank';link.rel='noopener noreferrer';
    row.prepend(label);bookReview.append(row);picks.push(check);
   }
   if(!draft.sources.length){bookStatus.textContent='Crossref no devolvió publicaciones para esa consulta.';return;}
   if(!bookAuthorized)eyesLine(bookReview,'p','Autoriza Gemini Notebook en el PC para crear el cuaderno e importar las fuentes.');
   else if(draft.sources.length>=3)bookButton(bookReview,'Confirmar creación con tres fuentes',async()=>{
    const selected=picks.filter(check=>check.checked).map(check=>check.value);
    if(selected.length!==3)throw Error('Selecciona tres fuentes.');
    const job=await bookRequest('/commit',{id:draft.id,selected});
    await refreshBooks();
    if(job.notebook)$('#eyes-mode').value='google:'+job.notebook.id;
    bookReview.replaceChildren();
    bookStatus.textContent=job.notebook?'Cuaderno confirmado. Revisa el estado de cada fuente.':'Creación sin confirmar. Comprueba Gemini Notebook antes de repetir.';
   });
   bookStatus.textContent=draft.sources.length+' resultados académicos para revisar.';
 }
 $('#book-research').onsubmit=event=>{
  event.preventDefault();
  bookAction(event.currentTarget.querySelector('button'),async()=>{
   const draft=await bookRequest('/prepare',{topic:$('#book-topic').value,title:$('#book-title').value});
   renderBookDraft(draft);
   await refreshBooks();
  });
 };
 if(new URLSearchParams(location.search).get('view')==='defender'){
  document.title='Cortana Defender';
  document.body.classList.add('defender-window');
  show('defender');
 }
 return {show,activity,prepareStudyQuestion};
})();
