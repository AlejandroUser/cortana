# SIM01: runner simulado y verificador de extensión

16 de noviembre de2026. Desafío autorizado: infraestructura de evaluación antes del piloto real. Solo archivos del área de Dirección y manifiesto de verificaciones; aplicación/producción/memoria habitual intactas. Sin instalaciones, cuentas, reinicios, llamadasOllama o APIexternas.

## Implementación

`node docs/areas/00-direccion/evaluacion-v1/runner-simulado.cjs` ejecuta cuatro casos de ajuste con dos repeticiones y respuestas fijas. Proveedor simulado inyectado, SQLiteenRAMnuevo por intento y servidorHTTPefímero en loopback. Flags de laboratorios/herramientas deshabilitados; no abre almacenes habituales. La CLI no admite endpoint/modelo/modoreal. No se ha implementado adaptador real de batería ni comparación A/B.

Payload solo de la ruta de chat con pregunta/contexto sintético. Oráculos se consultan después de generar, sin acceptance/checks en prompt. Un marcador de oráculo en las pruebas demuestra ausencia en payload. TokenHTTPsolo en RAM del fixture; informes guardan trazas sintéticas, fuentes, salida/error original, repetición/reintento y tiempo de pared por intento. No incorporar este runner a mensajes reales sin rediseño de privacidad.

Presupuesto conservador de intentos (incluye los abortados antes de llamar al proveedor), contador separado de invocaciones simuladas, límite global y por intento. FalloHTTP/proveedor, fuentes inesperadas o mutación de memoria detienen la batería. Al cancelar espera que el proveedor simulado se asiente antes de cerrar/retornar y nunca inicia otro caso; activeProvidersAtReturn=0. Esto no demuestra que Ollama u otro backend cancelen su cómputo al cerrar un fetch: es requisito de un adaptador futuro, no garantía transferida.

`verificador.cjs` cuenta palabras por espacios/blancos y devuelve passed/too_short/too_long/not_applicable. Valida rango y no trunca/rellena texto. Reintento desactivado por defecto; si se ensaya, máximo uno por repetición y dentro del mismo presupuesto. Registra las dos salidas y fallo residual. No evalúa exactitud, suficiencia, ejercicios o veracidad por longitud. semanticReview permanece not_evaluated incluso si todas las comprobaciones automáticas pasan.

## Evidencia y comprobaciones

Ocho pruebas focalizadas,8/8aprobadas,última corrida468,9ms: límites de palabras/blancos/rangos, payload sin oráculos, memoria nueva/fuentes entre repeticiones, presupuesto, fallo de proveedor, cancelación con asentamiento tardío, plazos global/por intento, un reintento y retención del fallo. Incluyen fuentes deliberadamente incorrectas y persistencia de respuestas cortas para comprobar detención/registro.

Demo final `.local/evaluation-sim/2026-11-16T21-23-30-004Z.json`: completed significa recorrido de simulación finalizado,8invocaciones simuladas,0modelos/APIexternas,2fallos de extensión observados en las respuestas fijas y ninguna valoración semántica. No son8respuestas reales correctas. Resultados de corridas previas conservados como antecedentes; no se elige una respuesta del modelo, porque no hubo modelo.

Corpus/oráculos originales mantienen hashes de MANIFIESTO.json; validar-diseno.cjs vuelve a confirmar16casos/8ajuste/8reserva. La reserva no se ejecutó contra modelos. Tests añadidos a verificar.cjs para futuras suites; no se repitió la278histórica al no modificar producción. El control de integración real de esta etapa es HTTPefímero con motor simulado.

## Pendientes antes del piloto real

1. Revisar runner y criterios de reserva de forma independiente, sin afirmar independencia del corpus creado por Dirección.
2. Adaptador local explícito con identidad/digest/parámetros/semilla disponible, presupuesto de llamadas y evidencias completas. Probar por separado finalización/cancelación real antes de permitir continuación automática; no reutilizar garantía del simulador.
3. Comparación pareada baseline/candidato y control de carga; el runner actual prueba una simulación, no implementa toda la comparación del diseño.
4. Solo después, piloto de ajuste con presupuesto técnico y no activación de reintentos en app. Si hay mejoras de formato, verificar que no dañan contenido o coste total.

## Logros

Infraestructura simulada y verificador comprobados, errores/cancelaciones preservados y separación clara entre formato y calidad. Sin afectar Cortana habitual.

## Desafíos

Cancelar de forma comprobable en backend real, evitar fuga de oráculos al añadir adaptadores y demostrar mejora semántica/ahorro con tareas comparables. Ninguna de esas mejoras se atribuye al éxito del simulador.
