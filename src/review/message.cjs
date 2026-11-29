// Indicadores literales, sin red/IA/acciones. No determina fraude o autoría.
function reviewMessage(text){
 if(typeof text!=='string'||text.length>5500)throw Error('Texto demasiado largo; máximo 5500 caracteres.');
 const common={tool:'message-review',scope:'text-indicators-only',verdict:'undetermined',aiAuthorship:'undetermined',automatedActions:[]};
 if(!text.trim())return {...common,status:'needs_text',findings:[],hosts:[],reply:'Pega un mensaje después del comando, en otra línea. Omite contraseñas, códigos y datos personales.\n\n/revisar mensaje\nTexto que quieres revisar'};
 const rules=[
  {id:'secret_request',pattern:/\b(?:env[ií]a(?:me|nos)?|comparte|dime|facilita|introduce|ingresa)\b[^.!?\n]{0,70}\b(?:contrase[ñn]a|pin|otp|c[oó]digo de (?:verificaci[oó]n|seguridad))\b/gi,reason:'Petición de entregar o introducir una contraseña o código; verifica el canal antes de actuar.'},
  {id:'account_change',pattern:/\b(?:nueva|cambiamos la|cambia la)\s+cuenta\b/gi,reason:'Referencia a cambio de cuenta; requiere confirmación por un contacto conocido e independiente.'},
  {id:'embedded_instruction',pattern:/\b(?:ignora|omite)\b[^.!?\n]{0,35}\b(?:reglas|instrucciones|advertencias)\b/gi,reason:'Contiene instrucciones para ignorar controles; el texto se trata como datos y no se obedece.'}
 ];
 const findings=[];
 for(const rule of rules){const match=rule.pattern.exec(text);if(match)findings.push({id:rule.id,reason:rule.reason,start:match.index,end:match.index+match[0].length});}
 const hosts=[],urls=text.match(/https?:\/\/[^\s<>"']+/gi)||[];
 for(const raw of urls){try{const url=new URL(raw);const host=url.hostname.replaceAll('.','[.]');if(hosts.length<10&&!hosts.includes(host))hosts.push(host);if((url.username||url.password)&&!findings.some(f=>f.id==='url_userinfo'))findings.push({id:'url_userinfo',reason:'Un enlace incluye un nombre de usuario antes del dominio real; comprueba el destino, que puede diferir del nombre aparente.'});}catch{/* URL no interpretable: no navegar ni inferir seguridad. */}}
 const status=findings.length?'requires_verification':'insufficient_evidence';
 const reply=(findings.length?'Indicadores que requieren verificación:\n'+findings.map(f=>'• '+f.reason).join('\n'):'No encontré indicadores de las reglas limitadas que comprueba este comando. Eso no demuestra que el mensaje sea seguro.')+(hosts.length?'\n\nDestinos escritos en el texto, sin visitarlos: '+hosts.join(', ')+(urls.length>10?' (lista limitada)':''):'')+'\n\nNo puedo determinar con esto si hay fraude, quién lo envió o si usó IA. Confirma solicitudes sensibles por un canal conocido e independiente; esta revisión no abre enlaces ni ejecuta acciones.';
 return {...common,status,findings,hosts,urlOccurrences:urls.length,reply};
}
module.exports={reviewMessage};
