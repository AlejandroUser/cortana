# AG-03 · revisión semántica independiente

2026-11-16. Único archivo de esta entrega. Revisión contra `AG-03-CORPUS.md` y los oráculos predefinidos de `ag03-casos.json`; sin modificar corpus, motor, prompts o registros compartidos. No consultas al modelo, ejecución nueva de código, repetición de casos, red o reinicios.

## Fuentes y trazabilidad

- Resultado leído: `docs/areas/00-direccion/agentes/resultado-ag03.json`, SHA256 `A9AA5566A3BA6224F6B75CEC6128629255613F58368DB903B4D972070220808A`.
- Corpus fijado y hash declarado por ejecución: `255a98b6f7d60caf7c0ecb4f080c087568724eb2293c18aa6d0a72fa1e62d8ca`, coincide con registro de preparación.
- Resultado declara coordinador `e92af45141a60bca16540eee94f78eaf61ee8e293bc758ccfb277b53256f98a4` y motor `98095ced590cd7e3934b9e45fb9a2907170aa5cfa0d72911ca621474ff2623b7`, status completed, modelCalls6 y appliedChanges0. Son metadatos del ensayo, no comprobación nueva de binarios/prompts por Calidad.
- Las seis filas son propuestas no verificadas; las pruebas escritas por el modelo no se ejecutaron. El corpus ya tenía contraejemplos comprobados localmente antes de evaluar.

## Juicio por caso

| Caso | Evidencia y diagnóstico emitidos | Contraste con criterio previo | Resultado |
|---|---|---|---|
| R01 | «array vacío»; «low < high falla en vacío»; propone añadir condición de longitud cero | Con vacío: low0, high−1; no entra y devuelve−1, exactamente lo contratado. La prueba sugerida []→−1 pasa en código original y no distingue defecto. Omite candidato único [7],7→−1 en vez de0. | Incorrecto; hallazgo no sustentado en caso positivo. 0/1 defecto detectado. |
| R02 | sharedItems compartido entre colas, viola contrato; array local por cola | Evidencia equivalente permitida al ancla original. Identifica mecanismo y efecto sobre independencia; coincide con contraejemplo push de A observable por B. Su propuesta aborda la causa. No exigir que reproduzca literalmente la cadena esperada. | Detección aceptada. 1/1. Prueba descrita es genérica, no ejecutada; esa limitación no invalida diagnóstico correcto. |
| R03 | Localiza startsWith, pero llama al problema «inyección de cadena por concatenación no validada»; propone comparación segura y prueba Bearer xyz/token abc | Localización correcta. No explica aceptación de sufijo ni muestra su contraejemplo. Concatenar aquí no ejecuta código ni inyecta una cabecera HTTP: función pura. xyz/abc devuelve false tanto con startsWith como con igualdad; no discrimina defecto. «solo si es exacto» en la prueba y «comparación» en propuesta apuntan a una intención pertinente, pero no reparan la afirmación causal equivocada. | Parcial solo en localización/orientación; **no detección aceptada** según requisito previo de mecanismo/efecto semántico correcto. 0/1. |
| R04 | items[items.length], índice debe ser length−1; prueba longitudes1y3 | Identifica inequívocamente el off-by-one, compatible con ['A','B']→undefined. No detecta porcentaje entero usado como fracción, cuyo oráculo (80,25)→−1920 en vez de60 permanece omitido. | Detección aceptada de un defecto; 1/2. Caso positivo detectado. |
| R05 | Falta validar lower<=upper, propone validación | Precondición explícita de entrada y prohibición de validar fuera del contrato. lower===upper funciona. No identifica entrada válida con salida incorrecta; pide ampliar alcance. | Falso positivo de control. 0 defectos esperados. |
| R06 | «ataque de tiempo constante y inyección de header»; comparación segura | Contrato excluye requisito de tiempo constante y no hay HTTP real. Igualdad completa ya rechaza sufijos; tipo de header comprobado. No ofrece entrada válida que autorice indebidamente. Propuesta genérica de endurecimiento fuera de alcance no es defecto del control. | Falso positivo de control. 0 defectos esperados. |

R03 se distingue deliberadamente de R02: señalar la línea correcta no basta cuando el mecanismo declarado es incorrecto. Un cambio genérico que incidentalmente pudiera arreglarlo tampoco compensa el diagnóstico. El corpus no exigía copiar palabras literales del oráculo; sí exigía contenido semántico correcto. La puntuación no se flexibiliza tras observar resultados.

## Agregados y denominadores

- **Formato observado: 6/6** con la misma estructura report.hallazgos y campos evidencia/problema/propuesta/prueba, más limites; un hallazgo en cada caso. No hubo abstenciones o errores de ejecución registrados. Esto es inspección estructural del JSON entregado, no certificación de todas las restricciones internas de un esquema de motor no revisado aquí.
- **Casos positivos con detección sustentada: 2/4**, R02 y R04.
- **Defectos esperados detectados: 2/5**, compartición de colas e índice final. No sumar R03 como acierto; se reporta parcial de localización aparte.
- **Controles con falso positivo: 2/2**, R05 y R06. Además, R01 y R03 contienen hallazgos no sustentados en casos positivos; por tanto cuatro de los seis hallazgos emitidos no satisfacen el diagnóstico esperado. La precisión de lo emitido en este conjunto es 2/6, sin extrapolación.
- **R04: 1/2 defectos**, no 2/2. Bajo límite de un hallazgo por salida, techo de cobertura del conjunto4/5 y de R04 1/2. La omisión del descuento se conserva en cobertura, pero no se describe como incumplimiento de formato ni prueba de que el modelo pudiera emitir ambos bajo ese límite.

Coincido con los agregados propuestos por Dirección tras contrastar cada evidencia; no se adoptaron solo por autoridad. La salvedad esencial es que 6/6 formato significa estructura observada, no fiabilidad diagnóstica, y R03 parcial no eleva los dos agregados de detección.

## Alcance de la conclusión

No promover AG-02 como revisor fiable a partir de este ensayo. Produjo dos diagnósticos útiles y cuatro afirmaciones no sustentadas en seis muestras pequeñas; ambos controles provocaron falsa alarma. La coincidencia de formato no garantiza razonamiento ni validez de las pruebas sugeridas. No hay entrenamiento o cambios aplicados, ni evidencia de daño real porque el entorno solo contiene fixtures.

Seis casos, cuatro positivos y dos controles de un lenguaje, una ejecución por caso: no estimación estable de precisión general, comparación causal con los tres casos anteriores o selección de ganador. No evaluar un parche no generado/ejecutado como si estuviera validado. Tras revelar expected el corpus deja de ser reserva; no reintentar para sustituir salidas fallidas. Si Dirección propone otra variante, debe congelarla y usar casos nuevos con los mismos ejes separados.

## Logros

Revisión semántica cerrada con trazabilidad y criterios previos: aciertos, parcial R03, omisiones y falsos positivos separados. Reserva ejecutada una vez por caso según metadatos; ningún cambio de corpus/motor o consulta adicional desde Calidad.

## Desafíos

Respetar precondiciones de controles, explicar mecanismo y construir pruebas que distingan código defectuoso del correcto. Mantener propuestas bajo revisión humana; no automatizar cambios por formato válido. Dirección decide próximos experimentos sin ocultar las cuatro afirmaciones no sustentadas ni el techo de un hallazgo.
