import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import type { ThreatIntelLookupResult } from '../contracts/types.js';
import type { DefenderDatabase } from '../storage/db.js';

const SHA256_RE = /^[a-f0-9]{64}$/i;
const DOMAIN_RE = /^(?=.{4,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i;

export interface ThreatIntelConfig {
  virustotalApiKey?: string;
  abuseipdbApiKey?: string;
}

function parseIpv6ToBigInt(ip: string): bigint | null {
  let addr = ip.toLowerCase();
  const lastColon = addr.lastIndexOf(':');
  if (lastColon !== -1 && addr.slice(lastColon + 1).includes('.')) {
    const v4 = addr.slice(lastColon + 1).split('.').map(Number);
    if (v4.length !== 4 || v4.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return null;
    const hi = ((v4[0]! << 8) | v4[1]!).toString(16);
    const lo = ((v4[2]! << 8) | v4[3]!).toString(16);
    addr = `${addr.slice(0, lastColon + 1)}${hi}:${lo}`;
  }
  const halves = addr.split('::');
  if (halves.length > 2) return null;
  const left = halves[0] ? halves[0].split(':') : [];
  const right = halves.length === 2 && halves[1] ? halves[1].split(':') : [];
  const missing = 8 - (left.length + right.length);
  if (halves.length === 1 ? missing !== 0 : missing < 1) return null;
  const groups = [...left, ...Array<string>(missing).fill('0'), ...right];
  let result = 0n;
  for (const g of groups) {
    if (!/^[0-9a-f]{1,4}$/.test(g)) return null;
    result = (result << 16n) | BigInt(parseInt(g, 16));
  }
  return result;
}

export function isPrivateOrReservedIp(ip: string): boolean {
  const version = net.isIP(ip);
  if (version === 4) {
    const parts = ip.split('.').map(Number);
    const [a = 0, b = 0] = parts;
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT / Tailscale
    if (a >= 224) return true;
    return false;
  }
  if (version === 6) {
    const val = parseIpv6ToBigInt(ip);
    if (val === null) return true;
    if (val === 0n || val === 1n) return true; // :: and ::1
    // IPv4-mapped ::ffff:0:0/96 -> delegate to IPv4 check
    if (val >> 32n === 0xffffn) {
      const v4 = `${Number((val >> 24n) & 0xffn)}.${Number((val >> 16n) & 0xffn)}.${Number((val >> 8n) & 0xffn)}.${Number(val & 0xffn)}`;
      return isPrivateOrReservedIp(v4);
    }
    const top16 = Number((val >> 112n) & 0xffffn);
    if ((top16 & 0xfe00) === 0xfc00) return true; // fc00::/7 ULA
    if ((top16 & 0xffc0) === 0xfe80) return true; // fe80::/10 link-local
    if ((top16 & 0xff00) === 0xff00) return true; // ff00::/8 multicast
    if (val >> 96n === 0x20010db8n) return true; // 2001:db8::/32 documentation
    return false;
  }
  return true;
}

const BLOCKED_INTERNAL_SUFFIXES = ['.local', '.invalid', '.internal', '.localhost', '.home.arpa', '.lan', '.corp', '.localdomain', '.ts.net'];

function loadConfig(projectRoot: string, override?: ThreatIntelConfig): ThreatIntelConfig {
  if (override) return override;
  const fromEnv: ThreatIntelConfig = {
    virustotalApiKey: process.env.VIRUSTOTAL_API_KEY?.trim() || undefined,
    abuseipdbApiKey: process.env.ABUSEIPDB_API_KEY?.trim() || undefined,
  };
  const cfgFile = path.join(projectRoot, '.local', 'ti-config.json');
  if (fs.existsSync(cfgFile)) {
    try {
      const fileCfg = JSON.parse(fs.readFileSync(cfgFile, 'utf8')) as ThreatIntelConfig;
      return {
        virustotalApiKey: fileCfg.virustotalApiKey?.trim() || fromEnv.virustotalApiKey,
        abuseipdbApiKey: fileCfg.abuseipdbApiKey?.trim() || fromEnv.abuseipdbApiKey,
      };
    } catch {
      return fromEnv;
    }
  }
  return fromEnv;
}

export function createThreatIntelService(options: {
  projectRoot: string;
  db: DefenderDatabase;
  fetcher?: typeof fetch;
  configOverride?: ThreatIntelConfig;
}) {
  const { projectRoot, db, fetcher = fetch, configOverride } = options;

  function status() {
    const cfg = loadConfig(projectRoot, configOverride);
    return {
      mode: cfg.virustotalApiKey || cfg.abuseipdbApiKey ? 'opt-in-ready' : 'offline-only',
      virustotalConfigured: Boolean(cfg.virustotalApiKey),
      abuseipdbConfigured: Boolean(cfg.abuseipdbApiKey),
    };
  }

  async function lookup(input: {
    ioc?: string;
    type?: 'sha256' | 'domain' | 'ip';
    confirmed?: boolean;
  }): Promise<ThreatIntelLookupResult> {
    if (input?.confirmed !== true) {
      throw Object.assign(new Error('Confirma explícitamente antes de consultar un indicador externo.'), { status: 400 });
    }
    const type = input.type;
    const rawIoc = (input.ioc ?? '').trim().replaceAll('[.]', '.').toLowerCase();
    if (!type || !['sha256', 'domain', 'ip'].includes(type)) {
      throw Object.assign(new Error('Tipo de IOC inválido (sha256, domain o ip).'), { status: 400 });
    }

    if (type === 'sha256' && !SHA256_RE.test(rawIoc)) {
      throw Object.assign(new Error('El indicador debe ser un hash SHA-256 de 64 caracteres hexadecimales.'), { status: 400 });
    }
    if (type === 'domain') {
      if (!DOMAIN_RE.test(rawIoc) || BLOCKED_INTERNAL_SUFFIXES.some((sfx) => rawIoc.endsWith(sfx))) {
        throw Object.assign(new Error('Dominio inválido o reservado/interno.'), { status: 400 });
      }
    }
    if (type === 'ip') {
      if (!net.isIP(rawIoc) || isPrivateOrReservedIp(rawIoc)) {
        throw Object.assign(new Error('Solo se permiten direcciones IP públicas válidas (IPs privadas/loopback bloqueadas).'), { status: 400 });
      }
    }

    const defangedIoc = type === 'sha256' ? rawIoc : rawIoc.replaceAll('.', '[.]');
    const cacheKey = `${type}:${rawIoc}`;
    const cached = db.getTiCache(cacheKey);
    if (cached) {
      const prev = cached.payload as ThreatIntelLookupResult;
      return { ...prev, cached: true };
    }

    const cfg = loadConfig(projectRoot, configOverride);

    if ((type === 'sha256' || type === 'domain') && !cfg.virustotalApiKey) {
      return {
        ioc: defangedIoc,
        type,
        provider: 'none',
        status: 'not_configured',
        cached: false,
        summary: 'Modo offline: configura virustotalApiKey en .local/ti-config.json para consultar reputación.',
        checkedAt: new Date().toISOString(),
      };
    }

    if (type === 'ip' && !cfg.abuseipdbApiKey) {
      return {
        ioc: defangedIoc,
        type,
        provider: 'none',
        status: 'not_configured',
        cached: false,
        summary: 'Modo offline: configura abuseipdbApiKey en .local/ti-config.json para consultar reputación de IP.',
        checkedAt: new Date().toISOString(),
      };
    }

    try {
      if (type === 'sha256' || type === 'domain') {
        const endpoint =
          type === 'sha256'
            ? `https://www.virustotal.com/api/v3/files/${encodeURIComponent(rawIoc)}`
            : `https://www.virustotal.com/api/v3/domains/${encodeURIComponent(rawIoc)}`;
        const res = await fetcher(endpoint, {
          headers: { 'x-apikey': cfg.virustotalApiKey!, Accept: 'application/json' },
          redirect: 'error',
          signal: AbortSignal.timeout(10_000),
        });
        if (res.status === 404) {
          const notFound: ThreatIntelLookupResult = {
            ioc: defangedIoc,
            type,
            provider: 'virustotal',
            status: 'not_found',
            cached: false,
            summary: 'Indicador sin registros conocidos en VirusTotal (no garantiza inocuidad).',
            checkedAt: new Date().toISOString(),
          };
          db.saveTiCache(cacheKey, 'virustotal', notFound);
          return notFound;
        }
        if (!res.ok) throw new Error(`VirusTotal HTTP ${res.status}`);
        const json = (await res.json()) as {
          data?: { attributes?: { last_analysis_stats?: { malicious?: number; suspicious?: number } } };
        };
        const stats = json.data?.attributes?.last_analysis_stats;
        const maliciousCount = Number(stats?.malicious ?? 0);
        const suspiciousCount = Number(stats?.suspicious ?? 0);
        const result: ThreatIntelLookupResult = {
          ioc: defangedIoc,
          type,
          provider: 'virustotal',
          status: 'ok',
          cached: false,
          maliciousCount,
          suspiciousCount,
          summary: `VirusTotal: ${maliciousCount} maliciosos, ${suspiciousCount} sospechosos.`,
          checkedAt: new Date().toISOString(),
        };
        db.saveTiCache(cacheKey, 'virustotal', result);
        return result;
      }

      // IP -> AbuseIPDB
      const res = await fetcher(
        `https://api.abuseipdb.com/api/v2/check?ipAddress=${encodeURIComponent(rawIoc)}&maxAgeInDays=90`,
        {
          headers: { Key: cfg.abuseipdbApiKey!, Accept: 'application/json' },
          redirect: 'error',
          signal: AbortSignal.timeout(10_000),
        },
      );
      if (!res.ok) throw new Error(`AbuseIPDB HTTP ${res.status}`);
      const json = (await res.json()) as { data?: { abuseConfidenceScore?: number; totalReports?: number } };
      const score = Number(json.data?.abuseConfidenceScore ?? 0);
      const reports = Number(json.data?.totalReports ?? 0);
      const result: ThreatIntelLookupResult = {
        ioc: defangedIoc,
        type,
        provider: 'abuseipdb',
        status: 'ok',
        cached: false,
        abuseConfidenceScore: score,
        summary: `AbuseIPDB: confianza de abuso ${score}% (${reports} reportes en 90d).`,
        checkedAt: new Date().toISOString(),
      };
      db.saveTiCache(cacheKey, 'abuseipdb', result);
      return result;
    } catch {
      return {
        ioc: defangedIoc,
        type,
        provider: type === 'ip' ? 'abuseipdb' : 'virustotal',
        status: 'error',
        cached: false,
        summary: 'No se pudo consultar el proveedor de Threat Intelligence.',
        checkedAt: new Date().toISOString(),
      };
    }
  }

  return { status, lookup };
}
