'use strict';
const fs=require('node:fs/promises');
const {readFileSync}=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');

function notebookUrl(value){
 const url=new URL(value);
 if(url.origin!=='https://notebook.google.com'||url.username||url.password||
    !/^\/notebook\/[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\/?$/i.test(url.pathname)||
    url.search||url.hash)throw Error('Usa la URL directa de un cuaderno de Gemini Notebook.');
 return url.href;
}

async function identifyNotebook(page,{url,title,question}){
 const expected=notebookUrl(url);
 if(notebookUrl(page.url())!==expected)throw Error('La pestaña no corresponde al cuaderno elegido.');
 const composer=page.getByRole('textbox',{name:'Cuadro de consulta',exact:true});
 await composer.first().waitFor({state:'visible',timeout:10000});
 await page.waitForFunction(value=>document.title===value+' - Gemini Notebook'||document.title==='Gemini Notebook',title,{timeout:10000});
 if(notebookUrl(page.url())!==expected)throw Error('La pestaña no corresponde al cuaderno elegido.');
 if(await composer.count()!==1||!await composer.isVisible())throw Error('El chat de Gemini Notebook no está disponible.');
 return {expected,composer,prompt:page.getByRole('heading',{name:question,exact:true})};
}

async function inspectNotebook(page,selection,{timeout=12000}={}){
 const {expected,prompt}=await identifyNotebook(page,selection);
 await prompt.first().waitFor({timeout});
 if(await prompt.count()!==1)throw Error('La pregunta exacta no aparece una sola vez.');
 const answer=prompt.locator('xpath=ancestor::chat-message[1]/following-sibling::*[1][self::chat-message]');
 await answer.waitFor({timeout});
 if(await answer.getByRole('heading',{name:selection.question,exact:true}).count())throw Error('El turno es ambiguo.');
 const citations=answer.getByRole('button',{name:/^\d+\s*:\s*\S/});
 await citations.first().waitFor({timeout});
 const labels=[];
 for(const control of (await citations.all()).slice(0,12)){
  const snapshot=await control.ariaSnapshot();
  const label=/button "(\d+\s*:[^"\r\n]+)"/.exec(snapshot)?.[1];
  if(label)labels.push(label);
 }
 if(!labels.length)throw Error('No se pudo asociar una cita al turno solicitado.');
 return {title:selection.title,url:expected,text:(await answer.innerText()).trim().slice(0,6000),citations:[...new Set(labels)]};
}

function openNotebook({driver,profile,directory}){
 return async selection=>{
  const url=notebookUrl(selection.url);
  let context;
  let attempted=false;
  try{
   context=await driver().chromium.launchPersistentContext(profile,{channel:'msedge',headless:false,acceptDownloads:false});
   const page=context.pages()[0]??await context.newPage();
   await page.goto(url,{waitUntil:'domcontentloaded',timeout:20000});
   const {composer,prompt}=await identifyNotebook(page,selection);
   // Esperar a que aparezca el historial reduce la posibilidad de repetir una pregunta.
   await page.locator('chat-panel').waitFor({timeout:10000});
   const emptyNotebook=page.getByRole('button',{name:'agrega una fuente',exact:true});
   if(await emptyNotebook.waitFor({state:'visible',timeout:2200}).then(()=>true,()=>false))
    return {state:'detenido',reason:'El cuaderno no tiene fuentes seleccionadas. Abre NotebookLM, importa o selecciona al menos una fuente y vuelve a preparar la pregunta.',title:selection.title,url};
   const hash=createHash('sha256').update(url+'\n'+selection.question).digest('hex');
   const attempt=path.join(directory,hash+'.attempt');
   let prior=false;
   try{await fs.access(attempt);prior=true;}catch(error){if(error.code!=='ENOENT')throw error;}
   if(selection.readOnly||prior){
    try{return {state:'recuperado',...await inspectNotebook(page,selection)};}
    catch{return {state:'sin confirmar',reason:'La pregunta aún no tiene respuesta con cita en el historial. No se envió otra vez.'};}
   }
   if(await prompt.count())return {state:'recuperado',...await inspectNotebook(page,selection)};
   if((await composer.inputValue()).trim())throw Error('Hay una consulta escrita. Revisa primero el cuaderno.');
   const send=composer.locator('xpath=ancestor::form[1]').locator('button[aria-label=Enviar]');
   if(await send.count()!==1||!await send.isVisible())throw Error('No se identificó el botón de envío.');
   await composer.fill(selection.question);
   if(notebookUrl(page.url())!==url||await composer.inputValue()!==selection.question)throw Error('El cuaderno cambió antes de confirmar el envío.');
   await send.click({trial:true,timeout:5000});
   await fs.mkdir(directory,{recursive:true});
   try{await fs.writeFile(attempt,'intento registrado\n',{flag:'wx'});}
   catch(error){if(error.code==='EEXIST')return {state:'sin confirmar',reason:'Ya existe un intento para esta pregunta. Revisa su historial en Gemini Notebook.'};throw error;}
   attempted=true;
   await send.click({timeout:5000});
   return {state:'completado',...await inspectNotebook(page,selection,{timeout:40000})};
  }catch{
   return {state:attempted?'sin confirmar':'detenido',reason:attempted
    ?'El envío pudo haber llegado a Google. Revisa el historial antes de repetirlo.'
    :'Comprueba que el perfil dedicado esté cerrado y que la sesión y el cuaderno de prueba estén disponibles.'};
  }finally{await context?.close();}
 };
}

function loadNotebookProfile(directory,driver){
 let configuration;
 try{
  configuration=JSON.parse(readFileSync(path.join(directory,'ojos-cuaderno-prueba.json'),'utf8').replace(/^\uFEFF/,''));
 }catch(error){
  if(error.code==='ENOENT')return undefined;
  throw error;
 }
 const {url,title}=configuration;
 if(typeof title!=='string'||!title.trim())throw Error('Falta el título del cuaderno.');
 return {
  realNotebook:{url:notebookUrl(url),title},
  runNotebook:openNotebook({driver,profile:path.join(directory,'ojos-google-perfil'),directory:path.join(directory,'ojos-intentos')})
 };
}

module.exports={notebookUrl,identifyNotebook,inspectNotebook,openNotebook,loadNotebookProfile};
