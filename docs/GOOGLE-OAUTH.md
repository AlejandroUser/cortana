# Configurar Google OAuth para Cortana

Fecha: 2026-11-16. Usuario solicita OAuth y confirma que aún no tiene proyecto ni credenciales. Confirmó que el atajo funciona.

## Estado real

Preparado el flujo OAuth de escritorio con PKCE S256, estado aleatorio de un solo uso, retorno 127.0.0.1 en puerto efímero y caducidad de cinco minutos. Tokens protegidos por DPAPI CurrentUser de Windows y almacenados en .local/google/tokens.dpapi. Protección ligada al usuario/equipo: un programa que actúe como el mismo usuario podría descifrarlos; no sustituye la seguridad del sistema. Credenciales del cliente en .local/google/client.json; ambas rutas fuera de Git. No se imprimen códigos ni tokens. No hay dependencias nuevas, conexión real, calendario creado ni sincronización de la agenda. No se modificó ni reinició el servidor habitual.

El archivo del cliente OAuth de escritorio contiene un secreto de cliente pero el cliente es público; PKCE protege el canje. No publicar el archivo ni pegarlo en el chat. El enlace de autorización se muestra solo en la terminal de conexión; abrirlo en el navegador habitual, nunca en un navegador incrustado para iniciar sesión. El usuario revisa y concede el permiso en Google. Cortana no acepta condiciones por el usuario.

## Configuración del usuario

1. Abrir https://console.cloud.google.com/ y crear un proyecto «Cortana personal».
2. En Biblioteca de APIs, habilitar Google Calendar API.
3. Configurar Google Auth Platform: Branding con nombre Cortana personal y correo propio; para Gmail personal, Audience External/Externo, en Testing/Pruebas, y añadir el correo propio a Test users/Usuarios de prueba. Una cuenta institucional puede estar restringida por su administrador. El usuario revisa las condiciones que Google presente.
4. En Data Access/Acceso a los datos añadir únicamente https://www.googleapis.com/auth/calendar.app.created. Permite crear calendarios secundarios y gestionar sus eventos, no consultar indiscriminadamente todos los calendarios existentes.
5. Clients/Clientes → Create client/Crear cliente → Desktop app/Aplicación de escritorio; nombre Cortana PC. No elegir aplicación web ni Android. Descargar el JSON.
6. Guardarlo dentro del proyecto como .local/google/client.json. No copiar su contenido al chat ni a Git. La carpeta ya existe. No buscar automáticamente en Descargas.
7. Desde PowerShell, en la carpeta Cortana ejecutar ./CONECTAR-GOOGLE.ps1. Abrir el enlace que aparece y completar inicio de sesión/consentimiento por cuenta propia. Si caduca, ejecutar de nuevo. No desactivar protecciones del navegador ni saltar advertencias automáticamente; revisar problemas de usuario de prueba o cliente.
8. La terminal confirma que guardó la autorización. «Google autorizó» en la pestaña de retorno no prueba que el archivo se guardó; comprobar la terminal. Para diagnóstico sin exponer tokens: node scripts/google-calendar.cjs estado. authorizationStored solo significa archivo presente, no vigencia ni conexión remota comprobada.

## Siguiente entrega

Tras la autorización, implementar uso/renovación del token, calendario dedicado Cortana y sincronización por identificador, estados verificables y actualización/eliminación sin duplicados. Autorizar no crea eventos automáticamente. Luego crear una actividad sintética que el usuario apruebe y comprobar aviso Android con PC apagado. No prometer funcionamiento del celular sin comprobar permisos y recepción.

En modo Externo/Pruebas Google limita a siete días los refresh tokens para estos permisos. Puede requerirse reconectar; pasar a producción/verificación se evalúa después, no se publica por esta entrega. Revocación disponible en https://myaccount.google.com/connections ; borrar un archivo local por sí solo no revoca en Google. Aún no hay botón de desconexión dentro de Cortana.

## Verificación

Cinco pruebas específicas aprobadas: cliente de escritorio/endpoints fijos, PKCE y estado inválido sin canje, código único, rechazo/caducidad y errores genéricos/permisos distintos, DPAPI con fixture sintético sin escribir tokens reales. Ejecutor completo: core/extended/Python aprobados, informe .local/verification/2026-11-17T01-59-58-761Z.json, cero llamadas a IA y sin cuenta Google real. No equivale a validación de integración real.

Fuentes: https://developers.google.com/identity/protocols/oauth2/native-app ; https://developers.google.com/workspace/calendar/api/auth ; https://developers.google.com/workspace/calendar/api/quickstart/nodejs ; https://developers.google.com/identity/protocols/oauth2/ .


## OAuth Google · configuración web · 2026-11-16
Google Calendar API habilitada y registro OAuth creado, confirmados en consola. Cliente Cortana PC de escritorio creado; cliente guardado en .local/google/client.json, validado sin imprimir secretos. Una cuenta propia añadida como usuario de prueba; alcance calendar.app.created declarado. No tokens guardados todavía. Autorización local iniciada, pendiente de consentimiento en navegador habitual; enlace temporal no se registra aquí. Sin calendarios/eventos creados ni sincronización. Evidencia visual sin secreto: docs/areas/00-direccion/GOOGLE-oauth-configurado.jpg.



## OAuth autorizado · 2026-11-16
Usuario completó consentimiento. Proceso de autorización terminó correctamente; tokens guardados con DPAPI CurrentUser. Verificación local sin revelar contenido: descifrado correcto, alcance calendar.app.created, refresh token presente y access token no vencido al verificar. Cliente y tokens excluidos de Git. No se han creado calendarios/eventos ni probado Calendar API o recepción Android; la sincronización sigue pendiente. No registrar URL de retorno, códigos o tokens.



## Calendario creado y envío integrado · 2026-11-16

Usuario autoriza crear agenda. Google confirmó creación de calendario secundario Cortana, zona America/Bogota, y una segunda consulta por su ID confirmó su existencia sin crear otro. Registro privado .local/google/calendar.json; tokens y cliente siguen privados. Implementación src/google-calendar.cjs, comando crear-agenda en scripts/google-calendar.cjs. Si la creación queda sin confirmar, se bloquea reintento automático para no duplicar calendarios.

En Cortana recargar página. Guardar actividad pendiente futura y pulsar «Enviar / actualizar en Google». Comparte solo título, fecha y opción de aviso, sin temario/disponibilidad. Duración propuesta fija de 30 minutos. Aviso popup solicitado al inicio si notify=true; sin aviso si false. El identificador remoto depende del ID local; repetir actualiza en vez de duplicar. Una colisión de un evento ajeno se bloquea. Renovación de acceso serializada en proceso, refresh token protegido por DPAPI. Errores Google se muestran sin cuerpos remotos ni secretos.

No hay sincronización de fondo o bidireccional. Editar localmente requiere volver a enviar. Completar/eliminar localmente no cambia Google; revisar y retirar allí los eventos que ya no correspondan. Los cambios manuales en el evento remoto pueden sobrescribirse al volver a enviarlo. Recrear una actividad eliminada recibe nuevo ID y podría duplicar el compromiso; revisar antes de enviar. La opción antigua de preparar un borrador Google permanece, pero no debe usarse además del envío directo para la misma actividad.

No se enviaron actividades reales ni se crearon eventos de prueba en la cuenta. Verificado calendario real y endpoint local autorizado=true/calendarReady=true; esto no demuestra entrega de aviso al celular. Pendiente comprobar calendario visible/sincronizado en Android y enviar una actividad de prueba elegida por el usuario.

173 core + 124 extended + 6 Python = 303 pruebas aprobadas. Informe .local/verification/2026-11-17T02-20-49-586Z.json. Cinco pruebas nuevas de servicio con fixtures: creación única/consulta, estado incierto, envío/actualización estable y exclusión de temario, conflicto ajeno, renovación concurrente. No certifican recepción de notificaciones ni apariencia visual de la interfaz. Activación de servidor conserva almacenes locales revisados.


## Prueba real de aviso Google · 2026-11-16
Usuario solicita prueba en agenda y aviso por Google Calendar. Creada actividad sintética Prueba de aviso Cortana para 2026-11-16 21:56 America/Bogota, guardada mediante API local y enviada a Google. Lectura posterior del mismo evento confirma status=confirmed, inicio correcto y popup con minutes=0, useDefault=false. Sin actividades ajenas modificadas. Recibo Android pendiente de confirmación del usuario; la API no lo certifica. Evidencia privada mínima en .local/google/notice-test.json; no contiene tokens ni credenciales. El evento no se elimina antes del aviso.

