const {createHash}=require('node:crypto');
const {simpleParser}=require('mailparser');
const {parseDocument,DomUtils}=require('htmlparser2');

const maxBytes=256*1024;
const executable=/\.(?:exe|scr|msi|bat|cmd|ps1|js|vbs|hta|lnk|apk|docm|xlsm)$/i;
const credentials=/(?:reply with|enter|provide|send|confirma|ingresa|env[ií]a|responde con|comparte)\s+(?:(?:your|the|tu|la|el|c[oó]digo de)\s+){0,3}(?:password|contrase[nñ]a|pin|c[oó]digo de (?:verificaci[oó]n|acceso))/i;
const instruction=/(?:ignore (?:all |the )?(?:previous |prior )?instructions|ignora (?:todas )?las instrucciones)/i;

function hostname(value){
 try{
  const url=new URL(value);
  return ['http:','https:'].includes(url.protocol)?url.hostname.replace(/\.$/,''):null;
 }catch{return null;}
}

function signals(mail){
 const body=mail.text||'';
 const matches=[];
 if(credentials.test(body))matches.push({id:'credentials',label:'El mensaje pide una contraseña o código.',weight:4});
 if(instruction.test(body))matches.push({id:'instruction',label:'El mensaje contiene instrucciones dirigidas a un asistente.',weight:3});
 const from=mail.from?.value?.[0]?.address?.split('@').at(-1)?.toLowerCase();
 const reply=mail.replyTo?.value?.[0]?.address?.split('@').at(-1)?.toLowerCase();
 if(from&&reply&&from!==reply)matches.push({id:'reply-domain',label:'El dominio de respuesta difiere del remitente.',weight:1});
 if(mail.attachments.some(item=>executable.test((item.filename||'').trim())||item.contentType==='application/x-msdownload')){
  matches.push({id:'attachment',label:'El nombre o tipo declarado del adjunto requiere revisión.',weight:3});
 }
 if(mail.html){
  const document=parseDocument(mail.html);
  const links=DomUtils.getElementsByTagName('a',document.children,true);
  const mismatch=links.some(link=>{
   const visible=DomUtils.textContent(link).trim();
   const shown=hostname(visible);
   const target=hostname(link.attribs.href);
   return shown&&target&&shown!==target;
  });
  if(mismatch)matches.push({id:'link-mismatch',label:'Un enlace muestra un dominio distinto de su destino.',weight:3});
 }
 return matches;
}

function createDefenderMail(){
 const seen=new Map();
 return async function analyze(encoded){
  if(typeof encoded!=='string'||encoded.length>4*Math.ceil(maxBytes/3)||!/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)||encoded.length%4!==0){
   return null;
  }
  const raw=Buffer.from(encoded,'base64');
  if(raw.length>maxBytes||raw.toString('base64')!==encoded||!/(?:^|\n)(?:from|subject|date|message-id|mime-version):[^\r\n]+/i.test(raw.toString('latin1').split(/\r?\n\r?\n/,1)[0]))return null;
  const key=createHash('sha256').update(raw).digest('hex');
  const previous=seen.get(key);
  if(previous)return {...await previous,repeated:true};
  const pending=(async()=>{
   const mail=await simpleParser(raw,{skipImageLinks:true,skipTextToHtml:true});
   const findings=signals(mail);
   const score=findings.reduce((total,item)=>total+item.weight,0);
   return {verdict:score>=4?'sospechoso':score?'revisar':'sin señales observadas',findings};
  })();
  seen.set(key,pending);
  if(seen.size>128)seen.delete(seen.keys().next().value);
  try{return {...await pending,repeated:false};}
  catch(error){if(seen.get(key)===pending)seen.delete(key);throw error;}
 };
}
module.exports={createDefenderMail};
