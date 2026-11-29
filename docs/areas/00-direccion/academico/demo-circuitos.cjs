// Instancia efímera, herramienta real y modelo deliberadamente no disponible.
const {createApp}=require('../../../../src/app.cjs');
const app=createApp({database:':memory:',enableCircuitTools:true,enableStreaming:true,enableAcademic:true,provider:{generate(){throw Error('Modelo deshabilitado en esta prueba');},async *generateStream(){throw Error('Modelo deshabilitado en esta prueba');}},fetcher:async()=>{throw Error('Sin modelo');}});
app.server.listen(0,'127.0.0.1',()=>console.log('Circuitos sin modelo: http://127.0.0.1:'+app.server.address().port));
