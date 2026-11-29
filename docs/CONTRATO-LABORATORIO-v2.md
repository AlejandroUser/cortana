# Laboratorio v2 · trabajos y cancelación

2026-11-15. Mantiene alcance fijo de los dos fixtures, sin parámetros de rutas/comandos ni modelo. Integración opt-in enableSecurityLab y variable de entorno existente.

API autenticada y origen local:
- GET /api/lab/jobs → {items:[job]} (máximo 100 en memoria; orden más reciente primero). Apagado 404.
- POST /api/lab/jobs con {} → 202 {job}. Máximo dos trabajos activos por instancia: 409 si ocupado. Límite de cien registros: 409. Campos extra 400.
- GET /api/lab/jobs/:id → {job}; desconocido 404.
- POST /api/lab/jobs/:id/cancel con {} → 202 {job} mientras cancela, 200 si ya terminal. Desconocido404. Campos extra400. Es idempotente.

job = {id,status,createdAt,finishedAt:null|ISO,result:null|toolResult,error:null|mensajeSeguro}. Estados: running, cancelling, completed, cancelled, failed, timed_out. completed contiene result; ningún otro estado implica éxito. La cancelación solo llega a cancelled después de finalizar el proceso hijo activo. completed/cancelled/failed/timed_out son terminales. No presentar resultado parcial como completo. Herramienta mantiene informes únicos por UUID en .local/lab-runs, fuera de git. El resultado no expone rutas personales ni texto bruto del analizador.

GET health añade securityLabAvailable boolean para UI. Interfaz oculta panel si false/ausente; no crea trabajos por cargar página. Panel independiente del chat con iniciar, estado, cancelar y resultados por encargo; polling solo lectura. Puede aceptar dos solicitudes simultáneas; rechazos/errores visibles, sin reenvío automático de escrituras. Cancelar solicita y espera confirmación terminal, no anticipa éxito. Datos de prueba sintéticos.

Dirección: app.cjs, helper provisional y ejecución. Interfaz: public/. Calidad: tests/ y evidencia. No reiniciar ni acceder a base personal desde áreas. La API síncrona/chat anteriores siguen disponibles, pasan al mismo gestor y comparten límites. UI debe basarse solo en estado confirmado por servidor.

## Ejecución verificada · LAB-07

Cada instancia tiene un gestor y hasta dos procesos activos. Distintas instancias no comparten cupo, pero sus UUID separan artefactos. Bandit y lector son procesos hijos directos ejecutados secuencialmente, sin shell ni runner que cree nietos. Cancelar/timeout envía terminación al hijo activo y espera close antes del estado terminal; una cancelación entre fases impide iniciar la siguiente. Nunca se ejecuta el fixture. Se verificó cierre real de Python con PID inexistente tras cancelación. Esto no constituye sandbox del sistema operativo para herramientas futuras: ninguna herramienta nueva hereda permisos automáticamente.

Los informes se conservan en .local/lab-runs/UUID, incluso parciales cancelados; estos no se ofrecen como resultado completo. No hay limpieza automática acordada. Estado de trabajos en memoria, se pierde al reiniciar; no prometer recuperación del estado al reabrir servidor. Límite cien trabajos por instancia exige reinicio coordinado al alcanzarlo. Salida de hijo acotada a 1 MB, tiempo por encargo 140 s. Se omite stderr bruto de la API.

Lanzador habitual habilita esta herramienta verificada en procesos nuevos; -SinLaboratorio permite desactivarla en un reinicio coordinado. No amplía el alcance fijo a archivos personales o red. La instancia existente se debe reiniciar para aplicar el cambio de variable.

## Actualización LAB-08 · persistencia opcional

La afirmación anterior de estado solo en memoria describe LAB-07. Desde LAB-08 main usa .local/lab-state/jobs.sqlite para conservar los mismos campos job/result, sin cambios del contrato HTTP ni del panel. Instancias creadas con createApp siguen efímeras salvo securityLabPersistence explícito. No se reanuda ningún encargo restaurado: activos sin proceso registrado vivo pasan a failed por interrupción. Propietario o PID de hijo posiblemente vivo bloquea recuperación sin matarlo. Plazo de retención no acordado; sin borrado automático. El límite de cien registros es acumulado en persistencia y reiniciar no lo libera. Ver RESULTADOS-08.md para pruebas y límites.
