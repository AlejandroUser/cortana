import type { AlertRecord, BaselineRecord, ForensicIncidentBundle } from '../contracts/types.js';
import { resolvePlaybookForAlert } from './playbooks.js';

function defangText(input: string): string {
  return input
    .replace(/https?:\/\//gi, (m) => m.toLowerCase().replace('http', 'hxxp'))
    .replace(/\b(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\b/g, '$1[.]$2[.]$3[.]$4')
    .replace(/\b([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)\.([a-z]{2,12})\b/gi, '$1[.]$2');
}

function defangValue(val: unknown): unknown {
  if (typeof val === 'string') return defangText(val);
  if (Array.isArray(val)) return val.map(defangValue);
  if (val && typeof val === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      out[k] = defangValue(v);
    }
    return out;
  }
  return val;
}

function sanitizeMdCell(input: string): string {
  return defangText(input)
    .replace(/[\r\n]+/g, ' ')
    .replace(/[`*_\[\]()<>#|]/g, (ch) => `\\${ch}`)
    .slice(0, 500);
}

export function buildForensicBundle(params: {
  alert: AlertRecord;
  counts: { open: number; openHigh: number };
  activeBaseline: BaselineRecord | null;
}): ForensicIncidentBundle {
  const safeAlert: AlertRecord = {
    ...params.alert,
    title: defangText(params.alert.title),
    summary: defangText(params.alert.summary),
    provenance: defangValue(params.alert.provenance) as Record<string, unknown>,
  };
  const rawPlaybook = resolvePlaybookForAlert(safeAlert);
  const playbook = {
    ...rawPlaybook,
    verificationSteps: rawPlaybook.verificationSteps.map((s) => defangText(s)),
    containmentSteps: rawPlaybook.containmentSteps.map((s) => defangText(s)),
  };
  return {
    schemaVersion: '2.1',
    exportedAt: new Date().toISOString(),
    application: 'cortana-defender',
    alert: safeAlert,
    playbook,
    hostSummary: {
      openAlerts: params.counts.open,
      openHighAlerts: params.counts.openHigh,
      activeBaselineId: params.activeBaseline?.id ?? null,
      activeBaselineAt: params.activeBaseline?.createdAt ?? null,
    },
  };
}

export function renderForensicMarkdown(bundle: ForensicIncidentBundle): string {
  const { alert, playbook, hostSummary } = bundle;
  const lines: string[] = [
    `# Paquete Forense de Incidente · Cortana Defender`,
    ``,
    `- **Exportado:** ${bundle.exportedAt}`,
    `- **ID de Alerta:** \`${alert.id}\``,
    `- **Severidad:** \`${alert.severity.toUpperCase()}\``,
    `- **Origen:** \`${alert.source}\``,
    `- **Estado:** \`${alert.status}\``,
    `- **Primera vez vista:** ${alert.firstSeenAt}`,
    `- **Última vez vista:** ${alert.lastSeenAt} (${alert.occurrences} ocurrencias)`,
    `- **MITRE ATT&CK:** ${playbook.mitreTags.length ? playbook.mitreTags.map((t) => `\`${t}\``).join(', ') : 'N/A'}`,
    ``,
    `## Resumen del Hallazgo (Defanged)`,
    ``,
    `**${sanitizeMdCell(alert.title)}**`,
    ``,
    `> ${sanitizeMdCell(alert.summary)}`,
    ``,
    `## Playbook Guiado: ${sanitizeMdCell(playbook.title)}`,
    ``,
    `- **Guía de severidad:** ${sanitizeMdCell(playbook.severityGuidance)}`,
    `- **Por qué importa:** ${sanitizeMdCell(playbook.whyItMatters)}`,
    ``,
    `### Pasos de Verificación (Solo Lectura)`,
    ...playbook.verificationSteps.map((s, i) => `${i + 1}. ${sanitizeMdCell(s)}`),
    ``,
    `### Acciones de Contención Segura`,
    ...playbook.containmentSteps.map((s, i) => `${i + 1}. ${sanitizeMdCell(s)}`),
    ``,
    `- **Criterio de cierre:** ${sanitizeMdCell(playbook.closureCriteria)}`,
    `- **Allowlist permitida:** ${playbook.allowlistAllowed ? 'Sí (con motivo y confirmación)' : 'No (alerta inviolable)'}`,
    ``,
    `## Contexto del Host`,
    ``,
    `- **Alertas abiertas:** ${hostSummary.openAlerts} (High/Critical: ${hostSummary.openHighAlerts})`,
    `- **Línea base activa:** ${hostSummary.activeBaselineId ?? 'Sin línea base'} (${hostSummary.activeBaselineAt ?? 'n/a'})`,
    ``,
    `## Provenance (JSON Defanged)`,
    ``,
    '~~~~json',
    defangText(JSON.stringify(alert.provenance, null, 2)).replace(/~{3,}/g, '~~'),
    '~~~~',
    ``,
  ];
  return lines.join('\n');
}
