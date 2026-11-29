// Compara dos presentaciones de una misma ejecución, no dos niveles de calidad.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const started=performance.now();
const compact=execFileSync(process.execPath,['scripts/verificar.cjs'],{cwd:root,encoding:'utf8',windowsHide:true,timeout:600000,maxBuffer:1024*1024});
const elapsedMs=Math.round(performance.now()-started);
const reportPath=compact.trim().split(/\r?\n/).at(-1).replace(/^Informe: /,'');
const report=JSON.parse(fs.readFileSync(reportPath,'utf8'));
if(!report.ok||report.group!=='all'||report.results.length!==3)throw Error('La medición requiere verificación completa aprobada');
const logs=report.results.map(r=>fs.readFileSync(r.log,'utf8'));
const full=logs.join('\n');
const counts=logs.map((s,i)=>({name:report.results[i].name,tests:Number(s.match(/ℹ tests (\d+)/)?.[1]||s.match(/Ran (\d+) tests/)?.[1]||0)}));
if(counts.some(c=>!c.tests))throw Error('No se pudieron comprobar conteos');
const size=text=>({characters:Array.from(text).length,utf8Bytes:Buffer.byteLength(text,'utf8')});
const original=size(full),optimized=size(compact);
const output={measuredAt:new Date().toISOString(),method:'same-run-full-logs-vs-runner-stdout',verification:reportPath,full:original,compact:optimized,reductionPercent:{characters:100*(1-optimized.characters/original.characters),utf8Bytes:100*(1-optimized.utf8Bytes/original.utf8Bytes)},executionMs:elapsedMs,counts,allGroupsPassed:report.results.every(r=>r.ok),modelCalls:report.modelCalls,fullOutputSha256:crypto.createHash('sha256').update(full).digest('hex'),limitations:['Compara salida de herramientas; no contexto total, tokens reales o cuota Codex.','Referencia sin optimizar hipotética: mostrar todos los logs de esta ejecución. No se midió un flujo anterior equivalente.','Una ejecución aprobada; no demuestra calidad semántica de IA ni mejora de tiempo humano.','Fallos futuros requieren enviar diagnósticos adicionales; reducción depende del caso.']};
const dir=path.join(root,'.local/optimization');fs.mkdirSync(dir,{recursive:true});const file=path.join(dir,'measurement-'+report.runId+'.json');fs.writeFileSync(file,JSON.stringify(output,null,2));
console.log(JSON.stringify({...output,file},null,2));
