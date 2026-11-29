const {CortanaCalendar:{studyCalendarLink}}=require('../public/calendar.js');
const fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto');
const {protect}=require('../scripts/google-calendar.cjs'),{SCOPE,clientFromJson,tokenRequest}=require('./google-oauth.cjs');
const refreshing=new Map();
class GoogleCalendar {
 constructor(dir,{fetcher=fetch,codec=protect}={}){this.dir=dir;this.fetcher=fetcher;this.codec=codec;this.stateFile=path.join(dir,'calendar.json');}
 state(){if(!fs.existsSync(this.stateFile))return null;const s=JSON.parse(fs.readFileSync(this.stateFile,'utf8'));if(s.status==='ready'&&(typeof s.id!=='string'||!s.id||s.id.length>1000))throw Error('Registro del calendario inválido.');return s;}
 status(){const s=this.state();return {authorized:fs.existsSync(path.join(this.dir,'tokens.dpapi')),calendarReady:s?.status==='ready',creationUncertain:s?.status==='creating',name:s?.status==='ready'?'Cortana':null};}
 async access(){
  if(refreshing.has(this.dir))return refreshing.get(this.dir);
  const pending=this.loadAccess();refreshing.set(this.dir,pending);
  try{return await pending;}finally{if(refreshing.get(this.dir)===pending)refreshing.delete(this.dir);}
 }
 async loadAccess(){
  let t;try{t=JSON.parse((await this.codec(fs.readFileSync(path.join(this.dir,'tokens.dpapi')),true)).toString('utf8'));}catch{throw Error('No se pudo abrir la autorización de Google. Vuelve a conectar.');}
  if(t.scope!==SCOPE)throw Error('El permiso no corresponde a Cortana.');
  if(t.expires_at>Date.now()+60000&&typeof t.access_token==='string')return t.access_token;
  if(!t.refresh_token)throw Error('Falta autorización renovable. Vuelve a conectar.');
  const c=clientFromJson(JSON.parse(fs.readFileSync(path.join(this.dir,'client.json'),'utf8')));
  let fresh;
  try{fresh=await tokenRequest({client_id:c.id,client_secret:c.secret,refresh_token:t.refresh_token,grant_type:'refresh_token'},this.fetcher);}
  catch(error){
   if(error.code==='GOOGLE_INVALID_GRANT')throw Object.assign(Error('Google Calendar perdió la autorización. Vuelve a conectarlo desde el PC.'),{status:503});
   throw error;
  }
  const encrypted=await this.codec(JSON.stringify({...fresh,refresh_token:fresh.refresh_token||t.refresh_token}));
  const file=path.join(this.dir,'tokens.dpapi'),temp=file+'.refresh.tmp';fs.writeFileSync(temp,encrypted,{mode:0o600});fs.renameSync(temp,file);return fresh.access_token;
 }
 async request(route,method='GET',body){
  const token=await this.access();let r;try{r=await this.fetcher('https://www.googleapis.com/calendar/v3/'+route,{method,redirect:'error',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(20000)});}catch{throw Error('No se confirmó la operación en Google. Consulta antes de repetir.');}
  if(!r.ok)throw Object.assign(Error(r.status===401?'Autorización de Google vencida o revocada. Vuelve a conectar.':'Google no confirmó la operación del calendario.'),{status:502,googleStatus:r.status});
  return r.json();
 }
 async ensureCalendar(){
  const s=this.state();if(s?.status==='ready'){const existing=await this.request('calendars/'+encodeURIComponent(s.id));return {name:existing.summary,created:false};}
  if(s)throw Error('Creación anterior sin confirmar. Revisa Google Calendar antes de volver a crear.');
  fs.mkdirSync(this.dir,{recursive:true});fs.writeFileSync(this.stateFile,JSON.stringify({status:'creating'}),{flag:'wx',mode:0o600});
  const c=await this.request('calendars','POST',{summary:'Cortana',timeZone:'America/Bogota',description:'Agenda personal gestionada por Cortana. Actividades enviadas de forma explícita desde el PC.'});
  if(typeof c.id!=='string'||!c.id)throw Error('Google no devolvió identificador de calendario. Revisa antes de repetir.');
  fs.writeFileSync(this.stateFile,JSON.stringify({status:'ready',id:c.id,createdAt:new Date().toISOString()},null,2),{mode:0o600});return {name:c.summary,created:true};
 }
 async send(item){
  const s=this.state();if(s?.status!=='ready')throw Error('Primero crea el calendario Cortana.');
  if(item.state!=='open'||Date.parse(item.whenUtc)<=Date.now())throw Error('Solo se envían actividades pendientes futuras.');
  const id='cortana'+createHash('sha256').update(item.id).digest('hex'),route='calendars/'+encodeURIComponent(s.id)+'/events';
  const durationMinutes=item.studySession?.minutes??30;
  const payload={id,summary:item.title,start:{dateTime:item.whenUtc,timeZone:'America/Bogota'},end:{dateTime:new Date(Date.parse(item.whenUtc)+durationMinutes*60000).toISOString(),timeZone:'America/Bogota'},description:'Actividad de Cortana. Los cambios locales requieren volver a enviar; completar o eliminar localmente no elimina el evento de Google.'+studyCalendarLink(item),reminders:{useDefault:false,overrides:item.notify?[{method:'popup',minutes:0}]:[]},extendedProperties:{private:{cortanaActivity:item.id}}};
  try{await this.request(route,'POST',payload);}catch(e){if(e.googleStatus!==409)throw e;const old=await this.request(route+'/'+id);if(old.extendedProperties?.private?.cortanaActivity!==item.id)throw Error('Conflicto de identificador remoto. No se sobrescribió.');await this.request(route+'/'+id,'PUT',payload);}
  return {sent:true,reminderRequested:item.notify,durationMinutes};
 }
}
module.exports={GoogleCalendar};
