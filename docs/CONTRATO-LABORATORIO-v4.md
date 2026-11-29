# Laboratorio v4 · encargos sin duplicados (GD-01)

2026-11-16. Amplía v3 sin nuevas herramientas, rutas de archivos o permisos. Implementación propia inspirada en identificadores de Gentle Dot; no se copió su código.

## Creación y confirmación

`POST /api/lab/jobs` mantiene cuerpo exacto `{}` y autenticación/origen existentes. Admite cabecera opcional `Idempotency-Key`: UUID con grupos hexadecimales 8-4-4-4-12, normalizado a minúsculas. Valor ausente conserva comportamiento anterior: cada creación admitida es un encargo nuevo. Valor presente inválido devuelve400 antes de iniciar. Campos adicionales del cuerpo siempre400, también con una clave conocida.

Una clave válida identifica una sola creación de laboratorio de alcance fijo. El sistema actual tiene un usuario local y no admite objetivos/parámetros diferentes; la clave no es credencial ni sustituye el token. Misma clave devuelve202 `{job}` con el mismo ID y su estado actual, incluso terminado, fallido, cancelado o archivado. La respuesta202 no afirma que siga ejecutándose. La consulta precede a los cupos de trabajos; recuperar un ID no consume cupo. Una clave nueva sigue sujeta a límites habituales.

No se aplican claves a chat, `/api/lab/security`, circuitos, cancelación o archivo. No ampliar la promesa a otras rutas. Si se agregan usuarios, objetivos o parámetros, se requiere vinculación explícita de clave, ámbito y huella de parámetros; no reutilizar esta implementación sin ese contrato.

## Conservación y recuperación

Asociación interna `requestKey` en JSON del mismo registro de trabajo SQLite, guardada antes de programar el analizador. Sin tabla nueva ni cambio de versión SQL. Registros previos sin clave son válidos. Al reabrir, claves mal formadas o duplicadas bloquean la apertura en vez de permitir una nueva ejecución. Un trabajo interrumpido conserva clave e ID y se recupera fallido sin reejecutarse.

Snapshots, listados, informes exportados y respuestas públicas no incluyen la clave. Se conserva mientras exista el registro; no se añade borrado o caducidad automática, de acuerdo con conservación existente sin plazo aprobado. Archivo no elimina asociación ni informes. La garantía requiere conservar este historial y este código: restaurar una copia anterior, borrar/modificar registros o ejecutar un gestor antiguo puede perder la asociación. No prometer ejecución exactamente una vez bajo cualquier fallo del equipo.

Si falla el guardado, no se inicia y se bloquean nuevos encargos hasta resolver el historial. Gestores persistentes conservan bloqueo por propietario vivo. Una instancia sin `persistenceFile` solo deduplica en memoria hasta su cierre. La instancia habitual configura SQLite persistente.

## Interfaz y despliegue

Salud añade `securityLabIdempotencyAvailable:boolean`, verdadero solo si el laboratorio está activo y el gestor anuncia soporte. El cliente debe bloquear inicio/confirmación si falta la capacidad; lecturas y cancelación siguen disponibles. Esto evita confirmaciones inseguras contra una versión anterior del servidor.

Cada nuevo gesto de creación obtiene `crypto.randomUUID()`. Mientras espera se bloquea doble clic. Si la respuesta se pierde o no es válida, mantiene clave y ofrece confirmar/reintentar el mismo encargo con gesto explícito; sin POST automático. Al confirmar ID y estado válidos, libera la clave y permite un nuevo encargo. La clave pendiente del cliente se conserva solo en RAM de esa página: recargar/cerrar la pierde; antes de iniciar después, revisar historial. No hay recuperación durable del cliente ni sincronización entre pestañas en este incremento.

No reiniciar durante análisis activos. Dirección verifica identidad del proceso, integridad y conteos antes/después. Un reinicio descarta conversación temporal en RAM y cambia token: recargar página. Para revertir interfaz, retirar gesto nuevo y deshabilitar nuevas creaciones, manteniendo servidor y asociación actuales; no arrancar gestor antiguo sobre historial nuevo como reversión supuestamente segura.

## Comprobaciones exigidas

Concurrencia con misma clave → un ID/ejecución; respuesta descartada y confirmación → mismo ID; reinicio abrupto → fallo sin reejecución; claves inválidas/cuerpo extra/token ajeno → rechazo; cancelado/fallido/archivado → no duplicar; cuotas respetadas; registros sin clave compatibles; claves ausentes en exportación; UI sin reenvío automático y bloqueo contra servidor antiguo. Datos sintéticos, sin recuerdos personales.
