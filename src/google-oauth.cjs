const http=require('node:http'),crypto=require('node:crypto');
const SCOPE='https://www.googleapis.com/auth/calendar.app.created';
function clientFromJson(value){const c=value?.installed;if(!c||typeof c.client_id!=='string'||!/^[-\w.]+\.apps\.googleusercontent\.com$/.test(c.client_id)||typeof c.client_secret!=='string'||!c.client_secret||c.client_secret.length>1000)throw Error('Se requiere el JSON de un cliente OAuth de escritorio válido.');return {id:c.client_id,secret:c.client_secret};}
async function tokenRequest(body,fetcher=fetch,scope=SCOPE){
 let r;try{r=await fetcher('https://oauth2.googleapis.com/token',{method:'POST',redirect:'error',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(body),signal:AbortSignal.timeout(20000)});}catch{throw Error('No se pudo contactar con Google para autorizar.');}
 if(!r.ok){
  const failure=await r.json().catch(()=>null);
  const error=Error('Google rechazó la autorización. Revisa cliente, consentimiento y vigencia.');
  if(failure?.error==='invalid_grant')error.code='GOOGLE_INVALID_GRANT';
  throw error;
 }
 let data;try{data=await r.json();}catch{throw Error('Respuesta OAuth inválida.');}
 if(typeof data.access_token!=='string'||!data.access_token||data.token_type?.toLowerCase()!=='bearer'||!Number.isFinite(data.expires_in)||data.expires_in<=0)throw Error('Respuesta OAuth incompleta.');
 if(data.scope&&data.scope!==scope)throw Error('Google devolvió un permiso distinto al solicitado.');
 return {access_token:data.access_token,...(typeof data.refresh_token==='string'&&data.refresh_token?{refresh_token:data.refresh_token}:{}),expires_at:Date.now()+data.expires_in*1000,scope,token_type:'Bearer'};
}
async function beginAuthorization(client,{fetcher=fetch,timeoutMs=300000,scope=SCOPE,selectAccount=false}={}){
 const state=crypto.randomBytes(32).toString('base64url'),verifier=crypto.randomBytes(48).toString('base64url');
 let resolve,reject,finished=false,timer,redirect;
 const done=new Promise((a,b)=>{resolve=a;reject=b;});done.catch(()=>{});
 function finish(error,value){if(finished)return;finished=true;clearTimeout(timer);server.close();if(error)reject(error);else resolve(value);}
 const server=http.createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('Content-Security-Policy',"default-src 'none'; frame-ancestors 'none'");res.setHeader('Content-Type','text/plain; charset=utf-8');
  const send=(code,text)=>{res.writeHead(code);res.end(text);};
  try{
   if(req.headers.host!==new URL(redirect).host||req.method!=='GET')return send(400,'Retorno inválido.');
   const url=new URL(req.url,redirect);
   if(url.pathname!=='/oauth/callback')return send(404,'Ruta no disponible.');
   if(url.searchParams.getAll('state').length!==1||url.searchParams.get('state')!==state)return send(400,'Estado inválido. Vuelve al enlace original.');
   if(finished)return send(409,'Autorización ya procesada.');
   if(url.searchParams.has('error')){send(400,'Autorización cancelada en Google.');finish(Error('No se autorizó la cuenta.'));return;}
   if(url.searchParams.getAll('code').length!==1||!url.searchParams.get('code')||url.searchParams.get('code').length>4096)return send(400,'Código de autorización inválido.');
   // Consumir estado antes de la petición evita canjes simultáneos.
   finished=true;clearTimeout(timer);
   try{const tokens=await tokenRequest({client_id:client.id,client_secret:client.secret,code:url.searchParams.get('code'),redirect_uri:redirect,grant_type:'authorization_code',code_verifier:verifier},fetcher,scope);if(!tokens.refresh_token)throw Error('Google no devolvió autorización renovable. Vuelve a conectar con consentimiento.');send(200,'Google autorizó Cortana. Vuelve a la terminal para confirmar que se guardó la conexión. Puedes cerrar esta pestaña.');resolve(tokens);}catch(e){send(400,'No se pudo completar la conexión. Consulta la terminal de Cortana.');reject(e);}finally{server.close();}
  }catch{send(400,'Retorno no válido.');}
 });
 await new Promise((a,b)=>{server.once('error',b);server.listen(0,'127.0.0.1',a);});
 redirect=`http://127.0.0.1:${server.address().port}/oauth/callback`;
 timer=setTimeout(()=>finish(Error('Tiempo de autorización agotado. Ejecuta conectar de nuevo.')),timeoutMs);
 const url=new URL('https://accounts.google.com/o/oauth2/v2/auth');for(const [k,v] of Object.entries({client_id:client.id,redirect_uri:redirect,response_type:'code',scope,state,code_challenge:crypto.createHash('sha256').update(verifier).digest('base64url'),code_challenge_method:'S256',access_type:'offline',prompt:selectAccount?'consent select_account':'consent'}))url.searchParams.set(k,v);
 return {url:url.href,done,cancel:()=>finish(Error('Conexión cancelada.'))};
}
module.exports={SCOPE,clientFromJson,beginAuthorization,tokenRequest};
