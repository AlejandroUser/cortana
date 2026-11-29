# DIR-05 · revisión de métricas

2026-11-15. Dirección acepta MOD-02 y QA-03 como instrumentación y verificación sintética. Sin cambios de modelo/opciones, benchmark, lectura de datos personales ni reinicio de servicios.

## Comprobaciones de Dirección

- Leídos ENTREGA-MOD-02.md, QA-03.md, normalizador, proveedor y pruebas. Hashes coinciden: proveedor DD0AF4D91D263789AD183C2AF82B13840CEE3F3A46B8B63F0651BC50EB773E38; normalizador 79EA75E5E46F6DA760AE8F48D854B45BE9E4DE6CFDFDB7B10F317C436D5F45B5; test de métricas F2F60BEE21C33B8D31F7342407F4B507473695B9FB2662553064A5ECA309DAD7.
- Comprobador auxiliar de Modelos aprobado. Suite completa repetida por Dirección: `node --test tests/*.test.cjs`, Node 24.22.1, 58 aprobadas, cero fallidas/omitidas, 422,7983 ms. Incluye subcasos y comprobaciones duplicadas de la misma fábrica por dos importaciones; no son 58 escenarios independientes de IA.
- Lista cerrada de números, ausencia omitida, validación de duraciones/contadores, conversión ns→ms y tasa con denominador positivo correctos por inspección y fixtures. No se copia respuesta bruta ni se persiste contenido.
- Fuente oficial consultada por Dirección: https://docs.ollama.com/api/chat. Duraciones en nanosegundos, contadores de tokens; la conversión del módulo coincide. La documentación actual no prueba campos efectivamente disponibles en la instalación local: falta medición real de esta instrumentación.
- app.cjs ya consume el proveedor externo; sus métricas se calculan internamente cuando están disponibles, pero no se incorporan a la respuesta HTTP. No se requiere otra sustitución del motor. Campo opcional preparado para consumo en ensayo aislado.

## Decisión y límites

Aprobado preparar línea base real secuencial como siguiente entrega. No afirmar reducción de latencia, velocidad de tokens ni cuello de botella antes de medir. No exponer métricas al navegador ni modificar opciones de generación todavía. No hay instalación necesaria para esta aceptación.

Próximo encargo: ensayo aislado con SQLite en memoria, tres casos sintéticos fijos y tiempo monotónico del coordinador/cliente, registrando exclusivamente métricas numéricas, configuración y veredictos. Separar primera consulta de repeticiones calientes; no llamarla fría sin evidencia de descarga. Registrar truncamientos/errores y comparar calidad de forma explícita. Dirección coordina la ejecución sin carga simultánea de otros chats; no se lanzó benchmark en esta revisión.

Pendientes heredados: lector de pantalla, zoom 200 % y aplicación coordinada a instancia habitual. Se conservan independientes de la aceptación sintética de métricas.
