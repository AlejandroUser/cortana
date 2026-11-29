const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const modulePath=path.join(__dirname,'../src/capabilities/circuits.cjs');
const available=fs.existsSync(modulePath);const circuit=available?require(modulePath):null;
function near(a,b){assert.ok(Number.isFinite(a)&&Math.abs(a-b)<=1e-10*Math.max(1,Math.abs(a),Math.abs(b)),`${a} ≉ ${b}`);}
const valid={connection:'series',voltageV:5,resistancesOhm:[100,150]};
test('CIR-01 módulo',{skip:!available?'circuits.cjs pendiente, no aceptado':false},async t=>{
 const {solve,parseCommand,explain}=circuit;
 await t.test('serie: oráculo conocido, balances, unidades y supuestos',()=>{
  const out=solve(valid);assert.equal(out.tool,'ideal-dc-resistors-v1');near(out.resistanceEquivalentOhm,250);near(out.totalCurrentA,0.02);near(out.totalPowerW,0.1);
  assert.deepEqual(out.branches.map(b=>b.index),[1,2]);near(out.branches[0].voltageV,2);near(out.branches[1].voltageV,3);near(out.branches[0].powerW,0.04);near(out.branches[1].powerW,0.06);assert.deepEqual(out.checks,{voltageBalance:true,currentBalance:null,powerBalance:true});assert.equal(out.modelCalls,0);assert.ok(out.assumptions.length>0);assert.ok(out.assumptions.every(s=>typeof s==='string'));
  const text=explain(out);assert.match(text,/V/);assert.match(text,/Ω|ohm/i);assert.match(text,/A/);assert.match(text,/W/);assert.doesNotMatch(text,/NaN|Infinity/);
 });
 await t.test('paralelo: equivalente/corriente por rama y conservación potencia',()=>{
  const out=solve({connection:'parallel',voltageV:12,resistancesOhm:[100,200]});near(out.resistanceEquivalentOhm,200/3);near(out.totalCurrentA,0.18);near(out.totalPowerW,2.16);near(out.branches[0].currentA,0.12);near(out.branches[1].currentA,0.06);assert.deepEqual(out.branches.map(b=>b.voltageV),[12,12]);assert.deepEqual(out.checks,{voltageBalance:null,currentBalance:true,powerBalance:true});
 });
 await t.test('0V, una resistencia y límites inclusivos sin NaN',()=>{
  for(const connection of ['series','parallel'])for(const resistancesOhm of [[1e-6],[1e12],Array(20).fill(1e-6)]){
   const out=solve({connection,voltageV:0,resistancesOhm});near(out.totalCurrentA,0);near(out.totalPowerW,0);assert.ok(out.branches.every(b=>b.currentA===0&&b.voltageV===0&&b.powerW===0));assert.doesNotMatch(explain(out),/NaN|Infinity/);
   const upper=solve({connection,voltageV:1e6,resistancesOhm});assert.ok(Number.isFinite(upper.totalPowerW));
  }
 });
 await t.test('tipos, extras, límites y objetos inválidos rechazan 400',()=>{
  const bad=[null,[],true,{}, {...valid,extra:1},{...valid,connection:'mixed'},...['5',true,null,NaN,Infinity,-1,1000001].map(voltageV=>({...valid,voltageV})),...['100',null,[],[0],[-1],[1e-7],[1e12+1],[Infinity],[NaN],[true],Array(21).fill(1)].map(resistancesOhm=>({...valid,resistancesOhm}))];
  for(const input of bad)assert.throws(()=>solve(input),e=>e.status===400&&typeof e.message==='string');
 });
 await t.test('comando completo, espacios/mayúsculas, malformados y no eval',()=>{
  assert.deepEqual(parseCommand(' /CIRCUITO SERIE V = 5 R = 100 , 150 '),valid);assert.equal(parseCommand('Explica un circuito'),null);
  for(const cmd of ['/circuito','/circuito serie V=5 R=100 lámpara','/circuito serie V=5V R=100','/circuito serie V=2+3 R=100','/circuito paralelo V=12 R=100,,200','/circuito serie V=5 R=100;process.exit()','/circuito serie V=5 R=100 extra','/circuito mixto V=5 R=100'])assert.throws(()=>parseCommand(cmd),e=>e.status===400);
 });
 await t.test('entrada congelada no se muta y precisión heterogénea mantiene balances',()=>{
  const input=Object.freeze({connection:'parallel',voltageV:1e6,resistancesOhm:Object.freeze([1e-6,1e12,3])});const out=solve(input);assert.equal(out.branches[1].resistanceOhm,1e12);near(out.totalCurrentA,out.branches.reduce((s,b)=>s+b.currentA,0));near(out.totalPowerW,out.branches.reduce((s,b)=>s+b.powerW,0));
 });
});
