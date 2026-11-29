# Integración académica v1

2026-11-15. Usuario solicita integrar memoria e iniciar Cortana. Migración/activación coordinadas por Dirección tras pruebas. No borrar/renombrar recuerdos ni clasificarlos automáticamente. Factory createApp recibe enableAcademic=false por defecto; true llama enableAcademic explícitamente. Salud devuelve academicAvailable booleano; interfaz oculta capacidad ausente/false. Lanzador habitual habilitará tras aceptación, sin tocar voz.

## HTTP autenticado/origen local

Prefijo /api/academic, desactivado → 404. GET /subjects → {items}; POST /subjects {name,period?} →201 {subject}. GET /topics?subjectId= → {items}; POST /topics {subjectId,name} →201 {topic}. PUT /notes/:memoryId {topicId} →200 {note,contextCleared:true}; DELETE misma ruta →200 {ok:true,contextCleared:true}. Se usa 200 JSON en DELETE para compatibilidad de api() del cliente (reemplaza 204 propuesto). GET /notes?subjectId=&topicId=&q= → {items,limit:8}. Reglas/errores de módulo MEM-02; status/code de dominio fijos y mensaje público en español. GET /api/memories añade academicNote:{subjectId,subjectName,period,topicId,topicName}|null por tarjeta, solo cuando capacidad activa. Categoría academic indica elegibilidad básica; servidor valida vigencia/confirmación.

Crear materias/temas no clasifica recuerdos. Clasificar/desclasificar limpia sesiones e invalida flujos en vuelo después de commit; corrección/olvido existentes conservan regla. No endpoint para migrar/rollback o borrar materias/temas.

## Chat JSON y progresivo

Cuerpo añade opcional `academic:{subjectId,topicId?}`; ausencia es general. Objeto inválido, IDs inválidos o capacidad desactivada → error; nunca convertir silenciosamente a general. Materia obligatoria en chat, tema opcional; referencias inexistentes/incompatibles →404/400 antes del motor. Recuperación académica usa academicRelevant sobre primeros 2000 caracteres de message para búsqueda, mensaje completo sigue al modelo. Sin coincidencias: cero recuerdos, sin respaldo general. Se mantienen seis fragmentos de hasta 450 caracteres.

Servidor vincula historia a clave canónica `general` o materia/tema; mismo session con ámbito diferente descarta historia previa antes de generar. Petición busy sigue 409 aunque cliente cambie ámbito. Commit conserva clave de ámbito. Cambio en UI genera UUID nuevo y limpia conversación visible, conserva borrador; no necesita reset global.

Salida normal y complete progresivo añaden academicScope:null|{subjectId,subjectName,period,topicId:null|string,topicName:null|string}. Fuentes siguen [{id,scope}] con rótulo académico legible; no afirman que hubo recuerdos si lista vacía. Modelo recibe ámbito explícito; selección no significa exactitud garantizada de respuesta académica.

«recuerda:» sigue guardado explícito general sin clasificación automática incluso si está elegido académico. Cliente explica que clasificar es acción separada. Devuelve academicScope capturado; guardado limpia contextos como antes. Formulario de memoria actual permanece compatible.

## UI-05

Implementar diseño UI-04 sobre este contrato; solo public/. Selector General/Académico + materia/tema etiquetados; crear materia/tema con formularios, estado y campos conservados tras fallo; no prompt para nombres nuevos. Tarjeta academic → acción explícita Asignar al tema seleccionado; rótulo destino visible, advertir si sustituye vínculo; quitar clasificación conserva recuerdo. Bloquear cambios de ámbito/escritura académica mientras busy en esta página; servidor mantiene invalidación entre pestañas. No guardar nombres de materias reales por suposición. Nombres iguales diferenciables mediante período e ID corto visual, ID completo lógico.

Cliente progressiveChat recibe opcional último argumento academic; cuerpo añade campo solo si existe. Parser progresivo admite academicScope opcional como metadato, no cambia texto/commit. Capturar selección al enviar y mostrar ámbito asociado; no leer selector cambiado después como origen de respuesta. Salud y lectura de listas no migran por sí mismas.

## QA-07

Pruebas persistentes en tests/: protección/capacidad apagada, CRUD acotado, clasificación/reclasificación/desclasificación, errores, ámbitos homónimos, filtro estricto, mensaje sin coincidencia, fuente correcta y límite; historial JSON/progresivo aislado al reutilizar session entre ámbitos; escrituras invalidan flujos; guardar recuerda no clasifica. Matriz DOM/UI y prueba real aislada antes de activar base habitual. Dirección edita src/app.cjs/lanzador/documentos; Memoria conserva almacenamiento; no colisiones.
