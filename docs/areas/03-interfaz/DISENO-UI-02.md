# UI-02 · presentación progresiva (diseño)

2026-11-15. Encargo documental de Dirección posterior a DIR-06. Propuesta para revisión; no implementa streaming, cancelación ni cambios de parámetros. UI-01 corregida está aceptada con límites según el encargo y los registros raíz; siguen pendientes lector real, zoom y aplicación coordinada.

## Base y fuentes locales

- `docs/EQUIPO.md`: propiedad de public/ y coordinación con Dirección, Modelos y Calidad.
- `docs/areas/00-direccion/RESULTADOS-DIR06.md` y `PROTOCOLO-PILOTO-DIR06.md`: piloto y límites metodológicos.
- JSON citados y leídos: `docs/areas/00-direccion/linea-base-piloto.json` (10 filas) y `linea-base-control-C.json` (3 filas). Las 13 filas tienen HTTP 200 y truncated=false; stream=false en ambos. El plan B tarda 19,35–21,66 s; no hay medición de primer fragmento ni evidencia de mejora de producto. Control C fijo y C variable no son comparaciones de optimización; calidad registrada solo heurística.
- `public/app.js` y `public/index.html`: actualmente fetch espera JSON completo; render seguro mediante nodos de texto, respuesta cortada con Continuar, anuncios separados del contador y descarte por sesión. No existe aún el flujo de eventos propuesto aquí.

Objetivo propuesto: permitir leer contenido mientras llega y medir tiempo al primer contenido visible, sin prometer menor tiempo total ni calidad académica. No simular escritura carácter por carácter de una respuesta ya recibida para atribuirle mejora.

## Estados y presentación

Estado de petición y estado de presentación son independientes. Una petición termina una sola vez; pausar la vista no termina la petición.

| Estado de petición | Presentación y acciones |
|---|---|
| Lista | Editor disponible; no hay petición activa |
| Esperando primer contenido | «Preparando respuesta local · N s»; una sola burbuja provisional; Enviar, Reiniciar y Continuar bloqueados, borrador editable |
| Recibiendo | «Respuesta en curso · N s» y distintivo «Texto parcial»; actualizar la misma burbuja, sin mover foco |
| Completa confirmada | Texto final y estado de fin; liberar controles; retirar distintivo parcial |
| Corte confirmado por límite | «La respuesta alcanzó el límite y puede estar incompleta»; liberar controles; habilitar Continuar solo con contexto confirmado por servidor |
| Error o conexión cerrada sin final | Conservar parcial recibido y marcar «Respuesta interrumpida; no se confirmó el resultado»; si no hubo texto, aviso de fallo sin burbuja vacía. Liberar controles; recuperación manual UI-01, sin Continuar automático |
| Descartada por cambio de contexto | Retirar parcial anterior, ignorar todo evento tardío y finalizar indicador/ocupación de esa petición sin insertar error/recuperación en la conversación nueva |

Presentación activa/pausada: «Pausar actualización del texto» congela lo visible; «Mostrar texto recibido» aplica el contenido acumulado por acción manual. Si termina mientras está pausada, avisar «Respuesta recibida; hay texto pendiente de mostrar» (o interrumpida/cortada según terminal). No sustituir el texto visible silenciosamente. Pausa no cierra conexión, no libera Enviar/Reiniciar mientras la petición siga activa y no garantiza reducción de cómputo. El parcial sigue etiquetado hasta mostrar el final confirmado.

«Cancelar generación» es una capacidad distinta, fuera de esta primera propuesta. Abort de fetch, cierre de pestaña o descarte visual no prueban parada de Ollama. Solo mostrar confirmación de cancelación si un futuro contrato de servidor la acredita; su diseño debe resolver carreras y efectos ya realizados. No incluir un botón ambiguo «Detener».

## Contrato de presentación propuesto para Dirección/Modelos

Contrato lógico, sin fijar todavía URL, transporte HTTP, codificación o export del proveedor. Conservar ruta actual como alternativa hasta aceptación del contrato completo. El cliente correlaciona cada solicitud con identidad local y versión de contexto; `session` sola no distingue dos peticiones de la misma conversación.

| Evento propuesto | Campos mínimos | Regla del cliente |
|---|---|---|
| inicio | requestId, session, versión de protocolo | Validar identidad/versión; aceptar una sola vez antes del contenido |
| fragmento | requestId, session, seq, text | Texto incremental no vacío; seq creciente desde 1; nunca confundir fragmento de transporte con evento completo |
| final | requestId, session, seq, reply, truncated, sources, saved, elapsedSeconds | Único terminal de éxito; texto completo autoritativo y metadatos confirmados; no concatenar reply al parcial |
| error | requestId, session, seq, código y mensaje público seguro | Único terminal fallido; no incluir trazas, credenciales ni texto privado del motor; mantener parcial marcado |

`saved` y fuentes solo se presentan como confirmados en final. Texto como «lo he guardado» generado en fragmentos no acredita escritura de memoria. Un guardado explícito que no genere texto puede producir inicio/final sin fragmentos. Si falta final, no inferir saved=false ni repetir guardado; pedir revisar panel. El contrato definitivo debe precisar confirmación del contexto/historial que habilita Continuar; no asumir que el parcial fallido quedó incorporado al historial.

Integridad: descartar eventos de otra identidad/sesión/versión de contexto antes de tocar DOM, avisos o memoria. Duplicado idéntico de seq ya visto se ignora; duplicado contradictorio, salto, evento malformado o segundo terminal contradictorio se trata como error de protocolo, sin completar por inferencia ni reconectar/repetir automáticamente. Tras terminal no admitir más fragmentos. Tras cambio de contexto invalidar también actualizaciones DOM programadas; un final tardío nunca repone parcial descartado. El final sustituye el acumulado solo si mantiene integridad con lo recibido; discrepancia no explicada por un contrato explícito de normalización se marca como error, no éxito silencioso.

Dirección debe fijar antes de implementar: codificación incremental UTF-8 y delimitación de eventos, cotas de evento/respuesta/buffer, plazo total y de inactividad, política de cierre y confirmación de historial. Las cotas serán explícitas y comprobables, no inferidas de 700 tokens. Al excederlas: terminal local de error y parcial etiquetado; cerrar lectura no equivale a cancelar motor. No descartar caracteres para aparentar éxito. Modelos define adaptación del proveedor y significado de final/corte; Calidad mantiene pruebas oficiales. No se cambia presupuesto, permisos ni modelo por este diseño.

## Texto parcial seguro y accesibilidad

- Acumular cadenas decodificadas y presentar texto plano con nodos de texto/textContent y saltos de línea. No usar innerHTML, ejecutar comandos ni activar HTML/enlaces del modelo. Delimitadores incompletos de Markdown se ven como texto; aplicar el renderizador seguro existente solo al final válido. Un parcial interrumpido conserva texto plano, sin inventar cierres de código/fórmula.
- Una burbuja estable por respuesta. Agrupar cambios de DOM para evitar reemplazos por token, preservar selección y posición de lectura; no scroll automático si el usuario se apartó del final. Ofrecer volver al último contenido. No guardar parciales en disco ni logs.
- La burbuja mutable queda fuera de regiones vivas: el aria-live actual del contenedor requiere adaptación posterior. No depender solo de aria-busy para silenciar tokens. Mantener contenido navegable por lector y controles accesibles por teclado con foco visible.
- Una región role=status separada anuncia inicio, primer contenido, pausa/reanudación y terminal una sola vez por transición. Ni segundos ni fragmentos son anuncios vivos. En final anunciar disponibilidad y estado, sin volver a leer automáticamente toda la respuesta. Cambio de contexto anuncia descarte sin recitar contenido anterior.
- Editor conserva borradores; no robar foco al actualizar o terminar. Si el control usado desaparece, trasladar foco a un destino lógico visible; verificar con lector real. Ocupación y controles se liberan en todos los terminales, incluso sin fragmentos o tras descarte.

## Criterios de aceptación para una implementación posterior

| Fixture sintético / verificación | Resultado requerido |
|---|---|
| inicio → dos fragmentos → final; final sin fragmentos | Una burbuja, sin duplicar texto, final autoritativo; metadatos solo confirmados |
| error antes/después de fragmentos; EOF sin final; timeout | Controles libres, parcial marcado si existe, sin éxito ni continuación/guardado inferidos; recuperación manual sin borrar borrador |
| final con truncated=true | Aviso de límite; Continuar manual solo tras confirmación del contexto; doble activación bloqueada |
| fragmentos con HTML, Markdown abierto, fórmula y UTF-8 dividido entre paquetes | Sin ejecución ni pérdida/duplicación de caracteres; formato parcial plano y final seguro |
| duplicados, saltos, JSON incompleto, identidad incorrecta, terminal contradictorio | Aplicar reglas de integridad; ningún mensaje mezclado ni reintento automático |
| corregir/olvidar mientras llegan fragmentos, luego éxito o error antiguo | Parcial retirado; nueva conversación y borrador intactos; ninguna tarea DOM tardía repone contenido ni ocupa controles |
| pausar → fragmentos → final/error → mostrar | Vista congelada hasta acción manual; estado terminal veraz; sin afirmar cancelación ni acumular fuera de cotas |
| teclado, lector real, zoom 200 % y pantalla estrecha | Sin anuncios por token/segundo, foco estable, lectura manual posible y controles alcanzables; evidencia visual y accesible separada de simulación |

Medición propuesta: reloj monotónico de envío a primer contenido no vacío realmente presentado, más tiempo total al terminal y tiempo a primer fragmento recibido, con nombres distintos. Si no hubo contenido visible, registrar ausencia; no cero. Marcar pausas, errores, cortes y descartes; no atribuir pausas del usuario al motor ni comparar primer contenido con HTTP completo de DIR-06 como si fueran la misma métrica. En fixtures controlados conservar modelo/parámetros y verificar utilidad/corrección además de tiempos; no fijar mejora porcentual sin datos.

## Entrega y límites

Solo diseño revisado contra fuentes locales, sin pruebas nuevas ejecutadas ni cambios en public/, servidor o parámetros. Próximo paso: Dirección concilia este contrato con MOD-03/QA-04, fija límites y semántica de historial/terminal y autoriza un experimento pequeño. El diseño no activa presentación progresiva ni garantiza accesibilidad o reducción de espera.

Partida de registros releídos antes de actualizar (SHA-256): `docs/areas/03-interfaz/ESTADO.md` = `E93D48D3793B2081B160C1788830C10EF23AC11C82E0BFBABC8A2BB08E27A1D3`; `docs/areas/03-interfaz/BACKLOG.md` = `D96B4D014F1AA534C01AB178C1253BB8252D7D01021C8E51A7732896DB6DFCA0`. Este diseño es nuevo. UI-02 del backlog inicial designaba revisión de reinicio/continuación: Dirección reutiliza ahora el identificador para este diseño progresivo; se conserva su cobertura de carreras y continuación como criterio y se deja el alcance global entre pestañas pendiente de Dirección.
