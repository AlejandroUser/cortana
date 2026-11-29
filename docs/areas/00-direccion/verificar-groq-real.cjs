const { createGroqProvider } = require('../../../src/providers/groq.cjs');
const { createOllamaProvider } = require('../../../src/providers/ollama.cjs');

const cases = [
  ['ohm', 'Una resistencia de 3 Ω lleva 2 A. Calcula la tensión y muestra la sustitución en una línea.'],
  ['robótica', 'Compara en dos frases un robot cartesiano y uno articulado por su espacio de trabajo.'],
  ['repaso', 'Propón tres bloques de repaso de 20 minutos sobre circuitos. Incluye un ejercicio y una comprobación final.']
];

const compactReview = [
  'repaso-compacto',
  'Propón tres bloques de repaso de circuitos de 20 minutos cada uno. Responde en exactamente tres líneas numeradas, sin introducción ni tablas. Cada línea debe contener el tema, un ejercicio y una comprobación final. Máximo 25 palabras por línea.'
];

async function main() {
  const local = createOllamaProvider();
  const providers = [['qwen3:4b-instruct', local]];
  if (!process.argv.includes('--solo-local')) {
    const groq = createGroqProvider({ apiKey: process.env.GROQ_API_KEY });
    providers.push([groq.model, groq]);
  }
  const selectedCases = process.argv.includes('--repaso-compacto') ? [compactReview] : cases;
  for (const [id, prompt] of selectedCases) {
    for (const [model, provider] of providers) {
      const started = performance.now();
      try {
        const result = await provider.generate({
          messages: [{ role: 'user', content: prompt }],
          signal: AbortSignal.timeout(90000)
        });
        console.log(JSON.stringify({ id, model, ms: Math.round(performance.now() - started), ...result }));
      } catch (error) {
        console.log(JSON.stringify({ id, model, status: error.status ?? error.name }));
        process.exitCode = 1;
        if (provider !== local) return;
      }
    }
  }
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
