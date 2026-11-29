# Revisión de memoria y voz

2026-11-15. Dirección inspecciona código/informes, repite suite y recalcula agregados de voz. Sin migración de data/, reinicio de aplicación ni llamadas al modelo/audio en esta revisión.

## Memoria académica · aceptación condicionada

MEM-02/QA-06: hashes de memory.cjs, academic.cjs y academic-v2.sql coinciden con entregas. Constructor no migra automáticamente; clases/temas, ámbito estricto y traslado/purga de enlaces están implementados. Suite de Dirección `node --test tests/*.test.cjs docs/areas/00-direccion/verificar-DIR07.test.cjs`: 120/120, cero omitidas/fallidas, Node 24.22.1, 773,1948 ms. Incluye 117 ejecuciones bajo tests/ y tres auxiliares; no equivale a 120 escenarios de IA.

Corrección solicitada a Memoria/Calidad: `enable()` acepta v2 idempotente antes de validar otras versiones. Con [1,2,3] debería rechazar ACADEMIC_SCHEMA_UNSUPPORTED, en vez de afirmar v2. Revisar además reversión con versión ajena y sin v2 antes de declarar versión 1. Es límite de protección de esquema futuro, no pérdida observada de datos. Solicitudes enviadas y confirmadas. Repetir casos específicos/suite sobre nuevo hash antes de aceptación final. Endpoints, ámbito del historial/contexto y selector aún no implementados: pruebas de almacenamiento no los acreditan.

## Voz · ensayo aceptado, integración no aprobada

Leídos VA-02/EVIDENCIA-VA02.json y colector; seis hashes de código coinciden con evidencia. Recalculado desde seis registros de procesos: tres por motor, siete transcripciones cada uno, 42 salidas en total y exit_code 0. Mismo corpus sintético 18,968 s incluido silencio; tres rondas posteriores al calentamiento.

| Motor | Mediana total del corpus | Errores léxicos sobre 55 palabras | Silencio en tres rondas |
|---|---:|---:|---|
| whisper.cpp base | 10,732 s | 19/55 = 34,55 % | Falso positivo «[Música]» |
| faster-whisper base int8 | 5,204 s | 21/55 = 38,18 % | Vacío |

No interpretar WER como porcentaje de frases correctas ni diferencia de velocidad como ganador definitivo. Ambos pierden números/unidades en ejemplos eléctricos. Fuente TTS no escuchada puede contribuir a errores; corpus sintético de seis frases no representa voz colombiana, ruido ni precisión general. Memoria/órdenes no deben ejecutarse desde transcripción sin revisión.

Instalación local autorizada completada según evidencia: runtime/venv, motores/modelos y lock bajo .local/voice-eval y src/voice. ~497,4 MB de archivos descargados conservados; no tráfico de red exacto. No se repitió descarga ni benchmark. Compatibilidad PyAV corregida y medición de trabajador Python corregida están declaradas, sin ocultar intentos previos.

Piper produce WAV sintéticos válidos; archivos 01.wav y 08-formula-tts.wav existen con 73 772 y 94 252 bytes. Calidad de pronunciación, acento, claridad y fórmulas **pendiente de escucha**. No se presenta archivo generado como voz aceptada. Licencias motor/voz distintas; redistribución pendiente de revisión concreta. No se usó micrófono personal, cuentas o API cloud. No elegir motor ni integrar todavía.

## Interfaz y siguientes pasos

UI-04 aceptado como diseño: ámbitos por ID, selector dependiente sin mezcla, escrituras explícitas y estados de resultado incierto, borrador preservado y capacidad desactivada sin migración implícita. Wrappers HTTP y separación de sesiones deben quedar fijados por Dirección antes de implementación. No editar interfaz habitual por aprobar diseño.

1. Resolver guardas de versiones académicas y revisar nueva evidencia.
2. Integrar endpoints/ámbitos JSON y progresivo en entorno aislado, con QA de invalidación y contexto; después selector manual. Aún no migrar base real.
3. Escucha voluntaria del audio sintético para determinar si el corpus sirve; después fijar criterio de números/unidades/silencio y mejorar ensayo de voz. Sin descargas adicionales por inercia ni integración automática.

Resultado global: avance real de almacenamiento y herramientas locales; materias/temas y voz aún no son funciones activas en la aplicación habitual.
