# Plan de captura móvil de Cortana

18 de noviembre de 2026. El usuario pidió priorizar las ideas de Pala Note, Engram y Jarvis de bolsillo y apoyarse en Antigravity. Este plan establece el orden técnico y las pruebas de aceptación propuestas.

| Prioridad | Entrega | Criterio de cierre |
| --- | --- | --- |
| 1 | Recuperar conexión en Android | Desde el icono, abrir Hoy, bloquear el teléfono y cambiar entre Wi-Fi y datos. Recuperar la vista con la misma sesión vigente cuando el PC y Tailscale estén disponibles. Diferenciar sesión vencida de conexión caída. |
| 2 | Capturar una idea escrita | Con Hoy ya abierto, guardar un texto breve aunque se corte la red. Mostrar dónde quedó guardado. El texto sobrevive a cerrar y reabrir el navegador cuando vuelve la red. Al sincronizar, incluso tras perder la respuesta del servidor, aparece una sola nota en la bandeja. |
| 3 | Borrado entre PC y Android | Borrar una nota en el PC y reconectar un Android que conserva una copia anterior. La nota no reaparece. Repetir la prueba con la nota en cola, confirmaciones fuera de orden y reinicio del servidor. |
| 4 | Convertir notas y retomar estudio | Permitir enviar una nota a un borrador de Agenda o Biblioteca, con confirmación explícita. Probarlo con la semana de estudio cuando se acuerden sus horarios. |

La evaluación ORQ03 puede avanzar en paralelo. Arranque de Hoy sin conexión, transcripción de audio y terminal ESP32 quedan como ampliaciones posteriores. Voz, despertador e IoT doméstico mantienen su pausa anterior.

## Límites y responsabilidades

- Antigravity prepara el flujo de Hoy a 320 px, los textos de estados y los casos sintéticos para conexión intermitente. En el siguiente encargo puede implementar los componentes visuales en una copia aislada, con las respuestas API simuladas. Dirección revisa el diff, foco, navegación y conservación del borrador antes de integrar.
- Dirección implementa la cola en el almacenamiento del navegador y la bandeja en SQLite. Cada nota tendrá un ID generado una vez en el cliente. El servidor debe reconocer reenvíos del mismo contenido, rechazar contenido distinto bajo el mismo ID y confirmar la recepción antes de retirar la nota de la cola. Se conservan autenticación y alcance privado por Tailscale.
- El borrado requiere un registro mínimo de supresión en el servidor. Una copia anterior no puede sobrescribirlo aunque el reloj del teléfono marque una fecha posterior. La política de purga se diseña cuando sepamos cómo identificar dispositivos atrasados. La propuesta de Antigravity de purgar a los 30 días queda fuera del primer diseño.
- La bandeja contiene texto del usuario. Agenda, Biblioteca, memoria y proveedores externos se usan mediante una acción explícita. El piloto verifica qué permanece en Android al cerrar sesión antes de habilitar capturas reales.

Antigravity revisó el orden y propuso estados y pruebas de cola en la sesión CLI `41390d12-75c1-41a7-b0cc-3faae8a26a47`.

## Primer encargo de Antigravity completado

La sesión CLI e3b03b2b-fa43-43ae-94bd-044fb157d9ae entregó el boceto textual y cuatro casos sintéticos. Base de implementación de Hoy: botón «Capturar idea», campo de texto, «Guardar en dispositivo» y acceso a «Bandeja».

| Estado observable | Texto propuesto para la interfaz |
| --- | --- |
| Sin red | Estás sin conexión. Puedes guardar una idea en este dispositivo. |
| Guardado confirmado en el navegador | Guardada en este dispositivo. Pendiente de enviar. |
| Petición en curso | Enviando a Cortana… |
| Confirmación del servidor | Recibida en Cortana. |
| Sesión vencida | Inicia sesión para enviar las ideas pendientes. |
| Respuesta perdida | Envío sin confirmar. Puedes reintentar con la misma nota. |
| Borrado confirmado | Idea eliminada de la bandeja. |

Antigravity propuso probar captura sin red, sincronización, sesión vencida y eliminación. Dirección añade pérdida de respuesta después de guardar, doble pulsación y reenvío de un registro borrado. Los mensajes se muestran solo tras observar cada estado. El piloto no promete enviar en segundo plano con el navegador cerrado.

## Primer incremento implementado

Antigravity revisó la terminología de la interfaz (sesión 2906d3a9-4757-4e3b-b492-277f75e92279). Dirección implementó cola local y bandeja SQLite sin servicios externos. El navegador conserva pendientes hasta el acuse de la aplicación. En Edge a 320 px se guardó sin red y se perdió un acuse tras guardar; el reenvío dejó una sola entrada. Borrado persistente comprobado al reabrir un fichero sintético. Suite .local/verification/2026-11-18T22-34-09-313Z.json. El servidor activo carga el piloto después de un reinicio. Quedan Android físico y conversión de ideas.

2026-11-18 · Prueba física en Android confirmada por el usuario: guardado sin red con la página abierta y envío posterior. La prueba de borrado ante una copia antigua queda cubierta en entorno sintético y pendiente entre dispositivos físicos.
