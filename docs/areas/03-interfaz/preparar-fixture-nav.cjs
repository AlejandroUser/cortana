// Fixture portable: sin red, cuentas, voz ni datos reales. Conserva HTML/CSS/Workspace actuales.
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../../..');
let html=fs.readFileSync(path.join(root,'public/index.html'),'utf8');
html=html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g,'');
html=html.replace(/<link\b[^>]*rel="stylesheet"[^>]*>/g,tag=>{const name=tag.match(/href="\/([^\"]+)"/)[1];return '<style>'+fs.readFileSync(path.join(root,'public',name),'utf8')+'</style>';});
const fixture=`window.fetch=async function(route){return {ok:true,json:async()=>route==='/api/agenda'?{items:[{id:'fixture',title:'Actividad ficticia para revisar',state:'open',whenLocal:'2026-11-21T09:00',whenUtc:'2026-11-21T14:00:00Z',notify:false}]}:route==='/api/google-calendar'?{authorized:false,calendarReady:false}:{available:false,items:[]}}};`;
html=html.replace('</body>','<script>'+fixture+'\n'+fs.readFileSync(path.join(root,'public/workspace.js'),'utf8')+'</script></body>');
fs.writeFileSync(path.join(__dirname,'fixture-nav-hoy.html'),html);
console.log('Fixture HTML creado sin servicios externos.');
