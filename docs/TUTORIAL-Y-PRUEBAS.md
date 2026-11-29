# Cortana · Tutorial y pruebas de uso

Conversación de Antigravity CLI: `311cf0aa-0103-41d0-abc4-ad00aa25245a`. Primer encargo completado el 18 de noviembre de 2026 con una ficha de funciones y ejemplos ficticios. Antigravity redactó el primer borrador. Dirección lo ajustó al comportamiento observado.

## Primer recorrido

1. **Abre Cortana.** En el PC pulsa **Ctrl + Alt + C**. En Android conecta Tailscale y abre el icono o el enlace privado en Chrome. Si pide código, inicia sesión con el código temporal del PC.
2. **Revisa Hoy.** Si hay una sesión guardada, pulsa **Abrir material**. En **Resumen del día**, pulsa **Actualizar noticias** y después **Escuchar mi día**. Las fuentes disponibles pueden incluir la TRM de Colombia, comunicados de la Fed y versiones de Ollama.
3. **Captura una idea.** En **Hoy → Capturar idea**, escribe «Medir la frecuencia de corte de un filtro RC» y pulsa **Guardar en este dispositivo**. Con la página abierta puedes guardarla aunque se corte la red. Cuando vuelva, pulsa **Enviar pendientes**. En **Bandeja**, comprueba que llegó una sola vez. **Eliminar idea** pide confirmación.
4. **Organiza una práctica.** En **Agenda** prepara una sesión o importa un plan. Revisa fecha, hora y contenido antes de guardar. El envío a Google Calendar se confirma por separado. **Biblioteca** permite organizar material académico. Convertir una captura en borrador de Agenda o Biblioteca está pendiente.
5. **Pregunta a Cortana.** En **Conversación**, escribe normalmente para usar Ollama. Para usar Groq, prueba `/especialista Explica cómo calcular la frecuencia de corte de un circuito RC`. Revisa el destino y el texto propuesto, luego pulsa **Enviar el texto revisado**. Usa una consulta pública para la prueba. **Memoria** permite guardar o borrar recuerdos mediante acciones explícitas.

## Pruebas y mejoras

| Caso | Evidencia disponible | Próxima prueba y criterio |
| --- | --- | --- |
| Captura sin red y reenvío | Guardado y sincronización confirmados por el usuario en Android. Pérdida de acuse probada en Edge y reenvío único comprobado por HTTP. | Cambiar Wi-Fi por datos con Cortana abierta. Tras un envío incierto, conservar la nota hasta recibir confirmación. |
| Borrado tras reenvío antiguo | Verificado en pruebas sintéticas y al reabrir SQLite. | Borrar en PC y reenviar una copia atrasada de Android. Debe desaparecer de ambas listas al refrescar y quedar fuera de Bandeja. |
| Sesión vencida durante un envío | El gateway rechaza sesiones vencidas en la suite. | Probar en Android que el aviso indique cómo volver a entrar y que la captura local siga disponible. Para Groq, separar el texto guardado en navegador de la autorización del servidor, que puede vencer y requerir repetir la revisión. |
| Conversión de captura | Función pendiente. | Desde la bandeja, preparar un borrador editable que preserve el texto original. Guardar requiere confirmación y el flujo de Agenda conserva la autorización independiente de Calendar. |
| Groq y destino de la respuesta | Envío explícito confirmado en PC y Android. Pruebas sintéticas comprueban que preparar o repetir una autorización no provoca llamadas adicionales. | Hacer más visible si la respuesta proviene de Ollama o Groq y probar una caída del proveedor con indicación de respaldo local. |

Dirección ejecutó 36 pruebas focalizadas de captura, gateway, noticias, orquestación, Agenda y Biblioteca. Pasaron las 36 con datos ficticios. La conversación de Antigravity produjo un tutorial y una matriz, y los escenarios físicos pendientes requieren su propia comprobación.

## Retomar la conversación

Desde PowerShell, dentro de la carpeta de Cortana:

```powershell
$agy = (Resolve-Path .local/antigravity-cli/agy.exe).Path
Set-Location .local/antigravity-ui-66c60b3a70754c0eb80c465bf6f89b31
& $agy --conversation 311cf0aa-0103-41d0-abc4-ad00aa25245a --sandbox
```
