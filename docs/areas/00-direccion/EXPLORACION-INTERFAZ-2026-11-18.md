# Exploración de interfaz de Cortana

18 de noviembre de 2026. El encargo a Antigravity exploró tres formas de hacer más expresiva la vista Hoy. Dirección contrastó los patrones con documentación de productos y eligió una dirección para prototipar. Las propuestas siguen en evaluación.

| Propuesta | Aplicación a Cortana | Evaluación |
| --- | --- | --- |
| Una acción principal con contexto | Una tarjeta muestra el próximo paso real, su hora y su acción. En escritorio, agenda y resumen quedan al lado. En móvil aparecen debajo en el mismo orden de lectura. | Primera opción. Responde a «¿qué hago ahora?» y conserva el acceso directo a otras secciones. |
| Línea del día | Agrupa compromisos por hora y muestra huecos solo cuando hay disponibilidad declarada. | Explorar después si ayuda a reprogramar. La idea de predecir energía requeriría datos y validación que esta exploración no aporta. |
| Tarjetas con acciones inmediatas | Cada sesión ofrece un enlace al material y controles de mover o completar. El estado cambia cuando la operación se confirma. | Aprovechar el patrón dentro de Hoy. Usar controles visibles para que las tareas funcionen por toque y teclado. |

## Concepto recomendado

**En escritorio.** Próxima acción en una columna principal. Agenda y resumen en una columna secundaria, con títulos concretos y estados breves. La prioridad visual proviene del tamaño, el espacio y un acento cian localizado. En una sesión de estudio, el título del tema y el enlace al recurso dominan sobre las acciones de gestión.

**En Android.** La próxima acción aparece inmediatamente debajo de la navegación. Después vienen próximas actividades y resumen de voz. Los mismos controles se recorren en orden con Tab y permiten activar las acciones con Enter. La adaptación no depende de gestos ni animaciones.

**Estados.** Si no hay una sesión o un compromiso, el bloque ofrece un acceso a Agenda. Si la lectura falla, ofrece actualizar. Si falta confirmación de una acción externa, muestra el estado antes de proponer un nuevo intento. Los estados llevan texto y foco visible.

## Referencias consultadas

- [Home Assistant Dashboards](https://www.home-assistant.io/dashboards/cards/) documenta tarjetas con entidades y acciones. Aplicación propuesta: mostrar el estado y su acción juntos.
- [Linear Mobile](https://linear.app/changelog/2026-01-22-customize-your-navigation-in-linear-mobile) documenta destinos fijados en la barra móvil. Aplicación propuesta: conservar destinos fáciles de encontrar al variar el contenido de Hoy.
- [Raycast Quicklinks](https://manual.raycast.com/quicklinks) documenta accesos buscables a sitios y archivos. Aplicación propuesta: conservar Cortana Comandos para llegar al material y a tareas frecuentes.
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/) aporta criterios para probar reflujo y foco.

Antigravity CLI devolvió las tres propuestas en la sesión `01f0b92a-927e-4e88-b568-22edbb296033`. Su salida afirmó haber verificado referencias pero omitió enlaces comprobables. Las fuentes de esta nota son las verificadas por Dirección.

## Prueba de aceptación propuesta

Comparar el prototipo con la vista actual usando la misma agenda ficticia y anchos de 320, 390 y 1280 px. Medir si se encuentra el siguiente paso y se abre el material, la cantidad de interacciones y si se conserva el borrador tras cambiar de vista. Verificar estados de vacío, error y texto largo. La aceptación final incluye Android físico.

## Referencias elegidas por el usuario

El usuario prefiere Home Assistant y Linear Mobile. Para el próximo prototipo se propone tomar de Home Assistant las tarjetas que reúnen estado y acción, y de Linear Mobile la navegación compacta con destinos fáciles de alcanzar. En Hoy, la primera tarjeta mostraría la próxima sesión o actividad con su acción principal. Para móvil, el prototipo debe demostrar acceso directo a Hoy y Agenda, claridad de la sección activa y acceso a las demás vistas a 320 px. El diseño específico se validará con el prototipo.

## Primer prototipo integrado

La acción primaria Abrir material quedó arriba de la descripción. En escritorio, la próxima sesión convive con Agenda y resumen en dos columnas; en móvil la tarjeta conserva prioridad vertical. Edge abrió el material sintético con un clic a 320, 390 y 1280 px, preservó el borrador entre vistas y aprobó los chequeos de teclado. Capturas .local/hoy-proxima-accion-*.png y suite .local/verification/2026-11-18T20-09-46-891Z.json.

## Identidad visual · segunda exploración

Antigravity propuso tres direcciones en la sesión CLI `a252885d-4ea3-4dcc-ae84-d12717b73a3e`. Son conceptos, pendientes de selección y prueba.

| Dirección | Identidad | Aplicación a Hoy |
| --- | --- | --- |
| Cuaderno Táctil | Marfil, arena y terracota. Titulares serif y un pequeño sello geométrico. | La próxima sesión se lee como una página de trabajo. El tema y Abrir material tienen la primera jerarquía. |
| Radar Monolítico | Carbón y ámbar. Tipografía monoespaciada para horas y estados. | Una vista cercana a un instrumento de taller. Mostrar únicamente estados comprobables, como disponibilidad del motor. |
| Cápsula Solar | Platino, cobalto y verde salvia. Monograma C en relieve estático. | Tarjetas modulares con navegación clara para pasar de agenda a estudio y conversación. |

Antigravity recomienda Cuaderno Táctil. Dirección propone conservar los botones visibles, la navegación de seis destinos y los estados reales. Ejemplo de tono con datos ya disponibles: «Tu sesión empieza a las 5:00 p. m. Abre el material cuando quieras». Evitar afirmaciones de disponibilidad que la agenda no pueda demostrar. Comparar el concepto con la vista actual a 320, 390 y 1280 px, incluyendo foco, contraste y estado vacío.

## Cuaderno Táctil integrado

El usuario eligió el retrato femenino original. Antigravity aportó la propuesta de paleta, tipografía y trazos animados (sesión e8482609-2792-41fa-b978-7eddde2c7898). Dirección implementó la paleta en Hoy, dibujó el retrato y probó anchos, foco, movimiento reducido y alto contraste. Capturas .local/cuaderno-tactil-*.png. Suite .local/verification/2026-11-18T21-34-18-448Z.json.
