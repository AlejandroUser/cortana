// Migración explícita autorizada; nunca imprime contenido ni crea copias de recuerdos.
const {Memory}=require('../../../src/memory.cjs');
const path=require('node:path');
const {existsSync}=require('node:fs');
const {createHash}=require('node:crypto');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../../..');
const database=path.join(root,'data','cortana.sqlite');
if(!existsSync(database))throw Error('La base habitual no existe; no se crea por este script.');
const memory=new Memory(database,path.join(root,'storage/schema.sql'));
try{
  function fingerprint(){
    const hash=createHash('sha256');
    for(const [table,order]of [['memory_items','id'],['memory_dependencies','parent_id,child_id'],['memory_events','operation_id'],['forgotten_ids','memory_id']]){
      hash.update(table);hash.update(JSON.stringify(memory.db.prepare('SELECT * FROM '+table+' ORDER BY '+order).all()));
    }
    return hash.digest('hex');
  }
  const before=fingerprint();
  const result=memory.enableAcademic();
  assert.equal(fingerprint(),before,'Las filas anteriores deben conservarse idénticas');
  assert.equal(memory.db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');
  assert.equal(memory.db.prepare('PRAGMA foreign_key_check').all().length,0);
  console.log(JSON.stringify({migration:'academic-v2',changed:result.changed,version:result.version,existingRowsPreserved:true,integrity:true,foreignKeys:true,noAutomaticClassification:true}));
}finally{memory.close();}
