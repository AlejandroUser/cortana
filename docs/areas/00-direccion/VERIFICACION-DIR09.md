# DIR09 · Memoria académica integrada

Fecha: 2026-11-15. Origen: solicitud explícita del usuario de integrar memoria y ejecutar Cortana.

Se aceptan MEM-02 corregido, UI-05 y QA-07. Contrato: docs/CONTRATO-ACADEMICO-HTTP-v1.md. Servidor con migración opt-in, API autenticada de materias/temas/clasificación, proyección de etiquetas, selección estricta y sesión temporal separada por ámbito. Lanzador habilita académico y progresivo en procesos nuevos.

Dirección ejecutó `node --test tests/*.test.cjs`: 130 aprobadas, cero fallos, canceladas u omitidas. Revisión visual en servidor aislado con base en memoria: crear materia y tema, guardar dato sintético, asignarlo con confirmación y consultar por tema. Respuesta progresiva final muestra ámbito y contexto correctos. La respuesta fue simulada; no demuestra razonamiento del modelo real. Servidor de prueba cerrado.

Se detuvo únicamente el proceso Node propietario de 4317 tras comprobar identidad Cortana y comando src/app.cjs. Migración explícita con migrar-academico.cjs: changed=true, version=2, existingRowsPreserved=true, integrity=true, foreignKeys=true, noAutomaticClassification=true. La comparación usa huellas en RAM sin registrar contenido ni crear copias de recuerdos.

Se ejecutó INICIAR-CORTANA.ps1, que abrió el navegador. Salud posterior comprobada: application=cortana, version=0.3.1, model=qwen3:4b-instruct, ready=true, streamingAvailable=true, academicAvailable=true. No se añadieron datos sintéticos a la base habitual.

Para ocultar la función se debe reiniciar coordinadamente con -SinAcademico; conserva esquema y clasificaciones. No ejecutar rollback de metadatos como parte de esa desactivación. La copia app-antes-ACADEMICO.cjs conserva el servidor anterior para revisión, no sustituye una reversión coordinada.

Pendientes: consulta académica real con notas del usuario, evaluación de utilidad y accesibilidad ampliada. Voz no integrada: el ensayo anterior presentó errores en números/unidades. Sin conexión de cuentas, compras ni servicios de pago.
