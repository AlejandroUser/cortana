const {createApp}=require('../src/app.cjs');
const path=require('node:path');
const {loadNotebookProfile}=require('../src/eyes-notebook.cjs');
const {browserDriver}=require('../src/eyes.cjs');
const eyesOptions=loadNotebookProfile(path.resolve(__dirname,'../.local'),browserDriver);
const {server}=createApp({database:':memory:',eyesOptions});
const port=4321;
server.on('error',error=>{console.error(error.message);process.exitCode=1;});
server.listen(port,'127.0.0.1',()=>console.log('Prototipo Ojos: http://127.0.0.1:'+port));
