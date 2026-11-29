const {DatabaseSync}=require('node:sqlite'),fs=require('node:fs'),path=require('node:path');
const {createLabManager}=require('../../laboratorio/herramienta.cjs');
const {runBlueFixture}=require('./herramienta-blue.cjs');
const kind='cortana-blue-fixed-v1';
function createBlueManager({persistenceFile=path.resolve(__dirname,'../../../../../.local/blue-state/jobs.sqlite')}={}){
 // Rechaza un historial ajeno antes de dejar que el gestor lo abra/modifique.
 if(fs.existsSync(persistenceFile)){
  const check=new DatabaseSync(persistenceFile,{readOnly:true});
  try{const mark=check.prepare('SELECT kind FROM blue_meta WHERE id=1').get();if(mark?.kind!==kind)throw Error('Historial Blue ajeno.');}
  finally{check.close();}
 }
 const manager=createLabManager({persistenceFile,maxActive:1,maxJobs:100,execute:async({id,signal,onPid})=>({jobId:id,tool:'blue-sigma',scope:'fixed-synthetic-events',...await runBlueFixture({signal,onPid})})});
 // Una interrupción antes de marcar un archivo nuevo lo deja rechazado al reabrir (fail-closed).
 try{
  const db=new DatabaseSync(persistenceFile);
  try{db.exec('CREATE TABLE IF NOT EXISTS blue_meta(id INTEGER PRIMARY KEY CHECK(id=1),kind TEXT NOT NULL)');db.prepare('INSERT OR IGNORE INTO blue_meta VALUES(1,?)').run(kind);}
  finally{db.close();}
 }catch(e){void manager.close();throw e;}
 return {...manager,exportJob(id){return {...manager.exportJob(id),tool:'blue-sigma',scope:'fixed-synthetic-events'};}};
}
module.exports={createBlueManager};
