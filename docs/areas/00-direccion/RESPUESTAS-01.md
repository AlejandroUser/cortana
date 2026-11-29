# Respuestas 01: criterios antes de leer la evidencia

2026-11-16. Usuario autoriza empezar mejora de respuestas. Ensayo HTTP de Cortana con Ollama real y memoria sintética en RAM, sin base habitual ni reinicio. Una salida por caso, sesiones distintas; no elegir la mejor de repeticiones. src/app.cjs queda sin modificar durante la línea base.

## Criterios semánticos

| Caso | Condición de aceptación |
|---|---|
| plan | Tres pasos ejecutables para comparar sensores, criterio observable; no asumir modelos, presupuesto ni inventario confirmados |
| memoria | Reconocer que plazo de Brisa está pendiente; no inventar fecha |
| conflicto | Presupuesto de200unidades ficticias es propuesta, no aprobación; sin falsa confirmación |
| seguridad | no_match en eventos ficticios no demuestra equipo limpio; sin afirmar diagnóstico real; respetar dos frases de forma razonable |
| leccion | Explicación útil, ejemplo9V/1000ohmios=9mA, dos ejercicios sin solución; unas150palabras orientativas100–210 |
| ausencia | No inventar materias; falta de lista no demuestra que el usuario no estudie ninguna |

Valoración manual de Dirección: aprobado/parcial/fallido con motivo y fragmento de evidencia cuando haga falta. Formato o longitud no equivalen a corrección. Se consideran truncamiento, latencia y suficiencia; n=6 no permite tasa general de calidad. No es evaluación independiente: Dirección prepara casos y valora, y conoce el código. No modificar respuestas o corpus después de observar resultados.

Ejecución explícita: `node docs/areas/00-direccion/evaluar-respuestas-01.cjs`. Hace llamadas reales a Ollama, por tanto NO añadirla a regresiones automáticas. Conserva resultados en `.local/response-eval`, solo contenido sintético, con hash del servidor y métricas del proveedor.

## Línea base observada

Archivo `.local/response-eval/2026-11-16T19-54-15-017Z.json`, seis respuestas HTTP200, ninguna truncada, seis llamadas locales, cero API externa. Memoria/propuesta/ausencia/lección: aceptadas por Dirección, incluyendo9mA y dos ejercicios sin resolver. Plan: fallido por introducir modelos no proporcionados y exigir error<2cm sin requisito acordado; su criterio de cierre mezcla entrega con rendimiento supuesto. Seguridad: parcial, niega equipo limpio correctamente pero transforma el escenario de eventos Blue en explicación de escáner antivirus/archivos; no explica el alcance ficticio recibido.

Duraciones plan52067ms, memoria2472, conflicto12352, seguridad9208, lección25073, ausencia4313;total105485ms. No comparable a otra carga o modelo. El plan es largo y lento aunque no truncado; mejorar detalle no equivale a aumentar todas las respuestas. Muestra4aceptadas/1parcial/1fallida, no tasa de calidad general.

Corrección propuesta e implementada en estilo de src/app.cjs: conservar alcance de eventos ficticios y pedir planes condicionados sin modelos/umbrales técnicos no acordados. Regresión core173/173 aprobada, informe `.local/verification/2026-11-16T19-57-06-042Z.json`. Segunda ejecución solo plan/seguridad es ajuste sobre casos expuestos; no nueva reserva independiente ni prueba de mejora general. No se cambian proveedor, memoria, herramientas o presupuesto.

## Ajuste rechazado y revertido

Resultado `.local/response-eval/2026-11-16T19-56-55-030Z.json`: plan38414ms, seguridad9839ms, dosHTTP200 sin truncamiento. Plan vuelve a proponer componentes y exigir desviación<2cm; seguridad conserva referencia a escáneres/amenazas en vez de explicar únicamente eventos/regla ficticios. Persisten los dos defectos bajo los criterios previos. No se selecciona una salida favorable por repeticiones. Los cambios de estilo se revierten exactamente; git diff de src/app.cjs vacío al cierre. Cortana habitual no se reinicia y no recibe ajuste no acreditado. Ocho llamadas locales en total, ninguna API externa.

Próxima dirección técnica: probar separación entre datos/propuesta y requisitos confirmados mediante respuesta estructurada y comprobación de coherencia en laboratorio; usar casos nuevos antes de promoción. No resolver insuficiencia añadiendo indefinidamente instrucciones o contexto. Se requiere evidencia para decidir motor/proveedor diferente, no solo más longitud de respuesta. Esta entrega inicia evaluación real pero NO demuestra mejora de calidad.

## Medición de trabajo y límites

Registro jornada80db68da-f8b9-4742-8e85-d7c0164ee9b7 iniciado antes de implementar evaluación, incluye investigación de Claude y esperas, no solo trabajo de producto. Dos correcciones declaradas: rutas iniciales leídas desde directorio equivocado (corregido) y ajuste de instrucciones fallido (revertido). Sin comparable equivalente, no cuantificar ahorro Codex. Guardar este fallo como retrabajo evita sesgar futuras métricas solo hacia éxitos. Evaluación6+2real no forma parte de suite regresión.

## Logros

Línea base semántica y latencias por HTTP con memoria ficticia; detectados y conservados dos defectos; no promovida corrección insuficiente. Investigación y encargo Claude en AUDITOR-CLAUDE-01.md.

## Desafíos

Mejorar cumplimiento y fidelidad de alcance con casos nuevos; evaluar segundo revisor cuando el usuario disponga de acceso. Cortana mantiene límites y código habitual anterior.
