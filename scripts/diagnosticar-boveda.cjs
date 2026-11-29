const path = require('node:path');
const { diagnoseStudyVault } = require('../src/study-library.cjs');

const directory = process.argv[2] || path.join(__dirname, '../.local/study-vault');
try {
  const report = diagnoseStudyVault(directory);
  console.log(JSON.stringify(report, null, 2));
  if (report.issues.length) process.exitCode = 1;
} catch (error) {
  console.error('No se completó el diagnóstico: '+error.message);
  process.exitCode = 2;
}
