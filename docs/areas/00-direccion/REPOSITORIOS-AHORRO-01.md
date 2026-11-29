# Repositorios para reducir trabajo y contexto

2026-11-16. Petición usuario: continuar medición y buscar proyectos con el mismo problema. Se consultaron fuentes primarias, documentación y revisiones Git; no se instalaron plugins ni se ejecutó código externo. No se importaron sesiones personales ni se cambiaron permisos. Skill cortana-verificar aplicada.

## Proyectos y mecanismos

| Proyecto / revisión consultada | Problema y solución documentada | Aplicación a Cortana |
|---|---|---|
| [RTK](https://github.com/rtk-ai/rtk), e288a18c04452fd26192f59132e5324a8bb6924d | Salida extensa de CLI: filtros por comando y medición de reducción. Su documentación ofrece instalación Windows; el historial de esta revisión incluye correcciones para conservar fallos, reintentos y semántica de comandos | Mantener resumen con logs originales y códigos de salida. Probar cualquier filtro contra fallos antes de usarlo. No sustituir shell ni instalar hooks globales ahora |
| [Context Mode](https://github.com/mksglu/context-mode),751f818d0889f7e7da09d050e695c94ec77463f0 | Resultados de herramientas saturan contexto: conserva datos en SQLite/FTS5 y recupera fragmentos por consulta. Documenta Node24 y Git Bash en Windows | Incorporar consulta local acotada de evidencia, sin añadir servidor MCP o almacenamiento de conversaciones. Instalar plugin completo solo si supera beneficio/coste de la solución actual |
| [Aider](https://github.com/Aider-AI/aider),5dc9490bb35f9729ef2c95d00a19ccd30c26339c | Leer el repositorio completo es caro: mapa de símbolos/dependencias con selección por relevancia y presupuesto. [Mecanismo oficial](https://aider.chat/docs/repomap.html) | El resumen Git vigente ayuda a retomar, pero no es un mapa semántico. Considerar mapa de símbolos cuando búsquedas de código sean un coste observado; no instalar embeddings o resumir todo por anticipado |
| [TokenEconomizer](https://github.com/microsoft/TokenEconomizer),583fff78bf504b59d542f953c31e87d01d02ab42 | Reaprender convenciones, herramientas no usadas y bucles: hechos reutilizables, selección de herramientas y detección de atasco. Ofrece experimentos reproducibles y resultados propios | Skill corta para hechos confirmados y registro de bloqueos. Plugin pospuesto: algunos mecanismos llaman modelos, procesan sesiones y pueden escribir configuración; se necesita comprobar versión/compatibilidad y coste total |

Estos proyectos documentan soluciones, no prueban que Cortana obtendrá sus porcentajes de ahorro. No se ejecutaron sus benchmarks ni se evaluó su calidad en nuestro equipo. No confundir reducción de bytes, coste de API en un benchmark y cuota de suscripción. RTK y TokenEconomizer: LICENSE consultado Apache2.0. Context Mode: LICENSE consultado Elastic License2.0, source-available con restricciones, no tratar como MIT/Apache. No se verificó archivo LICENSE de Aider en este pase (ruta LICENSE no disponible); antes de redistribuir o integrar código, verificarlo. Solo se adoptaron ideas con implementación propia.

## Cambio aplicado

`scripts/consultar-evidencia.cjs` consulta literalmente logs de `.local/verification` usando RUN_ID y grupo fijo core/extended/python. No acepta rutas o comandos arbitrarios. Devuelve hasta cinco líneas coincidentes, número de línea, conteo total y aviso explícito de fragmentos/líneas truncados. Busca en todo el log admitido, incluso un error al final; no devuelve simplemente los primeros caracteres. Límite de archivo4MiB y consulta120caracteres; rechaza enlaces simbólicos y archivos no regulares. Cero modelos, APIs o acceso a bases personales.

Ejemplo:

```powershell
node scripts/consultar-evidencia.cjs 2026-11-16T19-36-37-085Z extended "cancelación"
```

Demostración real sobre evidencia existente:8 coincidencias,5 devueltas, truncamiento anunciado; no hay inferencia de aprobación desde fragmentos. No se afirma que las líneas sin devolver sean irrelevantes. Para un diagnóstico, consultar un término más específico o inspeccionar el log original autorizado.

Cinco pruebas nuevas verifican diagnóstico al final de10000líneas, búsqueda literal sin regex, conteo de omitidos, coincidencia al final de línea larga y diferencia entre consulta vacía/sin coincidencia. Integradas en manifiesto ampliado; ejecución focalizada extended80/80 aprobadas, informe `.local/verification/2026-11-16T19-42-02-155Z.json`. Core/Python no repetidos: no hubo cambio de producción ni dependencia. La anterior suite completa254/254 queda como evidencia histórica; no presentarla como corrida completa del nuevo manifiesto.

## Próxima medición útil

Continuar con entregas reales: anotar fallo o tarea, tamaño de evidencia consultada, llamadas de diagnóstico, duración y retrabajo. Incluir el coste de búsquedas adicionales cuando un resumen omite lo necesario. La medición anterior97,25% sigue limitada a salida de una ejecución aprobada, no es ahorro total de Codex. No repetir suites para sumar muestras artificiales ni instalar cuatro optimizadores superpuestos.

## Logros

Cuatro enfoques contrastados y referencias fijadas; recuperación de logs acotada implementada y80 pruebas focalizadas aprobadas. No cambió Cortana habitual ni se instalaron servicios.

## Desafíos

Medir diagnóstico con fallos y tareas reales; verificar compatibilidad/licencias antes de importar componentes; comprobar ahorro neto incluyendo consultas y llamadas auxiliares. No se selecciona ganador por cifras promocionales.
