# PLAN02: preparar requisitos antes del borrador

2026-11-16. Usuario autoriza continuar pendientes. Dirección implementa src/planning/comparison.cjs y comando explícito de General; contrato CONTRATO-PLAN-COMPARAR-v1.md y propiedad asignada en EQUIPO.md. Sin aplicación externa, instalación, modelo nuevo, cuenta, API o llamadas Ollama.

## Función activa

Escribir `/plan comparar` devuelve campos pendientes y formulario. Objetivo/opciones/recursos/protocolo/cierre deben estar completos, dos opciones distintas y pendientes declarados como ninguno para producir borrador. Si falta información o hay pendientes se devuelven cero pasos. Cierre y protocolo proceden del texto aportado, no se inventan umbrales, equipo, aprobación o ganador.

Salida siempre user-declared-only, verified=false, executable=false, sin memoria/fuentes o historial añadido. Borrador de tres pasos propone confirmar alcance, revisar suficiencia de recursos/protocolo y registrar datos comparables. No comprueba la corrección del criterio escrito por el usuario, ni que recursos existan; tampoco constituye permiso para ejecutar o comprar. Esto es un formulario determinista, no un planificador semántico ni solución de las preguntas libres del modelo.

Ejemplo sintético completo:

```text
/plan comparar
Objetivo: comparar ordenación
Opciones: algoritmo A; algoritmo B
Recursos: PC de prueba
Protocolo: usar la misma lista y registrar corrección y tiempo
Cierre: tabla de resultados y condiciones de ensayo
Pendientes: ninguno
```

No copiar declaraciones de recursos como reales si no están confirmados; escribirlos en Pendientes mantiene solicitud de información. Plantillas/campos completos no prueban verdad o viabilidad.

## Verificación

Cuatro pruebas nuevas: tres escenarios incompletos sin pasos (incluidos sensores de presión y métodos numéricos), caso completo sin umbral ni igualdad de tiempos inventados, duplicados/desconocidos/opciones iguales y rutas HTTPJSON/stream sin llamadas de motor o guardado. Todas preparadas/ejecutadas por Dirección, no revisión independiente.

Suite completa `.local/verification/2026-11-16T20-40-15-188Z.json`:173core+95extended+6Python=274aprobadas,cero fallidas/omitidas. Incluye prueba de validador experimental anterior; no se afirma270o274consultasIA. Casos de formulario no son comparación empírica equivalente con planes libres anteriores ni evidencia de mejora del modelo.

Activación coordinada4317 con PLAN02-activacion.json: ready/integridad/conteos de memoria y laboratorios conservados, Blue habilitado. Smoke habitual `/plan comparar`: needs_information, cero pasos, contextCommitted=false. Sin campaña nueva ni recuerdo guardado. Recargar UI por token nuevo; historial conversacional temporal se pierde al reiniciar. Modelo/API0 en esta entrega y ruta determinista; no ahorro de cuota Codex cuantificado.

## Próximos pendientes

- Evaluación independiente de utilidad del formulario con tareas reales acotadas, sin convertir declaraciones en hechos verificados.
- Docencia/planificación libre: fallos del modelo siguen abiertos. No añadir instrucciones interminables ni promover JSON por formato; comparar alternativa de razonamiento/motor solo con casos nuevos y condiciones definidas.
- Piloto antiestafas permanece pendiente de fidelidad de alcance y falsos positivos; no se activa por este cambio.

## Logros

Un flujo utilizable que solicita requisitos y evita fabricar pasos cuando faltan datos, activado tras274pruebas y smoke. Sin generación de IA para esa función.

## Desafíos

No valida semántica de requisitos/protocolo o recursos declarados. Preguntas libres siguen con limitaciones; se necesita evidencia externa para ampliar alcance.
