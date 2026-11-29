const { randomUUID } = require('node:crypto');
const { classifyBrief, createCoordinator } = require('./orchestration.cjs');
const { synthesize } = require('./orchestration-synthesis.cjs');

const taskLabels = {
  technical: 'consulta técnica',
  study: 'estudio',
  writing: 'redacción',
  conversation: 'conversación general'
};

const outcomeLabels = {
  complete: 'respuesta recibida', partial: 'respuesta parcial recibida',
  pending: 'envío iniciado, recepción sin confirmar',
  timeout: 'plazo agotado, recepción sin confirmar',
  auth: 'credencial o permiso rechazado', quota: 'cuota agotada',
  invalid: 'respuesta inválida'
};

function summarizeDelivery(deliveries) {
  return [...deliveries.values()].map(({ provider, model, status, delivery }) =>
    `- ${provider} / ${model}: ${outcomeLabels[status] ?? (delivery === 'rejected' ? 'error HTTP del proveedor' : 'fallo de red, recepción sin confirmar')}`
  ).join('\n');
}

function createChatOrchestration({ local, specialists }) {
  const coordinate = createCoordinator({ local, specialists });
  const pending = new Map();
  const active = new Set();

  function clear() {
    pending.clear();
    for (const controller of active) controller.abort();
  }

  function prepare(session, brief, compare = false) {
    const task = classifyBrief(brief);
    const candidates = task === 'conversation' ? [] : specialists.filter(engine => engine.tasks.includes(task));
    const distinct = new Map();
    for (const engine of candidates) {
      const identity = JSON.stringify([engine.provider, engine.model]);
      if (!distinct.has(identity)) distinct.set(identity, engine);
    }
    const selected = [...distinct.values()].slice(0, compare ? 2 : 1);
    if (selected.length < (compare ? 2 : 1)) return null;
    const [{ provider, model }] = selected;
    const id = randomUUID();
    const now = Date.now();
    for (const [key, draft] of pending) if (draft.expires <= now) pending.delete(key);
    pending.delete(session);
    if (pending.size >= 128) pending.delete(pending.keys().next().value);
    const recipients = selected.map(engine => ({ engine, provider: engine.provider, model: engine.model }));
    pending.set(session, { id, task, brief, compare, recipients, expires: now + 5 * 60 * 1000 });
    return { status: 'review', task, brief, id, provider, model, recipients: selected.map(engine => engine.provider + ' / ' + engine.model) };
  }

  function suggest({ session, message, usesPrivateContext }) {
    if (!specialists.length || usesPrivateContext || message.length > 500) return null;
    const normalized = message.normalize('NFD').replace(/\p{Diacritic}/gu, '');
    if (!/^(explica|compara|redacta|resume|traduce|disena)\s/i.test(normalized)) return null;
    if (/\b(mi|mis|mio|mia|nuestro|agenda|calendario|recuerdo|correo|contrasena|token|clave|cedula|telefono)\b|@|https?:\/\//i.test(normalized)) return null;
    if (/(?:\d[\s().-]*){7,}/.test(normalized)) return null;
    return prepare(session, message);
  }

  async function handle({ message, session, signal }) {
    const started = Date.now();
    const response = (reply, extra) => ({
      session, reply, truncated: false, sources: [], academicScope: null,
      elapsedSeconds: (Date.now() - started) / 1000,
      contextCommitted: false, orchestration: { status: 'notice' }, ...extra
    });
    if (!specialists.length) return response('El piloto de especialistas aún no está habilitado.');
    const argument = message.replace(/^\/especialista\s*/i, '').trim();
    if (!argument) return response('Escribe /especialista seguido del texto público. Para consultar a dos modelos, usa /especialista comparar seguido del texto.');
    const confirmation = argument.match(/^enviar\s+([a-f0-9-]{36})$/i);
    if (!confirmation && /^enviar(?:\s|$)/i.test(argument)) {
      return response('Usa el comando de confirmación del borrador mostrado en este chat.');
    }
    if (!confirmation) {
      const compare = /^comparar(?:\s|$)/i.test(argument);
      const brief = compare ? argument.slice('comparar'.length).trim() : argument;
      const task = classifyBrief(brief);
      const draft = prepare(session, brief, compare);
      if (!draft) {
        pending.delete(session);
        return response(compare ? 'No hay dos especialistas disponibles para este encargo.' : `Clasificación: ${taskLabels[task]}. Usa el chat local para esta solicitud.`);
      }
      return response([
        `**Borrador para ${draft.recipients.join(' y ')}** · ${taskLabels[task]}`,
        `Revisa el texto del borrador. Si autorizas compartirlo, escribe /especialista enviar ${draft.id}. El borrador vence en cinco minutos.`
      ].join('\n\n'), { orchestration: draft });
    }

    const draft = pending.get(session);
    if (!draft || draft.id !== confirmation[1]) return response('Sin envío para esta confirmación. Prepara un borrador nuevo desde este chat.', { orchestration: { status: 'notice', delivery: [] } });
    signal.throwIfAborted();
    pending.delete(session);
    if (draft.expires <= Date.now()) return response('El borrador venció. El texto no se envió.', { orchestration: { status: 'notice', delivery: [] } });
    if (draft.recipients.some(({ engine, provider, model }) =>
      !specialists.includes(engine) || engine.provider !== provider || engine.model !== model || !engine.tasks.includes(draft.task)
    )) return response('Cambió el destinatario aprobado. El texto no se envió; prepara un borrador nuevo.', { orchestration: { status: 'notice', delivery: [] } });
    const controller = new AbortController();
    const deliveries = new Map();
    const deliveryResult = () => [...deliveries.values()];
    active.add(controller);
    try {
      const runSignal = AbortSignal.any([signal, controller.signal]);
      const result = await coordinate({
        task: draft.task,
        reviewedBrief: draft.brief,
        messages: [{ role: 'user', content: draft.brief }],
        compare: draft.compare,
        approvedEngines: draft.recipients.map(recipient => recipient.engine),
        onDelivery: ({ reply, ...outcome }) => deliveries.set(JSON.stringify([outcome.provider, outcome.model]), outcome),
        signal: runSignal
      });
      if (draft.compare) {
        const synthesis = await synthesize({ local, brief: draft.brief, outcomes: result.outcomes, signal: runSignal });
        const contributions = result.outcomes.filter(item => item.reply);
        const excerpts = contributions.map((item, index) => {
          const clipped = item.reply.length > 1800;
          return `### Aporte ${index + 1} · ${item.provider} / ${item.model}${item.scope === 'local' ? ' (respaldo local)' : ''}\n` +
            item.reply.slice(0, 1800) + (clipped || item.status === 'partial' ? '\n\nExtracto parcial.' : '');
        });
        return response([
          synthesis ? '**Comparación de Cortana · interpretación sin verificación externa**\n\n' + synthesis : 'No se generó una comparación semántica. Cobertura sin evaluar. Se muestran los aportes disponibles.',
          ...excerpts,
          '### Estado de los envíos\n' + summarizeDelivery(deliveries)
        ].join('\n\n'), { orchestration: { status: synthesis ? 'compared' : 'comparison_unavailable', issues: result.issues, delivery: deliveryResult() } });
      }
      const answer = result.primary;
      if (!answer) return response('No se pudo completar el encargo.\n\n' + summarizeDelivery(deliveries), { orchestration: { status: 'failed', issues: result.issues, delivery: deliveryResult() } });
      const clipped = answer.reply.length > 6000;
      const reply = [
        `**${answer.scope === 'local' ? 'Respaldo local' : 'Respuesta del especialista'} · ${answer.provider} / ${answer.model}**`,
        answer.reply.slice(0, 6000),
        summarizeDelivery(deliveries),
        ...(answer.status === 'partial' || clipped ? ['La respuesta del encargo está incompleta.'] : [])
      ].join('\n\n');
      return response(reply, {
        orchestration: {
          status: answer.status === 'partial' || clipped ? 'partial' : 'complete',
          task: draft.task, scope: answer.scope, provider: answer.provider,
          model: answer.model, issues: result.issues, delivery: deliveryResult()
        }
      });
    } catch (error) {
      if (controller.signal.aborted || signal.aborted) {
        const reason = controller.signal.aborted ? 'El contexto cambió.' : 'El encargo se interrumpió.';
        return response(reason + '\n\n' + (summarizeDelivery(deliveries) || 'El texto no se envió.'), { orchestration: { status: 'interrupted', delivery: deliveryResult() } });
      }
      throw error;
    } finally {
      active.delete(controller);
    }
  }

  return { clear, handle, suggest };
}

module.exports = { createChatOrchestration };
