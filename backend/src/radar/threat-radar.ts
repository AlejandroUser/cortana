import type { InstalledSoftwareItem, RadarItem, RadarSourceResult } from '../contracts/types.js';

const KEV_URL = 'https://raw.githubusercontent.com/cisagov/kev-data/develop/known_exploited_vulnerabilities.json';
const MSRC_URL = 'https://api.msrc.microsoft.com/cvrf/v3.0/updates';
const COLOMBIA_URL = 'https://cc-csirt.policia.gov.co/alertas-tips';

function compact(value: unknown): string {
  return String(value ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;|&#160;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 250);
}

function isoDate(value: unknown): string | null {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value) ? value.slice(0, 10) : null;
}

export function parseColombiaAlerts(html: string): RadarItem[] {
  const cards: RadarItem[] = [];
  for (const fragment of html.split(/<div class="entry clearfix">/i).slice(1)) {
    const match = /<div class="entry-title">\s*<h2>\s*<a href="(\/alertas-tips\/[^"]+)">([\s\S]*?)<\/a>/i.exec(fragment);
    if (!match?.[1] || !match[2]) continue;
    const url = new URL(match[1], COLOMBIA_URL);
    if (url.origin !== new URL(COLOMBIA_URL).origin) continue;
    const title = compact(match[2]);
    const published =
      compact(fragment.slice(0, 1600)).match(
        /(?:enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)\s+\d{1,2}\s+de\s+20\d\d/i,
      )?.[0] ?? null;
    cards.push({
      id: url.href,
      title,
      date: published,
      url: url.href,
      action: 'Lee la alerta oficial de CSIRT-PONAL y verifica los canales legítimos.',
    });
  }
  if (!cards.length) throw new Error('Sin avisos verificables');
  return [...new Map(cards.map((card) => [card.id, card])).values()].slice(0, 8);
}

const GENERIC_TOKENS = new Set([
  'microsoft', 'windows', 'update', 'runtime', 'visual', 'driver', 'studio', 'code', 'core',
  'open', 'note', 'edge', 'client', 'server', 'service', 'tools', 'system', 'security', 'agent',
  'remote', 'desktop', 'manager', 'edition', 'player', 'viewer', 'helper', 'installer', 'pack',
  'redistributable', 'framework', 'library', 'common', 'standard', 'professional', 'community',
]);

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function correlateWithInventory(items: RadarItem[], software: InstalledSoftwareItem[]): RadarItem[] {
  if (!software.length) return items;
  return items.map((item) => {
    const titleLower = item.title.toLowerCase();
    const matched = software
      .filter((sw) => {
        const cleanName = sw.name.toLowerCase().replace(/\s+\d[\d.]*.*$/, '').trim();
        if (cleanName.length >= 6 && new RegExp(`\\b${escapeRegex(cleanName)}\\b`).test(titleLower)) {
          return true;
        }
        const significantTokens = cleanName
          .split(/[^a-z0-9]+/)
          .filter((t) => t.length >= 5 && !GENERIC_TOKENS.has(t));
        return significantTokens.length >= 2 && significantTokens.slice(0, 2).every((tok) => new RegExp(`\\b${escapeRegex(tok)}\\b`).test(titleLower));
      })
      .map((sw) => (sw.version ? `${sw.name} (${sw.version})` : sw.name))
      .slice(0, 3);
    return matched.length ? { ...item, matchedSoftware: matched } : item;
  });
}

export function createThreatRadar(options?: { fetcher?: typeof fetch; now?: () => number }) {
  const fetcher = options?.fetcher ?? fetch;
  const now = options?.now ?? Date.now;
  const cache = new Map<string, RadarSourceResult>();
  let pending: Promise<RadarSourceResult[]> | null = null;

  const sources: Array<[string, string, (r: Response) => Promise<RadarItem[]>]> = [
    [
      'CISA KEV',
      KEV_URL,
      async (r) => {
        const data = (await r.json()) as {
          vulnerabilities: Array<{ cveID: string; vendorProject: string; product: string; dateAdded: string }>;
        };
        return data.vulnerabilities
          .filter((item) => /^CVE-\d{4}-\d+$/.test(item.cveID) && isoDate(item.dateAdded))
          .sort((a, b) => b.dateAdded.localeCompare(a.dateAdded))
          .slice(0, 8)
          .map((item) => ({
            id: item.cveID,
            title: `${item.cveID} · ${compact(item.vendorProject)} ${compact(item.product)}`,
            date: isoDate(item.dateAdded),
            url: 'https://www.cisa.gov/known-exploited-vulnerabilities-catalog',
            action: 'Verifica producto y versión instalada frente al aviso oficial de CISA KEV.',
          }));
      },
    ],
    [
      'Microsoft MSRC',
      MSRC_URL,
      async (r) => {
        const data = (await r.json()) as {
          value: Array<{ ID: string; Title?: string; InitialReleaseDate: string }>;
        };
        return data.value
          .filter((item) => /^\d{4}-[A-Za-z]{3}$/.test(item.ID) && isoDate(item.InitialReleaseDate))
          .sort((a, b) => b.InitialReleaseDate.localeCompare(a.InitialReleaseDate))
          .slice(0, 5)
          .map((item) => ({
            id: item.ID,
            title: compact(item.Title || `Actualización de seguridad · ${item.ID}`),
            date: isoDate(item.InitialReleaseDate),
            url: `https://msrc.microsoft.com/update-guide/releaseNote/${item.ID}`,
            action: 'Revisa actualizaciones de seguridad pendientes en Windows Update.',
          }));
      },
    ],
    ['CSIRT-PONAL', COLOMBIA_URL, async (r) => parseColombiaAlerts(await r.text())],
  ];

  async function fetchSource([name, url, parse]: [string, string, (r: Response) => Promise<RadarItem[]>]): Promise<RadarSourceResult> {
    const last = cache.get(name);
    if (last && last.checked && now() - last.checked < 15 * 60_000) return last;
    try {
      const response = await fetcher(url, { redirect: 'error', signal: AbortSignal.timeout(10_000) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const items = await parse(response);
      if (!items.length) throw new Error('Empty feed');
      const result: RadarSourceResult = { name, checked: now(), items, state: 'consultado' };
      cache.set(name, result);
      return result;
    } catch {
      return {
        name,
        checked: last?.checked ?? null,
        items: last?.items ?? [],
        state: last ? 'desactualizado' : 'no disponible',
      };
    }
  }

  return async function queryRadar(software: InstalledSoftwareItem[] = []): Promise<RadarSourceResult[]> {
    if (!pending) {
      pending = Promise.all(sources.map(fetchSource)).finally(() => {
        pending = null;
      });
    }
    const raw = await pending;
    return raw.map((src) => ({
      ...src,
      items: correlateWithInventory(src.items, software),
    }));
  };
}
