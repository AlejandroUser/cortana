# Blue v3 · API e interfaz de campañas ficticias

2026-11-16. Usuario confirma integrar Blue en interfaz como siguiente prioridad. Amplía v2; conserva alcance fijo, datos sintéticos y validación fuera del modelo.

Feature enableBlueLab=false por defecto en fábrica. Salud añade blueLabAvailable y blueIdempotencyAvailable; cliente no permite crear/confirmar sin ambas true. Main configura almacenamiento separado `.local/blue-state/jobs.sqlite`; lanzador habilita con opción -SinBlue para excluirlo. Token/origen/host y tamaño de cuerpo actuales se mantienen.

API autenticada `/api/blue/jobs` equivalente al contrato LAB-v4: GET listado con page/pageSize/archived, GET /:id, POST creación {}, cabecera Idempotency-Key UUID, POST /:id/cancel {}, /archive {}, /restore {}, GET /:id/export. Una campaña activa y100 no archivadas. Clave repetida devuelve mismo trabajo/estado antes de cuota; rutas/comandos/eventos personalizados no admitidos. Cuerpo extra400; sin flag404. Interfaz siempre envía clave; no reenvíos automáticos. Archivo no borra datos ni garantiza liberar disco.

Resultado completed: job.result.tool=blue-sigma, scope=fixed-synthetic-events, mode=fixed_synthetic_campaign y results con diez casos, cada uno status match/no_match/unknown, reason, ruleSha256, engine/version, ruleIds y provesSecurity=false. El estado del trabajo es distinto del estado de cada evento. Mostrar «Coincidencia», «Sin coincidencia» y «Desconocido»; ninguno implica infección/seguridad del equipo. Contadores basados en resultados reales; no confundir passed10 con diez alertas.

UI separada de laboratorio Bandit con encabezado explícito «Blue · eventos ficticios». Crear/actualizar/consultar/cancelar manuales, historial paginado y archivo/restauración/exportación terminal. Tras respuesta perdida conservar clave y ofrecer confirmar mismo encargo, sin nueva clave hasta confirmación válida. Clave pendiente solo en RAM; avisar que recargar la pierde y consultar historial antes de nuevo trabajo. Respuestas tardías no deben sobrescribir otra vista. Datos renderizados como texto, no HTML. Capacidad ausente oculta/bloquea panel y detiene polling.

Sin comando de chat o elección automática por el modelo en esta etapa. No nuevos roles de modelo, accesos Windows/red/cuentas/API ni logs personales. Interfaz y Calidad trabajan sus áreas; Dirección servidor, contratos, launcher y reinicio coordinado. Pruebas con bases sintéticas, no habituales.

## Logros

Contrato explícito conecta gestor revisado con controles manuales y separa evidencia de estado del trabajo.

## Desafíos

Implementación/aceptación y navegador pendientes; mantener compatibilidad con servidor anterior mediante flags, misma clave tras fallo y retención sin borrado automático.
