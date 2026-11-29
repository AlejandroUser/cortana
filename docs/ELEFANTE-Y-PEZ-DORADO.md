# Elefante y Pez dorado en Cortana

Adaptación del [Elephant-Goldfish Model de Google](https://github.com/google/elephant-goldfish-model) al registro de desarrollo de Cortana.

1. **Elefante · Dirección.** Retoma el contexto desde el estado, las decisiones y el expediente activo. Escribe una especificación breve con problema, alcance, alternativas, interfaces, fallos, pruebas y reversión. Guarda ahí las decisiones que deban sobrevivir al chat. Usa referencias técnicas y ejemplos ficticios.
2. **Pez dorado · revisión de diseño.** Abre una sesión independiente con solo la especificación y los contratos o fixtures citados. Pide señalar ambigüedades y fallos con evidencia y emitir un dictamen. Dirección resuelve cada hallazgo y solicita una nueva revisión de la versión corregida. Si falta una revisión independiente, el expediente sigue pendiente.
3. **Builder.** Usa la especificación revisada, las rutas autorizadas y las pruebas de aceptación. Registra el diff y su revisión Git.
4. **Verificación.** Contrasta la revisión Git con la especificación. Ejecuta las pruebas acordadas y registra decisiones y desviaciones. Conserva el protocolo vigente de permisos, integración y despliegue.

Paquete de revisión con contexto mínimo. Incluye la ruta de la especificación, su revisión, las referencias necesarias, los criterios que hay que evaluar y el formato del dictamen. La memoria personal, credenciales y conversaciones privadas quedan fuera del paquete.

## Primer expediente · CT-04

**Objetivo.** Separar el manejo HTTP de Ojos y Cuadernos de `src/app.cjs` para reducir el acople sin cambiar el flujo de estudio.

**Contrato.** `createStudyToolsRoutes({eyes,notebooks,browsingEnabled})` expone `get(pathname)` y `mutate(method,pathname,body)`. Devuelve `[status,payload]` para una operación atendida y `null` para delegar al servidor. `app.cjs` conserva composición y cierre de servicios, token privado, contenido JSON, límite de 20.000 bytes y serialización HTTP. El orden relativo con Defender, flujos y otras rutas se conserva.

- GET exactos `/api/eyes` y `/api/notebooks` devuelven 200 con el catálogo actual y la ficha actual de cuadernos, respectivamente. No ejecutan escrituras remotas. Subrutas GET desconocidas y mutaciones a la ruta base devuelven 404.
- POST bajo `/api/eyes/` atiende `observe`, `prepare`, `execute`, `recover`. POST bajo `/api/notebooks/` atiende `prepare`, `commit`, `refresh`, `register`. Se preservan cuerpo, resultado 200, errores tipados y 503 sin detalles internos. Métodos de mutación o subrutas no atendidos devuelven 405 tras validar la petición. Los rechazos previos conservan 403 sin token, 415 sin tipo JSON, 413 al exceder el límite y 400 con JSON inválido.
- Confirmación, envío, reintento y persistencia quedan en los servicios existentes. Recuperar historial no envía consultas. La creación repetida conserva un cuaderno y tres fuentes. Una creación con resultado desconocido no se repite automáticamente.

**Aceptación.** Ejecutar `node --test tests/eyes.test.cjs tests/eyes-notebook.test.cjs tests/notebook-library.test.cjs` y `node scripts/verificar.cjs all`. Usar como línea base el fixture HTTP de `tests/notebook-library.test.cjs`, ejecutado antes de la extracción, y los fixtures de servicio que simulan éxito y pérdida de respuesta desde Google. En dos contextos Edge independientes conectados a la misma instancia aislada, preparar una búsqueda desde escritorio y retomar título y fuente desde la vista de 390 px; comprobar que retomar no emite POST. No usar datos ni cuentas reales.

**Reversión.** Reintegrar el bloque de rutas previo. Conservar los mismos servicios y el esquema de datos.

**Estado.** El revisor independiente pidió precisar el contrato y aceptó la revisión corregida. Extracción implementada en `src/study-tools-routes.cjs`. El revisor de arquitectura examinó el código de trabajo y confirmó la equivalencia de los controles y rutas revisadas. Pasaron nueve pruebas focalizadas y la comprobación en dos contextos Edge. Suite general: `2026-11-24T03-10-41-992Z`. Pendientes revisión Git de integración y activación en la instancia habitual.
