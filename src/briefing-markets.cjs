const instruments = [
  ['SP500', 'S&P 500', 'Estados Unidos', 'puntos'],
  ['NASDAQCOM', 'Nasdaq Composite', 'Estados Unidos', 'puntos'],
  ['NIKKEI225', 'Nikkei 225', 'Japón', 'puntos'],
  ['DCOILWTICO', 'Petróleo WTI', 'Energía', 'dólares por barril']
];
const percent = new Intl.NumberFormat('es-CO', { style: 'percent', maximumFractionDigits: 2, signDisplay: 'exceptZero' });
const level = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 2 });

function observations(csv, id, day) {
  const [header, ...lines] = csv.trim().split(/\r?\n/);
  if (!['observation_date,' + id, 'DATE,' + id].includes(header)) throw Error('Serie inesperada');
  const from = new Date(Date.parse(day) - 7 * 86400000).toISOString().slice(0, 10);
  const rows = new Map();
  for (const line of lines) {
    const match = /^(\d{4}-\d{2}-\d{2}),(\d+(?:\.\d+)?)$/.exec(line);
    if (match && match[1] <= day && Number(match[2]) > 0 && Number.isFinite(Number(match[2]))) {
      rows.set(match[1], Number(match[2]));
    }
  }
  const [current, previous] = [...rows].sort(([a], [b]) => b.localeCompare(a));
  if (!previous || current[0] < from) return null;
  return { date: current[0], previousDate: previous[0], value: current[1], change: current[1] / previous[1] - 1 };
}

async function readMarkets(download, day) {
  const from = new Date(Date.parse(day) - 16 * 86400000).toISOString().slice(0, 10);
  const rows = await Promise.all(instruments.map(async ([id, name, region, unit]) => {
    const section = { category: 'Mercado global', source: name + ' · FRED', kind: 'market' };
    try {
      const url = new URL('https://fred.stlouisfed.org/graph/fredgraph.csv');
      url.searchParams.set('id', id);
      url.searchParams.set('cosd', from);
      const reading = observations(await download(url), id, day);
      if (!reading) return { section: { ...section, status: 'empty' } };
      const { date, previousDate, value, change } = reading;
      const context = region + '. Último dato disponible: ' + level.format(value) + ' ' + unit +
        '. Variación frente al dato del ' + previousDate + '.';
      return { change, section: { ...section, status: 'ready', item: {
        title: name + ': ' + percent.format(change), url: 'https://fred.stlouisfed.org/series/' + id,
        observedOn: date, context
      } } };
    } catch {
      return { section: { ...section, status: 'unavailable' } };
    }
  }));
  const magnitude = row => row.change === undefined ? -1 : Math.abs(row.change);
  return rows.sort((a, b) => magnitude(b) - magnitude(a)).map(row => row.section);
}

module.exports = { readMarkets };
