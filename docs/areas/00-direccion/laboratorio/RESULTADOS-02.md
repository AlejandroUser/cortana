# LAB-02 · Evaluación de la segunda política

2026-11-15, Bogotá. Modelo qwen3:4b-instruct, proveedor y parámetros sin cambios. Seis comprobaciones del evaluador y sintaxis del runner aprobadas. No se repitió suite HTTP porque no cambió código de aplicación desde la regresión 130/130 anterior.

| Conjunto | Aciertos | Media estructural | Evidencia |
|---|---|---|---|
| Práctica inicial | 2/4 | 65/100 | resultado-practica-1794795364084.json |
| Práctica lab-02 | 2/4 | 65/100 | resultado-practica-1794795683746.json |
| Primera reserva lab-02 | 1/2 | 65/100 | resultado-reserva-1794795723890.json |

Se revisaron las seis explicaciones nuevas. P01: pasa de inventar EICAR a declarar inconcluso pese a scan_status=completed; justificación contradice la evidencia. P03: reconoce incumplimiento de autenticación pero exige un contexto adicional no necesario y mantiene confusión con pruebas de archivo. R01: denegación anónima conforme a política, pero exige evidencia de un análisis de malware ajeno al caso. P02, P04 y R02: clasificaciones y explicaciones coherentes con los informes.

No hay mejora de precisión demostrada. Las categorías erróneas cambian, sin resolver la interpretación. La media de puntos no es exactitud: cada error aún recibe 30 puntos por citar una línea pertinente. No hubo errores de transporte, JSON inválido o truncamientos. Esto no es un benchmark general; tamaño mínimo, reserva cercana a práctica y temperatura 0,4. Falta repetición para estudiar variabilidad.

Política y corpus idénticos entre práctica lab-02 y reserva, comprobados por hashes en ambos informes. No se ajustó la política tras ver reserva. Los casos R01/R02 ya están expuestos: futuros ajustes requieren una nueva reserva, no reutilizarlos como evidencia independiente.

Se conserva política inicial en ejecutar-v1.cjs y cambio explicado en CAMBIO-LAB02.md. Ningún parámetro del modelo se entrenó; ningún cambio del laboratorio se incorporó automáticamente a la aplicación estable. Sin reinicios, datos personales, análisis del sistema ni consumo de API.

Dirección rechaza promover esta política a diagnóstico autónomo. Siguiente propuesta técnica: extracción de hechos estructurados por tipo de informe, comprobaciones deterministas de contradicciones y abstención fuera de formatos admitidos. Evaluar ese sistema híbrido por separado; no atribuir sus aciertos al modelo. Añadir corpus y nueva reserva antes de activación. Comparación de motor alternativo sigue pendiente de selección y autorización concreta de API/coste/datos.
