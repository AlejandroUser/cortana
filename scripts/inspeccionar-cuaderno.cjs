const path=require('node:path');
const {notebookUrl,inspectNotebook}=require('../src/eyes-notebook.cjs');
const [raw,title,question]=process.argv.slice(2);
(async()=>{
 if(!raw||!title?.trim()||!question?.trim())throw Error('Uso: node scripts/inspeccionar-cuaderno.cjs URL TITULO PREGUNTA_EXACTA');
 const url=notebookUrl(raw);
 const {chromium}=require(path.resolve(path.dirname(process.execPath),'../node_modules/playwright'));
 const profile=path.resolve(__dirname,'../.local/ojos-google-perfil');
 const context=await chromium.launchPersistentContext(profile,{channel:'msedge',headless:false,acceptDownloads:false});
 try{
  const page=context.pages()[0]??await context.newPage();
  await page.goto(url,{waitUntil:'domcontentloaded',timeout:20000});
  await page.getByRole('textbox',{name:'Cuadro de consulta',exact:true}).waitFor({timeout:12000});
  const result=await inspectNotebook(page,{url,title,question});
  console.log(JSON.stringify({titulo:result.title,citas:result.citations,respuesta:result.text},null,2));
 }finally{await context.close();}
})().catch(error=>{
 console.error(error.message.includes('launchPersistentContext')?'El perfil dedicado está abierto o Edge no pudo iniciarlo. Cierra esa ventana antes de usar el verificador.':error.message.split('\n')[0]);
 process.exitCode=1;
});
