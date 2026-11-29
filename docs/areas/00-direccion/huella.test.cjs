const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {fingerprint}=require('../../../scripts/huella-fuentes.cjs');
test('huella detecta fuente nueva/modificada y excluye datos locales',t=>{
 const base=path.resolve(__dirname,'../../../.local/fingerprint-tests');fs.mkdirSync(base,{recursive:true});
 const dir=fs.mkdtempSync(path.join(base,'case-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 fs.writeFileSync(path.join(dir,'app.cjs'),'a');const first=fingerprint(dir);assert.equal(first.files,1);
 fs.mkdirSync(path.join(dir,'data'));fs.writeFileSync(path.join(dir,'data','personal.cjs'),'dato sintético');assert.equal(fingerprint(dir).value,first.value);
 fs.writeFileSync(path.join(dir,'app.cjs'),'b');assert.notEqual(fingerprint(dir).value,first.value);
 const second=fingerprint(dir);fs.writeFileSync(path.join(dir,'nuevo.cjs'),'nuevo');assert.notEqual(fingerprint(dir).value,second.value);
});
