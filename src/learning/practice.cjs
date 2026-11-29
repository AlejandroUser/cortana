const fs = require('node:fs');
const path = require('node:path');
const {randomUUID} = require('node:crypto');
const {DatabaseSync} = require('node:sqlite');
const {subjects} = require('./practice-catalog.cjs');

const day = 24 * 60 * 60 * 1000;
const byId = new Map(subjects.map(subject => [subject.id, subject]));

function invalid(message, status = 400) {
  return Object.assign(new Error(message), {status});
}

function checkAnswer(answer, required) {
  if (typeof answer !== 'string' || answer.length > 4000 || answer.includes('\0')) {
    throw invalid('Escribe una respuesta de hasta 4000 caracteres.');
  }
  if (required && !answer.trim()) throw invalid('Intenta responder antes de comparar.');
}

function openPractice(file = ':memory:', now = Date.now) {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), {recursive: true});
  const db = new DatabaseSync(file);
  db.exec(`PRAGMA busy_timeout=5000;
    CREATE TABLE IF NOT EXISTS study_practice (
      id TEXT PRIMARY KEY, subject TEXT NOT NULL, exercise TEXT NOT NULL,
      started_at INTEGER NOT NULL, answer TEXT NOT NULL DEFAULT '',
      hint_used INTEGER NOT NULL DEFAULT 0, compared INTEGER NOT NULL DEFAULT 0,
      finished_at INTEGER, score INTEGER, due_at INTEGER, streak INTEGER NOT NULL DEFAULT 0
    );
    CREATE UNIQUE INDEX IF NOT EXISTS practice_one_active ON study_practice((1)) WHERE finished_at IS NULL;
    CREATE INDEX IF NOT EXISTS practice_history ON study_practice(subject,finished_at);`);
  const activeRow = db.prepare('SELECT * FROM study_practice WHERE finished_at IS NULL');
  const find = db.prepare('SELECT * FROM study_practice WHERE id=?');
  const recent = db.prepare('SELECT * FROM study_practice WHERE finished_at IS NOT NULL ORDER BY finished_at DESC,rowid DESC LIMIT 1');
  const lastSubject = db.prepare('SELECT due_at,streak FROM study_practice WHERE subject=? AND finished_at IS NOT NULL ORDER BY finished_at DESC,rowid DESC LIMIT 1');
  const count = db.prepare('SELECT count(*) AS n FROM study_practice WHERE subject=? AND finished_at IS NOT NULL');

  function state() {
    const row = activeRow.get();
    let active = null;
    if (row) {
      const ex = JSON.parse(row.exercise);
      active = {id:row.id, subject:row.subject, subjectName:ex.name, topic:ex.topic,
        prompt:ex.prompt, answer:row.answer, tool:ex.tool, hintUsed:Boolean(row.hint_used),
        hint:row.hint_used ? ex.hint : null, solution:row.compared ? ex.solution : null,
        phase:row.compared ? 'compare' : 'answer'};
    }
    const latest = recent.get();
    return {
      subjects: subjects.map(({id,name,topic}) => ({
        id,name,topic,dueAt:lastSubject.get(id)?.due_at ?? null,completed:count.get(id).n
      })),
      active,
      last:latest ? {subject:latest.subject,subjectName:JSON.parse(latest.exercise).name,
        score:latest.score,finishedAt:latest.finished_at,dueAt:latest.due_at} : null
    };
  }

  function mutate(fn) {
    db.exec('BEGIN IMMEDIATE');
    try {
      fn();
      const result = state();
      db.exec('COMMIT');
      return result;
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }

  function attempt(id) {
    if (typeof id !== 'string' || id.length !== 36) throw invalid('Identificador de práctica inválido.');
    const row = find.get(id);
    if (!row) throw invalid('La práctica ya no está disponible.',404);
    return row;
  }
  function answering(id) {
    const row = attempt(id);
    if (row.finished_at !== null || row.compared) throw invalid('La práctica avanzó. Vuelve a abrirla.',409);
    return row;
  }

  function start(id) {
    return mutate(() => {
      const subject = byId.get(id);
      if (!subject) throw invalid('Elige una materia del piloto.');
      const current = activeRow.get();
      if (current) {
        if (current.subject !== id) throw invalid('Termina la práctica abierta antes de empezar otra materia.',409);
        return;
      }
      const [prompt,hint,solution] = subject.exercises[count.get(id).n % subject.exercises.length];
      const exercise = {name:subject.name,topic:subject.topic,tool:subject.tool,prompt,hint,solution};
      db.prepare('INSERT INTO study_practice(id,subject,exercise,started_at) VALUES (?,?,?,?)')
        .run(randomUUID(),id,JSON.stringify(exercise),now());
    });
  }

  function checkBase(row, answer, base) {
    if (base === undefined) return;
    checkAnswer(base,false);
    if (row.answer !== base && row.answer !== answer) {
      throw invalid('La respuesta cambió en otro dispositivo. Recupera el intento antes de guardar.',409);
    }
  }

  function save(id, answer, base) {
    checkAnswer(answer,false);
    return mutate(() => {
      checkBase(answering(id),answer,base);
      db.prepare('UPDATE study_practice SET answer=? WHERE id=?').run(answer,id);
    });
  }

  function hint(id) {
    return mutate(() => {
      answering(id);
      db.prepare('UPDATE study_practice SET hint_used=1 WHERE id=?').run(id);
    });
  }

  function compare(id, answer, base) {
    checkAnswer(answer,true);
    return mutate(() => {
      const row = attempt(id);
      checkBase(row,answer,base);
      if (row.finished_at !== null || (row.compared && row.answer !== answer)) {
        throw invalid('La respuesta ya fue comparada.',409);
      }
      db.prepare('UPDATE study_practice SET answer=?,compared=1 WHERE id=?').run(answer,id);
    });
  }

  function finish(id, score) {
    if (!Number.isInteger(score) || score < 0 || score > 2) throw invalid('Valora el intento entre 0 y 2.');
    return mutate(() => {
      const row = attempt(id);
      if (row.finished_at !== null) {
        if (row.score !== score) throw invalid('Este intento ya tiene una valoración.',409);
        return;
      }
      if (!row.compared) throw invalid('Compara tu respuesta antes de valorar el intento.',409);
      const previous = lastSubject.get(row.subject);
      const streak = score === 2 && !row.hint_used ? (previous?.streak ?? 0) + 1 : 0;
      const gap = streak >= 3 ? 7 : streak === 2 ? 3 : 1;
      const time = now();
      db.prepare('UPDATE study_practice SET score=?,finished_at=?,due_at=?,streak=? WHERE id=?')
        .run(score,time,time+gap*day,streak,id);
    });
  }

  return {state,start,save,hint,compare,finish,close:() => db.close()};
}

module.exports = {openPractice};
