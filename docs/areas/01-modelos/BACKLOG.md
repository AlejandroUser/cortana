# 01 · Backlog de modelos y rendimiento

Actualizado: 2026-11-15. MOD-04 de proveedor completado y comprobado sintéticamente; aceptación integrada pendiente de Dirección. Sin fechas de entrega comprometidas.

| ID | Trabajo | Estado | Dependencia y criterio de cierre |
|---|---|---|---|
| MOD-04 | generateStream y parser acotado según contrato v1 | Proveedor entregado; integración/revisión pendientes | Evidencia en ENTREGA-MOD-04.md: 46 pruebas oficiales focalizadas y 9 auxiliares aprobadas. Dirección/Calidad validan HTTP/DOM y compatibilidad integrada antes de ensayo real aislado o activación. |
| M01 / MOD-02 | Métricas opcionales de consulta, sin contenido | Aceptado por Dirección junto con QA-03 | Evidencia de entrega en ENTREGA-MOD-02.md; aceptación comunicada en encargo MOD-03 y RESULTADOS-DIR06. |
| M02 | Línea base sintética reproducible | Piloto real DIR-06 revisado documentalmente | 13 consultas de Dirección, no ejecutadas aquí; conclusiones y límites en PROPUESTA-MOD-03.md. Protocolo original inferior conservado como propuesta histórica, no descripción exacta del piloto. |
| M03 / MOD-01 | Extraer adaptador Ollama | Aceptado e integrado según encargo de Dirección | Evidencia original en ENTREGA-MOD-01.md; aceptación comunicada por Dirección al encargar MOD-02. |
| M04 | Evaluar una optimización cada vez | Pendiente de línea base | Comparar parámetros de contexto o generación con mismas entradas y calidad mínima; aceptar solo beneficio medido sin regresión de completitud, exactitud o memoria. No elegir todavía otro modelo ni bajar límites. |
| M05 | Catálogo y selección de motores | Diseño posterior | Registrar capacidades verificadas, destino de datos y costos conocidos. Solo motores aprobados; sin descarga, proveedor remoto, fallback de pago ni gasto automático. |
| MOD-03 | Contrato de generación progresiva y revisión del piloto | Propuesta documental entregada; revisión pendiente | PROPUESTA-MOD-03.md cubre compatibilidad, eventos, métricas, parciales, errores/cancelación y memoria. Dirección acuerda política de parciales, transporte y límites con Calidad/Interfaz antes de prototipo; sin implementación autorizada en este encargo. |

## Entregable posterior propuesto: observabilidad mínima verificable

Proponer un objeto de métricas opcional: tiempo de consulta, duración total informada por motor, carga, evaluación de entrada y generación; contadores de tokens de entrada/salida cuando existan. Normalizar unidades explícitamente y calcular tokens/s solo con denominador positivo. Campos concretos de Ollama y sus unidades deben verificarse contra documentación oficial al implementar; no asumir compatibilidad por nombre.

Aceptación: fixture sintético con tiempos y contadores conocidos produce conversiones correctas; respuesta sin métricas sigue funcionando; los datos numéricos no contienen texto de conversación. Ningún archivo de logs se crea por defecto. La prueba simulada demuestra instrumentación, no velocidad real. Mantener `reply`, `truncated`, `elapsedSeconds` e invalidación por cambio de memoria; cualquier contrato nuevo se acuerda con Dirección e Interfaz. Es una mejora de diagnóstico, sin promesa de aceleración.

## Protocolo propuesto de latencia

1. Usar una instancia aislada autorizada con SQLite temporal y sin recuerdos reales. Coordinar con Dirección y Calidad para evitar carga simultánea o reinicios del servicio del usuario. Fijar versión de código, motor, etiqueta/digest del modelo si está disponible, hardware, opciones y condición de carga; no consultar la base personal.
2. Preparar tres entradas sintéticas fijas: saludo breve; plan de cinco pasos para Kirchhoff con ejercicio comprobable; continuación con historial y seis recuerdos ficticios controlados. Publicar las entradas sintéticas del experimento para repetirlo. Una sesión nueva por repetición, salvo el historial fijo del tercer caso.
3. Separar carga inicial de ejecución caliente. Clasificar por evidencia de carga/residencia; si no puede comprobarse que el modelo estaba descargado de RAM, llamarlo «primera consulta», no «fría». No descargar de RAM ni reiniciar el motor del usuario para forzar esa condición. Registrar primera consulta por separado; luego un calentamiento y cinco repeticiones calientes por caso, secuenciales y con opciones actuales.
4. Medir tiempo HTTP completo desde el cliente y tiempo de consulta desde el servidor, además de carga, evaluación y generación cuando el motor las entregue. Registrar tokens/s y longitud de salida para interpretar diferencias. Tiempo al primer token queda no disponible con stream:false; no confundirlo con tiempo total.
5. Revisar respuestas transitoriamente para exactitud del ejercicio, cumplimiento de formato y completitud. Conservar solo ID del caso sintético, configuración, métricas y resultado de revisión, sin texto de mensajes ni recuerdos en logs. Contabilizar truncamientos, errores y timeouts; no descartarlos del informe. Para cinco muestras, informar mediana y rango, sin presentar percentiles altos como estables.
6. Comparar una sola modificación con la línea base, alternando orden cuando sea posible. Mantener entradas, historial, memoria sintética y criterios de calidad. Diferencias de salida o carga se explicitan; la temperatura no garantiza respuestas idénticas. Decidir umbral de mejora tras observar variabilidad, antes de aceptar el cambio; si no hay ventaja concluyente, conservar configuración.

## Límites de esta entrega inicial

Solo revisión estática y dos documentos. Sin benchmark, pruebas ejecutadas, acceso a datos personales, instalación, llamada al motor ni activación de capacidades. Los 17 tests y 31,6 s pertenecen a la revisión previa, no a este encargo.
