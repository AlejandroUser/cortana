# Recuperar Cortana en Android

Si el icono de Cortana dejó de abrir, ejecuta `DIAGNOSTICAR-MOVIL.ps1` desde la carpeta de Cortana en el PC. El diagnóstico consulta el puerto móvil, la salud de Cortana y la configuración local de Tailscale. Puedes repetirlo sin que cambie el código ni la sesión.

| Qué observas | Qué hacer |
| --- | --- |
| Cortana figura sin respuesta en el PC | Despierta el equipo si está suspendido y abre Cortana. Repite el diagnóstico. |
| Cortana responde y aparece «Sin escucha en 4318» | Ejecuta `INICIAR-MOVIL.ps1` en el PC. Debería iniciar la entrada privada y emitir un código. |
| Tailscale figura desconectado en el PC o la ruta Serve no está configurada | Revisa Tailscale y la ruta privada. Si el teléfono tampoco puede abrir el enlace, renovar el código por sí solo no arregla la conexión. |
| En Android carga el formulario de código | El teléfono llegó al gateway. Abre `.local/mobile/acceso.txt` en el PC si acabas de generar un código. Si venció o ya se usó, renueva el acceso. Reiniciar el gateway invalida las sesiones abiertas. |
| En Android carga Hoy y falla solo la conversación | Revisa «ModeloLocal» en el diagnóstico. Agenda y conversación pueden tener estados distintos. |

El diagnóstico del PC identifica escucha local y configuración de Serve. La prueba de red y sesión se hace desde Android. Para cerrar el piloto, abre Cortana con su icono, bloquea y desbloquea el teléfono, alterna Wi-Fi y datos y comprueba si recupera la vista con la sesión vigente. Prueba el cierre de sesión por separado.
