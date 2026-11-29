const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..');
function fingerprint(base=root){
 const hash=crypto.createHash('sha256');let files=0;
 function walk(dir){
  for(const entry of fs.readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name))){
   const file=path.join(dir,entry.name);if(entry.isSymbolicLink())throw Error('Enlace en fuentes: '+path.relative(base,file));
   if(entry.isDirectory()){if(!['.git','.local','data','logs','node_modules','__pycache__'].includes(entry.name))walk(file);continue;}
   if(!entry.isFile())continue;
   const relative=path.relative(base,file).replaceAll('\\','/');
   if(!/\.(cjs|js|css|html|py|sql|yml)$/.test(entry.name)&&!/^CONTRATO.*\.md$/.test(entry.name)&&!['package.json','AGENTS.md','INICIAR-CORTANA.ps1'].includes(entry.name))continue;
   const content=fs.readFileSync(file);hash.update(relative+'\0'+content.length+'\0');hash.update(content);files++;
  }
 }
 walk(base);return {algorithm:'sha256-technical-v1',value:hash.digest('hex'),files};
}
module.exports={fingerprint};
