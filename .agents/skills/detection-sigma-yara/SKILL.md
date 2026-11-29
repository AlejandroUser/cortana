---
name: detection-sigma-yara
description: >-
  Ingeniería de detección determinista con pySigma (reglas Sigma YAML),
  ingesta Bandit SARIF y preparación para YARA-X, garantizando contrato
  tri-estado match/no_match/unknown, idempotencia y trazabilidad.
---

# Skill: Detección Determinista (Sigma / SARIF / YARA-X)

- Toda evaluación de regla debe clasificar cada evento/archivo exactamente en uno de tres estados:
  - `match`: regla coincidió con evidencia verificable.
  - `no_match`: evento válido evaluado sin coincidencia (no prueba ausencia total de amenazas).
  - `unknown`: datos incompletos, entrada incompatible o error de evaluación (nunca colapsar a `no_match`).
- Conservar procedencia completa por resultado: ID de regla, versión/hash SHA-256, motor y marca de tiempo.
- Ejecutar workers Python (`pySigma`, `Bandit`) en subprocesos aislados con `shell: false`, `PYTHONDONTWRITEBYTECODE=1`, timeout acotado y cancelación limpia.
- Proteger la creación de trabajos con `Idempotency-Key` (UUID) persistido en SQLite.
