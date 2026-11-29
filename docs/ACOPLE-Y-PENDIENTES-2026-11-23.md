# Cortana · acople y verificación de pendientes

23 de noviembre de 2026.

## Cambios verificados

- Biblioteca ofrece «Continuar desde una idea». Una captura sincronizada se puede convertir en borrador de pregunta en Ojos o de actividad en Agenda. El texto original sigue en la bandeja. Abrir el borrador no envía ni guarda nada. Agenda deja la fecha vacía. Una idea que supera 200 caracteres pasa al temario; una pregunta superior al límite de Ojos requiere edición. Sustituir borradores iniciados requiere confirmación.
- En dos clientes aislados, Edge escritorio y móvil de 390 px, se verificó compartir la captura, preparar los dos borradores sin solicitudes de escritura, eliminar el texto y evitar que reaparezca desde una copia atrasada. Las suites core, extended y Python pasaron. El servidor habitual entrega la interfaz actualizada.
- Groq respondió desde el recorrido completo del chat, con tema público e identificación del proveedor. La respuesta incluyó los 6 V esperados. Tiempo observado tras aprobar el borrador: 391 ms. Es una sola consulta.
- La línea base local de Ollama registró primer texto a 18.303 ms (primera consulta), 440 ms y 792 ms. Dos respuestas alcanzaron el límite de generación de 96 tokens. Esta prueba no compara calidad ni ahorro entre proveedores.
- La pasarela móvil privada volvió a escuchar. Inicio de sesión intenta reanudar solo una configuración privada existente con Tailscale ya activo. Se corrigió la escritura de archivos de control para Windows PowerShell. Falta verificar un reinicio real y el teléfono físico.
- Amanecer apuntaba a un Node de un runtime retirado. Se corrigió la acción de la tarea y se generó un WAV en modo de comprobación. Queda pendiente observar suspensión, reactivación y reproducción real con sesión bloqueada.
- La API habitual de NotebookLM confirmó autorización. Se obtuvieron ocho fuentes candidatas para un tema público de filtros RC. No se creó un cuaderno ni se importaron fuentes en esta prueba; el borrador se prepara desde Actividad y la selección requiere revisión.

## Revisión de acople

1. **Captura, Ojos y Agenda.** Ya reutilizan los métodos de preparación y guardan por separado. Falta persistir el estado de estudio después de la captura. Proponer un registro por sesión con referencias a captura, cuaderno, resultado y repaso. Usar IDs existentes y registrar cada transición idempotente. Evitar duplicar notas y textos.
2. **Servidor.** La extracción de Defender demuestra la separación de rutas. El siguiente corte debe agrupar Cuadernos/Ojos y Captura detrás de contratos pequeños, conservando autenticación, límites de entrada y el ciclo de vida del servidor. Proteger con pruebas de autorización y reintento antes de mover código.
3. **Interfaz.** Workspace concentra navegación, estados y conectores. Extraer la vista de Ojos y centralizar la lectura autenticada y los errores de sesión. Mantener componentes de interfaz y adaptadores desacoplados. Reutilizar el recorrido de dos clientes para comparar resultados.
4. **Arranque.** Inicio, Tailscale y Amanecer tienen dependencias distintas. Registrar salud de cada servicio en vez de concluir que una ventana abierta implica que todos funcionan. Medir un arranque real antes de dar por cerrada la recuperación.

## Qué falta

- Nuevo cuaderno con tres fuentes revisadas y citas en Android, persistencia entre pasos y revisión visual en el teléfono tras cambio de red.
- Comparación controlada Groq/Ollama y Neon/Flash, sin extrapolar a partir de una consulta.
- Respaldo fuera del disco interno. Solo se detectó C:. BitLocker y Arranque seguro requieren la preparación de recuperación acordada.
- Amanecer completo, evaluación auditiva de voz y verificación del Worker del boletín en Cloudflare.
- ESP32: lectura registrada como antigua; hace falta conexión física y cambio de puerto para verificar reconexión.
- Para la etapa 4, elegir el módulo de análisis de phishing de LetsDefend como primer ejercicio y contrastar sus criterios con el agente local de EML. El ejercicio de plataforma queda pendiente de acceso. La etapa 3 de Defender se mantuvo fuera de esta entrega.

[Curso de análisis de correo de LetsDefend](https://letsdefend.io/) · [Catálogo de laboratorios defensivos de CyberDefenders](https://cyberdefenders.org/blueteam-ctf-challenges/)
