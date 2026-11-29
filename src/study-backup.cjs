const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');

const vaultName = 'study-vault';
const agendaName = 'agenda-state/events.sqlite';
const indexName = '.cortana/index.sqlite';
const manifestName = 'manifiesto.json';

function noLinks(location) {
  const parent = path.dirname(location);
  if (parent !== location) noLinks(parent);
  const info = fs.lstatSync(location, {throwIfNoEntry:false});
  if (info?.isSymbolicLink()) throw Error('Se encontró un enlace simbólico o unión de carpetas.');
  return info;
}

function digest(file) {
  const hash = createHash('sha256');
  const chunk = Buffer.alloc(64 * 1024);
  const fd = fs.openSync(file, 'r');
  try {
    let count;
    while ((count = fs.readSync(fd, chunk)) > 0) hash.update(chunk.subarray(0, count));
  } finally {
    fs.closeSync(fd);
  }
  return hash.digest('hex');
}

function snapshot(vault, agenda) {
  if (!noLinks(vault)?.isDirectory()) throw Error('La bóveda no es una carpeta.');
  for (const database of [path.join(vault, indexName), agenda]) {
    if (!noLinks(database)?.isFile()) throw Error('Falta el índice de la bóveda o la base de Agenda.');
    for (const suffix of ['-wal','-shm','-journal']) {
      if (noLinks(database+suffix)) throw Error('SQLite tiene archivos de transacción. Cierra Cortana y vuelve a comprobar.');
    }
  }
  const entries = [];
  function walk(source, relative) {
    const info = fs.lstatSync(source);
    if (info.isDirectory()) {
      entries.push({path:relative, type:'directory'});
      for (const name of fs.readdirSync(source).sort()) walk(path.join(source,name),relative+'/'+name);
    } else if (info.isFile()) {
      entries.push({path:relative, type:'file', sha256:digest(source)});
    } else {
      throw Error('El respaldo solo admite carpetas y archivos normales.');
    }
  }
  walk(vault,vaultName);
  walk(agenda,agendaName);
  return entries;
}

function same(a,b,message) {
  if (JSON.stringify(a) !== JSON.stringify(b)) throw Error(message);
}

function overlaps(a,b) {
  const relative = path.relative(a,b);
  return relative === '' || (!path.isAbsolute(relative) && relative !== '..' && !relative.startsWith('..'+path.sep));
}

function copy(vault,agenda,destination,entries) {
  fs.mkdirSync(path.join(destination,'agenda-state'));
  for (const entry of entries) {
    const target = path.join(destination,entry.path);
    if (entry.type === 'directory') {
      fs.mkdirSync(target);
    } else {
      const source = entry.path === agendaName ? agenda : path.join(vault,entry.path.slice(vaultName.length+1));
      if (!noLinks(source)?.isFile()) throw Error('Un archivo de origen dejó de estar disponible.');
      fs.copyFileSync(source,target,fs.constants.COPYFILE_EXCL);
    }
  }
}

function checkDatabases(root) {
  for (const [relative, query] of [
    [vaultName+'/'+indexName, "SELECT 1 FROM study_meta WHERE kind='cortana-study-v1'"],
    [agendaName, "SELECT 1 FROM agenda_meta WHERE kind='cortana-agenda-v1'"]
  ]) {
    const db = new DatabaseSync(path.join(root,relative),{readOnly:true});
    try {
      if (!db.prepare(query).get() || db.prepare('PRAGMA quick_check').get()?.quick_check !== 'ok') {
        throw Error('Una base de datos del respaldo no superó la comprobación.');
      }
    } finally {
      db.close();
    }
  }
}

function verify(root) {
  root = path.resolve(root);
  const manifestFile = path.join(root,manifestName);
  if (!noLinks(manifestFile)?.isFile()) throw Error('Falta el manifiesto. La copia puede estar incompleta.');
  const top = fs.readdirSync(root).sort();
  same(top,[manifestName,'agenda-state',vaultName].sort(),'El paquete contiene entradas inesperadas.');
  noLinks(path.join(root,'agenda-state'));
  same(fs.readdirSync(path.join(root,'agenda-state')),['events.sqlite'],'La carpeta Agenda contiene entradas inesperadas.');
  const manifest = JSON.parse(fs.readFileSync(manifestFile,'utf8'));
  if (manifest.version !== 1) throw Error('Versión de respaldo desconocida.');
  const entries = snapshot(path.join(root,vaultName),path.join(root,agendaName));
  same(entries,manifest.entries,'El contenido no coincide con los hashes del manifiesto.');
  checkDatabases(root);
  return entries;
}

function createCopy(vault,agenda,destination,expected) {
  if ([vault,path.dirname(agenda)].some(source=>overlaps(source,destination)||overlaps(destination,source))) {
    throw Error('El destino debe estar separado de los datos de origen.');
  }
  noLinks(path.dirname(destination));
  fs.mkdirSync(destination); // Reserva un destino nuevo y evita sobrescribir una copia anterior.
  try {
    copy(vault,agenda,destination,expected);
    same(snapshot(vault,agenda),expected,'Los datos de origen cambiaron mientras se copiaban.');
    same(snapshot(path.join(destination,vaultName),path.join(destination,agendaName)),expected,'La copia no coincide con el origen.');
    checkDatabases(destination);
    fs.writeFileSync(path.join(destination,manifestName),JSON.stringify({version:1,entries:expected},null,2)+'\n',{flag:'wx'});
    return expected.filter(entry=>entry.type==='file').length;
  } catch (error) {
    throw Error('Copia incompleta. Usa una carpeta nueva al repetir. '+error.message,{cause:error});
  }
}

function backup(vault,agenda,destination) {
  vault = path.resolve(vault);
  agenda = path.resolve(agenda);
  destination = path.resolve(destination);
  return createCopy(vault,agenda,destination,snapshot(vault,agenda));
}

function restore(source,destination) {
  source = path.resolve(source);
  destination = path.resolve(destination);
  if (overlaps(source,destination)||overlaps(destination,source)) throw Error('Usa un destino independiente del respaldo.');
  const expected = verify(source);
  return createCopy(path.join(source,vaultName),path.join(source,agendaName),destination,expected);
}

module.exports = { backup, restore, verify };
