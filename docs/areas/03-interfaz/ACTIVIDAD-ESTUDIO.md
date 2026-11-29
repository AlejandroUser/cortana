# Actividad · recorrido visual de estudio

21 de noviembre de 2026.

- Obsidian: icono oficial de https://obsidian.md/brand, archivo https://obsidian.md/images/obsidian-logo-gradient.svg.
- NotebookLM: favicon oficial servido en https://notebooklm.google.com/, variante clara de v6.
- Google Calendar: icono oficial del CDN de Google, calendar_2020q4_48dp.png. Referencia de marca https://about.google/brand-resource-center/products-and-services/.

Los archivos se sirven localmente en las tres rutas explícitas de /brand. La interfaz distingue la operación local del paso que debe confirmar el usuario. Cada tarjeta pertenece a la sesión del navegador y no refleja un historial persistente.

En el ensayo con datos ficticios se verificaron carga de iconos, mapa, filtro por conexión, ruta Biblioteca → NotebookLM, encargo manual, borrador de examen y guardado en Agenda. Edge aprobó a 1366, 390 y 320 px e incluyó teclado, contraste y movimiento reducido. Core y Python aprobados. La primera ejecución extendida falló en el temporizador del evaluador, y la repetición extendida aprobó. La instancia habitual fue actualizada y el gateway móvil mantuvo el mismo proceso. Pendiente verificar el nuevo recorrido en Android físico.

## Navegación móvil y últimos nodos

Ollama usa su favicon oficial desde https://github.com/ollama/ollama/tree/main/docs/images. Groq se identifica por nombre y un símbolo de proveedor externo. El ESP32 usa un pictograma de chip de Cortana y muestra la última lectura disponible con hora y las magnitudes informadas. Los estados de Groq se verificaron con un proveedor simulado, incluida la respuesta completa y el rechazo por cuota. Groq se encontró desactivado en la instancia habitual. El ESP32 informó una lectura antigua.

A 320 y 390 px se comprobó la barra fija, entrada desde Más, cierre por Escape y por gesto táctil, y el estado ocupado del botón contextual. Pasaron core, extended y Python. La activación reinició el servidor de Cortana y conservó el proceso de acceso móvil. Falta probar esta revisión en Android físico.
