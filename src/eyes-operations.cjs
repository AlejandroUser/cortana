const {DatabaseSync}=require('node:sqlite');

function openEyesOperations(file,now=Date.now){
 const db=new DatabaseSync(file);
 db.exec(`PRAGMA busy_timeout=5000; PRAGMA secure_delete=ON;
  CREATE TABLE IF NOT EXISTS eyes_operations(
   id TEXT PRIMARY KEY, destination TEXT NOT NULL, mode TEXT NOT NULL, question TEXT NOT NULL,
   targetUrl TEXT, startedAt INTEGER NOT NULL, updatedAt INTEGER NOT NULL, result TEXT
  )`);
 const header='id,destination,mode,startedAt,updatedAt';
 const list=db.prepare(`SELECT ${header},json_extract(result,'$.state') AS state FROM eyes_operations ORDER BY startedAt DESC,rowid DESC LIMIT 64`);
 const read=db.prepare(`SELECT ${header},targetUrl,question,result FROM eyes_operations WHERE id=?`);
 const claim=db.prepare('INSERT OR IGNORE INTO eyes_operations VALUES(?,?,?,?,?,?,?,NULL)');
 const write=db.prepare('UPDATE eyes_operations SET result=?,updatedAt=? WHERE id=?');
 // Un resultado se conserva entre los 64 más recientes. Un intento abandonado
 // puede consultarse durante siete días. El proceso protege su envío activo.
 const trim=db.prepare(`DELETE FROM eyes_operations WHERE id <> ? AND (
   id IN (SELECT id FROM eyes_operations WHERE result IS NOT NULL ORDER BY startedAt DESC,rowid DESC LIMIT -1 OFFSET 64)
   OR (result IS NULL AND startedAt < ?))`);
 const sweep=(time,activeId='')=>trim.run(activeId,time-7*24*60*60*1000);
 sweep(now());
 return {
  list(activeId){sweep(now(),activeId);return list.all();},
  read:id=>{if(typeof id!=='string')return null;const row=read.get(id);return row&&{...row,result:JSON.parse(row.result)};},
  claim(draft,time){sweep(time);return claim.run(draft.id,draft.destination,draft.mode,draft.question,draft.selected?.url??null,time,time).changes===1;},
  finish(id,result,time){write.run(JSON.stringify(result),time,id);sweep(time,id);},
  close:()=>db.close()
 };
}
module.exports={openEyesOperations};
