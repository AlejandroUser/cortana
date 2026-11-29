const { rebuildStudyIndex,migrateStudyCopy }=require('../src/study-maintenance.cjs');
const [action,...args]=process.argv.slice(2);
try {
  if (action==='reconstruir' && args.length===1) console.log(JSON.stringify(rebuildStudyIndex(args[0]),null,2));
  else if (action==='migrar-copia' && args.length===2) console.log(JSON.stringify(migrateStudyCopy(...args),null,2));
  else throw Error('Uso: reconstruir BOVEDA | migrar-copia RESPALDO DESTINO_NUEVO');
} catch (error) {
  console.error(error.message);
  process.exitCode=1;
}
