# AG-02 · diagnóstico y primer ajuste de especialistas

2026-11-16. Usuario solicita continuar y terminar cada resultado con logros y desafíos. Ensayo aislado, sin integración en la interfaz habitual, reinicio o nuevas dependencias. No modifica el adaptador de producción.

## Qué cambia

Coordinador añade duración por especialista y códigos no sensibles: TIMEOUT, CANCELLED, INVALID_JSON, INVALID_REPORT, TRUNCATED, PROVIDER_UNAVAILABLE o PROVIDER_ERROR. No propaga mensajes de excepción. Conserva rechazo de informes inválidos y evidencia inventada; propuestas siguen no verificadas, cero cambios aplicados y cero pruebas ejecutadas por el agente.

Nuevo `motor-estructurado.cjs`, exclusivo del ensayo: Ollama loopback con qwen3:4b-instruct ya instalado, salida por esquema JSON, contexto2048, máximo400 tokens de generación, temperatura0 y sin razonamiento solicitado. [Ollama documenta el campo format y validación posterior](https://docs.ollama.com/capabilities/structured-outputs). Se mantiene validación propia del coordinador: esquema no acredita veracidad.

Modo inicial: hasta2 hallazgos, campos1200 caracteres. Modo compacto opcional: un hallazgo prioritario, campos160 caracteres y petición de máximo15 palabras por campo. No comprobar automáticamente el número de palabras: es guía del prompt, no garantía del contrato. Reducir hallazgos puede ocultar otros defectos; es extracción acotada, no revisión exhaustiva.

## Ejecución real

Prueba diagnóstica del proveedor habitual con solo `eval(texto)` y timeout25segundos: TIMEOUT a25011ms. Determina causa de ese intento, no prueba retroactivamente la de AG-01 ni mide un máximo de rendimiento del modelo.

Tres programas ficticios fijos: S1 eval, C1 promedio con lista vacía, S0 suma sencilla. No se ejecutaron sus instrucciones. Archivos `resultado-ag02.json` y `resultado-ag02-compacto.json` contienen informes sintéticos y métricas, sin conversaciones o recuerdos personales.

| Caso | Modo inicial | Tiempo inicial | Modo compacto | Tiempo compacto |
|---|---|---|---|---|
| S1 seguridad | TRUNCATED; informe rechazado |41,620s| Cita eval y propone reemplazo |7,297s|
| C1 código | Formato admitido, detecta lista vacía; también sugiere validación de tipos sin contrato suficiente |26,516s| Cita len(valores), señala lista vacía y propone verificar longitud |6,290s|
| S0 control sin riesgo de seguridad explícito | Dos riesgos/recomendaciones no demostrados por falta de tipos |30,861s| Cero hallazgos |2,052s|

Balance de formato:2/3→3/3 informes admitidos, sin truncamiento en la segunda tanda. Revisión manual propia: el compacto señala los dos defectos buscados y deja vacío el control. No son3 casos reservados: se usaron para ajustar el prompt. No evaluación independiente, no precisión general ni ahorro de tiempo garantizado. Casos repetidos y posible modelo caliente/carga diferente impiden atribuir toda diferencia temporal al ajuste.

Límites narrativos: S1 propone prueba demasiado genérica; C1 devuelve «incertidumbre y límites» como texto poco informativo; S0 afirma que no puede evaluar sin ejecución, aunque sí hizo lectura estática. No aceptar esas frases como imposibilidad real de análisis estático. Necesita mejorar calidad y utilidad de pruebas/explicaciones, además de formato.

## Comprobación e integración

Once pruebas propias (6 anteriores+5 nuevas) y selección `tests/*.test.cjs` junto a ambas suites de agentes: **180/180**, cero fallos/omisiones. Comprueba códigos, privacidad de errores, timeout, esquema enviado a loopback, señal, corte y modo compacto sin mutar esquema base. Esta selección no repite los216 auxiliares completos de AUD-01; el código de servidor de AUD-01 no se modifica aquí.

Para reproducir desde Cortana, con Ollama disponible:

    node docs/areas/00-direccion/agentes/evaluar-ag02.cjs --compacto

Cada corrida hace tres llamadas locales secuenciales con timeout60segundos por caso. Repetir sobrescribe solo el archivo de resultado del modo elegido; conservar una copia antes de comparar nuevas versiones. No hay llamadas de pago o descarga de modelos. En este turno se hicieron7 intentos locales:1 diagnóstico+3 iniciales+3 compactos; no es consumo cero de cómputo.

No activar especialistas en la aplicación todavía. Siguiente propuesta: congelar esta variante, corpus nuevo con varios defectos por caso y controles, revisión independiente de hallazgos/pruebas, y criterios para medir omisiones/falsos positivos. Solo después contrato e integración con identidad durable GD-01.

## Logros

Diagnóstico observable sin revelar errores privados; esquema y salida compacta obtienen3 informes válidos en muestra sintética, identifican los dos objetivos y evitan los señalamientos del control en esta tanda. Producción y datos personales permanecen sin cambios.

## Desafíos

Corpus pequeño ya utilizado para ajuste, ausencia de reserva independiente, límite de un hallazgo que reduce cobertura y explicaciones/pruebas todavía débiles. La mejora observada es de configuración/flujo, no entrenamiento del modelo ni especialización acreditada.
