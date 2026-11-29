# Cortana · Comparativa de asistentes para P0

Fecha de revisión: 23 de noviembre de 2026, Bogotá.

## Veredicto

**Gemini Notebook (NotebookLM) es la referencia más directa para estudiar con citas, Open WebUI para consultar documentos desde el chat y Home Assistant para diagnosticar automatizaciones y sensores.** La ventaja específica de Cortana es reunir Captura, Biblioteca, borradores de cuadernos y Agenda en el flujo de trabajo que usa este proyecto. Esa ventaja se probó por partes. El recorrido real de extremo a extremo desde Android todavía necesita evidencia.

## Pruebas que sí se ejecutaron

| Producto | Caso | Resultado observado |
| --- | --- | --- |
| Cortana · instancia habitual | Consultar salud, Biblioteca, Captura, Agenda, cuadernos y Ojos por HTTP con sesión local | Respondieron las seis rutas. Salud reportó motor local disponible. Cuadernos devolvió el campo de borradores y autorización almacenada. La autorización almacenada no demuestra que Google haya recibido una consulta. |
| Cortana · datos de prueba | Ejecutar `node --test tests/notebook-library.test.cjs tests/capture-inbox.test.cjs tests/mobile-gateway.test.cjs` | 11 de 11 pruebas aprobadas. Cubren el contrato de los paquetes, persistencia/reintentos y el gateway. No prueban Android físico, Google real, despertar del PC ni lecturas del ESP32. |
| Home Assistant · demo oficial | Abrir en Edge a 1280 y 390 px, esperar la primera tarjeta y comprobar ancho del documento | HTTP 200, 43 tarjetas visibles y sin desbordamiento horizontal del documento en ambos anchos. La demo usa un backend simulado. Esta prueba no valida Assist, una automatización real ni la recuperación de un sensor. [Demo](https://demo.home-assistant.io/) · [Alcance de la demo](https://contributors.home-assistant.io/frontend/development/gallery-and-demo/) |

No se ejecutó una sesión de estudio en Open WebUI ni una consulta nueva en Google. Las capacidades de ambos en la tabla siguiente provienen de sus documentos oficiales. Las diferencias describen funciones, sin puntuación global ni comparación de calidad semántica.

## Qué hace mejor cada referente y qué falta

| Criterio | Referente | Diferencia y aplicación a Cortana |
| --- | --- | --- |
| Fuentes y citas | **Gemini Notebook. Documentado.** Puede seleccionar las fuentes que intervienen en una pregunta y enlazar citas al pasaje de una nota. [Ayuda de Google](https://support.google.com/gemininotebook/answer/16262519?hl=en) | **P0.** Antes de confirmar, distinguir cuaderno sin fuentes, fuente cargada y consulta enviada. Después, distinguir respuesta con citas y resultado pendiente. Volver a consultar el historial sin reenviar. |
| Consulta documental local | **Open WebUI. Documentado.** Tiene bases de conocimiento, búsqueda semántica y citas. El procesamiento depende de la configuración de extracción, embeddings y modelo. [Bases de conocimiento](https://docs.openwebui.com/features/workspace/knowledge/) · [Extracción](https://docs.openwebui.com/features/chat-conversations/rag/document-extraction/) | **0.4.** Evaluar búsqueda local con citas por página o sección sobre una carpeta de prueba. El objetivo es localizar evidencia dentro de los documentos de Biblioteca sin transferirlos. Requiere medir precisión y memoria antes de decidir el motor de indexación. |
| Diagnóstico de rutinas e IoT | **Home Assistant. Demo visual observada y funciones documentadas.** Assist separa voz, reconocimiento, ejecución y síntesis. Las automatizaciones tienen trazas por pasos. [Assist](https://www.home-assistant.io/voice_control/voice_remote_local_assistant/) · [Pruebas y trazas](https://www.home-assistant.io/docs/automation/testing/) | **P0.** Exponer última lectura, antigüedad y reconexión del ESP32. Mostrar si Amanecer falló al despertar, generar o reproducir. **0.5.** Evaluar si Home Assistant conviene como integración para varios dispositivos. |
| Continuidad del trabajo | **Cortana. Contratos y rutas verificados.** Captura, Biblioteca, cuadernos y Agenda se pueden consultar en un mismo sistema. | **0.4.** Registrar el paso de una sesión de estudio y las referencias entre artefactos. La meta es retomar en otro dispositivo después de un reinicio y evitar duplicados por reintento. |

## Rúbrica para la siguiente comparación

Usar los mismos datos ficticios y registrar cuatro resultados por caso. **Finalización** registra si llegó al resultado esperado. **Trazabilidad** exige fuente o evidencia observable. **Recuperación** prueba interrupción, reinicio o desconexión. **Fricción** registra pasos manuales y tiempo hasta la próxima acción. Un caso ausente se marca «no probado».

1. **Estudio.** Cargar en cada sistema que lo permita el mismo documento ficticio de dos páginas. Preguntar un dato presente y otro ausente. Verificar pasaje o página, respuesta sustentada y tratamiento del dato ausente.
2. **Continuidad.** Preparar una tarea, cerrar la sesión en PC, reabrir desde el teléfono y ejecutar un solo intento confirmado. Registrar el paso recuperado, los toques necesarios y cualquier duplicado.
3. **Amanecer y sensor.** Registrar hora programada, detección, reproducción y causa de fallo observable. Desconectar y reconectar el ESP32 en otro puerto, anotar el tiempo hasta la primera muestra reciente y comprobar que se conservan humedad y temperatura.

El orden recomendado para P0 es verificar primero el envío con citas en un cuaderno con fuentes, luego la reapertura real en Android, y cerrar Amanecer y ESP32 con hardware presente. La consulta local con citas y la sesión de estudio persistente corresponden al siguiente hito.

## Consecuencias para la estructura

- **P0.** Mostrar diagnóstico de Amanecer con fase, antigüedad y próxima acción. El ESP32 ya muestra la última lectura; falta distinguir reconexión de lectura obsoleta. Para Ojos, evaluar recuperación del intento tras reinicio con el control existente contra reenvíos.
- **0.4.** La unidad de trabajo debe ser la sesión de estudio, con referencias a la captura, el cuaderno, la respuesta con citas y el repaso. Actualmente la preparación de repaso y el guardado de respuesta son acciones separadas.
- **Arquitectura.** Separar rutas de Ojos y Cuadernos según CT-04. Mantener autorización y lectura de solicitudes en el servidor común. Evaluar una extracción posterior de la vista Ojos de workspace.js al implementar la sesión persistente.
