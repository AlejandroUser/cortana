import { useCallback, useEffect, useState } from 'react';
import { apiGet, apiPost } from './api';

type Tab = 'posture' | 'mail' | 'radar' | 'detection';

interface DefenderStatus {
  checkedAt: string;
  defender: { service: boolean | null; realtime: boolean | null; signaturesAt: string | null } | null;
  firewall: Array<{ name: string; enabled: string }> | null;
  detections: number | null;
  threatEvents: Array<{ record: number; event: number; at: string; state: string; action?: string | null }> | null;
  physical: {
    encryption: string | null;
    tpm: { present: boolean | null; ready: boolean | null } | null;
    secureBoot: boolean | null;
  };
  windows: { release: string | null; build: string | null; revision: number | null } | null;
}

interface EndpointPosture {
  checkedAt: string;
  softwareCount: number;
  persistence: Array<{ source: string; name: string; target: string }>;
}

interface MailResult {
  sha256: string;
  score: number;
  riskLevel: string;
  verdict: string;
  repeated: boolean;
  headers: {
    fromDomain: string | null;
    replyToDomain: string | null;
    subject: string | null;
    authSummary: { spf: string | null; dkim: string | null; dmarc: string | null };
    receivedHops: number;
  };
  findings: Array<{ id: string; label: string; weight: number; evidence?: string }>;
  defangedUrls: string[];
  attachments: Array<{ filename: string; contentType: string; size: number; sha256: string; suspicious: boolean }>;
  analyzedAt: string;
}

interface RadarSource {
  name: string;
  checked: number | null;
  state: string;
  items: Array<{ id: string; title: string; date: string | null; url: string; action: string; matchedSoftware?: string[] }>;
}

interface DetectionJob {
  id: string;
  engine: string;
  status: string;
  createdAt: string;
  finishedAt: string | null;
  summary: Record<string, unknown> | null;
  error: string | null;
}

interface AuditEntry {
  id: number;
  at: string;
  actor: string;
  action: string;
  status: string;
  detail: string;
}

const fmtBool = (v: boolean | null | undefined) => (v === true ? 'Activo' : v === false ? 'Inactivo' : 'Desconocido');

export function App() {
  const [tab, setTab] = useState<Tab>('posture');
  const [status, setStatus] = useState<DefenderStatus | null>(null);
  const [posture, setPosture] = useState<EndpointPosture | null>(null);
  const [scanMsg, setScanMsg] = useState<string>('');
  const [confirmScan, setConfirmScan] = useState(false);
  const [loadingStatus, setLoadingStatus] = useState(false);
  const [statusError, setStatusError] = useState('');

  const [emlResult, setEmlResult] = useState<MailResult | null>(null);
  const [mailHistory, setMailHistory] = useState<MailResult[]>([]);
  const [mailError, setMailError] = useState('');
  const [textInput, setTextInput] = useState('');
  const [textReply, setTextReply] = useState('');

  const [radarSources, setRadarSources] = useState<RadarSource[]>([]);
  const [radarLoading, setRadarLoading] = useState(false);
  const [radarError, setRadarError] = useState('');

  const [jobs, setJobs] = useState<DetectionJob[]>([]);
  const [audit, setAudit] = useState<AuditEntry[]>([]);
  const [sigmaRunning, setSigmaRunning] = useState(false);
  const [detectionError, setDetectionError] = useState('');

  const loadPosture = useCallback(async () => {
    setLoadingStatus(true);
    setStatusError('');
    try {
      const [st, po] = await Promise.all([
        apiGet<DefenderStatus>('/api/telemetry/status'),
        apiGet<EndpointPosture>('/api/telemetry/posture').catch(() => null),
      ]);
      setStatus(st);
      setPosture(po);
    } catch (e) {
      setStatusError(e instanceof Error ? e.message : 'No se pudo consultar telemetría.');
    } finally {
      setLoadingStatus(false);
    }
  }, []);

  const loadMailHistory = useCallback(async () => {
    try {
      const data = await apiGet<{ items: MailResult[] }>('/api/mail/history');
      setMailHistory(data.items);
    } catch {
      /* ignore */
    }
  }, []);

  const loadRadar = useCallback(async () => {
    setRadarLoading(true);
    setRadarError('');
    try {
      const data = await apiGet<{ sources: RadarSource[] }>('/api/radar');
      setRadarSources(data.sources);
    } catch (e) {
      setRadarError(e instanceof Error ? e.message : 'No se pudo consultar el Radar de amenazas.');
    } finally {
      setRadarLoading(false);
    }
  }, []);

  const loadDetection = useCallback(async () => {
    setDetectionError('');
    try {
      const [j, a] = await Promise.all([
        apiGet<{ items: DetectionJob[] }>('/api/detection/jobs'),
        apiGet<{ items: AuditEntry[] }>('/api/audit'),
      ]);
      setJobs(j.items);
      setAudit(a.items);
    } catch (e) {
      setDetectionError(e instanceof Error ? e.message : 'No se pudo cargar historial de detección/auditoría.');
    }
  }, []);

  useEffect(() => {
    void loadPosture();
  }, [loadPosture]);

  useEffect(() => {
    if (tab === 'mail') void loadMailHistory();
    if (tab === 'radar' && !radarSources.length) void loadRadar();
    if (tab === 'detection') void loadDetection();
  }, [tab, loadMailHistory, loadRadar, loadDetection, radarSources.length]);

  const handleQuickScan = async () => {
    setScanMsg('');
    try {
      const res = await apiPost<{ scan: { state: string } }>('/api/telemetry/scan', { confirmed: true });
      setScanMsg(`Análisis rápido: ${res.scan.state}`);
      setConfirmScan(false);
    } catch (e) {
      setScanMsg(e instanceof Error ? e.message : 'Error solicitando análisis.');
    }
  };

  const handleEmlFile = async (file: File | null) => {
    if (!file) return;
    setMailError('');
    if (file.size > 256 * 1024) {
      setMailError('El archivo supera el límite seguro de 256 KiB.');
      return;
    }
    const buf = await file.arrayBuffer();
    let binary = '';
    const bytes = new Uint8Array(buf);
    for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]!);
    const b64 = btoa(binary);
    try {
      const res = await apiPost<MailResult>('/api/mail/analyze', { eml: b64 });
      setEmlResult(res);
      void loadMailHistory();
    } catch (e) {
      setMailError(e instanceof Error ? e.message : 'Error analizando archivo .eml');
    }
  };

  const handleReviewText = async () => {
    setMailError('');
    try {
      const res = await apiPost<{ reply: string }>('/api/mail/review-text', { text: textInput });
      setTextReply(res.reply);
    } catch (e) {
      setMailError(e instanceof Error ? e.message : 'Error analizando texto');
    }
  };

  const handleRunSigma = async () => {
    setSigmaRunning(true);
    setDetectionError('');
    try {
      await apiPost('/api/detection/sigma', {}, { 'idempotency-key': crypto.randomUUID() });
      await loadDetection();
    } catch (e) {
      setDetectionError(e instanceof Error ? e.message : 'Error ejecutando campaña pySigma.');
    } finally {
      setSigmaRunning(false);
    }
  };

  return (
    <div className="soc-shell">
      <header className="soc-header">
        <div>
          <span className="soc-badge">ZERO-TRUST LOCAL</span>
          <h1>Cortana Defender · SOC</h1>
        </div>
        <nav className="soc-nav" aria-label="Secciones SOC">
          <button className={tab === 'posture' ? 'active' : ''} onClick={() => setTab('posture')}>
            Postura PC
          </button>
          <button className={tab === 'mail' ? 'active' : ''} onClick={() => setTab('mail')}>
            Forense Correo
          </button>
          <button className={tab === 'radar' ? 'active' : ''} onClick={() => setTab('radar')}>
            Radar CVE
          </button>
          <button className={tab === 'detection' ? 'active' : ''} onClick={() => setTab('detection')}>
            Sigma & Auditoría
          </button>
        </nav>
      </header>

      <main className="soc-main">
        {tab === 'posture' && (
          <section className="soc-grid">
            <article className="card">
              <div className="card-head">
                <h2>Protección Windows Defender</h2>
                <button className="btn-secondary" onClick={() => void loadPosture()} disabled={loadingStatus}>
                  {loadingStatus ? 'Consultando…' : 'Actualizar'}
                </button>
              </div>
              {statusError && <p className="alert-err">{statusError}</p>}
              {status && (
                <ul className="kv-list">
                  <li><span>Servicio Defender</span><strong>{fmtBool(status.defender?.service)}</strong></li>
                  <li><span>Tiempo real</span><strong>{fmtBool(status.defender?.realtime)}</strong></li>
                  <li><span>Detecciones (7d)</span><strong>{status.detections ?? 'Desconocido'}</strong></li>
                  <li><span>Cifrado BitLocker</span><strong>{status.physical.encryption ?? 'Desconocido'}</strong></li>
                  <li><span>TPM listo</span><strong>{fmtBool(status.physical.tpm?.ready)}</strong></li>
                  <li><span>Arranque seguro</span><strong>{fmtBool(status.physical.secureBoot)}</strong></li>
                  <li>
                    <span>Windows</span>
                    <strong>{status.windows ? `${status.windows.release} (${status.windows.build})` : 'Desconocido'}</strong>
                  </li>
                </ul>
              )}
              <div className="action-box">
                <label className="check-row">
                  <input type="checkbox" checked={confirmScan} onChange={(e) => setConfirmScan(e.target.checked)} />
                  Confirmo iniciar un Análisis Rápido de Microsoft Defender
                </label>
                <button className="btn-primary" disabled={!confirmScan} onClick={() => void handleQuickScan()}>
                  Ejecutar Análisis Rápido
                </button>
                {scanMsg && <p className="muted">{scanMsg}</p>}
              </div>
              {status?.threatEvents && status.threatEvents.length > 0 && (
                <div className="history-box">
                  <h3>Eventos Defender (1116/1117)</h3>
                  {status.threatEvents.slice(0, 6).map((ev) => (
                    <div key={ev.record} className="list-row">
                      <span className="pill">#{ev.record}</span>
                      <span className="mono">
                        Event {ev.event} · {ev.state} {ev.action ? `(${ev.action})` : ''} · {ev.at}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </article>

            <article className="card">
              <h2>Postura de Persistencia (Solo Lectura)</h2>
              {posture ? (
                <>
                  <p className="muted">
                    Software inventariado: <strong>{posture.softwareCount}</strong> · Entradas de persistencia:{' '}
                    <strong>{posture.persistence.length}</strong>
                  </p>
                  <div className="scroll-list">
                    {posture.persistence.slice(0, 15).map((item, idx) => (
                      <div key={idx} className="list-row">
                        <span className="pill">{item.source}</span>
                        <div>
                          <strong>{item.name}</strong>
                          <div className="mono">{item.target}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <p className="muted">Sin datos de postura cargados.</p>
              )}
            </article>
          </section>
        )}

        {tab === 'mail' && (
          <section className="soc-grid">
            <article className="card">
              <h2>Analizador .EML Air-Gapped</h2>
              <p className="muted">Parseo MIME en memoria (máx. 256 KiB). Cero ejecución, cero visitas a enlaces.</p>
              <input
                type="file"
                accept=".eml,message/rfc822"
                onChange={(e) => void handleEmlFile(e.target.files?.[0] ?? null)}
              />
              {mailError && <p className="alert-err">{mailError}</p>}
              {emlResult && (
                <div className="result-box">
                  <div className="score-row">
                    <span className={`risk-pill risk-${emlResult.riskLevel}`}>
                      Riesgo {emlResult.riskLevel.toUpperCase()} · {emlResult.score}/100
                    </span>
                    <span className="muted">{emlResult.verdict}</span>
                  </div>
                  <p className="mono">SHA-256: {emlResult.sha256.slice(0, 24)}…</p>
                  <p className="muted">
                    From: <span className="mono">{emlResult.headers.fromDomain ?? 'unknown'}</span> · SPF:{' '}
                    <strong>{emlResult.headers.authSummary.spf ?? 'unknown'}</strong> · DKIM:{' '}
                    <strong>{emlResult.headers.authSummary.dkim ?? 'unknown'}</strong> · DMARC:{' '}
                    <strong>{emlResult.headers.authSummary.dmarc ?? 'unknown'}</strong>
                  </p>
                  <ul className="findings">
                    {emlResult.findings.length ? (
                      emlResult.findings.map((f) => (
                        <li key={f.id}>
                          <strong>+{f.weight}</strong> {f.label} {f.evidence ? `(${f.evidence})` : ''}
                        </li>
                      ))
                    ) : (
                      <li>Sin señales observadas en reglas deterministas.</li>
                    )}
                  </ul>
                  {emlResult.attachments.length > 0 && (
                    <div>
                      <strong>Adjuntos ({emlResult.attachments.length}):</strong>
                      <ul className="mono">
                        {emlResult.attachments.map((att) => (
                          <li key={att.sha256}>
                            {att.filename} ({att.size} B) · sha256:{att.sha256.slice(0, 16)}…
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {emlResult.defangedUrls.length > 0 && (
                    <div>
                      <strong>URLs defanged:</strong>
                      <ul className="mono">
                        {emlResult.defangedUrls.map((u) => <li key={u}>{u}</li>)}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </article>

            <article className="card">
              <h2>Revisión Rápida de Mensaje Sospechoso</h2>
              <textarea
                rows={5}
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder="Pega aquí un SMS, WhatsApp o correo sospechoso (sin contraseñas)…"
              />
              <button className="btn-primary" onClick={() => void handleReviewText()}>
                Evaluar Indicadores
              </button>
              {textReply && <pre className="pre-box">{textReply}</pre>}
              {mailHistory.length > 0 && (
                <div className="history-box">
                  <h3>Historial EML ({mailHistory.length})</h3>
                  {mailHistory.slice(0, 5).map((item) => (
                    <div key={item.sha256} className="list-row">
                      <span className={`risk-pill risk-${item.riskLevel}`}>{item.score}/100</span>
                      <span className="mono">{item.headers.subject || item.sha256.slice(0, 14)}</span>
                    </div>
                  ))}
                </div>
              )}
            </article>
          </section>
        )}

        {tab === 'radar' && (
          <section className="card">
            <div className="card-head">
              <h2>Radar de Amenazas (CISA KEV · MSRC · CSIRT-PONAL)</h2>
              <button className="btn-secondary" onClick={() => void loadRadar()} disabled={radarLoading}>
                {radarLoading ? 'Actualizando…' : 'Refrescar Fuentes'}
              </button>
            </div>
            {radarError && <p className="alert-err">{radarError}</p>}
            <div className="soc-grid">
              {radarSources.map((src) => (
                <article key={src.name} className="subcard">
                  <h3>{src.name} <span className="pill">{src.state}</span></h3>
                  <ul className="radar-list">
                    {src.items.map((item) => (
                      <li key={item.id}>
                        <a href={item.url} target="_blank" rel="noreferrer">{item.title}</a>
                        {item.matchedSoftware && (
                          <div className="match-badge">Coincide en tu PC: {item.matchedSoftware.join(', ')}</div>
                        )}
                        <div className="muted">{item.date ?? 'Sin fecha'} · {item.action}</div>
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </section>
        )}

        {tab === 'detection' && (
          <section className="soc-grid">
            <article className="card">
              <div className="card-head">
                <h2>Motor de Detección pySigma (Tri-Estado)</h2>
                <button className="btn-primary" onClick={() => void handleRunSigma()} disabled={sigmaRunning}>
                  {sigmaRunning ? 'Ejecutando…' : 'Ejecutar Campaña Sigma'}
                </button>
              </div>
              {detectionError && <p className="alert-err">{detectionError}</p>}
              <div className="scroll-list">
                {jobs.map((job) => (
                  <div key={job.id} className="list-row">
                    <span className="pill">{job.status}</span>
                    <div>
                      <strong className="mono">{job.id.slice(0, 12)}</strong>
                      <div className="muted">{job.createdAt}</div>
                      {job.error && <div className="alert-err">{job.error}</div>}
                    </div>
                  </div>
                ))}
              </div>
            </article>

            <article className="card">
              <h2>Registro de Auditoría Local</h2>
              <div className="scroll-list">
                {audit.map((row) => (
                  <div key={row.id} className="list-row">
                    <span className="pill">{row.status}</span>
                    <div>
                      <strong>{row.action}</strong>
                      <div className="mono">{row.detail}</div>
                      <div className="muted">{row.at}</div>
                    </div>
                  </div>
                ))}
              </div>
            </article>
          </section>
        )}
      </main>
    </div>
  );
}
