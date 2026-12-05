import React, { useEffect, useState } from 'react';
import { IconBook, IconCheck, IconDownload, IconSparkles, IconX } from './Icons';

export interface DrawerAlertItem {
  id: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  source: string;
  status: 'open' | 'ack' | 'muted';
  title: string;
  summary: string;
  provenance?: Record<string, unknown>;
  firstSeenAt: string;
  lastSeenAt: string;
  occurrences: number;
}

export interface DrawerPlaybook {
  id: string;
  title: string;
  severityGuidance: string;
  mitreTags: string[];
  whyItMatters: string;
  verificationSteps: string[];
  containmentSteps: string[];
  closureCriteria: string;
  allowlistAllowed: boolean;
}

export interface DrawerAiExplain {
  status: 'ok' | 'disabled' | 'unavailable' | 'timeout';
  model: string | null;
  advisoryOnly: true;
  disclaimer: string;
  plainSummary?: string;
  recommendedSteps?: string[];
}

interface AlertDrawerProps {
  alert: DrawerAlertItem | null;
  playbook: DrawerPlaybook | null;
  aiExplain: DrawerAiExplain | null;
  aiLoading: boolean;
  onClose: () => void;
  onAck: (id: string) => void;
  onMute: (id: string) => void;
  onExport: (id: string, format: 'md' | 'json') => void;
  onRequestAllowlist: (alert: DrawerAlertItem) => void;
  onExplainAi: (alert: DrawerAlertItem) => void;
}

export function AlertDrawer({
  alert,
  playbook,
  aiExplain,
  aiLoading,
  onClose,
  onAck,
  onMute,
  onExport,
  onRequestAllowlist,
  onExplainAi,
}: AlertDrawerProps) {
  const [section, setSection] = useState<'evidence' | 'playbook' | 'ai'>('playbook');

  useEffect(() => {
    if (!alert) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [alert, onClose]);

  if (!alert) return null;

  const provMitre = Array.isArray(alert.provenance?.mitreTags)
    ? (alert.provenance?.mitreTags as string[])
    : playbook?.mitreTags ?? [];

  return (
    <div className="drawer-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="Inspector de alerta">
      <aside className="drawer-panel" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-header">
          <div>
            <div className="alert-meta-row">
              <span
                className={`risk-pill ${
                  alert.severity === 'critical'
                    ? 'risk-crítico'
                    : alert.severity === 'high'
                      ? 'risk-alto'
                      : 'risk-medio'
                }`}
              >
                {alert.severity.toUpperCase()}
              </span>
              <span className="pill">{alert.source}</span>
              <span className="pill">×{alert.occurrences}</span>
              <span className="pill">{alert.status}</span>
            </div>
            <h2 style={{ margin: '6px 0 4px', fontSize: '1.02rem' }}>{alert.title}</h2>
            {provMitre.length > 0 && (
              <div className="alert-meta-row" style={{ marginTop: 4 }}>
                {provMitre.map((t) => (
                  <span key={t} className="mitre-pill">
                    {t}
                  </span>
                ))}
              </div>
            )}
          </div>
          <button type="button" className="btn-secondary" onClick={onClose} aria-label="Cerrar panel">
            <IconX size={16} />
          </button>
        </div>

        <div className="drawer-tabs">
          <button
            type="button"
            className={section === 'playbook' ? 'active' : ''}
            onClick={() => setSection('playbook')}
          >
            <IconBook size={14} /> Playbook Guiado
          </button>
          <button
            type="button"
            className={section === 'evidence' ? 'active' : ''}
            onClick={() => setSection('evidence')}
          >
            Evidencia & Provenance
          </button>
          <button
            type="button"
            className={section === 'ai' ? 'active' : ''}
            onClick={() => {
              setSection('ai');
              if (!aiExplain && !aiLoading) onExplainAi(alert);
            }}
          >
            <IconSparkles size={14} /> IA Local
          </button>
        </div>

        <div className="drawer-body">
          {section === 'playbook' && playbook && (
            <>
              <div className="pre-box">
                <strong>{playbook.title}</strong>
                <div style={{ marginTop: 6 }}>{playbook.severityGuidance}</div>
                <div className="muted" style={{ marginTop: 6 }}>
                  {playbook.whyItMatters}
                </div>
              </div>
              <div>
                <h3>1. Verificación inmediata (solo lectura)</h3>
                <ol className="step-list">
                  {playbook.verificationSteps.map((s, i) => (
                    <li key={i} className="mono">
                      {s}
                    </li>
                  ))}
                </ol>
              </div>
              <div>
                <h3>2. Contención segura</h3>
                <ol className="step-list">
                  {playbook.containmentSteps.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ol>
              </div>
              <p className="muted">
                <strong>Criterio de cierre:</strong> {playbook.closureCriteria}
              </p>
            </>
          )}

          {section === 'evidence' && (
            <>
              <div>
                <h3>Resumen observado</h3>
                <div className="pre-box mono">{alert.summary}</div>
              </div>
              <div className="muted">
                Primera vez: {alert.firstSeenAt} · Última vez: {alert.lastSeenAt}
              </div>
              {alert.provenance && (
                <div>
                  <h3>Metadatos (Provenance)</h3>
                  <pre className="pre-box mono">{JSON.stringify(alert.provenance, null, 2)}</pre>
                </div>
              )}
            </>
          )}

          {section === 'ai' && (
            <>
              <div className="card-head" style={{ marginBottom: 4 }}>
                <h3>Capa 3 · Explicador IA Local (Opt-In)</h3>
                <button type="button" className="btn-secondary" disabled={aiLoading} onClick={() => onExplainAi(alert)}>
                  <IconSparkles size={14} /> {aiLoading ? 'Consultando…' : 'Generar explicación'}
                </button>
              </div>
              {aiExplain ? (
                <div className="pre-box">
                  <strong>Estado: {aiExplain.status}</strong> {aiExplain.model ? `(${aiExplain.model})` : ''}
                  <div style={{ marginTop: 8 }}>{aiExplain.plainSummary}</div>
                  {aiExplain.recommendedSteps && aiExplain.recommendedSteps.length > 0 && (
                    <ul className="step-list">
                      {aiExplain.recommendedSteps.map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  )}
                  <div className="muted" style={{ marginTop: 10 }}>
                    {aiExplain.disclaimer}
                  </div>
                </div>
              ) : (
                <p className="muted">Pulsa «Generar explicación» para resumir esta alerta usando Ollama local en 127.0.0.1.</p>
              )}
            </>
          )}
        </div>

        <div className="drawer-footer">
          {alert.status === 'open' && (
            <>
              <button type="button" className="btn-primary" onClick={() => onAck(alert.id)}>
                <IconCheck size={14} /> Reconocer (Ack)
              </button>
              <button type="button" className="btn-secondary" onClick={() => onMute(alert.id)}>
                Silenciar
              </button>
            </>
          )}
          <button type="button" className="btn-secondary" onClick={() => onExport(alert.id, 'md')}>
            <IconDownload size={14} /> .md
          </button>
          <button type="button" className="btn-secondary" onClick={() => onExport(alert.id, 'json')}>
            <IconDownload size={14} /> .json
          </button>
          {playbook?.allowlistAllowed !== false && alert.source !== 'defender_health' && alert.source !== 'killchain' && (
            <button type="button" className="btn-secondary" onClick={() => onRequestAllowlist(alert)}>
              Crear Allowlist
            </button>
          )}
        </div>
      </aside>
    </div>
  );
}
