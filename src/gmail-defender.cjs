const fs=require('node:fs');
const path=require('node:path');
const {clientFromJson,tokenRequest}=require('./google-oauth.cjs');
const {protect}=require('../scripts/google-calendar.cjs');

const scope='https://www.googleapis.com/auth/gmail.readonly';
const prefix='[CORTANA PRUEBA]';
const base='https://gmail.googleapis.com/gmail/v1/users/me/';

function gmailAccess(directory,clientFile,{fetcher=fetch}={}){
 const tokenFile=path.join(directory,'tokens.dpapi');
 let token;
 const available=()=>fs.existsSync(tokenFile);
 async function request(resource){
  if(!token||token.expires_at-Date.now()<60000){
   const client=clientFromJson(JSON.parse(fs.readFileSync(clientFile,'utf8').replace(/^\uFEFF/,'')));
   const saved=JSON.parse((await protect(fs.readFileSync(tokenFile),true)).toString('utf8'));
   if(saved.scope!==scope||!saved.refresh_token)throw Error('Autorización de Gmail inválida.');
   token=await tokenRequest({client_id:client.id,client_secret:client.secret,refresh_token:saved.refresh_token,grant_type:'refresh_token'},fetcher,scope);
  }
  const result=await fetcher(base+resource,{method:'GET',redirect:'error',signal:AbortSignal.timeout(10000),
   headers:{Authorization:'Bearer '+token.access_token}});
  if(result.status===401){token=null;throw Error('Gmail rechazó la autorización.');}
  if(result.status===403)throw Error('Gmail rechazó el acceso. Revisa el permiso y que la API esté habilitada.');
  if(!result.ok)throw Error('Gmail no respondió correctamente.');
  return result.json();
 }
 return {available,request};
}

function watchGmail(gmail,analyze,{now=Date.now}={}){
 const results=new Map();
 let checkedAt=null,state='sin consultar',pending;
 async function scan(){
  if(!gmail.available()){results.clear();checkedAt=null;state='sin autorización';return;}
  const query=new URLSearchParams({q:'newer_than:7d subject:"CORTANA PRUEBA"',labelIds:'INBOX',maxResults:'20'});
  const data=await gmail.request('messages?'+query);
  for(const {id} of (data.messages||[]).slice(0,20)){
   if(!/^[a-zA-Z0-9_-]{1,80}$/.test(id||'')||results.has(id))continue;
   const resource='messages/'+id;
   const meta=await gmail.request(resource+'?format=metadata&metadataHeaders=Subject&fields=labelIds,sizeEstimate,internalDate,payload%2Fheaders');
   const subject=meta.payload?.headers?.find(header=>header.name?.toLowerCase()==='subject')?.value;
   if(!meta.labelIds?.includes('INBOX')||!subject?.startsWith(prefix))continue;
   const receivedAt=Number(meta.internalDate)||null;
   let verdict='omitido por tamaño',findings=[];
   if(Number.isFinite(meta.sizeEstimate)&&meta.sizeEstimate<=256*1024){
    const {raw}=await gmail.request(resource+'?format=raw&fields=raw');
    const result=typeof raw==='string'&&raw.length<=350000
     ?await analyze(Buffer.from(raw,'base64url').toString('base64')):null;
    verdict=result?.verdict||'mensaje fuera del límite o inválido';
    findings=result?.findings||[];
   }
   results.set(id,{receivedAt,verdict,findings});
   if(results.size>128)results.delete(results.keys().next().value);
  }
  checkedAt=now();
  state='consultado';
 }
 function poll(){
  if(!pending)pending=scan().catch(()=>{state='error de conexión o autorización';}).finally(()=>{pending=null;});
  return pending;
 }
 const status=()=>({state,checkedAt,items:[...results.values()].sort((a,b)=>b.receivedAt-a.receivedAt).slice(0,20)});
 return {poll,status};
}
module.exports={scope,gmailAccess,watchGmail};
