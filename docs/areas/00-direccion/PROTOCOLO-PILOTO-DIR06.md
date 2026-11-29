# Piloto de rendimiento DIR-06

2026-11-15. Ensayo autorizado por el usuario al continuar desde aceptación de métricas.

Tres casos fijos en `medir-linea-base.cjs`: A saludo de una frase; B plan de cinco pasos y ejercicio de 2 A/3 ohmios (resultado independiente 6 V); C continuación con un intercambio previo fijo y seis recuerdos ficticios, incluida clave CLAVEAZUL y mismo cálculo. El historial previo C se prepara mediante respuesta fija del proveedor de ensayo, sin consulta de calentamiento encubierta ni respuesta aleatoria anterior.

Una primera consulta A separada y tres repeticiones secuenciales de A, B y C: diez consultas reales. Se elige piloto acotado de tres muestras, inferior al protocolo propuesto de cinco; no produce percentiles estables ni demuestra rendimiento general. No se fuerza descarga del modelo ni se llama fría a primera consulta. Por caso, primera repetición puede pagar evaluación del nuevo contexto; no todas representan caché idéntica. Todos los casos pasan por HTTP y coordinador real; SQLite en memoria nuevo por muestra. El entorno del usuario y otras aplicaciones no se controlan ni se cierran.

Se conservan configuración, versión de motor/runtime, digest de modelo, hashes de código, CPU/RAM del host, métricas numéricas, estado HTTP, cantidad de caracteres/palabras y verificaciones booleanas. La fecha de reporte corresponde a America/Bogota, no se infiere de timezone del host. No se guardan mensajes ni respuestas generadas o recuerdos; los textos sintéticos de entrada permanecen únicamente como fixtures en código fuente.

Temporización monotónica de consulta al proveedor y HTTP completo; tiempos de carga/evaluación/generación informados por Ollama, normalizados por MOD-02. No sumar columnas de mediciones superpuestas. No se mide primer token porque stream=false. Datos numéricos no demuestran por sí solos causa en hardware, saturación o aceleración GPU.

Comprobaciones de salida limitadas a saludo, presencia del resultado 6 V, cinco marcadores numerados y clave; no demuestran exactitud semántica del plan, ausencia de contradicciones o calidad de enseñanza. Es una línea base de rendimiento con controles básicos, no aceptación académica general.

Errores y truncamientos se conservan. Informe final usa mediana/rango de HTTP y métricas por caso, sin omitir valores desfavorables. Ninguna optimización o cambio de modelo/opciones en esta ejecución. Revisar calidad con criterios más amplios antes de decidir cambios que reduzcan salida/contexto.
