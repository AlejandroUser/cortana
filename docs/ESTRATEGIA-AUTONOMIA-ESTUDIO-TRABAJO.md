# Estrategia de autonomía para estudio y trabajo

21 de noviembre de 2026 · Propuesta de Dirección

## Punto de partida

Cortana ya reúne Agenda, Biblioteca local en Obsidian, preparación manual de encargos para NotebookLM, conversación con motor local y un especialista Groq que respondió a una consulta de prueba. La vista Actividad muestra el progreso del navegador. El proyecto tiene guardados idempotentes en Agenda y recuperación de escrituras en Biblioteca. La debilidad principal es la continuidad entre herramientas y sesiones. Tener una tarjeta visible no permite retomar por sí solo un flujo interrumpido.

## Comparación de capacidades

| Referencia | Capacidad observada | Qué adoptar |
| --- | --- | --- |
| [OpenJarvis](https://openjarvis.stanford.edu/) | Separa motor, memoria, herramientas y agentes. Incluye ejemplos de resumen matutino y memoria persistente. | Medir coste, latencia y calidad por tarea. Mantener políticas de datos y selección de motor independientes de los flujos. |
| [Hermes Agent](https://hermes-agent.nousresearch.com/docs) | Programa tareas recurrentes y reutiliza skills y memoria entre sesiones. | Crear recetas versionadas de estudio, trabajo y revisión para que se puedan repetir e inspeccionar. Revisar los cambios de las recetas antes de aplicarlos. |
| [Home Assistant](https://www.home-assistant.io/docs/automation/) | Disparadores, condiciones, acciones, modos de concurrencia y trazas. | Definir qué dispara una tarea, qué pasa si llega otra y qué evento justifica cada cambio de estado. |
| [n8n](https://docs.n8n.io/flow-logic/error-handling/) y [Temporal](https://docs.temporal.io/durable-execution) | Historial de ejecución, manejo de errores y recuperación de pasos tras interrupciones. | Persistir pasos y resultados, distinguir un fallo recuperable de una operación externa de resultado desconocido y evitar repetir el efecto de un paso ya confirmado. |

Comparación documental de capacidades. No establece que un modelo sea más inteligente o que una herramienta cumpla mejor los casos de Cortana.

## Flujo piloto

Empezar con una materia y un proyecto técnico. La duración de cada bloque toma como referencia la disponibilidad indicada por el usuario en Agenda. Los límites de notificaciones y horas de silencio se acuerdan en el piloto.

| Momento | Estudio | Trabajo |
| --- | --- | --- |
| Preparar | Revisar Agenda y Biblioteca. Elegir el siguiente tema y mostrar una fuente, un ejercicio y una evidencia esperada. | Convertir la captura del usuario en un borrador con entregable, siguiente acción y criterio de cierre. |
| Ejecutar | Hacer un intento sin apuntes, contrastarlo con la fuente y registrar una corrección en un borrador local. | Preparar materiales, registrar bloqueos y conservar el último estado verificable. |
| Cerrar | El usuario confirma su intento. Cortana propone el repaso siguiente según errores y fecha objetivo. | El usuario confirma el resultado. Cortana guarda la evidencia o deja el bloqueo y la acción siguiente. |
| Retomar | Hoy muestra el repaso y el punto exacto de partida. Las sesiones pospuestas se conservan. | Hoy muestra el siguiente paso y destaca lo que requiere confirmación. |

La recuperación activa se apoya en [Roediger y Karpicke](https://pubmed.ncbi.nlm.nih.gov/16507066/). El espaciamiento se apoya en [Cepeda et al.](https://pubmed.ncbi.nlm.nih.gov/19076480/). El intervalo depende de la fecha objetivo y del desempeño. Guardar apuntes o una respuesta de IA no demuestra dominio. Usar preguntas nuevas de transferencia y una evaluación breve tras varios días.

## Prioridades y criterios de aceptación

1. **Ejecuciones persistentes.** Cola SQLite y un ejecutor local para dos recetas. Cada ejecución guarda un identificador, su receta, la entrada como referencia, el paso, el estado, una evidencia y la acción siguiente. Actividad consulta esa historia. Demostrar que un corte de proceso permite retomar, que un disparador repetido no duplica un borrador y que una cancelación evita pasos posteriores.
2. **Estudio y revisión.** Crear un plan local como borrador, retomar la última sesión y proponer el siguiente repaso. Probar errores concretos, fecha de examen, fuente faltante y compromiso que cambia. Las fuentes que se abren en NotebookLM se seleccionan explícitamente.
3. **Rutina de trabajo.** Añadir captura, clasificación, próxima acción verificable y cierre diario. Ante inactividad mostrar un pendiente agrupado en Hoy. Validar diferencias entre borrador, guardado local, operación externa confirmada y entrega desconocida.
4. **Fiabilidad fuera del escritorio.** Probar Android en segundo plano, pérdida de red, reinicio, suspensión y PC apagado. Si el piloto exige preparar o notificar con el PC apagado, evaluar un ejecutor siempre encendido y una entrega móvil independiente. Mantener el material privado en el equipo de origen salvo permiso explícito.

## Reglas del ejecutor piloto

- Automatizar por defecto consultas locales, cálculo de fechas, preparación de borradores y presentación de enlaces a evidencia. Aplicar confirmación antes de compartir documentos, enviar eventos o llamar a una IA externa con un extracto. Guardar la autorización vinculada a su destinatario y contenido. Agrupar avisos con horario permitido y ofrecer pausa.
- Usar reglas y plantillas para estados, prioridades y horarios. Usar Ollama para redactar preguntas y resúmenes locales. Evaluar Groq en casos donde la calidad local sea insuficiente, con contenido aprobado. Limitar reintentos a operaciones reversibles o con clave de idempotencia. Cuando una entrega externa sea incierta, verificar antes de reintentar.
- Reutilizar Agenda, Biblioteca y Actividad. En la primera etapa basta SQLite y un ejecutor local. Evaluar n8n cuando haya varios servicios que coordinar y Temporal si la recuperación distribuida se vuelve un requisito confirmado. No se propone instalar servicios en este estudio.

## Cómo medir la mejora

Preparar los mismos casos para Ollama, Groq y Cortana integrada, usando entradas ficticias o desidentificadas. Evaluar por separado la calidad de respuesta y la capacidad de completar el flujo. Comparar exactitud, evidencia, tiempo hasta siguiente acción, intervenciones manuales, duplicados, coste y casos recuperados tras el reinicio. Una comparación breve sirve de diagnóstico y no de estimación general de calidad.

Piloto propuesto de diez días hábiles con una materia y un proyecto. Registrar bloques previstos y completados, repaso diferido, tiempo hasta retomar, avisos agrupados y fallos recuperados. Usar como condiciones mínimas de salida cero eventos duplicados en pruebas de fallo y ninguna salida de datos sin autorización. Comparar con una semana previa de uso cuando exista evidencia suficiente.

## Piloto implementado · 2026-11-21

En Actividad, Flujos de estudio y trabajo permite preparar un flujo local, cancelar y cerrar con evidencia. Hoy agrupa los flujos listos para revisar y los repasos cuyo plazo llegó. Cerrar un estudio propone un repaso a tres días como valor inicial y permite abrir un borrador en Agenda. El ejecutor conserva la cola SQLite entre reinicios y un reintento con la misma clave no crea otro registro.

Pendientes: enlace automático con capturas y fuentes de Obsidian, intervalos adaptativos, disparadores programados, prueba de diez días y entrega con el PC apagado. La interfaz consulta el estado al recuperar la red. El piloto funciona localmente.

## Navegación visual propuesta

Playwright permite leer la estructura accesible de una página y tomar capturas: https://playwright.dev/docs/locators y https://playwright.dev/mcp/tools/screenshots.

Primera prueba propuesta: un perfil aislado y una URL pública validada y aprobada por el usuario. Cortana lee contenido, sigue enlaces permitidos y devuelve título, enlace y extractos. Se usa captura para gráficos o controles que lo requieran. El contenido de la página se trata como datos. El motor carece de permisos para introducir credenciales, enviar formularios o descargar archivos por iniciativa propia. La capacidad de navegación visual todavía no está implementada.

## Activación y evaluación de navegación · 2026-11-21

La API autenticada de flujos devolvió HTTP 200 en la instancia habitual. Groq y el acceso móvil siguieron disponibles. Las pruebas de persistencia, reintento y cancelación pasaron. Los diez días de observación todavía no se han realizado.

En Edge, un cuaderno web ficticio aprobó seis comprobaciones: confirmación del envío, recuperación de una respuesta con referencia, prevención de duplicado al repetir la solicitud, respuesta demorada, sesión cerrada y detección de cuaderno equivocado. El ensayo local está en .local/ensayo-cuaderno-visual.cjs y la página en tests/fixtures/cuaderno-visual.html. El cuaderno real de Google presenta estados, citas y restricciones que este ensayo no reproduce.

Decisión propuesta: navegador controlado para una receta específica, con captura como apoyo. Criterio para un piloto en Gemini Notebook: comprobar una serie de consultas ficticias con el cuaderno correcto, referencias recuperables, cero duplicados y detención segura ante sesión vencida o una interfaz que cambia. La activación de un acceso a la cuenta real queda pendiente. Revisar si la API oficial incorpora chat antes de decidir el método a largo plazo.
