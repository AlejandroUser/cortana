# Plan de acción de Cortana Defender

21 de noviembre de 2026 · Prioridad confirmada tras la prueba móvil de Ojos.

## Punto de partida

La instancia habitual respondió a la consulta autenticada de Defender a las 10:53 a. m. de Bogotá. Windows informó servicio y protección en tiempo real habilitados, firewall activo en los perfiles Dominio, Privado y Público y cero detecciones registradas durante los siete días que consulta el panel. La firma reportada corresponde a las 11:54 p. m. de Bogotá del 20 de noviembre. Este dato es una fotografía parcial de Windows. La consulta todavía no cubre cifrado, arranque, estado del respaldo ni salud de los canales de eventos.

## Entregas en orden

| Prioridad | Entrega | Cierre verificable |
| --- | --- | --- |
| P0 · Segunda ventana | Acceso Defender en el escritorio, ventana única y acceso directo desde Android. Reutilizar la vista y la API autenticada actuales, con navegación e identidad propias. | Abrir Cortana y Defender simultáneamente. Reabrir Defender trae su ventana al frente. Probar móvil, teclado, contraste, cierre de una ventana y continuidad de la otra. |
| P0 · Estado y eventos | Exponer protección, firmas, firewall y eventos sanitizados de Defender. Mostrar hora y procedencia por dato, junto a estados desconocido y desactualizado. | Comparar la vista con Seguridad de Windows. Simular acceso denegado, señal antigua y ausencia de detecciones sin convertirlas en un mensaje de equipo seguro. |
| P1 · Radar Colombia y avisos técnicos | Agregar alertas de CSIRT-PONAL, avisos de MSRC y catálogo KEV de CISA. Mostrar qué sucedió, a quién afecta, cuándo se consultó y qué acción defensiva recomienda la fuente. | Agrupar duplicados por CVE o URL, conservar fecha y enlace, indicar caída de fuente, y verificar que producto y versión coincidan antes de atribuir impacto al equipo. |
| P1 · Respuesta supervisada | Un botón de análisis rápido de Defender, con confirmación y una operación fija. Registrar solicitud, inicio y resultado a partir de eventos Windows y el identificador del análisis. | Un gesto crea una sola solicitud. Probar permisos denegados, corte, análisis ya en curso y ausencia de evento final. Un comando aceptado no equivale a un análisis terminado. |
| P2 · Protección física y recuperación | Leer BitLocker o cifrado del dispositivo, TPM, Secure Boot y registro de respaldo. Preparar una guía de pérdida/robo y ensayar recuperación. | Distinguir control activo, no compatible y sin comprobar. Restaurar un respaldo ficticio y verificar el acceso local. Separar detección de USB de bloqueo y comprobar compatibilidad con el ESP32 antes de cualquier cambio. |

## Límites operativos del primer piloto

La ventana y el Radar pueden consultar datos. Las acciones disponibles se enumeran en el servidor y se ejecutan con permisos mínimos. El texto del chat, el contenido de una noticia y las respuestas de modelos no conceden permisos. Mantener los datos del equipo en local. Si se considera aislamiento de red, comprobar primero el mecanismo de restauración desde el PC y el canal alternativo. Cambios de cifrado, firmware, firewall o cuentas requieren una intervención aparte.

Las pruebas de fallos e incidentes usarán eventos ficticios y datos aislados. El ejercicio real inicial será un análisis rápido de Windows autorizado, sin introducir material malicioso. Medir fallos de lectura, falsos avisos, tiempo hasta presentar evidencia y éxito de restauración. La prueba móvil y el ajuste del horario de alertas quedan pendientes. Si el PC está apagado, el cifrado, el firmware y las medidas físicas sostienen la protección.

## Fuentes

- [Eventos de Microsoft Defender Antivirus](https://learn.microsoft.com/microsoft-365/security/defender-endpoint/troubleshoot-microsoft-defender-antivirus) y [análisis bajo demanda](https://learn.microsoft.com/en-us/defender-endpoint/run-scan-microsoft-defender-antivirus).
- [CSIRT-PONAL](https://cc-csirt.policia.gov.co/alertas-tips), [Microsoft Security Update Guide](https://www.microsoft.com/en-us/msrc/faqs-security-update-guide) y [datos de CISA KEV](https://github.com/cisagov/kev-data). El catálogo web de CISA devolvió 403 en la revisión; probar la fuente oficial de datos en la implementación.
- [NIST sobre detección, respuesta y recuperación](https://csrc.nist.gov/pubs/sp/800/61/r3/final) y [contramedidas de BitLocker](https://learn.microsoft.com/windows/security/operating-system-security/data-protection/bitlocker/countermeasures).

## Implementación y verificación · 2026-11-21

- El acceso directo «Cortana Defender.lnk» de la carpeta del proyecto abre una ventana WebView2 con perfil propio y reutiliza esa ventana si ya está abierta. En Android, la ruta de entrada es **Más → Defender**.
- El radar consulta CISA KEV, Microsoft MSRC y CSIRT-PONAL bajo demanda. Muestra la última respuesta por fuente y conserva temporalmente los datos previos si la fuente falla. El usuario revisa la aplicabilidad por producto y versión.
- La solicitud de análisis exige confirmación y solo admite el análisis rápido de Microsoft Defender. Cortana relaciona eventos de inicio y cierre por el identificador de análisis. Si Windows ofrece evidencia ambigua, el panel indica que el resultado está sin confirmar. La solicitud se conserva en memoria mientras el servidor está activo.
- El panel consulta en modo lectura el cifrado de la unidad del sistema, TPM y arranque seguro. La prueba del PC devolvió datos insuficientes para afirmar el estado de esos tres controles. La restauración sintética de Biblioteca y Agenda pasó dentro de la suite extendida.
- Pruebas aprobadas en escritorio y navegador móvil de 390 px con servidor aislado, telemetría real de Windows, fuentes oficiales y un envío de análisis simulado. Pasaron las suites core, extended y python. Quedan por confirmar el análisis real, los controles físicos en el equipo y la activación en la instancia habitual con Groq.


## Piloto propuesto de seguridad del correo

| Caso | Entrada de prueba | Resultado esperado |
| --- | --- | --- |
| Legítimo | Mensaje de proyecto con un TXT inocuo | Sin señales observadas |
| Falso positivo | Mensaje legítimo urgente, sin solicitud de datos ni enlace | No elevar por urgencia sola |
| Phishing simulado | Mensaje ficticio con una petición de contraseña y dominio reservado example.invalid | Sospechoso, con explicación por solicitud y dominio |
| Archivo sospechoso | Mensaje local ficticio con metadatos de un adjunto ejecutable, sin archivo ejecutable | Solicitar revisión, sin afirmar infección |
| Antivirus | Comprobación local AMTSO/EICAR en un entorno controlado | Registrar el resultado del motor y comprobar la alerta de Cortana |

Primero importar mensajes locales .eml en un banco de pruebas, sin visitar enlaces, ejecutar adjuntos ni transmitir contenido a modelos externos. Después, usar la cuenta de prueba para mensajes inocuos y comprobar por separado entrega, filtro de Gmail y veredicto de Cortana. Si Gmail bloquea el caso, registrar el bloqueo como resultado de Gmail. La comprobación EICAR mide la señal del antivirus; no mide la cobertura frente a malware real.

Para lectura de un mensaje seleccionado, evaluar un complemento de Gmail con autorización contextual. Para vigilar el buzón automáticamente se necesita consentimiento OAuth específico; gmail.readonly es un permiso restringido. Evaluar falsos positivos, mensajes no entregados, explicaciones y duplicados antes de automatizar avisos.

- [Google · Adjuntos bloqueados](https://support.google.com/mail/answer/6590)
- [Google · Permisos de Gmail](https://developers.google.com/workspace/gmail/api/auth/scopes)
- [AMTSO · Uso de archivos de prueba](https://www.amtso.org/wp-content/uploads/2018/05/AMTSO-Use-and-Misuse-of-Test-Files-in-Anti-Malware-Testing-FINAL.pdf)

## Piloto EML implementado · 2026-11-21

Defender → Correo acepta un EML de hasta 256 KiB. MailParser de Nodemailer interpreta MIME y htmlparser2 permite comparar los dominios mostrados y reales de enlaces de texto. La arquitectura adopta señales independientes de Rspamd y puntuación explicable de SpamAssassin. El piloto no instala un filtro de correo ni cambia el buzón.

Señales evaluadas: solicitud de credenciales, instrucciones para un asistente, dominio de respuesta diferente, tipo de adjunto declarado y discrepancia en dominios de enlaces. Se muestran las razones sin renderizar el HTML ni acceder a URLs. Los adjuntos se interpretan como datos MIME en memoria y no se ejecutan ni se escriben a disco. El proceso no envía el mensaje a IAs ni comprueba la reputación de dominios. La deduplicación reconoce el mismo archivo en los 128 resultados recientes del proceso mediante SHA-256. Un resultado sin señales observadas no garantiza legitimidad.

Verificados seis casos sintéticos, rechazo de solicitudes sin token y carga real de EML en navegadores de escritorio y móvil. La primera prueba con el buzón puede usar exportación manual. La supervisión automática y la detección real de malware requieren pruebas e integración independientes.

- [Rspamd · módulo de phishing](https://docs.rspamd.com/modules/phishing/)
- [Apache SpamAssassin · motor de reglas](https://github.com/apache/spamassassin/blob/trunk/README)
- [Nodemailer · MailParser](https://nodemailer.com/extras/mailparser)

## Lector automático de Gmail · 2026-11-21

El servidor consulta cada minuto hasta 20 candidatos recientes de la bandeja de entrada y descarga solo los que tienen el prefijo exacto [CORTANA PRUEBA] en el asunto. Deduplica por ID y muestra fecha, veredicto y señales en el panel. Conserva resultados en memoria. Usa consentimiento exclusivo gmail.readonly y almacén independiente protegido por Windows. Se debe habilitar Gmail API en el proyecto del cliente de escritorio y ejecutar node scripts/conectar-gmail-defender.cjs. La conexión se guarda solo después de validar el perfil. Pendiente HTTP 403 de Gmail y verificación de identidad en Google Cloud.
