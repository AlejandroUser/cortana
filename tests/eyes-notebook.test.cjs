const {test}=require('node:test');
const assert=require('node:assert/strict');
const {notebookUrl,inspectNotebook}=require('../src/eyes-notebook.cjs');
const url='https://notebook.google.com/notebook/aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';
const title='Cuaderno ficticio';
const question='¿Qué pasa al duplicar C?';

test('restringe el cuaderno a un destino exacto de Google',()=>{
 assert.equal(notebookUrl(url),url);
 for(const bad of ['http://'+url.slice(8),url+'?redirect=x',url+'#otro',url.replace('google.com','example.com')]){
  assert.throws(()=>notebookUrl(bad),/URL directa/);
 }
});

test('acepta el turno identificado y rechaza un cuaderno o pregunta ambiguos',async()=>{
 let matches=1;
 const link={waitFor:async()=>{},ariaSnapshot:async()=>`- 'button "1: Fuente ficticia"': "1"`};
 const citationGroup={first:()=>link,all:async()=>[link]};
 const answer={waitFor:async()=>{},innerText:async()=>'Respuesta ficticia',getByRole:role=>role==='button'?citationGroup:{count:async()=>0}};
 const page={url:()=>url,waitForFunction:async(_fn,value)=>{if(value!==title)throw Error('El título no coincide.');},getByRole(role){
  return role==='textbox'?{first:()=>({waitFor:async()=>{}}),count:async()=>1,isVisible:async()=>true}:
   {count:async()=>matches,first:()=>({waitFor:async()=>{}}),locator:()=>answer};
 }};
 const result=await inspectNotebook(page,{url,title,question});
 assert.deepEqual(result.citations,['1: Fuente ficticia']);
 await assert.rejects(inspectNotebook(page,{url,title:'Distinto',question}),/título/);
 matches=2;
 await assert.rejects(inspectNotebook(page,{url,title,question}),/pregunta exacta/);
});
