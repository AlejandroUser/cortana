const {DatabaseSync}=require('node:sqlite');
const fs=require('node:fs'),path=require('node:path');
const {execFileSync}=require('node:child_process');
function alive(pid){try{process.kill(pid,0);return true;}catch(e){return e.code!=='ESRCH';}}
function windowsIdentity(pid){
 if(process.platform!=='win32'||!Number.isSafeInteger(pid)||pid<=0)return null;
 try{
  const powershell=path.join(process.env.SystemRoot||'C:\\Windows','System32','WindowsPowerShell','v1.0','powershell.exe');
  const command=`$p=Get-Process -Id ${pid} -ErrorAction Stop; "$($p.ProcessName)|$($p.StartTime.ToFileTimeUtc())"`;
  const result=execFileSync(powershell,['-NoProfile','-NonInteractive','-Command',command],{encoding:'utf8',windowsHide:true,timeout:2500,stdio:['ignore','pipe','ignore']}).trim();
  const match=/^([^|\r\n]+)\|(\d+)$/.exec(result);
  return match?{name:match[1].toLowerCase(),started:match[2]}:null;
 }catch{return null;}
}
let currentIdentity;
function identifyProcess(pid){
 if(pid!==process.pid)return windowsIdentity(pid);
 if(currentIdentity===undefined)currentIdentity=windowsIdentity(pid);
 return currentIdentity;
}
function ownerIsActive(owner,identify){
 if(!owner?.pid||!alive(owner.pid))return false;
 const identity=identify(owner.pid);
 if(!identity)return true;
 if(owner.started)return owner.started===identity.started;
 // Legacy owners came from Node; a known different executable cannot own the store.
 return identity.name==='node'||identity.name===path.parse(process.execPath).name.toLowerCase();
}
function createStore(filename,{identify=identifyProcess}={}){
 fs.mkdirSync(path.dirname(filename),{recursive:true});
 const db=new DatabaseSync(filename);
 try{
  db.exec('PRAGMA busy_timeout=3000');
  db.exec('BEGIN IMMEDIATE');
  try{
   const version=db.prepare('PRAGMA user_version').get().user_version;
   if(![0,1,2].includes(version))throw Error('Versión de historial no admitida.');
   if(version===0){
    const tables=db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
    if(tables.length)throw Error('Historial desconocido.');
    db.exec('CREATE TABLE owner(id INTEGER PRIMARY KEY CHECK(id=1),pid INTEGER,started TEXT); CREATE TABLE jobs(id TEXT PRIMARY KEY,payload TEXT NOT NULL,child_pid INTEGER); PRAGMA user_version=2;');
   }
   if(version===1)db.exec('ALTER TABLE owner ADD COLUMN started TEXT; PRAGMA user_version=2;');
   const owner=db.prepare('SELECT pid,started FROM owner WHERE id=1').get();
   if(ownerIsActive(owner,identify))throw Error('El historial ya está abierto en otro gestor.');
   const rows=db.prepare('SELECT * FROM jobs ORDER BY rowid').all();
   const restored=[],requestKeys=new Set();
   for(const row of rows){
    const item=JSON.parse(row.payload);
    if(item.id!==row.id||!['running','cancelling','completed','cancelled','failed','timed_out'].includes(item.status))throw Error('Registro de historial no válido.');
    if(item.requestKey!==undefined){
     if(typeof item.requestKey!=='string'||!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(item.requestKey)||requestKeys.has(item.requestKey))throw Error('Asociación de encargo no válida.');
     requestKeys.add(item.requestKey);
    }
    if(['running','cancelling'].includes(item.status)){
     if(row.child_pid&&alive(row.child_pid))throw Error('Proceso anterior posiblemente activo; requiere revisión antes de reabrir.');
     item.status='failed';item.result=null;item.error='Interrumpido por reinicio; no se reanudó el análisis.';item.finishedAt=new Date().toISOString();
     db.prepare('UPDATE jobs SET payload=?,child_pid=NULL WHERE id=?').run(JSON.stringify(item),item.id);
    }
    restored.push(item);
   }
   db.prepare('INSERT INTO owner(id,pid,started) VALUES(1,?,?) ON CONFLICT(id) DO UPDATE SET pid=excluded.pid,started=excluded.started').run(process.pid,identify(process.pid)?.started??null);
   db.exec('COMMIT');
   return {restored,save(job,pid){db.prepare('INSERT INTO jobs(id,payload,child_pid) VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload,child_pid=excluded.child_pid').run(job.id,JSON.stringify(job),pid||null);},close(){try{db.prepare('UPDATE owner SET pid=NULL,started=NULL WHERE id=1').run();}finally{db.close();}}};
  }catch(e){db.exec('ROLLBACK');throw e;}
 }catch(e){db.close();throw e;}
}
module.exports={createStore};
