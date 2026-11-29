const {DatabaseSync}=require('node:sqlite');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const reviewers=['seguridad','ux','ui','codigo'];
const directorModel='gpt-6.2-astra';
const builderModel='gpt-6.2-sol';
const reviewerModel='gpt-6.1-terra';
function planAssignments(summary){
 const assignment=(role,model)=>({role,model});
 if(!summary.spec)return [assignment('spec',directorModel)];
 if(!summary.build||summary.reviews.some(review=>review.verdict==='requiere cambios')){
  return [assignment('builder',builderModel)];
 }
 if(summary.approval)return [];
 if(summary.missing.length)return summary.missing.map(role=>assignment(role,reviewerModel));
 return [assignment('direccion',directorModel)];
}
const sha=/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/;
const idPattern=/^[A-Z0-9][A-Z0-9-]{1,31}$/;
function openWorkflow(file){
 fs.mkdirSync(path.dirname(file),{recursive:true});
 const db=new DatabaseSync(file);
 db.exec(`PRAGMA busy_timeout=5000;
 CREATE TABLE IF NOT EXISTS journal (
   seq INTEGER PRIMARY KEY, task TEXT NOT NULL, role TEXT NOT NULL,
   revision TEXT, verdict TEXT NOT NULL, note TEXT NOT NULL, at TEXT NOT NULL
 );`);
 const read=db.prepare('SELECT role,revision,verdict,note,at FROM journal WHERE task=? ORDER BY seq');
 const insert=db.prepare('INSERT INTO journal(task,role,revision,verdict,note,at) VALUES(?,?,?,?,?,?)');
 const effective=entries=>{
  const spec=entries[0]??null;
  const build=entries.findLast(row=>row.role==='builder')??null;
  const sinceBuild=build?entries.slice(entries.indexOf(build)+1):[];
  const reviews=reviewers.map(role=>sinceBuild.findLast(row=>row.role===role)).filter(Boolean);
  const approval=sinceBuild.at(-1)?.role==='direccion'?sinceBuild.at(-1):null;
  return {spec,build,reviews,approval,missing:reviewers.filter(role=>!reviews.some(row=>row.role===role&&row.verdict==='aprobado'))};
 };
 function record(id,role,revision,verdict,note){
  if(!idPattern.test(id)||typeof note!=='string'||!note.trim()||note.length>1800)throw Error('ID o nota inválidos.');
  db.exec('BEGIN IMMEDIATE');
  try{
   const current=effective(read.all(id));
   if(role==='spec'){
    if(current.spec||revision!==null||verdict!=='definido')throw Error('Especificación duplicada o inválida.');
   }else{
    if(!current.spec||!sha.test(revision||''))throw Error('Falta especificación o revisión Git válida.');
    if(role==='builder'){
     if(verdict!=='entregado'||current.build?.revision===revision)throw Error('Entrega inválida o revisión duplicada.');
    }else{
     if(current.build?.revision!==revision||current.approval)throw Error('La revisión de la entrega cambió o ya fue aprobada.');
     if(reviewers.includes(role)){
      if(!['aprobado','requiere cambios'].includes(verdict))throw Error('Veredicto de revisión inválido.');
     }else if(role!=='direccion'||verdict!=='aprobado'||current.missing.length){
      throw Error('Dirección requiere los cuatro dictámenes aprobados de esta entrega.');
     }
    }
   }
   insert.run(id,role,revision,verdict,note.trim(),new Date().toISOString());
   db.exec('COMMIT');
  }catch(error){db.exec('ROLLBACK');throw error;}
  return summary(id);
 }
 function summary(id){
  if(!idPattern.test(id||''))throw Error('ID inválido.');
  return {id,...effective(read.all(id))};
 }
 return {record,summary,close:()=>db.close()};
}
if(require.main===module){
 const args=process.argv.slice(2);
 let book;
 try{
  book=openWorkflow(path.join(root,'.local/flujo-desarrollo/registro.sqlite'));
  const [command,id,role,revision,verdict,note]=args;
  if(command==='resumen'&&args.length===2)console.log(JSON.stringify(book.summary(id)));
  else if(command==='equipo'&&args.length===2){
   const summary=book.summary(id);
   console.log(JSON.stringify({id,revision:summary.build?.revision??null,assignments:planAssignments(summary)}));
  }
  else if(command==='registrar'&&args.length===6)console.log(JSON.stringify(book.record(id,role,revision==='-'?null:revision,verdict,note)));
  else throw Error('Uso: flujo-desarrollo.cjs resumen ID | equipo ID | registrar ID ROL REVISION VEREDICTO NOTA');
 }catch(error){console.error(error.message);process.exitCode=1;}
 finally{book?.close();}
}
module.exports={openWorkflow,planAssignments};
