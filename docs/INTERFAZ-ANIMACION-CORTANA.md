# Interfaz y animación de Cortana

Investigación del 23 de noviembre de 2026.

| Herramienta | Aplicación en Cortana |
| --- | --- |
| [CSS y Web Animations API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Animations_API) | Pulso del núcleo, actividad de conexiones, entrada de tarjetas y panel inferior de Android. Funciona sobre la interfaz actual. |
| [View Transition API](https://developer.mozilla.org/en-US/docs/Web/API/View_Transition_API) | Transiciones entre Hoy, Actividad y Herramientas. Usar detección de compatibilidad y mantener la navegación directa como alternativa. |
| [Motion](https://motion.dev/docs/animate) | Coordinar secuencias que combinen varios elementos si el prototipo necesita una línea de tiempo. |
| [Rive](https://github.com/rive-app/rive-wasm) | Prototipar un núcleo con estados visuales. Medir el peso del recurso y del runtime antes de integrarlo. |
| [Lucide](https://github.com/lucide-icons/lucide/blob/main/docs/how-to/accessibility.md) | Unificar iconos de navegación y acciones. Conservar los iconos de marca para servicios conectados. |

Prototipo propuesto. Fondo grafito, acentos cian y un núcleo que reaccione a estados verificables como listo, procesando y error. Las tarjetas mostrarían pasos completados y las conexiones mostrarían su estado con texto. En Android, el panel inferior mostraría el detalle de la conexión seleccionada.

Validar en escritorio y a 390 px, con teclado y en Android físico. Respetar la preferencia de movimiento reducido, usar transiciones cortas y medir fluidez con la aplicación en uso. Empaquetar recursos localmente.

## Variantes para Actividad · 28 de noviembre de 2026

| Variante | Escritorio | Android | Referencia |
| --- | --- | --- | --- |
| A · Órbita por áreas | Núcleo y nodos agrupados en Modelos, Estudio, Organización y Dispositivos. Efecto de luz en la conexión seleccionada y panel fijo de detalle. | Mapa compacto, detalle inferior y opción de lista para pantallas estrechas. | [Grafana Node Graph](https://grafana.com/docs/grafana/latest/visualizations/panels-visualizations/visualizations/node-graph/) · [Elastic Service Map](https://www.elastic.co/docs/solutions/observability/apm/service-map) |
| B · Panel por secciones | Tarjetas ordenadas por dominio y área superior para las conexiones que requieren atención. Cada tarjeta muestra estado, última comprobación si existe y acción. | Una columna con tarjetas táctiles. Mantener orden estable durante las comprobaciones. | [Home Assistant Sections](https://www.home-assistant.io/dashboards/sections/) · [Demo](https://demo.home-assistant.io/) |
| C · Vista de recorrido | Desde una tarjeta de actividad, mostrar solo los pasos observados. P. ej., cuaderno consultado → respuesta con citas → guardado en Biblioteca, si las tres acciones ocurrieron. | Línea de tiempo vertical. Detalle de cada paso bajo demanda. | [React Flow Examples](https://reactflow.dev/examples) |

Recomendación propuesta. Usar A como vista principal y ofrecer B como lista compacta. Reservar C para «Ver ruta». Con ocho nodos y una topología fija, HTML, CSS y SVG bastan. Evaluar React Flow si surgen flujos editables que necesiten arrastrar y conectar nodos.

Simplificar el toque. Pulsar cualquier parte de un nodo abre el mismo detalle. El panel muestra un botón explícito para abrir la herramienta. Mantener estados en texto y movimiento reducido. Validar por teclado y a 320, 390 y 1280 px con datos sintéticos, incluidos estados sin comprobar, en curso y con error.

## Plan de implementación propuesto

El núcleo de A es una esfera azul interactiva. Al pulsarla se abre Conversar y el foco pasa al campo de mensaje.

**Meta.** En Actividad se puede identificar qué necesita atención, abrir el detalle de una herramienta y entender qué pasos completó Cortana. A es la vista principal, B es la vista compacta y C se abre desde «Ver ruta».

| Orden | Trabajo | Criterio de aceptación |
| --- | --- | --- |
| 0 · Base común | Interfaz inventaría conexiones, acciones y estados existentes, y prepara datos ficticios representativos. Definir estilos comunes de tipografía, iconos, bordes y estados. Dirección revisa la diferencia entre el estado de una conexión y el de una operación. | Mapa y Lista pueden leer los mismos datos. Hay ejemplos de estado desconocido, consulta en curso, fallo, confirmación pendiente y éxito. |
| 1 · A, Órbita | Agrupar conexiones por función, conservar el núcleo y dar protagonismo al enlace seleccionado o activo. Crear un panel fijo de detalle en escritorio y un panel inferior en Android. | Toda el área del nodo abre el mismo detalle. Estado, última comprobación disponible y acción son legibles. El foco vuelve al nodo al cerrar. El enlace resalta también con movimiento reducido. |
| 2 · B, Lista | Añadir un selector Mapa / Lista. Mostrar conexiones que requieren atención y mantener un orden estable. Las tarjetas reutilizan selección, detalle y acción de la órbita. | Cambiar de vista conserva la conexión seleccionada. La lista se puede usar a 320 y 390 px con una mano y las etiquetas largas se leen sin desplazamiento horizontal. |
| 3 · C, Recorrido | Enlazar «Ver ruta» con los pasos registrados de una actividad. Usar una secuencia horizontal en escritorio y una línea de tiempo vertical en móvil. Mantener visibles el último paso y la próxima acción. | Una consulta con citas, una ejecución parcial y un envío incierto muestran secuencias distintas. El recorrido indica hasta dónde hay evidencia. Cerrar devuelve el foco a la tarjeta. |
| 4 · Revisión visual | Calidad contrasta capturas equivalentes y prueba los recorridos con teclado, movimiento reducido y Android físico. Dirección decide la integración tras corregir hallazgos. | Capturas a 320, 390 y 1280 px. Sin recortes en acciones, estados distinguibles sin depender del color, controles táctiles de al menos 44 px y texto normal con contraste de al menos 4,5:1. |

### Alcance técnico

- Reutilizar el mapa HTML/SVG, el panel inferior y las tarjetas actuales. Encapsular la presentación de Actividad alrededor de un modelo común de conexiones y pasos. Mantener validaciones, permisos y acciones existentes.
- Usar CSS para transiciones breves y acotadas. Probar que el núcleo se anima al entrar en pantalla y que los enlaces indican actividad real. Con movimiento reducido se conserva el énfasis visual estático.
- La primera versión de «Ver ruta» usa la evidencia de la sesión actual. Si falta algún paso, documentar qué evidencia haría falta antes de plantear un contrato nuevo. No inferir que un cuaderno se guardó o que un aviso llegó.
- Interfaz prepara las tres vistas. Dirección revisa contratos y alcance. Calidad verifica teclado, captura, estados y Android. Si aparece un cambio de contrato, pasa por Elefante y Pez dorado.
