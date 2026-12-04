# Cortana Defender v2.0 · SOC Personal Soberano (Local-First & Zero-Trust)

[![Node 24 + TypeScript](https://img.shields.io/badge/Node_24-TypeScript_%2B_Hono-38BDF8)](https://hono.dev/)
[![React 19 + Vite](https://img.shields.io/badge/React_19-SOC_UI-61DAFB)](https://react.dev/)
[![YARA-X + pySigma](https://img.shields.io/badge/Detection-YARA--X_%2B_pySigma-10B981)](https://github.com/VirusTotal/yara-x)
[![Purple Lab 28/28](https://img.shields.io/badge/Purple_Benchmark-28%2F28_PASS_(0%25_FP)-8B5CF6)](backend/tests/lab/)

**Cortana Defender v2.0** es un **SOC personal local-first y Zero-Trust** para Windows + móvil (vía Tailscale). Vigila tu PC silenciosamente desde la bandeja del sistema (*System Tray*), separa estrictamente la **evidencia determinista** de la explicación con IA local, nunca filtra correos ni archivos a la nube, y exige confirmación humana explícita (`confirmed: true`) antes de cualquier acción activa.

---

## Arquitectura de 3 Capas

```mermaid
flowchart TD
    TRAY["CortanaDefender.exe (WebView2 + System Tray + Auto-Start)"] --> API["Cortana Core API (Hono Zero-Trust · 127.0.0.1:4317)"]
    MOB["Android / Móvil PWA (Tailscale Serve + __Host- Cookie)"] --> API

    subgraph C1["Capa 1 · Motores Deterministas (0% IA)"]
        WD["Watchdog Local + Alert Inbox Deduplicado"]
        TEL["Windows Defender + Baseline & Drift (Puertos TCP, Persistencia, Software)"]
        LOG["Caza en Logs Reales Windows -> pySigma + Detección Anti-Forense"]
        EML["Forense .EML Air-Gapped + Escáner Estático YARA-X en Memoria"]
        RAD["Radar CVE (CISA KEV, MSRC, CSIRT-PONAL) + Threat Intel Opt-In"]
    end

    subgraph C2["Capa 2 · Control Humano & SQLite"]
        DB[("cortana-defender.sqlite (WAL + busy_timeout)")]
    end

    subgraph C3["Capa 3 · IA Local Explicativa Opt-In"]
        LLM["Ollama 127.0.0.1 (advisoryOnly: true · nunca decide veredictos)"]
    end

    API --> C1 --> DB
    DB -. "Solo VerifiedEvidenceBundle defanged" .-> LLM
```

---

## Capacidades Principales (v2.0)

| Módulo | Capacidades Verificadas |
| :--- | :--- |
| **Alert Inbox & Watchdog** | Vigilancia periódica en segundo plano (`sigma_events`, `drift`, `defender_health`), deduplicación por `fingerprint`, acciones `Ack` / `Mute` y notificaciones nativas en Windows Tray solo ante alertas nuevas `High`/`Critical`. |
| **Postura PC + Baseline & Drift** | Estado Defender, Firewall, BitLocker, TPM, Secure Boot, eventos `1116/1117`, puertos TCP en escucha (`0.0.0.0` vs loopback), persistencia (`Run` / Tareas Programadas) y diff firmado SHA-256 contra línea base aprobada. |
| **Forense `.EML` Air-Gapped + YARA-X** | Parseo MIME en memoria (cero disco/HTML/navegación), SPF/DKIM/DMARC, Display Name Spoofing, doble extensión, open-redirect, Punycode, escaneo **YARA-X** automático de adjuntos (HTML Smuggling, LOLBins, macros, PowerShell, PE), exportación `.md` sanitizada y Threat Intel opt-in (VirusTotal / AbuseIPDB con caché 24h). |
| **Caza en Logs Reales (`pySigma`)** | Lectura segura de `PowerShell/Operational (4104)`, `Defender (1116/1117/5001/5007)`, `TaskScheduler (106)` y `System/Security (104/1102)` con cursores SQLite y alerta crítica anti-forense ante borrado de Event Logs. |
| **Purple Team Lab & CI Gate** | Corpus etiquetado MITRE ATT&CK (`28/28` casos, **Precision 100% · Recall 100% · FPR 0.0%**) + regresiones permanentes de retos y test automático de higiene RFC 2606/5737. |
| **Capa 3 · IA Local Opt-In** | Traductor técnico local sobre `http://127.0.0.1:11434` (Ollama) desactivado por defecto, protegido contra SSRF y *prompt injection*. |

---

## Inicio Rápido (3 Comandos)

```powershell
# 1. Comprobar entorno (Node 24, Python, pySigma, YARA-X, WebView2)
.\scripts\cortana-defender.ps1 -Action doctor

# 2. Abrir la app nativa en System Tray (arranca automáticamente el backend local)
.\scripts\cortana-defender.ps1 -Action desktop

# 3. (Opcional) Ejecutar todas las pruebas + Purple Team Benchmark Gate
.\scripts\cortana-defender.ps1 -Action test
.\scripts\cortana-defender.ps1 -Action benchmark -NoPersist
```

### Comandos Adicionales
- `.\scripts\cortana-defender.ps1 -Action install-startup` — Registrar arranque automático con Windows (sin requerir Administrador).
- `.\scripts\cortana-defender.ps1 -Action mobile` — Iniciar pasarela móvil privada detrás de Tailscale Serve (`127.0.0.1:4318`).
