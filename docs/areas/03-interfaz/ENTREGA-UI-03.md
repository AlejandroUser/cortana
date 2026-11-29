# UI-03 · prototipo progresivo opcional

2026-11-15. Implementación de Interfaz terminada según CONTRATO-PROGRESIVO-v1.md; pendiente de integración/aceptación de Dirección y Calidad. No activada en instancia habitual.

Partida SHA-256 registrada antes de editar, rutas relativas a Cortana:

- public/app.js: 1DEDACD10050DD509625048D1123B3870E7B78A8B3C843844340B04E16A3D8BC
- public/index.html: 7F40CA21296B2D5EE07E1C62E56033069BA2889A44190711661CA6EB33A1810A
- public/review.css: F316490CFB0CB44858F17F185BCC5197ECDFA29024682473E119533CA938D230
- public/style.css: 464E86DC144D2CB30A3D128277E1F5940A6267FADACB681D2F4EA7C02C58CB68

Fuentes releídas: instrucciones/registros raíz, EQUIPO, contrato progresivo y registros del área. Los archivos progressive.js y verificar-ui-03.cjs son nuevos. No modificar servidor, tests/ ni configuración de instancia.

## Retoma del árbol parcial

Hashes de retoma antes de completar: app.js `D22AD7B03042B1AA0A557740DE168C07F9575407A70E1F9F1CEC2FC7F69B6596`; index.html `AE918721D6C998ECB7A23E524650958E024CC2235081A641BDBA93C9396D7434`; progressive.js `57AF32C1E747A8FD0E53032B5A88E323E15916CC58EC1F4BFB509F12F8A1B65E`. Estilos conservan hashes iniciales. Las divergencias frente a partida son los cambios parciales propios guardados; no se detectó cambio ajeno en public/. Pruebas previas no acreditan este árbol.

Pendiente de integración de Dirección: src/app.cjs sirve una lista cerrada de estáticos que aún no incluye `/progressive.js`. Añadir esa ruta y servirla como JavaScript, sin ampliar acceso arbitrario a disco. Interfaz no modifica ese archivo por propiedad de área; la falta de ruta se reporta, no se oculta con fallback tras fallo.

## Resultado y contrato

- public/progressive.js: lector NDJSON acotado por bytes (65 536 por línea/texto y 1 MiB de cuerpo), UTF-8 fatal entre paquetes, CRLF/líneas vacías y final sin LF; identidad/v1/secuencia estrictas desde 0, sin duplicados. Verifica terminal único, igualdad reply/deltas con trim global y EOF; no confirma metadatos antes del cierre válido. Inactividad de lectura 60 s y aborto de transporte total 180 s; libera lector/timers sin afirmar parada del motor.
- public/app.js: selecciona transporte antes del envío solo con streamingAvailable===true; salud ausente/false/error mantiene JSON. Sin fallback ni reenvío tras fallo progresivo. Conserva bloqueo de envío/reset, borrador, recuperación manual y advertencia sobre guardado incierto.
- Una burbuja parcial de texto plano; formatea al final válido con render seguro existente. Error/EOF conserva parcial marcado, sin Continuar. Invalidación retira parcial al recibir evento; cambios locales de sesión descartan efectos tardíos. Continuar requiere truncated y contextCommitted=true. No hay pausa/cancelación.
- Contenedor mutable con aria-live=off durante petición progresiva; restaura polite al finalizar, región de estado anuncia inicio/primer contenido/terminal sin tokens/segundos. Deltas/final/error no fuerzan scroll si se lee arriba. No se mueve foco mientras el usuario trabaja en otro control.
- index.html carga progressive.js antes de app.js mediante defer. CSS no se modifica. No existen cambios de permisos, modelo/opciones ni activación desde este cliente.

Compatibilidad observada: src/app.cjs devuelve saved como ID string en rama recuerda:, no booleano. El contrato v1 no fija tipo de saved; el cliente acepta ID no vacío (compatibilidad actual) o true y exige solicitud recuerda:, ausencia de deltas/fuentes y contextCommitted=false. Dirección debe explicitar ese tipo en la siguiente revisión documental; no se cambió el servidor para forzarlo. Mensajes de error progresivos públicos son fijos en cliente; no muestra excepciones del motor.

## Evidencia del árbol actual

Node v24.22.1. Sintaxis de ambos JS aprobada. Comando reproducible:

`node --test docs/areas/03-interfaz/verificar-ui-01.cjs docs/areas/03-interfaz/verificar-ui-03.cjs`

Resultado: **14/14 aprobadas** (5 regresiones auxiliares UI-01 y 9 grupos UI-03). Incluye UTF-8 en cada frontera de fixture con acento/emoji, varios eventos/chunk, CRLF, final sin LF, límites reales por bytes, secuencia/identidad/versión, final contradictorio, EOF, error tras parcial, invalidación local/remota, guardado explícito con ID, HTTP fallido sin fallback, capacidad ausente/false, timeout de lectura simulado y liberación de lector. DOM/fetch son simulados sin sockets ni modelo; no equivalen a HTTP real ni navegador.

Primera ejecución UI-03: 6/8; fallaron dos expectativas del comprobador (cancelación adicional después de EOF, y fixture de dos lecturas sin separador NDJSON entre ellas). Se corrigieron los fixtures/expectativas y se agregaron guardado-ID y HTTP fallido. La última ejecución es 14/14; no se atribuye a este árbol la suite histórica 58/58.

## Hashes finales SHA-256

| Ruta relativa | Hash |
|---|---|
| public/app.js | 44D630265D866D604F2162ED73719E53FDE86060EC5F44ACF4E8CD78F393F885 |
| public/index.html | AE918721D6C998ECB7A23E524650958E024CC2235081A641BDBA93C9396D7434 |
| public/progressive.js | 7C526939440A7EF8C3358F976698EEA5A534AB30172C3E346475196BFFF1B9C3 |
| docs/areas/03-interfaz/verificar-ui-03.cjs | B1D044AA6FCD281626B0D81A09C2D1158E6BABE6E539407F5F088DE121DF526B |

## Límites y siguiente paso

Dirección integra ruta estática y revisa protocolo con Calidad. Pendientes: prueba persistente oficial, HTTP/coordinador real aislado, cierre de conexión/aborto total en navegador, lector de pantalla y zoom, foco/scroll/selección en navegador y medición monotónica separada de primer delta/primera aplicación DOM/total. No se midió pintura ni rendimiento y no se promete mejora. No se ejecutaron pruebas reales con Ollama, reinicios o lecturas personales ni se modificó tests/. Prototipo no aceptado ni activado en la instancia habitual.

Reversión propuesta para Dirección: mantener enableStreaming=false conserva JSON; para retirar cliente restaurar app.js/index.html de partida y retirar progressive.js solo tras comprobar referencias. No se ejecuta reversión ni se toca configuración desde este chat.
