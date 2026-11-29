const {createApp}=require('../../../../src/app.cjs');
const app=createApp({database:':memory:',enableStreaming:true,enableSecurityLab:true});
app.server.listen(0,'127.0.0.1',()=>console.log('Cortana laboratorio aislado: http://127.0.0.1:'+app.server.address().port));
