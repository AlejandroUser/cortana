# MOD-03 · Revisión del piloto y contrato progresivo

2026-11-15. Propuesta documental para revisión de Dirección; no implementada. No autoriza cambio de parámetros, exposición pública o benchmark.

## Partida y fuentes

SHA256 iniciales antes de editar registros propios:
- ESTADO.md: `AD32AF5A21B371B2BBFEB61A609A472E7481205D9A57B40299ED0C1A904E3172`.
- BACKLOG.md: `DD4B1FE04197D7DD6FD0362CC455F7FEBE6246B28FB71DE3E26666941F9A2BC2`.

Releídos instrucciones/registros raíz, EQUIPO, RESULTADOS-DIR06, PROTOCOLO-PILOTO-DIR06, linea-base-piloto.json, linea-base-control-C.json y medir-linea-base.cjs en docs/areas/00-direccion; src/app.cjs y src/providers/ollama.cjs. El medidor solo se leyó: no se ejecutó. Cálculo independiente sobre los dos JSON con Node, sin consultas nuevas.

Fuentes oficiales consultadas el 2026-11-15: [Streaming](https://docs.ollama.com/api/streaming) describe NDJSON y alternativa no progresiva; [Chat](https://docs.ollama.com/api/chat) documenta message, done, done_reason y duraciones/contadores. Son referencias actuales, no prueba de compatibilidad de todos los fragmentos de Ollama 0.40.16; exigir fixtures y prueba real posterior autorizada. El contrato siguiente es diseño propio, no API oficial de Ollama.

## Revisión metodológica

Nota de corrección MOD-04 (2026-11-15): QA-04 y revisión de Dirección identifican que la primera A de los diez iniciales ya tiene HTTP menos motor = 14,8312 ms. La frase histórica inferior «en los diez iniciales llega a 11,41 ms» es incorrecta; 14,83 ms también es el máximo inicial. Se conserva el texto original como historial. El rango global 5,19–14,83 ms y las conclusiones generales permanecen válidos. Para implementación progresiva rige CONTRATO-PROGRESIVO-v1, que reemplaza propuestas de eventos/cancelación de este documento.

- Los JSON contienen diez consultas iniciales y tres de control, 13 HTTP 200 y cero truncated. Medianas recalculadas: B = 20547,38 ms y C variable = 16016,55 ms, coherentes con el informe.
- Corrección menor para Dirección: HTTP menos totalMs del motor va de 5,19 a 14,83 ms en los 13 casos; en los diez iniciales llega a 11,41 ms. El rango aproximado 5–11 ms no cubre todo el conjunto. Sigue siendo pequeño frente a las esperas largas; no atribuye por sí solo costo causal al coordinador.
- Buenas separaciones: primera observación sin llamarla fría; mediciones monotónicas; configuración/hashes; memoria temporal; errores y cortes conservados; métricas internas y ausencia de textos en JSON. El historial C se prepara con proveedor fijo, sin generación real adicional oculta.
- C inicial no es repetición idéntica: IDs y orden variables cambian el contexto. Control fijo cambia también el patrón y tiene 817 tokens frente a 786–797. Su primera evaluación de 7,56 s y posteriores de 0,142/0,136 s son compatibles con reutilización; no prueban mejora por quitar memoria ni equivalencia causal entre grupos. Falta contador de caché medido y control de orden/carga.
- Solo tres repeticiones por caso, dos repeticiones posteriores del control, orden agrupado, temperatura sin salida determinista y carga externa sin control. No estimar p95, significación, GPU, energía, concurrencia o rendimiento general. No sumar duraciones superpuestas ni comparar medianas como si fueran una misma muestra.
- Las heurísticas de 6 V, clave y marcadores no detectan contradicciones, errores conceptuales o enseñanza incorrecta. Sin respuestas conservadas ni revisión semántica del conjunto, no se puede reconstruir calidad académica ahora.

Conclusión: respaldar mantener opciones/modelo y estudiar entrega progresiva como mejora de espera percibida. En B domina generación, pero no hay tiempo al primer contenido con stream:false ni comparación A/B. No hay aceleración de producto demostrada. Un ensayo futuro debe fijar entradas/orden/IDs, separar condiciones de reutilización y revisar calidad transitoriamente con rúbrica, sin guardar texto en logs.

## Contrato de proveedor propuesto

Conservar `generate({messages,signal}) → Promise<{reply,truncated,metrics?}>` intacto. Añadir método opcional `generateStream({messages,signal}) → AsyncIterable<Event>`; presencia del método indica capacidad programática, sin selección automática ni descarga. No hacer fallback después de empezar: podría duplicar contenido y trabajo. Proveedor sin método sigue usando generate; se informa modo buffered y su único contenido llega al final, sin presentarlo como streaming nativo.

| Evento del proveedor | Contenido permitido | Regla |
|---|---|---|
| delta | `{type:'delta',text:string}` | Texto incremental no vacío; preservar espacios y saltos, sin trim por fragmento. Solo message.content, nunca thinking, llamadas a herramientas u objeto bruto. |
| done | `{type:'done',truncated:boolean,metrics?}` | Exactamente uno al finalizar correctamente; no repite texto. metrics usa lista numérica MOD-02 y unidades existentes. |

Errores del proveedor rechazan la iteración (incluidos HTTP, parseo, cuerpo ausente, final ausente y timeout); AbortError/TimeoutError conservan identidad/nombre. No emitir done tras excepción o aborto. Concatenar deltas y aplicar trim solo al validar texto final; si no hay texto no blanco, fallar. El proveedor no almacena historial ni decide validez de memoria. Mantener opciones; solo stream:true en la futura ruta progresiva explícita, sin cambiar generate.

Parser futuro: decodificador UTF-8 incremental, buffer de líneas NDJSON separado de chunks de transporte, varias líneas por chunk y líneas partidas; aceptar última línea JSON completa sin salto final. Validar objetos y campos usados; EOF sin done:true es error aunque haya texto. Si el objeto final contiene content, emitir ese delta antes de done, una vez. Contador final eval_count >= 700 o done_reason length conserva corte; no sumar contadores de todos los frames ni inferir tokens de chunks. Reutilizar normalizador en frame final. Body cancelado/lector liberado en salida normal, error, aborto o cierre del consumidor. Señal se respeta también durante lectura. Límites de bytes por línea, total, cola y ritmo deben fijarse por Dirección antes de implementación; cola sin límite no es aceptable. Backpressure no garantiza detener instantáneamente el cálculo del motor.

## Contrato coordinador/interfaz propuesto

Transporte pendiente de Dirección; candidato: POST autenticado separado con NDJSON y caché deshabilitada. Conservar /api/chat JSON y operaciones de memoria actuales. Error antes de abrir stream usa HTTP habitual; después, evento terminal tipado si el canal vive; si se pierde conexión, cliente marca estado desconocido/incompleto. HTTP 200 de apertura no significa respuesta completa.

Envolvente propuesta: requestId efímero, secuencia creciente por consulta y tipo. Eventos `start {mode:native|buffered}`, `delta {text}`, y exactamente un terminal `complete {truncated,metrics?}`, `error {code}`, `cancelled {reason}` o `invalidated {reason:memory_changed|context_reset}`. Ningún terminal copia mensajes de error arbitrarios, recuerdos o respuesta bruta. IDs/fragmentos no van a logs. Proveedor no genera requestId ni conoce sesión. Fallo de canal puede impedir terminal: EOF sin terminal nunca se convierte en complete. No hay reanudación ni reintento automático. Repetir petición exige acción manual y no garantiza idempotencia.

Coordinador agrega contenido provisional, valida versión/identidad de sesión y propiedad de consulta antes de cada envío y del commit. No intercalar consultas ni permitir doble envío en sesión. complete solo tras done válido, texto no vacío y commit autorizado; truncamiento es finalización con advertencia, no promesa de respuesta completa. Solo una finalización válida añade el intercambio al historial temporal; error, cancelación o invalidación no incorporan parcial. Continuar se permite únicamente tras final válido truncado; no continuar automáticamente un parcial obsoleto.

## Memoria, cancelación y carreras

Cada consulta captura versión de memoria/contexto y tiene AbortController propio. Corrección, olvido, guardado que limpia contexto o reset invalidan consultas afectadas, impiden nuevos envíos/commit y solicitan aborto; no solo esperar al done como ahora. Coordinador conserva registro de consultas activas fuera del mapa que se limpia, para abortar y finalizar sin reinsertar sesiones eliminadas. Validar estado sin await entre comprobación y envío/commit. Primera transición terminal gana; si commit ocurrió antes del cambio, la limpieza posterior lo invalida como contexto, sin promesa de retirar datos vistos. Cliente ignora frames viejos y marca el parcial afectado como obsoleto; validación cliente complementa, no sustituye al servidor.

Hay bytes ya enviados/en cola que una invalidación no puede recuperar, y el usuario puede haber leído/copiadо/capturado texto. Ocultar o sustituir una burbuja no garantiza olvido retroactivo ni borrado de caché del motor. Explicar este límite antes de ofrecer progresivo. Si se exige no mostrar ninguna respuesta basada en memoria que cambie durante generación, mantener modo buffered con validación final; streaming no ofrece esa garantía. La elección de política requiere Dirección.

Cancelar por usuario, timeout, desconexión, cambio de memoria y reset tienen causas distintas. Cancelación aceptada: bloquear entregas/commit, abortar transporte y limpiar recursos; no afirmar que el modelo dejó de calcular ni que se borró lo visto. Antes del primer delta no existe parcial; después queda rotulado incompleto/cancelado según política UI. Carrera cancelar/complete: si complete ya fue comprometido, no informar cancelación exitosa; si cancelación ganó, descartar final tardío. Desconexión no activa reenvío. Comandos recuerda: siguen ruta determinista sin proveedor y sin repetición automática ante fallo de red.

## Métricas propuestas, sin contenido persistido

- Proveedor: reloj monotónico desde inicio de ejecución real de la iteración (antes de fetch), `firstContentMs` al primer delta con carácter no blanco y `streamElapsedMs` al terminal/error. Nombres nuevos separados de totalMs del motor; no son primer token exacto. Espacios y frames vacíos no disparan primer contenido. Sin contenido, campo ausente.
- Coordinador: tiempo propio hasta primer contenido autorizado/enviado y hasta terminal; cliente: desde envío hasta primer texto no blanco aplicado al DOM y hasta terminal. Llamar a la medición cliente `firstRenderedContentMs`, aproximación de presentación, no garantía del instante de pintura ni comprensión. Mantener relojes locales: no restar timestamps servidor/cliente ni sumar etapas solapadas.
- Los campos nuevos no amplían implícitamente la lista MOD-02: propuesta de objeto de ensayo separado, pendiente de contrato de Dirección/Calidad. En buffered, primer contenido y final prácticamente coinciden; etiquetar modo. Tasa tokens/s solo del contador/duración final del motor. No dividir chunks/caracteres por tiempo como si fueran tokens.
- En fallos con parcial se conservan solo estado, causa acotada y tiempos disponibles; sin métricas inventadas o cero para ausencias, ni texto/IDs/credenciales en logs. No considerar una muestra fallida éxito por tener firstContentMs. Medianas y rangos por caso/modo/condición con todas las fallas visibles; no prometer mejora hasta ensayo autorizado.

## Criterios de aceptación futuros

1. Calidad verifica fixtures NDJSON partidos en bytes UTF-8, varias líneas, final con contenido, vacío, JSON inválido, EOF temprano, errores antes/después de delta y métricas ausentes/invalidas. Texto concatenado exacto y terminal único, sin exposición de thinking u objetos desconocidos.
2. Reloj simulado prueba primer contenido no blanco, ausencias, final/error, buffered y unidades; no depende de demoras reales para comprobar tiempos.
3. Dirección y Calidad prueban memoria cambiada antes del primer delta, entre deltas y junto al final, reset, cancelación y cierre de consumidor: ningún envío nuevo ni commit tras invalidación observada; bytes ya enviados documentados como límite. No reaparecen sesiones/contexto borrados.
4. Interfaz/Calidad prueban requestId/secuencia, texto parcial seguro, error sin terminal, respuesta tardía, doble envío, cancelación tardía, aviso de obsolescencia y Continuar solo en final truncado. Accesibilidad sin anunciar cada token; lector/zoom requieren evidencia propia.
5. generate y /api/chat conservan regresiones existentes; proveedor sin generateStream funciona sin falsa promesa de progresión. Sin cambio de memoria persistente, parámetros o activación general.
6. Antes de ensayo real: Dirección acepta política de memoria y límites de buffers, contrato de transporte/cancelación, rúbrica de utilidad y plan comparativo. Medir primer contenido y tiempo total por separado con fixtures fijos y orden controlado; no usar resultados DIR-06 como baseline de primer contenido inexistente.

## Entrega y siguiente paso

Solo este documento y ESTADO/BACKLOG del área. Verificados por lectura; revisión aritmética de JSON realizada, sin implementación, pruebas de streaming ni motor real. Dirección revisa contrato y política de parciales con Calidad/Interfaz antes de autorizar un prototipo. No se modificaron fuentes compartidas, parámetros, datos personales o servicios.
