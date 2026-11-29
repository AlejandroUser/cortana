# Cortana Defender v1.0 · Plataforma Local de Ciberseguridad Defensiva

**Cortana Defender** es un SOC personal **local-first y Zero-Trust** para Windows + móvil (vía Tailscale), construido con arquitectura modular (**Node 24 + TypeScript + Hono + SQLite**, **React 19 + TypeScript**, **WebView2** y **workers Python aislados para pySigma**).

> Proyecto independiente gestionado con **Security Agent Factory** (`AGENTS.md` + `.agents/skills/`) y **Goldfish Security Gate 5/5**.

## Capacidades Principales

1. **Postura y Telemetría Windows (Solo Lectura + Acción Supervisada):**
   - Estado de Microsoft Defender Antivirus, Firewall, BitLocker, TPM y Secure Boot.
   - Línea de tiempo correlacionada de eventos `1116/1117` (detecciones y acciones) y `1000/1001/1002` (análisis).
   - Postura de endpoint estilo `osquery`: inventario de software instalado y persistencia (`HKCU/HKLM Run` y Tareas Programadas).
   - Análisis Rápido supervisado con confirmación explícita (`confirmed: true`).
2. **Forense Air-Gapped de Correo (`.eml`) y Mensajes:**
   - Parseo MIME 100% en memoria (máx. 256 KiB), cero escritura a disco, cero renderizado HTML y cero navegación a URLs.
   - Detección de discrepancias `From`/`Reply-To`/`Return-Path`, fallos SPF/DKIM/DMARC, enlaces engañosos HTML, Punycode/IDN, adjuntos ejecutables/macro con SHA-256 y puntuación explicable **0–100**.
   - Todos los IOCs se presentan *defanged* (`hxxp://`, `[.]`).
3. **Radar de Amenazas con Correlación Local:**
   - Ingesta bajo demanda de **CISA KEV**, **Microsoft MSRC** y **CSIRT-PONAL (Colombia)**, cruzados automáticamente contra el inventario de software instalado en tu PC.
4. **Motor de Detección Determinista (`pySigma`) + Auditoría Inmutable:**
   - Evaluación tri-estado estricta (`match | no_match | unknown`) con `Idempotency-Key` persistido en SQLite y registro de auditoría local.

## Uso Rápido

```powershell
# Diagnóstico del entorno
.\scripts\cortana-defender.ps1 -Action doctor

# Ejecutar toda la suite (backend TS + pySigma Python + build frontend)
.\scripts\cortana-defender.ps1 -Action test

# Iniciar Cortana Defender en http://127.0.0.1:4317
.\scripts\cortana-defender.ps1 -Action start

# Iniciar pasarela móvil privada detrás de Tailscale Serve (puerto 4318)
.\scripts\cortana-defender.ps1 -Action mobile
```
