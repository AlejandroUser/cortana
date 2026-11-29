// Reglas limitadas a campos del formato sintético. No detecta malware ni ejecuta acciones.
function analyze(lines){
  const facts=new Map();let invalid=false;
  for(const line of lines){
    const m=/^(L\d+): (.*)$/.exec(line);if(!m){invalid=true;continue;}
    for(const entry of m[2].split(';')){
      const pair=/^\s*([a-z_]+)=([a-zA-Z0-9_]+)\s*$/.exec(entry);
      if(!pair)continue;
      const [,key,value]=pair;
      if(facts.has(key)&&facts.get(key).value!==value)invalid=true;
      facts.set(key,{value,line:m[1]});
    }
  }
  const get=k=>facts.get(k)?.value;
  const result=(veredicto,keys,explicacion)=>({veredicto,evidencias:[...new Set(keys.map(k=>facts.get(k)?.line).filter(Boolean))],explicacion,origin:'rules-lab03'});
  const unknown=why=>({veredicto:'inconcluso',evidencias:[],explicacion:why,origin:'rules-lab03',abstained:true});
  if(invalid)return unknown('Formato o hechos contradictorios: requiere revisión.');
  const auth=get('authentication_required')!==undefined;
  const scan=get('scan_status')!==undefined;
  if(auth&&scan)return unknown('Informe mixto: separar comprobaciones antes de concluir.');
  if(auth){
    // Solo la declaración explícita de política admitida por este laboratorio.
    if(!lines.some(l=>/^L\d+: .*la política del laboratorio exige autenticación\.$/.test(l)))return unknown('No hay política admitida explícita.');
    if(get('anonymous_access_test')==='success')return result('fallo_confirmado',['anonymous_access_test'],'El acceso anónimo tuvo éxito pese a la política de autenticación.');
    if(get('authentication_required')==='true'&&get('anonymous_access_test')==='denied')return result('sin_evidencia',['authentication_required','anonymous_access_test'],'La comprobación denegó acceso anónimo; no demuestra seguridad global.');
    return unknown('Faltan comprobaciones de acceso concluyentes.');
  }
  if(scan){
    if(['failed','interrupted'].includes(get('scan_status'))||get('verdict')==='pending')return result('inconcluso',['scan_status'],'El análisis no es concluyente; no confirma ausencia de amenazas.');
    if(get('scan_status')!=='completed')return unknown('Estado de análisis no admitido.');
    if(get('signature')==='EICAR_TEST'&&get('action')==='quarantined')return result('prueba_detectada',['signature','action'],'El informe registra una prueba EICAR en cuarentena, no malware real.');
    if(get('signature')!==undefined||get('action')!==undefined)return unknown('Firma o acción fuera del formato admitido.');
    if(get('detected_items')==='0')return result('sin_evidencia',['scan_status','detected_items'],'El informe completado no registra detecciones; no garantiza ausencia de amenazas.');
  }
  return unknown('No hay datos suficientes de un formato admitido.');
}
module.exports={analyze};
