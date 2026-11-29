const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');

function invalid(message,status=400) {
  return Object.assign(Error(message),{status});
}

function text(value,limit) {
  if(typeof value!=='string'||!value.trim()||value.length>limit||value.includes('\0')) {
    throw invalid('Revisa el texto y su longitud.');
  }
  return value.trim();
}

function openWorkflowQueue(file,now=Date.now) {
  if(file!==':memory:')fs.mkdirSync(path.dirname(file),{recursive:true});
  const db=new DatabaseSync(file);
  db.exec(`PRAGMA busy_timeout=5000;
    CREATE TABLE IF NOT EXISTS workflows (
      id TEXT PRIMARY KEY, request_key TEXT UNIQUE NOT NULL, recipe TEXT NOT NULL,
      title TEXT NOT NULL, reference TEXT NOT NULL, state TEXT NOT NULL,
      result TEXT, evidence TEXT, review_at INTEGER, updated INTEGER NOT NULL
    )`);
  const lookup=db.prepare('SELECT * FROM workflows WHERE id=?');
  const project=row=>{
    const {request_key,result,...publicRow}=row;
    return {...publicRow,result:result?JSON.parse(result):null};
  };

  function enqueue(input) {
    const {key,recipe}=input;
    if(!/^[a-f0-9-]{36}$/i.test(String(key))||!['estudio','trabajo'].includes(recipe))throw invalid('Solicitud de flujo inválida.');
    const title=text(input.title,120),reference=text(input.reference,800);
    db.prepare("INSERT OR IGNORE INTO workflows VALUES (?,?,?,?,?,'en cola',NULL,NULL,NULL,?)").run(randomUUID(),key,recipe,title,reference,now());
    const row=db.prepare('SELECT * FROM workflows WHERE request_key=?').get(key);
    if(row.recipe!==recipe||row.title!==title||row.reference!==reference)throw invalid('La clave ya corresponde a otro flujo.',409);
    return project(row);
  }

  function step() {
    const row=db.prepare("SELECT * FROM workflows WHERE state IN ('en cola','preparando') ORDER BY updated,id LIMIT 1").get();
    if(!row)return;
    if(row.state==='en cola'){
      db.prepare("UPDATE workflows SET state='preparando',updated=? WHERE id=? AND state='en cola'").run(now(),row.id);
      return;
    }
    const result=row.recipe==='estudio'
      ?{next:'Haz un intento sin apuntes y compruébalo con la fuente indicada.',criterion:'Anota la respuesta, el error concreto y la sección de la fuente que lo corrige.'}
      :{next:'Define una acción de hasta 30 minutos que acerque el entregable.',criterion:'Indica qué quedó hecho y la evidencia o el bloqueo al terminar.'};
    db.prepare("UPDATE workflows SET state='por revisar',result=?,updated=? WHERE id=? AND state='preparando'").run(JSON.stringify(result),now(),row.id);
  }

  function transition(id,input) {
    if(input.action==='cancelar'){
      db.prepare("UPDATE workflows SET state='cancelado',updated=? WHERE id=? AND state IN ('en cola','preparando','por revisar')").run(now(),id);
    }else if(input.action==='cerrar'){
      const evidence=text(input.evidence,800);
      const row=lookup.get(id);
      if(!row)throw invalid('Flujo no encontrado.',404);
      if(row.state==='completado'&&row.evidence===evidence)return project(row);
      const stamp=now();
      const review=row.recipe==='estudio'?stamp+3*86400000:null;
      db.prepare("UPDATE workflows SET state='completado',evidence=?,review_at=?,updated=? WHERE id=? AND state='por revisar'").run(evidence,review,stamp,id);
      if(lookup.get(id).state!=='completado'||lookup.get(id).evidence!==evidence)throw invalid('El flujo no admite este cierre.',409);
    }else throw invalid('Acción de flujo inválida.');
    const row=lookup.get(id);
    if(!row)throw invalid('Flujo no encontrado.',404);
    return project(row);
  }
  function list(){
    return db.prepare('SELECT * FROM workflows ORDER BY updated DESC,id LIMIT 40').all().map(project);
  }
  return {enqueue,step,transition,list,close:()=>db.close()};
}

module.exports={openWorkflowQueue};
