# GD-01 · confirmación manual de encargo

2026-11-16. Partida app.js SHA-256 `0E2C2F62080179BA13FD48409C656B1F004B1A5ACAD84CF2F5444502326C1FD7`. Leído REVISION-GENTLE-DOT-01.md y solicitud de Dirección de Idempotency-Key. Solo cliente y ensayos propios; sin servidor, datos personales ni reinicios.

## Entrega y compatibilidad

api() acepta cuarto argumento opcional de cabeceras sin alterar otras llamadas; token permanece en cabecera y no se sustituye por las adicionales. labStart crea crypto.randomUUID antes del primer POST {}, envía Idempotency-Key y conserva clave mientras no recibe job válido. El botón cambia a «Confirmar/reintentar el mismo encargo» tras resultado incierto. Solo otro clic manual envía el mismo POST con misma clave; polling sigue siendo GET. Busy bloquea doble clic. Confirmación válida limpia clave, permite encargo nuevo y muestra ID/estado real, incluso archived/cancelled; no promete que confirmar un trabajo anterior produzca uno activo nuevo.

Guard normativo añadido en retoma: health.securityLabIdempotencyAvailable debe ser exactamente true antes de iniciar/confirmar. Flag ausente/false deshabilita control y también bloquea manejador con explicación de actualizar/reiniciar Cortana; lectura/cancelación existentes permanecen disponibles. No se reinició desde esta área. Se conserva clave pendiente si desaparece capacidad. El árbol parcial de retoma tenía app.js AE25491EFC36D5A75511A20C8995C202E4D62216CA2D17F333FB55C89C380951; se inspeccionó antes de añadir guard. No se detectó edición ajena en app.js.

## Límite explícito de recarga

La clave pendiente se guarda solo en memoria JS de esta página. No se usa sessionStorage/localStorage ni se guardan token/contenidos. Ante error, el aviso pide no recargar/cerrar; tras recarga debe revisarse historial antes de iniciar otro encargo porque cliente perdió la asociación. No se afirma recuperación transparente entre pestañas/recargas ni deduplicación del cliente sin soporte durable de servidor. Un error sin confirmación conserva clave aunque fuera rechazo seguro; no ofrece abandonar pendiente para iniciar un encargo ambiguo.

## Evidencia actual

Node v24.22.1, sintaxis app.js aprobada. `node --test docs/areas/03-interfaz/verificar-gd-01.cjs docs/areas/03-interfaz/verificar-ui-01.cjs docs/areas/03-interfaz/verificar-ui-03.cjs docs/areas/03-interfaz/verificar-ui-05.cjs docs/areas/03-interfaz/verificar-ui-06.cjs docs/areas/03-interfaz/verificar-ui-07.cjs docs/areas/03-interfaz/verificar-ui-08.cjs` → **38/38**, sin omisiones. Tres grupos GD: pérdida de respuesta después de creación sintética y confirmación con misma cabecera recuperando trabajo archivado/cancelado; doble clic/confirmación inválida conserva clave; salud antigua sin flag no envía creación pero sí permite lectura/cancelación, true habilita inicio.

Fixture auxiliar UI06 actualizado para declarar flag nuevo en servidor compatible; sin modificar tests/ ni contratos principales. No se ejecutó suite oficial. Pruebas con DOM/fetch/gestor simulado, sin procesos/servidor real; persistencia real tras reinicio es responsabilidad de backend y pruebas de Dirección/Calidad, no demostrada por esta simulación.

Hash final app.js SHA-256 `FB6CAB5C4CC8B909006F258622A0BAED6A429E3F8177040C4DB60D97ACD3EC8A`. index.html sin cambios. Archivos propios: verificar-gd-01.cjs, fixture verificar-ui-06.cjs, este informe, ESTADO/BACKLOG releídos antes de actualizar. Pendiente integración y navegador por Dirección; sin nuevas dependencias, modelo, permisos, servicios o datos personales. Entrega de cliente cerrada con esos límites.
