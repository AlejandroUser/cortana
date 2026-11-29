const path=require('node:path'),{randomUUID}=require('node:crypto');
const {createApp}=require('../../../src/app.cjs');
const {createBlueManager}=require('./agentes/sigma/gestor-blue.cjs');
const manager=createBlueManager({persistenceFile:path.resolve(__dirname,'../../../.local/blue-ui-tests',randomUUID()+'.sqlite')});
const app=createApp({database:':memory:',enableBlueLab:true,blueManager:manager,provider:{generate(){throw Error('Motor deshabilitado en demo.');}},fetcher:async()=>({ok:true,json:async()=>({models:[]})})});
app.server.listen(0,'127.0.0.1',()=>console.log('BLUE_DEMO http://127.0.0.1:'+app.server.address().port));
process.on('SIGINT',async()=>{await manager.close();app.server.closeAllConnections();app.server.close();});
