// Recuperación literal de logs técnicos; no ejecuta comandos ni llama modelos.
const fs=require('node:fs'),path=require('node:path');
function findEvidence(text,query){
 if(typeof query!=='string'||!query.trim()||query.length>120)throw Error('Consulta requerida de1..120 caracteres');
 const lines=text.split(/\r?\n/),matches=[];let totalMatches=0;
 for(let i=0;i<lines.length;i++){
  const offset=lines[i].toLowerCase().indexOf(query.toLowerCase());if(offset<0)continue;totalMatches++;
  if(matches.length>=5)continue;
  const start=Math.max(0,offset-180),end=Math.min(lines[i].length,start+500);
  matches.push({line:i+1,text:lines[i].slice(start,end),lineTruncated:start>0||end<lines[i].length});
 }
 return {query,totalLines:lines.length,totalMatches,truncated:totalMatches>matches.length,matches};
}
function main(){
 const [runId,group,query,...extra]=process.argv.slice(2);
 if(extra.length||!/^\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}-\d{3}Z$/.test(runId||'')||!['core','extended','python'].includes(group))throw Error('Uso: node scripts/consultar-evidencia.cjs RUN_ID core|extended|python "texto literal"');
 const base=path.resolve(__dirname,'../.local/verification'),file=path.join(base,runId+'-'+group+'.log');
 const stat=fs.lstatSync(file);if(!stat.isFile()||stat.isSymbolicLink()||stat.size>4*1024*1024)throw Error('Log no permitido o demasiado grande');
 const result=findEvidence(fs.readFileSync(file,'utf8'),query);console.log(JSON.stringify({runId,group,...result,notice:'Fragmentos literales; no sustituyen el resultado global de la suite.'},null,2));
}
module.exports={findEvidence};if(require.main===module)try{main();}catch(e){console.error(e.message);process.exitCode=1;}
