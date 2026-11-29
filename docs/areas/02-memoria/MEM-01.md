# MEM-01 · Contrato académico mínimo

2026-11-15. Entrega documental según `../00-direccion/DIRECTRICES-01.md`. Propuesta técnica para revisión de Dirección; ninguna llamada o tabla de este documento está implementada. Errores, repasos y programación quedan fuera de esta entrega.

## Registro de partida

Raíz: `C:/Users/user/Desktop/mecatronica/02-proyectos/cortana/`. SHA-256 registrados antes de editar; los dos registros del área se releyeron antes del cambio.

| Ruta relativa | SHA-256 inicial |
|---|---|
| docs/areas/02-memoria/ESTADO.md | F515C22C4DDF94B562A589C3BAE92A8AE9CB4834B7B664279193380790E0B8A5 |
| docs/areas/02-memoria/BACKLOG.md | 6AADC680309590645CE1348D389FD08B86F30B8206CA8BF450FA1D7F2CFD2F7D |
| src/memory.cjs | FBE1E7D88ABC810F7287128551A89228FEF466895A7B5E91BFFF1EFC7D7E14AE |
| storage/schema.sql | 0C4D61EA5BFD2662BE8BFFF5B6086761EDD329BC4866FC2EC2F34CF735209102 |
| docs/areas/00-direccion/DIRECTRICES-01.md | 5E3193FC40E4FF6EEEFBC1BB16A1E484DD7DFF082D75F4B5AF810ECBA2F8C351 |

`MEM-01.md` no existía: archivo nuevo. Código y esquema releídos: siguen sin entidades académicas ni migrador incremental. `package.json` ahora declara 0.3.1; la discrepancia del diagnóstico inicial queda resuelta por otra área.

## Modelo y reglas

| Entidad propuesta | Campos y restricciones |
|---|---|
| Materia | `id` opaco generado por servidor; `name` no vacío, máximo 100 caracteres; `period` opcional, máximo 100 |
| Tema | `id` opaco; `subject_id` obligatorio y existente; `name` no vacío, máximo 100 |
| Nota | `memory_id` como clave única y referencia a recuerdo existente; `topic_id` obligatorio y existente |

Un recuerdo académico puede tener cero o una clasificación; un tema tiene una materia. Nota significa enlace, no copia de contenido. El recuerdo conserva contenido, fuente, evidencia, confirmación, estado y fechas. No se modifica `scope` para codificar IDs. Las relaciones de clasificación no son relaciones de procedencia en `memory_dependencies`.

Solo se enlazan recuerdos de categoría `academic`, activos, confirmados y recuperables. No se activa un candidato ni se cambia categoría al enlazar. Crear nombres o clasificar exige acción explícita del usuario; una sugerencia del modelo no ejecuta escrituras. Se permiten nombres repetidos: los IDs definen identidad; la interfaz muestra materia y período para desambiguar. Renombrar no cambia IDs. Cambiar de tema requiere reclasificación explícita; no mover temas entre materias en este mínimo.

Recuerdos sin enlace continúan funcionando como generales, incluidos los académicos anteriores. No se clasifican por palabras, `scope`, historial o modelo durante la migración. Una nota vencida conserva su enlace almacenado, pero no es recuperable; clasificar no modifica vigencia.

## Llamadas propuestas al servidor

Rutas nuevas bajo `/api/academic`; nombres sujetos a revisión de Dirección. Heredan protección local/origen y validación del servidor actual. Todas las escrituras proceden de una acción explícita, sin herramientas autónomas del modelo. Respuestas de error no incluyen contenido personal en logs.

| Operación propuesta | Entrada y salida |
|---|---|
| `POST /subjects` | `{name,period?}` → 201 `{subject:{id,name,period}}` |
| `POST /topics` | `{subjectId,name}` → 201 `{topic:{id,subjectId,name}}` |
| `PUT /notes/:memoryId` | `{topicId}` → 200 `{note:{memoryId,topicId,subjectId}}`; repetición del mismo enlace no duplica filas; otro tema reemplaza el enlace explícitamente |
| `DELETE /notes/:memoryId` | Retira solo clasificación, nunca contenido; 204 incluso si ya no hay enlace |
| `GET /notes?subjectId=S&topicId=T&q=Q` | 200 `{items:[{memoryId,subjectId,topicId,content,source}],limit:8}`; `q` opcional y máximo 2000 caracteres |

El prefijo completo de cada ruta es `/api/academic`. IDs mal formados o campos inválidos → 400; referencia inexistente en escritura → 404; categoría/estado incompatible → 409, sin mutación. Corrección y olvido del contenido conservan `PATCH`/`DELETE /api/memories/:id`, integrados por Dirección. No se propone borrar materias o temas con contenido en este mínimo.

Filtro: exigir al menos `subjectId` o `topicId`. Si llegan ambos, deben coincidir entre sí. ID bien formado inexistente o pareja incompatible en consulta → 200 con `items:[]`; nunca búsqueda global de respaldo. Sin ámbito → 400 `ACADEMIC_SCOPE_REQUIRED`. Dentro del ámbito, aplicar primero recuperabilidad y después coincidencia de palabras normalizadas y límite ocho; con `q` vacío listar por creación descendente e ID ascendente. Con consulta no vacía exigir coincidencia y ordenar por puntuación, creación descendente e ID ascendente. No usar la excepción actual de «estudi/recuerd» para admitir otras materias o notas sin coincidencia.

Los recuerdos generales solo entran por la recuperación general actual; no se añaden a una respuesta académica filtrada. El contrato de contexto debe recibir IDs de ámbito explícitos y conservar límites actuales del servidor (seis fragmentos, hasta 450 caracteres por contenido), incluso si hay más resultados. Una petición conversacional sin ámbito puede mantener búsqueda general actual, pero debe presentarse como general; no afirmar que ya filtró una materia. Interpretar nombres ambiguos requiere elección del usuario, nunca elegir el primer resultado.

## Corrección y olvido

Corrección de contenido: capturar el enlace original, calcular derivados, borrar texto anterior y derivados, crear nuevo recuerdo y trasladar únicamente el enlace de la raíz al nuevo ID, todo en una transacción. La corrección mantiene tema salvo reclasificación explícita separada; no transfiere enlaces de derivados eliminados. Una nota derivada de varios padres desaparece al eliminar uno de ellos; los otros padres sobreviven. No conservar copia del texto viejo en historial de notas.

Olvido: borrar recuerdo raíz y derivados según procedencia, y retirar todos sus enlaces por referencia; conservar materia/tema aunque queden vacíos. Registrar exclusiones por ID sin contenido. Un fallo revierte recuerdos, enlaces y exclusiones juntos. Tras commit, Dirección invalida sesiones y respuestas en vuelo como en la aplicación actual; una respuesta anterior no puede reutilizar el texto corregido/olvidado. Desclasificar también debe invalidar contexto académico para que el ámbito anterior no reutilice esa nota. No se promete borrado físico seguro. Olvido masivo de materia/tema requiere otro diseño de vista previa y confirmación; no forma parte de estas rutas.

## Ejemplos sintéticos y aceptación para Calidad

Los alias siguientes solo facilitan lectura; pruebas futuras usarán IDs opacos válidos. Materias S1 «Circuitos ficticios» y S2 «Control ficticio»; temas T1 y T2 llamados ambos «Modelos», pertenecientes respectivamente a S1 y S2. Recuerdos académicos confirmados R1 «Modelo resistivo ficticio» y R2 «Modelo dinámico ficticio», enlazados a T1 y T2. G1 es un recuerdo académico general sin enlace.

| Caso | Resultado exigido en pruebas futuras |
|---|---|
| Consultar S1 con `q=modelo` | Solo R1; R2 y G1 excluidos aunque coincidan |
| Consultar T2 sin materia | Solo R2; el servidor deriva S2 por la relación, no por el nombre |
| Consultar ID inexistente o pareja S1/T2 | Lista vacía, sin respaldo global; escritura a ese ID falla sin mutación |
| Consultar sin ámbito o con `q=estudiar` | Sin ámbito falla; palabra general no salta filtro ni requisito de coincidencia |
| Enlazar R1 dos veces / reclasificarlo en T2 | Una fila; después solo aparece en S2. Sin acción explícita no se escribe |
| Candidato, vencido, archivado o derivado de padre vencido | No aparece por coincidencia ni por consulta vacía |
| Corregir R1 → R3 con un derivado D1 enlazado | Solo R3 hereda T1; R1/D1 y enlaces antiguos desaparecen; texto viejo no se recupera |
| Olvidar R3 con derivado de padres R3 y P1 | R3 y derivado desaparecen con sus enlaces; P1 y su clasificación sobreviven; T1/S1 permanecen |
| Fallo después del borrado y antes de crear/enlazar reemplazo | Rollback íntegro; no nuevo ID recuperable ni enlaces huérfanos |
| Reabrir base temporal / respuesta en vuelo | Corrección/olvido persisten; integración descarta respuesta antigua y limpia contexto |
| Desclasificar R2 | Recuerdo sigue general, deja de aparecer en S2; contexto académico invalidado |
| Más de ocho notas y textos largos | Orden determinista, máximo ocho recuperadas y seis fragmentos acotados en contexto |

## Migración reversible: requisito futuro

Proponer versión 2 aditiva con tablas de materias, temas y enlaces; no alterar contenido ni clasificar filas v1. Antes de activar, Calidad debe probar sobre SQLite sintético temporal: v1 con recuerdos generales y dependencias → aplicar v2 transaccionalmente → comprobar integridad y contenidos idénticos → poblar enlaces sintéticos → revertir únicamente tablas/índices nuevos y versión → verificar lectura v1 sin pérdida de recuerdos, exclusiones o eventos. Probar reintento y fallo intermedio sin esquema parcial.

La reversión elimina metadatos académicos creados en v2: debe previsualizar esa pérdida y exigir decisión explícita antes de ejecutarse sobre datos reales. No restaurar una copia antigua de recuerdos para revertir: podría resucitar contenido olvidado. Antes de cualquier futura migración real, Dirección debe acordar inventario/protección de copias y reaplicación de exclusiones. El constructor actual no es un migrador: se necesitará punto de integración explícito y control de versión, sin ejecutar DDL por importación.

## Evidencia, límites y siguiente paso

Revisión documental contra `src/memory.cjs`, `storage/schema.sql` y directrices MEM-01. Casos revisados como contrato; no se ejecutaron pruebas, migraciones, llamadas HTTP ni consultas a bases. No se consultaron `data/` ni logs; no se modificó código, documentos comunes o servicios. Dirección debe revisar rutas, política de ámbito y transacciones antes de encargar implementación; Calidad convierte la tabla en pruebas sintéticas en su área. Errores, repasos, programación y olvido masivo siguen diferidos.
