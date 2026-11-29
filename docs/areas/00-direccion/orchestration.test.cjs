const test = require('node:test');
const assert = require('node:assert/strict');
const { createCoordinator } = require('../../../src/planning/orchestration.cjs');
const { createApp } = require('../../../src/app.cjs');
const { randomUUID } = require('node:crypto');
const { synthesize } = require('../../../src/planning/orchestration-synthesis.cjs');
const { createGroqProvider } = require('../../../src/providers/groq.cjs');
const { createChatOrchestration } = require('../../../src/planning/chat-orchestration.cjs');

const messages = [{ role: 'system', content: 'Recuerdo ficticio privado' }];
const reviewedBrief = 'Explica un ejercicio público.';

function engine(model, tasks, generate) {
  return { provider: 'fixture', model, tasks, generate };
}

test('la consulta de filtro RC prepara una revisión y conserva los filtros cotidianos en local', async () => {
  const local = engine('local', [], () => assert.fail('No debe llamar a modelos'));
  const specialist = { ...engine('openai/gpt-oss-20b', ['technical'], () => assert.fail('Falta confirmación')), provider: 'Groq' };
  const chat = createChatOrchestration({ local, specialists: [specialist] });
  const session = randomUUID();
  const brief = 'Explícame cómo calcular la frecuencia de corte de un filtro RC con un ejemplo.';
  const draft = await chat.handle({ message: '/especialista ' + brief, session });
  assert.equal(draft.orchestration.status, 'review');
  assert.equal(draft.orchestration.brief, brief);
  assert.deepEqual(draft.orchestration.recipients, ['Groq / openai/gpt-oss-20b']);
  const ordinary = await chat.handle({ message: '/especialista ¿Qué filtro de agua recomiendas?', session });
  assert.equal(ordinary.orchestration.status, 'notice');
});

test('una consulta matemática sin verbo prepara un borrador para Groq', async () => {
  const local = engine('local', [], () => assert.fail('No debe llamar a modelos'));
  const specialist = { ...engine('openai/gpt-oss-20b', ['technical'], () => assert.fail('Falta confirmación')), provider: 'Groq' };
  const chat = createChatOrchestration({ local, specialists: [specialist] });
  const session = randomUUID();
  for (const brief of ['descubrimiento matematico claude', 'descubrimiento matemático Claude']) {
    const { orchestration } = await chat.handle({ message: '/especialista ' + brief, session });
    assert.equal(orchestration.status, 'review');
    assert.equal(orchestration.task, 'technical');
    assert.equal(orchestration.provider, 'Groq');
    assert.equal(orchestration.brief, brief);
  }
  const general = await chat.handle({ message: '/especialista ¿Cómo estás?', session });
  assert.equal(general.orchestration.status, 'notice');
});

test('resuelve localmente sin extracto revisado y enruta por capacidad con él', async () => {
  const coordinate = createCoordinator({
    local: engine('local', [], async input => {
      assert.equal(input.messages, messages);
      return { reply: 'Respuesta local' };
    }),
    specialists: [
      engine('writing', ['writing'], () => assert.fail('Modelo de otra capacidad')),
      engine('technical', ['technical'], async input => {
        assert.deepEqual(input.messages, [{ role: 'user', content: reviewedBrief }]);
        return { reply: 'Explicación' };
      })
    ]
  });
  assert.equal((await coordinate({ task: 'technical', messages })).primary.scope, 'local');
  assert.equal((await coordinate({ task: 'conversation', messages, reviewedBrief })).primary.scope, 'local');
  assert.equal((await coordinate({ task: 'technical', messages, reviewedBrief })).primary.model, 'technical');
});

test('agrupa respuestas diferentes y conserva su procedencia', async () => {
  const coordinate = createCoordinator({
    specialists: [
      engine('uno', ['study'], async () => ({ reply: 'Resultado A' })),
      engine('dos', ['study'], async () => ({ reply: 'Resultado B' })),
      engine('tres', ['study'], () => assert.fail('Máximo dos especialistas'))
    ]
  });
  const result = await coordinate({ task: 'study', reviewedBrief, compare: true });
  assert.equal(result.primary.reply, 'Resultado A');
  assert.deepEqual(result.contrast.map(({ model, reply }) => [model, reply]), [['dos', 'Resultado B']]);
  assert.deepEqual(result.issues, []);
});

test('vuelve al motor local ante cuota o fallo y conserva un resultado parcial', async () => {
  for (const status of [429, 503]) {
    const coordinate = createCoordinator({
      local: engine('local', [], async () => ({ reply: 'Respuesta local' })),
      specialists: [
        engine('parcial', ['study'], async () => ({ reply: 'Fragmento', truncated: true })),
        engine('fallo', ['study'], async () => { throw { status }; })
      ]
    });
    const result = await coordinate({ task: 'study', messages, reviewedBrief, compare: true });
    assert.equal(result.primary.scope, 'local');
    assert.equal(result.partial[0].reply, 'Fragmento');
    assert.equal(result.issues[0].status, status === 429 ? 'quota' : 'unavailable');
  }
});

test('respeta la cancelación antes y durante el proveedor', async () => {
  const controller = new AbortController();
  let calls = 0;
  const coordinate = createCoordinator({
    local: engine('local', [], () => assert.fail('No debe ejecutar respaldo')),
    specialists: [engine('externo', ['study'], async ({ signal }) => {
      assert.ok(signal instanceof AbortSignal);
      calls++;
      controller.abort();
      return { reply: 'Respuesta tardía' };
    })]
  });
  const request = { task: 'study', messages, reviewedBrief, signal: controller.signal };
  await assert.rejects(coordinate(request), { name: 'AbortError' });
  await assert.rejects(coordinate(request), { name: 'AbortError' });
  assert.equal(calls, 1);
});

test('chat HTTP: la confirmación autoriza solo el extracto y se consume una vez', async t => {
  const dispatched = [];
  const local = engine('local', [], async ({ messages }) => {
    if (!messages[0].content.startsWith('Compara las respuestas')) return { reply: 'Respuesta local', truncated: false };
    const { evidence } = JSON.parse(messages[1].content);
    assert.deepEqual(evidence.map(item => item.id), ['A1', 'B1']);
    return { reply: JSON.stringify({
      agreements: [], complements: [], checks: [],
      disagreements: [['A1', 'B1']]
    }), truncated: false };
  });
  local.generateStream = async function* () {};
  const app = createApp({
    database: ':memory:', provider: local, enableStreaming: true,
    specialists: [
      engine('redactor', ['writing'], () => assert.fail('Modelo de otra capacidad')),
      engine('técnico', ['technical'], async input => {
        dispatched.push(input.messages);
        return { reply: 'Explicación de Kirchhoff', truncated: false };
      }),
      engine('revisor', ['technical'], async input => {
        dispatched.push(input.messages);
        return { reply: 'Segunda explicación de Kirchhoff', truncated: false };
      })
    ]
  });
  await new Promise(resolve => app.server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => app.server.close(resolve)));
  const base = 'http://127.0.0.1:' + app.server.address().port;
  const html = await (await fetch(base)).text();
  const token = html.match(/name="cortana-token" content="([a-f0-9]+)"/)[1];
  const session = randomUUID();
  const headers = { 'Content-Type': 'application/json', 'X-Cortana-Token': token };
  const chat = async (message, options = {}) => {
    const { stream, ...body } = options;
    const response = await fetch(base + '/api/chat' + (stream ? '/stream' : ''), {
      method: 'POST', headers,
      body: JSON.stringify({ message, session, ...(stream ? { requestId: randomUUID() } : {}), ...body })
    });
    assert.equal(response.status, 200);
    if (!stream) return response.json();
    const frames = (await response.text()).trim().split('\n').map(line => JSON.parse(line));
    const { readProgressive } = new Function(
      require('node:fs').readFileSync(require('node:path').join(__dirname, '../../../public/progressive.js'), 'utf8') +
      '\nreturn {readProgressive};'
    )();
    return readProgressive(new Response(frames.map(frame => JSON.stringify(frame)).join('\n') + '\n', {
      headers: { 'Content-Type': 'application/x-ndjson' }
    }), { requestId: frames[0].requestId, session, allowOrchestration: true }, () => assert.fail('Sin deltas'));
  };

  assert.ok((await chat('recuerda: Dato ficticio privado de Kirchhoff')).saved);
  assert.equal((await chat('Explícame Kirchhoff en mi contexto privado')).reply, 'Respuesta local');
  const brief = 'Explica la ley de Kirchhoff con un circuito público de ejemplo.';
  const draft = await chat('/especialista ' + brief, { stream: true });
  assert.equal(draft.orchestration.status, 'review');
  assert.equal(draft.orchestration.brief, brief);
  assert.equal(draft.orchestration.task, 'technical');
  const confirm = '/especialista enviar ' + draft.orchestration.id;
  assert.equal((await chat(confirm, { session: randomUUID() })).orchestration.status, 'notice');
  assert.deepEqual(dispatched, []);
  const result = await chat(confirm, { stream: true });
  assert.equal(result.orchestration.model, 'técnico');
  assert.equal(result.orchestration.scope, 'external');
  assert.equal(result.contextCommitted, false);
  assert.equal((await chat(confirm)).orchestration.status, 'notice');
  assert.deepEqual(dispatched, [[{ role: 'user', content: brief }]]);

  const publicSession = randomUUID();
  const publicQuestion = 'Compara robots cartesianos y articulados.';
  const suggestion = await chat(publicQuestion, { session: publicSession });
  assert.equal(suggestion.reply, 'Respuesta local');
  assert.equal(suggestion.orchestrationSuggestion.model, 'técnico');
  assert.equal(suggestion.orchestrationSuggestion.brief, publicQuestion);
  assert.equal(dispatched.length, 1);
  assert.equal((await chat('Explica mi circuito.', { session: randomUUID() })).orchestrationSuggestion, undefined);
  assert.equal((await chat('Explica Kirchhoff.', { session: randomUUID() })).orchestrationSuggestion, undefined);
  assert.equal((await chat(publicQuestion, { session: publicSession })).orchestrationSuggestion, undefined);
  const approved = await chat('/especialista enviar ' + suggestion.orchestrationSuggestion.id, { session: publicSession });
  assert.equal(approved.orchestration.scope, 'external');
  assert.deepEqual(dispatched.at(-1), [{ role: 'user', content: publicQuestion }]);

  const compare = await chat('/especialista comparar ' + brief);
  assert.deepEqual(compare.orchestration.recipients, ['fixture / técnico', 'fixture / revisor']);
  const before = dispatched.length;
  const comparison = await chat('/especialista enviar ' + compare.orchestration.id, { stream: true });
  assert.equal(comparison.orchestration.status, 'compared');
  assert.match(comparison.reply, /Discrepancias.*Aporte 1 \(A1\): «Explicación de Kirchhoff».*Aporte 2 \(B1\)/s);
  assert.match(comparison.reply, /Aporte 2 · fixture \/ revisor/);
  assert.deepEqual(dispatched.slice(before), Array(2).fill([{ role: 'user', content: brief }]));
});

test('la síntesis descarta atribución inválida y omite la comparación si falta una respuesta completa', async () => {
  const outcome = { scope: 'external', status: 'complete', reply: 'Aporte' };
  const local = { async generate() { return { reply: JSON.stringify({
    agreements: [], complements: [], checks: [], disagreements: [['A1', 'B3']]
  }) }; } };
  assert.equal(await synthesize({ local, brief: 'Ejercicio', outcomes: [outcome, outcome] }), null);
  const contradictory = { async generate() { return { reply: JSON.stringify({
    agreements: [['A1', 'B1']], complements: [], checks: [], disagreements: [['B1', 'A1']]
  }) }; } };
  assert.equal(await synthesize({ local: contradictory, brief: 'Ejercicio', outcomes: [outcome, outcome] }), null);
  assert.equal(await synthesize({
    local: { generate: () => assert.fail('No debe sintetizar') },
    brief: 'Ejercicio', outcomes: [outcome, { ...outcome, status: 'partial' }]
  }), null);
});

test('Groq exige credencial, envía el modelo fijo y propaga cuota sin reintento', async () => {
  assert.throws(() => createGroqProvider(), /GROQ_API_KEY/);
  const messages = [{ role: 'user', content: 'Ejercicio ficticio' }];
  const signal = AbortSignal.timeout(1000);
  let calls = 0;
  const provider = createGroqProvider({ apiKey: 'fixture', fetcher: async (url, request) => {
    assert.equal(url, 'https://api.groq.com/openai/v1/chat/completions');
    assert.equal(request.redirect, 'error');
    assert.equal(request.headers.Authorization, 'Bearer fixture');
    assert.equal(request.signal, signal);
    const payload = JSON.parse(request.body);
    assert.equal(payload.model, 'openai/gpt-oss-20b');
    assert.deepEqual(payload.messages, messages);
    calls++;
    return calls === 1
      ? Response.json({ choices: [{ message: { content: 'Texto' }, finish_reason: 'length' }] })
      : new Response(null, { status: 429 });
  } });
  assert.deepEqual(await provider.generate({ messages, signal }), { reply: 'Texto', truncated: true });
  await assert.rejects(provider.generate({ messages, signal }), { status: 429 });
  assert.equal(calls, 2);
});

test('la síntesis conserva el par y omite categorías individuales solapadas', async () => {
  const local = { async generate() {
    return { reply: JSON.stringify({
      agreements: [], disagreements: [['A1', 'B1']], complements: ['A2', 'B2'], checks: ['A2', 'A2']
    }) };
  } };
  const outcomes = ['La presión es de 3 bar. Falta conocer el caudal.', 'La presión es de 6 bar. Revisar la carcasa.'].map(reply => ({
    scope: 'external', status: 'complete', reply
  }));
  const output = await synthesize({ local, brief: 'Compara las propuestas', outcomes });
  assert.match(output, /Complementarios|complementarios/);
  assert.match(output, /Aporte 2 \(B2\): «Revisar la carcasa.»/);
  assert.equal(output.match(/\(A1\)/g).length, 1);
  assert.equal(output.match(/\(B1\)/g).length, 1);
  assert.equal(output.match(/\(A2\)/g).length, 1);
  assert.match(output, /Por verificar\n- Aporte 1 \(A2\): «Falta conocer el caudal\.»/);
  assert.match(output, /4 de 4 fragmentos clasificados/);
});

test('una síntesis vacía revisa una sola pareja y solo cita una equivalencia confirmada', async () => {
  const outcomes = ['La entrada es sin costo.', 'La entrada es gratuita.'].map(reply => ({
    scope: 'external', status: 'complete', reply
  }));
  for (const relation of ['equivalent', 'different', 'uncertain']) {
    const calls = [];
    const local = { async generate(input) {
      calls.push(input);
      return { reply: JSON.stringify(calls.length === 1
        ? { agreements: [], disagreements: [], complements: [], checks: [] }
        : { relation }) };
    } };
    const output = await synthesize({ local, brief: 'Compara el costo', outcomes });
    assert.equal(calls.length, 2);
    assert.deepEqual(JSON.parse(calls[1].messages[1].content), {
      A: outcomes[0].reply, B: outcomes[1].reply
    });
    if (relation === 'equivalent') {
      assert.match(output, /Coincidencias\n- Aporte 1 \(A1\).*Aporte 2 \(B1\)/);
      assert.match(output, /2 de 2 fragmentos clasificados/);
    } else assert.equal(output, null);
  }
});

test('corrige cifras incompatibles en una síntesis mixta y conserva las condiciones explícitas', async () => {
  const local = { async generate() {
    return { reply: JSON.stringify({
      agreements: [['A1', 'B1']], disagreements: [], complements: [], checks: ['A2', 'B2']
    }) };
  } };
  const compare = (a, b) => synthesize({ local, brief: 'Compara', outcomes: [a, b].map(reply => ({
    reply, scope: 'external', status: 'complete'
  })) });
  const output = await compare('Usa USB. La base mide 1 m.', 'Usa USB. La base mide 120 cm.');
  assert.match(output, /Coincidencias\n- Aporte 1 \(A1\).*Aporte 2 \(B1\)/);
  assert.match(output, /Discrepancias\n- Aporte 1 \(A2\).*Aporte 2 \(B2\)/);
  assert.doesNotMatch(output, /Por verificar/);
  const conditional = await compare('Medición sin carga. El cable consume 1 A.',
    'Medición con carga. El cable consume 2 A.');
  assert.doesNotMatch(conditional, /Discrepancias/);
});

test('reconoce equivalencias exactas y delega comparaciones ambiguas al motor local', async () => {
  const outcomesFor = (...replies) => replies.map(reply => ({ scope: 'external', status: 'complete', reply }));
  for (const replies of [
    ['Recorrió 2,5 m.', 'Recorrió 250 cm.'],
    ['La corriente es de 0,0005 A.', 'La corriente es de 500 µA.'],
    ['La tensión es de -0,5 V.', 'La tensión es de -500 mV.']
  ]) {
    const output = await synthesize({
      local: { generate: () => assert.fail('Una equivalencia exacta no requiere el modelo') },
      brief: 'Compara', outcomes: outcomesFor(...replies)
    });
    assert.match(output, /Equivalencia de unidades/);
    for (const reply of replies) assert.ok(output.includes('«' + reply + '»'));
  }
  let calls = 0;
  const local = { generate: async () => { calls++; return { reply: '{}' }; } };
  for (const replies of [
    ['Recorrió 2,5 m.', 'Recorrió 260 cm.'],
    ['El valor es 2,5 m.', 'El valor es 2,5 V.'],
    ['En vacío recorrió 2,5 m.', 'Con carga recorrió 250 cm.'],
    ['Recorrió 2,5 m. Había carga.', 'Recorrió 250 cm.'],
    ['Recorrió 1,000 m.', 'Recorrió 100 cm.']
  ]) {
    assert.equal(await synthesize({ local, brief: 'Compara', outcomes: outcomesFor(...replies) }), null);
  }
  assert.equal(calls, 5);
});

test('la aprobación rechaza el cambio de proveedor y la comparación exige destinos distintos', async () => {
  let calls = 0;
  const original = engine('técnico', ['technical'], async () => { calls++; return { reply: 'Texto' }; });
  const specialists = [original, { ...original }];
  const chat = createChatOrchestration({ local: original, specialists });
  const signal = AbortSignal.timeout(1000);
  const session = randomUUID();
  const send = message => chat.handle({ message, session, signal });
  assert.match((await send('/especialista comparar Explica Kirchhoff')).reply, /dos especialistas/);
  const draft = await send('/especialista Explica Kirchhoff');
  specialists[0] = engine('reemplazo', ['technical'], original.generate);
  const result = await send('/especialista enviar ' + draft.orchestration.id);
  assert.match(result.reply, /Cambió el destinatario/);
  assert.deepEqual(result.orchestration.delivery, []);
  assert.equal(calls, 0);
});

test('cada fallo externo conserva su estado y el respaldo recibe un plazo vigente', async () => {
  for (const [code, status, delivery] of [[401, 'auth', 'rejected'], [429, 'quota', 'rejected'], [500, 'unavailable', 'rejected'], [undefined, 'unavailable', 'unconfirmed'], ['hang', 'timeout', 'unconfirmed']]) {
    const specialist = engine('técnico', ['technical'], async () => {
      if (code === 'hang') return new Promise(() => {});
      throw Object.assign(new Error('fixture'), { status: code });
    });
    const timer = setTimeout(() => {}, 1100);
    try {
      const coordinate = createCoordinator({
        externalTimeoutMs: 20, specialists: [specialist],
        local: engine('local', [], async ({ signal }) => {
          assert.equal(signal.aborted, false);
          return { reply: 'Respuesta local' };
        })
      });
      const result = await coordinate({
        task: 'technical', messages: [], reviewedBrief: 'Explica Kirchhoff',
        signal: AbortSignal.timeout(1000)
      });
      assert.equal(result.primary.scope, 'local');
      assert.equal(result.issues[0].status, status);
      assert.equal(result.issues[0].delivery, delivery);
    } finally {
      clearTimeout(timer);
    }
  }
});

test('la comparación declara fragmentos omitidos y sin clasificar', async () => {
  const outcomes = [
    Array.from({ length: 15 }, (_, index) => `Punto ${index + 1}.`).join('\n'),
    'Un aporte separado.'
  ].map(reply => ({ scope: 'external', status: 'complete', reply }));
  const local = { generate: async () => ({ reply: JSON.stringify({
    agreements: [], disagreements: [], complements: ['B1'], checks: []
  }) }) };
  const result = await synthesize({ local, outcomes, brief: 'Compara los aportes' });
  assert.match(result, /1 de 16 fragmentos clasificados/);
  assert.match(result, /12 sin clasificar y 3 omitidos por límite/);
  assert.match(result, /Comparación incompleta/);
});
