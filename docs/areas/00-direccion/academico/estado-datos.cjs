// Solo contadores/integridad, nunca contenido de recuerdos ni credenciales.
const {DatabaseSync}=require('node:sqlite');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../../../..');
function inspect(file,table){
 const filename=path.join(root,file);if(!fs.existsSync(filename))return {present:false};
 const db=new DatabaseSync(filename,{readOnly:true});
 try{return {present:true,rows:db.prepare('SELECT count(*) AS n FROM '+table).get().n,integrity:db.prepare('PRAGMA integrity_check').get().integrity_check==='ok'};}finally{db.close();}
}
console.log(JSON.stringify({studyCourses:inspect('.local/study-vault/.cortana/index.sqlite','courses'),studyDocuments:inspect('.local/study-vault/.cortana/index.sqlite','documents'),studyResults:inspect('.local/study-vault/.cortana/index.sqlite','results'),agenda:inspect('.local/agenda-state/events.sqlite','events'),memory:inspect('data/cortana.sqlite','memory_items'),jobs:inspect('.local/lab-state/jobs.sqlite','jobs'),blue:inspect('.local/blue-state/jobs.sqlite','jobs')}));
