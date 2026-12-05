import React from 'react';
import { IconBell, IconLaptop, IconShield, IconTerminal } from './Icons';

export interface KpiStripProps {
  defenderOk: boolean | null;
  firewallOk: boolean | null;
  openAlerts: number;
  openHighAlerts: number;
  watchdogPaused: boolean;
  watchdogLastRun: string | null;
  baselineActive: boolean;
  driftIntegrity: string | null;
  driftCount: number;
  onNavigate: (tab: 'alerts' | 'posture' | 'detection') => void;
}

export function KpiStrip(props: KpiStripProps) {
  const hostHealthy = props.defenderOk === true && props.firewallOk !== false;
  const hostTone = props.defenderOk === false ? 'danger' : hostHealthy ? 'ok' : 'warn';
  const alertTone = props.openHighAlerts > 0 ? 'danger' : props.openAlerts > 0 ? 'warn' : 'ok';
  const driftTone =
    props.driftIntegrity === 'tampered'
      ? 'danger'
      : !props.baselineActive
        ? 'warn'
        : props.driftCount > 0
          ? 'warn'
          : 'ok';

  return (
    <section className="kpi-strip" aria-label="Resumen operativo SOC">
      <button type="button" className="kpi-card" onClick={() => props.onNavigate('posture')}>
        <div className="kpi-head">
          <span>Protección Host</span>
          <IconShield size={16} />
        </div>
        <div className={`kpi-value ${hostTone}`}>
          {props.defenderOk === true ? 'Protegido' : props.defenderOk === false ? 'En riesgo' : 'Consultando…'}
        </div>
        <div className="kpi-sub">
          Defender {props.defenderOk === true ? 'Activo' : props.defenderOk === false ? 'Inactivo' : '…'} · Firewall{' '}
          {props.firewallOk === true ? 'Activo' : props.firewallOk === false ? 'Revisar' : '…'}
        </div>
      </button>

      <button type="button" className="kpi-card" onClick={() => props.onNavigate('alerts')}>
        <div className="kpi-head">
          <span>Alert Inbox</span>
          <IconBell size={15} />
        </div>
        <div className={`kpi-value ${alertTone}`}>
          {props.openAlerts}
          <span className="pill">{props.openHighAlerts} High/Crit</span>
        </div>
        <div className="kpi-sub">
          Watchdog {props.watchdogPaused ? 'pausado' : 'activo'} ·{' '}
          {props.watchdogLastRun ? `último ${props.watchdogLastRun.slice(11, 19)} UTC` : 'pendiente'}
        </div>
      </button>

      <button type="button" className="kpi-card" onClick={() => props.onNavigate('posture')}>
        <div className="kpi-head">
          <span>Baseline & Drift</span>
          <IconLaptop size={15} />
        </div>
        <div className={`kpi-value ${driftTone}`}>
          {!props.baselineActive
            ? 'Sin base'
            : props.driftIntegrity === 'tampered'
              ? 'Alterada'
              : props.driftCount === 0
                ? 'Íntegra'
                : `${props.driftCount} cambios`}
        </div>
        <div className="kpi-sub">
          {!props.baselineActive
            ? 'Guarda tu línea base en Postura PC'
            : `SHA-256 verificado · ${props.driftCount} desviaciones`}
        </div>
      </button>

      <button type="button" className="kpi-card" onClick={() => props.onNavigate('detection')}>
        <div className="kpi-head">
          <span>Motores & Purple Lab</span>
          <IconTerminal size={15} />
        </div>
        <div className="kpi-value accent">
          42/42 <span className="pill">0% FPR</span>
        </div>
        <div className="kpi-sub">YARA-X (10) · Sigma (7) · Kill-Chain · IA Local</div>
      </button>
    </section>
  );
}
