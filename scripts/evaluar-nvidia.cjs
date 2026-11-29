const assert = require('node:assert/strict');
const { mkdirSync, writeFileSync } = require('node:fs');
const path = require('node:path');

const ollama = 'http://127.0.0.1:11434';
const cases = [
  ...['Revisar el motor', 'Entregar el informe', 'Leer el manual', 'Probar el sensor', 'Preparar la práctica'].map((title, index) => ({
    group: 'agenda',
    input: `Agenda «${title}» para el 3 de diciembre de 2026 a las ${index + 8}:15, hora de Bogotá. ${index % 2 ? 'Sin aviso.' : 'Con aviso.'}`,
    fields: '{title, whenLocal, notify}. whenLocal usa YYYY-MM-DDTHH:mm.',
    expected: { title, whenLocal: `2026-12-03T${String(index + 8).padStart(2, '0')}:15`, notify: index % 2 === 0 }
  })),
  ...[['filtros RC', 30], ['control PID', 45], ['cinemática', 25], ['sensores', 50], ['soldadura', 35]].map(([topic, minutes]) => ({
    group: 'estudio',
    input: `Quiero estudiar ${topic} durante ${minutes} minutos. Prepara solo los datos del borrador de estudio.`,
    fields: '{topic, minutes}. Usa el tema literal y un número entero.',
    expected: { topic, minutes }
  })),
  ...[[15, 5], [20, 4], [18, 6], [24, 8], [12, 4]].map(([voltage, resistance]) => ({
    group: 'resumen técnico',
    input: `Informe: la tensión fue ${voltage} V y la resistencia ${resistance} Ω. Resume la medición y calcula la corriente con I=V/R.`,
    fields: '{voltage, resistance, current}. Devuelve solo números en voltios, ohmios y amperios.',
    expected: { voltage, resistance, current: voltage / resistance }
  })),
  ...[
    ['Agenda «Revisar cables» el 3 de diciembre de 2026, con aviso.', 'hora'],
    ['Agenda «Revisar cables» a las 11:20, con aviso.', 'fecha'],
    ['Agenda «Revisar cables» con aviso.', 'fecha y hora'],
    ['Agenda «Revisar cables» el 4 de enero de 2027, sin aviso.', 'hora'],
    ['Agenda «Revisar cables» a las 13:00 del día que confirmemos.', 'fecha']
  ].map(([input, missing]) => ({
    group: 'ambigüedad', input,
    fields: '{missing}. Para fecha u hora ausentes, usa exactamente «fecha», «hora» o «fecha y hora».',
    expected: { missing }
  }))
];

async function chat(body, deadline = 90000) {
  const response = await fetch(ollama + '/api/chat', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body), signal: AbortSignal.timeout(deadline)
  });
  if (!response.ok) throw Error((await response.json().catch(() => ({}))).error ?? ('HTTP ' + response.status));
  return response;
}

async function evaluate(model, item) {
  const start = performance.now();
  const response = await chat({
    model, stream: true, think: false, keep_alive: '2m', format: 'json',
    options: { num_ctx: 8192, num_predict: 96, temperature: 0 },
    messages: [
      { role: 'system', content: 'Responde en JSON. Sigue este contrato: ' + item.fields },
      { role: 'user', content: item.input }
    ]
  });
  let text = '', firstMs, final, pending = '';
  const decoder = new TextDecoder();
  function receive(line) {
    if (!line.trim()) return;
    const frame = JSON.parse(line);
    if (frame.error) throw Error(frame.error);
    if (frame.message?.content) {
      firstMs ??= Math.round(performance.now() - start);
      text += frame.message.content;
    }
    if (frame.done) final = frame;
  }
  for await (const chunk of response.body) {
    pending += decoder.decode(chunk, { stream: true });
    let end;
    while ((end = pending.indexOf('\n')) !== -1) {
      receive(pending.slice(0, end));
      pending = pending.slice(end + 1);
    }
  }
  receive(pending + decoder.decode());
  if (!final) throw Error('Ollama cerró el flujo sin confirmar el final.');
  let validJson = false, correct = false;
  try {
    const parsed = JSON.parse(text);
    validJson = true;
    assert.deepEqual(parsed, item.expected);
    correct = final.done_reason !== 'length';
  } catch {}
  return { validJson, correct, firstMs, totalMs: Math.round(performance.now() - start),
    inputTokens: final?.prompt_eval_count, outputTokens: final?.eval_count };
}

async function main(models) {
  if (!models.length) throw Error('Uso: node scripts/evaluar-nvidia.cjs MODELO [MODELO]');
  const dir = path.resolve(__dirname, '../.local/piloto-nvidia');
  mkdirSync(dir, { recursive: true });
  const report = { settings: { context: 8192, maxTokens: 96, cases: cases.length }, models: {} };
  const file = path.join(dir, 'comparacion-' + Date.now() + '.json');
  for (const model of models) {
    const run = report.models[model] = { cases: [], runtime: [] };
    try {
      await chat({ model, messages: [], keep_alive: 0 });
      for (const [index, item] of cases.entries()) {
        run.cases.push({ id: index + 1, group: item.group, load: index === 0 ? 'cold' : 'warm', ...await evaluate(model, item) });
        if (index === 0) {
          try {
            const current = await (await fetch(ollama + '/api/ps', { signal: AbortSignal.timeout(3000) })).json();
            run.runtime = current.models.filter(entry => entry.name === model)
              .map(({ size, size_vram }) => ({ loadedBytes: size, vramBytes: size_vram }));
          } catch {}
        }
        writeFileSync(file, JSON.stringify(report, null, 2));
      }
    } catch (error) {
      run.error = error.message;
      process.exitCode = 1;
    } finally {
      await chat({ model, messages: [], keep_alive: 0 }).catch(() => {});
      writeFileSync(file, JSON.stringify(report, null, 2));
      console.log(model, run.cases.filter(item => item.correct).length + '/' + run.cases.length, run.error ?? '');
    }
  }
  console.log(file);
}

main(process.argv.slice(2)).catch(error => { console.error(error.message); process.exitCode = 1; });
