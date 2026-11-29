const { spawnSync } = require('node:child_process');
const { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const input = process.argv[2];
const model = process.argv[3];
if (!input) {
  console.error('Uso: node scripts/entrega-gravity.cjs archivo-de-encargo.md [modelo]');
  process.exit(2);
}
const brief = readFileSync(input, 'utf8').trim();
if (!brief || brief.length > 8000) {
  console.error('El encargo debe tener entre 1 y 8000 caracteres.');
  process.exit(2);
}
const local = path.join(root, '.local');
const staging = path.join(local, 'entregas-gravity');
mkdirSync(staging, { recursive: true });
const work = mkdtempSync(path.join(staging, 'encargo-'));
writeFileSync(path.join(work, 'encargo.md'), brief + '\n');
const prompt = [
  'Trabaja solo con el encargo incluido aquí. Devuelve la propuesta directamente en tu respuesta.',
  'Respeta el alcance indicado. Declara como pendientes las pruebas que no ejecutaste.',
  brief
].join('\n\n');
const env = { ...process.env };
for (const name of ['GROQ_API_KEY', 'OPENAI_API_KEY', 'ANTHROPIC_API_KEY', 'GEMINI_API_KEY',
  'GOOGLE_API_KEY', 'CORTANA_CLOUD_TOKEN', 'GH_TOKEN', 'GITHUB_TOKEN']) delete env[name];
const started = Date.now();
const installed = process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'agy', 'bin', 'agy.exe');
const portable = path.join(local, 'antigravity-cli', 'agy.exe');
const cli = installed && existsSync(installed) ? installed : portable;
const result = spawnSync(cli,
  ['--sandbox', '--mode', 'plan', '--output-format', 'json', '--print-timeout', '75s', ...(model ? ['--model', model] : []), '-p', prompt],
  { cwd: work, env, encoding: 'utf8', timeout: 85000, maxBuffer: 512 * 1024, windowsHide: true });
let report;
try { report = JSON.parse(result.stdout); } catch {}
const reply = typeof report?.response === 'string' ? report.response.trim() : '';
if (reply) writeFileSync(path.join(work, 'respuesta.md'), reply + '\n');
const valid = result.status === 0 && report?.status === 'SUCCESS' && Boolean(reply);
writeFileSync(path.join(work, 'estado.json'), JSON.stringify({
  status: valid ? 'pendiente de revisión' : 'bloqueado',
  exitCode: result.status,
  requestedModel: model ?? null,
  cli: cli === portable ? 'portátil' : 'instalada',
  briefBytes: Buffer.byteLength(brief),
  elapsedMs: Date.now() - started,
  usage: report?.usage ?? null,
  errorCode: result.error?.code
}, null, 2));
console.log(work);
if (!valid) {
  console.error('Antigravity no completó el encargo.');
  process.exitCode = 1;
}
