# Memoria: selección, vigencia y olvido

Política inicial propuesta. Los plazos son decisiones de producto ajustables, no duraciones científicamente óptimas. No hay limpieza automática en ejecución. La política debe aprobarse antes de aplicarla a información real.

## Qué recordar

Guardar la mínima información útil para una necesidad futura, con fuente y alcance. La orden «recuerda…» permite crear un recuerdo confirmado de contenido admisible. Otras frases pueden generar candidatos, sin usarlos como hechos hasta revisarlos. Inferencias, contenido externo y afirmaciones del asistente no se convierten en hechos del usuario automáticamente. Cada recuerdo indica si es declarado por el usuario, verificado con fuente externa o inferido; un candidato inferido no se activa sin aclaración.

| Tipo | Ejemplo | Tratamiento propuesto |
|---|---|---|
| Perfil y preferencias | Ciudad, idioma, estilo de respuesta | Confirmar antes de activar; revisar a los 180 días, sin caducidad automática |
| Rutina | Horario habitual de universidad | Confirmar alcance y días; revisar a los 30 días; no convertir «hoy» en hábito |
| Académico | Duda, error o tema pendiente | Conservar para recuperación; revisar tras 30 días o al terminar curso; no borrar por desuso |
| Proyecto | Decisión o pendiente | Conservar mientras sea útil; revisar al cerrar; archivar antes de plantear eliminación |
| Episodio temporal | Cambio de plan de hoy | Vencer al terminar su validez declarada; si no es clara, preguntar |
| Contexto volátil | Pronóstico o noticia | Caducidad obligatoria; propuesta base de 24 horas para clima y 7 días para noticias; refrescar antes de usarlos como actuales |
| Candidato sin confirmar | Posible preferencia | Excluir de respuestas; caducar tras 7 días como propuesta |
| Conversación y audio | Intercambio completo o grabación | No conservar por defecto en la memoria de largo plazo; audio solo para procesar la interacción |
| Secretos o datos sensibles | Contraseñas, tokens, datos de salud, identificadores financieros | Fuera de la memoria v0.1. Secretos solo en almacén de credenciales separado; ampliar datos sensibles requiere diseño y consentimiento específicos |

La caducidad de una noticia no prueba que dejó de importar: si motivó una decisión, conservar una nota de decisión con su fuente y comprobar su vigencia. No copiar el artículo completo.

## Ciclo de vida

```mermaid
flowchart LR
    A[Contenido recibido] --> B{¿Es útil y admisible?}
    B -->|No| C[No persistir]
    B -->|Sí| D[Candidato]
    D -->|Confirmación| E[Activo]
    D -->|Caducidad o rechazo| F[Fuera de recuperación]
    E -->|Corrección| G[Anterior sustituido + nuevo confirmado]
    E -->|Fin de vigencia| F
    E -->|Fin de proyecto| H[Archivado]
    H -->|Restaurar y revisar vigencia| E
    F --> I[Vista previa de limpieza]
    I -->|Política aprobada o orden explícita| J[Purga y revisión de copias]
```

## Reglas importantes

- «Hoy no voy a clase»: episodio de hoy; no borra el horario habitual.
- «Mi horario cambió»: pedir días y vigencia si faltan; sustituir el dato anterior y retirar derivados afectados.
- «No guardes esto»: no escribir candidatos, transcripción persistente, resúmenes ni registros de contenido; para temas ya enviados a terceros explicar los límites.
- «¿Qué recuerdas de mí?»: listar recuerdos, fuentes, estado y plazos, con opción de corregir, fijar o eliminar.
- «Olvida X»: si el alcance es claro, retirar X y sus derivados de recuperación inmediatamente y ejecutar el borrado cuando exista el servicio. Si afecta un tema amplio, mostrar alcance y preguntar. Una fuente olvidada no se reimporta automáticamente: mantener solo identificador opaco de exclusión, sin el contenido eliminado.
- «Fija esto»: impide eliminación por limpieza rutinaria; no convierte un dato vencido en vigente ni lo protege de una orden explícita de borrado.
- Frecuencia de consulta sirve para ordenar, nunca para concluir por sí sola que algo debe eliminarse. Una cita repetida no renueva automáticamente su validez.

## Estados y tiempos

La búsqueda ordinaria solo usa registros activos, confirmados y no vencidos. Los vencidos se excluyen aunque el proceso de mantenimiento aún no haya corrido. Los archivados siguen almacenados y se consultan expresamente como históricos. La fecha de revisión genera una propuesta; no borra contenido ni demuestra falsedad.

Todos los instantes internos son segundos Unix UTC. Presentación en America/Bogota; fin de «hoy» se calcula en esa zona, no sumando 24 horas a cualquier instante. Si hay incertidumbre de reconocimiento de voz o significado, no activar el dato.

## Borrado completo dentro de nuestro alcance

1. Bloquear recuperación y nuevos usos del identificador durante la operación.
2. Buscar todos los derivados mediante las relaciones de procedencia, incluidos resúmenes; retirar y borrar los afectados o reconstruirlos sin el contenido.
3. Invalidar contexto de sesiones y cachés que contengan ese material; el siguiente turno no reutiliza la conversación completa del proveedor que aún lo incluya.
4. Borrar filas, índices y copias locales de contenido; registrar solo identificador de operación, resultado y fecha, nunca el texto eliminado.
5. Mantener un registro opaco de exclusión para futuras importaciones y restauraciones. Exportaciones y copias de respaldo deben tener inventario, plazo y exclusiones reaplicadas al restaurar.
6. Informar qué se eliminó y qué queda fuera del alcance: correo/Notion original, exportaciones en poder de terceros, respaldo offline o retención del proveedor. No afirmar borrado seguro físico por un simple DELETE.

La v0.1 no crea respaldos ni índices vectoriales/FTS. Si se añaden, deben incorporarse al protocolo de borrado y a sus pruebas antes de guardar datos reales. SQLite convencional no cifra el archivo por defecto. La protección del dispositivo y una solución de cifrado deben decidirse antes de almacenar información privada.

## Contratos futuros

- propose_memory: devuelve candidato y razón; no lo activa.
- confirm_memory: requiere confirmación, fuente y fechas coherentes; valida categoría.
- retrieve_memory: aplica estado, vigencia, alcance y relevancia antes de construir contexto.
- correct_memory: sustitución transaccional y tratamiento de derivados.
- preview_cleanup: lista qué vencería, archivaría o purgaría y por qué; no modifica.
- forget_memory: eliminación explícita y cierre de derivados; devuelve alcance y limitaciones.

El esquema SQL es una base para estos contratos. Los servicios que los ejecutan aún no existen; las pruebas comprueban restricciones y operaciones de base, no una aplicación completa.
