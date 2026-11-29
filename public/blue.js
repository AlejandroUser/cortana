// Panel exclusivamente de campañas ficticias; no comparte estado con Bandit/chat.
const BluePanel=(()=>{
  let available=false,initialized=false,version=0,page=1,pages=1,filter='active',timer=null,reading=false,again=false,posting=false,pendingKey=null;
  const cards=new Map(),actions=new Set(),errors=new Map();
  const states={running:'En ejecución',cancelling:'Cancelación en curso',completed:'Completado',cancelled:'Cancelado',failed:'Falló',timed_out:'Tiempo agotado'};
  const terminal=s=>['completed','cancelled','failed','timed_out'].includes(s);
  const $=s=>document.querySelector(s);
  const node=(tag,text,parent)=>{const n=document.createElement(tag);n.textContent=text;if(parent)parent.append(n);return n;};
  const status=text=>{if($('#blue-status'))$('#blue-status').textContent=text;};
  function controls(){if(!initialized)return;$('#blue-start').disabled=!available||posting;$('#blue-start').textContent=pendingKey?'Confirmar el mismo encargo Blue':'Iniciar campaña ficticia';$('#blue-filter').disabled=!available;$('#blue-prev').disabled=!available||page<=1;$('#blue-next').disabled=!available||page>=pages;}
  function init(){
    const root=$('#blue-panel');if(!root||initialized)return;initialized=true;
    node('h2','Blue · eventos ficticios',root);
    node('p','Solo diez eventos de ensayo. Coincidencia, sin coincidencia y desconocido no acreditan infección ni seguridad de tu equipo. Archivar no borra datos ni garantiza liberar disco.',root);
    const start=node('button','Iniciar campaña ficticia',root);start.id='blue-start';start.type='button';start.onclick=create;
    const refresh=node('button','Actualizar',root);refresh.type='button';refresh.onclick=()=>{if(available)load();};
    const label=node('label','Vista de campañas',root);label.htmlFor='blue-filter';
    const select=node('select','',root);select.id='blue-filter';for(const [value,text]of [['active','Principal'],['archived','Archivados'],['all','Todos']]){const o=node('option',text,select);o.value=value;}
    select.value='active';select.onchange=()=>change(select.value,1);
    const pagination=node('p','',root);pagination.id='blue-page';
    const prev=node('button','Anterior',root);prev.id='blue-prev';prev.type='button';prev.onclick=()=>{if(page>1)change(filter,page-1);};
    const next=node('button','Siguiente',root);next.id='blue-next';next.type='button';next.onclick=()=>{if(page<pages)change(filter,page+1);};
    const message=node('p','',root);message.id='blue-status';message.setAttribute('role','status');message.setAttribute('aria-atomic','true');
    const list=node('div','',root);list.id='blue-jobs';
    node('p','La clave de un encargo pendiente solo queda en esta página. Recargar/cerrar la pierde: revisa el historial antes de iniciar otro. No se reenvían solicitudes automáticamente.',root);
  }
  function summary(parent,result){
    parent.replaceChildren();
    if(result?.tool!=='blue-sigma'||result.scope!=='fixed-synthetic-events'||result.mode!=='fixed_synthetic_campaign'||!Array.isArray(result.results)){node('p','Resultado sin formato confirmado; no se interpreta como seguridad.',parent);return;}
    const labels={match:'Coincidencia',no_match:'Sin coincidencia',unknown:'Desconocido'},counts={match:0,no_match:0,unknown:0};
    for(const r of result.results)if(Object.hasOwn(counts,r.status))counts[r.status]++;
    node('p',`${result.results.length} casos recibidos · Coincidencia: ${counts.match} · Sin coincidencia: ${counts.no_match} · Desconocido: ${counts.unknown}`,parent);
    if(result.results.length!==10)node('p','La campaña no contiene los diez casos esperados. No se infieren los que faltan.',parent);
    const details=node('details','',parent);node('summary','Ver casos y evidencia',details);
    const reasons={rule_matched:'La regla coincide',rule_not_matched:'La regla no coincide',missing_fields:'Faltan datos',invalid_fields:'Tipo o tamaño de dato inválido',invalid_record:'Registro inválido',unsupported_fields:'Campos no admitidos',unsupported_value:'Valor no admitido',out_of_scope:'Fuera del alcance de esta regla',engine_error:'El motor no pudo evaluar el evento'};
    for(const [i,r]of result.results.entries()){
      node('h4',`Caso ${r.caseId||r.case_id||i+1}: ${labels[r.status]||'Estado no reconocido'}`,details);
      node('p','Motivo: '+String(reasons[r.reason]??r.reason??'No indicado'),details);
      node('p',`Reglas: ${Array.isArray(r.ruleIds)&&r.ruleIds.length?r.ruleIds.join(', '):'sin reglas coincidentes'} · Motor: ${typeof r.engine==='string'?r.engine:JSON.stringify(r.engine??'no indicado')} · Versión: ${r.engineVersion||r.version||'no indicada'}`,details);
      node('p','SHA-256 regla: '+String(r.ruleSha256??'no indicado'),details);
    }
    node('p','El trabajo completado y sus controles de ensayo no certifican seguridad del equipo. Estos resultados son ficticios.',parent);
  }
  function show(job){
    if(!job||typeof job.id!=='string'||!Object.hasOwn(states,job.status))throw Error('Estado Blue no válido.');
    let c=cards.get(job.id);
    if(c&&((terminal(c.status)&&c.status!==job.status)||(c.status==='cancelling'&&job.status==='running')))return;
    if(!c){
      const element=node('article','',$('#blue-jobs'));element.className='memory';node('h3','Campaña '+job.id,element);
      const state=node('p','',element),error=node('p','',element);error.className='error';
      const cancel=node('button','Solicitar cancelación',element);cancel.type='button';cancel.onclick=()=>mutate(job.id,'cancel');
      const read=node('button','Consultar ID',element);read.type='button';read.onclick=()=>detail(job.id);
      const archive=node('button','Archivar',element);archive.type='button';archive.onclick=()=>mutate(job.id,cards.get(job.id).archived?'restore':'archive');
      const download=node('button','Exportar resumen JSON',element);download.type='button';download.onclick=()=>exportJob(job.id);
      const output=node('div','',element);c={element,state,error,cancel,read,archive,download,output,status:null};cards.set(job.id,c);
    }
    c.status=job.status;c.archived=job.archived===true;c.state.textContent=states[job.status];c.error.textContent=errors.get(job.id)||'';
    c.cancel.disabled=!available||actions.has(job.id)||terminal(job.status)||job.status==='cancelling';
    c.archive.hidden=c.download.hidden=!terminal(job.status);c.archive.textContent=c.archived?'Restaurar':'Archivar';
    c.read.disabled=c.archive.disabled=c.download.disabled=!available||actions.has(job.id);
    const content=JSON.stringify([job.status,job.result,job.error]);if(content!==c.content){c.content=content;if(job.status==='completed')summary(c.output,job.result);else c.output.textContent=job.error||'';}
  }
  function schedule(){clearTimeout(timer);timer=null;if(available)timer=setTimeout(load,2000);}
  async function load(){
    if(!available||reading)return;reading=true;const v=version;
    try{const data=await api(`/api/blue/jobs?page=${page}&pageSize=20&archived=${filter}`);if(!available||v!==version)return;
      if(!Array.isArray(data.items))throw Error('Lista inválida');const ids=new Set(data.items.map(j=>j.id));
      for(const [id,c]of cards)if(!ids.has(id)){c.element.remove();cards.delete(id);}
      for(const job of data.items){show(job);$('#blue-jobs').append(cards.get(job.id).element);}
      pages=Math.max(1,data.totalPages||1);$('#blue-page').textContent=`Página ${page} de ${pages} · ${data.total??data.items.length} campañas · 20 por página. Una activa y 100 no archivadas como máximo.`;controls();
      if(!data.items.length&&!pendingKey)status('Esta página no contiene campañas. Cambia vista o vuelve a la página anterior.');
      else if($('#blue-status').textContent==='Cargando vista Blue…')status('Vista Blue actualizada.');
    }catch{if(v===version)status('No se pudo actualizar Blue. La vista puede estar desactualizada; solo se reintenta lectura.');}
    finally{reading=false;if(again&&available){again=false;load();}else schedule();}
  }
  function refresh(){if(reading)again=true;else load();}
  function change(f,p){if(!available)return;filter=f;page=p;++version;cards.clear();$('#blue-jobs').replaceChildren();controls();status('Cargando vista Blue…');refresh();}
  async function create(){
    if(!available||posting)return;if(!pendingKey)pendingKey=crypto.randomUUID();const key=pendingKey,v=version;posting=true;controls();
    try{const {job}=await api('/api/blue/jobs','POST',{}, {'Idempotency-Key':key});if(!job||typeof job.id!=='string'||!Object.hasOwn(states,job.status))throw Error('Confirmación Blue inválida.');pendingKey=null;
      if(available&&v===version){status('Campaña confirmada: '+job.id+' · '+states[job.status]);refresh();}
    }catch{if(available&&v===version)status('Encargo sin confirmar. Usa «Confirmar el mismo encargo Blue» con la misma clave. No recargues: la clave solo está en RAM. Tras recarga revisa historial antes de iniciar otro.');}
    finally{posting=false;controls();}
  }
  function errorFor(id,text){errors.set(id,text);if(cards.has(id))cards.get(id).error.textContent=text;}
  async function detail(id){const v=version;if(!available||!cards.has(id))return;try{const {job}=await api('/api/blue/jobs/'+encodeURIComponent(id));if(available&&v===version&&cards.has(id)){show(job);status('Estado confirmado: '+states[cards.get(id).status]);}}catch{errorFor(id,'No se pudo consultar este ID. No se ha iniciado otro encargo.');}}
  async function mutate(id,action){
    const c=cards.get(id);if(!available||!c||actions.has(id))return;
    if(action==='cancel'&&(terminal(c.status)||c.status==='cancelling'))return;if(action!=='cancel'&&!terminal(c.status))return;
    actions.add(id);c.cancel.disabled=c.archive.disabled=c.download.disabled=true;const v=version;
    status(action==='cancel'?'Cancelación solicitada; falta confirmación terminal.':'Solicitando cambio de archivo; conserva datos.');
    try{const {job}=await api('/api/blue/jobs/'+encodeURIComponent(id)+'/'+action,'POST',{});errors.delete(id);
      if(available&&v===version){if(action==='cancel'){if(cards.has(id))show(job);status('Estado confirmado: '+states[job.status]);}else{++version;refresh();status('Archivo actualizado. Los datos se conservan.');}}
    }catch{errorFor(id,'Cambio sin confirmar. Consulta el ID antes de repetir; no se reenvía automáticamente.');}
    finally{actions.delete(id);if(cards.has(id)){const current=cards.get(id);current.cancel.disabled=!available||terminal(current.status)||current.status==='cancelling';current.archive.disabled=current.download.disabled=!available;}}
  }
  async function exportJob(id){
    const c=cards.get(id);if(!available||!c||!terminal(c.status)||actions.has(id))return;actions.add(id);let url,link;
    try{const r=await fetch('/api/blue/jobs/'+encodeURIComponent(id)+'/export',{headers:{'X-Cortana-Token':document.querySelector('meta[name="cortana-token"]').content}});
      if(!r.ok)throw Error();const data=await r.json();if(data.formatVersion!==1||data.scope!=='fixed-synthetic-events'||data.job?.id!==id||!terminal(data.job.status))throw Error();
      url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));link=node('a','',document.body);link.href=url;link.download='cortana-blue-'+id.replace(/[^a-zA-Z0-9-]/g,'')+'.json';link.click();errors.delete(id);status('Descarga Blue solicitada localmente.');
    }catch{errorFor(id,'No se pudo exportar Blue. No se repite la descarga automáticamente.');}
    finally{if(link)link.remove();if(url)setTimeout(()=>URL.revokeObjectURL(url),1000);actions.delete(id);}
  }
  function setAvailable(value){
    const next=value===true;if(next===available)return;available=next;++version;const root=$('#blue-panel');if(!root)return;
    root.hidden=!available;init();controls();clearTimeout(timer);timer=null;if(available)refresh();
  }
  return {setAvailable};
})();
