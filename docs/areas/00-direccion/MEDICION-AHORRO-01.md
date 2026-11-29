# Medición de optimización 01

2026-11-16. Usuario pide medir ahorro del flujo, no solo proponerlo. Skill cortana-verificar aplicada; se repite una vez la suite completa para esta medición solicitada, no como repetición rutinaria.

## Resultado observado

| Indicador | Resultado |
|---|---|
| Salida completa de pruebas |18.759 caracteres /19.535 bytes UTF-8|
| Salida compacta del ejecutor |515 caracteres /521 bytes UTF-8|
| Reducción de caracteres de salida |97,25%|
| Reducción de bytes de salida |97,33%|
| Tiempo total de ejecución |8.102ms|
| Pruebas aprobadas |173 core +75 extended +6 Python =254|
| Llamadas a modelos desde el ejecutor |0|

La referencia es hipotética: enviar al modelo todos los logs de ESTA MISMA ejecución. Se compara con el stdout real del ejecutor. No son dos tareas de desarrollo independientes ni una medición del flujo antiguo. Mismas pruebas y diagnósticos conservados en disco, distinta presentación. El ahorro corresponde a información de pruebas enviada por herramienta, no a todo el trabajo de Codex. En presencia de fallos se necesitará información adicional.

Script reproducible `node scripts/medir-optimizacion.cjs`; ejecuta las suites y comprueba aprobación/conteos antes de guardar medición. Evidencia local `.local/optimization/measurement-2026-11-16T19-36-37-085Z.json`, referencia de suite `.local/verification/2026-11-16T19-36-37-085Z.json`. Incluye hash del texto completo para trazar comparación. No usar caracteres/4 ni otro divisor como tokens reales.

## Lectura real de cuota

Herramienta de uso de Codex disponible en esta sesión, ventanas compartidas de cuenta y mismo instante de reinicio entre lecturas:

- Inicio de medición: ventana300min20% consumido; ventana10080min19%.
- Tras implementación/medición: ventana300min21%; ventana10080min19%.

Delta visible: +1 punto porcentual y0 puntos, respectivamente. No es porcentaje exacto de coste de esta tarea: puede incluir otros chats, agregación del servicio y precisión limitada. Cero cambio semanal tampoco prueba coste cero. No se guardan identificador de cuenta ni credenciales. Este turno de Codex sí consume recursos aunque el ejecutor no llame modelos.

## Qué podemos y qué no podemos concluir

Confirmado: reducir la salida repetitiva de pruebas evita enviar18.244 caracteres en este caso y conserva254 comprobaciones aprobadas. Ocho segundos son tiempo medido, no tiempo ahorrado frente a un desarrollo manual. No se cambió producción ni se usó API de pago.

Pendiente: ahorro real de tokens/cuota/dinero por tarea comparable, retrabajo y calidad del resultado de desarrollo. No existe todavía línea base de tareas equivalentes, por tanto no afirmar «97% de ahorro de tokens» o «97% de ahorro de Codex». El control conservado es regresión automatizada; no demuestra ausencia total de errores ni calidad de todos los agentes.

## Medición siguiente

Usar las próximas entregas reales, registrar tipo de tarea, alcance, archivos, duración, pruebas, retrabajo y uso antes/después si está disponible. Separar tareas críticas de documentales y comparar solo alcances equivalentes; anotar concurrencia de otros chats, reinicios de ventana y llamadas locales. Mantener la medición como parte del cierre, sin repetir suites solo para obtener un porcentaje más favorable. No crear automatización adicional ni dos implementaciones costosas solo para fabricar una comparación. Enriquecer datos con tareas nuevas antes de calcular ahorro medio.

## Logros

Primera comparación reproducible:97,25% menos caracteres en salida de pruebas y254 aprobadas; lectura real de cuota disponible como referencia, límites explícitos.

## Desafíos

Establecer comparación de tareas y atribución de cuota sin confundir volumen de texto con facturación; incluir fallos/retrabajo y evaluación independiente de tareas locales.
