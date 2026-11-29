const tasks = new Set(['conversation', 'study', 'technical', 'writing']);

function classifyBrief(brief) {
  const normalized = brief.normalize('NFD').replace(/\p{Diacritic}/gu, '');
  if (/\b(circuitos?|kirchhoff|ohm|voltaje|mecatronica|programacion|algoritmos?|robots?|matematic[oa]s?|teoremas?|ecuaciones?|ecuacion)\b/i.test(normalized)) return 'technical';
  if (/\b(?:filtros?\s+(?:rc|rlc|pasa[- ]?(?:baj[oa]s?|alt[oa]s?|bandas?))|frecuencias?\s+de\s+corte)\b/i.test(normalized)) return 'technical';
  if (/\b(temario|repaso|estudiar|estudio|practica|examen)\b/i.test(normalized)) return 'study';
  if (/\b(redacta|redactar|revisa|reescribe|traduce|traduccion|resume|resumen)\b/i.test(normalized)) return 'writing';
  return 'conversation';
}

function createCoordinator({ local, specialists = [], externalTimeoutMs = 20000 }) {
  return async function coordinate({ task, messages, reviewedBrief, compare = false, approvedEngines, onDelivery = () => {}, signal }) {
    if (!tasks.has(task)) throw new TypeError('Tipo de encargo inválido.');
    signal?.throwIfAborted();

    // reviewedBrief comes from an explicit review, independent of the local chat.
    const brief = typeof reviewedBrief === 'string' ? reviewedBrief.trim() : '';
    const eligible = brief && task !== 'conversation'
      ? approvedEngines ?? specialists.filter(engine => engine.tasks.includes(task)).slice(0, compare ? 2 : 1)
      : [];
    const outcomes = [];

    async function consult(engine, scope, input) {
      const source = { provider: engine.provider, model: engine.model, scope };
      const external = scope === 'external';
      const deadline = external ? AbortSignal.timeout(externalTimeoutMs) : null;
      const attempt = deadline && signal ? AbortSignal.any([signal, deadline]) : deadline ?? signal;
      let stop;
      const report = (status, delivery, reply) => {
        const outcome = { ...source, status, ...(reply ? { reply } : {}), ...(external ? { delivery } : {}) };
        if (external) onDelivery(outcome);
        return outcome;
      };
      try {
        attempt?.throwIfAborted();
        if (external) onDelivery({ ...source, status: 'pending', delivery: 'unconfirmed' });
        const generation = engine.generate({ messages: input, signal: attempt });
        const result = external ? await Promise.race([generation, new Promise((resolve, reject) => {
          stop = () => reject(attempt.reason);
          attempt.addEventListener('abort', stop, { once: true });
          if (attempt.aborted) stop();
        })]) : await generation;
        signal?.throwIfAborted();
        if (typeof result?.reply !== 'string' || !result.reply.trim()) {
          return report('invalid', 'responded');
        }
        return report(result.truncated ? 'partial' : 'complete', 'responded', result.reply.trim());
      } catch (error) {
        signal?.throwIfAborted();
        if (deadline?.aborted) return report('timeout', 'unconfirmed');
        const code = error?.status;
        if (code === 429) return report('quota', 'rejected');
        if (code === 401 || code === 403) return report('auth', 'rejected');
        if (Number.isInteger(code)) return report('unavailable', 'rejected');
        return report('unavailable', 'unconfirmed');
      } finally {
        if (stop) attempt.removeEventListener('abort', stop);
      }
    }

    for (const engine of eligible) {
      signal?.throwIfAborted();
      outcomes.push(await consult(engine, 'external', [
        { role: 'user', content: brief }
      ]));
    }
    if (!outcomes.some(outcome => outcome.status === 'complete')) {
      outcomes.push(await consult(local, 'local', messages));
    }

    const complete = outcomes.filter(outcome => outcome.status === 'complete');
    const partial = outcomes.filter(outcome => outcome.status === 'partial');
    const primary = complete[0] ?? partial[0] ?? null;
    const contrast = primary
      ? complete.slice(1).filter(outcome => outcome.reply !== primary.reply)
      : [];
    return {
      primary,
      contrast,
      partial: partial.filter(outcome => outcome !== primary),
      issues: outcomes.filter(outcome => !outcome.reply),
      outcomes
    };
  };
}

module.exports = { classifyBrief, createCoordinator };
