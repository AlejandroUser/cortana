# GD-01 · integración y activación

2026-11-16. Usuario solicita continuar pendientes de la revisión Gentle Dot y retomar. Se completa el incremento de encargos sin duplicados, con implementación propia; sin instalar Gentle Dot, otro modelo o dependencias.

## Resultado

Servidor/gestor aceptan clave UUID por cabecera `Idempotency-Key` en creación de trabajos. Misma clave devuelve mismo ID antes de cuota. Asociación persistida antes de ejecutar, conservada tras reinicio y archivo, no expuesta en snapshots/exportación. Historial previo sin clave compatible; claves corruptas/duplicadas bloquean apertura. Esquema SQLite permanece v1; memoria no se migra.

Cliente genera clave por nuevo encargo, mantiene pendiente tras respuesta perdida y ofrece «Confirmar/reintentar el mismo encargo» con gesto manual. No hace reenvío automático. Bloquea inicio si salud no anuncia `securityLabIdempotencyAvailable:true`, conservando lectura/cancelación. Esto protege despliegues con interfaz nueva y servidor anterior.

Contrato: `docs/CONTRATO-LABORATORIO-v4.md`. Interfaz entrega `docs/areas/03-interfaz/ENTREGA-GD-01.md`; Calidad entrega `docs/areas/06-calidad/GD-01.md`. Ambas retomaron después de interrupción por límite de uso. Dirección revisó y repitió pruebas con archivos finales.

## Evidencia

Suite final: `tests/*.test.cjs`, auxiliares Dirección de laboratorio integración/gestor/persistencia/archivo/idempotencia, auxiliares UI06/UI07/UI08/GD01 y seis pruebas del coordinador AG-01: **211/211**, cero fallos, canceladas u omitidas. Incluye nuevas pruebas independientes de Calidad, concurrencia, asociación guardada antes de execute, fallo INSERT sin ejecutar, respuesta perdida, reinicio abrupto, archivo/cancelación/fallo, compatibilidad previa y ausencia de claves en exportación. Pruebas del coordinador AG-01 son simuladas y no validan su calidad con modelo real.

Activación mediante `activar-gd01.ps1`: salud identificada como Cortana, cero trabajos activos comprobados recorriendo historial paginado, PID del propietario SQLite coincidente con puerto4317 y comando de servidor. Detenido únicamente ese proceso e iniciado con capacidades habituales. Conversación temporal descartada por reinicio. `GD01-activacion.json`: ready=true, idempotencyAvailable=true, integridad correcta y conteos de recuerdos/trabajos preservados antes/después. No se imprimieron contenidos ni token. No prueba de igualdad byte a byte de recuerdos.

Ensayo posterior mediante `verificar-gd01-real.cjs` contra4317: dos POST concurrentes y una confirmación posterior con misma clave, mismo ID y exactamente un nuevo registro. Bandit real sobre fixture fijo completado, hallazgos2→0 y modelCalls0. `GD01-smoke.json` conserva solo resultados operativos. Este ensayo añade un trabajo ficticio al historial habitual; no analiza archivos personales. La persistencia tras reinicio está probada con base sintética, no mediante un segundo reinicio de la instancia habitual.

Interfaz comprobada con DOM simulado y código real, no con navegador en esta entrega. La revisión independiente no detectó defecto concreto dentro del alcance; no constituye auditoría completa.

## Límites y pendientes

- Solo creación por `/api/lab/jobs` con clave; clientes sin clave y otras rutas mantienen comportamiento previo.
- Clave pendiente del cliente solo en RAM: cerrar/recargar pierde la asociación del cliente. Consultar historial antes de iniciar de nuevo; servidor sigue conservando su asociación.
- Una instancia efímera solo conserva claves hasta cerrarse. Restaurar historial viejo, borrarlo o usar un gestor anterior puede perder la protección. No garantía universal de ejecución exactamente una vez.
- No caducidad/borrado nuevo; conservación ligada al registro existente. Plazo de retención continúa sin acordar. No ampliación de permisos, conectores, voz, Internet o autoejecución de agentes.
- Pendiente comprobación del gesto en navegador. Futuros usuarios/parámetros requieren huella y ámbito explícitos.
- Tauri, resúmenes automáticos y segundo motor siguen como propuestas condicionadas; no se instalan por terminar GD-01. AG-02 conserva pendiente diagnóstico de los especialistas que no produjeron informes válidos.

Reversión: deshabilitar nuevas creaciones/interfaz de confirmación conservando servidor e historial actuales. No volver a un gestor antiguo sobre este historial como si preservara asociaciones. Ver contrato v4.
