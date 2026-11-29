const { readFileSync } = require('node:fs');
const path = require('node:path');

function humidityStatus(root, now = Date.now()) {
  try {
    const { kind, humidityPct, temperatureC, receivedAt } = JSON.parse(readFileSync(path.join(root, '.local/sensores/humedad.json'), 'utf8'));
    const age = now - Date.parse(receivedAt);
    if (!['air', 'soil'].includes(kind) || !Number.isFinite(humidityPct) ||
        humidityPct < 0 || humidityPct > 100 || !Number.isFinite(age) || age < 0) return { status: 'waiting' };
    return { status: age > 30000 ? 'stale' : 'ready', kind, humidityPct, receivedAt,
      ...(kind === 'air' && Number.isFinite(temperatureC) && temperatureC >= -40 && temperatureC <= 85 ? { temperatureC } : {}) };
  } catch {
    return { status: 'waiting' };
  }
}

module.exports = { humidityStatus };
