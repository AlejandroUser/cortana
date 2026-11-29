# Proyectos similares: qué hicieron y cómo adaptarlo

2026-11-15. Investigación solicitada por el usuario antes de continuar. Fuentes primarias consultadas; comparación arquitectónica, no auditoría de código completo ni prueba de ejecución. Se distinguen capacidades documentadas de propuestas para Cortana. No se instalan proyectos, copian fuentes, conectan cuentas o activan funciones.

## 1. Leon · asistente personal

Fuentes: [repositorio](https://github.com/leon-ai/leon), [arquitectura develop](https://github.com/leon-ai/leon/blob/develop/core/context/ARCHITECTURE.md). El README advierte transición a 2.0 Developer Preview en develop y documentación heredada de arquitectura anterior. No mezclar master/develop ni tratar el preview como garantía de estabilidad.

Qué documenta: capas Skills → Actions → Tools → Functions, acciones controladas y modos de agente, separación de herramientas y transporte/autenticación. Es una referencia cercana por objetivo de asistente personal.

Adaptación propuesta: catálogo cerrado de capacidades con esquema de entrada/salida, permisos, destino de datos y resultado comprobable. Una operación explícita como guardar nota debe ejecutarse por código validado y confirmarse por resultado, no por frase del modelo. Core conserva permisos/sesiones; módulo aporta capacidad. No incorporar por ahora bucles autónomos, shell general, instalación de herramientas por el modelo o trazas de contenido que contradigan política local. No afirmar que qwen3:4b-instruct puede elegir herramientas fiablemente sin evaluación propia.

Aceptación futura: parámetros inválidos rechazados; permiso ausente no ejecuta; fallo no se convierte en éxito; respuesta perdida no provoca reenvío automático. Inspiración de diseño, no reutilización de código ni licencia asumida.

## 2. Home Assistant Assist · voz y dispositivos

Fuentes: [core](https://github.com/home-assistant/core), [Assist pipelines oficial](https://contributors.home-assistant.io/core/internals/assist-pipelines/).

Qué hace: dispositivo captura/reproduce, servidor encadena reconocimiento de habla, conversación y síntesis mediante proveedores intercambiables. Flujo publica eventos de etapa y errores; permite comenzar por texto o audio. Es plataforma de hogar, no tutor académico.

Adaptación propuesta: `captura → transcripción → revisión explícita → chat Cortana → síntesis → reproducción voluntaria`, con eventos y error por etapa. Teléfono puede ser cliente del PC sin correr el modelo. La revisión antes de enviar es una decisión propia de Cortana, añadida para evitar transcripciones que guarden recuerdos accidentalmente.

No instalar Home Assistant como requisito ni replicar palabra de activación/escucha permanente. Mantener nuestro contrato terminal: el orden de eventos y timeout de Home Assistant no es idéntico al de Cortana; no copiarlo literalmente. Separar detener audio de cancelar generación.

Aceptación futura: fallo de síntesis conserva respuesta textual; fallo de micrófono mantiene editor; transcribir no guarda ni envía hasta gesto explícito; eventos de una sesión no afectan otra.

## 3. OpenVoiceOS · asistente de voz modular

Fuentes: [release tracker y módulos](https://github.com/OpenVoiceOS/OpenVoiceOS), [ovos-core](https://github.com/OpenVoiceOS/ovos-core).

Qué hace: divide bus de mensajes, procesamiento de intenciones/skills, escucha, salida de audio e interfaz. Publica canales y restricciones de versiones compatibles. Ruta de instalación de referencia orientada a Linux; no evidencia de instalación sencilla en nuestro Windows.

Adaptación propuesta: módulos con dueño y contrato propios, más conjunto de versiones probadas como una entrega. Un módulo de voz debe poder sustituirse sin migrar memoria. Inicialmente un bus interno sencillo bastaría; no añadir microservicios y procesos solo por imitar distribución de OVOS.

Aceptación futura: catálogo de versiones reproducibles y prueba de fallo aislado: motor de audio caído no bloquea chat por texto. Diferenciar las skills de la aplicación Cortana de las skills usadas por Codex durante desarrollo.

## 4. Pipecat · framework de agentes de voz

Fuentes: [repositorio](https://github.com/pipecat-ai/pipecat), [pipeline y procesamiento de frames](https://docs.pipecat.ai/pipecat/learn/pipeline). Es framework, no asistente personal completo listo para sustituir Cortana.

Qué publica: procesamiento de audio/conversación en componentes componibles y transportes en tiempo real; SDK de clientes y proveedores intercambiables. Sus afirmaciones de latencia no son mediciones sobre nuestro PC.

Adaptación propuesta: pipeline con estados e interrupciones explícitas, controles de flujo y medición separada de transcripción, primer contenido, síntesis y audio reproducible. Mantener identidad de consulta/contexto a lo largo de etapas para descartar audio viejo. Primero botón Hablar/Revisar/Enviar; conversación de voz fluida e interrupción durante habla vendrían después.

No añadir servicios cloud, cuentas, telefonía o permisos amplios como consecuencia de instalar ejemplos. Tampoco múltiples agentes como requisito. Evaluar framework completo solo si simplifica una necesidad probada frente a adaptadores locales pequeños.

Aceptación futura: audio de respuesta invalidada no entra en cola; detener reproducción no reanuda por sorpresa; presión de transporte no genera buffers ilimitados; simulación separada de medición real y prueba de navegador.

## 5. Letta · agente con memoria persistente

Fuentes: [repositorio](https://github.com/letta-ai/letta), [MemFS actual](https://docs.letta.com/concepts/memfs). No confundir documentación histórica de MemGPT/bloques con la arquitectura MemFS actual.

Qué documenta: memoria organizada en archivos con índices; parte esencial entra al contexto y referencias profundas se consultan bajo demanda. MemFS usa Git; documentación actual indica que índice semántico/vectorial no está incluido por defecto y conversación/historia es otra capa.

Adaptación propuesta: separar instrucciones/identidad del asistente, preferencias explícitas, materias/temas y referencias, con un índice pequeño y recuperación acotada. El modelo no necesita recibir toda la memoria ni vectorización para cada caso. Aplicar la estructura lógica sobre SQLite de Cortana, conservando filtros de vigencia/confirmación y notas generales.

No trasladar recuerdos personales a Git: versiones pueden retener contenido olvidado. No copiar memoria autoeditable, guardado automático de conversaciones o consolidación autónoma, incompatibles con decisiones actuales de Cortana. Las correcciones/olvido deben seguir eliminando derivados e invalidando contexto, no solo editar una vista.

Aceptación futura: tema homónimo de otra materia excluido, datos vencidos/olvidados fuera de recuperación, contexto acotado y origen visible. La clasificación necesita acción explícita, no inferencia del modelo. MEM-01 es base local existente para desarrollar esta adaptación.

## Qué aplicar primero · propuesta de Dirección

| Orden | Entrega concreta | Inspiración y resultado esperado | Estado |
|---|---|---|---|
| 1 | Materias, temas y notas explícitas de MEM-01 | Organización bajo demanda como principio de Letta; tutor retoma un ámbito sin mezclar materias | Diseño existente aceptado; implementación/migración y pruebas pendientes |
| 2 | Contrato de capacidades deterministas | Separación de Leon/OVOS; distinguir conversación de una acción real y validada | Especificación posterior; sin invocación autónoma activa |
| 3 | Primer flujo de voz PC | Etapas de Home Assistant, proveedores intercambiables y control de flujo de Pipecat | Evaluar motores del informe REPOSITORIOS-CANDIDATOS-01.md antes de adoptar |
| 4 | Cliente Android privado | Dispositivo como terminal; servidor mantiene modelo/memoria y autenticación | Diseño de transporte/identidad y datos del teléfono pendientes |

Estas son propuestas técnicas priorizadas bajo dirección, no funciones implementadas ni confirmación de nuevas políticas de memoria. No cambia automáticamente la ruta ni activa repositorios. No hace falta reescribir el chat ni sustituir Ollama para aprovechar los patrones.

## Método para pasar de aprendizaje a implementación

Cada idea debe tener fuente concreta, problema local reproducible, adaptación mínima, dueño de archivos, contrato, criterios y reversión. Implementación propia del patrón o dependencia versionada según beneficio; antes de reutilizar código, comprobar licencia exacta de la revisión y sus modelos/dependencias. Medir recursos con Ollama concurrente cuando toque audio. Mantener red/cuentas y datos personales fuera de investigación. Una demo pública o README no acredita funcionamiento Windows/español ni calidad del modelo local.

Alcance de evidencia: documentación y arquitectura publicadas, con algunas rutas de código identificadas por autores; no revisión línea a línea de los cinco sistemas, prueba de seguridad, auditoría de mantenimiento o reproducción de benchmarks. Las inferencias sobre Cortana están marcadas como adaptación/propuesta y necesitan nuestras pruebas.
