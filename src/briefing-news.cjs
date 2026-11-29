const { readMarkets } = require('./briefing-markets.cjs');
const fed = new URL('https://www.federalreserve.gov/feeds/press_monetary.xml');
const un = new URL('https://news.un.org/feed/subscribe/es/news/topic/peace-and-security/feed/rss.xml');
const unEconomy = new URL('https://news.un.org/feed/subscribe/es/news/topic/economic-development/feed/rss.xml');
const repo = 'ollama/ollama';
const releases = new URL('https://api.github.com/repos/' + repo + '/releases?per_page=6');
const trm = new URL('https://www.datos.gov.co/resource/32sa-8pi3.json?%24limit=5&%24order=vigenciadesde%20DESC');
const trmSource = 'https://www.datos.gov.co/Econom-a-y-Finanzas/Tasa-de-Cambio-Representativa-del-Mercado-TRM/32sa-8pi3';
const bogotaDay = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Bogota' });
const pesos = new Intl.NumberFormat('es-CO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const maxBytes = 512 * 1024;
const concise = (value, limit) => {
  const text = typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';
  return text.length > limit ? text.slice(0, limit - 1).trimEnd() + '…' : text;
};

async function download(fetcher, url) {
  const signal = AbortSignal.timeout(6500);
  const response = await fetcher(url, { signal, redirect: 'error', headers: {
    Accept: url === fed || url.origin === un.origin ? 'application/rss+xml, application/xml, text/xml' : url === releases ? 'application/vnd.github+json'
      : url.hostname === 'fred.stlouisfed.org' ? 'text/csv' : 'application/json',
    'User-Agent': 'Cortana-Daily-Briefing'
  } });
  if (!response.ok || !response.body) throw Error('Fuente no disponible');
  const reader = response.body.getReader();
  const chunks = [];
  let bytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > maxBytes) throw Error('Fuente demasiado grande');
      chunks.push(value);
    }
  } finally {
    void reader.cancel().catch(() => {});
  }
  return Buffer.concat(chunks).toString('utf8');
}

function rssField(item, name) {
  const raw = new RegExp('<' + name + '>([\\s\\S]*?)</' + name + '>','i').exec(item)?.[1]?.trim() ?? '';
  if (raw.startsWith('<![CDATA[') && raw.endsWith(']]>')) return raw.slice(9, -3);
  const entities = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>' };
  return raw.replace(/&(amp|quot|apos|lt|gt|#39);/g, (_, name) => entities[name] ?? "'");
}

function readRss(xml, contextLimit = 260) {
  if (!/<rss\b/i.test(xml) || !/<channel\b/i.test(xml) || /<!DOCTYPE/i.test(xml)) throw Error('RSS inválido');
  return Array.from(xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi), ([, item]) => ({
    title: rssField(item, 'title'), url: rssField(item, 'link'), date: rssField(item, 'pubDate'),
    context: concise(rssField(item, 'description').replace(/<[^>]*>|&nbsp;/g, ' '), contextLimit)
  }));
}

function readReleases(text) {
  const data = JSON.parse(text);
  if (!Array.isArray(data)) throw Error('Formato de versiones inválido');
  return data.filter(item => item && !item.draft && !item.prerelease)
    .map(item => ({ title: item.name || item.tag_name, url: item.html_url, date: item.published_at,
      context: typeof item.body === 'string' ? item.body.split(/\r?\n/)
        .filter(line => /^\s*[-*]\s+/.test(line) && !/https?:|@|\bby\s+/i.test(line))
        .slice(0, 2).map(line => concise(line.replace(/^\s*[-*]\s+/, '').replace(/[`*_]/g, ''), 135)).join(' · ') : '' }));
}

function readTrm(text, now) {
  const rows = JSON.parse(text);
  if (!Array.isArray(rows)) throw Error('Formato de TRM inválido');
  const day = bogotaDay.format(now);
  const date = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(value) ? value.slice(0, 10) : '';
  for (const row of rows) {
    const start = date(row?.vigenciadesde), end = date(row?.vigenciahasta);
    if (!start || !end || start > day || end < day || row.unidad !== 'COP' ||
        typeof row.valor !== 'string' || !/^\d+(?:\.\d{1,4})?$/.test(row.valor)) continue;
    const value = Number(row.valor);
    if (!Number.isFinite(value) || value <= 0) continue;
    const previous = rows.find(entry => date(entry?.vigenciahasta) && date(entry.vigenciahasta) < start &&
      entry.unidad === 'COP' && typeof entry.valor === 'string' && /^\d+(?:\.\d{1,4})?$/.test(entry.valor) &&
      Number(entry.valor) > 0);
    const delta = previous ? Math.round((value - Number(previous.valor)) * 100) / 100 : null;
    const context = delta === null ? 'La TRM es una referencia oficial del tipo de cambio en Colombia.'
      : delta === 0 ? 'El valor coincide con el de la vigencia anterior.'
      : 'Frente a la vigencia anterior, la TRM '+(delta > 0 ? 'subió ' : 'bajó ')+pesos.format(Math.abs(delta))+' pesos por dólar.';
    return { status: 'ready', item: {
      title: 'TRM vigente: ' + pesos.format(value) + ' pesos colombianos por dólar estadounidense',
      url: trmSource, validOn: day, context,
      outlook: 'Si cotizas un componente en dólares, úsala como referencia y verifica la tasa y los cargos del medio de pago.'
    } };
  }
  return { status: 'empty' };
}

function eligibleReadings(items, options, now) {
  return items.flatMap(item => {
    const url = typeof item.url === 'string' ? URL.parse(item.url) : null;
    const timestamp = typeof item.date === 'string' ? Date.parse(item.date) : NaN;
    if (url?.origin !== options.origin || url.username || url.password || !url.pathname.startsWith(options.prefix) ||
        !Number.isFinite(timestamp) || timestamp > now || timestamp < now - options.days * 86400000 ||
        typeof item.title !== 'string' || !item.title.trim()) return [];
    const title = concise(item.title, 160);
    const context = item.context && item.context.toLowerCase() !== title.toLowerCase()
      ? item.context : typeof options.context === 'function' ? options.context(title) : options.context;
    return [{ title, url: url.href, publishedAt: new Date(timestamp).toISOString(),
      context, outlook: options.outlook }];
  }).sort((a, b) => (options.priority ? options.priority(b) - options.priority(a) : 0) ||
    b.publishedAt.localeCompare(a.publishedAt));
}

function reading(items, options, now) {
  const [item] = eligibleReadings(items, options, now);
  return item ? { status: 'ready', item } : { status: 'empty' };
}

const tradePolicy = /\b(?:arancel(?:es)?|sanciones? (?:económicas?|comerciales?)|controles? de exportación|embargos?|acuerdo comercial)\b/i;
const tradeDecision = /(?:impone|anuncia|aprueba|eleva|reduce|suspende|elimina|firma|entran? en vigor)[^.!?;:]{0,50}\b(?:arancel|sancion|control de exportación|embargo|acuerdo comercial)/i;
const internationalDecision = /consejo de seguridad|alto el fuego|alto al fuego|acuerdo de paz|resolución|ofensiva|elecciones|cumbre|ataques?|negociaciones/i;

function politicalImpact({ title, context }) {
  const story = title + ' ' + context;
  if (/ormuz|suez|mar rojo|bab el.mandeb|estrecho de malaca/i.test(story) &&
      /bloque|cier[re]|interrump|ataque|restric|desví|tránsito|flete/i.test(story)) {
    return 'Si se restringe el tránsito, pueden subir los fletes y los costos de energía. Sectores a seguir: petroleras, refinerías y transporte.';
  }
  if (tradePolicy.test(title) || tradeDecision.test(context)) {
    return 'Si la medida entra en vigor o cambia, puede alterar los costos y las ventas de las empresas expuestas. Para identificar acciones, hay que verificar qué productos, países y empresas cubre.';
  }
  if (/exportaci[oó]n|suministro|producción/i.test(story) && /petróleo|crudo|gas natural/i.test(story)) {
    return 'Si cambia el suministro, pueden cambiar los precios de la energía y los márgenes de productores, refinerías y aerolíneas.';
  }
  return '';
}

function politicalPriority(item) {
  return (politicalImpact(item) ? 2 : 0) + (internationalDecision.test(item.title) ? 2 : 0);
}

async function readPolitics(fetcher, now) {
  const section = { category: 'Política internacional', source: 'Noticias ONU', kind: 'politics' };
  const feeds = await Promise.allSettled([un, unEconomy].map(async url => {
    const items = readRss(await download(fetcher, url), 650);
    return url === un ? items : items.filter(item => tradePolicy.test(item.title) || tradeDecision.test(item.context));
  }));
  const items = feeds.flatMap(feed => feed.status === 'fulfilled' ? feed.value : []);
  if (feeds.every(feed => feed.status === 'rejected')) return { ...section, status: 'unavailable' };
  const ranked = eligibleReadings(items, {
    origin: un.origin, prefix: '/feed/view/es/story/', days: 3,
    context: 'Publicación de Naciones Unidas.', priority: politicalPriority
  }, now());
  const unique = new Map();
  const headlines = new Set();
  for (const item of ranked) {
    const key = new URL(item.url).pathname;
    const headline = item.title.toLocaleLowerCase('es').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    if (unique.has(key) || headlines.has(headline)) continue;
    headlines.add(headline);
    unique.set(key, { ...item, impact: politicalImpact(item) });
    if (unique.size === 5) break;
  }
  const candidates = [...unique.values()];
  if (!candidates.length) return { ...section, status: 'empty' };
  return { ...section, status: 'ready', candidates, item: { ...candidates[0],
    impact: candidates[0].impact || 'La información consultada no permite identificar un impacto económico o bursátil concreto.' } };
}

function createBriefingNews({ fetcher = fetch, now = Date.now } = {}) {
  const sources = [
    { category: 'Economía', source: 'Reserva Federal', url: fed, parse: readRss, origin: fed.origin,
      prefix: '/newsevents/pressreleases/', days: 3,
      context: title => /^minutes\b/i.test(title)
        ? 'Las minutas resumen la discusión de una reunión anterior y ayudan a entender qué factores pesaron en la decisión.'
        : 'La publicación pertenece al canal oficial de política monetaria de Estados Unidos.',
      outlook: 'Para seguir las tasas, revisa si el documento anuncia una decisión o describe una reunión anterior.' },
    { category: 'Tecnología', source: 'Ollama en GitHub', url: releases, parse: readReleases, origin: 'https://github.com',
      prefix: '/' + repo + '/releases/tag/', days: 7,
      context: 'Ollama publicó una versión estable del motor local que usa Cortana.',
      outlook: 'Si la versión cambia un modelo o una función que usas, compárala en una prueba local antes de actualizar Cortana.' }
  ];
  let cache;
  let inFlight;
  return function load() {
    if (inFlight) return inFlight;
    const requestedAt = now();
    if (cache && requestedAt - Date.parse(cache.checkedAt) < 5 * 60000 &&
        bogotaDay.format(requestedAt) === bogotaDay.format(Date.parse(cache.checkedAt))) return Promise.resolve(cache);
    inFlight = (async () => {
      const news = sources.map(async options => {
        const { category, source } = options;
        try {
          const items = options.parse(await download(fetcher, options.url));
          return { category, source, ...reading(items, options, now()) };
        } catch {
          return { category, source, status: 'unavailable' };
        }
      });
      const indicator = (async () => {
        const section = { category: 'Economía de Colombia', source: 'Superfinanciera', kind: 'indicator' };
        try { return { ...section, ...readTrm(await download(fetcher, trm), requestedAt) }; }
        catch { return { ...section, status: 'unavailable' }; }
      })();
      const [markets, summaries] = await Promise.all([
        readMarkets(url => download(fetcher, url), bogotaDay.format(requestedAt)),
        Promise.all([indicator, readPolitics(fetcher, now), ...news])
      ]);
      const sections = [...markets, ...summaries];
      return cache = { checkedAt: new Date(requestedAt).toISOString(), sections };
    })().finally(() => { inFlight = null; });
    return inFlight;
  };
}

module.exports = { createBriefingNews };
