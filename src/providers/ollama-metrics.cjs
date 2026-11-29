// Ollama /api/chat durations are nanoseconds; public durations here are milliseconds.
function normalizeOllamaMetrics(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return undefined;
  const metrics = {};
  for (const [source, target] of [
    ['total_duration','totalMs'], ['load_duration','loadMs'],
    ['prompt_eval_duration','promptEvalMs'], ['eval_duration','evalMs']
  ]) {
    const value = data[source];
    if (typeof value === 'number' && Number.isFinite(value) && value >= 0) metrics[target] = value / 1e6;
  }
  for (const [source, target] of [['prompt_eval_count','promptTokens'], ['eval_count','outputTokens']]) {
    const value = data[source];
    if (Number.isSafeInteger(value) && value >= 0) metrics[target] = value;
  }
  if (metrics.evalMs > 0 && metrics.outputTokens !== undefined) {
    const rate = metrics.outputTokens / metrics.evalMs * 1000;
    if (Number.isFinite(rate)) metrics.tokensPerSecond = rate;
  }
  return Object.keys(metrics).length ? metrics : undefined;
}
module.exports = {normalizeOllamaMetrics};
