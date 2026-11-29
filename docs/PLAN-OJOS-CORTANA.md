# Plan de aplicación · Ojos de Cortana

21 de noviembre de 2026 · Propuesta

**Objetivo.** Desde Android, escoger un cuaderno de Gemini Notebook, revisar una pregunta, enviarla desde el navegador del PC y recuperar respuesta, referencias y destino. El ensayo anterior en Edge usó una página ficticia. La interfaz de Google con sesión real queda por validar.

| Fase | Entrega | Criterio de aceptación |
| --- | --- | --- |
| 1. Observar | Navegador en perfil dedicado. Lectura de elementos por rol y nombre. Captura de la zona relevante cuando un gráfico o control lo necesite. | Identifica cuaderno y controles esperados. Se detiene ante sesión cerrada, cuaderno equivocado o control ambiguo. |
| 2. Consultar | Prueba con un cuaderno elegido y fuentes ficticias ya cargadas. Cortana muestra destino y pregunta exacta. La autorización se vincula a ambos. | Después de confirmar, se envía una sola pregunta. Se muestra la respuesta con las citas recuperadas y el enlace al cuaderno. Las citas que no se puedan comprobar quedan indicadas. |
| 3. Recuperar | Actividad conserva estado y evidencia de la operación. Antes de reintentar, comprueba el historial visible. | Se ensayan cierre de sesión, interfaz que cambia, respuesta demorada, PC inaccesible y respuesta perdida. Si el envío queda incierto, Cortana pausa el flujo y pide revisión. |
| 4. Integrar | El resultado puede volver a Biblioteca con origen declarado y estado sin verificar. Desde allí se puede abrir un borrador de repaso en Agenda. | En Android se puede elegir, confirmar, ver referencias y regresar al resultado desde Actividad. Guardar el borrador en Agenda sigue siendo un acto explícito. |

El motor recibe el contexto mínimo necesario. Los dominios y acciones permitidos se deciden fuera del modelo. La sesión de Google la abre el usuario en el navegador dedicado. El contenido leído se trata como datos y no puede autorizar acciones. Para enviar archivos del PC, usar selección y lectura de archivos del sistema más un conector de correo; la evidencia debe identificar el archivo y el destinatario exactos antes de confirmar.

**Veredicto.** Playwright es una base apropiada para un recorrido definido. La visión complementa los controles semánticos. Se evaluará el flujo real antes de usarlo desatendido. La API REST consultada administra cuadernos y fuentes. Conviene volver a comprobar si incorpora chat antes de consolidar la automatización.

- [Playwright, selección de controles](https://playwright.dev/docs/locators) y [capturas](https://playwright.dev/mcp/tools/screenshots).
- [Google, API REST de Gemini Notebook](https://developers.google.com/notebook/reference/rest) y [condiciones del servicio](https://policies.google.com/terms).

## Desarrollo del primer prototipo · 2026-11-21

1. Implementado el navegador aislado de Edge con Playwright. El catálogo tiene dos páginas oficiales preseleccionadas. La observación muestra título, encabezados, texto acotado y una captura del área visible. Las páginas públicas se abren sin sesión, con JavaScript desactivado y sin seguir redirecciones.
2. Implementado el cuaderno local ficticio en Actividad. Preparar devuelve un borrador temporal ligado a su destino y pregunta. Confirmar ejecuta un solo envío por borrador. Si no se confirma la respuesta, el resultado queda en estado incierto. La aplicación usa controles accesibles y no delega permisos al modelo.
3. Verificados con Edge real los dos destinos públicos y el recorrido de confirmación, consulta y cita ficticia a 390 px. Pasaron pruebas de catálogo cerrado, borrador vencido, concurrencia y controles ausentes. No se accedió a una sesión privada de Google. El texto y las capturas del prototipo no se guardan por defecto en producción. Las capturas de las pruebas quedan en .local.
4. Siguiente puerta de aceptación: conectar una sesión dedicada elegida por el usuario a un cuaderno con fuentes ficticias, localizar los controles reales y comprobar las citas y los estados de sesión. Después integrar el resultado revisable en Biblioteca y Agenda.

La entrada de prueba es Actividad → Ojos de Cortana. El lanzador de prototipo aislado es `node scripts/prototipo-ojos.cjs`, con puerto local 4321 y datos de aplicación en memoria. Se probó con el runtime de Node que incluye Playwright y Edge. La apertura del proceso persistente de demostración fue rechazada por el control de ejecución. La comprobación integral se hizo levantando un servidor de pruebas que se cerró al terminar. La instancia habitual sigue en su configuración anterior. Defender es la siguiente prioridad después de completar la prueba del cuaderno real.

## Prueba con cuenta real · 2026-11-21

El cuaderno de prueba devolvió 159,15 Hz y 79,58 Hz y citó la fuente ficticia. Al pulsar la cita número 1 con los controles de la ventana, Gemini Notebook abrió el fragmento que contiene ambos valores. Se comprobó la trazabilidad visual de la consulta ya enviada, sin reenviarla.

Se añadió un verificador local de solo lectura que valida URL exacta, título, presencia del chat y unicidad de la pregunta antes de extraer etiquetas de cita. Pasó pruebas con controles simulados. El comando `node scripts/inspeccionar-cuaderno.cjs URL TITULO PREGUNTA_EXACTA` requiere cerrar primero la ventana del perfil dedicado. Falta ejecutar ese verificador contra el cuaderno real; la cita de la cuenta real se validó mediante control de ventana. Sigue pendiente automatizar un nuevo envío confirmado desde Cortana.

## Cierre del piloto de Ojos · 2026-11-21

El verificador automático recuperó la consulta original y su cita en el perfil dedicado, con el título y la identidad del cuaderno verificados. Tras autorización explícita se envió una pregunta nueva por la API del prototipo. La UI tardó más que el primer plazo y el envío quedó inicialmente sin confirmar. Se verificó una única aparición en el historial con la cita a la fuente ficticia. Se amplió el tiempo de observación y se añadió la comprobación de historial de solo lectura y un registro de intento previo al clic para prevenir repeticiones incluso si se reinicia Cortana.

Ojos está activo en la instancia habitual, con el cuaderno de prueba habilitado. Se comprobó la recuperación de la respuesta real y su cita desde esa instancia, sin otro envío. Groq y el acceso móvil siguieron activos. El usuario puede guardar el resultado en una materia de Biblioteca como sin verificar y preparar un borrador en Agenda. En Edge a 390 px, un caso ficticio guardó un solo resultado y abrió un borrador sin escribir un compromiso. El piloto no autoriza cuadernos distintos al configurado.

## Varios cuadernos y búsqueda de fuentes · 2026-11-21

En Actividad → Ojos de Cortana → Crear o vincular cuadernos se puede registrar un título y el enlace directo de un cuaderno existente. El registro queda local y los cuadernos aparecen como destinos independientes. Cortana comprueba el título y el enlace antes de usar cada cuaderno en el perfil dedicado de Edge.

El formulario de búsqueda envía únicamente el tema público a Crossref y muestra candidatos con DOI, autor y año. El usuario elige tres y confirma la creación. El servicio usa la API oficial de Google, conserva el identificador del nuevo cuaderno y muestra el estado de cada fuente. Una creación o importación incierta no se repite automáticamente. En caso de creación incierta, revisar Gemini Notebook y vincular el cuaderno manualmente si aparece. Que haya metadatos públicos en Crossref no garantiza acceso al texto completo ni importación exitosa.

La creación requiere que un proyecto de Google Cloud tenga Gemini Notebook API habilitada y un cliente de escritorio autorizado para el alcance https://www.googleapis.com/auth/notebook. Guardar el JSON del cliente en .local/google-notebook/client.json y ejecutar `node scripts/conectar-google-notebook.cjs` desde Cortana. Iniciar sesión con la misma cuenta del perfil dedicado de Ojos. El permiso de Calendar y la sesión del navegador son independientes de esta autorización. Google protege la operación con OAuth y Cortana guarda la autorización con DPAPI. El piloto no contiene client.json ni autorización del usuario.

Se comprobó Crossref con una consulta pública de hábitos. En Edge a 390 px se verificó, con Google simulado, que se conservan los destinos antiguos al añadir el nuevo, aparecen tres importaciones y se puede preparar la consulta para el nuevo cuaderno. Pendiente una creación real y comprobar las citas desde Android físico.

### Autorización real · 2026-11-21

La consola confirmó Gemini Notebook API habilitada en Cortana. El consentimiento OAuth se completó en Edge y se guardó mediante DPAPI. Se validó mediante una consulta de solo lectura a Google y la instancia habitual informó autorización disponible. Se añadió el identificador de proyecto al encabezado y el estado oficial ACTIVE ahora se presenta como Lista. Falta confirmar las tres fuentes y ejecutar el primer piloto de creación real.

## Ojos e interacción con el PC · propuesta del 28 de noviembre de 2026

**Meta del piloto.** Desde Android, pedir «envía mi informe de robótica a este correo», identificar el documento correcto en el PC, revisar el destinatario y obtener un resultado comprobable. La misma arquitectura debe servir para abrir una nota local o consultar un cuaderno.

**Punto de partida.** Ojos dispone de un adaptador de navegador y pruebas de borradores con caducidad, destino exacto y recuperación de envíos inciertos. Existen una pasarela móvil y una cola local que conviene evaluar antes de añadir otra. El conector de Gmail de Defender solicita lectura. El envío de adjuntos será una capacidad separada con su propio consentimiento. Estas versiones corresponden al módulo Ojos.

| Versión y prioridad | Entrega | Prueba que permite avanzar |
| --- | --- | --- |
| 0.1 · P0. Estabilidad | Repetir el flujo de Notebook desde el móvil. Asociar la orden, el destino y el resultado a un identificador visible en Actividad. Medir tiempo hasta respuesta, operaciones duplicadas y recuperaciones. | En un cuaderno de prueba, envío normal, doble toque, sesión cerrada y desconexión después de enviar. Un solo envío por orden. Al volver, recuperar el resultado o indicar qué falta comprobar. |
| 0.2 · P1. Observar Windows | Prototipo local que lea título y controles accesibles de la ventana elegida mediante UI Automation. Usar primero Bloc de notas con texto ficticio. Si falta un control, evaluar captura de la ventana bajo solicitud, con vista previa y procesamiento local. | Identificar correctamente la ventana entre dos documentos parecidos. Si cambia el foco, aparece un diálogo inesperado o se bloquea el PC, detener la acción y explicar el motivo en Android. |
| 0.3 · P1. Actuar en el escritorio | Incorporar tres acciones explícitas: abrir un documento de una carpeta elegida, enfocar su ventana y preparar texto en un borrador. Cada acción declara aplicación, objeto y resultado esperado. Incorporar Cancelar en Actividad. | Abrir una nota de prueba en Obsidian, preparar un borrador y cancelar antes de guardarlo. Probar nombres duplicados, archivo movido y dos solicitudes simultáneas. Ningún campo de otra ventana recibe texto. |
| 0.4 · P2. Archivo del PC a Gmail | Resolver el archivo dentro de la carpeta autorizada. Mostrar en Android nombre, tamaño, destinatario y asunto. Vincular la confirmación a esos datos y al contenido exacto. Si cambia el archivo o el destinatario, renovar la vista previa. | Con un PDF ficticio y un buzón propio, verificar recepción y coincidencia del adjunto. Repetir con doble toque, permiso revocado y pérdida de conexión después del envío. Un envío incierto queda pendiente de conciliación. |
| 0.5 · P2. Continuidad móvil | Persistir la orden y sus pasos mínimos. Distinguir PC inaccesible, sesión bloqueada, en ejecución, pendiente de confirmación y completada. Mostrar antigüedad de la última señal. | Cortar Wi-Fi, cerrar la app móvil y suspender el PC en distintos pasos. Al volver, ambos dispositivos muestran la misma orden y su estado. Una acción externa caducada requiere nueva confirmación. |

**Decisión técnica propuesta.** Usar el conector para archivos y correo, Playwright para páginas web y controles de accesibilidad para ventanas Windows. Reservar la visión para elementos que esos mecanismos no describen. El texto de páginas, documentos y capturas es contenido a interpretar. Los permisos y los destinos se validan en el ejecutor local. Probar rutas relativas, enlaces fuera de la carpeta elegida y documentos que incluyan falsas instrucciones. Conservar en Actividad el resultado mínimo, evitando cuerpos de correo, capturas y contenido personal en los registros.

**Responsables y evidencia.** Astra especifica el recorrido y decide el cierre sobre una revisión concreta. Sol implementa una versión por entrega. Terra ejecuta el recorrido y sus fallos con datos ficticios. Para cada versión registrar revisión Git, casos aprobados y fallidos, duplicados y tiempo observado. La aceptación final incluye Android físico, Windows y la recepción real del archivo de prueba. La primera entrega será 0.1; el consentimiento nuevo de correo corresponde a 0.4.

### Entrega 0.1 en desarrollo · 2026-11-28

Actividad lista las consultas confirmadas y recupera detalle por identificador. La comprobación del historial de Google usa lectura. Edge aislado reprodujo la pérdida de respuesta y recarga con un envío ficticio y una lectura. La pasarela móvil rechazó la sesión caducada. La base local conservó un intento interrumpido como sin confirmar tras reapertura. Las pruebas usaron datos ficticios. Pendientes activación en la instancia habitual y aceptación en Android físico.

### Plan de ejecución del piloto de escritorio · 2026-11-28

1. Integrar el adaptador Windows en la API privada de Cortana y reutilizar la pasarela móvil. Cerrar esta fase al comprobar que una sesión sin autorización no puede enumerar ventanas ni actuar.
2. Mostrar en Actividad un selector de ventanas de Bloc de notas. Al solicitar observación, devolver el título y las clases de controles accesibles. Comprobar ventanas desaparecidas, cambios de foco y selección obsoleta con una prueba aislada.
3. Llevar al frente una ventana seleccionada por el usuario y verificar cuál terminó en primer plano. Probar con una ventana de laboratorio y registrar los límites que imponga Windows.
4. Integrar con la instancia habitual después de las pruebas y verificar Ojos de Notebook junto con Ojos del PC. Reservar el ensayo en Android físico para el dispositivo del usuario.

Este piloto cubre observación y foco. Apertura de documentos autorizados, borradores editables y envío de adjuntos conservan sus criterios en las versiones 0.3 y 0.4 de la hoja de ruta.

2026-11-28 · Ojos del PC y el historial de Notebook quedaron activos en la instancia habitual tras el reinicio autorizado. Se conservaron las capacidades comprobadas y la pasarela móvil. Windows identificó y observó una ventana de Bloc de notas de prueba. En el ensayo desde segundo plano denegó traerla al frente. Pasaron 221 pruebas principales, 158 ampliadas y 7 de Python.

Aceptación pendiente: en Android físico volver a abrir una consulta real de Notebook y observar una ventana de prueba elegida. Repetir enfoque de otra ventana bajo las restricciones normales de Windows y verificar visualmente el resultado.

Ensayo nativo final: dos ventanas de laboratorio identificadas con control de documento; cambiar de pestaña invalidó la selección previa. El foco ya activo se confirmó. Windows denegó transferirlo desde segundo plano. Se retiraron las pestañas de prueba.
