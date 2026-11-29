const eyesPath='/api/eyes';
const notebooksPath='/api/notebooks';

function createStudyToolsRoutes({eyes,notebooks,browsingEnabled}){
 function get(pathname){
  if(pathname===notebooksPath)return [200,{
   items:notebooks.list(),history:notebooks.history(),drafts:notebooks.listDrafts(),
   authorizationStored:notebooks.available(),browsingEnabled
  }];
  if(pathname===eyesPath+'/operations')return [200,{items:eyes.listOperations()}];
  if(pathname.startsWith(eyesPath+'/operations/')){
   const item=eyes.operation(pathname.slice((eyesPath+'/operations/').length));
   return item?[200,item]:[404,{error:'La operación no existe.'}];
  }
  if(pathname===eyesPath)return [200,{targets:eyes.catalog(),notebookAvailable:eyes.notebookAvailable}];
  return null;
 }

 async function mutate(method,pathname,body){
  if(pathname.startsWith(notebooksPath+'/')){
   try{
    if(method==='POST'&&pathname===notebooksPath+'/sync')return [200,await notebooks.sync()];
    if(method==='POST'&&pathname===notebooksPath+'/unlink')return [200,notebooks.unlink(body.id)];
    if(method==='POST'&&pathname===notebooksPath+'/prepare')return [200,await notebooks.prepare(body)];
    if(method==='POST'&&pathname===notebooksPath+'/commit')return [200,await notebooks.commit(body)];
    if(method==='POST'&&pathname===notebooksPath+'/refresh')return [200,await notebooks.refresh(body.id)];
    if(method==='POST'&&pathname===notebooksPath+'/register')return [200,notebooks.register(body)];
    return [405,{error:'Acción de cuaderno no admitida.'}];
   }catch(error){
    return [error.status||503,{error:error.status?error.message:'No se pudo completar la operación del cuaderno.'}];
   }
  }
  if(pathname.startsWith(eyesPath+'/')){
   try{
    if(method==='POST'&&pathname===eyesPath+'/observe')return [200,await eyes.observe(body.target)];
    if(method==='POST'&&pathname===eyesPath+'/prepare')return [200,eyes.prepare(body.question,body.mode)];
    if(method==='POST'&&pathname===eyesPath+'/execute')return [200,await eyes.execute(body.id)];
    if(method==='POST'&&pathname===eyesPath+'/recover')return [200,await eyes.recover(body.id)];
    return [405,{error:'Acción de Ojos no admitida.'}];
   }catch(error){
    return [error.status||503,{error:error.status?error.message:'Ojos no está disponible.'}];
   }
  }
  return null;
 }
 return {get,mutate};
}

module.exports={createStudyToolsRoutes};
