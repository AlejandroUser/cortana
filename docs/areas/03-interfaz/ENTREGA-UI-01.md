# UI-01 · entrega de interfaz

2026-11-15. Encargo de Dirección bajo `DIRECTRICES-01.md`. Implementación terminada; pendiente de aceptación de Calidad y verificación visual/accesible real.

## Partida registrada antes de editar

SHA-256, rutas relativas a `02-proyectos/cortana/`:

| Ruta | Hash inicial |
|---|---|
| public/index.html | 0CCD91CCCBCDC81017D1C919CDC9FA7BA988ABA9DDE48A99D54F919790CBFE49 |
| public/app.js | F6D5B68DB9EA1BA573F0869E4F198D814AFF90954785781DB1EA4D9F027D1407 |
| public/style.css | 464E86DC144D2CB30A3D128277E1F5940A6267FADACB681D2F4EA7C02C58CB68 |
| public/review.css | F316490CFB0CB44858F17F185BCC5197ECDFA29024682473E119533CA938D230 |

Código y registros releídos antes de la edición. No se modifica servidor, pruebas de Calidad ni documentos comunes.

## Resultado y contrato

- `public/index.html`: región `#chat-status` con `role=status` y anuncios atómicos, separada de `#activity`, que sigue mostrando segundos sin región viva. `#messages` declara estado ocupado.
- `public/app.js`: exclusión de envíos y reinicio con bandera y controles deshabilitados; también se bloquea el manejador de reinicio. Se conserva el borrador escrito durante la espera o al pulsar Continuar. Inicio/fin/fallo se anuncian sin contar segundos en el lector.
- Fallo de chat: aviso de resultado incierto y posible repetición; para «recuerda:», revisar primero el panel. Botón «Revisar texto en conversación nueva» recupera el texto solo si el editor está vacío, cambia UUID local y no llama a ninguna API. Enviar sigue siendo decisión manual. No cancela, revierte ni borra en el servidor la sesión anterior; no ofrece ejecución exactamente una vez.
- Continuar conserva su solicitud anterior y pasa por el mismo bloqueo. Respuestas de una sesión sustituida por una corrección/olvido no se presentan. No se modifica el comportamiento global entre pestañas.
- Si el chat confirma un guardado pero falla la actualización del panel, se muestra aviso específico sin ofrecer repetir el guardado.

Sin cambios en rutas o campos de API. No se modificaron CSS. Archivos adicionales del área: este informe, ESTADO.md, BACKLOG.md y `verificar-ui-01.cjs` (comprobación auxiliar; Calidad mantiene la suite oficial en tests/).

## Evidencia y límites

Node v24.22.1. `node --check public/app.js`: aprobado. `node --test docs/areas/03-interfaz/verificar-ui-01.cjs`: 3/3 aprobadas. La primera ejecución del comprobador falló por una ruta relativa de fixture equivocada; se corrigió antes de ejecutar los tres casos con éxito.

Casos reproducibles: espera con doble envío/reinicio bloqueados y contador sin anuncios repetidos; éxito truncado y continuación con borrador preservado; fallo y recuperación sin reenvío ni sobrescritura del borrador; fallo de refresco del panel tras guardado confirmado. DOM y fetch simulados en VM, sin sockets, Ollama, disco personal ni logs de contenido. No se declara aprobación visual ni de lector de pantalla a partir de esta simulación.

Para Calidad: comprobar además Enter/Shift+Enter, foco tras usar botones, anuncios con lector real, recuperación mediante teclado, pantalla estrecha y reinicio normal/fallido. Para Dirección: revisar creación de sesión local sin reset global y efecto de red fallida; aplicar a la instancia solo en ventana coordinada. No se inició ni reinició ningún servicio ni se instalaron dependencias.

## Hashes finales de implementación (SHA-256)

| Ruta | Hash |
|---|---|
| public/index.html | 7F40CA21296B2D5EE07E1C62E56033069BA2889A44190711661CA6EB33A1810A |
| public/app.js | 89446AF08756BA4150331EA00CE18A48D028C4EF359AD5B82BB8772CDD1E799A |

Estilos: conservan hashes iniciales. No se detectó divergencia previa a editar. Próximo paso: revisión de Calidad y aceptación/integración por Dirección; UI-01 no se marca cerrada hasta completar esas comprobaciones.

## Revisión de Dirección · descarte de sesión obsoleta

2026-11-15. Partida registrada antes de corregir: `public/app.js` SHA-256 `89446AF08756BA4150331EA00CE18A48D028C4EF359AD5B82BB8772CDD1E799A`; `docs/areas/03-interfaz/verificar-ui-01.cjs` SHA-256 `D5371B06632A2CCFD66C1CC52AE158A7D8202B2695CD93C8F3E96F954B7C4D11`. Releídos código, comprobador y registros. Hallazgo confirmado: éxito obsoleto dejaba el contador visible en espera; rechazo obsoleto podía insertar error y recuperación en una conversación nueva. Corrección y evidencia final se registran abajo.

Corrección: `send` usa el mismo predicado de sesión obsoleta antes de presentar éxito o error. Su `finally` detiene siempre el contador, muestra «Conversación actual lista», anuncia el descarte y libera controles/estado ocupado cuando el contexto cambió. También comprueba el contexto tras esperar el refresco del panel y evita avisos de fallo de ese refresco para una sesión sustituida. Una sesión devuelta válidamente por el servidor se toma como referencia para esa espera posterior. No se cambia API ni se afirma cancelación.

Verificación final de esta revisión: `node --check public/app.js` aprobado y `node --test docs/areas/03-interfaz/verificar-ui-01.cjs` **5/5 aprobadas**, Node v24.22.1. Los dos nuevos casos reemplazan la sesión mediante `clearConversation()`, la transición local usada por corrección/olvido, antes de resolver o rechazar el fetch simulado. Verifican conservación de sesión, nodos de la nueva conversación y borrador; ausencia de botones de recuperación/continuación obsoletos; actividad final, anuncio de descarte, controles activos, `aria-busy=false` y temporizador de espera eliminado. En éxito tardío, `saved=true` no provoca lectura adicional del panel.

Hashes finales vigentes de esta revisión (reemplazan el hash anterior de app.js):

| Ruta | SHA-256 |
|---|---|
| public/app.js | 1DEDACD10050DD509625048D1123B3870E7B78A8B3C843844340B04E16A3D8BC |
| docs/areas/03-interfaz/verificar-ui-01.cjs | 34F84B7510D91BE90AA3A12B3872F94A9A58B27042953D3F1D59F6EFEB74D29C |

Única implementación modificada en esta revisión: `public/app.js`; además comprobador y registros propios. Sin divergencias al releer antes de editar. Sin acceso a datos reales, red, reinicios ni cambios en tests/. Esta simulación no verifica el flujo HTTP real de corrección/olvido ni el navegador o lector de pantalla. Aceptación final sigue pendiente de Dirección y Calidad.
