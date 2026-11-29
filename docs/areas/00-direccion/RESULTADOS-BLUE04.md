# BLUE-04 · campañas Blue en la interfaz habitual

2026-11-16. Usuario confirma integrar Blue primero y después solicita retomar la entrega antes de revisar brief adjunto. Dirección completa integración y activación de alcance ficticio; sin datos reales de seguridad, modelo nuevo o API.

## Resultado

API autenticada `/api/blue/jobs` con listado/detalle/creación/cancelación/archivo/restauración/exportación; idempotencia por cabecera y persistencia Blue separada. Opt-in enableBlueLab en fábrica, flags blueLabAvailable/blueIdempotencyAvailable. Lanzador habilita capacidad con -SinBlue para excluirla en arranque nuevo. Proceso ya abierto no cambia flags al ejecutar lanzador: requiere reinicio coordinado.

Panel «Blue · eventos ficticios», separado de Bandit y chat. Muestra estado del encargo, contadores reales de diez casos y evidencia desplegable con motor/versión/hash/motivos en español. No confunde completed o passed10 con seguridad del equipo. Confirmación manual conserva clave tras respuesta perdida; no reenvíos automáticos. Clave pendiente en RAM: recarga la pierde; consultar historial antes de crear nuevamente.

## Entregas y verificaciones

Interfaz dejó public/blue.js, integración de salud/HTML y cuatro ensayos DOM. Calidad dejó tests/blue-http.test.cjs y BLUE-HTTP-REVISION.md con cuatro pruebas reales. Ambos chats interrumpidos por límite de uso antes de cerrar su turno. Dirección coordinó toma temporal de public/blue.js, leyó entregas y completó UI: engineVersion correcto, detalles colapsados, traducción de motivos, estado consultado actualizado, fin del aviso de carga, conservación de aviso pendiente y separación visual de botones en review.css. No atribuir cierre independiente de esos cambios finales a Interfaz/Calidad.

Suite integrada: **245/245**, cero fallos/omisiones. Incluye tests principales, auxiliares de auditoría/laboratorio/gestores/agentes/Blue/UI. Tras los últimos avisos de UI se repiten8/8 (HTTP Blue+DOM Blue), aprobados. Cambio CSS final comprobado visualmente, no requiere nuevo test unitario. No nuevas pruebas de calidad del modelo.

Navegador real sobre demo aislada en50097, memoria efímera0 y modelo deshabilitado: creación, consulta completada2/2/6, detalles con pySigma2.1.0 y hash, archivo/restauración del mismo ID y filtro. Evidencia BLUE04-panel.jpg muestra demo, no datos habituales. La descarga en navegador fue rechazada por la política/autoridad de descarga; no se intentó obtenerla por otro mecanismo. Exportación HTTP/DOM aprobada en pruebas anteriores, descarga visual no confirmada. La demo se cerró después.

## Activación

Reinicio habitual coordinado: se comprueba identidad Cortana, propietario PID de historial coincidente con puerto4317 y ausencia de trabajos activos. Script extendido comprueba también Blue activo cuando exista, preserva flags previos y registra datos en BLUE04-activacion.json sin sobrescribir evidencias anteriores. ready=true, integridad SQLite de memoria/laboratorio/Blue correcta y conteos preservados; base Blue habitual nueva inicialmente vacía. Solo contadores/integridad, no contenido personal. Conversación temporal RAM perdida por reinicio; página necesita recarga por token nuevo.

Ensayo posterior API habitual: dos POST concurrentes con misma clave producen un ID y un solo nuevo registro Blue, completed y2match/2no_match/6unknown; modelCalls0. BLUE04-smoke.json. Ese registro es fixture ficticio visible en historial habitual. No se hizo exportación por descarga como alternativa a la autorización rechazada.

## Logros

Blue ya disponible en interfaz habitual con controles manuales y evidencia persistente.245 pruebas aprobadas, navegador aislado comprobado y activación con conservación de datos; sin consumo API.

## Desafíos

Descarga visual no confirmada, clave pendiente solo en RAM, retención sin plazo acordado y alcance sintético fijo. No mejora acreditada de AG-03 ni análisis real del equipo; nuevos dominios o autonomía requieren pruebas y contrato.
