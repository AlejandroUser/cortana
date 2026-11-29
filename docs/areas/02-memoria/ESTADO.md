# 02 · Memoria y aprendizaje

Actualizado: 2026-11-20.

## Encargo vigente · investigación de voz y sonido

Usuario asigna expresamente investigación de voz al chat 02 mediante Dirección. Entregado `VOZ-SONIDO-01.md`: Kokoro ef_dora, Piper y MeloTTS, repositorios/skills evaluados, corpus ficticio y protocolo de calidad/latencia/reproducción PC/Android. Fuentes oficiales consultadas; sin ejecución ni escucha. Chatterbox se pospone por aviso actual de retirada del autor.

Propuesta: comparar Dora y Piper primero. No hay ganador ni voz activa identificada por esta revisión. Antes de código/descargas/cambio de voz, 04 y Dirección deben acordar candidatos, control actual y ventana; entrega disponible en registros, sin mensaje ni recepción acreditada. No se modificaron código, servicios o datos personales. El encargo no reasigna src/voice/.

## Estado vigente · MEM-02

Corrección posterior solicitada por Dirección (2026-11-15): enable/rollback validan conjunto exacto [1] o [1,2] antes de ramas idempotentes; versiones ajenas se rechazan sin mutación. Comprobador actualizado: seis grupos sintéticos aprobados. Hashes nuevos y evidencia en MEM-02.md; pendiente revisión de Dirección/Calidad. La suite previa no se presenta como comprobación posterior de este cambio.

Almacenamiento académico implementado bajo encargo docs/DIRECTRICES-MEMORIA-VOZ-01.md: migración v2 explícita/idempotente, materias/temas, clasificación manual y recuperación estricta; corrección traslada enlace raíz y olvido purga enlaces afectados. Reversión explícita de metadatos disponible solo con confirmación de pérdida. Constructor no habilita ni migra automáticamente.

Entrega y hashes en `MEM-02.md`; código en src/memory.cjs, src/learning/academic.cjs y storage/academic-v2.sql. Comprobador auxiliar: cinco grupos sintéticos aprobados; regresión de memoria/aplicación 17/17 en revisión actual, tras escalación por bloqueo EACCES local. Sin base habitual ni servicio modificados. No hay endpoints/UI académicos integrados por esta área.

Siguiente paso: QA-06 y revisión/integración de Dirección. Sin bloqueo de implementación del módulo. Los apartados siguientes conservan el diagnóstico y diseño anteriores; no sustituyen esta entrega vigente. Errores, repasos y programación siguen diferidos.

## Responsabilidad y límites

Recuerdos explícitos, recuperación, corrección, olvido y organización académica por materias, temas, errores y repasos. Según `docs/EQUIPO.md`, la implementación futura corresponde a `src/memory.cjs`, `storage/` y futuros `src/learning/`. El encargo inicial creó los dos registros de esta área. El encargo posterior MEM-01 permite concretar el contrato documental en esta área; no implementar funciones, migrar bases ni modificar documentos compartidos.

## Diagnóstico observado

- `src/memory.cjs` guarda recuerdos explícitos con categoría, alcance, fuente y confirmación; corrige sustituyendo el registro y elimina derivados mediante relaciones, dentro de transacciones. No expone organización académica estructurada.
- La recuperación puntúa coincidencias de palabras en contenido y alcance, con máximo de ocho entradas. Consultas que contienen «estudi» u otras expresiones generales admiten registros sin coincidencias. `scope` es texto libre, no un filtro estricto por materia: existe riesgo de mezclar temas.
- `storage/schema.sql` excluye de recuperación registros no activos, sin confirmar, vencidos y sus derivados. Tiene procedencia y exclusiones por ID olvidado, pero no tablas de materias, temas, errores o repasos. Solo rechaza ciclos directos; un servicio futuro de dependencias deberá impedir ciclos transitivos.
- El constructor inicializa una base sin `memory_items`; no aplica migraciones incrementales a bases existentes. Cualquier ampliación necesita estrategia coordinada y reversible antes de tocar datos reales.
- `docs/MEMORIA.md` mezcla política propuesta e historia: su afirmación de que los servicios no existen quedó superada parcialmente por el código actual. Plazos, candidatos, fijación y limpieza automática no deben darse por activos ni aprobados.
- `src/app.cjs` identifica v0.3.1 e invalida sesiones y respuestas en vuelo tras corrección/olvido; limita el contexto a seis recuerdos y 450 caracteres por contenido. `package.json` aún declara 0.3.0. `docs/REVISION-v031.md` registra diecisiete pruebas aprobadas y uso de qwen3:4b-instruct; no se reejecutaron pruebas ni se consultó la instancia en este encargo.

## Fuentes locales consultadas

Registros raíz de Mecatrónica: `AGENTS.md`, `README.md`, `ESTADO.md`, `TAREAS.md`, `DECISIONES.md`. En Cortana: `docs/EQUIPO.md`, `src/memory.cjs`, `storage/schema.sql`, `docs/MEMORIA.md`, `package.json`, `docs/REVISION-v031.md`, `tests/schema.test.cjs`; inspección dirigida de `src/app.cjs` y `tests/app.test.cjs`. Las rutas de Cortana son relativas a su raíz. No se consultaron `data/` ni logs personales.

## Próximo entregable propuesto

MEM-01 entregado documentalmente en `MEM-01.md`: materia → tema → nota enlazada, filtro estricto, rutas propuestas, corrección/olvido transaccionales y casos sintéticos. Pendiente de revisión de Dirección; no implementado. Errores, repasos y programación quedan diferidos según DIRECTRICES-01, que acota la propuesta inicial de BACKLOG.md.

Partida y hashes registrados en MEM-01.md antes de actualizar estos registros. Se releyeron fuentes y registros; `package.json` ya declara 0.3.1, por lo que la discrepancia del diagnóstico inicial es histórica. No se reejecutaron pruebas ni se consultó la instancia. Verificación de esta entrega limitada a contenido documental y hashes; la prueba reversible de migración se exige para un encargo futuro.

Siguiente paso: revisión del contrato por Dirección y preparación de pruebas por Calidad antes de autorizar implementación académica. No hay bloqueo documental pendiente.

## Dependencias y pendientes

- Dirección técnica: acordar contratos compartidos, presupuesto de contexto y futura integración/migración; solo esa área coordina reinicios.
- Calidad: acordar pruebas de regresión y nuevas pruebas en SQLite temporal con datos sintéticos.
- Interfaz: presentar materia, tema, procedencia y alcance de borrado sin cambios desde esta área.
- Usuario: materias reales y preferencias de repaso pendientes; no se infieren a partir de conversaciones o datos privados.
- Sin bloqueo para redactar el diseño sintético. No hay fechas de entrega comprometidas.
