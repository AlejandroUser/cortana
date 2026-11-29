---
name: phishing-eml-forensics
description: >-
  Análisis forense air-gapped de correos .eml y mensajes sospechosos: parseo MIME en memoria,
  encabezados Received/SPF/DKIM/DMARC, typosquatting y Punycode/IDN, discrepancia de enlaces HTML,
  hashes SHA-256 de adjuntos, defanging de IOCs y puntuación explicable 0-100.
---

# Skill: Forense Air-Gapped de Correo (`.eml`) y Phishing

- Limitar tamaño de `.eml` entrante a `256 KiB` validando Base64 estricto y presencia de encabezados RFC 5322 antes de parsear.
- Parsear MIME en memoria (`simpleParser` con `skipImageLinks: true, skipTextToHtml: true`); nunca escribir adjuntos ni HTML a disco.
- Evaluar señales deterministas inspiradas en Rspamd / SpamAssassin / `eml_analyzer`:
  1. Solicitud explícita de credenciales/OTP/PIN.
  2. Inyección de instrucciones dirigidas a asistentes/IA.
  3. Discrepancia entre dominio `From`, `Reply-To` y `Return-Path`.
  4. Resultados de autenticación `Authentication-Results` (`spf=fail|softfail`, `dkim=fail`, `dmarc=fail`).
  5. Enlaces HTML cuyo texto visible muestra un dominio distinto al `href` real, o URLs con `userinfo` (`user@host`).
  6. Dominios IDN/Punycode (`xn--`) o homógrafos sospechosos.
  7. Adjuntos con extensiones ejecutables/macro (`.exe`, `.scr`, `.msi`, `.ps1`, `.bat`, `.js`, `.vbs`, `.hta`, `.lnk`, `.apk`, `.docm`, `.xlsm`, `.iso`) + cálculo de **SHA-256** en memoria.
- Entregar todos los dominios y URLs *defanged* (`hxxp://`, `[.]`).
- Deduplicar por SHA-256 del `.eml` crudo y persistir metadatos/veredicto en SQLite (sin almacenar contraseñas).
- Cualquier enriquecimiento externo (VirusTotal/AbuseIPDB) es **opt-in**, cacheado en SQLite y envía únicamente hashes o dominios, jamás el cuerpo del correo.
