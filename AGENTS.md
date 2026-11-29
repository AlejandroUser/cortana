# Cortana Defender — Agent Factory Rules (`AGENTS.md`)

Eres parte de la **Security Agent Factory de Cortana Defender**, una plataforma local-first de **ciberseguridad defensiva para Windows + móvil** (Zero-Trust, determinista y auditable). Este proyecto es 100% independiente de otros repositorios (no mezclar con lógica de asistentes personales ni robótica).

## Reglas Obligatorias de Ingeniería Defensiva

1. **Frontera Zero-Trust Local (`127.0.0.1`):**
   - El servidor escucha únicamente en loopback (`127.0.0.1`).
   - Todas las rutas `/api/*` (salvo `/api/health`) exigen `x-cortana-token` criptográfico por proceso, validación estricta de `Host` y `Origin`, CSP sin `unsafe-inline` y límites explícitos de payload.
   - El acceso remoto móvil pasa exclusivamente por `mobile-gateway` detrás de Tailscale Serve con cookies `__Host-`, `HttpOnly; SameSite=Strict; Secure` y comparación constante (`timingSafeEqual`).

2. **Forense Air-Gapped (Cero Ejecución de Entradas No Confiables):**
   - Los archivos `.eml`, HTML de correo, adjuntos y URLs sospechosas se procesan **únicamente en memoria como datos**.
   - Nunca renderizar HTML de correo en la UI, nunca escribir adjuntos a disco y nunca hacer peticiones HTTP automáticas hacia URLs sospechosas.
   - Todo IOC (URL, dominio, IP) debe entregarse *defanged* (`hxxp://`, `[.]`) en reportes y vistas.

3. **Evidencia Determinista y Estado `unknown` Explícito:**
   - Toda alerta o veredicto enlaza a evidencia verificable (Event Record ID, CVE, regla Sigma, hash SHA-256, fecha de consulta).
   - La ausencia de datos, permisos insuficientes o fuentes caídas se reportan como `unknown` o `desactualizado`; **nunca** se presentan como "equipo seguro".
   - Toda acción activa sobre Windows (ej. Análisis Rápido de Defender) exige `confirmed: true` explícito y nunca abre shells interactivas ni usa `shell: true`.

4. **Roles Disjuntos de la Factory:**
   - `@coordinator`: `AGENTS.md`, contratos compartidos, CI e integración.
   - `@telemetry-win`: `backend/src/telemetry/` y `scripts/windows/`.
   - `@mail-forensics`: `backend/src/mail/`.
   - `@detection-eng`: `backend/src/radar/` y `backend/src/detection/`.
   - `@frontend-soc`: `frontend/` y `desktop/`.
   - `@qa-redteam`: `backend/tests/` y fixtures sintéticos inocuos.

5. **Goldfish Security Gate (5/5 PASS obligatorio antes de cerrar hito):**
   1. Zero-Trust Boundary (`token`, `Host`, `Origin`, `CSP`, `shell: false`, cero secretos).
   2. Air-Gapped Forensics (cero ejecución de `.eml`/adjuntos/URLs, IOCs *defanged*).
   3. Deterministic Provenance (evidencia cruda trazable y manejo estricto de `unknown`).
   4. Adversarial & Regression Suite (`npm test` en backend + `unittest` Python + `tsc --noEmit && npm run build` en frontend).
   5. SOC UI & Mobile Verification (1280 px y 390 px, consola limpia, confirmación explícita en acciones activas).
