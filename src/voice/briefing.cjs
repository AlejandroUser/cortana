const { execFile } = require('node:child_process');
const { existsSync } = require('node:fs');
const path = require('node:path');

function createBriefingVoice(root) {
  const models = path.join(root, '.local', 'voz-saludo');
  const python = path.join(root, '.local', 'voice-eval', 'venv', 'Scripts', 'python.exe');
  const script = path.join(__dirname, 'kokoro-briefing.py');
  if (![python, script, 'kokoro-v1.0.onnx', 'voices-v1.0.bin', 'packages/kokoro_onnx']
    .every((file, index) => existsSync(index < 2 ? file : path.join(models, file)))) return null;

  let busy = false;
  return function synthesize(text, signal) {
    if (busy) throw Object.assign(Error('Dora está leyendo otro resumen.'), { status: 429 });
    signal.throwIfAborted();
    busy = true;
    return new Promise((resolve, reject) => {
      const env = { SystemRoot: process.env.SystemRoot, PATH: process.env.PATH, PYTHONDONTWRITEBYTECODE: '1' };
      const child = execFile(python, [script, models], {
        cwd: models, env, encoding: 'buffer', signal, windowsHide: true,
        timeout: 45000, maxBuffer: 8 * 1024 * 1024
      }, (error, wav) => {
        busy = false;
        if (error || wav?.length < 44 || wav?.toString('ascii', 0, 4) !== 'RIFF') {
          reject(Object.assign(Error('No se pudo preparar el audio de Dora.'), { status: 503 }));
        } else resolve(wav);
      });
      child.stdin.on('error', () => {});
      child.stdin.end(text, 'utf8');
    });
  };
}

module.exports = { createBriefingVoice };
