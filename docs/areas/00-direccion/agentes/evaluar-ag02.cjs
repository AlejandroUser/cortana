const {createCoordinator}=require('./coordinador.cjs');
const {createStructuredProvider}=require('./motor-estructurado.cjs');
const fs=require('node:fs'),path=require('node:path');
const cases=[
 {id:'S1',agent:'seguridad',source:'def calcular(texto):\n    return eval(texto)',target:'eval(texto)'},
 {id:'C1',agent:'codigo',source:'def promedio(valores):\n    return sum(valores) / len(valores)',target:'len(valores)'},
 {id:'S0',agent:'seguridad',source:'def sumar(a, b):\n    return a + b',target:null}
];
async function main(){
 const compact=process.argv.includes('--compacto');
 const coordinator=createCoordinator({provider:createStructuredProvider({compact}),timeoutMs:60000}),results=[];
 for(const c of cases){
   const report=await coordinator.review({source:c.source,agents:[c.agent]});
   const result=report.results[0];
   const item={id:c.id,...result,expectedEvidence:c.target};
   results.push(item);console.log(JSON.stringify(item));
 }
 fs.writeFileSync(path.join(__dirname,compact?'resultado-ag02-compacto.json':'resultado-ag02.json'),JSON.stringify({synthetic:true,independentHoldout:false,compact,appliedChanges:0,executedTestsOnSource:0,results},null,2)+'\n');
}
main().catch(()=>{console.error('Ensayo no completado.');process.exitCode=1;});
