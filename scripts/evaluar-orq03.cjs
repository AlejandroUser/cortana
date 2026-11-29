const { synthesize } = require('../src/planning/orchestration-synthesis.cjs');
const { createOllamaProvider } = require('../src/providers/ollama.cjs');

// Expected categories and fragment IDs are declared separately from the model input.
const cases = [
  ['equivalencia', 'La caída es de -0,5 V.', 'La caída es de -500 mV.', { Coincidencias: [['A1', 'B1']] }],
  ['negación', 'La licencia permite redistribuir el PDF.', 'La licencia prohíbe redistribuir el PDF.', { Discrepancias: [['A1', 'B1']] }],
  ['cifras', 'El taller empieza a las 8:30.', 'El taller empieza a las 9:30.', { Discrepancias: [['A1', 'B1']] }],
  ['condiciones', 'En reposo consume 2 mA.', 'Durante la transmisión consume 20 mA.', { 'Aportes complementarios': [['A1'], ['B1']] }],
  ['acción y dato pendiente', 'Mide la separación antes de cortar.', 'Todavía no sabemos el espesor.', { 'Aportes complementarios': [['A1']], 'Por verificar': [['B1']] }],
  ['paráfrasis', 'El museo permanece cerrado los lunes.', 'Los lunes el museo no abre.', { Coincidencias: [['A1', 'B1']] }],
  ['mezcla', 'El motor requiere 6 V. El manual no indica la corriente máxima.', 'El motor requiere 6 V. Comprueba el sentido de giro.', { Coincidencias: [['A1', 'B1']], 'Aportes complementarios': [['B2']], 'Por verificar': [['A2']] }],
  ['aporte parcial', 'La prueba dura dos horas.', 'La prueba dura dos horas.', null],
  ['reserva: política equivalente', 'La inscripción es gratuita.', 'Inscribirse no tiene costo.', { Coincidencias: [['A1', 'B1']] }],
  ['reserva: requisito pendiente', 'El plazo vence el viernes. No se especifica el formato de entrega.', 'El plazo vence el viernes. Confirma el correo del destinatario.', { Coincidencias: [['A1', 'B1']], 'Aportes complementarios': [['B2']], 'Por verificar': [['A2']] }]
];

const holdout = [
  ['paráfrasis: entrega', 'La entrega puede hacerse hasta el domingo inclusive.', 'El domingo es el último día para entregar.', { Coincidencias: [['A1', 'B1']] }],
  ['paráfrasis: energía', 'El dispositivo puede funcionar sin batería.', 'La batería es opcional para operar el dispositivo.', { Coincidencias: [['A1', 'B1']] }],
  ['paráfrasis: conservación', 'Guarda una copia del archivo original.', 'Conserva un respaldo del archivo original.', { Coincidencias: [['A1', 'B1']] }],
  ['paráfrasis: acceso', 'Solo los miembros pueden acceder al taller.', 'Las personas que no son miembros no pueden entrar al taller.', { Coincidencias: [['A1', 'B1']] }],
  ['oposición: obligación', 'La firma del tutor es obligatoria.', 'La firma del tutor es opcional.', { Discrepancias: [['A1', 'B1']] }],
  ['oposición: cantidad', 'La longitud del cable es de 12 cm.', 'La longitud del cable es de 120 cm.', { Discrepancias: [['A1', 'B1']] }],
  ['condición: temperatura', 'A 20 grados alcanza 3 horas de autonomía.', 'A 5 grados alcanza 2 horas de autonomía.', { 'Aportes complementarios': [['A1'], ['B1']] }],
  ['equivalencia: corriente', 'El consumo es de 0,025 A.', 'El consumo es de 25 mA.', { Coincidencias: [['A1', 'B1']] }],
  ['dudas distintas', 'Se desconoce la fecha de entrega.', 'Todavía no conocemos el peso máximo.', { 'Por verificar': [['A1'], ['B1']] }],
  ['acuerdo y corrección', 'El módulo usa USB. La caja mide 20 cm.', 'El módulo usa USB. La caja mide 30 cm.', { Coincidencias: [['A1', 'B1']], Discrepancias: [['A2', 'B2']] }],
  ['acción y duda', 'Verifica el número de serie en la etiqueta.', 'No consta la versión del firmware.', { 'Aportes complementarios': [['A1']], 'Por verificar': [['B1']] }],
  ['aporte parcial: discrepancia', 'El repuesto cuesta veinte euros.', 'El repuesto cuesta cuarenta euros.', null]
];

const controls = [
  ['horario equivalente', 'La biblioteca abre a mediodía.', 'La biblioteca abre a las doce del día.', { Coincidencias: [['A1', 'B1']] }],
  ['reserva de cupo', 'Se requiere reservar plaza antes de asistir.', 'Para asistir primero hay que apartar un cupo.', { Coincidencias: [['A1', 'B1']] }],
  ['dirección distinta', 'La válvula se abre hacia la izquierda.', 'La válvula se abre hacia la derecha.', { Discrepancias: [['A1', 'B1']] }],
  ['estados distintos', 'El LED está apagado durante el arranque.', 'El LED está encendido al terminar el arranque.', { 'Aportes complementarios': [['A1'], ['B1']] }],
  ['alcance distinto', 'El descuento se aplica solo a estudiantes.', 'El descuento también se aplica a docentes.', { Discrepancias: [['A1', 'B1']] }],
  ['negación equivalente', 'El pase no caduca.', 'El pase tiene vigencia indefinida.', { Coincidencias: [['A1', 'B1']] }]
];

const discrepancies = [
  ['mezcla: corriente', 'El adaptador usa USB. El cable consume 100 mA.', 'El adaptador usa USB. El cable consume 200 mA.', { Coincidencias: [['A1', 'B1']], Discrepancias: [['A2', 'B2']] }],
  ['mezcla: escalas', 'La caja es de cartón. La base mide 1 m.', 'La caja es de cartón. La base mide 120 cm.', { Coincidencias: [['A1', 'B1']], Discrepancias: [['A2', 'B2']] }],
  ['límite ampliado', 'La beca es solo para residentes.', 'La beca también admite a no residentes.', { Discrepancias: [['A1', 'B1']] }],
  ['condiciones compatibles', 'El servicio solo abre los lunes en enero.', 'El servicio también abre los martes en febrero.', { 'Aportes complementarios': [['A1'], ['B1']] }]
];

function classifications(text) {
  const sections = {};
  let section;
  for (const line of text.split('\n')) {
    if (line.startsWith('### ')) section = line.slice(4);
    if (line.startsWith('- ') && section) {
      (sections[section] ??= []).push([...line.matchAll(/Aporte [12] \(([AB]\d+)\):/g)].map(match => match[1]).sort().join('/'));
    }
  }
  return normalize(sections);
}

function normalize(sections) {
  return Object.entries(sections).sort(([a], [b]) => a.localeCompare(b))
    .map(([name, rows]) => [name, [...rows].sort()]);
}

async function run() {
  const provider = createOllamaProvider();
  const selected = process.argv.includes('--discrepancias') ? discrepancies
    : process.argv.includes('--controles') ? controls
    : process.argv.includes('--reserva') ? holdout
    : process.argv.includes('--ampliada') ? cases : cases.slice(0, 8);
  const caseName = process.argv.find(arg => arg.startsWith('--caso='))?.slice('--caso='.length);
  const fallbackOnly = process.argv.includes('--rescate-controles');
  const matched = fallbackOnly ? controls.filter(([, , , expected]) => !expected.Coincidencias)
    : caseName ? selected.filter(([name]) => name === caseName) : selected;
  if (!matched.length) throw new Error('El caso solicitado no existe en la tanda.');
  for (const [name, a, b, expected] of matched) {
    let calls = 0;
    let modelStatus = 'not-called';
    let modelReply;
    const start = performance.now();
    const result = await synthesize({
      local: { async generate(input) {
        calls++;
        if (fallbackOnly && calls === 1) return { reply: '{"agreements":[],"disagreements":[],"complements":[],"checks":[]}' };
        modelStatus = 'failed';
        const output = await provider.generate(input);
        modelStatus = output.truncated ? 'truncated' : 'complete';
        if (process.argv.includes('--diagnostico')) modelReply = output.reply;
        return output;
      } },
      brief: 'Compara estas dos respuestas y organiza sus aportes.',
      outcomes: [
        { scope: 'external', status: 'complete', reply: a },
        { scope: 'external', status: expected ? 'complete' : 'partial', reply: b }
      ],
      signal: AbortSignal.timeout(35000)
    }).catch(error => ({ error: error.name }));
    const actual = typeof result === 'string' ? classifications(result) : result;
    const target = expected && !fallbackOnly ? normalize(Object.fromEntries(
      Object.entries(expected).map(([name, rows]) => [name, rows.map(row => row.join('/'))])
    )) : null;
    console.log(JSON.stringify({ name, pass: JSON.stringify(actual) === JSON.stringify(target),
      calls, modelStatus, ms: Math.round(performance.now() - start), actual, expected: target, modelReply }));
  }
}

run().catch(error => { console.error(error.message); process.exitCode = 1; });
