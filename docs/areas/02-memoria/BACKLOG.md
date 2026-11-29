# Backlog · Memoria y aprendizaje

## Voz/sonido · 2026-11-20

| ID | Pendiente | Estado | Criterio de cierre |
|---|---|---|---|
| VS01 | Investigar Dora y alternativas españolas | Entregado documentalmente | VOZ-SONIDO-01.md con fuentes oficiales, corpus ficticio, métricas, repositorios/skills y límites |
| VS02 | Coordinar ensayo con 04 y Dirección | Pendiente | Control activo identificado, dos candidatos/licencias y ventana acordados antes de editar código o cambiar voz |
| VS03 | Evaluar audios PC/Android | Propuesto, sin ejecutar | Archivos/hash, tabla medida y escucha documentada; elección explícita y reversión |

## Actualización MEM-02 · 2026-11-15

- Corrección de versiones solicitada por Dirección: entregada con validación previa a idempotencia en enable/rollback y seis grupos sintéticos aprobados; hashes en MEM-02.md. Pendiente aceptación de Dirección/Calidad; suite completa no repetida por esta área para este cambio puntual.

- MEM-01: diseño aceptado por Dirección según registros raíz; conservado como antecedente.
- MEM-02: módulo y migración opt-in entregados con comprobador propio y hashes en MEM-02.md. Cinco grupos sintéticos y 17/17 regresiones de memoria/aplicación aprobados en esta revisión.
- Pendiente concreto: Calidad ejecuta QA-06; cierre exige matriz oficial y revisión de Dirección, sin datos reales. Dirección integra servidor/contexto antes de habilitar uso académico. La base habitual no se migró.
- Reversión de metadatos implementada y probada en sintético; procedimiento para datos reales continúa pendiente de Dirección. Errores, repasos y programación no implementados.

## Backlog inicial conservado

Actualizado: 2026-11-15. Este registro conserva la propuesta inicial; no describe funciones activas. MEM-01 de Dirección acota la entrega vigente a materia → tema → nota y corrección/olvido; contrato entregado en `MEM-01.md`, pendiente de revisión. Errores, repasos y programación se difieren. Responsabilidad del área según `docs/EQUIPO.md`, sin fechas de entrega acordadas.

| ID | Pendiente | Estado | Criterio de cierre |
|---|---|---|---|
| M01 | Especificar esquema académico mínimo y ejemplos sintéticos | Entregado como documento MEM-01; pendiente de revisión de Dirección | Contrato en MEM-01.md con campos, llamadas propuestas, filtros, corrección/olvido, ejemplos y requisito de migración reversible futura; sin SQL aplicado ni datos reales |
| M02 | Acordar recuperación estricta por materia y tema | Pendiente de M01 y Dirección técnica | Contrato distingue filtro de ámbito y orden por relevancia; consulta ambigua no mezcla materias silenciosamente; límites de contexto explícitos |
| M03 | Diseñar compatibilidad y migración reversible | Pendiente de M01 y Dirección técnica | Versionado, validación previa, reversión y tratamiento de recuerdos generales definidos; ninguna clasificación automática presentada como confirmada |
| M04 | Acordar pruebas e implementar módulo en encargo posterior | Pendiente de autorización de siguiente entrega y Calidad | Matriz ejecutada sobre bases temporales, regresiones aprobadas y evidencia registrada antes de integrar |
| M05 | Conciliar política documentada y capacidades reales | Pendiente de coordinación con Dirección técnica | Propuesta de cambios al documento común separa política pendiente, historia y funciones verificadas; no fija retenciones sin decisión del usuario |

## M01 · Primer esquema académico propuesto

Historia de la propuesta inicial: el contrato vigente para revisión está en `MEM-01.md`. Los campos y casos de errores/repasos siguientes no forman parte de la entrega MEM-01.

IDs opacos estables; nombres de materia/tema no se usan como claves. No presupone materias reales del usuario.

| Entidad | Campos mínimos propuestos | Relación y regla |
|---|---|---|
| Materia | id, nombre, período opcional | El período evita confundir cursos repetidos; sin fechas inventadas |
| Tema | id, materia_id, nombre | Pertenece a una materia; nombres iguales en materias distintas son válidos |
| Nota académica | memory_id, tema_id, tipo: apunte/error/pendiente | Contenido, fuente, confirmación y vigencia siguen en `memory_items`; no duplicar texto personal |
| Error | memory_id de nota tipo error, corrección_memory_id opcional, estado: pendiente/resuelto | Registrar como error del usuario solo por confirmación explícita; enlazar una corrección no prueba dominio |
| Repaso | id, nota_memory_id, fecha prevista opcional, realizado_en opcional, resultado declarado opcional | No programar notificaciones ni inferir aprendizaje. Fecha y resultado solo si se aportan o confirman |

Inicialmente una nota tiene un tema; los recuerdos generales actuales siguen siendo válidos sin clasificación. Las etiquetas enlazan recuerdos, no son automáticamente derivados semánticos. Una explicación o resumen que use otro recuerdo sí necesita dependencia de procedencia.

Guardar un error, resultado o fecha requiere solicitud/confirmación explícita; una respuesta del modelo puede ofrecer una propuesta sin persistirla. No activar algoritmos de repaso ni limpieza automática. Corregir una nota debe retirar derivados obsoletos y definir transaccionalmente qué relaciones se trasladan al nuevo ID. Resolver un error no borra su contenido por sí solo.

Olvidar una nota debe purgar su contenido y derivados, retirar enlaces/repasos dependientes y limpiar contexto mediante el contrato de la aplicación. Olvidar un tema o materia requiere definir y mostrar primero el alcance cuando sea amplio o ambiguo; no borrar recuerdos ajenos por compartir palabras. No prometer borrado físico seguro ni eliminación de copias externas.

## Matriz de aceptación propuesta

Pruebas futuras con fixtures sintéticas en `:memory:` o directorios temporales; nunca con `data/`. Calidad mantiene `tests/`; esta área propone casos y contratos.

1. Dos materias con un tema homónimo: el filtro por IDs devuelve solo notas del ámbito pedido; ámbito inexistente devuelve vacío. Una consulta sin materia no elige una por suposición.
2. Guardado sin confirmación y propuesta generada por modelo: no quedan recuerdos activos ni errores atribuidos al usuario. «No guardes» no genera contenido persistido.
3. Candidatos, archivados, vencidos y derivados de fuentes no disponibles: quedan fuera incluso con coincidencia exacta. El límite de contexto no se elude por tener más notas académicas.
4. Corrección con derivados y repaso: desaparece el texto previo de recuperación, se preserva solo la clasificación acordada y no quedan enlaces huérfanos. Un fallo inyectado revierte toda la operación.
5. Olvido de nota con derivados de varios niveles: elimina los afectados y conserva padres independientes; eventos y exclusiones no contienen texto. Tras cerrar/reabrir una base temporal, lo olvidado no reaparece.
6. Olvido de materia ambiguo: vista de alcance sin mutación; ejecución explícita afecta solo el conjunto confirmado. Una restauración futura respeta IDs excluidos antes de incorporar contenido.
7. Repaso: sin fecha acordada no se inventa vencimiento; completar requiere resultado declarado y no equivale automáticamente a dominio. Revisar o consultar no borra ni renueva vigencia.
8. Integridad: rechazar referencias inexistentes y ciclos transitivos de procedencia; al corregir/olvidar, la integración invalida contexto y descarta respuestas en vuelo. Probar con motor simulado y señalar ese límite.

Aceptación de M01: diseño y casos cubren estas reglas, mantienen recuerdos generales compatibles y explicitan los contratos pendientes con Dirección técnica, Interfaz y Calidad. Implementación y migración quedan para otra entrega coordinada.
