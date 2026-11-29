const fs=require('node:fs');
const path=require('node:path');
const {randomUUID}=require('node:crypto');
const {DatabaseSync}=require('node:sqlite');
const {notebookUrl}=require('./eyes-notebook.cjs');
const scope='https://www.googleapis.com/auth/notebook';
const validNotebook=/^notebooks\/([a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})$/i;

function invalid(message,status=400){return Object.assign(Error(message),{status});}

function clean(value,max){
 if(typeof value!=='string'||!value.trim()||value.length>max||/[\u0000-\u001f]/.test(value))throw invalid('Revisa el texto y su longitud.');
 return value.trim();
}

async function crossref(topic,fetcher=fetch){
 const url=new URL('https://api.crossref.org/works');
 url.search=new URLSearchParams({'query.bibliographic':topic,rows:'8',filter:'type:journal-article'});
 const response=await fetcher(url,{redirect:'error',signal:AbortSignal.timeout(12000)});
 if(!response.ok)throw invalid('Crossref no respondió correctamente.',502);
 const data=await response.json();
 const candidates=new Map();
 for(const item of data.message?.items??[]){
  if(typeof item.DOI!=='string'||!/^10\.\d{4,9}\/[!-~]{1,200}$/.test(item.DOI)||!item.title?.[0])continue;
  const id=item.DOI.toLowerCase();
  candidates.set(id,{id,title:String(item.title[0]).slice(0,350),
   authors:(item.author??[]).slice(0,3).map(author=>[author.given,author.family].filter(Boolean).join(' ')).filter(Boolean),
   year:item.issued?.['date-parts']?.[0]?.[0]??null,
   url:'https://doi.org/'+item.DOI.split('/').map(encodeURIComponent).join('/')});
 }
 return [...candidates.values()];
}

function openNotebookLibrary(file,{discover=crossref,google}={}){
 if(file!==':memory:')fs.mkdirSync(path.dirname(file),{recursive:true});
 const db=new DatabaseSync(file);
 db.exec(`PRAGMA busy_timeout=5000;
 CREATE TABLE IF NOT EXISTS notebook_targets (id TEXT PRIMARY KEY,title TEXT NOT NULL,url TEXT NOT NULL UNIQUE);
 CREATE TABLE IF NOT EXISTS notebook_unlinked (id TEXT PRIMARY KEY,title TEXT NOT NULL,url TEXT NOT NULL UNIQUE);
 CREATE TABLE IF NOT EXISTS notebook_jobs (id TEXT PRIMARY KEY,title_key TEXT UNIQUE NOT NULL,payload TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS notebook_drafts (id TEXT PRIMARY KEY,expires INTEGER NOT NULL,payload TEXT NOT NULL);`);
 const findDraft=db.prepare('SELECT payload FROM notebook_drafts WHERE id=? AND expires>?');
 const pruneDrafts=db.prepare('DELETE FROM notebook_drafts WHERE expires<=?');
 const removeDraft=db.prepare('DELETE FROM notebook_drafts WHERE id=?');
 const saveDraft=db.prepare('INSERT INTO notebook_drafts SELECT ?,?,? WHERE (SELECT COUNT(*) FROM notebook_drafts)<48');
 const lookup=db.prepare('SELECT payload FROM notebook_jobs WHERE id=?');
 const get=id=>{const row=lookup.get(id);if(!row)throw invalid('Solicitud no encontrada.',404);return JSON.parse(row.payload);};
 const write=job=>db.prepare('UPDATE notebook_jobs SET payload=? WHERE id=?').run(JSON.stringify(job),job.id);

 function register(input){
  const title=clean(input.title,120);
  let url;try{url=notebookUrl(input.url);}catch{throw invalid('Usa el enlace directo de un cuaderno en notebook.google.com.');}
  const id=new URL(url).pathname.split('/')[2].toLowerCase();
  url='https://notebook.google.com/notebook/'+id;
  db.prepare('INSERT INTO notebook_targets VALUES (?,?,?) ON CONFLICT(id) DO UPDATE SET title=excluded.title').run(id,title,url);
  return {id,title,url};
 }

 async function prepare(input){
  const topic=clean(input.topic,180),title=clean(input.title,120);
  const sources=await discover(topic);
  const now=Date.now();
  pruneDrafts.run(now);
  const draft={id:randomUUID(),title,sources,expires:now+86400000};
  if(saveDraft.run(draft.id,draft.expires,JSON.stringify(draft)).changes)return draft;
  throw invalid('Hay demasiados borradores abiertos.',429);
 }

 async function commit({id,selected}){
  const existing=lookup.get(id);
  if(existing)return JSON.parse(existing.payload);
  if(!google?.available())throw invalid('Autoriza la API de Gemini Notebook desde el PC.',503);
  const saved=typeof id==='string'?findDraft.get(id,Date.now()):null;
  if(!saved)throw invalid('El borrador venció. Vuelve a buscar fuentes.',404);
  const draft=JSON.parse(saved.payload);
  if(!Array.isArray(selected)||selected.length!==3||new Set(selected).size!==3)throw invalid('Elige exactamente tres fuentes para el piloto.');
  const sources=selected.map(id=>draft.sources.find(item=>item.id===id));
  if(sources.some(item=>!item))throw invalid('Una fuente no pertenece al borrador.');
  // Verifica acceso OAuth antes de registrar una escritura potencialmente ambigua.
  const account=await google.authorized();
  const titleKey=draft.title.normalize('NFKC').toLocaleLowerCase('es').replace(/\s+/g,' ');
  const job={id,title:draft.title,state:'creando',notebook:null,sources:sources.map(source=>({...source,state:'pendiente'}))};
  if(!db.prepare('INSERT OR IGNORE INTO notebook_jobs VALUES (?,?,?)').run(id,titleKey,JSON.stringify(job)).changes){
   const prior=db.prepare('SELECT payload FROM notebook_jobs WHERE title_key=?').get(titleKey);
   if(prior){removeDraft.run(id);return JSON.parse(prior.payload);}
   return get(id);
  }
  removeDraft.run(id);
  let notebook;
  try{
   notebook=await account.createNotebook(draft.title);
   const id=validNotebook.exec(notebook.name)?.[1];
   if(!id||notebook.displayName!==draft.title)throw Error('Respuesta sin identidad confirmada');
   job.notebook=register({title:draft.title,url:'https://notebook.google.com/notebook/'+id});
   job.state='importando';
   write(job);
  }catch{
   job.state='creación sin confirmar';write(job);return job;
  }

  for(const source of job.sources){
   source.state='importando';
   write(job);
   try{
    const result=await account.createSource(notebook.name,source);
    if(typeof result.name!=='string'||!result.name.startsWith(notebook.name+'/sources/')||!/^[\w-]+$/.test(result.name.split('/').at(-1)))throw Error();
    source.resource=result.name;
    source.state=result.state||'STATE_UNSPECIFIED';
   }catch{source.state='importación sin confirmar';}
   write(job);
  }
  job.state='creado';
  write(job);
  return job;
 }

 async function refresh(id){
  const job=get(id);
  if(!job.notebook||job.state!=='creado'||!job.sources.some(source=>source.resource))return job;
  const account=await google.authorized();
  for(const source of job.sources){
   if(!source.resource)continue;
   try{const result=await account.source(source.resource);if(result.name===source.resource)source.state=result.state||source.state;}catch{/* Conservar el último estado observado. */}
  }
  write(job);return job;
 }
 function listDrafts(){
  const now=Date.now();
  pruneDrafts.run(now);
  return db.prepare('SELECT payload FROM notebook_drafts WHERE expires>? AND NOT EXISTS (SELECT 1 FROM notebook_jobs WHERE notebook_jobs.id=notebook_drafts.id) ORDER BY expires DESC,id').all(now)
   .map(({payload})=>JSON.parse(payload));
 }
 const list=()=>db.prepare('SELECT id,title,url FROM notebook_targets ORDER BY title COLLATE NOCASE').all();
 function unlinkMissing(target){
  db.exec('BEGIN IMMEDIATE');
  try{
   const removed=db.prepare('DELETE FROM notebook_targets WHERE id=? AND title=? AND url=?').run(target.id,target.title,target.url).changes;
   if(removed)db.prepare('INSERT OR REPLACE INTO notebook_unlinked VALUES (?,?,?)').run(target.id,target.title,target.url);
   db.exec('COMMIT');
   return removed;
  }catch(error){db.exec('ROLLBACK');throw error;}
 }
 function unlink(id){
  if(typeof id!=='string'||!validNotebook.test('notebooks/'+id))throw invalid('Cuaderno inválido.');
  const target=db.prepare('SELECT id,title,url FROM notebook_targets WHERE id=?').get(id);
  return {removed:target?unlinkMissing(target):0};
 }
 async function sync(){
  if(!google?.available())throw invalid('Falta autorizar Gemini Notebook para actualizar cuadernos.',503);
  const account=await google.authorized();
  const targets=list();
  const stats={checked:targets.length,removed:0,unverified:0};
  for(const target of targets){
   let found;
   try{found=await account.findNotebook('notebooks/'+target.id);}
   catch{stats.unverified++;continue;}
   if(found===null)stats.removed+=unlinkMissing(target);
   else if(found?.name!=='notebooks/'+target.id)stats.unverified++;
  }
  return stats;
 }
 return {register,prepare,commit,refresh,sync,unlink,listDrafts,close:()=>db.close(),available:()=>Boolean(google?.available()),
  list,
  history:()=>db.prepare('SELECT payload FROM notebook_jobs ORDER BY rowid DESC LIMIT 12').all().map(row=>JSON.parse(row.payload))};
}

function googleNotebook(directory,{fetcher=fetch}={}){
 const clientFile=path.join(directory,'client.json'),tokenFile=path.join(directory,'tokens.dpapi');
 const available=()=>fs.existsSync(clientFile)&&fs.existsSync(tokenFile);
 async function authorized(){
  if(!available())throw invalid('Falta autorizar el permiso de Gemini Notebook.',503);
  const {clientFromJson,tokenRequest}=require('./google-oauth.cjs');
  const {protect}=require('../scripts/google-calendar.cjs');
  let token,project;
  try{
   const config=JSON.parse(fs.readFileSync(clientFile,'utf8').replace(/^\uFEFF/,''));
   const client=clientFromJson(config);
   project=config.installed.project_id;
   if(typeof project!=='string'||!/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(project))throw Error();
   const saved=JSON.parse((await protect(fs.readFileSync(tokenFile),true)).toString('utf8'));
   if(saved.scope!==scope||!saved.refresh_token)throw Error();
   token=await tokenRequest({client_id:client.id,client_secret:client.secret,refresh_token:saved.refresh_token,grant_type:'refresh_token'},fetcher,scope);
  }catch{throw invalid('Google no confirmó el permiso de Gemini Notebook. Revisa la autorización.',503);}
  async function request(resource,body,{missingAsNull=false}={}){
   const response=await fetcher('https://notebook.googleapis.com/v1/'+resource,{
    method:body?'POST':'GET',redirect:'error',signal:AbortSignal.timeout(18000),
    headers:{Authorization:'Bearer '+token.access_token,'Content-Type':'application/json','x-goog-user-project':project},
    ...(body?{body:JSON.stringify(body)}:{})
   });
   if(missingAsNull&&response.status===404)return null;
   if(!response.ok)throw invalid('Google no confirmó la operación.',502);
   return response.json();
  }
  // Comprueba que la API está habilitada antes de registrar una operación de escritura.
  try{await request('notebooks?pageSize=1');}catch{throw invalid('La cuenta todavía no puede acceder a la API de Gemini Notebook.',503);}
  return {findNotebook:name=>{if(!validNotebook.test(name))throw invalid('Cuaderno inválido.');return request(name,undefined,{missingAsNull:true});},
   createNotebook:title=>request('notebooks',{displayName:title}),
   createSource:(parent,source)=>request(parent+'/sources',{displayName:source.title,webContent:{url:source.url}}),
   source:name=>request(name)};
 }
 return {available,authorized};
}

module.exports={openNotebookLibrary,googleNotebook,crossref,scope};
