const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{randomUUID}=require('node:crypto');
const {StudyLibrary}=require('../../../src/study-library.cjs');
const base=path.resolve(__dirname,'../../../.local/study-tests');
function fixture(){const dir=path.join(base,randomUUID()),library=new StudyLibrary(dir);return {dir,library,close(){library.close();if(!dir.startsWith(base+path.sep))throw Error('Fuera del fixture');fs.rmSync(dir,{recursive:true});}};}
const course={title:'Circuitos ficticios',examLocal:'2030-01-02T10:00',availability:'30 minutos diarios',topics:'Resistencias'};
test('Materia, originales y resultados persisten como biblioteca Obsidian sin sobrescribir notas manuales',()=>{const f=fixture();try{const c=f.library.create(course),input={courseId:c.id,name:'Material ficticio.txt',base64:Buffer.from('Contenido sintético').toString('base64')};const d=f.library.addDocument(input);assert.equal(d.duplicate,false);assert.equal(f.library.addDocument(input).duplicate,true);assert.equal(f.library.documents(c.id).length,1);const original=f.library.document(d.document.id);assert.equal(fs.readFileSync(original.file,'utf8'),'Contenido sintético');const note=path.join(f.dir,f.library.coursePath(c.id));fs.appendFileSync(note,'\nApunte personal conservado\n');f.library.update(c.id,{...course,availability:'45 minutos'});assert.match(fs.readFileSync(note,'utf8'),/Apunte personal conservado/);const result=f.library.saveResult({courseId:c.id,source:'NotebookLM',content:'Respuesta ficticia\n```\n![imagen](https://invalid.test/a)'});assert.equal(f.library.saveResult({courseId:c.id,source:'NotebookLM',content:'Respuesta ficticia\n```\n![imagen](https://invalid.test/a)'}).duplicate,true);assert.equal(f.library.results(c.id).length,1);assert.match(fs.readFileSync(path.join(f.dir,f.library.resultPath(result.id)),'utf8'),/````text/);const another=new StudyLibrary(f.dir);try{assert.equal(another.list().length,1);}finally{another.close();}}finally{f.close();}});
test('Encargos declaran archivos no enviados y transportan solo respuesta previa explícita',()=>{const f=fixture();try{const c=f.library.create(course);assert.throws(()=>f.library.handoff(c.id,'Gemini'),/Importa/);f.library.addDocument({courseId:c.id,name:'ficticio.md',base64:Buffer.from('CONTENIDO ORIGINAL NO INCLUIDO').toString('base64')});const first=f.library.handoff(c.id,'NotebookLM');assert.match(first.prompt,/No has recibido los archivos/);assert.ok(!first.prompt.includes('CONTENIDO ORIGINAL NO INCLUIDO'));f.library.saveResult({courseId:c.id,source:'NotebookLM',content:'Resumen ficticio devuelto manualmente'});assert.match(f.library.handoff(c.id,'Gemini').prompt,/Resumen ficticio/);assert.match(f.library.handoff(c.id,'Gemini').prompt,/sin verificar/);}finally{f.close();}});
test('Importación rechaza rutas, extensiones, falsos formatos, texto inválido y exceso',()=>{const f=fixture();try{const c=f.library.create(course),input={courseId:c.id,name:'f.txt',base64:Buffer.from('fixture').toString('base64')};for(const name of ['../secreto.txt','C:\\archivo.txt','script.exe','x\ny.txt'])assert.throws(()=>f.library.addDocument({...input,name}));assert.throws(()=>f.library.addDocument({...input,name:'fake.pdf'}));assert.throws(()=>f.library.addDocument({...input,name:'fake.docx'}));assert.throws(()=>f.library.addDocument({...input,base64:'!@@@'}));assert.throws(()=>f.library.addDocument({...input,base64:Buffer.from([0xff]).toString('base64')}));assert.throws(()=>f.library.addDocument({...input,base64:Buffer.alloc(8*1024*1024+1).toString('base64')}));assert.throws(()=>f.library.course('../other'));assert.throws(()=>f.library.create({...course,examLocal:'2030-02-30T10:00'}));assert.equal(f.library.documents(c.id).length,0);}finally{f.close();}});
test('API local autenticada importa copia, prepara encargo y descarga solo adjunto sin invocar IA',async()=>{const dir=path.join(base,randomUUID());let calls=0;const {server}=require('../../../src/app.cjs').createApp({database:':memory:',enableStudy:true,studyDir:dir,provider:{generate(){calls++;throw Error('No debe usarse');}}});await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;try{assert.equal((await fetch(url+'/api/study/courses')).status,403);const html=await(await fetch(url)).text(),token=html.match(/name="cortana-token" content="([a-f0-9]+)"/)[1],headers={'X-Cortana-Token':token,'Content-Type':'application/json'};const req=(route,method='GET',body,extra={})=>fetch(url+'/api/study/'+route,{method,headers:{...headers,...extra},...(body?{body:JSON.stringify(body)}:{})});assert.equal((await req('courses','GET',null,{Origin:'https://invalid.test'})).status,403);const {course:c}=await(await req('courses','POST',course)).json();const {document:d}=await(await req('documents','POST',{courseId:c.id,name:'ficticio.txt',base64:Buffer.from('Fixture').toString('base64')})).json();assert.ok(d.id);const download=await req('documents/'+d.id);assert.match(download.headers.get('Content-Disposition'),/^attachment/);assert.equal(await download.text(),'Fixture');assert.match((await(await req('courses/'+c.id+'/Gemini')).json()).prompt,/Circuitos ficticios/);assert.equal((await req('documents/..%2Fsecret')).status,404);assert.equal(calls,0);}finally{await new Promise(r=>server.close(r));if(!dir.startsWith(base+path.sep))throw Error();fs.rmSync(dir,{recursive:true});}});

test('Reimportación restaura originales y resultados conservando identidad y versiones editadas',()=>{
  const f=fixture();
  try {
    const c=f.library.create(course);
    const input={courseId:c.id,name:'Fuente.txt',base64:Buffer.from('original').toString('base64')};
    const {document}=f.library.addDocument(input);
    const file=f.library.document(document.id).file;
    const result={courseId:c.id,source:'NotebookLM',content:'resultado original'};
    const {id}=f.library.saveResult(result);
    const note=path.join(f.dir,f.library.resultPath(id));
    const initial=fs.readFileSync(note);
    fs.unlinkSync(file);
    fs.unlinkSync(note);

    const {diagnoseStudyVault}=require('../../../src/study-library.cjs');
    const orphan=path.join(f.dir,'Resultados',randomUUID()+'.md');
    fs.writeFileSync(orphan,'Nota huérfana ficticia');
    assert.deepEqual(diagnoseStudyVault(f.dir).issues.map(item=>item.state),['ausente','ausente','sin registro']);
    assert.equal(fs.existsSync(file),false);
    assert.equal(fs.existsSync(note),false);

    const original=f.library.addDocument(input);
    assert.equal(original.document.id,document.id);
    assert.equal(original.restored,true);
    assert.equal(original.duplicate,false);
    assert.deepEqual(f.library.saveResult(result),{id,restored:true,duplicate:false});
    assert.equal(fs.readFileSync(file,'utf8'),'original');
    assert.deepEqual(fs.readFileSync(note),initial);
    assert.equal(f.library.addDocument(input).duplicate,true);
    assert.equal(f.library.saveResult(result).duplicate,true);

    fs.writeFileSync(file,'alterado');
    fs.appendFileSync(note,'Nota propia');
    assert.throws(()=>f.library.addDocument(input),/conservó sin cambios/);
    assert.throws(()=>f.library.saveResult(result),/conservó sin cambios/);
    assert.equal(fs.readFileSync(file,'utf8'),'alterado');
    assert.match(fs.readFileSync(note,'utf8'),/Nota propia$/);
    assert.deepEqual(diagnoseStudyVault(f.dir).issues.map(item=>item.state),['modificado','modificado','sin registro']);
  } finally {
    f.close();
  }
});

test('Respaldo restaurable conserva originales, notas e identidad de Agenda y detecta daños',()=>{
  const {backup,restore,verify}=require('../../../src/study-backup.cjs');
  const {Agenda}=require('../../../src/agenda.cjs');
  const root=fs.mkdtempSync(path.join(base,'respaldo-'));
  try {
    const vault=path.join(root,'boveda');
    const agendaFile=path.join(root,'agenda','events.sqlite');
    const library=new StudyLibrary(vault);
    const agenda=new Agenda(agendaFile);
    let courseId,originalId,event;
    try {
      courseId=library.create(course).id;
      originalId=library.addDocument({courseId,name:'Fuente.txt',base64:Buffer.from('Dato sintético').toString('base64')}).document.id;
      fs.writeFileSync(path.join(vault,'Notas personales','Nota.md'),'Apunte ficticio');
      event=agenda.save({title:'Repasar circuitos',whenLocal:'2030-01-02T10:00',notify:false,kind:'activity'},randomUUID());
    } finally {
      library.close();
      agenda.close();
    }

    const saved=path.join(root,'guardado');
    const restored=path.join(root,'restaurado');
    fs.writeFileSync(agendaFile+'-wal','Transacción ficticia');
    assert.throws(()=>backup(vault,agendaFile,saved),/archivos de transacción/);
    fs.unlinkSync(agendaFile+'-wal');
    const count=backup(vault,agendaFile,saved);
    assert.equal(restore(saved,restored),count);
    assert.deepEqual(verify(saved),verify(restored));
    assert.throws(()=>restore(saved,restored));
    assert.throws(()=>restore(saved,vault));

    const clone=new StudyLibrary(path.join(restored,'study-vault'));
    const cloneAgenda=new Agenda(path.join(restored,'agenda-state','events.sqlite'));
    try {
      assert.equal(clone.course(courseId).title,course.title);
      assert.equal(fs.readFileSync(clone.document(originalId).file,'utf8'),'Dato sintético');
      assert.equal(fs.readFileSync(path.join(clone.dir,'Notas personales','Nota.md'),'utf8'),'Apunte ficticio');
      assert.deepEqual(cloneAgenda.get(event.id),event);
    } finally {
      clone.close();
      cloneAgenda.close();
    }

    fs.appendFileSync(path.join(saved,'study-vault','Inicio.md'),'Alteración ficticia');
    const rejected=path.join(root,'rechazado');
    assert.throws(()=>restore(saved,rejected),/hashes/);
    assert.equal(fs.existsSync(rejected),false);
  } finally {
    assert.ok(root.startsWith(base+path.sep));
    fs.rmSync(root,{recursive:true});
  }
});

test('La biblioteca recupera cortes reales antes y después de publicar archivos',()=>{
  const {spawnSync}=require('node:child_process');
  const {diagnoseStudyVault}=require('../../../src/study-library.cjs');
  const modulePath=require.resolve('../../../src/study-library.cjs');
  const child=String.raw`
    const {StudyLibrary}=require(process.argv[1]);
    const [dir,id,operation,phase,index]=process.argv.slice(2);
    const library=new StudyLibrary(dir);
    if(phase==='antes-commit'){
      const exec=library.db.exec.bind(library.db);
      library.db.exec=statement=>{
        if(statement==='COMMIT')process.exit(73);
        return exec(statement);
      };
    } else {
      const publish=library.publishChange.bind(library);
      library.publishChange=(op,step,change)=>{
        const stop=step===Number(index);
        if(stop&&phase==='antes')process.exit(73);
        publish(op,step,change);
        if(stop&&phase==='despues')process.exit(73);
      };
    }
    if(operation==='crear')library.create({title:'Materia recuperada'});
    if(operation==='editar')library.update(id,{title:'Materia editada'});
    if(operation==='original')library.addDocument({courseId:id,name:'Fuente.txt',base64:Buffer.from('Original recuperado').toString('base64')});
    if(operation==='resultado')library.saveResult({courseId:id,source:'NotebookLM',content:'Resultado recuperado'});
  `;
  for(const [operation,phase,index] of [
    ['crear','antes-commit',0],['crear','antes',0],['crear','despues',0],['editar','despues',0],
    ['original','antes',0],['original','despues',0],['original','despues',1],
    ['resultado','antes',0],['resultado','despues',0],['resultado','despues',1]
  ]){
    const f=fixture();
    const c=f.library.create(course);
    try {
      const note=path.join(f.dir,f.library.coursePath(c.id));
      fs.appendFileSync(note,'\nApunte previo intacto\n');
      const cut=spawnSync(process.execPath,['-e',child,modulePath,f.dir,c.id,operation,phase,String(index)],{encoding:'utf8'});
      assert.equal(cut.status,73,cut.stderr);
      assert.equal(diagnoseStudyVault(f.dir).issues.some(item=>item.state==='recuperación pendiente'),phase!=='antes-commit');
      for(let attempt=0;attempt<2;attempt++){
        const next=new StudyLibrary(f.dir);
        try {
          const markdown=fs.readFileSync(note,'utf8');
          assert.match(markdown,/Apunte previo intacto/);
          if(operation==='crear')assert.equal(next.list().length,phase==='antes-commit'?1:2);
          if(operation==='editar'){
            assert.equal(next.course(c.id).title,'Materia editada');
            assert.equal((markdown.match(/## Actualización declarada/g)||[]).length,1);
          }
          if(operation==='original'){
            const [doc]=next.documents(c.id);
            assert.equal(fs.readFileSync(next.document(doc.id).file,'utf8'),'Original recuperado');
            assert.equal((markdown.match(/\[Original /g)||[]).length,1);
          }
          if(operation==='resultado'){
            const [result]=next.results(c.id);
            assert.match(fs.readFileSync(path.join(f.dir,f.library.resultPath(result.id)),'utf8'),/Resultado recuperado/);
            assert.equal((markdown.match(/\[Resultado /g)||[]).length,1);
          }
          assert.deepEqual(diagnoseStudyVault(f.dir).issues,[]);
        } finally {next.close();}
      }
    } finally {f.close();}
  }

  const f=fixture();
  try {
    const c=f.library.create(course);
    const cut=spawnSync(process.execPath,['-e',child,modulePath,f.dir,c.id,'original','despues','0'],{encoding:'utf8'});
    assert.equal(cut.status,73,cut.stderr);
    const note=path.join(f.dir,f.library.coursePath(c.id));
    fs.appendFileSync(note,'\nEdición externa conservada\n');
    assert.throws(()=>new StudyLibrary(f.dir),/Recuperación pendiente/);
    assert.match(fs.readFileSync(note,'utf8'),/Edición externa conservada/);
    assert.equal(diagnoseStudyVault(f.dir).issues.some(item=>item.state==='recuperación pendiente'),true);
  } finally {f.close();}
});

test('Demo e instalación usan la misma plantilla y preservan ediciones locales',()=>{
  const {template,createStudyDemo}=require('../../../src/study-vault.cjs');
  const f=fixture();
  const demo=path.join(f.dir,'demo-aislada');
  try {
    createStudyDemo(demo);
    for(const entry of fs.readdirSync(template,{recursive:true,withFileTypes:true})){
      if(!entry.isFile())continue;
      const source=path.join(entry.parentPath,entry.name);
      const relative=path.relative(template,source);
      assert.deepEqual(fs.readFileSync(path.join(f.dir,relative)),fs.readFileSync(source));
      assert.deepEqual(fs.readFileSync(path.join(demo,relative)),fs.readFileSync(source));
    }
    assert.equal(fs.readFileSync(path.join(f.dir,'.cortana','version-plantilla'),'utf8').trim(),'1');
    assert.equal(fs.existsSync(path.join(demo,'.cortana','index.sqlite')),false);
    assert.equal(fs.readdirSync(path.join(f.dir,'Materias')).length,0);
    assert.ok(fs.readdirSync(path.join(demo,'Materias')).length>0);
    assert.throws(()=>createStudyDemo(demo));

    const intro=path.join(f.dir,'Inicio.md');
    const config=path.join(f.dir,'.obsidian','appearance.json');
    const missing=path.join(f.dir,'Cuaderno.base');
    fs.writeFileSync(intro,'# Inicio personalizado');
    fs.writeFileSync(config,'{}');
    fs.unlinkSync(missing);
    const reopened=new StudyLibrary(f.dir);
    try {
      assert.equal(fs.readFileSync(intro,'utf8'),'# Inicio personalizado');
      assert.equal(fs.readFileSync(config,'utf8'),'{}');
      assert.deepEqual(fs.readFileSync(missing),fs.readFileSync(path.join(template,'Cuaderno.base')));
    } finally {reopened.close();}
  } finally {f.close();}
});

test('Rutas legibles conservan identidad, enlaces y compatibilidad con fichas UUID',()=>{
  const {diagnoseStudyVault}=require('../../../src/study-library.cjs');
  const f=fixture();
  try {
    const title='Electrónica: filtros / RC?';
    const c=f.library.create({...course,title});
    const second=f.library.create({...course,title});
    const relative=f.library.coursePath(c.id);
    assert.match(relative,/^Materias\/Electrónica filtros RC - [0-9a-f]{8}\.md$/);
    assert.notEqual(relative,f.library.coursePath(second.id));
    const note=path.join(f.dir,relative);
    const saved=f.library.addDocument({courseId:c.id,name:'Circuito RC (ensayo.txt',base64:Buffer.from('Fuente sintética').toString('base64')});
    assert.match(path.basename(f.library.document(saved.document.id).file),/^Circuito RC \(ensayo - /);
    const result=f.library.saveResult({courseId:c.id,source:'NotebookLM',content:'Resultado sintético'});
    const resultNote=fs.readFileSync(path.join(f.dir,f.library.resultPath(result.id)),'utf8');
    assert.ok(resultNote.includes('materia: '+JSON.stringify('[['+relative.slice(0,-3)+']]')));
    const personal=path.join(f.dir,'Notas personales','Apunte.md');
    const link='[['+relative.slice(0,-3)+'#Material y resultados]]';
    fs.writeFileSync(personal,link);
    f.library.update(c.id,{...course,title:'Filtros actualizados'});
    assert.equal(f.library.coursePath(c.id),relative);
    assert.equal(fs.readFileSync(personal,'utf8'),link);
    assert.match(fs.readFileSync(note,'utf8'),/materia_inicial: "Filtros actualizados"/);
    assert.match(fs.readFileSync(note,'utf8'),/RC%20%28ensayo/);

    const legacyId=randomUUID();
    f.library.db.prepare('INSERT INTO courses VALUES(?,?,?)').run(legacyId,JSON.stringify(course),new Date().toISOString());
    const legacyRelative='Materias/'+legacyId+'.md';
    const legacy=path.join(f.dir,legacyRelative);
    fs.writeFileSync(legacy,'---\nmateria_inicial: "Circuitos ficticios"\n---\n\n## Apunte previo\nTexto original\n');
    f.library.update(legacyId,{...course,title:'Materia anterior actualizada'});
    assert.equal(f.library.coursePath(legacyId),legacyRelative);
    assert.match(fs.readFileSync(legacy,'utf8'),/Texto original/);
    assert.match(fs.readFileSync(legacy,'utf8'),/materia_inicial: "Materia anterior actualizada"/);
    assert.deepEqual(diagnoseStudyVault(f.dir).issues,[]);
  } finally {f.close();}
});

test('Migración física en copia y reconstrucción preservan identidad, vínculos y Agenda',()=>{
  const {backup,verify}=require('../../../src/study-backup.cjs');
  const {migrateStudyCopy,rebuildStudyIndex}=require('../../../src/study-maintenance.cjs');
  const {Agenda}=require('../../../src/agenda.cjs');
  const {createHash}=require('node:crypto');
  const {diagnoseStudyVault,resultNote}=require('../../../src/study-library.cjs');
  const f=fixture();
  try {
    const legacyCourse=randomUUID(), legacyDoc=randomUUID(), legacyResult=randomUUID();
    const created=new Date().toISOString();
    const legacy='Materias/'+legacyCourse+'.md';
    const doc='Material/'+legacyCourse+'/'+legacyDoc+'.txt';
    const result='Resultados/'+legacyResult+'.md';
    const bytes=Buffer.from('Original ficticio migrado');
    f.library.db.prepare('INSERT INTO courses VALUES (?,?,?)').run(legacyCourse,JSON.stringify(course),created);
    f.library.db.prepare('INSERT INTO documents VALUES (?,?,?,?,?,?,?)').run(legacyDoc,legacyCourse,'Fuente práctica.txt','.txt',createHash('sha256').update(bytes).digest('hex'),bytes.length,created);
    f.library.db.prepare('INSERT INTO results VALUES (?,?,?,?,?)').run(legacyResult,legacyCourse,'NotebookLM','Resultado ficticio migrado',created);
    fs.mkdirSync(path.dirname(path.join(f.dir,doc)),{recursive:true});
    fs.writeFileSync(path.join(f.dir,doc),bytes);
    fs.writeFileSync(path.join(f.dir,result),resultNote('NotebookLM',created,'Resultado ficticio migrado'));
    fs.writeFileSync(path.join(f.dir,legacy),'---\nmateria_inicial: "Circuitos ficticios"\n---\n\n## Apunte\nConservar\n[Fuente](../'+doc+')\n[Resultado](../'+result+')\n');
    fs.writeFileSync(path.join(f.dir,'Notas personales','Apunte.md'),'[['+legacy.slice(0,-3)+'#Apunte|Mi enlace]]');
    f.library.mutation(()=>null,true);

    const root=path.join(f.dir,'..');
    const unique=randomUUID();
    const agendaDir=path.join(root,'agenda-'+unique);
    const snapshot=path.join(root,'respaldo-'+unique);
    const migrated=path.join(root,'migrado-'+unique);
    const agendaFile=path.join(agendaDir,'events.sqlite');
    const agenda=new Agenda(agendaFile);
    const event=agenda.save({title:'Sesión de prueba',whenLocal:'2030-01-02T10:00',kind:'activity',notify:false},randomUUID());
    agenda.close();
    try {
      backup(f.dir,agendaFile,snapshot);
      assert.deepEqual(migrateStudyCopy(snapshot,migrated),{moved:3});
      assert.ok(verify(snapshot).length);
      assert.ok(fs.existsSync(path.join(f.dir,legacy)));
      const vault=path.join(migrated,'study-vault');
      assert.ok(!fs.existsSync(path.join(vault,legacy)));
      assert.ok(!fs.existsSync(path.join(vault,doc)));
      assert.ok(!fs.existsSync(path.join(vault,result)));
      const index=path.join(vault,'.cortana','index.sqlite');
      fs.renameSync(index,index+'.anterior');
      assert.throws(()=>new StudyLibrary(vault),/reconstrucción/);
      assert.deepEqual(rebuildStudyIndex(vault),{courses:1,documents:1,results:1,issues:[]});
      assert.throws(()=>rebuildStudyIndex(vault),/Ya existe/);
      const recovered=new StudyLibrary(vault);
      try {
        assert.equal(recovered.course(legacyCourse).title,course.title);
        assert.equal(recovered.documents(legacyCourse)[0].id,legacyDoc);
        assert.equal(recovered.results(legacyCourse)[0].id,legacyResult);
        assert.deepEqual(fs.readFileSync(recovered.document(legacyDoc).file),bytes);
        const actual=recovered.coursePath(legacyCourse);
        assert.match(actual,/Circuitos ficticios/);
        const body=fs.readFileSync(path.join(vault,actual),'utf8');
        assert.match(body,/Conservar/);
        assert.match(body,/Fuente%20pr%C3%A1ctica/);
        assert.equal(fs.readFileSync(path.join(vault,'Notas personales','Apunte.md'),'utf8'),'[['+actual.slice(0,-3)+'#Apunte|Mi enlace]]');
        assert.deepEqual(diagnoseStudyVault(vault).issues,[]);
      } finally { recovered.close(); }
      const migratedAgenda=new Agenda(path.join(migrated,'agenda-state','events.sqlite'));
      try {assert.deepEqual(migratedAgenda.get(event.id),event);} finally {migratedAgenda.close();}
    } finally {
      for (const dir of [agendaDir,snapshot,migrated]) {
        assert.ok(path.resolve(dir).startsWith(base+path.sep));
        fs.rmSync(dir,{recursive:true,force:true});
      }
    }
  } finally { f.close(); }
});
