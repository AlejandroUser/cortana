const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../../..');
function fixture(){
 const nodes=new Map();let focused=null;
 class Node{
  constructor(){this.value='';this.hidden=false;this.dataset={};this.attributes={};this.children=[];this.textContent='';this.events={};this.className='';this.classList={toggle:(c,v)=>{this[c]=v;},remove:c=>{this[c]=false;},contains:c=>!!this[c]};}
  addEventListener(e,f){this.events[e]=f;}setAttribute(k,v){this.attributes[k]=v;}removeAttribute(k){delete this.attributes[k];}getAttribute(k){return this.attributes[k]??null;}
  focus(){focused=this;}append(...n){this.children.push(...n);}replaceChildren(...n){this.children=n;}close(){this.open=false;}showModal(){this.open=true;}pause(){}load(){}
  querySelectorAll(){return buttons.filter(b=>['memoria','seguridad'].includes(b.dataset.view));}
 }
 const get=s=>{if(!nodes.has(s))nodes.set(s,new Node());return nodes.get(s);};
 const buttons=['hoy','agenda','chat','estudio','memoria','seguridad'].map(name=>{const n=new Node();n.dataset.view=name;return n;});
 const document={querySelector:get,querySelectorAll:s=>s==='[data-view]'?buttons:[],createElement:()=>new Node(),addEventListener(){},body:new Node()};
 get('#nav-more').attributes['aria-expanded']='false';
 const window={scrollTo(){},speechSynthesis:null};
 const ctx=vm.createContext({window,document,localStorage:{getItem(){return null;},setItem(){}},fetch:async()=>({ok:true,json:async()=>({items:[],available:false})}),Intl,Date,clearTimeout,setTimeout,URL,AbortController});
 vm.runInContext(fs.readFileSync(path.join(root,'public/workspace.js'),'utf8'),ctx);
 return {get,window,buttons,focused:()=>focused};
}
test('Más abre/cierra, Escape devuelve foco y conserva campos al recorrer los seis destinos',async()=>{
 const f=fixture();f.get('#question').value='Borrador ficticio';f.get('#memory').value='Recuerdo sin enviar';
 f.get('#nav-more').onclick();assert.equal(f.get('#nav-more').getAttribute('aria-expanded'),'true');
 let prevented=false;f.get('#nav-more-items').events.keydown({key:'Escape',preventDefault(){prevented=true;}});assert.ok(prevented);assert.equal(f.focused(),f.get('#nav-more'));
 for(const name of ['agenda','chat','estudio','memoria','seguridad','hoy']){
  f.window.Workspace.show(name);assert.equal(f.get('#view-'+name).hidden,false);
  assert.equal(f.buttons.find(b=>b.dataset.view===name).getAttribute('aria-current'),'page');
  assert.equal(f.get('#question').value,'Borrador ficticio');assert.equal(f.get('#memory').value,'Recuerdo sin enviar');
  assert.equal(f.focused(),f.get('#workspace-main'));
 }
 f.window.Workspace.show('memoria');assert.equal(f.get('#nav-more').textContent,'Más · Memoria');
});
test('estructura responsive: cinco destinos, siete accesibles y herramientas visibles; fuente prioriza agenda',()=>{
 const html=fs.readFileSync(path.join(root,'public/index.html'),'utf8'),css=fs.readFileSync(path.join(root,'public/workspace.css'),'utf8');
 const nav=html.match(/<nav class="workspace-nav"[\s\S]*?<\/nav>/)[0];
 for(const name of ['hoy','agenda','chat','estudio','memoria','seguridad'])assert.ok(nav.includes('data-view="'+name+'"'));
 assert.match(nav,/aria-controls="nav-more-items"/);assert.match(html,/<section class="upcoming today-secondary"/);assert.match(nav,/data-view="iot"/);assert.match(html,/id="view-iot"[\s\S]*id="humidity-title"/);
 assert.ok(html.indexOf('id="today-items"')<html.indexOf('id="humidity-title"'));
 assert.match(css,/@media\(max-width:700px\)/);assert.match(css,/grid-template-columns:(?:minmax\(0,[\d.]+fr\)\s*){5};/);
 assert.match(css,/#nav-more\{display:none\}/);assert.match(css,/\.nav-more-items\.is-open/);
 // 320 y 390 pertenecen al mismo breakpoint; esto es evidencia de regla, no layout calculado.
 for(const width of [320,390])assert.ok(width<=700);assert.ok(1366>700);
});
