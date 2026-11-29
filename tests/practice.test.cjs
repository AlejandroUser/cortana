const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {openPractice} = require('../src/learning/practice.cjs');
const {subjects} = require('../src/learning/practice-catalog.cjs');

test('las seis materias presentan tres consignas distintas con pista y clave protegidas', () => {
  const store = openPractice();
  try {
    assert.equal(store.state().subjects.length,6);
    for (const subject of subjects) {
      const prompts = new Set();
      for (let index=0; index<3; index++) {
        const {active} = store.start(subject.id);
        assert.equal(active.subjectName,subject.name);
        assert.equal(active.hint,null);
        assert.equal(active.solution,null);
        prompts.add(active.prompt);
        assert.ok(store.hint(active.id).active.hint);
        assert.throws(() => store.compare(active.id,' '));
        assert.ok(store.compare(active.id,'Mi razonamiento').active.solution);
        store.finish(active.id,1);
      }
      assert.equal(prompts.size,3);
    }
  } finally {store.close();}
});

test('el borrador sobrevive al reinicio y evita reemplazos desde otro dispositivo', () => {
  const dir=path.resolve(__dirname,'../.local');
  fs.mkdirSync(dir,{recursive:true});
  const temp=fs.mkdtempSync(path.join(dir,'test-semestre-'));
  const file=path.join(temp,'practice.sqlite');
  let first=openPractice(file);
  let other;
  try {
    const {id}=first.start('circuitos').active;
    first.hint(id);
    first.save(id,'Borrador');
    first.close();
    first=openPractice(file);
    assert.equal(first.start('circuitos').active.id,id);
    assert.equal(first.state().active.answer,'Borrador');
    assert.equal(first.state().active.hintUsed,true);
    assert.throws(()=>first.start('ingles'),{status:409});
    other=openPractice(file);
    first.save(id,'3 mA','Borrador');
    assert.throws(()=>other.save(id,'Texto en Android','Borrador'),{status:409});
    assert.throws(()=>other.compare(id,'Texto en Android','Borrador'),{status:409});
    assert.equal(first.compare(id,'3 mA','3 mA').active.phase,'compare');
    assert.throws(()=>other.save(id,'','3 mA'),{status:409});
    assert.equal(other.compare(id,'3 mA','Borrador').active.phase,'compare');
    const finished=first.finish(id,2);
    assert.deepEqual(other.finish(id,2),finished);
    assert.throws(()=>first.finish(id,0),{status:409});
    assert.equal(finished.active,null);
    assert.equal(finished.subjects.find(s=>s.id==='circuitos').completed,1);
  } finally {
    first.close();
    other?.close();
    fs.unlinkSync(file);
    fs.rmdirSync(temp);
  }
});

test('el intervalo crece con recuperaciones independientes y se acorta tras ayuda o error', () => {
  let time=Date.UTC(2026,10,29,15);
  const day=86400000;
  const store=openPractice(':memory:',()=>time);
  try {
    for (const [score,useHint,days] of [[2,false,1],[2,false,3],[2,false,7],[2,true,1],[0,false,1]]) {
      const {id}=store.start('ingles').active;
      assert.throws(()=>store.finish(id,score),{status:409});
      if(useHint)store.hint(id);
      store.compare(id,'It measures temperature.');
      assert.throws(()=>store.finish(id,'2'),{status:400});
      const state=store.finish(id,score);
      assert.equal(state.last.dueAt,time+days*day);
      time=state.last.dueAt;
    }
    assert.throws(()=>store.start('otra'),{status:400});
  } finally {store.close();}
});
