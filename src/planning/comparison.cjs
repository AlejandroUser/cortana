// Borrador a partir de declaraciones explícitas; no valida viabilidad ni ejecuta el plan.
const keys=['objetivo','opciones','recursos','protocolo','cierre','pendientes'];
const template='/plan comparar\nObjetivo: ...\nOpciones: opción A; opción B\nRecursos: recursos confirmados\nProtocolo: cómo se compararán\nCierre: entregable verificable\nPendientes: ninguno, o datos por confirmar';
const unresolved=s=>!s||/^(?:\.{3}|pendiente|por definir|sin confirmar|no definido|no elegido)$/i.test(s.trim());
function buildDraft(text){
 const lines=text.trim().split(/\r?\n/);if(!/^\/plan\s+comparar$/i.test(lines.shift()))throw Error('Usa /plan comparar y los campos del formulario.');
 const fields={};
 for(const line of lines){if(!line.trim())continue;const match=line.match(/^([^:]+):\s*(.*)$/);if(!match)throw Error('Cada campo debe tener nombre y dos puntos.');const key=match[1].trim().toLowerCase();if(!keys.includes(key)||Object.hasOwn(fields,key))throw Error('Campo desconocido o repetido.');if(match[2].length>700)throw Error('Campo demasiado largo.');fields[key]=match[2].trim();}
 const missing=keys.slice(0,5).filter(k=>unresolved(fields[k]));
 const options=(fields.opciones||'').split(';').map(s=>s.trim()).filter(Boolean);
 if(!missing.includes('opciones')&&(options.length!==2||options.some(unresolved)||options[0].toLowerCase()===options[1].toLowerCase()))missing.push('dos opciones distintas');
 const pending=fields.pendientes;
 if(!pending||!/^ningun[oa]s?$/i.test(pending))missing.push('confirmar pendientes'+(pending?': '+pending:''));
 const common={tool:'comparison-draft',scope:'user-declared-only',executable:false,verified:false};
 if(missing.length)return {...common,status:'needs_information',missing,steps:[],reply:'Faltan datos para proponer la comparación: '+missing.join('; ')+'.\nCompleta solo lo que sepas; lo pendiente mantiene el borrador sin generar.\n\n'+template};
 const steps=[
  'Confirmar el alcance declarado: '+fields.objetivo+'. Opciones: '+options.join(' y ')+'.',
  'Revisar que los recursos declarados sean suficientes: '+fields.recursos+'. Protocolo propuesto: '+fields.protocolo+'.',
  'Cuando el protocolo esté revisado, registrar resultados comparables de ambas opciones; contrastarlos sin declarar un ganador sin evidencia.'
 ];
 return {...common,status:'draft',missing:[],steps,reply:'Borrador basado en tus declaraciones; no he comprobado los recursos ni ejecutado pruebas.\n\n'+steps.map((s,i)=>(i+1)+'. '+s).join('\n')+'\n\nCriterio de cierre propuesto por ti: '+fields.cierre+'.\nRevisa la viabilidad y el criterio antes de ejecutarlo; completar campos no equivale a aprobación.'};
}
module.exports={buildDraft};
