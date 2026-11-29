# Informe y veredicto · Cortana Defender

21 de noviembre de 2026 · Propuesta

## Veredicto

Recomiendo una segunda ventana principal, con un acceso «Cortana Defender» en escritorio, una entrada en Android y un acceso cruzado desde Actividad. Compartiría el servidor y la sesión de Cortana. Tendría su propia navegación y estado, y podría permanecer abierta junto al cuaderno. La aplicación actual ya tiene una vista Defender y una consulta local de Windows; este informe no certifica las protecciones activas ni implementa la ventana.

Cortana Defender debe organizar las señales, explicar su evidencia y operar herramientas nativas mediante acciones acotadas. Ningún asistente puede garantizar defensa contra cualquier ataque. Para cubrir riesgos virtuales y físicos hacen falta capas distintas con capacidad de recuperación.

## Contenido de la ventana

| Espacio | Qué muestra | Herramientas y conexiones |
| --- | --- | --- |
| Estado del PC | Protección en tiempo real, firmas, perfiles de firewall, actualizaciones y protección del arranque. Última comprobación y estado desconocido visible. | Seguridad de Windows, Defender Antivirus, Windows Update y consultas locales a BitLocker, TPM y Secure Boot, según soporte. |
| Incidentes | Qué se observó, dónde, cuándo, nivel de confianza, acción disponible y evidencia. El informe de Windows tiene prioridad sobre un resumen generado. | Historial de Defender y registro de eventos. Inicio de análisis rápido tras confirmación. |
| Radar | Avisos técnicos aplicables a software instalado, investigaciones defensivas y estafas que afecten a Colombia. | CISA KEV, MSRC, Microsoft Security y fuentes de CSIRT-PONAL/CAI Virtual. Solo obtención de información pública en el primer piloto. |
| Preparación y recuperación | Estado del cifrado, respaldo, última restauración probada y acciones ante pérdida, robo o acceso no reconocido. | Controles de Windows, respaldos locales y procedimiento de respuesta. Las claves de recuperación se gestionan fuera de los registros de Cortana. |

## Ingesta de avisos

Obtener únicamente fuentes oficiales preseleccionadas. Guardar publicación, fecha de consulta, enlace original, tipo de aviso, producto y CVE si existe. Agrupar avisos equivalentes por identificador o URL canónica. Cruzar avisos técnicos con versión e inventario local. Diferenciar coincidencia confirmada, posible, sin evidencia y datos anticuados. Un aviso del radar sobre ataques en circulación no implica infección del PC.

Propuesta de entrega: un resumen diario de estafas y avisos aplicables, revisión semanal de investigaciones y alerta inmediata solo ante evidencia local de alta confianza. Confirmar preferencias y horario antes de activar. Cuando falle una fuente, mostrar la hora del último dato y conservar el estado como desactualizado. Las explicaciones de noticias pueden generarse con datos públicos; evidencia local sensible se procesa en el PC.

## Cobertura por escenario

| Escenario | Prevención y detección | Respuesta |
| --- | --- | --- |
| Archivo malicioso o ransomware | Defender, actualizaciones, respaldo separado y restauración probada. | Leer el hallazgo, indicar la acción que tomó Windows y ofrecer un análisis. Guiar el aislamiento solo si hay una ruta de recuperación local; puede cortar el acceso desde Android. |
| Estafas y suplantación | Radar colombiano, contraste de dominios y alertas de posibles fraudes. | Explicar indicios con fuentes. Enlazar canales oficiales de reporte. Mantener archivos y enlaces sospechosos como datos. |
| Acceso físico, robo o pérdida | Comprobar bloqueo, cifrado, TPM y arranque seguro. Considerar hibernación o apagado si el equipo sale de control y el contexto lo requiere. | Indicar estado, qué datos protege cada control y pasos de recuperación. Con el equipo apagado se depende de firmware, cifrado y medidas físicas. |
| USB y cambios no esperados | Registrar la observación y comprobar si la política del equipo lo permite. Mantener una lista conocida de periféricos solo si se acuerda. | Avisar con evidencia. Evaluar controles y compatibilidad antes de bloquear. La conexión habitual del ESP32 es un caso para la prueba. |

## Prioridades y pruebas

1. **Ventana y estado de solo lectura.** Nuevo acceso, reapertura sin duplicar instancias, sección Protección y revisión real del estado de Windows. Probar permisos insuficientes, funciones no compatibles y pérdida de red.
2. **Radar.** Añadir fuentes públicas y cruzar por inventario. Probar duplicados, fuente caída y distinción entre estafa, vulnerabilidad e incidente local.
3. **Respuesta supervisada.** Añadir análisis rápido mediante una acción fija y confirmada. Verificar evento de inicio y resultado. Probar cancelación y errores. Cortana no debería abrir una terminal con permisos elevados a partir del texto de una conversación.
4. **Protección física y recuperación.** Revisar el estado de BitLocker, TPM y Secure Boot sin cambiar configuración. Ensayar restauración con datos ficticios. Antes de cualquier contención remota, confirmar licencia, compatibilidad, reversión y que quede un canal de acceso alternativo.
5. **Evaluación continua.** Casos defensivos ficticios, medir tiempo hasta detectar, falsos positivos, avisos duplicados, acciones completadas y éxito de restauración. Mantener los experimentos separados de la vista que muestra el estado real.

## Referencias

- [Microsoft Defender Antivirus](https://learn.microsoft.com/en-us/defender-endpoint/microsoft-defender-antivirus-windows) y [análisis bajo demanda](https://learn.microsoft.com/en-us/defender-endpoint/run-scan-microsoft-defender-antivirus).
- [BitLocker y contramedidas](https://learn.microsoft.com/windows/security/operating-system-security/data-protection/bitlocker/countermeasures) y [NIST SP 800-61 Rev. 3](https://csrc.nist.gov/pubs/sp/800/61/r3/final).
- [CISA KEV](https://www.cisa.gov/known-exploited-vulnerabilities-catalog), [MSRC](https://www.microsoft.com/en-us/msrc/faqs-security-update-guide) y [Microsoft Threat Intelligence](https://www.microsoft.com/en-us/security/blog/product/microsoft-defender-threat-intelligence/).
- [Alertas CSIRT-PONAL](https://cc-csirt.policia.gov.co/alertas-tips) y [Ciberseguridad de la Policía Nacional](https://www.policia.gov.co/index.php/ciberseguridad).
