# Casos de Regresión Permanente (LetsDefend / CyberDefenders)

Este directorio almacena casos reales sanitizados provenientes de laboratorios SOC (LetsDefend, CyberDefenders u otros ejercicios defensivos) convertidos en pruebas deterministas de regresión para **Cortana Defender**.

## Checklist Obligatorio de Sanitización (Goldfish Gate #2)

Antes de agregar cualquier archivo JSON en `backend/tests/lab/cases/` o en los corpus principales:

1. **Cero PII real**: eliminar nombres reales, correos corporativos, tokens, cookies o identificadores internos.
2. **Solo dominios RFC 2606**: reemplazar cualquier dominio real por `*.invalid`, `*.example` o `*.test`, preservando la estructura técnica del ataque (Punycode `xn--`, mismatch `From`/`Reply-To`, encabezados `Authentication-Results`, RTLO `\u202E`).
3. **Solo IPs RFC 5737 / privadas**: reemplazar cualquier IP pública real por `192.0.2.0/24`, `198.51.100.0/24`, `203.0.113.0/24` o loopback (`127.0.0.1`).
4. **Cero binarios o malware real en disco**: nunca guardar adjuntos ejecutables ni cadenas EICAR/MZ/scripts completos en texto plano; representar muestras YARA únicamente mediante `payloadParts: string[]` ensamblados en memoria durante el escaneo.
5. **Trazabilidad MITRE ATT&CK**: incluir `source` (`"letsdefend"` | `"cyberdefenders"`), `sourceRef` (ej. `"SOC165"`), `mitre` (ej. `"T1566.002"`), `expected` (`"positive"` | `"negative"` | `"unknown"`) y `expectedRuleIds`.

## Flujo de Incorporación

1. Sanitizar el artefacto según el checklist anterior y añadir el caso al corpus correspondiente (`eml-corpus.json`, `yara-corpus.json` o `sigma-corpus.json`).
2. Ejecutar el benchmark y las pruebas de regresión:
   ```powershell
   .\scripts\cortana-defender.ps1 -Action benchmark
   .\scripts\cortana-defender.ps1 -Action test
   ```
3. Verificar que `Recall >= 0.90`, `FPR <= 0.05` y `unknown` exacto antes de cerrar el cambio.
