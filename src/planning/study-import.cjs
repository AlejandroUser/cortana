const { createHash } = require('node:crypto');
const { toUtc } = require('../agenda.cjs');

function text(value, label, max) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max) {
    throw Error(label + ': escribe entre 1 y ' + max + ' caracteres.');
  }
  return value.trim();
}

function previewPlan(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input) ||
      Object.keys(input).some(key => !['title', 'sessions'].includes(key)) ||
      !Array.isArray(input.sessions) || !input.sessions.length || input.sessions.length > 14) {
    throw Error('El plan debe tener un título y entre 1 y 14 sesiones.');
  }
  const title = text(input.title, 'Título del plan', 100);
  const sessions = input.sessions.map((session, index) => {
    if (!session || typeof session !== 'object' || Array.isArray(session) ||
        Object.keys(session).some(key => !['topic', 'resource', 'minutes', 'exercise', 'evidence', 'whenLocal'].includes(key))) {
      throw Error('Formato inválido en la sesión ' + (index + 1) + '.');
    }
    const topic = text(session.topic, 'Tema', 90);
    const resource = text(session.resource, 'Recurso', 500);
    const url = URL.parse(resource);
    if (!url || !['https:', 'http:'].includes(url.protocol) || url.username || url.password) {
      throw Error('El enlace de recurso debe ser HTTP o HTTPS y estar libre de credenciales.');
    }
    const { minutes } = session;
    if (!Number.isInteger(minutes) || minutes < 5 || minutes > 240) throw Error('Duración fuera del intervalo de 5 a 240 minutos.');
    const exercise = text(session.exercise, 'Ejercicio', 400);
    const evidence = text(session.evidence, 'Evidencia', 400);
    const whenLocal = session.whenLocal ?? '';
    if (whenLocal !== '') toUtc(whenLocal);
    return { topic, resource, minutes, exercise, evidence, whenLocal };
  });
  return { title, sessions };
}

function selectedEvents(plan, selected) {
  if (!Array.isArray(selected) || !selected.length || new Set(selected).size !== selected.length ||
      selected.some(index => !Number.isInteger(index) || index < 0 || index >= plan.sessions.length)) {
    throw Error('Selecciona al menos una sesión válida, una sola vez.');
  }
  const identity = JSON.stringify([plan.title, plan.sessions.map(({ whenLocal, ...details }) => details)]);
  return selected.map(index => {
    const { topic, resource, minutes, exercise, evidence, whenLocal } = plan.sessions[index];
    if (!whenLocal) throw Error('Completa la fecha y hora de las sesiones seleccionadas.');
    const hex = createHash('sha256').update('study-plan-v1\0' + identity + '\0' + index).digest('hex');
    const key = [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20, 32)].join('-');
    return {
      key,
      studySession: { topic, resource, minutes, exercise, evidence },
      input: {
        title: plan.title + ' · ' + topic,
        whenLocal,
        notify: true,
        kind: 'activity',
        syllabus: [`Recurso: ${resource}`, `Duración: ${minutes} min`, `Ejercicio: ${exercise}`, `Evidencia: ${evidence}`].join('\n')
      }
    };
  });
}

module.exports = { previewPlan, selectedEvents };
