// Contraste de pares seleccionados de tokens, no auditoría completa WCAG.
const fs=require('node:fs'),path=require('node:path');
function luminance(hex){return hex.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);}
function ratio(a,b){const values=[luminance(a),luminance(b)].sort((a,b)=>b-a);return (values[0]+.05)/(values[1]+.05);}
const css=fs.readFileSync(path.resolve(__dirname,'../public/workspace.css'),'utf8'),rootTokens=[...css.matchAll(/:root\s*\{([^}]+)\}/g)].map(m=>m[1]+';').join('');function token(name){const values=[...rootTokens.matchAll(new RegExp('--'+name+':(#[a-fA-F0-9]{6})(?=[;}])','g'))];if(!values.length)throw Error('Token no encontrado: '+name);return values.at(-1)[1];}
const pairs=[['Texto principal','text-primary','surface',4.5],['Texto secundario','text-secondary','surface-raised',4.5],['Acento','accent','surface',4.5],['Borde de control','control-border','background',3],['Aviso','warning','surface',4.5],['Error','danger','surface',4.5]];
const results=pairs.map(([name,foreground,background,min])=>{const value=ratio(token(foreground),token(background));return {name,ratio:Number(value.toFixed(2)),minimum:min,pass:value>=min};});
console.log(JSON.stringify({scope:'selected-design-token-pairs',fullWcagAudit:false,results},null,2));if(results.some(r=>!r.pass))process.exitCode=1;
