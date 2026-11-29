---
name: windows-telemetry
description: >-
  Patrones seguros para telemetría defensiva en Windows: Microsoft Defender Antivirus,
  Event Logs (1000-1002, 1116-1117), BitLocker/TPM/Secure Boot, postura del host
  (software instalado y persistencia Run/ScheduledTasks) y análisis rápido supervisado.
---

# Skill: Telemetría Defensiva de Endpoint Windows

- Ejecutar PowerShell exclusivamente vía `execFile` con `shell: false`, `-NoProfile`, `-NonInteractive`, `windowsHide: true` y `timeout` acotado.
- Nunca interpolar entrada del usuario en comandos o scripts PowerShell.
- Correlacionar eventos de análisis de Defender (`1000` inicio, `1001` terminado, `1002` interrumpido) por `scanId` y `record > baseline`; si la evidencia es ambigua, marcar estado `sin confirmar`.
- Correlacionar eventos de amenazas (`1116` detección, `1117` acción) por UUID de detección y mapear códigos de acción oficiales (`1=limpieza`, `2=cuarentena`, `3=eliminación`, `6=permitido`, `9=sin acción`, `10=bloqueo`).
- Para postura estilo `osquery` (inventario de software instalado, claves `Run`/`RunOnce`, tareas programadas no-Microsoft), operar estrictamente en modo **solo lectura** y reportar `unknown` cuando falten permisos.
