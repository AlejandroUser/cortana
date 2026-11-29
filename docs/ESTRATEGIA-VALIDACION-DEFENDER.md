# Estrategia de validación de Cortana Defender

Propuesta de dirección · 2026-11-21

## Punto de partida

El agente local aprobó ocho casos de correo. En la instancia habitual se verificaron un análisis rápido de Windows y la detección automática de un correo normal después de moverlo de Spam a Recibidos. La prueba de malware del antivirus, el correo sospechoso de extremo a extremo, los controles físicos y el respaldo externo están pendientes. La cifra de ocho casos describe la batería actual.

## Etapas y criterios de salida

| Orden | Entorno | Trabajo de desarrollo | Evidencia de salida |
| --- | --- | --- | --- |
| 1 | Servidor y datos aislados | Ampliar la batería vigente. Añadir español e inglés, urgencia legítima, diferencias de remitente, formatos MIME, archivos grandes, duplicados, fallos de Gmail y entradas que contienen instrucciones. Incorporar pruebas de sesión, acceso Android y autorización de rutas según OWASP ASVS. | Cada caso crítico comprueba resultado, explicación y ausencia de acciones externas. Los fallos se reproducen con un fixture y quedan en la batería. |
| 2 | Gmail dedicado y Windows real | Confirmar casos de correo inocuo normal, urgente y simulación de phishing sin enlaces funcionales. Registrar entrega, carpeta, veredicto y latencia. Comprobar los eventos de análisis y sus identificadores. Verificar BitLocker, TPM y Arranque seguro en modo lectura y restaurar una muestra de un respaldo externo a una carpeta separada. | Evidencia por origen y correlación del resultado. Registrar omisiones por Spam, tamaño y permisos. Comparar hashes de los archivos restaurados. |
| 3 | Windows de laboratorio y datos grabados | Usar AMTSO/EICAR para verificar la cadena del antivirus en una VM aislada con instantánea, manteniendo activas las protecciones. Leer eventos 1116 de detección y 1117 de acción cuando se produzcan. Reproducir registros seleccionados de Splunk u OTRF como datos offline y combinar casos de actividad normal e incidente. Evaluar Sysmon si la telemetría existente resulta insuficiente. | Cortana distingue detección, acción y ausencia de evidencia. Produce una línea temporal con origen, hora e identificador. La prueba de EICAR mide el recorrido de la alerta, sin extrapolar cobertura. |
| 4 | Laboratorios externos de Blue Team | Empezar con investigación de correo en LetsDefend y pasar a forense de Windows o red en CyberDefenders. Usar los entornos y artefactos permitidos por cada ejercicio. Traducir un aprendizaje por laboratorio a un caso sintético propio o a registros redistribuibles. | Cortana clasifica evidencia nueva en un conjunto reservado y explica sus límites. El resultado de cada plataforma y la regresión local quedan registrados por separado. |

## Función del agente

El agente ejecuta casos predefinidos, compara resultados, produce un informe y vuelve a comprobar cada corrección. Dirección revisa las diferencias y decide qué cambios pasan a la instancia habitual. En pruebas con cuentas o equipos reales el agente ejecuta el caso supervisado con alcance específico. Los ejercicios en plataformas externas se limitan al análisis defensivo dentro de su entorno y a los datos cuyo uso esté permitido.

Para ampliar escenarios usar ejercicios de mesa de CISA y NIST. Incluir cuenta comprometida, pérdida física, falso positivo e interrupción del lector. Verificar qué se observó, a quién se avisa, cómo se confirma una acción y cómo se comprueba la recuperación.

## Registro y métricas

- Cada caso lleva identificador, versión, fuente, controles esperados, resultado observado, latencia y decisión. Guardar identificadores técnicos y evidencia mínima, sin cuerpos de correos ni secretos.
- Separar falso positivo, alerta omitida, prueba bloqueada por Gmail y datos insuficientes. Medir tiempos desde llegada hasta alerta y contar alertas duplicadas. Mostrar los denominadores de cada conjunto de pruebas.
- Mantener un conjunto de casos reservados para validar cambios de reglas. Priorizar cualquier permiso insuficientemente restringido, acción indebida o alerta crítica omitida.
- Entrega inicial propuesta. Añadir controles de acceso del panel, cerrar las pruebas de correo real y diseñar la recepción de eventos 1116 y 1117 usando fixtures antes de la VM.

## Referencias oficiales

- [OWASP ASVS](https://asvs.owasp.org/) · requisitos de verificación web.
- [Microsoft Defender Antivirus · eventos](https://learn.microsoft.com/en-us/defender-endpoint/troubleshoot-microsoft-defender-antivirus) · detección y acción.
- [Microsoft Sysmon](https://learn.microsoft.com/en-us/sysinternals/downloads/sysmon) · telemetría adicional.
- [AMTSO · comprobaciones de protección](https://www.amtso.org/security-features-check/) · comprobaciones estándar.
- [Splunk Attack Data](https://research.splunk.com/attack_data/) y [OTRF Security Datasets](https://github.com/OTRF/Security-Datasets) · registros para análisis offline.
- [NIST SP 800-61 Rev. 3](https://csrc.nist.gov/projects/incident-response) y [recursos de preparación y ejercicios](https://csrc.nist.gov/Projects/incident-response/preparation-resources) · coordinación, respuesta y recuperación.
- [LetsDefend](https://letsdefend.io/) · SOC simulado y curso de análisis de phishing anunciado como gratuito.
- [CyberDefenders](https://cyberdefenders.org/blueteam-ctf-challenges/) · laboratorios Community, Trial y Premium; comprobar el acceso de cada uno.

## Evidencia de la etapa 1 · 2026-11-21

Desde el proyecto se ejecuta con `node scripts/agente-pruebas-defender.cjs`. Se aprobaron 13 casos de correo y dos suites de Gmail simulado y acceso de PC y pasarela móvil. La prueba de acceso usa rutas reales contra servidores aislados. Se verificaron tokens ausentes, incorrectos y de otro proceso, origen ajeno, sesión móvil caducada y duplicados. Gmail simulado verifica recuperación de un fallo y exclusión de correos ajenos al piloto. Las suites core, extended y python también pasaron. Evidencia local en .local/defender-lab/correo-MtJsrI/informe.json. Esta ejecución no certifica ASVS ni verifica Android físico.


## Evidencia de la etapa 2 · 2026-11-21

Gmail confirmó dos autoenvíos autorizados al buzón de Cortana, sin enlaces ni adjuntos. Ambos llegaron a Recibidos. La instancia habitual devolvió:

| Caso | Veredicto automático | Tiempo desde registro de Gmail hasta la consulta observada |
| --- | --- | --- |
| Urgencia legítima | Sin señales observadas | 56 s aproximadamente |
| Solicitud ficticia de credenciales | Sospechoso; solicita contraseña o código | 31 s aproximadamente |

La consulta de Windows encontró tres análisis con eventos de inicio y cierre para el mismo identificador. Queda pendiente comprobar la presentación del resultado en Android físico, leer BitLocker, TPM y Arranque seguro con elevación y verificar una restauración desde un respaldo externo o preexistente. La restauración anterior de tres archivos de Cortana cubre el procedimiento de copia local.

### Verificación de pendientes

La captura móvil coincide con los tres veredictos de la API habitual, incluida la alerta de credenciales y su explicación. Windows confirmó TPM 2.0 presente, inicializado y listo para almacenamiento y atestación. El modo UEFI quedó comprobado, y la consulta de Arranque seguro y cifrado requiere elevación. Se verificaron 22 archivos del respaldo preexistente de Biblioteca y Agenda, se restauraron a una carpeta nueva y volvieron a verificarse los 22 contra el manifiesto. La prueba usó almacenamiento local y no acredita recuperación tras pérdida del disco.

### Cierre de la etapa 2

La consulta elevada de Windows confirmó TPM presente y listo, BitLocker desactivado con C: completamente descifrada, y Arranque seguro desactivado. Información del sistema corroboró Arranque seguro desactivado. El ejercicio de recuperación se completó desde el respaldo preexistente de Biblioteca y Agenda. La recuperación tras pérdida del disco queda sin verificar.

## Inicio de la etapa 3 · 2026-11-21

El panel incorpora una línea temporal de detecciones 1116 y acciones 1117. Enlaza una acción con una detección anterior cuando comparten un ID válido y distingue «permitido» de «cuarentena». Se omiten rutas, nombres de archivos, usuarios e identificadores de detección en la respuesta del panel. Pasaron las pruebas de correlación, acciones sin pareja y deduplicación. El registro local estuvo disponible y no devolvió eventos 1116/1117 en siete días. Pendiente activación del nuevo código en la instancia habitual con Groq, EICAR en VM y registros grabados.

### Reproducción de un registro grabado

El comando `node scripts/reproducir-defender.cjs archivo.evtx` aplica el mismo extractor y correlacionador del panel a un archivo de hasta 64 MiB. Se leyó exclusivamente el EVTX público de Defender de EVTX-ATTACK-SAMPLES, revisión 4ceed2f4706daf601c212a8f91c113dd85349a2c. SHA-256 D7BEBBE4A9BD6FDCFE53E019E7386A983F89C2FC7919FC51ECF249453ED60780. Resultado: 6 detecciones, 4 cuarentenas y 1 permiso, las 5 acciones con detección vinculada. El registro real del PC confirmó el caso sin eventos. Windows 11 Pro está instalado y el procesador dispone de extensiones de virtualización, pero Windows informa que están desactivadas en firmware. Para EICAR se requiere habilitarlas y arrancar una VM aislada.

- [Muestra EVTX del repositorio](https://github.com/sbousseaden/EVTX-ATTACK-SAMPLES/blob/4ceed2f4706daf601c212a8f91c113dd85349a2c/AutomatedTestingTools/WinDefender_Events_1117_1116_AtomicRedTeam.evtx)
- [Requisitos de Windows Sandbox](https://learn.microsoft.com/en-us/windows/security/application-security/application-isolation/windows-sandbox/windows-sandbox-install)

### CT-03 · Windows Sandbox e invitado Hyper-V

Sandbox quedó habilitado tras reiniciar. En Windows Sandbox, WinDefend figura Stopped y Disabled, sin servicio ni protección en tiempo real. El guion interrumpió la prueba antes de generar EICAR. La alternativa prepara una VM de generación 2 sin conexión de red, con 4 GiB, dos CPU virtuales y un disco dinámico de 80 GB. ISO oficial de evaluación descargada en .local/defender-lab/hyperv, con 8.228.114.432 bytes coincidentes con la longitud del servidor. La habilitación de Hyper-V quedó bloqueada al cancelarse la elevación. El instalador del invitado y el ensayo EICAR siguen pendientes.

Neon agotó el plazo. Flash completó la revisión del diseño y confirmó que la ausencia de Defender o de eventos correlacionables deja el resultado inconcluso. La revisión de los guiones está en cortana/defender-ct03, 8e7c196.

- [Hyper-V para Windows 11](https://learn.microsoft.com/en-us/windows-server/virtualization/hyper-v/get-started/install-hyper-v)
- [ISO de evaluación de Microsoft](https://www.microsoft.com/en-us/evalcenter/download-windows-11-enterprise)
