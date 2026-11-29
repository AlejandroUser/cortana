const { backup, restore, verify } = require('../src/study-backup.cjs');
const [action,...args] = process.argv.slice(2);
try {
  if (action === 'crear' && args.length === 3) console.log('Archivos respaldados: '+backup(...args));
  else if (action === 'verificar' && args.length === 1) console.log('Archivos verificados: '+verify(args[0]).filter(entry=>entry.type==='file').length);
  else if (action === 'restaurar' && args.length === 2) console.log('Archivos restaurados: '+restore(...args));
  else throw Error('Uso: crear BOVEDA AGENDA_SQLITE DESTINO | verificar RESPALDO | restaurar RESPALDO DESTINO');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
