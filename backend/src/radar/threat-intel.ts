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
    const lower = ip.toLowerCase();
    return (
      lower === '::1' ||
      lower === '::' ||
      lower.startsWith('fc') ||
      lower.startsWith('fd') ||
      lower.startsWith('fe80:') ||
      lower.startsWith('::ffff:127.') ||
      lower.startsWith('::ffff:10.') ||
      lower.startsWith('::ffff:192.168.')
    );
  }
  return true;
}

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
      if (!DOMAIN_RE.test(rawIoc) || rawIoc.endsWith('.local') || rawIoc.endsWith('.invalid') || rawIoc.endsWith('.internal')) {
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
