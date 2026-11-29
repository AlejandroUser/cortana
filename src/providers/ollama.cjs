const {normalizeOllamaMetrics} = require('./ollama-metrics.cjs');
const {generateOllamaStream} = require('./ollama-stream.cjs');
function createOllamaProvider({fetcher=fetch, ollama='http://127.0.0.1:11434', model='qwen3:4b-instruct'} = {}) {
  return {
    async *generateStream({messages,signal}) {
      yield* generateOllamaStream({fetcher,ollama,model,messages,signal});
    },
    async generate({messages, signal, format}) {
      const response=await fetcher(ollama+'/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},signal,body:JSON.stringify({model,messages,stream:false,think:false,keep_alive:'5m',...(format?{format}:{}),options:{num_ctx:8192,num_predict:700,temperature:format?0:0.4}})});
      if(!response.ok) throw new Error('No se pudo consultar el modelo. Comprueba que Ollama está activo y el modelo descargado.');
      const data=await response.json();
      const reply=typeof data.message?.content==='string'?data.message.content.trim():'';
      if(!reply) throw new Error('El modelo no devolvió texto. Intenta una pregunta más breve.');
      const metrics=normalizeOllamaMetrics(data);
      return {reply,truncated:data.done_reason==='length' || data.eval_count>=700,...(metrics ? {metrics} : {})};
    }
  };
}
module.exports={createOllamaProvider};
