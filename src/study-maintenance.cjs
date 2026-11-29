const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { randomUUID, createHash } = require('node:crypto');
const { StudyLibrary, initializeIndex, catalogPath, readableName, markdownPath, resultNote } = require('./study-library.cjs');
const { restore } = require('./study-backup.cjs');

const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const indexPath = '.cortana/index.sqlite';
function checked(file) {
  const parent = path.dirname(file);
  if (parent !== file) checked(parent);
  const info = fs.lstatSync(file,{throwIfNoEntry:false});
  if (info?.isSymbolicLink()) throw Error('Se rechazó una ruta enlazada.');
  return info;
}

function rebuildStudyIndex(directory) {
  const root = path.resolve(directory);
  const target = path.join(root,indexPath);
  if (checked(target)) throw Error('Ya existe un índice. Conserva el original y reconstruye en una copia sin índice.');
  const descriptor = path.join(root,catalogPath);
  if (!checked(descriptor)?.isFile()) throw Error('Falta el catálogo portable de la bóveda.');
  const data = JSON.parse(fs.readFileSync(descriptor,'utf8'));
  if (data.version !== 1) throw Error('Versión de catálogo desconocida.');
  const {courses,documents,results,study_paths:routes} = data;
  if (![courses,documents,results,routes].every(Array.isArray)) throw Error('Catálogo incompleto.');
  const specs = [
    ['materia',courses,row=>'Materias/'+row.id+'.md',row=>'Materias/'],
    ['original',documents,row=>'Material/'+row.course_id+'/'+row.id+row.extension,row=>'Material/'+row.course_id+'/'],
    ['resultado',results,row=>'Resultados/'+row.id+'.md',row=>'Resultados/']
  ];
  const recognized = new Set();
  const issues = [];
  const routesById = new Map(routes.map(row=>[row.kind+':'+row.id,row.relative]));
  if (routesById.size !== routes.length) throw Error('Rutas duplicadas en el catálogo.');
  for (const [kind,rows,legacy,prefix] of specs) {
    for (const row of rows) {
      if (!uuid.test(row.id) || (kind!=='materia'&&!uuid.test(row.course_id))) throw Error('Identificador inválido.');
      if (kind==='original' && (!['.md','.txt','.pdf','.docx'].includes(row.extension) || !/^[a-f0-9]{64}$/.test(row.sha256))) {
        throw Error('Metadatos de original inválidos.');
      }
      if (kind==='materia' && !JSON.parse(row.payload)?.title) throw Error('Faltan datos de materia.');
      if (kind==='resultado' && (!['NotebookLM','Gemini'].includes(row.source)||typeof row.content!=='string')) throw Error('Resultado inválido.');
      const key=kind+':'+row.id;
      recognized.add(key);
      const relative=routesById.get(key)??legacy(row);
      const folder=prefix(row);
      const name=relative.slice(folder.length);
      if (!relative.startsWith(folder) || !name || /[/\\:]/.test(name) || name==='.' || name==='..') throw Error('Ruta inválida en el catálogo.');
      const file=path.join(root,relative);
      const info=checked(file);
      if (!info) issues.push({kind,path:relative,state:'ausente'});
      else if (!info.isFile()) throw Error('Una ruta del catálogo no es un archivo.');
      else if (kind==='original' && (info.size!==row.size || createHash('sha256').update(fs.readFileSync(file)).digest('hex')!==row.sha256)) {
        issues.push({kind,path:relative,state:'modificado'});
      }
    }
  }
  if ([...routesById.keys()].some(key=>!recognized.has(key))) throw Error('El catálogo tiene rutas sin registro.');

  const pending=path.join(path.dirname(target),'reconstruccion-'+randomUUID()+'.sqlite');
  try {
    const db=new DatabaseSync(pending);
    try {
      initializeIndex(db);
      db.exec('BEGIN IMMEDIATE');
      for (const r of courses) db.prepare('INSERT INTO courses VALUES (?,?,?)').run(r.id,r.payload,r.created);
      for (const r of documents) db.prepare('INSERT INTO documents VALUES (?,?,?,?,?,?,?)').run(r.id,r.course_id,r.name,r.extension,r.sha256,r.size,r.created);
      for (const r of results) db.prepare('INSERT INTO results VALUES (?,?,?,?,?)').run(r.id,r.course_id,r.source,r.content,r.created);
      for (const r of routes) db.prepare('INSERT INTO study_paths VALUES (?,?,?)').run(r.kind,r.id,r.relative);
      db.exec('COMMIT');
      if (db.prepare('PRAGMA quick_check').get()?.quick_check!=='ok') throw Error('El índice reconstruido no superó la comprobación.');
    } finally { db.close(); }
    fs.linkSync(pending,target);
  } finally {
    if (fs.existsSync(pending)) fs.unlinkSync(pending);
  }
  return {courses:courses.length,documents:documents.length,results:results.length,issues};
}

function collectNotes(root,relative='') {
  const files=[];
  for (const entry of fs.readdirSync(path.join(root,relative),{withFileTypes:true})) {
    if (entry.name.startsWith('.')) continue;
    const name=relative?relative+'/'+entry.name:entry.name;
    if (entry.isSymbolicLink()) throw Error('La copia contiene enlaces simbólicos.');
    if (entry.isDirectory()) files.push(...collectNotes(root,name));
    if (entry.isFile() && /\.(?:md|canvas)$/i.test(entry.name)) files.push(name);
  }
  return files;
}

function migrateStudyCopy(backup,destination) {
  restore(backup,destination);
  const root=path.resolve(destination,'study-vault');
  const library=new StudyLibrary(root);
  const moves=new Map();
  try {
    library.mutation(add=>{
      function plan(kind,row,legacy,folder,label,extension) {
        if (library.relative(kind,row.id,legacy)!==legacy) return;
        const relative=folder+'/'+readableName(label,row.id,extension);
        if (checked(library.safe(relative))) throw Error('Colisión de nombres en la copia.');
        const source=library.safe(legacy);
        if (!checked(source)?.isFile()) throw Error('Falta un archivo antiguo. Repara el original antes de migrar.');
        const before=fs.readFileSync(source);
        if (kind==='original' && createHash('sha256').update(before).digest('hex')!==row.sha256) throw Error('Un original difiere del índice.');
        library.db.prepare('INSERT INTO study_paths VALUES (?,?,?)').run(kind,row.id,relative);
        moves.set(legacy,{relative,before,kind,row});
      }
      for (const row of library.db.prepare('SELECT * FROM courses').all()) {
        plan('materia',row,'Materias/'+row.id+'.md','Materias',JSON.parse(row.payload).title,'.md');
      }
      for (const row of library.db.prepare('SELECT * FROM documents').all()) {
        const folder='Material/'+row.course_id;
        plan('original',row,folder+'/'+row.id+row.extension,folder,path.basename(row.name,path.extname(row.name)),row.extension);
      }
      for (const row of library.db.prepare('SELECT * FROM results').all()) {
        plan('resultado',row,'Resultados/'+row.id+'.md','Resultados',row.source+' '+library.course(row.course_id).title,'.md');
      }

      const aliases=new Map([...moves].flatMap(([old,move])=>{
        const from=path.posix.basename(old);
        const to=path.posix.basename(move.relative);
        return [[from,to],[from.replace(/\.md$/i,''),to.replace(/\.md$/i,'')]];
      }));
      function replaceTarget(target,encoded) {
        const match=/^([^#|?]*\/)?([^/#|?]+)([\s\S]*)$/.exec(target);
        if (!match) return target;
        const replacement=aliases.get(match[2]);
        return replacement?(match[1]||'')+(encoded?markdownPath(replacement):replacement)+match[3]:target;
      }
      function updateLinks(markdown) {
        return markdown
          .replace(/\[\[([^\]\r\n]+)\]\]/g,(_,target)=>'[['+replaceTarget(target,false)+']]')
          .replace(/\]\(([^\s)]+)\)/g,(_,target)=>']('+replaceTarget(target,true)+')');
      }

      for (const old of collectNotes(root)) {
        const move=moves.get(old);
        if (old.startsWith('Material/')) continue;
        const before=move?.before??fs.readFileSync(library.safe(old));
        let content=before.toString('utf8');
        if (!before.equals(Buffer.from(content))) throw Error('La copia contiene una nota fuera de UTF-8.');
        if (old.endsWith('.canvas')) {
          if ([...aliases.keys()].some(key=>content.includes(key))) throw Error('Un lienzo enlaza rutas antiguas. Revisa sus referencias antes de migrar.');
          continue;
        }
        if (move?.kind==='resultado') {
          const r=move.row;
          if (content===resultNote(r.source,r.created,r.content)) {
            content=resultNote(r.source,r.created,r.content,{
              cortana_id:r.id,materia:'[['+library.coursePath(r.course_id).slice(0,-3)+']]'
            });
          }
        }
        if (move?.kind==='materia' && content.startsWith('---\n')) {
          content=content.replace('---\n','---\ncortana_id: '+JSON.stringify(move.row.id)+'\n');
        }
        const data=Buffer.from(updateLinks(content));
        if (move) add(move.relative,data);
        else if (!before.equals(data)) add(old,data,before);
      }
      for (const move of moves.values()) {
        if (move.kind==='original') add(move.relative,move.before);
      }
    },true);

    for (const [old,move] of moves) {
      const file=library.safe(old);
      if (!fs.readFileSync(file).equals(move.before)) throw Error('Cambió una ruta anterior durante la migración de la copia.');
      fs.unlinkSync(file);
    }
    // El manifiesto original pertenece al respaldo. La copia migrada es un directorio de trabajo.
    fs.unlinkSync(path.resolve(destination,'manifiesto.json'));
    return {moved:moves.size};
  } finally { library.close(); }
}

module.exports={rebuildStudyIndex,migrateStudyCopy};
