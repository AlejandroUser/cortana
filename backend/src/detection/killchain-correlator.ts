import type { AlertRecord, KillChainMatch, KillChainStage } from '../contracts/types.js';

const PERSISTENCE_RULE_IDS = new Set<string>([
  '7a4c1e10-9a11-4f4e-9b11-105300500003', // Scheduled Task 106
  '7a4c1e10-9a11-4f4e-9b11-154700100006', // Registry Run 4104
  '7a4c1e10-9a11-4f4e-9b11-154600300007', // WMI Event Subscription 4104
]);

const EVASION_RULE_IDS = new Set<string>([
  '7a4c1e10-9a11-4f4e-9b11-156200100002', // Defender 5001
  '7a4c1e10-9a11-4f4e-9b11-156200100005', // Defender 5007 sensitive
  '7a4c1e10-9a11-4f4e-9b11-107000100004', // Event Log cleared 104/1102
  'anti_forensics_log_reset',
  'event_log_cleared_or_reset',
]);

export function classifyAlertStage(alert: AlertRecord): KillChainStage | null {
  if (alert.source === 'killchain') return null;
  if (alert.source === 'downloads_yara') return 'initial_access';
  if (alert.source === 'defender_health') return 'defense_evasion';

  const prov = alert.provenance ?? {};
  const ruleId = typeof prov.ruleId === 'string' ? prov.ruleId.trim().toLowerCase() : '';
  const kind = typeof prov.kind === 'string' ? prov.kind.trim().toLowerCase() : '';
  const section = typeof prov.section === 'string' ? prov.section.trim().toLowerCase() : '';

  if (alert.source === 'drift') {
    if (kind === 'baseline_tampered') return 'defense_evasion';
    if (section === 'persistence' || section === 'ports') return 'persistence';
    if (section === 'securitycontrols') return 'defense_evasion';
    return null;
  }

  if (alert.source === 'sigma_events') {
    if (EVASION_RULE_IDS.has(ruleId) || EVASION_RULE_IDS.has(kind)) return 'defense_evasion';
    if (PERSISTENCE_RULE_IDS.has(ruleId)) return 'persistence';
    if (ruleId === '7a4c1e10-9a11-4f4e-9b11-105900100001' || ruleId === '7a4c1e10-9a11-4f4e-9b11-005100100008') {
      return 'execution';
    }
  }

  if (alert.source === 'process_lolbins') {
    return ruleId === 'lolbin-masquerade-original-filename' ? 'defense_evasion' : 'execution';
  }

  return null;
}

export interface CorrelateOptions {
  windowMinutes?: number;
  nowMs?: number;
}

/**
 * Deterministic multi-stage behavioral Kill-Chain correlator (Layer 2.5).
 * Requires >= 2 distinct behavioral stages within the sliding time window
 * to defeat AI-polymorphic attacks while preserving 0% false positives.
 */
export function correlateKillChain(alerts: AlertRecord[], options: CorrelateOptions = {}): KillChainMatch[] {
  const windowMinutes = Math.max(1, Math.min(options.windowMinutes ?? 15, 120));
  const nowMs = options.nowMs ?? Date.now();
  const cutoffMs = nowMs - windowMinutes * 60_000;

  const byStage = new Map<KillChainStage, AlertRecord[]>();
  for (const al of alerts) {
    if (al.status !== 'open') continue;
    const seenMs = Date.parse(al.lastSeenAt);
    if (!Number.isFinite(seenMs) || seenMs < cutoffMs) continue;
    const stage = classifyAlertStage(al);
    if (!stage) continue;
    const list = byStage.get(stage) ?? [];
    list.push(al);
    byStage.set(stage, list);
  }

  const matches: KillChainMatch[] = [];
  const init = byStage.get('initial_access') ?? [];
  const exec = byStage.get('execution') ?? [];
  const pers = byStage.get('persistence') ?? [];
  const evas = byStage.get('defense_evasion') ?? [];

  // KC-1: Initial Access (Downloads YARA-X) + Execution (+ optional Persistence)
  if (init.length > 0 && exec.length > 0) {
    const involved = [...init, ...exec, ...pers];
    const stages: KillChainStage[] = pers.length > 0
      ? ['initial_access', 'execution', 'persistence']
      : ['initial_access', 'execution'];
    matches.push({
      ruleId: 'kc-drop-exec-persist',
      title:
        pers.length > 0
          ? 'Kill-Chain Activa: Descarga sospechosa → Ejecución → Persistencia'
          : 'Kill-Chain Activa: Descarga sospechosa seguida de ejecución PowerShell',
      severity: 'critical',
      stages,
      mitreTags:
        pers.length > 0
          ? ['attack.initial_access', 'attack.execution', 'attack.persistence']
          : ['attack.initial_access', 'attack.execution'],
      correlatedAlertIds: involved.map((a) => a.id).sort(),
      summary: `Correlación en ventana de ${windowMinutes} min (${stages.join(' -> ')}): ${involved
        .map((a) => `[${a.source}] ${a.title}`)
        .slice(0, 4)
        .join(' | ')}`,
      windowMinutes,
    });
  }

  // KC-2: Execution (PowerShell 4104) + Persistence (Run/Task/WMI/Drift) without Downloads trigger
  if (init.length === 0 && exec.length > 0 && pers.length > 0) {
    const involved = [...exec, ...pers];
    matches.push({
      ruleId: 'kc-exec-persist',
      title: 'Kill-Chain Activa: Ejecución PowerShell correlacionada con nueva persistencia',
      severity: 'critical',
      stages: ['execution', 'persistence'],
      mitreTags: ['attack.execution', 'attack.persistence'],
      correlatedAlertIds: involved.map((a) => a.id).sort(),
      summary: `Correlación en ventana de ${windowMinutes} min (execution -> persistence): ${involved
        .map((a) => `[${a.source}] ${a.title}`)
        .slice(0, 4)
        .join(' | ')}`,
      windowMinutes,
    });
  }

  // KC-3: Defense Evasion combined with any other active stage
  const otherWithEvasion = [...init, ...exec, ...pers];
  if (evas.length > 0 && otherWithEvasion.length > 0) {
    const involved = [...evas, ...otherWithEvasion];
    const stageSet = new Set<KillChainStage>(['defense_evasion']);
    if (init.length > 0) stageSet.add('initial_access');
    if (exec.length > 0) stageSet.add('execution');
    if (pers.length > 0) stageSet.add('persistence');
    const stages = [...stageSet];
    matches.push({
      ruleId: 'kc-defense-evasion-combo',
      title: 'Kill-Chain Crítica: Evasión de defensas combinada con actividad sospechosa',
      severity: 'critical',
      stages,
      mitreTags: ['attack.defense_evasion', ...stages.filter((s) => s !== 'defense_evasion').map((s) => `attack.${s}`)],
      correlatedAlertIds: involved.map((a) => a.id).sort(),
      summary: `Correlación en ventana de ${windowMinutes} min (${stages.join(' + ')}): ${involved
        .map((a) => `[${a.source}] ${a.title}`)
        .slice(0, 4)
        .join(' | ')}`,
      windowMinutes,
    });
  }

  return matches;
}
