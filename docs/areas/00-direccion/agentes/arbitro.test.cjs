const test=require('node:test'),assert=require('node:assert/strict');const {summarize}=require('./arbitro.cjs');
test('árbitro separa cobertura, falsos positivos y formato sin promover',()=>{
 const cases=[{id:'a',control:false,expected:[{},{}]},{id:'b',control:true,expected:[]}];
 const result=summarize(cases,[{id:'a',validReport:true,detectedIndices:[1],unsupported:0},{id:'b',validReport:true,detectedIndices:[],unsupported:1}]);
 assert.equal(result.validReports,2);assert.equal(result.detectedDefects,1);assert.equal(result.expectedDefects,2);assert.equal(result.falsePositiveControls,1);assert.equal(result.automaticPromotion,false);
});
test('árbitro rechaza doble conteo, omisiones y aciertos inventados',()=>{
 const cases=[{id:'a',control:false,expected:[{}]}],base={id:'a',validReport:true,detectedIndices:[0],unsupported:0};
 for(const j of [{...base,detectedIndices:[0,0]},{...base,detectedIndices:[1]},{...base,id:'otro'},{...base,validReport:false},{...base,unsupported:-1}])assert.throws(()=>summarize(cases,[j]));
 assert.throws(()=>summarize(cases,[]));assert.throws(()=>summarize([...cases,...cases],[base,base]));
});
