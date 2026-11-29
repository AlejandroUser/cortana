// Resumen de metadatos para retomar sin volcar logs ni datos personales.
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8',windowsHide:true}).trim();
const reportDir=path.join(root,'.local/verification');
const reports=fs.existsSync(reportDir)?fs.readdirSync(reportDir).filter(n=>n.endsWith('.json')).sort():[];
const latest=reports.at(-1);const verification=latest?JSON.parse(fs.readFileSync(path.join(reportDir,latest),'utf8')):null;
const current=require('./huella-fuentes.cjs').fingerprint(),byGroup={};
for(const file of [...reports].reverse()){
 const report=JSON.parse(fs.readFileSync(path.join(reportDir,file),'utf8'));
 for(const result of report.results)if(!byGroup[result.name])byGroup[result.name]={runId:report.runId,ok:result.ok&&report.ok,sourceMatches:report.sourceStable===true&&report.sourceAfter?.value===current.value};
 if(['core','extended','python'].every(n=>byGroup[n]))break;
}
const changes=git('diff','HEAD','--name-only').split('\n').filter(Boolean);
const brief=process.argv.includes('--breve');
console.log(JSON.stringify({branch:git('branch','--show-current'),commit:git('rev-parse','--short','HEAD'),trackedChanges:changes.slice(0,30),additionalChanges:Math.max(0,changes.length-30),untrackedCount:git('ls-files','--others','--exclude-standard').split('\n').filter(Boolean).length,verificationByGroup:byGroup,...(!brief?{currentSources:current,lastVerification:verification?{runId:verification.runId,group:verification.group,ok:verification.ok,report:path.join(reportDir,latest)}:null}:{}),warning:'Fuentes solamente; comprobar dependencias y configuración. Git parcial.',plan:'docs/areas/00-direccion/FLUJO-DIARIO.md'},null,brief?0:2));
