# Piloto NVIDIA para Cortana

28 de noviembre de 2026 · Propuesta para ejecución por los agentes.

## Objetivos

- Medir si Nemotron mejora las respuestas en español o la preparación de borradores frente a Qwen.
- En 0.4, recuperar pasajes citables de Biblioteca con procesamiento local.
- Evaluar análisis visual en Ojos cuando exista un caso que justifique el consumo adicional.

## Etapas y responsables propuestos

| Etapa | Agente | Entregable y criterio |
| --- | --- | --- |
| P0 · Preparar | 00 Dirección y 01 Modelos | Inventariar GPU, VRAM, RAM, disco y Ollama. Registrar versión, etiqueta y cuantización. Medir Qwen antes de descargar Bolt. Usar entorno aislado y datos ficticios. |
| P0 · Probar Bolt E4B | 01 Modelos y 06 Calidad | Reutilizar el proveedor de Ollama con otro identificador. Comparar el mismo conjunto de al menos 20 solicitudes en español: borradores de Agenda, encargos de estudio, resúmenes y solicitudes ambiguas. Repetir escenarios en frío y en caliente. |
| 0.4 · Biblioteca con citas | 02 Memoria, 05 Integraciones, 03 Interfaz y 06 Calidad | Comparar búsqueda por texto, Nemotron Embed y Embed con Rerank por separado. Usar documentos ficticios con pasajes conocidos y preguntas sin respuesta. Medir si el pasaje correcto aparece entre los tres primeros. Mostrar archivo y página o sección verificables. |
| Posterior · Visión | 05 Integraciones y 06 Calidad | Evaluar primero la variante compacta con capturas ficticias, diagramas y errores de lectura. Considerar Bolt 74B o Super VL si una prueba concreta demuestra que el compacto se queda corto y hay infraestructura apropiada. |

## Decisión de arquitectura

- **Bolt E4B por configuración.** Probarlo con el adaptador Ollama existente. Conservar Qwen como referencia y como opción de reversión. Evaluar primero texto y borradores JSON. Las acciones mantienen sus validaciones y confirmaciones.
- **Nuevo adaptador de recuperación si aporta valor.** Mantener el índice vectorial separado de los originales, con referencias estables por pasaje y actualización al modificar o retirar un archivo. Introducir el reranker solo si mejora la recuperación frente a embeddings solos.
- **Enrutamiento por capacidad si las pruebas favorecen varios modelos.** Añadirlo cuando haga falta elegir modelo por tarea, manejar diferencias de formato o aislar recursos. Centralizar reglas de permisos, selección y fallback. Evaluar una interfaz de entrada multimodal cuando avance Ojos.

## Criterios de adopción

Calidad registra exactitud de fecha, hora y campos, JSON válido, fundamento de las respuestas, y conducta ante datos faltantes. Modelos mide latencia hasta primera respuesta y total, memoria máxima, errores y efecto sobre el equipo. Comparar mismos prompts, límites, contexto, criterios y equipo. Reportar calidad por escenario y tiempos en frío y caliente.

Proponer Bolt como especialista para las tareas donde haya mejora reproducible con latencia y memoria aceptables. Evaluar sustituir Qwen solo si supera el criterio acordado en el conjunto completo. Para Biblioteca, exigir citas verificables y una respuesta explícita cuando falte evidencia. Preparar reversión por configuración y repetir las pruebas de Agenda, Biblioteca, Android y Amanecer antes de activar un cambio.

Cada cambio transversal pasa por Elefante y Pez dorado: especificación, revisión independiente, implementación aislada y evidencia del diff probado.

## Referencias

- [Bolt E4B en NVIDIA](https://research.nvidia.com/labs/nemotron/Nemotron-3.5-Bolt-E4B-4GB/) y [etiquetas en Ollama](https://ollama.com/library/nemotron-3.5-bolt/tags).
- [Nemotron Embed](https://huggingface.co/nvidia/llama-nemotron-embed-1b-v2) y [Nemotron Rerank](https://huggingface.co/nvidia/llama-nemotron-rerank-1b-v2).
- [Nemotron 3.5 Super VL](https://developer.nvidia.com/blog/nvidia-nemotron-3-5-super-vl-powers-specialized-agents-with-multimodal-reasoning/).

## Primera ejecución · 28 de noviembre de 2026

Windows reportó 15,4 GiB de RAM y gráficos AMD Radeon. Ollama 0.40.19 descargó `nemotron-3.5-bolt:e4b` (7,9 GB, ID abreviado `69f2be39b309`). El piloto usó CPU, contexto de 8192, salida máxima de 96 tokens y temperatura cero. El primer caso de cada modelo se ejecutó tras solicitar descarga de memoria; los otros 19 se midieron con el modelo cargado.

| Modelo | Exactitud | Agenda | Estudio | Cálculo técnico | Ambigüedad | Primer texto inicial | Mediana total, 19 casos restantes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Qwen3 4B Instruct | 9/20 | 4/5 | 0/5 | 5/5 | 0/5 | 12,9 s | 2,7 s |
| Nemotron Bolt E4B | 15/20 | 5/5 | 5/5 | 5/5 | 0/5 | 65,8 s | 3,9 s |

La rúbrica exige coincidencia exacta de campos. El grupo técnico comprueba extracción y ley de Ohm. Ambos modelos devolvieron JSON válido en los 20 casos. Es una pasada exploratoria sobre HTTP directo a Ollama; no mide calidad de prosa, memoria máxima, citas ni integración de extremo a extremo. La revisión detectó y corrigió el manejo del fragmento final en el evaluador después de iniciar esta pasada. Registrar una repetición con el evaluador corregido antes de aprobar adopción.

**Decisión provisional.** Cortana conserva Qwen. Bolt es candidato a especialista de borradores de estudio si una repetición con el adaptador real confirma la mejora y una política de latencia viable. Ambos requieren resolver la detección de datos faltantes antes de conectar acciones. El informe local quedó en `.local/piloto-nvidia/comparacion-1795876834246.json`. El comando de repetición es `node scripts/evaluar-nvidia.cjs qwen3:4b-instruct nemotron-3.5-bolt:e4b`.

## Integración inicial

En Conversar, escribe `/estudiar control PID durante 45 minutos`. Bolt recibe solo el texto del comando por Ollama local. Cortana verifica la duración declarada, abre un borrador de Agenda con la fecha vacía y deja los minutos en Disponibilidad. El usuario elige la fecha y guarda. Si falta duración, Cortana pide el dato antes de consultar el modelo. El primer uso puede tardar mientras Ollama carga Bolt.

El comando se habilita al arrancar Cortana con Agenda. Para deshabilitarlo en un arranque posterior, establecer `CORTANA_BOLT=0`. Qwen atiende las consultas normales y Groq conserva su confirmación externa.
