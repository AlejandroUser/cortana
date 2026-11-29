# Atajo y avisos al celular

Actualizado: 2026-11-16.

## Atajo

Ctrl + Alt + C abre Cortana mediante INICIAR-CORTANA.ps1. Si el servidor ya está listo, trae al frente la ventana de aplicación de Chrome o Edge y la restaura si está minimizada. Si no hay ventana, abre una sin pestañas. Si el servidor está detenido, el lanzador intenta iniciar los servicios locales existentes. El argumento -SinVentana mantiene el arranque en segundo plano. No activa micrófono. Se registra con RegisterHotKey de Windows, sin capturar ni registrar otras teclas y sin instalar dependencias. Un auxiliar PowerShell permanece abierto de forma oculta; evita instancias duplicadas y pulsaciones repetidas en medio segundo.

El registro fue comprobado y está activo en la sesión actual. No se automatizó una pulsación ni se verificó visualmente la apertura. Tras cerrar sesión/reiniciar Windows, ejecutar ACTIVAR-ATAJO.ps1 o INICIAR-CORTANA.ps1 para reactivarlo. No se instaló inicio automático con Windows ni se escribieron accesos en carpetas externas al proyecto.

Para desactivar: ejecutar scripts/atajo-cortana.ps1 -Detener. Comprobados parada, nueva activación y registro único al repetir inicio. El archivo .local/hotkey/estado.json es diagnóstico, no prueba por sí solo de que el proceso continúe vivo.

## Android y Google Calendar

Usuario confirma Android y Google Calendar. En una actividad futura pendiente aparece «Preparar en Google Calendar». Abre un borrador con título, fecha y hora; propone 30 minutos de duración, editables. Al pulsarlo se comparte título/fecha con Google en la URL, que puede permanecer en el historial del navegador. No incluye temario, disponibilidad ni credenciales. No abrir con títulos sensibles sin considerar esa transmisión.

1. Guardar la actividad en Cortana y abrir el enlace.
2. En Google revisar cuenta, calendario, hora y duración. Configurar una notificación y pulsar Guardar.
3. En Android, usar esa misma cuenta y calendario, sincronización y permisos de notificación habilitados. Confirmar que aparece el evento.
4. Hacer una prueba con aviso próximo y comprobarlo en el celular con PC apagado. No se ha ejecutado esta prueba ni se ha accedido a la cuenta.

Una vez guardado y sincronizado, el calendario del celular se ocupa del aviso independientemente de este PC. Depende de permisos y configuración del teléfono; no hay garantía absoluta de entrega. Cortana no sabe si guardaste el borrador, ni si llegó el aviso. No hay sincronización automática: editar, completar o eliminar en Cortana no modifica el evento Google. Abrir/guardar repetidamente puede duplicarlo. Revisa el calendario antes de repetir.

Siguiente etapa propuesta: OAuth propio de Cortana, calendario dedicado, identificadores remotos y estados de sincronización, actualizar/eliminar sin duplicar y probar recuperación de errores. Requiere configuración del proveedor y autorización de la cuenta; no está conectada. El complemento Google Calendar de Codex fue encontrado pero no está instalado: conectarlo a Codex no dota automáticamente a la aplicación independiente de Cortana de acceso.

## Evidencia

173 core, 114 extended y 6 Python aprobadas: 293 pruebas. Informe .local/verification/2026-11-17T00-53-00-988Z.json; sin llamadas al modelo. Prueba añadida: URL destino fijo, codificación del título, fechas UTC/Bogotá, duración y ausencia del temario. Sintaxis PowerShell de los tres scripts comprobada. Activación del servidor conserva filas e integridad de los almacenes revisados. Comprobación visual no disponible: la herramienta no pudo vincular la pestaña indicada.

Fuentes: [RegisterHotKey](https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-registerhotkey), [enlaces de eventos de Google](https://developers.google.com/workspace/calendar/api/concepts/inviting-attendees-to-events), [notificaciones Android](https://support.google.com/calendar/answer/37242?co=GENIE.Platform%3DAndroid).

### Inicio automático en Windows

La tarea Cortana - Inicio de sesion ejecuta scripts/inicio-sesion.ps1 al iniciar sesión. Arranca el servidor local sin abrir una ventana y registra Ctrl + Alt + C. Para pausar este comportamiento, deshabilita la tarea desde el Programador de tareas.
