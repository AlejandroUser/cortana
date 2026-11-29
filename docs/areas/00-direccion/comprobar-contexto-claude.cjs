// Reproducción sin modelo de selección de memoria; solo fixture ficticio.
const fs=require('node:fs'),path=require('node:path');
const {Memory}=require('../../../src/memory.cjs');
const {cases}=require('./evaluar-respuestas-01.cjs');
const root=path.resolve(__dirname,'../../..');
const memory=new Memory(':memory:',path.join(root,'storage/schema.sql'));
try{
 memory.save('Proyecto ficticio Brisa: plazo pendiente de confirmar. Presupuesto propuesto de 200 unidades ficticias; todavía no aprobado.','project','Brisa');
 const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const results=cases.map(item=>({id:item.id,selected:memory.relevant(item.message).map(m=>({scope:m.scope,sharedTerms:[...new Set(norm(item.message).match(/[a-z0-9]{3,}/g)||[])].filter(w=>norm(m.content+' '+m.scope).includes(w))}))}));
 const dir=path.join(root,'.local/response-eval');fs.mkdirSync(dir,{recursive:true});
 const file=path.join(dir,'context-check-'+new Date().toISOString().replace(/[:.]/g,'-')+'.json');
 const report={scope:'synthetic-memory-retrieval',modelCalls:0,results,limitation:'Reproduce selección actual; no reconstruye las fuentes que no se guardaron en respuestas anteriores ni demuestra causalidad del error.'};
 fs.writeFileSync(file,JSON.stringify(report,null,2));console.log(JSON.stringify({...report,file},null,2));
}finally{memory.close();}
