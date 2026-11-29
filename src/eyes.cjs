const fs=require('node:fs/promises');
const path=require('node:path');
const {randomUUID}=require('node:crypto');

const targets={
 notebookDocs:{name:'Documentación de Gemini Notebook',url:'https://developers.google.com/notebook/reference/rest'},
 playwrightDocs:{name:'Documentación de Playwright',url:'https://playwright.dev/docs/locators'}
};
const notebook={name:'Electrónica · demostración',url:'https://cuaderno-demo.invalid/'};
const evidenceLimit=64;

function fault(message,status=400){
 return Object.assign(Error(message),{status});
}

function browserDriver(){
 try{return require('playwright');}catch{
  return require(path.resolve(path.dirname(process.execPath),'../node_modules/playwright'));
 }
}

function createEyes({driver=browserDriver,now=Date.now,demoScenario='',realNotebook=null,runNotebook=null,notebookTargets=()=>[],operationFile=':memory:'}={}){
 const drafts=new Map();
 const operations=require('./eyes-operations.cjs').openEyesOperations(operationFile,now);
 const pending=new Set();
 const interrupted={state:'sin confirmar',reason:'La operación quedó sin un resultado confirmado. Revisa el historial antes de repetirla.'};
 function state(id){return pending.has(id)?'en curso':'sin confirmar';}
 function listOperations(){return operations.list(pending.values().next().value).map(row=>({...row,state:row.state??state(row.id)}));}
 function operation(id){
  const row=operations.read(id);
  if(!row)return null;
  const {targetUrl,...detail}=row;
  const status=row.result?.state??state(id);
  return {...detail,state:status,result:row.result??(status==='sin confirmar'?interrupted:null)};
 }
 function finish(draft,result){
  try{operations.finish(draft.id,result,now());draft.result=result;return result;}
  finally{pending.delete(draft.id);}
 }
 let busy=false;

 async function visit(target,{demo=false}={},work){
  if(busy)throw fault('Ojos está usando el navegador. Espera a que termine.',409);
  busy=true;
  let browser;
  try{
   browser=await driver().chromium.launch({channel:'msedge',headless:true,timeout:12000});
   const context=await browser.newContext({viewport:{width:960,height:650},acceptDownloads:false,serviceWorkers:'block',javaScriptEnabled:demo});
   const origin=new URL(target.url).origin;
   const fixture=demo?await fs.readFile(path.join(__dirname,'../tests/fixtures/cuaderno-visual.html'),'utf8'):null;
   await context.route('**/*',async route=>{
    const request=route.request();
    const url=new URL(request.url());
    if(demo){
     if(url.origin===origin&&request.resourceType()==='document'){
      return route.fulfill({status:200,contentType:'text/html; charset=utf-8',body:fixture});
     }
     return route.abort();
    }
    if(request.method()!=='GET'||url.origin!==origin)return route.abort();
    // Playwright entrega la primera URL a la regla. No seguimos redirecciones.
    try{
     const response=await route.fetch({maxRedirects:0,timeout:7000});
     if(response.status()>=300&&response.status()<400)return route.abort();
     await route.fulfill({response});
    }catch{
     await route.abort().catch(()=>{});
    }
   });
   const page=await context.newPage();
   page.setDefaultTimeout(5500);
   const response=await page.goto(target.url,{waitUntil:'domcontentloaded',timeout:12000});
   if(!response?.ok()||new URL(page.url()).origin!==origin)throw fault('No se pudo confirmar el destino del navegador.',502);
   return await work(page);
  }catch(error){
   if(error.status)throw error;
   throw fault('Edge no completó la operación. Comprueba su instalación o la conexión y vuelve a revisar.',503);
  }finally{
   try{await browser?.close();}finally{busy=false;}
  }
 }

 async function observe(id){
  if(!Object.hasOwn(targets,id))throw fault('Destino fuera del catálogo del piloto.');
  return visit(targets[id],{},async page=>{
   const structure=await page.evaluate(()=>{
    const content=document.querySelector('main,[role=main],article')||document.body;
    const h=[...content.querySelectorAll('h1,h2,h3')].slice(0,12).map(node=>node.textContent.trim().slice(0,140));
    return {title:document.title,headings:h,excerpt:content.innerText.trim().slice(0,3000)};
   });
   const bytes=await page.screenshot({type:'jpeg',quality:56,animations:'disabled',timeout:5000});
   return {kind:'observación',url:page.url(),...structure,capture:bytes.toString('base64')};
  });
 }

 function prepare(question,mode='demo'){
  const selected=mode==='google'?realNotebook:
   (typeof mode==='string'&&mode.startsWith('google:')?notebookTargets().find(item=>item.id===mode.slice(7)):null);
  if(mode!=='demo'&&(!selected||!runNotebook))throw fault('Cuaderno no habilitado.');
  if(typeof question!=='string'||!question.trim()||question.length>700||question.includes('\0'))throw fault('Escribe una pregunta de hasta 700 caracteres.');
  const stamp=now();
  for(const [id,item] of drafts)if(item.expires<=stamp&&(!item.run||item.result))drafts.delete(id);
  if(drafts.size>=evidenceLimit)throw fault('Hay demasiados borradores. Espera a que caduquen.',429);
  const draft={id:randomUUID(),question:question.trim(),destination:selected?.title??notebook.name,selected,mode,expires:stamp+300000};
  drafts.set(draft.id,draft);
  return {id:draft.id,question:draft.question,destination:draft.destination,mode:draft.mode,expires:draft.expires};
 }

 function execute(id){
  const draft=drafts.get(id);
  if(draft?.run)return draft.run;
  const saved=operation(id);
  if(saved)return saved.result??{state:saved.state};
  if(!draft||draft.expires<=now())throw fault('El borrador venció o no existe.',404);
  if(busy)throw fault('Ojos ya tiene una operación en curso.',409);
  if(!operations.claim(draft,now()))return operation(id)?.result??interrupted;
  pending.add(id);
  if(draft.selected){
   busy=true;
   draft.run=Promise.resolve().then(()=>runNotebook({...draft.selected,question:draft.question}))
    .catch(()=>({state:'sin confirmar',reason:'No se pudo comprobar el desenlace. Revisa el historial en Gemini Notebook.'}))
    .then(result=>finish(draft,result))
    .finally(()=>{busy=false;});
   return draft.run;
  }
  const target={...notebook,url:notebook.url+demoScenario};
  draft.run=visit(target,{demo:true},async page=>{
   const heading=page.getByRole('heading',{name:notebook.name,exact:true});
   const field=page.getByRole('textbox',{name:'Pregunta para el cuaderno',exact:true});
   const submit=page.getByRole('button',{name:'Consultar',exact:true});
   if(await heading.count()!==1||await field.count()!==1||await submit.count()!==1){
    return {state:'detenido',reason:'El cuaderno o sus controles no coinciden.'};
   }
   await field.fill(draft.question);
   try{
    await submit.click();
    const answer=page.locator('#answer');
    await answer.getByRole('link').waitFor();
    return {state:'completado',question:draft.question,destination:draft.destination,
     answer:(await answer.innerText()).slice(0,2000),
     citations:await answer.getByRole('link').evaluateAll(items=>items.slice(0,8).map(item=>({label:item.textContent,reference:item.getAttribute('href')})))};
   }catch{
    return {state:'sin confirmar',reason:'El envío pudo llegar al cuaderno. La operación quedó detenida.'};
   }
  }).catch(()=>({state:'detenido',reason:'No se pudo preparar el navegador de demostración.'})).then(result=>finish(draft,result));
  return draft.run;
 }

 async function recover(id){
  const row=operations.read(id);
  if(!row?.targetUrl||!runNotebook)throw fault('No existe un envío de Google para comprobar.',404);
  if(['recuperado','completado'].includes(row.result?.state))return row.result;
  if(busy)throw fault('Ojos ya tiene una operación en curso.',409);
  busy=true;
  try{
   const result=await runNotebook({url:row.targetUrl,title:row.destination,question:row.question,readOnly:true});
   if(result.state==='recuperado'){
    operations.finish(id,result,now());
    const draft=drafts.get(id);
    if(draft){draft.run=null;draft.result=result;}
   }
   return result;
  }finally{busy=false;}
 }
 return {recover,listOperations,operation,close:operations.close,notebookAvailable:Boolean(realNotebook&&runNotebook),catalog:()=>Object.entries(targets).map(([id,target])=>({id,...target})),observe,prepare,execute};
}

module.exports={createEyes,browserDriver};
