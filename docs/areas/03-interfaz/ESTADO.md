# 03 · Interfaz y experiencia

Actualizado: 2026-11-20.

## Situación vigente · investigación de referentes

Implementación autorizada prioridad1: navegación móvil frecuente+Más y Hoy simplificado en index.html/workspace.js/workspace.css. Evidencia NAV-HOY-01: 2/2 focales sintéticas aprobadas; core/Python integradas OK, extended falla runner de plazos. Navegador no alcanza demo local y bloquea data:; no se elude política. Aceptación visual 320/390/escritorio y teclado real pendientes. Sin reinicio habitual ni cambios de voz. Ver ENTREGA-NAV-HOY-01.md antes de integrar.

Entregado REFERENTES-DESKTOP-ANDROID-2026-11-20.md con fuentes oficiales, skills y tres prioridades: navegación/Hoy adaptados, biblioteca recuperable con procedencia y estados claros de herramientas. Respeta decisiones del 18 de noviembre (Home Assistant, Linear Mobile, Cuaderno Táctil y retrato). Inspección documental y de fuente, sin navegador/instancia, código modificado o pruebas ejecutadas. Registros raíz del 20 más recientes que ficha de Dirección del 17; Android instalado/reabierto y sensor real siguen pendientes según esos registros. Próximo: Dirección revisa prioridades y coordina una pantalla con fixtures antes de tocar public/. Secciones anteriores conservan historia, no estado de ejecución actual.

## Situación vigente · GD-01

Cliente de laboratorio conserva Idempotency-Key UUID pendiente ante respuesta perdida y ofrece confirmación manual del mismo encargo, sin nuevos encargos ambiguos ni POST automático. Inicio/confirmación requieren securityLabIdempotencyAvailable=true; servidor antiguo deja lectura/cancelación disponibles. Clave solo en memoria de página, límite de recarga explicado. Sintaxis y 38/38 auxiliares actuales aprobadas; evidencia/hash en ENTREGA-GD-01.md. Dirección integra y verifica navegador/backend durable; no se ejecutó suite oficial, servidor, modelo ni reinicio desde el área.

## Situación anterior · UI-08 circuitos

Comandos /circuito ahora usan JSON por decisión de Dirección aunque streaming esté activo. Mensaje400 útil sin aviso ambiguo de guardado; comando recuperado sin sobrescribir borrador. Sintaxis y cinco auxiliares UI08 aprobadas; hash vigente en informe. Parser progresivo/servidor sin cambios.

Corrección posterior: elapsedSeconds=0 se muestra como Respuesta local · 0 s; sin duración y sin saved se muestra Respuesta recibida. Cuatro auxiliares UI08 aprobadas y hash vigente en informe. No supone escritura de memoria.

Ayuda breve junto al chat implementada según CIR-01, visible exclusivamente con circuitToolsAvailable=true. Ejemplos exactos serie/paralelo copiables al editor sin envío; conserva borrador existente y bloquea copia durante busy. Unidades V/ohmios, decimal punto y alcance resistencias ideales DC explícitos. Nodos opcionales para harness anterior. Sintaxis y 33/33 auxiliares actuales aprobadas; evidencia en ENTREGA-UI-08.md. Pendiente revisión integrada de Dirección. Sin backend, reinicios, modelo real o base personal.

## Situación anterior · UI-07 laboratorio v3

Implementados filtros Principal/Archivados/Todos, página20 y navegación, archivo/restauración terminal manual y exportación JSON autenticada por fetch/Blob sin cuentas. Archivo no borra informes; sin reenvíos automáticos. Versionado de vista descarta cargas tardías y conserva errores por ID. Evidencia/hashes en ENTREGA-UI-07.md; sintaxis y 30/30 auxiliares actuales aprobadas. Pendiente revisión integrada de Dirección con demo de 23 trabajos y descarga real/navegador. Sin servidor, base personal ni reinicios desde el área.

## Situación anterior · UI-06 laboratorio

Revisión de presentación entregada: resumen por variante, contador y regla/nivel/evidencia; JSON opcional en Detalles técnicos; cero hallazgos no garantiza seguridad. Sintaxis y 27/27 auxiliares repetidas; hash actualizado en ENTREGA-UI-06.md. Pendiente revisión integrada/visual de Dirección.

Panel de laboratorio implementado según CONTRATO-LABORATORIO-v2.md en app.js/index.html: capability opt-in, inicio explícito {}, lista/consulta por ID, cancelación solicitada sin anticipar éxito y polling solo GET. Chat y académico conservados; sin servidor, reinicios ni datos personales. Sintaxis y 27/27 auxiliares actuales aprobadas, cuatro grupos nuevos de laboratorio. Evidencia/hashes y límites en ENTREGA-UI-06.md. Próximo paso: Dirección/Calidad prueban integración real de jobs/concurrencia/cancelación y navegador. No se activó capacidad ni ejecutó analizador desde este chat.

## Situación anterior · UI-05

Cliente académico implementado según CONTRATO-ACADEMICO-HTTP-v1.md en public/index.html, app.js y progressive.js: capacidad opt-in de salud, selectores y creación, clasificación/desclasificación manual, ámbito capturado en JSON/progresivo y contexto local separado. Capacidad ausente conserva flujo General anterior. Sin migración, voz ni reinicio desde esta área.

Sintaxis y 23/23 auxiliares sintéticas aprobadas en revisión actual. Evidencia/hashes en ENTREGA-UI-05.md y comprobador verificar-ui-05.cjs. No se añadieron estáticos; Dirección informó servidor y helper temporal disponibles, no ejecutados aquí. Próximo paso: Dirección/Calidad verifican integración HTTP y navegador, coordinan migración/activación/inicio. Lector/zoom y pruebas entre pestañas pendientes. Los apartados siguientes son históricos.

## Situación anterior · UI-04 documental

Entregado DISENO-UI-04.md según DIRECTRICES-MEMORIA-VOZ-01.md: selector General/Académico, materia/tema por ID, creación manual y clasificación de recuerdo existente, ámbito visible sin fallback general, estados y criterios. Firmas de módulo MEM-02 respetadas; rutas/wrappers y ámbito de chat son propuestas pendientes de Dirección. No se modificaron public/, app.cjs, datos ni servicios; no se ejecutaron pruebas para aceptar este diseño ni se añadió voz.

Próximo paso: revisar endpoints/capacidad académica, metadatos de tarjeta y contexto estricto para JSON/progresivo tras MEM-02/QA-06. DIR08 ya registra integración e inicio progresivo con pruebas de Dirección; pendientes de integración indicados en la sección UI-03 siguiente son históricos, no estado actual verificado por este chat. Lector/zoom siguen pendientes. Fuentes/hashes de partida y dependencias concretas en DISENO-UI-04.md.

## Situación anterior · UI-03

Cliente progresivo opcional implementado en public/app.js, public/index.html y nuevo public/progressive.js según CONTRATO-PROGRESIVO-v1.md. Solo se usa si salud anuncia streamingAvailable=true; JSON se conserva por capacidad ausente/false. Parser con identidad/secuencia y cotas, parcial seguro, errores/corte/invalidación y estado accesible, sin pausa/cancelación ni fallback tras fallo. No activado en instancia habitual.

Sintaxis y 14/14 comprobaciones auxiliares sintéticas aprobadas (5 UI-01 + 9 UI-03). Evidencia/hashes en ENTREGA-UI-03.md; no se repitió suite oficial ni modelo real. Integración pendiente de Dirección: agregar /progressive.js a lista estática de src/app.cjs. Pendiente aclaración documental de tipo saved (servidor actual usa ID string, cliente lo admite). Calidad/Dirección revisan integración, HTTP y navegador; lector/zoom y mediciones siguen pendientes. No se accedió a datos personales ni se reiniciaron servicios.

## Situación anterior · UI-02 documental

Dirección solicita diseño de presentación progresiva tras DIR-06. Entregado `DISENO-UI-02.md`: estados de petición/vista, contrato lógico de fragmentos y terminal, parcial seguro, error tras fragmentos, corte, accesibilidad sin anuncios por token y distinción entre pausar presentación y cancelar motor. Fuentes: informe/protocolo y ambos JSON del piloto, EQUIPO y código actual. Trece consultas históricas exitosas con stream=false no miden primer contenido ni demuestran mejora de producto.

UI-01 corregida aceptada con límites según encargo vigente y registros raíz (DIR-04); la aceptación pendiente indicada abajo corresponde a la entrega anterior. Lector real, zoom y aplicación a instancia habitual siguen pendientes. UI-02 es solo propuesta documental: no se implementó ni probó streaming. Próximo paso: conciliación por Dirección con Modelos/Calidad de eventos, cotas, historial y terminal antes de autorizar implementación. Solo se modificaron documentos propios, sin datos personales, servicios o parámetros.

## Situación anterior · UI-01

Encargo de implementación recibido de Dirección, según `DIRECTRICES-01.md`. Implementados en `public/index.html` y `public/app.js`: anuncio accesible separado del contador, bloqueo de envío/reinicio en vuelo y recuperación manual del texto fallido en editor y sesión nueva, sin reenvío ni sustitución de borrador nuevo. Se conserva Continuar respuesta. Se advierte posible repetición y revisión del panel para «recuerda:». La API permanece igual; no hay idempotencia ni cancelación del servidor.

Sintaxis comprobada y cinco casos sintéticos de lógica DOM aprobados en Node v24.22.1. La revisión de Dirección del 2026-11-15 corrige el éxito/error tardíos tras cambio de sesión: descarte común, contador finalizado y controles restablecidos, sin insertar contenido obsoleto en la conversación nueva. Evidencia, hashes y contrato para Calidad en `ENTREGA-UI-01.md`; comprobador reproducible en `verificar-ui-01.cjs`. Pendientes: navegador real, lector de pantalla, revisión de Calidad e integración/aplicación coordinada por Dirección. No se reinició ni consultó la instancia personal. Los apartados siguientes conservan el diagnóstico inicial y sus propuestas históricas; esta sección los actualiza.

## Responsabilidad y alcance

Conversación visual, accesibilidad, presentación de respuestas y claridad de espera y errores. Propiedad futura de implementación: `public/`, según `docs/EQUIPO.md`. En este encargo solo se crean este registro y `BACKLOG.md`; no se implementan funciones.

## Diagnóstico del código actual

- `public/index.html` identifica v0.3.1 y ofrece conversación temporal y memoria explícita. La conversación tiene `aria-live="polite"`; el aviso de memoria usa `role="status"`.
- `public/app.js` presenta títulos, listas, negritas y código usando nodos de texto; reconoce `truncated` y ofrece Continuar respuesta. El renderizador es parcial: no interpreta matemáticas ni conserva todos los detalles de listas Markdown.
- Durante el envío deshabilita Enviar y actualiza segundos en `#activity`; ese elemento no tiene semántica de estado accesible ni hay `aria-busy` en la conversación. No hay transmisión progresiva ni cancelación desde la interfaz.
- El borrador se vacía antes de completar la petición. Ante fallo se muestra el error y «Puedes volver a intentar», pero no se conserva una acción de reintento. Reiniciar conversación sigue disponible durante la espera: requiere revisar el comportamiento de respuestas en vuelo con Dirección y Calidad.
- `public/style.css` y `public/review.css` incluyen adaptación bajo 900 px y foco visible para enlaces y botones. El editor elimina el contorno y usa cambio de borde al enfocar; su visibilidad y el comportamiento móvil requieren comprobación visual. No se afirma conformidad de accesibilidad.

## Fuentes y límites de evidencia

Leídos: `AGENTS.md`, `README.md`, `ESTADO.md`, `TAREAS.md` y `DECISIONES.md` de Mecatrónica; `docs/EQUIPO.md`, `docs/REVISION-v031.md` y los cuatro archivos de `public/`. No existe un `AGENTS.md` dentro de Cortana en la revisión realizada; rigen las instrucciones raíz.

Los registros raíz incluyen historia de v0.2/v0.3; su sección vigente y la revisión describen v0.3.1 con Ollama `qwen3:4b-instruct`. Las 17 pruebas aprobadas y la respuesta real en 31,6 s son evidencia histórica del reporte, no pruebas repetidas ni una garantía de latencia actual. La interfaz declara voz y conexiones pendientes; no se verificaron servicios activos.

Solo se inspeccionó código y documentación: sin navegador, pruebas ejecutadas, lectura de `data/` o logs, cambios en `public/`, reinicios ni conversaciones reales.

## Próximo paso propuesto y dependencias

Preparar una mejora de espera accesible y recuperación del mensaje tras fallo, descrita en `BACKLOG.md`. Es propuesta pendiente de priorización, sin fecha comprometida. Dirección técnica debe confirmar el contrato y la semántica de sesión/reinicio; Calidad debe acordar pruebas con datos sintéticos. Modelos y rendimiento aportaría información sobre tiempos y tipos de fallo si se amplían los estados; no se promete reducir latencia mediante cambios visuales.
