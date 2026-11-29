# Definiciones Blue por comando

2026-11-16. Amplía ayuda de Cortana sin ampliar análisis, datos o permisos del laboratorioBluev3. `/blue significado match`, `/blue significado no_match`, `/blue significado unknown` en General devuelven texto fijo basado en contrato/BlueEngine. No requiere laboratorio habilitado para explicar términos; no afirma que exista un análisis o estado observado. No abre fuentes, ejecuta motor o llama LLM. No clasifica mensajes libres.

Respuesta JSON y NDJSON con contextCommitted=false, sources=[], toolResult.tool=blue-definition, scope=definition-only, status=valor solicitado, provesSecurity=false. No agrega historial ni crea campaña. Token/origen/cuerpo y exclusión de sesión ocupada habituales. Parámetros fuera de tres estados400; ámbito académico400. En streaming requiere capacidad/identificador existentes. No usar para inferir equipo limpio o fallo de regla.

La explicación fija conserva la distinción evento/regla/equipo. Las preguntas naturales siguen pasando por modelo; este comando no acredita que el modelo haya aprendido esas definiciones.
