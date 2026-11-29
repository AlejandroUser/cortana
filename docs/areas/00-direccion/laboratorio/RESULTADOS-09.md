# LAB-09 · Archivo, exportación y páginas

2026-11-15, Bogotá. Usuario confirma comenzar. Se coordinan UI-07 y QA-10 con chats existentes. Alcance fijo del laboratorio, sin nuevos permisos, cuentas o APIs.

## Resultado

Panel con Principal/Archivados/Todos, páginas de veinte, Anterior/Siguiente, Archivar/Restaurar y Exportar resumen JSON. Solo trabajos terminales pueden archivarse/restaurarse o exportarse. Archivo idempotente y reversible: no borra SARIF ni resultado; campo archived persiste dentro del payload SQLite existente, sin migrar esquema. Trabajos anteriores se interpretan no archivados.

Límite cien aplicado a no archivados; archivar libera cupo, restaurar con lista llena devuelve409. Máximo dos en ejecución sin cambios. Historial archivado se conserva sin limpieza automática. Paginación limita respuesta/panel, pero gestor aún carga historial en memoria: no se afirma escalabilidad a millones de registros ni política definitiva de retención.

Contrato HTTP en docs/CONTRATO-LABORATORIO-v3.md. Exportación autenticada como attachment, JSON versionado con trabajo, resumen y pointers de evidencia. No exporta SARIF bruto/rutas del equipo, memoria o conversación. Frontera: executeLab produce forma fija sin esos datos; exportJob no es sanitizador recursivo de objetos arbitrarios ni SQLite editado. Cualquier ejecutor/importación futura exige revisar proyección.

## Verificación

Suite final Dirección: tests/*.test.cjs más auxiliares integración/gestor/persistencia/archivo y UI-06/UI-07: **172/172**, cero fallos, canceladas u omitidas. Incluye archivo libera cupo y restaura respetando límite; archivo tras reapertura; rechazo de activos; filtros/páginas/errores; exportación token/attachment; respuestas tardías no sustituyen vista. QA-10 entregado sin defecto concreto en alcance revisado; UI-07 30/30 auxiliares comunicadas y parte pertinente repetida en suite integrada.

Navegador con demo-archivo.cjs y 23 trabajos sintéticos, sin analizador ni memoria personal:
- Principal página1 muestra20; página2 muestra3.
- Se archiva un ID de página2; Archivados muestra ese mismo ID y conserva resultado.
- Exportación manual descarga archivo JSON; archivo leído y comprobado (formatVersion1, ID correcto, archived=true, tool=synthetic-ui-fixture). Copia de evidencia LAB09-export-ejemplo.json; no se ejecuta/importa.
- Restaurar vacía Archivados y el mismo ID vuelve a Principal página2. Se archiva nuevamente para evidencia visual LAB09-archivo.jpg.
- El fixture no declara éxito del analizador: el panel muestra correctamente ejecución sin éxito confirmado cuando falta esa propiedad.

## Aplicación habitual

Reinicio controlado de 4317 tras comprobar identidad Cortana/proceso Node y ausencia de trabajos activos. Se mantienen IDs de tres trabajos existentes, conteo de recuerdos y ready=true. API devuelve página1, total3 y archived boolean. No migración de memoria ni lectura de su contenido. Servidor demo57382 detenido; URL vigente http://127.0.0.1:4317. Recargar página para recibir interfaz actual.

## Límites

No cobertura exhaustiva de accesibilidad/foco o todos los fallos de descarga. Archivo no reduce espacio en disco; exportación local crea otra copia y no concede acceso externo. Sin borrado automático ni modificación de análisis ficticios. No nuevos agentes o entrenamiento del modelo. La tarea de exportar/archivar está completada; siguientes capacidades requieren evaluación independiente y alcance propio.
