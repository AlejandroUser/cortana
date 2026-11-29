/* Genera un borrador local. Solo al pulsar el enlace se comparte título/fecha con Google. */
(function(scope){
 const bogotaDay=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Bogota',year:'numeric',month:'2-digit',day:'2-digit'});
 function activeAgendaItems(items,now=Date.now()){
  const today=bogotaDay.format(now);
  return items.filter(item=>item.kind!=='activity'||item.studySession||item.whenLocal.slice(0,10)>=today);
 }
 function studyNotebookUrl(value){
  if(typeof value!=='string'||value.length>500)return '';
  let url;
  try{url=new URL(value.trim());}catch{return '';}
  if(!url||!['https://notebooklm.google.com','https://notebook.google.com'].includes(url.origin)||url.username||url.password||
     !/^\/notebook\/[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\/?$/i.test(url.pathname))return '';
  return url.origin+url.pathname.replace(/\/$/,'');
 }
 function studyCalendarLink(item){
  const url=studyNotebookUrl(item.studySession?.notebookUrl);
  return url?'\nCuaderno de estudio: '+url:'';
 }
 function calendarDraft(item){
  const start=new Date(item.whenUtc);if(!Number.isFinite(start.getTime()))throw Error('Fecha inválida.');
  const minutes=item.studySession?.minutes??30;
  const stamp=d=>d.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z');
  const url=new URL('https://calendar.google.com/calendar/r/eventedit');
  url.searchParams.set('action','TEMPLATE');url.searchParams.set('text',item.title);
  url.searchParams.set('dates',stamp(start)+'/'+stamp(new Date(start.getTime()+minutes*60000)));
  url.searchParams.set('stz','America/Bogota');url.searchParams.set('etz','America/Bogota');
  url.searchParams.set('details','Preparado desde Cortana. Duración propuesta: '+minutes+' minutos; ajusta antes de guardar. Configura la notificación para tu celular. Los cambios en Cortana no se sincronizan automáticamente.'+studyCalendarLink(item));
  return url.href;
 }
 scope.CortanaCalendar={calendarDraft,activeAgendaItems,studyNotebookUrl,studyCalendarLink};
})(typeof window==='undefined'?module.exports:window);
