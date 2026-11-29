function createGroqProvider({ apiKey, fetcher = fetch } = {}) {
  if (typeof apiKey !== 'string' || !apiKey.trim()) throw new Error('Falta GROQ_API_KEY.');
  const model = 'openai/gpt-oss-20b';
  return {
    provider: 'Groq',
    model,
    tasks: ['technical', 'study', 'writing'],
    async generate({ messages, signal }) {
      const response = await fetcher('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        redirect: 'error',
        headers: { Authorization: 'Bearer ' + apiKey, 'Content-Type': 'application/json' },
        signal,
        body: JSON.stringify({
          model,
          messages,
          max_completion_tokens: 700,
          reasoning_effort: 'low',
          stream: false
        })
      });
      if (!response.ok) {
        const error = new Error('Groq devolvió HTTP ' + response.status + '.');
        error.status = response.status;
        throw error;
      }
      const data = await response.json().catch(() => null);
      const choice = data?.choices?.[0];
      const reply = choice?.message?.content;
      if (typeof reply !== 'string' || !reply.trim()) return { reply: '', truncated: false };
      return { reply: reply.trim(), truncated: choice.finish_reason === 'length' };
    }
  };
}

module.exports = { createGroqProvider };
