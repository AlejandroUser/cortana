# Contrato progresivo v1 · prototipo desactivado por defecto

## Aclaración AUD-01 · 2026-11-16

La salida NDJSON del servidor aplica las mismas cotas de transporte del lector:65536bytes por línea serializada y1048576bytes por cuerpo incluidos saltos LF. Escapes JSON, envolvente y fuentes cuentan; el texto puro no basta para validar una línea. Antes de confirmar historial se comprueba complete. Un exceso termina con OUTPUT_LIMIT y no confirma ese turno. Se reserva espacio para terminal al emitir deltas. La pérdida de conexión posterior al commit sigue siendo posible; no se promete entrega exactamente una vez.

Sesiones: máximo100 registros; limpieza por antigüedad/tamaño no elimina ocupadas. Nueva sesión con cupo completo ocupado recibe429; misma sesión ocupada409, tanto ruta JSON como progresiva. Al liberar una consulta se permite reutilización normal. No usar expulsión como cancelación de motor.

2026-11-15. Dirección concilia MOD-03, UI-02 y QA-04 bajo autorización vigente de desarrollo. Especificación de implementación local; no función activa. Propiedad de archivos de EQUIPO se conserva. No cambiar modelo, presupuesto o permisos. No habilitar en instancia habitual antes de aceptación.

## Alcance decidido

Añadir capacidad experimental opcional de leer una respuesta mientras se genera. Mantener `generate`, `/api/chat` JSON y regresiones actuales. Sin pausa, reanudación, endpoint de cancelación, cambio de modelo ni fallback automático tras fallo. El cierre del lector solicita aborto del transporte, sin afirmar que Ollama dejó de calcular. Accesibilidad y tiempos al primer contenido se verifican por separado.

Política de memoria: contenido parcial es provisional; si cambia memoria/contexto se retira del cliente participante y no se añade al historial. Texto ya leído, copiado o enviado no puede retirarse retroactivamente. Modo tradicional sigue disponible. No conservar parciales en logs ni SQLite.

## Proveedor · área Modelos

Fábrica existente conserva `generate`; añade `async *generateStream({messages,signal})`. Solo `stream:true` difiere en petición a Ollama. Eventos:

```js
{type:'delta',text:'fragmento'}
{type:'done',truncated:false,metrics:{/* opcionales MOD-02 */}}
```

Deltas solo de `message.content`, strings no vacíos, sin trim individual ni thinking/herramientas. Texto acumulado conserva espacios; final requiere al menos un carácter no blanco. Si último frame incluye contenido, emitirlo una vez antes de done. Corte: misma regla actual, motivo length o contador final >=700. `done` no repite texto. Exactamente uno; EOF sin final, JSON inválido, contenido no textual u objeto error del motor rechazan iteración. No exponer contenido bruto o mensajes arbitrarios del motor en excepciones públicas.

NDJSON UTF-8 incremental estricto (`TextDecoder` fatal y stream), CRLF permitido, líneas vacías ignoradas, varias líneas por lectura y última línea JSON completa sin salto admitidas. Máximo 65 536 bytes por línea, 1 048 576 bytes de cuerpo total, 65 536 bytes UTF-8 de texto acumulado. Contar bytes, no longitud de string. Fallar antes de parsear línea excedida; un chunk grande con muchas líneas válidas no es por sí solo una línea excedida. Sin colas ilimitadas: iterador con backpressure. Liberar/cancelar lector en error/aborto/cierre temprano del consumidor; señal respetada durante lectura. Detectar señal ya abortada. Plazo total 180 s coordinado por servidor; proveedor agrega plazo de inactividad 60 s por lectura (también primera), solicita aborto y rechaza como TimeoutError. Limpiar timers/listeners al finalizar.

Antes de emitir done, validar término del cuerpo sin frames posteriores no vacíos; no aceptar segundo terminal o texto posterior. Esto puede retrasar terminal hasta EOF; no retrasa deltas previos. Respuesta vacía o falta de body fallan. Frames intermedios sin content son válidos si objeto/forma de campos usados son correctos. El normalizador de métricas solo usa frame final. Exportar fábrica como hasta ahora. Documentar fuente oficial consultada y unidades, sin agregar nuevas métricas al contrato MOD-02.

## Coordinador · Dirección

Opción de fábrica `enableStreaming=false`; salud agrega `streamingAvailable` solo cuando opción true y motor admite generateStream. Ruta nueva `POST /api/chat/stream`; misma autenticación, origen, validación y tamaño de entrada. Desactivada → 404 JSON. Ruta tradicional intacta. Petición `{message,session,requestId}`; requestId UUID del cliente obligatorio, no credencial ni permiso. Una petición en vuelo por sesión compartida con ruta tradicional.

Salida `application/x-ndjson; charset=utf-8`, no-store. Error antes de iniciar flujo: HTTP JSON habitual. Tras apertura: eventos de protocolo v1 con requestId, session y seq; secuencia estricta desde 0, sin duplicados ni reconexión:

```js
{v:1,type:'start',requestId,session,seq:0,mode:'native'}
{v:1,type:'delta',requestId,session,seq:1,text:'...'}
{v:1,type:'complete',requestId,session,seq:2,reply:'texto final',truncated:false,sources:[],elapsedSeconds:1,contextCommitted:true}
```

Terminal alternativo `error {code,message}` o `invalidated {code:'CONTEXT_CHANGED',message}` con misma envolvente y siguiente seq. Códigos públicos cerrados: MODEL_UNAVAILABLE, MODEL_ERROR, TIMEOUT, PROTOCOL_ERROR, OUTPUT_LIMIT, CONTEXT_CHANGED. Mensajes fijos en español; sin excepciones brutas. Exactamente un terminal si canal permite; EOF sin terminal es fallo. No enviar métricas internas al navegador en v1. `reply` final es concatenación de deltas con trim global; cliente comprueba esa igualdad, no vuelve a concatenar.

Orden de commit: done válido y texto válido → comprobar conexión/versión/sesión → añadir pareja usuario/asistente y liberar busy sin await entre validación y commit → complete. Error/desconexión/invalidación no añade turno parcial. Complete truncado sí conserva turno y habilita Continuar. Registro de consultas activas independiente del mapa de sesiones; clearContext incrementa versión, invalida/aborta consultas activas y limpia sesiones. No reinsertar sesión eliminada. Antes de cada delta y commit validar vigencia sin await entre comprobación y envío. Backpressure de HTTP espera drain o cierre, con cotas del proveedor; no acumular indefinidamente.

Guardado explícito `recuerda:`: no llamar motor; ejecutar una sola vez y emitir start/complete sin deltas con saved y contextCommitted:false. Cliente acepta reply no derivado de deltas solo en ese caso; fuentes vacías. Autorizar esta escritura no implica idempotencia: si se pierde final, revisar panel y no reenviar automáticamente. Iniciar registro activo después de esa rama para no invalidar su propia confirmación. Otras operaciones de memoria mantienen semántica existente.

## Cliente · Interfaz

Activación futura solo si salud informa streamingAvailable:true; valor ausente/false mantiene JSON existente. Mientras servidor aún no implemente opción, no cambiar ruta habitual. Cliente genera requestId UUID por petición; valida v/identidad/seq antes de DOM. Rechazar duplicados, saltos, terminales contradictorios y JSON/UTF-8 inválidos; no repetir ni usar fallback automáticamente. Misma lectura/cotas máximas que proveedor; texto final puede duplicar bytes ya recibidos dentro del límite total de cuerpo de 1 MiB.

Una burbuja provisional de texto plano segura; sin innerHTML. Deltas conservan texto; no anunciar cada token ni segundo: región status separada al inicio, primer contenido y terminal. Contenedor mutable sin aria-live; restaurar comportamiento accesible para mensajes definitivos sin releer automáticamente todo. No robar foco/borrador ni forzar scroll si usuario lee más arriba. Formatear solo tras complete válido con render seguro actual. Tras error/EOF conservar parcial etiquetado interrumpido, sin Continuar; tras invalidación retirar parcial y no ofrecer recuperación obsoleta. Tras cambio de sesión ignorar todos los efectos tardíos, incluidos callbacks programados.

Complete confirma metadatos y sustituye parcial por reply tras comprobación de igualdad; Continuar solo cuando truncated y contextCommitted:true. Guardado explícito sigue excepción descrita. Mantener bloqueo de doble envío/reset y recuperación manual actual. Sin botón Detener, pausa o cancelación en este prototipo.

## Calidad y aceptación

Modelos edita src/providers/; Interfaz edita public/; Calidad tests/; Dirección src/app.cjs/documentos comunes. Registrar rutas/hash y no tocar trabajo ajeno. Pruebas del contrato pueden empezar sobre fixtures antes de estar ruta disponible; registrar pendiente explícito, nunca esconder con fallback. No benchmark pesado ni servicios reales desde áreas.

Fixtures obligatorios: bytes UTF-8 partidos en todas posiciones relevantes, varios eventos/chunk, final sin LF, cuerpo/línea/texto excedidos, whitespace, final con contenido, done repetido, EOF sin done, error de motor tras parcial, timeout/aborto durante lectura y consumidor que abandona. HTTP/DOM: orden/identidad, error parcial, contexto modificado antes/entre/junto a final, desconexión con busy liberado, historial sin parciales, guardado explícito sin motor, protocolo desactivado y compatibilidad JSON. Calidad propone pruebas persistentes con datos sintéticos y límites reales del contrato.

Tras aprobar fixtures: Dirección verifica integración y navegador/motor aislados. Medir tiempo al primer delta no blanco recibido y al primer contenido aplicado al DOM, separadamente del total; relojes monotónicos locales y ausencia explícita si no hay contenido. No presentar medición DOM como instante exacto de pintura. No activar en instancia del usuario hasta cerrar prueba y documentar reversión. Pendientes lector/zoom se conservan; no declarar accesibilidad completa por simulación.

## Aceptación DIR08 · 2026-11-15
Contrato implementado y verificado funcionalmente en local; fábrica sigue enableStreaming=false por defecto. Lanzador habitual activa variable CORTANA_STREAMING=1 tras aceptación de Dirección; -SinProgresivo permite arranque tradicional. saved se devuelve como ID string no vacío según API existente; no es contenido de recuerdo ni garantía de idempotencia. Activación no certifica lector/zoom ni cobertura exhaustiva de backpressure. Evidencia en areas/00-direccion/VERIFICACION-DIR08.md.

