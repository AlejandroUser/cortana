# Verificación funcional · Cortana v0.3

15 de noviembre de 2026.

- Ollama 0.40.16 instalado mediante winget; paquete y hash comprobados por winget.
- qwen3:4b descargado inicialmente, descartado como motor de interfaz tras dos pruebas que generaron texto de planificación truncado. Se conserva descargado para no borrar software/modelos sin necesidad; no está seleccionado.
- Motor seleccionado: qwen3:4b-instruct, Q4_K_M, aproximadamente 2,5 GB, licencia Apache 2.0 según ficha oficial. El otro modelo también ocupa aproximadamente 2,5 GB.
- Quince pruebas automáticas de esquema y aplicación aprobadas. Las pruebas HTTP de la suite usan un motor simulado deliberadamente.
- Prueba adicional con IA real: guardó un dato ficticio, lo corrigió a análisis nodal, lo recuperó (12,2 s), lo eliminó y respondió sin recordar el tema (4,5 s). Los recuerdos de prueba se eliminaron; no se importaron datos personales.
- Conversación real desde el navegador: presentación en español y ayuda para estudiar; respuesta observada en 7,4 s.
- Interfaz de escritorio inspeccionada visualmente. No se probó un dispositivo Android ni una conexión remota.
- Servicio disponible en http://127.0.0.1:4317 y limitado a loopback. Sin publicación en Internet, voz, correo, Notion, herramientas del sistema o programación matutina.
- Memoria local sin cifrado propio; no guardar datos sensibles. Política automática de retención no activada. Los mensajes temporales no se escriben como historial en disco por la aplicación.
- Los tiempos son observaciones de estas consultas, no una garantía de latencia o exactitud.

Evidencia estructurada: VERIFICACION-REAL.json. Guía de uso: USO-LOCAL.md. Captura conservada en Centro de operaciones, 02-seguimiento/cortana-v03.jpg.

Fuentes: https://docs.ollama.com/windows y https://ollama.com/library/qwen3:4b-instruct .
