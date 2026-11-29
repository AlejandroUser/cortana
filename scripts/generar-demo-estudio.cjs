const { createStudyDemo } = require('../src/study-vault.cjs');

try {
  if (process.argv.length !== 3) throw Error('Uso: node scripts/generar-demo-estudio.cjs DESTINO_NUEVO');
  createStudyDemo(process.argv[2]);
  console.log('Bóveda de demostración generada.');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
