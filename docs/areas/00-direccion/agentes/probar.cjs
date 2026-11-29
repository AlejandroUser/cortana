const {createOllamaProvider}=require('../../../../src/providers/ollama.cjs');
const {createCoordinator}=require('./coordinador.cjs');
// Material fijo y ficticio: no abre archivos del usuario ni ejecuta el código.
const source='def promedio(valores):\n    return sum(valores) / len(valores)\n\ndef calcular(texto):\n    return eval(texto)\n';
if(require.main===module){
  createCoordinator({provider:createOllamaProvider()}).review({source})
    .then(report=>process.stdout.write(JSON.stringify(report,null,2)+'\n'))
    .catch(()=>{process.stderr.write('No se pudo completar el ensayo.\n');process.exitCode=1;});
}
module.exports={source};
