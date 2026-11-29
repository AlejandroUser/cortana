'use strict';

// Pure, deterministic ideal DC resistor calculation; no I/O or model calls.
function invalid(message) {
  const error = new Error(message);
  error.status = 400;
  throw error;
}
function finiteIn(value, min, max) {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
}
const balanced = (a, b) => Math.abs(a - b) <= 1e-10 * Math.max(1, Math.abs(a), Math.abs(b));
const sum = values => values.reduce((total, value) => total + value, 0);

function solve(input) {
  const keys = ['connection', 'voltageV', 'resistancesOhm'];
  if (!input || typeof input !== 'object' || Array.isArray(input) ||
      ![Object.prototype, null].includes(Object.getPrototypeOf(input)) ||
      Reflect.ownKeys(input).length !== keys.length ||
      !keys.every(key => Object.hasOwn(input, key))) {
    invalid('Se requiere un objeto con solo connection, voltageV y resistancesOhm.');
  }
  const { connection, voltageV, resistancesOhm } = input;
  if (connection !== 'series' && connection !== 'parallel') {
    invalid('La conexión debe ser series o parallel; no se admiten circuitos mixtos.');
  }
  if (!finiteIn(voltageV, 0, 1e6)) invalid('El voltaje debe ser un número finito entre 0 y 1000000 V.');
  if (!Array.isArray(resistancesOhm) || resistancesOhm.length < 1 || resistancesOhm.length > 20) {
    invalid('Se requieren entre 1 y 20 resistencias en una lista.');
  }
  // Array.from also visits holes, which must not silently disappear in map/reduce.
  const resistances = Array.from(resistancesOhm);
  if (!resistances.every(r => finiteIn(r, 1e-6, 1e12))) {
    invalid('Cada resistencia debe ser un número finito entre 0.000001 y 1000000000000 Ω.');
  }
  const series = connection === 'series';
  const resistanceEquivalentOhm = series ? sum(resistances) : 1 / sum(resistances.map(r => 1 / r));
  const totalCurrentA = voltageV / resistanceEquivalentOhm;
  const totalPowerW = voltageV * totalCurrentA;
  const branches = resistances.map((resistanceOhm, i) => {
    const currentA = series ? totalCurrentA : voltageV / resistanceOhm;
    const branchVoltage = series ? currentA * resistanceOhm : voltageV;
    return { index: i + 1, resistanceOhm, voltageV: branchVoltage, currentA, powerW: branchVoltage * currentA };
  });
  const derived = [resistanceEquivalentOhm, totalCurrentA, totalPowerW,
    ...branches.flatMap(b => [b.voltageV, b.currentA, b.powerW])];
  if (!derived.every(Number.isFinite)) invalid('El cálculo produjo un valor no finito; revisa los datos.');
  return {
    tool: 'ideal-dc-resistors-v1', connection, voltageV, resistanceEquivalentOhm,
    totalCurrentA, totalPowerW, branches,
    checks: {
      voltageBalance: series ? balanced(sum(branches.map(b => b.voltageV)), voltageV) : null,
      currentBalance: series ? null : balanced(sum(branches.map(b => b.currentA)), totalCurrentA),
      powerBalance: balanced(sum(branches.map(b => b.powerW)), totalPowerW)
    },
    assumptions: [
      'Fuente única de tensión DC ideal y resistencias ideales positivas.',
      series ? 'Todas las resistencias están en serie.' : 'Todas las resistencias están en paralelo.',
      'Cálculo con precisión numérica finita; los balances son comprobaciones numéricas, no mediciones físicas.',
      'No cubre lámparas, circuitos mixtos, transitorios, tolerancias ni validación de un montaje real.'
    ],
    modelCalls: 0
  };
}

function parseCommand(message) {
  if (typeof message !== 'string' || !/^\s*\/circuito/i.test(message)) return null;
  // Deliberately excludes exponent notation, units, expressions and code.
  const number = '(?:[0-9]+(?:\\.[0-9]+)?|\\.[0-9]+)';
  const pattern = new RegExp('^\\s*/circuito\\s+(serie|paralelo)\\s+V\\s*=\\s*(' + number +
    ')\\s+R\\s*=\\s*(' + number + '(?:\\s*,\\s*' + number + ')*)\\s*$', 'i');
  const match = pattern.exec(message);
  if (!match) invalid('Usa /circuito serie V=5 R=100,150 o /circuito paralelo V=12 R=100,200, sin unidades ni expresiones.');
  const input = {
    connection: match[1].toLowerCase() === 'serie' ? 'series' : 'parallel',
    voltageV: Number(match[2]), resistancesOhm: match[3].split(',').map(value => Number(value.trim()))
  };
  solve(input); // Same bounds and validation as the structured entry point.
  return input;
}

function explain(result) {
  // Recompute from the exact input fields rather than trusting supplied totals/text.
  if (!result || typeof result !== 'object') invalid('Se requiere un resultado de circuito válido.');
  const checked = solve({ connection: result.connection, voltageV: result.voltageV,
    resistancesOhm: Array.isArray(result.branches) ? result.branches.map(b => b && b.resistanceOhm) : null });
  const f = value => Number(value.toPrecision(6)).toString();
  const series = checked.connection === 'series';
  const balanceState = value => value === true ? 'cumple' : value === false ? 'no cumple' : 'no aplicable';
  return [
    `Circuito ideal en ${series ? 'serie' : 'paralelo'}.`,
    checked.assumptions.join(' '),
    series ? 'Fórmulas: Req = suma de R; I = V / Req; Vi = I × Ri; Pi = Vi × I.' :
      'Fórmulas: Req = 1 / suma de (1 / R); Ii = V / Ri; I total = suma de Ii; Pi = V × Ii.',
    'Potencia total: P = V × I total.',
    `V = ${f(checked.voltageV)} V; Req = ${f(checked.resistanceEquivalentOhm)} Ω; I total = ${f(checked.totalCurrentA)} A (${f(checked.totalCurrentA * 1000)} mA); P total = ${f(checked.totalPowerW)} W.`,
    checked.branches.map(b => `- R${b.index} = ${f(b.resistanceOhm)} Ω: V${b.index} = ${f(b.voltageV)} V; I${b.index} = ${f(b.currentA)} A; P${b.index} = ${f(b.powerW)} W.`).join('\n'),
    series ? `Comprobación numérica del balance de tensión (suma de caídas = V): ${balanceState(checked.checks.voltageBalance)}.` :
      `Comprobación numérica del balance de corrientes (suma de ramas = I total): ${balanceState(checked.checks.currentBalance)}.`,
    `Comprobación numérica del balance de potencia (suma de potencias = P total): ${balanceState(checked.checks.powerBalance)}.`,
    'Valores redondeados a hasta 6 cifras significativas; al sumar los valores mostrados pueden aparecer pequeñas diferencias por redondeo.'
  ].join('\n\n');
}

module.exports = { solve, parseCommand, explain };
