function practiceRoute(practice,method,path,body){
 const action=path.slice('/api/practice'.length);
 const actions={
  '/start':['start',['subject']],
  '/save':['save',['id','answer']],
  '/hint':['hint',['id']],
  '/compare':['compare',['id','answer']],
  '/finish':['finish',['id','score']]
 };
 if(action!==''&&!Object.hasOwn(actions,action))return [404,{error:'Acción de práctica desconocida.'}];
 if(method!==(action===''?'GET':'POST'))return [405,{error:'Método no permitido.'}];
 try{
  if(!action)return [200,practice.state()];
  const [name,fields]=actions[action];
  const allowed=(name==='save'||name==='compare')?fields.concat('base'):fields;
  if(!body||fields.some(key=>!Object.hasOwn(body,key))||Object.keys(body).some(key=>!allowed.includes(key))){
   return [400,{error:'Faltan datos del intento o hay campos inesperados.'}];
  }
  return [200,practice[name](...allowed.map(key=>body[key]))];
 }catch(error){
  if([400,404,409,422].includes(error.status))return [error.status,{error:error.message}];
  return [503,{error:'No se pudo recuperar o guardar la práctica local.'}];
 }
}
module.exports={practiceRoute};
