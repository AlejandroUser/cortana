import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';
import type {
  BaselineRecord,
  BaselineSnapshot,
  DriftFinding,
  DriftReport,
  DriftSeverity,
  FirewallProfile,
  InstalledSoftwareItem,
  ListeningPortEntry,
  PersistenceEntry,
  SectionAvailability,
} from '../contracts/types.js';

const SYSTEM_RPC_PROCESSES = new Set(['svchost', 'services', 'lsass', 'wininit', 'system']);

const SEVERITY_RANK: Record<DriftSeverity, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  info: 3,
};

export function canonicalJson(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => (item === undefined ? 'null' : canonicalJson(item))).join(',')}]`;
  }
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj).sort();
  const parts: string[] = [];
  for (const key of keys) {
    const val = obj[key];
    if (val === undefined) continue;
    parts.push(`${JSON.stringify(key)}:${canonicalJson(val)}`);
  }
  return `{${parts.join(',')}}`;
}

export function hashSnapshot(snapshot: BaselineSnapshot): string {
  return createHash('sha256').update(canonicalJson(snapshot), 'utf8').digest('hex');
}

function deriveSecurityControlsStatus(snapshot: BaselineSnapshot): SectionAvailability {
  const sc = snapshot.securityControls;
  const hasService = sc.defenderService !== null && sc.defenderService !== undefined;
  const hasRealtime = sc.defenderRealtime !== null && sc.defenderRealtime !== undefined;
  const hasFirewall = Array.isArray(sc.firewall) && sc.firewall.length > 0;
  if (!hasService && !hasRealtime && !hasFirewall) return 'unknown';
  if (!hasService || !hasRealtime || !hasFirewall) return 'partial';
  return 'ok';
}

export function deriveSectionsStatus(snapshot: BaselineSnapshot): BaselineRecord['sectionsStatus'] {
  return {
    software: snapshot.posture.sectionsStatus?.software ?? 'ok',
    persistence: snapshot.posture.sectionsStatus?.persistence ?? 'ok',
    ports: snapshot.posture.sectionsStatus?.ports ?? 'ok',
    securityControls: deriveSecurityControlsStatus(snapshot),
  };
}

export function createBaselineRecord(snapshot: BaselineSnapshot, label?: string): BaselineRecord {
  const cleanLabel = (label ?? '').replace(/[\r\n\t]+/g, ' ').trim().slice(0, 80) || 'Línea base aprobada';
  return {
    id: randomUUID(),
    label: cleanLabel,
    isActive: true,
    createdAt: new Date().toISOString(),
    createdBy: 'local',
    snapshotSha256: hashSnapshot(snapshot),
    sectionsStatus: deriveSectionsStatus(snapshot),
    snapshot,
  };
}

function combineStatus(a: SectionAvailability, b: SectionAvailability): SectionAvailability {
  if (a === 'unknown' || b === 'unknown') return 'unknown';
  if (a === 'partial' || b === 'partial') return 'partial';
  return 'ok';
}

function verifyBaselineIntegrity(baseline: BaselineRecord): boolean {
  const expected = hashSnapshot(baseline.snapshot);
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(baseline.snapshotSha256 ?? '', 'utf8');
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

function normAddr(addr: string): string {
  return (addr ?? '').trim().toLowerCase();
}

function normProc(name: string): string {
  return (name ?? 'unknown').trim().toLowerCase();
}

function isLoopbackAddress(addr: string): boolean {
  const a = normAddr(addr);
  return a === '127.0.0.1' || a === '::1' || a.startsWith('127.');
}

function isExposedEntry(entry: ListeningPortEntry): boolean {
  const a = normAddr(entry.localAddress);
  return entry.exposed === true || a === '0.0.0.0' || a === '::' || a === '*';
}

function isEphemeralPort(port: number): boolean {
  return port >= 49152 && port <= 65535;
}

function isSystemRpcEphemeral(entry: ListeningPortEntry): boolean {
  return isEphemeralPort(entry.localPort) && SYSTEM_RPC_PROCESSES.has(normProc(entry.processName));
}

function isLoopbackEphemeral(entry: ListeningPortEntry): boolean {
  return isLoopbackAddress(entry.localAddress) && isEphemeralPort(entry.localPort);
}

function portSummaryItem(entry: ListeningPortEntry) {
  return {
    localAddress: entry.localAddress,
    localPort: entry.localPort,
    processName: entry.processName,
    exposed: isExposedEntry(entry),
  };
}

function diffPorts(
  basePorts: ListeningPortEntry[],
  currPorts: ListeningPortEntry[],
  status: SectionAvailability,
  findings: DriftFinding[],
): void {
  const baseMap = new Map<string, ListeningPortEntry>();
  for (const p of [...basePorts].sort((a, b) => normProc(a.processName).localeCompare(normProc(b.processName)))) {
    const key = `${normAddr(p.localAddress)}|${p.localPort}`;
    if (!baseMap.has(key)) baseMap.set(key, p);
  }

  const currMap = new Map<string, ListeningPortEntry>();
  for (const p of [...currPorts].sort((a, b) => normProc(a.processName).localeCompare(normProc(b.processName)))) {
    const key = `${normAddr(p.localAddress)}|${p.localPort}`;
    if (!currMap.has(key)) currMap.set(key, p);
  }

  const onlyBase: Array<{ key: string; entry: ListeningPortEntry }> = [];
  const onlyCurr: Array<{ key: string; entry: ListeningPortEntry }> = [];

  for (const [key, baseEntry] of baseMap) {
    const currEntry = currMap.get(key);
    if (!currEntry) {
      onlyBase.push({ key, entry: baseEntry });
      continue;
    }
    if (normProc(baseEntry.processName) !== normProc(currEntry.processName)) {
      const severity: DriftSeverity = isExposedEntry(currEntry)
        ? isSystemRpcEphemeral(currEntry)
          ? 'info'
          : 'high'
        : isLoopbackEphemeral(currEntry)
          ? 'info'
          : 'medium';
      findings.push({
        section: 'ports',
        kind: 'changed',
        severity,
        key,
        summary: `Proceso cambiado en puerto ${currEntry.localAddress}:${currEntry.localPort} (${baseEntry.processName} -> ${currEntry.processName})`,
        before: portSummaryItem(baseEntry),
        after: portSummaryItem(currEntry),
      });
    }
  }

  for (const [key, currEntry] of currMap) {
    if (!baseMap.has(key)) {
      onlyCurr.push({ key, entry: currEntry });
    }
  }

  // Second pass by localPort to detect loopback <-> exposed transitions as changed
  const consumedBase = new Set<string>();
  const consumedCurr = new Set<string>();

  for (const c of onlyCurr) {
    const cExposed = isExposedEntry(c.entry);
    const cLoopback = isLoopbackAddress(c.entry.localAddress);
    if (!cExposed && !cLoopback) continue;

    const match = onlyBase.find(
      (b) =>
        !consumedBase.has(b.key) &&
        b.entry.localPort === c.entry.localPort &&
        ((cExposed && isLoopbackAddress(b.entry.localAddress)) || (cLoopback && isExposedEntry(b.entry))),
    );
    if (!match) continue;

    consumedBase.add(match.key);
    consumedCurr.add(c.key);

    if (cExposed && isLoopbackAddress(match.entry.localAddress)) {
      findings.push({
        section: 'ports',
        kind: 'changed',
        severity: isSystemRpcEphemeral(c.entry) ? 'info' : 'critical',
        key: `port:${c.entry.localPort}`,
        summary: `Puerto ${c.entry.localPort} escaló de loopback (${match.entry.localAddress}) a expuesto (${c.entry.localAddress}) [${c.entry.processName}]`,
        before: portSummaryItem(match.entry),
        after: portSummaryItem(c.entry),
      });
    } else {
      findings.push({
        section: 'ports',
        kind: 'changed',
        severity: 'info',
        key: `port:${c.entry.localPort}`,
        summary: `Puerto ${c.entry.localPort} pasó de expuesto (${match.entry.localAddress}) a loopback (${c.entry.localAddress}) [${c.entry.processName}]`,
        before: portSummaryItem(match.entry),
        after: portSummaryItem(c.entry),
      });
    }
  }

  for (const c of onlyCurr) {
    if (consumedCurr.has(c.key)) continue;
    const e = c.entry;
    let severity: DriftSeverity;
    if (isSystemRpcEphemeral(e) || isLoopbackEphemeral(e)) {
      severity = 'info';
    } else if (isExposedEntry(e)) {
      severity = 'critical';
    } else if (!isLoopbackAddress(e.localAddress)) {
      severity = 'high';
    } else {
      severity = 'medium';
    }
    findings.push({
      section: 'ports',
      kind: 'added',
      severity,
      key: c.key,
      summary: `Nuevo puerto TCP en escucha ${e.localAddress}:${e.localPort} (${e.processName})`,
      after: portSummaryItem(e),
    });
  }

  if (status === 'ok') {
    for (const b of onlyBase) {
      if (consumedBase.has(b.key)) continue;
      const e = b.entry;
      findings.push({
        section: 'ports',
        kind: 'removed',
        severity: 'info',
        key: b.key,
        summary: `Puerto TCP ya no está en escucha ${e.localAddress}:${e.localPort} (${e.processName})`,
        before: portSummaryItem(e),
      });
    }
  }
}

function diffPersistence(
  baseItems: PersistenceEntry[],
  currItems: PersistenceEntry[],
  status: SectionAvailability,
  findings: DriftFinding[],
): void {
  const baseMap = new Map<string, PersistenceEntry>();
  for (const item of baseItems) {
    baseMap.set(`${item.source}|${item.name.trim().toLowerCase()}`, item);
  }
  const currMap = new Map<string, PersistenceEntry>();
  for (const item of currItems) {
    currMap.set(`${item.source}|${item.name.trim().toLowerCase()}`, item);
  }

  for (const [key, curr] of currMap) {
    const base = baseMap.get(key);
    const severity: DriftSeverity = curr.source === 'ScheduledTask' ? 'high' : 'critical';
    if (!base) {
      findings.push({
        section: 'persistence',
        kind: 'added',
        severity,
        key,
        summary: `Nueva entrada de persistencia [${curr.source}] ${curr.name}`,
        after: curr,
      });
    } else if (base.target.trim() !== curr.target.trim()) {
      findings.push({
        section: 'persistence',
        kind: 'changed',
        severity,
        key,
        summary: `Persistencia modificada [${curr.source}] ${curr.name}`,
        before: base,
        after: curr,
      });
    }
  }

  if (status === 'ok') {
    for (const [key, base] of baseMap) {
      if (!currMap.has(key)) {
        findings.push({
          section: 'persistence',
          kind: 'removed',
          severity: 'info',
          key,
          summary: `Entrada de persistencia eliminada [${base.source}] ${base.name}`,
          before: base,
        });
      }
    }
  }
}

function diffSoftware(
  baseItems: InstalledSoftwareItem[],
  currItems: InstalledSoftwareItem[],
  status: SectionAvailability,
  findings: DriftFinding[],
): void {
  const baseMap = new Map<string, InstalledSoftwareItem>();
  for (const item of baseItems) {
    baseMap.set(`${item.name.trim().toLowerCase()}|${(item.publisher ?? '').trim().toLowerCase()}`, item);
  }
  const currMap = new Map<string, InstalledSoftwareItem>();
  for (const item of currItems) {
    currMap.set(`${item.name.trim().toLowerCase()}|${(item.publisher ?? '').trim().toLowerCase()}`, item);
  }

  for (const [key, curr] of currMap) {
    const base = baseMap.get(key);
    if (!base) {
      findings.push({
        section: 'software',
        kind: 'added',
        severity: 'medium',
        key,
        summary: `Software instalado: ${curr.name}${curr.version ? ` (${curr.version})` : ''}`,
        after: curr,
      });
    } else if ((base.version ?? '').trim() !== (curr.version ?? '').trim()) {
      findings.push({
        section: 'software',
        kind: 'changed',
        severity: 'medium',
        key,
        summary: `Versión cambiada: ${curr.name} (${base.version ?? 'unknown'} -> ${curr.version ?? 'unknown'})`,
        before: base,
        after: curr,
      });
    }
  }

  if (status === 'ok') {
    for (const [key, base] of baseMap) {
      if (!currMap.has(key)) {
        findings.push({
          section: 'software',
          kind: 'removed',
          severity: 'info',
          key,
          summary: `Software desinstalado: ${base.name}`,
          before: base,
        });
      }
    }
  }
}

function isFirewallEnabled(val: string | null | undefined): boolean | null {
  if (!val) return null;
  const v = val.trim().toLowerCase();
  if (v === 'true' || v === '1' || v === 'on') return true;
  if (v === 'false' || v === '0' || v === 'off') return false;
  return null;
}

function diffBooleanControl(
  key: string,
  label: string,
  before: boolean | null,
  after: boolean | null,
  findings: DriftFinding[],
): void {
  if (before === after) return;
  let severity: DriftSeverity = 'info';
  if (before === true && after === false) {
    severity = 'critical';
  } else if ((before === true && after === null) || (before === null && after === false)) {
    severity = 'high';
  }
  findings.push({
    section: 'securityControls',
    kind: 'changed',
    severity,
    key,
    summary: `${label} cambió de ${String(before ?? 'unknown')} a ${String(after ?? 'unknown')}`,
    before,
    after,
  });
}

function diffSecurityControls(
  base: BaselineSnapshot['securityControls'],
  curr: BaselineSnapshot['securityControls'],
  status: SectionAvailability,
  findings: DriftFinding[],
): void {
  diffBooleanControl('defender.service', 'Servicio Microsoft Defender', base.defenderService, curr.defenderService, findings);
  diffBooleanControl(
    'defender.realtime',
    'Protección en tiempo real Defender',
    base.defenderRealtime,
    curr.defenderRealtime,
    findings,
  );

  const baseFw = new Map<string, FirewallProfile>();
  for (const p of base.firewall ?? []) {
    baseFw.set(p.name.trim().toLowerCase(), p);
  }
  const currFw = new Map<string, FirewallProfile>();
  for (const p of curr.firewall ?? []) {
    currFw.set(p.name.trim().toLowerCase(), p);
  }

  for (const [key, currProf] of currFw) {
    const baseProf = baseFw.get(key);
    const currBool = isFirewallEnabled(currProf.enabled);
    if (!baseProf) {
      findings.push({
        section: 'securityControls',
        kind: 'added',
        severity: currBool === false ? 'critical' : 'info',
        key: `firewall.${key}`,
        summary: `Nuevo perfil de Firewall detectado: ${currProf.name} (${currProf.enabled})`,
        after: currProf,
      });
    } else if (baseProf.enabled.trim().toLowerCase() !== currProf.enabled.trim().toLowerCase()) {
      const baseBool = isFirewallEnabled(baseProf.enabled);
      let severity: DriftSeverity = 'info';
      if (baseBool === true && currBool === false) {
        severity = 'critical';
      } else if ((baseBool === true && currBool === null) || (baseBool === null && currBool === false)) {
        severity = 'high';
      }
      findings.push({
        section: 'securityControls',
        kind: 'changed',
        severity,
        key: `firewall.${key}`,
        summary: `Firewall perfil ${currProf.name} cambió de ${baseProf.enabled} a ${currProf.enabled}`,
        before: baseProf,
        after: currProf,
      });
    }
  }

  if (status === 'ok') {
    for (const [key, baseProf] of baseFw) {
      if (!currFw.has(key)) {
        findings.push({
          section: 'securityControls',
          kind: 'removed',
          severity: isFirewallEnabled(baseProf.enabled) === true ? 'high' : 'info',
          key: `firewall.${key}`,
          summary: `Perfil de Firewall ausente en la consulta actual: ${baseProf.name}`,
          before: baseProf,
        });
      }
    }
  }
}

export function computeDrift(baseline: BaselineRecord | null, currentSnapshot: BaselineSnapshot): DriftReport {
  const checkedAt = currentSnapshot.capturedAt || new Date().toISOString();
  const currentStatus = deriveSectionsStatus(currentSnapshot);
  const warnings: string[] = [...(currentSnapshot.posture.warnings ?? [])];

  if (!baseline) {
    return {
      checkedAt,
      hasBaseline: false,
      baselineId: null,
      baselineLabel: null,
      baselineCreatedAt: null,
      integrity: 'none',
      driftSha256: null,
      counts: { critical: 0, high: 0, medium: 0, info: 0 },
      sectionsStatus: currentStatus,
      warnings,
      findings: [],
    };
  }

  if (!verifyBaselineIntegrity(baseline)) {
    warnings.push('Integridad comprometida: el SHA-256 de la línea base activa no coincide con su snapshot almacenado.');
    return {
      checkedAt,
      hasBaseline: true,
      baselineId: baseline.id,
      baselineLabel: baseline.label,
      baselineCreatedAt: baseline.createdAt,
      integrity: 'tampered',
      driftSha256: null,
      counts: { critical: 0, high: 0, medium: 0, info: 0 },
      sectionsStatus: currentStatus,
      warnings,
      findings: [],
    };
  }

  const sectionsStatus: DriftReport['sectionsStatus'] = {
    software: combineStatus(baseline.sectionsStatus.software, currentStatus.software),
    persistence: combineStatus(baseline.sectionsStatus.persistence, currentStatus.persistence),
    ports: combineStatus(baseline.sectionsStatus.ports, currentStatus.ports),
    securityControls: combineStatus(baseline.sectionsStatus.securityControls, currentStatus.securityControls),
  };

  const findings: DriftFinding[] = [];

  if (sectionsStatus.ports === 'unknown') {
    warnings.push('Sección ports en estado unknown; diff omitido para evitar falsos positivos/negativos.');
  } else {
    if (sectionsStatus.ports === 'partial') {
      warnings.push('Sección ports con cobertura parcial; eliminaciones (removed) suprimidas.');
    }
    diffPorts(baseline.snapshot.posture.listeningPorts, currentSnapshot.posture.listeningPorts, sectionsStatus.ports, findings);
  }

  if (sectionsStatus.persistence === 'unknown') {
    warnings.push('Sección persistence en estado unknown; diff omitido para evitar falsos positivos/negativos.');
  } else {
    if (sectionsStatus.persistence === 'partial') {
      warnings.push('Sección persistence con cobertura parcial; eliminaciones (removed) suprimidas.');
    }
    diffPersistence(baseline.snapshot.posture.persistence, currentSnapshot.posture.persistence, sectionsStatus.persistence, findings);
  }

  if (sectionsStatus.software === 'unknown') {
    warnings.push('Sección software en estado unknown; diff omitido para evitar falsos positivos/negativos.');
  } else {
    if (sectionsStatus.software === 'partial') {
      warnings.push('Sección software con cobertura parcial; eliminaciones (removed) suprimidas.');
    }
    diffSoftware(baseline.snapshot.posture.software, currentSnapshot.posture.software, sectionsStatus.software, findings);
  }

  if (sectionsStatus.securityControls === 'unknown') {
    warnings.push('Sección securityControls en estado unknown; diff omitido para evitar falsos positivos/negativos.');
  } else {
    if (sectionsStatus.securityControls === 'partial') {
      warnings.push('Sección securityControls con cobertura parcial; eliminaciones (removed) suprimidas.');
    }
    diffSecurityControls(
      baseline.snapshot.securityControls,
      currentSnapshot.securityControls,
      sectionsStatus.securityControls,
      findings,
    );
  }

  findings.sort((a, b) => {
    const sevDiff = SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity];
    if (sevDiff !== 0) return sevDiff;
    const secDiff = a.section.localeCompare(b.section);
    if (secDiff !== 0) return secDiff;
    const kindDiff = a.kind.localeCompare(b.kind);
    if (kindDiff !== 0) return kindDiff;
    return a.key.localeCompare(b.key);
  });

  const counts = { critical: 0, high: 0, medium: 0, info: 0 };
  for (const f of findings) {
    counts[f.severity]++;
  }

  const driftSha256 =
    findings.length > 0 ? createHash('sha256').update(canonicalJson(findings), 'utf8').digest('hex') : null;

  return {
    checkedAt,
    hasBaseline: true,
    baselineId: baseline.id,
    baselineLabel: baseline.label,
    baselineCreatedAt: baseline.createdAt,
    integrity: 'ok',
    driftSha256,
    counts,
    sectionsStatus,
    warnings,
    findings,
  };
}
