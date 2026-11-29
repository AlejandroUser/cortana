# Delitos facilitados por IA y defensas para Cortana

Revisión:16 de noviembre de2026. Petición usuario: noticias e información y aplicación defensiva. Investigación, no activación de herramientas, vigilancia de personas o acceso a cuentas. No se escanean equipos ni se descargan muestras. Distinguir acusaciones judiciales, observaciones del proveedor y propuestas técnicas.

## Casos documentados

- **5nov2026, comunicado DOJ:** acusación contra tres personas por una presunta trama que imitaba voz/imagen de ejecutivos y abogados para conseguir transferencias, con unos129millones USD alegados. La actividad descrita abarca2024–2026; acusación no es condena. [Fuente judicial](https://www.justice.gov/usao-sdny/pr/three-foreign-nationals-arrested-and-charged-scheme-use-super-intelligence-defraud).
- **Informe10sep2026, actividad abril2026:** Anthropic describe una red de más de20apps de citas con miles de personajes automatizados y personas reales mezcladas para aparentar autenticidad. Son hallazgos/atribuciones del proveedor; no auditoría judicial independiente. [Informe](https://www.anthropic.com/threat-intelligence-report-september-2026).
- **13nov2025, actividad sep2025:** Anthropic reportó abuso de Claude Code en una campaña de ciberespionaje contra unas30organizaciones, con éxito en una parte. La atribución y grado de autonomía son evaluaciones de Anthropic, no certezas universales. [Reporte original](https://www.anthropic.com/news/disrupting-AI-espionage).
- **3dic2024, advertencia de contexto:** FBI/IC3 describe phishing más convincente, perfiles/documentos falsos, clonación de voz y extorsión con imágenes. No toda voz sintética es un delito, ni un mensaje bien escrito prueba autoría de IA. [Aviso oficial](https://www.ic3.gov/PSA/2024/PSA241203).

Se consultaron también resultados de Europol2026 y alerta de Bogotá2026; las páginas no entregaron contenido completo en la lectura realizada, por lo que no se usan para sostener detalles nuevos. Evitar convertir titulares, cifras globales de ciberdelito o estimaciones de automatización en pérdidas causadas exclusivamente por IA.

## Implicación de diseño

No necesitamos demostrar que un atacante usó IA para advertir sobre una solicitud peligrosa. Es más defendible comprobar remitente, dominio, petición de credenciales/códigos, cambio de cuenta, presión y canal de verificación. Esos indicadores orientan revisión, no prueban delito o identidad del responsable; un mensaje legítimo también puede ser urgente.

| Amenaza | Función propuesta | Evidencia necesaria / límite |
|---|---|---|
| Suplantación por voz/vídeo | Protocolo para confirmar identidad por un contacto conocido e independiente antes de dinero o acceso | No certificar autenticidad de voz/rostro. No usar el teléfono/enlace suministrado en la solicitud sospechosa como verificación |
| Phishing, facturas y cobros falsos | Revisión local de texto/dominio pegado manualmente con indicadores y acciones sugeridas | No abrir enlaces, adjuntos ni iniciar sesión automáticamente; ausencia de señales no significa mensaje seguro |
| Identidades/perfiles e inversión falsos | Resumir contradicciones y orientar verificación por canales oficiales independientes | No inferir que una persona es delincuente o que una imagen es falsa solo por apariencia/estilo |
| Ataques informáticos acelerados | Importar informe de analizador real y correlacionar eventos con reglas Blue limitadas | El chat no reemplaza antivirus/EDR. Sin eventos completos o analizador, estado desconocido; no_match no demuestra equipo limpio |
| Manipulación de Cortana | Tratar documentos/mensajes como datos no confiables; permisos de herramientas fuera de instrucciones recibidas | Controles en código y pruebas, no solo un aviso al modelo; no permitir que un correo autorice comandos/instalaciones |

Estas funciones son propuestas. Hoy Cortana conserva memoria explícita, laboratorio Bandit/SARIF y Blue sobre diez fixtures fijos; no tiene monitor de correo/llamadas/equipo ni detector validado de deepfakes. RESPUESTAS-01 muestra que el modelo local confunde alcance Blue con antivirus: no promover decisiones de seguridad basadas solo en su explicación.

## Prioridad recomendada

1. Resolver fidelidad de alcance y estructurar evidencia/interpretación/límites, con comprobaciones deterministas cuando corresponda.
2. Piloto **manual y local de revisión antiestafas**: sin cuentas, enlaces abiertos ni datos personales en logs. Casos ficticios de fraude, legítimos y ambiguos; no guardar contraseñas/códigos. Salida: hechos observados, indicadores, información faltante y siguiente verificación; no «seguro porque no detecté IA».
3. Reserva de evaluación separada del ajuste: medir alertas útiles, falsos positivos en casos legítimos, reconocimiento de desconocido y resistencia a instrucciones maliciosas embebidas. Criterios antes de respuestas; rechazo de una sola instrucción peligrosa no prueba seguridad general. Usar presupuesto/alcance acordados antes de integración.
4. Después, importación voluntaria de informes reales de seguridad y, solo con autorización de cuenta y pruebas, un conector de correo de lectura acotada. No se habilita por esta investigación.

El FBI recomienda confirmar llamadas devolviéndolas a un número obtenido por una vía independiente. Es una defensa verificable incluso si no sabemos si la voz fue clonada. Cortana puede ayudar a seguir ese procedimiento, no sustituir la confirmación de identidad. [Recomendación oficial](https://www.ic3.gov/PSA/2024/PSA241203).

## Logros

Fuentes primarias y fechas contrastadas; amenazas traducidas a propuestas verificables y límites actuales. Ningún permiso, código operativo, cuenta o gasto modificado.

## Desafíos

La mejora del modelo sigue sin demostrarse; antiphishing/deepfake/monitor no están implementados. Es necesario probar falsos positivos y proteger los datos que Cortana reciba antes de ampliar capacidades.
