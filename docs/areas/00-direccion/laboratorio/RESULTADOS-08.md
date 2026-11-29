# LAB-08 · Historial persistente de trabajos

2026-11-15, Bogotá. Continuación autorizada. Historial propio SQLite en .local/lab-state/jobs.sqlite, separado de data/cortana.sqlite y fuera de git. Solo IDs, estados, fechas y resultados sintéticos; sin conversación, credenciales o recuerdos personales. Se preserva salida del analizador en .local/lab-runs/UUID.

## Comportamiento

createLabManager recibe persistenceFile opcional; tests/demos siguen efímeros salvo elección explícita. main activa almacenamiento para instancia habitual. Se registra encargo antes de ejecutar; resultado final se persiste antes de confirmar éxito. Fallo de almacenamiento impide nuevos encargos y no confirma resultado. Snapshots son copias, sin referencias mutables al gestor.

Propietario protegido mediante transacción SQLite y PID: otro gestor vivo bloquea apertura. Tras caída, running/cancelling pasan a failed con mensaje de interrupción, sin reanudarse. Si un child_pid registrado podría seguir vivo, se rechaza apertura y requiere revisión; no se mata un PID antiguo. Versiones desconocidas y JSON corrupto fallan sin migración silenciosa. Esto no identifica inequívocamente procesos: PID reutilizado puede bloquear conservadoramente; hay ventana de caída entre spawn y registrar PID y no es supervisor universal de árboles.

Sin borrado ni limpieza automática. Límite de cien registros ahora acumulado y persistente, no se evade reiniciando; si se alcanza, se requiere diseñar archivo/paginación sin borrar evidencia. Plazo de retención y mecanismo de archivo siguen pendientes de acordar; no presentarlos como política aprobada. No cifrado adicional del historial de prueba.

## Verificación

Dirección ejecuta suite final con tests/*.test.cjs, integración, gestor, persistencia y UI-06: **159/159**, sin fallos u omisiones. Cinco nuevas pruebas propias: restauración de resultado y copia inmutable, propietario vivo, salida abrupta real de proceso Node ficticio seguida de recuperación sin reejecución, bloqueo ante PID activo y versión ajena/fallo persistido. QA-09 aporta seis pruebas aprobadas y revisión acotada sin defecto concreto; incluye fallo de INSERT que impide execute. Se mantienen pruebas de cancelación real y dos gestores con artefactos separados.

En instancia habitual:
1. conservar-trabajos.cjs transfirió dos trabajos terminales del servidor anterior al almacén, sin leer memoria personal y sin transferir activos.
2. Reinicio controlado; dos trabajos restaurados y todos terminales, ready=true y conteo de recuerdos conservado.
3. Encargo nuevo ejecutado hasta completed; segundo reinicio sin trabajos activos; GET del mismo ID conserva completed y result.jobId idéntico. ready=true y conteo de recuerdos conservado otra vez.

Ambos reinicios comprueban identidad Cortana/puerto/proceso Node antes de detener únicamente app.cjs. Conversación temporal sigue siendo efímera y fue limpiada; recuerdos no modificados por esta entrega. No inspección de su contenido ni nueva migración de memoria. URL habitual http://127.0.0.1:4317.

## Límites y siguiente entrega

No prueba corte eléctrico, corrupción física, fallos de toda escritura ni autenticidad ante edición maliciosa local. No entrenamiento del modelo, escaneo general, API o nueva cuenta. Solo el laboratorio ficticio está habilitado. QA-08 anterior cerrado sin defecto urgente en su alcance; evidencia de procesos corresponde a Dirección.

Próximo: exportación/archivo explícito y límite de historial con paginación; ampliar evaluación de interpretaciones del modelo antes de nuevas herramientas. No borrar informes automáticamente ni conceder acceso a proyectos personales por acumulación de puntos.
