# Calidad, regresiones y evidencia

Actualizado: 2026-11-15.
Actualización vigente: 2026-11-16.

## Vigente · GD-01

Deduplicación jobs revisada: 5/5 gestor y5/5 HTTP (incluye cuatro regresiones), cero omitidas. Persistencia previa a ejecución/reopen, concurrencia/misma clave antes de cuota, terminales/archivo, sin clave compatible, claves inválidas y no exportación comprobados. GD-01.md contiene hashes/límites. UI solo inspección, navegador pendiente de Dirección; ninguna implementación ajena/reinicio/base habitual modificados. Sin defecto concreto detectado en alcance revisado. Secciones inferiores históricas.

## Vigente · QA-12 CIR-01

Dos pruebas persistentes nuevas circuits.test.cjs y circuits-http.test.cjs; 7/7 módulo y3/3 HTTP aprobadas, cero omisiones finales. Serie/paralelo/0V, límites, comandos inválidos, supuestos, token/origen/flags, cálculo sin modelo/memoria y contexto por ámbito JSON/progresivo. Hashes/divergencias y aserción de fixture corregida en QA-12.md. Sin defecto concreto observado; integración/busy/navegador a cargo de Dirección. No base habitual/reinicio/modelo desde Calidad. Secciones inferiores históricas.

## Vigente · DOC-01

Cierre de revisión: A04 reservada aceptable en cálculos/unidades/texto simple, completa, sin ejercicios añadidos; redundancia pendiente de estilo. Siete salidas revisadas (tres problemas repetidos + uno nuevo), sin inferir transferencia general. A02 aceptable; reservas A01 ecuación/A03 recurso permanecen. DOC-01 cerrado como entrega de revisión, no aceptación docente plena. Sin nuevas llamadas al modelo/tests en este cierre.

Adenda nueva muestra resultado-1794805007805.json revisada: tres sin corte; A02 aceptable con aproximación, A01 reserva por ecuación ambigua de lámpara y A03 por exagerar cobertura/revisión de OpenStax9.1. Fuente primaria consultada por Calidad, no navegación del modelo. No aprobación plena del conjunto ni inferencia general; A04 reservado pendiente de salida de Dirección. Ver DOC-01.md.

Revisión docente inicial separada de regresiones en DOC-01.md: cálculos base correctos, A01/A02 incompletas por corte; A03 voltaje impreciso/recurso no verificado. Tests sintéticos de contexto/referencia/no navegación **3/3**, sin Ollama o base personal. Nueva evaluación de Dirección aún sin JSON guardado al cerrar; pendiente revisión manual, sin inferir mejora/obediencia por pruebas de prompt. Hashes en informe; no implementación modificada.

## Vigente · QA-10

Archivo/export/páginas: 5/5 gestor, 4/4 HTTP y 14/14 UI aprobados, sin omisiones. Hashes/evidencia y frontera de confianza de exportación en QA-10.md. Carrera de filtro/página descarta respuesta tardía y no descarga al cargar/pollear. No pruebas de Blob/navegador o sanitización de resultados arbitrarios; resultado de producción debe seguir siendo resumen fijo. Dirección coordina integración, sin base habitual/reinicio desde Calidad. Apartados inferiores históricos.

## Vigente · QA-09

Persistencia jobs revisada; tests/lab-persistence.test.cjs **6/6**, cero omitidas. SQLite temporal: reapertura sin reejecución, huérfanos failed, bloqueo owner/child vivo sin matar, versión/JSON inválidos y fallo de INSERT antes de execute. Hashes/límites en QA-09.md. No defecto concreto detectado; reinicio real de proceso ficticio y activación habitual a cargo de Dirección, no ejecutados aquí. Apartados inferiores históricos.

## Vigente · QA-08

Laboratorio v2: entregados tests/lab-manager.test.cjs, lab-http.test.cjs y caso DOM en ui.test.cjs. Ejecutados 3/3 gestor, 3/3 HTTP y 13/13 UI, sin omisiones; gestor/UI se repitieron juntos 16/16. Evidencia/hashes/límites en QA-08.md. Cierre real ESRCH y 148/148 integradas comunicados por Dirección, no ejecutados por Calidad. No defecto urgente observado, sin afirmar cierre por estado solamente.

Dirección coordina activación del alcance fijo y revisión visual. No se ejecutaron analizadores reales ni se reinició instancia desde Calidad. Apartados inferiores históricos.

## Vigente · QA-07

Integración académica: ocho casos HTTP/contexto y tres DOM añadidos; suite tests/ **130/130**, cero omitidas. Rutas/contexto JSON/progresivo, academicNote, scopeKey, fuentes/cotas, invalidación por clasificación y guardado sin clasificación comprobados. Hashes concurrentes y límites en QA-07.md. Solo SQLite/motor sintéticos; ninguna migración/reinicio habitual.

Dirección revisa y coordina navegador/motor aislado y activación solicitada por usuario. Matriz visual, carreras de listas y lector siguen con límites explícitos; voz sin integrar por este encargo. Estados inferiores son antecedentes.

## Vigente · QA-06

Adenda: versiones ajenas cubiertas sin omitir; enable [1,2,3] y rollback incluso sin v2 rechazan 409 sin mutación. Módulo corregido por Memoria y hash registrado en QA-06.md. Archivo académico **16/16**, sin repetir suite global; el 117/117 inferior corresponde a revisión previa.

Pruebas académicas oficiales entregadas en tests/academic.test.cjs: **14/14**; suite actual tests/: **117/117**, cero omitidas. MEM-02 apareció durante preparación; hashes y fallo de fixture corregido en QA-06.md. Migración, ámbitos estrictos, corrección/olvido, fallos/reintentos, rollback de metadatos y persistencia comprobados exclusivamente en SQLite sintético. Sin migración real, voz, Ollama o reinicio.

Siguiente paso vigente: Dirección revisa MEM-02/QA-06 e integra HTTP/UI con pruebas de contexto académico y reversión antes de base habitual. Los apartados inferiores conservan antecedentes: streaming ya fue aceptado/activado por Dirección según registros raíz DIR08, no ejecutado por Calidad en este encargo. Lector/zoom pendientes.

## Responsabilidad y alcance

Área 06: definir aceptación, revisar regresiones y separar evidencia automática, real y visual. Registro propio: `docs/areas/06-calidad/`; pruebas en `tests/`, según `docs/EQUIPO.md`. QA-01 autoriza pruebas persistentes y matriz sintética para UI; no modifica implementación del producto.

## Diagnóstico y fuentes locales

- Lectura de `tests/schema.test.cjs`: 9 pruebas de restricciones, vigencia, confirmación, corrección y dependencias sobre SQLite en memoria.
- Lectura de `tests/app.test.cjs`: 8 pruebas de memoria, validación, protección HTTP, olvido en contexto, respuesta en vuelo, fallo de motor, truncamiento/continuación y persistencia. Las pruebas HTTP inyectan un motor simulado; la persistencia usa una base temporal. No comprueban calidad del modelo ni representación visual.
- `docs/VERIFICACION-v03.md`: registra 15 pruebas aprobadas y observaciones reales de conversación y guardar/corregir/consultar/olvidar con qwen3:4b-instruct. Son antecedentes, no resultados de esta sesión.
- `docs/REVISION-v031.md`: registra 17 pruebas aprobadas y una respuesta real completa en 31,6 s, con revisión visual. No constituye benchmark de latencia ni garantía de exactitud académica.
- `package.json`: en la configuración inicial declaraba 0.3.0; releído en QA-01 declara 0.3.1, alineado por Dirección. No se cambió desde Calidad.
- Instrucciones consultadas: `AGENTS.md` y registros raíz de Mecatrónica, `docs/EQUIPO.md`, `docs/USO-LOCAL.md`. Las notas iniciales de ausencia de aplicación son históricas; los registros posteriores describen una base local por texto con memoria explícita. No se verificó la instancia en ejecución.

## Límites y dependencias

Sin voz, Android remoto ni conectores activos según la documentación. En QA-01 se ejecutó HTTP temporal sintético y la suite: 42/42 aprobadas con Node 24.22.1, tras superar bloqueo EACCES del aislamiento. Sin Ollama, `data/`, logs personales, base real ni reinicio de servicios existentes. Evidencia, hashes y límites en `QA-01.md`.

Se añadieron `tests/contract.test.cjs` y `tests/provider.test.cjs`. DIR-01 y módulo externo MOD-01 se comprobaron por separado. El módulo externo apareció durante el trabajo; pasó sus 11 casos simulados, pero todavía no estaba integrado en app.cjs en la revisión probada. Pruebas visuales y de IA real pendientes; no se certifica el hito integrado.

Dirección técnica coordina versión, integración y cualquier reinicio. Modelos acuerda configuración y medición; Interfaz, revisión visual de espera y continuación; Memoria, invariantes y datos sintéticos. Los cambios de otras áreas requieren acordar sus pruebas con Calidad. No hay fecha de entrega comprometida.

## QA-02 · situación vigente

MOD-01 integrado en src/app.cjs; las etiquetas DIR-01/MOD-01 ahora comprueban la misma fábrica por dos rutas de importación. Añadido `tests/ui.test.cjs`: 8 casos sintéticos de éxito/fallo, doble envío/reset, refresco fallido tras guardar y éxito/error tardíos tras corregir/olvidar. Suite integrada: **50/50, cero omitidas**, Node 24.22.1. Evidencia y hashes en `QA-02.md`. Se observó y releyó la corrección concurrente de public/app.js sin editarla; aceptación sintética corresponde al hash corregido allí registrado.

## Siguiente paso propuesto

QA-05 entregado como cobertura sintética: proveedor/HTTP/parser UI y DOM, **106/106** con auxiliar DIR07 (103 ejecuciones en tests/, 3 auxiliares), cero omitidas. Hashes y divergencias de implementación concurrente en QA-05.md. Incluye UTF-8, límites, terminal, timeout simulado, abandono/desconexión, invalidación antes/entre/junto a final y ausencia de parciales en historial. No aceptación de navegador/IA real ni activación habitual.

QA-04 documental completado: revisión offline del script, dos JSON y conclusiones DIR-06; medianas y 13 éxitos/cero cortes comprobados. Se solicita corregir rango de HTTP menos total del motor a 5,1876–14,8312 ms. No es benchmark general ni aceptación académica. Matriz de ocho casos progresivos propuesta en QA-04.md, sin implementación o pruebas ejecutadas. MOD-02/QA-03 aceptados por Dirección según encargo; piloto real ejecutado por Dirección, no por Calidad.

QA-03: MOD-02 apareció durante el trabajo y se comprobó con transporte simulado. Nueva matriz en tests/metrics.test.cjs y ajuste aditivo de provider.test.cjs; suite **58/58, cero omitidas**. Hashes, divergencia y límites en QA-03.md. Dirección reporta revisión de navegador integrado (incluido teclado y 360 px); no ejecutada por Calidad, lector real pendiente.

Dirección revisa QA-05 e integración progresiva; QA-04 aceptado y agregado corregido según encargo. Pendientes navegador/motor aislados, lector/zoom y revisión de presión/carreras físicas. El motor real y la instancia activa no fueron utilizados ni modificados por Calidad.
