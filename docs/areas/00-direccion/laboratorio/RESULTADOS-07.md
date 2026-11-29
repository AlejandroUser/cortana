# LAB-07 · Trabajos fiables y aplicación habitual

2026-11-15, Bogotá. Encargo del usuario: consolidar éxito, fallo, cancelación y concurrencia; autoriza a Dirección continuar y controlar la integración. Se coordina UI-06 y QA-08 mediante chats existentes, sin chats nuevos/subagentes.

## Cambios

Gestor por instancia con API de trabajos, UUID, estados terminales, cancelación idempotente, límites de dos activos/cien registros. Informes separados por UUID en .local/lab-runs. Se sustituye el wrapper con nietos por procesos directos Python/Bandit y lector, nunca ejecución del fixture. Tiempo agotado o cancelación no publican éxito ni resultado parcial; estado final solo tras cierre del proceso. Dos gestores en paralelo no pisan archivos. No es aislamiento del sistema operativo ni habilita ejecutables arbitrarios.

UI-06: panel con iniciar, consultar por ID, actualizar, cancelar y resumen legible por variante; detalles técnicos opcionales. No inicia trabajo al cargar página ni reenvía escrituras automáticamente. Capacidad ausente oculta panel. Contrato: docs/CONTRATO-LABORATORIO-v2.md.

## Evidencia

Dirección ejecutó suite final:

```
node --test tests/*.test.cjs docs/areas/00-direccion/laboratorio/integracion.test.cjs docs/areas/00-direccion/laboratorio/gestor.test.cjs docs/areas/03-interfaz/verificar-ui-06.cjs
```

148/148 aprobadas, sin fallos, canceladas u omitidas. Incluye pruebas sintéticas de estados, límites, fallos sanitizados e interfaz; prueba real de proceso Python sleep cancelado con PID inexistente (ESRCH) al finalizar; dos análisis reales paralelos en gestores distintos con archivos y jobId separados; compatibilidad chat JSON/progresivo con Bandit real.

Navegador en instancia aislada de base :memory:: un trabajo running→cancelling→cancelled y otro completed. Resumen final muestra dos hallazgos iniciales y cero corregidos; actualización sin crear otro trabajo. Captura LAB07-panel.jpg contiene resultados y cancelación. Alias antes/despues corregidos por UI y comprobados tras recargar. No pruebas de lector de pantalla ni accesibilidad exhaustiva.

QA-08 aportó tests de API/gestor/DOM incluidos en suite repetida por Dirección. Su informe final aún pendiente al registrar esta entrega; no se atribuye una aprobación independiente completa. UI-06 final entregada. No se espera a una etiqueta de aprobación para afirmar las comprobaciones efectivamente ejecutadas por Dirección.

## Aplicación

Se valida sintaxis de INICIAR-CORTANA.ps1, se comprueba identidad y propietario Node de 4317 y se reinicia únicamente Cortana. Se informó que conversación temporal se limpia. Lanzador habilita laboratorio y conserva opt-outs -SinLaboratorio/-SinAcademico/-SinProgresivo. Salud: ready=true, academicAvailable=true, securityLabAvailable=true, streamingAvailable=true. memoryCountPreserved=true; sin inspección de contenidos ni migración nueva.

Encargo ficticio ejecutado en instancia habitual mediante API autenticada: completed, 2 hallazgos iniciales, 0 posteriores, modelCalls=0. Memoria no modificada por el encargo. Demos temporales 50074 y 65047 detenidas; URL vigente http://127.0.0.1:4317. El usuario debe abrir/recargar esa instancia para ver panel nuevo. En la captura se muestra la demo, no contenido personal.

## Límites y próximos pasos

Estado de trabajos solo en memoria; informes locales quedan tras reinicio, sin política de limpieza automática. Cancelación probada en Windows con procesos directos; no habilitar herramientas que creen árboles no supervisados. Cupo activo por instancia, no global entre instancias. Herramienta aún fija a dos fixtures y no diagnostica el equipo. No aprendizaje del modelo, API de pago o permisos nuevos.

Próximo: cerrar revisión QA, ampliar casos/telemetría de fallos y decidir persistencia/retención de trabajos antes de ampliar alcance. No ampliar automáticamente acceso a archivos reales o plataformas externas.
