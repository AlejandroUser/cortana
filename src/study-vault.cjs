const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');

const template = path.resolve(__dirname,'../storage/vault-template');
const samples = path.resolve(__dirname,'../storage/vault-demo');
const templateVersion = '1';
const workingFolders = ['Materias','Material','Resultados','Notas personales'];

function checked(location) {
  const parent = path.dirname(location);
  if (parent !== location) checked(parent);
  const info = fs.lstatSync(location,{throwIfNoEntry:false});
  if (info?.isSymbolicLink()) throw Error('El aprovisionamiento rechaza enlaces simbólicos.');
  return info;
}

function directory(location) {
  if (!checked(location)?.isDirectory()) fs.mkdirSync(location,{recursive:true});
}

function installFile(target,bytes) {
  const info = checked(target);
  if (info?.isFile()) return;
  if (info) throw Error('La plantilla esperaba un archivo normal.');

  const temporary = path.join(path.dirname(target),'.cortana-plantilla-'+randomUUID()+'.tmp');
  fs.writeFileSync(temporary,bytes,{flag:'wx'});
  try {
    try { fs.linkSync(temporary,target); }
    catch (error) {
      if (error.code !== 'EEXIST' || !checked(target)?.isFile()) throw error;
    }
  } finally {
    fs.unlinkSync(temporary);
  }
}

function installTree(source,destination) {
  directory(destination);
  for (const entry of fs.readdirSync(source,{withFileTypes:true})) {
    const target = path.join(destination,entry.name);
    const origin = path.join(source,entry.name);
    if (entry.isDirectory()) installTree(origin,target);
    else if (entry.isFile()) installFile(target,fs.readFileSync(origin));
    else throw Error('La plantilla contiene una entrada no admitida.');
  }
}

function provisionStudyVault(destination) {
  const root = path.resolve(destination);
  const metadata = path.join(root,'.cortana');
  const marker = path.join(metadata,'version-plantilla');
  const versionInfo = checked(marker);
  if (versionInfo && (!versionInfo.isFile() || fs.readFileSync(marker,'utf8').trim() !== templateVersion)) {
    throw Error('Versión de plantilla desconocida. Hace falta revisar la migración.');
  }

  installTree(template,root);
  for (const name of workingFolders) directory(path.join(root,name));
  directory(metadata);
  installFile(marker,Buffer.from(templateVersion+'\n'));
}

function createStudyDemo(destination) {
  const root = path.resolve(destination);
  checked(path.dirname(root));
  fs.mkdirSync(root);
  provisionStudyVault(root);
  installTree(samples,root);
}

module.exports = { template, provisionStudyVault, createStudyDemo };
