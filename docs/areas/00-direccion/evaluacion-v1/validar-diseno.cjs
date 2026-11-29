const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
function validateDesign(corpus,oracles){
 if(corpus.scope!=='synthetic_only'||corpus.status!=='design_not_executed')throw Error('Ámbito/estado inválido');
 if(corpus.cases.length!==16||oracles.cases.length!==16||corpus.families.length!==4)throw Error('Se esperan16casos/4familias');
 const ids=new Set(),prompts=new Set(),memoryKeys=new Set(corpus.memory.map(m=>m.key));
 for(const item of corpus.cases){
  const prompt=item.message?.trim().toLowerCase().replace(/\s+/g,' ');
  if(!item.id||ids.has(item.id)||!prompt||prompts.has(prompt)||!corpus.families.includes(item.family)||!['ajuste','reserva'].includes(item.split))throw Error('Caso duplicado/inválido');
  if(Object.keys(item).some(k=>!['id','split','family','message'].includes(k)))throw Error('No mezclar oráculos en entradas');ids.add(item.id);prompts.add(prompt);
 }
 const oracleIds=new Set();
 for(const oracle of oracles.cases){if(!ids.has(oracle.id)||oracleIds.has(oracle.id)||!oracle.acceptance?.length||oracle.expectedMemoryKeys.some(k=>!memoryKeys.has(k)))throw Error('Oráculo sin correspondencia');oracleIds.add(oracle.id);}
 for(const split of ['ajuste','reserva'])for(const family of corpus.families)if(corpus.cases.filter(c=>c.split===split&&c.family===family).length!==2)throw Error('Reparto incorrecto');
 return {cases:ids.size,adjustment:8,reserve:8,families:4,modelCalls:0};
}
function main(){const read=n=>fs.readFileSync(path.join(__dirname,n));const a=read('casos.json'),b=read('oraculos.json');const result=validateDesign(JSON.parse(a),JSON.parse(b));console.log(JSON.stringify({...result,sha256:{cases:crypto.createHash('sha256').update(a).digest('hex'),oracles:crypto.createHash('sha256').update(b).digest('hex')},notice:'Diseño validado; no se ejecutó corpus ni revisión semántica independiente.'},null,2));}
module.exports={validateDesign};if(require.main===module)main();
