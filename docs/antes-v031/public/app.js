const $=s=>document.querySelector(s);
const token=$('meta[name="cortana-token"]').content;
let session=crypto.randomUUID();
async function api(route,method='GET',body) {
  const r=await fetch(route,{method,headers:{'X-Cortana-Token':token,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
  const data=await r.json(); if(!r.ok) throw Error(data.error||'No se pudo completar la acción.'); return data;
}
function say(text,role='assistant') {const a=document.createElement('article');a.className='message '+role;a.textContent=text;$('#messages').append(a);a.scrollIntoView({block:'nearest',behavior:'smooth'});}
function clearConversation() {session=crypto.randomUUID();$('#messages').replaceChildren();say('Conversación reiniciada. Los recuerdos confirmados permanecen en el panel.');}
function notice(text,error=false){$('#notice').textContent=text;$('#notice').className=error?'error':'';}
async function memories(){const {items}=await api('/api/memories');$('#count').textContent=items.length;$('#memories').replaceChildren();
  if(!items.length){const p=document.createElement('p');p.className='empty';p.textContent='Aún no hay recuerdos. Guarda uno para retomar tus temas.';$('#memories').append(p);}
  for(const m of items){const card=document.createElement('article');card.className='memory';const meta=document.createElement('small');meta.textContent=m.scope+' · '+new Date(m.created_at*1000).toLocaleDateString('es-CO');const text=document.createElement('p');text.textContent=m.content;const actions=document.createElement('div');actions.className='actions';
    const edit=document.createElement('button');edit.textContent='Corregir';edit.onclick=async()=>{const content=prompt('Corrige este recuerdo. Se retirarán el anterior y sus resúmenes derivados.',m.content);if(content===null)return;try{await api('/api/memories/'+m.id,'PATCH',{content});clearConversation();await memories();notice('Recuerdo corregido. Se reinició el contexto para no reutilizar la versión anterior.');}catch(e){notice(e.message,true);}};
    const remove=document.createElement('button');remove.textContent='Olvidar';remove.onclick=async()=>{if(!confirm('¿Eliminar este recuerdo y sus resúmenes derivados? La conversación temporal también se reiniciará.'))return;try{await api('/api/memories/'+m.id,'DELETE',{});clearConversation();await memories();notice('Recuerdo eliminado de Cortana. No modifica documentos o cuentas de origen.');}catch(e){notice(e.message,true);}};
    actions.append(edit,remove);card.append(meta,text,actions);$('#memories').append(card);}
}
$('#remember').onsubmit=async e=>{e.preventDefault();try{await api('/api/memories','POST',{content:$('#memory').value,category:$('#category').value,scope:$('#scope').value});$('#memory').value='';await memories();notice('Guardado por tu solicitud explícita.');}catch(err){notice(err.message,true);}};
$('#chat').onsubmit=async e=>{e.preventDefault();const message=$('#question').value.trim();if(!message)return;say(message,'user');$('#question').value='';$('#send').disabled=true;$('#activity').textContent='Cortana está preparando su respuesta…';try{const d=await api('/api/chat','POST',{message,session});session=d.session;say(d.reply);if(d.saved)await memories();$('#activity').textContent=d.elapsedSeconds?`Respuesta local · ${d.elapsedSeconds} s`:'Recuerdo guardado';}catch(err){say(err.message,'error');$('#activity').textContent='Puedes volver a intentar';}finally{$('#send').disabled=false;$('#question').focus();}};
$('#question').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();if(!$('#send').disabled)$('#chat').requestSubmit();}};
$('#reset').onclick=async()=>{try{await api('/api/reset','POST',{session});clearConversation();}catch(e){notice(e.message,true);}};
async function health(){try{const d=await api('/api/health');$('#status').textContent=d.ready?'● Motor local listo':'○ Motor pendiente';$('#status').classList.toggle('ready',d.ready);}catch{$('#status').textContent='Sin conexión al servidor';}}
memories().catch(e=>notice(e.message,true));health();setInterval(health,30000);
