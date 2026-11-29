const messages={
 no_target:'Vuelve a listar y elige una ventana disponible.',
 target_changed:'Cambió la ventana o el documento. Actualiza la lista.',
 focus_changed:'El foco del PC cambió. Vuelve a elegir la ventana.',
 unexpected_dialog:'Hay un diálogo abierto en el PC. Revísalo antes de continuar.',
 pc_locked:'La sesión de Windows está bloqueada.',
 pc_unavailable:'La sesión interactiva de Windows no está disponible.',
 focus_denied:'Windows no permitió llevar la ventana al frente.'
};
async function pcEyesRoute(adapter,method,path,body){
 const action=path.slice('/api/pc-eyes/'.length);
 if(!['windows','observe','focus'].includes(action))return [404,{error:'Acción de escritorio desconocida.'}];
 if(method!==(action==='windows'?'GET':'POST'))return [405,{error:'Método no permitido.'}];
 if(!adapter)return [503,{error:messages.pc_unavailable}];
 if(action!=='windows'&&(typeof body?.id!=='string'||!body.id.trim()||body.id.length>160||Object.keys(body).length!==1)){
  return [400,{error:'Selecciona una ventana de la lista.'}];
 }
 try{
  const result=action==='windows'?await adapter.list():await adapter[action]({id:body.id});
  if(!result.ok){
   const code=Object.hasOwn(messages,result.code)?result.code:'pc_unavailable';
   return [['pc_locked','pc_unavailable'].includes(code)?503:409,{error:messages[code],code}];
  }
  if(action==='windows')return [200,{windows:result.windows.map(({id,title})=>({id,title}))}];
  return [200,{title:result.window.title,focused:result.window.active===true,controls:(result.controls??[]).map(({type})=>({role:type}))}];
 }catch{
  return [503,{error:messages.pc_unavailable}];
 }
}
module.exports={pcEyesRoute};
