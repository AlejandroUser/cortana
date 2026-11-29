# Cortana móvil · primera prueba privada

2026-11-17. Usuario elige Tailscale para probar Android. Implementación de Dirección; no es una aplicación Android nativa ni una conexión ya verificada desde el teléfono.

## Preparación

1. Terminar instalación de Tailscale en Windows: está pendiente la ventana de autorización del sistema. Instalar Tailscale en Android e iniciar sesión en ambos con la misma cuenta.
2. Iniciar Cortana normalmente en el PC. Ejecutar `INICIAR-MOVIL.ps1` desde PowerShell. Si pide iniciar sesión, completar el navegador y repetir. Cualquier aceptación de cuenta o permiso en Tailscale corresponde al usuario.
3. Tailscale Serve puede solicitar habilitar HTTPS. Revisar y completar esa autorización en su web; no ignorar advertencias de certificados. La configuración usa Serve privado, nunca Funnel público ni puertos del router.
4. Abrir el enlace HTTPS indicado en Android con Tailscale conectado. Leer el código en `.local/mobile/acceso.txt` desde el PC e introducirlo en el celular. No enviarlo a chats, capturas o Git. Caduca a los diez minutos y sirve una vez; vinculación de 30 días en el perfil de Chrome.
5. Usar Cerrar sesión para salir. `DETENER-MOVIL.ps1` cierra todas las sesiones al detener el proceso dedicado, conserva Cortana local y deja una ruta privada sin backend activo. Para quitar esa ruta: `tailscale serve --https=443 off`.

El PC debe permanecer encendido y Cortana funcionando. No hay voz, funcionamiento sin conexión, ejecución garantizada en segundo plano ni notificaciones propias con el PC apagado. Los avisos previamente enviados a Google Calendar son independientes; falta confirmar recepción real en Android. Obsidian del PC no se abre directamente desde el teléfono mediante su URI local.

## Qué probar

| Caso | Problema cotidiano | Cierre comprobable |
|---|---|---|
| Consultar Hoy y Agenda | Evitar volver al PC para ver pendientes | Misma actividad visible en ambos dispositivos |
| Crear una actividad ficticia | Capturar un compromiso en el momento | Fecha Bogotá correcta, una sola actividad guardada |
| Enviar esa actividad a Calendar | Recibir aviso fuera del PC | Evento comprobado y recepción confirmada por el usuario |
| Guardar un recuerdo ficticio | Evitar perder una idea | Recuerdo visible y posteriormente eliminable |
| Conversación breve | Consultar una duda desde el celular | Respuesta completa o error claro, sin reintentos automáticos |
| Biblioteca | Llevar material al flujo de estudio | Copia local importada; encargos siguen siendo asistidos |
| Perder red / bloquear pantalla | Evitar acciones duplicadas | Recuperar vista y comprobar guardado antes de reenviar |
| Cerrar sesión | Impedir consultas posteriores | Recursos privados rechazados hasta nuevo acceso |

## Seguridad y alcance técnico

Android → Tailscale/HTTPS → Serve → entrada 127.0.0.1:4318 → Cortana 127.0.0.1:4317. El último tramo es loopback HTTP en el PC; Ollama permanece en loopback. El gateway comprueba Host configurado, transporte declarado HTTPS e identidad Tailscale exacta antes de devolver cualquier recurso. Solo se confía en las cabeceras de Serve recibidas por loopback: software local con acceso al PC está fuera de este aislamiento.

Se exige además código aleatorio de un solo uso y cookie Secure/HttpOnly/SameSite=Strict. Cinco intentos fallidos bloquean ese código hasta reiniciar. Todas las escrituras requieren Origin exacto; se conserva el token local de Cortana detrás de la sesión, no se usa como identidad remota ni se incluye en enlaces. Cierre y vencimiento invalidan sesiones y abortan respuestas activas; no revierten acciones que ya se guardaron. La identidad se limita a una cuenta Tailscale; no se implementa todavía un inventario propio de dispositivos. Los procesos locales, malware en PC y cookies robadas no quedan resueltos por esta entrada.

No se registran mensajes ni credenciales. Configuración/código/proceso se guardan en `.local/mobile`, fuera de Git. El inicio no reemplaza servicios Serve ajenos y rechaza Funnel habilitado. El inicio genera un código nuevo para vincular otro cliente. Las vinculaciones vigentes sobreviven a un reinicio del gateway. El script de parada revoca todas por defecto y permite conservarlas con -ConservarVinculaciones. No se activa por defecto al iniciar Cortana.

## Evidencia y pendientes

Tres pruebas nuevas: bloqueo previo a autenticación, proxy autenticado/CSRF/cierre y caducidad/límite de intentos. Suite completa core/extended/Python aprobada en `.local/verification/2026-11-17T11-49-44-479Z.json`. Sintaxis PowerShell verificada después de ajustar la conservación de rutas Serve; ese ajuste aún no se ha ejecutado contra una cuenta Tailscale real.

No demostrado: instalación completada, inicio de sesión, HTTPS real, cabeceras de Serve en esta máquina, navegador Android, voz, recepción de avisos o comportamiento con el teléfono bloqueado. No declarar acceso operativo hasta comprobar el enlace desde Android. Conservar notas de prueba con resultados y versiones, sin mensajes personales ni códigos.

## Corrección origen móvil · 2026-11-17

Fallo reproducido en navegador HTTPS real: formulario POST devolvía Origen no permitido. Referrer-Policy no-referrer convertía Origin en null; se cambia a same-origin conservando comprobación exacta de origen. Inicio de sesión real confirmado, Biblioteca abierta y captura MOVIL01-acceso-corregido.png sin códigos. Cuatro pruebas de gateway aprobadas, incluida regresión de cabecera y rechazo de null/origen ajeno. Suite completa 2026-11-17T21-16-39-370Z aprobada. Corregida comparación de fecha del proceso para PowerShell; parada/inicio probados sin afectar Cortana local. Código regenerado después de prueba y sesiones anteriores revocadas. Pendiente confirmación de entrada desde Android.

## Propuesta de despertador autónomo con datos del día · 2026-11-17

El teléfono programa una alarma exacta autorizada por el usuario. Antes de la hora, Cortana intenta actualizar por HTTPS privado un resumen breve para la fecha de Bogotá. Incluir siguiente compromiso, próxima acción de estudio y uno o dos datos públicos de mercado con fuente, fecha del dato y momento de consulta. Para Colombia, considerar SDMX v3.1 y el calendario del Banco de la República. A las 05:00 puede haber cifras del último cierre y publicaciones previstas más tarde. Etiquetarlas de ese modo.

Al sonar, Android inicia el aviso de inmediato y reproduce la síntesis generada automáticamente. Con Dora en el PC, el teléfono puede descargar y guardar el audio de la fecha en su espacio privado. Si la fecha no coincide o el PC no responde, mantener el tono y leer el texto disponible con una voz offline de Android; señalar qué no se actualizó. Evitar esperar a un modelo o a la red para activar el sonido. El acceso de una futura app requeriría credencial de dispositivo revocable y de solo lectura para el resumen; no reutilizar el token administrativo del navegador.

Piloto posible: Tasker con HTTP Request y Say, manteniendo el Reloj de Android como alarma. Solución propia: AlarmManager.setAlarmClock, permiso de alarma exacta y reprogramación tras reinicio. Probar pantalla bloqueada, conexión caída, PC apagado, resumen de fecha anterior y reinicio. No se instaló ni programó nada en esta investigación.

Referencias: https://developer.android.com/reference/android/app/AlarmManager ; https://developer.android.com/reference/android/speech/tts/Voice ; https://tasker.joaoapps.com/userguide/en/help/ah_say.html ; https://suameca.banrep.gov.co/estadisticas-economicas/

## Aplicación instalable · 2026-11-20

En Android abre el enlace privado en Chrome con Tailscale activo. Usa el menú de Chrome para instalar la aplicación web. Abre Cortana desde el icono y vincula ese perfil con el código del PC. El gateway conserva una huella de la vinculación y su vencimiento en .local/mobile/devices.sqlite. Cerrar sesión revoca ese perfil. La app depende del PC y de Tailscale. La instalación y reapertura en Android quedan pendientes de confirmación.
