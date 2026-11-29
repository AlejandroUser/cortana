# Inicio de memoria académica y evaluación de voz

2026-11-15. Usuario confirma comenzar ambos puntos y autoriza instalaciones necesarias. Instalar para ensayos locales; no habilita cuentas, compras, publicación, grabación de voz personal o servicios de pago. Núcleo actual permanece funcionando. No migrar data/ ni reiniciar instancia habitual por estos encargos.

## MEM-02 · Memoria · implementación de almacenamiento

Implementar MEM-01 como módulo local verificable. Archivos del área: src/memory.cjs, storage/ y src/learning/. No editar app.cjs/public/tests ni registros comunes. API de módulo que Dirección integrará después:

- `memory.enableAcademic()` aplica migración v2 aditiva explícita/idempotente; devuelve sin mutación si ya aplicada. Constructor actual no migra por defecto. No DDL al importar.
- `memory.listSubjects()` y `memory.createSubject(name,period?)` → `{id,name,period}`. `memory.listTopics(subjectId)` y `memory.createTopic(subjectId,name)` → `{id,subjectId,name}`.
- `memory.classify(memoryId,topicId)` → `{memoryId,topicId,subjectId}`; `memory.unclassify(memoryId)` retira solo enlace; `memory.academicRelevant({subjectId?,topicId?,q?})` → lista de recuerdos recuperables con memoryId/subjectId/topicId/content/source, máximo ocho según MEM-01.
- Errores de dominio: Error con `status` 400/404/409 y `code` fijo, mensaje seguro sin contenido personal. Antes de enableAcademic, métodos académicos rechazan sin migrar implícitamente. No alterar comportamiento general existente.

Aplicar reglas de ámbito/consentimiento de MEM-01. IDs opacos de servidor; período opcional null si ausente; nombres y límites según diseño. Clasificación solo academic activo/confirmado/recuperable; no clasificar automáticamente. Desclasificación no borra contenido. Corrección traslada solo enlace de raíz a nuevo ID dentro de misma transacción; olvidar purga enlaces de afectados, conserva materias/temas y padres independientes. No reintroducir texto antiguo mediante copias de respaldo. General retrieval no se amplía silenciosamente.

Diseñar rollback de metadatos y versión como operación explícita independiente para pruebas sintéticas; no invocarla en datos reales. Si alguna firma necesita cambio, documentarlo antes de integrar, no inventar consumidor diferente. Datos solo :memory: o temporal. Entregar hashes, comprobador auxiliar propio, migración y reversión probadas con evidencia; Calidad mantiene pruebas oficiales.

## QA-06 · Calidad · pruebas de memoria

Solo tests/ y registros propios. Preparar tests para migración desde v1, idempotencia/reintento/fallo, retorno sin perder contenidos/exclusiones/eventos, materias con temas homónimos, nombres/IDs inválidos, ámbito estricto y vacío, sin fallback, clasificación idempotente y categoría incompatible, vigencia/derivados, corrección/olvido con relaciones y rollback. Probar bases sintéticas persistentes al reabrir. Confirmar constructor no migra por defecto.

Si MEM-02 todavía no existe, registrar pendiente explícito y avanzar con matriz/fixtures; no ocultarlo con fallback ni afirmar aprobación. No ejecutar modelo, acceder a base personal ni editar implementación. Acordar por registros la API publicada; Dirección coordina servidor/UI después. La suite previa debe seguir pasando sobre revisión realmente probada.

## VA-02 · Voz · ensayo comparativo local autorizado

Evaluar whisper.cpp y faster-whisper para STT y Piper para TTS, según REPOSITORIOS-CANDIDATOS-01.md y PROYECTOS-SIMILARES-01.md de Dirección. Solo src/voice/, docs/areas/04-voz-android/ y `.local/voice-eval/` (runtimes/binarios/modelos/audio sintético/venv). No integrar servidor/UI ni abrir puertos remotos. Revisar licencia/procedencia de versión exacta y modelo/voz antes de descargar; usar fuentes oficiales y fijar versión/hash cuando disponible. Instalaciones fuera del workspace requieren escalación normal, no eludirla. No servicios cloud ni API keys. Limitar modelos iniciales a base/small multilingües o equivalentes ligeros, no variantes .en para español; máximo previsto 2 GB de descargas del ensayo sin nuevos paquetes/modelos grandes por inercia. Informar si hace falta superar ese límite antes de hacerlo.

Inventariar herramientas disponibles primero. Python/entorno aislado y dependencias locales solo si hacen falta. No cambiar Python/Ollama globales ni perfiles de usuario; priorizar venv y binarios dentro del proyecto. No descargar instalar modelos por decisión de Cortana: este es trabajo de desarrollo autorizado del chat. Mantener motor intercambiable. Solo este chat puede ejecutar carga de audio real en esta ronda; no generar carga simultánea de Ollama sin coordinación posterior.

Preparar al menos seis frases sintéticas en español, con números, unidades eléctricas y «recuerda:», más silencio; fuente de audio reproducible y con permiso de uso. No usar micrófono/voz personal. Si se sintetiza con TTS, declarar sesgo: evaluar sobre audio sintético no representa acento real ni ruido doméstico. Guardar fixtures de prueba etiquetados aparte; ningún mensaje/recuerdo real en logs. Medir transcripción normalizada (rúbrica y diferencias de números/unidades), tiempo y errores, primera ejecución vs repetidas, recursos si se pueden medir realmente. Misma señal/modelos comparables; no deducir ganador por benchmark ajeno.

Piper: evaluar una voz española con ficha/modelo/licencia identificados; generar lectura voluntaria de frases/fórmulas ficticias y verificar archivo de audio/latencia. Claridad/acento solo aprobados si se escucha o mide con evidencia, no por archivo WAV generado. Conservar audio sintético para evaluación del usuario si hace falta. Si falla instalar/ejecutar un candidato, registrar error preciso y entregar el resto sin declarar comparación terminada. No activar reproducción automática de respuestas parciales ni escucha permanente. Ninguna grabación ni cuenta del usuario necesaria para comenzar.

Entrega VA-02: versiones/rutas/procedencia, tamaños observados, comandos reproducibles, tabla de resultados, límites/sesgos, candidatos elegidos o pendientes y plan de integración. Pruebas de contención con Ollama y teléfono quedan para ventana posterior; no inventar latencia objetivo ni conformidad en Android.

## Dirección e Interfaz

Dirección reserva integración src/app.cjs y documentos comunes. Primero revisión MEM-02/QA-06; después endpoints académicos desactivados por defecto hasta aceptación y pruebas de ámbito en chat tradicional/progresivo. No enviar todos los recuerdos ni mezclar materias por solicitud filtrada. Antes de migrar base habitual, preparar procedimiento concreto de integridad/reversión sin resucitar olvidos.

Interfaz no modifica public/ en esta primera ronda; preparará propuesta acotada de selector de materia/tema y clasificación manual tras estabilizar API. La voz no se integra hasta elegir motor con evidencia; el permiso de instalación no implica activar micrófono o cuentas. Todos actualizan solo sus registros, releen/hashes antes de editar y no crean chats/subagentes o mensajes entre chats.
