// Entrada privada: solo loopback detrás de Tailscale Serve. Sin cambios en el servidor local.
const http=require('node:http'),{randomBytes,timingSafeEqual}=require('node:crypto'),fs=require('node:fs'),path=require('node:path');
const {Readable}=require('node:stream');
const {createHash}=require('node:crypto');
const mobileHead='<link rel="manifest" href="/mobile.webmanifest"><meta name="theme-color" content="#241c19">';
function createGateway({hostname,login,code,upstream='http://127.0.0.1:4317',now=Date.now,sessionMs=8*60*60*1000,codeMs=10*60*1000,deviceFile}={}){
 if(!/^[a-z0-9-]+\.[a-z0-9-]+\.ts\.net$/.test(hostname||'')||!login||!code||code.length<24)throw Error('Configuración móvil incompleta.');
 const base=new URL(upstream);if(base.hostname!=='127.0.0.1'||base.protocol!=='http:'||base.pathname!=='/')throw Error('Destino móvil debe ser loopback.');
 const origin='https://'+hostname,sessions=new Map();let used=false,attempts=0;const deadline=now()+codeMs;
 const db=deviceFile?new (require('node:sqlite').DatabaseSync)(deviceFile):null;
 db?.exec('CREATE TABLE IF NOT EXISTS devices (id TEXT PRIMARY KEY, expires INTEGER NOT NULL)');
 const deviceId=id=>createHash('sha256').update(JSON.stringify([hostname,login,id])).digest('hex');
 function revoke(id){db?.prepare('DELETE FROM devices WHERE id=?').run(deviceId(id));const s=sessions.get(id);if(s)for(const c of s.active)c.abort();sessions.delete(id);}
 const sweep=setInterval(()=>{for(const [id,s]of sessions)if(s.until<=now())revoke(id);},1000);sweep.unref();
 const server=http.createServer(async(req,res)=>{
  const send=(status,type,body)=>{res.writeHead(status,{'Content-Type':type});res.end(body);};
  const html=body=>send(200,'text/html; charset=utf-8','<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Cortana móvil</title><link rel="stylesheet" href="/mobile.css">'+mobileHead+'</head><body><main class="access"><p>CORTANA · ACCESO PRIVADO</p><h1>Tu día, a mano.</h1>'+body+'</main></body></html>');
  // El formulario POST necesita conservar Origin dentro del mismo sitio.
  // no-referrer convierte su Origin en null en Chromium; same-origin tampoco filtra referencias a otros sitios.
  res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','same-origin');res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self'; media-src 'self' blob:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
  try{
   if(!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress)||req.headers.host!==hostname||req.headers['x-forwarded-proto']!=='https'||req.headers['tailscale-user-login']!==login)return send(403,'text/plain; charset=utf-8','Dispositivo o identidad no autorizados.');
   if(req.headers.origin&&req.headers.origin!==origin)return send(403,'text/plain','Origen no permitido.');
   if(!['GET','HEAD'].includes(req.method)&&req.headers.origin!==origin)return send(403,'text/plain','Confirma la acción desde Cortana.');
   const url=new URL(req.url,origin);
   if(req.method==='GET'&&url.pathname==='/mobile.webmanifest')return send(200,'application/manifest+json',JSON.stringify({
    id:'/',name:'Cortana',short_name:'Cortana',lang:'es',start_url:'/',scope:'/',display:'standalone',
    theme_color:'#241c19',background_color:'#faf6ee',
    icons:[192,512].map(size=>({src:'/mobile-icon.svg',sizes:size+'x'+size,type:'image/svg+xml'}))
   }));
   if(req.method==='GET'&&url.pathname==='/mobile-icon.svg')return send(200,'image/svg+xml',fs.readFileSync(path.join(__dirname,'../public/mobile-icon.svg')));
   if(url.pathname==='/mobile.css'&&req.method==='GET')return send(200,'text/css',fs.readFileSync(path.join(__dirname,'../public/mobile.css')));
   async function readBody(limit){
    let bytes=0;const chunks=[];
    for await(const chunk of req){
     bytes+=chunk.length;
     if(bytes>limit)return null;
     chunks.push(chunk);
    }
    return Buffer.concat(chunks);
   }
   if(url.pathname==='/mobile/login'&&req.method==='POST'){
    const body=await readBody(4096);
    if(body===null)return send(413,'text/plain','Petición demasiado grande.');
    if(used||now()>=deadline)return send(403,'text/plain; charset=utf-8','El código venció o ya se utilizó. Genera otro desde el PC.');
    if(attempts>=5)return send(429,'text/plain; charset=utf-8','Demasiados intentos. Genera otro código desde el PC.');attempts++;
    const entered=new URLSearchParams(body.toString()).get('code')||'',a=Buffer.from(entered),b=Buffer.from(code);
    if(a.length!==b.length||!timingSafeEqual(a,b))return send(403,'text/plain; charset=utf-8','Código incorrecto.');
    const id=randomBytes(32).toString('hex'),until=now()+sessionMs;
    db?.prepare('DELETE FROM devices WHERE expires<=?').run(now());
    db?.prepare('INSERT INTO devices VALUES (?,?)').run(deviceId(id),until);
    used=true;sessions.set(id,{until,active:new Set()});res.setHeader('Set-Cookie',`__Host-cortana-mobile=${id}; Secure; HttpOnly; SameSite=Strict; Path=/; Max-Age=${Math.floor(sessionMs/1000)}`);res.writeHead(303,{Location:'/'});return res.end();
   }
   const id=(req.headers.cookie||'').split(';').map(s=>s.trim()).find(s=>s.startsWith('__Host-cortana-mobile='))?.slice(22);
   let session=sessions.get(id);
   if(!session&&db&&/^[a-f0-9]{64}$/.test(id??'')){
    const stored=db.prepare('SELECT expires FROM devices WHERE id=?').get(deviceId(id));
    if(stored&&stored.expires>now()){session={until:stored.expires,active:new Set()};sessions.set(id,session);}
   }
   if(!session||session.until<=now()){
    if(session)revoke(id);
    if(req.method==='GET'&&url.pathname==='/')return html('<p>Introduce el código temporal generado en tu PC. Caduca en diez minutos y sirve una vez. Este navegador conserva el acceso durante 30 días.</p><form method="post" action="/mobile/login"><label for="code">Código de acceso</label><input id="code" name="code" type="password" autocomplete="one-time-code" required maxlength="64"><button>Entrar a Cortana</button></form><p>El PC debe permanecer encendido. No hay modo sin conexión.</p>');
    return send(401,'text/plain; charset=utf-8','Sesión cerrada o vencida. Abre el inicio e inicia sesión.');
   }
   if(url.pathname==='/mobile/logout'&&req.method==='POST'){revoke(id);res.setHeader('Set-Cookie','__Host-cortana-mobile=; Secure; HttpOnly; SameSite=Strict; Path=/; Max-Age=0');return send(200,'text/plain','Sesión cerrada.');}
   if(url.pathname==='/mobile.js'&&req.method==='GET')return send(200,'text/javascript',fs.readFileSync(path.join(__dirname,'../public/mobile.js')));
   const body=['GET','HEAD'].includes(req.method)?undefined:await readBody(12*1024*1024);
   if(body===null)return send(413,'text/plain','Petición demasiado grande.');
   if(!sessions.has(id)||session.until<=now())return send(401,'text/plain; charset=utf-8','Sesión cerrada o vencida.');
   const controller=new AbortController();session.active.add(controller);res.on('close',()=>controller.abort());
   try{
    const headers={};for(const name of ['content-type','x-cortana-token','accept'])if(req.headers[name])headers[name]=req.headers[name];
    if(req.method==='POST'&&['/api/lab/jobs','/api/blue/jobs'].includes(url.pathname)&&req.headers['idempotency-key']){
     headers['idempotency-key']=req.headers['idempotency-key'];
    }
    if(req.headers.origin)headers.origin=base.origin;
    const upstreamResponse=await fetch(base.origin+url.pathname+url.search,{method:req.method,headers,body:['GET','HEAD'].includes(req.method)?undefined:body,redirect:'manual',signal:controller.signal});
    for(const name of ['content-type','content-disposition'])if(upstreamResponse.headers.has(name))res.setHeader(name,upstreamResponse.headers.get(name));
    res.statusCode=upstreamResponse.status;
    if(url.pathname==='/'&&upstreamResponse.ok&&req.method==='GET'){
     const content=await upstreamResponse.text();if(!sessions.has(id))return res.destroy();res.end(content.replace('</head>',mobileHead+'<link rel="stylesheet" href="/mobile.css"><script defer src="/mobile.js"></script></head>'));
    }else if(upstreamResponse.body){await new Promise((resolve,reject)=>{const stream=Readable.fromWeb(upstreamResponse.body);stream.on('error',reject);res.on('error',reject);res.on('close',resolve);res.on('finish',resolve);stream.pipe(res);});}else res.end();
   }finally{session.active.delete(controller);}
  }catch{if(!res.headersSent)send(502,'text/plain; charset=utf-8','Cortana no está disponible. Revisa el PC; no reenvíes una acción sin comprobar si se guardó.');else res.destroy();}
 });
 server.on('close',()=>{clearInterval(sweep);for(const s of sessions.values())for(const c of s.active)c.abort();sessions.clear();db?.close();});return server;
}
if(require.main===module){
 const root=path.resolve(__dirname,'..'),config=JSON.parse(fs.readFileSync(path.join(root,'.local/mobile/config.json'),'utf8')),code=randomBytes(16).toString('hex');
 const gateway=createGateway({...config,code,sessionMs:30*24*60*60*1000,deviceFile:path.join(root,'.local/mobile/devices.sqlite')});
 gateway.listen(4318,'127.0.0.1',()=>{fs.writeFileSync(path.join(root,'.local/mobile/acceso.txt'),'Cortana móvil\nhttps://'+config.hostname+'\nCódigo de un solo uso (10 minutos): '+code+'\nLa vinculación dura 30 días o hasta cerrar sesión.\n');console.log('Entrada móvil preparada en loopback. Código guardado en .local/mobile/acceso.txt; no compartir.');});
}
module.exports={createGateway};
